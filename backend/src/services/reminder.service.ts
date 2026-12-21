/** Reminder agent — pings the owner N minutes before each meeting (once per event). */
import { query } from '../db/pool.js';
import type { User } from '../db/users.js';
import { formatTime } from '../lib/time.js';
import { getWorkspace } from '../workspace/index.js';
import { notifyUser } from './notification.service.js';
import { recordAgentRun } from '../db/agentRuns.js';

export async function sendMeetingReminders(user: User) {
  const lead = user.preferences.reminderMinutes ?? 10;
  const now = Date.now();
  const ws = await getWorkspace(user);
  const events = await ws.calendar.list(new Date(now).toISOString(), new Date(now + (lead + 1) * 60_000).toISOString());

  for (const ev of events) {
    if (new Date(ev.start).getTime() <= now) continue;
    // INSERT ... ON CONFLICT DO NOTHING is our "send exactly once" guarantee.
    const fresh = await query('INSERT INTO reminders_sent (user_id, event_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING event_id', [user.id, ev.id]);
    if (!fresh.length) continue;
    const mins = Math.max(1, Math.round((new Date(ev.start).getTime() - now) / 60_000));
    await notifyUser(user.id, {
      title: `⏰ ${ev.title} in ${mins} min`,
      body: `${formatTime(ev.start, user.timezone)}${ev.meetLink ? ' · Tap to join Google Meet' : ev.location ? ` · ${ev.location}` : ''}`,
      data: { screen: 'calendar', id: ev.id, url: ev.meetLink },
    });
    void recordAgentRun(user.id, { agent: 'calendar', trigger: 'cron', status: 'ok', summary: `Reminded: ${ev.title}` });
  }
}
