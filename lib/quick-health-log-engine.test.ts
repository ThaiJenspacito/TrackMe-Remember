import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifySymptomIntensity,
  createSymptomLogEntry,
  resolveBackdateTimestamp,
} from './quick-health-log-engine';

test('classifySymptomIntensity clamps values and returns non-alarmist German labels', () => {
  assert.equal(classifySymptomIntensity(-2).clamped, 0);
  assert.equal(classifySymptomIntensity(1).tone, 'calm');
  assert.equal(classifySymptomIntensity(4).tone, 'mild');
  assert.equal(classifySymptomIntensity(6).tone, 'moderate');
  assert.equal(classifySymptomIntensity(9).tone, 'elevated');
  assert.equal(classifySymptomIntensity(15).clamped, 10);
});

test('resolveBackdateTimestamp computes minus_30m, morning, and last_evening cleanly', () => {
  const base = new Date('2026-12-02T14:30:00.000Z');
  const minus30 = resolveBackdateTimestamp('minus_30m', base);
  assert.ok(minus30.displayLabel.startsWith('Vor 30 Min.'));
  assert.equal(new Date(minus30.iso).getTime(), base.getTime() - 30 * 60 * 1000);

  const morning = resolveBackdateTimestamp('morning', base);
  assert.equal(morning.displayLabel, 'Heute Morgen · 08:00');

  const yesterday = resolveBackdateTimestamp('last_evening', base);
  assert.equal(yesterday.displayLabel, 'Gestern Abend · 21:00');
});

test('createSymptomLogEntry normalizes note, tags, and severity label', () => {
  const entry = createSymptomLogEntry({
    intensity: 4,
    tags: ['Müdigkeit', 'Verspannung'],
    note: '  Nach langem Bildschirmtag  ',
    backdatePreset: 'now',
    now: new Date('2026-12-02T14:30:00.000Z'),
  });
  assert.equal(entry.intensity, 4);
  assert.equal(entry.severityLabel, 'Leicht spürbar');
  assert.deepEqual(entry.tags, ['Müdigkeit', 'Verspannung']);
  assert.equal(entry.note, 'Nach langem Bildschirmtag');
});
