/** AI email summaries repository. */
import { query, queryOne } from './pool.js';

export type EmailCategory = 'urgent' | 'action' | 'fyi' | 'promo';

export interface EmailSummary {
  id: string;
  gmail_message_id: string;
  thread_id: string | null;
  from_name: string | null;
  from_email: string | null;
  subject: string | null;
  summary: string;
  category: EmailCategory;
  priority: number;
  suggested_reply: string | null;
  received_at: Date;
}

export const findSummary = (userId: string, gmailId: string) =>
  queryOne<EmailSummary>('SELECT * FROM email_summaries WHERE user_id = $1 AND gmail_message_id = $2', [userId, gmailId]);

export const insertSummary = (userId: string, s: Omit<EmailSummary, 'id'>) =>
  queryOne<EmailSummary>(
    `INSERT INTO email_summaries
       (user_id, gmail_message_id, thread_id, from_name, from_email, subject, summary, category, priority, suggested_reply, received_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     ON CONFLICT (user_id, gmail_message_id) DO UPDATE SET summary = EXCLUDED.summary
     RETURNING *`,
    [userId, s.gmail_message_id, s.thread_id, s.from_name, s.from_email, s.subject, s.summary, s.category, s.priority, s.suggested_reply, s.received_at],
  );

export const listSummaries = (userId: string, opts: { category?: string; limit?: number } = {}) =>
  query<EmailSummary>(
    `SELECT * FROM email_summaries WHERE user_id = $1 AND ($2::text IS NULL OR category = $2)
     ORDER BY received_at DESC LIMIT $3`,
    [userId, opts.category ?? null, opts.limit ?? 30],
  );

export const summariesSince = (userId: string, since: Date) =>
  query<EmailSummary>(
    'SELECT * FROM email_summaries WHERE user_id = $1 AND received_at >= $2 ORDER BY priority, received_at DESC',
    [userId, since],
  );
