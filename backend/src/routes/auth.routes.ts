/**
 * Auth flow (mobile):
 *  1. App opens  GET /api/auth/google?redirect=miniu://auth  in an in-app browser
 *  2. User consents on Google → GET /api/auth/google/callback
 *  3. We store encrypted tokens, start the Gmail watch, and redirect to  miniu://auth?token=<jwt>
 */
import { Router } from 'express';
import { google } from 'googleapis';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env, isGoogleConfigured } from '../config/env.js';
import { createDemoUser, upsertGoogleUser } from '../db/users.js';
import { encrypt } from '../lib/crypto.js';
import { badRequest } from '../lib/errors.js';
import { createLogger } from '../lib/logger.js';
import { signSession } from '../middleware/auth.js';
import { startGmailWatch } from '../services/gmailWatcher.service.js';
import { getConsentUrl, newOAuthClient } from '../workspace/oauth.js';

const log = createLogger('auth');
export const authRouter = Router();

// Only redirect back into our own app (prevents open-redirect token leaks).
const ALLOWED_REDIRECT = /^(miniu:\/\/|exps?:\/\/|http:\/\/localhost(:\d+)?\/)/;

authRouter.get('/google', (req, res) => {
  if (!isGoogleConfigured) throw badRequest('Google sign-in is not configured on this server yet');
  const { redirect, tz } = z.object({ redirect: z.string(), tz: z.string().optional() }).parse(req.query);
  if (!ALLOWED_REDIRECT.test(redirect)) throw badRequest('Redirect not allowed');
  const state = jwt.sign({ redirect, tz }, env.JWT_SECRET, { expiresIn: '10m' });
  res.redirect(getConsentUrl(state));
});

authRouter.get('/google/callback', async (req, res) => {
  const { code, state } = z.object({ code: z.string(), state: z.string() }).parse(req.query);
  const { redirect, tz } = jwt.verify(state, env.JWT_SECRET) as { redirect: string; tz?: string };

  const client = newOAuthClient();
  const { tokens } = await client.getToken(code);
  client.setCredentials(tokens);
  const { data: profile } = await google.oauth2({ version: 'v2', auth: client }).userinfo.get();

  const user = await upsertGoogleUser({
    email: profile.email!,
    name: profile.given_name ?? profile.name,
    avatarUrl: profile.picture,
    encryptedRefreshToken: tokens.refresh_token ? encrypt(tokens.refresh_token) : null,
    timezone: tz || env.DEFAULT_TIMEZONE,
  });

  startGmailWatch(user).catch((err) => log.warn(`Could not start Gmail watch: ${err.message}`));
  log.info(`Signed in ${user.email}`);

  const sep = redirect.includes('?') ? '&' : '?';
  res.redirect(`${redirect}${sep}token=${encodeURIComponent(signSession(user.id))}`);
});

/** "Try the demo" — real AI, simulated Google data. */
authRouter.post('/demo', async (req, res) => {
  const { timezone } = z.object({ timezone: z.string().optional() }).parse(req.body ?? {});
  const valid = timezone && Intl.supportedValuesOf('timeZone').includes(timezone);
  const user = await createDemoUser(valid ? timezone : env.DEFAULT_TIMEZONE);
  res.json({ token: signSession(user.id), user });
});

authRouter.get('/config', (_req, res) => res.json({ googleEnabled: isGoogleConfigured }));
