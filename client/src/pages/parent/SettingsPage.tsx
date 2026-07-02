import { useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { useLogout } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { usePreferences } from '@/hooks/usePreferences';
import { useOps } from '@/hooks/useOps';
import { 
  LogOut, User, Shield, Bell, Database, Wrench, ChevronRight, 
  Info, Lock, Eye, Zap, HelpCircle, Smartphone, Globe, CreditCard, X
} from 'lucide-react';
import { BottomSheet } from '@/components/shared/BottomSheet';

type SettingModalType = 'preferences' | 'security' | 'profile' | null;

export default function SettingsPage() {
  const { user } = useAuthStore();
  const logout = useLogout();
  const navigate = useNavigate();
  const isDev = import.meta.env.DEV;
  
  const { preferences, updatePreferences, isLoading } = usePreferences();
  const { isDeveloperMode, setDeveloperMode } = useOps();
  const [activeModal, setActiveModal] = useState<SettingModalType>(null);
  const [tapCount, setTapCount] = useState(0);

  const handleVersionTap = () => {
    if (isDeveloperMode) return;
    const newCount = tapCount + 1;
    setTapCount(newCount);
    if (newCount >= 7) {
      setDeveloperMode(true);
    }
  };

  const sections = [
    {
      title: 'Profile',
      items: [
        { icon: User, label: 'Personal Information', sub: user?.name || 'Manage your details', action: () => setActiveModal('profile') },
        { icon: CreditCard, label: 'Subscription Plan', sub: 'Family Premium', action: () => {} },
      ],
    },
    {
      title: 'Preferences',
      items: [
        { icon: Bell, label: 'Notifications', sub: 'Push, Email & SMS alerts', action: () => setActiveModal('preferences') },
        { icon: Eye, label: 'Appearance', sub: 'Dark mode, high contrast', action: () => setActiveModal('preferences') },
        { icon: Globe, label: 'Language & Region', sub: 'English (US), USD ($)', action: () => setActiveModal('preferences') },
      ],
    },
    {
      title: 'Intelligence & Data',
      items: [
        { icon: Database, label: 'Connected Sources', sub: 'Banks, Cards, SMS scraping', action: () => navigate('/parent/sources') },
        { icon: Zap, label: 'Automation Engine', sub: 'Auto-categorization rules', action: () => navigate('/parent/automation') },
      ],
    },
    {
      title: 'Privacy & Security',
      items: [
        { icon: Shield, label: 'Security', sub: 'Biometrics, PIN, 2FA', action: () => setActiveModal('security') },
        { icon: Lock, label: 'Privacy', sub: 'Data sharing, visibility', action: () => setActiveModal('security') },
        { icon: Smartphone, label: 'Active Devices', sub: 'Manage logged-in sessions', action: () => setActiveModal('security') },
      ],
    },
    {
      title: 'Support',
      items: [
        { icon: HelpCircle, label: 'Help Center', sub: 'FAQs and contact', action: () => {} },
        { icon: Info, label: 'About', sub: 'Version, Terms, Privacy Policy', action: () => {} },
      ],
    },
    ...(isDeveloperMode || isDev
      ? [
          {
            title: 'Developer & Ops',
            items: [
              { icon: Wrench, label: 'Ops Command Center', sub: 'Health, Kill Switches, Readiness', action: () => navigate('/parent/ops') },
              { icon: Wrench, label: 'Testing Mode', sub: 'Debug tools & mocks', action: () => navigate('/parent/developer/testing') },
              { icon: Database, label: 'Event Inspector', sub: 'View live event bus', action: () => navigate('/parent/developer/events') },
            ],
          },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen pb-24 font-sans text-white relative">
      <div className="max-w-2xl mx-auto px-5 pt-4 animate-fade-in-up">
        <h1 className="text-3xl font-bold tracking-tight mb-8">Settings</h1>

        <div className="space-y-8">
          {sections.map((section, sIdx) => (
            <div key={section.title} className={`animate-fade-in-up`} style={{ animationDelay: `${sIdx * 50}ms` }}>
              <h2 className="text-[10px] font-bold uppercase tracking-widest mb-3 pl-2" style={{ color: 'var(--text-tertiary)' }}>
                {section.title}
              </h2>
              <div className="glass rounded-[2rem] overflow-hidden">
                {section.items.map((item, i) => (
                  <button
                    key={item.label}
                    onClick={item.action}
                    className={`w-full p-4 flex items-center gap-4 glass-button text-left hover:bg-white/5 transition-colors ${i > 0 ? 'border-t border-white/5' : ''}`}
                  >
                    <div className="w-10 h-10 rounded-[1rem] bg-white/5 flex items-center justify-center border border-white/10 shrink-0 text-text-secondary">
                      <item.icon size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-white">{item.label}</p>
                      {item.sub && <p className="text-[11px] mt-0.5 text-text-tertiary">{item.sub}</p>}
                    </div>
                    <ChevronRight size={18} className="text-white/20 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Logout */}
        <div className="mt-8 pt-4 border-t border-white/10 animate-fade-in-up stagger-4">
          <button
            onClick={logout}
            className="w-full glass rounded-[1.5rem] p-4 flex items-center justify-center gap-3 glass-button hover:bg-debit-glow/10 transition-colors"
            style={{ borderColor: 'rgba(244, 63, 94, 0.3)', borderWidth: '1px' }}
          >
            <LogOut size={18} className="text-debit-glow" />
            <span className="text-sm font-bold text-debit-glow">Sign Out</span>
          </button>
          
          <p 
            onClick={handleVersionTap}
            className="text-center text-[10px] pt-6 tracking-widest uppercase font-semibold select-none cursor-pointer" 
            style={{ color: 'var(--text-tertiary)' }}
          >
            FamilyFunds v1.0.0-RC3 {(isDev || isDeveloperMode) && '(Dev Mode Active)'}
          </p>
        </div>
      </div>

      {/* Settings Modal (Bottom Sheet) */}
      <BottomSheet 
        isOpen={activeModal !== null} 
        onClose={() => setActiveModal(null)}
        title={activeModal === 'preferences' ? 'User Preferences' : activeModal === 'security' ? 'Privacy & Security' : 'Profile Settings'}
      >
        <div className="space-y-8 pb-8 pt-2">
          {isLoading && <div className="text-center text-white/50 animate-pulse text-sm">Loading preferences...</div>}
          
          {activeModal === 'preferences' && preferences && (
            <>
              <div>
                <h3 className="text-[10px] font-bold uppercase tracking-widest mb-4 text-text-tertiary">Notifications</h3>
                <div className="space-y-4">
                  <label className="flex items-center justify-between p-4 glass rounded-xl border border-white/5">
                    <div>
                      <p className="text-sm font-bold">Push Notifications</p>
                      <p className="text-xs text-white/50">Instant alerts on your device</p>
                    </div>
                    <input 
                      type="checkbox" 
                      checked={preferences.notificationSettings.push || false}
                      onChange={(e) => updatePreferences({ notificationSettings: { ...preferences.notificationSettings, push: e.target.checked } })}
                      className="w-5 h-5 rounded accent-primary-glow bg-black/50 border-white/20"
                    />
                  </label>
                  <label className="flex items-center justify-between p-4 glass rounded-xl border border-white/5">
                    <div>
                      <p className="text-sm font-bold">Email Summaries</p>
                      <p className="text-xs text-white/50">Weekly reports to your inbox</p>
                    </div>
                    <input 
                      type="checkbox" 
                      checked={preferences.notificationSettings.email || false}
                      onChange={(e) => updatePreferences({ notificationSettings: { ...preferences.notificationSettings, email: e.target.checked } })}
                      className="w-5 h-5 rounded accent-primary-glow bg-black/50 border-white/20"
                    />
                  </label>
                  <label className="flex items-center justify-between p-4 glass rounded-xl border border-white/5">
                    <div>
                      <p className="text-sm font-bold">Quiet Hours</p>
                      <p className="text-xs text-white/50">Mute non-critical alerts 10PM-7AM</p>
                    </div>
                    <input 
                      type="checkbox" 
                      checked={preferences.notificationSettings.quietHours || false}
                      onChange={(e) => updatePreferences({ notificationSettings: { ...preferences.notificationSettings, quietHours: e.target.checked } })}
                      className="w-5 h-5 rounded accent-primary-glow bg-black/50 border-white/20"
                    />
                  </label>
                </div>
              </div>

              <div>
                <h3 className="text-[10px] font-bold uppercase tracking-widest mb-4 text-text-tertiary">Appearance & Locale</h3>
                <div className="space-y-4">
                  <div className="p-4 glass rounded-xl border border-white/5">
                    <p className="text-sm font-bold mb-2">Theme</p>
                    <select 
                      value={preferences.uiPreferences.theme || 'dark'}
                      onChange={(e) => updatePreferences({ uiPreferences: { ...preferences.uiPreferences, theme: e.target.value } })}
                      className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-sm text-white outline-none"
                    >
                      <option value="dark">Dark Mode</option>
                      <option value="light">Light Mode</option>
                      <option value="system">System Default</option>
                    </select>
                  </div>
                  <div className="p-4 glass rounded-xl border border-white/5">
                    <p className="text-sm font-bold mb-2">Currency</p>
                    <select 
                      value={preferences.uiPreferences.currency || 'INR'}
                      onChange={(e) => updatePreferences({ uiPreferences: { ...preferences.uiPreferences, currency: e.target.value } })}
                      className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-sm text-white outline-none"
                    >
                      <option value="INR">Indian Rupee (₹)</option>
                      <option value="USD">US Dollar ($)</option>
                      <option value="EUR">Euro (€)</option>
                    </select>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeModal === 'security' && (
            <div className="space-y-4 text-white/50 text-sm text-center py-10">
              <Shield size={48} className="mx-auto mb-4 opacity-20" />
              <p>Security preferences are managed centrally by the Family Administrator.</p>
            </div>
          )}
          
          {activeModal === 'profile' && (
            <div className="space-y-4 text-white/50 text-sm text-center py-10">
              <User size={48} className="mx-auto mb-4 opacity-20" />
              <p>Profile picture uploads and password changes will be available here.</p>
            </div>
          )}
        </div>
      </BottomSheet>
    </div>
  );
}
