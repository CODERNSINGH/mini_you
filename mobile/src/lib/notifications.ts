/**
 * Push notifications: permission → Expo push token → backend.
 * The backend then pings this device for new emails, meeting reminders and the daily briefing.
 */
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { api } from './api';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPush() {
  if (Platform.OS === 'web' || !Device.isDevice) return null; // simulators/web cannot receive remote push

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'MiniU',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  const { status: existing } = await Notifications.getPermissionsAsync();
  const status = existing === 'granted' ? existing : (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return null;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  const { data: token } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
  await api.registerDevice(token, Platform.OS);
  return token;
}

/** Registers the device and routes notification taps to the right screen. */
export function usePushNotifications(enabled: boolean) {
  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return;
    registerForPush().catch(() => undefined);

    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as { screen?: string };
      const routes: Record<string, string> = { inbox: '/inbox', calendar: '/calendar', chat: '/ask', home: '/' };
      if (data?.screen && routes[data.screen]) router.push(routes[data.screen] as any);
    });
    return () => sub.remove();
  }, [enabled]);
}
