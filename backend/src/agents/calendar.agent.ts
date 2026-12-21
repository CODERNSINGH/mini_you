/** Calendar agent — agenda, free-slot finding and scheduling (with Google Meet links). */
import { formatDateTime, localDayRange, parseUserDateTime } from '../lib/time.js';
import { obj, type MiniAgent } from './types.js';
import type { CalendarEvent } from '../workspace/index.js';

const view = (e: CalendarEvent, tz: string) => ({
  id: e.id,
  title: e.title,
  start: formatDateTime(e.start, tz),
  end: formatDateTime(e.end, tz),
  startISO: e.start,
  meetLink: e.meetLink,
  location: e.location,
  attendees: e.attendees,
});

/** Finds gaps of at least `minutes` between 9:00 and 19:00 local time on a given day. */
function freeSlots(events: CalendarEvent[], dayFrom: string, minutes: number) {
  const dayStart = new Date(dayFrom).getTime();
  const workStart = dayStart + 9 * 3_600_000;
  const workEnd = dayStart + 19 * 3_600_000;
  const busy = events
    .map((e) => [new Date(e.start).getTime(), new Date(e.end).getTime()] as const)
    .sort((a, b) => a[0] - b[0]);

  const slots: { start: string; end: string }[] = [];
  let cursor = Math.max(workStart, Date.now());
  for (const [s, e] of busy) {
    if (s - cursor >= minutes * 60_000) slots.push({ start: new Date(cursor).toISOString(), end: new Date(s).toISOString() });
    cursor = Math.max(cursor, e);
  }
  if (workEnd - cursor >= minutes * 60_000) slots.push({ start: new Date(cursor).toISOString(), end: new Date(workEnd).toISOString() });
  return slots;
}

export const calendarAgent: MiniAgent = {
  id: 'calendar',
  name: 'Calendar',
  description: 'Manages Google Calendar and Google Meet: agenda, availability, scheduling.',
  tools: [
    {
      name: 'list_events',
      description: 'List calendar events. day_offset 0 = today, 1 = tomorrow; days = how many days to include.',
      parameters: obj({ day_offset: { type: 'integer' }, days: { type: 'integer' } }),
      async run({ day_offset = 0, days = 1 }, { ws, user }) {
        const { from, to } = localDayRange(user.timezone, day_offset, Math.min(days, 14));
        const events = await ws.calendar.list(from, to);
        return events.map((e) => view(e, user.timezone));
      },
    },
    {
      name: 'find_free_slots',
      description: 'Find free time between 9am and 7pm on a given day for a meeting of the given length.',
      parameters: obj({ day_offset: { type: 'integer' }, duration_minutes: { type: 'integer' } }, ['duration_minutes']),
      async run({ day_offset = 0, duration_minutes }, { ws, user }) {
        const { from, to } = localDayRange(user.timezone, day_offset);
        const events = await ws.calendar.list(from, to);
        return freeSlots(events, from, duration_minutes).map((s) => ({
          start: formatDateTime(s.start, user.timezone),
          end: formatDateTime(s.end, user.timezone),
          startISO: s.start,
        }));
      },
    },
    {
      name: 'schedule_meeting',
      description:
        'Create a calendar event and invite attendees. Set with_meet=true to attach a Google Meet link. Times must be ISO 8601 with the user timezone offset.',
      parameters: obj(
        {
          title: { type: 'string' },
          start: { type: 'string', description: 'ISO 8601, e.g. 2026-12-22T15:00:00+05:30' },
          end: { type: 'string' },
          attendees: { type: 'array', items: { type: 'string' }, description: 'Email addresses' },
          description: { type: 'string' },
          with_meet: { type: 'boolean' },
        },
        ['title', 'start', 'end'],
      ),
      async run(args, { ws, user }) {
        const start = parseUserDateTime(args.start, user.timezone);
        const end = parseUserDateTime(args.end, user.timezone);
        if (Number.isNaN(+start) || Number.isNaN(+end) || end <= start) return { error: 'Invalid start/end time' };
        const event = await ws.calendar.create({
          title: args.title,
          start: start.toISOString(),
          end: end.toISOString(),
          attendees: args.attendees,
          description: args.description,
          withMeet: args.with_meet ?? true,
        });
        return { status: 'scheduled', event: view(event, user.timezone) };
      },
    },
  ],
};
