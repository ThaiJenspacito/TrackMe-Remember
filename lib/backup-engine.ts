import type {
  ReminderSettings,
  SupplementItem,
  SupplementViewMode,
  TakenTodayMap,
} from '@/types/supplement';
import type { IntakeHistoryMap } from './supplement-engine';
import type {
  MorningRoutineItem,
  RoutineCompletedMap,
  WaterIntakeState,
} from './wellness-engine';
import type { HealthVitalsSnapshot } from './health-import-engine';
import type { SportCompletedMap, SportSessionItem } from './sport-engine';
import type { BloodworkReport } from './bloodwork-engine';
import type { FastingDaysMap, MoodHistoryMap } from './fasting-mood-engine';
import type { WeightTrackerState } from './weight-engine';
import {
  normalizeVisibilityPrefs,
  type AppVisibilityPrefs,
} from './personalization-engine';

export const BACKUP_SCHEMA_VERSION = 1;
export const BACKUP_APP_ID = 'supplement-reminder';

export interface SupplementBackupPayload {
  schemaVersion: number;
  app: string;
  exportedAt: string;
  supplements: SupplementItem[];
  takenToday: TakenTodayMap;
  takenDateKey: string;
  historyMap: IntakeHistoryMap;
  settings: ReminderSettings;
  water: WaterIntakeState;
  routines: MorningRoutineItem[];
  routinesCompletedToday: RoutineCompletedMap;
  sportSessions?: SportSessionItem[];
  sportCompletedToday?: SportCompletedMap;
  healthVitals?: HealthVitalsSnapshot | null;
  bloodwork?: BloodworkReport | null;
  fastingDays?: FastingDaysMap;
  moodHistory?: MoodHistoryMap;
  weightTracker?: WeightTrackerState;
  visibilityPrefs?: AppVisibilityPrefs;
  supplementViewMode?: SupplementViewMode;
}

export interface BackupSummary {
  supplementCount: number;
  routineCount: number;
  waterMl: number;
  exportedAt: string;
}

export type BackupParseResult =
  | { ok: true; payload: SupplementBackupPayload }
  | { ok: false; error: string };

export function createBackupPayload(params: {
  supplements: SupplementItem[];
  takenToday: TakenTodayMap;
  takenDateKey: string;
  historyMap: IntakeHistoryMap;
  settings: ReminderSettings;
  water: WaterIntakeState;
  routines: MorningRoutineItem[];
  routinesCompletedToday: RoutineCompletedMap;
  sportSessions?: SportSessionItem[];
  sportCompletedToday?: SportCompletedMap;
  healthVitals?: HealthVitalsSnapshot | null;
  bloodwork?: BloodworkReport | null;
  fastingDays?: FastingDaysMap;
  moodHistory?: MoodHistoryMap;
  weightTracker?: WeightTrackerState;
  visibilityPrefs?: AppVisibilityPrefs;
  supplementViewMode?: SupplementViewMode;
  now?: Date;
}): SupplementBackupPayload {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    app: BACKUP_APP_ID,
    exportedAt: (params.now ?? new Date()).toISOString(),
    supplements: params.supplements,
    takenToday: params.takenToday,
    takenDateKey: params.takenDateKey,
    historyMap: params.historyMap,
    settings: params.settings,
    water: params.water,
    routines: params.routines,
    routinesCompletedToday: params.routinesCompletedToday,
    sportSessions: params.sportSessions,
    sportCompletedToday: params.sportCompletedToday,
    healthVitals: params.healthVitals ?? null,
    bloodwork: params.bloodwork ?? null,
    fastingDays: params.fastingDays,
    moodHistory: params.moodHistory,
    weightTracker: params.weightTracker,
    visibilityPrefs: params.visibilityPrefs,
    supplementViewMode: params.supplementViewMode,
  };
}

export function formatBackupFilename(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `supplement-reminder-backup-${yyyy}-${mm}-${dd}_${hh}-${min}.json`;
}

export function summarizeBackupPayload(payload: SupplementBackupPayload): BackupSummary {
  return {
    supplementCount: payload.supplements.length,
    routineCount: payload.routines.length,
    waterMl: payload.water.intakeMl,
    exportedAt: payload.exportedAt,
  };
}

export function parseAndValidateBackupPayload(raw: unknown): BackupParseResult {
  let obj: unknown = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw);
    } catch {
      return {
        ok: false,
        error: 'Die Backup-Datei enthält kein gültiges JSON-Format.',
      };
    }
  }

  if (!obj || typeof obj !== 'object') {
    return {
      ok: false,
      error: 'Die Backup-Datei ist leer oder beschädigt.',
    };
  }

  const candidate = obj as Partial<SupplementBackupPayload>;

  if (candidate.app !== BACKUP_APP_ID) {
    return {
      ok: false,
      error: 'Diese Datei ist kein gültiges Supplement-Reminder-Backup.',
    };
  }

  if (candidate.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Nicht unterstützte Backup-Version (${String(candidate.schemaVersion)}).`,
    };
  }

  if (!Array.isArray(candidate.supplements)) {
    return {
      ok: false,
      error: 'Die Supplement-Liste fehlt in dieser Sicherung.',
    };
  }

  if (
    !candidate.water ||
    typeof candidate.water.intakeMl !== 'number' ||
    typeof candidate.water.goalMl !== 'number' ||
    !Array.isArray(candidate.water.logs)
  ) {
    return {
      ok: false,
      error: 'Die Wasseraufnahme-Daten in dieser Sicherung sind unvollständig.',
    };
  }

  if (!Array.isArray(candidate.routines)) {
    return {
      ok: false,
      error: 'Die Morgenroutinen fehlen in dieser Sicherung.',
    };
  }

  if (!candidate.settings || typeof candidate.settings !== 'object') {
    return {
      ok: false,
      error: 'Die Erinnerungseinstellungen fehlen in dieser Sicherung.',
    };
  }

  return {
    ok: true,
    payload: {
      schemaVersion: BACKUP_SCHEMA_VERSION,
      app: BACKUP_APP_ID,
      exportedAt:
        typeof candidate.exportedAt === 'string'
          ? candidate.exportedAt
          : new Date().toISOString(),
      supplements: candidate.supplements,
      takenToday:
        candidate.takenToday && typeof candidate.takenToday === 'object'
          ? candidate.takenToday
          : {},
      takenDateKey:
        typeof candidate.takenDateKey === 'string' ? candidate.takenDateKey : '',
      historyMap:
        candidate.historyMap && typeof candidate.historyMap === 'object'
          ? candidate.historyMap
          : {},
      settings: candidate.settings,
      water: candidate.water,
      routines: candidate.routines,
      routinesCompletedToday:
        candidate.routinesCompletedToday &&
        typeof candidate.routinesCompletedToday === 'object'
          ? candidate.routinesCompletedToday
          : {},
      sportSessions: Array.isArray(candidate.sportSessions)
        ? candidate.sportSessions
        : undefined,
      sportCompletedToday:
        candidate.sportCompletedToday &&
        typeof candidate.sportCompletedToday === 'object'
          ? candidate.sportCompletedToday
          : undefined,
      healthVitals:
        candidate.healthVitals &&
        typeof candidate.healthVitals === 'object' &&
        'bloodPressure' in candidate.healthVitals &&
        'sleep' in candidate.healthVitals &&
        'bloodOxygen' in candidate.healthVitals &&
        'heartRate' in candidate.healthVitals
          ? candidate.healthVitals
          : null,
      bloodwork:
        candidate.bloodwork &&
        typeof candidate.bloodwork === 'object' &&
        Array.isArray(candidate.bloodwork.markers)
          ? candidate.bloodwork
          : null,
      fastingDays:
        candidate.fastingDays && typeof candidate.fastingDays === 'object'
          ? candidate.fastingDays
          : undefined,
      moodHistory:
        candidate.moodHistory && typeof candidate.moodHistory === 'object'
          ? candidate.moodHistory
          : undefined,
      weightTracker:
        candidate.weightTracker &&
        typeof candidate.weightTracker === 'object' &&
        typeof candidate.weightTracker.goalKg === 'number' &&
        candidate.weightTracker.entries &&
        typeof candidate.weightTracker.entries === 'object'
          ? candidate.weightTracker
          : undefined,
      visibilityPrefs:
        candidate.visibilityPrefs && typeof candidate.visibilityPrefs === 'object'
          ? normalizeVisibilityPrefs(candidate.visibilityPrefs)
          : undefined,
      supplementViewMode:
        candidate.supplementViewMode === 'list' ||
        candidate.supplementViewMode === 'cards'
          ? candidate.supplementViewMode
          : undefined,
    },
  };
}
