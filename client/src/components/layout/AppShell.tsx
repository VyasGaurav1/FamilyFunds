import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { MobileNavBar } from './MobileNavBar';
import { GlobalSearch } from '../shared/GlobalSearch';
import { NotificationPanel } from '../shared/NotificationPanel';
import { Search, Bell, Snowflake, Fingerprint } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useNotifications } from '@/hooks/useIntelligence';
import { useChildDashboard } from '@/hooks/useChildren';
import { useLogout } from '@/hooks/useAuth';
import { useBiometricStore } from '@/stores/biometricStore';
import { registerPushNotifications } from '@/services/native/push.service';

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { user } = useAuthStore();
  const { data: notifications = [] } = useNotifications();
  const { data: childDashboardData } = useChildDashboard();
  const logout = useLogout();
  
  const { isBiometricEnabled, hasAuthenticatedSession, setAuthenticatedSession, authenticate } = useBiometricStore();
  const [isAuthenticating, setIsAuthenticating] = useState(isBiometricEnabled && !hasAuthenticatedSession);

  useEffect(() => {
    registerPushNotifications();
  }, []);

  useEffect(() => {
    if (isBiometricEnabled && !hasAuthenticatedSession && isAuthenticating) {
      authenticate().then(success => {
        if (success) {
          setAuthenticatedSession(true);
          setIsAuthenticating(false);
        }
      });
    }
  }, [isBiometricEnabled, hasAuthenticatedSession, authenticate, setAuthenticatedSession, isAuthenticating]);

  const notificationsArray = Array.isArray(notifications) ? notifications : [];
  const unreadCount = notificationsArray.filter((n: any) => !n.readAt).length;

  if (isAuthenticating) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background">
        <div className="glass-elevated p-8 rounded-[2rem] text-center max-w-sm w-full">
          <div className="w-20 h-20 mx-auto bg-primary-glow/10 text-primary-glow rounded-full flex items-center justify-center mb-6">
            <Fingerprint size={40} />
          </div>
          <h1 className="text-2xl font-bold mb-3 text-white">App Locked</h1>
          <p className="text-text-secondary mb-8">Authenticate to access FamilyFunds</p>
          <button 
            onClick={() => authenticate().then(s => s && (setAuthenticatedSession(true), setIsAuthenticating(false)))}
            className="w-full bg-primary-glow text-black font-bold py-4 rounded-full active:scale-95 transition-transform"
          >
            Unlock App
          </button>
        </div>
      </div>
    );
  }

  if (user?.role === 'child' && childDashboardData?.isFrozen) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background relative overflow-hidden z-50">
        <div className="absolute inset-0 bg-red-900/20 backdrop-blur-md" />
        <div className="relative z-10 glass-elevated p-8 rounded-[2rem] text-center max-w-sm border-red-500/30">
          <div className="w-20 h-20 mx-auto bg-red-500/20 text-red-500 rounded-full flex items-center justify-center mb-6">
            <Snowflake size={40} />
          </div>
          <h1 className="text-2xl font-bold mb-3 text-red-100">Account Frozen</h1>
          <p className="text-text-secondary mb-8">This account is frozen and can only be opened by the parent.</p>
          <button onClick={() => logout()} className="w-full bg-white/10 hover:bg-white/20 text-white font-bold py-4 rounded-2xl">
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="h-[100dvh] overflow-hidden flex flex-col bg-background"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      {/* Top Header */}
      <header className="flex items-center justify-between px-5 py-4 z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary-glow/20 border border-primary-glow/30 flex items-center justify-center font-bold text-primary-glow">
            F
          </div>
          <span className="font-bold text-sm tracking-widest text-text-primary">FAMILY FUNDS</span>
        </div>
        <div className="flex items-center gap-2">
          {/* Notification Bell */}
          <button
            onClick={() => setNotifOpen(true)}
            className="relative w-10 h-10 rounded-full glass flex items-center justify-center hover:bg-white/10 transition-colors"
            aria-label="Notifications"
          >
            <Bell size={18} className="text-text-secondary" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary-glow animate-pulse" />
            )}
          </button>
          {/* Search */}
          <button
            onClick={() => setSearchOpen(true)}
            className="w-10 h-10 rounded-full glass flex items-center justify-center hover:bg-white/10 transition-colors"
            aria-label="Search"
          >
            <Search size={18} className="text-text-secondary" />
          </button>
        </div>
      </header>

      {/* Main content */}
      <main
        className="flex-1 overflow-y-auto hide-scrollbar"
        style={{ paddingBottom: 'calc(4.5rem + env(safe-area-inset-bottom, 0px))' }}
      >
        <div key={location.pathname} className="animate-page-slide-in">
          {children}
        </div>
      </main>

      <MobileNavBar />
      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
      <NotificationPanel open={notifOpen} onOpenChange={setNotifOpen} />
    </div>
  );
}
