import { Pressable, Text, View } from 'react-native';

import type { EntryType } from '@/data/types';
import { TYPE_META } from '@/theme/tokens';

// A selectable pill for an entry type. Used in the form and the filter bar.
export function TypeChip({
  type,
  selected,
  onPress,
}: {
  type: EntryType;
  selected: boolean;
  onPress: () => void;
}) {
  const meta = TYPE_META[type];
  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center gap-1.5 rounded-full border px-3.5 py-2 ${
        selected ? `${meta.softBg} border-transparent` : 'border-border bg-surface'
      }`}
    >
      <Text className="text-base">{meta.emoji}</Text>
      <Text
        className={`text-sm font-medium ${selected ? meta.fg : 'text-ink-soft'}`}
      >
        {meta.label}
      </Text>
    </Pressable>
  );
}

// A small static badge (non-interactive) for showing a type at a glance.
export function TypeDot({ type }: { type: EntryType }) {
  const meta = TYPE_META[type];
  return (
    <View className="flex-row items-center gap-1.5">
      <View className={`h-2 w-2 rounded-full ${meta.dot}`} />
      <Text className={`text-xs font-medium ${meta.fg}`}>{meta.label}</Text>
    </View>
  );
}
