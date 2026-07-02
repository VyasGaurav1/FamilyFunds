import { useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useChild, useUpdateChild, useChildGoals } from '@/hooks/useChildren';
import { useAccounts, type Account } from '@/hooks/useAccounts';
import { useTransactions, useTransactionStats } from '@/hooks/useTransactions';
import { AccountCard } from '@/components/AccountCard';
import { TransactionList } from '@/components/transactions/TransactionList';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis } from 'recharts';
import { EmptyState } from '@/components/shared/EmptyState';
import { LoadingState } from '@/components/shared/LoadingState';
import { formatCurrency, getInitials, DEBIT_CATEGORIES, CREDIT_CATEGORIES, formatRelativeTime } from '@/lib/utils';
import type { TransactionFilters } from '@/types';
import { 
  ChevronLeft, Wallet, TrendingUp, TrendingDown, ArrowRightLeft, 
  SlidersHorizontal, X, Snowflake, Send, Settings2, Target, Edit3
} from 'lucide-react';

const ALL_CATEGORIES = [...new Set([...CREDIT_CATEGORIES, ...DEBIT_CATEGORIES])];

export default function ChildDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'all' | 'CREDIT' | 'DEBIT'>('all');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isAdjustingBudget, setIsAdjustingBudget] = useState(false);
  const [newBudget, setNewBudget] = useState('');

  const { data: child, isLoading: childLoading } = useChild(id!);
  const updateChild = useUpdateChild();

  const handleUpdateBudget = async () => {
    if (!newBudget || isNaN(Number(newBudget))) return;
    await updateChild.mutateAsync({ id: child!.id, data: { monthlyBudget: Number(newBudget) } });
    setIsAdjustingBudget(false);
    setNewBudget('');
  };

  const filters: TransactionFilters & { startDate?: string; endDate?: string } = {
    search: search || undefined,
    category: category || undefined,
    type: activeTab !== 'all' ? activeTab : undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    page,
    limit: 50, // Get more for grouping
  };

  const { data: txData, isLoading: txLoading } = useTransactions(id!, filters);
  const { data: statsData } = useTransactionStats(id!);
  const { data: accounts, isLoading: accountsLoading } = useAccounts(id!);
  const { data: goals, isLoading: goalsLoading } = useChildGoals(id!);

  const groupedTransactions = useMemo(() => {
    if (!txData?.transactions) return {};
    
    const groups: Record<string, any[]> = {
      'Today': [],
      'Yesterday': [],
      'Earlier This Week': [],
      'Older': []
    };

    const now = new Date();
    const todayStr = now.toDateString();
    const yesterdayStr = new Date(now.getTime() - 86400000).toDateString();
    const oneWeekAgo = new Date(now.getTime() - 7 * 86400000);

    txData.transactions.forEach((tx: any) => {
      const txDate = new Date(tx.createdAt);
      if (txDate.toDateString() === todayStr) {
        groups['Today'].push(tx);
      } else if (txDate.toDateString() === yesterdayStr) {
        groups['Yesterday'].push(tx);
      } else if (txDate >= oneWeekAgo) {
        groups['Earlier This Week'].push(tx);
      } else {
        groups['Older'].push(tx);
      }
    });

    return groups;
  }, [txData]);

  if (childLoading) {
    return (
      <div className="min-h-screen">
        <div className="page-container max-w-4xl mx-auto">
          <LoadingState type="stat" count={4} className="mb-6" />
          <LoadingState type="list" count={5} />
        </div>
      </div>
    );
  }

  if (!child) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <EmptyState icon="🔍" title="Child not found" description="This child account doesn't exist or you don't have access." />
      </div>
    );
  }

  const budgetUsage = Math.min(100, Math.max(0, (child.monthlySpending / child.monthlyBudget) * 100));
  let barColor = '#10b981';
  let shadowColor = 'rgba(16, 185, 129, 0.4)';
  if (budgetUsage >= 100) { barColor = '#f43f5e'; shadowColor = 'rgba(244, 63, 94, 0.4)'; }
  else if (budgetUsage >= 85) { barColor = '#f97316'; shadowColor = 'rgba(249, 115, 22, 0.4)'; }
  else if (budgetUsage >= 60) { barColor = '#eab308'; shadowColor = 'rgba(234, 179, 8, 0.4)'; }

  const CHART_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

  // Use real weekly spending data from backend
  const weeklyData = statsData?.weeklySpending || [
    { name: 'Week 1', spent: 0 },
    { name: 'Week 2', spent: 0 },
    { name: 'Week 3', spent: 0 },
    { name: 'Week 4+', spent: 0 },
  ];

  return (
    <div className="min-h-screen pb-24 font-sans text-white">
      <div className="max-w-4xl mx-auto px-5 pt-4">
        
        {/* Top Header & Quick Actions */}
        <div className="animate-fade-in-up mb-8">
          <div className="flex items-start justify-between mb-8">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate(-1)}
                className="w-10 h-10 rounded-full flex items-center justify-center transition-colors shrink-0 glass hover:bg-white/10"
              >
                <ChevronLeft size={20} />
              </button>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="w-16 h-16 rounded-[1.25rem] flex items-center justify-center text-2xl font-bold shadow-inner" style={{ background: 'var(--surface-elevated)', borderTop: '1px solid var(--border-light)' }}>
                    {getInitials(child.name)}
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-credit-glow rounded-full border-2 border-background" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">{child.name}</h1>
                  <p className="text-sm mt-0.5 text-text-tertiary">@{child.username}</p>
                </div>
              </div>
            </div>
            
            <button className="w-10 h-10 rounded-full flex items-center justify-center glass hover:bg-white/10 text-text-secondary transition-colors">
              <Edit3 size={18} />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <button 
              onClick={async () => {
                await updateChild.mutateAsync({ id: child!.id, data: { isFrozen: !child.isFrozen } });
              }}
              className={`glass rounded-[1.5rem] p-4 flex flex-col items-center justify-center gap-2 transition-colors ${child.isFrozen ? 'bg-red-500/20 hover:bg-red-500/30' : 'hover:bg-white/5'}`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${child.isFrozen ? 'bg-red-500/30 text-red-500' : 'bg-white/10 text-white'}`}>
                <Snowflake size={18} />
              </div>
              <span className={`text-[10px] font-bold uppercase tracking-widest ${child.isFrozen ? 'text-red-400' : 'text-text-secondary'}`}>
                {child.isFrozen ? 'Unfreeze' : 'Freeze Card'}
              </span>
            </button>
            <button 
              onClick={() => navigate(`/parent/transfer?childId=${child.id}`)}
              className="glass rounded-[1.5rem] p-4 flex flex-col items-center justify-center gap-2 hover:bg-white/5 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-credit-glow/20 flex items-center justify-center text-credit-glow">
                <Send size={18} />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-text-secondary">Send Money</span>
            </button>
            {isAdjustingBudget ? (
              <div className="glass rounded-[1.5rem] p-4 flex flex-col items-center justify-center gap-2 relative">
                <input 
                  autoFocus
                  type="number"
                  value={newBudget}
                  onChange={e => setNewBudget(e.target.value)}
                  placeholder="New Budget"
                  className="bg-black/20 border border-white/10 rounded-lg w-full text-center text-xs py-1.5 focus:outline-none focus:border-primary-glow"
                  onKeyDown={e => { if (e.key === 'Enter') handleUpdateBudget(); else if (e.key === 'Escape') setIsAdjustingBudget(false); }}
                />
                <div className="flex gap-2 mt-1 w-full">
                  <button onClick={() => setIsAdjustingBudget(false)} className="flex-1 text-[9px] text-text-secondary bg-white/5 py-1 rounded">Cancel</button>
                  <button onClick={handleUpdateBudget} className="flex-1 text-[9px] text-black bg-primary-glow font-bold py-1 rounded">Save</button>
                </div>
              </div>
            ) : (
              <button 
                onClick={() => { setIsAdjustingBudget(true); setNewBudget(child.monthlyBudget.toString()); }}
                className="glass rounded-[1.5rem] p-4 flex flex-col items-center justify-center gap-2 hover:bg-white/5 transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-primary-glow/20 flex items-center justify-center text-primary-glow">
                  <Settings2 size={18} />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-text-secondary">Adjust Budget</span>
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Goal Progress */}
        {goals && goals.length > 0 && (
          <div className="space-y-4 mb-8 animate-fade-in-up stagger-1">
            {goals.map((goal: any) => {
              const progress = Math.min(100, (Number(goal.currentAmount) / Number(goal.targetAmount)) * 100);
              return (
                <div key={goal.id} className="glass-elevated rounded-[2rem] p-6 flex items-center gap-6 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-primary-glow/10 blur-[40px] rounded-full pointer-events-none" />
                  <div className="w-16 h-16 rounded-[1.25rem] bg-black/40 border border-white/5 flex items-center justify-center shrink-0">
                    <Target size={28} className="text-primary-glow" />
                  </div>
                  <div className="flex-1 relative z-10">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h3 className="text-lg font-bold">{goal.name}</h3>
                        <p className="text-xs text-text-tertiary">{goal.isCompleted ? 'Completed Goal' : 'Savings Goal'}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-mono font-bold">{formatCurrency(Number(goal.currentAmount))}</p>
                        <p className="text-[10px] uppercase tracking-widest text-text-tertiary font-bold">of {formatCurrency(Number(goal.targetAmount))}</p>
                      </div>
                    </div>
                    <div className="h-2 w-full bg-black/40 rounded-full overflow-hidden">
                      <div className="h-full bg-primary-glow transition-all rounded-full" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}


        {/* Dashboard Intelligence Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 animate-fade-in-up stagger-2">
          {/* Budget & Balance Widget */}
          <div className="glass rounded-[2rem] p-6">
            <h3 className="text-sm font-bold tracking-tight mb-6">Current Balance & Budget</h3>
            <div className="flex items-end justify-between mb-4 border-b border-white/5 pb-4">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-text-tertiary font-bold mb-1">Balance</p>
                <p className="text-3xl font-bold font-mono tracking-tighter">
                  {formatCurrency(child.currentBalance)}
                </p>
              </div>
              <Wallet size={24} className="text-primary-glow" />
            </div>
            
            <div className="flex items-end justify-between mb-2 mt-4">
              <div>
                <p className="text-xl font-bold font-mono tracking-tighter" style={{ color: budgetUsage >= 100 ? 'var(--debit-glow)' : 'var(--text-primary)' }}>
                  {formatCurrency(child.monthlySpending)}
                </p>
                <p className="text-[10px] uppercase tracking-widest mt-1 text-text-tertiary">
                  of {formatCurrency(child.monthlyBudget)} limit
                </p>
              </div>
              <span className="text-xl font-bold font-mono" style={{ color: barColor }}>
                {Math.round(budgetUsage)}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full overflow-hidden mt-2 bg-black/40">
              <div 
                className="h-full rounded-full transition-all duration-1000 ease-out"
                style={{ width: `${budgetUsage}%`, background: barColor, boxShadow: `0 0 10px ${shadowColor}` }}
              />
            </div>
          </div>

          {/* Weekly Spending Trend */}
          <div className="glass rounded-[2rem] p-6 flex flex-col">
            <h3 className="text-sm font-bold tracking-tight mb-4">Weekly Spending Trend</h3>
            <div className="flex-1 flex items-center justify-center min-h-[160px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" stroke="rgba(255,255,255,0.2)" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="rgba(255,255,255,0.2)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip 
                    formatter={(value: any) => formatCurrency(Number(value))}
                    contentStyle={{ background: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '1rem' }}
                    itemStyle={{ color: 'white', fontSize: '12px', fontWeight: 'bold' }}
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  />
                  <Bar dataKey="spent" fill="var(--primary-glow)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="flex items-center gap-3 mb-6 animate-fade-in-up stagger-3">
          <div className="flex-1 relative">
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search transactions..."
              className="w-full pl-5 pr-4 py-3.5 rounded-[1.25rem] text-sm outline-none transition-all duration-300 placeholder:text-white/20 glass"
            />
          </div>
          <button
            onClick={() => setIsFilterOpen(true)}
            className={`glass-button h-[52px] px-5 rounded-[1.25rem] flex items-center justify-center gap-2 transition-all duration-300 ${category || startDate || endDate ? 'text-primary-glow border-primary-glow/30 shadow-[0_0_15px_rgba(59,130,246,0.3)]' : 'text-white/70 hover:text-white glass'}`}
          >
            <SlidersHorizontal size={18} />
            <span className="text-sm font-semibold hidden sm:block">Filters</span>
          </button>
        </div>

        {/* Grouped Transaction List */}
        <div className="animate-fade-in-up stagger-4">
          {txLoading ? (
            <LoadingState type="list" count={5} />
          ) : txData && txData.transactions.length > 0 ? (
            <div className="space-y-6">
              {Object.entries(groupedTransactions).map(([group, transactions]) => {
                if (transactions.length === 0) return null;
                return (
                  <div key={group}>
                    <h3 className="text-xs font-bold uppercase tracking-widest text-text-tertiary mb-3 pl-2">{group}</h3>
                    <TransactionList transactions={transactions} />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="glass rounded-[2rem] p-12 text-center opacity-50">
              <Wallet size={48} className="mx-auto mb-4" />
              <p className="text-sm font-medium">No transactions found.</p>
            </div>
          )}
        </div>
      </div>
      
      {/* Sliding Glass Filter Drawer */}
      {isFilterOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsFilterOpen(false)} />
          
          <div className="relative w-full max-w-sm h-full flex flex-col animate-slide-in-right" style={{ background: 'var(--surface)', borderLeft: '1px solid var(--border-light)' }}>
            <div className="p-6 flex items-center justify-between border-b" style={{ borderColor: 'var(--border-dark)' }}>
              <h2 className="text-lg font-bold tracking-tight">Filters</h2>
              <button onClick={() => setIsFilterOpen(false)} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              
              {/* Type Tabs */}
              <div>
                <label className="block text-[10px] uppercase tracking-widest font-semibold mb-3" style={{ color: 'var(--text-tertiary)' }}>Transaction Type</label>
                <div className="flex gap-2">
                  {(['all', 'CREDIT', 'DEBIT'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => { setActiveTab(tab); setPage(1); }}
                      className="flex-1 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300"
                      style={{
                        background: activeTab === tab
                          ? tab === 'CREDIT' ? 'var(--credit-light)' : tab === 'DEBIT' ? 'var(--debit-light)' : 'rgba(255,255,255,0.1)'
                          : 'transparent',
                        color: activeTab === tab
                          ? tab === 'CREDIT' ? 'var(--credit-glow)' : tab === 'DEBIT' ? 'var(--debit-glow)' : 'var(--text-primary)'
                          : 'var(--text-secondary)',
                        border: `1px solid ${activeTab === tab ? (tab === 'CREDIT' ? 'rgba(52,211,153,0.3)' : tab === 'DEBIT' ? 'rgba(251,113,133,0.3)' : 'rgba(255,255,255,0.2)') : 'var(--border-dark)'}`,
                      }}
                    >
                      {tab === 'all' ? 'All' : tab === 'CREDIT' ? 'Income' : 'Expense'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category */}
              <div>
                <label className="block text-[10px] uppercase tracking-widest font-semibold mb-3" style={{ color: 'var(--text-tertiary)' }}>Category</label>
                <select
                  value={category}
                  onChange={(e) => { setCategory(e.target.value); setPage(1); }}
                  className="w-full px-5 py-3.5 rounded-[1.25rem] text-sm outline-none cursor-pointer appearance-none"
                  style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid var(--border-dark)', color: 'var(--text-primary)' }}
                >
                  <option value="">Any Category</option>
                  {ALL_CATEGORIES.map((c) => (
                    <option key={c} value={c} className="bg-black text-white">{c}</option>
                  ))}
                </select>
              </div>

              {/* Date Range */}
              <div>
                <label className="block text-[10px] uppercase tracking-widest font-semibold mb-3" style={{ color: 'var(--text-tertiary)' }}>Date Range</label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[9px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-tertiary)' }}>From</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
                      className="w-full px-4 py-3 rounded-xl text-xs outline-none"
                      style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid var(--border-dark)', color: 'var(--text-primary)' }}
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-tertiary)' }}>To</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
                      className="w-full px-4 py-3 rounded-xl text-xs outline-none"
                      style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid var(--border-dark)', color: 'var(--text-primary)' }}
                    />
                  </div>
                </div>
              </div>

            </div>

            <div className="p-6 border-t" style={{ borderColor: 'var(--border-dark)' }}>
              <button
                onClick={() => { setCategory(''); setStartDate(''); setEndDate(''); setActiveTab('all'); setPage(1); }}
                className="w-full py-3.5 rounded-xl text-sm font-bold uppercase tracking-wider transition-all hover:bg-white/5 mb-3"
                style={{ color: 'var(--text-secondary)', border: '1px solid var(--border-dark)' }}
              >
                Clear Filters
              </button>
              <button
                onClick={() => setIsFilterOpen(false)}
                className="w-full py-3.5 rounded-xl text-sm font-bold uppercase tracking-wider transition-all"
                style={{ background: 'var(--primary-glow)', color: 'black', boxShadow: 'var(--shadow-glow-primary)' }}
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
