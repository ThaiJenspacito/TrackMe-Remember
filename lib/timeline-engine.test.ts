import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_DEMO_SUPPLEMENTS } from './supplement-engine';
import { INITIAL_MORNING_ROUTINES, INITIAL_WATER_STATE } from './wellness-engine';
import { INITIAL_SPORT_SESSIONS } from './sport-engine';
import {
  buildIntakeTimeline,
  deriveItemStatus,
  filterTimelineEntries,
  getTimelineProgress,
  parseTimeToMinutes,
} from './timeline-engine';

test('parseTimeToMinutes handles HH:MM cleanly', () => {
  assert.equal(parseTimeToMinutes('06:30'), 390);
  assert.equal(parseTimeToMinutes('21:30'), 1290);
});

test('deriveItemStatus distinguishes completed, due_now, overdue, and upcoming', () => {
  assert.equal(deriveItemStatus(480, 600, true), 'completed');
  assert.equal(deriveItemStatus(610, 600, false), 'due_now');
  assert.equal(deriveItemStatus(480, 600, false), 'overdue');
  assert.equal(deriveItemStatus(900, 600, false), 'upcoming');
});

test('buildIntakeTimeline merges supplements, routines, sport, and water chronologically and filters cleanly', () => {
  const fixedNow = new Date(2026, 10, 30, 8, 15);
  const entries = buildIntakeTimeline({
    supplements: INITIAL_DEMO_SUPPLEMENTS,
    takenToday: { 'demo-iron-vitc': '2026-11-30T06:40:00.000Z' },
    routines: INITIAL_MORNING_ROUTINES,
    routinesCompletedToday: { 'routine-water-electrolytes': '2026-11-30T06:50:00.000Z' },
    sportSessions: INITIAL_SPORT_SESSIONS,
    sportCompletedToday: {},
    water: INITIAL_WATER_STATE,
    now: fixedNow,
  });

  // 3 supplements + 4 routines + 2 sport + 1 initial water log = 10 entries
  assert.equal(entries.length, 10);

  // Strictly non-decreasing minutesOfDay
  for (let i = 1; i < entries.length; i += 1) {
    assert.ok(entries[i].minutesOfDay >= entries[i - 1].minutesOfDay);
  }

  const onlySupps = filterTimelineEntries(entries, 'supplements');
  assert.equal(onlySupps.length, 3);
  assert.equal(onlySupps[0].completed, true);
  assert.equal(onlySupps[1].status, 'due_now');
  assert.equal(onlySupps[2].status, 'upcoming');

  const onlySport = filterTimelineEntries(entries, 'sport');
  assert.equal(onlySport.length, 2);
  assert.equal(onlySport[0].time, '17:30');

  const openOnly = filterTimelineEntries(entries, 'open');
  assert.equal(openOnly.every((e) => !e.completed), true);

  const progress = getTimelineProgress(entries);
  assert.equal(progress.totalCount, 9); // 3 supplements + 4 routines + 2 sport
  assert.equal(progress.completedCount, 2);
});
