'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Flame,
  Frown,
  Meh,
  MoonStar,
  Smile,
} from 'lucide-react';
import {
  FASTING_PROTOCOLS,
  MOOD_LABELS,
  buildLast7DaysFastingAndMood,
  type FastingDaysMap,
  type FastingProtocol,
  type MoodHistoryMap,
  type MoodLevel,
} from '@/lib/fasting-mood-engine';

interface FastingAndMoodSectionProps {
  todayKey: string;
  fastingDays: FastingDaysMap;
  moodHistory: MoodHistoryMap;
  showFasting?: boolean;
  showMood?: boolean;
  onToggleTodayFasting: (protocol: FastingProtocol) => void;
  onChangeTodayFastingProtocol: (protocol: FastingProtocol) => void;
  onRecordTodayMood: (mood: MoodLevel, note?: string) => void;
}

const MOOD_OPTIONS: Array<{
  id: MoodLevel;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
  iconClass: string;
}> = [
  {
    id: 'gut',
    label: 'Gut',
    Icon: Smile,
    activeClass: 'bg-emerald-500/20 border-emerald-400/55 text-emerald-200',
    iconClass: 'text-emerald-400',
  },
  {
    id: 'mittel',
    label: 'Mittel',
    Icon: Meh,
    activeClass: 'bg-amber-500/20 border-amber-400/55 text-amber-200',
    iconClass: 'text-amber-300',
  },
  {
    id: 'schlecht',
    label: 'Schlecht',
    Icon: Frown,
    activeClass: 'bg-rose-500/20 border-rose-400/55 text-rose-200',
    iconClass: 'text-rose-400',
  },
];

export default function FastingAndMoodSection({
  todayKey,
  fastingDays,
  moodHistory,
  showFasting = true,
  showMood = true,
  onToggleTodayFasting,
  onChangeTodayFastingProtocol,
  onRecordTodayMood,
}: FastingAndMoodSectionProps) {
  const todayFasting = fastingDays[todayKey];
  const todayMood = moodHistory[todayKey];

  const [selectedProtocol, setSelectedProtocol] = useState<FastingProtocol>(
    todayFasting?.protocol ?? '16:8'
  );
  const [moodNote, setMoodNote] = useState<string>(todayMood?.note ?? '');

  const summary = useMemo(
    () => buildLast7DaysFastingAndMood(fastingDays, moodHistory),
    [fastingDays, moodHistory]
  );

  const activeProtocol = todayFasting?.protocol ?? selectedProtocol;

  if (!showFasting && !showMood) return null;

  return (
    <div className="space-y-4">
      {/* FASTING DAYS CARD */}
      {showFasting && (
      <section
        aria-label="Fasten Tage erfassen"
        className="rounded-[24px] bg-[#14151E]/80 backdrop-blur-xl border border-amber-400/18 p-4 shadow-[0_20px_42px_-18px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(253,230,138,0.08)] space-y-3.5"
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-300/90">
              <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Autophagie &amp; Stoffwechsel</span>
            </div>
            <h2 className="font-display text-base font-semibold text-slate-50 mt-0.5 tracking-tight">
              Fasten
            </h2>
          </div>

          <div className="text-right shrink-0">
            <p className="font-mono tabular-nums text-xs font-semibold text-amber-300">
              {summary.totalFastingDaysLast7} / 7 Tage
            </p>
            <p className="text-[10px] text-slate-400 font-mono tabular-nums">
              Gesamt: {summary.totalFastingDaysAll}
            </p>
          </div>
        </div>

        {/* Toggle Today as Fasting Day */}
        <button
          type="button"
          onClick={() => onToggleTodayFasting(activeProtocol)}
          aria-pressed={Boolean(todayFasting)}
          className={`w-full min-h-[46px] px-3.5 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
            todayFasting
              ? 'bg-amber-500/18 border-amber-400/45 text-amber-100'
              : 'bg-[#070B14]/75 border-white/[0.1] hover:bg-white/[0.06] text-slate-200'
          }`}
        >
          <span className="flex items-center gap-2">
            <span
              className={`h-6 w-6 rounded-lg flex items-center justify-center ${
                todayFasting
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-white/[0.08] text-slate-400'
              }`}
            >
              <Check className="h-3.5 w-3.5 stroke-[2.8]" aria-hidden="true" />
            </span>
            <span>
              {todayFasting
                ? `Fastentag aktiv (${todayFasting.protocol})`
                : 'Heute als Fastentag erfassen'}
            </span>
          </span>
          <span className="font-mono tabular-nums text-[11px] text-amber-300">
            {todayFasting ? 'Aktiv' : 'Starten'}
          </span>
        </button>

        {/* Fasting Protocol Selector */}
        <div className="grid grid-cols-4 gap-1.5">
          {FASTING_PROTOCOLS.map((proto) => {
            const isSelected = activeProtocol === proto.id;
            return (
              <button
                key={proto.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedProtocol(proto.id);
                  if (todayFasting) {
                    onChangeTodayFastingProtocol(proto.id);
                  }
                }}
                className={`min-h-[38px] rounded-xl text-[11px] font-mono tabular-nums font-medium border transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-200 font-semibold'
                    : 'bg-[#070B14]/70 border-white/[0.08] text-slate-400 hover:text-slate-200'
                }`}
              >
                {proto.label}
              </button>
            );
          })}
        </div>

        {/* 7-Day Fasting Mini Strip */}
        <div className="grid grid-cols-7 gap-1.5 pt-1">
          {summary.days.map((d) => (
            <div
              key={`fast-${d.dateKey}`}
              className={`rounded-xl py-1.5 px-1 text-center border ${
                d.isFasting
                  ? 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                  : 'bg-[#070B14]/60 border-white/[0.06] text-slate-500'
              }`}
            >
              <p className="text-[10px] font-medium truncate">{d.shortLabel}</p>
              <p className="text-[10px] font-mono tabular-nums mt-0.5">
                {d.isFasting ? d.fastingProtocol : '–'}
              </p>
            </div>
          ))}
        </div>

        {todayFasting && (
          <p className="text-[11px] text-slate-300 leading-relaxed">
            Hinweis für Fastentage: Fettlösliche Vitamine (Vitamin D3 + K2) erst zur ersten Mahlzeit einnehmen und Elektrolyte/Wasser erhöhen.
          </p>
        )}
      </section>
      )}

      {/* END-OF-DAY MOOD CHECK-IN CARD */}
      {showMood && (
      <section
        aria-label="Tagesende Befinden Abfrage"
        className="rounded-[24px] bg-[#14151E]/80 backdrop-blur-xl border border-amber-400/18 p-4 shadow-[0_20px_42px_-18px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(253,230,138,0.08)] space-y-3.5"
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-300/90">
              <MoonStar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Tagesende-Check-in</span>
            </div>
            <h2 className="font-display text-base font-semibold text-slate-50 mt-0.5 tracking-tight">
              Wie fühlst du dich heute?
            </h2>
          </div>

          {todayMood && (
            <span className="font-mono text-[11px] font-semibold text-emerald-300 shrink-0">
              Erfasst: {MOOD_LABELS[todayMood.mood]}
            </span>
          )}
        </div>

        {/* 3 Tactile Smiley Selector Buttons (Gut / Mittel / Schlecht) */}
        <div className="grid grid-cols-3 gap-2">
          {MOOD_OPTIONS.map(({ id, label, Icon, activeClass, iconClass }) => {
            const isSelected = todayMood?.mood === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={isSelected}
                aria-label={`Tagesbefinden ${label} erfassen`}
                onClick={() => onRecordTodayMood(id, moodNote)}
                className={`min-h-[68px] rounded-2xl border p-2.5 flex flex-col items-center justify-center gap-1.5 transition-all active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  isSelected
                    ? activeClass
                    : 'bg-[#070B14]/75 border-white/[0.08] hover:bg-white/[0.05] text-slate-300'
                }`}
              >
                <Icon
                  className={`h-6 w-6 ${isSelected ? iconClass : 'text-slate-400'}`}
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Optional short evening note */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            aria-label="Optionale Notiz zum Tagesbefinden"
            value={moodNote}
            onChange={(e) => setMoodNote(e.target.value)}
            placeholder="Kurze Abend-Notiz (optional)…"
            className="flex-1 min-h-[40px] rounded-xl bg-[#070B14] border border-white/[0.1] px-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
          {todayMood && moodNote.trim() !== (todayMood.note ?? '') && (
            <button
              type="button"
              onClick={() => onRecordTodayMood(todayMood.mood, moodNote)}
              className="min-h-[40px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs shrink-0"
            >
              Speichern
            </button>
          )}
        </div>

        {/* 7-Day Mood Mini Overview */}
        <div className="grid grid-cols-7 gap-1.5 pt-1">
          {summary.days.map((d) => {
            const MoodIcon =
              d.mood === 'gut'
                ? Smile
                : d.mood === 'mittel'
                  ? Meh
                  : d.mood === 'schlecht'
                    ? Frown
                    : null;
            const iconTone =
              d.mood === 'gut'
                ? 'text-emerald-400'
                : d.mood === 'mittel'
                  ? 'text-amber-300'
                  : d.mood === 'schlecht'
                    ? 'text-rose-400'
                    : 'text-slate-600';

            return (
              <div
                key={`mood-${d.dateKey}`}
                className={`rounded-xl py-1.5 px-1 flex flex-col items-center justify-center gap-1 border ${
                  d.isToday
                    ? 'bg-white/[0.06] border-cyan-400/35'
                    : 'bg-[#070B14]/60 border-white/[0.06]'
                }`}
              >
                <span className="text-[10px] font-medium text-slate-400 truncate">
                  {d.shortLabel}
                </span>
                {MoodIcon ? (
                  <MoodIcon className={`h-3.5 w-3.5 ${iconTone}`} aria-hidden="true" />
                ) : (
                  <span className="text-[10px] font-mono text-slate-600">–</span>
                )}
              </div>
            );
          })}
        </div>
      </section>
      )}
    </div>
  );
}
