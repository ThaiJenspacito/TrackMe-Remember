'use client';

import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, Clock, Dumbbell, Pill } from 'lucide-react';
import type { SupplementItem, TakenTodayMap } from '@/types/supplement';
import type { SportCompletedMap, SportSessionItem } from '@/lib/sport-engine';
import { formatIsoToTimeDE, parseTimeToMinutes } from '@/lib/timeline-engine';

interface IntakeTimelineStripProps {
  supplements: SupplementItem[];
  takenToday: TakenTodayMap;
  sportSessions: SportSessionItem[];
  sportCompletedToday: SportCompletedMap;
  onToggleTaken: (id: string) => void;
  onToggleSportSession: (id: string) => void;
  onOpenFullTimeline: () => void;
}

export default function IntakeTimelineStrip({
  supplements,
  takenToday,
  sportSessions,
  sportCompletedToday,
  onToggleTaken,
  onToggleSportSession,
  onOpenFullTimeline,
}: IntakeTimelineStripProps) {
  const combinedItems = useMemo(() => {
    const items = [
      ...supplements.map((s) => ({
        key: `supp-${s.id}`,
        id: s.id,
        kind: 'supplement' as const,
        time: s.recommendedTime,
        minutes: parseTimeToMinutes(s.recommendedTime),
        title: s.name,
        subtitle: s.dosagePerServing,
        completedIso: takenToday[s.id],
      })),
      ...sportSessions.map((w) => ({
        key: `sport-${w.id}`,
        id: w.id,
        kind: 'sport' as const,
        time: w.time,
        minutes: parseTimeToMinutes(w.time),
        title: w.title,
        subtitle: `Training · ${w.durationMin} Min. · +${w.hydrationBonusMl} ml`,
        completedIso: sportCompletedToday[w.id],
      })),
    ];

    return items.sort((a, b) => a.minutes - b.minutes);
  }, [supplements, takenToday, sportSessions, sportCompletedToday]);

  const doneCount = combinedItems.filter((item) => Boolean(item.completedIso)).length;
  const pct =
    combinedItems.length === 0
      ? 0
      : Math.round((doneCount / combinedItems.length) * 100);

  return (
    <section
      aria-label="Kompakte Einnahme-Timeline"
      className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 shadow-[0_20px_42px_-18px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.1)] space-y-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-cyan-300/90">
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{sportSessions.length > 0 ? 'Supplements & Sport' : 'Supplements'}</span>
          </div>
          <h2 className="font-display text-base font-semibold text-slate-50 mt-0.5 tracking-tight">
            Tages-Timeline
          </h2>
        </div>

        <button
          type="button"
          onClick={onOpenFullTimeline}
          className="min-h-[40px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-cyan-200 flex items-center gap-1.5 shrink-0 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <span>Vollansicht</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Animated Timeline Progress Spine */}
      <div className="space-y-1">
        <div className="h-1.5 w-full rounded-full bg-slate-900/90 overflow-hidden border border-white/[0.06]">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          />
        </div>
      </div>

      {/* Vertical Mini-Timeline Nodes */}
      {combinedItems.length === 0 ? (
        <p className="text-xs text-slate-400 leading-relaxed">
          Noch keine Einnahmen oder Sporteinheiten geplant.
        </p>
      ) : (
        <div className="relative pl-5 space-y-2">
          <div
            aria-hidden="true"
            className="absolute left-[8px] top-2.5 bottom-2.5 w-px bg-gradient-to-b from-cyan-400/50 via-emerald-400/30 to-slate-700/60"
          />

          {combinedItems.map((item) => {
            const isDone = Boolean(item.completedIso);
            const loggedLabel = formatIsoToTimeDE(item.completedIso);
            const isSport = item.kind === 'sport';

            return (
              <div key={item.key} className="relative flex items-center justify-between gap-2.5">
                {/* Node dot */}
                <span
                  aria-hidden="true"
                  className={`absolute -left-5 h-[17px] w-[17px] rounded-full border flex items-center justify-center ${
                    isDone
                      ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                      : isSport
                        ? 'bg-[#070B14] border-amber-400/70 text-amber-300'
                        : 'bg-[#070B14] border-cyan-400/60 text-cyan-300'
                  }`}
                >
                  {isDone ? (
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  ) : isSport ? (
                    <Dumbbell className="h-2.5 w-2.5" />
                  ) : (
                    <Pill className="h-2.5 w-2.5" />
                  )}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    isSport ? onToggleSportSession(item.id) : onToggleTaken(item.id)
                  }
                  aria-pressed={isDone}
                  className={`group flex-1 min-w-0 min-h-[44px] rounded-2xl border px-3 py-2 text-left flex items-center justify-between gap-2.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    isDone
                      ? 'bg-emerald-500/10 border-emerald-400/25'
                      : 'bg-[#070B14]/70 border-white/[0.07] hover:bg-white/[0.06] hover:border-cyan-400/25'
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-2.5 flex-1">
                    <span
                      className={`font-mono tabular-nums text-[11px] font-semibold shrink-0 w-10 ${
                        isSport ? 'text-amber-300' : 'text-cyan-300'
                      }`}
                    >
                      {item.time}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-medium truncate ${
                          isDone ? 'text-slate-400 line-through' : 'text-slate-100'
                        }`}
                      >
                        {item.title}
                      </p>
                      <div className="grid grid-rows-[0fr] opacity-0 group-hover:grid-rows-[1fr] group-hover:opacity-100 group-focus-visible:grid-rows-[1fr] group-focus-visible:opacity-100 transition-all duration-300 ease-out">
                        <div className="overflow-hidden">
                          <p className="text-[10px] text-slate-300/90 truncate font-mono tabular-nums pt-0.5">
                            {isDone && loggedLabel
                              ? `${isSport ? 'Absolviert' : 'Eingenommen'} · ${loggedLabel} · ${item.subtitle}`
                              : item.subtitle}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`text-[11px] font-semibold shrink-0 ${
                      isDone ? 'text-emerald-300' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  >
                    {isDone ? 'Erledigt' : 'Abhaken'}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
