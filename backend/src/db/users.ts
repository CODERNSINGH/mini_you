/** User repository — every SQL statement touching `users` lives here. */
import { query, queryOne } from './pool.js';

export interface UserPreferences {
  briefingHour: number; // local hour for the daily briefing push
  reminderMinutes: number; // minutes before a meeting to remind
  emailAlerts: boolean;
  importantOnly: boolean; // only push urgent/action emails
}

export interface User {
  id: string;
  email: string;
  name: string | null;
  avatar_url: string | null;
  timezone: string;
  is_demo: boolean;
  gmail_history_id: string | null;
  gmail_watch_expiry: Date | null;
  preferences: UserPreferences;
  created_at: Date;
}

const PUBLIC_COLUMNS =
  'id, email, name, avatar_url, timezone, is_demo, gmail_history_id, gmail_watch_expiry, preferences, created_at';

export const findUserById = (id: string) => queryOne<User>(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = $1`, [id]);

export const findUserByEmail = (email: string) =>
  queryOne<User>(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE email = $1`, [email]);

/** All real (non-demo) users with Google connected — the 24/7 workers iterate over these. */
export const listConnectedUsers = () =>
  query<User>(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE is_demo = false AND google_refresh_token IS NOT NULL`);

export async function upsertGoogleUser(input: {
  email: string;
  name?: string | null;
  avatarUrl?: string | null;
  encryptedRefreshToken?: string | null;
  timezone: string;
}) {
  return queryOne<User>(
    `INSERT INTO users (email, name, avatar_url, google_refresh_token, timezone)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (email) DO UPDATE SET
       name = EXCLUDED.name,
       avatar_url = EXCLUDED.avatar_url,
       google_refresh_token = COALESCE(EXCLUDED.google_refresh_token, users.google_refresh_token),
       updated_at = now()
     RETURNING ${PUBLIC_COLUMNS}`,
    [input.email, input.name, input.avatarUrl, input.encryptedRefreshToken, input.timezone],
  ) as Promise<User>;
}

export async function getOrCreateDemoUser() {
  return queryOne<User>(
    `INSERT INTO users (email, name, is_demo) VALUES ('demo@miniu.app', 'Alex', true)
     ON CONFLICT (email) DO UPDATE SET updated_at = now()
     RETURNING ${PUBLIC_COLUMNS}`,
  ) as Promise<User>;
}

export const updatePreferences = (id: string, prefs: Partial<UserPreferences>) =>
  queryOne<User>(
    `UPDATE users SET preferences = preferences || $2::jsonb, updated_at = now() WHERE id = $1 RETURNING ${PUBLIC_COLUMNS}`,
    [id, JSON.stringify(prefs)],
  );

export const updateTimezone = (id: string, timezone: string) =>
  query('UPDATE users SET timezone = $2 WHERE id = $1', [id, timezone]);

export const setGmailWatch = (id: string, historyId: string, expiry: Date) =>
  query('UPDATE users SET gmail_history_id = $2, gmail_watch_expiry = $3 WHERE id = $1', [id, historyId, expiry]);

export const setGmailHistoryId = (id: string, historyId: string) =>
  query('UPDATE users SET gmail_history_id = $2 WHERE id = $1', [id, historyId]);
