import React, { useState } from 'react';
import { useOps } from '../../hooks/useOps';
import { Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface FinancialFreezeWrapperProps {
  children: React.ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
}

export const FinancialFreezeWrapper: React.FC<FinancialFreezeWrapperProps> = ({ children, className, onClick }) => {
  const { maintenanceLevel } = useOps();
  const isFrozen = maintenanceLevel === 'FINANCIAL_FREEZE' || maintenanceLevel === 'FULL';
  const [showToast, setShowToast] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    if (isFrozen) {
      e.preventDefault();
      e.stopPropagation();
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
      return;
    }
    
    if (onClick) {
      onClick(e);
    }
  };

  return (
    <div className={`relative inline-block ${className || ''}`} onClick={handleClick}>
      <div className={isFrozen ? 'opacity-50 pointer-events-none' : ''}>
        {children}
      </div>
      
      {isFrozen && (
        <div className="absolute inset-0 z-10 flex items-center justify-center cursor-not-allowed">
          {/* Invisible overlay to capture clicks */}
        </div>
      )}

      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-max max-w-xs z-50 pointer-events-none"
          >
            <div className="glass px-4 py-2 rounded-xl border border-red-500/30 flex items-center gap-2 shadow-xl">
              <Lock size={14} className="text-red-400" />
              <p className="text-[10px] font-bold tracking-wide uppercase text-white">
                Transfers temporarily disabled for maintenance
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
