import { Link, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  SectionList,
  Text,
  View,
} from 'react-native';

import { EntryCard } from '@/components/EntryCard';
import { EmptyFiltered, EmptyState } from '@/components/EmptyState';
import { FilterBar, FilterToggle } from '@/components/FilterBar';
import { Screen } from '@/components/Screen';
import type { Entry } from '@/data/types';
import { formatDateHeader } from '@/lib/date';
import { useEntryStore } from '@/store/useEntryStore';

// Groups the (already newest-first) entries into date sections for display.
function toSections(entries: Entry[]) {
  const sections: { title: string; data: Entry[] }[] = [];
  let current: { title: string; key: string; data: Entry[] } | null = null;
  for (const e of entries) {
    if (!current || current.key !== e.date) {
      current = { key: e.date, title: formatDateHeader(e.date), data: [] };
      sections.push(current);
    }
    current.data.push(e);
  }
  return sections;
}

export default function TimelineScreen() {
  const router = useRouter();
  const entries = useEntryStore((s) => s.entries);
  const filter = useEntryStore((s) => s.filter);
  const loading = useEntryStore((s) => s.loading);
  const refreshing = useEntryStore((s) => s.refreshing);
  const loadingMore = useEntryStore((s) => s.loadingMore);
  const refresh = useEntryStore((s) => s.refresh);
  const loadMore = useEntryStore((s) => s.loadMore);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const sections = useMemo(() => toSections(entries), [entries]);
  const hasAnyFilter = !!filter.type || !!filter.person || !!filter.direction;
  const isEmpty = !loading && entries.length === 0;

  return (
    <Screen>
      <View className="flex-row items-center justify-between px-5 pb-1 pt-2">
        <Text className="text-2xl font-bold text-ink">記録</Text>
        <FilterToggle
          expanded={filtersOpen}
          onPress={() => setFiltersOpen((v) => !v)}
        />
      </View>

      <FilterBar expanded={filtersOpen} />

      {isEmpty ? (
        hasAnyFilter ? (
          <EmptyFiltered />
        ) : (
          <EmptyState />
        )
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 96 }}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <Text className="mb-1.5 mt-3 text-xs font-semibold text-ink-faint">
              {section.title}
            </Text>
          )}
          renderItem={({ item }) => (
            <EntryCard
              entry={item}
              onPress={() => router.push(`/entry/${item.id}`)}
            />
          )}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={refresh} />
          }
          onEndReachedThreshold={0.4}
          onEndReached={loadMore}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator className="my-4" color="#9b9890" />
            ) : null
          }
        />
      )}

      {/* Floating add button — one tap from anywhere to start a record. */}
      <Link href="/entry/new" asChild>
        <Pressable className="absolute bottom-6 right-6 h-14 w-14 items-center justify-center rounded-full bg-ink shadow-lg active:opacity-80">
          <Text className="text-3xl leading-9 text-bg">＋</Text>
        </Pressable>
      </Link>
    </Screen>
  );
}
