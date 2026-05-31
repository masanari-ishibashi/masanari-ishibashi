import { Pressable, Text, View } from 'react-native';

import type { Entry } from '@/data/types';
import { DIRECTION_LABEL, TYPE_META } from '@/theme/tokens';

// One record in the timeline. The left border + emoji carry the type color so
// the type is identifiable at a glance.
export function EntryCard({
  entry,
  onPress,
}: {
  entry: Entry;
  onPress: () => void;
}) {
  const meta = TYPE_META[entry.type];
  return (
    <Pressable
      onPress={onPress}
      className={`mb-2 flex-row gap-3 rounded-2xl border border-border border-l-[3px] bg-surface px-4 py-3 active:opacity-70 ${meta.border}`}
    >
      <Text className="text-2xl leading-8">{entry.emoji ?? meta.emoji}</Text>
      <View className="flex-1">
        <View className="mb-0.5 flex-row items-center gap-2">
          <Text className={`text-xs font-semibold ${meta.fg}`}>{meta.label}</Text>
          {entry.person ? (
            <Text className="text-xs text-ink-faint" numberOfLines={1}>
              · {entry.person}
            </Text>
          ) : null}
        </View>
        <Text className="text-[15px] leading-5 text-ink">{entry.note}</Text>
        {entry.direction ? (
          <Text className="mt-1 text-xs text-ink-faint">
            {DIRECTION_LABEL[entry.direction]}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}
