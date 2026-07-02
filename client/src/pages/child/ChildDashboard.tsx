import { useNavigate } from 'react-router-dom';
import { useChildDashboard } from '@/hooks/useChildren';
import { useAuthStore } from '@/stores/authStore';
import { useAccounts, type Account } from '@/hooks/useAccounts';
import { AccountCard } from '@/components/AccountCard';
import { useLogout } from '@/hooks/useAuth';
import { formatCurrency, formatRelativeTime } from '@/lib/utils';
import { LoadingState } from '@/components/shared/LoadingState';
import { PullToRefresh } from '@/components/shared/PullToRefresh';
import { FAB } from '@/components/shared/FAB';
import { EmptyState } from '@/components/shared/EmptyState';
import { ActionMenuFAB } from '@/components/shared/ActionMenuFAB';
import { LogOut, ArrowDownLeft, ArrowUpRight, ArrowDownUp, Wallet, Utensils, Car, ShoppingBag, Gift, Film, Book, HelpCircle, Flame, Target, CheckCircle2, TrendingDown } from 'lucide-react';

const getCategoryIcon = (category: string) => {
  switch (category.toLowerCase()) {
    case 'food': return <Utensils size={20} />;
    case 'travel': return <Car size={20} />;
    case 'shopping': return <ShoppingBag size={20} />;
    case 'gift': return <Gift size={20} />;
    case 'entertainment': return <Film size={20} />;
    case 'education': return <Book size={20} />;
    default: return <HelpCircle size={20} />;
  }
};

export default function ChildDashboard() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const logout = useLogout();
  
  const { data, isLoading, error } = useChildDashboard();
  const { data: accounts, isLoading: accountsLoading } = useAccounts(user?.id || '');

  if (isLoading) {
    return (
      <div className="min-h-screen">
        <div className="page-container max-w-md mx-auto">
          <LoadingState type="card" count={1} />
          <LoadingState type="stat" count={1} />
          <LoadingState type="list" count={4} />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <EmptyState icon="❌" title="Failed to load" description="We couldn't load your dashboard. Please try again." />
      </div>
    );
  }

  const budgetUsage = Math.min(100, Math.max(0, (data.monthlySpending / data.monthlyBudget) * 100));
  
  let ringColor = '#10b981'; // Green
  let statusText = 'Good Job';
  let statusColor = 'var(--credit-glow)';
  let statusIcon = <CheckCircle2 size={16} />;

  if (budgetUsage >= 100) {
    ringColor = '#f43f5e'; // Red
    statusText = 'Over Budget';
    statusColor = 'var(--debit-glow)';
    statusIcon = <TrendingDown size={16} />;
  } else if (budgetUsage >= 85) {
    ringColor = '#f97316'; // Orange
    statusText = 'Budget Warning';
    statusColor = '#f97316';
  } else if (budgetUsage >= 60) {

    ringColor = '#eab308'; // Yellow
    statusText = 'On Track';
    statusColor = '#eab308';
  }
  
  // Calculate mock daily/weekly spending from recent transactions
  const now = new Date();
  const todaySpending = data.recentTransactions
    .filter((t: any) => t.type === 'DEBIT' && new Date(t.createdAt).toDateString() === now.toDateString())
    .reduce((acc: number, t: any) => acc + t.amount, 0);

  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const weeklySpending = data.recentTransactions
    .filter((t: any) => t.type === 'DEBIT' && new Date(t.createdAt) >= oneWeekAgo)
    .reduce((acc: number, t: any) => acc + t.amount, 0);

  const handleRefresh = async () => {
    // We can refetch or just reload page since we don't have refetch exported directly from useChildDashboard in this snippet,
    // let's just do a window.location.reload() for now or we can assume there's a refetch if we check useChildDashboard.
    // Actually, react-query will refetch on window focus, but let's just do a simple reload or use the queryClient.
    window.location.reload();
  };

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      <div className="min-h-screen pb-24 font-sans text-white">
        {/* Top Header & Digital Wallet Card */}
        <div className="pt-6 px-4 sm:px-6 animate-fade-in-up">
          <div className="max-w-md mx-auto">
            
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[1rem] flex items-center justify-center text-lg font-bold glass">
                  {user?.name.charAt(0).toUpperCase()}
                </div>
                <p className="text-sm font-bold" style={{ color: 'var(--text-secondary)' }}>
                  Hi, {user?.name.split(' ')[0]}
                </p>
              </div>
              <button
                onClick={logout}
                className="glass-button w-10 h-10 rounded-[1rem] flex items-center justify-center text-white/70 hover:text-white glass"
              >
                <LogOut size={18} />
              </button>
            </div>

            <div className="glass-elevated rounded-[2.5rem] p-8 relative overflow-hidden mb-6">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary-glow/10 blur-[50px] rounded-full pointer-events-none" />

              <div className="relative z-10 flex flex-col items-center text-center">
                <p className="text-[10px] tracking-[0.2em] uppercase mb-2 font-bold" style={{ color: 'var(--text-tertiary)' }}>Total Balance</p>
                <h1 className="text-6xl font-bold tracking-tighter mb-6" style={{ color: 'var(--text-primary)' }}>
                  {formatCurrency(accounts?.reduce((sum, acc) => sum + Number(acc.derivedBalance), 0) || 0)}
                </h1>
                
                <div className="w-full flex items-center gap-3 bg-black/20 p-4 rounded-2xl border border-white/5">
                  <div className="flex-1 text-left">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[10px] uppercase tracking-widest font-bold text-text-tertiary">Budget</p>
                      <p className="text-[10px] font-mono font-bold">{Math.round(budgetUsage)}%</p>
                    </div>
                    <div className="h-1.5 w-full rounded-full overflow-hidden bg-black/40">
                      <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${budgetUsage}%`, background: ringColor }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Today's Status & Streak */}
            <div className="grid grid-cols-2 gap-3 mb-6 animate-fade-in-up stagger-1">
              <div className="glass rounded-[1.5rem] p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: `${statusColor}20`, color: statusColor }}>
                  {statusIcon}
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest font-bold text-text-tertiary mb-0.5">Status</p>
                  <p className="text-sm font-bold truncate" style={{ color: statusColor }}>{statusText}</p>
                </div>
              </div>
              
              <div className="glass rounded-[1.5rem] p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-orange-500/20 text-orange-500">
                  <Flame size={18} />
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest font-bold text-text-tertiary mb-0.5">Streak</p>
                  <p className="text-sm font-bold text-white">{data.streak !== undefined ? `${data.streak} Days` : '0 Days'}</p>
                </div>
              </div>
            </div>

            {/* Spending Summary */}
            <div className="grid grid-cols-2 gap-3 mb-6 animate-fade-in-up stagger-2">
              <div className="glass rounded-[1.5rem] p-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-16 h-16 bg-white/5 blur-xl rounded-full" />
                <p className="text-[10px] tracking-widest uppercase mb-1 font-bold" style={{ color: 'var(--text-tertiary)' }}>Today's Spend</p>
                <p className="text-xl font-bold font-mono text-white">{formatCurrency(todaySpending)}</p>
              </div>
              <div className="glass rounded-[1.5rem] p-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-16 h-16 bg-white/5 blur-xl rounded-full" />
                <p className="text-[10px] tracking-widest uppercase mb-1 font-bold" style={{ color: 'var(--text-tertiary)' }}>Weekly Spend</p>
                <p className="text-xl font-bold font-mono text-white">{formatCurrency(weeklySpending)}</p>
              </div>
            </div>

            {/* Current Goal */}
            {data.activeGoals && data.activeGoals.length > 0 ? (
              <div 
                onClick={() => navigate('/child/goals')}
                className="glass rounded-[1.5rem] p-5 mb-8 flex items-center gap-4 animate-fade-in-up stagger-2 cursor-pointer hover:bg-white/5 transition-colors border border-transparent hover:border-white/10"
              >
                <div className="w-12 h-12 rounded-[1rem] flex items-center justify-center shrink-0" style={{ background: 'var(--credit-light)' }}>
                  <Target size={20} className="text-[var(--credit-glow)]" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-bold text-sm">{data.activeGoals[0].name}</p>
                    <p className="text-xs font-mono font-bold text-[var(--credit-glow)]">
                      {Math.min(100, (Number(data.activeGoals[0].currentAmount) / Number(data.activeGoals[0].targetAmount)) * 100).toFixed(0)}%
                    </p>
                  </div>
                  <div className="h-1.5 w-full rounded-full overflow-hidden bg-black/40">
                    <div 
                      className="h-full rounded-full transition-all duration-1000 bg-[var(--credit-glow)]" 
                      style={{ width: `${Math.min(100, (Number(data.activeGoals[0].currentAmount) / Number(data.activeGoals[0].targetAmount)) * 100)}%` }} 
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div 
                onClick={() => navigate('/child/goals')}
                className="glass rounded-[1.5rem] p-5 mb-8 flex items-center gap-4 animate-fade-in-up stagger-2 cursor-pointer hover:bg-white/5 transition-colors border border-dashed border-white/20"
              >
                <div className="w-12 h-12 rounded-[1rem] bg-white/5 flex items-center justify-center shrink-0">
                  <Target size={20} className="text-white/50" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-sm text-white/70">Set a Savings Goal</p>
                  <p className="text-[10px] uppercase tracking-widest text-text-tertiary font-bold mt-1">Start saving for something special!</p>
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="grid grid-cols-4 gap-3 mb-8 animate-fade-in-up stagger-3">
              <button
                onClick={() => navigate('/child/add-credit')}
                className="glass-button flex flex-col items-center justify-center gap-2 p-3 rounded-[1.25rem] transition-all"
                style={{ background: 'var(--credit-light)', borderTop: '1px solid rgba(52, 211, 153, 0.2)' }}
              >
                <ArrowDownLeft size={18} className="text-credit-glow" strokeWidth={2.5} />
                <span className="text-[10px] font-bold tracking-wider uppercase text-credit-glow">Income</span>
              </button>
              <button
                onClick={() => navigate('/child/add-debit')}
                className="glass-button flex flex-col items-center justify-center gap-2 p-3 rounded-[1.25rem] transition-all"
                style={{ background: 'var(--debit-light)', borderTop: '1px solid rgba(251, 113, 133, 0.2)' }}
              >
                <ArrowUpRight size={18} className="text-debit-glow" strokeWidth={2.5} />
                <span className="text-[10px] font-bold tracking-wider uppercase text-debit-glow">Expense</span>
              </button>
              <button
                onClick={() => navigate('/child/transfer')}
                className="glass-button flex flex-col items-center justify-center gap-2 p-3 rounded-[1.25rem] transition-all"
                style={{ background: 'var(--primary-light)', borderTop: '1px solid rgba(139, 92, 246, 0.2)' }}
              >
                <ArrowDownUp size={18} className="text-primary-glow" strokeWidth={2.5} />
                <span className="text-[10px] font-bold tracking-wider uppercase text-primary-glow">Send</span>
              </button>
              <button
                onClick={() => navigate('/child/requests')}
                className="glass-button flex flex-col items-center justify-center gap-2 p-3 rounded-[1.25rem] transition-all"
                style={{ background: 'rgba(255,255,255,0.1)', borderTop: '1px solid rgba(255,255,255,0.2)' }}
              >
                <CheckCircle2 size={18} className="text-white" strokeWidth={2.5} />
                <span className="text-[10px] font-bold tracking-wider uppercase text-white">Requests</span>
              </button>
            </div>

            {/* Accounts Grid */}
            <div className="mb-8 animate-fade-in-up stagger-3">
              <h3 className="text-xs font-bold uppercase tracking-widest text-text-tertiary mb-4 px-2">Your Accounts</h3>
              {(!accounts || accounts.length === 0) ? (
                <p className="text-sm text-text-tertiary px-2">No accounts created yet.</p>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {accounts.map(acc => (
                    <AccountCard
                      key={acc.id}
                      id={acc.id}
                      name={acc.name}
                      type={acc.type}
                      balance={acc.derivedBalance}
                      currency={acc.currency}
                      onClick={() => navigate(`/child/account/${acc.id}`)}
                    />
                  ))}
                </div>
              )}
            </div>


            {/* Recent Activity */}
            <section className="animate-fade-in-up stagger-4">
              <h2 className="text-xs font-bold uppercase tracking-widest text-text-tertiary mb-4 px-2">Recent Activity</h2>

              <div className="glass rounded-[2rem] overflow-hidden">
                {!data.recentTransactions || data.recentTransactions.length === 0 ? (
                  <EmptyState 
                    icon={<Wallet size={32} className="text-text-tertiary" />} 
                    title="No Transactions" 
                    description="Your recent activity will appear here." 
                  />
                ) : (
                  <div className="divide-y" style={{ borderColor: 'var(--border-dark)' }}>
                    {data.recentTransactions.map((tx: any) => (
                      <div key={tx.id} className="p-4 sm:p-5 flex items-center justify-between hover:bg-white/5 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-[1.25rem] flex items-center justify-center shrink-0"
                               style={{ 
                                 background: tx.type === 'CREDIT' ? 'var(--credit-light)' : 'var(--debit-light)',
                                 color: tx.type === 'CREDIT' ? 'var(--credit-glow)' : 'var(--debit-glow)',
                                 borderTop: '1px solid rgba(255,255,255,0.1)'
                               }}>
                            {getCategoryIcon(tx.category)}
                          </div>
                          <div>
                            <p className="font-bold text-sm text-white">{tx.category}</p>
                            <p className="text-[10px] mt-0.5 font-medium uppercase tracking-wider" style={{ color: 'var(--text-tertiary)' }}>
                              {formatRelativeTime(tx.createdAt)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right pl-4">
                          <p className="font-mono font-bold text-sm" style={{ color: tx.type === 'CREDIT' ? 'var(--credit-glow)' : 'var(--text-primary)' }}>
                            {tx.type === 'CREDIT' ? '+' : '-'}{formatCurrency(tx.amount)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

          </div>
        </div>
        
        <ActionMenuFAB 
          actions={[
            { label: 'Receive Money', icon: ArrowDownLeft, color: 'credit', onClick: () => navigate('/child/add-credit') },
            { label: 'Spend Cash', icon: ArrowUpRight, color: 'debit', onClick: () => navigate('/child/add-debit') },
            { label: 'Transfer Money', icon: ArrowDownUp, color: 'primary', onClick: () => navigate('/child/transfer') },
            { label: 'Fund Goal', icon: Target, color: 'secondary', onClick: () => navigate('/child/goals') },
          ]}
        />
      </div>
    </PullToRefresh>
  );
}
