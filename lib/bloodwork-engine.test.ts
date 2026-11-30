import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSampleBloodworkReport,
  getBloodworkStatusCounts,
  normalizeBloodMarkerStatus,
  normalizeBloodworkAnalysis,
} from './bloodwork-engine';

test('normalizeBloodMarkerStatus maps German and English flags cleanly', () => {
  assert.equal(normalizeBloodMarkerStatus('Niedrig'), 'niedrig');
  assert.equal(normalizeBloodMarkerStatus('low'), 'niedrig');
  assert.equal(normalizeBloodMarkerStatus('Erhöht'), 'erhoeht');
  assert.equal(normalizeBloodMarkerStatus('optimal'), 'optimal');
});

test('normalizeBloodworkAnalysis parses comma decimals and filters invalid markers', () => {
  const fixedDate = new Date(2026, 10, 30, 10, 0);
  const report = normalizeBloodworkAnalysis(
    {
      labName: 'Test-Labor',
      labDate: '2026-11-28',
      markers: [
        {
          name: 'Vitamin D (25-OH)',
          value: '24,5',
          unit: 'ng/ml',
          referenceRange: '30 - 80 ng/ml',
          status: 'niedrig',
        },
        {
          name: 'Ungültig',
          value: 'abc',
        },
        {
          name: 'Magnesium',
          value: 0.88,
          unit: 'mmol/l',
          referenceRange: '0,73 - 1,06 mmol/l',
          status: 'optimal',
        },
      ],
    },
    fixedDate
  );

  assert.ok(report);
  assert.equal(report.markers.length, 2);
  assert.equal(report.markers[0].value, 24.5);
  assert.equal(report.markers[0].status, 'niedrig');
  assert.equal(report.markers[1].status, 'optimal');
});

test('createSampleBloodworkReport produces 5 realistic markers with expected status counts', () => {
  const sample = createSampleBloodworkReport(new Date(2026, 10, 30));
  const counts = getBloodworkStatusCounts(sample);
  assert.equal(sample.markers.length, 5);
  assert.equal(counts.niedrig, 2);
  assert.equal(counts.optimal, 3);
  assert.equal(counts.erhoeht, 0);
});
