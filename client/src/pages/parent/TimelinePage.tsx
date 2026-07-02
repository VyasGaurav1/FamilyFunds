import { useState } from 'react';
import { useActivities } from '@/hooks/useIntelligence';
import { formatCurrency, formatRelativeTime, formatDate } from '@/lib/utils';
import { Activity, Search, Filter } from 'lucide-react';
import { LoadingState } from '@/components/shared/LoadingState';

export default function TimelinePage() {
  const { data: activities, isLoading } = useActivities(undefined, 100);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');

  if (isLoading) {
    return <div className="min-h-screen pb-24 page-container"><LoadingState type="card" count={5} /></div>;
  }

  const filteredActivities = (activities || []).filter((a: any) => {
    if (filterType !== 'ALL' && !a.title.includes(filterType)) return false;
    if (searchQuery && !a.title.toLowerCase().includes(searchQuery.toLowerCase()) && !a.description?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="min-h-screen pb-24 font-sans text-white relative">
      <div className="pt-4 pb-8 px-6 lg:px-12 animate-fade-in-up">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tighter" style={{ color: 'var(--text-primary)' }}>
              Monthly Timeline
            </h1>
            <p className="text-sm mt-2 font-medium" style={{ color: 'var(--text-secondary)' }}>
              A complete chronological history of family finances.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50" />
              <input 
                type="text" 
                placeholder="Search events..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-black/20 border border-white/10 rounded-full pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-white/30 transition-colors w-full md:w-48"
              />
            </div>
          </div>
        </div>

        <div className="max-w-4xl mx-auto">
          <div className="relative border-l border-white/10 pl-6 space-y-8">
            {filteredActivities.length === 0 ? (
              <div className="text-center opacity-50 py-12">No timeline events found.</div>
            ) : (
              filteredActivities.map((activity: any) => (
                <div key={activity.id} className="relative group">
                  <div className="absolute -left-[33px] top-2 w-4 h-4 rounded-full bg-black border-2 border-white/20 group-hover:border-primary-glow transition-colors" />
                  
                  <div className="glass rounded-[1.5rem] p-5 hover:bg-white/5 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-bold text-white tracking-wide">
                          {activity.title}
                        </p>
                        {activity.description && (
                          <p className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>
                            {activity.description}
                          </p>
                        )}
                        <p className="text-[10px] uppercase tracking-widest mt-3 font-medium" style={{ color: 'var(--text-tertiary)' }}>
                          {formatDate(activity.createdAt)} at {new Date(activity.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </p>
                      </div>
                      {activity.amount && (
                        <div className="text-right">
                          <p className="font-mono font-bold text-lg" style={{ color: activity.type.includes('CREDIT') ? 'var(--credit-glow)' : 'var(--text-primary)' }}>
                            {formatCurrency(Number(activity.amount))}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
