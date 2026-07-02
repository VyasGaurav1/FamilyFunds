import { SourceHealthDashboard } from '@/components/parent/fsal/SourceHealthDashboard';
import { SmartImportCenter } from '@/components/parent/fsal/SmartImportCenter';
import { SmartOnboardingFlow } from '@/components/parent/fsal/SmartOnboardingFlow';
import { Database } from 'lucide-react';
import { useState } from 'react';

export default function FSALPage() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'import' | 'onboarding'>('dashboard');

  return (
    <div className="min-h-screen pb-24 page-container">
      <div className="pt-4 pb-8 px-6 lg:px-12 animate-fade-in-up">
        <div className="max-w-6xl mx-auto flex items-center gap-4 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-primary-glow/20 flex items-center justify-center text-primary-glow">
            <Database size={24} />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Data Sources</h1>
            <p className="text-sm mt-1" style={{ color: 'var(--text-tertiary)' }}>Financial Source Abstraction Layer</p>
          </div>
        </div>

        <div className="max-w-6xl mx-auto flex gap-4 mb-8 border-b border-white/10 pb-4 overflow-x-auto">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`px-4 py-2 rounded-full text-sm font-bold tracking-wide uppercase transition-colors ${activeTab === 'dashboard' ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white'}`}
          >
            Health Dashboard
          </button>
          <button 
            onClick={() => setActiveTab('import')}
            className={`px-4 py-2 rounded-full text-sm font-bold tracking-wide uppercase transition-colors ${activeTab === 'import' ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white'}`}
          >
            Smart Import Center
          </button>
          <button 
            onClick={() => setActiveTab('onboarding')}
            className={`px-4 py-2 rounded-full text-sm font-bold tracking-wide uppercase transition-colors ${activeTab === 'onboarding' ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white'}`}
          >
            Onboarding Flow
          </button>
        </div>

        <div className="max-w-6xl mx-auto animate-fade-in-up stagger-1">
          {activeTab === 'dashboard' && <SourceHealthDashboard />}
          {activeTab === 'import' && <SmartImportCenter />}
          {activeTab === 'onboarding' && <SmartOnboardingFlow />}
        </div>
      </div>
    </div>
  );
}
