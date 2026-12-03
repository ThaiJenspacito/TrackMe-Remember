'use client';

import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bluetooth,
  BluetoothConnected,
  Bot,
  CalendarDays,
  Camera,
  Check,
  Cloud,
  Download,
  Droplets,
  Dumbbell,
  Eye,
  FileUp,
  Flame,
  Frown,
  HeartPulse,
  Meh,
  Minus,
  Moon,
  Pencil,
  Pill,
  Plus,
  RefreshCw,
  Rocket,
  RotateCcw,
  Scale,
  SlidersHorizontal,
  Smartphone,
  Smile,
  Sparkles,
  Sunrise,
  TestTube2,
  Trash2,
  Vibrate,
  Wind,
} from 'lucide-react';
import type {
  ReminderSettings,
  SupplementItem,
  TakenTodayMap,
  TimeSlotId,
} from '@/types/supplement';
import type { WeeklyIntakeStats } from '@/types/supplement-stats';
import {
  ALL_WEEKDAYS,
  TIME_SLOTS,
  WEEKDAY_OPTIONS,
  WORKDAYS_ONLY,
  formatDaysOfWeekDE,
  normalizeDaysOfWeek,
  toggleWeekdayInSchedule,
} from '@/lib/supplement-engine';
import type {
  MorningRoutineItem,
  RoutineCompletedMap,
  WaterIntakeState,
} from '@/lib/wellness-engine';
import {
  MAX_WATER_GOAL_ML,
  MIN_WATER_GOAL_ML,
} from '@/lib/wellness-engine';
import {
  SPORT_CATEGORY_LABELS,
  SPORT_INTENSITY_LABELS,
  calculateHydrationBonusMl,
  deriveSportSupplementNote,
  type SportCategory,
  type SportCompletedMap,
  type SportIntensity,
  type SportSessionItem,
} from '@/lib/sport-engine';
import {
  formatSleepDurationDE,
  getSampleGoogleHealthExportString,
  getSampleXiaomiExportString,
  parseGoogleHealthExport,
  parseXiaomiExport,
  type HealthSource,
  type HealthVitalsSnapshot,
} from '@/lib/health-import-engine';
import {
  getBloodworkStatusCounts,
  type BloodworkReport,
} from '@/lib/bloodwork-engine';
import {
  MOOD_SCORE,
  buildLast7DaysFastingAndMood,
  type FastingDaysMap,
  type MoodHistoryMap,
} from '@/lib/fasting-mood-engine';
import {
  MAX_HEIGHT_CM,
  MAX_WEIGHT_KG,
  MIN_HEIGHT_CM,
  MIN_WEIGHT_KG,
  buildWeightOverviewStats,
  formatWeightKgDE,
  type WeightTrackerState,
} from '@/lib/weight-engine';
import { buildBioAnalyticsReport } from '@/lib/analytics-engine';
import {
  CURRENT_STABLE_RELEASE,
  NEXT_UPCOMING_UPDATE,
  evaluateUpdateCheck,
  formatCheckedTimestampDE,
  type AppUpdateState,
  type UpdateChannel,
  type UpdateCheckResult,
} from '@/lib/update-engine';
import {
  ALL_HIDDEN_VISIBILITY_PREFS,
  DEFAULT_VISIBILITY_PREFS,
  MINIMAL_VISIBILITY_PREFS,
  VISIBILITY_GROUPS,
  VISIBILITY_TOGGLE_ITEMS,
  countEnabledVisibilityModules,
  toggleVisibilityGroup,
  type AppVisibilityPrefs,
  type VisibilityPrefKey,
} from '@/lib/personalization-engine';
import type { BioAdvisorContext } from '@/lib/ai-advisor-engine';
import AiAdvisorPanel from './AiAdvisorPanel';
import HoverActionMenu from './HoverActionMenu';

export type SettingsSubTab = 'advisor' | 'analytics' | 'edit' | 'import' | 'updates';

interface SettingsViewProps {
  initialSubTab?: SettingsSubTab;
  todayKey: string;
  supplements: SupplementItem[];
  takenToday: TakenTodayMap;
  weeklyStats: WeeklyIntakeStats;
  settings: ReminderSettings;
  water: WaterIntakeState;
  routines: MorningRoutineItem[];
  routinesCompletedToday: RoutineCompletedMap;
  sportSessions: SportSessionItem[];
  sportCompletedToday: SportCompletedMap;
  healthVitals: HealthVitalsSnapshot | null;
  bloodwork: BloodworkReport | null;
  fastingDays: FastingDaysMap;
  moodHistory: MoodHistoryMap;
  weightTracker: WeightTrackerState;
  updateState: AppUpdateState;
  visibilityPrefs: AppVisibilityPrefs;
  onToggleVisibilityPref: (key: VisibilityPrefKey) => void;
  onApplyVisibilityPreset: (prefs: AppVisibilityPrefs) => void;
  onUpdateSettings: (patch: Partial<ReminderSettings>) => void;
  onChangeWaterGoal: (nextGoalMl: number) => void;
  onUpdateWeightGoal: (goalKg: number) => void;
  onUpdateBodyHeight: (heightCm: number) => void;
  onUpdateAppState: (patch: Partial<AppUpdateState>) => void;
  onUpdateSupplement: (id: string, patch: Partial<SupplementItem>) => void;
  onDeleteSupplement: (id: string) => void;
  onUpdateRoutine: (id: string, patch: Partial<MorningRoutineItem>) => void;
  onDeleteRoutine: (id: string) => void;
  onUpdateSportSession: (id: string, patch: Partial<SportSessionItem>) => void;
  onDeleteSportSession: (id: string) => void;
  onApplyVitals: (snapshot: HealthVitalsSnapshot | null) => void;
  onOpenBloodworkScan: () => void;
  onClearBloodwork: () => void;
  onOpenBluetoothFitband?: () => void;
  connectedFitbandName?: string | null;
  liveFitbandBpm?: number | null;
  onOpenAppIconBadge?: () => void;
  appIconBadgeEnabled?: boolean;
  appIconBadgeLabel?: string | null;
  onOpenBackupTab: () => void;
  onResetDemo: () => void;
}

const SUB_TABS: { id: SettingsSubTab; label: string }[] = [
  { id: 'advisor', label: 'KI-Chat' },
  { id: 'analytics', label: 'Analyse' },
  { id: 'edit', label: 'Anpassen' },
  { id: 'import', label: 'Import' },
  { id: 'updates', label: 'Updates' },
];

const SPORT_CATEGORIES: SportCategory[] = ['kraft', 'ausdauer', 'hiit', 'mobilitaet'];
const SPORT_INTENSITIES: SportIntensity[] = ['leicht', 'moderat', 'intensiv'];

export default function SettingsView({
  initialSubTab = 'analytics',
  todayKey,
  supplements,
  takenToday,
  weeklyStats,
  settings,
  water,
  routines,
  routinesCompletedToday,
  sportSessions,
  sportCompletedToday,
  healthVitals,
  bloodwork,
  fastingDays,
  moodHistory,
  weightTracker,
  updateState,
  visibilityPrefs,
  onToggleVisibilityPref,
  onApplyVisibilityPreset,
  onUpdateSettings,
  onChangeWaterGoal,
  onUpdateWeightGoal,
  onUpdateBodyHeight,
  onUpdateAppState,
  onUpdateSupplement,
  onDeleteSupplement,
  onUpdateRoutine,
  onDeleteRoutine,
  onUpdateSportSession,
  onDeleteSportSession,
  onApplyVitals,
  onOpenBloodworkScan,
  onClearBloodwork,
  onOpenBluetoothFitband,
  connectedFitbandName = null,
  liveFitbandBpm = null,
  onOpenAppIconBadge,
  appIconBadgeEnabled = true,
  appIconBadgeLabel = null,
  onOpenBackupTab,
  onResetDemo,
}: SettingsViewProps) {
  const [subTab, setSubTab] = useState<SettingsSubTab>(
    initialSubTab === 'advisor' && !visibilityPrefs.showAiAdvisor
      ? 'analytics'
      : initialSubTab
  );
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [lastCheckResult, setLastCheckResult] = useState<UpdateCheckResult | null>(null);

  // Edit panel inline editors
  const [editingSupplementId, setEditingSupplementId] = useState<string | null>(null);
  const [editingRoutineId, setEditingRoutineId] = useState<string | null>(null);
  const [editingSportId, setEditingSportId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Import panel states (Google Health & Xiaomi)
  const [importSource, setImportSource] = useState<HealthSource>('google_health');
  const [importPreview, setImportPreview] = useState<HealthVitalsSnapshot | null>(null);
  const [importFileName, setImportFileName] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const analytics = useMemo(
    () =>
      buildBioAnalyticsReport({
        supplements,
        takenToday,
        weeklyStats,
        water,
        routines,
        routinesCompletedToday,
        sportSessions,
        sportCompletedToday,
        healthVitals,
        bloodwork,
        fastingDays,
        moodHistory,
        weightTracker,
        todayKey,
      }),
    [
      supplements,
      takenToday,
      weeklyStats,
      water,
      routines,
      routinesCompletedToday,
      sportSessions,
      sportCompletedToday,
      healthVitals,
      bloodwork,
      fastingDays,
      moodHistory,
      weightTracker,
      todayKey,
    ]
  );

  const fastingMood7 = useMemo(
    () => buildLast7DaysFastingAndMood(fastingDays, moodHistory),
    [fastingDays, moodHistory]
  );

  const weightStats = useMemo(
    () => buildWeightOverviewStats(weightTracker),
    [weightTracker]
  );

  const bloodCounts = useMemo(
    () => (bloodwork ? getBloodworkStatusCounts(bloodwork) : null),
    [bloodwork]
  );

  const advisorContext = useMemo<BioAdvisorContext>(() => {
    const routinesDone = routines.filter((r) => Boolean(routinesCompletedToday[r.id])).length;
    const todayFast = fastingDays[todayKey];
    const todayMoodEntry = moodHistory[todayKey];

    return {
      todayKey,
      supplements: supplements.map((s) => ({
        name: s.name,
        dosagePerServing: s.dosagePerServing,
        recommendedTime: s.recommendedTime,
        takenToday: Boolean(takenToday[s.id]),
      })),
      weeklyAdherencePercent: weeklyStats.weeklyAveragePercent,
      currentStreakDays: weeklyStats.currentStreakDays,
      weeklyHistory: weeklyStats.days.map((d) => ({
        dateKey: d.dateKey,
        weekdayShort: d.weekdayShort,
        percent: d.percentage,
        takenCount: d.takenCount,
        totalCount: d.totalCount,
      })),
      waterIntakeMl: water.intakeMl,
      waterGoalMl: water.goalMl,
      routinesCompleted: routinesDone,
      routinesTotal: routines.length,
      sportSessions: sportSessions.map((sp) => ({
        title: sp.title,
        time: sp.time,
        durationMin: sp.durationMin,
        intensity: SPORT_INTENSITY_LABELS[sp.intensity],
        completed: Boolean(sportCompletedToday[sp.id]),
      })),
      weight: {
        latestKg: weightStats.latestWeightKg,
        goalKg: weightStats.goalKg,
        delta7DaysKg: weightStats.delta7DaysKg,
        bmi: weightStats.bmi,
        bmiLabel: weightStats.bmiLabel,
      },
      fastingTodayProtocol: todayFast ? todayFast.protocol : null,
      fastingDaysLast7: fastingMood7.totalFastingDaysLast7,
      moodToday: todayMoodEntry ? todayMoodEntry.mood : null,
      moodTodayNote: todayMoodEntry?.note ?? null,
      healthVitals: healthVitals
        ? {
            sourceLabel: healthVitals.sourceLabel,
            bloodPressure: `${healthVitals.bloodPressure.systolic}/${healthVitals.bloodPressure.diastolic} mmHg (${healthVitals.bloodPressure.statusLabel})`,
            sleepMinutes: healthVitals.sleep.totalMinutes,
            sleepQuality: healthVitals.sleep.qualityLabel,
            spo2Percent: healthVitals.bloodOxygen.spo2Percent,
            restingBpm: healthVitals.heartRate.restingBpm,
          }
        : null,
      bloodwork: bloodwork
        ? {
            labName: bloodwork.labName,
            labDate: bloodwork.labDate,
            markers: bloodwork.markers.map((m) => ({
              name: m.name,
              value: m.value,
              unit: m.unit,
              status: m.status,
              referenceRange: m.referenceRange,
            })),
          }
        : null,
    };
  }, [
    todayKey,
    supplements,
    takenToday,
    weeklyStats,
    water,
    routines,
    routinesCompletedToday,
    sportSessions,
    sportCompletedToday,
    weightStats,
    fastingDays,
    fastingMood7,
    moodHistory,
    healthVitals,
    bloodwork,
  ]);

  const showSavedFeedback = (msg: string) => {
    setSaveNotice(msg);
  };

  const runHealthParser = (source: HealthSource, content: string, label: string) => {
    setImportError(null);
    const res =
      source === 'google_health'
        ? parseGoogleHealthExport(content)
        : parseXiaomiExport(content);

    if (!res.ok) {
      setImportPreview(null);
      setImportError(res.error);
      return;
    }
    setImportFileName(label);
    setImportPreview(res.snapshot);
  };

  const handleHealthFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      runHealthParser(importSource, text, file.name);
    } catch {
      setImportError('Die Exportdatei konnte nicht gelesen werden.');
    }
  };

  const handleLoadHealthSample = () => {
    if (importSource === 'google_health') {
      runHealthParser(
        'google_health',
        getSampleGoogleHealthExportString(),
        'google-health-connect-export.json'
      );
    } else {
      runHealthParser(
        'xiaomi',
        getSampleXiaomiExportString(),
        'xiaomi-mi-fitness-export.csv'
      );
    }
  };

  // Biometric gauge percentages
  const bpSysPct = healthVitals
    ? Math.min(100, Math.max(8, Math.round(((healthVitals.bloodPressure.systolic - 80) / 80) * 100)))
    : 0;
  const spo2Pct = healthVitals
    ? Math.min(100, Math.max(8, Math.round(((healthVitals.bloodOxygen.spo2Percent - 88) / 12) * 100)))
    : 0;
  const hrPct = healthVitals
    ? Math.min(100, Math.max(8, Math.round(((healthVitals.heartRate.restingBpm - 40) / 60) * 100)))
    : 0;

  const handleCheckForUpdates = () => {
    setIsCheckingUpdate(true);
    setTimeout(() => {
      const result = evaluateUpdateCheck(updateState);
      setLastCheckResult(result);
      onUpdateAppState({ lastCheckedAt: result.checkedAtIso });
      setIsCheckingUpdate(false);
      showSavedFeedback(result.headline);
    }, 350);
  };

  const handleSelectChannel = (channel: UpdateChannel) => {
    const nextState: AppUpdateState = { ...updateState, channel };
    onUpdateAppState({ channel });
    setLastCheckResult(evaluateUpdateCheck(nextState));
  };

  const handleInstallPreview = () => {
    const nowIso = new Date().toISOString();
    const nextState: AppUpdateState = {
      ...updateState,
      channel: 'vorschau',
      installedVersion: NEXT_UPCOMING_UPDATE.previewVersion,
      lastCheckedAt: nowIso,
    };
    onUpdateAppState({
      channel: 'vorschau',
      installedVersion: NEXT_UPCOMING_UPDATE.previewVersion,
      lastCheckedAt: nowIso,
    });
    setLastCheckResult(evaluateUpdateCheck(nextState));
    showSavedFeedback(`Vorschau-Version ${NEXT_UPCOMING_UPDATE.previewVersion} aktiviert.`);
  };

  const effectiveUpdateStatus = useMemo(
    () => lastCheckResult ?? evaluateUpdateCheck(updateState),
    [lastCheckResult, updateState]
  );

  const visibleSubTabs = useMemo(
    () => SUB_TABS.filter((t) => t.id !== 'advisor' || visibilityPrefs.showAiAdvisor),
    [visibilityPrefs.showAiAdvisor]
  );

  const effectiveSubTab: SettingsSubTab =
    subTab === 'advisor' && !visibilityPrefs.showAiAdvisor ? 'analytics' : subTab;

  const visibilityCount = useMemo(
    () => countEnabledVisibilityModules(visibilityPrefs),
    [visibilityPrefs]
  );

  return (
    <div className="space-y-4 pb-28">
      {/* Header */}
      <header className="px-1">
        <p className="text-xs text-cyan-300/90 font-medium">
          KI-Berater, Personalisierung &amp; Bio-Analyse
        </p>
        <h1 className="font-display text-2xl font-bold tracking-tight text-white mt-0.5 text-balance">
          Einstellungen
        </h1>
        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
          KI-Chat, Diagramme, sichtbare Module personalisieren, Wochentage bearbeiten &amp; Updates.
        </p>
      </header>

      {/* Sub-Navigation Bar with Hover Menus */}
      <div
        role="tablist"
        aria-label="Einstellungsbereiche"
        className={`grid ${visibleSubTabs.length === 5 ? 'grid-cols-5' : 'grid-cols-4'} gap-1 p-1 rounded-2xl bg-[#0D1424]/90 border border-white/[0.1]`}
      >
        {visibleSubTabs.map((tab, index) => {
          const active = effectiveSubTab === tab.id;
          const align =
            index === 0 ? 'left' : index === visibleSubTabs.length - 1 ? 'right' : 'center';

          const menuActions =
            tab.id === 'advisor'
              ? [
                  {
                    id: 'set-m-ai-chat',
                    label: 'KI-Berater Chat öffnen',
                    icon: Bot,
                    accent: 'emerald' as const,
                    onSelect: () => setSubTab('advisor'),
                  },
                  {
                    id: 'set-m-ai-models',
                    label: 'GPT · Claude · Gemini · Grok',
                    icon: Sparkles,
                    accent: 'cyan' as const,
                    onSelect: () => setSubTab('advisor'),
                  },
                ]
              : tab.id === 'analytics'
                ? [
                    {
                      id: 'set-m-bio',
                      label: 'Bio-Balance & 7T-Verlauf',
                      icon: BarChart3,
                      accent: 'emerald' as const,
                      onSelect: () => setSubTab('analytics'),
                    },
                    {
                      id: 'set-m-rec',
                      label: 'Persönliche Empfehlungen',
                      icon: Sparkles,
                      accent: 'cyan' as const,
                      onSelect: () => setSubTab('analytics'),
                    },
                  ]
                : tab.id === 'edit'
                  ? [
                      {
                        id: 'set-m-pers',
                        label: 'Personalisierung (Module)',
                        meta: `${visibilityCount.enabled}/${visibilityCount.total}`,
                        icon: Eye,
                        accent: 'emerald' as const,
                        onSelect: () => setSubTab('edit'),
                      },
                      {
                        id: 'set-m-goals',
                        label: 'Wasser, Gewicht & Haptik',
                        icon: SlidersHorizontal,
                        accent: 'cyan' as const,
                        onSelect: () => setSubTab('edit'),
                      },
                      {
                        id: 'set-m-items',
                        label: 'Supplements & Wochentage',
                        icon: Pencil,
                        accent: 'emerald' as const,
                        onSelect: () => setSubTab('edit'),
                      },
                    ]
                  : tab.id === 'import'
                    ? [
                        {
                          id: 'set-m-blood',
                          label: 'Blutwerte per Foto scannen',
                          icon: TestTube2,
                          accent: 'emerald' as const,
                          onSelect: () => onOpenBloodworkScan(),
                        },
                        {
                          id: 'set-m-health',
                          label: 'Google Health & Xiaomi',
                          icon: Download,
                          accent: 'cyan' as const,
                          onSelect: () => setSubTab('import'),
                        },
                      ]
                    : [
                        {
                          id: 'set-m-upd-check',
                          label: 'Nach Updates suchen',
                          icon: RefreshCw,
                          accent: 'emerald' as const,
                          onSelect: () => {
                            setSubTab('updates');
                            handleCheckForUpdates();
                          },
                        },
                        {
                          id: 'set-m-upd-next',
                          label: `Nächstes Update v${NEXT_UPCOMING_UPDATE.version}`,
                          icon: Rocket,
                          accent: 'cyan' as const,
                          onSelect: () => setSubTab('updates'),
                        },
                      ];

          return (
            <HoverActionMenu
              key={tab.id}
              menuLabel={`${tab.label} Hovermenü`}
              headerTitle={tab.label}
              position="below"
              align={align}
              actions={menuActions}
            >
              <button
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSubTab(tab.id);
                  setSaveNotice(null);
                }}
                className={`w-full min-h-[40px] px-1 rounded-xl ${
                  visibleSubTabs.length === 5 ? 'text-[10px]' : 'text-[11px]'
                } font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            </HoverActionMenu>
          );
        })}
      </div>

      {saveNotice && (
        <div
          role="status"
          className="rounded-2xl bg-emerald-500/12 border border-emerald-400/30 px-3.5 py-2.5 text-xs text-emerald-200 flex items-center justify-between gap-2"
        >
          <span>{saveNotice}</span>
          <button
            type="button"
            onClick={() => setSaveNotice(null)}
            className="text-[11px] font-semibold text-emerald-300 underline shrink-0"
          >
            OK
          </button>
        </div>
      )}

      {/* ================================================================
          SUB-TAB 0: DEDIZIERTES KI-BERATER CHAT-INTERFACE
         ================================================================ */}
      {effectiveSubTab === 'advisor' && (
        <AiAdvisorPanel context={advisorContext} />
      )}

      {/* ================================================================
          SUB-TAB 1: AUSWERTUNGEN, DIAGRAMME & EMPFEHLUNGEN
         ================================================================ */}
      {effectiveSubTab === 'analytics' && (
        <div className="space-y-4">
          {visibilityPrefs.showAiAdvisor && (
            <button
              type="button"
              onClick={() => setSubTab('advisor')}
              className="w-full min-h-[46px] px-4 rounded-2xl bg-gradient-to-r from-emerald-500/15 via-cyan-500/12 to-indigo-500/15 hover:from-emerald-500/22 hover:to-indigo-500/22 border border-emerald-400/25 text-xs font-semibold text-emerald-100 flex items-center justify-between gap-2 transition-colors"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Bot className="h-4 w-4 text-emerald-300 shrink-0" aria-hidden="true" />
                <span className="truncate">KI-Berater Chat (GPT · Claude · Gemini · Grok)</span>
              </span>
              <span className="text-[10px] font-mono text-cyan-300 shrink-0">Öffnen →</span>
            </button>
          )}

          {/* 4-Pillar Bio-Balance Diagram */}
          <section
            aria-label="Tages-Auswertung und Säulen-Diagramm"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-cyan-300">
                  <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tages-Bilanz</span>
                </div>
                <h2 className="font-display text-base font-semibold text-white mt-0.5">
                  Bio-Balance Diagramm
                </h2>
              </div>
              <div className="text-right">
                <p className="font-mono tabular-nums text-xl font-bold text-emerald-300">
                  {analytics.overallScore}%
                </p>
                <p className="text-[10px] text-slate-400">Gesamt-Score</p>
              </div>
            </div>

            <div className="space-y-3">
              {analytics.pillars.map((pillar) => {
                const barClass =
                  pillar.accent === 'emerald'
                    ? 'from-emerald-400 to-cyan-400'
                    : pillar.accent === 'cyan'
                      ? 'from-cyan-400 to-sky-400'
                      : 'from-amber-400 to-emerald-400';

                return (
                  <div key={pillar.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">{pillar.label}</span>
                      <span className="font-mono tabular-nums text-[11px] text-slate-400">
                        {pillar.detail} · <strong className="text-white">{pillar.percentage}%</strong>
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-900/90 overflow-hidden border border-white/[0.06]">
                      <motion.div
                        className={`h-full rounded-full bg-gradient-to-r ${barClass}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${pillar.percentage}%` }}
                        transition={{ type: 'spring', stiffness: 110, damping: 20 }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 7-Day Supplement Adherence Column Chart */}
          {visibilityPrefs.showWeeklyTrend && (
          <section
            aria-label="7-Tage Einnahme-Diagramm"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] text-slate-400">7-Tage-Verlauf</p>
                <h2 className="font-display text-sm font-semibold text-white">
                  Einnahme-Diagramm
                </h2>
              </div>
              <span className="font-mono tabular-nums text-xs font-semibold text-emerald-300">
                Ø {weeklyStats.weeklyAveragePercent}% · {weeklyStats.currentStreakDays} Tage Serie
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
              {weeklyStats.days.map((day) => {
                const heightPct = Math.max(10, day.percentage);
                return (
                  <div
                    key={day.dateKey}
                    className="flex flex-col items-center gap-1.5 h-full justify-end"
                  >
                    <span className="font-mono tabular-nums text-[10px] text-slate-400">
                      {day.percentage}%
                    </span>
                    <div className="w-full flex-1 rounded-xl bg-slate-900/90 border border-white/[0.06] flex items-end overflow-hidden p-0.5">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${heightPct}%` }}
                        transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                        className={`w-full rounded-lg ${
                          day.percentage >= 100
                            ? 'bg-gradient-to-t from-emerald-500 to-cyan-400'
                            : day.percentage > 0
                              ? 'bg-gradient-to-t from-cyan-500/80 to-cyan-300'
                              : 'bg-slate-800'
                        }`}
                      />
                    </div>
                    <span
                      className={`text-[10px] font-medium ${
                        day.isToday ? 'text-cyan-300 font-semibold' : 'text-slate-400'
                      }`}
                    >
                      {day.weekdayShort}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
          )}

          {/* Biometrics Diagram (Google Health / Xiaomi) */}
          {visibilityPrefs.showHealthVitals && (
          <section
            aria-label="Biometrie und Schlaf-Diagramm"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] text-slate-400">
                  {healthVitals ? healthVitals.sourceLabel : 'Google Health & Xiaomi'}
                </p>
                <h2 className="font-display text-sm font-semibold text-white">
                  Vitalwerte- &amp; Schlaf-Diagramm
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSubTab('import')}
                className="min-h-[36px] px-3 rounded-xl bg-cyan-500/14 hover:bg-cyan-500/24 border border-cyan-400/30 text-[11px] font-semibold text-cyan-200 whitespace-nowrap"
              >
                {healthVitals ? 'Aktualisieren' : 'Importieren'}
              </button>
            </div>

            {healthVitals && analytics.sleepBreakdown ? (
              <div className="space-y-3.5">
                {/* Sleep Architecture Stacked Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-slate-200 font-medium">
                      <Moon className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                      Schlafphasen ({formatSleepDurationDE(healthVitals.sleep.totalMinutes)})
                    </span>
                    <span className="text-[11px] text-emerald-300">
                      {healthVitals.sleep.qualityLabel}
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-900 border border-white/[0.08]">
                    <div
                      style={{ width: `${analytics.sleepBreakdown.deepPct}%` }}
                      className="bg-emerald-400 h-full"
                      title={`Tiefschlaf ${analytics.sleepBreakdown.deepPct}%`}
                    />
                    <div
                      style={{ width: `${analytics.sleepBreakdown.remPct}%` }}
                      className="bg-cyan-400 h-full"
                      title={`REM ${analytics.sleepBreakdown.remPct}%`}
                    />
                    <div
                      style={{ width: `${analytics.sleepBreakdown.lightPct}%` }}
                      className="bg-slate-600 h-full"
                      title={`Leichtschlaf ${analytics.sleepBreakdown.lightPct}%`}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-400">
                    <span className="text-emerald-300">
                      Tief {healthVitals.sleep.deepMinutes}m ({analytics.sleepBreakdown.deepPct}%)
                    </span>
                    <span className="text-cyan-300">
                      REM {healthVitals.sleep.remMinutes}m ({analytics.sleepBreakdown.remPct}%)
                    </span>
                    <span>
                      Leicht {analytics.sleepBreakdown.lightMinutes}m
                    </span>
                  </div>
                </div>

                {/* Blood Pressure, SpO2, Pulse Gauges */}
                <div className="grid grid-cols-1 gap-2.5 pt-2 border-t border-white/[0.07]">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 text-slate-300">
                        <Activity className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                        Blutdruck
                      </span>
                      <span className="font-mono tabular-nums text-white font-semibold">
                        {healthVitals.bloodPressure.systolic}/{healthVitals.bloodPressure.diastolic} mmHg{' '}
                        <span className="text-emerald-300 font-normal">
                          · {healthVitals.bloodPressure.statusLabel}
                        </span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        style={{ width: `${bpSysPct}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 text-slate-300">
                        <Wind className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        Sauerstoff im Blut (SpO₂)
                      </span>
                      <span className="font-mono tabular-nums text-white font-semibold">
                        {healthVitals.bloodOxygen.spo2Percent} %{' '}
                        <span className="text-emerald-300 font-normal">
                          · {healthVitals.bloodOxygen.statusLabel}
                        </span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        style={{ width: `${spo2Pct}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 text-slate-300">
                        <HeartPulse className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                        Ruhepuls
                      </span>
                      <span className="font-mono tabular-nums text-white font-semibold">
                        {healthVitals.heartRate.restingBpm} bpm{' '}
                        <span className="text-slate-400 font-normal">
                          (Ø {healthVitals.heartRate.avgBpm} · {healthVitals.heartRate.statusLabel})
                        </span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        style={{ width: `${hrPct}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-400"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#070B14]/70 border border-white/[0.07] p-3.5 space-y-2.5 text-xs text-slate-400 leading-relaxed">
                <p>
                  Noch keine Biometrie-Daten geladen. Importiere einen Export aus{' '}
                  <strong className="text-slate-200">Google Health</strong> oder{' '}
                  <strong className="text-slate-200">Xiaomi Mi Fitness</strong>, um Schlafphasen-, Blutdruck-, SpO₂- und Puls-Diagramme anzuzeigen.
                </p>
              </div>
            )}
          </section>
          )}

          {/* Bloodwork Lab Diagram */}
          {visibilityPrefs.showBloodwork && (
          <section
            aria-label="Blutwerte Auswertung"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <TestTube2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span>{bloodwork ? `${bloodwork.labName} · ${bloodwork.labDate}` : 'Laborbefund per Foto'}</span>
                </p>
                <h2 className="font-display text-sm font-semibold text-white mt-0.5">
                  Blutwerte-Diagramm
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenBloodworkScan}
                className="min-h-[36px] px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-[11px] font-semibold text-emerald-200 flex items-center gap-1.5 whitespace-nowrap"
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{bloodwork ? 'Neu scannen' : 'Foto scannen'}</span>
              </button>
            </div>

            {bloodwork && bloodCounts ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
                  <span className="text-emerald-300">{bloodCounts.optimal} Optimal</span>
                  <span className="text-amber-300">{bloodCounts.niedrig} Niedrig</span>
                  <span className="text-rose-300">{bloodCounts.erhoeht} Erhöht</span>
                </div>

                <div className="space-y-2.5">
                  {bloodwork.markers.map((marker) => {
                    const barWidth =
                      marker.status === 'optimal'
                        ? 82
                        : marker.status === 'niedrig'
                          ? 34
                          : 96;
                    const barColor =
                      marker.status === 'optimal'
                        ? 'from-emerald-400 to-cyan-400'
                        : marker.status === 'niedrig'
                          ? 'from-amber-400 to-amber-300'
                          : 'from-rose-400 to-amber-400';
                    const statusColor =
                      marker.status === 'optimal'
                        ? 'text-emerald-300'
                        : marker.status === 'niedrig'
                          ? 'text-amber-300'
                          : 'text-rose-300';

                    return (
                      <div key={marker.id} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-slate-200 truncate">
                            {marker.name}
                          </span>
                          <span className="font-mono tabular-nums text-white font-semibold shrink-0">
                            {marker.value} {marker.unit}{' '}
                            <span className={`font-normal ${statusColor}`}>
                              · {marker.status === 'optimal' ? 'Optimal' : marker.status === 'niedrig' ? 'Niedrig' : 'Erhöht'}
                            </span>
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                          <div
                            style={{ width: `${barWidth}%` }}
                            className={`h-full rounded-full bg-gradient-to-r ${barColor}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 leading-relaxed">
                Fotografiere deinen Laborbefund (z. B. Vitamin D, Ferritin, Magnesium, B12), um deine Blutwerte automatisch auszulesen und hier grafisch auszuwerten.
              </p>
            )}
          </section>
          )}

          {/* 7-Day Fasting & Mood Diagram */}
          {(visibilityPrefs.showFastingTracker || visibilityPrefs.showDailyMood) && (
          <section
            aria-label="Fasten und Stimmungsverlauf Diagramm"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  <span>7-Tage-Verlauf</span>
                </p>
                <h2 className="font-display text-sm font-semibold text-white mt-0.5">
                  {visibilityPrefs.showFastingTracker && visibilityPrefs.showDailyMood
                    ? 'Fasten & Tagesbefinden'
                    : visibilityPrefs.showFastingTracker
                      ? 'Fasten-Verlauf'
                      : 'Tagesbefinden'}
                </h2>
              </div>
              <span className="font-mono tabular-nums text-[11px] text-amber-300">
                {[
                  visibilityPrefs.showFastingTracker
                    ? `${fastingMood7.totalFastingDaysLast7} Fastentage`
                    : null,
                  visibilityPrefs.showDailyMood
                    ? `${fastingMood7.moodCounts.gut}× Gut`
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1.5 items-end h-24 pt-1">
              {fastingMood7.days.map((d) => {
                const moodHeight = d.mood ? MOOD_SCORE[d.mood] : 12;
                const MoodIcon =
                  d.mood === 'gut'
                    ? Smile
                    : d.mood === 'mittel'
                      ? Meh
                      : d.mood === 'schlecht'
                        ? Frown
                        : null;
                const barTone =
                  d.mood === 'gut'
                    ? 'bg-emerald-400'
                    : d.mood === 'mittel'
                      ? 'bg-amber-400'
                      : d.mood === 'schlecht'
                        ? 'bg-rose-400'
                        : 'bg-slate-800';

                return (
                  <div
                    key={`fm-${d.dateKey}`}
                    className="flex flex-col items-center gap-1 h-full justify-end"
                  >
                    <div className="h-3.5 flex items-center justify-center">
                      {MoodIcon ? (
                        <MoodIcon
                          className={`h-3.5 w-3.5 ${
                            d.mood === 'gut'
                              ? 'text-emerald-300'
                              : d.mood === 'mittel'
                                ? 'text-amber-300'
                                : 'text-rose-300'
                          }`}
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="text-[10px] text-slate-600">–</span>
                      )}
                    </div>
                    <div className="w-full flex-1 rounded-lg bg-slate-900/90 border border-white/[0.06] flex items-end overflow-hidden p-0.5">
                      <div
                        style={{ height: `${moodHeight}%` }}
                        className={`w-full rounded-md ${barTone}`}
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 truncate">
                      {d.isFasting ? `${d.shortLabel}*` : d.shortLabel}
                    </span>
                  </div>
                );
              })}
            </div>
            {visibilityPrefs.showFastingTracker && (
              <p className="text-[10px] text-slate-500">
                * Markierte Tage = erfasster Fastentag
              </p>
            )}
          </section>
          )}

          {/* 7-Day Weight Trend Diagram */}
          {visibilityPrefs.showWeightControl && (
          <section
            aria-label="Gewichtsverlauf Diagramm"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <Scale className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Gewichtskontrolle · BMI {weightStats.bmi !== null ? formatWeightKgDE(weightStats.bmi) : '—'}</span>
                </p>
                <h2 className="font-display text-sm font-semibold text-white mt-0.5">
                  Gewichtsverlauf (7 Tage)
                </h2>
              </div>
              <span className="font-mono tabular-nums text-[11px] text-emerald-300">
                {weightStats.latestWeightKg !== null
                  ? `${formatWeightKgDE(weightStats.latestWeightKg)} / ${formatWeightKgDE(weightStats.goalKg)} kg`
                  : '—'}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1.5 items-end h-24 pt-1">
              {weightStats.days.map((d) => {
                const span = Math.max(0.5, weightStats.maxScaleKg - weightStats.minScaleKg);
                const heightPct =
                  d.weightKg !== null
                    ? Math.min(
                        100,
                        Math.max(16, Math.round(((d.weightKg - weightStats.minScaleKg) / span) * 100))
                      )
                    : 10;

                return (
                  <div
                    key={`set-w-${d.dateKey}`}
                    className="flex flex-col items-center gap-1 h-full justify-end"
                  >
                    <span className="font-mono tabular-nums text-[9px] text-slate-400">
                      {d.weightKg !== null ? formatWeightKgDE(d.weightKg) : '–'}
                    </span>
                    <div className="w-full flex-1 rounded-lg bg-slate-900/90 border border-white/[0.06] flex items-end overflow-hidden p-0.5">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-md ${
                          d.weightKg === null
                            ? 'bg-slate-800'
                            : d.isToday
                              ? 'bg-gradient-to-t from-emerald-500 to-cyan-300'
                              : 'bg-gradient-to-t from-cyan-600/80 to-emerald-400/85'
                        }`}
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 truncate">
                      {d.shortLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
          )}

          {/* Personalized Bio Recommendations */}
          <section
            aria-label="Personalisierte Empfehlungen"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-white">
                Persönliche Empfehlungen
              </h2>
            </div>

            <div className="space-y-2.5">
              {analytics.recommendations.map((rec) => {
                const toneClass =
                  rec.priority === 'hoch'
                    ? 'bg-amber-500/[0.08] border-amber-400/25'
                    : rec.priority === 'mittel'
                      ? 'bg-cyan-500/[0.07] border-cyan-400/20'
                      : 'bg-emerald-500/[0.07] border-emerald-400/20';

                const badgeColor =
                  rec.priority === 'hoch'
                    ? 'text-amber-300'
                    : rec.priority === 'mittel'
                      ? 'text-cyan-300'
                      : 'text-emerald-300';

                return (
                  <article
                    key={rec.id}
                    className={`rounded-2xl border p-3 space-y-1 ${toneClass}`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-medium text-slate-400">{rec.category}</span>
                      <span className={`font-semibold ${badgeColor}`}>
                        {rec.priority === 'hoch'
                          ? 'Fokus'
                          : rec.priority === 'mittel'
                            ? 'Hinweis'
                            : 'Optimal'}
                      </span>
                    </div>
                    <h3 className="text-xs font-semibold text-white leading-snug">
                      {rec.title}
                    </h3>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {rec.detail}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ================================================================
          SUB-TAB 2: PERSONALISIERUNG & ALLES BEARBEITEN
         ================================================================ */}
      {effectiveSubTab === 'edit' && (
        <div className="space-y-4">
          {/* App-Icon & Homescreen Badge Configuration (moved here from Main Page) */}
          {onOpenAppIconBadge && (
            <section
              aria-label="App-Icon und Telefon-Badge Anpassung"
              className="rounded-[24px] bg-[#0D1424]/85 backdrop-blur-xl border border-emerald-400/25 p-4 flex items-center justify-between gap-3 shadow-[0_14px_32px_-16px_rgba(0,0,0,0.75)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="h-10 w-10 rounded-2xl bg-emerald-500/14 border border-emerald-400/30 text-emerald-300 flex items-center justify-center shrink-0">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-300">
                    <span>Telefon-Homescreen · Anpassung</span>
                  </div>
                  <h2 className="font-display text-sm font-semibold text-white truncate">
                    App-Icon &amp; Zähler-Badge
                  </h2>
                  <p className="text-[11px] text-slate-400 truncate">
                    {appIconBadgeEnabled
                      ? `Aktiv · Aktuelle Badge-Anzeige: ${appIconBadgeLabel ?? '0'}`
                      : 'Deaktiviert · Keine Zahl auf dem Telefon-Icon'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenAppIconBadge}
                aria-label="Anzeige auf Telefon-Icon konfigurieren"
                className="min-h-[38px] px-3 rounded-xl bg-emerald-500/16 hover:bg-emerald-500/25 border border-emerald-400/35 text-xs font-semibold text-emerald-100 flex items-center gap-1.5 shrink-0 transition-colors"
              >
                <span>App-Icon</span>
                {appIconBadgeEnabled && appIconBadgeLabel && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-400/25 border border-emerald-300/40 text-[10px] font-mono tabular-nums text-emerald-200 flex items-center justify-center">
                    {appIconBadgeLabel}
                  </span>
                )}
              </button>
            </section>
          )}

          {/* App Personalization — Show / Hide Values & Features */}
          <section
            aria-label="App-Personalisierung Werte und Funktionen"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-emerald-400/25 p-4 space-y-3.5 shadow-[0_18px_38px_-18px_rgba(0,0,0,0.75)]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-300">
                  <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Personalisierung</span>
                </div>
                <h2 className="font-display text-sm font-semibold text-white mt-0.5">
                  Sichtbare Werte &amp; Funktionen
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                  Blende Module ein oder aus – deine gespeicherten Daten bleiben dabei jederzeit erhalten.
                </p>
              </div>
              <span className="font-mono tabular-nums text-[11px] text-emerald-300 bg-emerald-500/12 border border-emerald-400/25 px-2 py-1 rounded-xl shrink-0">
                {visibilityCount.enabled}/{visibilityCount.total}
              </span>
            </div>

            {/* Quick Presets */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onApplyVisibilityPreset({ ...DEFAULT_VISIBILITY_PREFS });
                  showSavedFeedback(`Alle ${VISIBILITY_TOGGLE_ITEMS.length} Kategorien eingeblendet.`);
                }}
                className="min-h-[38px] px-2 rounded-xl bg-emerald-500/14 hover:bg-emerald-500/22 border border-emerald-400/30 text-[11px] font-semibold text-emerald-200 transition-colors whitespace-nowrap"
              >
                Alles anzeigen
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyVisibilityPreset({ ...MINIMAL_VISIBILITY_PREFS });
                  showSavedFeedback('Minimal-Ansicht (Fokus) aktiviert.');
                }}
                className="min-h-[38px] px-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-[11px] font-semibold text-slate-200 transition-colors whitespace-nowrap"
              >
                Minimal (Fokus)
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyVisibilityPreset({ ...ALL_HIDDEN_VISIBILITY_PREFS });
                  showSavedFeedback('Alle Zusatz-Kategorien ausgeblendet (nur Einnahmeplan).');
                }}
                className="min-h-[38px] px-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-[11px] font-semibold text-slate-300 transition-colors whitespace-nowrap"
              >
                Alle ausblenden
              </button>
            </div>

            {/* Grouped Full-Row Toggles */}
            {VISIBILITY_GROUPS.map((group) => {
              const items = VISIBILITY_TOGGLE_ITEMS.filter((item) => item.group === group.id);
              const allGroupEnabled = items.every((item) => visibilityPrefs[item.key]);
              return (
                <div key={group.id} className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between gap-2 px-1">
                    <p className="text-[11px] font-semibold text-slate-300">
                      {group.label}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onApplyVisibilityPreset(
                          toggleVisibilityGroup(visibilityPrefs, group.id)
                        )
                      }
                      className="min-h-[28px] px-2 rounded-lg text-[10px] font-semibold text-cyan-300 hover:bg-cyan-500/12 transition-colors whitespace-nowrap"
                    >
                      {allGroupEnabled ? 'Gruppe ausblenden' : 'Gruppe einblenden'}
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {items.map((item) => {
                      const enabled = visibilityPrefs[item.key];
                      return (
                        <button
                          key={item.key}
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          aria-label={`${item.label} ${enabled ? 'ausblenden' : 'anzeigen'}`}
                          onClick={() => onToggleVisibilityPref(item.key)}
                          className={`w-full min-h-[56px] rounded-xl border px-3 py-2.5 flex items-center justify-between gap-3 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                            enabled
                              ? 'bg-[#070B14]/80 border-white/[0.1] hover:border-emerald-400/35'
                              : 'bg-[#070B14]/40 border-white/[0.05] opacity-75 hover:opacity-100'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-xs font-semibold leading-snug truncate ${
                                  enabled ? 'text-slate-100' : 'text-slate-400'
                                }`}
                              >
                                {item.label}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-400 leading-snug mt-0.5">
                              {item.description}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`text-[10px] font-medium ${
                                enabled ? 'text-emerald-300' : 'text-slate-500'
                              }`}
                            >
                              {enabled ? 'Ein' : 'Aus'}
                            </span>
                            <span
                              aria-hidden="true"
                              className={`relative flex items-center h-7 w-12 rounded-full p-1 transition-colors ${
                                enabled ? 'bg-emerald-500' : 'bg-slate-700'
                              }`}
                            >
                              <span
                                className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                                  enabled ? 'translate-x-5' : 'translate-x-0'
                                }`}
                              />
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>

          {/* Global Goals & Preferences */}
          <section
            aria-label="Ziele und Geräteeinstellungen"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-4"
          >
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-white">
                Ziele &amp; Steuerung
              </h2>
            </div>

            {/* Water Daily Goal Stepper */}
            {visibilityPrefs.showWaterTracker && (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                  <Droplets className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                  <span>Wasser-Tagesziel</span>
                </p>
                <p className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                  Basis {water.goalMl.toLocaleString('de-DE')} ml · mit Sport{' '}
                  {analytics.effectiveWaterGoalMl.toLocaleString('de-DE')} ml
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onChangeWaterGoal(water.goalMl - 250);
                    showSavedFeedback('Wasser-Tagesziel angepasst.');
                  }}
                  disabled={water.goalMl <= MIN_WATER_GOAL_ML}
                  aria-label="Wasser-Tagesziel um 250 Milliliter verringern"
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.07] hover:bg-white/[0.14] disabled:opacity-40 text-white flex items-center justify-center"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChangeWaterGoal(water.goalMl + 250);
                    showSavedFeedback('Wasser-Tagesziel angepasst.');
                  }}
                  disabled={water.goalMl >= MAX_WATER_GOAL_ML}
                  aria-label="Wasser-Tagesziel um 250 Milliliter erhöhen"
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.07] hover:bg-white/[0.14] disabled:opacity-40 text-white flex items-center justify-center"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            )}

            {/* Weight Goal & Body Height Steppers */}
            {visibilityPrefs.showWeightControl && (
            <div className="pt-3 border-t border-white/[0.07] space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                    <Scale className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span>Zielgewicht</span>
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                    Ziel {formatWeightKgDE(weightTracker.goalKg)} kg · Größe {weightTracker.heightCm} cm
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateWeightGoal(weightTracker.goalKg - 0.5);
                      showSavedFeedback('Zielgewicht angepasst.');
                    }}
                    disabled={weightTracker.goalKg <= MIN_WEIGHT_KG}
                    aria-label="Zielgewicht in Einstellungen verringern"
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.07] hover:bg-white/[0.14] disabled:opacity-40 text-white flex items-center justify-center"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateWeightGoal(weightTracker.goalKg + 0.5);
                      showSavedFeedback('Zielgewicht angepasst.');
                    }}
                    disabled={weightTracker.goalKg >= MAX_WEIGHT_KG}
                    aria-label="Zielgewicht in Einstellungen erhöhen"
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.07] hover:bg-white/[0.14] disabled:opacity-40 text-white flex items-center justify-center"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-slate-300">Körpergröße (für BMI)</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateBodyHeight(weightTracker.heightCm - 1);
                      showSavedFeedback('Körpergröße aktualisiert.');
                    }}
                    disabled={weightTracker.heightCm <= MIN_HEIGHT_CM}
                    aria-label="Körpergröße um 1 Zentimeter verringern"
                    className="min-h-[36px] min-w-[36px] rounded-xl bg-white/[0.07] hover:bg-white/[0.14] disabled:opacity-40 text-white flex items-center justify-center"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="font-mono tabular-nums text-xs text-white min-w-[46px] text-center">
                    {weightTracker.heightCm} cm
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateBodyHeight(weightTracker.heightCm + 1);
                      showSavedFeedback('Körpergröße aktualisiert.');
                    }}
                    disabled={weightTracker.heightCm >= MAX_HEIGHT_CM}
                    aria-label="Körpergröße um 1 Zentimeter erhöhen"
                    className="min-h-[36px] min-w-[36px] rounded-xl bg-white/[0.07] hover:bg-white/[0.14] disabled:opacity-40 text-white flex items-center justify-center"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
            )}

            {/* Haptics Switch */}
            <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                  <Vibrate className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Haptisches Feedback</span>
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Vibration beim Abhaken auf Mobilgeräten.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.hapticsEnabled}
                aria-label="Haptik in Einstellungen umschalten"
                onClick={() =>
                  onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled })
                }
                className={`relative h-7 w-12 rounded-full transition-colors shrink-0 ${
                  settings.hapticsEnabled ? 'bg-emerald-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    settings.hapticsEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Edit Supplements */}
          <section
            aria-label="Supplements bearbeiten"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-white flex items-center gap-2">
                <Pill className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>Supplements ({supplements.length})</span>
              </h2>
            </div>

            <div className="space-y-2.5">
              {supplements.map((item) => {
                const isEditing = editingSupplementId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-[#070B14]/75 border border-white/[0.08] p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono tabular-nums truncate">
                          {item.recommendedTime} Uhr · {formatDaysOfWeekDE(item.daysOfWeek)} · {item.dosagePerServing}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingSupplementId(isEditing ? null : item.id)
                          }
                          aria-label={`${item.name} bearbeiten`}
                          className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-cyan-300 flex items-center justify-center"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteSupplement(item.id);
                            showSavedFeedback(`„${item.name}“ entfernt.`);
                          }}
                          aria-label={`${item.name} löschen`}
                          className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.04] hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 flex items-center justify-center"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {isEditing && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden pt-2.5 border-t border-white/[0.08] space-y-2.5"
                        >
                          <div>
                            <label
                              htmlFor={`edit-supp-name-${item.id}`}
                              className="block text-[11px] text-slate-400 mb-1"
                            >
                              Name
                            </label>
                            <input
                              id={`edit-supp-name-${item.id}`}
                              type="text"
                              value={item.name}
                              onChange={(e) =>
                                onUpdateSupplement(item.id, { name: e.target.value })
                              }
                              className="w-full min-h-[40px] rounded-xl bg-slate-950 border border-white/[0.12] px-3 text-xs text-white focus:outline-none focus:border-cyan-400"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`edit-supp-dosage-${item.id}`}
                              className="block text-[11px] text-slate-400 mb-1"
                            >
                              Dosierung
                            </label>
                            <input
                              id={`edit-supp-dosage-${item.id}`}
                              type="text"
                              value={item.dosagePerServing}
                              onChange={(e) =>
                                onUpdateSupplement(item.id, {
                                  dosagePerServing: e.target.value,
                                })
                              }
                              className="w-full min-h-[40px] rounded-xl bg-slate-950 border border-white/[0.12] px-3 text-xs text-white focus:outline-none focus:border-cyan-400"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label
                                htmlFor={`edit-supp-time-${item.id}`}
                                className="block text-[11px] text-slate-400 mb-1"
                              >
                                Uhrzeit
                              </label>
                              <input
                                id={`edit-supp-time-${item.id}`}
                                type="time"
                                value={item.recommendedTime}
                                onChange={(e) =>
                                  onUpdateSupplement(item.id, {
                                    recommendedTime: e.target.value,
                                  })
                                }
                                className="w-full min-h-[40px] rounded-xl bg-slate-950 border border-white/[0.12] px-2.5 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor={`edit-supp-slot-${item.id}`}
                                className="block text-[11px] text-slate-400 mb-1"
                              >
                                Zeitfenster
                              </label>
                              <select
                                id={`edit-supp-slot-${item.id}`}
                                value={item.timeSlot}
                                onChange={(e) =>
                                  onUpdateSupplement(item.id, {
                                    timeSlot: e.target.value as TimeSlotId,
                                  })
                                }
                                className="w-full min-h-[40px] rounded-xl bg-slate-950 border border-white/[0.12] px-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                              >
                                {TIME_SLOTS.map((slot) => (
                                  <option key={slot.id} value={slot.id}>
                                    {slot.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {/* Weekday Schedule Picker (daysOfWeek) */}
                          <div className="space-y-1.5 pt-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] text-slate-300 font-medium flex items-center gap-1">
                                <CalendarDays className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                                <span>Einnahme-Wochentage</span>
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateSupplement(item.id, {
                                      daysOfWeek: [...ALL_WEEKDAYS],
                                    })
                                  }
                                  className="px-2 py-0.5 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-[10px] text-slate-300"
                                >
                                  Täglich
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateSupplement(item.id, {
                                      daysOfWeek: [...WORKDAYS_ONLY],
                                    })
                                  }
                                  className="px-2 py-0.5 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-[10px] text-slate-300"
                                >
                                  Mo–Fr
                                </button>
                              </div>
                            </div>

                            <div
                              role="group"
                              aria-label={`Wochentage für ${item.name}`}
                              className="grid grid-cols-7 gap-1"
                            >
                              {WEEKDAY_OPTIONS.map((day) => {
                                const activeDays = normalizeDaysOfWeek(item.daysOfWeek);
                                const isSelected = activeDays.includes(day.id);
                                return (
                                  <button
                                    key={`${item.id}-day-${day.id}`}
                                    type="button"
                                    aria-pressed={isSelected}
                                    aria-label={`${day.label} für ${item.name}`}
                                    onClick={() =>
                                      onUpdateSupplement(item.id, {
                                        daysOfWeek: toggleWeekdayInSchedule(
                                          item.daysOfWeek,
                                          day.id
                                        ),
                                      })
                                    }
                                    className={`min-h-[34px] rounded-lg text-[10px] font-semibold transition-colors ${
                                      isSelected
                                        ? 'bg-emerald-500 text-slate-950 shadow-sm'
                                        : 'bg-slate-950 border border-white/[0.1] text-slate-400 hover:text-white'
                                    }`}
                                  >
                                    {day.short}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingSupplementId(null);
                              showSavedFeedback(`„${item.name}“ gespeichert.`);
                            }}
                            className="w-full min-h-[40px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5"
                          >
                            <Check className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />
                            <span>Fertig</span>
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Edit Morning Routines */}
          {visibilityPrefs.showMorningRoutines && (
          <section
            aria-label="Morgenroutinen bearbeiten"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-3"
          >
            <h2 className="font-display text-sm font-semibold text-white flex items-center gap-2">
              <Sunrise className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>Morgenroutinen ({routines.length})</span>
            </h2>

            <div className="space-y-2.5">
              {routines.map((routine) => {
                const isEditing = editingRoutineId === routine.id;
                return (
                  <div
                    key={routine.id}
                    className="rounded-2xl bg-[#070B14]/75 border border-white/[0.08] p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {routine.title}
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono tabular-nums truncate">
                          {routine.time} Uhr
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingRoutineId(isEditing ? null : routine.id)
                          }
                          aria-label={`${routine.title} bearbeiten`}
                          className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-cyan-300 flex items-center justify-center"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteRoutine(routine.id);
                            showSavedFeedback('Morgenroutine entfernt.');
                          }}
                          aria-label={`${routine.title} löschen`}
                          className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.04] hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 flex items-center justify-center"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {isEditing && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden pt-2.5 border-t border-white/[0.08] space-y-2.5"
                        >
                          <input
                            type="text"
                            aria-label="Titel der Morgenroutine"
                            value={routine.title}
                            onChange={(e) =>
                              onUpdateRoutine(routine.id, { title: e.target.value })
                            }
                            className="w-full min-h-[40px] rounded-xl bg-slate-950 border border-white/[0.12] px-3 text-xs text-white focus:outline-none focus:border-cyan-400"
                          />
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              type="time"
                              aria-label="Uhrzeit der Morgenroutine"
                              value={routine.time}
                              onChange={(e) =>
                                onUpdateRoutine(routine.id, { time: e.target.value })
                              }
                              className="col-span-1 min-h-[40px] rounded-xl bg-slate-950 border border-white/[0.12] px-2 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                            />
                            <input
                              type="text"
                              aria-label="Notiz der Morgenroutine"
                              value={routine.note}
                              onChange={(e) =>
                                onUpdateRoutine(routine.id, { note: e.target.value })
                              }
                              className="col-span-2 min-h-[40px] rounded-xl bg-slate-950 border border-white/[0.12] px-3 text-xs text-white focus:outline-none focus:border-cyan-400"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRoutineId(null);
                              showSavedFeedback('Morgenroutine aktualisiert.');
                            }}
                            className="w-full min-h-[40px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5"
                          >
                            <Check className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />
                            <span>Fertig</span>
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </section>
          )}

          {/* Edit Sport Sessions */}
          {visibilityPrefs.showSportPlanner && (
          <section
            aria-label="Sporteinheiten bearbeiten"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-3"
          >
            <h2 className="font-display text-sm font-semibold text-white flex items-center gap-2">
              <Dumbbell className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              <span>Sport &amp; Training ({sportSessions.length})</span>
            </h2>

            <div className="space-y-2.5">
              {sportSessions.map((session) => {
                const isEditing = editingSportId === session.id;
                return (
                  <div
                    key={session.id}
                    className="rounded-2xl bg-[#070B14]/75 border border-white/[0.08] p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {session.title}
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono tabular-nums truncate">
                          {session.time} Uhr · {session.durationMin} Min. ·{' '}
                          {SPORT_CATEGORY_LABELS[session.category]}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingSportId(isEditing ? null : session.id)
                          }
                          aria-label={`${session.title} bearbeiten`}
                          className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-cyan-300 flex items-center justify-center"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteSportSession(session.id);
                            showSavedFeedback('Sporteinheit entfernt.');
                          }}
                          aria-label={`${session.title} löschen`}
                          className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.04] hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 flex items-center justify-center"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {isEditing && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden pt-2.5 border-t border-white/[0.08] space-y-2.5"
                        >
                          <input
                            type="text"
                            aria-label="Titel der Sporteinheit"
                            value={session.title}
                            onChange={(e) =>
                              onUpdateSportSession(session.id, { title: e.target.value })
                            }
                            className="w-full min-h-[40px] rounded-xl bg-slate-950 border border-white/[0.12] px-3 text-xs text-white focus:outline-none focus:border-cyan-400"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="time"
                              aria-label="Uhrzeit der Sporteinheit"
                              value={session.time}
                              onChange={(e) =>
                                onUpdateSportSession(session.id, { time: e.target.value })
                              }
                              className="min-h-[40px] rounded-xl bg-slate-950 border border-white/[0.12] px-2.5 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                            />
                            <input
                              type="number"
                              min={5}
                              max={240}
                              step={5}
                              aria-label="Dauer in Minuten"
                              value={session.durationMin}
                              onChange={(e) => {
                                const nextMin = Math.max(
                                  5,
                                  Math.min(240, Number(e.target.value) || 30)
                                );
                                onUpdateSportSession(session.id, {
                                  durationMin: nextMin,
                                  hydrationBonusMl: calculateHydrationBonusMl(
                                    nextMin,
                                    session.intensity
                                  ),
                                });
                              }}
                              className="min-h-[40px] rounded-xl bg-slate-950 border border-white/[0.12] px-3 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              aria-label="Sport-Kategorie"
                              value={session.category}
                              onChange={(e) => {
                                const nextCat = e.target.value as SportCategory;
                                onUpdateSportSession(session.id, {
                                  category: nextCat,
                                  supplementNote: deriveSportSupplementNote(
                                    nextCat,
                                    session.intensity
                                  ),
                                });
                              }}
                              className="min-h-[40px] rounded-xl bg-slate-950 border border-white/[0.12] px-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                            >
                              {SPORT_CATEGORIES.map((c) => (
                                <option key={c} value={c}>
                                  {SPORT_CATEGORY_LABELS[c]}
                                </option>
                              ))}
                            </select>
                            <select
                              aria-label="Sport-Intensität"
                              value={session.intensity}
                              onChange={(e) => {
                                const nextInt = e.target.value as SportIntensity;
                                onUpdateSportSession(session.id, {
                                  intensity: nextInt,
                                  hydrationBonusMl: calculateHydrationBonusMl(
                                    session.durationMin,
                                    nextInt
                                  ),
                                  supplementNote: deriveSportSupplementNote(
                                    session.category,
                                    nextInt
                                  ),
                                });
                              }}
                              className="min-h-[40px] rounded-xl bg-slate-950 border border-white/[0.12] px-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                            >
                              {SPORT_INTENSITIES.map((lvl) => (
                                <option key={lvl} value={lvl}>
                                  {SPORT_INTENSITY_LABELS[lvl]}
                                </option>
                              ))}
                            </select>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSportId(null);
                              showSavedFeedback('Sporteinheit aktualisiert.');
                            }}
                            className="w-full min-h-[40px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5"
                          >
                            <Check className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />
                            <span>Fertig</span>
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </section>
          )}

          {/* Safe Demo Reset */}
          <section
            aria-label="Zurücksetzen"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-sm font-semibold text-white">
                  Standard-Plan wiederherstellen
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Setzt Demo-Supplements, Routinen, Sport und Wasser auf Ausgangswerte zurück.
                </p>
              </div>
            </div>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full min-h-[42px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-slate-200 flex items-center justify-center gap-2"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Auf Demo-Standard zurücksetzen</span>
              </button>
            ) : (
              <div className="rounded-2xl bg-amber-500/12 border border-amber-400/30 p-3 space-y-2.5">
                <p className="text-xs text-amber-200">
                  Wirklich alle heutigen Anpassungen auf den Demo-Standard zurücksetzen?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[40px] rounded-xl bg-white/[0.08] text-xs font-medium text-slate-200"
                  >
                    Abbrechen
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemo();
                      setConfirmReset(false);
                      showSavedFeedback('Demo-Standard wiederhergestellt.');
                    }}
                    className="min-h-[40px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold"
                  >
                    Jetzt zurücksetzen
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================================================================
          SUB-TAB 3: GOOGLE HEALTH & XIAOMI IMPORT + CLOUD BACKUP LINK
         ================================================================ */}
      {effectiveSubTab === 'import' && (
        <div className="space-y-4">
          {!visibilityPrefs.showBloodwork && !visibilityPrefs.showHealthVitals && (
            <section
              aria-label="Import-Kategorien ausgeblendet"
              className="rounded-[24px] bg-[#0D1424]/75 border border-white/[0.1] p-5 text-center space-y-3"
            >
              <p className="text-sm font-semibold text-white">
                Blutwerte &amp; Vitalwerte sind aktuell ausgeblendet
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Aktiviere „Vitalwerte“ oder „Blutwerte &amp; Foto-Scan“ unter Anpassen, um wieder Daten zu importieren.
              </p>
              <button
                type="button"
                onClick={() => setSubTab('edit')}
                className="min-h-[42px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors"
              >
                Personalisierung öffnen
              </button>
            </section>
          )}

          {/* BLOODWORK PHOTO IMPORT CARD */}
          {visibilityPrefs.showBloodwork && (
          <section
            aria-label="Blutwerte per Foto importieren"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-3.5"
          >
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-300">
                <TestTube2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>KI-Foto-Scan für Laborbefunde</span>
              </div>
              <h2 className="font-display text-base font-semibold text-white mt-0.5">
                Blutwerte per Foto importieren
              </h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Fotografiere deinen Laborbefund genauso wie deine Supplements – Vitamin D, Ferritin, Magnesium, B12 und Entzündungswerte werden automatisch erkannt.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenBloodworkScan}
              className="w-full min-h-[48px] px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-[0_10px_24px_-8px_rgba(16,185,129,0.7)]"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>Laborbefund fotografieren / hochladen</span>
            </button>

            {bloodwork && (
              <div className="rounded-2xl bg-[#070B14]/70 border border-white/[0.08] p-3 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-200 truncate">
                    {bloodwork.labName} ({bloodwork.markers.length} Werte)
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono tabular-nums truncate">
                    Datum: {bloodwork.labDate}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClearBloodwork();
                    showSavedFeedback('Importierter Blutwerte-Befund entfernt.');
                  }}
                  className="min-h-[36px] px-2.5 rounded-xl bg-white/[0.06] hover:bg-rose-500/20 text-[11px] text-slate-300 hover:text-rose-200 shrink-0"
                >
                  Löschen
                </button>
              </div>
            )}
          </section>
          )}

          {visibilityPrefs.showHealthVitals && onOpenBluetoothFitband && (
          <section
            aria-label="Bluetooth Fitband Kopplung"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-cyan-400/20 p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-cyan-300">
                  {connectedFitbandName ? (
                    <BluetoothConnected className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  ) : (
                    <Bluetooth className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>Web Bluetooth · BLE Fitbands</span>
                </div>
                <h2 className="font-display text-base font-semibold text-white mt-0.5">
                  Fitband direkt koppeln
                </h2>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Kopple Xiaomi Smart Band, Amazfit, Garmin, Polar, Fitbit oder Whoop direkt per
                  Bluetooth für Live-Puls, HRV und Akkustand.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenBluetoothFitband}
              className={`w-full min-h-[46px] px-4 rounded-2xl font-semibold text-xs flex items-center justify-center gap-2 transition-colors ${
                connectedFitbandName
                  ? 'bg-emerald-500/18 hover:bg-emerald-500/26 border border-emerald-400/35 text-emerald-200'
                  : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
              }`}
            >
              {connectedFitbandName ? (
                <>
                  <BluetoothConnected className="h-4 w-4" aria-hidden="true" />
                  <span>
                    Verbunden: {connectedFitbandName}
                    {liveFitbandBpm ? ` (${liveFitbandBpm} bpm)` : ''}
                  </span>
                </>
              ) : (
                <>
                  <Bluetooth className="h-4 w-4" aria-hidden="true" />
                  <span>Fitband per Bluetooth koppeln</span>
                </>
              )}
            </button>
          </section>
          )}

          {visibilityPrefs.showHealthVitals && (
          <section
            aria-label="Google Health und Xiaomi Import"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-4"
          >
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-cyan-300">
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Biometrie-Import</span>
              </div>
              <h2 className="font-display text-base font-semibold text-white mt-0.5">
                Google Health &amp; Xiaomi
              </h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Importiere Blutdruck, Schlafverhalten, Sauerstoffsättigung (SpO₂) und Ruhepuls als Exportdatei (.json / .csv) für Diagramme und Empfehlungen.
              </p>
            </div>

            {/* Source Selector */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-900/90 border border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  setImportSource('google_health');
                  setImportPreview(null);
                  setImportError(null);
                }}
                aria-pressed={importSource === 'google_health'}
                className={`min-h-[42px] rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  importSource === 'google_health'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Google Health
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportSource('xiaomi');
                  setImportPreview(null);
                  setImportError(null);
                }}
                aria-pressed={importSource === 'xiaomi'}
                className={`min-h-[42px] rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  importSource === 'xiaomi'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Xiaomi Mi Fitness
              </button>
            </div>

            {importError && (
              <div
                role="alert"
                className="rounded-2xl bg-amber-500/12 border border-amber-400/30 p-3 flex items-start gap-2 text-xs text-amber-200"
              >
                <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{importError}</span>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.csv,application/json,text/csv"
              onChange={handleHealthFileChange}
              className="sr-only"
              aria-label="Gesundheits-Exportdatei auswählen"
            />

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[48px] px-4 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-dashed border-white/[0.2] text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors"
              >
                <FileUp className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <span>
                  {importSource === 'google_health'
                    ? 'Google-Health-Export (.json / .csv) wählen'
                    : 'Xiaomi-Export (.csv / .json) wählen'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleLoadHealthSample}
                className="w-full min-h-[44px] px-4 rounded-2xl bg-cyan-500/14 hover:bg-cyan-500/24 border border-cyan-400/30 text-xs font-medium text-cyan-200 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {importSource === 'google_health'
                    ? 'Google Health Beispieldaten laden'
                    : 'Xiaomi Beispieldaten laden'}
                </span>
              </button>
            </div>

            {/* Preview & Confirm */}
            {importPreview && (
              <div className="rounded-2xl bg-[#070B14]/85 border border-emerald-400/30 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-emerald-300">
                    Vorschau ({importPreview.sourceLabel})
                  </span>
                  {importFileName && (
                    <span className="font-mono text-[10px] text-slate-400 truncate max-w-[140px]">
                      {importFileName}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
                  <div className="rounded-xl bg-white/[0.04] p-2.5">
                    <span className="text-[10px] text-slate-400 font-sans">Blutdruck</span>
                    <p className="font-semibold text-white mt-0.5">
                      {importPreview.bloodPressure.systolic}/{importPreview.bloodPressure.diastolic} mmHg
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/[0.04] p-2.5">
                    <span className="text-[10px] text-slate-400 font-sans">Schlaf</span>
                    <p className="font-semibold text-white mt-0.5">
                      {formatSleepDurationDE(importPreview.sleep.totalMinutes)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/[0.04] p-2.5">
                    <span className="text-[10px] text-slate-400 font-sans">Sauerstoff</span>
                    <p className="font-semibold text-white mt-0.5">
                      {importPreview.bloodOxygen.spo2Percent} %
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/[0.04] p-2.5">
                    <span className="text-[10px] text-slate-400 font-sans">Ruhepuls</span>
                    <p className="font-semibold text-white mt-0.5">
                      {importPreview.heartRate.restingBpm} bpm
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onApplyVitals(importPreview);
                    setImportPreview(null);
                    setSubTab('analytics');
                    showSavedFeedback(
                      `${importPreview.sourceLabel}-Daten importiert und in Auswertungen übernommen.`
                    );
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5"
                >
                  <Check className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                  <span>Daten übernehmen &amp; Auswertung öffnen</span>
                </button>
              </div>
            )}

            {/* Current Active Snapshot */}
            {healthVitals && !importPreview && (
              <div className="rounded-2xl bg-[#070B14]/70 border border-white/[0.08] p-3 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-200 truncate">
                    Aktiv: {healthVitals.sourceLabel}
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono tabular-nums truncate">
                    {healthVitals.bloodPressure.systolic}/{healthVitals.bloodPressure.diastolic} mmHg ·{' '}
                    {healthVitals.bloodOxygen.spo2Percent}% · {healthVitals.heartRate.restingBpm} bpm
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onApplyVitals(null);
                    showSavedFeedback('Importierte Vitaldaten entfernt.');
                  }}
                  className="min-h-[36px] px-2.5 rounded-xl bg-white/[0.06] hover:bg-rose-500/20 text-[11px] text-slate-300 hover:text-rose-200 shrink-0"
                >
                  Löschen
                </button>
              </div>
            )}
          </section>
          )}

          {/* Shortcut to Google Drive Backup */}
          <section
            aria-label="Google Drive Datensicherung"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Cloud className="h-4 w-4 text-cyan-400 shrink-0" aria-hidden="true" />
                <span>Google Drive Backup &amp; JSON</span>
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                Sichere alle Daten inkl. Vitalwerte, Gewicht, Sport und Routinen in Google Drive.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenBackupTab}
              className="min-h-[40px] px-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/[0.12] text-xs font-semibold text-cyan-200 shrink-0 whitespace-nowrap"
            >
              Öffnen
            </button>
          </section>
        </div>
      )}

      {/* ================================================================
          SUB-TAB 4: APP-UPDATES & NÄCHSTES UPDATE
         ================================================================ */}
      {subTab === 'updates' && (
        <div className="space-y-4">
          {/* Current Installed Version & Update Check */}
          <section
            aria-label="App-Update Status"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium text-emerald-300 flex items-center gap-1.5">
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>App-Update &amp; Version</span>
                </p>
                <h2 className="font-display text-base font-semibold text-white mt-0.5">
                  Installiert: v{updateState.installedVersion}
                </h2>
                <p className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                  Build {CURRENT_STABLE_RELEASE.buildDate} · Geprüft:{' '}
                  {formatCheckedTimestampDE(updateState.lastCheckedAt)}
                </p>
              </div>
              <span
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-xl border shrink-0 ${
                  effectiveUpdateStatus.status === 'preview_available'
                    ? 'bg-cyan-500/15 border-cyan-400/35 text-cyan-200'
                    : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                }`}
              >
                {effectiveUpdateStatus.status === 'preview_available'
                  ? 'Vorschau bereit'
                  : 'Aktuell'}
              </span>
            </div>

            <div className="rounded-2xl bg-[#070B14]/75 border border-white/[0.08] p-3 space-y-1">
              <p className="text-xs font-semibold text-white">
                {effectiveUpdateStatus.headline}
              </p>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {effectiveUpdateStatus.detail}
              </p>
            </div>

            {/* Channel Selector */}
            <div className="space-y-1.5">
              <p className="text-[11px] text-slate-400">Update-Kanal</p>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-900/90 border border-white/[0.08]">
                <button
                  type="button"
                  aria-pressed={updateState.channel === 'stabil'}
                  onClick={() => handleSelectChannel('stabil')}
                  className={`min-h-[40px] rounded-xl text-xs font-semibold transition-all ${
                    updateState.channel === 'stabil'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Stabil (Standard)
                </button>
                <button
                  type="button"
                  aria-pressed={updateState.channel === 'vorschau'}
                  onClick={() => handleSelectChannel('vorschau')}
                  className={`min-h-[40px] rounded-xl text-xs font-semibold transition-all ${
                    updateState.channel === 'vorschau'
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Vorschau (Beta)
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={isCheckingUpdate}
                onClick={handleCheckForUpdates}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isCheckingUpdate ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {isCheckingUpdate ? 'Suche nach Updates…' : 'Nach Updates suchen'}
                </span>
              </button>

              {effectiveUpdateStatus.canInstallPreview && (
                <button
                  type="button"
                  onClick={handleInstallPreview}
                  className="w-full min-h-[44px] px-4 rounded-2xl bg-cyan-500/18 hover:bg-cyan-500/28 border border-cyan-400/40 text-cyan-100 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Rocket className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                  <span>
                    Vorschau v{NEXT_UPCOMING_UPDATE.previewVersion} jetzt aktivieren
                  </span>
                </button>
              )}
            </div>
          </section>

          {/* Next Upcoming Update Preview Card */}
          <section
            aria-label="Nächstes geplantes Update"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-cyan-400/25 p-4 space-y-3.5"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-cyan-300 flex items-center gap-1.5">
                  <Rocket className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Nächstes Update</span>
                </p>
                <h2 className="font-display text-base font-semibold text-white mt-0.5">
                  Version {NEXT_UPCOMING_UPDATE.version} · {NEXT_UPCOMING_UPDATE.title}
                </h2>
              </div>
              <span className="font-mono tabular-nums text-[11px] text-cyan-200 bg-cyan-500/12 border border-cyan-400/30 px-2.5 py-1 rounded-xl shrink-0 whitespace-nowrap">
                {NEXT_UPCOMING_UPDATE.targetWindow}
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {NEXT_UPCOMING_UPDATE.summary}
            </p>

            <ul className="space-y-2 pt-1">
              {NEXT_UPCOMING_UPDATE.plannedFeatures.map((feat) => (
                <li
                  key={feat}
                  className="rounded-xl bg-[#070B14]/70 border border-white/[0.07] px-3 py-2 text-xs text-slate-200 flex items-start gap-2"
                >
                  <Sparkles
                    className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-100">
                  Release-Benachrichtigung
                </p>
                <p className="text-[11px] text-slate-400">
                  Hinweis anzeigen, sobald v{NEXT_UPCOMING_UPDATE.version} bereitsteht.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={updateState.notifyOnRelease}
                aria-label="Release-Benachrichtigung für nächstes Update umschalten"
                onClick={() =>
                  onUpdateAppState({ notifyOnRelease: !updateState.notifyOnRelease })
                }
                className={`relative h-7 w-12 rounded-full transition-colors shrink-0 ${
                  updateState.notifyOnRelease ? 'bg-emerald-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    updateState.notifyOnRelease ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Current Release Notes */}
          <section
            aria-label="Aktuelle Versionshinweise"
            className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-2.5"
          >
            <h2 className="font-display text-sm font-semibold text-white">
              Neu in Version {CURRENT_STABLE_RELEASE.version}
            </h2>
            <p className="text-[11px] text-slate-400">
              {CURRENT_STABLE_RELEASE.title}
            </p>
            <ul className="space-y-1.5">
              {CURRENT_STABLE_RELEASE.highlights.map((item) => (
                <li
                  key={item}
                  className="text-xs text-slate-300 flex items-start gap-2"
                >
                  <Check
                    className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
