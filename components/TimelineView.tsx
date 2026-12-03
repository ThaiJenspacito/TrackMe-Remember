'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Clock,
  Droplets,
  Dumbbell,
  Pill,
  Sparkles,
  Sunrise,
} from 'lucide-react';
import type { SupplementItem, TakenTodayMap } from '@/types/supplement';
import type {
  MorningRoutineItem,
  RoutineCompletedMap,
  WaterIntakeState,
} from '@/lib/wellness-engine';
import type { SportCompletedMap, SportSessionItem } from '@/lib/sport-engine';
import {
  buildIntakeTimeline,
  filterTimelineEntries,
  formatMinutesToHHMM,
  getTimelineProgress,
  type IntakeTimelineEntry,
  type TimelineFilter,
} from '@/lib/timeline-engine';

interface TimelineViewProps {
  supplements: SupplementItem[];
  takenToday: TakenTodayMap;
  routines: MorningRoutineItem[];
  routinesCompletedToday: RoutineCompletedMap;
  sportSessions: SportSessionItem[];
  sportCompletedToday: SportCompletedMap;
  water: WaterIntakeState;
  showWater?: boolean;
  showSport?: boolean;
  onToggleTaken: (id: string) => void;
  onToggleRoutine: (id: string) => void;
  onToggleSportSession: (id: string) => void;
}

const FILTER_OPTIONS: { id: TimelineFilter; label: string }[] = [
  { id: 'all', label: 'Alle' },
  { id: 'supplements', label: 'Supplements' },
  { id: 'sport', label: 'Sport' },
  { id: 'open', label: 'Offen' },
];

export default function TimelineView({
  supplements,
  takenToday,
  routines,
  routinesCompletedToday,
  sportSessions,
  sportCompletedToday,
  water,
  showWater = true,
  showSport = true,
  onToggleTaken,
  onToggleRoutine,
  onToggleSportSession,
}: TimelineViewProps) {
  const [filter, setFilter] = useState<TimelineFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const visibleFilterOptions = useMemo(
    () => FILTER_OPTIONS.filter((opt) => opt.id !== 'sport' || showSport),
    [showSport]
  );

  const effectiveFilter: TimelineFilter =
    filter === 'sport' && !showSport ? 'all' : filter;

  const now = useMemo(() => new Date(), []);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nowLabel = formatMinutesToHHMM(nowMinutes);

  const effectiveWater = useMemo(
    () => (showWater ? water : { ...water, logs: [] }),
    [showWater, water]
  );

  const allEntries = useMemo(
    () =>
      buildIntakeTimeline({
        supplements,
        takenToday,
        routines,
        routinesCompletedToday,
        sportSessions: showSport ? sportSessions : [],
        sportCompletedToday,
        water: effectiveWater,
        now,
      }),
    [
      supplements,
      takenToday,
      routines,
      routinesCompletedToday,
      showSport,
      sportSessions,
      sportCompletedToday,
      effectiveWater,
      now,
    ]
  );

  const filteredEntries = useMemo(
    () => filterTimelineEntries(allEntries, effectiveFilter),
    [allEntries, effectiveFilter]
  );

  const progress = useMemo(() => getTimelineProgress(allEntries), [allEntries]);

  // Index where the "Jetzt" live clock marker sits chronologically
  const nowInsertIndex = useMemo(() => {
    const idx = filteredEntries.findIndex((e) => e.minutesOfDay > nowMinutes);
    return idx === -1 ? filteredEntries.length : idx;
  }, [filteredEntries, nowMinutes]);

  const conflicts = supplements.filter((s) => Boolean(s.conflictResolution));
  const synergies = supplements.flatMap((s) =>
    s.synergies.map((syn) => ({
      source: s.name,
      target: syn.withSupplementName,
      benefit: syn.benefit,
    }))
  );

  const handleToggleEntry = (entry: IntakeTimelineEntry) => {
    if (entry.kind === 'supplement') {
      onToggleTaken(entry.sourceId);
    } else if (entry.kind === 'routine') {
      onToggleRoutine(entry.sourceId);
    } else if (entry.kind === 'sport') {
      onToggleSportSession(entry.sourceId);
    }
  };

  return (
    <div className="space-y-5 pb-28">
      {/* Header */}
      <header className="px-1">
        <p className="text-xs text-cyan-300/90 font-medium">
          Chronobiologischer Tagesverlauf
        </p>
        <h1 className="font-display text-2xl font-bold tracking-tight text-white mt-0.5 text-balance">
          Einnahme-Timeline
        </h1>
        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
          Alle Supplements, Sporteinheiten, Morgenroutinen und Wasser-Logs zeitlich geordnet mit Live-Uhrzeitmarker.
        </p>
      </header>

      {/* Daily Timeline Progress Summary */}
      <section
        aria-label="Timeline-Tagesfortschritt"
        className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 text-slate-200 font-semibold">
            <Clock className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <span>Heutige Tagesabfolge</span>
          </div>
          <span className="font-mono tabular-nums text-emerald-300 font-semibold">
            {progress.completedCount}/{progress.totalCount} erledigt ({progress.percentage} %)
          </span>
        </div>

        <div className="h-2.5 w-full rounded-full bg-slate-900/90 overflow-hidden border border-white/[0.06]">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-emerald-400 to-emerald-300"
            initial={{ width: 0 }}
            animate={{ width: `${progress.percentage}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          />
        </div>

        {/* Filter Bar */}
        <div
          role="tablist"
          aria-label="Timeline filtern"
          className="flex items-center justify-between gap-1 p-1 rounded-2xl bg-slate-900/90 border border-white/[0.07]"
        >
          {visibleFilterOptions.map((opt) => {
            const active = effectiveFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(opt.id)}
                className={`min-h-[38px] px-2.5 rounded-xl text-[11px] font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Chronological Vertical Timeline Rail */}
      <section aria-label="Chronologische Einnahme-Liste" className="relative pl-6 flex flex-col gap-3">
        {/* Vertical Spine */}
        <div
          aria-hidden="true"
          className="absolute left-[10px] top-3 bottom-3 w-[2px] rounded-full bg-gradient-to-b from-emerald-400/60 via-cyan-400/45 to-slate-800"
        />

        {filteredEntries.length === 0 ? (
          <div className="rounded-[22px] bg-[#0D1424]/70 border border-white/[0.08] p-5 text-center text-xs text-slate-400">
            Für diesen Filter liegen heute keine Einträge vor.
          </div>
        ) : (
          filteredEntries.map((entry, idx) => {
            const showNowBefore = idx === nowInsertIndex;
            const isExpanded = expandedId === entry.id;
            const isInteractive = entry.kind !== 'water';

            const KindIcon =
              entry.kind === 'supplement'
                ? Pill
                : entry.kind === 'routine'
                  ? Sunrise
                  : entry.kind === 'sport'
                    ? Dumbbell
                    : Droplets;

            const statusLabel =
              entry.kind === 'water'
                ? 'Protokolliert'
                : entry.completed
                  ? entry.completedAtLabel
                    ? `Erledigt · ${entry.completedAtLabel}`
                    : 'Erledigt'
                  : entry.status === 'due_now'
                    ? 'Jetzt fällig'
                    : entry.status === 'overdue'
                      ? 'Offen'
                      : 'Geplant';

            return (
              <React.Fragment key={entry.id}>
                {showNowBefore && (
                  <div
                    aria-label={`Aktuelle Uhrzeit ${nowLabel} Uhr`}
                    className="relative flex items-center gap-2 py-0.5"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -left-6 h-[21px] w-[21px] rounded-full bg-[#070B14] border-2 border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.65)] flex items-center justify-center"
                    >
                      <span className="h-2 w-2 rounded-full bg-cyan-300" />
                    </span>
                    <span className="font-mono tabular-nums text-[11px] font-bold text-cyan-300 shrink-0">
                      Jetzt · {nowLabel} Uhr
                    </span>
                    <div className="h-px flex-1 bg-gradient-to-r from-cyan-400/60 to-transparent" />
                  </div>
                )}

                <article className="relative">
                  {/* Timeline Node */}
                  <div
                    aria-hidden="true"
                    className={`absolute -left-6 top-4 h-[21px] w-[21px] rounded-full border flex items-center justify-center transition-colors ${
                      entry.completed
                        ? 'bg-emerald-500 border-emerald-300 text-slate-950 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                        : entry.status === 'due_now'
                          ? 'bg-[#070B14] border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.55)]'
                          : 'bg-[#070B14] border-slate-600 text-slate-400'
                    }`}
                  >
                    {entry.completed ? (
                      <Check className="h-3 w-3 stroke-[3]" />
                    ) : (
                      <KindIcon className="h-2.5 w-2.5" />
                    )}
                  </div>

                  {/* Entry Card */}
                  <div
                    tabIndex={0}
                    className={`group rounded-[22px] border p-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 ${
                      entry.completed
                        ? 'bg-emerald-500/[0.08] border-emerald-400/25'
                        : entry.status === 'due_now'
                          ? 'bg-[#0F172A]/85 border-cyan-400/35 shadow-[0_12px_28px_-14px_rgba(6,182,212,0.35)]'
                          : 'bg-[#0D1424]/75 border-white/[0.09] hover:border-cyan-400/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="font-mono tabular-nums font-semibold text-cyan-300">
                            {entry.time} Uhr
                          </span>
                          <span className="text-slate-600">·</span>
                          <span
                            className={`truncate font-medium ${
                              entry.completed
                                ? 'text-emerald-300'
                                : entry.status === 'due_now'
                                  ? 'text-cyan-200'
                                  : entry.status === 'overdue'
                                    ? 'text-amber-300'
                                    : 'text-slate-400'
                            }`}
                          >
                            {statusLabel}
                          </span>
                        </div>

                        <h2
                          className={`mt-1 text-sm font-semibold leading-snug break-words ${
                            entry.completed && entry.kind !== 'water'
                              ? 'text-slate-300 line-through'
                              : 'text-white'
                          }`}
                        >
                          {entry.title}
                        </h2>

                        <div className="grid grid-rows-[0fr] opacity-0 group-hover:grid-rows-[1fr] group-hover:opacity-100 group-focus-within:grid-rows-[1fr] group-focus-within:opacity-100 transition-all duration-300 ease-out">
                          <div className="overflow-hidden">
                            <p className="text-xs text-slate-300/90 pt-0.5 truncate font-mono tabular-nums">
                              {entry.subtitle}
                            </p>
                          </div>
                        </div>

                        {entry.conflictNotice && (
                          <p className="mt-1.5 text-[11px] text-amber-300/90 flex items-center gap-1.5">
                            <AlertTriangle
                              className="h-3.5 w-3.5 shrink-0 text-amber-400"
                              aria-hidden="true"
                            />
                            <span className="truncate">{entry.conflictNotice}</span>
                          </p>
                        )}
                      </div>

                      {isInteractive && (
                        <button
                          type="button"
                          onClick={() => handleToggleEntry(entry)}
                          aria-pressed={entry.completed}
                          aria-label={`${entry.title} in der Timeline abhaken`}
                          className={`min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                            entry.completed
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-white/[0.07] hover:bg-white/[0.15] text-slate-200 border border-white/[0.12]'
                          }`}
                        >
                          <Check className="h-4 w-4 stroke-[2.6]" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    {/* Expandable Reasoning / Bio-Note */}
                    {entry.note && (
                      <div className="mt-2.5 pt-2 border-t border-white/[0.06]">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId(isExpanded ? null : entry.id)
                          }
                          aria-expanded={isExpanded}
                          className="w-full min-h-[32px] flex items-center justify-between text-[11px] font-medium text-slate-400 hover:text-cyan-200 transition-colors"
                        >
                          <span>
                            {entry.kind === 'supplement'
                              ? 'Warum diese Uhrzeit?'
                              : entry.kind === 'sport'
                                ? 'Sport & Regeneration'
                                : 'Chronobiologie-Hinweis'}
                          </span>
                          <ChevronDown
                            className={`h-3.5 w-3.5 transition-transform ${
                              isExpanded ? 'rotate-180 text-cyan-300' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>

                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <motion.p
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden text-xs text-slate-300 leading-relaxed pt-1.5"
                            >
                              {entry.note}
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>
                </article>
              </React.Fragment>
            );
          })
        )}

        {/* Render "Jetzt" marker at bottom if current time is after the last entry */}
        {filteredEntries.length > 0 && nowInsertIndex === filteredEntries.length && (
          <div
            aria-label={`Aktuelle Uhrzeit ${nowLabel} Uhr`}
            className="relative flex items-center gap-2 py-0.5"
          >
            <span
              aria-hidden="true"
              className="absolute -left-6 h-[21px] w-[21px] rounded-full bg-[#070B14] border-2 border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.65)] flex items-center justify-center"
            >
              <span className="h-2 w-2 rounded-full bg-cyan-300" />
            </span>
            <span className="font-mono tabular-nums text-[11px] font-bold text-cyan-300 shrink-0">
              Jetzt · {nowLabel} Uhr
            </span>
            <div className="h-px flex-1 bg-gradient-to-r from-cyan-400/60 to-transparent" />
          </div>
        )}
      </section>

      {/* Biochemical Optimization Summary */}
      {(conflicts.length > 0 || synergies.length > 0) && (
        <section
          aria-label="Biochemische Interaktionsprüfung"
          className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-3"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-100">
              Biochemische Abstände &amp; Synergien
            </span>
            <span className="font-mono tabular-nums text-slate-400">
              {synergies.length} Synergien · {conflicts.length} getrennt
            </span>
          </div>

          {conflicts.map((item) => (
            <div
              key={`conflict-${item.id}`}
              className="rounded-2xl bg-amber-500/[0.08] border border-amber-400/25 p-3 flex items-start gap-2.5 text-xs"
            >
              <AlertTriangle
                className="h-4 w-4 text-amber-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-0.5 leading-relaxed">
                <p className="font-medium text-amber-200">
                  {item.name} ↔ {item.conflictResolution?.withSupplementName} (≥{' '}
                  {item.conflictResolution?.minGapHours} Std. Abstand)
                </p>
                <p className="text-amber-100/80">{item.conflictResolution?.summary}</p>
              </div>
            </div>
          ))}

          {synergies.slice(0, 2).map((syn, idx) => (
            <div
              key={`syn-${idx}`}
              className="rounded-2xl bg-emerald-500/[0.07] border border-emerald-400/20 p-3 flex items-start gap-2.5 text-xs"
            >
              <Sparkles
                className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-0.5 leading-relaxed">
                <p className="font-medium text-emerald-200">
                  {syn.source} + {syn.target}
                </p>
                <p className="text-slate-300">{syn.benefit}</p>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
