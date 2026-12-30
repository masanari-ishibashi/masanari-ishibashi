import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { APP_NAME, DEFAULT_REMINDER_HOUR, DEFAULT_REMINDER_MINUTE } from '@/config';

// Optional, opt-in, on-device only. The copy is deliberately gentle and never
// guilt-trips about missed days — it merely offers a soft invitation.
const REMINDER_IDENTIFIER = 'daily-gentle-reminder';
const ANDROID_CHANNEL_ID = 'reminders';

const GENTLE_MESSAGES = [
  '今日の小さな良いこと、ひとつ思い出してみる？',
  'だれかの親切や、ありがとうの瞬間はあった？',
  '心が少し動いたこと、よかったら書き留めてみて。',
];

// Local scheduled notifications only exist on iOS/Android. On web every
// function below is a safe no-op so screens never crash.
export const remindersSupported = Platform.OS === 'ios' || Platform.OS === 'android';

export async function requestPermission(): Promise<boolean> {
  if (!remindersSupported) return false;
  const settings = await Notifications.getPermissionsAsync();
  if (settings.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

// Schedules (or reschedules) a single daily local notification at the given
// time. Cancels any previous one first so we never stack duplicates.
export async function scheduleDailyReminder(
  hour = DEFAULT_REMINDER_HOUR,
  minute = DEFAULT_REMINDER_MINUTE
): Promise<void> {
  if (!remindersSupported) return;
  await cancelDailyReminder();

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'やさしいリマインド',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const body =
    GENTLE_MESSAGES[Math.floor(Math.random() * GENTLE_MESSAGES.length)];

  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_IDENTIFIER,
    content: { title: APP_NAME, body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      // Route to our own channel so Android shows it under the gentle name.
      channelId: ANDROID_CHANNEL_ID,
      hour,
      minute,
    },
  });
}

export async function cancelDailyReminder(): Promise<void> {
  if (!remindersSupported) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(REMINDER_IDENTIFIER);
  } catch {
    // No existing reminder — nothing to cancel.
  }
}

export async function isReminderScheduled(): Promise<boolean> {
  if (!remindersSupported) return false;
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    return scheduled.some((n) => n.identifier === REMINDER_IDENTIFIER);
  } catch {
    return false;
  }
}
