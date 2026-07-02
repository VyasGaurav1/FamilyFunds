import React, { useState, useRef, useEffect } from 'react';
import { motion, useAnimation, type PanInfo } from 'framer-motion';
import { Loader2, ArrowDown } from 'lucide-react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

interface PullToRefreshProps {
  onRefresh: () => Promise<void>;
  children: React.ReactNode;
}

export function PullToRefresh({ onRefresh, children }: PullToRefreshProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const controls = useAnimation();
  const y = useRef(0);
  const PULL_THRESHOLD = 80;

  const handleDragEnd = async (event: any, info: PanInfo) => {
    if (info.offset.y > PULL_THRESHOLD && !isRefreshing) {
      try { await Haptics.impact({ style: ImpactStyle.Medium }); } catch (e) {}
      setIsRefreshing(true);
      await controls.start({ y: 60 });
      await onRefresh();
      setIsRefreshing(false);
      controls.start({ y: 0 });
    } else {
      controls.start({ y: 0 });
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Loading Indicator Behind Content */}
      {isRefreshing && (
        <div className="absolute top-0 left-0 w-full h-[60px] flex items-center justify-center -z-10">
          <Loader2 size={24} className="text-primary-glow animate-spin" />
        </div>
      )}
      
      {/* Scrollable Content */}
      <motion.div
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.5 }}
        onDragEnd={handleDragEnd}
        animate={controls}
        className="w-full h-full bg-background"
      >
        <div className="w-full h-full overflow-y-auto hide-scrollbar touch-pan-y pointer-events-auto">
          {children}
        </div>
      </motion.div>
    </div>
  );
}
