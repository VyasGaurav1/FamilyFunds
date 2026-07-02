import React from 'react';
import { useOps } from '../../hooks/useOps';
import { AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';

export const MaintenanceOverlay: React.FC = () => {
  const { isMaintenanceMode, maintenanceMessage, isDeveloperMode } = useOps();

  if (!isMaintenanceMode) return null;
  if (isDeveloperMode) return null; // Developers bypass maintenance lock

  return (
    <div className="fixed inset-0 z-[9999] bg-black/90 flex flex-col items-center justify-center p-6 text-center backdrop-blur-md">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white/10 p-8 rounded-3xl border border-white/20 max-w-sm w-full"
      >
        <div className="w-16 h-16 bg-yellow-500/20 text-yellow-500 rounded-full flex items-center justify-center mx-auto mb-6">
          <AlertTriangle size={32} />
        </div>
        <h2 className="text-2xl font-bold text-white mb-4">Under Maintenance</h2>
        <p className="text-white/80 leading-relaxed mb-6">
          {maintenanceMessage}
        </p>
      </motion.div>
    </div>
  );
};
