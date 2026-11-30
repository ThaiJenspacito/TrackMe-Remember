import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatSleepDurationDE,
  getSampleGoogleHealthExportString,
  getSampleXiaomiExportString,
  parseGoogleHealthExport,
  parseXiaomiExport,
} from './health-import-engine';

test('parseGoogleHealthExport parses Health Connect JSON sample accurately', () => {
  const res = parseGoogleHealthExport(getSampleGoogleHealthExportString());
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.snapshot.source, 'google_health');
    assert.equal(res.snapshot.bloodPressure.systolic, 118);
    assert.equal(res.snapshot.bloodPressure.diastolic, 76);
    assert.equal(res.snapshot.bloodPressure.statusLabel, 'Optimal');
    assert.equal(res.snapshot.sleep.totalMinutes, 462);
    assert.equal(formatSleepDurationDE(res.snapshot.sleep.totalMinutes), '7 Std. 42 Min.');
    assert.equal(res.snapshot.bloodOxygen.spo2Percent, 98);
    assert.equal(res.snapshot.heartRate.restingBpm, 58);
  }
});

test('parseXiaomiExport parses Mi Fitness / Zepp Life CSV sample accurately', () => {
  const res = parseXiaomiExport(getSampleXiaomiExportString());
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.snapshot.source, 'xiaomi');
    assert.equal(res.snapshot.bloodPressure.systolic, 121);
    assert.equal(res.snapshot.bloodPressure.diastolic, 78);
    // 86 + 214 + 76 = 376 min (short sleep triggers magnesium recovery hint)
    assert.equal(res.snapshot.sleep.totalMinutes, 376);
    assert.equal(res.snapshot.bloodOxygen.spo2Percent, 97);
    assert.equal(res.snapshot.heartRate.restingBpm, 61);
    assert.match(res.snapshot.chronobiologyHint, /Magnesiumbisglycinat/);
  }
});

test('parsers reject empty or unrelated files cleanly', () => {
  assert.equal(parseGoogleHealthExport('').ok, false);
  assert.equal(parseGoogleHealthExport('{"foo":"bar"}').ok, false);
  assert.equal(parseXiaomiExport('col1,col2\na,b').ok, false);
});
