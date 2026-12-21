/** Sends Expo push notifications to every device a user has registered. */
import { Expo, type ExpoPushMessage } from 'expo-server-sdk';
import { env } from '../config/env.js';
import { deletePushTokens, tokensForUser } from '../db/pushTokens.js';
import { createLogger } from '../lib/logger.js';

const log = createLogger('push');
const expo = new Expo({ accessToken: env.EXPO_ACCESS_TOKEN || undefined });

export interface PushPayload {
  title: string;
  body: string;
  /** Deep-link data the app uses to open the right screen. */
  data?: { screen: 'inbox' | 'calendar' | 'home' | 'chat'; id?: string; [k: string]: unknown };
}

export async function notifyUser(userId: string, payload: PushPayload) {
  const tokens = (await tokensForUser(userId)).filter((t) => Expo.isExpoPushToken(t));
  if (!tokens.length) return { sent: 0 };

  const messages: ExpoPushMessage[] = tokens.map((to) => ({
    to,
    sound: 'default',
    title: payload.title,
    body: payload.body,
    data: payload.data,
    channelId: 'default',
  }));

  const dead: string[] = [];
  for (const chunk of expo.chunkPushNotifications(messages)) {
    try {
      const tickets = await expo.sendPushNotificationsAsync(chunk);
      tickets.forEach((t, i) => {
        if (t.status === 'error' && t.details?.error === 'DeviceNotRegistered') dead.push(chunk[i].to as string);
      });
    } catch (err) {
      log.error('Push send failed', err);
    }
  }
  await deletePushTokens(dead); // uninstalled apps — stop sending to them
  log.info(`Pushed "${payload.title}" to ${tokens.length - dead.length} device(s)`);
  return { sent: tokens.length - dead.length };
}
