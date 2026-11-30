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
