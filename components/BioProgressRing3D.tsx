'use client';

import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Clock, ShieldCheck, Smartphone, Sparkles } from 'lucide-react';
import type { SupplementItem } from '@/types/supplement';
import { SLOT_BY_ID } from '@/lib/supplement-engine';

interface BioProgressRing3DProps {
  takenCount: number;
  totalCount: number;
  percentage: number;
  nextDue: SupplementItem | null;
  synergyCount: number;
  resolvedConflictCount: number;
  onQuickTakeNext?: (id: string) => void;
  appIconBadgeEnabled?: boolean;
  appIconBadgeLabel?: string | null;
  onOpenAppIconBadge?: () => void;
}

export default function BioProgressRing3D({
  takenCount,
  totalCount,
  percentage,
  nextDue,
  synergyCount,
  resolvedConflictCount,
  onQuickTakeNext,
  appIconBadgeEnabled = true,
  appIconBadgeLabel = null,
  onOpenAppIconBadge,
}: BioProgressRing3DProps) {
  const size = 72;
  const strokeWidth = 6;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedPct = Math.max(0, Math.min(100, percentage));
  const strokeDashoffset = circumference - (clampedPct / 100) * circumference;

  const isComplete = totalCount > 0 && takenCount === totalCount;

  return (
    <section
      aria-label="Tagesfortschritt"
      className="w-full"
    >
      <div className="relative rounded-[20px] bg-[#0D1424]/50 backdrop-blur-md border border-white/[0.07] px-3.5 py-3 shadow-[0_10px_24px_-16px_rgba(0,0,0,0.65)] overflow-hidden">
        {/* Compact Horizontal Progress & Next Action Row */}
        <div className="flex items-center gap-3">
          {/* Understated Mini Bio-Ring */}
          <div
            className="relative flex items-center justify-center shrink-0"
            style={{ width: size, height: size }}
          >
            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              role="img"
              aria-label={`Tagesfortschritt ${clampedPct} Prozent, ${takenCount} von ${totalCount} Supplements eingenommen`}
            >
              <defs>
                <linearGradient id="bioRingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#06B6D4" />
                </linearGradient>
              </defs>

              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="rgba(148, 163, 184, 0.14)"
                strokeWidth={strokeWidth}
              />

              <motion.circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="url(#bioRingGradient)"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={false}
                animate={{ strokeDashoffset }}
                transition={{ type: 'spring', stiffness: 90, damping: 18 }}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="font-display text-[17px] leading-none font-bold tracking-tight text-white font-mono tabular-nums">
                {clampedPct}%
              </span>
              <span className="mt-0.5 text-[10px] font-mono tabular-nums text-slate-400 leading-none">
                {takenCount}/{totalCount}
              </span>
            </div>
          </div>

          {/* Compact Next Action Info */}
          <div className="min-w-0 flex-1">
            {isComplete ? (
              <div className="space-y-0.5">
                <p className="text-[11px] font-medium text-emerald-300/90 flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Bio-Tagesziel erreicht</span>
                </p>
                <p className="text-xs text-slate-300 truncate">
                  Alle {totalCount} Supplements eingenommen
                </p>
              </div>
            ) : nextDue ? (
              <div className="space-y-0.5">
                <p className="text-[11px] text-slate-400 flex items-center gap-1 truncate">
                  <Clock className="h-3 w-3 text-cyan-400/80 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    Nächste ·{' '}
                    <span className="font-mono tabular-nums text-slate-300">
                      {nextDue.recommendedTime} Uhr
                    </span>
                  </span>
                </p>
                <p className="text-[13px] font-medium text-slate-100 truncate leading-snug">
                  {nextDue.name}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {SLOT_BY_ID[nextDue.timeSlot]?.label}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Füge dein erstes Supplement über Scannen hinzu.
              </p>
            )}
          </div>

          {/* Subtle Compact Quick Action */}
          {!isComplete && nextDue && onQuickTakeNext && (
            <button
              type="button"
              onClick={() => onQuickTakeNext(nextDue.id)}
              className="shrink-0 min-h-[38px] px-3 rounded-xl bg-emerald-500/85 hover:bg-emerald-400 active:scale-[0.97] text-slate-950 font-semibold text-[11px] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              Abhaken
            </button>
          )}
        </div>

        {/* Quiet Single-Line Footer: Chronobiology & Phone App-Icon Badge */}
        <div className="mt-2.5 pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2 text-[10.5px] text-slate-400">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <span className="flex items-center gap-1 whitespace-nowrap">
              <Sparkles className="h-3 w-3 text-emerald-400/80 shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums text-slate-300">{synergyCount}</span>{' '}
              Synergien
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="flex items-center gap-1 whitespace-nowrap">
              <ShieldCheck className="h-3 w-3 text-amber-400/80 shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums text-slate-300">
                {resolvedConflictCount}
              </span>{' '}
              Konflikte
            </span>
          </div>

          {onOpenAppIconBadge && (
            <button
              type="button"
              onClick={onOpenAppIconBadge}
              aria-label="Anzeige auf Telefon-Icon konfigurieren"
              className="shrink-0 min-h-[28px] px-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.07] text-[10.5px] font-medium text-slate-300 flex items-center gap-1.5 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <Smartphone className="h-3 w-3 text-emerald-400/85 shrink-0" aria-hidden="true" />
              <span>App-Icon</span>
              {appIconBadgeEnabled && appIconBadgeLabel ? (
                <span className="min-w-[16px] h-[16px] px-1 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-[9.5px] font-mono tabular-nums text-emerald-300 flex items-center justify-center">
                  {appIconBadgeLabel}
                </span>
              ) : !appIconBadgeEnabled ? (
                <span className="text-[9.5px] text-slate-500">Aus</span>
              ) : null}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
