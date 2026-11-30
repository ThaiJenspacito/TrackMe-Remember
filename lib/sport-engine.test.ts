import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_SPORT_SESSIONS,
  calculateHydrationBonusMl,
  calculateSportProgress,
  createSportSession,
} from './sport-engine';

test('calculateHydrationBonusMl scales cleanly by duration and intensity', () => {
  assert.equal(calculateHydrationBonusMl(40, 'moderat'), 350);
  assert.equal(calculateHydrationBonusMl(45, 'intensiv'), 550);
  assert.equal(calculateHydrationBonusMl(20, 'leicht'), 100);
});

test('createSportSession validates title and derives hydration bonus and supplement note', () => {
  assert.equal(
    createSportSession({
      title: '   ',
      category: 'kraft',
      time: '18:00',
      durationMin: 45,
      intensity: 'intensiv',
    }),
    null
  );

  const created = createSportSession({
    title: 'Krafttraining Oberkörper',
    category: 'kraft',
    time: '18:00',
    durationMin: 50,
    intensity: 'intensiv',
  });
  assert.ok(created);
  assert.equal(created.title, 'Krafttraining Oberkörper');
  assert.equal(created.hydrationBonusMl, 600);
  assert.match(created.supplementNote, /Magnesium/);
});

test('calculateSportProgress computes counts, minutes, hydration bonus, and percentage', () => {
  const initial = calculateSportProgress(INITIAL_SPORT_SESSIONS, {});
  assert.equal(initial.totalCount, 2);
  assert.equal(initial.completedCount, 0);
  assert.equal(initial.totalPlannedMinutes, 60);
  assert.equal(initial.extraHydrationMl, 450);

  const doneOne = calculateSportProgress(INITIAL_SPORT_SESSIONS, {
    'sport-zone2-run': '2026-11-30T18:10:00.000Z',
  });
  assert.equal(doneOne.completedCount, 1);
  assert.equal(doneOne.completedMinutes, 40);
  assert.equal(doneOne.percentage, 50);
  assert.equal(doneOne.allDone, false);
});
