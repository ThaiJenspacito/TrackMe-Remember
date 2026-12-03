import type { HoverMenuContextInfo } from '@/components/HoverActionMenu';
import type { SupplementItem } from '@/types/supplement';
import { formatWeightKgDE } from './weight-engine';

export interface MenuHoverContextParams {
  takenCount: number;
  totalSupplementsCount: number;
  dailyPercentage: number;
  nextDueSupplement: SupplementItem | null;
  synergyCount: number;
  resolvedConflictCount: number;
  latestWeightKg: number | null;
  weightGoalKg: number;
  delta7DaysKg: number | null;
  fastingProtocolToday: string | null;
  moodLabelToday: string | null;
  waterIntakeMl: number;
  waterGoalMl: number;
  routinesDoneCount: number;
  routinesTotalCount: number;
  sportDoneCount: number;
  sportTotalCount: number;
  restingBpm: number | null;
  systolic: number | null;
  diastolic: number | null;
  bloodworkMarkersCount: number;
  symptomLogsCount: number;
  psychoEntriesCount: number;
  psychoElapsedLabel: string;
  isPsychoRunning: boolean;
  connectedFitbandName: string | null;
  liveFitbandBpm: number | null;
  firebaseUserDisplay: string | null;
  lastSyncedLabel: string | null;
  remindersEnabledCount: number;
  nextUpdateVersion: string;
}

export interface AllMenuHoverContexts {
  categories: {
    plan: HoverMenuContextInfo;
    body: HoverMenuContextInfo;
    routines: HoverMenuContextInfo;
    vitals: HoverMenuContextInfo;
    reflection: HoverMenuContextInfo;
  };
  quickTiles: {
    weight: HoverMenuContextInfo;
    water: HoverMenuContextInfo;
    fastingMood: HoverMenuContextInfo;
  };
  header: {
    bluetooth: HoverMenuContextInfo;
    settings: HoverMenuContextInfo;
    cloud: HoverMenuContextInfo;
  };
  bottomNav: {
    today: HoverMenuContextInfo;
    schedule: HoverMenuContextInfo;
    reminders: HoverMenuContextInfo;
    settings: HoverMenuContextInfo;
    scan: HoverMenuContextInfo;
  };
}

/**
 * Builds concise, human-readable German hover context summaries for every menu item
 * so the main navigation stays clean while hovering reveals live status and guidance.
 */
export function buildMenuHoverContexts(
  p: MenuHoverContextParams
): AllMenuHoverContexts {
  const openSupplements = Math.max(0, p.totalSupplementsCount - p.takenCount);
  const nextDueDetail = p.nextDueSupplement
    ? `Nächste: ${p.nextDueSupplement.name} (${p.nextDueSupplement.recommendedTime} Uhr)`
    : p.totalSupplementsCount > 0
      ? 'Alle heutigen Präparate eingenommen'
      : 'Noch keine Präparate geplant';

  const weightBadge =
    p.latestWeightKg !== null ? `${formatWeightKgDE(p.latestWeightKg)} kg` : 'Balance';
  const weightDeltaText =
    p.delta7DaysKg !== null
      ? `7T-Trend: ${p.delta7DaysKg > 0 ? '+' : ''}${formatWeightKgDE(p.delta7DaysKg)} kg`
      : `Ziel: ${formatWeightKgDE(p.weightGoalKg)} kg`;

  const waterRemainingMl = Math.max(0, p.waterGoalMl - p.waterIntakeMl);
  const waterBadge = `${p.waterIntakeMl.toLocaleString('de-DE')} ml`;

  const vitalsBadge =
    p.liveFitbandBpm !== null
      ? `${p.liveFitbandBpm} bpm`
      : p.restingBpm !== null
        ? `${p.restingBpm} bpm`
        : 'Bereit';

  const vitalsBpDetail =
    p.systolic !== null && p.diastolic !== null
      ? `Blutdruck ${p.systolic}/${p.diastolic} mmHg · ${p.bloodworkMarkersCount} Laborwerte`
      : `${p.bloodworkMarkersCount} Laborwerte · ${p.symptomLogsCount} Symptom-Logs`;

  const reflectionBadge = p.isPsychoRunning
    ? p.psychoElapsedLabel
    : p.psychoEntriesCount > 0
      ? `${p.psychoEntriesCount} Notizen`
      : 'Ruhig';

  return {
    categories: {
      plan: {
        tone: 'emerald',
        badge: `${p.takenCount}/${p.totalSupplementsCount}`,
        summary:
          openSupplements > 0
            ? `${openSupplements} Einnahme${openSupplements === 1 ? '' : 'n'} heute offen (${p.dailyPercentage}%)`
            : 'Tagesplan vollständig abgeschlossen (100%)',
        detail: `${nextDueDetail} · ${p.synergyCount} Synergien`,
      },
      body: {
        tone: 'amber',
        badge: weightBadge,
        summary: `Fasten: ${p.fastingProtocolToday ?? 'Inaktiv'} · Befinden: ${p.moodLabelToday ?? 'Offen'}`,
        detail: `${weightDeltaText} · Ziel ${formatWeightKgDE(p.weightGoalKg)} kg`,
      },
      routines: {
        tone: 'sky',
        badge: waterBadge,
        summary: `Morgenroutinen ${p.routinesDoneCount}/${p.routinesTotalCount} · Sport ${p.sportDoneCount}/${p.sportTotalCount}`,
        detail:
          waterRemainingMl > 0
            ? `Noch ${waterRemainingMl.toLocaleString('de-DE')} ml bis Tagesziel`
            : 'Trinkziel für heute erreicht',
      },
      vitals: {
        tone: 'rose',
        badge: vitalsBadge,
        summary:
          p.connectedFitbandName !== null
            ? `Live-Fitband: ${p.connectedFitbandName}`
            : p.restingBpm !== null
              ? `Ruhepuls ${p.restingBpm} bpm erfasst`
              : 'Vitalwerte, Symptome & Laborbefunde',
        detail: vitalsBpDetail,
      },
      reflection: {
        tone: 'indigo',
        badge: reflectionBadge,
        summary: p.isPsychoRunning
          ? `Aktive Sitzung läuft (${p.psychoElapsedLabel})`
          : 'Freie Assoziation & geschützter Sprachraum',
        detail: `${p.psychoEntriesCount} Gedanken im Verlauf · Pausen-Toleranz aktiv`,
      },
    },
    quickTiles: {
      weight: {
        tone: 'amber',
        badge: weightBadge,
        summary: `${weightDeltaText}`,
        detail: `Tagesziel: ${formatWeightKgDE(p.weightGoalKg)} kg · 1-Tap Korrektur`,
      },
      water: {
        tone: 'sky',
        badge: waterBadge,
        summary:
          waterRemainingMl > 0
            ? `Noch ${waterRemainingMl.toLocaleString('de-DE')} ml offen`
            : 'Tagesziel erreicht',
        detail: `Ziel ${(p.waterGoalMl / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} L für optimale Resorption`,
      },
      fastingMood: {
        tone: 'amber',
        badge: p.fastingProtocolToday ?? 'Check-in',
        summary: `Fasten: ${p.fastingProtocolToday ?? 'Inaktiv'} · Mood: ${p.moodLabelToday ?? 'Offen'}`,
        detail: 'Autophagie-Fenster & Abend-Befinden schnell erfassen',
      },
    },
    header: {
      bluetooth: {
        tone: 'sky',
        badge: p.liveFitbandBpm !== null ? `${p.liveFitbandBpm} bpm` : 'BLE',
        summary: p.connectedFitbandName
          ? `Verbunden mit ${p.connectedFitbandName}`
          : 'Kein Fitband aktiv gekoppelt',
        detail: 'Echtzeit-Herzfrequenz & HRV via Web Bluetooth koppeln',
      },
      settings: {
        tone: 'emerald',
        badge: `v${p.nextUpdateVersion}`,
        summary: 'KI-Berater, 7-Tage-Diagramme & Modul-Auswahl',
        detail: 'Ansicht personalisieren oder Gesundheitsdaten importieren',
      },
      cloud: {
        tone: 'emerald',
        badge: p.firebaseUserDisplay ? 'Synchron' : 'Lokal',
        summary: p.firebaseUserDisplay
          ? `Angemeldet als ${p.firebaseUserDisplay}`
          : 'Lokaler Modus (Cloud-Sync optional)',
        detail: p.lastSyncedLabel
          ? `Zuletzt synchronisiert: ${p.lastSyncedLabel}`
          : 'Mit Google anmelden für Firestore & Drive Backup',
      },
    },
    bottomNav: {
      today: {
        tone: 'emerald',
        badge: `${p.dailyPercentage}%`,
        summary: `${p.takenCount}/${p.totalSupplementsCount} Supplements · ${waterBadge} Wasser`,
        detail: 'Schnellwechsel zwischen Plan, Körper, Routinen, Vital & Reflexion',
      },
      schedule: {
        tone: 'sky',
        badge: `${p.totalSupplementsCount + p.routinesTotalCount + p.sportTotalCount} Punkte`,
        summary: 'Chronobiologische Tages-Timeline',
        detail: nextDueDetail,
      },
      reminders: {
        tone: 'sky',
        badge: `${p.remindersEnabledCount} aktiv`,
        summary: 'Push-Benachrichtigungen, E-Mail & Haptik',
        detail: 'Ruhezeiten verwalten & Google Drive Backup sichern',
      },
      settings: {
        tone: 'emerald',
        badge: 'Konfig',
        summary: 'KI-Berater, Auswertungen & Personalisierung',
        detail: 'Module ein-/ausblenden, Labor-Import & Updates',
      },
      scan: {
        tone: 'emerald',
        badge: 'KI-Scan',
        summary: 'Dual-Foto Supplement- & Labor-Erkennung',
        detail: 'Etikett oder Blutbild fotografieren zur Zeitplan-Optimierung',
      },
    },
  };
}
