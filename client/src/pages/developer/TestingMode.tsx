import { useState } from 'react';
import { sendLocalNotification } from '@/services/native/notifications.service';
import { isNativePlatform, getPlatform } from '@/services/native/platform.service';
import { useNetwork } from '@/hooks/useNetwork';
import { Wrench, Bell, Wifi, WifiOff, Zap, Play, CheckCircle, AlertTriangle, Loader2, Target, TrendingUp, Shield } from 'lucide-react';
import api from '@/lib/api';

interface Scenario {
  id: string;
  label: string;
  description: string;
  icon: any;
  color: string;
}

const SCENARIOS: Scenario[] = [
  {
    id: 'ALLOWANCE_CYCLE',
    label: 'Allowance Cycle',
    description: 'Simulates a full allowance payment: due → paid → balance updated.',
    icon: TrendingUp,
    color: 'text-emerald-400',
  },
  {
    id: 'BUDGET_BREACH',
    label: 'Budget Breach',
    description: 'Triggers 80% threshold alert then a full budget exceed event.',
    icon: AlertTriangle,
    color: 'text-amber-400',
  },
  {
    id: 'DUPLICATE_DETECTION',
    label: 'Duplicate Detection',
    description: 'Fires a duplicate transaction event for the AI to review.',
    icon: Zap,
    color: 'text-rose-400',
  },
  {
    id: 'GOAL_PROGRESS',
    label: 'Goal Completed',
    description: 'Simulates a goal reaching 75% progress then completing.',
    icon: Target,
    color: 'text-purple-400',
  },
  {
    id: 'FRAUD_ALERT',
    label: 'Fraud Alert',
    description: 'Fires an anomaly detection event with an unusual spend amount.',
    icon: Shield,
    color: 'text-red-400',
  },
];

export default function SimulationCenter() {
  const { isOnline } = useNetwork();
  const [log, setLog] = useState<Array<{ msg: string; type: 'success' | 'error' | 'info' }>>([]);
  const [runningScenario, setRunningScenario] = useState<string | null>(null);

  const addLog = (msg: string, type: 'success' | 'error' | 'info' = 'info') =>
    setLog((prev) => [{ msg: `[${new Date().toLocaleTimeString()}] ${msg}`, type }, ...prev].slice(0, 100));

  const handleRunScenario = async (scenarioId: string) => {
    if (!isOnline) {
      addLog('❌ Cannot run scenario while offline', 'error');
      return;
    }
    setRunningScenario(scenarioId);
    addLog(`▶ Running scenario: ${scenarioId}...`, 'info');
    try {
      const res = await api.post('/observability/simulate/scenario', { scenario: scenarioId });
      const { events } = res.data;
      addLog(`✅ Scenario "${scenarioId}" completed. Fired ${events?.length || 0} events.`, 'success');
      events?.forEach((e: string) => addLog(`  → ${e}`, 'info'));
    } catch (err: any) {
      addLog(`❌ Scenario failed: ${err?.response?.data?.message || err.message}`, 'error');
    } finally {
      setRunningScenario(null);
    }
  };

  const handleTestNotification = async () => {
    try {
      if (isNativePlatform()) {
        await sendLocalNotification('Test Alert', 'This is a test notification from FamilyFunds');
        addLog('✅ Native local notification sent', 'success');
      } else {
        if ('Notification' in window) {
          const perm = await Notification.requestPermission();
          if (perm === 'granted') {
            new Notification('FamilyFunds Test', { body: 'This is a test notification' });
            addLog('✅ Browser notification sent', 'success');
          } else {
            addLog('❌ Notification permission denied', 'error');
          }
        } else {
          addLog('⚠️ Notifications not supported', 'error');
        }
      }
    } catch (err) {
      addLog(`❌ Notification error: ${err}`, 'error');
    }
  };

  return (
    <div className="px-5 pt-4 pb-24 space-y-6 animate-fade-in-up max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-orange-500/20 flex items-center justify-center">
          <Wrench size={20} className="text-orange-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Simulation Center</h1>
          <p className="text-[10px] uppercase tracking-widest font-bold text-orange-400">Developer Scenario Runner</p>
        </div>
      </div>

      {/* System Status */}
      <div className="glass rounded-2xl p-5">
        <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-white/50">System Status</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
          <div className="flex justify-between col-span-1 bg-black/20 rounded-xl p-3">
            <span className="text-white/50 text-xs">Platform</span>
            <span className="font-mono text-xs">{getPlatform()}</span>
          </div>
          <div className="flex justify-between col-span-1 bg-black/20 rounded-xl p-3">
            <span className="text-white/50 text-xs">Native</span>
            <span className="font-mono text-xs">{isNativePlatform() ? 'Yes' : 'No'}</span>
          </div>
          <div className="flex justify-between col-span-1 bg-black/20 rounded-xl p-3">
            <span className="text-white/50 text-xs">Network</span>
            <span className={`font-mono text-xs flex items-center gap-1 ${isOnline ? 'text-emerald-400' : 'text-rose-400'}`}>
              {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>
      </div>

      {/* Scenario Runner */}
      <div className="glass rounded-2xl p-5">
        <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-white/50">Scenario Runner</h2>
        <p className="text-xs text-white/50 mb-5 leading-relaxed">
          Run predefined event sequences through the Event Bus. Each scenario fires real system events you can observe in the Event Inspector.
        </p>
        <div className="space-y-3">
          {SCENARIOS.map((scenario) => {
            const Icon = scenario.icon;
            const isRunning = runningScenario === scenario.id;
            return (
              <button
                key={scenario.id}
                onClick={() => handleRunScenario(scenario.id)}
                disabled={!!runningScenario}
                className="w-full glass-button glass-elevated rounded-xl p-4 flex items-center gap-4 text-left hover:bg-white/5 transition-colors disabled:opacity-60 group"
              >
                <div className={`w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0 ${scenario.color}`}>
                  {isRunning ? <Loader2 size={18} className="animate-spin" /> : <Icon size={18} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold">{scenario.label}</p>
                  <p className="text-[10px] text-white/50 mt-0.5 leading-relaxed">{scenario.description}</p>
                </div>
                <Play size={14} className="text-white/20 group-hover:text-white/60 shrink-0" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Device Actions */}
      <div className="glass rounded-2xl p-5">
        <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-white/50">Device Actions</h2>
        <button onClick={handleTestNotification} className="w-full glass-button glass-elevated rounded-xl p-4 flex items-center gap-3 text-left hover:bg-white/5 transition-colors">
          <Bell size={18} className="text-primary-glow" />
          <div>
            <p className="text-sm font-semibold">Send Test Notification</p>
            <p className="text-[10px] text-white/50">Triggers local or browser notification</p>
          </div>
        </button>
      </div>

      {/* Console Log */}
      <div className="glass rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-white/50">Console Output</h2>
          <button onClick={() => setLog([])} className="text-[10px] text-white/30 hover:text-white uppercase tracking-wider">
            Clear
          </button>
        </div>
        <div className="bg-black/60 rounded-xl p-4 max-h-64 overflow-y-auto font-mono text-xs space-y-1.5 border border-white/5">
          {log.length === 0 ? (
            <p className="text-white/30">Run a scenario to see output...</p>
          ) : (
            log.map((entry, i) => (
              <p key={i} className={`leading-relaxed ${entry.type === 'success' ? 'text-emerald-400' : entry.type === 'error' ? 'text-rose-400' : 'text-white/60'}`}>
                {entry.msg}
              </p>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
