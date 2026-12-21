/** Authenticated app API: profile, chat, briefing, inbox, calendar, agents, notes, devices. */
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { handleChat } from '../agents/orchestrator.js';
import { AGENTS } from '../agents/registry.js';
import { agentRunStats, listAgentRuns } from '../db/agentRuns.js';
import { clearMessages, recentMessages } from '../db/messages.js';
import { createNote, deleteNote, listNotes, updateNote } from '../db/notes.js';
import { savePushToken } from '../db/pushTokens.js';
import { updatePreferences, updateTimezone } from '../db/users.js';
import { notFound } from '../lib/errors.js';
import { localDayRange } from '../lib/time.js';
import { requireAuth } from '../middleware/auth.js';
import { getBriefing } from '../services/briefing.service.js';
import { inboxOverview } from '../services/inbox.service.js';
import { getWorkspace } from '../workspace/index.js';

export const appRouter = Router();
appRouter.use(requireAuth);

// ── Profile & settings ─────────────────────────────────────────────────────
appRouter.get('/me', (req, res) => res.json({ user: req.user }));

appRouter.patch('/me', async (req, res) => {
  const body = z
    .object({
      timezone: z.string().optional(),
      preferences: z
        .object({
          briefingHour: z.number().int().min(0).max(23),
          reminderMinutes: z.number().int().min(1).max(120),
          emailAlerts: z.boolean(),
          importantOnly: z.boolean(),
        })
        .partial()
        .optional(),
    })
    .parse(req.body);
  if (body.timezone && Intl.supportedValuesOf('timeZone').includes(body.timezone)) await updateTimezone(req.user.id, body.timezone);
  const user = body.preferences ? await updatePreferences(req.user.id, body.preferences) : req.user;
  res.json({ user });
});

appRouter.post('/devices', async (req, res) => {
  const { token, platform } = z.object({ token: z.string(), platform: z.enum(['ios', 'android', 'web']) }).parse(req.body);
  await savePushToken(req.user.id, token, platform);
  res.status(204).end();
});

// ── Chat with MiniU ────────────────────────────────────────────────────────
const chatLimiter = rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: true, legacyHeaders: false });

appRouter.post('/chat', chatLimiter, async (req, res) => {
  const { prompt } = z.object({ prompt: z.string().trim().min(1).max(2000) }).parse(req.body);
  res.json(await handleChat(req.user, prompt));
});

appRouter.get('/chat/history', async (req, res) => res.json({ messages: await recentMessages(req.user.id, 50) }));
appRouter.delete('/chat/history', async (req, res) => {
  await clearMessages(req.user.id);
  res.status(204).end();
});

// ── Briefing, inbox, calendar ──────────────────────────────────────────────
appRouter.get('/briefing', async (req, res) => {
  res.json({ briefing: await getBriefing(req.user, { refresh: req.query.refresh === '1' }) });
});

appRouter.get('/inbox', async (req, res) => res.json(await inboxOverview(req.user)));

appRouter.post('/inbox/reply', async (req, res) => {
  const body = z
    .object({ to: z.string().email(), subject: z.string(), body: z.string().min(1), threadId: z.string().optional(), send: z.boolean().default(false) })
    .parse(req.body);
  const ws = await getWorkspace(req.user);
  const result = body.send ? await ws.mail.send(body) : await ws.mail.draft(body);
  res.json({ status: body.send ? 'sent' : 'drafted', id: result.id });
});

appRouter.get('/calendar', async (req, res) => {
  const { day_offset, days } = z
    .object({ day_offset: z.coerce.number().int().default(0), days: z.coerce.number().int().min(1).max(14).default(1) })
    .parse(req.query);
  const { from, to } = localDayRange(req.user.timezone, day_offset, days);
  const ws = await getWorkspace(req.user);
  res.json({ events: await ws.calendar.list(from, to) });
});

// ── Mini agents ────────────────────────────────────────────────────────────
appRouter.get('/agents', async (req, res) => {
  const [stats, runs] = await Promise.all([agentRunStats(req.user.id), listAgentRuns(req.user.id, 20)]);
  const byAgent = new Map(stats.map((s) => [s.agent, s]));
  const background = [
    { id: 'briefing', name: 'Briefing', description: 'Writes your summary of the day every morning.', tools: [] as string[] },
  ];
  const agents = [
    ...AGENTS.map((a) => ({ id: a.id, name: a.name, description: a.description, tools: a.tools.map((t) => t.name) })),
    ...background,
  ].map((a) => ({ ...a, runs: byAgent.get(a.id)?.runs ?? 0, lastRun: byAgent.get(a.id)?.last_run ?? null }));
  res.json({ agents, runs });
});

// ── Notes ──────────────────────────────────────────────────────────────────
const NoteBody = z.object({ title: z.string().trim().min(1).max(200), body: z.string().max(20_000).default('') });

appRouter.get('/notes', async (req, res) => res.json({ notes: await listNotes(req.user.id) }));

appRouter.post('/notes', async (req, res) => {
  const { title, body } = NoteBody.parse(req.body);
  res.status(201).json({ note: await createNote(req.user.id, title, body) });
});

appRouter.patch('/notes/:id', async (req, res) => {
  const patch = NoteBody.partial().parse(req.body);
  const note = await updateNote(req.user.id, String(req.params.id), patch);
  if (!note) throw notFound('Note not found');
  res.json({ note });
});

appRouter.delete('/notes/:id', async (req, res) => {
  await deleteNote(req.user.id, String(req.params.id));
  res.status(204).end();
});

/** Export a note to Google Docs (Keep has no public API, Docs is the durable home). */
appRouter.post('/notes/:id/export', async (req, res) => {
  const note = (await listNotes(req.user.id, 500)).find((n) => n.id === req.params.id);
  if (!note) throw notFound('Note not found');
  const ws = await getWorkspace(req.user);
  const doc = await ws.docs.create(note.title, note.body);
  await updateNote(req.user.id, note.id, { google_doc_id: doc.id });
  res.json({ url: doc.url });
});
