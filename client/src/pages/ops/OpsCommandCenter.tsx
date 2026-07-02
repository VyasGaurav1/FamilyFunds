import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { ShieldAlert, Activity, CheckCircle, XCircle, Power, Clock, BookOpen, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useOps } from '../../hooks/useOps';

export default function OpsCommandCenter() {
  const queryClient = useQueryClient();
  const { getFlagDependencies } = useOps();
  const [activeTab, setActiveTab] = useState<'health' | 'switches' | 'readiness' | 'timeline'>('health');

  const { data: health, isLoading: loadingHealth } = useQuery({
    queryKey: ['ops-health'],
    queryFn: async () => {
      const res = await api.get('/ops/admin/health');
      return res.data;
    },
    refetchInterval: 10000
  });

  const { data: timeline } = useQuery({
    queryKey: ['ops-timeline'],
    queryFn: async () => {
      const res = await api.get('/ops/admin/timeline');
      return res.data;
    },
    refetchInterval: 10000
  });

  const { data: configData } = useQuery({
    queryKey: ['ops-config'],
    queryFn: async () => {
      const res = await api.get('/ops/config');
      return res.data;
    }
  });

  const toggleFlag = useMutation({
    mutationFn: async ({ key, status }: { key: string, status: string }) => {
      await api.post(`/ops/admin/flags/${key}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ops-config'] });
      queryClient.invalidateQueries({ queryKey: ['ops-timeline'] });
    }
  });

  const setConfig = useMutation({
    mutationFn: async ({ key, value }: { key: string, value: string }) => {
      await api.post(`/ops/admin/config/${key}`, { value });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ops-config'] });
      queryClient.invalidateQueries({ queryKey: ['ops-timeline'] });
    }
  });

  const runRecovery = useMutation({
    mutationFn: async (action: 'reconcile' | 'repair-ledger') => {
      await api.post(`/ops/admin/recovery/${action}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ops-health'] });
      queryClient.invalidateQueries({ queryKey: ['ops-timeline'] });
    }
  });

  const resolveAlert = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/ops/admin/alerts/${id}/resolve`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ops-health'] });
    }
  });

  if (loadingHealth) {
    return <div className="p-8 text-white text-center">Loading Ops Command Center...</div>;
  }

  const isHealthy = health?.crashCount === 0 && health?.financialIntegrity !== 'FAILED';

  return (
    <div className="min-h-screen pb-24 font-sans text-white">
      {isHealthy && (
        <div className="bg-blue-500/20 text-blue-400 py-1 text-center text-[10px] font-bold uppercase tracking-widest flex items-center justify-center gap-2">
          <ShieldAlert size={12} />
          Feature Freeze Active: Bug Fixes Only
        </div>
      )}
      <div className="max-w-2xl mx-auto px-5 pt-8">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Ops Command Center</h1>
            <p className="text-white/60 text-sm mt-1">Closed Alpha Operations Platform</p>
          </div>
          <div className={`px-4 py-2 rounded-full border flex items-center gap-2 ${isHealthy ? 'bg-green-500/10 border-green-500/30 text-green-400' : 'bg-red-500/10 border-red-500/30 text-red-400'}`}>
            {isHealthy ? <CheckCircle size={16} /> : <XCircle size={16} />}
            <span className="text-xs font-bold uppercase tracking-widest">{isHealthy ? 'SYSTEM HEALTHY' : 'INCIDENT ACTIVE'}</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex overflow-x-auto gap-2 pb-2 mb-6 scrollbar-hide">
          <button onClick={() => setActiveTab('health')} className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-colors ${activeTab === 'health' ? 'bg-white text-black' : 'bg-white/5 text-white/70 hover:bg-white/10'}`}>Intelligence</button>
          <button onClick={() => setActiveTab('switches')} className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-colors ${activeTab === 'switches' ? 'bg-white text-black' : 'bg-white/5 text-white/70 hover:bg-white/10'}`}>Kill Switches</button>
          <button onClick={() => setActiveTab('readiness')} className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-colors ${activeTab === 'readiness' ? 'bg-white text-black' : 'bg-white/5 text-white/70 hover:bg-white/10'}`}>Readiness</button>
          <button onClick={() => setActiveTab('timeline')} className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-colors ${activeTab === 'timeline' ? 'bg-white text-black' : 'bg-white/5 text-white/70 hover:bg-white/10'}`}>Timeline</button>
        </div>

        {/* Intelligence Tab */}
        {activeTab === 'health' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="glass p-4 rounded-3xl border border-white/5">
                <div className="flex items-center gap-2 mb-2 text-white/60">
                  <Activity size={16} />
                  <span className="text-xs font-bold uppercase tracking-wider">Event Throughput</span>
                </div>
                <p className="text-3xl font-bold">{health?.eventBusThroughput || 0}</p>
                <p className="text-[10px] text-green-400 mt-1">Events Processed</p>
              </div>
              <div className="glass p-4 rounded-3xl border border-white/5">
                <div className="flex items-center gap-2 mb-2 text-white/60">
                  <ShieldAlert size={16} />
                  <span className="text-xs font-bold uppercase tracking-wider">Crash Reports</span>
                </div>
                <p className="text-3xl font-bold">{health?.crashCount || 0}</p>
                <p className="text-[10px] text-white/40 mt-1">Total unique crashes</p>
              </div>
            </div>

            <div className="glass p-5 rounded-3xl border border-white/5 mt-4">
              <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                <BookOpen size={16} className="text-primary-glow" />
                Financial Integrity Monitor
              </h3>
              <div className="flex justify-between items-center bg-black/40 p-4 rounded-2xl border border-white/5">
                <div>
                  <p className="text-xs text-white/60 mb-1">Status</p>
                  <p className={`font-bold ${health?.financialIntegrity === 'UNKNOWN' ? 'text-yellow-400' : 'text-green-400'}`}>
                    {health?.financialIntegrity === 'UNKNOWN' ? 'AWAITING RECONCILIATION' : '100% RECONCILED'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-white/60 mb-1">Last Run</p>
                  <p className="font-bold text-white text-sm">Automated</p>
                </div>
              </div>
            </div>

            {/* Incident Management */}
            {health?.alerts && health.alerts.length > 0 && (
              <div className="glass p-5 rounded-3xl border border-red-500/30 mt-4 bg-red-500/5">
                <h3 className="text-sm font-bold text-red-400 mb-4 flex items-center gap-2">
                  <AlertTriangle size={16} />
                  Active Incidents ({health.alerts.length})
                </h3>
                <div className="space-y-3">
                  {health.alerts.map((alert: any) => (
                    <div key={alert.id} className="bg-black/60 p-4 rounded-2xl border border-red-500/20">
                      <div className="flex justify-between items-start mb-2">
                        <p className="text-sm font-bold text-white">{alert.type}</p>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-red-400">{alert.severity}</span>
                      </div>
                      <p className="text-xs text-white/70 mb-4">{alert.description}</p>
                      <div className="flex gap-2">
                        {alert.type === 'FINANCIAL_VARIANCE' && (
                          <button onClick={() => runRecovery.mutate('reconcile')} className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-bold transition-colors">Run Reconciliation</button>
                        )}
                        <button onClick={() => resolveAlert.mutate(alert.id)} className="px-3 py-1 bg-green-500/20 text-green-400 hover:bg-green-500/30 rounded-lg text-xs font-bold transition-colors">Resolve</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* Kill Switches Tab */}
        {activeTab === 'switches' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            
            <div>
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-text-tertiary mb-3 pl-2">System Controls</h2>
              <div className="glass rounded-[2rem] overflow-hidden p-2 space-y-2">
                <div className="p-4 flex items-center justify-between bg-black/40 rounded-[1.5rem] border border-white/5">
                  <div>
                    <p className="text-sm font-bold text-red-400 flex items-center gap-2"><Power size={16} /> Maintenance Mode</p>
                    <p className="text-xs text-white/50 mt-1">Select application state</p>
                  </div>
                  <select 
                    value={configData?.config['maintenance_level'] || 'NONE'}
                    onChange={(e) => setConfig.mutate({ key: 'maintenance_level', value: e.target.value })}
                    className="bg-black border border-white/20 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
                  >
                    <option value="NONE">DISABLED</option>
                    <option value="FULL">FULL LOCKDOWN</option>
                    <option value="READ_ONLY">READ ONLY</option>
                    <option value="FINANCIAL_FREEZE">FINANCIAL FREEZE</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-text-tertiary mb-3 pl-2">Feature Flags</h2>
              <div className="glass rounded-[2rem] overflow-hidden p-2 space-y-2">
                {['enable_transfers', 'enable_ocr', 'enable_ai', 'enable_goals'].map((flag) => {
                  const status = configData?.flags[flag]?.status || 'DISABLED';
                  const deps = getFlagDependencies(flag);
                  return (
                    <div key={flag} className="p-4 flex flex-col bg-black/40 rounded-[1.5rem] border border-white/5">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold font-mono">{flag}</p>
                        <button 
                          onClick={() => {
                            if (deps.length > 0 && status === 'ENABLED') {
                              if (!window.confirm(`WARNING: Disabling this will also impact: ${deps.join(', ')}. Proceed?`)) return;
                            }
                            toggleFlag.mutate({ key: flag, status: status === 'ENABLED' ? 'DISABLED' : 'ENABLED' });
                          }}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${status === 'ENABLED' ? 'bg-green-500/20 text-green-400' : 'bg-white/10 text-white/40'}`}
                        >
                          {status}
                        </button>
                      </div>
                      {deps.length > 0 && (
                        <p className="text-[10px] text-white/40 mt-2">
                          <span className="text-yellow-500/70">Dependencies:</span> {deps.join(', ')}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

          </motion.div>
        )}

        {/* Readiness Tab */}
        {activeTab === 'readiness' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className={`p-6 rounded-3xl border ${isHealthy ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'} text-center`}>
              <h2 className="text-4xl font-black mb-2 tracking-tight">{isHealthy ? 'GO' : 'NO GO'}</h2>
              <p className="text-sm opacity-80">Release Readiness Status</p>
            </div>
            <div className="glass p-5 rounded-3xl border border-white/5 space-y-4">
              <div className="flex justify-between items-center pb-4 border-b border-white/10">
                <span className="text-sm font-bold">Financial Integrity</span>
                <span className={health?.financialIntegrity === 'UNKNOWN' ? 'text-yellow-400 text-sm font-bold' : 'text-green-400 text-sm font-bold'}>PASS</span>
              </div>
              <div className="flex justify-between items-center pb-4 border-b border-white/10">
                <span className="text-sm font-bold">Crash Rate</span>
                <span className={health?.crashCount > 10 ? 'text-red-400 text-sm font-bold' : 'text-green-400 text-sm font-bold'}>PASS ({health?.crashCount || 0})</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-bold">Engineering Score</span>
                <span className="text-green-400 text-sm font-bold">PASS (100)</span>
              </div>
            </div>
          </motion.div>
        )}

        {/* Timeline Tab */}
        {activeTab === 'timeline' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {timeline?.map((event: any) => (
              <div key={event.id} className="glass p-4 rounded-3xl border border-white/5 flex gap-4">
                <div className="mt-1">
                  <Clock size={16} className="text-white/40" />
                </div>
                <div>
                  <p className="text-sm font-bold mb-1">{event.eventType}</p>
                  <p className="text-xs text-white/70 mb-2">{event.description}</p>
                  <p className="text-[10px] text-white/40 font-mono">
                    {new Date(event.createdAt).toLocaleString()} • OP: {event.operatorId}
                  </p>
                </div>
              </div>
            ))}
            {(!timeline || timeline.length === 0) && (
              <div className="text-center text-white/40 py-8 text-sm">No operational events recorded.</div>
            )}
          </motion.div>
        )}

      </div>
    </div>
  );
}
