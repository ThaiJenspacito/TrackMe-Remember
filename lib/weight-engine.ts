import { getTodayDateKey } from './supplement-engine';

export interface WeightEntry {
  dateKey: string;
  weightKg: number;
  recordedAt: string;
  note?: string;
}

export interface WeightTrackerState {
  entries: Record<string, WeightEntry>;
  goalKg: number;
  heightCm: number;
}

export interface WeightDayPoint {
  dateKey: string;
  shortLabel: string;
  weightKg: number | null;
  isToday: boolean;
}

export interface WeightOverviewStats {
  latestWeightKg: number | null;
  todayWeightKg: number | null;
  goalKg: number;
  heightCm: number;
  delta7DaysKg: number | null;
  diffToGoalKg: number | null;
  bmi: number | null;
  bmiLabel: string;
  progressToGoalPercent: number;
  days: WeightDayPoint[];
  minScaleKg: number;
  maxScaleKg: number;
}

export const MIN_WEIGHT_KG = 35;
export const MAX_WEIGHT_KG = 220;
export const MIN_HEIGHT_CM = 120;
export const MAX_HEIGHT_CM = 230;

const WEEKDAYS_DE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

export function roundWeightKg(value: number): number {
  const clamped = Math.max(MIN_WEIGHT_KG, Math.min(MAX_WEIGHT_KG, value));
  return Math.round(clamped * 10) / 10;
}

export function clampHeightCm(value: number): number {
  return Math.round(Math.max(MIN_HEIGHT_CM, Math.min(MAX_HEIGHT_CM, value)));
}

export function createInitialWeightState(referenceDate: Date = new Date()): WeightTrackerState {
  // Deterministic 6-day seed leading up to yesterday so today can be freshly logged
  const offsets: Array<{ daysAgo: number; weightKg: number }> = [
    { daysAgo: 6, weightKg: 77.6 },
    { daysAgo: 5, weightKg: 77.4 },
    { daysAgo: 4, weightKg: 77.5 },
    { daysAgo: 3, weightKg: 77.2 },
    { daysAgo: 2, weightKg: 77.1 },
    { daysAgo: 1, weightKg: 76.9 },
  ];

  const entries: Record<string, WeightEntry> = {};
  for (const { daysAgo, weightKg } of offsets) {
    const d = new Date(referenceDate);
    d.setDate(d.getDate() - daysAgo);
    const key = getTodayDateKey(d);
    entries[key] = {
      dateKey: key,
      weightKg,
      recordedAt: d.toISOString(),
    };
  }

  return {
    entries,
    goalKg: 75.0,
    heightCm: 178,
  };
}

export function recordWeightForDay(
  state: WeightTrackerState,
  dateKey: string,
  weightKg: number,
  note?: string,
  now: Date = new Date()
): WeightTrackerState {
  if (!Number.isFinite(weightKg)) return state;
  const rounded = roundWeightKg(weightKg);
  const cleanedNote = note?.trim();

  return {
    ...state,
    entries: {
      ...state.entries,
      [dateKey]: {
        dateKey,
        weightKg: rounded,
        recordedAt: now.toISOString(),
        note: cleanedNote ? cleanedNote.slice(0, 100) : undefined,
      },
    },
  };
}

export function updateWeightGoal(
  state: WeightTrackerState,
  nextGoalKg: number
): WeightTrackerState {
  if (!Number.isFinite(nextGoalKg)) return state;
  return {
    ...state,
    goalKg: roundWeightKg(nextGoalKg),
  };
}

export function updateBodyHeight(
  state: WeightTrackerState,
  nextHeightCm: number
): WeightTrackerState {
  if (!Number.isFinite(nextHeightCm)) return state;
  return {
    ...state,
    heightCm: clampHeightCm(nextHeightCm),
  };
}

export function calculateBmi(
  weightKg: number,
  heightCm: number
): { bmi: number; label: string } {
  const heightM = clampHeightCm(heightCm) / 100;
  const bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10;

  let label = 'Normalgewicht';
  if (bmi < 18.5) {
    label = 'Untergewicht';
  } else if (bmi < 25) {
    label = 'Normalgewicht';
  } else if (bmi < 30) {
    label = 'Leicht erhöht';
  } else {
    label = 'Übergewicht';
  }

  return { bmi, label };
}

export function formatWeightKgDE(value: number): string {
  return value.toLocaleString('de-DE', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

export function buildWeightOverviewStats(
  state: WeightTrackerState,
  referenceDate: Date = new Date()
): WeightOverviewStats {
  const todayKey = getTodayDateKey(referenceDate);
  const days: WeightDayPoint[] = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(referenceDate);
    d.setDate(d.getDate() - i);
    const key = getTodayDateKey(d);
    const entry = state.entries[key];
    days.push({
      dateKey: key,
      shortLabel: i === 0 ? 'Heute' : WEEKDAYS_DE[d.getDay()],
      weightKg: entry ? entry.weightKg : null,
      isToday: i === 0,
    });
  }

  // Sort all recorded entries chronologically
  const allEntries = Object.values(state.entries).sort((a, b) =>
    a.dateKey.localeCompare(b.dateKey)
  );
  const latestEntry = allEntries.length > 0 ? allEntries[allEntries.length - 1] : null;
  const latestWeightKg = latestEntry ? latestEntry.weightKg : null;
  const todayWeightKg = state.entries[todayKey]?.weightKg ?? null;

  const validDays = days.filter((d): d is WeightDayPoint & { weightKg: number } => d.weightKg !== null);
  const delta7DaysKg =
    validDays.length >= 2
      ? Math.round((validDays[validDays.length - 1].weightKg - validDays[0].weightKg) * 10) / 10
      : null;

  const diffToGoalKg =
    latestWeightKg !== null
      ? Math.round((latestWeightKg - state.goalKg) * 10) / 10
      : null;

  const bmiData =
    latestWeightKg !== null ? calculateBmi(latestWeightKg, state.heightCm) : null;

  // Progress towards goal relative to earliest recorded entry (or 5kg window)
  let progressToGoalPercent = 0;
  if (latestWeightKg !== null) {
    const startWeight = allEntries[0]?.weightKg ?? latestWeightKg;
    const totalSpan = Math.abs(startWeight - state.goalKg);
    const remaining = Math.abs(latestWeightKg - state.goalKg);
    if (remaining <= 0.1) {
      progressToGoalPercent = 100;
    } else if (totalSpan > 0.1) {
      const done = Math.max(0, totalSpan - remaining);
      progressToGoalPercent = Math.min(100, Math.max(8, Math.round((done / totalSpan) * 100)));
    } else {
      progressToGoalPercent = 50;
    }
  }

  const valuesForScale = validDays.map((d) => d.weightKg);
  const minVal = valuesForScale.length > 0 ? Math.min(...valuesForScale, state.goalKg) : 70;
  const maxVal = valuesForScale.length > 0 ? Math.max(...valuesForScale, state.goalKg) : 80;
  const minScaleKg = Math.floor((minVal - 0.8) * 10) / 10;
  const maxScaleKg = Math.ceil((maxVal + 0.8) * 10) / 10;

  return {
    latestWeightKg,
    todayWeightKg,
    goalKg: state.goalKg,
    heightCm: state.heightCm,
    delta7DaysKg,
    diffToGoalKg,
    bmi: bmiData?.bmi ?? null,
    bmiLabel: bmiData?.label ?? '—',
    progressToGoalPercent,
    days,
    minScaleKg,
    maxScaleKg,
  };
}
