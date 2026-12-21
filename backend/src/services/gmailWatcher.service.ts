/**
 * Gmail → MiniU real-time pipeline.
 *
 *  New email ─► Gmail ─► Google Pub/Sub topic ─► POST /api/webhooks/gmail
 *                                                     │
 *                     history.list(since last historyId)
 *                                                     ▼
 *                           triage agent (Groq) ─► Postgres
 *                                                     ▼
 *                               Expo push ─► owner's phone
 *
 * If Pub/Sub is not configured, the scheduler polls the same pipeline every few minutes.
 */
import { google } from 'googleapis';
import { env } from '../config/env.js';
import { findUserByEmail, setGmailHistoryId, setGmailWatch, type User } from '../db/users.js';
import { createLogger } from '../lib/logger.js';
import { getUserAuthClient } from '../workspace/oauth.js';
import { getWorkspace } from '../workspace/index.js';
import { notifyUser } from './notification.service.js';
import { triageEmail } from './triage.service.js';

const log = createLogger('gmail-watch');
const inFlight = new Set<string>(); // per-user lock: one sync at a time

const gmailFor = async (userId: string) => google.gmail({ version: 'v1', auth: await getUserAuthClient(userId) });

/** Registers (or renews — watches expire after 7 days) Gmail push notifications for a user. */
export async function startGmailWatch(user: User) {
  const gmail = await gmailFor(user.id);
  if (!env.GMAIL_PUBSUB_TOPIC) {
    // No Pub/Sub: just anchor the history id so polling knows where to start.
    const { data } = await gmail.users.getProfile({ userId: 'me' });
    if (!user.gmail_history_id) await setGmailHistoryId(user.id, data.historyId!);
    return;
  }
  const { data } = await gmail.users.watch({
    userId: 'me',
    requestBody: { topicName: env.GMAIL_PUBSUB_TOPIC, labelIds: ['INBOX'], labelFilterBehavior: 'include' },
  });
  await setGmailWatch(user.id, user.gmail_history_id ?? data.historyId!, new Date(Number(data.expiration)));
  log.info(`Watch active for ${user.email} until ${new Date(Number(data.expiration)).toISOString()}`);
}

/** Pulls every inbox message added since the stored historyId, triages it, and notifies the owner. */
export async function syncMailbox(user: User) {
  if (inFlight.has(user.id)) return;
  inFlight.add(user.id);
  try {
    const gmail = await gmailFor(user.id);
    if (!user.gmail_history_id) {
      const { data } = await gmail.users.getProfile({ userId: 'me' });
      await setGmailHistoryId(user.id, data.historyId!);
      return;
    }

    let newIds: string[] = [];
    let latestHistoryId = user.gmail_history_id;
    try {
      let pageToken: string | undefined;
      do {
        const { data } = await gmail.users.history.list({
          userId: 'me',
          startHistoryId: user.gmail_history_id,
          historyTypes: ['messageAdded'],
          labelId: 'INBOX',
          pageToken,
        });
        for (const h of data.history ?? []) {
          for (const added of h.messagesAdded ?? []) if (added.message?.id) newIds.push(added.message.id);
        }
        latestHistoryId = data.historyId ?? latestHistoryId;
        pageToken = data.nextPageToken ?? undefined;
      } while (pageToken);
    } catch (err: any) {
      if (err?.code === 404) {
        // History id too old — re-anchor and move on.
        const { data } = await gmail.users.getProfile({ userId: 'me' });
        await setGmailHistoryId(user.id, data.historyId!);
        return;
      }
      throw err;
    }

    newIds = [...new Set(newIds)].slice(0, 20); // cap bursts
    const ws = await getWorkspace(user);
    for (const id of newIds) {
      const email = await ws.mail.get(id);
      if (!email) continue;
      const triaged = await triageEmail(user, email);

      const prefs = user.preferences;
      const important = triaged.category === 'urgent' || triaged.category === 'action';
      if (prefs.emailAlerts && (important || !prefs.importantOnly) && triaged.category !== 'promo') {
        await notifyUser(user.id, {
          title: `${triaged.category === 'urgent' ? '🔴 ' : ''}${email.from}`,
          body: triaged.summary,
          data: { screen: 'inbox', id: triaged.id },
        });
      }
    }
    await setGmailHistoryId(user.id, latestHistoryId);
    if (newIds.length) log.info(`Processed ${newIds.length} new email(s) for ${user.email}`);
  } catch (err) {
    log.error(`Sync failed for ${user.email}`, (err as Error).message);
  } finally {
    inFlight.delete(user.id);
  }
}

/** Entry point for the Pub/Sub push webhook. */
export async function handlePubSubPush(body: any) {
  const raw = body?.message?.data;
  if (!raw) return;
  const { emailAddress } = JSON.parse(Buffer.from(raw, 'base64').toString('utf8')) as { emailAddress: string };
  const user = await findUserByEmail(emailAddress);
  if (user && !user.is_demo) await syncMailbox(user);
}
