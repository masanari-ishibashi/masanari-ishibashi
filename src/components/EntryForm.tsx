import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { SegmentedControl } from '@/components/SegmentedControl';
import { TypeChip } from '@/components/TypeChip';
import { ENTRY_TYPES, type Direction, type EntryType, type NewEntry } from '@/data/types';
import { parseISODate, toISODate } from '@/lib/date';
import { useEntryStore } from '@/store/useEntryStore';
import { DIRECTION_SHORT_LABEL, EMOJI_CHOICES } from '@/theme/tokens';

type Initial = Partial<NewEntry>;

export function EntryForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: Initial;
  submitLabel: string;
  onSubmit: (input: NewEntry) => void | Promise<void>;
}) {
  const people = useEntryStore((s) => s.people);

  const [type, setType] = useState<EntryType>(initial?.type ?? 'kindness');
  const [note, setNote] = useState(initial?.note ?? '');
  const [emoji, setEmoji] = useState<string | undefined>(initial?.emoji);
  const [person, setPerson] = useState(initial?.person ?? '');
  const [direction, setDirection] = useState<Direction | null>(
    initial?.direction ?? null
  );
  const [date, setDate] = useState<Date>(
    initial?.date ? parseISODate(initial.date) : new Date()
  );
  const [showPicker, setShowPicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const canSubmit = note.trim().length > 0 && !submitting;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      await onSubmit({
        type,
        note: note.trim(),
        emoji,
        // Send '' (not undefined) when cleared so an edit can remove the
        // person; the repository normalizes blank strings to "no person".
        person: person.trim(),
        direction: direction ?? undefined,
        date: toISODate(date),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1 px-5"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        {/* Type — the only truly required choice; defaults to 善行. */}
        <FieldLabel>種類</FieldLabel>
        <View className="mb-5 flex-row flex-wrap gap-2">
          {ENTRY_TYPES.map((t) => (
            <TypeChip
              key={t}
              type={t}
              selected={type === t}
              onPress={() => setType(t)}
            />
          ))}
        </View>

        {/* Note */}
        <FieldLabel>ひとこと</FieldLabel>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="どんな小さなことでも"
          placeholderTextColor="#9b9890"
          multiline
          autoFocus={!initial?.note}
          className="mb-5 min-h-[88px] rounded-2xl border border-border bg-surface px-4 py-3 text-[16px] text-ink"
          style={{ textAlignVertical: 'top' }}
        />

        {/* Emoji (optional) */}
        <FieldLabel>絵文字（任意）</FieldLabel>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-5 -mx-1"
          contentContainerStyle={{ paddingHorizontal: 4, gap: 8 }}
        >
          <EmojiButton
            label="なし"
            selected={!emoji}
            onPress={() => setEmoji(undefined)}
          />
          {EMOJI_CHOICES.map((e) => (
            <EmojiButton
              key={e}
              label={e}
              selected={emoji === e}
              onPress={() => setEmoji(e)}
            />
          ))}
        </ScrollView>

        {/* Date */}
        <FieldLabel>日付</FieldLabel>
        <Pressable
          onPress={() => setShowPicker((v) => !v)}
          className="mb-2 flex-row items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3.5"
        >
          <Text className="text-[16px] text-ink">
            {date.getFullYear()}年{date.getMonth() + 1}月{date.getDate()}日
          </Text>
          <Text className="text-ink-faint">📅</Text>
        </Pressable>
        {showPicker ? (
          <DateTimePicker
            value={date}
            mode="date"
            maximumDate={new Date()}
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            onChange={(event, selected) => {
              if (Platform.OS !== 'ios') setShowPicker(false);
              if (event.type !== 'dismissed' && selected) setDate(selected);
            }}
          />
        ) : null}

        {/* Person (optional, self-note only) */}
        <FieldLabel hint="自分用のメモです。誰にも送られません。">
          相手・対象（任意）
        </FieldLabel>
        <TextInput
          value={person}
          onChangeText={setPerson}
          placeholder="例：母、となりの席の人、自分"
          placeholderTextColor="#9b9890"
          className="mb-2 rounded-2xl border border-border bg-surface px-4 py-3.5 text-[16px] text-ink"
        />
        {people.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-5 -mx-1"
            contentContainerStyle={{ paddingHorizontal: 4, gap: 8 }}
          >
            {people.map((p) => (
              <Pressable
                key={p}
                onPress={() => setPerson(p)}
                className="rounded-full border border-border bg-surface-2 px-3 py-1.5"
              >
                <Text className="text-sm text-ink-soft">{p}</Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <View className="mb-5" />
        )}

        {/* Direction (optional, for reflection) */}
        <FieldLabel hint="ふりかえりのための任意のメモです。">向き（任意）</FieldLabel>
        <SegmentedControl<Direction | null>
          value={direction}
          onChange={setDirection}
          segments={[
            { value: null, label: '指定なし' },
            { value: 'did', label: DIRECTION_SHORT_LABEL.did },
            { value: 'received', label: DIRECTION_SHORT_LABEL.received },
          ]}
        />
      </ScrollView>

      {/* Sticky submit */}
      <View className="border-t border-border bg-bg px-5 pb-6 pt-3">
        <Pressable
          onPress={handleSubmit}
          disabled={!canSubmit}
          className={`items-center rounded-2xl py-4 ${
            canSubmit ? 'bg-ink' : 'bg-surface-2'
          }`}
        >
          <Text
            className={`text-base font-semibold ${
              canSubmit ? 'text-bg' : 'text-ink-faint'
            }`}
          >
            {submitLabel}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function FieldLabel({
  children,
  hint,
}: {
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <View className="mb-2">
      <Text className="text-sm font-medium text-ink-soft">{children}</Text>
      {hint ? <Text className="mt-0.5 text-xs text-ink-faint">{hint}</Text> : null}
    </View>
  );
}

function EmojiButton({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={`h-11 min-w-11 items-center justify-center rounded-xl border px-3 ${
        selected ? 'border-ink bg-surface-2' : 'border-border bg-surface'
      }`}
    >
      <Text className={label === 'なし' ? 'text-sm text-ink-soft' : 'text-xl'}>
        {label}
      </Text>
    </Pressable>
  );
}
