import { Pressable, ScrollView, Text, View } from 'react-native';

import { SegmentedControl } from '@/components/SegmentedControl';
import { TypeChip } from '@/components/TypeChip';
import { ENTRY_TYPES, type Direction } from '@/data/types';
import { useEntryStore } from '@/store/useEntryStore';
import { DIRECTION_SHORT_LABEL } from '@/theme/tokens';

// Toggle for the extra (direction + person) filters. Lives in the screen
// header so it is never clipped by the horizontally scrolling chip row.
export function FilterToggle({
  expanded,
  onPress,
}: {
  expanded: boolean;
  onPress: () => void;
}) {
  const filter = useEntryStore((s) => s.filter);
  const extraActive = !!filter.person || !!filter.direction;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      className="flex-row items-center gap-1 rounded-full border border-border bg-surface px-3 py-1.5"
    >
      {extraActive ? <View className="h-1.5 w-1.5 rounded-full bg-ink" /> : null}
      <Text className="text-sm text-ink-soft">
        絞り込み {expanded ? '▲' : '▼'}
      </Text>
    </Pressable>
  );
}

// Filtering for the timeline: by type (always visible), and optionally by
// direction + person (revealed on demand to keep the default view calm).
export function FilterBar({ expanded }: { expanded: boolean }) {
  const filter = useEntryStore((s) => s.filter);
  const people = useEntryStore((s) => s.people);
  const setFilter = useEntryStore((s) => s.setFilter);

  const active = !!filter.type || !!filter.person || !!filter.direction;

  return (
    <View className="px-5 pb-2 pt-1">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, alignItems: 'center' }}
      >
        {ENTRY_TYPES.map((t) => (
          <TypeChip
            key={t}
            type={t}
            selected={filter.type === t}
            onPress={() =>
              setFilter({ ...filter, type: filter.type === t ? undefined : t })
            }
          />
        ))}
      </ScrollView>

      {expanded ? (
        <View className="mt-3 gap-3">
          <SegmentedControl<Direction | undefined>
            value={filter.direction}
            onChange={(d) => setFilter({ ...filter, direction: d })}
            segments={[
              { value: undefined, label: 'すべて' },
              { value: 'did', label: DIRECTION_SHORT_LABEL.did },
              { value: 'received', label: DIRECTION_SHORT_LABEL.received },
            ]}
          />
          {people.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {people.map((p) => {
                const on = filter.person === p;
                return (
                  <Pressable
                    key={p}
                    onPress={() =>
                      setFilter({ ...filter, person: on ? undefined : p })
                    }
                    className={`rounded-full border px-3 py-1.5 ${
                      on ? 'border-transparent bg-ink' : 'border-border bg-surface-2'
                    }`}
                  >
                    <Text
                      className={`text-sm ${on ? 'font-medium text-bg' : 'text-ink-soft'}`}
                    >
                      {p}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : (
            <Text className="text-xs text-ink-faint">
              相手を書いた記録が増えると、ここで絞り込めます。
            </Text>
          )}
        </View>
      ) : null}

      {active ? (
        <Pressable onPress={() => setFilter({})} className="mt-2 self-start">
          <Text className="text-sm text-accent">絞り込みをクリア</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
