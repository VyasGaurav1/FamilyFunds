import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFamilyLedger } from '@/hooks/useMovements';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { LoadingState } from '@/components/shared/LoadingState';
import { EmptyState } from '@/components/shared/EmptyState';
import { FileText, Search, Filter, ChevronDown, ChevronUp, ArrowRight, Activity, Calendar, X, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { FAB } from '@/components/shared/FAB';
import { SwipeableItem } from '@/components/shared/SwipeableItem';
import { PullToRefresh } from '@/components/shared/PullToRefresh';

export const FamilyLedger: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  
  const [filters, setFilters] = useState<{
    startDate?: string;
    endDate?: string;
    type?: string;
    page: number;
    limit: number;
  }>({
    type: 'ALL',
    page: 1,
    limit: 20
  });

  const { data, isLoading, error } = useFamilyLedger(filters);

  // Helper to set preset dates
  const setPresetDate = (preset: 'ALL' | 'THIS_MONTH' | 'LAST_MONTH' | 'THIS_YEAR') => {
    const now = new Date();
    let start, end;
    
    switch (preset) {
      case 'THIS_MONTH':
        start = new Date(now.getFullYear(), now.getMonth(), 1);
        end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        break;
      case 'LAST_MONTH':
        start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        end = new Date(now.getFullYear(), now.getMonth(), 0);
        break;
      case 'THIS_YEAR':
        start = new Date(now.getFullYear(), 0, 1);
        end = new Date(now.getFullYear(), 11, 31);
        break;
      case 'ALL':
      default:
        setFilters(f => ({ ...f, startDate: undefined, endDate: undefined, page: 1 }));
        return;
    }
    
    // adjust for local timezone when turning to string (yyyy-mm-dd)
    const pad = (n: number) => n.toString().padStart(2, '0');
    const startStr = `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`;
    const endStr = `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`;
    
    setFilters(f => ({ 
      ...f, 
      startDate: startStr, 
      endDate: endStr,
      page: 1
    }));
  };

  if (isLoading && !(data as any)?.movements) {
    return (
      <div className="min-h-screen page-container pb-24">
        <LoadingState type="card" count={3} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen page-container flex items-center justify-center pb-24">
        <EmptyState 
          icon="❌" 
          title="Failed to load ledger" 
          description="We couldn't load the family ledger. Please try again." 
          action={
            <button 
              onClick={() => window.location.reload()} 
              className="mt-2 px-6 py-3 bg-white/10 hover:bg-white/20 rounded-full font-semibold transition-colors"
            >
              Retry
            </button>
          }
        />
      </div>
    );
  }

  const movements = (data as any)?.movements || [];
  const pagination = (data as any)?.pagination || { page: 1, totalPages: 1 };

  const filteredMovements = movements.filter((m: any) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const sourceAcc = m.ledgerEntries?.find((e: any) => e.type === 'DEBIT')?.account?.name?.toLowerCase() || '';
    const destAcc = m.ledgerEntries?.find((e: any) => e.type === 'CREDIT')?.account?.name?.toLowerCase() || '';
    const reason = m.businessReason?.toLowerCase() || '';
    const type = m.type?.toLowerCase() || '';
    return sourceAcc.includes(q) || destAcc.includes(q) || reason.includes(q) || type.includes(q);
  });

  const handleRefresh = async () => {
    window.location.reload();
  };

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      <div className="min-h-screen bg-background pb-24 font-sans text-white animate-fade-in-up">
        <div className="pt-4 pb-6 px-6 lg:px-12 flex flex-col gap-6 max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center mb-4 border border-white/10">
                <FileText size={24} className="text-white/70" />
              </div>
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-text-primary">Family Ledger</h1>
              <p className="text-text-secondary mt-2 text-sm tracking-wide">The immutable financial history of the family.</p>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50" />
                <input 
                  type="text" 
                  placeholder="Search ledger..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-black/20 border border-white/10 rounded-full pl-9 pr-4 py-2 text-sm text-white focus:outline-none focus:border-primary-glow transition-colors w-full md:w-64"
                />
              </div>
              <button 
                onClick={() => setShowFilters(!showFilters)}
                className={`glass-button h-10 px-4 rounded-full flex items-center gap-2 transition-colors ${showFilters ? 'bg-primary-glow text-black' : 'text-white/70 hover:text-white glass-elevated'}`}
              >
                <Filter size={16} />
                <span className="text-xs font-semibold tracking-wide uppercase hidden sm:inline">
                  Filter
                </span>
              </button>
            </div>
          </div>

          {/* Inline Filters */}
          {showFilters && (
            <div className="glass rounded-[2rem] p-6 border border-white/5 animate-fade-in-up">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold">Filter Ledger</h2>
                <button onClick={() => setShowFilters(false)} className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors text-white/70">
                  <X size={16} />
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Date Filters */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-text-secondary mb-3 flex items-center gap-2">
                    <Calendar size={14} /> Date Range
                  </h3>
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <button onClick={() => setPresetDate('ALL')} className="text-[10px] uppercase font-bold py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 active:scale-95 transition-all text-white/80">All Time</button>
                    <button onClick={() => setPresetDate('THIS_MONTH')} className="text-[10px] uppercase font-bold py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 active:scale-95 transition-all text-white/80">This Month</button>
                    <button onClick={() => setPresetDate('LAST_MONTH')} className="text-[10px] uppercase font-bold py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 active:scale-95 transition-all text-white/80">Last Month</button>
                    <button onClick={() => setPresetDate('THIS_YEAR')} className="text-[10px] uppercase font-bold py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 active:scale-95 transition-all text-white/80">This Year</button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input 
                      type="date" 
                      value={filters.startDate || ''}
                      onChange={e => setFilters(f => ({ ...f, startDate: e.target.value, page: 1 }))}
                      className="bg-black/20 text-white border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-glow w-full"
                      style={{ colorScheme: 'dark' }}
                    />
                    <span className="text-text-tertiary">to</span>
                    <input 
                      type="date" 
                      value={filters.endDate || ''}
                      onChange={e => setFilters(f => ({ ...f, endDate: e.target.value, page: 1 }))}
                      className="bg-black/20 text-white border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-glow w-full"
                      style={{ colorScheme: 'dark' }}
                    />
                  </div>
                </div>

                {/* Type Filters */}
                <div className="flex flex-col justify-between">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-widest text-text-secondary mb-3">
                      Transaction Type
                    </h3>
                    <select 
                      value={filters.type || 'ALL'}
                      onChange={e => setFilters(f => ({ ...f, type: e.target.value, page: 1 }))}
                      className="bg-black/20 text-white border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary-glow w-full cursor-pointer appearance-none mb-6"
                    >
                      <option value="ALL">All Types</option>
                      <option value="INTERNAL_TRANSFER">Transfer</option>
                      <option value="CASH_DEPOSIT">Deposit</option>
                      <option value="EXPENSE">Expense</option>
                      <option value="GOAL_FUNDING">Goal Funding</option>
                    </select>
                  </div>
                  
                  <button
                    onClick={() => setShowFilters(false)}
                    className="w-full py-3.5 rounded-xl bg-primary-glow text-black font-bold text-sm active:scale-95 transition-transform"
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="glass rounded-[2rem] overflow-hidden border border-white/5 mt-4">
            {filteredMovements.length === 0 ? (
              <EmptyState 
                icon={<Activity size={32} className="text-text-tertiary" />}
                title="No records found"
                description="There are no movements matching your filters."
                action={
                  <button 
                    onClick={() => setFilters(f => ({ ...f, type: 'ALL', startDate: undefined, endDate: undefined, page: 1 }))} 
                    className="mt-2 px-6 py-3 bg-white/10 hover:bg-white/20 rounded-full font-semibold transition-colors text-sm"
                  >
                    Clear Filters
                  </button>
                }
              />
            ) : (
              <div className="divide-y" style={{ borderColor: 'var(--border-dark)' }}>
                {filteredMovements.map((movement: any) => {
                  const sourceEntry = movement.ledgerEntries?.find((e: any) => e.type === 'DEBIT');
                  const destEntry = movement.ledgerEntries?.find((e: any) => e.type === 'CREDIT');
                  const sourceName = sourceEntry?.account?.name || 'External';
                  const destName = destEntry?.account?.name || 'External';
                  const isExpanded = expandedId === movement.id;

                  return (
                    <SwipeableItem
                      key={movement.id}
                      rightAction={{
                        icon: <FileText size={24} className="text-black" />,
                        label: 'Details',
                        color: 'var(--primary-glow)',
                        onClick: () => setExpandedId(isExpanded ? null : movement.id)
                      }}
                    >
                      <div className="flex flex-col transition-colors hover:bg-white/5 bg-black/40">
                        <div 
                          className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer"
                          onClick={() => setExpandedId(isExpanded ? null : movement.id)}
                        >
                          <div className="flex items-center gap-4 flex-1">
                            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                              {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            </div>
                            <div className="flex-1">
                              <div className="flex flex-wrap items-center gap-2 mb-1">
                                <span className="text-xs font-bold px-2 py-0.5 rounded text-primary-glow bg-primary-glow/10 uppercase tracking-widest border border-primary-glow/20">
                                  {movement.type.replace('_', ' ')}
                                </span>
                                <span className="text-[10px] text-text-secondary font-medium tracking-wide">
                                  {formatDateTime(movement.createdAt)}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-sm text-text-secondary mt-2">
                                <span className="font-semibold text-white truncate max-w-[120px] sm:max-w-[200px]">{sourceName}</span>
                                <ArrowRight size={14} className="text-text-tertiary shrink-0" />
                                <span className="font-semibold text-white truncate max-w-[120px] sm:max-w-[200px]">{destName}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between md:flex-col md:items-end gap-1 pl-14 md:pl-0">
                            <span className="font-mono font-bold text-lg text-white">
                              {movement.currency === 'INR' ? '₹' : '$'}{Number(movement.amount).toFixed(2)}
                            </span>
                            <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${
                              movement.status === 'COMPLETED' ? 'text-emerald-400 bg-emerald-400/10 border border-emerald-400/20' :
                              'text-amber-400 bg-amber-400/10 border border-amber-400/20'
                            }`}>
                              {movement.status}
                            </span>
                          </div>
                        </div>

                      {/* Expanded Details */}
                      {isExpanded && (
                        <div className="px-5 pb-5 pt-2 pl-[4.5rem] md:pl-16 bg-black/20 border-t border-white/5 animate-fade-in text-sm">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                            <div>
                              <p className="text-[10px] text-text-tertiary uppercase tracking-widest mb-1">Movement ID</p>
                              <p className="font-mono text-xs text-text-secondary break-all">{movement.id}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-text-tertiary uppercase tracking-widest mb-1">Source Provider</p>
                              <p className="font-mono text-xs text-text-secondary">{movement.sourceProvider}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-text-tertiary uppercase tracking-widest mb-1">Business Reason</p>
                              <p className="font-medium text-white">{movement.businessReason}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-text-tertiary uppercase tracking-widest mb-1">Description</p>
                              <p className="text-text-secondary">{movement.description || 'No description provided'}</p>
                            </div>
                          </div>
                          
                          <div className="mt-4 pt-4 border-t border-white/5">
                            <p className="text-[10px] text-text-tertiary uppercase tracking-widest mb-3">Double-Entry Ledger Records</p>
                            <div className="space-y-2">
                              {movement.entries?.map((entry: any) => (
                                <div key={entry.id} className="flex justify-between items-center bg-white/5 px-3 py-2 rounded-lg border border-white/5">
                                  <div className="flex items-center gap-3">
                                    <span className={`text-[10px] font-bold uppercase tracking-widest ${entry.type === 'CREDIT' ? 'text-credit-glow' : 'text-debit-glow'}`}>
                                      {entry.type}
                                    </span>
                                    <span className="text-xs text-white">{entry.account?.name || entry.accountId}</span>
                                  </div>
                                  <span className="font-mono text-xs font-bold text-white">
                                    {entry.type === 'CREDIT' ? '+' : '-'}{movement.currency === 'INR' ? '₹' : '$'}{Number(entry.amount).toFixed(2)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </SwipeableItem>
                  );
                })}
              </div>
            )}
            
            {/* Pagination Controls */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between p-4 border-t border-white/5 bg-black/20">
                <button 
                  onClick={() => setFilters(f => ({ ...f, page: Math.max(1, f.page - 1) }))}
                  disabled={pagination.page <= 1}
                  className="flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-text-secondary hover:text-white disabled:opacity-30 transition-colors"
                >
                  <ChevronLeft size={16} /> Previous
                </button>
                <span className="text-xs font-medium text-text-tertiary">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button 
                  onClick={() => setFilters(f => ({ ...f, page: Math.min(pagination.totalPages, f.page + 1) }))}
                  disabled={pagination.page >= pagination.totalPages}
                  className="flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-text-secondary hover:text-white disabled:opacity-30 transition-colors"
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        </div>
        <FAB 
          icon={Plus} 
          onClick={() => navigate('/parent/transfer')} 
          label="Transfer"
        />
      </div>
    </PullToRefresh>
  );
};
