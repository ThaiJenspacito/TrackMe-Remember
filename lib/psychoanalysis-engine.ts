export type PsychoanalysisMode = 'walk' | 'discrete' | 'review';
export type PauseToleranceMode = '4s' | '8s' | 'unlimited';
export type SessionEntryAuthor = 'user' | 'reflection';
export type SessionEntryModality = 'voice' | 'text' | 'impulse';

export type MotifTag =
  | 'Traum'
  | 'Wiederkehr'
  | 'Affekt'
  | 'Versprecher'
  | 'Beziehung'
  | 'Körper';

export const PSYCHOANALYSIS_MOTIF_TAGS: MotifTag[] = [
  'Traum',
  'Wiederkehr',
  'Affekt',
  'Versprecher',
  'Beziehung',
  'Körper',
];

export const PAUSE_TOLERANCE_OPTIONS: Array<{
  id: PauseToleranceMode;
  label: string;
  hint: string;
  seconds: number | null;
}> = [
  { id: '4s', label: '4 Sek.', hint: 'Kurze Denkpausen', seconds: 4 },
  { id: '8s', label: '8 Sek.', hint: 'Freie Assoziation', seconds: 8 },
  { id: 'unlimited', label: 'Raum halten', hint: 'Kein automatischer Abschluss', seconds: null },
];

export interface PsychoanalysisEntry {
  id: string;
  author: SessionEntryAuthor;
  modality: SessionEntryModality;
  text: string;
  createdAt: string;
  durationSec?: number;
  pauseCount?: number;
  waveformBars?: number[];
  motifTags: MotifTag[];
}

export interface PsychoanalysisSessionRecord {
  id: string;
  startedAt: string;
  closedAt: string | null;
  closingNote: string;
  entries: PsychoanalysisEntry[];
}

/**
 * Formats a deliberate analytical pause marker for verbatim transcription.
 */
export function formatPauseMarker(pauseSeconds: number): string {
  const rounded = Math.max(2, Math.round(pauseSeconds));
  return `[Pause ${rounded}s]`;
}

/**
 * Appends a new spoken segment verbatim without stripping hesitations or slips,
 * inserting a gentle [Pause Xs] marker when silence exceeded 2.5 seconds.
 */
export function appendVerbatimSegment(
  existingText: string,
  nextSegment: string,
  pauseSeconds: number
): { text: string; insertedPause: boolean } {
  const cleanNext = nextSegment.trim();
  if (!cleanNext) {
    return { text: existingText, insertedPause: false };
  }

  const trimmedExisting = existingText.trim();
  if (!trimmedExisting) {
    return { text: cleanNext, insertedPause: false };
  }

  if (pauseSeconds >= 2.5) {
    return {
      text: `${trimmedExisting} ${formatPauseMarker(pauseSeconds)} ${cleanNext}`,
      insertedPause: true,
    };
  }

  return {
    text: `${trimmedExisting} ${cleanNext}`,
    insertedPause: false,
  };
}

/**
 * Counts preserved [Pause Xs] markers inside a verbatim transcript.
 */
export function countPauseMarkers(text: string): number {
  const matches = text.match(/\[Pause \d+s\]/g);
  return matches ? matches.length : 0;
}

/**
 * Produces subtle, deterministic waveform bar heights (20%–92%) for a spoken session entry.
 */
export function buildWaveformBars(text: string, barCount = 18): number[] {
  const safeCount = Math.max(6, Math.min(32, barCount));
  const seed = text.trim() || 'stille';
  const bars: number[] = [];

  for (let i = 0; i < safeCount; i += 1) {
    const ch = seed.charCodeAt(i % seed.length);
    const wave = Math.sin((i + 1) * 0.85 + ch * 0.13);
    const height = Math.round(48 + wave * 30 + ((ch + i * 7) % 16));
    bars.push(Math.max(18, Math.min(92, height)));
  }

  return bars;
}

/**
 * Toggles a post-session motif tag on a single session entry without altering other entries.
 */
export function toggleMotifTagOnEntry(
  entries: PsychoanalysisEntry[],
  entryId: string,
  tag: MotifTag
): PsychoanalysisEntry[] {
  return entries.map((entry) => {
    if (entry.id !== entryId) return entry;
    const exists = entry.motifTags.includes(tag);
    return {
      ...entry,
      motifTags: exists
        ? entry.motifTags.filter((t) => t !== tag)
        : [...entry.motifTags, tag],
    };
  });
}

/**
 * Formats elapsed session seconds into a quiet MM:SS display.
 */
export function formatSessionTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Provides a calm, non-judgmental German reflective impulse when no external LLM key is active.
 */
export function buildFallbackReflectiveImpulse(entries: PsychoanalysisEntry[]): string {
  const userEntries = entries.filter((e) => e.author === 'user');
  const latest = userEntries[userEntries.length - 1];
  if (!latest) {
    return 'Nimm dir so viel Zeit, wie du brauchst. Welcher Gedanke, welches Bild oder welches Körpergefühl steht gerade im Vordergrund?';
  }

  const pauseCount = countPauseMarkers(latest.text);
  const lower = latest.text.toLowerCase();

  if (lower.includes('traum') || lower.includes('geträumt') || lower.includes('schlaf')) {
    return 'In dem Traumbild liegt oft ein eigener Klang. Welches einzelne Detail oder welche Stimmung aus dem Traum wirkt jetzt beim Nachspüren am stärksten nach?';
  }

  if (pauseCount > 0) {
    return 'Gerade rund um die kurze Stille beim Sprechen taucht manchmal etwas Wesentliches auf. Was war in dem Moment der Pause kurz da, bevor das nächste Wort kam?';
  }

  if (userEntries.length >= 3) {
    return 'Wenn du die letzten Gedanken nebeneinander stehen lässt: Gibt es ein Wort, eine Stimmung oder ein Thema, das leise wiederkehrt?';
  }

  return 'Lass diesen Gedanken einen Moment nachklingen. Was fällt dir dazu als Erstes ein, ohne es ordnen oder bewerten zu müssen?';
}

export function createInitialPsychoanalysisSession(): PsychoanalysisSessionRecord {
  return {
    id: `pa-session-${Date.now()}`,
    startedAt: new Date().toISOString(),
    closedAt: null,
    closingNote: '',
    entries: [],
  };
}
