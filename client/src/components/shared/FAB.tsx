import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

interface FABProps {
  icon: LucideIcon;
  onClick: () => void;
  label?: string;
  position?: 'bottom-right' | 'bottom-left' | 'bottom-center';
  color?: 'primary' | 'secondary' | 'danger';
}

export function FAB({ icon: Icon, onClick, label, position = 'bottom-right', color = 'primary' }: FABProps) {
  const positionClasses = {
    'bottom-right': 'bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] right-6',
    'bottom-left': 'bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] left-6',
    'bottom-center': 'bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2',
  };

  const bgClasses = {
    primary: 'bg-primary-glow text-black',
    secondary: 'bg-white/10 text-white backdrop-blur-md border border-white/20',
    danger: 'bg-debit-glow text-black',
  };

  const handleClick = () => {
    Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    onClick();
  };

  return (
    <motion.button
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      whileTap={{ scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      onClick={handleClick}
      className={`fixed z-40 flex items-center justify-center shadow-[0_8px_32px_rgba(0,0,0,0.4)] ${positionClasses[position]} ${bgClasses[color]} ${label ? 'px-5 py-3 rounded-full gap-2' : 'w-14 h-14 rounded-full'}`}
    >
      <Icon size={label ? 20 : 24} />
      {label && <span className="font-bold text-sm tracking-wide">{label}</span>}
    </motion.button>
  );
}
