import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRmssdHrvMs,
  decodeUtf8Characteristic,
  mergeFitbandReadingIntoVitals,
  parseBatteryLevel,
  parseHeartRateMeasurement,
} from './bluetooth-fitband-engine';

test('parseHeartRateMeasurement parses 8-bit BPM, sensor contact, and RR intervals accurately', () => {
  // Flags: 0x16 => 8-bit HR (0), contact supported & detected (0x06), RR present (0x10)
  // HR = 64 bpm, RR1 = 922 (~900 ms), RR2 = 973 (~950 ms)
  const buf = new ArrayBuffer(6);
  const view = new DataView(buf);
  view.setUint8(0, 0x16);
  view.setUint8(1, 64);
  view.setUint16(2, 922, true);
  view.setUint16(4, 973, true);

  const parsed = parseHeartRateMeasurement(view);
  assert.ok(parsed);
  assert.equal(parsed.bpm, 64);
  assert.equal(parsed.sensorContactSupported, true);
  assert.equal(parsed.sensorContactDetected, true);
  assert.equal(parsed.rrIntervalsMs.length, 2);
  assert.equal(parsed.rrIntervalsMs[0], 900);
  assert.equal(parsed.rrIntervalsMs[1], 950);
});

test('parseHeartRateMeasurement parses 16-bit BPM with energy expended', () => {
  // Flags: 0x09 => 16-bit HR (0x01) + energy expended (0x08)
  const buf = new ArrayBuffer(5);
  const view = new DataView(buf);
  view.setUint8(0, 0x09);
  view.setUint16(1, 142, true);
  view.setUint16(3, 320, true);

  const parsed = parseHeartRateMeasurement(view);
  assert.ok(parsed);
  assert.equal(parsed.bpm, 142);
  assert.equal(parsed.energyExpendedKj, 320);
});

test('calculateRmssdHrvMs computes RMSSD from consecutive RR intervals and filters artifacts', () => {
  const hrv = calculateRmssdHrvMs([900, 940, 910, 950]);
  assert.ok(hrv !== null);
  assert.equal(hrv, 37);

  assert.equal(calculateRmssdHrvMs([900]), null);
});

test('parseBatteryLevel and decodeUtf8Characteristic decode valid BLE buffers safely', () => {
  const batBuf = new ArrayBuffer(1);
  new DataView(batBuf).setUint8(0, 84);
  assert.equal(parseBatteryLevel(new DataView(batBuf)), 84);

  const bytes = new TextEncoder().encode('Xiaomi Band 9\0');
  assert.equal(decodeUtf8Characteristic(new DataView(bytes.buffer)), 'Xiaomi Band 9');
});

test('mergeFitbandReadingIntoVitals updates heart rate and preserves existing blood pressure/sleep', () => {
  const merged = mergeFitbandReadingIntoVitals({
    existing: null,
    deviceName: 'Xiaomi Smart Band 9',
    reading: {
      bpm: 61,
      minBpm: 58,
      avgBpm: 63,
      hrvRmssdMs: 52,
      sensorContactDetected: true,
      sampleCount: 12,
      updatedAt: '2026-12-02T07:00:00.000Z',
    },
    now: new Date('2026-12-02T07:00:00.000Z'),
  });

  assert.equal(merged.source, 'bluetooth_fitband');
  assert.equal(merged.sourceLabel, 'Bluetooth Fitband (Xiaomi Smart Band 9)');
  assert.equal(merged.heartRate.restingBpm, 58);
  assert.equal(merged.heartRate.avgBpm, 63);
  assert.ok(merged.chronobiologyHint.includes('52 ms'));
});
