import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMenuHoverContexts } from './menu-hover-context';
import { INITIAL_DEMO_SUPPLEMENTS } from './supplement-engine';

test('buildMenuHoverContexts produces rich German live context summaries for all menu zones', () => {
  const ctx = buildMenuHoverContexts({
    takenCount: 1,
    totalSupplementsCount: 3,
    dailyPercentage: 33,
    nextDueSupplement: INITIAL_DEMO_SUPPLEMENTS[1],
    synergyCount: 3,
    resolvedConflictCount: 1,
    latestWeightKg: 76.9,
    weightGoalKg: 75.0,
    delta7DaysKg: -0.7,
    fastingProtocolToday: '16:8',
    moodLabelToday: 'Gut',
    waterIntakeMl: 500,
    waterGoalMl: 2500,
    routinesDoneCount: 1,
    routinesTotalCount: 3,
    sportDoneCount: 0,
    sportTotalCount: 2,
    restingBpm: 62,
    systolic: 118,
    diastolic: 76,
    bloodworkMarkersCount: 4,
    symptomLogsCount: 2,
    psychoEntriesCount: 3,
    psychoElapsedLabel: '04:12',
    isPsychoRunning: true,
    connectedFitbandName: null,
    liveFitbandBpm: null,
    firebaseUserDisplay: null,
    lastSyncedLabel: null,
    remindersEnabledCount: 3,
    nextUpdateVersion: '1.5.0',
  });

  // Categories
  assert.equal(ctx.categories.plan.badge, '1/3');
  assert.ok(ctx.categories.plan.summary.includes('2 Einnahmen heute offen'));
  assert.ok(ctx.categories.plan.detail?.includes(INITIAL_DEMO_SUPPLEMENTS[1].name));

  assert.equal(ctx.categories.body.tone, 'amber');
  assert.ok(ctx.categories.body.summary.includes('16:8'));
  assert.ok(ctx.categories.body.summary.includes('Gut'));

  assert.equal(ctx.categories.routines.tone, 'sky');
  assert.ok(ctx.categories.routines.detail?.includes('2.000 ml'));

  assert.equal(ctx.categories.vitals.tone, 'rose');
  assert.equal(ctx.categories.vitals.badge, '62 bpm');
  assert.ok(ctx.categories.vitals.detail?.includes('118/76 mmHg'));

  assert.equal(ctx.categories.reflection.tone, 'indigo');
  assert.equal(ctx.categories.reflection.badge, '04:12');

  // Header & Bottom Nav
  assert.equal(ctx.header.cloud.badge, 'Lokal');
  assert.equal(ctx.bottomNav.today.badge, '33%');
  assert.equal(ctx.bottomNav.reminders.badge, '3 aktiv');
});
