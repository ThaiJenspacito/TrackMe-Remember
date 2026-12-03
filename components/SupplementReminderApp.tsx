'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  BarChart3,
  Bell,
  Bluetooth,
  BluetoothConnected,
  Bot,
  CalendarClock,
  CalendarDays,
  Camera,
  CheckCheck,
  ChevronDown,
  Cloud,
  Droplets,
  Dumbbell,
  Feather,
  Flame,
  Home,
  LayoutGrid,
  List,
  Pill,
  Plus,
  RefreshCw,
  RotateCcw,
  Scale,
  Settings,
  SlidersHorizontal,
  Smile,
  Sunrise,
  TestTube2,
  Undo2,
  Zap,
} from 'lucide-react';
import type {
  AppTab,
  ReminderSettings,
  SupplementItem,
  SupplementViewMode,
  TakenTodayMap,
} from '@/types/supplement';
import {
  DEFAULT_REMINDER_SETTINGS,
  INITIAL_DEMO_SUPPLEMENTS,
  buildWeeklyIntakeStats,
  calculateDailyProgress,
  createInitialSeedHistory,
  filterSupplementsForDate,
  formatDaysOfWeekDE,
  getTodayDateKey,
  groupSupplementsBySlot,
  sortSupplementsChronologically,
  type IntakeHistoryMap,
} from '@/lib/supplement-engine';
import {
  INITIAL_MORNING_ROUTINES,
  INITIAL_WATER_STATE,
  addWaterIntake,
  createMorningRoutine,
  undoLastWaterEntry,
  updateWaterGoal,
  type MorningRoutineItem,
  type RoutineCompletedMap,
  type WaterIntakeState,
} from '@/lib/wellness-engine';
import {
  createBackupPayload,
  type SupplementBackupPayload,
} from '@/lib/backup-engine';
import {
  classifyBloodPressure,
  classifyHeartRate,
  deriveChronobiologyHint,
  type HealthVitalsSnapshot,
} from '@/lib/health-import-engine';
import type { BloodworkReport } from '@/lib/bloodwork-engine';
import {
  MOOD_LABELS,
  createInitialSeedFastingDays,
  createInitialSeedMoodHistory,
  setDailyMoodEntry,
  toggleFastingDay,
  updateFastingProtocolForDay,
  type FastingDaysMap,
  type FastingProtocol,
  type MoodHistoryMap,
  type MoodLevel,
} from '@/lib/fasting-mood-engine';
import {
  buildWeightOverviewStats,
  createInitialWeightState,
  formatWeightKgDE,
  recordWeightForDay,
  updateBodyHeight,
  updateWeightGoal,
  type WeightTrackerState,
} from '@/lib/weight-engine';
import {
  INITIAL_SPORT_SESSIONS,
  createSportSession,
  type SportCategory,
  type SportCompletedMap,
  type SportIntensity,
  type SportSessionItem,
} from '@/lib/sport-engine';
import {
  formatHapticFeedbackMessageDE,
  triggerHapticFeedback,
} from '@/lib/haptics-engine';
import {
  NEXT_UPCOMING_UPDATE,
  createInitialUpdateState,
  type AppUpdateState,
} from '@/lib/update-engine';
import {
  DEFAULT_VISIBILITY_PREFS,
  getVisibleOverviewTabs,
  normalizeVisibilityPrefs,
  resolveActiveOverviewTab,
  type AppVisibilityPrefs,
  type OverviewTabId,
  type VisibilityPrefKey,
} from '@/lib/personalization-engine';
import PhoneViewportShell from './PhoneViewportShell';
import BioProgressRing3D from './BioProgressRing3D';
import HoverActionMenu, { HoverMenuEnabledContext } from './HoverActionMenu';
import IntakeStatsModule from './IntakeStatsModule';
import WaterIntakeCard from './WaterIntakeCard';
import MorningRoutineCard from './MorningRoutineCard';
import SportPlanCard from './SportPlanCard';
import WeightControlCard from './WeightControlCard';
import FastingAndMoodSection from './FastingAndMoodSection';
import HealthVitalsCard from './HealthVitalsCard';
import HealthImportModal from './HealthImportModal';
import BloodworkPhotoImportModal from './BloodworkPhotoImportModal';
import IntakeTimelineStrip from './IntakeTimelineStrip';
import SupplementCard3D from './SupplementCard3D';
import SupplementCompactRow from './SupplementCompactRow';
import TimelineView from './TimelineView';
import RemindersView from './RemindersView';
import SettingsView, { type SettingsSubTab } from './SettingsView';
import DriveBackupSection from './DriveBackupSection';
import {
  computeAppBadgeState,
  syncDynamicDocumentFavicon,
  syncNativeAppIconBadge,
} from '@/lib/app-badge-engine';
import {
  calculateRmssdHrvMs,
  connectFitbandBluetooth,
  formatBluetoothErrorDE,
  mergeFitbandReadingIntoVitals,
  type ActiveFitbandSession,
  type FitbandDeviceInfo,
  type FitbandLiveReading,
  type SavedFitbandSummary,
} from '@/lib/bluetooth-fitband-engine';
import BluetoothFitbandModal from './BluetoothFitbandModal';
import PhoneIconBadgeModal from './PhoneIconBadgeModal';
import DualPhotoUploadModal from './DualPhotoUploadModal';
import PushBannerOverlay from './PushBannerOverlay';
import EmailPreviewModal from './EmailPreviewModal';
import PsychoanalysisVoiceView from './PsychoanalysisVoiceView';
import QuickHealthLogSheet from './QuickHealthLogSheet';
import FirebaseAccountModal from './FirebaseAccountModal';
import { useFirebaseAuth } from './FirebaseProvider';
import {
  deleteSupplementFromCloud,
  ensureUserMasterGate,
  subscribeToUserCloudData,
  upsertDailyLogToCloud,
  upsertHealthProfileToCloud,
  upsertReflectionSummaryToCloud,
  upsertSupplementToCloud,
  upsertSymptomLogToCloud,
} from '@/lib/firebase-cloud-store';
import {
  createInitialPsychoanalysisSession,
  formatSessionTimer,
  type PsychoanalysisSessionRecord,
} from '@/lib/psychoanalysis-engine';
import {
  classifySymptomIntensity,
  resolveBackdateTimestamp,
  type BackdatePresetId,
  type SymptomLogEntry,
} from '@/lib/quick-health-log-engine';

type TodayOverviewTab = OverviewTabId;

const STORAGE_KEYS = {
  supplements: 'supplement-reminder:v1:supplements',
  takenPrefix: 'supplement-reminder:v1:taken:',
  history: 'supplement-reminder:v1:history',
  settings: 'supplement-reminder:v1:settings',
  waterPrefix: 'supplement-reminder:v1:water:',
  waterGoal: 'supplement-reminder:v1:water-goal',
  routines: 'supplement-reminder:v1:routines',
  routinesDonePrefix: 'supplement-reminder:v1:routines-done:',
  sportSessions: 'supplement-reminder:v1:sport-sessions',
  sportDonePrefix: 'supplement-reminder:v1:sport-done:',
  healthVitals: 'supplement-reminder:v1:health-vitals',
  bloodwork: 'supplement-reminder:v1:bloodwork',
  fastingDays: 'supplement-reminder:v1:fasting-days',
  moodHistory: 'supplement-reminder:v1:mood-history',
  weightTracker: 'supplement-reminder:v1:weight-tracker',
  appUpdate: 'supplement-reminder:v1:app-update',
  visibilityPrefs: 'supplement-reminder:v1:visibility-prefs',
  supplementViewMode: 'supplement-reminder:v1:supp-view-mode',
  savedFitband: 'supplement-reminder:v1:saved-fitband',
  psychoSession: 'supplement-reminder:v1:psycho-session',
  symptomLogs: 'supplement-reminder:v1:symptom-logs',
};

export default function SupplementReminderApp() {
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [todayTab, setTodayTab] = useState<TodayOverviewTab>('plan');
  const [supplements, setSupplements] = useState<SupplementItem[]>(INITIAL_DEMO_SUPPLEMENTS);
  const [takenToday, setTakenToday] = useState<TakenTodayMap>({});
  const [historyMap, setHistoryMap] = useState<IntakeHistoryMap>(() =>
    createInitialSeedHistory()
  );
  const [settings, setSettings] = useState<ReminderSettings>(DEFAULT_REMINDER_SETTINGS);
  const [water, setWater] = useState<WaterIntakeState>(INITIAL_WATER_STATE);
  const [routines, setRoutines] = useState<MorningRoutineItem[]>(INITIAL_MORNING_ROUTINES);
  const [routinesCompletedToday, setRoutinesCompletedToday] = useState<RoutineCompletedMap>({});
  const [sportSessions, setSportSessions] = useState<SportSessionItem[]>(INITIAL_SPORT_SESSIONS);
  const [sportCompletedToday, setSportCompletedToday] = useState<SportCompletedMap>({});
  const [healthVitals, setHealthVitals] = useState<HealthVitalsSnapshot | null>(null);
  const [bloodwork, setBloodwork] = useState<BloodworkReport | null>(null);
  const [fastingDays, setFastingDays] = useState<FastingDaysMap>(() =>
    createInitialSeedFastingDays()
  );
  const [moodHistory, setMoodHistory] = useState<MoodHistoryMap>(() =>
    createInitialSeedMoodHistory()
  );
  const [weightTracker, setWeightTracker] = useState<WeightTrackerState>(() =>
    createInitialWeightState()
  );
  const [appUpdateState, setAppUpdateState] = useState<AppUpdateState>(() =>
    createInitialUpdateState()
  );
  const [visibilityPrefs, setVisibilityPrefs] = useState<AppVisibilityPrefs>(
    DEFAULT_VISIBILITY_PREFS
  );
  const [supplementViewMode, setSupplementViewMode] = useState<SupplementViewMode>('cards');
  const [supplementStatusFilter, setSupplementStatusFilter] = useState<'all' | 'open' | 'done'>('all');
  const [showPausedSupplements, setShowPausedSupplements] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const [settingsSubTab, setSettingsSubTab] = useState<SettingsSubTab>('advisor');
  const [scanModalOpen, setScanModalOpen] = useState(false);
  const [bloodworkModalOpen, setBloodworkModalOpen] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [healthImportModalOpen, setHealthImportModalOpen] = useState(false);
  const [appIconBadgeModalOpen, setAppIconBadgeModalOpen] = useState(false);
  const [bluetoothModalOpen, setBluetoothModalOpen] = useState(false);
  const [fitbandStatus, setFitbandStatus] = useState<'idle' | 'connecting' | 'connected'>('idle');
  const [connectedFitband, setConnectedFitband] = useState<FitbandDeviceInfo | null>(null);
  const [liveFitbandReading, setLiveFitbandReading] = useState<FitbandLiveReading | null>(null);
  const [savedFitband, setSavedFitband] = useState<SavedFitbandSummary | null>(null);
  const [fitbandError, setFitbandError] = useState<string | null>(null);
  const fitbandSessionRef = useRef<ActiveFitbandSession | null>(null);
  const fitbandBpmSamplesRef = useRef<number[]>([]);
  const fitbandRrBufferRef = useRef<number[]>([]);
  const [pushBannerVisible, setPushBannerVisible] = useState(false);
  const [pushTarget, setPushTarget] = useState<SupplementItem | null>(null);
  const [reminderFeedback, setReminderFeedback] = useState<string | null>(null);
  const [psychoSession, setPsychoSession] = useState<PsychoanalysisSessionRecord>(() =>
    createInitialPsychoanalysisSession()
  );
  const [psychoElapsedSec, setPsychoElapsedSec] = useState(0);
  const [symptomLogs, setSymptomLogs] = useState<SymptomLogEntry[]>([]);
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [firebaseModalOpen, setFirebaseModalOpen] = useState(false);
  const [cloudSyncingNow, setCloudSyncingNow] = useState(false);
  const [cloudSyncFeedback, setCloudSyncFeedback] = useState<string | null>(null);
  const [undoToast, setUndoToast] = useState<{ message: string; onUndo: () => void } | null>(null);
  const undoTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    user: firebaseUser,
    authReady: firebaseAuthReady,
    setSyncStatus: setFirebaseSyncStatus,
    setLastSyncedAt: setFirebaseLastSyncedAt,
  } = useFirebaseAuth();

  const todayKey = useMemo(() => getTodayDateKey(), []);

  // Hydrate from localStorage on mount without synchronous setState in effect body
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const savedSupplements = window.localStorage.getItem(STORAGE_KEYS.supplements);
        if (savedSupplements) {
          const parsed = JSON.parse(savedSupplements) as SupplementItem[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setSupplements(parsed);
          }
        }

        const savedTaken = window.localStorage.getItem(`${STORAGE_KEYS.takenPrefix}${todayKey}`);
        if (savedTaken) {
          const parsedTaken = JSON.parse(savedTaken) as TakenTodayMap;
          if (parsedTaken && typeof parsedTaken === 'object') {
            setTakenToday(parsedTaken);
          }
        }

        const savedHistory = window.localStorage.getItem(STORAGE_KEYS.history);
        if (savedHistory) {
          const parsedHistory = JSON.parse(savedHistory) as IntakeHistoryMap;
          if (parsedHistory && typeof parsedHistory === 'object') {
            setHistoryMap(parsedHistory);
          }
        }

        const savedSettings = window.localStorage.getItem(STORAGE_KEYS.settings);
        if (savedSettings) {
          const parsedSettings = JSON.parse(savedSettings) as Partial<ReminderSettings>;
          setSettings((prev) => ({ ...prev, ...parsedSettings }));
        }

        const savedWaterGoalRaw = window.localStorage.getItem(STORAGE_KEYS.waterGoal);
        const savedWaterRaw = window.localStorage.getItem(`${STORAGE_KEYS.waterPrefix}${todayKey}`);
        if (savedWaterRaw) {
          const parsedWater = JSON.parse(savedWaterRaw) as WaterIntakeState;
          if (parsedWater && typeof parsedWater.intakeMl === 'number') {
            setWater(parsedWater);
          }
        } else if (savedWaterGoalRaw) {
          const parsedGoal = Number(savedWaterGoalRaw);
          if (Number.isFinite(parsedGoal)) {
            setWater((prev) => updateWaterGoal(prev, parsedGoal));
          }
        }

        const savedRoutinesRaw = window.localStorage.getItem(STORAGE_KEYS.routines);
        if (savedRoutinesRaw) {
          const parsedRoutines = JSON.parse(savedRoutinesRaw) as MorningRoutineItem[];
          if (Array.isArray(parsedRoutines)) {
            setRoutines(parsedRoutines);
          }
        }

        const savedRoutinesDoneRaw = window.localStorage.getItem(
          `${STORAGE_KEYS.routinesDonePrefix}${todayKey}`
        );
        if (savedRoutinesDoneRaw) {
          const parsedDone = JSON.parse(savedRoutinesDoneRaw) as RoutineCompletedMap;
          if (parsedDone && typeof parsedDone === 'object') {
            setRoutinesCompletedToday(parsedDone);
          }
        }

        const savedSportRaw = window.localStorage.getItem(STORAGE_KEYS.sportSessions);
        if (savedSportRaw) {
          const parsedSport = JSON.parse(savedSportRaw) as SportSessionItem[];
          if (Array.isArray(parsedSport)) {
            setSportSessions(parsedSport);
          }
        }

        const savedSportDoneRaw = window.localStorage.getItem(
          `${STORAGE_KEYS.sportDonePrefix}${todayKey}`
        );
        if (savedSportDoneRaw) {
          const parsedSportDone = JSON.parse(savedSportDoneRaw) as SportCompletedMap;
          if (parsedSportDone && typeof parsedSportDone === 'object') {
            setSportCompletedToday(parsedSportDone);
          }
        }

        const savedVitalsRaw = window.localStorage.getItem(STORAGE_KEYS.healthVitals);
        if (savedVitalsRaw) {
          const parsedVitals = JSON.parse(savedVitalsRaw) as HealthVitalsSnapshot;
          if (
            parsedVitals &&
            typeof parsedVitals === 'object' &&
            parsedVitals.bloodPressure &&
            parsedVitals.sleep &&
            parsedVitals.bloodOxygen &&
            parsedVitals.heartRate
          ) {
            setHealthVitals(parsedVitals);
          }
        }

        const savedBloodworkRaw = window.localStorage.getItem(STORAGE_KEYS.bloodwork);
        if (savedBloodworkRaw) {
          const parsedBloodwork = JSON.parse(savedBloodworkRaw) as BloodworkReport;
          if (
            parsedBloodwork &&
            typeof parsedBloodwork === 'object' &&
            Array.isArray(parsedBloodwork.markers)
          ) {
            setBloodwork(parsedBloodwork);
          }
        }

        const savedFastingRaw = window.localStorage.getItem(STORAGE_KEYS.fastingDays);
        if (savedFastingRaw) {
          const parsedFasting = JSON.parse(savedFastingRaw) as FastingDaysMap;
          if (parsedFasting && typeof parsedFasting === 'object') {
            setFastingDays(parsedFasting);
          }
        }

        const savedMoodRaw = window.localStorage.getItem(STORAGE_KEYS.moodHistory);
        if (savedMoodRaw) {
          const parsedMood = JSON.parse(savedMoodRaw) as MoodHistoryMap;
          if (parsedMood && typeof parsedMood === 'object') {
            setMoodHistory(parsedMood);
          }
        }

        const savedWeightRaw = window.localStorage.getItem(STORAGE_KEYS.weightTracker);
        if (savedWeightRaw) {
          const parsedWeight = JSON.parse(savedWeightRaw) as WeightTrackerState;
          if (
            parsedWeight &&
            typeof parsedWeight === 'object' &&
            typeof parsedWeight.goalKg === 'number' &&
            parsedWeight.entries
          ) {
            setWeightTracker(parsedWeight);
          }
        }

        const savedUpdateRaw = window.localStorage.getItem(STORAGE_KEYS.appUpdate);
        if (savedUpdateRaw) {
          const parsedUpdate = JSON.parse(savedUpdateRaw) as Partial<AppUpdateState>;
          if (parsedUpdate && typeof parsedUpdate === 'object') {
            setAppUpdateState((prev) => ({ ...prev, ...parsedUpdate }));
          }
        }

        const savedVisibilityRaw = window.localStorage.getItem(STORAGE_KEYS.visibilityPrefs);
        if (savedVisibilityRaw) {
          setVisibilityPrefs(normalizeVisibilityPrefs(JSON.parse(savedVisibilityRaw)));
        }

        const savedViewMode = window.localStorage.getItem(STORAGE_KEYS.supplementViewMode);
        if (savedViewMode === 'cards' || savedViewMode === 'list') {
          setSupplementViewMode(savedViewMode);
        }

        const savedPsychoRaw = window.localStorage.getItem(STORAGE_KEYS.psychoSession);
        if (savedPsychoRaw) {
          const parsedPsycho = JSON.parse(savedPsychoRaw) as PsychoanalysisSessionRecord;
          if (parsedPsycho && typeof parsedPsycho.id === 'string' && Array.isArray(parsedPsycho.entries)) {
            setPsychoSession(parsedPsycho);
          }
        }

        const savedSymptomsRaw = window.localStorage.getItem(STORAGE_KEYS.symptomLogs);
        if (savedSymptomsRaw) {
          const parsedSymptoms = JSON.parse(savedSymptomsRaw) as SymptomLogEntry[];
          if (Array.isArray(parsedSymptoms)) {
            setSymptomLogs(parsedSymptoms);
          }
        }
      } catch {
        // Ignore malformed storage and keep clean demo defaults
      } finally {
        if (active) setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, [todayKey]);

  // Persist changes after hydration
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.supplements, JSON.stringify(supplements));
    } catch {
      // Ignore storage quota issues
    }
  }, [supplements, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        `${STORAGE_KEYS.takenPrefix}${todayKey}`,
        JSON.stringify(takenToday)
      );
      const nextHistory: IntakeHistoryMap = {
        ...historyMap,
        [todayKey]: {
          takenCount: supplements.filter((s) => Boolean(takenToday[s.id])).length,
          totalCount: supplements.length,
        },
      };
      window.localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(nextHistory));
    } catch {
      // Ignore storage quota issues
    }
  }, [takenToday, supplements, todayKey, hydrated, historyMap]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage quota issues
    }
  }, [settings, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(`${STORAGE_KEYS.waterPrefix}${todayKey}`, JSON.stringify(water));
      window.localStorage.setItem(STORAGE_KEYS.waterGoal, String(water.goalMl));
    } catch {
      // Ignore storage quota issues
    }
  }, [water, todayKey, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.routines, JSON.stringify(routines));
      window.localStorage.setItem(
        `${STORAGE_KEYS.routinesDonePrefix}${todayKey}`,
        JSON.stringify(routinesCompletedToday)
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [routines, routinesCompletedToday, todayKey, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.sportSessions, JSON.stringify(sportSessions));
      window.localStorage.setItem(
        `${STORAGE_KEYS.sportDonePrefix}${todayKey}`,
        JSON.stringify(sportCompletedToday)
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [sportSessions, sportCompletedToday, todayKey, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (healthVitals) {
        window.localStorage.setItem(
          STORAGE_KEYS.healthVitals,
          JSON.stringify(healthVitals)
        );
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.healthVitals);
      }
    } catch {
      // Ignore storage quota issues
    }
  }, [healthVitals, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (bloodwork) {
        window.localStorage.setItem(STORAGE_KEYS.bloodwork, JSON.stringify(bloodwork));
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.bloodwork);
      }
    } catch {
      // Ignore storage quota issues
    }
  }, [bloodwork, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.fastingDays, JSON.stringify(fastingDays));
      window.localStorage.setItem(STORAGE_KEYS.moodHistory, JSON.stringify(moodHistory));
      window.localStorage.setItem(STORAGE_KEYS.weightTracker, JSON.stringify(weightTracker));
      window.localStorage.setItem(STORAGE_KEYS.appUpdate, JSON.stringify(appUpdateState));
      window.localStorage.setItem(STORAGE_KEYS.visibilityPrefs, JSON.stringify(visibilityPrefs));
      window.localStorage.setItem(STORAGE_KEYS.supplementViewMode, supplementViewMode);
      if (savedFitband) {
        window.localStorage.setItem(STORAGE_KEYS.savedFitband, JSON.stringify(savedFitband));
      }
      window.localStorage.setItem(STORAGE_KEYS.psychoSession, JSON.stringify(psychoSession));
      window.localStorage.setItem(STORAGE_KEYS.symptomLogs, JSON.stringify(symptomLogs));
    } catch {
      // Ignore storage quota issues
    }
  }, [
    fastingDays,
    moodHistory,
    weightTracker,
    appUpdateState,
    visibilityPrefs,
    supplementViewMode,
    savedFitband,
    psychoSession,
    symptomLogs,
    hydrated,
  ]);

  // Active psychoanalytic session timer (ticks only while entries exist and session is open)
  const isPsychoSessionRunning = psychoSession.entries.length > 0 && !psychoSession.closedAt;
  useEffect(() => {
    if (!isPsychoSessionRunning) return;
    const intervalId = setInterval(() => {
      setPsychoElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(intervalId);
  }, [isPsychoSessionRunning]);

  // Hydrate last paired Fitband summary and clean up BLE session + undo timer on unmount
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const rawFitband = window.localStorage.getItem(STORAGE_KEYS.savedFitband);
        if (rawFitband) {
          const parsed = JSON.parse(rawFitband) as SavedFitbandSummary;
          if (parsed && typeof parsed.name === 'string') {
            setSavedFitband(parsed);
          }
        }
      } catch {
        // Ignore storage read errors
      }
    });
    return () => {
      active = false;
      if (undoTimeoutRef.current) {
        clearTimeout(undoTimeoutRef.current);
      }
      void fitbandSessionRef.current?.disconnect();
      fitbandSessionRef.current = null;
    };
  }, []);

  // Live Firestore subscriptions: attach ONLY when Firebase Auth is ready and user is signed in
  useEffect(() => {
    if (!firebaseAuthReady || !firebaseUser) return;
    const unsubscribe = subscribeToUserCloudData(firebaseUser.uid, {
      onSupplements: (cloudItems) => {
        if (cloudItems.length > 0) {
          setSupplements(cloudItems);
        }
      },
      onSymptomLogs: (cloudLogs) => {
        if (cloudLogs.length > 0) {
          setSymptomLogs(cloudLogs);
        }
      },
      onError: (err) => {
        setFirebaseSyncStatus('error');
        setCloudSyncFeedback(`Cloud-Sync Hinweis: ${err.message}`);
      },
    });
    return () => {
      unsubscribe();
    };
  }, [firebaseAuthReady, firebaseUser, setFirebaseSyncStatus]);

  const sortedSupplements = useMemo(
    () => sortSupplementsChronologically(supplements),
    [supplements]
  );

  const { scheduledToday: todaysSupplements, pausedToday: pausedSupplements } = useMemo(
    () => filterSupplementsForDate(sortedSupplements),
    [sortedSupplements]
  );

  const filteredTodaysSupplements = useMemo(() => {
    if (supplementStatusFilter === 'open') {
      return todaysSupplements.filter((item) => !takenToday[item.id]);
    }
    if (supplementStatusFilter === 'done') {
      return todaysSupplements.filter((item) => Boolean(takenToday[item.id]));
    }
    return todaysSupplements;
  }, [todaysSupplements, takenToday, supplementStatusFilter]);

  const groupedBySlot = useMemo(
    () => groupSupplementsBySlot(filteredTodaysSupplements),
    [filteredTodaysSupplements]
  );

  const progress = useMemo(
    () => calculateDailyProgress(todaysSupplements, takenToday),
    [todaysSupplements, takenToday]
  );

  const appIconBadgeEnabled = settings.appIconBadgeEnabled !== false;
  const appIconBadgeMode = settings.appIconBadgeMode ?? 'remaining';

  const appBadgeState = useMemo(
    () =>
      computeAppBadgeState({
        takenCount: progress.takenCount,
        totalCount: progress.totalCount,
        percentage: progress.percentage,
        mode: appIconBadgeMode,
        enabled: appIconBadgeEnabled,
      }),
    [
      progress.takenCount,
      progress.totalCount,
      progress.percentage,
      appIconBadgeMode,
      appIconBadgeEnabled,
    ]
  );

  // Sync Bio-Tagesziel progress onto smartphone home-screen icon (Badging API) & live browser favicon
  useEffect(() => {
    const currentBadgeState = computeAppBadgeState({
      takenCount: progress.takenCount,
      totalCount: progress.totalCount,
      percentage: progress.percentage,
      mode: appIconBadgeMode,
      enabled: appIconBadgeEnabled,
    });
    void syncNativeAppIconBadge(currentBadgeState);
    syncDynamicDocumentFavicon(currentBadgeState, appIconBadgeEnabled);
  }, [
    progress.takenCount,
    progress.totalCount,
    progress.percentage,
    appIconBadgeEnabled,
    appIconBadgeMode,
  ]);

  const visibleOverviewTabs = useMemo(
    () => getVisibleOverviewTabs(visibilityPrefs),
    [visibilityPrefs]
  );

  const effectiveTodayTab = useMemo(
    () => resolveActiveOverviewTab(todayTab, visibilityPrefs),
    [todayTab, visibilityPrefs]
  );

  const handleToggleVisibilityPref = (key: VisibilityPrefKey) => {
    setVisibilityPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleApplyVisibilityPreset = (nextPrefs: AppVisibilityPrefs) => {
    setVisibilityPrefs(normalizeVisibilityPrefs(nextPrefs));
  };

  const weeklyStats = useMemo(
    () =>
      buildWeeklyIntakeStats(
        historyMap,
        progress.takenCount,
        progress.totalCount
      ),
    [historyMap, progress.takenCount, progress.totalCount]
  );

  const synergyCount = useMemo(
    () => sortedSupplements.reduce((acc, s) => acc + s.synergies.length, 0),
    [sortedSupplements]
  );

  const resolvedConflictCount = useMemo(
    () => sortedSupplements.filter((s) => Boolean(s.conflictResolution)).length,
    [sortedSupplements]
  );

  const weightStats = useMemo(
    () => buildWeightOverviewStats(weightTracker),
    [weightTracker]
  );

  const formattedDateDE = useMemo(() => {
    return new Date().toLocaleDateString('de-DE', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  }, []);

  const handleToggleTaken = (id: string) => {
    const isCurrentlyTaken = Boolean(takenToday[id]);
    if (isCurrentlyTaken) {
      triggerHapticFeedback('undo_or_uncheck', { enabled: settings.hapticsEnabled });
    } else {
      const nextTakenCount =
        todaysSupplements.filter((s) => Boolean(takenToday[s.id])).length + 1;
      const isAllDone = todaysSupplements.length > 0 && nextTakenCount >= todaysSupplements.length;
      triggerHapticFeedback(isAllDone ? 'all_done_milestone' : 'supplement_taken', {
        enabled: settings.hapticsEnabled,
      });
    }

    setTakenToday((prev) => {
      if (prev[id]) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: new Date().toISOString() };
    });
  };

  const handleMarkTaken = (id: string) => {
    if (!takenToday[id]) {
      const nextTakenCount =
        todaysSupplements.filter((s) => Boolean(takenToday[s.id])).length + 1;
      const isAllDone = todaysSupplements.length > 0 && nextTakenCount >= todaysSupplements.length;
      triggerHapticFeedback(isAllDone ? 'all_done_milestone' : 'supplement_taken', {
        enabled: settings.hapticsEnabled,
      });
    }

    setTakenToday((prev) => ({
      ...prev,
      [id]: new Date().toISOString(),
    }));
  };

  const handleMarkAllDueTaken = () => {
    const openDue = todaysSupplements.filter((item) => !takenToday[item.id]);
    if (openDue.length === 0) return;
    triggerHapticFeedback('all_done_milestone', { enabled: settings.hapticsEnabled });
    const nowIso = new Date().toISOString();
    setTakenToday((prev) => {
      const next = { ...prev };
      for (const item of openDue) {
        next[item.id] = nowIso;
      }
      return next;
    });
  };

  const handleDeleteSupplement = (id: string) => {
    setSupplements((prev) => prev.filter((item) => item.id !== id));
    setTakenToday((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleAddSupplement = (item: SupplementItem) => {
    setSupplements((prev) => [...prev, item]);
    setActiveTab('today');
  };

  const handleUpdateSettings = (patch: Partial<ReminderSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleSupplementReminder = (id: string) => {
    setSupplements((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, reminderEnabled: !item.reminderEnabled } : item
      )
    );
  };

  const handleResetDemo = () => {
    setSupplements(INITIAL_DEMO_SUPPLEMENTS);
    setTakenToday({});
    setHistoryMap(createInitialSeedHistory());
    setSettings(DEFAULT_REMINDER_SETTINGS);
    setWater(INITIAL_WATER_STATE);
    setRoutines(INITIAL_MORNING_ROUTINES);
    setRoutinesCompletedToday({});
    setSportSessions(INITIAL_SPORT_SESSIONS);
    setSportCompletedToday({});
    setHealthVitals(null);
    setBloodwork(null);
    setFastingDays(createInitialSeedFastingDays());
    setMoodHistory(createInitialSeedMoodHistory());
    setWeightTracker(createInitialWeightState());
  };

  const handleUpdateSupplement = (id: string, patch: Partial<SupplementItem>) => {
    setSupplements((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleUpdateRoutine = (id: string, patch: Partial<MorningRoutineItem>) => {
    setRoutines((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, ...patch } : item))
        .sort((a, b) => a.time.localeCompare(b.time))
    );
  };

  const handleUpdateSportSession = (id: string, patch: Partial<SportSessionItem>) => {
    setSportSessions((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, ...patch } : item))
        .sort((a, b) => a.time.localeCompare(b.time))
    );
  };

  const handleToggleTodayFasting = (protocol: FastingProtocol) => {
    const currentlyActive = Boolean(fastingDays[todayKey]);
    triggerHapticFeedback(currentlyActive ? 'undo_or_uncheck' : 'routine_completed', {
      enabled: settings.hapticsEnabled,
    });
    setFastingDays((prev) => toggleFastingDay(prev, todayKey, protocol));
  };

  const handleChangeTodayFastingProtocol = (protocol: FastingProtocol) => {
    setFastingDays((prev) => updateFastingProtocolForDay(prev, todayKey, protocol));
  };

  const handleRecordTodayMood = (mood: MoodLevel, note?: string) => {
    triggerHapticFeedback('routine_completed', { enabled: settings.hapticsEnabled });
    setMoodHistory((prev) => setDailyMoodEntry(prev, todayKey, mood, note));
  };

  const handleRecordWeight = (weightKg: number, note?: string) => {
    triggerHapticFeedback('routine_completed', { enabled: settings.hapticsEnabled });
    setWeightTracker((prev) => recordWeightForDay(prev, todayKey, weightKg, note));
  };

  const handleUpdateWeightGoal = (goalKg: number) => {
    setWeightTracker((prev) => updateWeightGoal(prev, goalKg));
  };

  const handleUpdateBodyHeight = (heightCm: number) => {
    setWeightTracker((prev) => updateBodyHeight(prev, heightCm));
  };

  const handleUpdateAppState = (patch: Partial<AppUpdateState>) => {
    setAppUpdateState((prev) => ({ ...prev, ...patch }));
  };

  const handleAddWater = (amountMl: number, label: string) => {
    setWater((prev) => addWaterIntake(prev, amountMl, label));
  };

  const handleUndoWater = () => {
    setWater((prev) => undoLastWaterEntry(prev));
  };

  const handleChangeWaterGoal = (nextGoalMl: number) => {
    setWater((prev) => updateWaterGoal(prev, nextGoalMl));
  };

  const handleToggleRoutine = (id: string) => {
    const isCurrentlyDone = Boolean(routinesCompletedToday[id]);
    if (isCurrentlyDone) {
      triggerHapticFeedback('undo_or_uncheck', { enabled: settings.hapticsEnabled });
    } else {
      const nextDoneCount =
        routines.filter((r) => Boolean(routinesCompletedToday[r.id])).length + 1;
      const isAllDone = routines.length > 0 && nextDoneCount >= routines.length;
      triggerHapticFeedback(isAllDone ? 'all_done_milestone' : 'routine_completed', {
        enabled: settings.hapticsEnabled,
      });
    }

    setRoutinesCompletedToday((prev) => {
      if (prev[id]) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: new Date().toISOString() };
    });
  };

  const handleTestHaptics = () => {
    const result = triggerHapticFeedback('test_pulse', {
      enabled: settings.hapticsEnabled,
    });
    setReminderFeedback(formatHapticFeedbackMessageDE(result));
  };

  const handleAddRoutine = (title: string, time: string, note: string) => {
    const created = createMorningRoutine(title, time, note);
    if (!created) return;
    setRoutines((prev) =>
      [...prev, created].sort((a, b) => a.time.localeCompare(b.time))
    );
  };

  const handleDeleteRoutine = (id: string) => {
    setRoutines((prev) => prev.filter((item) => item.id !== id));
    setRoutinesCompletedToday((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleToggleSportSession = (id: string) => {
    const isCurrentlyDone = Boolean(sportCompletedToday[id]);
    if (isCurrentlyDone) {
      triggerHapticFeedback('undo_or_uncheck', { enabled: settings.hapticsEnabled });
    } else {
      const nextDoneCount =
        sportSessions.filter((s) => Boolean(sportCompletedToday[s.id])).length + 1;
      const isAllDone = sportSessions.length > 0 && nextDoneCount >= sportSessions.length;
      triggerHapticFeedback(isAllDone ? 'all_done_milestone' : 'routine_completed', {
        enabled: settings.hapticsEnabled,
      });
    }

    setSportCompletedToday((prev) => {
      if (prev[id]) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: new Date().toISOString() };
    });
  };

  const handleAddSportSession = (params: {
    title: string;
    category: SportCategory;
    time: string;
    durationMin: number;
    intensity: SportIntensity;
  }) => {
    const created = createSportSession(params);
    if (!created) return;
    setSportSessions((prev) =>
      [...prev, created].sort((a, b) => a.time.localeCompare(b.time))
    );
  };

  const handleDeleteSportSession = (id: string) => {
    setSportSessions((prev) => prev.filter((item) => item.id !== id));
    setSportCompletedToday((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const buildCurrentBackupPayload = (): SupplementBackupPayload =>
    createBackupPayload({
      supplements: sortedSupplements,
      takenToday,
      takenDateKey: todayKey,
      historyMap,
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
      visibilityPrefs,
      supplementViewMode,
    });

  const handleRestoreBackup = (payload: SupplementBackupPayload) => {
    setSupplements(payload.supplements);
    setTakenToday(payload.takenToday ?? {});
    setHistoryMap(payload.historyMap ?? createInitialSeedHistory());
    setSettings((prev) => ({ ...prev, ...payload.settings }));
    setWater(payload.water);
    setRoutines(payload.routines);
    setRoutinesCompletedToday(payload.routinesCompletedToday ?? {});
    if (Array.isArray(payload.sportSessions)) {
      setSportSessions(payload.sportSessions);
    }
    setSportCompletedToday(payload.sportCompletedToday ?? {});
    setHealthVitals(payload.healthVitals ?? null);
    setBloodwork(payload.bloodwork ?? null);
    if (payload.fastingDays) {
      setFastingDays(payload.fastingDays);
    }
    if (payload.moodHistory) {
      setMoodHistory(payload.moodHistory);
    }
    if (payload.weightTracker) {
      setWeightTracker(payload.weightTracker);
    }
    if (payload.visibilityPrefs) {
      setVisibilityPrefs(normalizeVisibilityPrefs(payload.visibilityPrefs));
    }
    if (payload.supplementViewMode) {
      setSupplementViewMode(payload.supplementViewMode);
    }
  };

  const handleTriggerTestPush = async () => {
    const candidate = progress.nextDue ?? sortedSupplements[0] ?? null;
    if (!candidate) {
      setReminderFeedback('Füge zuerst mindestens ein Supplement hinzu.');
      return;
    }

    setPushTarget(candidate);
    setPushBannerVisible(true);
    setReminderFeedback(
      `Test-Push (${settings.platformStyle === 'ios' ? 'iOS' : 'Android'}) für "${candidate.name}" eingeblendet.`
    );

    // Optional native Web Notification API trigger when granted/supported
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        if (Notification.permission === 'granted') {
          new Notification(`Supplement Reminder · ${candidate.recommendedTime} Uhr`, {
            body: `${candidate.name} (${candidate.dosagePerServing})`,
          });
        } else if (Notification.permission === 'default') {
          const permission = await Notification.requestPermission();
          if (permission === 'granted') {
            new Notification(`Supplement Reminder · ${candidate.recommendedTime} Uhr`, {
              body: `${candidate.name} (${candidate.dosagePerServing})`,
            });
          }
        }
      } catch {
        // Fallback to the in-app native smartphone banner cleanly
      }
    }
  };

  const handleConnectFitband = async (acceptAllDevices = false) => {
    setFitbandError(null);
    setFitbandStatus('connecting');
    fitbandBpmSamplesRef.current = [];
    fitbandRrBufferRef.current = [];

    try {
      await fitbandSessionRef.current?.disconnect();
      fitbandSessionRef.current = null;

      const session = await connectFitbandBluetooth({
        acceptAllDevices,
        onHeartRateSample: (sample) => {
          const nextSamples = [...fitbandBpmSamplesRef.current.slice(-59), sample.bpm];
          fitbandBpmSamplesRef.current = nextSamples;

          if (sample.rrIntervalsMs.length > 0) {
            fitbandRrBufferRef.current = [
              ...fitbandRrBufferRef.current.slice(-40),
              ...sample.rrIntervalsMs,
            ];
          }

          const minBpm = Math.min(...nextSamples);
          const avgBpm = Math.round(
            nextSamples.reduce((sum, v) => sum + v, 0) / nextSamples.length
          );
          const hrvRmssdMs = calculateRmssdHrvMs(fitbandRrBufferRef.current);

          const reading: FitbandLiveReading = {
            bpm: sample.bpm,
            minBpm,
            avgBpm,
            hrvRmssdMs,
            sensorContactDetected: sample.sensorContactDetected,
            sampleCount: nextSamples.length,
            updatedAt: new Date().toISOString(),
          };
          setLiveFitbandReading(reading);
          setSavedFitband((prev) => ({
            id: prev?.id ?? session.info.id,
            name: prev?.name ?? session.info.name,
            manufacturer: prev?.manufacturer ?? session.info.manufacturer,
            lastBatteryPercent: prev?.lastBatteryPercent ?? session.info.batteryPercent,
            lastBpm: reading.bpm,
            lastHrvMs: reading.hrvRmssdMs,
            lastSyncedAt: reading.updatedAt,
          }));
        },
        onDisconnected: () => {
          fitbandSessionRef.current = null;
          setFitbandStatus('idle');
          setConnectedFitband(null);
        },
      });

      fitbandSessionRef.current = session;
      setConnectedFitband(session.info);
      setLiveFitbandReading(null);
      setFitbandStatus('connected');
      setSavedFitband({
        id: session.info.id,
        name: session.info.name,
        manufacturer: session.info.manufacturer,
        lastBatteryPercent: session.info.batteryPercent,
        lastBpm: null,
        lastHrvMs: null,
        lastSyncedAt: session.info.connectedAt,
      });
      triggerHapticFeedback('supplement_taken', { enabled: settings.hapticsEnabled });
    } catch (err) {
      setFitbandStatus('idle');
      setConnectedFitband(null);
      setFitbandError(formatBluetoothErrorDE(err));
    }
  };

  const handleDisconnectFitband = async () => {
    await fitbandSessionRef.current?.disconnect();
    fitbandSessionRef.current = null;
    setFitbandStatus('idle');
    setConnectedFitband(null);
    setLiveFitbandReading(null);
    setFitbandError(null);
  };

  const handleSyncFitbandToVitals = () => {
    if (!connectedFitband || !liveFitbandReading) return;
    const merged = mergeFitbandReadingIntoVitals({
      existing: healthVitals,
      deviceName: connectedFitband.name,
      reading: liveFitbandReading,
    });
    setHealthVitals(merged);
    triggerHapticFeedback('supplement_taken', { enabled: settings.hapticsEnabled });
  };

  const showUndoToast = (message: string, onUndo: () => void) => {
    if (undoTimeoutRef.current) {
      clearTimeout(undoTimeoutRef.current);
    }
    setUndoToast({ message, onUndo });
    undoTimeoutRef.current = setTimeout(() => {
      setUndoToast(null);
      undoTimeoutRef.current = null;
    }, 5200);
  };

  const handleQuickLogSymptom = (entry: SymptomLogEntry) => {
    const previous = symptomLogs;
    setSymptomLogs((prev) => [entry, ...prev].slice(0, 40));
    triggerHapticFeedback('supplement_taken', { enabled: settings.hapticsEnabled });
    showUndoToast(`Befinden ${entry.intensity}/10 gespeichert (${entry.backdateLabel})`, () => {
      setSymptomLogs(previous);
      setUndoToast(null);
    });
  };

  const handleQuickLogBloodPressure = (params: {
    systolic: number;
    diastolic: number;
    pulseBpm: number;
    backdatePreset: BackdatePresetId;
  }) => {
    const previous = healthVitals;
    const resolved = resolveBackdateTimestamp(params.backdatePreset);
    const existingSleep = healthVitals?.sleep ?? {
      totalMinutes: 450,
      deepMinutes: 95,
      remMinutes: 105,
      qualityLabel: 'Sehr erholsam',
    };
    const existingSpo2 = healthVitals?.bloodOxygen ?? {
      spo2Percent: 98,
      statusLabel: 'Optimal',
    };
    const nextSnapshot: HealthVitalsSnapshot = {
      source: healthVitals?.source ?? 'google_health',
      sourceLabel: `Schnellerfassung (${resolved.displayLabel})`,
      importedAt: resolved.iso,
      bloodPressure: {
        systolic: params.systolic,
        diastolic: params.diastolic,
        statusLabel: classifyBloodPressure(params.systolic, params.diastolic),
      },
      sleep: existingSleep,
      bloodOxygen: existingSpo2,
      heartRate: {
        restingBpm: params.pulseBpm,
        avgBpm: Math.max(params.pulseBpm + 6, params.pulseBpm),
        statusLabel: classifyHeartRate(params.pulseBpm),
      },
      chronobiologyHint: deriveChronobiologyHint({
        systolic: params.systolic,
        diastolic: params.diastolic,
        sleepMinutes: existingSleep.totalMinutes,
        spo2Percent: existingSpo2.spo2Percent,
        restingBpm: params.pulseBpm,
      }),
    };
    setHealthVitals(nextSnapshot);
    triggerHapticFeedback('supplement_taken', { enabled: settings.hapticsEnabled });
    showUndoToast(
      `Blutdruck ${params.systolic}/${params.diastolic} mmHg · Puls ${params.pulseBpm} gespeichert`,
      () => {
        setHealthVitals(previous);
        setUndoToast(null);
      }
    );
  };

  const handleQuickLogWater = (amountMl: number) => {
    const previous = water;
    setWater((prev) => addWaterIntake(prev, amountMl, 'Schnellerfassung'));
    triggerHapticFeedback('supplement_taken', { enabled: settings.hapticsEnabled });
    showUndoToast(`+${amountMl} ml Wasser eingetragen`, () => {
      setWater(previous);
      setUndoToast(null);
    });
  };

  const handleQuickLogWeight = (weightKg: number) => {
    const previous = weightTracker;
    setWeightTracker((prev) => recordWeightForDay(prev, todayKey, weightKg));
    triggerHapticFeedback('supplement_taken', { enabled: settings.hapticsEnabled });
    showUndoToast(`Gewicht ${formatWeightKgDE(weightKg)} kg gespeichert`, () => {
      setWeightTracker(previous);
      setUndoToast(null);
    });
  };

  const handleStartNewPsychoSession = () => {
    setPsychoSession(createInitialPsychoanalysisSession());
    setPsychoElapsedSec(0);
  };

  const handleMinimizePsychoSession = () => {
    setTodayTab('plan');
  };

  const handleSyncAllToFirebase = async () => {
    if (!firebaseUser) return;
    setCloudSyncingNow(true);
    setCloudSyncFeedback(null);
    setFirebaseSyncStatus('syncing');
    try {
      await ensureUserMasterGate(firebaseUser);
      const uid = firebaseUser.uid;

      await Promise.all([
        ...supplements.map((item) => upsertSupplementToCloud(uid, item)),
        upsertDailyLogToCloud({
          uid,
          dateKey: todayKey,
          takenIds: Object.keys(takenToday),
          totalCount: todaysSupplements.length,
          waterMl: water.intakeMl,
          waterGoalMl: water.goalMl,
          weightKg: weightStats.latestWeightKg,
          fastingProtocol: fastingDays[todayKey]?.protocol ?? null,
          mood: moodHistory[todayKey]?.mood ?? null,
          routinesCompletedIds: Object.keys(routinesCompletedToday),
          sportCompletedIds: Object.keys(sportCompletedToday),
        }),
        upsertHealthProfileToCloud({
          uid,
          platformStyle: settings.platformStyle,
          hapticsEnabled: settings.hapticsEnabled,
          waterGoalMl: water.goalMl,
          weightGoalKg: weightTracker.goalKg,
          bodyHeightCm: weightTracker.heightCm,
          supplementViewMode,
          healthVitals,
        }),
        ...symptomLogs.slice(0, 15).map((entry) => upsertSymptomLogToCloud(uid, entry)),
        ...(psychoSession.entries.length > 0
          ? [upsertReflectionSummaryToCloud(uid, psychoSession)]
          : []),
      ]);

      const nowIso = new Date().toISOString();
      setFirebaseSyncStatus('synced');
      setFirebaseLastSyncedAt(nowIso);
      setCloudSyncFeedback('Alle Daten wurden sicher mit Firestore synchronisiert.');
      triggerHapticFeedback('supplement_taken', { enabled: settings.hapticsEnabled });
    } catch (err) {
      setFirebaseSyncStatus('error');
      setCloudSyncFeedback(
        err instanceof Error
          ? `Synchronisierung fehlgeschlagen: ${err.message}`
          : 'Synchronisierung fehlgeschlagen.'
      );
    } finally {
      setCloudSyncingNow(false);
    }
  };

  // Sync new/deleted supplements and quick-logged symptoms automatically when signed in
  const handleAddSupplementWithCloud = (item: SupplementItem) => {
    handleAddSupplement(item);
    if (firebaseUser?.emailVerified) {
      void ensureUserMasterGate(firebaseUser)
        .then(() => upsertSupplementToCloud(firebaseUser.uid, item))
        .then(() => {
          setFirebaseSyncStatus('synced');
          setFirebaseLastSyncedAt(new Date().toISOString());
        })
        .catch(() => setFirebaseSyncStatus('error'));
    }
  };

  const handleDeleteSupplementWithCloud = (id: string) => {
    handleDeleteSupplement(id);
    if (firebaseUser?.emailVerified) {
      void deleteSupplementFromCloud(firebaseUser.uid, id)
        .then(() => {
          setFirebaseSyncStatus('synced');
          setFirebaseLastSyncedAt(new Date().toISOString());
        })
        .catch(() => setFirebaseSyncStatus('error'));
    }
  };

  const handleQuickLogSymptomWithCloud = (entry: SymptomLogEntry) => {
    handleQuickLogSymptom(entry);
    if (firebaseUser?.emailVerified) {
      void ensureUserMasterGate(firebaseUser)
        .then(() => upsertSymptomLogToCloud(firebaseUser.uid, entry))
        .then(() => {
          setFirebaseSyncStatus('synced');
          setFirebaseLastSyncedAt(new Date().toISOString());
        })
        .catch(() => setFirebaseSyncStatus('error'));
    }
  };

  return (
    <HoverMenuEnabledContext.Provider value={visibilityPrefs.showHoverMenus}>
    <PhoneViewportShell
      platformStyle={settings.platformStyle}
      overlay={
        <PushBannerOverlay
          visible={pushBannerVisible}
          supplement={pushTarget}
          platformStyle={settings.platformStyle}
          snoozeMinutes={settings.snoozeMinutes}
          onTakeNow={(id) => {
            handleMarkTaken(id);
            setPushBannerVisible(false);
            setReminderFeedback('Einnahme direkt aus dem Push-Banner bestätigt.');
          }}
          onSnooze={() => {
            setPushBannerVisible(false);
            setReminderFeedback(
              `Erinnerung um ${settings.snoozeMinutes} Minuten verschoben (Snooze aktiv).`
            );
          }}
          onDismiss={() => setPushBannerVisible(false)}
        />
      }
      modal={
        <>
          <DualPhotoUploadModal
            open={scanModalOpen}
            onClose={() => setScanModalOpen(false)}
            existingSupplements={sortedSupplements}
            onAddSupplement={handleAddSupplementWithCloud}
          />
          <EmailPreviewModal
            open={emailModalOpen}
            onClose={() => setEmailModalOpen(false)}
            settings={settings}
            nextSupplement={progress.nextDue}
            allSupplements={sortedSupplements}
            onConfirmTakenFromEmail={(id) => {
              handleMarkTaken(id);
              setReminderFeedback('Einnahme über den One-Click E-Mail-Button bestätigt.');
            }}
          />
          <HealthImportModal
            open={healthImportModalOpen}
            onClose={() => setHealthImportModalOpen(false)}
            onApplyVitals={(snapshot) => setHealthVitals(snapshot)}
          />
          <BloodworkPhotoImportModal
            open={bloodworkModalOpen}
            onClose={() => setBloodworkModalOpen(false)}
            existingSupplements={sortedSupplements}
            onSaveBloodwork={(report) => {
              setBloodwork(report);
              triggerHapticFeedback('supplement_taken', {
                enabled: settings.hapticsEnabled,
              });
            }}
          />
          <PhoneIconBadgeModal
            open={appIconBadgeModalOpen}
            onClose={() => setAppIconBadgeModalOpen(false)}
            badgeState={appBadgeState}
            enabled={appIconBadgeEnabled}
            mode={appIconBadgeMode}
            platformStyle={settings.platformStyle}
            onToggleEnabled={(next) =>
              setSettings((prev) => ({ ...prev, appIconBadgeEnabled: next }))
            }
            onChangeMode={(mode) =>
              setSettings((prev) => ({ ...prev, appIconBadgeMode: mode }))
            }
          />
          <BluetoothFitbandModal
            open={bluetoothModalOpen}
            onClose={() => setBluetoothModalOpen(false)}
            status={fitbandStatus}
            connectedDevice={connectedFitband}
            liveReading={liveFitbandReading}
            savedFitband={savedFitband}
            errorMessage={fitbandError}
            onConnect={handleConnectFitband}
            onDisconnect={handleDisconnectFitband}
            onSyncToVitals={handleSyncFitbandToVitals}
            onOpenFileImport={() => setHealthImportModalOpen(true)}
          />
          <QuickHealthLogSheet
            open={quickLogOpen}
            onClose={() => setQuickLogOpen(false)}
            defaultWeightKg={weightStats.latestWeightKg ?? 75.0}
            defaultSystolic={healthVitals?.bloodPressure.systolic ?? 120}
            defaultDiastolic={healthVitals?.bloodPressure.diastolic ?? 78}
            defaultPulseBpm={liveFitbandReading?.bpm ?? healthVitals?.heartRate.restingBpm ?? 64}
            onSaveSymptom={handleQuickLogSymptomWithCloud}
            onSaveBloodPressure={handleQuickLogBloodPressure}
            onSaveWater={handleQuickLogWater}
            onSaveWeight={handleQuickLogWeight}
          />
          <FirebaseAccountModal
            open={firebaseModalOpen}
            onClose={() => setFirebaseModalOpen(false)}
            onSyncNow={handleSyncAllToFirebase}
            syncingNow={cloudSyncingNow}
            syncFeedback={cloudSyncFeedback}
          />
        </>
      }
    >
      {/* Main Scrollable Content Area */}
      <main className="flex-1 min-h-0 overflow-y-auto phone-scroll px-4 pt-safe">
        <AnimatePresence mode="wait">
          {activeTab === 'today' && (
            <motion.div
              key="tab-today"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="space-y-5 pb-28"
            >
              {/* Compact Mobile Top Header */}
              <header className="flex items-center justify-between gap-3 px-1 pt-1">
                <div className="min-w-0">
                  <p className="text-xs text-slate-400 truncate capitalize">
                    {formattedDateDE}
                  </p>
                  <h1 className="font-display text-[22px] font-bold tracking-tight text-white truncate">
                    Health Planner
                  </h1>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {supplements.length === 0 && (
                    <button
                      type="button"
                      onClick={handleResetDemo}
                      className="min-h-[40px] px-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Demo laden</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setBluetoothModalOpen(true)}
                    aria-label={
                      connectedFitband
                        ? `Bluetooth Fitband verbunden: ${connectedFitband.name}`
                        : 'Fitband per Bluetooth koppeln'
                    }
                    className={`min-h-[44px] min-w-[44px] px-2.5 rounded-2xl border flex items-center justify-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                      connectedFitband
                        ? 'bg-emerald-500/16 border-emerald-400/35 text-emerald-300 hover:bg-emerald-500/24'
                        : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/[0.09] text-cyan-300'
                    }`}
                  >
                    {connectedFitband ? (
                      <BluetoothConnected className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <Bluetooth className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    {liveFitbandReading && (
                      <span className="font-mono tabular-nums text-[11px] font-semibold">
                        {liveFitbandReading.bpm}
                      </span>
                    )}
                  </button>

                  <HoverActionMenu
                    menuLabel="Einstellungen Schnellmenü"
                    headerTitle="Einstellungen"
                    position="below"
                    align="right"
                    actions={[
                      ...(visibilityPrefs.showAiAdvisor
                        ? [
                            {
                              id: 'hdr-advisor',
                              label: 'KI-Berater Chat (4 Modelle)',
                              icon: Bot,
                              accent: 'emerald' as const,
                              onSelect: () => {
                                setSettingsSubTab('advisor');
                                setActiveTab('settings');
                              },
                            },
                          ]
                        : []),
                      {
                        id: 'hdr-analytics',
                        label: 'Auswertungen & Diagramme',
                        icon: BarChart3,
                        accent: 'emerald',
                        onSelect: () => {
                          setSettingsSubTab('analytics');
                          setActiveTab('settings');
                        },
                      },
                      {
                        id: 'hdr-edit',
                        label: 'Personalisieren & Bearbeiten',
                        icon: SlidersHorizontal,
                        accent: 'cyan',
                        onSelect: () => {
                          setSettingsSubTab('edit');
                          setActiveTab('settings');
                        },
                      },
                      {
                        id: 'hdr-import',
                        label: 'Google Health & Xiaomi',
                        icon: Activity,
                        accent: 'cyan',
                        onSelect: () => {
                          setSettingsSubTab('import');
                          setActiveTab('settings');
                        },
                      },
                      {
                        id: 'hdr-updates',
                        label: `Updates (Nächstes: v${NEXT_UPCOMING_UPDATE.version})`,
                        icon: RefreshCw,
                        accent: 'cyan',
                        onSelect: () => {
                          setSettingsSubTab('updates');
                          setActiveTab('settings');
                        },
                      },
                    ]}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSettingsSubTab(visibilityPrefs.showAiAdvisor ? 'advisor' : 'analytics');
                        setActiveTab('settings');
                      }}
                      aria-label="Einstellungen, Auswertungen und Import öffnen"
                      className="min-h-[44px] min-w-[44px] rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] text-emerald-300 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                    >
                      <Settings className="h-4.5 w-4.5" aria-hidden="true" />
                    </button>
                  </HoverActionMenu>

                  <HoverActionMenu
                    menuLabel="Cloud & Backup Schnellmenü"
                    headerTitle="Cloud & Konto"
                    position="below"
                    align="right"
                    actions={[
                      {
                        id: 'hdr-firebase',
                        label: firebaseUser
                          ? `Firebase aktiv (${firebaseUser.displayName || 'Konto'})`
                          : 'Firebase Cloud-Login (Google)',
                        icon: Cloud,
                        accent: 'emerald',
                        onSelect: () => setFirebaseModalOpen(true),
                      },
                      {
                        id: 'hdr-drive',
                        label: 'Google Drive Backup',
                        icon: Cloud,
                        accent: 'cyan',
                        onSelect: () => setActiveTab('reminders'),
                      },
                      {
                        id: 'hdr-push',
                        label: 'Test-Push senden',
                        icon: Bell,
                        accent: 'emerald',
                        onSelect: () => {
                          void handleTriggerTestPush();
                        },
                      },
                    ]}
                  >
                    <button
                      type="button"
                      onClick={() => setFirebaseModalOpen(true)}
                      aria-label={
                        firebaseUser
                          ? `Firebase Cloud verbunden: ${firebaseUser.displayName || firebaseUser.email}`
                          : 'Firebase Cloud-Login und Synchronisierung öffnen'
                      }
                      className={`relative min-h-[44px] min-w-[44px] rounded-2xl border flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                        firebaseUser
                          ? 'bg-emerald-500/16 border-emerald-400/35 text-emerald-300 hover:bg-emerald-500/24'
                          : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/[0.09] text-cyan-300'
                      }`}
                    >
                      <Cloud className="h-4.5 w-4.5" aria-hidden="true" />
                      {firebaseUser && (
                        <span
                          aria-hidden="true"
                          className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#070B14]"
                        />
                      )}
                    </button>
                  </HoverActionMenu>
                </div>
              </header>

              {/* Compact Daily Bio Progress Summary (hidden in Reflexion for a serene voice stage) */}
              {visibilityPrefs.showBioRing && effectiveTodayTab !== 'reflection' && (
                <BioProgressRing3D
                  takenCount={progress.takenCount}
                  totalCount={progress.totalCount}
                  percentage={progress.percentage}
                  nextDue={progress.nextDue}
                  synergyCount={synergyCount}
                  resolvedConflictCount={resolvedConflictCount}
                  onQuickTakeNext={handleMarkTaken}
                  appIconBadgeEnabled={appIconBadgeEnabled}
                  appIconBadgeLabel={appBadgeState.iconBadgeLabel}
                  onOpenAppIconBadge={() => setAppIconBadgeModalOpen(true)}
                />
              )}

              {/* Compact Live Status Strip (Gewicht · Wasser · Fasten/Mood) with Hover Menus */}
              {visibilityPrefs.showQuickStatusStrip &&
                effectiveTodayTab !== 'reflection' &&
                (visibilityPrefs.showWeightControl ||
                  visibilityPrefs.showWaterTracker ||
                  visibilityPrefs.showFastingTracker ||
                  visibilityPrefs.showDailyMood) && (
              <div
                aria-label="Tages-Kurzstatus"
                className={`grid ${
                  [
                    visibilityPrefs.showWeightControl,
                    visibilityPrefs.showWaterTracker,
                    visibilityPrefs.showFastingTracker || visibilityPrefs.showDailyMood,
                  ].filter(Boolean).length === 3
                    ? 'grid-cols-3'
                    : [
                          visibilityPrefs.showWeightControl,
                          visibilityPrefs.showWaterTracker,
                          visibilityPrefs.showFastingTracker || visibilityPrefs.showDailyMood,
                        ].filter(Boolean).length === 2
                      ? 'grid-cols-2'
                      : 'grid-cols-1'
                } gap-2`}
              >
                {/* Gewicht Quick Tile + Hover Menu */}
                {visibilityPrefs.showWeightControl && (
                <HoverActionMenu
                  menuLabel="Gewichtskontrolle Schnellmenü"
                  headerTitle="Gewichtskontrolle"
                  position="below"
                  align="left"
                  actions={[
                    {
                      id: 'quick-weight-open',
                      label: 'Gewichtskontrolle öffnen',
                      icon: Scale,
                      accent: 'emerald',
                      onSelect: () => setTodayTab('body'),
                    },
                    {
                      id: 'quick-weight-minus',
                      label: 'Heute −0,1 kg erfassen',
                      meta:
                        weightStats.latestWeightKg !== null
                          ? `${formatWeightKgDE(weightStats.latestWeightKg - 0.1)}`
                          : undefined,
                      icon: Scale,
                      accent: 'cyan',
                      onSelect: () => {
                        const base = weightStats.latestWeightKg ?? 75.0;
                        handleRecordWeight(base - 0.1);
                      },
                    },
                    {
                      id: 'quick-weight-plus',
                      label: 'Heute +0,1 kg erfassen',
                      meta:
                        weightStats.latestWeightKg !== null
                          ? `${formatWeightKgDE(weightStats.latestWeightKg + 0.1)}`
                          : undefined,
                      icon: Scale,
                      accent: 'amber',
                      onSelect: () => {
                        const base = weightStats.latestWeightKg ?? 75.0;
                        handleRecordWeight(base + 0.1);
                      },
                    },
                    {
                      id: 'quick-weight-chart',
                      label: '7-Tage-Diagramm',
                      icon: BarChart3,
                      accent: 'emerald',
                      onSelect: () => {
                        setSettingsSubTab('analytics');
                        setActiveTab('settings');
                      },
                    },
                  ]}
                >
                  <button
                    type="button"
                    onClick={() => setTodayTab('body')}
                    aria-label="Gewichtskontrolle in der Hauptübersicht öffnen"
                    className={`w-full rounded-2xl border px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      todayTab === 'body'
                        ? 'bg-emerald-500/12 border-emerald-400/35'
                        : 'bg-[#0D1424]/75 border-white/[0.09] hover:border-white/[0.18]'
                    }`}
                  >
                    <span className="flex items-center gap-1 text-[10px] font-medium text-emerald-300">
                      <Scale className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">Gewicht</span>
                    </span>
                    <p className="font-mono tabular-nums text-xs font-bold text-white mt-0.5 truncate">
                      {weightStats.latestWeightKg !== null
                        ? `${formatWeightKgDE(weightStats.latestWeightKg)} kg`
                        : '— kg'}
                    </p>
                    <p className="text-[10px] font-mono tabular-nums text-slate-400 truncate">
                      {weightStats.delta7DaysKg !== null
                        ? `${weightStats.delta7DaysKg > 0 ? '+' : ''}${formatWeightKgDE(weightStats.delta7DaysKg)} kg`
                        : `Ziel ${formatWeightKgDE(weightStats.goalKg)}`}
                    </p>
                  </button>
                </HoverActionMenu>
                )}

                {/* Wasser Quick Tile + Hover Menu */}
                {visibilityPrefs.showWaterTracker && (
                <HoverActionMenu
                  menuLabel="Wasseraufnahme Schnellmenü"
                  headerTitle="Wasseraufnahme"
                  position="below"
                  align="center"
                  actions={[
                    {
                      id: 'quick-water-250',
                      label: '+250 ml Glas trinken',
                      meta: '+250',
                      icon: Droplets,
                      accent: 'cyan',
                      onSelect: () => handleAddWater(250, 'Glas Wasser'),
                    },
                    {
                      id: 'quick-water-500',
                      label: '+500 ml Flasche',
                      meta: '+500',
                      icon: Droplets,
                      accent: 'emerald',
                      onSelect: () => handleAddWater(500, 'Trinkflasche'),
                    },
                    {
                      id: 'quick-water-open',
                      label: 'Routinen & Wasser öffnen',
                      icon: Sunrise,
                      accent: 'cyan',
                      onSelect: () => setTodayTab('routines'),
                    },
                  ]}
                >
                  <button
                    type="button"
                    onClick={() => setTodayTab('routines')}
                    aria-label="Wasseraufnahme und Routinen öffnen"
                    className={`w-full rounded-2xl border px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                      todayTab === 'routines'
                        ? 'bg-cyan-500/12 border-cyan-400/35'
                        : 'bg-[#0D1424]/75 border-white/[0.09] hover:border-white/[0.18]'
                    }`}
                  >
                    <span className="flex items-center gap-1 text-[10px] font-medium text-cyan-300">
                      <Droplets className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">Wasser</span>
                    </span>
                    <p className="font-mono tabular-nums text-xs font-bold text-white mt-0.5 truncate">
                      {water.intakeMl.toLocaleString('de-DE')} ml
                    </p>
                    <p className="text-[10px] font-mono tabular-nums text-slate-400 truncate">
                      Ziel {(water.goalMl / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} L
                    </p>
                  </button>
                </HoverActionMenu>
                )}

                {/* Fasten & Befinden Quick Tile + Hover Menu */}
                {(visibilityPrefs.showFastingTracker || visibilityPrefs.showDailyMood) && (
                <HoverActionMenu
                  menuLabel="Fasten und Befinden Schnellmenü"
                  headerTitle={
                    visibilityPrefs.showFastingTracker && visibilityPrefs.showDailyMood
                      ? 'Fasten & Befinden'
                      : visibilityPrefs.showFastingTracker
                        ? 'Fasten'
                        : 'Tagesbefinden'
                  }
                  position="below"
                  align="right"
                  actions={[
                    ...(visibilityPrefs.showFastingTracker
                      ? [
                          {
                            id: 'quick-fasting-toggle',
                            label: fastingDays[todayKey]
                              ? 'Fastentag deaktivieren'
                              : 'Heute als Fastentag (16:8)',
                            icon: Flame,
                            accent: 'amber' as const,
                            onSelect: () =>
                              handleToggleTodayFasting(fastingDays[todayKey]?.protocol ?? '16:8'),
                          },
                        ]
                      : []),
                    ...(visibilityPrefs.showDailyMood
                      ? [
                          {
                            id: 'quick-mood-gut',
                            label: 'Befinden: Gut',
                            icon: Smile,
                            accent: 'emerald' as const,
                            onSelect: () => handleRecordTodayMood('gut'),
                          },
                          {
                            id: 'quick-mood-mittel',
                            label: 'Befinden: Mittel',
                            icon: Smile,
                            accent: 'amber' as const,
                            onSelect: () => handleRecordTodayMood('mittel'),
                          },
                        ]
                      : []),
                    {
                      id: 'quick-body-open',
                      label: 'Körper-Tab öffnen',
                      icon: Scale,
                      accent: 'cyan',
                      onSelect: () => setTodayTab('body'),
                    },
                  ]}
                >
                  <button
                    type="button"
                    onClick={() => setTodayTab('body')}
                    aria-label="Fasten und Tagesbefinden öffnen"
                    className={`w-full rounded-2xl border px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      visibilityPrefs.showFastingTracker && fastingDays[todayKey]
                        ? 'bg-amber-500/12 border-amber-400/35'
                        : 'bg-[#0D1424]/75 border-white/[0.09] hover:border-white/[0.18]'
                    }`}
                  >
                    <span className="flex items-center gap-1 text-[10px] font-medium text-amber-300">
                      {visibilityPrefs.showFastingTracker ? (
                        <Flame className="h-3 w-3 shrink-0" aria-hidden="true" />
                      ) : (
                        <Smile className="h-3 w-3 shrink-0" aria-hidden="true" />
                      )}
                      <span className="truncate">
                        {visibilityPrefs.showFastingTracker ? 'Fasten' : 'Befinden'}
                      </span>
                    </span>
                    <p className="font-mono tabular-nums text-xs font-bold text-white mt-0.5 truncate">
                      {visibilityPrefs.showFastingTracker
                        ? fastingDays[todayKey]
                          ? fastingDays[todayKey].protocol
                          : 'Inaktiv'
                        : moodHistory[todayKey]
                          ? MOOD_LABELS[moodHistory[todayKey].mood]
                          : 'Offen'}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate">
                      {visibilityPrefs.showFastingTracker && visibilityPrefs.showDailyMood
                        ? moodHistory[todayKey]
                          ? `Mood: ${MOOD_LABELS[moodHistory[todayKey].mood]}`
                          : 'Check-in offen'
                        : visibilityPrefs.showFastingTracker
                          ? fastingDays[todayKey]
                            ? 'Heute aktiv'
                            : 'Starten'
                          : 'Abend-Check-in'}
                    </p>
                  </button>
                </HoverActionMenu>
                )}
              </div>
              )}

              {/* Zero-Typing 1-Tap Quick-Log Trigger (Mobile-Health-UX) */}
              {effectiveTodayTab !== 'reflection' && (
                <button
                  type="button"
                  onClick={() => setQuickLogOpen(true)}
                  aria-label="Schnellerfassung für Symptom, Blutdruck, Wasser oder Gewicht öffnen"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl bg-[#0D1424]/75 hover:bg-[#111B30] border border-emerald-400/20 hover:border-emerald-400/35 flex items-center justify-between gap-2 text-left transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="h-7 w-7 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 flex items-center justify-center shrink-0">
                      <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-slate-100 truncate">
                        Schnellerfassung
                      </span>
                      <span className="block text-[10.5px] text-slate-400 truncate">
                        Symptom · Blutdruck · Wasser · Gewicht
                      </span>
                    </span>
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-300 bg-emerald-500/12 border border-emerald-400/25 px-2.5 py-1 rounded-xl shrink-0 whitespace-nowrap">
                    + Log
                  </span>
                </button>
              )}

              {/* Overview Segmented Tab Bar with Hover Menus behind every point */}
              {visibleOverviewTabs.length > 1 && (
              <div
                role="tablist"
                aria-label="Hauptübersicht Bereiche"
                className={`grid ${
                  visibleOverviewTabs.length === 5
                    ? 'grid-cols-5'
                    : visibleOverviewTabs.length === 4
                      ? 'grid-cols-4'
                      : visibleOverviewTabs.length === 3
                        ? 'grid-cols-3'
                        : 'grid-cols-2'
                } gap-1 p-1 rounded-2xl bg-[#0D1424]/92 border border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]`}
              >
                <HoverActionMenu
                  menuLabel="Plan Hovermenü"
                  headerTitle="Plan & Einnahme"
                  position="below"
                  align="left"
                  actions={[
                    {
                      id: 'tab-plan-supps',
                      label: 'Heutiger Einnahmeplan',
                      meta: `${todaysSupplements.length}`,
                      icon: Pill,
                      accent: 'emerald',
                      onSelect: () => setTodayTab('plan'),
                    },
                    {
                      id: 'tab-plan-view-mode',
                      label:
                        supplementViewMode === 'cards'
                          ? 'Zur Listenansicht wechseln'
                          : 'Zur Kartenansicht wechseln',
                      icon: supplementViewMode === 'cards' ? List : LayoutGrid,
                      accent: 'cyan',
                      onSelect: () => {
                        setSupplementViewMode((prev) => (prev === 'cards' ? 'list' : 'cards'));
                        setTodayTab('plan');
                      },
                    },
                    {
                      id: 'tab-plan-timeline',
                      label: 'Einnahme-Timeline',
                      icon: CalendarClock,
                      accent: 'cyan',
                      onSelect: () => setActiveTab('schedule'),
                    },
                    {
                      id: 'tab-plan-scan',
                      label: 'Supplement scannen',
                      icon: Camera,
                      accent: 'emerald',
                      onSelect: () => setScanModalOpen(true),
                    },
                  ]}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={effectiveTodayTab === 'plan'}
                    onClick={() => setTodayTab('plan')}
                    className={`w-full min-h-[44px] ${
                      visibleOverviewTabs.length === 5
                        ? 'px-1 py-1.5 flex-col gap-0.5 text-[10px]'
                        : 'px-1.5 flex-row gap-1 text-[11px]'
                    } rounded-xl font-semibold flex items-center justify-center transition-all whitespace-nowrap ${
                      effectiveTodayTab === 'plan'
                        ? 'bg-emerald-500 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Pill className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Plan</span>
                  </button>
                </HoverActionMenu>

                {visibleOverviewTabs.includes('body') && (
                <HoverActionMenu
                  menuLabel="Körper Hovermenü"
                  headerTitle="Körper & Balance"
                  position="below"
                  align="center"
                  actions={[
                    {
                      id: 'tab-body-weight',
                      label: 'Gewichtskontrolle',
                      meta:
                        weightStats.latestWeightKg !== null
                          ? `${formatWeightKgDE(weightStats.latestWeightKg)} kg`
                          : undefined,
                      icon: Scale,
                      accent: 'emerald',
                      onSelect: () => setTodayTab('body'),
                    },
                    {
                      id: 'tab-body-fasting',
                      label: 'Fasten-Tage',
                      meta: fastingDays[todayKey]?.protocol ?? 'Offen',
                      icon: Flame,
                      accent: 'amber',
                      onSelect: () => setTodayTab('body'),
                    },
                    {
                      id: 'tab-body-mood',
                      label: 'Tagesende-Smiley',
                      icon: Smile,
                      accent: 'cyan',
                      onSelect: () => setTodayTab('body'),
                    },
                  ]}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={effectiveTodayTab === 'body'}
                    onClick={() => setTodayTab('body')}
                    className={`w-full min-h-[44px] ${
                      visibleOverviewTabs.length === 5
                        ? 'px-1 py-1.5 flex-col gap-0.5 text-[10px]'
                        : 'px-1.5 flex-row gap-1 text-[11px]'
                    } rounded-xl font-semibold flex items-center justify-center transition-all whitespace-nowrap ${
                      effectiveTodayTab === 'body'
                        ? 'bg-emerald-500 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Körper</span>
                  </button>
                </HoverActionMenu>
                )}

                {visibleOverviewTabs.includes('routines') && (
                <HoverActionMenu
                  menuLabel="Routinen Hovermenü"
                  headerTitle="Routinen & Sport"
                  position="below"
                  align="center"
                  actions={[
                    {
                      id: 'tab-rout-water',
                      label: 'Wasseraufnahme (+250 ml)',
                      icon: Droplets,
                      accent: 'cyan',
                      onSelect: () => {
                        handleAddWater(250, 'Glas Wasser');
                        setTodayTab('routines');
                      },
                    },
                    {
                      id: 'tab-rout-morning',
                      label: 'Morgenroutinen',
                      meta: `${Object.keys(routinesCompletedToday).length}/${routines.length}`,
                      icon: Sunrise,
                      accent: 'amber',
                      onSelect: () => setTodayTab('routines'),
                    },
                    {
                      id: 'tab-rout-sport',
                      label: 'Sport & Training',
                      meta: `${sportSessions.length}`,
                      icon: Dumbbell,
                      accent: 'emerald',
                      onSelect: () => setTodayTab('routines'),
                    },
                  ]}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={effectiveTodayTab === 'routines'}
                    onClick={() => setTodayTab('routines')}
                    className={`w-full min-h-[44px] ${
                      visibleOverviewTabs.length === 5
                        ? 'px-1 py-1.5 flex-col gap-0.5 text-[10px]'
                        : 'px-1.5 flex-row gap-1 text-[11px]'
                    } rounded-xl font-semibold flex items-center justify-center transition-all whitespace-nowrap ${
                      effectiveTodayTab === 'routines'
                        ? 'bg-emerald-500 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Dumbbell className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Routinen</span>
                  </button>
                </HoverActionMenu>
                )}

                {visibleOverviewTabs.includes('vitals') && (
                <HoverActionMenu
                  menuLabel="Vital Hovermenü"
                  headerTitle="Vital & Labor"
                  position="below"
                  align="right"
                  actions={[
                    {
                      id: 'tab-vit-health',
                      label: 'Google Health & Xiaomi',
                      icon: Activity,
                      accent: 'cyan',
                      onSelect: () => setHealthImportModalOpen(true),
                    },
                    {
                      id: 'tab-vit-blood',
                      label: 'Blutwerte-Foto scannen',
                      icon: TestTube2,
                      accent: 'emerald',
                      onSelect: () => setBloodworkModalOpen(true),
                    },
                    {
                      id: 'tab-vit-analytics',
                      label: 'Auswertungen & Diagramme',
                      icon: BarChart3,
                      accent: 'emerald',
                      onSelect: () => {
                        setSettingsSubTab('analytics');
                        setActiveTab('settings');
                      },
                    },
                  ]}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={effectiveTodayTab === 'vitals'}
                    onClick={() => setTodayTab('vitals')}
                    className={`w-full min-h-[44px] ${
                      visibleOverviewTabs.length === 5
                        ? 'px-1 py-1.5 flex-col gap-0.5 text-[10px]'
                        : 'px-1.5 flex-row gap-1 text-[11px]'
                    } rounded-xl font-semibold flex items-center justify-center transition-all whitespace-nowrap ${
                      effectiveTodayTab === 'vitals'
                        ? 'bg-emerald-500 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Vital</span>
                  </button>
                </HoverActionMenu>
                )}

                {visibleOverviewTabs.includes('reflection') && (
                <HoverActionMenu
                  menuLabel="Reflexion Hovermenü"
                  headerTitle="Reflexionsraum"
                  position="below"
                  align="right"
                  actions={[
                    {
                      id: 'tab-ref-walk',
                      label: 'Gehen & Freie Assoziation',
                      icon: Feather,
                      accent: 'emerald',
                      onSelect: () => setTodayTab('reflection'),
                    },
                  ]}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={effectiveTodayTab === 'reflection'}
                    onClick={() => setTodayTab('reflection')}
                    className={`w-full min-h-[44px] ${
                      visibleOverviewTabs.length === 5
                        ? 'px-1 py-1.5 flex-col gap-0.5 text-[10px]'
                        : 'px-1.5 flex-row gap-1 text-[11px]'
                    } rounded-xl font-semibold flex items-center justify-center transition-all whitespace-nowrap ${
                      effectiveTodayTab === 'reflection'
                        ? 'bg-emerald-500 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Feather className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Reflexion</span>
                  </button>
                </HoverActionMenu>
                )}
              </div>
              )}

              {/* TAB PANEL 1: PLAN (Timeline Strip + Supplements + Weekly Stats) */}
              {effectiveTodayTab === 'plan' && (
                <div className="space-y-4">
                  {visibilityPrefs.showCompactTimeline && (
                    <IntakeTimelineStrip
                      supplements={todaysSupplements}
                      takenToday={takenToday}
                      sportSessions={visibilityPrefs.showSportPlanner ? sportSessions : []}
                      sportCompletedToday={sportCompletedToday}
                      onToggleTaken={handleToggleTaken}
                      onToggleSportSession={handleToggleSportSession}
                      onOpenFullTimeline={() => setActiveTab('schedule')}
                    />
                  )}

                  <section aria-label="Heutige Supplements" className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2 px-1">
                      <div className="min-w-0">
                        <h2 className="font-display text-sm font-semibold text-slate-100">
                          Heutiger Einnahmeplan
                        </h2>
                        <p className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                          {progress.takenCount}/{todaysSupplements.length} heute fällig
                          {pausedSupplements.length > 0
                            ? ` · ${pausedSupplements.length} pausiert`
                            : ''}
                        </p>
                      </div>

                      {/* Card vs. Compact List View Toggle */}
                      <div
                        role="group"
                        aria-label="Ansichtsmodus Supplements"
                        className="inline-flex items-center p-0.5 rounded-xl bg-[#0D1424]/90 border border-white/[0.1] shrink-0"
                      >
                        <button
                          type="button"
                          onClick={() => setSupplementViewMode('cards')}
                          aria-pressed={supplementViewMode === 'cards'}
                          aria-label="Kartenansicht"
                          className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                            supplementViewMode === 'cards'
                              ? 'bg-emerald-500 text-slate-950 shadow-sm'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Karten</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSupplementViewMode('list')}
                          aria-pressed={supplementViewMode === 'list'}
                          aria-label="Kompakte Listenansicht"
                          className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                            supplementViewMode === 'list'
                              ? 'bg-emerald-500 text-slate-950 shadow-sm'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          <List className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Liste</span>
                        </button>
                      </div>
                    </div>

                    {/* Quick Status Filter + Bulk Mark-All-Taken */}
                    {todaysSupplements.length > 0 && (
                      <div className="flex items-center justify-between gap-2 px-1">
                        <div
                          role="group"
                          aria-label="Supplements nach Status filtern"
                          className="inline-flex items-center gap-1"
                        >
                          {(
                            [
                              { id: 'all', label: `Alle (${todaysSupplements.length})` },
                              {
                                id: 'open',
                                label: `Offen (${todaysSupplements.length - progress.takenCount})`,
                              },
                              { id: 'done', label: `Erledigt (${progress.takenCount})` },
                            ] as const
                          ).map((opt) => {
                            const active = supplementStatusFilter === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setSupplementStatusFilter(opt.id)}
                                aria-pressed={active}
                                className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap ${
                                  active
                                    ? 'bg-white/[0.12] text-white font-semibold'
                                    : 'text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>

                        {todaysSupplements.length - progress.takenCount > 1 && (
                          <button
                            type="button"
                            onClick={handleMarkAllDueTaken}
                            className="min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/12 inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                          >
                            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Alle abhaken</span>
                          </button>
                        )}
                      </div>
                    )}

                    {groupedBySlot.length === 0 ? (
                      <div className="rounded-[24px] bg-[#0D1424]/70 border border-white/[0.08] p-6 text-center space-y-3">
                        <p className="text-sm font-medium text-slate-200">
                          {todaysSupplements.length > 0 && supplementStatusFilter === 'open'
                            ? 'Alle heutigen Supplements sind erledigt'
                            : todaysSupplements.length > 0 && supplementStatusFilter === 'done'
                              ? 'Heute noch keine Einnahme abgehakt'
                              : pausedSupplements.length > 0
                                ? 'Heute stehen keine Supplements auf dem Plan'
                                : 'Noch keine Supplements geplant'}
                        </p>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {todaysSupplements.length > 0
                            ? 'Wechsle oben auf „Alle“, um deinen gesamten Tagesplan anzuzeigen.'
                            : pausedSupplements.length > 0
                              ? 'Deine erfassten Präparate sind für andere Wochentage geplant. Du kannst sie unten einsehen oder in den Einstellungen anpassen.'
                              : 'Scanne Vorder- und Rückseite eines Supplements für eine automatische chronobiologische Einordnung.'}
                        </p>
                        {todaysSupplements.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => setSupplementStatusFilter('all')}
                            className="min-h-[42px] px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-white font-semibold text-xs transition-colors"
                          >
                            Alle anzeigen
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setScanModalOpen(true)}
                            className="min-h-[44px] px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors"
                          >
                            Supplement scannen
                          </button>
                        )}
                      </div>
                    ) : supplementViewMode === 'list' ? (
                      <div className="space-y-2" aria-label="Kompakte Supplement-Liste">
                        {filteredTodaysSupplements.map((item) => (
                          <SupplementCompactRow
                            key={item.id}
                            item={item}
                            takenAt={takenToday[item.id]}
                            onToggleTaken={handleToggleTaken}
                            onDelete={handleDeleteSupplementWithCloud}
                            onEdit={() => {
                              setSettingsSubTab('edit');
                              setActiveTab('settings');
                            }}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {groupedBySlot.map(({ slot, items }) => (
                          <div key={slot.id} className="space-y-2.5">
                            <div className="flex items-center justify-between px-1 text-xs">
                              <span className="font-medium text-slate-300">{slot.label}</span>
                              <span className="font-mono tabular-nums text-[11px] text-slate-500">
                                {slot.windowRange}
                              </span>
                            </div>
                            <div className="space-y-3">
                              {items.map((item) => (
                                <SupplementCard3D
                                  key={item.id}
                                  item={item}
                                  takenAt={takenToday[item.id]}
                                  onToggleTaken={handleToggleTaken}
                                  onDelete={handleDeleteSupplementWithCloud}
                                />
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Collapsible Off-Day Supplements (daysOfWeek) */}
                    {pausedSupplements.length > 0 && (
                      <div className="rounded-2xl bg-[#0D1424]/60 border border-white/[0.08] overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setShowPausedSupplements((prev) => !prev)}
                          aria-expanded={showPausedSupplements}
                          className="w-full min-h-[42px] px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-slate-300 hover:bg-white/[0.03] transition-colors"
                        >
                          <span className="flex items-center gap-2 font-medium">
                            <CalendarDays className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                            <span>Heute pausiert ({pausedSupplements.length})</span>
                          </span>
                          <ChevronDown
                            className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                              showPausedSupplements ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                        {showPausedSupplements && (
                          <div className="px-3.5 pb-3 pt-1 border-t border-white/[0.06] space-y-1.5">
                            {pausedSupplements.map((item) => (
                              <div
                                key={`paused-${item.id}`}
                                className="flex items-center justify-between gap-2 text-[11px] text-slate-400 py-1"
                              >
                                <span className="truncate font-medium text-slate-300">
                                  {item.name}
                                </span>
                                <span className="font-mono text-[10px] text-emerald-300/80 shrink-0">
                                  {formatDaysOfWeekDE(item.daysOfWeek)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </section>

                  {visibilityPrefs.showWeeklyTrend && (
                    <IntakeStatsModule
                      stats={weeklyStats}
                      todayPercentage={progress.percentage}
                    />
                  )}
                </div>
              )}

              {/* TAB PANEL 2: KÖRPER (Gewichtskontrolle + Fasten + Tagesende-Smiley) */}
              {effectiveTodayTab === 'body' && (
                <div className="space-y-4">
                  {visibilityPrefs.showWeightControl && (
                    <WeightControlCard
                      weightState={weightTracker}
                      todayKey={todayKey}
                      onRecordWeight={handleRecordWeight}
                      onUpdateGoal={handleUpdateWeightGoal}
                    />
                  )}

                  <FastingAndMoodSection
                    todayKey={todayKey}
                    fastingDays={fastingDays}
                    moodHistory={moodHistory}
                    showFasting={visibilityPrefs.showFastingTracker}
                    showMood={visibilityPrefs.showDailyMood}
                    onToggleTodayFasting={handleToggleTodayFasting}
                    onChangeTodayFastingProtocol={handleChangeTodayFastingProtocol}
                    onRecordTodayMood={handleRecordTodayMood}
                  />
                </div>
              )}

              {/* TAB PANEL 3: ROUTINEN (Wasseraufnahme + Morgenroutinen + Sport) */}
              {effectiveTodayTab === 'routines' && (
                <div className="space-y-4">
                  {visibilityPrefs.showWaterTracker && (
                    <WaterIntakeCard
                      water={water}
                      onAddWater={handleAddWater}
                      onUndoWater={handleUndoWater}
                      onChangeGoal={handleChangeWaterGoal}
                    />
                  )}

                  {visibilityPrefs.showMorningRoutines && (
                    <MorningRoutineCard
                      routines={routines}
                      completedToday={routinesCompletedToday}
                      onToggleRoutine={handleToggleRoutine}
                      onAddRoutine={handleAddRoutine}
                      onDeleteRoutine={handleDeleteRoutine}
                    />
                  )}

                  {visibilityPrefs.showSportPlanner && (
                    <SportPlanCard
                      sessions={sportSessions}
                      completedToday={sportCompletedToday}
                      onToggleSession={handleToggleSportSession}
                      onAddSession={handleAddSportSession}
                      onDeleteSession={handleDeleteSportSession}
                      onLogSportHydration={handleAddWater}
                    />
                  )}
                </div>
              )}

              {/* TAB PANEL 4: VITAL (Google Health / Xiaomi + Blutwerte-Foto + KI-Berater) */}
              {effectiveTodayTab === 'vitals' && (
                <div className="space-y-4">
                  {visibilityPrefs.showHealthVitals && (
                    <HealthVitalsCard
                      vitals={healthVitals}
                      onOpenImport={() => setHealthImportModalOpen(true)}
                      onOpenBluetoothFitband={() => setBluetoothModalOpen(true)}
                      connectedFitbandName={connectedFitband?.name ?? null}
                      liveFitbandBpm={liveFitbandReading?.bpm ?? null}
                    />
                  )}

                  {/* Recent Quick-Logged Symptoms & Subjective States (Non-Alarmist) */}
                  {symptomLogs.length > 0 && (
                    <section
                      aria-label="Aktuelle Symptom- und Befindens-Logs"
                      className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-medium text-cyan-300/90">
                            Schnellerfassung · Verlauf
                          </p>
                          <h2 className="font-display text-sm font-semibold text-slate-100 mt-0.5">
                            Symptom- &amp; Befindens-Logs
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => setQuickLogOpen(true)}
                          className="min-h-[38px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-slate-200 transition-colors"
                        >
                          + Neu
                        </button>
                      </div>
                      <div className="space-y-2">
                        {symptomLogs.slice(0, 3).map((entry) => {
                          const meta = classifySymptomIntensity(entry.intensity);
                          const toneClass =
                            meta.tone === 'calm'
                              ? 'bg-emerald-500/12 border-emerald-400/25 text-emerald-200'
                              : meta.tone === 'mild'
                                ? 'bg-cyan-500/12 border-cyan-400/25 text-cyan-200'
                                : meta.tone === 'moderate'
                                  ? 'bg-amber-500/12 border-amber-400/25 text-amber-200'
                                  : 'bg-amber-600/18 border-amber-400/35 text-amber-100';
                          return (
                            <div
                              key={entry.id}
                              className="rounded-2xl bg-[#070B14]/70 border border-white/[0.08] p-3 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border text-[11px] font-semibold ${toneClass}`}
                                >
                                  <span className="font-mono tabular-nums">{entry.intensity}/10</span>
                                  <span>{meta.label}</span>
                                </span>
                                <span className="text-[11px] text-slate-400">
                                  {entry.backdateLabel}
                                </span>
                              </div>
                              {entry.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {entry.tags.map((t) => (
                                    <span
                                      key={t}
                                      className="text-[10.5px] text-slate-300 bg-white/[0.05] border border-white/[0.08] px-2 py-0.5 rounded-md"
                                    >
                                      {t}
                                    </span>
                                  ))}
                                </div>
                              )}
                              {entry.note && (
                                <p className="text-xs text-slate-400 leading-relaxed">
                                  {entry.note}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Bloodwork Quick Card */}
                  {visibilityPrefs.showBloodwork && (
                  <section
                    aria-label="Blutwerte per Foto"
                    className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 shadow-[0_20px_42px_-18px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.1)] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-300/90">
                          <TestTube2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Laborbefund · KI-Scan</span>
                        </div>
                        <h2 className="font-display text-base font-semibold text-slate-50 mt-0.5 tracking-tight">
                          Blutwerte per Foto
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setBloodworkModalOpen(true)}
                        className="min-h-[38px] px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-xs font-semibold text-emerald-200 flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                      >
                        <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{bloodwork ? 'Neu scannen' : 'Foto scannen'}</span>
                      </button>
                    </div>

                    {bloodwork ? (
                      <div className="space-y-2">
                        <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                          {bloodwork.labName} · {bloodwork.labDate} · {bloodwork.markers.length} Werte
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {bloodwork.markers.slice(0, 4).map((m) => (
                            <div
                              key={m.id}
                              className="rounded-xl bg-[#070B14]/75 border border-white/[0.08] p-2.5"
                            >
                              <p className="text-[10px] text-slate-400 truncate">{m.name}</p>
                              <p className="font-mono tabular-nums text-xs font-semibold text-white mt-0.5">
                                {m.value} {m.unit}
                              </p>
                              <p
                                className={`text-[10px] mt-0.5 ${
                                  m.status === 'optimal'
                                    ? 'text-emerald-300'
                                    : m.status === 'niedrig'
                                      ? 'text-amber-300'
                                      : 'text-rose-300'
                                }`}
                              >
                                {m.status === 'optimal'
                                  ? 'Optimal'
                                  : m.status === 'niedrig'
                                    ? 'Niedrig'
                                    : 'Erhöht'}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Fotografiere deinen Laborbefund genauso wie deine Supplements – Vitamin D, Ferritin, Magnesium &amp; B12 werden direkt erkannt und ausgewertet.
                      </p>
                    )}
                  </section>
                  )}

                  {visibilityPrefs.showAiAdvisor && (
                    <button
                      type="button"
                      onClick={() => {
                        setSettingsSubTab('advisor');
                        setActiveTab('settings');
                      }}
                      className="w-full min-h-[46px] px-4 rounded-2xl bg-gradient-to-r from-emerald-500/15 via-cyan-500/12 to-indigo-500/15 hover:from-emerald-500/22 hover:to-indigo-500/22 border border-emerald-400/25 text-xs font-semibold text-emerald-100 flex items-center justify-center gap-2 transition-colors"
                    >
                      <Bot className="h-4 w-4 text-emerald-300 shrink-0" aria-hidden="true" />
                      <span>KI-Berater Chat (GPT · Claude · Gemini · Grok) öffnen</span>
                    </button>
                  )}
                </div>
              )}

              {/* TAB PANEL 5: REFLEXION (Psychoanalyse & Freie-Assoziation Sprachraum) */}
              {effectiveTodayTab === 'reflection' && (
                <PsychoanalysisVoiceView
                  session={psychoSession}
                  elapsedSeconds={psychoElapsedSec}
                  hapticsEnabled={settings.hapticsEnabled}
                  onUpdateSession={setPsychoSession}
                  onStartNewSession={handleStartNewPsychoSession}
                  onMinimizeSession={handleMinimizePsychoSession}
                />
              )}
            </motion.div>
          )}

          {activeTab === 'schedule' && (
            <motion.div
              key="tab-schedule"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="pt-1"
            >
              <TimelineView
                supplements={todaysSupplements}
                takenToday={takenToday}
                routines={visibilityPrefs.showMorningRoutines ? routines : []}
                routinesCompletedToday={routinesCompletedToday}
                sportSessions={visibilityPrefs.showSportPlanner ? sportSessions : []}
                sportCompletedToday={sportCompletedToday}
                water={water}
                showWater={visibilityPrefs.showWaterTracker}
                showSport={visibilityPrefs.showSportPlanner}
                onToggleTaken={handleToggleTaken}
                onToggleRoutine={handleToggleRoutine}
                onToggleSportSession={handleToggleSportSession}
              />
            </motion.div>
          )}

          {activeTab === 'reminders' && (
            <motion.div
              key="tab-reminders"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="pt-1"
            >
              <RemindersView
                settings={settings}
                supplements={sortedSupplements}
                onUpdateSettings={handleUpdateSettings}
                onToggleSupplementReminder={handleToggleSupplementReminder}
                onTriggerTestPush={handleTriggerTestPush}
                onOpenEmailPreview={() => setEmailModalOpen(true)}
                onTestHaptics={handleTestHaptics}
                statusFeedback={reminderFeedback}
                backupSlot={
                  <DriveBackupSection
                    buildCurrentPayload={buildCurrentBackupPayload}
                    onRestoreBackup={handleRestoreBackup}
                  />
                }
              />
            </motion.div>
          )}

          {activeTab === 'settings' && (
            <motion.div
              key={`tab-settings-${settingsSubTab}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="pt-1"
            >
              <SettingsView
                initialSubTab={settingsSubTab}
                todayKey={todayKey}
                supplements={sortedSupplements}
                takenToday={takenToday}
                weeklyStats={weeklyStats}
                settings={settings}
                water={water}
                routines={routines}
                routinesCompletedToday={routinesCompletedToday}
                sportSessions={sportSessions}
                sportCompletedToday={sportCompletedToday}
                healthVitals={healthVitals}
                bloodwork={bloodwork}
                fastingDays={fastingDays}
                moodHistory={moodHistory}
                weightTracker={weightTracker}
                updateState={appUpdateState}
                visibilityPrefs={visibilityPrefs}
                onToggleVisibilityPref={handleToggleVisibilityPref}
                onApplyVisibilityPreset={handleApplyVisibilityPreset}
                onUpdateSettings={handleUpdateSettings}
                onChangeWaterGoal={handleChangeWaterGoal}
                onUpdateWeightGoal={handleUpdateWeightGoal}
                onUpdateBodyHeight={handleUpdateBodyHeight}
                onUpdateAppState={handleUpdateAppState}
                onUpdateSupplement={handleUpdateSupplement}
                onDeleteSupplement={handleDeleteSupplementWithCloud}
                onUpdateRoutine={handleUpdateRoutine}
                onDeleteRoutine={handleDeleteRoutine}
                onUpdateSportSession={handleUpdateSportSession}
                onDeleteSportSession={handleDeleteSportSession}
                onApplyVitals={(snap) => setHealthVitals(snap)}
                onOpenBloodworkScan={() => setBloodworkModalOpen(true)}
                onClearBloodwork={() => setBloodwork(null)}
                onOpenBluetoothFitband={() => setBluetoothModalOpen(true)}
                connectedFitbandName={connectedFitband?.name ?? null}
                liveFitbandBpm={liveFitbandReading?.bpm ?? null}
                onOpenBackupTab={() => setActiveTab('reminders')}
                onResetDemo={handleResetDemo}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating Overlays above Bottom Nav: 1-Tap Undo Toast & Minimized Psychoanalysis Session Pill */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[86px] z-30 px-4 flex flex-col gap-2">
        <AnimatePresence>
          {undoToast && (
            <motion.div
              key="undo-toast"
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="pointer-events-auto rounded-2xl bg-[#111B30]/95 backdrop-blur-xl border border-emerald-400/35 px-3.5 py-2.5 shadow-[0_14px_32px_-8px_rgba(0,0,0,0.85)] flex items-center justify-between gap-2.5"
            >
              <span className="text-xs text-slate-100 leading-snug">{undoToast.message}</span>
              <button
                type="button"
                onClick={undoToast.onUndo}
                className="min-h-[36px] px-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 text-xs font-semibold text-emerald-200 inline-flex items-center gap-1 shrink-0 touch-manipulation"
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rückgängig</span>
              </button>
            </motion.div>
          )}

          {isPsychoSessionRunning &&
            (activeTab !== 'today' || effectiveTodayTab !== 'reflection') && (
              <motion.button
                key="minimized-psycho-pill"
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                onClick={() => {
                  setActiveTab('today');
                  setTodayTab('reflection');
                }}
                aria-label="Aktive Reflexions-Sitzung wieder öffnen"
                className="pointer-events-auto w-full min-h-[44px] rounded-2xl bg-[#12161E]/95 backdrop-blur-xl border border-[#8BA89B]/35 px-3.5 py-2 shadow-[0_14px_32px_-8px_rgba(0,0,0,0.85)] flex items-center justify-between gap-2 text-left touch-manipulation"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#8BA89B] animate-pulse shrink-0" />
                  <span className="text-xs font-medium text-[#E5E8EC] truncate">
                    Reflexion aktiv · {formatSessionTimer(psychoElapsedSec)}
                  </span>
                </span>
                <span className="text-[11px] font-semibold text-[#8BA89B] shrink-0">
                  Öffnen
                </span>
              </motion.button>
            )}
        </AnimatePresence>
      </div>

      {/* Floating Glassmorphism Bottom Navigation Bar (Thumb Zone, <= 15% viewport height) */}
      <nav
        aria-label="Hauptnavigation"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-30 px-3 pb-safe pt-2 bg-gradient-to-t from-[#070B14] via-[#070B14]/90 to-transparent"
      >
        <div className="pointer-events-auto mx-auto rounded-[26px] bg-[#0F172A]/88 backdrop-blur-2xl border border-white/[0.12] shadow-[0_18px_42px_-10px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.12)] px-1.5 py-1.5 grid grid-cols-[0.88fr_1fr_1.22fr_1fr_1.02fr] items-center gap-0.5">
          <HoverActionMenu
            menuLabel="Heute Navigation Hovermenü"
            headerTitle="Heute-Bereiche"
            position="above"
            align="left"
            actions={[
              {
                id: 'nav-today-plan',
                label: 'Plan & Supplements',
                icon: Pill,
                accent: 'emerald',
                onSelect: () => {
                  setActiveTab('today');
                  setTodayTab('plan');
                },
              },
              ...(visibleOverviewTabs.includes('body')
                ? [
                    {
                      id: 'nav-today-body',
                      label: 'Körper & Balance',
                      icon: Scale,
                      accent: 'emerald' as const,
                      onSelect: () => {
                        setActiveTab('today');
                        setTodayTab('body');
                      },
                    },
                  ]
                : []),
              ...(visibleOverviewTabs.includes('routines')
                ? [
                    {
                      id: 'nav-today-routines',
                      label: 'Routinen & Aktivität',
                      icon: Dumbbell,
                      accent: 'cyan' as const,
                      onSelect: () => {
                        setActiveTab('today');
                        setTodayTab('routines');
                      },
                    },
                  ]
                : []),
              ...(visibleOverviewTabs.includes('vitals')
                ? [
                    {
                      id: 'nav-today-vitals',
                      label: 'Vital & Labor',
                      icon: Activity,
                      accent: 'cyan' as const,
                      onSelect: () => {
                        setActiveTab('today');
                        setTodayTab('vitals');
                      },
                    },
                  ]
                : []),
            ]}
          >
            <button
              type="button"
              onClick={() => setActiveTab('today')}
              aria-current={activeTab === 'today' ? 'page' : undefined}
              className={`w-full min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                activeTab === 'today'
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Home className="h-[18px] w-[18px]" aria-hidden="true" />
              <span className="text-[10px] font-medium whitespace-nowrap">Heute</span>
            </button>
          </HoverActionMenu>

          <HoverActionMenu
            menuLabel="Timeline Navigation Hovermenü"
            headerTitle="Tages-Timeline"
            position="above"
            align="center"
            actions={[
              {
                id: 'nav-tl-all',
                label: 'Alle Tagespunkte',
                icon: CalendarClock,
                accent: 'cyan',
                onSelect: () => setActiveTab('schedule'),
              },
              {
                id: 'nav-tl-sport',
                label: 'Sport & Einnahme',
                icon: Dumbbell,
                accent: 'emerald',
                onSelect: () => setActiveTab('schedule'),
              },
            ]}
          >
            <button
              type="button"
              onClick={() => setActiveTab('schedule')}
              aria-current={activeTab === 'schedule' ? 'page' : undefined}
              className={`w-full min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                activeTab === 'schedule'
                  ? 'bg-cyan-500/15 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <CalendarClock className="h-[18px] w-[18px]" aria-hidden="true" />
              <span className="text-[10px] font-medium whitespace-nowrap">Timeline</span>
            </button>
          </HoverActionMenu>

          <HoverActionMenu
            menuLabel="Erinnerungen Navigation Hovermenü"
            headerTitle="Erinnerungen & Cloud"
            position="above"
            align="center"
            actions={[
              {
                id: 'nav-rem-view',
                label: 'Push, E-Mail & Haptik',
                icon: Bell,
                accent: 'cyan',
                onSelect: () => setActiveTab('reminders'),
              },
              {
                id: 'nav-rem-push',
                label: 'Test-Push auslösen',
                icon: Bell,
                accent: 'emerald',
                onSelect: () => {
                  void handleTriggerTestPush();
                },
              },
              {
                id: 'nav-rem-drive',
                label: 'Google Drive Backup',
                icon: Cloud,
                accent: 'cyan',
                onSelect: () => setActiveTab('reminders'),
              },
            ]}
          >
            <button
              type="button"
              onClick={() => setActiveTab('reminders')}
              aria-current={activeTab === 'reminders' ? 'page' : undefined}
              className={`w-full min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                activeTab === 'reminders'
                  ? 'bg-cyan-500/15 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
              <span className="text-[10px] font-medium whitespace-nowrap">Erinnerungen</span>
            </button>
          </HoverActionMenu>

          <HoverActionMenu
            menuLabel="Settings Navigation Hovermenü"
            headerTitle="Einstellungen"
            position="above"
            align="right"
            actions={[
              ...(visibilityPrefs.showAiAdvisor
                ? [
                    {
                      id: 'nav-set-ai',
                      label: 'KI-Berater Chat (4 Modelle)',
                      icon: Bot,
                      accent: 'emerald' as const,
                      onSelect: () => {
                        setSettingsSubTab('advisor');
                        setActiveTab('settings');
                      },
                    },
                  ]
                : []),
              {
                id: 'nav-set-analytics',
                label: 'Auswertungen & Diagramme',
                icon: BarChart3,
                accent: 'cyan',
                onSelect: () => {
                  setSettingsSubTab('analytics');
                  setActiveTab('settings');
                },
              },
              {
                id: 'nav-set-edit',
                label: 'Personalisieren & Bearbeiten',
                icon: SlidersHorizontal,
                accent: 'cyan',
                onSelect: () => {
                  setSettingsSubTab('edit');
                  setActiveTab('settings');
                },
              },
              ...(visibilityPrefs.showHealthVitals || visibilityPrefs.showBloodwork
                ? [
                    {
                      id: 'nav-set-import',
                      label: 'Import & Labor',
                      icon: Activity,
                      accent: 'cyan' as const,
                      onSelect: () => {
                        setSettingsSubTab('import');
                        setActiveTab('settings');
                      },
                    },
                  ]
                : []),
              {
                id: 'nav-set-updates',
                label: `Update · v${NEXT_UPCOMING_UPDATE.version}`,
                icon: RefreshCw,
                accent: 'emerald',
                onSelect: () => {
                  setSettingsSubTab('updates');
                  setActiveTab('settings');
                },
              },
            ]}
          >
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              aria-current={activeTab === 'settings' ? 'page' : undefined}
              className={`w-full min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                activeTab === 'settings'
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Settings className="h-[18px] w-[18px]" aria-hidden="true" />
              <span className="text-[10px] font-medium whitespace-nowrap">Settings</span>
            </button>
          </HoverActionMenu>

          <HoverActionMenu
            menuLabel="Scannen Hovermenü"
            headerTitle="Foto-Import"
            position="above"
            align="right"
            actions={[
              {
                id: 'nav-scan-supp',
                label: 'Supplement scannen',
                icon: Camera,
                accent: 'emerald',
                onSelect: () => setScanModalOpen(true),
              },
              ...(visibilityPrefs.showBloodwork
                ? [
                    {
                      id: 'nav-scan-blood',
                      label: 'Blutwerte-Foto scannen',
                      icon: TestTube2,
                      accent: 'cyan' as const,
                      onSelect: () => setBloodworkModalOpen(true),
                    },
                  ]
                : []),
            ]}
          >
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setScanModalOpen(true)}
              aria-label="Neues Supplement per Dual-Foto scannen"
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-slate-950 font-semibold flex flex-col items-center justify-center gap-0.5 shadow-[0_8px_22px_-6px_rgba(16,185,129,0.75)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Plus className="h-[18px] w-[18px] stroke-[2.6]" aria-hidden="true" />
              <span className="text-[10px] font-bold whitespace-nowrap">Scannen</span>
            </motion.button>
          </HoverActionMenu>
        </div>
      </nav>
    </PhoneViewportShell>
    </HoverMenuEnabledContext.Provider>
  );
}
