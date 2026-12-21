/** Expo push token repository. A user may have several devices. */
import { query } from './pool.js';

export const savePushToken = (userId: string, token: string, platform: string) =>
  query(
    `INSERT INTO push_tokens (user_id, token, platform) VALUES ($1, $2, $3)
     ON CONFLICT (token) DO UPDATE SET user_id = EXCLUDED.user_id, platform = EXCLUDED.platform`,
    [userId, token, platform],
  );

export const tokensForUser = async (userId: string) =>
  (await query<{ token: string }>('SELECT token FROM push_tokens WHERE user_id = $1', [userId])).map((r) => r.token);

export const deletePushTokens = (tokens: string[]) =>
  tokens.length ? query('DELETE FROM push_tokens WHERE token = ANY($1)', [tokens]) : Promise.resolve([]);
