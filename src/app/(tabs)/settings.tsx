import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from 'react-native';

import { Screen } from '@/components/Screen';
import {
  APP_NAME,
  DEFAULT_REMINDER_HOUR,
  DEFAULT_REMINDER_MINUTE,
  FEEDBACK_URL,
} from '@/config';
import { track } from '@/lib/analytics';
import { exportEntries, importEntries } from '@/lib/backup';
import {
  cancelDailyReminder,
  isReminderScheduled,
  remindersSupported,
  requestPermission,
  scheduleDailyReminder,
} from '@/lib/notifications';
import { useEntryStore } from '@/store/useEntryStore';

export default function SettingsScreen() {
  const refresh = useEntryStore((s) => s.refresh);

  const [reminderOn, setReminderOn] = useState(false);
  const [hour, setHour] = useState(DEFAULT_REMINDER_HOUR);
  const [minute, setMinute] = useState(DEFAULT_REMINDER_MINUTE);
  const [showTime, setShowTime] = useState(false);
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      isReminderScheduled().then(setReminderOn);
    }, [])
  );

  const toggleReminder = async (value: boolean) => {
    if (value) {
      const granted = await requestPermission();
      if (!granted) {
        Alert.alert(
          '通知が許可されていません',
          '端末の設定から通知を許可すると、やさしいリマインドを受け取れます。'
        );
        return;
      }
      await scheduleDailyReminder(hour, minute);
      setReminderOn(true);
      track('reminder_enabled', { hour });
    } else {
      await cancelDailyReminder();
      setReminderOn(false);
    }
  };

  const onTimeChange = async (date?: Date) => {
    if (Platform.OS !== 'ios') setShowTime(false);
    if (!date) return;
    setHour(date.getHours());
    setMinute(date.getMinutes());
    if (reminderOn) await scheduleDailyReminder(date.getHours(), date.getMinutes());
  };

  const onExport = async () => {
    try {
      setBusy(true);
      const { count } = await exportEntries();
      track('data_exported', { count });
    } catch (e) {
      Alert.alert('書き出しに失敗しました', String(e instanceof Error ? e.message : e));
    } finally {
      setBusy(false);
    }
  };

  const runImport = async (mode: 'merge' | 'replace') => {
    try {
      setBusy(true);
      const result = await importEntries(mode);
      if ('canceled' in result) return;
      track('data_imported', { count: result.imported, mode });
      await refresh();
      Alert.alert('取り込み完了', `${result.imported} 件を取り込みました。`);
    } catch (e) {
      Alert.alert('取り込みに失敗しました', String(e instanceof Error ? e.message : e));
    } finally {
      setBusy(false);
    }
  };

  const onImport = () => {
    Alert.alert('データを取り込む', '取り込み方法を選んでください。', [
      { text: 'キャンセル', style: 'cancel' },
      { text: '追加で取り込む', onPress: () => runImport('merge') },
      {
        text: '置き換える',
        style: 'destructive',
        onPress: () =>
          Alert.alert(
            '現在の記録を置き換えますか？',
            'いまの記録はすべて消え、ファイルの内容に置き換わります。',
            [
              { text: 'キャンセル', style: 'cancel' },
              {
                text: '置き換える',
                style: 'destructive',
                onPress: () => runImport('replace'),
              },
            ]
          ),
      },
    ]);
  };

  const timeLabel = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

  return (
    <Screen>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, paddingBottom: 48 }}
      >
        <Text className="mb-6 text-2xl font-bold text-ink">設定</Text>

        {/* Reminder */}
        <SectionLabel>やさしいリマインド</SectionLabel>
        <View className="mb-2 rounded-3xl bg-surface">
          <Row>
            <View className="flex-1 pr-3">
              <Text className="text-[16px] text-ink">毎日そっと思い出す</Text>
              <Text className="mt-0.5 text-xs text-ink-faint">
                {remindersSupported
                  ? '急かしません。書けない日があって大丈夫。'
                  : 'スマホのアプリで使える機能です。'}
              </Text>
            </View>
            {remindersSupported ? (
              <Switch value={reminderOn} onValueChange={toggleReminder} />
            ) : null}
          </Row>
          {reminderOn ? (
            <>
              <Divider />
              <Pressable onPress={() => setShowTime((v) => !v)}>
                <Row>
                  <Text className="text-[16px] text-ink">時刻</Text>
                  <Text className="text-[16px] text-accent">{timeLabel}</Text>
                </Row>
              </Pressable>
              {showTime ? (
                <View className="px-4 pb-3">
                  <DateTimePicker
                    value={new Date(2020, 0, 1, hour, minute)}
                    mode="time"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={(e, d) =>
                      onTimeChange(e.type === 'dismissed' ? undefined : d)
                    }
                  />
                </View>
              ) : null}
            </>
          ) : null}
        </View>
        <Text className="mb-6 px-1 text-xs text-ink-faint">
          通知は端末内のみ。サーバーには何も送られません。
        </Text>

        {/* Data */}
        <SectionLabel>データ</SectionLabel>
        <View className="mb-2 rounded-3xl bg-surface">
          <Pressable onPress={onExport} disabled={busy}>
            <Row>
              <Text className="text-[16px] text-ink">バックアップを書き出す</Text>
              <Text className="text-ink-faint">↗</Text>
            </Row>
          </Pressable>
          <Divider />
          <Pressable onPress={onImport} disabled={busy}>
            <Row>
              <Text className="text-[16px] text-ink">バックアップを取り込む</Text>
              <Text className="text-ink-faint">↘</Text>
            </Row>
          </Pressable>
        </View>
        <Text className="mb-6 px-1 text-xs text-ink-faint">
          記録は JSON 形式で書き出せます。機種変更やバックアップにどうぞ。
        </Text>

        {/* Feedback */}
        <SectionLabel>このアプリについて</SectionLabel>
        <View className="mb-6 rounded-3xl bg-surface">
          <Pressable onPress={() => Linking.openURL(FEEDBACK_URL)}>
            <Row>
              <Text className="text-[16px] text-ink">フィードバックを送る</Text>
              <Text className="text-ink-faint">›</Text>
            </Row>
          </Pressable>
        </View>

        <Text className="px-1 text-center text-xs leading-5 text-ink-faint">
          {APP_NAME} は、誰かに見せるためではなく{'\n'}
          自分のために続ける、私的なジャーナルです。
        </Text>
      </ScrollView>
    </Screen>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <Text className="mb-2 px-1 text-sm font-semibold text-ink-soft">
      {children}
    </Text>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return (
    <View className="flex-row items-center justify-between px-4 py-3.5">
      {children}
    </View>
  );
}

function Divider() {
  return <View className="ml-4 h-px bg-border" />;
}
