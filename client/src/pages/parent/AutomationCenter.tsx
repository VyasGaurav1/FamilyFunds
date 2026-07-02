import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Zap, Bot, ShieldAlert, Sparkles, Brain, Save } from 'lucide-react';
import { LoadingState } from '@/components/shared/LoadingState';

export default function AutomationCenter() {
  const queryClient = useQueryClient();
  const [hasChanges, setHasChanges] = useState(false);

  const { data: config, isLoading } = useQuery({
    queryKey: ['automationConfig'],
    queryFn: async () => {
      const res = await api.get('/automation/config');
      return res.data.data;
    }
  });

  const [localConfig, setLocalConfig] = useState<any>(null);

  useEffect(() => {
    if (config && !localConfig) {
      setLocalConfig(config);
    }
  }, [config]);

  const mutation = useMutation({
    mutationFn: async (newConfig: any) => {
      const res = await api.put('/automation/config', newConfig);
      return res.data.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['automationConfig'], data);
      setLocalConfig(data);
      setHasChanges(false);
    }
  });

  if (isLoading || !localConfig) {
    return <div className="p-8"><LoadingState type="card" count={3} /></div>;
  }

  const handleUpdate = (path: string, value: any) => {
    setHasChanges(true);
    setLocalConfig((prev: any) => {
      const newConf = { ...prev };
      if (path.includes('.')) {
        const [parent, child] = path.split('.');
        newConf[parent] = { ...newConf[parent], [child]: value };
      } else {
        newConf[path] = value;
      }
      return newConf;
    });
  };

  const handleSave = () => {
    mutation.mutate({
      autoImportEnabled: localConfig.autoImportEnabled,
      confidenceThresholds: localConfig.confidenceThresholds,
      budgetRules: localConfig.budgetRules
    });
  };

  return (
    <div className="min-h-screen pb-24 font-sans text-white">
      <div className="max-w-2xl mx-auto px-5 pt-4 animate-fade-in-up">
        
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Automation Center</h1>
            <p className="text-sm mt-1 text-text-tertiary">Configure the Family Intelligence Engine</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-primary-glow/20 flex items-center justify-center text-primary-glow">
            <Zap size={24} />
          </div>
        </div>

        <div className="space-y-6">
          {/* General Automation */}
          <div className="glass rounded-[2rem] p-6 animate-fade-in-up">
            <div className="flex items-center gap-3 mb-6">
              <Bot className="text-primary-glow" size={20} />
              <h2 className="text-sm font-bold uppercase tracking-widest text-text-secondary">Core Intelligence</h2>
            </div>
            
            <div className="space-y-4">
              <label className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-white/5 cursor-pointer">
                <div>
                  <p className="text-sm font-bold">Auto-Import Transactions</p>
                  <p className="text-xs text-white/50">Allow background syncing from connected sources</p>
                </div>
                <input 
                  type="checkbox" 
                  checked={localConfig.autoImportEnabled}
                  onChange={(e) => handleUpdate('autoImportEnabled', e.target.checked)}
                  className="w-5 h-5 rounded accent-primary-glow bg-black/50 border-white/20"
                />
              </label>
            </div>
          </div>

          {/* AI Confidence Thresholds */}
          <div className="glass rounded-[2rem] p-6 animate-fade-in-up stagger-1">
            <div className="flex items-center gap-3 mb-6">
              <Brain className="text-credit-glow" size={20} />
              <h2 className="text-sm font-bold uppercase tracking-widest text-text-secondary">AI Confidence Thresholds</h2>
            </div>
            <p className="text-xs text-white/50 mb-6">Set the minimum confidence score required for the AI to act without asking for your review.</p>
            
            <div className="space-y-6">
              <div>
                <div className="flex justify-between mb-2">
                  <p className="text-sm font-bold">Auto-Categorization</p>
                  <p className="text-sm font-mono text-credit-glow">{Math.round((localConfig.confidenceThresholds?.category || 0.85) * 100)}%</p>
                </div>
                <input 
                  type="range" min="50" max="99" 
                  value={Math.round((localConfig.confidenceThresholds?.category || 0.85) * 100)}
                  onChange={(e) => handleUpdate('confidenceThresholds.category', parseInt(e.target.value) / 100)}
                  className="w-full accent-credit-glow"
                />
                <p className="text-[10px] text-white/40 mt-1">Transactions below this score will be sent to the Action Center for review.</p>
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <p className="text-sm font-bold">Duplicate Detection</p>
                  <p className="text-sm font-mono text-credit-glow">{Math.round((localConfig.confidenceThresholds?.duplicate || 0.90) * 100)}%</p>
                </div>
                <input 
                  type="range" min="70" max="100" 
                  value={Math.round((localConfig.confidenceThresholds?.duplicate || 0.90) * 100)}
                  onChange={(e) => handleUpdate('confidenceThresholds.duplicate', parseInt(e.target.value) / 100)}
                  className="w-full accent-credit-glow"
                />
                <p className="text-[10px] text-white/40 mt-1">Strictness of matching identical transactions from different sources.</p>
              </div>
            </div>
          </div>

          {/* Budget Rules */}
          <div className="glass rounded-[2rem] p-6 animate-fade-in-up stagger-2">
            <div className="flex items-center gap-3 mb-6">
              <Sparkles className="text-secondary-glow" size={20} />
              <h2 className="text-sm font-bold uppercase tracking-widest text-text-secondary">Smart Budgets</h2>
            </div>
            
            <div className="space-y-4">
              <label className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-white/5 cursor-pointer">
                <div>
                  <p className="text-sm font-bold">Auto-Adjust AI Budgets</p>
                  <p className="text-xs text-white/50">Let AI suggest monthly budgets based on spending trends</p>
                </div>
                <input 
                  type="checkbox" 
                  checked={localConfig.budgetRules?.autoAdjust}
                  onChange={(e) => handleUpdate('budgetRules.autoAdjust', e.target.checked)}
                  className="w-5 h-5 rounded accent-primary-glow bg-black/50 border-white/20"
                />
              </label>
              
              <label className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-white/5 cursor-pointer">
                <div>
                  <p className="text-sm font-bold">Strict Goal Enforcement</p>
                  <p className="text-xs text-white/50">Prevent non-essential spending if a goal deadline is at risk</p>
                </div>
                <input 
                  type="checkbox" 
                  checked={localConfig.budgetRules?.strictLimits}
                  onChange={(e) => handleUpdate('budgetRules.strictLimits', e.target.checked)}
                  className="w-5 h-5 rounded accent-primary-glow bg-black/50 border-white/20"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Floating Save Button */}
        {hasChanges && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 animate-fade-in-up">
            <button
              onClick={handleSave}
              disabled={mutation.isPending}
              className="flex items-center gap-2 px-6 py-3 rounded-full font-bold text-black shadow-lg hover:scale-105 transition-transform"
              style={{ background: 'var(--primary-glow)', boxShadow: '0 0 20px rgba(59, 130, 246, 0.5)' }}
            >
              <Save size={18} />
              {mutation.isPending ? 'Saving...' : 'Save Configuration'}
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
