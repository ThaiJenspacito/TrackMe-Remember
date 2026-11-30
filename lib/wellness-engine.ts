export interface WaterLogEntry {
  id: string;
  amountMl: number;
  label: string;
  timestamp: string;
}

export interface WaterIntakeState {
  intakeMl: number;
  goalMl: number;
  logs: WaterLogEntry[];
}

export interface MorningRoutineItem {
  id: string;
  title: string;
  time: string; // HH:MM
  note: string;
}

export type RoutineCompletedMap = Record<string, string>; // routineId -> ISO timestamp

export const MIN_WATER_GOAL_ML = 1000;
export const MAX_WATER_GOAL_ML = 4500;
export const DEFAULT_WATER_GOAL_ML = 2500;

export const INITIAL_WATER_STATE: WaterIntakeState = {
  intakeMl: 500,
  goalMl: DEFAULT_WATER_GOAL_ML,
  logs: [
    {
      id: 'seed-water-1',
      amountMl: 500,
      label: 'Morgenglas + Elektrolyte',
      timestamp: '2026-11-30T06:50:00.000Z',
    },
  ],
};

export const INITIAL_MORNING_ROUTINES: MorningRoutineItem[] = [
  {
    id: 'routine-daylight',
    title: '10 Min. Tageslicht nach dem Aufstehen',
    time: '06:45',
    note: 'Setzt die innere Uhr für Cortisol-Peak & abendliches Melatonin',
  },
  {
    id: 'routine-water-electrolytes',
    title: '500 ml stilles Wasser + Prise Elektrolyte',
    time: '06:50',
    note: 'Rehydriert Zellen vor der Nüchtern-Einnahme',
  },
  {
    id: 'routine-coffee-gap',
    title: '45 Min. Kaffee-Abstand nach Eisen',
    time: '07:05',
    note: 'Schützt die Eisen-Resorption vor Tanninen und Koffein',
  },
  {
    id: 'routine-mobility',
    title: '5 Min. Atem- & Mobilitäts-Reset',
    time: '07:30',
    note: 'Aktiviert Kreislauf und Verdauung vor dem Frühstück',
  },
];

export function addWaterIntake(
  state: WaterIntakeState,
  amountMl: number,
  label: string,
  nowIso: string = new Date().toISOString()
): WaterIntakeState {
  const safeAmount = Math.max(0, Math.round(amountMl));
  if (safeAmount === 0) return state;

  const entry: WaterLogEntry = {
    id: `water-${Date.now()}-${state.logs.length + 1}`,
    amountMl: safeAmount,
    label: label.trim() || `${safeAmount} ml Wasser`,
    timestamp: nowIso,
  };

  return {
    ...state,
    intakeMl: state.intakeMl + safeAmount,
    logs: [...state.logs, entry],
  };
}

export function undoLastWaterEntry(state: WaterIntakeState): WaterIntakeState {
  if (state.logs.length === 0) return state;
  const last = state.logs[state.logs.length - 1];
  return {
    ...state,
    intakeMl: Math.max(0, state.intakeMl - last.amountMl),
    logs: state.logs.slice(0, -1),
  };
}

export function updateWaterGoal(
  state: WaterIntakeState,
  nextGoalMl: number
): WaterIntakeState {
  const clamped = Math.min(
    MAX_WATER_GOAL_ML,
    Math.max(MIN_WATER_GOAL_ML, Math.round(nextGoalMl / 250) * 250)
  );
  return {
    ...state,
    goalMl: clamped,
  };
}

export function calculateHydrationProgress(state: WaterIntakeState): {
  percentage: number;
  remainingMl: number;
  glassesCount: number;
  isGoalReached: boolean;
} {
  const safeGoal = Math.max(MIN_WATER_GOAL_ML, state.goalMl);
  const safeIntake = Math.max(0, state.intakeMl);
  const percentage = Math.min(100, Math.round((safeIntake / safeGoal) * 100));
  const remainingMl = Math.max(0, safeGoal - safeIntake);
  const glassesCount = Math.round((safeIntake / 250) * 10) / 10;
  return {
    percentage,
    remainingMl,
    glassesCount,
    isGoalReached: safeIntake >= safeGoal,
  };
}

export function calculateRoutineProgress(
  routines: MorningRoutineItem[],
  completedMap: RoutineCompletedMap
): {
  completedCount: number;
  totalCount: number;
  percentage: number;
  allDone: boolean;
} {
  const totalCount = routines.length;
  const completedCount = routines.filter((r) => Boolean(completedMap[r.id])).length;
  const percentage = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);
  return {
    completedCount,
    totalCount,
    percentage,
    allDone: totalCount > 0 && completedCount === totalCount,
  };
}

export function createMorningRoutine(
  title: string,
  time: string,
  note: string
): MorningRoutineItem | null {
  const cleanTitle = title.trim();
  if (!cleanTitle) return null;
  const cleanTime = /^\d{2}:\d{2}$/.test(time.trim()) ? time.trim() : '07:15';
  const cleanNote = note.trim() || 'Persönlicher Morgen-Anker für deinen Bio-Rhythmus';
  return {
    id: `routine-${Date.now()}`,
    title: cleanTitle,
    time: cleanTime,
    note: cleanNote,
  };
}
