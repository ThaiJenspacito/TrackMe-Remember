import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_DEMO_SUPPLEMENTS,
  buildWeeklyIntakeStats,
  createInitialSeedHistory,
} from './supplement-engine';
import { INITIAL_MORNING_ROUTINES, INITIAL_WATER_STATE } from './wellness-engine';
import { INITIAL_SPORT_SESSIONS } from './sport-engine';
import {
  getSampleGoogleHealthExportString,
  parseGoogleHealthExport,
} from './health-import-engine';
import { buildBioAnalyticsReport } from './analytics-engine';

test('buildBioAnalyticsReport computes 4 pillar scores, effective sport water goal, and sleep breakdown', () => {
  const fixedDate = new Date(2026, 10, 30, 10, 0);
  const vitalsRes = parseGoogleHealthExport(getSampleGoogleHealthExportString(), fixedDate);
  assert.equal(vitalsRes.ok, true);

  const weeklyStats = buildWeeklyIntakeStats(
    createInitialSeedHistory(fixedDate),
    2,
    3,
    fixedDate
  );

  const report = buildBioAnalyticsReport({
    supplements: INITIAL_DEMO_SUPPLEMENTS,
    takenToday: {
      'demo-iron-vitc': '2026-11-30T07:05:00.000Z',
      'demo-d3-k2': '2026-11-30T08:20:00.000Z',
    },
    weeklyStats,
    water: INITIAL_WATER_STATE,
    routines: INITIAL_MORNING_ROUTINES,
    routinesCompletedToday: { 'routine-daylight': '2026-11-30T06:50:00.000Z' },
    sportSessions: INITIAL_SPORT_SESSIONS,
    sportCompletedToday: { 'sport-zone2-run': '2026-11-30T17:50:00.000Z' },
    healthVitals: vitalsRes.ok ? vitalsRes.snapshot : null,
  });

  assert.equal(report.pillars.length, 4);
  assert.equal(report.effectiveWaterGoalMl, 2950); // 2500 base + 450 sport bonus
  assert.ok(report.sleepBreakdown);
  assert.equal(
    report.sleepBreakdown.deepPct +
      report.sleepBreakdown.remPct +
      report.sleepBreakdown.lightPct,
    100
  );
  assert.ok(report.recommendations.length >= 2);
  assert.equal(report.recommendations[0].priority, 'hoch');
});

test('buildBioAnalyticsReport prompts for Google Health / Xiaomi import when no vitals are loaded', () => {
  const fixedDate = new Date(2026, 10, 30, 10, 0);
  const weeklyStats = buildWeeklyIntakeStats(
    createInitialSeedHistory(fixedDate),
    0,
    3,
    fixedDate
  );

  const report = buildBioAnalyticsReport({
    supplements: INITIAL_DEMO_SUPPLEMENTS,
    takenToday: {},
    weeklyStats,
    water: INITIAL_WATER_STATE,
    routines: INITIAL_MORNING_ROUTINES,
    routinesCompletedToday: {},
    sportSessions: [],
    sportCompletedToday: {},
    healthVitals: null,
  });

  assert.equal(report.sleepBreakdown, null);
  assert.ok(report.recommendations.some((r) => r.id === 'rec-import-vitals'));
});
