import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWeightOverviewStats,
  calculateBmi,
  createInitialWeightState,
  recordWeightForDay,
  updateBodyHeight,
  updateWeightGoal,
} from './weight-engine';

test('createInitialWeightState seeds 6 recent days and leaves today open', () => {
  const ref = new Date('2026-11-30T12:00:00.000Z');
  const state = createInitialWeightState(ref);
  const stats = buildWeightOverviewStats(state, ref);

  assert.equal(Object.keys(state.entries).length, 6);
  assert.equal(stats.todayWeightKg, null);
  assert.equal(stats.latestWeightKg, 76.9);
  assert.equal(stats.delta7DaysKg, -0.7);
  assert.equal(stats.diffToGoalKg, 1.9);
});

test('recordWeightForDay updates today weight, rounds to 0.1 kg, and recalculates trend', () => {
  const ref = new Date('2026-11-30T12:00:00.000Z');
  let state = createInitialWeightState(ref);
  state = recordWeightForDay(state, '2026-11-30', 76.44, 'Morgens nüchtern', ref);

  const stats = buildWeightOverviewStats(state, ref);
  assert.equal(stats.todayWeightKg, 76.4);
  assert.equal(stats.latestWeightKg, 76.4);
  assert.equal(stats.delta7DaysKg, -1.2);
  assert.equal(state.entries['2026-11-30'].note, 'Morgens nüchtern');
});

test('calculateBmi classifies standard German BMI ranges accurately', () => {
  const normal = calculateBmi(75, 178);
  assert.equal(normal.bmi, 23.7);
  assert.equal(normal.label, 'Normalgewicht');

  const under = calculateBmi(54, 178);
  assert.equal(under.label, 'Untergewicht');

  const high = calculateBmi(90, 178);
  assert.equal(high.label, 'Leicht erhöht');
});

test('updateWeightGoal and updateBodyHeight clamp to safe physiological limits', () => {
  const ref = new Date('2026-11-30T12:00:00.000Z');
  let state = createInitialWeightState(ref);
  state = updateWeightGoal(state, 20);
  assert.equal(state.goalKg, 35);

  state = updateBodyHeight(state, 310);
  assert.equal(state.heightCm, 230);
});
