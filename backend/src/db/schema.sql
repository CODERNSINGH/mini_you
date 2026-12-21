-- MiniU database schema (PostgreSQL / Neon)
-- Idempotent: safe to run on every deploy.

CREATE TABLE IF NOT EXISTS users (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email               TEXT UNIQUE NOT NULL,
  name                TEXT,
  avatar_url          TEXT,
  timezone            TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  is_demo             BOOLEAN NOT NULL DEFAULT false,
  -- Google OAuth tokens, AES-256-GCM encrypted at rest
  google_refresh_token TEXT,
  google_access_token  TEXT,
  google_token_expiry  TIMESTAMPTZ,
  -- Gmail push (users.watch) bookkeeping
  gmail_history_id    TEXT,
  gmail_watch_expiry  TIMESTAMPTZ,
  preferences         JSONB NOT NULL DEFAULT '{"briefingHour": 8, "reminderMinutes": 10, "emailAlerts": true, "importantOnly": false}',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Additive migrations for databases created by earlier versions
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS push_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token      TEXT UNIQUE NOT NULL,
  platform   TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Every email MiniU has read gets one AI summary row.
CREATE TABLE IF NOT EXISTS email_summaries (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  gmail_message_id TEXT NOT NULL,
  thread_id        TEXT,
  from_name        TEXT,
  from_email       TEXT,
  subject          TEXT,
  summary          TEXT NOT NULL,
  category         TEXT NOT NULL DEFAULT 'fyi',   -- urgent | action | fyi | promo
  priority         SMALLINT NOT NULL DEFAULT 2,   -- 1 (high) .. 3 (low)
  suggested_reply  TEXT,
  received_at      TIMESTAMPTZ NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, gmail_message_id)
);
CREATE INDEX IF NOT EXISTS idx_email_summaries_user_time ON email_summaries (user_id, received_at DESC);

-- Chat history with the MiniU orchestrator.
CREATE TABLE IF NOT EXISTS messages (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role       TEXT NOT NULL,             -- user | assistant
  content    TEXT NOT NULL,
  agents     TEXT[] NOT NULL DEFAULT '{}', -- which mini agents handled it
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_messages_user_time ON messages (user_id, created_at DESC);

-- Notes (Google Keep has no consumer API, so notes live here and can be exported to Docs).
CREATE TABLE IF NOT EXISTS notes (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  body       TEXT NOT NULL DEFAULT '',
  google_doc_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Audit trail of every mini-agent execution — powers the "Agents" activity feed.
CREATE TABLE IF NOT EXISTS agent_runs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  agent       TEXT NOT NULL,
  trigger     TEXT NOT NULL,            -- chat | email | cron
  status      TEXT NOT NULL,            -- ok | error
  summary     TEXT,
  duration_ms INTEGER,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_agent_runs_user_time ON agent_runs (user_id, created_at DESC);

-- Dedupe meeting reminders so a user is pinged once per event.
CREATE TABLE IF NOT EXISTS reminders_sent (
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id   TEXT NOT NULL,
  sent_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, event_id)
);

-- One generated briefing per user per day.
CREATE TABLE IF NOT EXISTS briefings (
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day        DATE NOT NULL,
  content    JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, day)
);
