import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_MORNING_ROUTINES,
  INITIAL_WATER_STATE,
  MAX_WATER_GOAL_ML,
  MIN_WATER_GOAL_ML,
  addWaterIntake,
  calculateHydrationProgress,
  calculateRoutineProgress,
  createMorningRoutine,
  undoLastWaterEntry,
  updateWaterGoal,
} from './wellness-engine';

test('water intake adds amounts, calculates progress, and supports undo cleanly', () => {
  const step1 = addWaterIntake(INITIAL_WATER_STATE, 250, 'Glas Wasser');
  assert.equal(step1.intakeMl, 750);
  assert.equal(step1.logs.length, 2);

  const step2 = addWaterIntake(step1, 500, 'Karaffe');
  assert.equal(step2.intakeMl, 1250);
  const progress = calculateHydrationProgress(step2);
  assert.equal(progress.percentage, 50);
  assert.equal(progress.remainingMl, 1250);
  assert.equal(progress.isGoalReached, false);

  const undone = undoLastWaterEntry(step2);
  assert.equal(undone.intakeMl, 750);
  assert.equal(undone.logs.length, 2);
});

test('water goal clamps safely within 1000 ml to 4500 ml in 250 ml increments', () => {
  assert.equal(updateWaterGoal(INITIAL_WATER_STATE, 500).goalMl, MIN_WATER_GOAL_ML);
  assert.equal(updateWaterGoal(INITIAL_WATER_STATE, 6000).goalMl, MAX_WATER_GOAL_ML);
  assert.equal(updateWaterGoal(INITIAL_WATER_STATE, 2750).goalMl, 2750);
});

test('hydration progress marks goal reached at 100%', () => {
  const full = addWaterIntake(INITIAL_WATER_STATE, 2000, 'Tagesmenge');
  const progress = calculateHydrationProgress(full);
  assert.equal(progress.percentage, 100);
  assert.equal(progress.remainingMl, 0);
  assert.equal(progress.isGoalReached, true);
});

test('morning routines calculate completion percentage and validate custom entries', () => {
  assert.equal(INITIAL_MORNING_ROUTINES.length, 4);
  const initial = calculateRoutineProgress(INITIAL_MORNING_ROUTINES, {});
  assert.equal(initial.completedCount, 0);
  assert.equal(initial.percentage, 0);
  assert.equal(initial.allDone, false);

  const half = calculateRoutineProgress(INITIAL_MORNING_ROUTINES, {
    'routine-daylight': '2026-11-30T06:50:00.000Z',
    'routine-water-electrolytes': '2026-11-30T06:55:00.000Z',
  });
  assert.equal(half.completedCount, 2);
  assert.equal(half.percentage, 50);

  assert.equal(createMorningRoutine('   ', '07:10', ''), null);
  const created = createMorningRoutine('10 Min. Dehnen', '07:20', 'Mobilisiert Wirbelsäule');
  assert.ok(created);
  assert.equal(created.title, '10 Min. Dehnen');
  assert.equal(created.time, '07:20');
});
