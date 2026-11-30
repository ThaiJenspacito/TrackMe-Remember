import type { SupplementItem, TakenTodayMap } from '@/types/supplement';
import type {
  MorningRoutineItem,
  RoutineCompletedMap,
  WaterIntakeState,
} from './wellness-engine';
import {
  SPORT_CATEGORY_LABELS,
  SPORT_INTENSITY_LABELS,
  type SportCompletedMap,
  type SportSessionItem,
} from './sport-engine';

export type TimelineEntryKind = 'supplement' | 'routine' | 'sport' | 'water';
export type TimelineFilter = 'all' | 'supplements' | 'sport' | 'wellness' | 'open';
export type TimelineItemStatus = 'completed' | 'due_now' | 'upcoming' | 'overdue';

export interface IntakeTimelineEntry {
  id: string;
  sourceId: string;
  kind: TimelineEntryKind;
  time: string; // HH:MM
  minutesOfDay: number;
  title: string;
  subtitle: string;
  note?: string;
  completed: boolean;
  completedAtLabel?: string;
  status: TimelineItemStatus;
  conflictNotice?: string;
}

export function parseTimeToMinutes(timeStr: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) return 0;
  const h = Math.min(23, Math.max(0, Number(match[1])));
  const m = Math.min(59, Math.max(0, Number(match[2])));
  return h * 60 + m;
}

export function formatIsoToTimeDE(isoString: string | undefined): string | undefined {
  if (!isoString) return undefined;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return undefined;
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm} Uhr`;
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function deriveItemStatus(
  scheduledMinutes: number,
  nowMinutes: number,
  completed: boolean
): TimelineItemStatus {
  if (completed) return 'completed';
  const delta = scheduledMinutes - nowMinutes;
  if (delta >= -45 && delta <= 45) return 'due_now';
  if (delta < -45) return 'overdue';
  return 'upcoming';
}

export function buildIntakeTimeline(params: {
  supplements: SupplementItem[];
  takenToday: TakenTodayMap;
  routines: MorningRoutineItem[];
  routinesCompletedToday: RoutineCompletedMap;
  sportSessions?: SportSessionItem[];
  sportCompletedToday?: SportCompletedMap;
  water: WaterIntakeState;
  now?: Date;
}): IntakeTimelineEntry[] {
  const now = params.now ?? new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const entries: IntakeTimelineEntry[] = [];

  for (const item of params.supplements) {
    const minutesOfDay = parseTimeToMinutes(item.recommendedTime);
    const takenAtIso = params.takenToday[item.id];
    const completed = Boolean(takenAtIso);
    entries.push({
      id: `supp-${item.id}`,
      sourceId: item.id,
      kind: 'supplement',
      time: item.recommendedTime,
      minutesOfDay,
      title: item.name,
      subtitle: `${item.dosagePerServing} · ${item.brand}`,
      note: item.whyThisTime,
      completed,
      completedAtLabel: formatIsoToTimeDE(takenAtIso),
      status: deriveItemStatus(minutesOfDay, nowMinutes, completed),
      conflictNotice: item.conflictResolution
        ? `≥ ${item.conflictResolution.minGapHours} Std. Abstand zu ${item.conflictResolution.withSupplementName}`
        : undefined,
    });
  }

  for (const routine of params.routines) {
    const minutesOfDay = parseTimeToMinutes(routine.time);
    const doneAtIso = params.routinesCompletedToday[routine.id];
    const completed = Boolean(doneAtIso);
    entries.push({
      id: `routine-${routine.id}`,
      sourceId: routine.id,
      kind: 'routine',
      time: routine.time,
      minutesOfDay,
      title: routine.title,
      subtitle: 'Morgenroutine',
      note: routine.note,
      completed,
      completedAtLabel: formatIsoToTimeDE(doneAtIso),
      status: deriveItemStatus(minutesOfDay, nowMinutes, completed),
    });
  }

  for (const session of params.sportSessions ?? []) {
    const minutesOfDay = parseTimeToMinutes(session.time);
    const doneAtIso = params.sportCompletedToday?.[session.id];
    const completed = Boolean(doneAtIso);
    entries.push({
      id: `sport-${session.id}`,
      sourceId: session.id,
      kind: 'sport',
      time: session.time,
      minutesOfDay,
      title: session.title,
      subtitle: `Sport · ${session.durationMin} Min. · ${SPORT_CATEGORY_LABELS[session.category]} (${SPORT_INTENSITY_LABELS[session.intensity]})`,
      note: session.supplementNote,
      completed,
      completedAtLabel: formatIsoToTimeDE(doneAtIso),
      status: deriveItemStatus(minutesOfDay, nowMinutes, completed),
    });
  }

  for (const log of params.water.logs) {
    const logDate = new Date(log.timestamp);
    const timeLabel = Number.isNaN(logDate.getTime())
      ? '07:00'
      : `${String(logDate.getHours()).padStart(2, '0')}:${String(
          logDate.getMinutes()
        ).padStart(2, '0')}`;
    const minutesOfDay = parseTimeToMinutes(timeLabel);
    entries.push({
      id: `water-${log.id}`,
      sourceId: log.id,
      kind: 'water',
      time: timeLabel,
      minutesOfDay,
      title: `+${log.amountMl} ml Wasser`,
      subtitle: log.label,
      completed: true,
      completedAtLabel: `${timeLabel} Uhr`,
      status: 'completed',
    });
  }

  const kindOrder: Record<TimelineEntryKind, number> = {
    routine: 0,
    supplement: 1,
    sport: 2,
    water: 3,
  };

  return entries.sort((a, b) => {
    if (a.minutesOfDay !== b.minutesOfDay) return a.minutesOfDay - b.minutesOfDay;
    if (kindOrder[a.kind] !== kindOrder[b.kind]) return kindOrder[a.kind] - kindOrder[b.kind];
    return a.title.localeCompare(b.title, 'de');
  });
}

export function filterTimelineEntries(
  entries: IntakeTimelineEntry[],
  filter: TimelineFilter
): IntakeTimelineEntry[] {
  switch (filter) {
    case 'supplements':
      return entries.filter((e) => e.kind === 'supplement');
    case 'sport':
      return entries.filter((e) => e.kind === 'sport');
    case 'wellness':
      return entries.filter((e) => e.kind === 'routine' || e.kind === 'water');
    case 'open':
      return entries.filter((e) => !e.completed);
    case 'all':
    default:
      return entries;
  }
}

export function getTimelineProgress(entries: IntakeTimelineEntry[]): {
  completedCount: number;
  totalCount: number;
  percentage: number;
} {
  const trackable = entries.filter((e) => e.kind !== 'water');
  const totalCount = trackable.length;
  const completedCount = trackable.filter((e) => e.completed).length;
  const percentage = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);
  return { completedCount, totalCount, percentage };
}
