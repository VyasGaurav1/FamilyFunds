import { useNavigate } from 'react-router-dom';
import { useParentDashboard } from '@/hooks/useChildren';
import { useActivities, useNotifications, useFamilyAnalytics, useAutomationMetrics } from '@/hooks/useIntelligence';
import { useAuthStore } from '@/stores/authStore';
import { useFamilyAccounts } from '@/hooks/useAccounts';
import { formatCurrency, formatRelativeTime } from '@/lib/utils';
import { LoadingState } from '@/components/shared/LoadingState';
import { EmptyState } from '@/components/shared/EmptyState';
import { AccountCard } from '@/components/AccountCard';
import {
  TrendingDown, TrendingUp, Users, Bell, Activity, PieChart, Target, Check, Database,
  Plus, Camera, ArrowRight, CheckCircle2, AlertTriangle, Zap, Search, Mic, Receipt, ShieldCheck
} from 'lucide-react';

export default function HomeCommandCenter() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { data, isLoading } = useParentDashboard();
  const { data: activities } = useActivities(undefined, 20);
  const { data: notifData } = useNotifications();
  const { data: analyticsData } = useFamilyAnalytics();
  const { data: automationData } = useAutomationMetrics();
  const { data: familyAccounts, isLoading: accountsLoading } = useFamilyAccounts();

  if (isLoading || accountsLoading) {
    return (
      <div className="px-5 pt-4 space-y-6">
        <LoadingState type="stat" count={1} />
        <LoadingState type="card" count={4} />
      </div>
    );
  }

  const healthScore = analyticsData?.familyHealthScore || 100;
  let healthStatus = 'Excellent';
  let healthColor = 'var(--credit-glow)';
  let healthReason = 'All accounts are within budget.';
  
  if (healthScore < 50) {
    healthStatus = 'Critical';
    healthColor = 'var(--debit-glow)';
    healthReason = 'Multiple children exceeding budget limits.';
  } else if (healthScore < 75) {
    healthStatus = 'Attention Needed';
    healthColor = '#f59e0b';
    healthReason = '1 child is nearing budget limit.';
  }

  const unreadCount = notifData?.unreadCount || 0;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
  const firstName = user?.name.split(' ')[0] || 'Parent';



  return (
    <div className="px-5 pt-6 pb-24 space-y-8">

      {/* Greeting */}
      <section className="animate-fade-in-up">
        <h1 className="text-2xl font-bold tracking-tight text-text-primary">
          {greeting} {firstName}
        </h1>
        <p className="text-sm font-medium text-text-tertiary mt-1">
          Today's Financial Summary
        </p>
      </section>

      {/* Family Net Worth */}
      <section className="animate-fade-in-up stagger-1">
        <div className="glass-elevated rounded-[2rem] p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary-glow/10 blur-[50px] rounded-full pointer-events-none" />
          
          <p className="text-xs uppercase tracking-[0.2em] mb-2 font-bold text-text-tertiary">
            Family Balance
          </p>
          <h2 className="text-5xl font-bold tracking-tighter text-text-primary mb-6">
            {formatCurrency(familyAccounts?.filter(acc => acc.ownerId !== user?.id).reduce((sum, acc) => sum + Number(acc.derivedBalance), 0) || 0)}
          </h2>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-black/20 rounded-2xl p-4 border border-white/5">
            <div className="flex items-center gap-3 shrink-0">
              <div className="relative w-12 h-12 flex items-center justify-center">
                <svg className="absolute inset-0 w-full h-full -rotate-90">
                  <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
                  <circle cx="24" cy="24" r="20" fill="none" stroke={healthColor} strokeWidth="4"
                    strokeDasharray="125" strokeDashoffset={125 - (healthScore * 1.25)} strokeLinecap="round"
                    style={{ transition: 'stroke-dashoffset 1.5s cubic-bezier(0.16, 1, 0.3, 1)' }} />
                </svg>
                <span className="text-xs font-bold z-10">{healthScore}</span>
              </div>
              <div>
                <p className="text-sm font-bold" style={{ color: healthColor }}>{healthStatus}</p>
                <p className="text-[10px] text-text-secondary">Financial Health</p>
              </div>
            </div>
            
            <div className="sm:ml-auto flex items-center gap-2">
              <AlertTriangle size={14} className="text-text-secondary" />
              <p className="text-xs text-text-secondary font-medium">{healthReason}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Today's Snapshot */}
      <section className="animate-fade-in-up stagger-2">
        <h3 className="text-xs font-bold uppercase tracking-widest text-text-tertiary mb-4">Financial Overview</h3>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Monthly Spending", value: formatCurrency(data?.totalMonthlySpending || 0), icon: TrendingDown, color: 'var(--debit-glow)' },
            { label: "Active Children", value: data?.activeAccounts || 0, icon: Users, color: 'var(--credit-glow)' },
            { label: "Pending Requests", value: unreadCount, icon: Bell, color: '#f59e0b' },
            { label: "Insights Available", value: data?.insights?.length || 0, icon: PieChart, color: 'var(--primary-glow)' },
          ].map((item, i) => (
            <div key={i} className="glass rounded-[1.5rem] p-4 flex flex-col justify-between">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded-full flex items-center justify-center" style={{ background: `${item.color}20` }}>
                  <item.icon size={12} style={{ color: item.color }} />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-text-tertiary truncate">{item.label}</span>
              </div>
              <p className="text-xl font-bold tracking-tight font-mono">{item.value}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Family Accounts Overview */}
      <section className="animate-fade-in-up stagger-2">
        <h3 className="text-xs font-bold uppercase tracking-widest text-text-tertiary mb-4">Accounts Overview</h3>
        {(!familyAccounts || familyAccounts.length === 0) ? (
          <p className="text-sm text-text-tertiary">No accounts created yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {familyAccounts.filter(acc => !acc.ownerId || acc.ownerId === user?.id).map(acc => (
              <AccountCard
                key={acc.id}
                id={acc.id}
                name={acc.name}
                type={acc.type}
                balance={acc.derivedBalance}
                currency={acc.currency}
                onClick={() => navigate(`/parent/account/${acc.id}`)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Quick Actions */}
      <section className="animate-fade-in-up stagger-3">
        <h3 className="text-xs font-bold uppercase tracking-widest text-text-tertiary mb-4">Quick Actions</h3>
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
          {[
            { icon: Users, label: 'Add Child', action: () => navigate('/parent/create-child'), color: '#f59e0b' },
            { icon: PieChart, label: 'Reports', action: () => navigate('/parent/analytics'), color: '#8b5cf6' },
            { icon: Check, label: 'Requests', action: () => navigate('/parent/requests'), color: 'var(--primary-glow)' },
            { icon: Database, label: 'Sources', action: () => navigate('/parent/sources'), color: 'var(--credit-glow)' },
          ].map((item, i) => (
            <button
              key={i}
              onClick={item.action}
              className="glass rounded-2xl p-3 flex flex-col items-center justify-center gap-2 glass-button h-24"
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-1" style={{ background: `${item.color}20` }}>
                <item.icon size={18} style={{ color: item.color }} />
              </div>
              <span className="text-[9px] font-bold tracking-wider text-text-secondary text-center leading-tight">
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </section>



      {/* Family Overview (Horizontal Swipe) */}
      <section className="animate-fade-in-up stagger-4 -mx-5 px-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-text-tertiary">Family Overview</h3>
          <button onClick={() => navigate('/parent/family')} className="text-[10px] font-bold uppercase tracking-widest text-primary-glow">
            Manage All
          </button>
        </div>
        
        {(!data?.children || data.children.length === 0) ? (
          <EmptyState 
            icon={<Users className="text-text-tertiary" size={24} />} 
            title="No Children Added" 
            description="Add your first child to start managing their finances." 
            action={<button onClick={() => navigate('/parent/create-child')} className="bg-primary hover:bg-primary-glow text-white px-6 py-3 rounded-xl font-bold text-sm transition-colors shadow-glow-primary">Add Child</button>}
          />
        ) : (
          <div className="flex overflow-x-auto hide-scrollbar gap-4 pb-4 snap-x">
            {data.children.map((child: any) => {
              const usage = Math.min(100, (child.monthlySpending / child.monthlyBudget) * 100);
              const barColor = usage >= 100 ? '#f43f5e' : usage >= 85 ? '#f97316' : usage >= 60 ? '#eab308' : '#10b981';
              
              return (
                <button
                  key={child.id}
                  onClick={() => navigate(`/parent/child/${child.id}`)}
                  className="glass rounded-[2rem] p-5 shrink-0 w-[280px] text-left glass-button snap-center"
                >
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-12 h-12 rounded-[1rem] flex items-center justify-center text-lg font-bold" style={{ background: 'var(--surface-elevated)', borderTop: '1px solid var(--border-light)' }}>
                      {child.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-bold text-base">{child.name}</h4>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-credit-glow">Active</p>
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <p className="text-[10px] text-text-tertiary uppercase tracking-widest font-bold mb-1">Current Balance</p>
                    <p className="text-2xl font-bold font-mono">{formatCurrency(child.currentBalance)}</p>
                  </div>
                  
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[10px] text-text-tertiary uppercase tracking-widest font-bold">Budget</p>
                      <p className="text-[10px] font-mono font-bold">{Math.round(usage)}% Used</p>
                    </div>
                    <div className="h-1.5 w-full rounded-full overflow-hidden bg-black/40">
                      <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${usage}%`, background: barColor }} />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Activity */}
      <section className="animate-fade-in-up stagger-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-text-tertiary">Recent Activity</h3>
          <button onClick={() => navigate('/parent/timeline')} className="text-[10px] font-bold uppercase tracking-widest text-[var(--primary-glow)]">
            View All
          </button>
        </div>
        {(!data?.recentActivity || data.recentActivity.length === 0) ? (
          <div className="glass rounded-[1.5rem] p-6 text-center">
            <Activity size={24} className="mx-auto mb-2 text-text-tertiary" />
            <p className="text-sm font-bold">No Recent Activity</p>
            <p className="text-xs text-text-tertiary mt-1">Transactions and events will appear here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {data.recentActivity.slice(0, 3).map((tx: any) => (
              <div key={tx.id} className="glass rounded-[1.5rem] p-4 flex items-center gap-4 border-l-2" style={{ borderLeftColor: tx.type === 'CREDIT' ? 'var(--credit-glow)' : 'var(--debit-glow)' }}>
                <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: tx.type === 'CREDIT' ? 'var(--credit-light)' : 'var(--debit-light)', color: tx.type === 'CREDIT' ? 'var(--credit-glow)' : 'var(--debit-glow)' }}>
                  {tx.type === 'CREDIT' ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate text-white">{tx.description || tx.category}</p>
                  <p className="text-[10px] mt-0.5 text-text-tertiary font-medium">{tx.child?.name} • {formatRelativeTime(tx.createdAt)}</p>
                </div>
                <p className="font-mono font-bold text-sm" style={{ color: tx.type === 'CREDIT' ? 'var(--credit-glow)' : 'var(--text-primary)' }}>
                  {tx.type === 'CREDIT' ? '+' : '-'}{formatCurrency(tx.amount)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  );
}
