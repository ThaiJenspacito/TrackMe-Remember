export type OverviewTabId = 'plan' | 'body' | 'routines' | 'vitals' | 'reflection';

export interface AppVisibilityPrefs {
  // Startseite & Übersicht
  showBioRing: boolean;
  showQuickStatusStrip: boolean;
  showCompactTimeline: boolean;
  showWeeklyTrend: boolean;
  // Werte & Körper
  showWeightControl: boolean;
  showWaterTracker: boolean;
  showFastingTracker: boolean;
  showDailyMood: boolean;
  // Funktionen & Bereiche
  showMorningRoutines: boolean;
  showSportPlanner: boolean;
  showHealthVitals: boolean;
  showBloodwork: boolean;
  showAiAdvisor: boolean;
  showHoverMenus: boolean;
  showPsychoanalysisSpace: boolean;
}

export type VisibilityPrefKey = keyof AppVisibilityPrefs;
export type VisibilityGroupId = 'startseite' | 'werte' | 'funktionen';

export interface VisibilityToggleMeta {
  key: VisibilityPrefKey;
  label: string;
  description: string;
  group: VisibilityGroupId;
}

export const VISIBILITY_GROUPS: readonly { id: VisibilityGroupId; label: string }[] = [
  { id: 'startseite', label: 'Startseite & Übersicht' },
  { id: 'werte', label: 'Werte & Körper' },
  { id: 'funktionen', label: 'Funktionen & Bereiche' },
] as const;

export const DEFAULT_VISIBILITY_PREFS: AppVisibilityPrefs = {
  showBioRing: true,
  showQuickStatusStrip: true,
  showCompactTimeline: true,
  showWeeklyTrend: true,
  showWeightControl: true,
  showWaterTracker: true,
  showFastingTracker: true,
  showDailyMood: true,
  showMorningRoutines: true,
  showSportPlanner: true,
  showHealthVitals: true,
  showBloodwork: true,
  showAiAdvisor: true,
  showHoverMenus: true,
  showPsychoanalysisSpace: true,
};

export const MINIMAL_VISIBILITY_PREFS: AppVisibilityPrefs = {
  showBioRing: true,
  showQuickStatusStrip: false,
  showCompactTimeline: true,
  showWeeklyTrend: true,
  showWeightControl: false,
  showWaterTracker: true,
  showFastingTracker: false,
  showDailyMood: false,
  showMorningRoutines: false,
  showSportPlanner: false,
  showHealthVitals: false,
  showBloodwork: false,
  showAiAdvisor: true,
  showHoverMenus: false,
  showPsychoanalysisSpace: false,
};

export const ALL_HIDDEN_VISIBILITY_PREFS: AppVisibilityPrefs = {
  showBioRing: false,
  showQuickStatusStrip: false,
  showCompactTimeline: false,
  showWeeklyTrend: false,
  showWeightControl: false,
  showWaterTracker: false,
  showFastingTracker: false,
  showDailyMood: false,
  showMorningRoutines: false,
  showSportPlanner: false,
  showHealthVitals: false,
  showBloodwork: false,
  showAiAdvisor: false,
  showHoverMenus: false,
  showPsychoanalysisSpace: false,
};

export const VISIBILITY_TOGGLE_ITEMS: readonly VisibilityToggleMeta[] = [
  {
    key: 'showBioRing',
    label: 'Bio-Tagesziel (3D-Ring)',
    description: 'Fortschrittsring & nächste Einnahme ganz oben auf Heute',
    group: 'startseite',
  },
  {
    key: 'showQuickStatusStrip',
    label: 'Live-Status-Leiste',
    description: 'Kompakte Kacheln für Gewicht, Wasser & Fasten/Befinden',
    group: 'startseite',
  },
  {
    key: 'showCompactTimeline',
    label: 'Tages-Timeline (Vorschau)',
    description: 'Kompakte Zeitachse direkt über dem Einnahmeplan',
    group: 'startseite',
  },
  {
    key: 'showWeeklyTrend',
    label: '7-Tage-Trend & Serie',
    description: 'Wochen-Konsistenz im Plan-Tab & Einnahme-Diagramm',
    group: 'startseite',
  },
  {
    key: 'showWeightControl',
    label: 'Gewichtskontrolle',
    description: 'Gewichtsverlauf, BMI und Zielgewicht-Steuerung',
    group: 'werte',
  },
  {
    key: 'showWaterTracker',
    label: 'Wasser-Tracker',
    description: 'Tages-Trinkmenge, Schnell-Buttons, Tagesziel & Timeline',
    group: 'werte',
  },
  {
    key: 'showFastingTracker',
    label: 'Fasten-Tage',
    description: 'Intervallfasten (16:8, 18:6, 20:4, 24h) & Auswertung',
    group: 'werte',
  },
  {
    key: 'showDailyMood',
    label: 'Tagesbefinden (Smiley)',
    description: 'Abend-Check-in (Gut / Mittel / Schlecht) mit Verlauf',
    group: 'werte',
  },
  {
    key: 'showMorningRoutines',
    label: 'Morgenroutinen',
    description: 'Tageslicht, Kälte, Bewegung & eigene Rituale',
    group: 'funktionen',
  },
  {
    key: 'showSportPlanner',
    label: 'Sport & Training',
    description: 'Trainingseinheiten, Dauer & Hydrations-Bonus',
    group: 'funktionen',
  },
  {
    key: 'showHealthVitals',
    label: 'Vitalwerte (Google & Xiaomi)',
    description: 'Blutdruck, Schlaf, SpO₂ & Ruhepuls inkl. Import',
    group: 'funktionen',
  },
  {
    key: 'showBloodwork',
    label: 'Blutwerte & Foto-Scan',
    description: 'Laborbefund per Kamera auslesen und grafisch auswerten',
    group: 'funktionen',
  },
  {
    key: 'showAiAdvisor',
    label: 'KI-Berater (GPT · Claude · Gemini · Grok)',
    description: 'Dedizierter KI-Chat & Auswertung in den Einstellungen',
    group: 'funktionen',
  },
  {
    key: 'showHoverMenus',
    label: 'Hover-Menüs',
    description: 'Schnellzugriffs-Menüs beim Überfahren von Tabs',
    group: 'funktionen',
  },
  {
    key: 'showPsychoanalysisSpace',
    label: 'Reflexionsraum (Psychoanalyse)',
    description: 'Ruhiger Sprach- & Chatraum für Gehen, Diskret-Modus & Nachlese',
    group: 'funktionen',
  },
] as const;

export function normalizeVisibilityPrefs(raw: unknown): AppVisibilityPrefs {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_VISIBILITY_PREFS };
  }
  const obj = raw as Record<string, unknown>;
  const result: AppVisibilityPrefs = { ...DEFAULT_VISIBILITY_PREFS };
  for (const item of VISIBILITY_TOGGLE_ITEMS) {
    if (typeof obj[item.key] === 'boolean') {
      result[item.key] = obj[item.key] as boolean;
    }
  }
  return result;
}

export function toggleVisibilityGroup(
  prefs: AppVisibilityPrefs,
  group: VisibilityGroupId
): AppVisibilityPrefs {
  const groupItems = VISIBILITY_TOGGLE_ITEMS.filter((item) => item.group === group);
  const allEnabled = groupItems.every((item) => prefs[item.key]);
  const nextValue = !allEnabled;
  const next: AppVisibilityPrefs = { ...prefs };
  for (const item of groupItems) {
    next[item.key] = nextValue;
  }
  return next;
}

export function countEnabledVisibilityModules(prefs: AppVisibilityPrefs): {
  enabled: number;
  total: number;
} {
  let enabled = 0;
  for (const item of VISIBILITY_TOGGLE_ITEMS) {
    if (prefs[item.key]) enabled += 1;
  }
  return { enabled, total: VISIBILITY_TOGGLE_ITEMS.length };
}

export function getVisibleOverviewTabs(prefs: AppVisibilityPrefs): OverviewTabId[] {
  const tabs: OverviewTabId[] = ['plan'];
  if (
    prefs.showWeightControl ||
    prefs.showFastingTracker ||
    prefs.showDailyMood
  ) {
    tabs.push('body');
  }
  if (prefs.showWaterTracker || prefs.showMorningRoutines || prefs.showSportPlanner) {
    tabs.push('routines');
  }
  if (prefs.showHealthVitals || prefs.showBloodwork || prefs.showAiAdvisor) {
    tabs.push('vitals');
  }
  if (prefs.showPsychoanalysisSpace) {
    tabs.push('reflection');
  }
  return tabs;
}

export function resolveActiveOverviewTab(
  current: OverviewTabId,
  prefs: AppVisibilityPrefs
): OverviewTabId {
  const visible = getVisibleOverviewTabs(prefs);
  return visible.includes(current) ? current : visible[0];
}
