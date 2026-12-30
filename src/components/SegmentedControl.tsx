import { Pressable, Text, View } from 'react-native';

export type Segment<T> = { value: T; label: string };

// Generic segmented control for small, mutually-exclusive choices
// (e.g. the optional direction selector). `null` is a valid value so a
// segment can represent "unset".
export function SegmentedControl<T>({
  segments,
  value,
  onChange,
}: {
  segments: Segment<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View className="flex-row rounded-xl bg-surface-2 p-1">
      {segments.map((seg) => {
        const active = seg.value === value;
        return (
          <Pressable
            key={String(seg.value)}
            onPress={() => onChange(seg.value)}
            className={`flex-1 items-center rounded-lg py-2 ${
              active ? 'bg-surface' : ''
            }`}
            style={
              active
                ? {
                    shadowColor: '#000',
                    shadowOpacity: 0.06,
                    shadowRadius: 3,
                    shadowOffset: { width: 0, height: 1 },
                    elevation: 1,
                  }
                : undefined
            }
          >
            <Text
              numberOfLines={1}
              className={`text-sm ${active ? 'font-semibold text-ink' : 'text-ink-soft'}`}
            >
              {seg.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
