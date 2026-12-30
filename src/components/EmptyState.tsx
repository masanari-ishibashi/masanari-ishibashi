import { Text, View } from 'react-native';

// Shown when there are no entries yet. Doubles as a tiny piece of onboarding:
// it states the philosophy — this journal is for you, not for anyone else.
export function EmptyState() {
  return (
    <View className="flex-1 items-center justify-center px-8">
      <Text className="mb-4 text-5xl">🌱</Text>
      <Text className="mb-3 text-center text-lg font-semibold text-ink">
        誰かに見せるためではなく、{'\n'}自分のために。
      </Text>
      {/* Short lines with explicit breaks so phrases never split mid-word. */}
      <Text className="text-center text-[15px] leading-6 text-ink-soft">
        小さな善行や、ありがとうの気持ち。{'\n'}
        贈ったもの、受け取ったもの。{'\n'}
        そっと書き留めておく場所です。
      </Text>
      <Text className="mt-6 text-center text-sm text-ink-faint">
        右下の ＋ から、ひとつ目を残してみましょう。
      </Text>
    </View>
  );
}

// Smaller variant for an empty filtered result.
export function EmptyFiltered() {
  return (
    <View className="flex-1 items-center justify-center px-10 py-20">
      <Text className="mb-3 text-3xl">🔍</Text>
      <Text className="text-center text-[15px] text-ink-soft">
        この条件に当てはまる記録はまだありません。
      </Text>
    </View>
  );
}
