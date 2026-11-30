export type UpdateChannel = 'stabil' | 'vorschau';

export interface AppReleaseInfo {
  version: string;
  buildDate: string;
  title: string;
  highlights: string[];
}

export interface UpcomingUpdateInfo {
  version: string;
  previewVersion: string;
  targetWindow: string;
  title: string;
  summary: string;
  plannedFeatures: string[];
}

export interface UpdateCheckResult {
  status: 'up_to_date' | 'preview_available' | 'preview_installed';
  checkedAtIso: string;
  headline: string;
  detail: string;
  canInstallPreview: boolean;
}

export interface AppUpdateState {
  channel: UpdateChannel;
  installedVersion: string;
  lastCheckedAt: string | null;
  notifyOnRelease: boolean;
}

export const CURRENT_STABLE_RELEASE: AppReleaseInfo = {
  version: '2.4.0',
  buildDate: '30.11.2026',
  title: 'Tab-Übersicht, Gewichtskontrolle & Labor-Scan',
  highlights: [
    'Übersichtliche Tabs mit Schnell-Hovermenüs hinter allen Bereichen',
    'Gewichtskontrolle mit 7-Tage-Trend, Zielgewicht & BMI',
    'Blutwerte per Foto-Scan sowie Fasten- & Tagesende-Check-in',
  ],
};

export const NEXT_UPCOMING_UPDATE: UpcomingUpdateInfo = {
  version: '2.5.0',
  previewVersion: '2.5.0-beta.1',
  targetWindow: 'Dezember 2026',
  title: 'Chrono-Sync & PDF-Gesundheitsbericht',
  summary:
    'Erweiterte 30-Tage-Korrelationen zwischen Blutwerten, Gewicht und Schlaf sowie direkter Export für Arztgespräche.',
  plannedFeatures: [
    '30-Tage-Trendkurven für Blutwerte, Gewicht & Schlafphasen',
    'Export eines strukturierten PDF-Arzt- & Laborberichts',
    'Automatische Fasten-Fenster-Erinnerungen (16:8 / 18:6 / 20:4)',
    'Direkt-Import-Vorlagen für Garmin Connect & Apple Health',
  ],
};

export function createInitialUpdateState(): AppUpdateState {
  return {
    channel: 'stabil',
    installedVersion: CURRENT_STABLE_RELEASE.version,
    lastCheckedAt: null,
    notifyOnRelease: true,
  };
}

export function evaluateUpdateCheck(
  state: AppUpdateState,
  now: Date = new Date()
): UpdateCheckResult {
  const checkedAtIso = now.toISOString();

  if (state.installedVersion === NEXT_UPCOMING_UPDATE.previewVersion) {
    return {
      status: 'preview_installed',
      checkedAtIso,
      headline: `Vorschau ${NEXT_UPCOMING_UPDATE.previewVersion} aktiv`,
      detail: `Du nutzt bereits die Vorabversion des nächsten Updates (${NEXT_UPCOMING_UPDATE.version}).`,
      canInstallPreview: false,
    };
  }

  if (state.channel === 'vorschau') {
    return {
      status: 'preview_available',
      checkedAtIso,
      headline: `Vorschau-Update ${NEXT_UPCOMING_UPDATE.previewVersion} verfügbar`,
      detail: `Das nächste Update „${NEXT_UPCOMING_UPDATE.title}“ steht im Vorschau-Kanal bereit.`,
      canInstallPreview: true,
    };
  }

  return {
    status: 'up_to_date',
    checkedAtIso,
    headline: `Version ${state.installedVersion} ist aktuell`,
    detail: `Nächstes reguläres Update: Version ${NEXT_UPCOMING_UPDATE.version} (${NEXT_UPCOMING_UPDATE.targetWindow}).`,
    canInstallPreview: false,
  };
}

export function formatCheckedTimestampDE(iso: string | null): string {
  if (!iso) return 'Noch nicht geprüft';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Noch nicht geprüft';
  return parsed.toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
  }) + ' Uhr';
}
