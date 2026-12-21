<div align="center">

# MiniU

**Your mini you, working 24/7.**

A React Native personal assistant that connects Gmail, Google Calendar, Google Meet, Drive, Docs and Sheets,<br/>
and takes care of your day. Every task is one prompt away.

![React Native](https://img.shields.io/badge/React_Native-0.88-0A0A0A?logo=react)
![Expo](https://img.shields.io/badge/Expo_SDK-58-0A0A0A?logo=expo)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-0A0A0A?logo=typescript)
![Node](https://img.shields.io/badge/Express-5-0A0A0A?logo=express)
![Postgres](https://img.shields.io/badge/Postgres-Neon-0A0A0A?logo=postgresql)
![Groq](https://img.shields.io/badge/LLM-gpt--oss--120b_on_Groq-0A0A0A)

<img src="docs/hero.png" alt="MiniU screens" width="100%" />

</div>

---

## Why MiniU

Knowledge workers lose hours each week switching between Gmail, Calendar, Meet, Drive, Docs and Sheets. Existing assistants wait for you to ask. **MiniU works ahead of you:**

- **A new email arrives** → MiniU reads it, summarises it, labels it *urgent / needs reply / FYI / promo*, writes a suggested reply, and **pushes the summary to your phone** within seconds.
- **A meeting is coming up** → you get a reminder with a one-tap **Join Google Meet** button.
- **Every morning** → a short **briefing of your day**: meetings, priorities, and what in the inbox needs you.
- **Anything else** → just ask. *"Move Rahul's 1:1 to Thursday and let him know"* checks your calendar, books the slot with a Meet link and saves a reply as a Gmail draft.

The assistant "grows" **mini agents**: small specialists (Inbox, Calendar, Drive, Docs & Sheets, Notes, Briefing), and each one owns one part of your workspace. The orchestrator picks which agents to use for each prompt, and the app shows you which ones did the work.

## Screens

Meet **Mini**, the cartoon kid who lives in the app. Mini changes pose with what it is doing: waving hello, carrying your mail, holding the calendar, thinking while the agents work, and celebrating an empty inbox.

| Welcome | Home | Inbox | Email + reply |
|:-:|:-:|:-:|:-:|
| <img src="docs/screenshots/01-welcome.png" width="200"/> | <img src="docs/screenshots/02-home.png" width="200"/> | <img src="docs/screenshots/03-inbox.png" width="200"/> | <img src="docs/screenshots/04-email.png" width="200"/> |
| **Ask MiniU** | **Mini is thinking** | **Ask: result** | **Calendar** |
| <img src="docs/screenshots/06-ask-empty.png" width="200"/> | <img src="docs/screenshots/07-ask-thinking.png" width="200"/> | <img src="docs/screenshots/08-ask-result.png" width="200"/> | <img src="docs/screenshots/05-calendar.png" width="200"/> |
| **Mini agents** | **Settings** | **Notes** | |
| <img src="docs/screenshots/09-agents.png" width="200"/> | <img src="docs/screenshots/10-settings.png" width="200"/> | <img src="docs/screenshots/11-notes.png" width="200"/> | |

<sub>Screenshots are from the live demo mode: the AI calls are real (Groq), and the Google data is sample data. They were captured at iPhone size (390×844 @3x) in Chrome.</sub>

> **Want the guided tour?** [`showcase/`](showcase) is a small React web app that walks through every screen with explanations. Run `cd showcase && npm install && npm run dev`.

## Features

| | |
|---|---|
| 📨 **Real-time email triage** | Gmail push via Google Pub/Sub → summary, category, priority and suggested reply → push notification |
| 🗓️ **Scheduling** | Finds free slots, books events, adds Google Meet links and invites attendees |
| ⏰ **Meeting reminders** | Configurable lead time (5–30 min); each reminder is sent once (enforced by a database key) |
| ☀️ **Daily briefing** | AI summary of the day, cached per day and pushed at your chosen hour |
| 💬 **One-prompt assistant** | Tool-calling orchestrator across 14 tools in 5 agents, with tappable results (Meet link, doc, draft) |
| 📁 **Drive, Docs and Sheets** | Search Drive, create Docs and Sheets, append rows |
| 📝 **Notes** | Quick capture by chat or UI, export to Google Docs |
| 🧪 **Live demo mode** | Try every feature without a Google account. The LLM is real; only the Google data is simulated |

## Architecture

```mermaid
flowchart LR
  subgraph Phone["📱 React Native app (Expo)"]
    UI[Screens<br/>Home · Inbox · Ask · Calendar · Agents]
    RQ[React Query cache]
    UI --> RQ
  end

  subgraph API["🖥️ Node.js · Express · TypeScript (Render)"]
    R[REST routes + JWT auth]
    O[Orchestrator<br/>tool-calling loop]
    subgraph Agents["Mini agents"]
      A1[Inbox] --- A2[Calendar] --- A3[Drive] --- A4[Docs & Sheets] --- A5[Notes]
    end
    W[Workspace interface]
    BG[24/7 scheduler<br/>reminders · briefing · sync · keep-alive]
    T[Triage agent]
    P[Push service]
    R --> O --> Agents --> W
    BG --> T --> P
  end

  G[(Google Workspace<br/>Gmail · Calendar · Meet<br/>Drive · Docs · Sheets)]
  PS[[Google Pub/Sub]]
  L{{Groq<br/>gpt-oss-120b}}
  DB[(Neon Postgres)]
  EX[[Expo Push]]

  RQ <-->|HTTPS| R
  W <--> G
  G -- new email --> PS -- webhook --> T
  O & T <--> L
  API <--> DB
  P --> EX --> Phone
```

**Design decisions** (more in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)):

1. **One `Workspace` interface between the agents and Google.** Agents never import `googleapis`. There is a `LiveWorkspace` that calls Google and a `DemoWorkspace` that uses sample data, so the full product can be shown without OAuth and the agents are easy to test.
2. **Mini agents are just files.** Each agent is a list of tools with a JSON schema. Adding an agent means adding one file to `backend/src/agents/` and listing it in `registry.ts`.
3. **Push first, polling as backup.** Gmail `users.watch` → Pub/Sub → webhook gives near-instant alerts. A cron job that polls every 5 minutes covers anything the push misses.
4. **Survives the free tier.** Groq's free tier caps requests per model per day, so the LLM client automatically falls back to `gpt-oss-20b` and remembers cool-downs. A self-ping every 13 minutes keeps Render's free instance (which sleeps after 15) awake.
5. **Secure by default.** Google refresh tokens are AES-256-GCM encrypted at rest. OAuth redirects only go back to the app's own URL schemes, so tokens can't leak to other sites. Session tokens are kept in the iOS Keychain / Android Keystore. Sending an email always needs explicit confirmation.

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Mobile | **React Native 0.88 + Expo SDK 58**, Expo Router, TypeScript | One codebase for iOS + Android; EAS builds without Xcode/Android Studio |
| State | TanStack React Query | Caching, background refresh and loading states without extra code |
| Design | Custom design system (`src/theme`), Fredoka + Inter, react-native-svg | Warm cartoon style: cream canvas, thick ink outlines, hard offset shadows, and an original SVG mascot ("Mini") with 8 poses |
| Backend | **Node.js + Express 5 + TypeScript** | Simple, fast, and well known |
| Database | **PostgreSQL (Neon)** | Relational data, `ON CONFLICT` for idempotency, serverless Postgres |
| LLM | **Groq · `openai/gpt-oss-120b`** (falls back to `gpt-oss-20b`) | Very fast inference, open-weight model, free tier |
| Google | googleapis: Gmail, Calendar, Drive, Docs, Sheets + Pub/Sub | The official SDKs |
| Push | Expo Push Notifications | One API for APNs + FCM |
| Hosting | Render (blueprint in `render.yaml`) | Free tier, with keep-alive |

## Project structure

```
mini_you/
├── backend/                     Node + Express + TypeScript API
│   └── src/
│       ├── index.ts             server bootstrap
│       ├── config/env.ts        zod-validated environment
│       ├── db/                  schema.sql, pool, one repository per table
│       ├── llm/groq.ts          chat · chatJSON · runToolLoop · model failover
│       ├── agents/              orchestrator + one file per mini agent + registry
│       ├── workspace/           Workspace interface · live (Google) · demo · OAuth
│       ├── services/            triage · gmail watcher · briefing · reminders · push · scheduler
│       ├── routes/              auth · app API · webhooks
│       └── middleware/          JWT auth · error handler
├── mobile/                      React Native (Expo) app
│   └── src/
│       ├── app/                 Expo Router screens: (tabs)/, email/[id], settings, notes, welcome
│       ├── components/          design-system components (Mascot, Button, Card, TabBar, …)
│       ├── lib/                 api client · auth · queries · notifications · formatting
│       └── theme/tokens.ts      colours, type scale, spacing, agent palettes
├── docs/                        architecture, Google Cloud setup, screenshots
└── render.yaml                  one-click deploy of the API
```

## Getting started

### Prerequisites
- Node.js 20+
- A [Neon](https://neon.tech) Postgres database (any Postgres 13+ works)
- A [Groq API key](https://console.groq.com/keys)
- *Optional, for real Google data:* a Google Cloud project. See [`docs/GOOGLE_CLOUD_SETUP.md`](docs/GOOGLE_CLOUD_SETUP.md)

### 1. Backend

```bash
cd backend
cp .env.example .env        # then fill DATABASE_URL, GROQ_API_KEY, JWT_SECRET
npm install
npm run dev                 # migrates the DB and starts on http://localhost:4000
```

Check it: `curl localhost:4000/api/health` → `{"ok":true,...}`

### 2. Mobile app

```bash
cd mobile
cp .env.example .env        # EXPO_PUBLIC_API_URL=http://<your-LAN-IP>:4000 for a real phone
npm install
npx expo start              # press i (iOS simulator), a (Android emulator) or scan the QR code
```

Tap **Try the live demo** to use the whole app without Google.

> **Push notifications** need a development build, because Expo Go doesn't support remote push on Android:
> `npx eas-cli build --profile development --platform android` (or `ios`), then `npx eas-cli init` once to add the EAS project ID.

### 3. Deploy the API (Render)

1. Push this repo to GitHub → Render dashboard → **New → Blueprint** → select the repo (`render.yaml` is picked up).
2. Fill in the secret env vars (`DATABASE_URL`, `GROQ_API_KEY`, `GOOGLE_*`, `PUBLIC_URL`).
3. `KEEP_ALIVE_ENABLED=true` is already set: the API pings `/api/health` every 13 minutes so the free instance never sleeps.
4. Set `EXPO_PUBLIC_API_URL` in `mobile/eas.json` to your Render URL and build with EAS.

## Environment variables

| Variable | Required | Description |
|---|:-:|---|
| `DATABASE_URL` | ✅ | Postgres connection string |
| `GROQ_API_KEY` | ✅ | Groq API key |
| `JWT_SECRET` | ✅ | ≥16 chars. Signs sessions and derives the token-encryption key |
| `GROQ_MODEL` | | Default `openai/gpt-oss-120b` |
| `GROQ_FALLBACK_MODELS` | | Default `openai/gpt-oss-20b` (comma-separated) |
| `PUBLIC_URL` | | Public base URL of the API (used by keep-alive) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | for Google | OAuth web client |
| `GOOGLE_REDIRECT_URI` | for Google | `https://<api>/api/auth/google/callback` |
| `GMAIL_PUBSUB_TOPIC` | for instant email | `projects/<id>/topics/<topic>` |
| `PUBSUB_VERIFICATION_TOKEN` | for instant email | Shared secret in the Pub/Sub push URL |
| `EXPO_ACCESS_TOKEN` | | Optional, raises Expo push limits |
| `KEEP_ALIVE_ENABLED` | | `true` on Render |

## API

All routes are under `/api`. Every route except auth, health and webhooks needs `Authorization: Bearer <token>`.

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/health` | Liveness check (also the keep-alive target) |
| `GET` | `/auth/google?redirect=miniu://auth` | Start Google OAuth |
| `POST` | `/auth/demo` | Create a disposable demo session |
| `POST` | `/chat` | `{ prompt }` → `{ reply, agents[], actions[] }` |
| `GET` | `/briefing` | Today's briefing (`?refresh=1` to regenerate) |
| `GET` | `/inbox` | Recent emails with AI summaries |
| `POST` | `/inbox/reply` | Save a draft or send (`send: true`) |
| `GET` | `/calendar?day_offset=0&days=1` | Events |
| `GET` | `/agents` | Mini agents, run counts and the activity feed |
| `GET/POST/PATCH/DELETE` | `/notes` | Notes CRUD · `POST /notes/:id/export` → Google Doc |
| `PATCH` | `/me` | Timezone and notification preferences |
| `POST` | `/devices` | Register an Expo push token |
| `POST` | `/webhooks/gmail?token=…` | Google Pub/Sub push endpoint |

## Roadmap

- [ ] Voice mode: talk to MiniU (speech-to-text → orchestrator → text-to-speech)
- [ ] Rich home-screen widgets (iOS WidgetKit / Android Glance) for the briefing
- [ ] Ask before risky actions from push notifications ("Send this reply?")
- [ ] Learn from past emails so replies sound like the user
- [ ] Optional streaming responses in chat

---

<div align="center"><sub>Built with React Native, Expo, Express, Postgres and Groq.</sub></div>
