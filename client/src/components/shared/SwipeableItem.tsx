import React, { useRef, useState } from 'react';
import { motion, useAnimation, useMotionValue, type PanInfo } from 'framer-motion';

interface SwipeAction {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  color: string;
}

interface SwipeableItemProps {
  children: React.ReactNode;
  leftAction?: SwipeAction;
  rightAction?: SwipeAction;
}

const SWIPE_THRESHOLD = 80;

export function SwipeableItem({ children, leftAction, rightAction }: SwipeableItemProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const controls = useAnimation();
  const [isSwiping, setIsSwiping] = useState(false);

  const handleDragEnd = async (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    setIsSwiping(false);
    const offset = info.offset.x;
    const velocity = info.velocity.x;

    if (offset > SWIPE_THRESHOLD || velocity > 500) {
      if (leftAction) {
        try { await import('@capacitor/haptics').then(m => m.Haptics.impact({ style: m.ImpactStyle.Medium })); } catch (e) {}
        await controls.start({ x: window.innerWidth });
        leftAction.onClick();
      }
    } else if (offset < -SWIPE_THRESHOLD || velocity < -500) {
      if (rightAction) {
        try { await import('@capacitor/haptics').then(m => m.Haptics.impact({ style: m.ImpactStyle.Medium })); } catch (e) {}
        await controls.start({ x: -window.innerWidth });
        rightAction.onClick();
      }
    }

    // Reset back to center if not removed or after action
    controls.start({ x: 0, transition: { type: 'spring', stiffness: 400, damping: 30 } });
  };

  return (
    <div ref={containerRef} className="relative overflow-hidden w-full">
      {/* Background Actions */}
      <div className="absolute inset-0 flex justify-between items-center z-0">
        <div 
          className="flex-1 h-full flex items-center justify-start pl-6"
          style={{ background: leftAction?.color || 'transparent', opacity: leftAction ? 1 : 0 }}
        >
          {leftAction && (
            <div className="flex flex-col items-center justify-center gap-1">
              {leftAction.icon}
              <span className="text-[10px] uppercase font-bold tracking-wider">{leftAction.label}</span>
            </div>
          )}
        </div>
        <div 
          className="flex-1 h-full flex items-center justify-end pr-6"
          style={{ background: rightAction?.color || 'transparent', opacity: rightAction ? 1 : 0 }}
        >
          {rightAction && (
            <div className="flex flex-col items-center justify-center gap-1">
              {rightAction.icon}
              <span className="text-[10px] uppercase font-bold tracking-wider">{rightAction.label}</span>
            </div>
          )}
        </div>
      </div>

      {/* Swipeable Content */}
      <motion.div
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.4}
        onDragStart={() => setIsSwiping(true)}
        onDragEnd={handleDragEnd}
        animate={controls}
        style={{ x }}
        className="relative z-10 w-full"
      >
        {children}
      </motion.div>
    </div>
  );
}
