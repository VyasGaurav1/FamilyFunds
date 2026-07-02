import React, { createContext, useContext, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../../lib/api';
import { Device } from '@capacitor/device';
import { App as CapacitorApp } from '@capacitor/app';
import { useOps } from '../../hooks/useOps';

interface TelemetryContextType {
  trackEvent: (eventName: string, properties?: Record<string, any>) => void;
}

const TelemetryContext = createContext<TelemetryContextType>({
  trackEvent: () => { }
});

export const useTelemetry = () => useContext(TelemetryContext);

const MAX_SESSION_EVENTS = 50;

export const TelemetryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const { getConfig } = useOps();
  const sessionBuffer = useRef<any[]>([]);
  // const sessionId = useRef<string>(crypto.randomUUID());
  const sessionId = useRef<string>("test-session");

  // Buffer size in minutes from Remote Config, default 30
  const bufferMinutesStr = getConfig('session_buffer_minutes');
  const bufferMinutes = bufferMinutesStr ? parseInt(bufferMinutesStr, 10) : 30;

  useEffect(() => {
    // Purge old events periodically
    const interval = setInterval(() => {
      const cutoff = Date.now() - (bufferMinutes * 60 * 1000);
      sessionBuffer.current = sessionBuffer.current.filter(e => {
        return new Date(e.timestamp).getTime() > cutoff;
      });
    }, 60000); // Check every minute
    return () => clearInterval(interval);
  }, [bufferMinutes]);

  const addSessionEvent = (type: string, data: any) => {
    sessionBuffer.current.push({
      type,
      data,
      timestamp: new Date().toISOString()
    });
    if (sessionBuffer.current.length > MAX_SESSION_EVENTS) {
      sessionBuffer.current.shift();
    }
  };

  const trackEvent = (eventName: string, properties?: Record<string, any>) => {
    // Send to backend analytics asynchronously (batched or direct)
    api.post('/ops/telemetry', {
      analytics: [{
        eventName,
        properties
      }]
    }).catch(() => { });

    addSessionEvent('custom_event', { eventName, properties });
  };

  // Track page views
  useEffect(() => {
    addSessionEvent('screen_view', { path: location.pathname });
  }, [location.pathname]);

  // Intercept unhandled errors
  useEffect(() => {
    const handleError = async (event: ErrorEvent) => {
      let deviceInfo: any = {};
      try {
        deviceInfo = await Device.getInfo();
      } catch (e) {
        // Ignored
      }

      const crashPayload = {
        appVersion: '1.0.0-RC3', // Ideally from AppInfo
        deviceModel: deviceInfo.model,
        osVersion: deviceInfo.osVersion,
        errorName: event.error?.name || 'Error',
        errorMessage: event.message,
        stackTrace: event.error?.stack,
        metadata: {
          sessionHistory: sessionBuffer.current
        }
      };

      api.post('/ops/crash', crashPayload).catch(console.error);
    };

    const handleRejection = async (event: PromiseRejectionEvent) => {
      let deviceInfo: any = {};
      try {
        deviceInfo = await Device.getInfo();
      } catch (e) { }

      const crashPayload = {
        appVersion: '1.0.0-RC3',
        deviceModel: deviceInfo.model,
        osVersion: deviceInfo.osVersion,
        errorName: 'UnhandledPromiseRejection',
        errorMessage: typeof event.reason === 'string' ? event.reason : (event.reason?.message || 'Unknown Promise Rejection'),
        stackTrace: event.reason?.stack,
        metadata: {
          sessionHistory: sessionBuffer.current
        }
      };

      api.post('/ops/crash', crashPayload).catch(console.error);
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }, []);

  // Track App State (Background/Foreground)
  useEffect(() => {
    const setupAppListeners = async () => {
      await CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        addSessionEvent('app_state', { active: isActive });
      });
    };
    setupAppListeners().catch(() => { });
  }, []);

  return (
    <TelemetryContext.Provider value={{ trackEvent }}>
      {children}
    </TelemetryContext.Provider>
  );
};
