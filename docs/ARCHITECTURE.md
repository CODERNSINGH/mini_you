# Architecture

This document explains **how MiniU works and why it is built this way**. It's written so that someone new to the codebase can find their way around in about 10 minutes.

## 1. The three loops

MiniU is really three loops sharing one codebase:

| Loop | Trigger | Path |
|---|---|---|
| **Ask** (pull) | User sends a prompt | App → `POST /api/chat` → orchestrator → mini agents → Workspace → Groq → reply |
| **React** (push) | New email arrives | Gmail → Pub/Sub → `POST /api/webhooks/gmail` → `syncMailbox` → triage agent → Postgres → Expo push |
| **Heartbeat** (time) | Cron | `scheduler.ts` → reminders (1 min), Gmail sync (5 min), briefing (hourly check), watch renewal (6 h), keep-alive (13 min) |

## 2. Orchestrator and mini agents

```
backend/src/agents/
├── types.ts            Tool + MiniAgent contracts
├── inbox.agent.ts      list_recent_emails, search_emails, read_email, draft_email, send_email
├── calendar.agent.ts   list_events, find_free_slots, schedule_meeting
├── drive.agent.ts      search_drive
├── docs.agent.ts       create_google_doc, create_google_sheet, append_sheet_rows
├── notes.agent.ts      save_note, list_notes
├── registry.ts         AGENTS[] → TOOL_SPECS (for the LLM) + TOOL_INDEX (for dispatch)
└── orchestrator.ts     system prompt, history, tool loop, attribution, logging
```

**Why one orchestrator with grouped tools instead of one LLM per agent?**
A separate LLM per agent means more calls, more latency and more chances for agents to disagree. With function calling, a single gpt-oss-120b orchestrator can plan across agents in one loop, e.g. *search_emails → find_free_slots → schedule_meeting → draft_email*. The agents are still separate in the code (each owns its tools and its slice of the Workspace) and in the product (every run is attributed and shown in the app).

**The tool loop** (`llm/groq.ts → runToolLoop`):
1. Send messages + tool schemas.
2. If the model returns tool calls → run them **in parallel** → append the results → repeat (max 8 steps).
3. If it returns text → done. If it returns *empty* text (gpt-oss sometimes stops mid-task) → nudge it to finish.

**Safety rails** live in the prompt *and* in the tools: `send_email` is described as "only after explicit confirmation", drafts are the default, and people's email addresses must come from real data (`search_emails "from:name"`), never guessed.

## 3. The Workspace seam

```ts
interface Workspace {
  mail:     { listRecent, get, search, send, draft }
  calendar: { list, create }
  drive:    { search }
  docs:     { create }
  sheets:   { create, append }
}
```

- `workspace/live.ts`: googleapis implementation (MIME parsing, Meet conference creation, etc.)
- `workspace/demo.ts`: realistic sample data, timestamps relative to "now" in the user's timezone
- `workspace/index.ts → getWorkspace(user)`: picks one based on `user.is_demo`

Benefits: agents can be tested without Google, the product can be demoed with no setup, and switching to Microsoft 365 later would mean writing one more implementation.

## 4. Real-time email pipeline

1. On sign-in, `startGmailWatch` calls `gmail.users.watch({ topicName, labelIds: ['INBOX'] })` and stores `historyId` + expiry.
2. Gmail publishes `{ emailAddress, historyId }` to Pub/Sub on every inbox change.
3. The webhook checks the shared token, **acks immediately** (Pub/Sub retries slow responses), and processes in the background.
4. `syncMailbox` calls `history.list(startHistoryId)` to get exactly the new message IDs. An in-memory per-user lock prevents parallel syncs.
5. Each message → `triageEmail` (JSON-mode LLM call validated with zod and retried once if invalid) → `email_summaries`.
6. User preferences decide whether to push: `emailAlerts`, `importantOnly`, promos never push.
7. Watches expire after 7 days → renewed every 6 h when close to expiry. A 404 on history (too old) → re-anchor to the current `historyId`.

## 5. Data model

```
users ─┬─< push_tokens        (Expo tokens, many devices per user)
       ├─< email_summaries    (unique per gmail_message_id → triage is idempotent)
       ├─< messages           (chat history, agents[] used)
       ├─< notes              (optional google_doc_id after export)
       ├─< agent_runs         (audit / activity feed)
       ├─< reminders_sent     (PK user_id+event_id → "exactly once" reminders)
       └─< briefings          (PK user_id+day → one cached briefing per day)
```

`schema.sql` is idempotent (`IF NOT EXISTS`, additive `ALTER … ADD COLUMN IF NOT EXISTS`) and runs on every boot, so deploys need no migration step.

## 6. LLM reliability on the free tier

Groq's free tier caps each model to ~100 requests/day plus a per-minute token limit. `llm/groq.ts → complete()`:

- Tries `GROQ_MODEL` (gpt-oss-120b), then each `GROQ_FALLBACK_MODELS` entry.
- A 429 response marks that model as **cooling** for as long as Groq's "try again in …" message says.
- If every model is cooling for less than 30 s, it waits and retries. If longer, it fails with a friendly 429 message the app can show.

Usage is kept low: summaries are cached per email, briefings per day, reminders need no LLM, and independent tool calls run in one step.

## 7. Mobile app

```
mobile/src/
├── app/                 Expo Router (file-based routes)
│   ├── _layout.tsx      fonts, React Query, AuthProvider, push registration
│   ├── welcome.tsx      Google sign-in + live demo
│   ├── (tabs)/          Home · Inbox · Ask · Calendar · Agents (custom TabBar)
│   ├── email/[id].tsx   modal: summary + editable suggested reply
│   ├── settings.tsx     preferences, connected apps
│   └── notes.tsx
├── components/          design-system components (no screen logic)
├── lib/
│   ├── api.ts           the only place that calls fetch()
│   ├── queries.ts       React Query hooks used by screens
│   ├── auth.tsx         session restore, Google OAuth via in-app browser, demo
│   ├── notifications.ts permission → Expo token → backend; tap → deep link
│   └── storage.ts       Keychain/Keystore (SecureStore), localStorage on web
└── theme/tokens.ts      colours, type scale, spacing, radius, agent palettes
```

**Data flow rule:** screen → hook (`queries.ts`) → `api.ts` → backend. Screens never call `fetch` or handle tokens.

**Auth on mobile:** the backend owns the OAuth client secret. The app opens `GET /api/auth/google?redirect=miniu://auth` with `WebBrowser.openAuthSessionAsync`. The backend finishes the code exchange and redirects to `miniu://auth?token=<jwt>`, which the auth session captures. The redirect is checked against an allow-list (`miniu://`, `exp://`) so tokens can't leak to other sites.

## 8. Design system

A warm, playful cartoon style. The app should feel like a friendly helper, not a cold "AI" product.

- **Canvas** `#FFF6E6` cream, **ink** `#1A1A1A` used for text *and* for every outline
- **Shapes**: 2 px ink outlines with hard offset shadows (`boxShadow: '3px 3px 0px #1A1A1A'`). Buttons sink by 2 px when pressed, like a sticker being pushed
- **Colour**: sunny yellow `#FFC93C` for MiniU itself (briefing, summaries, the tab-bar button), tomato red `#FF5A3C` for primary actions, plus blue, green and pink for agents and categories
- **Type**: Fredoka (rounded, bold) for headings and buttons; Inter for body text so long email summaries stay readable
- **Mini, the mascot**: an original kid in a yellow hoodie, drawn in `components/Mascot.tsx` as plain SVG (no image files) so it stays sharp at any size and can change pose. Poses follow what the app is doing: `wave` (welcome, Ask), `mail` (Inbox, email summary), `calendar`, `think` (agents working, briefing loading), `celebrate` (empty inbox), `sleep` (free day, no activity), and `face` (avatar, tab bar, app icon). It bobs gently using the built-in `Animated` API
- **Agent identity**: each mini agent has one flat colour and an icon, used in tiles, chips and the activity feed
