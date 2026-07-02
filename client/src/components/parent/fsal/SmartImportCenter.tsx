import { usePendingImports } from '@/hooks/useFSAL';
import { formatCurrency, formatRelativeTime } from '@/lib/utils';
import { FileEdit, Check, X, Merge, AlertTriangle } from 'lucide-react';
import { EmptyState } from '@/components/shared/EmptyState';
import { LoadingState } from '@/components/shared/LoadingState';

export function SmartImportCenter() {
  const { data: imports, isLoading } = usePendingImports();

  if (isLoading) return <LoadingState type="card" count={2} />;

  if (!imports || imports.length === 0) {
    return (
      <div className="glass rounded-[2rem] p-12">
        <EmptyState 
          icon="✨" 
          title="All caught up" 
          description="There are no transactions waiting for manual review." 
        />
      </div>
    );
  }

  return (
    <div className="glass rounded-[2rem] p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Smart Import Center</h2>
          <p className="text-xs mt-1" style={{ color: 'var(--text-tertiary)' }}>Review low-confidence transactions and duplicates</p>
        </div>
        <div className="glass-pill px-4 py-2 flex items-center gap-2">
          <AlertTriangle size={16} className="text-orange-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-orange-400">{imports.length} Pending</span>
        </div>
      </div>

      <div className="space-y-4">
        {imports.map((item: any) => (
          <div key={item.id} className="glass-elevated rounded-2xl p-6 border border-orange-500/30 flex flex-col md:flex-row md:items-center justify-between gap-6">
            
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-orange-500/20 flex items-center justify-center text-orange-400">
                <FileEdit size={20} />
              </div>
              <div>
                <h3 className="font-bold text-lg">{item.merchant}</h3>
                <p className="text-sm font-mono text-white/70">{formatCurrency(item.amount)}</p>
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-white/50">
                    Source: {item.sourceId || 'Unknown'}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded-sm">
                    Confidence: {item.confidenceScore}%
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-white/50">
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button className="glass-button h-10 px-4 rounded-xl flex items-center gap-2 hover:bg-emerald-500/20 hover:text-emerald-400 hover:border-emerald-500/50 transition-colors">
                <Check size={16} /> <span className="text-xs font-bold uppercase tracking-wider">Approve</span>
              </button>
              <button className="glass-button h-10 px-4 rounded-xl flex items-center gap-2 hover:bg-rose-500/20 hover:text-rose-400 hover:border-rose-500/50 transition-colors">
                <X size={16} /> <span className="text-xs font-bold uppercase tracking-wider">Reject</span>
              </button>
              <button className="glass-button h-10 px-4 rounded-xl flex items-center gap-2 hover:bg-blue-500/20 hover:text-blue-400 hover:border-blue-500/50 transition-colors">
                <Merge size={16} /> <span className="text-xs font-bold uppercase tracking-wider">Merge</span>
              </button>
            </div>

          </div>
        ))}
      </div>
    </div>
  );
}
