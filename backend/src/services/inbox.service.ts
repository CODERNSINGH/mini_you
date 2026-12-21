/**
 * Inbox overview — recent emails joined with their AI summaries.
 * Any email without a summary yet is triaged on the fly (bounded concurrency).
 */
import { listSummaries, type EmailSummary } from '../db/emailSummaries.js';
import type { User } from '../db/users.js';
import { getWorkspace } from '../workspace/index.js';
import { triageEmail } from './triage.service.js';

const ORDER = { urgent: 0, action: 1, fyi: 2, promo: 3 } as const;

export async function inboxOverview(user: User, { max = 15 } = {}) {
  const ws = await getWorkspace(user);
  const emails = await ws.mail.listRecent(max);
  const known = new Map((await listSummaries(user.id, { limit: 100 })).map((s) => [s.gmail_message_id, s]));

  const items: (EmailSummary & { unread: boolean })[] = [];
  const pending = emails.filter((e) => !known.has(e.id));
  // Triage new emails 3 at a time to stay well inside Groq free-tier rate limits.
  for (let i = 0; i < pending.length; i += 3) {
    const batch = await Promise.all(pending.slice(i, i + 3).map((e) => triageEmail(user, e).catch(() => null)));
    batch.forEach((s) => s && known.set(s.gmail_message_id, s));
  }
  for (const e of emails) {
    const s = known.get(e.id);
    if (s) items.push({ ...s, unread: e.unread });
  }
  items.sort((a, b) => ORDER[a.category] - ORDER[b.category] || +new Date(b.received_at) - +new Date(a.received_at));
  return { items, unread: emails.filter((e) => e.unread).length };
}
