import React, { useState } from 'react';
import { useWorkflows, useCompleteWorkflow } from '@/hooks/useWorkflows';
import { useVerifications, useResolveVerification } from '@/hooks/useVerifications';
import { useAuthStore } from '@/stores/authStore';
import { LoadingState } from '@/components/shared/LoadingState';
import { EmptyState } from '@/components/shared/EmptyState';
import { Check, X, Clock, FileText, Activity } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';

export const RequestCenter = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const { data: workflows, isLoading: loadingWorkflows } = useWorkflows();
  const { data: verifications, isLoading: loadingVerifs } = useVerifications();
  const { mutate: completeWorkflow, isPending: completingWorkflow } = useCompleteWorkflow();
  const { mutate: resolveVerification, isPending: resolvingVerification } = useResolveVerification();

  const [activeTab, setActiveTab] = useState<'PENDING' | 'ACTION_REQUIRED' | 'COMPLETED'>('ACTION_REQUIRED');

  if (loadingWorkflows || loadingVerifs) {
    return (
      <div className="pb-24 pt-4 px-5 max-w-lg mx-auto">
        <LoadingState type="list" count={4} />
      </div>
    );
  }

  // Determine what is actionable vs pending vs completed
  const actionableVerifications = verifications?.filter(v => v.verifierId === user?.id && v.status === 'PENDING') || [];
  const pendingMyVerifications = verifications?.filter(v => v.initiatorId === user?.id && v.status === 'PENDING') || [];
  const completedVerifications = verifications?.filter(v => v.status !== 'PENDING' && v.status !== 'VIEWED') || [];

  const actionableWorkflows = workflows?.filter(w => w.assigneeId === user?.id && (w.status === 'CREATED' || w.status === 'PENDING')) || [];
  const pendingMyWorkflows = workflows?.filter(w => w.ownerId === user?.id && (w.status === 'CREATED' || w.status === 'PENDING')) || [];
  const completedWorkflows = workflows?.filter(w => w.status !== 'CREATED' && w.status !== 'PENDING' && w.status !== 'VIEWED') || [];

  let displayItems: any[] = [];
  if (activeTab === 'ACTION_REQUIRED') {
    displayItems = [...actionableVerifications.map(v => ({...v, _type: 'VERIFICATION'})), ...actionableWorkflows.map(w => ({...w, _type: 'WORKFLOW'}))];
  } else if (activeTab === 'PENDING') {
    displayItems = [...pendingMyVerifications.map(v => ({...v, _type: 'VERIFICATION'})), ...pendingMyWorkflows.map(w => ({...w, _type: 'WORKFLOW'}))];
  } else {
    displayItems = [...completedVerifications.map(v => ({...v, _type: 'VERIFICATION'})), ...completedWorkflows.map(w => ({...w, _type: 'WORKFLOW'}))];
  }

  // Sort by date desc
  displayItems.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const handleResolveVerification = (id: string, status: 'ACCEPTED' | 'REJECTED') => {
    resolveVerification({ id, status });
  };

  const handleCompleteWorkflow = (id: string, status: 'ACCEPTED' | 'REJECTED') => {
    completeWorkflow({ id, status });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACCEPTED': return 'text-emerald-400 bg-emerald-500/20';
      case 'REJECTED': return 'text-rose-400 bg-rose-500/20';
      case 'APPLIED': return 'text-blue-400 bg-blue-500/20';
      default: return 'text-amber-400 bg-amber-500/20';
    }
  };

  return (
    <div className="pb-24 pt-4 px-5 max-w-lg mx-auto">
      <div className="flex justify-between items-end mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Requests</h1>
          <p className="text-white/60 text-sm">Manage verifications and requests</p>
        </div>
        <div className="flex gap-2">
          {user?.role === 'parent' ? (
            <button 
              onClick={() => navigate('/parent/verify')}
              className="bg-primary/20 text-primary-glow hover:bg-primary/30 rounded-xl px-4 py-2 flex items-center gap-2 text-sm font-semibold transition-colors"
              title="Verify Transfer"
            >
              <Check size={18} />
              <span className="hidden sm:inline">Verify Transfer</span>
            </button>
          ) : (
            <button 
              onClick={() => navigate(`/${user?.role}/request/create`)}
              className="bg-primary/20 text-primary-glow hover:bg-primary/30 rounded-xl px-4 py-2 flex items-center gap-2 text-sm font-semibold transition-colors"
              title="New Request"
            >
              <FileText size={18} />
              <span className="hidden sm:inline">New Request</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-2 mb-6 bg-white/5 p-1 rounded-xl">
        <button
          onClick={() => setActiveTab('ACTION_REQUIRED')}
          className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
            activeTab === 'ACTION_REQUIRED' ? 'bg-white/10 text-white shadow-sm' : 'text-text-tertiary hover:text-white hover:bg-white/5'
          }`}
        >
          Action Required
          {actionableVerifications.length + actionableWorkflows.length > 0 && (
            <span className="ml-2 bg-rose-500 text-white text-xs px-2 py-0.5 rounded-full">
              {actionableVerifications.length + actionableWorkflows.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('PENDING')}
          className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
            activeTab === 'PENDING' ? 'bg-white/10 text-white shadow-sm' : 'text-text-tertiary hover:text-white hover:bg-white/5'
          }`}
        >
          Pending
        </button>
        <button
          onClick={() => setActiveTab('COMPLETED')}
          className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
            activeTab === 'COMPLETED' ? 'bg-white/10 text-white shadow-sm' : 'text-text-tertiary hover:text-white hover:bg-white/5'
          }`}
        >
          Completed
        </button>
      </div>

      <div className="space-y-4">
        {displayItems.length === 0 ? (
          <EmptyState 
            icon={<Activity size={32} className="text-text-tertiary" />} 
            title={`No ${activeTab.toLowerCase().replace('_', ' ')} requests`} 
            description="You're all caught up!" 
          />
        ) : (
          displayItems.map(item => (
            <div key={item.id} className="glass p-5 rounded-2xl border border-white/5 space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-text-tertiary">
                      {item._type === 'VERIFICATION' ? 'Verification' : item.type.replace('_', ' ')}
                    </span>
                    {item.status !== 'PENDING' && item.status !== 'CREATED' && (
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${getStatusColor(item.status)}`}>
                        {item.status}
                      </span>
                    )}
                  </div>
                  <h3 className="text-white font-semibold">
                    {item._type === 'VERIFICATION' 
                      ? (item.payload?.category || 'Verification Required')
                      : (item.relatedEntities?.title || 'Financial Request')}
                  </h3>
                  <p className="text-sm text-text-secondary mt-1">
                    {item._type === 'VERIFICATION' 
                      ? item.payload?.note 
                      : item.relatedEntities?.description}
                  </p>
                </div>
                {item.payload?.amount && (
                  <div className="text-right">
                    <span className="font-bold text-lg text-white">
                      ₹{item.payload.amount}
                    </span>
                  </div>
                )}
                {item.relatedEntities?.amount && (
                   <div className="text-right">
                   <span className="font-bold text-lg text-white">
                     ₹{item.relatedEntities.amount}
                   </span>
                 </div>
                )}
              </div>

              <div className="flex items-center justify-between text-xs text-text-tertiary pt-4 border-t border-white/10">
                <div className="flex items-center gap-1">
                  <Clock size={12} />
                  <span>{formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}</span>
                </div>
                
                {activeTab === 'ACTION_REQUIRED' && (
                  <div className="flex gap-2">
                    <button 
                      onClick={() => item._type === 'VERIFICATION' ? handleResolveVerification(item.id, 'REJECTED') : handleCompleteWorkflow(item.id, 'REJECTED')}
                      disabled={resolvingVerification || completingWorkflow}
                      className="px-4 py-1.5 rounded-lg bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 transition-colors font-semibold disabled:opacity-50"
                    >
                      Reject
                    </button>
                    <button 
                      onClick={() => item._type === 'VERIFICATION' ? handleResolveVerification(item.id, 'ACCEPTED') : handleCompleteWorkflow(item.id, 'ACCEPTED')}
                      disabled={resolvingVerification || completingWorkflow}
                      className="px-4 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors font-semibold disabled:opacity-50"
                    >
                      Accept
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
