import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFinancialInbox, useResolveInboxItem } from '@/hooks/useIntelligence';
import { formatRelativeTime } from '@/lib/utils';
import { LoadingState } from '@/components/shared/LoadingState';
import { EmptyState } from '@/components/shared/EmptyState';
import { Inbox, CheckCircle, Bell, Lightbulb, AlertCircle, ChevronLeft, Calendar, FileText, Check, X, Eye } from 'lucide-react';
import { SwipeableItem } from '@/components/shared/SwipeableItem';
import { PullToRefresh } from '@/components/shared/PullToRefresh';

export default function FinancialInbox() {
  const navigate = useNavigate();
  const { data: inboxItems, isLoading } = useFinancialInbox();
  const resolveItem = useResolveInboxItem();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  // Grouping logic
  const groupedItems = useMemo(() => {
    const groups: Record<string, any[]> = {
      'Requires Action': [],
      'Today': [],
      'Yesterday': [],
      'Earlier': []
    };

    if (!inboxItems) return groups;

    const now = new Date();
    const todayStr = now.toDateString();
    const yesterdayStr = new Date(now.getTime() - 86400000).toDateString();

    inboxItems.forEach((item: any) => {
      if (dismissed.has(item.id)) return;

      const itemDate = new Date(item.createdAt);
      
      const itemType = item.type || item.inboxType || 'UNKNOWN';
      
      if (itemType === 'PENDING_REVIEW' || itemType === 'APPROVAL' || itemType === 'DUPLICATE_REVIEW') {
        groups['Requires Action'].push(item);
      } else if (itemDate.toDateString() === todayStr) {
        groups['Today'].push(item);
      } else if (itemDate.toDateString() === yesterdayStr) {
        groups['Yesterday'].push(item);
      } else {
        groups['Earlier'].push(item);
      }
    });

    return groups;
  }, [inboxItems, dismissed]);

  if (isLoading) {
    return (
      <div className="min-h-screen pb-24 page-container">
        <LoadingState type="list" count={5} />
      </div>
    );
  }

  const hasItems = Object.values(groupedItems).some(group => group.length > 0);

  const handleDismiss = (id: string, resolution: string) => {
    resolveItem.mutate({ id, resolution });
  };

  const handleRefresh = async () => {
    window.location.reload();
  };

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      <div className="min-h-screen pb-24 font-sans text-white">
        <div className="max-w-3xl mx-auto px-5 pt-4 animate-fade-in-up">
          
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <button
              onClick={() => navigate(-1)}
              className="w-10 h-10 rounded-full flex items-center justify-center transition-colors shrink-0 glass hover:bg-white/10"
            >
              <ChevronLeft size={20} />
            </button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Action Center</h1>
              <p className="text-xs text-text-tertiary mt-0.5">Tasks, insights, and reviews</p>
            </div>
          </div>

          {!hasItems ? (
            <EmptyState 
              icon={<CheckCircle size={48} className="text-credit-glow" />} 
              title="Inbox Zero" 
              description="You are all caught up! No pending actions or alerts." 
              action={
                <button 
                  onClick={() => navigate('/parent')} 
                  className="mt-2 px-6 py-3 bg-white/10 hover:bg-white/20 rounded-full font-semibold transition-colors"
                >
                  Back to Dashboard
                </button>
              }
            />
          ) : (
            <div className="space-y-8">
              {Object.entries(groupedItems).map(([groupName, items]) => {
                if (items.length === 0) return null;
                
                const isAction = groupName === 'Requires Action';

                return (
                  <div key={groupName} className="animate-fade-in-up stagger-1">
                    <h2 className="text-xs font-bold uppercase tracking-widest text-text-tertiary mb-4 flex items-center gap-2">
                      {isAction ? <AlertCircle size={14} className="text-debit-glow" /> : <Calendar size={14} />}
                      <span className={isAction ? "text-debit-glow" : ""}>{groupName}</span>
                    </h2>
                    
                    <div className="space-y-3">
                      {items.map((item: any) => {
                        let icon = <Bell size={18} className="text-text-secondary" />;
                        let borderColor = 'border-white/5';
                        let badgeColor = 'bg-white/10 text-text-secondary';

                        const itemType = item.type || item.inboxType || 'UNKNOWN';
                        
                        if (itemType === 'PENDING_REVIEW' || itemType === 'APPROVAL' || itemType === 'DUPLICATE_REVIEW') {
                          icon = <AlertCircle size={18} className="text-[#f59e0b]" />;
                          borderColor = 'border-[#f59e0b]/30';
                          badgeColor = 'bg-[#f59e0b]/20 text-[#f59e0b]';
                        } else if (itemType === 'INSIGHT' || itemType === 'RECOMMENDATION') {
                          icon = <Lightbulb size={18} className="text-credit-glow" />;
                          borderColor = 'border-credit-glow/20';
                          badgeColor = 'bg-credit-glow/20 text-credit-glow';
                        }

                        const isReview = itemType === 'PENDING_REVIEW' || itemType === 'APPROVAL' || itemType === 'DUPLICATE_REVIEW';

                        return (
                          <SwipeableItem
                            key={item.id}
                            leftAction={isReview ? {
                              icon: <Check size={24} className="text-black" />,
                              label: 'Approve',
                              color: 'var(--credit-glow)',
                              onClick: () => handleDismiss(item.id, 'RESOLVED')
                            } : undefined}
                            rightAction={isReview ? {
                              icon: <X size={24} className="text-black" />,
                              label: 'Reject',
                              color: 'var(--debit-glow)',
                              onClick: () => handleDismiss(item.id, 'DISMISSED')
                            } : {
                              icon: <CheckCircle size={24} className="text-white" />,
                              label: 'Dismiss',
                              color: 'var(--surface-elevated)',
                              onClick: () => handleDismiss(item.id, 'DISMISSED')
                            }}
                          >
                            <div className={`glass rounded-[1.5rem] p-4 sm:p-5 border ${borderColor} bg-black/40 hover:bg-white/5 transition-colors group flex flex-col gap-3`}>
                              <div className="flex gap-4 items-start">
                                <div className="mt-1 shrink-0 bg-white/5 w-10 h-10 rounded-xl flex items-center justify-center border border-white/10">
                                  {icon}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between gap-4 mb-1">
                                    <p className="text-sm font-bold tracking-wide truncate">
                                      {item.title || itemType}
                                    </p>
                                    <span className={`shrink-0 text-[9px] px-2 py-1 rounded-md font-bold tracking-widest uppercase ${badgeColor}`}>
                                      {itemType.replace('_', ' ')}
                                    </span>
                                  </div>
                                  <p className="text-xs text-text-secondary leading-relaxed">
                                    {item.description || item.message || item.content}
                                  </p>
                                  <p className="text-[10px] text-text-tertiary uppercase tracking-widest font-semibold mt-2">
                                    {formatRelativeTime(item.createdAt)}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </SwipeableItem>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </PullToRefresh>
  );
}
