export type QuickLogCategory = 'symptom' | 'blood_pressure' | 'water' | 'weight';
export type BackdatePresetId = 'now' | 'minus_30m' | 'morning' | 'last_evening';

export interface BackdatePreset {
  id: BackdatePresetId;
  label: string;
}

export const BACKDATE_PRESETS: BackdatePreset[] = [
  { id: 'now', label: 'Jetzt' },
  { id: 'minus_30m', label: 'Vor 30 Min.' },
  { id: 'morning', label: 'Heute Morgen' },
  { id: 'last_evening', label: 'Gestern Abend' },
];

export const SYMPTOM_QUICK_CHIPS = [
  'Fokussiert',
  'Ruhig',
  'Müdigkeit',
  'Kopfschmerz',
  'Verspannung',
  'Magen / Verdauung',
  'Unruhe',
  'Guter Schlaf',
] as const;

export interface SymptomLogEntry {
  id: string;
  recordedAt: string;
  backdateLabel: string;
  intensity: number; // 0-10
  severityLabel: string;
  tags: string[];
  note: string;
}

/**
 * Resolves a backdate quick-preset into an ISO timestamp and readable German label.
 */
export function resolveBackdateTimestamp(
  preset: BackdatePresetId,
  now: Date = new Date()
): { iso: string; displayLabel: string } {
  const target = new Date(now.getTime());

  if (preset === 'minus_30m') {
    target.setMinutes(target.getMinutes() - 30);
    return {
      iso: target.toISOString(),
      displayLabel: `Vor 30 Min. · ${formatTimeHHMM(target)}`,
    };
  }

  if (preset === 'morning') {
    target.setHours(8, 0, 0, 0);
    return {
      iso: target.toISOString(),
      displayLabel: 'Heute Morgen · 08:00',
    };
  }

  if (preset === 'last_evening') {
    target.setDate(target.getDate() - 1);
    target.setHours(21, 0, 0, 0);
    return {
      iso: target.toISOString(),
      displayLabel: 'Gestern Abend · 21:00',
    };
  }

  return {
    iso: target.toISOString(),
    displayLabel: `Jetzt · ${formatTimeHHMM(target)}`,
  };
}

function formatTimeHHMM(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * Non-alarmist semantic classification for subjective symptom/load scale (0-10).
 * Always combines numeric value + text label + reference hint.
 */
export function classifySymptomIntensity(intensity: number): {
  clamped: number;
  label: string;
  referenceRange: string;
  tone: 'calm' | 'mild' | 'moderate' | 'elevated';
} {
  const clamped = Math.max(0, Math.min(10, Math.round(intensity)));
  if (clamped <= 2) {
    return {
      clamped,
      label: 'Ruhig / Beschwerdefrei',
      referenceRange: 'Zielbereich 0–2',
      tone: 'calm',
    };
  }
  if (clamped <= 5) {
    return {
      clamped,
      label: 'Leicht spürbar',
      referenceRange: 'Bereich 3–5 · Beobachten',
      tone: 'mild',
    };
  }
  if (clamped <= 7) {
    return {
      clamped,
      label: 'Moderat belastend',
      referenceRange: 'Bereich 6–7 · Schonung einplanen',
      tone: 'moderate',
    };
  }
  return {
    clamped,
    label: 'Deutlich erhöht',
    referenceRange: 'Bereich 8–10 · Pause & Abklärung prüfen',
    tone: 'elevated',
  };
}

export function createSymptomLogEntry(params: {
  intensity: number;
  tags: string[];
  note?: string;
  backdatePreset: BackdatePresetId;
  now?: Date;
}): SymptomLogEntry {
  const classification = classifySymptomIntensity(params.intensity);
  const ts = resolveBackdateTimestamp(params.backdatePreset, params.now);
  return {
    id: `sym-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    recordedAt: ts.iso,
    backdateLabel: ts.displayLabel,
    intensity: classification.clamped,
    severityLabel: classification.label,
    tags: params.tags.slice(0, 5),
    note: (params.note ?? '').trim().slice(0, 280),
  };
}
