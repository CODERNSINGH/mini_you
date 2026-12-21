/** Inbox agent — reads, searches, drafts and (with confirmation) sends email. */
import { formatDateTime } from '../lib/time.js';
import { obj, type MiniAgent } from './types.js';

const brief = (e: any, tz: string) => ({
  id: e.id,
  threadId: e.threadId,
  from: `${e.from} <${e.fromEmail}>`,
  subject: e.subject,
  snippet: e.snippet,
  received: formatDateTime(e.date, tz),
  unread: e.unread,
});

export const inboxAgent: MiniAgent = {
  id: 'inbox',
  name: 'Inbox',
  description: 'Reads, searches, summarises and replies to Gmail.',
  tools: [
    {
      name: 'list_recent_emails',
      description: 'List the most recent emails in the inbox (sender, subject, snippet).',
      parameters: obj({ max: { type: 'integer', description: 'How many, default 10, max 25' } }),
      async run({ max = 10 }, { ws, user }) {
        const emails = await ws.mail.listRecent(Math.min(max, 25));
        return emails.map((e) => brief(e, user.timezone));
      },
    },
    {
      name: 'search_emails',
      description: 'Search Gmail. Supports Gmail operators like from:, subject:, is:unread, newer_than:2d.',
      parameters: obj({ query: { type: 'string' }, max: { type: 'integer' } }, ['query']),
      async run({ query, max = 10 }, { ws, user }) {
        const emails = await ws.mail.search(query, Math.min(max, 25));
        return emails.map((e) => brief(e, user.timezone));
      },
    },
    {
      name: 'read_email',
      description: 'Read the full body of one email by id.',
      parameters: obj({ id: { type: 'string' } }, ['id']),
      async run({ id }, { ws }) {
        return (await ws.mail.get(id)) ?? { error: 'Email not found' };
      },
    },
    {
      name: 'draft_email',
      description: 'Save an email as a Gmail draft (safe — nothing is sent). Use for replies unless the user explicitly asked to send.',
      parameters: obj(
        { to: { type: 'string' }, subject: { type: 'string' }, body: { type: 'string' }, threadId: { type: 'string' } },
        ['to', 'subject', 'body'],
      ),
      async run(args, { ws }) {
        const { id } = await ws.mail.draft(args);
        return { status: 'drafted', draftId: id };
      },
    },
    {
      name: 'send_email',
      description:
        'Send an email immediately. ONLY call this when the user has explicitly confirmed the exact recipient and content in this conversation.',
      parameters: obj(
        { to: { type: 'string' }, subject: { type: 'string' }, body: { type: 'string' }, threadId: { type: 'string' } },
        ['to', 'subject', 'body'],
      ),
      async run(args, { ws }) {
        const { id } = await ws.mail.send(args);
        return { status: 'sent', messageId: id };
      },
    },
  ],
};
