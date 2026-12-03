import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DASHBOARD_METRIC_CATALOG,
  DEFAULT_DASHBOARD_METRIC_SLOTS,
  normalizeDashboardMetricSlots,
  updateDashboardMetricSlot,
  buildDashboardMetricViewModels,
} from './custom-kpi-dashboard';

test('normalizeDashboardMetricSlots always returns 6 unique valid metric IDs', () => {
  const defaults = normalizeDashboardMetricSlots(null);
  assert.equal(defaults.length, 6);
  assert.deepEqual(defaults, DEFAULT_DASHBOARD_METRIC_SLOTS);

  const partial = normalizeDashboardMetricSlots(['blood_oxygen', 'sport_load', 'blood_oxygen']);
  assert.equal(partial.length, 6);
  assert.equal(new Set(partial).size, 6);
  assert.equal(partial[0], 'blood_oxygen');
  assert.equal(partial[1], 'sport_load');
});

test('updateDashboardMetricSlot swaps when selecting an already-visible metric and replaces when selecting a new one', () => {
  const initial = [...DEFAULT_DASHBOARD_METRIC_SLOTS];
  // Replacing slot 0 with 'sleep_architecture' (not in initial)
  const replaced = updateDashboardMetricSlot(initial, 0, 'sleep_architecture');
  assert.equal(replaced[0], 'sleep_architecture');
  assert.equal(new Set(replaced).size, 6);

  // Selecting 'weight_trend' (currently at index 1) into slot 0 swaps them
  const swapped = updateDashboardMetricSlot(replaced, 0, 'weight_trend');
  assert.equal(swapped[0], 'weight_trend');
  assert.equal(swapped[1], 'sleep_architecture');
  assert.equal(new Set(swapped).size, 6);
});

test('buildDashboardMetricViewModels produces numeric KPIs and chart series for all 12 catalog items', () => {
  const models = buildDashboardMetricViewModels({
    supplementsTakenCount: 2,
    supplementsTotalCount: 3,
    weeklyAdherenceSeries: [67, 100, 100, 100, 100, 100, 67],
    latestWeightKg: 76.9,
    weightDelta7dKg: -0.7,
    weightSeriesKg: [77.6, 77.4, 77.3, 77.1, 77.0, 76.9, 76.9],
    waterIntakeMl: 1250,
    waterGoalMl: 2500,
    fastingProtocolToday: '16:8',
    fastingHoursSeries: [16, 16, 18, 16, 0, 16, 16],
    systolic: 118,
    diastolic: 76,
    restingBpm: 56,
    sleepTotalMinutes: 465,
    sleepDeepMinutes: 98,
    spo2Percent: 98,
    routinesDoneCount: 3,
    routinesTotalCount: 4,
    sportDoneMinutes: 40,
    sportGoalMinutes: 60,
    moodScoreToday: 4.5,
    moodSeries: [4, 4, 4.2, 4.1, 4.4, 4.3, 4.5],
    bloodworkOptimalCount: 4,
    bloodworkTotalCount: 4,
  });

  for (const item of DASHBOARD_METRIC_CATALOG) {
    const vm = models[item.id];
    assert.ok(vm, `Missing view model for ${item.id}`);
    assert.ok(vm.primaryValue.length > 0);
    assert.ok(vm.secondaryValue.length > 0);
    assert.ok(vm.series.length >= 3);
  }

  assert.equal(models.supplements_adherence.primaryValue, '2/3');
  assert.equal(models.supplements_adherence.secondaryValue, '67%');
  assert.equal(models.water_hydration.primaryValue, '1250 ml');
  assert.equal(models.water_hydration.secondaryValue, '50%');
});

test('calculateOverallDayProgress computes overall daily percentage and lit LED segments', async () => {
  const { calculateOverallDayProgress } = await import('./custom-kpi-dashboard');
  const progress = calculateOverallDayProgress({
    supplementsTakenCount: 3,
    supplementsTotalCount: 3,
    waterIntakeMl: 2500,
    waterGoalMl: 2500,
    routinesDoneCount: 2,
    routinesTotalCount: 4,
    sportDoneCount: 1,
    sportTotalCount: 2,
    ledSegmentCount: 20,
  });

  // 1.0*40 + 1.0*25 + 0.5*20 + 0.5*15 = 40 + 25 + 10 + 7.5 = 82.5 -> 83%
  assert.equal(progress.overallPercent, 83);
  assert.equal(progress.totalSegments, 20);
  assert.ok(progress.litSegments >= 16);
  assert.equal(progress.statusLabel, 'Ruhig im Tagesziel');
});
