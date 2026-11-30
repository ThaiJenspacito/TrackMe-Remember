export type SportCategory = 'kraft' | 'ausdauer' | 'hiit' | 'mobilitaet';
export type SportIntensity = 'leicht' | 'moderat' | 'intensiv';

export interface SportSessionItem {
  id: string;
  title: string;
  category: SportCategory;
  time: string; // HH:MM
  durationMin: number;
  intensity: SportIntensity;
  hydrationBonusMl: number;
  supplementNote: string;
}

export type SportCompletedMap = Record<string, string>; // sessionId -> ISO timestamp

export const SPORT_CATEGORY_LABELS: Record<SportCategory, string> = {
  kraft: 'Kraft',
  ausdauer: 'Ausdauer',
  hiit: 'HIIT',
  mobilitaet: 'Mobilität',
};

export const SPORT_INTENSITY_LABELS: Record<SportIntensity, string> = {
  leicht: 'Leicht',
  moderat: 'Moderat',
  intensiv: 'Intensiv',
};

export function calculateHydrationBonusMl(
  durationMin: number,
  intensity: SportIntensity
): number {
  const safeMin = Math.max(5, Math.min(240, Math.round(durationMin)));
  const factorPerMin =
    intensity === 'intensiv' ? 12 : intensity === 'moderat' ? 9 : 5;
  const raw = safeMin * factorPerMin;
  return Math.max(100, Math.round(raw / 50) * 50);
}

export function deriveSportSupplementNote(
  category: SportCategory,
  intensity: SportIntensity
): string {
  if (category === 'kraft') {
    return 'Abendliches Magnesium (21:30 Uhr) unterstützt Muskelfunktion & Regeneration; direkt nach dem Training ausreichend Wasser ergänzen.';
  }
  if (category === 'hiit' || intensity === 'intensiv') {
    return 'Hoher Elektrolyt- & Wasserbedarf: Mindestens 1–2 Gläser Wasser nach dem Training einplanen und abends Magnesium einnehmen.';
  }
  if (category === 'ausdauer') {
    return 'Fördert mitochondriale Fitness; Elektrolyte und Wasser nach dem Lauf ergänzen, Eisen-Einnahme zeitlich vom Training trennen.';
  }
  return 'Aktiviert Durchblutung und Beweglichkeit ohne Cortisol-Spitze – ideal kombinierbar mit dem Tagesplan.';
}

export const INITIAL_SPORT_SESSIONS: SportSessionItem[] = [
  {
    id: 'sport-zone2-run',
    title: 'Zone-2-Lauf',
    category: 'ausdauer',
    time: '17:30',
    durationMin: 40,
    intensity: 'moderat',
    hydrationBonusMl: calculateHydrationBonusMl(40, 'moderat'),
    supplementNote: deriveSportSupplementNote('ausdauer', 'moderat'),
  },
  {
    id: 'sport-core-mobility',
    title: 'Core & Mobilität',
    category: 'mobilitaet',
    time: '18:20',
    durationMin: 20,
    intensity: 'leicht',
    hydrationBonusMl: calculateHydrationBonusMl(20, 'leicht'),
    supplementNote: deriveSportSupplementNote('mobilitaet', 'leicht'),
  },
];

export function createSportSession(params: {
  title: string;
  category: SportCategory;
  time: string;
  durationMin: number;
  intensity: SportIntensity;
}): SportSessionItem | null {
  const cleanTitle = params.title.trim();
  if (!cleanTitle) return null;

  const cleanTime = /^\d{2}:\d{2}$/.test(params.time.trim())
    ? params.time.trim()
    : '18:00';
  const durationMin = Math.max(
    5,
    Math.min(240, Math.round(Number(params.durationMin) || 30))
  );
  const hydrationBonusMl = calculateHydrationBonusMl(durationMin, params.intensity);

  return {
    id: `sport-${Date.now()}`,
    title: cleanTitle,
    category: params.category,
    time: cleanTime,
    durationMin,
    intensity: params.intensity,
    hydrationBonusMl,
    supplementNote: deriveSportSupplementNote(params.category, params.intensity),
  };
}

export function calculateSportProgress(
  sessions: SportSessionItem[],
  completedMap: SportCompletedMap
): {
  completedCount: number;
  totalCount: number;
  totalPlannedMinutes: number;
  completedMinutes: number;
  extraHydrationMl: number;
  percentage: number;
  allDone: boolean;
} {
  const totalCount = sessions.length;
  const completedSessions = sessions.filter((s) => Boolean(completedMap[s.id]));
  const completedCount = completedSessions.length;
  const totalPlannedMinutes = sessions.reduce((sum, s) => sum + s.durationMin, 0);
  const completedMinutes = completedSessions.reduce((sum, s) => sum + s.durationMin, 0);
  const extraHydrationMl = sessions.reduce((sum, s) => sum + s.hydrationBonusMl, 0);
  const percentage =
    totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  return {
    completedCount,
    totalCount,
    totalPlannedMinutes,
    completedMinutes,
    extraHydrationMl,
    percentage,
    allDone: totalCount > 0 && completedCount === totalCount,
  };
}
