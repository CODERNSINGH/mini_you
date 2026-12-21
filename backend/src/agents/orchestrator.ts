/**
 * The MiniU orchestrator — "one prompt away".
 *
 *   user prompt ──► orchestrator LLM (gpt-oss-120b on Groq)
 *                        │  decides which tools to call (function calling)
 *                        ▼
 *        ┌───────── mini agents ─────────┐
 *        Inbox  Calendar  Drive  Docs  Notes
 *        └──────────────┬────────────────┘
 *                       ▼
 *                Workspace (Google / Demo)
 *
 * Every tool call is attributed to its mini agent and logged to `agent_runs`.
 */
import { recordAgentRun } from '../db/agentRuns.js';
import { recentMessages, saveMessage } from '../db/messages.js';
import type { User } from '../db/users.js';
import { runToolLoop, type ChatMessage, type ToolCallRecord } from '../llm/groq.js';
import { createLogger } from '../lib/logger.js';
import { tzOffsetLabel } from '../lib/time.js';
import { getWorkspace } from '../workspace/index.js';
import { TOOL_INDEX, TOOL_SPECS } from './registry.js';

const log = createLogger('orchestrator');

/** Rich, tappable results the app renders under a reply (Meet links, docs, drafts…). */
export interface ChatAction {
  type: 'meeting' | 'doc' | 'sheet' | 'draft' | 'sent' | 'note';
  label: string;
  url?: string;
}

export interface ChatResult {
  reply: string;
  agents: string[];
  actions: ChatAction[];
}

function systemPrompt(user: User) {
  const now = new Date();
  const local = new Intl.DateTimeFormat('en-IN', {
    timeZone: user.timezone,
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(now);

  return `You are MiniU, a calm, sharp personal assistant that works 24/7 across the user's Google Workspace
(Gmail, Calendar, Meet, Drive, Docs, Sheets) plus their notes.

User: ${user.name ?? 'the user'} <${user.email}>
Current local time: ${local} (timezone ${user.timezone}, UTC offset ${tzOffsetLabel(user.timezone)})

How you work:
- Call independent tools in the same step (in parallel) to save time.
- Use tools to get real data. Never invent emails, events, files or email addresses.
- People: find someone's email address from their emails (search_emails "from:name") or event attendees before inviting or emailing them.
- Replies: pass the original email's threadId and use "Re: <original subject>".
- Resolve relative dates ("tomorrow 3pm") using the current local time above; always pass ISO times with offset ${tzOffsetLabel(user.timezone)}.
- Scheduling: check availability with list_events or find_free_slots before booking. Attach a Google Meet link unless told otherwise.
- Email: prefer draft_email. Only call send_email if the user explicitly said to send it now.
- If a request is ambiguous and acting would be risky (sending, inviting people), ask one short clarifying question.

Style:
- Short, scannable answers. Lead with the answer. Use "•" bullets for lists, max ~6 bullets.
- Times like "3:30 PM". No markdown tables, no headings.
- After an action, confirm what you did in one line.`;
}

function toActions(calls: ToolCallRecord[]): ChatAction[] {
  const actions: ChatAction[] = [];
  for (const { name, result } of calls) {
    const r = result as any;
    if (!r || r.error) continue;
    if (name === 'schedule_meeting')
      actions.push({ type: 'meeting', label: `${r.event.title} · ${r.event.start}`, url: r.event.meetLink });
    if (name === 'create_google_doc') actions.push({ type: 'doc', label: 'Open Google Doc', url: r.url });
    if (name === 'create_google_sheet') actions.push({ type: 'sheet', label: 'Open Google Sheet', url: r.url });
    if (name === 'draft_email') actions.push({ type: 'draft', label: 'Draft saved in Gmail' });
    if (name === 'send_email') actions.push({ type: 'sent', label: 'Email sent' });
    if (name === 'save_note') actions.push({ type: 'note', label: `Note saved · ${r.title}` });
  }
  return actions;
}

export async function handleChat(user: User, prompt: string): Promise<ChatResult> {
  const started = Date.now();
  const ws = await getWorkspace(user);
  const history = await recentMessages(user.id, 10);

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt(user) },
    ...history.map((m) => ({ role: m.role, content: m.content }) as ChatMessage),
    { role: 'user', content: prompt },
  ];

  await saveMessage(user.id, 'user', prompt);

  const { reply, calls } = await runToolLoop({
    messages,
    tools: TOOL_SPECS,
    execute: async (name, args) => {
      const entry = TOOL_INDEX.get(name);
      if (!entry) return { error: `Unknown tool ${name}` };
      log.debug(`${entry.agent.id}.${name}`, args);
      return entry.tool.run(args, { user, ws });
    },
  });

  // Attribute work to mini agents (deduped, in call order).
  const agents = [...new Set(calls.map((c) => TOOL_INDEX.get(c.name)?.agent.id).filter(Boolean))] as string[];
  const duration = Date.now() - started;
  for (const agent of agents) {
    const failed = calls.some((c) => TOOL_INDEX.get(c.name)?.agent.id === agent && (c.result as any)?.error);
    void recordAgentRun(user.id, {
      agent,
      trigger: 'chat',
      status: failed ? 'error' : 'ok',
      summary: prompt,
      durationMs: duration,
    });
  }

  const finalReply = reply || "I couldn't come up with an answer — try rephrasing?";
  await saveMessage(user.id, 'assistant', finalReply, agents);
  return { reply: finalReply, agents, actions: toActions(calls) };
}
