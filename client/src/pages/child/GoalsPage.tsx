import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Target, Plus, CheckCircle2, ChevronRight, Coins } from 'lucide-react';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import type { Goal } from '@/types';
import { LoadingState } from '@/components/shared/LoadingState';
import { ActionMenuFAB } from '@/components/shared/ActionMenuFAB';
import { PullToRefresh } from '@/components/shared/PullToRefresh';

export default function GoalsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isFundModalOpen, setIsFundModalOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  const [amountToFund, setAmountToFund] = useState('');
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');

  const { data: goals, isLoading } = useQuery<Goal[]>({
    queryKey: ['goals'],
    queryFn: async () => {
      const res = await api.get('/goals');
      return res.data;
    },
  });

  const createGoalMutation = useMutation({
    mutationFn: async () => {
      await api.post('/goals', {
        name: newGoalName,
        targetAmount: Number(newGoalTarget),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['childDashboard'] });
      setIsAddModalOpen(false);
      setNewGoalName('');
      setNewGoalTarget('');
    }
  });

  const fundGoalMutation = useMutation({
    mutationFn: async (amount: number) => {
      if (!selectedGoal) return;
      await api.post(`/goals/${selectedGoal.id}/fund`, { amount });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['childDashboard'] });
      setIsFundModalOpen(false);
      setSelectedGoal(null);
      setAmountToFund('');
    }
  });

  const activeGoals = goals?.filter(g => !g.isCompleted) || [];
  const completedGoals = goals?.filter(g => g.isCompleted) || [];

  if (isLoading) {
    return (
      <div className="page-container max-w-md mx-auto pt-6">
        <LoadingState type="list" count={4} />
      </div>
    );
  }

  const handleRefresh = async () => {
    window.location.reload();
  };

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      <div className="min-h-screen pb-24 font-sans text-white">
        <div className="pt-6 px-4 sm:px-6 animate-fade-in-up">
          <div className="max-w-md mx-auto">
            {/* Header */}
            <div className="flex items-center gap-4 mb-8">
              <button
                onClick={() => navigate(-1)}
                className="w-10 h-10 rounded-full glass flex items-center justify-center hover:bg-white/10 transition-colors"
              >
                <ArrowLeft size={20} />
              </button>
              <h1 className="text-2xl font-bold text-white tracking-tight">Savings Goals</h1>
            </div>

            <button
              onClick={() => setIsAddModalOpen(true)}
              className="w-full glass rounded-[1.25rem] p-4 mb-8 flex items-center justify-center gap-2 hover:bg-white/10 transition-all border border-dashed border-white/20"
            >
              <Plus size={20} className="text-[var(--credit-glow)]" />
              <span className="font-bold text-[var(--credit-glow)]">Create New Goal</span>
            </button>

            {/* Active Goals */}
            <h2 className="text-[10px] uppercase tracking-widest font-bold text-text-tertiary mb-4 px-2">Active Goals ({activeGoals.length})</h2>
            <div className="space-y-4 mb-10">
              {activeGoals.length === 0 ? (
                <div className="glass rounded-[1.5rem] p-8 text-center text-text-tertiary">
                  <Target size={32} className="mx-auto mb-3 opacity-20" />
                  <p>No active goals yet. Dream big and start saving!</p>
                </div>
              ) : (
                activeGoals.map(goal => {
                  const progress = Math.min(100, (Number(goal.currentAmount) / Number(goal.targetAmount)) * 100);
                  return (
                    <div key={goal.id} className="glass rounded-[1.5rem] p-5 flex flex-col gap-4 group">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-[1rem] flex items-center justify-center shrink-0" style={{ background: 'var(--credit-light)' }}>
                          <Target size={20} className="text-[var(--credit-glow)]" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <p className="font-bold text-sm">{goal.name}</p>
                            <p className="text-xs font-mono font-bold text-[var(--credit-glow)]">{progress.toFixed(0)}%</p>
                          </div>
                          <div className="h-1.5 w-full rounded-full overflow-hidden bg-black/40 mb-2">
                            <div className="h-full rounded-full transition-all duration-1000 bg-[var(--credit-glow)]" style={{ width: `${progress}%` }} />
                          </div>
                          <div className="flex justify-between items-center text-[10px] text-text-tertiary font-bold tracking-wider">
                            <span>{formatCurrency(Number(goal.currentAmount))} Saved</span>
                            <span>{formatCurrency(Number(goal.targetAmount))} Goal</span>
                          </div>
                        </div>
                      </div>
                      
                      <button
                        onClick={() => {
                          setSelectedGoal(goal);
                          setIsFundModalOpen(true);
                        }}
                        className="w-full py-3 rounded-[1rem] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors text-[var(--credit-glow)]"
                        style={{ background: 'var(--credit-light)' }}
                      >
                        <Coins size={14} /> Add Money to Goal
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Completed Goals */}
            {completedGoals.length > 0 && (
              <>
                <h2 className="text-[10px] uppercase tracking-widest font-bold text-text-tertiary mb-4 px-2">Completed Dreams ({completedGoals.length})</h2>
                <div className="space-y-3">
                  {completedGoals.map(goal => (
                    <div key={goal.id} className="glass rounded-[1.25rem] p-4 flex items-center gap-4 opacity-70 hover:opacity-100 transition-opacity">
                      <div className="w-10 h-10 rounded-[1rem] bg-emerald-500/20 flex items-center justify-center shrink-0">
                        <CheckCircle2 size={18} className="text-emerald-500" />
                      </div>
                      <div className="flex-1">
                        <p className="font-bold text-sm text-white line-through">{goal.name}</p>
                        <p className="text-xs font-bold text-emerald-500">Achieved {formatCurrency(Number(goal.targetAmount))}!</p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

          </div>
        </div>

        {/* Create Goal Modal */}
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-sm glass-elevated rounded-[2rem] p-6 animate-in slide-in-from-bottom-10 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-300">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold">New Goal</h3>
                <button onClick={() => setIsAddModalOpen(false)} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/50 hover:text-white">✕</button>
              </div>
              
              <div className="space-y-4 mb-8">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-text-tertiary mb-2 pl-2">What are you saving for?</label>
                  <input
                    type="text"
                    value={newGoalName}
                    onChange={e => setNewGoalName(e.target.value)}
                    placeholder="e.g. New Bicycle"
                    className="w-full bg-black/20 border border-white/10 rounded-[1.25rem] p-4 text-white placeholder-white/30 focus:outline-none transition-colors font-bold focus:border-[var(--credit-glow)]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-text-tertiary mb-2 pl-2">How much do you need?</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/50 font-bold font-mono">₹</span>
                    <input
                      type="number"
                      value={newGoalTarget}
                      onChange={e => setNewGoalTarget(e.target.value)}
                      placeholder="5000"
                      className="w-full bg-black/20 border border-white/10 rounded-[1.25rem] p-4 pl-10 text-white placeholder-white/30 focus:outline-none transition-colors font-mono font-bold focus:border-[var(--credit-glow)]"
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={() => createGoalMutation.mutate()}
                disabled={createGoalMutation.isPending || !newGoalName || !newGoalTarget}
                className="w-full py-4 rounded-[1.25rem] font-bold uppercase tracking-wider text-sm transition-all text-black disabled:opacity-50 disabled:shadow-none bg-[var(--credit-glow)] shadow-[var(--shadow-glow-credit)]"
              >
                {createGoalMutation.isPending ? 'Creating...' : 'Start Saving'}
              </button>
            </div>
          </div>
        )}

        {isFundModalOpen && selectedGoal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-sm glass-elevated rounded-[2rem] p-6 animate-in slide-in-from-bottom-10 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-300">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold">Fund Goal</h3>
                <button onClick={() => { setIsFundModalOpen(false); setSelectedGoal(null); }} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/50 hover:text-white">✕</button>
              </div>
              
              <p className="text-sm text-text-secondary mb-6 text-center">
                Move money from your Digital Wallet towards your <strong className="text-white">{selectedGoal.name}</strong> goal!
              </p>

              <div className="space-y-4 mb-8">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-text-tertiary mb-2 pl-2">Amount to add</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold font-mono text-[var(--credit-glow)]">₹</span>
                    <input
                      type="number"
                      value={amountToFund}
                      onChange={e => setAmountToFund(e.target.value)}
                      placeholder="100"
                      className="w-full bg-black/20 border rounded-[1.25rem] p-4 pl-10 focus:outline-none transition-colors font-mono font-bold text-2xl text-[var(--credit-glow)] border-[var(--credit-glow)] placeholder-[var(--credit-light)] focus:shadow-[var(--shadow-glow-credit)]"
                    />
                  </div>
                  <p className="text-[10px] text-text-tertiary font-bold tracking-widest uppercase mt-2 pl-2 text-right">
                    Remaining: {formatCurrency(Number(selectedGoal.targetAmount) - Number(selectedGoal.currentAmount))}
                  </p>
                </div>
              </div>

              <button
                onClick={() => fundGoalMutation.mutate(Number(amountToFund))}
                disabled={fundGoalMutation.isPending || !amountToFund || Number(amountToFund) <= 0}
                className="w-full py-4 rounded-[1.25rem] font-bold uppercase tracking-wider text-sm transition-all text-black disabled:opacity-50 disabled:shadow-none bg-[var(--credit-glow)] shadow-[var(--shadow-glow-credit)]"
              >
                {fundGoalMutation.isPending ? 'Processing...' : 'Transfer to Goal'}
              </button>
            </div>
          </div>
        )}

        <ActionMenuFAB
          actions={[
            { label: 'Create New Goal', icon: Target, color: 'secondary', onClick: () => setIsAddModalOpen(true) }
          ]}
        />
      </div>
    </PullToRefresh>
  );
}
