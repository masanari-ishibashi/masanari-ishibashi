import { create } from 'zustand';

import { getRepository } from '@/data';
import type {
  Direction,
  Entry,
  EntryType,
  NewEntry,
} from '@/data/types';
import { track } from '@/lib/analytics';

const PAGE_SIZE = 30;

export type Filter = {
  type?: EntryType;
  person?: string;
  direction?: Direction;
};

type EntryState = {
  entries: Entry[];
  people: string[];
  filter: Filter;
  initialized: boolean;
  loading: boolean;
  refreshing: boolean;
  loadingMore: boolean;
  hasMore: boolean;

  init: () => Promise<void>;
  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;
  setFilter: (filter: Filter) => Promise<void>;
  clearFilter: () => Promise<void>;
  add: (input: NewEntry) => Promise<Entry>;
  edit: (id: string, patch: Partial<NewEntry>) => Promise<void>;
  remove: (id: string) => Promise<void>;
};

const repo = getRepository();

export const useEntryStore = create<EntryState>((set, get) => ({
  entries: [],
  people: [],
  filter: {},
  initialized: false,
  loading: false,
  refreshing: false,
  loadingMore: false,
  hasMore: true,

  init: async () => {
    if (get().initialized) return;
    set({ loading: true });
    await repo.init();
    const [entries, people] = await Promise.all([
      repo.list({ limit: PAGE_SIZE, offset: 0 }),
      repo.listPeople(),
    ]);
    set({
      entries,
      people,
      initialized: true,
      loading: false,
      hasMore: entries.length === PAGE_SIZE,
    });
  },

  refresh: async () => {
    set({ refreshing: true });
    const { filter } = get();
    const [entries, people] = await Promise.all([
      repo.list({ ...filter, limit: PAGE_SIZE, offset: 0 }),
      repo.listPeople(),
    ]);
    set({
      entries,
      people,
      refreshing: false,
      hasMore: entries.length === PAGE_SIZE,
    });
  },

  loadMore: async () => {
    const { entries, hasMore, loadingMore, filter } = get();
    if (!hasMore || loadingMore) return;
    set({ loadingMore: true });
    const next = await repo.list({
      ...filter,
      limit: PAGE_SIZE,
      offset: entries.length,
    });
    set({
      entries: [...entries, ...next],
      loadingMore: false,
      hasMore: next.length === PAGE_SIZE,
    });
  },

  setFilter: async (filter) => {
    set({ filter, loading: true });
    const entries = await repo.list({ ...filter, limit: PAGE_SIZE, offset: 0 });
    set({ entries, loading: false, hasMore: entries.length === PAGE_SIZE });
  },

  clearFilter: async () => {
    await get().setFilter({});
  },

  add: async (input) => {
    const entry = await repo.create(input);
    track('entry_created', { type: input.type });
    await get().refresh();
    return entry;
  },

  edit: async (id, patch) => {
    await repo.update(id, patch);
    track('entry_edited');
    await get().refresh();
  },

  remove: async (id) => {
    await repo.remove(id);
    track('entry_deleted');
    await get().refresh();
  },
}));
