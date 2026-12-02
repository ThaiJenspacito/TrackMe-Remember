'use client';

import React from 'react';
import {
  Activity,
  Bluetooth,
  BluetoothConnected,
  Download,
  HeartPulse,
  Moon,
  Sparkles,
  Wind,
} from 'lucide-react';
import {
  formatSleepDurationDE,
  type HealthVitalsSnapshot,
} from '@/lib/health-import-engine';

interface HealthVitalsCardProps {
  vitals: HealthVitalsSnapshot | null;
  onOpenImport: () => void;
  onOpenBluetoothFitband?: () => void;
  connectedFitbandName?: string | null;
  liveFitbandBpm?: number | null;
}

export default function HealthVitalsCard({
  vitals,
  onOpenImport,
  onOpenBluetoothFitband,
  connectedFitbandName = null,
  liveFitbandBpm = null,
}: HealthVitalsCardProps) {
  return (
    <section
      aria-label="Vitalwerte aus Google Health und Xiaomi"
      className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 shadow-[0_20px_42px_-18px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.1)] space-y-3.5"
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <HeartPulse className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {vitals ? `Quelle: ${vitals.sourceLabel}` : 'Google Health & Xiaomi'}
            </span>
          </div>
          <h2 className="font-display text-base font-semibold text-slate-50 mt-0.5 tracking-tight">
            Vitalwerte &amp; Schlaf
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenBluetoothFitband && (
            <button
              type="button"
              onClick={onOpenBluetoothFitband}
              aria-label="Fitband per Bluetooth koppeln"
              className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                connectedFitbandName
                  ? 'bg-emerald-500/16 border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/24'
                  : 'bg-white/[0.06] border-white/[0.12] text-slate-200 hover:bg-white/[0.12]'
              }`}
            >
              {connectedFitbandName ? (
                <BluetoothConnected className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              ) : (
                <Bluetooth className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              )}
              <span>{liveFitbandBpm ? `${liveFitbandBpm} bpm` : 'Fitband'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenImport}
            className="min-h-[40px] px-3 rounded-xl bg-cyan-500/14 hover:bg-cyan-500/24 border border-cyan-400/30 text-xs font-semibold text-cyan-200 flex items-center gap-1.5 shrink-0 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Import</span>
          </button>
        </div>
      </div>

      {vitals ? (
        <>
          {/* 2x2 Biometrics Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* Blutdruck */}
            <div className="rounded-2xl bg-[#070B14]/70 border border-white/[0.08] p-3">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Activity className="h-3.5 w-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
                <span>Blutdruck</span>
              </div>
              <p className="mt-1.5 font-mono tabular-nums text-base font-bold text-white">
                {vitals.bloodPressure.systolic}/{vitals.bloodPressure.diastolic}
                <span className="text-[10px] font-normal text-slate-400 ml-1">mmHg</span>
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-300">
                {vitals.bloodPressure.statusLabel}
              </p>
            </div>

            {/* Schlafverhalten */}
            <div className="rounded-2xl bg-[#070B14]/70 border border-white/[0.08] p-3">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Moon className="h-3.5 w-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                <span>Schlaf</span>
              </div>
              <p className="mt-1.5 font-mono tabular-nums text-sm font-bold text-white">
                {formatSleepDurationDE(vitals.sleep.totalMinutes)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-300 truncate">
                Tief {vitals.sleep.deepMinutes}m · REM {vitals.sleep.remMinutes}m
              </p>
            </div>

            {/* Sauerstoff im Blut */}
            <div className="rounded-2xl bg-[#070B14]/70 border border-white/[0.08] p-3">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Wind className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Sauerstoff (SpO₂)</span>
              </div>
              <p className="mt-1.5 font-mono tabular-nums text-base font-bold text-white">
                {vitals.bloodOxygen.spo2Percent}
                <span className="text-[11px] font-normal text-slate-400 ml-0.5">%</span>
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-300">
                {vitals.bloodOxygen.statusLabel}
              </p>
            </div>

            {/* Puls */}
            <div className="rounded-2xl bg-[#070B14]/70 border border-white/[0.08] p-3">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <HeartPulse className="h-3.5 w-3.5 text-rose-400 shrink-0" aria-hidden="true" />
                <span>Ruhepuls</span>
              </div>
              <p className="mt-1.5 font-mono tabular-nums text-base font-bold text-white">
                {vitals.heartRate.restingBpm}
                <span className="text-[10px] font-normal text-slate-400 ml-1">bpm</span>
              </p>
              <p className="mt-0.5 text-[11px] text-slate-300">
                Ø {vitals.heartRate.avgBpm} bpm · {vitals.heartRate.statusLabel}
              </p>
            </div>
          </div>

          {/* Chronobiology Bio-Link Hint */}
          <div className="rounded-2xl bg-emerald-500/[0.07] border border-emerald-400/20 px-3 py-2.5 flex items-start gap-2 text-xs text-slate-200 leading-relaxed">
            <Sparkles
              className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{vitals.chronobiologyHint}</span>
          </div>
        </>
      ) : (
        <div className="rounded-2xl bg-[#070B14]/65 border border-white/[0.07] p-3.5 text-xs text-slate-400 leading-relaxed space-y-2.5">
          <p>
            Importiere Blutdruck, Schlafverhalten, Sauerstoffsättigung (SpO₂) und Puls aus{' '}
            <strong className="text-slate-200 font-medium">Google Health</strong> oder{' '}
            <strong className="text-slate-200 font-medium">Xiaomi Mi Fitness</strong>, um deine Supplement-Planung biometrisch abzugleichen.
          </p>
        </div>
      )}
    </section>
  );
}
