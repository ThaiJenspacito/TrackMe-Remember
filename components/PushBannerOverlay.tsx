'use client';

import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, Check, Clock, X } from 'lucide-react';
import type {
  NotificationPlatformStyle,
  SnoozeMinutes,
  SupplementItem,
} from '@/types/supplement';
import { SLOT_BY_ID } from '@/lib/supplement-engine';

interface PushBannerOverlayProps {
  visible: boolean;
  supplement: SupplementItem | null;
  platformStyle: NotificationPlatformStyle;
  snoozeMinutes: SnoozeMinutes;
  onTakeNow: (supplementId: string) => void;
  onSnooze: () => void;
  onDismiss: () => void;
}

export default function PushBannerOverlay({
  visible,
  supplement,
  platformStyle,
  snoozeMinutes,
  onTakeNow,
  onSnooze,
  onDismiss,
}: PushBannerOverlayProps) {
  const isIOS = platformStyle === 'ios';

  return (
    <AnimatePresence>
      {visible && supplement && (
        <motion.div
          role="alert"
          aria-live="assertive"
          initial={{ y: -120, opacity: 0, scale: 0.96 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -120, opacity: 0, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          className="absolute inset-x-3 top-3 sm:top-11 z-50"
        >
          <div
            className={`backdrop-blur-2xl border shadow-[0_24px_54px_-12px_rgba(0,0,0,0.9)] p-3.5 ${
              isIOS
                ? 'rounded-[26px] bg-[#131C31]/92 border-white/[0.16]'
                : 'rounded-2xl bg-[#101828]/95 border-emerald-400/25'
            }`}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center text-slate-950 shrink-0 shadow-md">
                  <Bell className="h-4.5 w-4.5 stroke-[2.3]" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                    <span className="font-semibold text-slate-100">Supplement Reminder</span>
                    <span aria-hidden="true">·</span>
                    <span>{isIOS ? 'iOS Push' : 'Android Push'}</span>
                    <span aria-hidden="true">·</span>
                    <span>Jetzt</span>
                  </div>
                  <p className="text-sm font-semibold text-white truncate mt-0.5">
                    {supplement.name}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onDismiss}
                aria-label="Push-Benachrichtigung schließen"
                className="min-h-[36px] min-w-[36px] -mr-1 -mt-1 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Body */}
            <p className="mt-2 text-xs text-slate-200/90 leading-relaxed">
              {SLOT_BY_ID[supplement.timeSlot]?.label} ({supplement.recommendedTime} Uhr) —{' '}
              {supplement.dosagePerServing}.
            </p>

            {/* Quick Actions */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onTakeNow(supplement.id)}
                className="min-h-[42px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
              >
                <Check className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                <span>Jetzt einnehmen</span>
              </button>
              <button
                type="button"
                onClick={onSnooze}
                className="min-h-[42px] px-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] active:scale-[0.98] text-slate-100 font-medium text-xs flex items-center justify-center gap-1.5 border border-white/[0.1] transition-all whitespace-nowrap"
              >
                <Clock className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                <span>{snoozeMinutes} Min. Snooze</span>
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
