import { Link, Stack } from 'expo-router';
import { Text, View } from 'react-native';

export default function NotFound() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not Found' }} />
      <View className="flex-1 items-center justify-center gap-4 bg-bg px-8">
        <Text className="text-center text-base text-ink-soft">
          このページは見つかりませんでした。
        </Text>
        <Link href="/">
          <Text className="text-accent">記録に戻る</Text>
        </Link>
      </View>
    </>
  );
}
