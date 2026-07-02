import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useParentDashboard } from '@/hooks/useChildren';
import { useAuthStore } from '@/stores/authStore';
import { formatCurrency } from '@/lib/utils';
import { LoadingState } from '@/components/shared/LoadingState';
import { EmptyState } from '@/components/shared/EmptyState';
import { Plus, Wallet, Search, ArrowDownUp } from 'lucide-react';

import { PullToRefresh } from '@/components/shared/PullToRefresh';
import { ActionMenuFAB } from '@/components/shared/ActionMenuFAB';
export default function ParentDashboard() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  
  const { data, isLoading, error, refetch } = useParentDashboard();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'balance' | 'spending'>('name');

  if (isLoading) {
    return (
      <div className="min-h-screen pb-24 page-container">
        <LoadingState type="card" count={3} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <EmptyState icon="❌" title="Failed to load" description="We couldn't load your dashboard. Please try again." />
      </div>
    );
  }

  
  
  // Child Scalability (Search and Sort)
  const filteredChildren = [...data.children]
    .filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'balance') return b.currentBalance - a.currentBalance;
      if (sortBy === 'spending') return b.monthlySpending - a.monthlySpending;
      return 0;
    });

  const handleRefresh = async () => {
    await refetch();
  };

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      <div className="min-h-screen pb-24 font-sans text-white relative pt-4">
        
        <div className="max-w-6xl mx-auto space-y-12 animate-fade-in-up stagger-1">

        {/* Hero Section */}
        <section className="px-6 lg:px-12 pt-4">
          <div className="glass-elevated rounded-[2rem] p-8 md:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div>
              <p className="text-sm font-medium tracking-widest uppercase mb-2" style={{ color: 'var(--text-tertiary)' }}>Total Household Balance</p>
              <h1 className="text-5xl md:text-6xl font-black tracking-tighter" style={{ color: 'var(--primary-glow)' }}>
                {formatCurrency(data.children.reduce((acc, child) => acc + child.currentBalance, 0))}
              </h1>
            </div>
            
            <div className="flex flex-row gap-6 md:gap-12 w-full md:w-auto overflow-x-auto hide-scrollbar pb-2 md:pb-0">
              <div className="shrink-0">
                <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-tertiary)' }}>Monthly Spending</p>
                <p className="text-2xl font-bold">{formatCurrency(data.children.reduce((acc, child) => acc + child.monthlySpending, 0))}</p>
              </div>
              <div className="shrink-0">
                <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-tertiary)' }}>Connected Children</p>
                <p className="text-2xl font-bold">{data.children.length}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Child Account Section */}
        <section>
          <div className="flex flex-col md:flex-row md:items-center justify-between px-6 lg:px-12 mb-6 gap-4">
            <h2 className="text-lg font-semibold tracking-tight">Asset & Liability Accounts</h2>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50" />
                <input 
                  type="text" 
                  placeholder="Search accounts..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-black/20 border border-white/10 rounded-full pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-white/30 transition-colors w-full md:w-48"
                />
              </div>
              <div className="relative">
                <select 
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="appearance-none bg-black/20 border border-white/10 rounded-full pl-4 pr-8 py-2 text-xs text-white focus:outline-none focus:border-white/30 transition-colors cursor-pointer"
                >
                  <option value="name">Sort: Name</option>
                  <option value="balance">Sort: Balance</option>
                  <option value="spending">Sort: Spending</option>
                </select>
                <ArrowDownUp size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 pointer-events-none" />
              </div>
              <button
                onClick={() => navigate('/parent/create-child')}
                className="glass-button text-xs font-semibold px-4 py-2 rounded-full flex items-center gap-2 border border-white/10"
                style={{ color: 'var(--primary-glow)', background: 'rgba(255,255,255,0.05)' }}
              >
                <Plus size={16} strokeWidth={3} /> Add
              </button>
            </div>
          </div>

          {data.children.length === 0 ? (
            <div className="mx-6 lg:mx-12 glass rounded-[2rem] p-12 text-center">
              <Wallet size={48} className="mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">No accounts yet</h3>
              <p className="text-sm mb-6 max-w-sm mx-auto" style={{ color: 'var(--text-secondary)' }}>
                Add your children to start managing their allowances and monitoring their spending.
              </p>
              <button
                onClick={() => navigate('/parent/create-child')}
                className="glass-button px-8 py-4 rounded-full font-semibold text-sm text-white"
                style={{ background: 'var(--primary)', boxShadow: 'var(--shadow-glow-primary)' }}
              >
                Create First Account
              </button>
            </div>
          ) : filteredChildren.length === 0 ? (
            <div className="mx-6 lg:mx-12 glass rounded-[2rem] p-12 text-center opacity-70">
              <p className="text-sm">No accounts found matching your search.</p>
            </div>
          ) : (
            <div className="px-6 lg:px-12 pb-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredChildren.map((child) => {
                const budgetUsage = Math.min(100, Math.max(0, (child.monthlySpending / child.monthlyBudget) * 100));
                
                // Color Logic
                let barColor = '#10b981'; // Green
                let shadowColor = 'rgba(16, 185, 129, 0.4)';
                if (budgetUsage >= 100) {
                  barColor = '#f43f5e'; // Red
                  shadowColor = 'rgba(244, 63, 94, 0.4)';
                } else if (budgetUsage >= 85) {
                  barColor = '#f97316'; // Orange
                  shadowColor = 'rgba(249, 115, 22, 0.4)';
                } else if (budgetUsage >= 60) {
                  barColor = '#eab308'; // Yellow
                  shadowColor = 'rgba(234, 179, 8, 0.4)';
                }

                return (
                  <div
                    key={child.id}
                    onClick={() => navigate(`/parent/child/${child.id}`)}
                    className="glass w-full rounded-[2rem] p-7 cursor-pointer glass-button group"
                  >
                    <div className="flex items-start justify-between mb-10">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-[1.25rem] flex items-center justify-center text-xl font-bold shadow-inner" style={{ background: 'var(--surface-elevated)', borderTop: '1px solid var(--border-light)' }}>
                          {child.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h3 className="font-bold text-lg">{child.name}</h3>
                          <p className="text-xs tracking-wider" style={{ color: 'var(--text-tertiary)' }}>@{child.username}</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-8">
                      <div>
                        <p className="text-[10px] tracking-[0.15em] uppercase mb-1" style={{ color: 'var(--text-tertiary)' }}>Current Balance</p>
                        <p className="text-4xl font-bold tracking-tighter">
                          {formatCurrency(child.currentBalance)}
                        </p>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-[11px] font-medium mb-2 uppercase tracking-wide">
                          <span style={{ color: 'var(--text-secondary)' }}>Budget</span>
                          <span style={{ color: budgetUsage >= 100 ? 'var(--debit-glow)' : 'var(--text-primary)' }}>
                            {formatCurrency(child.monthlySpending)} / {formatCurrency(child.monthlyBudget)}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.4)' }}>
                          <div 
                            className="h-full rounded-full transition-all duration-1000 ease-out"
                            style={{ 
                              width: `${budgetUsage}%`,
                              background: barColor,
                              boxShadow: `0 0 10px ${shadowColor}`
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

      </div>
    </div>
      <ActionMenuFAB 
        actions={[
          {
            icon: Plus,
            label: 'Add Account',
            description: 'Create a new child account',
            onClick: () => navigate('/parent/create-child'),
            color: 'primary'
          }
        ]}
      />
    </PullToRefresh>
  );
}
