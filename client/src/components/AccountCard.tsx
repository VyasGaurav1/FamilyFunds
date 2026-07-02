import React from 'react';
import { Wallet, Landmark, Target, Gift, HelpCircle } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface AccountCardProps {
  id: string;
  name: string;
  type: string;
  balance: number;
  currency: string;
  onClick?: () => void;
}

const getAccountStyle = (type: string) => {
  switch (type) {
    case 'CASH_WALLET':
      return { icon: Wallet, color: 'var(--credit-glow)', bg: 'var(--credit-light)' };
    case 'TREASURY':
    case 'MAIN_BALANCE':
      return { icon: Landmark, color: 'var(--primary-glow)', bg: 'var(--primary-light)' };
    case 'SAVINGS_GOAL':
      return { icon: Target, color: 'var(--secondary-glow)', bg: 'var(--secondary-light)' };
    case 'ALLOWANCE':
      return { icon: Gift, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' };
    default:
      return { icon: HelpCircle, color: 'white', bg: 'rgba(255,255,255,0.1)' };
  }
};

export const AccountCard: React.FC<AccountCardProps> = ({ name, type, balance, onClick }) => {
  const { icon: Icon, color, bg } = getAccountStyle(type);

  return (
    <div 
      onClick={onClick}
      className="relative overflow-hidden rounded-[1.5rem] p-5 glass cursor-pointer transition-transform hover:scale-[1.02] active:scale-[0.98]"
    >
      <div className="absolute top-0 right-0 w-24 h-24 blur-[40px] rounded-full pointer-events-none" style={{ background: color, opacity: 0.15 }} />
      
      <div className="flex justify-between items-start mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: bg, color: color }}>
            <Icon size={20} />
          </div>
          <div>
            <h3 className="font-bold text-white text-sm">{name}</h3>
            <p className="text-[10px] uppercase tracking-wider text-text-tertiary font-bold mt-0.5">{type.replace('_', ' ')}</p>
          </div>
        </div>
      </div>
      
      <div>
        <p className="text-[10px] uppercase tracking-widest text-text-tertiary font-bold mb-1">Current Balance</p>
        <p className="text-2xl font-bold font-mono text-white">
          {formatCurrency(balance)}
        </p>
      </div>
    </div>
  );
};
