import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_DEMO_SUPPLEMENTS,
  buildWeeklyIntakeStats,
  calculateDailyProgress,
  createInitialSeedHistory,
  filterSupplementsForDate,
  formatDaysOfWeekDE,
  groupSupplementsBySlot,
  isSupplementScheduledForDate,
  isTimeInQuietHours,
  normalizeDaysOfWeek,
  normalizeGeminiScanResult,
  optimizeScheduleWithRules,
  toggleWeekdayInSchedule,
} from './supplement-engine';

test('demo seed initializes 3 distinct supplements with chronological slots', () => {
  assert.equal(INITIAL_DEMO_SUPPLEMENTS.length, 3);
  const grouped = groupSupplementsBySlot(INITIAL_DEMO_SUPPLEMENTS);
  assert.equal(grouped.length, 3);
  assert.equal(grouped[0].slot.id, 'morning_fasted');
  assert.equal(grouped[1].slot.id, 'breakfast');
  assert.equal(grouped[2].slot.id, 'before_sleep');
});

test('daily progress calculates counts, percentage, and next due item accurately', () => {
  const emptyProgress = calculateDailyProgress(INITIAL_DEMO_SUPPLEMENTS, {});
  assert.equal(emptyProgress.takenCount, 0);
  assert.equal(emptyProgress.totalCount, 3);
  assert.equal(emptyProgress.percentage, 0);
  assert.equal(emptyProgress.nextDue?.id, 'demo-iron-vitc');

  const partial = calculateDailyProgress(INITIAL_DEMO_SUPPLEMENTS, {
    'demo-iron-vitc': '2026-11-30T07:05:00.000Z',
  });
  assert.equal(partial.takenCount, 1);
  assert.equal(partial.percentage, 33);
  assert.equal(partial.nextDue?.id, 'demo-d3-k2');

  const complete = calculateDailyProgress(INITIAL_DEMO_SUPPLEMENTS, {
    'demo-iron-vitc': '2026-11-30T07:05:00.000Z',
    'demo-d3-k2': '2026-11-30T08:20:00.000Z',
    'demo-magnesium': '2026-11-30T21:35:00.000Z',
  });
  assert.equal(complete.percentage, 100);
  assert.equal(complete.nextDue, null);
});

test('fat-soluble Omega-3 bundles synergistically with existing Vitamin D3+K2 at breakfast', () => {
  const result = optimizeScheduleWithRules(
    {
      name: 'Omega-3 Ultra',
      ingredients: [
        { name: 'Fischöl-Konzentrat', amount: '2000 mg' },
        { name: 'EPA', amount: '800 mg' },
        { name: 'DHA', amount: '600 mg' },
      ],
    },
    INITIAL_DEMO_SUPPLEMENTS
  );

  assert.equal(result.recommendedSlot, 'breakfast');
  assert.equal(result.recommendedTime, '08:15');
  assert.ok(result.synergies.length >= 1);
  assert.match(result.synergies[0].withSupplementName, /Vitamin D3/);
  assert.equal(result.conflictResolution, null);
});

test('Zinc separates from morning Iron by >= 3 hours and produces amber conflict resolution', () => {
  const result = optimizeScheduleWithRules(
    {
      name: 'Zinkbisglycinat 25 mg',
      ingredients: [{ name: 'Zink', amount: '25 mg' }],
    },
    INITIAL_DEMO_SUPPLEMENTS
  );

  assert.equal(result.recommendedSlot, 'dinner');
  assert.equal(result.accentTone, 'amber');
  assert.ok(result.conflictResolution);
  assert.ok(result.conflictResolution.minGapHours >= 3);
  assert.match(result.conflictResolution.withSupplementName, /Eisen/);
});

test('Magnesium schedules before sleep and documents conflict separation from Iron', () => {
  const ironOnly = INITIAL_DEMO_SUPPLEMENTS.filter((s) => s.id === 'demo-iron-vitc');
  const result = optimizeScheduleWithRules(
    {
      name: 'Magnesium Citrat',
      ingredients: [{ name: 'Magnesium', amount: '250 mg' }],
    },
    ironOnly
  );

  assert.equal(result.recommendedSlot, 'before_sleep');
  assert.equal(result.recommendedTime, '21:30');
  assert.ok(result.conflictResolution);
  assert.match(result.conflictResolution.summary, /21:30/);
});

test('B-Vitamins / CoQ10 schedule in morning breakfast slot for chronobiological energy', () => {
  const result = optimizeScheduleWithRules(
    {
      name: 'Vitamin B-Komplex + CoQ10',
      ingredients: [
        { name: 'Vitamin B12', amount: '500 µg' },
        { name: 'CoQ10', amount: '100 mg' },
      ],
    },
    INITIAL_DEMO_SUPPLEMENTS
  );

  assert.equal(result.recommendedSlot, 'breakfast');
});

test('quiet hours correctly handles overnight wrap-around windows', () => {
  assert.equal(isTimeInQuietHours('23:15', '22:30', '06:30'), true);
  assert.equal(isTimeInQuietHours('05:00', '22:30', '06:30'), true);
  assert.equal(isTimeInQuietHours('07:00', '22:30', '06:30'), false);
  assert.equal(isTimeInQuietHours('21:30', '22:30', '06:30'), false);
});

test('normalizeGeminiScanResult safely normalizes dosage forms and merges rule fallback', () => {
  const normalized = normalizeGeminiScanResult(
    {
      name: 'Nordic Bio Omega-3 Ultra',
      brand: 'Nordic Bio',
      dosageForm: 'Weichkapseln' as unknown as 'Softgel',
      dosagePerServing: '2 Softgels',
      ingredients: [{ name: 'EPA', amount: '800 mg' }],
    },
    INITIAL_DEMO_SUPPLEMENTS
  );

  assert.equal(normalized.dosageForm, 'Softgel');
  assert.equal(normalized.recommendedSlot, 'breakfast');
  assert.ok(normalized.whyThisTime.length > 20);
});

test('weekly intake stats computes 5-day streak initially and increments to 6 when today completes', () => {
  const refDate = new Date(2026, 10, 30); // Nov 30, 2026
  const history = createInitialSeedHistory(refDate);

  const beforeTodayDone = buildWeeklyIntakeStats(history, 1, 3, refDate);
  assert.equal(beforeTodayDone.days.length, 7);
  assert.equal(beforeTodayDone.days[6].isToday, true);
  assert.equal(beforeTodayDone.days[6].percentage, 33);
  assert.equal(beforeTodayDone.currentStreakDays, 5);
  assert.equal(beforeTodayDone.completedDaysCount, 5);

  const afterTodayDone = buildWeeklyIntakeStats(history, 3, 3, refDate);
  assert.equal(afterTodayDone.days[6].isComplete, true);
  assert.equal(afterTodayDone.currentStreakDays, 6);
  assert.equal(afterTodayDone.completedDaysCount, 6);
  assert.ok(afterTodayDone.weeklyAveragePercent > beforeTodayDone.weeklyAveragePercent);
});

test('daysOfWeek helpers normalize, prevent empty schedule, filter by weekday, and format in German', () => {
  assert.deepEqual(normalizeDaysOfWeek(undefined), [1, 2, 3, 4, 5, 6, 0]);
  assert.equal(formatDaysOfWeekDE(undefined), 'Täglich');
  assert.equal(formatDaysOfWeekDE([1, 2, 3, 4, 5]), 'Mo–Fr');
  assert.equal(formatDaysOfWeekDE([6, 0]), 'Sa, So');
  assert.equal(formatDaysOfWeekDE([1, 3, 5]), 'Mo, Mi, Fr');

  // Prevents removing the very last active weekday
  assert.deepEqual(toggleWeekdayInSchedule([3], 3), [3]);
  assert.deepEqual(toggleWeekdayInSchedule([1, 3, 5], 3), [1, 5]);
  assert.deepEqual(toggleWeekdayInSchedule([1, 5], 3), [1, 3, 5]);

  // 2026-12-01 is Tuesday (getDay() === 2)
  const tuesday = new Date(2026, 11, 1, 9, 0, 0);
  const monWedFri = { ...INITIAL_DEMO_SUPPLEMENTS[0], daysOfWeek: [1, 3, 5] as Array<0 | 1 | 2 | 3 | 4 | 5 | 6> };
  const daily = { ...INITIAL_DEMO_SUPPLEMENTS[1], daysOfWeek: [1, 2, 3, 4, 5, 6, 0] as Array<0 | 1 | 2 | 3 | 4 | 5 | 6> };

  assert.equal(isSupplementScheduledForDate(monWedFri, tuesday), false);
  assert.equal(isSupplementScheduledForDate(daily, tuesday), true);

  const split = filterSupplementsForDate([monWedFri, daily], tuesday);
  assert.equal(split.scheduledToday.length, 1);
  assert.equal(split.pausedToday.length, 1);
});

