import { useAutomationMetrics } from '@/hooks/useIntelligence';
import { Bot, Zap, Clock, ShieldCheck } from 'lucide-react';

export function AutomationScoreWidget() {
  const { data: metrics, isLoading } = useAutomationMetrics();

  if (isLoading || !metrics) {
    return <div className="glass rounded-[2rem] p-6 h-40 animate-pulse"></div>;
  }

  const automationRate = metrics.detectedCount > 0 
    ? Math.round((metrics.autoImportedCount / metrics.detectedCount) * 100) 
    : 0;

  return (
    <div className="glass rounded-[2rem] p-6 relative overflow-hidden group">
      {/* Decorative gradient */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary-glow/10 rounded-full blur-3xl -mr-16 -mt-16 transition-opacity group-hover:bg-primary-glow/20"></div>

      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-primary-glow/10 flex items-center justify-center border border-primary-glow/20">
          <Bot size={20} className="text-primary-glow" />
        </div>
        <div>
          <h2 className="text-sm font-medium text-white/70">Intelligence Core</h2>
          <p className="text-xl font-bold tracking-tight">{automationRate}% Automated</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex items-center gap-2">
          <Zap size={14} className="text-yellow-400" />
          <span className="text-xs text-white/60">
            <strong className="text-white font-bold">{metrics.autoImportedCount}</strong> Auto-Imported
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Clock size={14} className="text-emerald-400" />
          <span className="text-xs text-white/60">
            <strong className="text-white font-bold">{Math.round(metrics.timeSavedSeconds / 60)}m</strong> Saved
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ShieldCheck size={14} className="text-blue-400" />
          <span className="text-xs text-white/60">
            <strong className="text-white font-bold">{metrics.duplicatesPrevented}</strong> Duplicates Prevented
          </span>
        </div>
        <div className="flex items-center gap-2 text-white/60 text-xs">
          Avg Confidence: <strong className="text-white ml-1">{Math.round(metrics.averageConfidence)}%</strong>
        </div>
      </div>
    </div>
  );
}
