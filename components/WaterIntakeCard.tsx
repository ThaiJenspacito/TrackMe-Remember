'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Droplets,
  Minus,
  Plus,
  SlidersHorizontal,
  Undo2,
} from 'lucide-react';
import {
  MAX_WATER_GOAL_ML,
  MIN_WATER_GOAL_ML,
  calculateHydrationProgress,
  type WaterIntakeState,
} from '@/lib/wellness-engine';

interface WaterIntakeCardProps {
  water: WaterIntakeState;
  onAddWater: (amountMl: number, label: string) => void;
  onUndoWater: () => void;
  onChangeGoal: (nextGoalMl: number) => void;
}

const QUICK_ADD_OPTIONS = [
  { amountMl: 150, shortLabel: '+150 ml', desc: 'Zu Kapseln' },
  { amountMl: 250, shortLabel: '+250 ml', desc: '1 Glas' },
  { amountMl: 500, shortLabel: '+500 ml', desc: 'Flasche' },
];

function formatMlDE(value: number): string {
  return value.toLocaleString('de-DE');
}

export default function WaterIntakeCard({
  water,
  onAddWater,
  onUndoWater,
  onChangeGoal,
}: WaterIntakeCardProps) {
  const [goalEditorOpen, setGoalEditorOpen] = useState(false);
  const progress = calculateHydrationProgress(water);

  return (
    <section
      aria-label="Kontrolle Wasseraufnahme"
      className="rounded-[24px] bg-[#0C1524]/80 backdrop-blur-xl border border-sky-400/18 p-4 shadow-[0_20px_42px_-18px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(186,230,253,0.08)]"
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-sky-300/90">
            <Droplets className="h-3.5 w-3.5 text-sky-400 shrink-0" aria-hidden="true" />
            <span>Hydration &amp; Resorption</span>
          </div>
          <h2 className="font-display text-base font-semibold text-slate-50 mt-0.5 tracking-tight">
            Wasseraufnahme
          </h2>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onUndoWater}
            disabled={water.logs.length === 0}
            aria-label="Letzte Wasseraufnahme rückgängig machen"
            className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.08] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setGoalEditorOpen((prev) => !prev)}
            aria-expanded={goalEditorOpen}
            aria-label="Tagesziel für Wasseraufnahme anpassen"
            className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              goalEditorOpen
                ? 'bg-cyan-500/18 text-cyan-300'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.08]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Live Numeric Readout & Animated Liquid Bar */}
      <div className="mt-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-mono tabular-nums text-xl font-bold text-white">
            {formatMlDE(water.intakeMl)}{' '}
            <span className="text-xs font-normal text-slate-400">
              / {formatMlDE(water.goalMl)} ml
            </span>
          </p>
          <span
            className={`font-mono tabular-nums text-xs font-semibold ${
              progress.isGoalReached ? 'text-emerald-300' : 'text-cyan-300'
            }`}
          >
            {progress.percentage}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Wasseraufnahme Tagesziel"
          aria-valuenow={progress.percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          className="relative mt-2 h-3 w-full rounded-full bg-slate-900/90 border border-white/[0.08] overflow-hidden"
        >
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: Math.max(0.02, progress.percentage / 100) }}
            transition={{ type: 'spring', stiffness: 95, damping: 18 }}
            style={{ transformOrigin: 'left center' }}
            className={`h-full w-full rounded-full ${
              progress.isGoalReached
                ? 'bg-gradient-to-r from-emerald-500 via-cyan-400 to-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.65)]'
                : 'bg-gradient-to-r from-cyan-600 via-cyan-400 to-emerald-400 shadow-[0_0_14px_rgba(6,182,212,0.55)]'
            }`}
          />
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
          {progress.isGoalReached ? (
            <span className="flex items-center gap-1.5 text-emerald-300 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Hydrationsziel erreicht</span>
            </span>
          ) : (
            <span>
              Noch{' '}
              <strong className="font-mono tabular-nums text-slate-200">
                {formatMlDE(progress.remainingMl)} ml
              </strong>{' '}
              offen
            </span>
          )}
          <span className="font-mono tabular-nums text-slate-400 whitespace-nowrap">
            {progress.glassesCount.toLocaleString('de-DE')} Gläser
          </span>
        </div>
      </div>

      {/* Optional Goal Stepper Disclosure */}
      <AnimatePresence initial={false}>
        {goalEditorOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div className="mt-3 rounded-2xl bg-[#070B14]/75 border border-white/[0.08] px-3 py-2.5 flex items-center justify-between gap-2">
              <span className="text-xs text-slate-300">Tagesziel</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangeGoal(water.goalMl - 250)}
                  disabled={water.goalMl <= MIN_WATER_GOAL_ML}
                  aria-label="Wasserziel um 250 ml verringern"
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.07] hover:bg-white/[0.14] disabled:opacity-35 flex items-center justify-center text-slate-100"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="font-mono tabular-nums text-xs font-semibold text-cyan-300 min-w-[72px] text-center">
                  {formatMlDE(water.goalMl)} ml
                </span>
                <button
                  type="button"
                  onClick={() => onChangeGoal(water.goalMl + 250)}
                  disabled={water.goalMl >= MAX_WATER_GOAL_ML}
                  aria-label="Wasserziel um 250 ml erhöhen"
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.07] hover:bg-white/[0.14] disabled:opacity-35 flex items-center justify-center text-slate-100"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick-Add Tactile Buttons */}
      <div className="mt-3.5 grid grid-cols-3 gap-2">
        {QUICK_ADD_OPTIONS.map((opt) => (
          <motion.button
            key={opt.amountMl}
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => onAddWater(opt.amountMl, opt.desc)}
            aria-label={`${opt.amountMl} Milliliter Wasser hinzufügen (${opt.desc})`}
            className="min-h-[48px] rounded-2xl bg-cyan-500/[0.09] hover:bg-cyan-500/[0.18] border border-cyan-400/25 px-2 py-1.5 flex flex-col items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <span className="font-mono tabular-nums text-xs font-semibold text-cyan-200 whitespace-nowrap">
              {opt.shortLabel}
            </span>
            <span className="text-[10px] text-slate-400 whitespace-nowrap mt-0.5">
              {opt.desc}
            </span>
          </motion.button>
        ))}
      </div>
    </section>
  );
}
