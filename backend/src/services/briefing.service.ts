/** Briefing agent — "summary of the day", generated once per day and cached. */
import { z } from 'zod';
import { recordAgentRun } from '../db/agentRuns.js';
import { query, queryOne } from '../db/pool.js';
import type { User } from '../db/users.js';
import { chatJSON } from '../llm/groq.js';
import { formatTime, localDate, localDayRange } from '../lib/time.js';
import { getWorkspace } from '../workspace/index.js';
import { inboxOverview } from './inbox.service.js';

export const BriefingSchema = z.object({
  greeting: z.string(),
  headline: z.string(),
  focus: z.array(z.string()).max(4),
  meetingsNote: z.string(),
  inboxNote: z.string(),
});
export type Briefing = z.infer<typeof BriefingSchema> & {
  date: string;
  stats: { meetings: number; urgent: number; unread: number };
};

export async function getBriefing(user: User, { refresh = false } = {}): Promise<Briefing> {
  const day = localDate(user.timezone);
  if (!refresh) {
    const cached = await queryOne<{ content: Briefing }>('SELECT content FROM briefings WHERE user_id = $1 AND day = $2', [user.id, day]);
    if (cached) return cached.content;
  }

  const started = Date.now();
  const ws = await getWorkspace(user);
  const { from, to } = localDayRange(user.timezone);
  const [events, inbox] = await Promise.all([ws.calendar.list(from, to), inboxOverview(user)]);
  const important = inbox.items.filter((s) => s.category === 'urgent' || s.category === 'action');

  const context = [
    `Today's meetings (${events.length}):`,
    ...events.map((e) => `- ${formatTime(e.start, user.timezone)} ${e.title}${e.meetLink ? ' (Meet)' : ''}`),
    `\nImportant emails (${important.length}):`,
    ...important.map((s) => `- [${s.category}] ${s.from_name}: ${s.summary}`),
  ].join('\n');

  const result = await chatJSON(
    BriefingSchema,
    `You are MiniU writing ${user.name ?? 'the user'}'s daily briefing. Return JSON:
{ "greeting": "Good morning/afternoon/evening, <first name>" based on local hour ${new Date().toLocaleString('en-US', { timeZone: user.timezone, hour: 'numeric', hour12: false })},
  "headline": "one punchy sentence that captures the day",
  "focus": ["2-4 short, concrete priorities, most important first"],
  "meetingsNote": "one sentence about the shape of the calendar",
  "inboxNote": "one sentence about what in the inbox needs attention" }`,
    context,
    { temperature: 0.5 },
  );

  const briefing: Briefing = {
    ...result,
    date: day,
    stats: { meetings: events.length, urgent: important.filter((s) => s.category === 'urgent').length, unread: inbox.unread },
  };
  await query(
    `INSERT INTO briefings (user_id, day, content) VALUES ($1, $2, $3)
     ON CONFLICT (user_id, day) DO UPDATE SET content = EXCLUDED.content, created_at = now()`,
    [user.id, day, briefing],
  );
  void recordAgentRun(user.id, { agent: 'briefing', trigger: 'cron', status: 'ok', summary: result.headline, durationMs: Date.now() - started });
  return briefing;
}
