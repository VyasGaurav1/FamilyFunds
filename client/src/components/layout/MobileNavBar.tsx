import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { Home, Users, Inbox, PieChart, Settings, FileText, Wallet, Clock, User } from 'lucide-react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

const PARENT_TABS = [
  { path: '/parent', icon: Home, label: 'Home' },
  { path: '/parent/family', icon: Wallet, label: 'Accounts' },
  { path: '/parent/ledger', icon: Clock, label: 'Timeline' },
  { path: '/parent/inbox', icon: Inbox, label: 'Inbox' },
  { path: '/parent/settings', icon: User, label: 'Profile' },
];

const CHILD_TABS = [
  { path: '/child', icon: Home, label: 'Home' },
  { path: '/child/ledger', icon: Clock, label: 'Timeline' },
  { path: '/child/add-debit', icon: Inbox, label: 'Spend' },
  { path: '/child/add-credit', icon: PieChart, label: 'Earn' },
  { path: '/child/settings', icon: User, label: 'Profile' },
];

export function MobileNavBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const tabs = user?.role === 'parent' ? PARENT_TABS : CHILD_TABS;

  const isActive = (path: string) => {
    if (path === '/parent' || path === '/child') {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  const handleNavigate = async (path: string) => {
    try {
      await Haptics.impact({ style: ImpactStyle.Light });
    } catch (e) {
      // Haptics might not be available on web
    }
    navigate(path);
  };

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50"
      style={{
        background: 'rgba(3, 3, 8, 0.85)',
        backdropFilter: 'blur(24px) saturate(180%)',
        WebkitBackdropFilter: 'blur(24px) saturate(180%)',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto px-2">
        {tabs.map((tab) => {
          const active = isActive(tab.path);
          const Icon = tab.icon;
          return (
            <button
              key={tab.path}
              onClick={() => handleNavigate(tab.path)}
              className="flex flex-col items-center justify-center gap-0.5 flex-1 h-full transition-all duration-200 relative"
              style={{ minWidth: '44px', minHeight: '44px' }}
            >
              {/* Active glow dot */}
              {active && (
                <div
                  className="absolute -top-px left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full"
                  style={{
                    background: 'var(--primary-glow)',
                    boxShadow: '0 0 12px var(--primary-glow), 0 0 24px rgba(139, 92, 246, 0.3)',
                  }}
                />
              )}
              <Icon
                size={22}
                strokeWidth={active ? 2.5 : 1.8}
                style={{
                  color: active ? 'var(--primary-glow)' : 'rgba(255,255,255,0.4)',
                  transition: 'color 200ms ease, transform 200ms ease',
                  transform: active ? 'scale(1.1)' : 'scale(1)',
                }}
              />
              <span
                className="text-[10px] font-semibold tracking-wider uppercase mt-1"
                style={{
                  color: active ? 'var(--primary-glow)' : 'rgba(255,255,255,0.35)',
                  transition: 'color 200ms ease',
                }}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
