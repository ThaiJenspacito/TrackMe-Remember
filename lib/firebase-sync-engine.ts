import type { DosageForm, SupplementItem, TimeSlotId } from '@/types/supplement';
import type { SymptomLogEntry } from './quick-health-log-engine';
import type { PsychoanalysisSessionRecord } from './psychoanalysis-engine';
import { countPauseMarkers } from './psychoanalysis-engine';
import type { HealthVitalsSnapshot } from './health-import-engine';

/**
 * Verbatim schema limits synchronized with firebase-blueprint.json and firestore.rules.
 */
export const BLUEPRINT_LIMITS = {
  idMaxLength: 128,
  idPattern: /^[a-zA-Z0-9_\-]+$/,
  dateKeyPattern: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  timePattern: /^([01][0-9]|2[0-3]):[0-5][0-9]$/,
  displayNameMaxLength: 100,
  photoUrlMaxLength: 500,
  supplementNameMaxLength: 120,
  supplementBrandMaxLength: 80,
  supplementDosageMaxLength: 120,
  supplementRationaleMaxLength: 600,
  supplementIngredientsMax: 15,
  dailyTakenIdsMax: 50,
  dailyRoutineIdsMax: 30,
  dailySportIdsMax: 30,
  fastingProtocolMaxLength: 16,
  symptomRecordedAtMaxLength: 40,
  symptomBackdateLabelMaxLength: 60,
  symptomSeverityLabelMaxLength: 40,
  symptomTagsMax: 10,
  symptomNoteMaxLength: 500,
  reflectionClosingNoteMaxLength: 1000,
  reflectionMotifTagsMax: 10,
} as const;

const ALLOWED_FORMS: readonly DosageForm[] = [
  'Kapsel',
  'Tablette',
  'Tropfen',
  'Pulver',
  'Softgel',
];

const ALLOWED_SLOTS: readonly TimeSlotId[] = [
  'morning_fasted',
  'breakfast',
  'lunch',
  'afternoon',
  'dinner',
  'before_sleep',
];

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function sanitizeDocumentId(raw: string, fallback = 'doc'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, BLUEPRINT_LIMITS.idMaxLength);
  if (cleaned.length > 0 && BLUEPRINT_LIMITS.idPattern.test(cleaned)) {
    return cleaned;
  }
  return fallback;
}

export function sanitizeBoundedString(raw: string, maxLength: number, fallback = ''): string {
  const trimmed = String(raw ?? '').trim().slice(0, maxLength);
  return trimmed.length > 0 ? trimmed : fallback;
}

export function sanitizeBoundedStringList(items: readonly string[], maxItems: number): string[] {
  const out: string[] = [];
  for (const item of items) {
    if (out.length >= maxItems) break;
    const cleaned = String(item ?? '').trim().slice(0, 128);
    if (cleaned.length > 0 && !out.includes(cleaned)) {
      out.push(cleaned);
    }
  }
  return out;
}

export interface SanitizedUserAccount {
  uid: string;
  displayName: string;
  photoURL?: string;
}

export function sanitizeUserAccountPayload(params: {
  uid: string;
  displayName?: string | null;
  photoURL?: string | null;
}): SanitizedUserAccount {
  const uid = sanitizeDocumentId(params.uid, 'user');
  const displayName = sanitizeBoundedString(
    params.displayName ?? 'Health Planner Nutzer',
    BLUEPRINT_LIMITS.displayNameMaxLength,
    'Health Planner Nutzer'
  );
  const photoURL = sanitizeBoundedString(
    params.photoURL ?? '',
    BLUEPRINT_LIMITS.photoUrlMaxLength
  );
  return photoURL ? { uid, displayName, photoURL } : { uid, displayName };
}

export interface SanitizedSupplementPayload {
  id: string;
  ownerId: string;
  name: string;
  brand: string;
  dosage: string;
  form: DosageForm;
  recommendedTime: string;
  slot: TimeSlotId;
  ingredients: string[];
  rationale: string;
  reminderEnabled: boolean;
  daysOfWeek?: number[];
}

export function sanitizeSupplementPayload(
  ownerId: string,
  item: SupplementItem
): SanitizedSupplementPayload {
  const safeId = sanitizeDocumentId(item.id, 'supp-item');
  const safeOwnerId = sanitizeDocumentId(ownerId, 'user');
  const form: DosageForm = ALLOWED_FORMS.includes(item.dosageForm) ? item.dosageForm : 'Kapsel';
  const slot: TimeSlotId = ALLOWED_SLOTS.includes(item.timeSlot) ? item.timeSlot : 'breakfast';
  const recommendedTime = BLUEPRINT_LIMITS.timePattern.test(item.recommendedTime)
    ? item.recommendedTime
    : '08:00';
  const ingredientStrings = (item.ingredients ?? []).map((ing) =>
    ing.amount ? `${ing.name}: ${ing.amount}` : ing.name
  );

  const base: SanitizedSupplementPayload = {
    id: safeId,
    ownerId: safeOwnerId,
    name: sanitizeBoundedString(item.name, BLUEPRINT_LIMITS.supplementNameMaxLength, 'Supplement'),
    brand: sanitizeBoundedString(item.brand, BLUEPRINT_LIMITS.supplementBrandMaxLength),
    dosage: sanitizeBoundedString(
      item.dosagePerServing,
      BLUEPRINT_LIMITS.supplementDosageMaxLength
    ),
    form,
    recommendedTime,
    slot,
    ingredients: sanitizeBoundedStringList(
      ingredientStrings,
      BLUEPRINT_LIMITS.supplementIngredientsMax
    ),
    rationale: sanitizeBoundedString(
      item.whyThisTime,
      BLUEPRINT_LIMITS.supplementRationaleMaxLength
    ),
    reminderEnabled: Boolean(item.reminderEnabled),
  };

  if (Array.isArray(item.daysOfWeek) && item.daysOfWeek.length > 0) {
    const validDays = Array.from(
      new Set(
        item.daysOfWeek
          .map((d) => Math.round(Number(d)))
          .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
      )
    ).slice(0, 7);
    if (validDays.length > 0) {
      base.daysOfWeek = validDays;
    }
  }

  return base;
}

export interface SanitizedDailyLogPayload {
  dateKey: string;
  ownerId: string;
  takenCount: number;
  totalCount: number;
  takenIds: string[];
  waterMl: number;
  waterGoalMl: number;
  weightKg?: number;
  fastingProtocol?: string;
  mood?: 'good' | 'neutral' | 'low' | '';
  routinesCompletedIds: string[];
  sportCompletedIds: string[];
}

export function sanitizeDailyLogPayload(params: {
  ownerId: string;
  dateKey: string;
  takenIds: string[];
  totalCount: number;
  waterMl: number;
  waterGoalMl: number;
  weightKg?: number | null;
  fastingProtocol?: string | null;
  mood?: string | null;
  routinesCompletedIds: string[];
  sportCompletedIds: string[];
}): SanitizedDailyLogPayload {
  const safeDateKey = BLUEPRINT_LIMITS.dateKeyPattern.test(params.dateKey)
    ? params.dateKey
    : '2026-01-01';
  const takenIds = sanitizeBoundedStringList(params.takenIds, BLUEPRINT_LIMITS.dailyTakenIdsMax);
  const payload: SanitizedDailyLogPayload = {
    dateKey: safeDateKey,
    ownerId: sanitizeDocumentId(params.ownerId, 'user'),
    takenCount: clampNumber(takenIds.length, 0, 100),
    totalCount: clampNumber(Math.round(params.totalCount), 0, 100),
    takenIds,
    waterMl: clampNumber(Math.round(params.waterMl), 0, 20000),
    waterGoalMl: clampNumber(Math.round(params.waterGoalMl), 500, 10000),
    routinesCompletedIds: sanitizeBoundedStringList(
      params.routinesCompletedIds,
      BLUEPRINT_LIMITS.dailyRoutineIdsMax
    ),
    sportCompletedIds: sanitizeBoundedStringList(
      params.sportCompletedIds,
      BLUEPRINT_LIMITS.dailySportIdsMax
    ),
  };

  if (typeof params.weightKg === 'number' && Number.isFinite(params.weightKg)) {
    payload.weightKg = Number(clampNumber(params.weightKg, 20, 350).toFixed(1));
  }
  if (params.fastingProtocol) {
    payload.fastingProtocol = sanitizeBoundedString(
      params.fastingProtocol,
      BLUEPRINT_LIMITS.fastingProtocolMaxLength
    );
  }
  if (params.mood === 'good' || params.mood === 'neutral' || params.mood === 'low') {
    payload.mood = params.mood;
  }

  return payload;
}

export interface SanitizedSymptomLogPayload {
  id: string;
  ownerId: string;
  recordedAt: string;
  backdateLabel: string;
  intensity: number;
  severityLabel: string;
  tags: string[];
  note: string;
}

export function sanitizeSymptomLogPayload(
  ownerId: string,
  entry: SymptomLogEntry
): SanitizedSymptomLogPayload {
  return {
    id: sanitizeDocumentId(entry.id, 'symptom-log'),
    ownerId: sanitizeDocumentId(ownerId, 'user'),
    recordedAt: sanitizeBoundedString(
      entry.recordedAt,
      BLUEPRINT_LIMITS.symptomRecordedAtMaxLength,
      new Date().toISOString()
    ),
    backdateLabel: sanitizeBoundedString(
      entry.backdateLabel,
      BLUEPRINT_LIMITS.symptomBackdateLabelMaxLength,
      'Jetzt'
    ),
    intensity: clampNumber(Math.round(entry.intensity), 0, 10),
    severityLabel: sanitizeBoundedString(
      entry.severityLabel,
      BLUEPRINT_LIMITS.symptomSeverityLabelMaxLength,
      'Ruhig'
    ),
    tags: sanitizeBoundedStringList(entry.tags ?? [], BLUEPRINT_LIMITS.symptomTagsMax),
    note: sanitizeBoundedString(entry.note ?? '', BLUEPRINT_LIMITS.symptomNoteMaxLength),
  };
}

export interface SanitizedHealthProfilePayload {
  ownerId: string;
  platformStyle: 'ios' | 'android';
  hapticsEnabled: boolean;
  waterGoalMl: number;
  weightGoalKg: number;
  bodyHeightCm: number;
  supplementViewMode: 'cards' | 'list';
  latestSystolic?: number;
  latestDiastolic?: number;
  latestRestingBpm?: number;
  latestSpo2Percent?: number;
  latestSleepMinutes?: number;
}

export function sanitizeHealthProfilePayload(params: {
  ownerId: string;
  platformStyle: 'ios' | 'android';
  hapticsEnabled: boolean;
  waterGoalMl: number;
  weightGoalKg: number;
  bodyHeightCm: number;
  supplementViewMode: 'cards' | 'list';
  healthVitals: HealthVitalsSnapshot | null;
}): SanitizedHealthProfilePayload {
  const base: SanitizedHealthProfilePayload = {
    ownerId: sanitizeDocumentId(params.ownerId, 'user'),
    platformStyle: params.platformStyle === 'ios' ? 'ios' : 'android',
    hapticsEnabled: Boolean(params.hapticsEnabled),
    waterGoalMl: clampNumber(Math.round(params.waterGoalMl), 500, 10000),
    weightGoalKg: Number(clampNumber(params.weightGoalKg, 20, 350).toFixed(1)),
    bodyHeightCm: clampNumber(Math.round(params.bodyHeightCm), 100, 250),
    supplementViewMode: params.supplementViewMode === 'list' ? 'list' : 'cards',
  };

  if (params.healthVitals) {
    base.latestSystolic = clampNumber(
      Math.round(params.healthVitals.bloodPressure.systolic),
      50,
      260
    );
    base.latestDiastolic = clampNumber(
      Math.round(params.healthVitals.bloodPressure.diastolic),
      30,
      160
    );
    base.latestRestingBpm = clampNumber(
      Math.round(params.healthVitals.heartRate.restingBpm),
      30,
      220
    );
    base.latestSpo2Percent = clampNumber(
      Math.round(params.healthVitals.bloodOxygen.spo2Percent),
      50,
      100
    );
    base.latestSleepMinutes = clampNumber(
      Math.round(params.healthVitals.sleep.totalMinutes),
      0,
      1440
    );
  }

  return base;
}

export interface SanitizedReflectionSummaryPayload {
  id: string;
  ownerId: string;
  status: 'active' | 'closed';
  entryCount: number;
  pauseCount: number;
  closingNote: string;
  motifTags: string[];
}

export function sanitizeReflectionSummaryPayload(
  ownerId: string,
  session: PsychoanalysisSessionRecord
): SanitizedReflectionSummaryPayload {
  const allMotifs = session.entries.flatMap((entry) => entry.motifTags ?? []);
  const pauseCount = session.entries.reduce((sum, entry) => sum + countPauseMarkers(entry.text), 0);

  return {
    id: sanitizeDocumentId(session.id, 'reflection-session'),
    ownerId: sanitizeDocumentId(ownerId, 'user'),
    status: session.closedAt ? 'closed' : 'active',
    entryCount: clampNumber(session.entries.length, 0, 500),
    pauseCount: clampNumber(pauseCount, 0, 500),
    closingNote: sanitizeBoundedString(
      session.closingNote ?? '',
      BLUEPRINT_LIMITS.reflectionClosingNoteMaxLength
    ),
    motifTags: sanitizeBoundedStringList(allMotifs, BLUEPRINT_LIMITS.reflectionMotifTagsMax),
  };
}
