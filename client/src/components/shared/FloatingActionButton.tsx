import React, { useState } from 'react';
import { Plus, X, ArrowDownLeft, ArrowUpRight, ArrowDownUp, Target } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface FloatingActionButtonProps {
  role: 'parent' | 'child';
}

export const FloatingActionButton: React.FC<FloatingActionButtonProps> = ({ role }) => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  const toggleOpen = () => setIsOpen(!isOpen);

  const actions = [
    { label: 'Receive Money', icon: ArrowDownLeft, color: 'var(--credit-glow)', path: `/${role}/add-credit` },
    { label: 'Spend Cash', icon: ArrowUpRight, color: 'var(--debit-glow)', path: `/${role}/add-debit` },
    { label: 'Transfer Money', icon: ArrowDownUp, color: 'var(--primary-glow)', path: `/${role}/transfer` },
  ];

  if (role === 'child') {
    actions.push({ label: 'Fund Goal', icon: Target, color: 'var(--secondary-glow)', path: `/child/goals` });
  }

  return (
    <div className="fixed bottom-24 right-6 z-50 flex flex-col items-end">
      {isOpen && (
        <div className="flex flex-col items-end gap-3 mb-4 animate-fade-in-up">
          {actions.map((action, index) => (
            <div key={index} className="flex items-center gap-3">
              <span className="bg-black/80 text-white text-xs px-3 py-1.5 rounded-lg shadow-lg font-medium tracking-wide border border-white/10">
                {action.label}
              </span>
              <button
                onClick={() => {
                  setIsOpen(false);
                  navigate(action.path);
                }}
                className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-110 glass"
                style={{ color: action.color }}
              >
                <action.icon size={20} />
              </button>
            </div>
          ))}
        </div>
      )}
      
      <button
        onClick={toggleOpen}
        className={`w-14 h-14 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 ${isOpen ? 'rotate-45' : 'rotate-0'}`}
        style={{
          background: isOpen ? 'var(--surface-elevated)' : 'var(--primary)',
          color: 'white',
          boxShadow: isOpen ? 'none' : 'var(--shadow-glow-primary)'
        }}
      >
        {isOpen ? <X size={24} /> : <Plus size={24} />}
      </button>

      {/* Backdrop when open */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[-1]" 
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};
