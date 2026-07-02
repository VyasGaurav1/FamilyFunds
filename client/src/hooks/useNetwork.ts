import { useState, useEffect } from 'react';
import { getNetworkStatus, onNetworkChange, removeNetworkListeners } from '@/services/native/network.service';
import { isNativePlatform } from '@/services/native/platform.service';
import { useSyncQueue } from '@/lib/syncQueue';

export function useNetwork() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    if (isNativePlatform()) {
      // Use Capacitor Network plugin
      getNetworkStatus().then((s) => {
        setIsOnline(s.connected);
        if (s.connected) useSyncQueue.getState().sync();
      }).catch(() => {});
      
      onNetworkChange((status) => {
        setIsOnline(status.connected);
        if (status.connected) useSyncQueue.getState().sync();
      });
      return () => removeNetworkListeners();
    } else {
      // Fallback to browser API
      const handleOnline = () => {
        setIsOnline(true);
        useSyncQueue.getState().sync();
      };
      const handleOffline = () => setIsOnline(false);
      
      setIsOnline(navigator.onLine);
      if (navigator.onLine) useSyncQueue.getState().sync();
      
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }
  }, []);

  return { isOnline };
}
