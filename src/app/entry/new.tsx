import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native';

import { EntryForm } from '@/components/EntryForm';
import { Screen } from '@/components/Screen';
import { useEntryStore } from '@/store/useEntryStore';

export default function NewEntryScreen() {
  const router = useRouter();
  const add = useEntryStore((s) => s.add);

  return (
    <Screen edges={['top']}>
      <View className="flex-row items-center justify-between px-5 py-3">
        <Text className="text-lg font-bold text-ink">記録を追加</Text>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Text className="text-base text-accent">閉じる</Text>
        </Pressable>
      </View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <EntryForm
          submitLabel="残す"
          onSubmit={async (input) => {
            await add(input);
            router.back();
          }}
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}
