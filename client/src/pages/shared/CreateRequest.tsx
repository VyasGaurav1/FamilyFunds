import React, { useState } from 'react';
import { useCreateWorkflow } from '@/hooks/useWorkflows';
import { useAuthStore } from '@/stores/authStore';
import { useChildren } from '@/hooks/useChildren';
import { useNetwork } from '@/hooks/useNetwork';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Loader2 } from 'lucide-react';

export const CreateRequest = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { isOnline } = useNetwork();
  const { data: children, isLoading: loadingChildren } = useChildren();
  const { mutate: createWorkflow, isPending } = useCreateWorkflow();

  const [type, setType] = useState('ALLOWANCE_REQUEST');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [assigneeId, setAssigneeId] = useState<string>('');

  const handleSubmit = () => {
    if (!title || !description) return;

    // If child is creating, assignee is typically parent. 
    // If we had parent ID in context we'd use it, for now we can leave it empty and let backend assign to parent
    // If parent is creating, they must select a child
    if (user?.role === 'parent' && !assigneeId) return;

    createWorkflow({
      type,
      title,
      description,
      assigneeId: user?.role === 'parent' ? assigneeId : undefined,
      relatedEntities: { amount: amount ? Number(amount) : undefined }
    }, {
      onSuccess: () => {
        navigate(`/${user?.role}/requests`);
      }
    });
  };

  return (
    <div className="pb-24 pt-4 px-5 max-w-md mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <button 
          onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white hover:bg-white/10 transition-colors"
        >
          <ChevronLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">New Request</h1>
          <p className="text-white/60 text-sm">Create a financial request</p>
        </div>
      </div>

      <div className="animate-fade-in-up space-y-6">
        <div className="space-y-4">
          <div>
            <label className="text-xs text-text-tertiary uppercase tracking-wider mb-2 block">Request Type</label>
            <select 
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-primary-glow"
            >
              <option className="bg-background text-white" value="ALLOWANCE_REQUEST">Allowance Request</option>
              <option className="bg-background text-white" value="EXTRA_BUDGET">Extra Budget</option>
              <option className="bg-background text-white" value="GOAL_FUNDING">Goal Funding</option>
              <option className="bg-background text-white" value="EXPENSE_EXPLANATION">Expense Explanation</option>
            </select>
          </div>

          {user?.role === 'parent' && (
            <div>
              <label className="text-xs text-text-tertiary uppercase tracking-wider mb-2 block">Assign To</label>
              {loadingChildren ? (
                <div className="flex justify-center py-2"><Loader2 className="animate-spin text-primary" size={16} /></div>
              ) : (
                <select 
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-primary-glow"
                >
                  <option className="bg-background text-white" value="">Select Child...</option>
                  {children?.map(child => (
                    <option key={child.id} className="bg-background text-white" value={child.id}>{child.name}</option>
                  ))}
                </select>
              )}
            </div>
          )}

          <div>
            <label className="text-xs text-text-tertiary uppercase tracking-wider mb-2 block">Title</label>
            <input 
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Need money for school trip"
              className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-primary-glow"
            />
          </div>
          
          <div>
            <label className="text-xs text-text-tertiary uppercase tracking-wider mb-2 block">Amount (Optional)</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/50">₹</span>
              <input 
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 pl-8 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-primary-glow"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-text-tertiary uppercase tracking-wider mb-2 block">Description</label>
            <textarea 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide more details..."
              rows={3}
              className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-primary-glow resize-none"
            />
          </div>
        </div>

        <button 
          onClick={handleSubmit}
          disabled={!isOnline || isPending || !title || !description || (user?.role === 'parent' && !assigneeId)}
          className="w-full mt-6 h-14 rounded-full flex items-center justify-center gap-2 font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          style={{ background: 'var(--primary)', color: 'white', boxShadow: 'var(--shadow-glow-primary)' }}
        >
          {!isOnline ? 'Offline - Cannot Submit' : isPending ? <Loader2 className="animate-spin" /> : 'Submit Request'}
        </button>
      </div>
    </div>
  );
};
