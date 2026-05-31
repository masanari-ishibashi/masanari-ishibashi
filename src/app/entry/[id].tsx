import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';

import { EntryForm } from '@/components/EntryForm';
import { Screen } from '@/components/Screen';
import { getRepository } from '@/data';
import type { Entry } from '@/data/types';
import { useEntryStore } from '@/store/useEntryStore';

export default function EditEntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const edit = useEntryStore((s) => s.edit);
  const remove = useEntryStore((s) => s.remove);

  const [entry, setEntry] = useState<Entry | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    getRepository()
      .getById(id)
      .then((e) => {
        if (active) {
          setEntry(e);
          setLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, [id]);

  const confirmDelete = () => {
    Alert.alert('この記録を削除しますか？', '元に戻せません。', [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: '削除',
        style: 'destructive',
        onPress: async () => {
          await remove(id);
          router.back();
        },
      },
    ]);
  };

  return (
    <Screen edges={['top']}>
      <View className="flex-row items-center justify-between px-5 py-3">
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Text className="text-base text-accent">閉じる</Text>
        </Pressable>
        <Text className="text-lg font-bold text-ink">記録を編集</Text>
        <Pressable onPress={confirmDelete} hitSlop={8} disabled={!entry}>
          <Text className="text-base text-red-500">削除</Text>
        </Pressable>
      </View>

      {loaded && !entry ? (
        <View className="flex-1 items-center justify-center px-10">
          <Text className="text-ink-soft">記録が見つかりませんでした。</Text>
        </View>
      ) : entry ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1"
        >
          <EntryForm
            initial={entry}
            submitLabel="保存する"
            onSubmit={async (input) => {
              await edit(id, input);
              router.back();
            }}
          />
        </KeyboardAvoidingView>
      ) : null}
    </Screen>
  );
}
