'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';

export const HoverMenuEnabledContext = createContext<boolean>(true);

export type HoverMenuAccent =
  | 'emerald'
  | 'cyan'
  | 'sky'
  | 'amber'
  | 'rose'
  | 'indigo'
  | 'slate';

export interface HoverMenuContextInfo {
  /** Short live status summary, e.g. "0/3 eingenommen · 1 Konflikt gelöst" */
  summary: string;
  /** Optional secondary guidance or next due hint */
  detail?: string;
  /** Compact status badge in header (e.g. "0%", "76,9 kg", "500 ml") */
  badge?: string;
  /** Subtle category tone matching the 5-category color system */
  tone?: HoverMenuAccent;
}

export interface HoverMenuAction {
  id: string;
  label: string;
  /** Optional concise context description below the action label */
  description?: string;
  meta?: string;
  icon?: React.ComponentType<{ className?: string }>;
  accent?: HoverMenuAccent;
  onSelect: () => void;
}

interface HoverActionMenuProps {
  menuLabel: string;
  headerTitle?: string;
  /** Live context info block displayed at the top of the hover popover */
  contextInfo?: HoverMenuContextInfo;
  actions: HoverMenuAction[];
  position?: 'above' | 'below';
  align?: 'left' | 'center' | 'right';
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}

function getAccentIconClass(accent?: HoverMenuAccent): string {
  switch (accent) {
    case 'emerald':
      return 'text-emerald-300';
    case 'cyan':
    case 'sky':
      return 'text-sky-300';
    case 'amber':
      return 'text-amber-300';
    case 'rose':
      return 'text-rose-300';
    case 'indigo':
      return 'text-indigo-300';
    default:
      return 'text-slate-300';
  }
}

function getToneHeaderClasses(tone?: HoverMenuAccent): {
  border: string;
  surface: string;
  kicker: string;
  badge: string;
} {
  switch (tone) {
    case 'emerald':
      return {
        border: 'border-emerald-400/25',
        surface: 'bg-emerald-950/35 border-emerald-400/20',
        kicker: 'text-emerald-300',
        badge: 'text-emerald-200',
      };
    case 'amber':
      return {
        border: 'border-amber-400/25',
        surface: 'bg-amber-950/35 border-amber-400/20',
        kicker: 'text-amber-300',
        badge: 'text-amber-200',
      };
    case 'sky':
    case 'cyan':
      return {
        border: 'border-sky-400/25',
        surface: 'bg-sky-950/35 border-sky-400/20',
        kicker: 'text-sky-300',
        badge: 'text-sky-200',
      };
    case 'rose':
      return {
        border: 'border-rose-400/25',
        surface: 'bg-rose-950/35 border-rose-400/20',
        kicker: 'text-rose-300',
        badge: 'text-rose-200',
      };
    case 'indigo':
      return {
        border: 'border-indigo-400/28',
        surface: 'bg-indigo-950/40 border-indigo-400/22',
        kicker: 'text-indigo-300',
        badge: 'text-indigo-200',
      };
    default:
      return {
        border: 'border-white/[0.14]',
        surface: 'bg-white/[0.04] border-white/[0.08]',
        kicker: 'text-slate-300',
        badge: 'text-slate-200',
      };
  }
}

export default function HoverActionMenu({
  menuLabel,
  headerTitle,
  contextInfo,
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
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const handleMouseEnter = () => {
    if (!isEnabled) return;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpen(true);
  };

  const handleMouseLeave = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = setTimeout(() => {
      setOpen(false);
    }, 150);
  };

  const handleTouchStart = () => {
    if (!isEnabled) return;
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = setTimeout(() => {
      setOpen(true);
    }, 420);
  };

  const handleTouchEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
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

  const toneClasses = getToneHeaderClasses(contextInfo?.tone);

  return (
    <div
      className={`relative ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onFocus={handleMouseEnter}
      onBlur={handleMouseLeave}
      onClick={() => {
        clearTimers();
        setOpen(false);
      }}
      onKeyDown={handleKeyDown}
    >
      {children}

      <AnimatePresence>
        {isEnabled && open && (actions.length > 0 || contextInfo) && (
          <motion.div
            role="menu"
            aria-label={menuLabel}
            initial={{ opacity: 0, y: position === 'above' ? 6 : -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: position === 'above' ? 4 : -4, scale: 0.97 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            className={`absolute ${positionClass} ${alignClass} z-50 w-[258px] max-w-[calc(100vw-28px)] rounded-2xl bg-[#0B1222]/96 backdrop-blur-2xl border ${toneClasses.border} shadow-[0_22px_48px_-12px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.12)] p-2`}
          >
            {(headerTitle || contextInfo) && (
              <div
                className={`rounded-xl border px-2.5 py-2 mb-1.5 ${toneClasses.surface}`}
              >
                {headerTitle && (
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-[11px] font-semibold tracking-tight truncate ${toneClasses.kicker}`}
                    >
                      {headerTitle}
                    </p>
                    {contextInfo?.badge && (
                      <span
                        className={`font-mono tabular-nums text-[10.5px] font-semibold shrink-0 ${toneClasses.badge}`}
                      >
                        {contextInfo.badge}
                      </span>
                    )}
                  </div>
                )}

                {contextInfo && (
                  <div className={headerTitle ? 'mt-1 space-y-0.5' : 'space-y-0.5'}>
                    <p className="text-[11px] font-medium text-slate-100 leading-snug">
                      {contextInfo.summary}
                    </p>
                    {contextInfo.detail && (
                      <p className="text-[10px] text-slate-400 leading-snug">
                        {contextInfo.detail}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {actions.length > 0 && (
              <div className="space-y-0.5">
                {actions.map((action) => {
                  const Icon = action.icon;
                  const iconTone = getAccentIconClass(action.accent);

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
                          <Icon
                            className={`h-3.5 w-3.5 shrink-0 ${iconTone}`}
                            aria-hidden="true"
                          />
                        )}
                        <span className="min-w-0">
                          <span className="block text-xs font-medium text-slate-100 truncate">
                            {action.label}
                          </span>
                          {action.description && (
                            <span className="block text-[10px] text-slate-400 truncate">
                              {action.description}
                            </span>
                          )}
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
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
