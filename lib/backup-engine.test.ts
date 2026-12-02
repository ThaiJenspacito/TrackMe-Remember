import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_REMINDER_SETTINGS,
  INITIAL_DEMO_SUPPLEMENTS,
  createInitialSeedHistory,
} from './supplement-engine';
import {
  INITIAL_MORNING_ROUTINES,
  INITIAL_WATER_STATE,
} from './wellness-engine';
import {
  createBackupPayload,
  formatBackupFilename,
  parseAndValidateBackupPayload,
  summarizeBackupPayload,
} from './backup-engine';
import {
  getSampleGoogleHealthExportString,
  parseGoogleHealthExport,
} from './health-import-engine';

test('createBackupPayload round-trips through JSON and validates cleanly', () => {
  const fixedDate = new Date(2026, 10, 30, 8, 15);
  const sampleVitals = parseGoogleHealthExport(getSampleGoogleHealthExportString(), fixedDate);
  assert.equal(sampleVitals.ok, true);

  const payload = createBackupPayload({
    supplements: INITIAL_DEMO_SUPPLEMENTS,
    takenToday: { 'demo-iron-vitc': '2026-11-30T07:05:00.000Z' },
    takenDateKey: '2026-11-30',
    historyMap: createInitialSeedHistory(fixedDate),
    settings: DEFAULT_REMINDER_SETTINGS,
    water: INITIAL_WATER_STATE,
    routines: INITIAL_MORNING_ROUTINES,
    routinesCompletedToday: { 'routine-daylight': '2026-11-30T06:50:00.000Z' },
    healthVitals: sampleVitals.ok ? sampleVitals.snapshot : null,
    now: fixedDate,
  });

  const serialized = JSON.stringify(payload);
  const parsed = parseAndValidateBackupPayload(serialized);

  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    const summary = summarizeBackupPayload(parsed.payload);
    assert.equal(summary.supplementCount, 3);
    assert.equal(summary.routineCount, 4);
    assert.equal(summary.waterMl, 500);
    assert.equal(parsed.payload.takenDateKey, '2026-11-30');
    assert.equal(parsed.payload.healthVitals?.bloodPressure.systolic, 118);
    assert.equal(parsed.payload.healthVitals?.bloodOxygen.spo2Percent, 98);
  }
});

test('parseAndValidateBackupPayload rejects invalid JSON or foreign files', () => {
  const invalidJson = parseAndValidateBackupPayload('{broken');
  assert.equal(invalidJson.ok, false);

  const foreignFile = parseAndValidateBackupPayload(
    JSON.stringify({ app: 'other-app', schemaVersion: 1 })
  );
  assert.equal(foreignFile.ok, false);

  const wrongVersion = parseAndValidateBackupPayload(
    JSON.stringify({ app: 'supplement-reminder', schemaVersion: 99 })
  );
  assert.equal(wrongVersion.ok, false);
});

test('formatBackupFilename builds deterministic sortable German-friendly filename', () => {
  const filename = formatBackupFilename(new Date(2026, 10, 30, 9, 5));
  assert.equal(filename, 'supplement-reminder-backup-2026-11-30_09-05.json');
});

test('backup preserves visibilityPrefs, supplementViewMode, and supplement daysOfWeek', () => {
  const customSupplements = INITIAL_DEMO_SUPPLEMENTS.map((item, idx) =>
    idx === 0 ? { ...item, daysOfWeek: [1, 3, 5] as (0 | 1 | 2 | 3 | 4 | 5 | 6)[] } : item
  );

  const payload = createBackupPayload({
    supplements: customSupplements,
    takenToday: {},
    takenDateKey: '2026-12-01',
    historyMap: createInitialSeedHistory(new Date(2026, 11, 1)),
    settings: DEFAULT_REMINDER_SETTINGS,
    water: INITIAL_WATER_STATE,
    routines: INITIAL_MORNING_ROUTINES,
    routinesCompletedToday: {},
    visibilityPrefs: {
      showBioRing: false,
      showQuickStatusStrip: false,
      showCompactTimeline: false,
      showWeightControl: false,
      showFastingTracker: false,
      showDailyMood: false,
      showWaterTracker: true,
      showMorningRoutines: false,
      showSportPlanner: false,
      showHealthVitals: false,
      showBloodwork: true,
      showWeeklyTrend: true,
      showAiAdvisor: true,
      showHoverMenus: false,
      showPsychoanalysisSpace: true,
    },
    supplementViewMode: 'list',
  });

  const parsed = parseAndValidateBackupPayload(JSON.stringify(payload));
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.payload.supplementViewMode, 'list');
    assert.equal(parsed.payload.visibilityPrefs?.showQuickStatusStrip, false);
    assert.equal(parsed.payload.visibilityPrefs?.showHoverMenus, false);
    assert.equal(parsed.payload.visibilityPrefs?.showBloodwork, true);
    assert.deepEqual(parsed.payload.supplements[0].daysOfWeek, [1, 3, 5]);
  }
});
