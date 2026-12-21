/**
 * Email triage agent — runs on every new email (Gmail push) without the user asking.
 * Summarises, classifies and proposes a reply, then stores the result.
 */
import { z } from 'zod';
import { findSummary, insertSummary, type EmailSummary } from '../db/emailSummaries.js';
import { recordAgentRun } from '../db/agentRuns.js';
import type { User } from '../db/users.js';
import { chatJSON } from '../llm/groq.js';
import type { EmailMessage } from '../workspace/index.js';

const TriageSchema = z.object({
  summary: z.string().describe('1–2 sentence summary, what they want + any deadline'),
  category: z.enum(['urgent', 'action', 'fyi', 'promo']),
  priority: z.number().int().min(1).max(3),
  suggested_reply: z.string().nullable(),
});

const SYSTEM = `You are MiniU's email triage agent. Given one email, return JSON:
{
  "summary": "1-2 crisp sentences: who wants what, and by when. No greetings.",
  "category": "urgent" (time-sensitive today / blocking) | "action" (needs a reply or task, not today-critical) | "fyi" (informational, receipts, notifications) | "promo" (marketing, newsletters),
  "priority": 1 (high) | 2 (medium) | 3 (low),
  "suggested_reply": "a short, ready-to-send reply in the user's voice" or null if no reply is needed
}`;

export async function triageEmail(user: User, email: EmailMessage): Promise<EmailSummary> {
  const existing = await findSummary(user.id, email.id);
  if (existing) return existing;

  const started = Date.now();
  const result = await chatJSON(
    TriageSchema,
    SYSTEM,
    `User: ${user.name ?? user.email}\nFrom: ${email.from} <${email.fromEmail}>\nSubject: ${email.subject}\nDate: ${email.date}\n\n${email.body || email.snippet}`.slice(0, 6000),
  );

  const row = await insertSummary(user.id, {
    gmail_message_id: email.id,
    thread_id: email.threadId,
    from_name: email.from,
    from_email: email.fromEmail,
    subject: email.subject,
    summary: result.summary,
    category: result.category,
    priority: result.priority,
    suggested_reply: result.suggested_reply,
    received_at: new Date(email.date),
  });

  void recordAgentRun(user.id, {
    agent: 'inbox',
    trigger: 'email',
    status: 'ok',
    summary: `Triaged "${email.subject}" → ${result.category}`,
    durationMs: Date.now() - started,
  });
  return row!;
}
