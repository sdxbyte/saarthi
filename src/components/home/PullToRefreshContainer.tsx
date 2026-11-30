import React, { useState, useRef, useEffect, ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RefreshCw, ArrowDown, CheckCircle2, Sparkles, Clock } from 'lucide-react';

interface PullToRefreshContainerProps {
  children: ReactNode;
  onRefresh: () => Promise<void> | void;
  currentLang: 'en' | 'ne';
  theme?: 'dark' | 'light';
  lastRefreshedAt?: string;
}

export const PullToRefreshContainer: React.FC<PullToRefreshContainerProps> = ({
  children,
  onRefresh,
  currentLang,
  theme = 'dark',
  lastRefreshedAt = 'Just now'
}) => {
  const isDark = theme === 'dark';
  const containerRef = useRef<HTMLDivElement>(null);

  const [startY, setStartY] = useState<number | null>(null);
  const [pullDistance, setPullDistance] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [justRefreshed, setJustRefreshed] = useState<boolean>(false);

  // Maximum pull distance pixels & activation threshold
  const PULL_THRESHOLD = 75;
  const MAX_PULL = 130;

  const getScrollTop = () => {
    return window.scrollY || document.documentElement.scrollTop || (containerRef.current ? containerRef.current.scrollTop : 0);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (getScrollTop() <= 0 && !isRefreshing) {
      setStartY(e.touches[0].clientY);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (startY !== null && getScrollTop() <= 0 && !isRefreshing) {
      const currentY = e.touches[0].clientY;
      const diff = currentY - startY;

      if (diff > 0) {
        // Elastic resistance formula
        const damped = Math.min(MAX_PULL, Math.pow(diff, 0.85));
        setPullDistance(damped);
      } else {
        setPullDistance(0);
      }
    }
  };

  const executeRefresh = async () => {
    setIsRefreshing(true);
    setPullDistance(PULL_THRESHOLD);

    try {
      await onRefresh();
    } finally {
      setTimeout(() => {
        setIsRefreshing(false);
        setPullDistance(0);
        setJustRefreshed(true);
        setTimeout(() => setJustRefreshed(false), 3000);
      }, 600);
    }
  };

  const handleTouchEnd = () => {
    if (startY !== null) {
      if (pullDistance >= PULL_THRESHOLD && !isRefreshing) {
        executeRefresh();
      } else {
        setPullDistance(0);
      }
      setStartY(null);
    }
  };

  // Mouse drag support for desktop testing
  const [isMouseDragging, setIsMouseDragging] = useState(false);
  const handleMouseDown = (e: React.MouseEvent) => {
    if (getScrollTop() <= 0 && !isRefreshing) {
      setStartY(e.clientY);
      setIsMouseDragging(true);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isMouseDragging || startY === null || isRefreshing) return;
    if (getScrollTop() <= 0) {
      const diff = e.clientY - startY;
      if (diff > 0) {
        const damped = Math.min(MAX_PULL, Math.pow(diff, 0.85));
        setPullDistance(damped);
      } else {
        setPullDistance(0);
      }
    }
  };

  const handleMouseUp = () => {
    if (isMouseDragging) {
      setIsMouseDragging(false);
      if (pullDistance >= PULL_THRESHOLD && !isRefreshing) {
        executeRefresh();
      } else {
        setPullDistance(0);
      }
      setStartY(null);
    }
  };

  const pullPercentage = Math.min(100, Math.round((pullDistance / PULL_THRESHOLD) * 100));

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      className="relative"
    >
      {/* Compact Refresh Status Pill Bar only visible on pull or explicit feedback */}
      <AnimatePresence>
        {(justRefreshed && !isRefreshing && pullDistance <= 10) && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-3 px-4 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-medium flex items-center justify-between gap-2"
          >
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{currentLang === 'ne' ? 'सबै फिडहरू अद्यावधिक गरिए' : 'Live feeds refreshed'}</span>
            </span>
            <span className="text-[11px] font-mono opacity-80">{lastRefreshedAt}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pull-to-Refresh Visual Indicator (Appears when dragging down or refreshing) */}
      <AnimatePresence>
        {(pullDistance > 10 || isRefreshing) && (
          <motion.div
            initial={{ opacity: 0, y: -20, height: 0 }}
            animate={{ opacity: 1, y: 0, height: Math.max(52, pullDistance) }}
            exit={{ opacity: 0, y: -20, height: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="overflow-hidden flex flex-col items-center justify-center py-2"
          >
            <div
              className={`px-4 py-2 rounded-2xl border shadow-md backdrop-blur-md flex items-center gap-3 transition-all ${
                isDark
                  ? 'bg-[#0F172A]/95 border-slate-700 text-blue-300'
                  : 'bg-white/95 border-slate-200 text-[#0B1F3A]'
              }`}
            >
              {isRefreshing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
                  <span className="text-xs font-medium">
                    {currentLang === 'ne'
                      ? 'ताजा बजार र समाचार फिड अद्यावधिक हुँदैछ...'
                      : 'Refreshing live official feeds...'}
                  </span>
                </>
              ) : (
                <>
                  <motion.div
                    animate={{ rotate: pullDistance >= PULL_THRESHOLD ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ArrowDown className={`w-4 h-4 ${pullDistance >= PULL_THRESHOLD ? 'text-emerald-500' : 'text-blue-600 dark:text-blue-400'}`} />
                  </motion.div>
                  <div className="flex flex-col text-left">
                    <span className="text-xs font-medium">
                      {pullDistance >= PULL_THRESHOLD
                        ? currentLang === 'ne'
                          ? 'छाड्नुहोस् र अद्यावधिक गर्नुहोस्'
                          : 'Release to refresh'
                        : currentLang === 'ne'
                        ? 'ताजा गर्न तल तान्नुहोस्...'
                        : 'Pull down to refresh...'}
                    </span>
                    <div className="w-28 bg-slate-200 dark:bg-slate-800 h-1 rounded-full overflow-hidden mt-1">
                      <svg viewBox="0 0 100 4" preserveAspectRatio="none" className="w-full h-full block">
                        <rect
                          x="0"
                          y="0"
                          width={pullPercentage}
                          height="4"
                          className={pullDistance >= PULL_THRESHOLD ? 'fill-emerald-500' : 'fill-blue-600'}
                        />
                      </svg>
                    </div>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Wrapped Content with Translate Y animation during pull */}
      <motion.div
        animate={{ y: isRefreshing ? 20 : Math.min(60, pullDistance * 0.4) }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      >
        {children}
      </motion.div>
    </div>
  );
};
