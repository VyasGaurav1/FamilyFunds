import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { LoadingState } from '@/components/shared/LoadingState';
import { Activity, MessageSquare, Camera, Mic, Mail, Building, FileEdit, CheckCircle2, AlertCircle, XCircle, Clock, ShieldCheck, RefreshCcw } from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';

function useSourcesHealth() {
  return useQuery({
    queryKey: ['sources-health'],
    queryFn: async () => {
      const res = await api.get('/sources/health');
      return res.data.data;
    },
    refetchInterval: 30000,
  });
}

const SOURCE_META: Record<string, { label: string; icon: any; desc: string }> = {
  SMS: { label: 'SMS Parser', icon: MessageSquare, desc: 'Reads and parses banking SMS messages in real-time.' },
  OCR: { label: 'OCR Engine', icon: Camera, desc: 'Extracts transaction data from receipt and bill photos.' },
  VOICE: { label: 'Voice Input', icon: Mic, desc: 'Transcribes and processes spoken expense reports.' },
  EMAIL: { label: 'Email Sync', icon: Mail, desc: 'Monitors inbox for e-statements and payment alerts.' },
  BANK_SYNC: { label: 'Bank Sync', icon: Building, desc: 'Connects to bank APIs for automatic transaction fetch.' },
  MANUAL: { label: 'Manual Entry', icon: FileEdit, desc: 'Direct data entry by family members.' },
};

export function SourceHealthDashboard() {
  const { data, isLoading, refetch } = useSourcesHealth();

  if (isLoading) return <LoadingState type="card" count={3} />;

  const sources: any[] = data?.sources ?? [];
  const summary = data?.summary ?? { total: 0, connected: 0, failed: 0, healthScore: 0 };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'CONNECTED': return <CheckCircle2 size={16} className="text-emerald-400" />;
      case 'READY': return <CheckCircle2 size={16} className="text-blue-400" />;
      case 'DISCONNECTED': return <XCircle size={16} className="text-rose-400" />;
      case 'COMING_SOON': return <Clock size={16} className="text-white/30" />;
      default: return <AlertCircle size={16} className="text-white/50" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'CONNECTED': return 'text-emerald-400';
      case 'READY': return 'text-blue-400';
      case 'DISCONNECTED': return 'text-rose-400';
      case 'COMING_SOON': return 'text-white/30';
      default: return 'text-white/50';
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary strip */}
      <div className="glass rounded-[2rem] p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Source Health</h2>
            <p className="text-xs mt-1 text-text-tertiary">Financial Source Abstraction Layer — Live Metrics</p>
          </div>
          <div className="flex items-center gap-3">
            <div className={`glass-pill px-4 py-2 flex items-center gap-2 ${summary.healthScore >= 80 ? 'text-emerald-400' : summary.healthScore >= 50 ? 'text-amber-400' : 'text-rose-400'}`}>
              <ShieldCheck size={16} />
              <span className="text-xs font-bold uppercase tracking-wider">{summary.healthScore}% Healthy</span>
            </div>
            <button onClick={() => refetch()} className="p-2 rounded-full hover:bg-white/10 transition-colors text-white/50 hover:text-white">
              <RefreshCcw size={16} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-black/20 rounded-2xl p-4 border border-white/5">
            <p className="text-[10px] uppercase tracking-widest text-text-tertiary mb-1">Total Sources</p>
            <p className="text-2xl font-bold font-mono">{summary.total}</p>
          </div>
          <div className="bg-black/20 rounded-2xl p-4 border border-white/5">
            <p className="text-[10px] uppercase tracking-widest text-text-tertiary mb-1">Connected</p>
            <p className="text-2xl font-bold font-mono text-emerald-400">{summary.connected}</p>
          </div>
          <div className="bg-black/20 rounded-2xl p-4 border border-white/5">
            <p className="text-[10px] uppercase tracking-widest text-text-tertiary mb-1">Failed</p>
            <p className="text-2xl font-bold font-mono text-rose-400">{summary.failed}</p>
          </div>
        </div>

        {/* Health bar */}
        <div>
          <div className="flex justify-between text-[10px] text-text-tertiary mb-2">
            <span>System Health Score</span>
            <span className="font-mono font-bold">{summary.healthScore}%</span>
          </div>
          <div className="h-2 bg-black/40 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-1000"
              style={{
                width: `${summary.healthScore}%`,
                background: summary.healthScore >= 80 ? 'var(--credit-glow)' : summary.healthScore >= 50 ? '#f59e0b' : 'var(--debit-glow)'
              }}
            />
          </div>
        </div>
      </div>

      {/* Source cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {sources.map((source: any) => {
          const meta = SOURCE_META[source.providerType] || { label: source.providerType, icon: Activity, desc: '' };
          const Icon = meta.icon;
          const isComingSoon = source.status === 'COMING_SOON';

          return (
            <div
              key={source.id}
              className={`glass-elevated rounded-3xl p-6 border border-white/10 transition-all ${isComingSoon ? 'opacity-40 grayscale' : 'hover:border-white/20'}`}
            >
              <div className="flex items-start justify-between mb-5">
                <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10">
                  <Icon size={22} className="text-white/70" />
                </div>
                <div className="flex items-center gap-1.5 bg-black/30 px-3 py-1.5 rounded-full">
                  {getStatusIcon(source.status)}
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${getStatusColor(source.status)}`}>
                    {source.status.replace('_', ' ')}
                  </span>
                </div>
              </div>

              <h3 className="font-bold text-base mb-1">{meta.label}</h3>
              <p className="text-xs text-text-tertiary mb-5 leading-relaxed">{meta.desc}</p>

              <div className="space-y-2 border-t border-white/5 pt-4">
                <div className="flex justify-between text-xs">
                  <span className="text-text-tertiary">Last Sync</span>
                  <span className="font-mono">{source.lastSync ? formatRelativeTime(source.lastSync) : 'Never'}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-text-tertiary">Events Today</span>
                  <span className="font-mono font-bold">{source.statsProcessedToday ?? 0}</span>
                </div>
                {source.lastFailure && (
                  <div className="flex justify-between text-xs border-t border-white/5 pt-2 mt-2">
                    <span className="text-rose-400">Last Failure</span>
                    <span className="text-rose-400 font-mono">{formatRelativeTime(source.lastFailure)}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {sources.length === 0 && (
          <div className="col-span-3 text-center py-16 text-white/30">
            <Activity size={40} className="mx-auto mb-4 opacity-50" />
            <p className="text-sm">No sources configured yet.</p>
            <p className="text-xs mt-1">Use the Smart Import Center to add your first data source.</p>
          </div>
        )}
      </div>
    </div>
  );
}
