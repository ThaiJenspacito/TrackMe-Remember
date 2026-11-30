export type FastingProtocol = '16:8' | '18:6' | '20:4' | '24h';

export interface FastingDayEntry {
  dateKey: string; // YYYY-MM-DD
  protocol: FastingProtocol;
  hoursTarget: number;
  note?: string;
  recordedAt: string;
}

export type FastingDaysMap = Record<string, FastingDayEntry>;

export type MoodLevel = 'gut' | 'mittel' | 'schlecht';

export interface DailyMoodEntry {
  dateKey: string; // YYYY-MM-DD
  mood: MoodLevel;
  note?: string;
  recordedAt: string;
}

export type MoodHistoryMap = Record<string, DailyMoodEntry>;

export const FASTING_PROTOCOLS: {
  id: FastingProtocol;
  label: string;
  hours: number;
}[] = [
  { id: '16:8', label: '16:8', hours: 16 },
  { id: '18:6', label: '18:6', hours: 18 },
  { id: '20:4', label: '20:4', hours: 20 },
  { id: '24h', label: '24h Tag', hours: 24 },
];

export const MOOD_LABELS: Record<MoodLevel, string> = {
  gut: 'Gut',
  mittel: 'Mittel',
  schlecht: 'Schlecht',
};

export const MOOD_SCORE: Record<MoodLevel, number> = {
  gut: 100,
  mittel: 60,
  schlecht: 25,
};

function toDateKeyLocal(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function createInitialSeedFastingDays(now: Date = new Date()): FastingDaysMap {
  const map: FastingDaysMap = {};
  for (const offset of [4, 2]) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const key = toDateKeyLocal(d);
    map[key] = {
      dateKey: key,
      protocol: '16:8',
      hoursTarget: 16,
      recordedAt: d.toISOString(),
    };
  }
  return map;
}

export function createInitialSeedMoodHistory(now: Date = new Date()): MoodHistoryMap {
  const presets: Array<{ offset: number; mood: MoodLevel; note: string }> = [
    { offset: 5, mood: 'mittel', note: 'Etwas müde am Nachmittag' },
    { offset: 4, mood: 'gut', note: 'Ruhiger Fokus nach 16:8 Fasten' },
    { offset: 3, mood: 'gut', note: 'Guter Schlaf mit Magnesium' },
    { offset: 2, mood: 'gut', note: 'Energie stabil über den Tag' },
    { offset: 1, mood: 'mittel', note: 'Wenig getrunken, abends erholt' },
  ];
  const map: MoodHistoryMap = {};
  for (const p of presets) {
    const d = new Date(now);
    d.setDate(now.getDate() - p.offset);
    const key = toDateKeyLocal(d);
    map[key] = {
      dateKey: key,
      mood: p.mood,
      note: p.note,
      recordedAt: d.toISOString(),
    };
  }
  return map;
}

export function toggleFastingDay(
  map: FastingDaysMap,
  dateKey: string,
  protocol: FastingProtocol,
  now: Date = new Date()
): FastingDaysMap {
  if (map[dateKey]) {
    const next = { ...map };
    delete next[dateKey];
    return next;
  }
  const found = FASTING_PROTOCOLS.find((p) => p.id === protocol) ?? FASTING_PROTOCOLS[0];
  return {
    ...map,
    [dateKey]: {
      dateKey,
      protocol: found.id,
      hoursTarget: found.hours,
      recordedAt: now.toISOString(),
    },
  };
}

export function updateFastingProtocolForDay(
  map: FastingDaysMap,
  dateKey: string,
  protocol: FastingProtocol,
  now: Date = new Date()
): FastingDaysMap {
  const found = FASTING_PROTOCOLS.find((p) => p.id === protocol) ?? FASTING_PROTOCOLS[0];
  return {
    ...map,
    [dateKey]: {
      dateKey,
      protocol: found.id,
      hoursTarget: found.hours,
      recordedAt: map[dateKey]?.recordedAt ?? now.toISOString(),
    },
  };
}

export function setDailyMoodEntry(
  map: MoodHistoryMap,
  dateKey: string,
  mood: MoodLevel,
  note?: string,
  now: Date = new Date()
): MoodHistoryMap {
  return {
    ...map,
    [dateKey]: {
      dateKey,
      mood,
      note: note?.trim() ? note.trim() : undefined,
      recordedAt: now.toISOString(),
    },
  };
}

export interface Last7DayWellnessPoint {
  dateKey: string;
  shortLabel: string;
  isToday: boolean;
  isFasting: boolean;
  fastingProtocol?: FastingProtocol;
  mood?: MoodLevel;
}

const WEEKDAY_SHORT_DE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

export function buildLast7DaysFastingAndMood(
  fastingMap: FastingDaysMap,
  moodMap: MoodHistoryMap,
  now: Date = new Date()
): {
  days: Last7DayWellnessPoint[];
  totalFastingDaysLast7: number;
  totalFastingDaysAll: number;
  moodCounts: Record<MoodLevel, number>;
} {
  const days: Last7DayWellnessPoint[] = [];
  const moodCounts: Record<MoodLevel, number> = {
    gut: 0,
    mittel: 0,
    schlecht: 0,
  };

  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const dateKey = toDateKeyLocal(d);
    const fasting = fastingMap[dateKey];
    const moodEntry = moodMap[dateKey];
    if (moodEntry) {
      moodCounts[moodEntry.mood] += 1;
    }
    days.push({
      dateKey,
      shortLabel: offset === 0 ? 'Heute' : WEEKDAY_SHORT_DE[d.getDay()],
      isToday: offset === 0,
      isFasting: Boolean(fasting),
      fastingProtocol: fasting?.protocol,
      mood: moodEntry?.mood,
    });
  }

  return {
    days,
    totalFastingDaysLast7: days.filter((d) => d.isFasting).length,
    totalFastingDaysAll: Object.keys(fastingMap).length,
    moodCounts,
  };
}
