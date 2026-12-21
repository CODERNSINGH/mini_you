/**
 * The 24/7 heartbeat. Everything MiniU does without being asked is scheduled here.
 *
 *  every minute   → meeting reminders
 *  every 5 min    → Gmail sync (fallback / safety net for Pub/Sub)
 *  every hour     → daily briefing for users whose local briefing hour it is
 *  every 6 hours  → renew Gmail watches (they expire after 7 days)
 *  daily 03:30   → delete demo users older than 2 days
 *  every 13 min   → keep-alive ping so Render's free tier never sleeps (it sleeps after 15)
 */
import cron from 'node-cron';
import { env } from '../config/env.js';
import { listConnectedUsers, purgeOldDemoUsers, type User } from '../db/users.js';
import { createLogger } from '../lib/logger.js';
import { localHour } from '../lib/time.js';
import { getBriefing } from './briefing.service.js';
import { startGmailWatch, syncMailbox } from './gmailWatcher.service.js';
import { notifyUser } from './notification.service.js';
import { sendMeetingReminders } from './reminder.service.js';

const log = createLogger('scheduler');

/** Runs a job for every connected user, isolating failures so one bad account can't stop the rest. */
async function forEachUser(job: string, fn: (u: User) => Promise<unknown>) {
  const users = await listConnectedUsers();
  for (const user of users) {
    try {
      await fn(user);
    } catch (err) {
      log.warn(`${job} failed for ${user.email}: ${(err as Error).message}`);
    }
  }
}

async function dailyBriefing(user: User) {
  if (localHour(user.timezone) !== (user.preferences.briefingHour ?? 8)) return;
  const b = await getBriefing(user, { refresh: true });
  await notifyUser(user.id, { title: `☀️ ${b.greeting}`, body: b.headline, data: { screen: 'home' } });
}

async function renewWatch(user: User) {
  const expiresSoon = !user.gmail_watch_expiry || user.gmail_watch_expiry.getTime() - Date.now() < 24 * 3_600_000;
  if (expiresSoon) await startGmailWatch(user);
}

async function keepAlive() {
  try {
    const res = await fetch(`${env.PUBLIC_URL}/api/health`);
    log.debug(`keep-alive → ${res.status}`);
  } catch (err) {
    log.warn(`keep-alive failed: ${(err as Error).message}`);
  }
}

export function startScheduler() {
  const syncEvery = env.GMAIL_PUBSUB_TOPIC ? '*/15 * * * *' : '*/5 * * * *';

  cron.schedule('* * * * *', () => forEachUser('reminders', sendMeetingReminders), { name: 'reminders', noOverlap: true });
  cron.schedule(syncEvery, () => forEachUser('gmail-sync', syncMailbox), { name: 'gmail-sync', noOverlap: true });
  cron.schedule('0 * * * *', () => forEachUser('briefing', dailyBriefing), { name: 'briefing', noOverlap: true });
  cron.schedule('0 */6 * * *', () => forEachUser('watch-renew', renewWatch), { name: 'watch-renew', noOverlap: true });
  cron.schedule('30 3 * * *', () => purgeOldDemoUsers(), { name: 'demo-cleanup' });
  if (env.KEEP_ALIVE_ENABLED) cron.schedule('*/13 * * * *', keepAlive, { name: 'keep-alive' });

  log.info(`Scheduler started (gmail sync ${syncEvery}, keep-alive ${env.KEEP_ALIVE_ENABLED ? 'on' : 'off'})`);
}
