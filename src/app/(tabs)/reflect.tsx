import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { getRepository } from '@/data';
import { ENTRY_TYPES, type Summary } from '@/data/types';
import { track } from '@/lib/analytics';
import { monthRange } from '@/lib/date';
import { TYPE_META } from '@/theme/tokens';

export default function ReflectScreen() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const { from, to, label } = monthRange(new Date());

  // Recompute whenever this tab gains focus, so new records show up.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      track('reflection_viewed');
      getRepository()
        .summary(from, to)
        .then((s) => {
          if (active) setSummary(s);
        });
      return () => {
        active = false;
      };
    }, [from, to])
  );

  const total = summary?.total ?? 0;
  const maxType = summary
    ? Math.max(1, ...ENTRY_TYPES.map((t) => summary.byType[t]))
    : 1;

  return (
    <Screen>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, paddingBottom: 48 }}
      >
        <Text className="text-2xl font-bold text-ink">ふりかえり</Text>
        <Text className="mb-6 mt-1 text-sm text-ink-soft">{label}</Text>

        {/* Headline — warm, never evaluative. */}
        <View className="mb-6 rounded-3xl bg-surface p-6">
          {total === 0 ? (
            <Text className="text-center text-[15px] leading-6 text-ink-soft">
              今月はまだ記録がありません。{'\n'}
              焦らず、思い出したときにそっと。
            </Text>
          ) : (
            <>
              <Text className="text-center text-5xl font-bold text-ink">
                {total}
              </Text>
              <Text className="mt-2 text-center text-[15px] text-ink-soft">
                今月、{total} 件の小さな良いことに気づきました。
              </Text>
            </>
          )}
        </View>

        {total > 0 && summary ? (
          <>
            {/* Type breakdown */}
            <SectionTitle>種類のいろどり</SectionTitle>
            <View className="mb-6 gap-3 rounded-3xl bg-surface p-5">
              {ENTRY_TYPES.map((t) => {
                const meta = TYPE_META[t];
                const n = summary.byType[t];
                return (
                  <View key={t}>
                    <View className="mb-1 flex-row justify-between">
                      <Text className="text-sm text-ink-soft">
                        {meta.emoji} {meta.label}
                      </Text>
                      <Text className="text-sm font-medium text-ink">{n}</Text>
                    </View>
                    <View className="h-2 overflow-hidden rounded-full bg-surface-2">
                      <View
                        className={`h-full rounded-full ${meta.dot}`}
                        style={{ width: `${(n / maxType) * 100}%` }}
                      />
                    </View>
                  </View>
                );
              })}
            </View>

            {/* People */}
            {summary.byPerson.length > 0 ? (
              <>
                <SectionTitle>よく思い浮かんだ相手</SectionTitle>
                <View className="mb-6 flex-row flex-wrap gap-2 rounded-3xl bg-surface p-5">
                  {summary.byPerson.map((p) => (
                    <View
                      key={p.person}
                      className="flex-row items-center gap-1.5 rounded-full bg-surface-2 px-3 py-2"
                    >
                      <Text className="text-sm text-ink">{p.person}</Text>
                      <Text className="text-xs text-ink-faint">{p.count}</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : null}

            {/* Direction, only if used */}
            {summary.byDirection.did + summary.byDirection.received > 0 ? (
              <>
                <SectionTitle>した / 受け取った</SectionTitle>
                <View className="mb-2 flex-row gap-3">
                  <DirCard
                    label="自分がした"
                    count={summary.byDirection.did}
                  />
                  <DirCard
                    label="受け取った・感じた"
                    count={summary.byDirection.received}
                  />
                </View>
              </>
            ) : null}

            <Text className="mt-4 text-center text-xs leading-5 text-ink-faint">
              これは誰かと比べるための数字ではありません。{'\n'}
              あなたが気づいた瞬間の、やわらかな記録です。
            </Text>
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <Text className="mb-2 text-sm font-semibold text-ink-soft">{children}</Text>
  );
}

function DirCard({ label, count }: { label: string; count: number }) {
  return (
    <View className="flex-1 rounded-3xl bg-surface p-5">
      <Text className="text-3xl font-bold text-ink">{count}</Text>
      <Text className="mt-1 text-xs text-ink-soft">{label}</Text>
    </View>
  );
}
