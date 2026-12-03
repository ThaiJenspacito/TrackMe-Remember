import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCalendarSyncItems,
  buildIcsCalendarFileContent,
} from './google-calendar-sync';

test('buildCalendarSyncItems merges supplements, routines, and sport chronologically with Google Calendar URLs', () => {
  const items = buildCalendarSyncItems({
    dateKey: '2026-12-03',
    leadTimeMinutes: 10,
    supplements: [
      {
        id: 's1',
        name: 'Eisenbisglycinat',
        brand: 'BioPure',
        dosageForm: 'Kapsel',
        dosagePerServing: '28 mg',
        servingInstruction: '1 Kapsel',
        ingredients: [],
        additives: [],
        timeSlot: 'morning_fasted',
        recommendedTime: '07:00',
        whyThisTime: 'Morgens nüchtern',
        synergies: [],
        reminderEnabled: true,
        accentTone: 'emerald',
        createdAt: '2026-11-30T07:00:00Z',
      },
    ],
    takenToday: {},
    routines: [
      {
        id: 'r1',
        title: 'Tageslicht-Fokus',
        time: '06:45',
        note: 'Cortisol-Peak',
      },
    ],
    routinesCompletedToday: { r1: '2026-12-03T06:50:00Z' },
    sportSessions: [],
    sportCompletedToday: {},
  });

  assert.equal(items.length, 2);
  assert.equal(items[0]?.timeHHMM, '06:45');
  assert.equal(items[0]?.completedToday, true);
  assert.equal(items[1]?.timeHHMM, '07:00');
  assert.ok(items[1]?.googleCalendarTemplateUrl.includes('calendar.google.com/calendar/render'));

  const ics = buildIcsCalendarFileContent('2026-12-03', items);
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('TRIGGER:-PT10M'));
  assert.ok(ics.includes('RRULE:FREQ=DAILY'));
});
