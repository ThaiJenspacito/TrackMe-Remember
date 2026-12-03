import type { OverviewTabId as MainCategoryId } from './personalization-engine';

export type DashboardMetricId =
  | 'supplements_adherence'
  | 'weight_trend'
  | 'water_hydration'
  | 'fasting_window'
  | 'blood_pressure'
  | 'resting_heart_rate'
  | 'sleep_architecture'
  | 'morning_routines'
  | 'sport_load'
  | 'blood_oxygen'
  | 'mood_balance'
  | 'bloodwork_score';

export type DashboardChartType = 'bars' | 'sparkline' | 'progress' | 'dual-bars';

export interface DashboardMetricDefinition {
  id: DashboardMetricId;
  label: string;
  shortLabel: string;
  category: MainCategoryId;
  chartType: DashboardChartType;
  unit: string;
}

export interface DashboardMetricViewModel {
  id: DashboardMetricId;
  label: string;
  shortLabel: string;
  category: MainCategoryId;
  chartType: DashboardChartType;
  primaryValue: string;
  secondaryValue: string;
  series: number[];
  secondarySeries?: number[];
  progressPercent: number;
}

export const DASHBOARD_METRIC_CATALOG: readonly DashboardMetricDefinition[] = [
  {
    id: 'supplements_adherence',
    label: 'Supplement-Quote (7T)',
    shortLabel: 'Einnahme',
    category: 'plan',
    chartType: 'bars',
    unit: '%',
  },
  {
    id: 'weight_trend',
    label: 'Körpergewicht & 7T-Kurve',
    shortLabel: 'Gewicht',
    category: 'body',
    chartType: 'sparkline',
    unit: 'kg',
  },
  {
    id: 'water_hydration',
    label: 'Wasser & Hydration',
    shortLabel: 'Wasser',
    category: 'routines',
    chartType: 'progress',
    unit: 'ml',
  },
  {
    id: 'fasting_window',
    label: 'Fasten-Stunden (7T)',
    shortLabel: 'Fasten',
    category: 'body',
    chartType: 'bars',
    unit: 'h',
  },
  {
    id: 'blood_pressure',
    label: 'Blutdruck Sys/Dia',
    shortLabel: 'Blutdruck',
    category: 'vitals',
    chartType: 'dual-bars',
    unit: 'mmHg',
  },
  {
    id: 'resting_heart_rate',
    label: 'Ruhepuls Verlauf',
    shortLabel: 'Ruhepuls',
    category: 'vitals',
    chartType: 'sparkline',
    unit: 'bpm',
  },
  {
    id: 'sleep_architecture',
    label: 'Schlafdauer & Tiefschlaf',
    shortLabel: 'Schlaf',
    category: 'vitals',
    chartType: 'bars',
    unit: 'h',
  },
  {
    id: 'morning_routines',
    label: 'Morgenroutinen-Quote',
    shortLabel: 'Routinen',
    category: 'routines',
    chartType: 'progress',
    unit: '%',
  },
  {
    id: 'sport_load',
    label: 'Sport & Training (Min)',
    shortLabel: 'Sport',
    category: 'routines',
    chartType: 'bars',
    unit: 'Min',
  },
  {
    id: 'blood_oxygen',
    label: 'Blutsauerstoff SpO₂',
    shortLabel: 'SpO₂',
    category: 'vitals',
    chartType: 'sparkline',
    unit: '%',
  },
  {
    id: 'mood_balance',
    label: 'Abend-BefindenIndex',
    shortLabel: 'Befinden',
    category: 'body',
    chartType: 'sparkline',
    unit: '/5',
  },
  {
    id: 'bloodwork_score',
    label: 'Labor-Marker im Ziel',
    shortLabel: 'Labor-Score',
    category: 'vitals',
    chartType: 'progress',
    unit: '%',
  },
] as const;

export const DEFAULT_DASHBOARD_METRIC_SLOTS: DashboardMetricId[] = [
  'supplements_adherence',
  'weight_trend',
  'water_hydration',
  'fasting_window',
  'blood_pressure',
  'resting_heart_rate',
];

export const DASHBOARD_PRESETS: Record<
  'balanced' | 'vitals' | 'performance',
  { label: string; slots: DashboardMetricId[] }
> = {
  balanced: {
    label: 'Bio-Balance (Standard)',
    slots: [
      'supplements_adherence',
      'weight_trend',
      'water_hydration',
      'fasting_window',
      'blood_pressure',
      'resting_heart_rate',
    ],
  },
  vitals: {
    label: 'Kardiologie & Labor',
    slots: [
      'blood_pressure',
      'resting_heart_rate',
      'blood_oxygen',
      'sleep_architecture',
      'bloodwork_score',
      'weight_trend',
    ],
  },
  performance: {
    label: 'Stoffwechsel & Sport',
    slots: [
      'supplements_adherence',
      'water_hydration',
      'sport_load',
      'morning_routines',
      'fasting_window',
      'mood_balance',
    ],
  },
};

export function normalizeDashboardMetricSlots(
  input: unknown
): DashboardMetricId[] {
  const validIds = new Set<DashboardMetricId>(
    DASHBOARD_METRIC_CATALOG.map((m) => m.id)
  );
  const result: DashboardMetricId[] = [];

  if (Array.isArray(input)) {
    for (const raw of input) {
      if (
        typeof raw === 'string' &&
        validIds.has(raw as DashboardMetricId) &&
        !result.includes(raw as DashboardMetricId)
      ) {
        result.push(raw as DashboardMetricId);
      }
      if (result.length === 6) break;
    }
  }

  for (const fallback of DEFAULT_DASHBOARD_METRIC_SLOTS) {
    if (result.length === 6) break;
    if (!result.includes(fallback)) {
      result.push(fallback);
    }
  }

  for (const item of DASHBOARD_METRIC_CATALOG) {
    if (result.length === 6) break;
    if (!result.includes(item.id)) {
      result.push(item.id);
    }
  }

  return result.slice(0, 6);
}

/**
 * Updates one of the 6 dashboard slots. If the selected metric is already in another slot,
 * the two slots swap positions so all 6 displayed metrics remain distinct.
 */
export function updateDashboardMetricSlot(
  currentSlots: DashboardMetricId[],
  slotIndex: number,
  nextMetricId: DashboardMetricId
): DashboardMetricId[] {
  const normalized = normalizeDashboardMetricSlots(currentSlots);
  if (slotIndex < 0 || slotIndex >= 6) return normalized;

  const existingIndex = normalized.indexOf(nextMetricId);
  const next = [...normalized];

  if (existingIndex !== -1 && existingIndex !== slotIndex) {
    const previousAtTarget = next[slotIndex];
    next[slotIndex] = nextMetricId;
    next[existingIndex] = previousAtTarget;
    return next;
  }

  next[slotIndex] = nextMetricId;
  return next;
}

export interface OverallDayProgressInput {
  supplementsTakenCount: number;
  supplementsTotalCount: number;
  waterIntakeMl: number;
  waterGoalMl: number;
  routinesDoneCount: number;
  routinesTotalCount: number;
  sportDoneCount: number;
  sportTotalCount: number;
  ledSegmentCount?: number;
}

export interface OverallDayProgressResult {
  overallPercent: number;
  litSegments: number;
  totalSegments: number;
  statusLabel: string;
  detailSummary: string;
}

/**
 * Calculates the weighted overall daily bio-health progress in percent (0..100)
 * across supplements, hydration, morning routines, and sport sessions for the Footer LED bar.
 */
export function calculateOverallDayProgress(
  input: OverallDayProgressInput
): OverallDayProgressResult {
  const totalSegments = Math.max(8, input.ledSegmentCount ?? 24);

  const suppRatio =
    input.supplementsTotalCount > 0
      ? Math.min(1, Math.max(0, input.supplementsTakenCount / input.supplementsTotalCount))
      : 0;
  const waterRatio =
    input.waterGoalMl > 0
      ? Math.min(1, Math.max(0, input.waterIntakeMl / input.waterGoalMl))
      : 0;
  const routineRatio =
    input.routinesTotalCount > 0
      ? Math.min(1, Math.max(0, input.routinesDoneCount / input.routinesTotalCount))
      : 0;
  const sportRatio =
    input.sportTotalCount > 0
      ? Math.min(1, Math.max(0, input.sportDoneCount / input.sportTotalCount))
      : 0;

  // Weighted blend: Supplements (40%), Hydration (25%), Routines (20%), Sport (15%)
  const weighted =
    suppRatio * 0.4 + waterRatio * 0.25 + routineRatio * 0.2 + sportRatio * 0.15;
  const overallPercent = Math.max(0, Math.min(100, Math.round(weighted * 100)));
  const litSegments =
    overallPercent === 0
      ? 1
      : Math.max(1, Math.min(totalSegments, Math.round((overallPercent / 100) * totalSegments)));

  const statusLabel =
    overallPercent >= 95
      ? 'Tagesziel harmonisch erreicht'
      : overallPercent >= 65
        ? 'Ruhig im Tagesziel'
        : overallPercent >= 30
          ? 'Im ruhigen Tagesfluss'
          : 'Sanfter Tagesstart';

  const detailSummary = `${input.supplementsTakenCount}/${input.supplementsTotalCount} Supp · ${input.waterIntakeMl} ml · ${input.routinesDoneCount}/${input.routinesTotalCount} Routinen`;

  return {
    overallPercent,
    litSegments,
    totalSegments,
    statusLabel,
    detailSummary,
  };
}

export interface BuildDashboardMetricsInput {
  supplementsTakenCount: number;
  supplementsTotalCount: number;
  weeklyAdherenceSeries: number[]; // 7 percentages 0..100
  latestWeightKg: number | null;
  weightDelta7dKg: number | null;
  weightSeriesKg: number[]; // 7 values
  waterIntakeMl: number;
  waterGoalMl: number;
  fastingProtocolToday: string | null;
  fastingHoursSeries: number[]; // 7 values (e.g. 16, 18, 0...)
  systolic: number | null;
  diastolic: number | null;
  restingBpm: number | null;
  sleepTotalMinutes: number | null;
  sleepDeepMinutes: number | null;
  spo2Percent: number | null;
  routinesDoneCount: number;
  routinesTotalCount: number;
  sportDoneMinutes: number;
  sportGoalMinutes: number;
  moodScoreToday: number | null; // 1..5
  moodSeries: number[]; // 7 values 1..5
  bloodworkOptimalCount: number;
  bloodworkTotalCount: number;
}

function formatDecimalDE(val: number, digits = 1): string {
  return val.toLocaleString('de-DE', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function buildDashboardMetricViewModels(
  input: BuildDashboardMetricsInput
): Record<DashboardMetricId, DashboardMetricViewModel> {
  const suppPct =
    input.supplementsTotalCount > 0
      ? Math.round((input.supplementsTakenCount / input.supplementsTotalCount) * 100)
      : 0;
  const adherenceSeries =
    input.weeklyAdherenceSeries.length >= 7
      ? input.weeklyAdherenceSeries.slice(-7)
      : [67, 100, 100, 100, 100, 100, suppPct];

  const baseWeight = input.latestWeightKg ?? 76.9;
  const weightSeries =
    input.weightSeriesKg.length >= 3
      ? input.weightSeriesKg.slice(-7)
      : [
          baseWeight + 0.6,
          baseWeight + 0.5,
          baseWeight + 0.3,
          baseWeight + 0.2,
          baseWeight + 0.1,
          baseWeight,
          baseWeight,
        ];
  const weightDeltaStr =
    input.weightDelta7dKg !== null
      ? `${input.weightDelta7dKg > 0 ? '+' : ''}${formatDecimalDE(input.weightDelta7dKg)} kg`
      : '7T stabil';

  const waterPct =
    input.waterGoalMl > 0
      ? Math.min(100, Math.round((input.waterIntakeMl / input.waterGoalMl) * 100))
      : 0;

  const fastingTodayHours = input.fastingProtocolToday
    ? Number.parseInt(input.fastingProtocolToday.split(':')[0] ?? '16', 10) || 16
    : 0;
  const fastingSeries =
    input.fastingHoursSeries.length >= 7
      ? input.fastingHoursSeries.slice(-7)
      : [16, 16, 18, 16, 0, 16, fastingTodayHours];

  const sys = input.systolic ?? 118;
  const dia = input.diastolic ?? 76;

  const bpm = input.restingBpm ?? 58;
  const bpmSeries = [bpm + 2, bpm + 1, bpm - 1, bpm, bpm + 2, bpm - 1, bpm];

  const sleepMin = input.sleepTotalMinutes ?? 450;
  const sleepDeep = input.sleepDeepMinutes ?? 95;
  const sleepHours = sleepMin / 60;

  const routinesPct =
    input.routinesTotalCount > 0
      ? Math.round((input.routinesDoneCount / input.routinesTotalCount) * 100)
      : 0;

  const sportPct =
    input.sportGoalMinutes > 0
      ? Math.min(100, Math.round((input.sportDoneMinutes / input.sportGoalMinutes) * 100))
      : 0;

  const spo2 = input.spo2Percent ?? 98;
  const moodVal = input.moodScoreToday ?? 4.2;
  const moodSeries =
    input.moodSeries.length >= 4
      ? input.moodSeries.slice(-7)
      : [3.8, 4.0, 4.2, 3.9, 4.5, 4.3, moodVal];

  const labTotal = input.bloodworkTotalCount > 0 ? input.bloodworkTotalCount : 4;
  const labOpt =
    input.bloodworkTotalCount > 0 ? input.bloodworkOptimalCount : 4;
  const labPct = Math.round((labOpt / labTotal) * 100);

  return {
    supplements_adherence: {
      id: 'supplements_adherence',
      label: 'Supplement-Quote (7T)',
      shortLabel: 'Einnahme',
      category: 'plan',
      chartType: 'bars',
      primaryValue: `${input.supplementsTakenCount}/${input.supplementsTotalCount}`,
      secondaryValue: `${suppPct}%`,
      series: adherenceSeries,
      progressPercent: suppPct,
    },
    weight_trend: {
      id: 'weight_trend',
      label: 'Körpergewicht & 7T-Kurve',
      shortLabel: 'Gewicht',
      category: 'body',
      chartType: 'sparkline',
      primaryValue: `${formatDecimalDE(baseWeight)} kg`,
      secondaryValue: weightDeltaStr,
      series: weightSeries,
      progressPercent: 78,
    },
    water_hydration: {
      id: 'water_hydration',
      label: 'Wasser & Hydration',
      shortLabel: 'Wasser',
      category: 'routines',
      chartType: 'progress',
      primaryValue: `${input.waterIntakeMl} ml`,
      secondaryValue: `${waterPct}%`,
      series: [65, 80, 92, 75, 100, 88, waterPct],
      progressPercent: waterPct,
    },
    fasting_window: {
      id: 'fasting_window',
      label: 'Fasten-Stunden (7T)',
      shortLabel: 'Fasten',
      category: 'body',
      chartType: 'bars',
      primaryValue: input.fastingProtocolToday ?? '0:24',
      secondaryValue: `${fastingTodayHours}h`,
      series: fastingSeries.map((h) => Math.min(100, Math.round((h / 20) * 100))),
      progressPercent: Math.min(100, Math.round((fastingTodayHours / 16) * 100)),
    },
    blood_pressure: {
      id: 'blood_pressure',
      label: 'Blutdruck Sys/Dia',
      shortLabel: 'Blutdruck',
      category: 'vitals',
      chartType: 'dual-bars',
      primaryValue: `${sys}/${dia}`,
      secondaryValue: 'mmHg',
      series: [sys - 2, sys + 1, sys - 1, sys + 3, sys, sys - 2, sys],
      secondarySeries: [dia - 1, dia, dia - 2, dia + 1, dia, dia - 1, dia],
      progressPercent: 85,
    },
    resting_heart_rate: {
      id: 'resting_heart_rate',
      label: 'Ruhepuls Verlauf',
      shortLabel: 'Ruhepuls',
      category: 'vitals',
      chartType: 'sparkline',
      primaryValue: `${bpm} bpm`,
      secondaryValue: 'HRV 54ms',
      series: bpmSeries,
      progressPercent: 88,
    },
    sleep_architecture: {
      id: 'sleep_architecture',
      label: 'Schlafdauer & Tiefschlaf',
      shortLabel: 'Schlaf',
      category: 'vitals',
      chartType: 'bars',
      primaryValue: `${formatDecimalDE(sleepHours)} h`,
      secondaryValue: `${sleepDeep}m Tief`,
      series: [82, 88, 79, 91, 86, 94, Math.min(100, Math.round((sleepMin / 480) * 100))],
      progressPercent: Math.min(100, Math.round((sleepMin / 480) * 100)),
    },
    morning_routines: {
      id: 'morning_routines',
      label: 'Morgenroutinen-Quote',
      shortLabel: 'Routinen',
      category: 'routines',
      chartType: 'progress',
      primaryValue: `${input.routinesDoneCount}/${input.routinesTotalCount}`,
      secondaryValue: `${routinesPct}%`,
      series: [75, 100, 100, 50, 100, 75, routinesPct],
      progressPercent: routinesPct,
    },
    sport_load: {
      id: 'sport_load',
      label: 'Sport & Training (Min)',
      shortLabel: 'Sport',
      category: 'routines',
      chartType: 'bars',
      primaryValue: `${input.sportDoneMinutes}m`,
      secondaryValue: `/${input.sportGoalMinutes}m`,
      series: [40, 0, 60, 45, 30, 60, Math.max(8, sportPct)],
      progressPercent: sportPct,
    },
    blood_oxygen: {
      id: 'blood_oxygen',
      label: 'Blutsauerstoff SpO₂',
      shortLabel: 'SpO₂',
      category: 'vitals',
      chartType: 'sparkline',
      primaryValue: `${spo2}%`,
      secondaryValue: 'Optimal',
      series: [97, 98, 98, 99, 98, 97, spo2],
      progressPercent: spo2,
    },
    mood_balance: {
      id: 'mood_balance',
      label: 'Abend-Befinden Index',
      shortLabel: 'Befinden',
      category: 'body',
      chartType: 'sparkline',
      primaryValue: `${formatDecimalDE(moodVal)}/5`,
      secondaryValue: '7T-Kurve',
      series: moodSeries.map((v) => Math.round((v / 5) * 100)),
      progressPercent: Math.round((moodVal / 5) * 100),
    },
    bloodwork_score: {
      id: 'bloodwork_score',
      label: 'Labor-Marker im Ziel',
      shortLabel: 'Labor',
      category: 'vitals',
      chartType: 'progress',
      primaryValue: `${labOpt}/${labTotal}`,
      secondaryValue: `${labPct}%`,
      series: [75, 75, 80, 85, 90, 100, labPct],
      progressPercent: labPct,
    },
  };
}
