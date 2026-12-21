/** Google OAuth2 helpers: consent URL, code exchange, and per-user authenticated clients. */
import { google } from 'googleapis';
import { env } from '../config/env.js';
import { query, queryOne } from '../db/pool.js';
import { decrypt, encrypt } from '../lib/crypto.js';
import { unauthorized } from '../lib/errors.js';

export const GOOGLE_SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/gmail.modify', // read, label, draft, send
  'https://www.googleapis.com/auth/calendar', // events + Meet links
  'https://www.googleapis.com/auth/drive.readonly', // search Drive
  'https://www.googleapis.com/auth/drive.file', // files MiniU creates
  'https://www.googleapis.com/auth/documents',
  'https://www.googleapis.com/auth/spreadsheets',
];

export const newOAuthClient = () =>
  new google.auth.OAuth2(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET, env.GOOGLE_REDIRECT_URI);

export function getConsentUrl(state: string) {
  return newOAuthClient().generateAuthUrl({
    access_type: 'offline', // gives us a refresh token → MiniU can work 24/7
    prompt: 'consent',
    scope: GOOGLE_SCOPES,
    state,
  });
}

/** Builds an OAuth client for a user and persists refreshed access tokens automatically. */
export async function getUserAuthClient(userId: string) {
  const row = await queryOne<{ google_refresh_token: string | null }>(
    'SELECT google_refresh_token FROM users WHERE id = $1',
    [userId],
  );
  if (!row?.google_refresh_token) throw unauthorized('Google account not connected');

  const client = newOAuthClient();
  client.setCredentials({ refresh_token: decrypt(row.google_refresh_token) });
  client.on('tokens', (tokens) => {
    if (!tokens.access_token) return;
    void query(
      'UPDATE users SET google_access_token = $2, google_token_expiry = $3, updated_at = now() WHERE id = $1',
      [userId, encrypt(tokens.access_token), tokens.expiry_date ? new Date(tokens.expiry_date) : null],
    );
  });
  return client;
}
