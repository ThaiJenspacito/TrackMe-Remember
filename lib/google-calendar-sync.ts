import type { SupplementItem } from '@/types/supplement';
import type { MorningRoutineItem } from '@/lib/wellness-engine';
import type { SportSessionItem } from '@/lib/sport-engine';

export type CalendarSyncItemCategory = 'supplement' | 'routine' | 'sport';

export interface CalendarSyncEventItem {
  id: string;
  title: string;
  subtitle: string;
  timeHHMM: string;
  durationMinutes: number;
  reminderMinutesBefore: number;
  category: CalendarSyncItemCategory;
  completedToday: boolean;
  googleCalendarTemplateUrl: string;
}

export interface BuildCalendarSyncItemsInput {
  dateKey: string; // YYYY-MM-DD
  supplements: SupplementItem[];
  takenToday: Record<string, string>;
  routines: MorningRoutineItem[];
  routinesCompletedToday: Record<string, string>;
  sportSessions: SportSessionItem[];
  sportCompletedToday: Record<string, string>;
  leadTimeMinutes: number;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatGoogleDateUtcOrLocal(dateKey: string, timeHHMM: string, addMinutes = 0): string {
  const [yStr, mStr, dStr] = dateKey.split('-');
  const [hStr, minStr] = timeHHMM.split(':');
  const year = Number.parseInt(yStr ?? '2026', 10) || 2026;
  const month = Number.parseInt(mStr ?? '12', 10) || 12;
  const day = Number.parseInt(dStr ?? '3', 10) || 3;
  const hour = Number.parseInt(hStr ?? '8', 10) || 8;
  const minute = Number.parseInt(minStr ?? '0', 10) || 0;

  const totalMin = hour * 60 + minute + addMinutes;
  const finalHour = Math.floor((((totalMin % 1440) + 1440) % 1440) / 60);
  const finalMinute = ((totalMin % 60) + 60) % 60;

  return `${year}${pad2(month)}${pad2(day)}T${pad2(finalHour)}${pad2(finalMinute)}00`;
}

export function buildGoogleCalendarTemplateUrl(params: {
  dateKey: string;
  timeHHMM: string;
  durationMinutes: number;
  title: string;
  details: string;
}): string {
  const start = formatGoogleDateUtcOrLocal(params.dateKey, params.timeHHMM, 0);
  const end = formatGoogleDateUtcOrLocal(
    params.dateKey,
    params.timeHHMM,
    Math.max(10, params.durationMinutes)
  );
  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: params.title,
    dates: `${start}/${end}`,
    details: params.details,
  });
  return `https://calendar.google.com/calendar/render?${query.toString()}`;
}

export function buildCalendarSyncItems(
  input: BuildCalendarSyncItemsInput
): CalendarSyncEventItem[] {
  const items: CalendarSyncEventItem[] = [];

  for (const supp of input.supplements) {
    const title = `💊 ${supp.name} (${supp.dosagePerServing})`;
    const details = `Health Planner Supplement-Erinnerung · ${supp.brand} · ${supp.dosagePerServing}. Chronobiologie: ${supp.whyThisTime}`;
    items.push({
      id: `cal-supp-${supp.id}`,
      title: supp.name,
      subtitle: `${supp.dosagePerServing} · Erinnerung ${input.leadTimeMinutes} Min. vorher`,
      timeHHMM: supp.recommendedTime,
      durationMinutes: 15,
      reminderMinutesBefore: input.leadTimeMinutes,
      category: 'supplement',
      completedToday: Boolean(input.takenToday[supp.id]),
      googleCalendarTemplateUrl: buildGoogleCalendarTemplateUrl({
        dateKey: input.dateKey,
        timeHHMM: supp.recommendedTime,
        durationMinutes: 15,
        title,
        details,
      }),
    });
  }

  for (const routine of input.routines) {
    const title = `🌅 Routine: ${routine.title}`;
    const details = `Health Planner Morgenroutine · ${routine.note}`;
    items.push({
      id: `cal-rout-${routine.id}`,
      title: routine.title,
      subtitle: `Routine · ${routine.note}`,
      timeHHMM: routine.time,
      durationMinutes: 15,
      reminderMinutesBefore: input.leadTimeMinutes,
      category: 'routine',
      completedToday: Boolean(input.routinesCompletedToday[routine.id]),
      googleCalendarTemplateUrl: buildGoogleCalendarTemplateUrl({
        dateKey: input.dateKey,
        timeHHMM: routine.time,
        durationMinutes: 15,
        title,
        details,
      }),
    });
  }

  for (const sport of input.sportSessions) {
    const title = `🏃 Sport: ${sport.title}`;
    const details = `Health Planner Training (${sport.durationMin} Min., +${sport.hydrationBonusMl} ml Hydration) · ${sport.supplementNote}`;
    items.push({
      id: `cal-sport-${sport.id}`,
      title: sport.title,
      subtitle: `Training · ${sport.durationMin} Min. · +${sport.hydrationBonusMl} ml`,
      timeHHMM: sport.time,
      durationMinutes: sport.durationMin,
      reminderMinutesBefore: input.leadTimeMinutes,
      category: 'sport',
      completedToday: Boolean(input.sportCompletedToday[sport.id]),
      googleCalendarTemplateUrl: buildGoogleCalendarTemplateUrl({
        dateKey: input.dateKey,
        timeHHMM: sport.time,
        durationMinutes: sport.durationMin,
        title,
        details,
      }),
    });
  }

  return items.sort((a, b) => a.timeHHMM.localeCompare(b.timeHHMM));
}

export function buildIcsCalendarFileContent(
  dateKey: string,
  items: CalendarSyncEventItem[]
): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Health Planner//Chronobiologie Kalender Sync//DE',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  for (const item of items) {
    const dtStart = formatGoogleDateUtcOrLocal(dateKey, item.timeHHMM, 0);
    const dtEnd = formatGoogleDateUtcOrLocal(
      dateKey,
      item.timeHHMM,
      Math.max(10, item.durationMinutes)
    );
    lines.push(
      'BEGIN:VEVENT',
      `UID:${item.id}-${dateKey}@healthplanner.app`,
      `DTSTAMP:${dtStart}Z`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:${item.title.replace(/[,;\\]/g, ' ')}`,
      `DESCRIPTION:${item.subtitle.replace(/[,;\\]/g, ' ')}`,
      'RRULE:FREQ=DAILY',
      'BEGIN:VALARM',
      `TRIGGER:-PT${Math.max(5, item.reminderMinutesBefore)}M`,
      'ACTION:DISPLAY',
      `DESCRIPTION:Erinnerung: ${item.title.replace(/[,;\\]/g, ' ')}`,
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
