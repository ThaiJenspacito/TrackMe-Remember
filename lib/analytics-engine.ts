import type { SupplementItem, TakenTodayMap } from '@/types/supplement';
import type { WeeklyIntakeStats } from '@/types/supplement-stats';
import type {
  MorningRoutineItem,
  RoutineCompletedMap,
  WaterIntakeState,
} from './wellness-engine';
import {
  calculateHydrationProgress,
  calculateRoutineProgress,
} from './wellness-engine';
import {
  calculateSportProgress,
  type SportCompletedMap,
  type SportSessionItem,
} from './sport-engine';
import type { HealthVitalsSnapshot } from './health-import-engine';
import type { BloodworkReport } from './bloodwork-engine';
import {
  buildLast7DaysFastingAndMood,
  type FastingDaysMap,
  type MoodHistoryMap,
} from './fasting-mood-engine';
import {
  buildWeightOverviewStats,
  formatWeightKgDE,
  type WeightTrackerState,
} from './weight-engine';

export type RecommendationPriority = 'hoch' | 'mittel' | 'optimal';

export interface BioRecommendation {
  id: string;
  title: string;
  detail: string;
  category:
    | 'Supplements'
    | 'Hydration'
    | 'Sport'
    | 'Schlaf & Vitalwerte'
    | 'Blutwerte'
    | 'Fasten & Befinden'
    | 'Gewicht'
    | 'Routine';
  priority: RecommendationPriority;
}

export interface PillarScore {
  id: 'supplements' | 'water' | 'routines' | 'sport';
  label: string;
  percentage: number;
  detail: string;
  accent: 'emerald' | 'cyan' | 'amber';
}

export interface BioAnalyticsReport {
  overallScore: number;
  pillars: PillarScore[];
  effectiveWaterGoalMl: number;
  waterDeficitMl: number;
  sleepBreakdown: {
    deepPct: number;
    remPct: number;
    lightPct: number;
    lightMinutes: number;
  } | null;
  recommendations: BioRecommendation[];
}

export function buildBioAnalyticsReport(params: {
  supplements: SupplementItem[];
  takenToday: TakenTodayMap;
  weeklyStats: WeeklyIntakeStats;
  water: WaterIntakeState;
  routines: MorningRoutineItem[];
  routinesCompletedToday: RoutineCompletedMap;
  sportSessions: SportSessionItem[];
  sportCompletedToday: SportCompletedMap;
  healthVitals: HealthVitalsSnapshot | null;
  bloodwork?: BloodworkReport | null;
  fastingDays?: FastingDaysMap;
  moodHistory?: MoodHistoryMap;
  weightTracker?: WeightTrackerState;
  todayKey?: string;
}): BioAnalyticsReport {
  const takenCount = params.supplements.filter((s) =>
    Boolean(params.takenToday[s.id])
  ).length;
  const suppPct =
    params.supplements.length === 0
      ? 0
      : Math.round((takenCount / params.supplements.length) * 100);

  const waterProg = calculateHydrationProgress(params.water);
  const routineProg = calculateRoutineProgress(
    params.routines,
    params.routinesCompletedToday
  );
  const sportProg = calculateSportProgress(
    params.sportSessions,
    params.sportCompletedToday
  );

  const effectiveWaterGoalMl = params.water.goalMl + sportProg.extraHydrationMl;
  const waterDeficitMl = Math.max(0, effectiveWaterGoalMl - params.water.intakeMl);
  const effectiveWaterPct =
    effectiveWaterGoalMl === 0
      ? 0
      : Math.min(100, Math.round((params.water.intakeMl / effectiveWaterGoalMl) * 100));

  const pillars: PillarScore[] = [
    {
      id: 'supplements',
      label: 'Supplements',
      percentage: suppPct,
      detail: `${takenCount}/${params.supplements.length} heute`,
      accent: 'emerald',
    },
    {
      id: 'water',
      label: 'Hydration',
      percentage: effectiveWaterPct,
      detail: `${params.water.intakeMl.toLocaleString('de-DE')} / ${effectiveWaterGoalMl.toLocaleString('de-DE')} ml`,
      accent: 'cyan',
    },
    {
      id: 'routines',
      label: 'Routinen',
      percentage: routineProg.percentage,
      detail: `${routineProg.completedCount}/${routineProg.totalCount} erledigt`,
      accent: 'emerald',
    },
    {
      id: 'sport',
      label: 'Sport',
      percentage: sportProg.percentage,
      detail: `${sportProg.completedMinutes}/${sportProg.totalPlannedMinutes} Min.`,
      accent: 'amber',
    },
  ];

  const overallScore = Math.round(
    pillars.reduce((acc, p) => acc + p.percentage, 0) / pillars.length
  );

  const sleepBreakdown = params.healthVitals
    ? (() => {
        const total = Math.max(1, params.healthVitals.sleep.totalMinutes);
        const deep = params.healthVitals.sleep.deepMinutes;
        const rem = params.healthVitals.sleep.remMinutes;
        const lightMinutes = Math.max(0, total - deep - rem);
        const deepPct = Math.round((deep / total) * 100);
        const remPct = Math.round((rem / total) * 100);
        const lightPct = Math.max(0, 100 - deepPct - remPct);
        return { deepPct, remPct, lightPct, lightMinutes };
      })()
    : null;

  const recommendations: BioRecommendation[] = [];

  // 1. Hydration + Sport synergy recommendation
  if (waterDeficitMl >= 1000) {
    recommendations.push({
      id: 'rec-hydration-gap',
      title: `Noch ${waterDeficitMl.toLocaleString('de-DE')} ml inklusive Sport-Bedarf offen`,
      detail:
        sportProg.extraHydrationMl > 0
          ? `Dein Basis-Ziel (${params.water.goalMl.toLocaleString('de-DE')} ml) plus +${sportProg.extraHydrationMl} ml für geplante Trainingseinheiten verbessert die Mineralstoff-Resorption deutlich.`
          : `Verteile die restlichen ${waterDeficitMl.toLocaleString('de-DE')} ml gleichmäßig bis 19:00 Uhr, um Schlafunterbrechungen zu vermeiden.`,
      category: 'Hydration',
      priority: 'hoch',
    });
  } else if (waterProg.isGoalReached) {
    recommendations.push({
      id: 'rec-hydration-ok',
      title: 'Tagesziel für Wasseraufnahme erreicht',
      detail:
        'Optimale Zellhydrierung für wasserlösliche Vitamine und Elektrolythaushalt.',
      category: 'Hydration',
      priority: 'optimal',
    });
  }

  // 2. Health Vitals recommendations (Google Health / Xiaomi)
  if (params.healthVitals) {
    const { bloodPressure, sleep, bloodOxygen, heartRate } = params.healthVitals;
    if (sleep.totalMinutes < 420) {
      recommendations.push({
        id: 'rec-sleep-short',
        title: 'Regenerationsfokus nach kurzer Schlafdauer',
        detail:
          'Magnesiumbisglycinat 60 Minuten vor dem Schlafen einnehmen und ab 14:00 Uhr auf Koffein verzichten, um Tiefschlaf und REM-Anteil zu stabilisieren.',
        category: 'Schlaf & Vitalwerte',
        priority: 'hoch',
      });
    } else {
      recommendations.push({
        id: 'rec-sleep-good',
        title: `Starke Schlafarchitektur (${sleep.qualityLabel})`,
        detail: `Mit ${sleep.deepMinutes} Min. Tiefschlaf und ${sleep.remMinutes} Min. REM-Phase sind die Voraussetzungen für Muskelregeneration und Mikronährstoff-Verwertung optimal.`,
        category: 'Schlaf & Vitalwerte',
        priority: 'optimal',
      });
    }

    if (bloodPressure.systolic >= 130 || bloodPressure.diastolic >= 85) {
      recommendations.push({
        id: 'rec-bp-elevated',
        title: `Blutdruck (${bloodPressure.systolic}/${bloodPressure.diastolic} mmHg) beobachten`,
        detail:
          'Moderate Zone-2-Ausdauer, regelmäßiges Magnesium am Abend und Omega-3 zum Frühstück unterstützen gesunde Gefäßwerte.',
        category: 'Schlaf & Vitalwerte',
        priority: 'mittel',
      });
    }

    if (bloodOxygen.spo2Percent < 95 || heartRate.restingBpm > 74) {
      recommendations.push({
        id: 'rec-cardio-load',
        title: 'Belastung moderat steuern',
        detail: `Bei SpO₂ ${bloodOxygen.spo2Percent} % und Ruhepuls ${heartRate.restingBpm} bpm empfiehlt sich heute eher leichtes Mobilitäts- oder lockeres Ausdauertraining.`,
        category: 'Sport',
        priority: 'mittel',
      });
    }
  } else {
    recommendations.push({
      id: 'rec-import-vitals',
      title: 'Google Health oder Xiaomi Vitaldaten verbinden',
      detail:
        'Importiere Blutdruck, Schlaf, SpO₂ und Ruhepuls im Tab „Import & Daten“, um biometrische Supplement- und Trainings-Empfehlungen freizuschalten.',
      category: 'Schlaf & Vitalwerte',
      priority: 'mittel',
    });
  }

  // 3. Supplement weekly streak & chronobiology recommendation
  if (params.weeklyStats.weeklyAveragePercent >= 80) {
    recommendations.push({
      id: 'rec-streak-strong',
      title: `${params.weeklyStats.currentStreakDays}-Tage-Serie & ${params.weeklyStats.weeklyAveragePercent} % Wochen-Konsistenz`,
      detail:
        'Deine konstante Einnahme hält Mikronährstoff-Spiegel (z. B. Vitamin D3, Eisen & Magnesium) stabil im Zielbereich.',
      category: 'Supplements',
      priority: 'optimal',
    });
  } else {
    recommendations.push({
      id: 'rec-streak-boost',
      title: 'Einnahme-Routine mit Push-Erinnerungen festigen',
      detail:
        'Aktiviere Push-Benachrichtigungen für deine Haupt-Zeitfenster, um deine Wochen-Konsistenz über 85 % zu heben.',
      category: 'Supplements',
      priority: 'mittel',
    });
  }

  // 4. Sport & Magnesium timing synergy
  if (sportProg.totalPlannedMinutes > 0 && sportProg.completedCount < sportProg.totalCount) {
    recommendations.push({
      id: 'rec-sport-timing',
      title: `Sporteinheit (${sportProg.totalPlannedMinutes} Min.) im Tagesplan nutzen`,
      detail:
        'Plane Eisen mindestens 2 Stunden vor dem Training ein und ergänze nach dem Sport direkt Wasser + abendliches Magnesium.',
      category: 'Sport',
      priority: 'mittel',
    });
  }

  // 5. Bloodwork lab marker recommendations
  if (params.bloodwork && params.bloodwork.markers.length > 0) {
    const flagged = params.bloodwork.markers.filter((m) => m.status !== 'optimal');
    if (flagged.length > 0) {
      flagged.slice(0, 2).forEach((marker) => {
        recommendations.push({
          id: `rec-blood-${marker.id}`,
          title: `${marker.name}: ${marker.value} ${marker.unit} (${
            marker.status === 'niedrig' ? 'Niedrig' : 'Erhöht'
          })`,
          detail: marker.supplementRecommendation,
          category: 'Blutwerte',
          priority: 'hoch',
        });
      });
    } else {
      recommendations.push({
        id: 'rec-blood-all-optimal',
        title: `Alle ${params.bloodwork.markers.length} erfassten Blutwerte im Optimalbereich`,
        detail:
          'Dein aktueller Supplement- und Lebensstilplan spiegelt sich sehr stabil im Laborbefund wider.',
        category: 'Blutwerte',
        priority: 'optimal',
      });
    }
  }

  // 6. Fasting & End-of-day mood insights
  if (params.fastingDays && params.todayKey && params.fastingDays[params.todayKey]) {
    const f = params.fastingDays[params.todayKey];
    recommendations.push({
      id: 'rec-fasting-active',
      title: `Fastentag (${f.protocol}) aktiv – Timing anpassen`,
      detail:
        'Nimm fettlösliche Supplements wie Vitamin D3 + K2 erst zur ersten Mahlzeit ein und halte deinen Elektrolyt- & Wasserhaushalt hoch.',
      category: 'Fasten & Befinden',
      priority: 'mittel',
    });
  }

  if (params.moodHistory) {
    const summary7 = buildLast7DaysFastingAndMood(
      params.fastingDays ?? {},
      params.moodHistory
    );
    const todayMood = params.todayKey ? params.moodHistory[params.todayKey]?.mood : undefined;
    if (todayMood === 'schlecht' || summary7.moodCounts.schlecht >= 2) {
      recommendations.push({
        id: 'rec-mood-recovery',
        title: 'Regeneration & Schlaf heute priorisieren',
        detail:
          'Dein Befinden-Check-in zeigt Belastung an: Reduziere heute die Trainingsintensität, trinke ausreichend Wasser und nimm abends Magnesiumbisglycinat.',
        category: 'Fasten & Befinden',
        priority: 'hoch',
      });
    }
  }

  // 7. Weight trend insights
  if (params.weightTracker) {
    const wStats = buildWeightOverviewStats(params.weightTracker);
    if (wStats.latestWeightKg !== null && wStats.diffToGoalKg !== null) {
      if (Math.abs(wStats.diffToGoalKg) <= 0.3) {
        recommendations.push({
          id: 'rec-weight-goal-reached',
          title: `Zielgewicht (${formatWeightKgDE(wStats.goalKg)} kg) erreicht`,
          detail: `Mit aktuell ${formatWeightKgDE(wStats.latestWeightKg)} kg (BMI ${wStats.bmi !== null ? formatWeightKgDE(wStats.bmi) : '—'}) bist du direkt im Zielkorridor. Halte Protein, Wasser und Krafttraining konstant.`,
          category: 'Gewicht',
          priority: 'optimal',
        });
      } else if (wStats.delta7DaysKg !== null && wStats.delta7DaysKg < 0 && wStats.diffToGoalKg > 0) {
        recommendations.push({
          id: 'rec-weight-trend-good',
          title: `Gewichtstrend ${formatWeightKgDE(wStats.delta7DaysKg)} kg in 7 Tagen`,
          detail: `Aktuell ${formatWeightKgDE(wStats.latestWeightKg)} kg · noch ${formatWeightKgDE(wStats.diffToGoalKg)} kg bis zum Ziel (${formatWeightKgDE(wStats.goalKg)} kg). Kombiniere deine Fastentage mit ausreichend Wasser und Elektrolyten.`,
          category: 'Gewicht',
          priority: 'optimal',
        });
      }
    }
  }

  const priorityOrder: Record<RecommendationPriority, number> = {
    hoch: 0,
    mittel: 1,
    optimal: 2,
  };

  recommendations.sort(
    (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
  );

  return {
    overallScore,
    pillars,
    effectiveWaterGoalMl,
    waterDeficitMl,
    sleepBreakdown,
    recommendations,
  };
}
