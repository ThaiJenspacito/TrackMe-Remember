import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLast7DaysFastingAndMood,
  createInitialSeedFastingDays,
  createInitialSeedMoodHistory,
  setDailyMoodEntry,
  toggleFastingDay,
  updateFastingProtocolForDay,
} from './fasting-mood-engine';

test('toggleFastingDay adds and removes fasting day cleanly and supports protocol update', () => {
  const fixedNow = new Date(2026, 10, 30, 19, 30);
  const seed = createInitialSeedFastingDays(fixedNow);
  assert.equal(Object.keys(seed).length, 2);

  const added = toggleFastingDay(seed, '2026-11-30', '16:8', fixedNow);
  assert.equal(Boolean(added['2026-11-30']), true);
  assert.equal(added['2026-11-30'].hoursTarget, 16);

  const upgraded = updateFastingProtocolForDay(added, '2026-11-30', '20:4', fixedNow);
  assert.equal(upgraded['2026-11-30'].protocol, '20:4');
  assert.equal(upgraded['2026-11-30'].hoursTarget, 20);

  const removed = toggleFastingDay(upgraded, '2026-11-30', '20:4', fixedNow);
  assert.equal(Boolean(removed['2026-11-30']), false);
});

test('setDailyMoodEntry records gut/mittel/schlecht and aggregates 7-day history', () => {
  const fixedNow = new Date(2026, 10, 30, 21, 0);
  const seedFasting = createInitialSeedFastingDays(fixedNow);
  const seedMood = createInitialSeedMoodHistory(fixedNow);

  const withToday = setDailyMoodEntry(
    seedMood,
    '2026-11-30',
    'gut',
    'Sehr ruhiger Abend',
    fixedNow
  );
  assert.equal(withToday['2026-11-30'].mood, 'gut');
  assert.equal(withToday['2026-11-30'].note, 'Sehr ruhiger Abend');

  const summary = buildLast7DaysFastingAndMood(seedFasting, withToday, fixedNow);
  assert.equal(summary.days.length, 7);
  assert.equal(summary.totalFastingDaysLast7, 2);
  assert.equal(summary.moodCounts.gut, 4);
  assert.equal(summary.moodCounts.mittel, 2);
  assert.equal(summary.moodCounts.schlecht, 0);
});
