'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';

export const HoverMenuEnabledContext = createContext<boolean>(true);

export interface HoverMenuAction {
  id: string;
  label: string;
  meta?: string;
  icon?: React.ComponentType<{ className?: string }>;
  accent?: 'emerald' | 'cyan' | 'amber' | 'slate';
  onSelect: () => void;
}

interface HoverActionMenuProps {
  menuLabel: string;
  headerTitle?: string;
  actions: HoverMenuAction[];
  position?: 'above' | 'below';
  align?: 'left' | 'center' | 'right';
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}

export default function HoverActionMenu({
  menuLabel,
  headerTitle,
  actions,
  position = 'below',
  align = 'center',
  disabled = false,
  className = '',
  children,
}: HoverActionMenuProps) {
  const globalEnabled = useContext(HoverMenuEnabledContext);
  const isEnabled = globalEnabled && !disabled;
  const [open, setOpen] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimer();
  }, []);

  const handleMouseEnter = () => {
    if (!isEnabled) return;
    clearTimer();
    setOpen(true);
  };

  const handleMouseLeave = () => {
    clearTimer();
    closeTimerRef.current = setTimeout(() => {
      setOpen(false);
    }, 150);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const alignClass =
    align === 'left'
      ? 'left-0'
      : align === 'right'
        ? 'right-0'
        : 'left-1/2 -translate-x-1/2';

  const positionClass =
    position === 'above' ? 'bottom-full mb-2' : 'top-full mt-2';

  return (
    <div
      className={`relative ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={() => {
        clearTimer();
        setOpen(false);
      }}
      onKeyDown={handleKeyDown}
    >
      {children}

      <AnimatePresence>
        {isEnabled && open && actions.length > 0 && (
          <motion.div
            role="menu"
            aria-label={menuLabel}
            initial={{ opacity: 0, y: position === 'above' ? 6 : -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: position === 'above' ? 4 : -4, scale: 0.97 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            className={`absolute ${positionClass} ${alignClass} z-50 w-[244px] max-w-[calc(100vw-32px)] rounded-2xl bg-[#0B1222]/96 backdrop-blur-2xl border border-white/[0.14] shadow-[0_22px_48px_-12px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.12)] p-1.5`}
          >
            {headerTitle && (
              <div className="px-2.5 pt-1 pb-1.5 mb-1 border-b border-white/[0.08]">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400 truncate">
                  {headerTitle}
                </p>
              </div>
            )}

            <div className="space-y-0.5">
              {actions.map((action) => {
                const Icon = action.icon;
                const iconTone =
                  action.accent === 'emerald'
                    ? 'text-emerald-400'
                    : action.accent === 'cyan'
                      ? 'text-cyan-400'
                      : action.accent === 'amber'
                        ? 'text-amber-300'
                        : 'text-slate-300';

                return (
                  <button
                    key={action.id}
                    type="button"
                    role="menuitem"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpen(false);
                      action.onSelect();
                    }}
                    className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl hover:bg-white/[0.09] active:bg-white/[0.13] text-left flex items-center justify-between gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {Icon && (
                        <Icon className={`h-3.5 w-3.5 shrink-0 ${iconTone}`} aria-hidden="true" />
                      )}
                      <span className="text-xs font-medium text-slate-100 truncate">
                        {action.label}
                      </span>
                    </span>
                    <span className="flex items-center gap-1 shrink-0">
                      {action.meta && (
                        <span className="text-[10px] font-mono tabular-nums text-slate-400">
                          {action.meta}
                        </span>
                      )}
                      <ChevronRight className="h-3 w-3 text-slate-500" aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
