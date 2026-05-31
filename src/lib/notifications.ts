import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { DEFAULT_REMINDER_HOUR, DEFAULT_REMINDER_MINUTE } from '@/config';

// Optional, opt-in, on-device only. The copy is deliberately gentle and never
// guilt-trips about missed days — it merely offers a soft invitation.
const REMINDER_IDENTIFIER = 'daily-gentle-reminder';

const GENTLE_MESSAGES = [
  '今日の小さな良いこと、ひとつ思い出してみる？',
  'だれかの親切や、ありがとうの瞬間はあった？',
  '心が少し動いたこと、よかったら書き留めてみて。',
];

export async function requestPermission(): Promise<boolean> {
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
  await cancelDailyReminder();

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'やさしいリマインド',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const body =
    GENTLE_MESSAGES[Math.floor(Math.random() * GENTLE_MESSAGES.length)];

  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_IDENTIFIER,
    content: { title: 'KindNote', body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

export async function cancelDailyReminder(): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(REMINDER_IDENTIFIER);
  } catch {
    // No existing reminder — nothing to cancel.
  }
}

export async function isReminderScheduled(): Promise<boolean> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return scheduled.some((n) => n.identifier === REMINDER_IDENTIFIER);
}
