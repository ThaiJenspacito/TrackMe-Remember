'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Minus,
  Plus,
  Scale,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  MAX_WEIGHT_KG,
  MIN_WEIGHT_KG,
  buildWeightOverviewStats,
  formatWeightKgDE,
  roundWeightKg,
  type WeightTrackerState,
} from '@/lib/weight-engine';

interface WeightControlCardProps {
  weightState: WeightTrackerState;
  todayKey: string;
  onRecordWeight: (weightKg: number, note?: string) => void;
  onUpdateGoal: (goalKg: number) => void;
}

export default function WeightControlCard({
  weightState,
  todayKey,
  onRecordWeight,
  onUpdateGoal,
}: WeightControlCardProps) {
  const stats = useMemo(
    () => buildWeightOverviewStats(weightState),
    [weightState]
  );

  const initialDraft = stats.todayWeightKg ?? stats.latestWeightKg ?? 75.0;
  const [draftWeight, setDraftWeight] = useState<string>(initialDraft.toFixed(1));
  const [justSaved, setJustSaved] = useState(false);

  const parsedDraft = Number(draftWeight.replace(',', '.'));
  const isDraftValid =
    Number.isFinite(parsedDraft) &&
    parsedDraft >= MIN_WEIGHT_KG &&
    parsedDraft <= MAX_WEIGHT_KG;

  const stepDraft = (delta: number) => {
    const base = isDraftValid ? parsedDraft : initialDraft;
    const next = roundWeightKg(base + delta);
    setDraftWeight(next.toFixed(1));
    setJustSaved(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDraftValid) return;
    onRecordWeight(parsedDraft);
    setDraftWeight(roundWeightKg(parsedDraft).toFixed(1));
    setJustSaved(true);
  };

  const spanKg = Math.max(0.5, stats.maxScaleKg - stats.minScaleKg);
  const deltaPositive = stats.delta7DaysKg !== null && stats.delta7DaysKg > 0;
  const deltaNegative = stats.delta7DaysKg !== null && stats.delta7DaysKg < 0;

  return (
    <section
      id="section-weight-control"
      aria-label="Gewichtskontrolle"
      className="rounded-[24px] bg-[#14151E]/80 backdrop-blur-xl border border-amber-400/18 p-4 shadow-[0_20px_42px_-18px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(253,230,138,0.08)] space-y-4"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-300/90">
            <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Körpergewicht &amp; Trend</span>
          </div>
          <h2 className="font-display text-base font-semibold text-slate-50 mt-0.5 tracking-tight">
            Gewichtskontrolle
          </h2>
        </div>

        <div className="text-right shrink-0">
          <p className="font-mono tabular-nums text-xl font-bold text-white leading-none">
            {stats.latestWeightKg !== null
              ? `${formatWeightKgDE(stats.latestWeightKg)} kg`
              : '— kg'}
          </p>
          <div className="flex items-center justify-end gap-1 mt-1 text-[11px] font-mono tabular-nums">
            {stats.delta7DaysKg !== null ? (
              <>
                {deltaNegative ? (
                  <TrendingDown className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                ) : deltaPositive ? (
                  <TrendingUp className="h-3 w-3 text-amber-300" aria-hidden="true" />
                ) : null}
                <span
                  className={
                    deltaNegative
                      ? 'text-emerald-300'
                      : deltaPositive
                        ? 'text-amber-300'
                        : 'text-slate-400'
                  }
                >
                  {stats.delta7DaysKg > 0 ? '+' : ''}
                  {formatWeightKgDE(stats.delta7DaysKg)} kg (7T)
                </span>
              </>
            ) : (
              <span className="text-slate-400">7-Tage-Trend</span>
            )}
          </div>
        </div>
      </div>

      {/* Key Metrics Strip: Goal & BMI */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-[#070B14]/75 border border-white/[0.08] p-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span className="flex items-center gap-1">
              <Target className="h-3 w-3 text-cyan-400" aria-hidden="true" />
              Zielgewicht
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onUpdateGoal(weightState.goalKg - 0.5)}
                aria-label="Zielgewicht um 0,5 Kilogramm verringern"
                className="h-6 w-6 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] text-slate-200 flex items-center justify-center"
              >
                <Minus className="h-3 w-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onUpdateGoal(weightState.goalKg + 0.5)}
                aria-label="Zielgewicht um 0,5 Kilogramm erhöhen"
                className="h-6 w-6 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] text-slate-200 flex items-center justify-center"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          </div>
          <p className="font-mono tabular-nums text-sm font-semibold text-white">
            {formatWeightKgDE(stats.goalKg)} kg
          </p>
          <p className="text-[10px] font-mono tabular-nums text-cyan-300 truncate">
            {stats.diffToGoalKg !== null
              ? Math.abs(stats.diffToGoalKg) <= 0.1
                ? 'Ziel erreicht'
                : `${stats.diffToGoalKg > 0 ? 'Noch −' : 'Noch +'}${formatWeightKgDE(
                    Math.abs(stats.diffToGoalKg)
                  )} kg`
              : 'Kein Wert'}
          </p>
        </div>

        <div className="rounded-2xl bg-[#070B14]/75 border border-white/[0.08] p-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span>BMI ({stats.heightCm} cm)</span>
            <span className="font-mono tabular-nums text-emerald-300">
              {stats.progressToGoalPercent}%
            </span>
          </div>
          <p className="font-mono tabular-nums text-sm font-semibold text-white">
            {stats.bmi !== null ? formatWeightKgDE(stats.bmi) : '—'}
          </p>
          <p className="text-[10px] text-emerald-300 truncate">{stats.bmiLabel}</p>
        </div>
      </div>

      {/* Quick Log Form for Today */}
      <form onSubmit={handleSave} className="space-y-2">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <label htmlFor={`weight-input-${todayKey}`}>
            Heutiges Gewicht erfassen (kg)
          </label>
          {stats.todayWeightKg !== null && (
            <span className="font-mono tabular-nums text-emerald-300">
              Heute: {formatWeightKgDE(stats.todayWeightKg)} kg
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => stepDraft(-0.1)}
            aria-label="Gewicht um 0,1 Kilogramm verringern"
            className="min-h-[44px] min-w-[42px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] text-slate-200 flex items-center justify-center shrink-0"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>

          <input
            id={`weight-input-${todayKey}`}
            type="number"
            inputMode="decimal"
            step="0.1"
            min={MIN_WEIGHT_KG}
            max={MAX_WEIGHT_KG}
            value={draftWeight}
            onChange={(e) => {
              setDraftWeight(e.target.value);
              setJustSaved(false);
            }}
            className="w-full min-h-[44px] rounded-xl bg-[#070B14] border border-white/[0.12] px-3 text-center font-mono tabular-nums text-sm font-semibold text-white focus:outline-none focus:border-emerald-400"
          />

          <button
            type="button"
            onClick={() => stepDraft(0.1)}
            aria-label="Gewicht um 0,1 Kilogramm erhöhen"
            className="min-h-[44px] min-w-[42px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] text-slate-200 flex items-center justify-center shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="submit"
            disabled={!isDraftValid}
            className="min-h-[44px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 shrink-0 transition-colors whitespace-nowrap"
          >
            <Check className="h-3.5 w-3.5 stroke-[2.8]" aria-hidden="true" />
            <span>{justSaved ? 'Gespeichert' : 'Speichern'}</span>
          </button>
        </div>
      </form>

      {/* 7-Day Weight Bar / Trend Visualization */}
      <div className="pt-1 space-y-1.5">
        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span>7-Tage-Gewichtsverlauf</span>
          <span className="font-mono tabular-nums text-cyan-300">
            Ziel {formatWeightKgDE(stats.goalKg)} kg
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5 items-end h-24 pt-1">
          {stats.days.map((d) => {
            const pct =
              d.weightKg !== null
                ? Math.min(
                    100,
                    Math.max(16, Math.round(((d.weightKg - stats.minScaleKg) / spanKg) * 100))
                  )
                : 10;

            return (
              <div
                key={`w-${d.dateKey}`}
                className="flex flex-col items-center gap-1 h-full justify-end"
              >
                <span className="font-mono tabular-nums text-[9px] text-slate-400">
                  {d.weightKg !== null ? formatWeightKgDE(d.weightKg) : '–'}
                </span>
                <div className="w-full flex-1 rounded-lg bg-slate-900/90 border border-white/[0.06] flex items-end overflow-hidden p-0.5">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${pct}%` }}
                    transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                    className={`w-full rounded-md ${
                      d.weightKg === null
                        ? 'bg-slate-800'
                        : d.isToday
                          ? 'bg-gradient-to-t from-emerald-500 to-cyan-300'
                          : 'bg-gradient-to-t from-cyan-600/80 to-emerald-400/85'
                    }`}
                  />
                </div>
                <span
                  className={`text-[10px] truncate ${
                    d.isToday ? 'text-emerald-300 font-semibold' : 'text-slate-400'
                  }`}
                >
                  {d.shortLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
