'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Clock,
  Pencil,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { SupplementItem } from '@/types/supplement';
import { formatDaysOfWeekDE } from '@/lib/supplement-engine';

interface SupplementCompactRowProps {
  item: SupplementItem;
  takenAt?: string;
  onToggleTaken: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit?: () => void;
}

export default function SupplementCompactRow({
  item,
  takenAt,
  onToggleTaken,
  onDelete,
  onEdit,
}: SupplementCompactRowProps) {
  const [expanded, setExpanded] = useState(false);
  const isTaken = Boolean(takenAt);
  const scheduleLabel = formatDaysOfWeekDE(item.daysOfWeek);

  const toneBorder = isTaken
    ? 'border-emerald-400/35 bg-emerald-950/20'
    : item.accentTone === 'amber'
      ? 'border-amber-400/20 bg-[#0D1424]/75'
      : item.accentTone === 'cyan'
        ? 'border-cyan-400/20 bg-[#0D1424]/75'
        : 'border-white/[0.09] bg-[#0D1424]/75';

  return (
    <article
      className={`rounded-2xl border backdrop-blur-lg transition-colors overflow-hidden ${toneBorder}`}
    >
      <div className="flex items-center gap-2.5 px-3 py-2.5 min-h-[58px]">
        {/* Quick Taken Toggle */}
        <button
          type="button"
          onClick={() => onToggleTaken(item.id)}
          aria-pressed={isTaken}
          aria-label={
            isTaken
              ? `${item.name} als nicht eingenommen markieren`
              : `${item.name} als eingenommen abhaken`
          }
          className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
            isTaken
              ? 'bg-emerald-500 border-emerald-300 text-slate-950 shadow-[0_0_14px_rgba(16,185,129,0.45)]'
              : 'bg-[#070B14]/80 border-white/[0.15] text-slate-500 hover:border-emerald-400/60 hover:text-emerald-300'
          }`}
        >
          <Check className={`h-4 w-4 ${isTaken ? 'stroke-[2.8]' : 'opacity-40'}`} aria-hidden="true" />
        </button>

        {/* Main Compact Info */}
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="flex-1 min-w-0 text-left flex items-center justify-between gap-2 focus-visible:outline-none"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3
                className={`text-xs font-semibold truncate ${
                  isTaken ? 'text-emerald-200 line-through decoration-emerald-400/50' : 'text-white'
                }`}
              >
                {item.name}
              </h3>
              {item.conflictResolution && (
                <AlertTriangle
                  className="h-3 w-3 text-amber-400 shrink-0"
                  aria-label="Abstandshinweis vorhanden"
                />
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-400 min-w-0">
              <span className="font-mono tabular-nums text-cyan-300 font-medium inline-flex items-center gap-0.5 shrink-0">
                <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                {item.recommendedTime}
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="font-mono text-[10px] text-emerald-300/85 shrink-0">
                {scheduleLabel}
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="truncate">{item.dosagePerServing}</span>
            </div>
          </div>

          <ChevronDown
            className={`h-4 w-4 text-slate-400 shrink-0 transition-transform ${
              expanded ? 'rotate-180 text-cyan-300' : ''
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.16 }}
            className="overflow-hidden border-t border-white/[0.07] bg-[#070B14]/65 px-3 py-2.5 space-y-2 text-[11px]"
          >
            <p className="text-slate-300 leading-relaxed">{item.whyThisTime}</p>

            {item.conflictResolution && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-400/25 px-2.5 py-1.5 text-amber-200 flex items-start gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{item.conflictResolution.summary}</span>
              </div>
            )}

            {item.synergies.length > 0 && (
              <div className="flex items-center gap-1.5 text-emerald-300/90">
                <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  Synergie: {item.synergies[0].withSupplementName}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[10px] text-slate-500 font-mono truncate">
                {item.brand} · {item.dosageForm}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                {onEdit && (
                  <button
                    type="button"
                    onClick={onEdit}
                    className="min-h-[34px] px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-cyan-200 text-[10px] font-medium flex items-center gap-1 transition-colors"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                    <span>Anpassen</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  className="min-h-[34px] px-2.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-[10px] font-medium flex items-center gap-1 transition-colors"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>Entfernen</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}
