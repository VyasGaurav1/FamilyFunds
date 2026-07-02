import React, { useState } from 'react';
import { FAB } from './FAB';
import { BottomSheet } from './BottomSheet';
import { Plus } from 'lucide-react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

interface ActionMenuItem {
  icon: React.ElementType;
  label: string;
  description?: string;
  onClick: () => void;
  color?: 'primary' | 'secondary' | 'danger' | 'credit' | 'debit';
}

interface ActionMenuFABProps {
  actions: ActionMenuItem[];
}

export function ActionMenuFAB({ actions }: ActionMenuFABProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleOpen = () => {
    Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    setIsOpen(true);
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  const handleAction = (onClick: () => void) => {
    Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    handleClose();
    onClick();
  };

  return (
    <>
      <FAB icon={Plus} onClick={handleOpen} color="primary" />
      <BottomSheet isOpen={isOpen} onClose={handleClose} title="Quick Actions">
        <div className="flex flex-col gap-3 py-4">
          {actions.map((action, index) => {
            const Icon = action.icon;
            let iconColorClass = 'text-white';
            let bgClass = 'bg-white/5';
            
            if (action.color === 'primary') {
              iconColorClass = 'text-[var(--primary-glow)]';
              bgClass = 'bg-[var(--primary-glow)]/10';
            } else if (action.color === 'danger' || action.color === 'debit') {
              iconColorClass = 'text-[var(--debit-glow)]';
              bgClass = 'bg-[var(--debit-glow)]/10';
            } else if (action.color === 'credit') {
              iconColorClass = 'text-[var(--credit-glow)]';
              bgClass = 'bg-[var(--credit-glow)]/10';
            } else if (action.color === 'secondary') {
              iconColorClass = 'text-[var(--secondary-glow)]';
              bgClass = 'bg-[var(--secondary-glow)]/10';
            }

            return (
              <button
                key={index}
                onClick={() => handleAction(action.onClick)}
                className="flex items-center gap-4 p-4 rounded-2xl border border-white/5 bg-black/40 hover:bg-white/5 transition-all text-left"
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${bgClass}`}>
                  <Icon size={24} className={iconColorClass} />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">{action.label}</h3>
                  {action.description && (
                    <p className="text-xs text-white/50 mt-1">{action.description}</p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </BottomSheet>
    </>
  );
}
