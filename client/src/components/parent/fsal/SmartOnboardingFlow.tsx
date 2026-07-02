import { useState } from 'react';
import { MessageSquare, Bell, Mail, Camera, Building, ArrowRight, CheckCircle2 } from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Grant SMS Permission', icon: MessageSquare, description: 'Allows us to detect bank SMS alerts automatically.' },
  { id: 2, title: 'Enable Notifications', icon: Bell, description: 'Required for failover alerts if a source disconnects.' },
  { id: 3, title: 'Connect Email (Optional)', icon: Mail, description: 'Parses email receipts from Amazon, Uber, etc.' },
  { id: 4, title: 'Enable OCR', icon: Camera, description: 'Allows scanning physical receipts using your camera.' },
  { id: 5, title: 'Future Bank Connections', icon: Building, description: 'Direct bank sync is coming soon.' },
];

export function SmartOnboardingFlow() {
  const [currentStep, setCurrentStep] = useState(1);

  return (
    <div className="glass rounded-[2rem] overflow-hidden">
      <div className="p-8 border-b border-white/10 bg-white/5">
        <h2 className="text-2xl font-bold tracking-tight">Smart Onboarding</h2>
        <p className="text-sm mt-2 text-white/70">
          Connect financial sources to eliminate manual entry. We explain exactly why each permission is needed.
        </p>
      </div>

      <div className="flex flex-col md:flex-row">
        {/* Progress Sidebar */}
        <div className="w-full md:w-1/3 p-8 border-r border-white/10 bg-black/20">
          <div className="space-y-6">
            {STEPS.map((step) => {
              const isActive = currentStep === step.id;
              const isCompleted = currentStep > step.id;
              return (
                <div key={step.id} className={`flex items-center gap-4 ${isActive ? 'opacity-100' : 'opacity-50'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${isActive ? 'border-primary-glow text-primary-glow' : isCompleted ? 'border-emerald-400 bg-emerald-400 text-black' : 'border-white/30 text-white/30'}`}>
                    {isCompleted ? <CheckCircle2 size={16} /> : <span className="text-xs font-bold">{step.id}</span>}
                  </div>
                  <span className={`text-sm font-semibold ${isActive ? 'text-primary-glow' : 'text-white'}`}>{step.title}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Content Area */}
        <div className="w-full md:w-2/3 p-12 flex flex-col justify-center">
          {STEPS.map((step) => {
            if (step.id !== currentStep) return null;
            const Icon = step.icon;
            return (
              <div key={step.id} className="animate-fade-in-up text-center max-w-sm mx-auto">
                <div className="w-24 h-24 mx-auto bg-primary-glow/20 rounded-full flex items-center justify-center mb-6">
                  <Icon size={48} className="text-primary-glow" />
                </div>
                <h3 className="text-2xl font-bold mb-4">{step.title}</h3>
                <p className="text-white/70 leading-relaxed mb-10">
                  {step.description}
                </p>
                <button
                  onClick={() => setCurrentStep(prev => Math.min(prev + 1, STEPS.length))}
                  className="glass-button w-full h-14 rounded-full flex items-center justify-center gap-2 text-white font-bold tracking-wide uppercase bg-primary-glow/20 border-primary-glow/50 hover:bg-primary-glow/30 transition-all"
                >
                  {currentStep === STEPS.length ? 'Finish Setup' : 'Allow & Continue'} <ArrowRight size={20} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
