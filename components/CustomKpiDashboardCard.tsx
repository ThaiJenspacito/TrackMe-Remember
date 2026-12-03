'use client';

import React, { useState } from 'react';
import { BarChart3, SlidersHorizontal, Check } from 'lucide-react';
import {
  DASHBOARD_METRIC_CATALOG,
  DASHBOARD_PRESETS,
  type DashboardMetricId,
  type DashboardMetricViewModel,
} from '@/lib/custom-kpi-dashboard';
import type { OverviewTabId } from '@/lib/personalization-engine';

interface CustomKpiDashboardCardProps {
  selectedSlots: DashboardMetricId[];
  metricModels: Record<DashboardMetricId, DashboardMetricViewModel>;
  onChangeSlot: (slotIndex: number, metricId: DashboardMetricId) => void;
  onApplyPreset: (presetSlots: DashboardMetricId[]) => void;
  onSelectCategoryTab?: (tab: OverviewTabId) => void;
  highlighted?: boolean;
}

const CATEGORY_ACCENT_STYLES: Record<
  OverviewTabId,
  {
    cardBorder: string;
    labelColor: string;
    badgeBg: string;
    barFill: string;
    barMuted: string;
    strokeColor: string;
    areaFillId: string;
    areaStopColor: string;
  }
> = {
  plan: {
    cardBorder: 'border-emerald-400/20 bg-[#0A161D]/85',
    labelColor: 'text-emerald-300',
    badgeBg: 'bg-emerald-500/14 text-emerald-200 border-emerald-400/28',
    barFill: 'bg-emerald-400',
    barMuted: 'bg-emerald-400/30',
    strokeColor: '#34d399',
    areaFillId: 'kpi-grad-emerald',
    areaStopColor: '#10b981',
  },
  body: {
    cardBorder: 'border-amber-400/20 bg-[#16141D]/85',
    labelColor: 'text-amber-300',
    badgeBg: 'bg-amber-500/14 text-amber-200 border-amber-400/28',
    barFill: 'bg-amber-400',
    barMuted: 'bg-amber-400/30',
    strokeColor: '#fbbf24',
    areaFillId: 'kpi-grad-amber',
    areaStopColor: '#f59e0b',
  },
  routines: {
    cardBorder: 'border-sky-400/20 bg-[#0B1523]/85',
    labelColor: 'text-sky-300',
    badgeBg: 'bg-sky-500/14 text-sky-200 border-sky-400/28',
    barFill: 'bg-sky-400',
    barMuted: 'bg-sky-400/30',
    strokeColor: '#38bdf8',
    areaFillId: 'kpi-grad-sky',
    areaStopColor: '#0ea5e9',
  },
  vitals: {
    cardBorder: 'border-rose-400/20 bg-[#17111D]/85',
    labelColor: 'text-rose-300',
    badgeBg: 'bg-rose-500/14 text-rose-200 border-rose-400/28',
    barFill: 'bg-rose-400',
    barMuted: 'bg-rose-400/30',
    strokeColor: '#fb7185',
    areaFillId: 'kpi-grad-rose',
    areaStopColor: '#f43f5e',
  },
  reflection: {
    cardBorder: 'border-indigo-400/20 bg-[#101325]/85',
    labelColor: 'text-indigo-300',
    badgeBg: 'bg-indigo-500/14 text-indigo-200 border-indigo-400/28',
    barFill: 'bg-indigo-400',
    barMuted: 'bg-indigo-400/30',
    strokeColor: '#818cf8',
    areaFillId: 'kpi-grad-indigo',
    areaStopColor: '#6366f1',
  },
};

function MiniMetricChart({ model }: { model: DashboardMetricViewModel }) {
  const style = CATEGORY_ACCENT_STYLES[model.category];
  const values = model.series.length > 0 ? model.series : [50, 60, 70, 80, 75, 85, 90];
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = maxVal - minVal || 1;

  if (model.chartType === 'sparkline') {
    const width = 120;
    const height = 28;
    const points = values.map((v, idx) => {
      const x = (idx / Math.max(1, values.length - 1)) * (width - 8) + 4;
      const norm = (v - minVal) / span;
      const y = height - 4 - norm * (height - 9);
      return { x, y };
    });
    const polylinePoints = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const areaPoints = `4,${height} ${polylinePoints} ${(width - 4).toFixed(1)},${height}`;
    const lastPoint = points[points.length - 1] ?? { x: width - 4, y: height / 2 };

    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-7 overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${style.areaFillId}-${model.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={style.areaStopColor} stopOpacity="0.32" />
            <stop offset="100%" stopColor={style.areaStopColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <polygon
          points={areaPoints}
          fill={`url(#${style.areaFillId}-${model.id})`}
        />
        <polyline
          fill="none"
          stroke={style.strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polylinePoints}
        />
        <circle
          cx={lastPoint.x}
          cy={lastPoint.y}
          r="2.6"
          fill={style.strokeColor}
        />
      </svg>
    );
  }

  if (model.chartType === 'progress') {
    const pct = Math.max(0, Math.min(100, model.progressPercent));
    return (
      <div className="space-y-1.5 pt-1" aria-hidden="true">
        <div className="h-2 w-full rounded-full bg-slate-900/90 border border-white/[0.07] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${style.barFill}`}
            style={{ width: `${Math.max(6, pct)}%` }}
          />
        </div>
        <div className="grid grid-cols-7 gap-1 h-2.5 items-end">
          {values.slice(-7).map((val, idx) => {
            const hPct = Math.max(22, Math.min(100, val));
            const isLast = idx === values.slice(-7).length - 1;
            return (
              <span
                key={idx}
                className={`block w-full rounded-xs ${isLast ? style.barFill : style.barMuted}`}
                style={{ height: `${hPct}%` }}
              />
            );
          })}
        </div>
      </div>
    );
  }

  if (model.chartType === 'dual-bars') {
    const sysList = values.slice(-7);
    const diaList = (model.secondarySeries ?? [75, 76, 74, 77, 76, 75, 76]).slice(-7);
    return (
      <div className="grid grid-cols-7 gap-1 h-7 items-end pt-1" aria-hidden="true">
        {sysList.map((sysVal, idx) => {
          const diaVal = diaList[idx] ?? 76;
          const sysHeight = Math.max(35, Math.min(100, Math.round(((sysVal - 80) / 70) * 100)));
          const diaHeight = Math.max(20, Math.min(75, Math.round(((diaVal - 50) / 60) * 100)));
          const isLast = idx === sysList.length - 1;
          return (
            <div key={idx} className="h-full flex items-end justify-center gap-0.5">
              <span
                className={`w-1.5 rounded-t-xs ${isLast ? style.barFill : style.barMuted}`}
                style={{ height: `${sysHeight}%` }}
              />
              <span
                className="w-1 rounded-t-xs bg-slate-400/55"
                style={{ height: `${diaHeight}%` }}
              />
            </div>
          );
        })}
      </div>
    );
  }

  // Default: 7-day vertical bars
  return (
    <div className="grid grid-cols-7 gap-1 h-7 items-end pt-1" aria-hidden="true">
      {values.slice(-7).map((val, idx) => {
        const normPct =
          maxVal > 100
            ? Math.round(((val - minVal) / span) * 75 + 25)
            : Math.max(18, Math.min(100, val));
        const isLast = idx === values.slice(-7).length - 1;
        return (
          <span
            key={idx}
            className={`block w-full rounded-t-xs transition-all ${
              isLast ? style.barFill : style.barMuted
            }`}
            style={{ height: `${normPct}%` }}
          />
        );
      })}
    </div>
  );
}

export default function CustomKpiDashboardCard({
  selectedSlots,
  metricModels,
  onChangeSlot,
  onApplyPreset,
  onSelectCategoryTab,
  highlighted = false,
}: CustomKpiDashboardCardProps) {
  const [customizeOpen, setCustomizeOpen] = useState(false);

  return (
    <section
      id="custom-kpi-dashboard"
      aria-label="Individuelles 6-Kennzahlen und Diagramm Dashboard"
      className={`rounded-3xl bg-[#0D1424]/92 backdrop-blur-xl border transition-all p-3.5 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.78),inset_0_1px_0_rgba(255,255,255,0.09)] ${
        highlighted
          ? 'border-cyan-400/50 ring-1 ring-cyan-400/30'
          : 'border-white/[0.11]'
      }`}
    >
      {/* Compact Header: Title + 6-Slot Customizer Toggle */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-7 w-7 rounded-xl bg-cyan-500/14 border border-cyan-400/28 text-cyan-300 flex items-center justify-center shrink-0">
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-xs font-bold uppercase tracking-wider text-slate-100 whitespace-nowrap">
              Kennzahlen &amp; Charts
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCustomizeOpen((prev) => !prev)}
          aria-expanded={customizeOpen}
          aria-label="6 Kennzahlen individuell aus Auswahlfeld konfigurieren"
          className={`min-h-[32px] px-2.5 py-1 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 transition-colors shrink-0 ${
            customizeOpen
              ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200'
              : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.1] text-slate-300'
          }`}
        >
          {customizeOpen ? (
            <>
              <Check className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              <span>Fertig</span>
            </>
          ) : (
            <>
              <SlidersHorizontal className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              <span>6 Werte wählen</span>
            </>
          )}
        </button>
      </div>

      {/* Expandable 6-Slot Selection Fields Panel + Presets */}
      {customizeOpen && (
        <div className="mb-3 rounded-2xl bg-[#080D18]/95 border border-cyan-400/25 p-2.5 space-y-2.5">
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <span className="text-[10.5px] font-semibold text-cyan-200">
              6 Anzeigen aus Feld wählen:
            </span>
            <div className="flex items-center gap-1">
              {(
                Object.keys(DASHBOARD_PRESETS) as Array<keyof typeof DASHBOARD_PRESETS>
              ).map((presetKey) => (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => onApplyPreset(DASHBOARD_PRESETS[presetKey].slots)}
                  className="px-2 py-0.5 rounded-lg bg-white/[0.05] hover:bg-cyan-500/18 border border-white/[0.09] text-[10px] font-medium text-slate-200 transition-colors"
                >
                  {presetKey === 'balanced'
                    ? 'Standard'
                    : presetKey === 'vitals'
                      ? 'Vital & Labor'
                      : 'Sport & Routine'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {selectedSlots.slice(0, 6).map((slotId, index) => (
              <label
                key={`selector-slot-${index}`}
                className="flex flex-col gap-0.5 rounded-xl bg-[#0D1526] border border-white/[0.09] px-2 py-1.5 min-w-0"
              >
                <span className="text-[9.5px] font-mono uppercase tracking-wider text-slate-400">
                  Kachel {index + 1}
                </span>
                <select
                  aria-label={`Kennzahl für Position ${index + 1} auswählen`}
                  value={slotId}
                  onChange={(e) =>
                    onChangeSlot(index, e.target.value as DashboardMetricId)
                  }
                  className="w-full bg-transparent text-[11px] font-semibold text-slate-100 focus:outline-none cursor-pointer truncate"
                >
                  {DASHBOARD_METRIC_CATALOG.map((item) => (
                    <option
                      key={item.id}
                      value={item.id}
                      className="bg-[#0D1424] text-slate-100"
                    >
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* 6 Pure KPI + Chart Sub-Tiles (2 columns x 3 rows) */}
      <div className="grid grid-cols-2 gap-2">
        {selectedSlots.slice(0, 6).map((metricId, index) => {
          const model =
            metricModels[metricId] ?? metricModels.supplements_adherence;
          const style = CATEGORY_ACCENT_STYLES[model.category];

          return (
            <div
              key={`${metricId}-${index}`}
              className={`rounded-2xl border p-2.5 flex flex-col justify-between min-w-0 overflow-hidden transition-colors ${style.cardBorder}`}
            >
              {/* Top Row: Direct Metric Selection Field + Secondary Delta Badge */}
              <div className="flex items-center justify-between gap-1 min-w-0">
                <select
                  aria-label={`Anzeige ${index + 1} wechseln (${model.shortLabel})`}
                  value={metricId}
                  onChange={(e) =>
                    onChangeSlot(index, e.target.value as DashboardMetricId)
                  }
                  className={`min-w-0 flex-1 bg-transparent text-[10.5px] font-bold uppercase tracking-wide cursor-pointer focus:outline-none truncate ${style.labelColor}`}
                >
                  {DASHBOARD_METRIC_CATALOG.map((opt) => (
                    <option
                      key={opt.id}
                      value={opt.id}
                      className="bg-[#0D1424] text-slate-100 normal-case"
                    >
                      {opt.shortLabel}
                    </option>
                  ))}
                </select>

                <span
                  className={`font-mono tabular-nums text-[9.5px] font-semibold px-1.5 py-0.5 rounded-md border shrink-0 whitespace-nowrap ${style.badgeBg}`}
                >
                  {model.secondaryValue}
                </span>
              </div>

              {/* Middle Row: Big Pure KPI Number */}
              <button
                type="button"
                onClick={() => onSelectCategoryTab?.(model.category)}
                aria-label={`${model.shortLabel}: ${model.primaryValue} (${model.secondaryValue})`}
                className="text-left my-1 focus-visible:outline-none"
              >
                <p className="font-mono tabular-nums text-base font-bold text-white leading-tight truncate">
                  {model.primaryValue}
                </p>
              </button>

              {/* Bottom Row: Pure Visual Mini-Chart / Diagram */}
              <MiniMetricChart model={model} />
            </div>
          );
        })}
      </div>
    </section>
  );
}
