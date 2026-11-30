'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { BarChart3, Check, Flame, TrendingUp } from 'lucide-react';
import type { WeeklyIntakeStats } from '@/types/supplement-stats';

interface IntakeStatsModuleProps {
  stats: WeeklyIntakeStats;
  todayPercentage: number;
}

export default function IntakeStatsModule({
  stats,
  todayPercentage,
}: IntakeStatsModuleProps) {
  const [selectedIndex, setSelectedIndex] = useState<number>(stats.days.length - 1);
  const selectedDay = stats.days[selectedIndex] ?? stats.days[stats.days.length - 1];
  const streakActiveToday = stats.days[stats.days.length - 1]?.isComplete;

  return (
    <section
      aria-label="Einnahme-Statistik und Wochen-Serie"
      className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 shadow-[0_20px_42px_-18px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.1)]"
    >
      {/* Header Row: Title + Animated Wochen-Serie (Streak) */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <BarChart3 className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            <span>7-Tage-Einnahmeverlauf</span>
          </div>
          <h2 className="font-display text-base font-semibold text-slate-50 mt-0.5 tracking-tight whitespace-nowrap">
            Wochen-Serie
          </h2>
        </div>

        {/* Animated Streak Counter */}
        <motion.div
          key={stats.currentStreakDays}
          initial={{ scale: 0.9, opacity: 0.7 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 20 }}
          className={`rounded-2xl px-3 py-2 border flex items-center gap-2 shrink-0 ${
            streakActiveToday
              ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
              : 'bg-amber-500/12 border-amber-400/25 text-amber-200'
          }`}
          aria-label={`Aktuelle Wochen-Serie: ${stats.currentStreakDays} Tage`}
        >
          <motion.span
            animate={
              streakActiveToday
                ? { scale: [1, 1.18, 1], rotate: [0, -6, 4, 0] }
                : { scale: 1 }
            }
            transition={{ duration: 0.55 }}
            className="flex items-center justify-center"
          >
            <Flame
              className={`h-4 w-4 ${
                streakActiveToday ? 'text-emerald-400 fill-emerald-400/25' : 'text-amber-400 fill-amber-400/20'
              }`}
              aria-hidden="true"
            />
          </motion.span>
          <div className="leading-tight text-right">
            <span className="block font-mono tabular-nums text-sm font-bold text-white">
              {stats.currentStreakDays} {stats.currentStreakDays === 1 ? 'Tag' : 'Tage'}
            </span>
            <span className="block text-[10px] text-slate-300/90">Wochen-Serie</span>
          </div>
        </motion.div>
      </div>

      {/* Animated Weekly Adherence Progress Bar */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-slate-300 flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>Wochen-Konsistenz</span>
          </span>
          <span className="font-mono tabular-nums font-semibold text-emerald-300">
            {stats.weeklyAveragePercent}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Wochen-Konsistenz"
          aria-valuenow={stats.weeklyAveragePercent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="relative h-2.5 w-full rounded-full bg-slate-900/90 border border-white/[0.08] overflow-hidden"
        >
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: Math.max(0.03, stats.weeklyAveragePercent / 100) }}
            transition={{ type: 'spring', stiffness: 90, damping: 18 }}
            style={{ transformOrigin: 'left center' }}
            className="h-full w-full rounded-full bg-gradient-to-r from-emerald-500 via-cyan-400 to-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.65)]"
          />
        </div>

        {/* Today's Live Progress Bar Accent */}
        <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
          <span>
            Heute:{' '}
            <strong className="font-mono tabular-nums text-slate-200">{todayPercentage}%</strong>
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span>
            <strong className="font-mono tabular-nums text-slate-200">
              {stats.completedDaysCount}/7
            </strong>{' '}
            Tage komplett
          </span>
        </div>
      </div>

      {/* Interactive 7-Day Graphical Bar Chart + Streak Dots */}
      <div className="mt-4 pt-3.5 border-t border-white/[0.07]">
        <div className="grid grid-cols-7 gap-1.5 items-end h-[92px]">
          {stats.days.map((day, idx) => {
            const isSelected = idx === selectedIndex;
            const barHeightPct = Math.max(10, day.percentage);

            return (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                aria-pressed={isSelected}
                aria-label={`${day.fullLabel}: ${day.takenCount} von ${day.totalCount} eingenommen (${day.percentage} Prozent)`}
                className={`group flex flex-col items-center justify-end h-full rounded-xl px-1 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  isSelected ? 'bg-white/[0.07]' : 'hover:bg-white/[0.04]'
                }`}
              >
                {/* Vertical Bar Track */}
                <div className="relative w-full max-w-[20px] h-[54px] rounded-full bg-slate-900/90 border border-white/[0.07] overflow-hidden flex items-end">
                  <motion.div
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: barHeightPct / 100 }}
                    transition={{
                      type: 'spring',
                      stiffness: 120,
                      damping: 17,
                      delay: idx * 0.04,
                    }}
                    style={{ transformOrigin: 'bottom center' }}
                    className={`w-full h-full rounded-full ${
                      day.isComplete
                        ? 'bg-gradient-to-t from-emerald-500 to-cyan-400'
                        : day.percentage > 0
                          ? 'bg-gradient-to-t from-cyan-600/80 to-cyan-400/90'
                          : 'bg-slate-700/60'
                    }`}
                  />
                </div>

                {/* Weekday Caption */}
                <span
                  className={`mt-1.5 text-[10px] font-medium whitespace-nowrap ${
                    day.isToday
                      ? 'text-cyan-300 font-semibold'
                      : isSelected
                        ? 'text-slate-100'
                        : 'text-slate-400'
                  }`}
                >
                  {day.weekdayShort}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Day Readout Strip */}
        {selectedDay && (
          <div className="mt-2.5 flex items-center justify-between text-xs text-slate-300 rounded-xl bg-[#070B14]/65 border border-white/[0.06] px-3 py-2">
            <span className="font-medium text-slate-200">{selectedDay.fullLabel}</span>
            <span className="flex items-center gap-1.5 font-mono tabular-nums text-[11px]">
              {selectedDay.isComplete && (
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              )}
              <span className={selectedDay.isComplete ? 'text-emerald-300' : 'text-cyan-300'}>
                {selectedDay.takenCount}/{selectedDay.totalCount} eingenommen ({selectedDay.percentage}%)
              </span>
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
