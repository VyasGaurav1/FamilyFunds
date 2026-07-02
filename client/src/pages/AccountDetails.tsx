import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { formatCurrency, formatRelativeTime } from '@/lib/utils';
import { LoadingState } from '@/components/shared/LoadingState';
import { EmptyState } from '@/components/shared/EmptyState';
import { ChevronLeft, Wallet, ArrowDownRight, ArrowUpRight, Activity } from 'lucide-react';
import { ActionMenuFAB } from '@/components/shared/ActionMenuFAB';
import { PullToRefresh } from '@/components/shared/PullToRefresh';

export const AccountDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const { data: account, isLoading: accLoading } = useQuery({
    queryKey: ['account', id],
    queryFn: async () => {
      const res = await api.get(`/accounts/${id}`);
      return res.data.data;
    }
  });

  const { data: ledger, isLoading: ledgerLoading } = useQuery({
    queryKey: ['ledger', id],
    queryFn: async () => {
      const res = await api.get(`/accounts/${id}/ledger`);
      return res.data.data;
    }
  });

  if (accLoading) {
    return (
      <div className="min-h-screen page-container pb-24">
        <LoadingState type="stat" count={1} className="mb-6" />
        <LoadingState type="list" count={5} />
      </div>
    );
  }

  if (!account) {
    return (
      <div className="min-h-screen page-container flex items-center justify-center pb-24">
        <EmptyState icon="🏦" title="Account not found" description="This account doesn't exist or you don't have access to it." />
      </div>
    );
  }

  const handleRefresh = async () => {
    window.location.reload();
  };

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      <div className="min-h-screen bg-background pb-24 font-sans text-white animate-fade-in-up">
        <div className="pt-4 pb-6 px-6 lg:px-12 flex flex-col gap-6 max-w-4xl mx-auto">
          <div className="flex items-center gap-4 mb-4">
            <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-full glass flex items-center justify-center hover:bg-white/10 transition-colors">
              <ChevronLeft size={20} />
            </button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-text-primary">{account.name}</h1>
              <p className="text-sm text-text-tertiary uppercase tracking-widest font-semibold">{account.classification}</p>
            </div>
          </div>

          {/* Account Balance Card */}
          <div className="glass rounded-[2rem] p-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-primary-glow/10 blur-3xl rounded-full -translate-y-1/2 translate-x-1/2" />
            <div className="flex justify-between items-start relative z-10">
              <div>
                <p className="text-[10px] text-text-tertiary uppercase tracking-widest font-bold mb-2">Available Balance</p>
                <p className="text-5xl font-mono font-bold text-white tracking-tighter">
                  {account.currency === 'INR' ? '₹' : '$'}{Number(account.derivedBalance).toFixed(2)}
                </p>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
                <Wallet size={24} className="text-primary-glow" />
              </div>
            </div>
          </div>



          {/* Account Ledger */}
          <div className="mt-8">
            <h2 className="text-xs font-bold uppercase tracking-widest text-text-tertiary mb-4 px-2">Account Ledger</h2>
            <div className="glass rounded-[2rem] overflow-hidden border border-white/5">
              {ledgerLoading ? (
                <LoadingState type="list" count={5} />
              ) : !ledger || ledger.length === 0 ? (
                <div className="p-12 text-center opacity-50">
                  <Activity size={32} className="mx-auto mb-3 text-text-tertiary" />
                  <p className="text-sm font-medium">No ledger entries.</p>
                </div>
              ) : (
                <div className="divide-y" style={{ borderColor: 'var(--border-dark)' }}>
                  {ledger.map((entry: any) => (
                    <div key={entry.id} className="p-5 flex items-center justify-between hover:bg-white/5 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-[1.25rem] flex items-center justify-center shrink-0 border border-white/5"
                             style={{ 
                               background: entry.type === 'CREDIT' ? 'var(--credit-light)' : 'var(--debit-light)',
                             }}>
                          {entry.type === 'CREDIT' ? (
                            <ArrowDownRight size={20} className="text-credit-glow" />
                          ) : (
                            <ArrowUpRight size={20} className="text-debit-glow" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded text-white ${entry.type === 'CREDIT' ? 'bg-credit-glow/20' : 'bg-debit-glow/20'}`}>
                              {entry.type}
                            </span>
                            <span className="text-xs text-text-tertiary uppercase tracking-widest font-medium">
                              {formatRelativeTime(entry.timestamp)}
                            </span>
                          </div>
                          <p className="font-semibold text-sm text-white">
                            {entry.movement?.businessReason || 'Money Movement'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right pl-4">
                        <p className="font-mono font-bold text-lg" style={{ color: entry.type === 'CREDIT' ? 'var(--credit-glow)' : 'var(--text-primary)' }}>
                          {entry.type === 'CREDIT' ? '+' : '-'}{account.currency === 'INR' ? '₹' : '$'}{Number(entry.amount).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          {account.type === 'CASH_WALLET' && user?.role === 'child' && (
            <ActionMenuFAB
              actions={[
                { label: 'Add Cash', icon: ArrowDownRight, color: 'credit', onClick: () => navigate(`/child/add-credit?accountId=${account.id}`) },
                { label: 'Spend Cash', icon: ArrowUpRight, color: 'debit', onClick: () => navigate(`/child/add-debit?accountId=${account.id}`) }
              ]}
            />
          )}
        </div>
      </div>
    </PullToRefresh>
  );
};
