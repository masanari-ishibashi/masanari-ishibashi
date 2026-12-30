import * as Crypto from 'expo-crypto';

import type { EntryRepository } from './repository';
import {
  DIRECTIONS,
  ENTRY_TYPES,
  type Direction,
  type Entry,
  type EntryPatch,
  type EntryQuery,
  type EntryType,
  type NewEntry,
  type Summary,
} from './types';

// Minimal string key-value store (localStorage satisfies this).
export type KeyValueStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

const STORAGE_KEY = 'kindnote.entries.v1';

// In-memory repository with optional persistence to a key-value store.
// Used for the web preview (expo-sqlite's web support is still experimental)
// and mirrors the SQLite implementation's ordering and aggregation rules.
export class MemoryEntryRepository implements EntryRepository {
  private entries: Entry[] = [];

  constructor(private storage?: KeyValueStorage) {}

  async init(): Promise<void> {
    const raw = this.storage?.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) this.entries = parsed;
      } catch {
        this.entries = [];
      }
    }
  }

  private persist() {
    this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.entries));
  }

  async create(input: NewEntry): Promise<Entry> {
    const now = new Date().toISOString();
    const entry: Entry = {
      id: Crypto.randomUUID(),
      type: input.type,
      direction: input.direction,
      person: normalize(input.person),
      note: input.note.trim(),
      emoji: input.emoji,
      date: input.date,
      createdAt: now,
      updatedAt: now,
    };
    this.entries.push(entry);
    this.persist();
    return entry;
  }

  async update(id: string, patch: EntryPatch): Promise<Entry> {
    const i = this.entries.findIndex((e) => e.id === id);
    if (i < 0) throw new Error(`Entry not found: ${id}`);
    const existing = this.entries[i];
    const next: Entry = {
      ...existing,
      ...patch,
      person: patch.person !== undefined ? normalize(patch.person) : existing.person,
      note: patch.note !== undefined ? patch.note.trim() : existing.note,
      updatedAt: new Date().toISOString(),
    };
    this.entries[i] = next;
    this.persist();
    return next;
  }

  async remove(id: string): Promise<void> {
    this.entries = this.entries.filter((e) => e.id !== id);
    this.persist();
  }

  async getById(id: string): Promise<Entry | null> {
    return this.entries.find((e) => e.id === id) ?? null;
  }

  async list(query: EntryQuery = {}): Promise<Entry[]> {
    const limit = query.limit ?? 50;
    const offset = query.offset ?? 0;
    return sortNewestFirst(
      this.entries.filter(
        (e) =>
          (!query.type || e.type === query.type) &&
          (!query.direction || e.direction === query.direction) &&
          (!query.person || e.person === query.person)
      )
    ).slice(offset, offset + limit);
  }

  async listPeople(): Promise<string[]> {
    const stats = new Map<string, { count: number; last: string }>();
    for (const e of this.entries) {
      if (!e.person) continue;
      const s = stats.get(e.person) ?? { count: 0, last: '' };
      s.count += 1;
      if (e.createdAt > s.last) s.last = e.createdAt;
      stats.set(e.person, s);
    }
    return [...stats.entries()]
      .sort((a, b) => b[1].count - a[1].count || b[1].last.localeCompare(a[1].last))
      .slice(0, 30)
      .map(([person]) => person);
  }

  async summary(from: string, to: string): Promise<Summary> {
    const inRange = this.entries.filter((e) => e.date >= from && e.date < to);
    const byType = Object.fromEntries(ENTRY_TYPES.map((t) => [t, 0])) as Record<EntryType, number>;
    const byDirection = Object.fromEntries(DIRECTIONS.map((d) => [d, 0])) as Record<Direction, number>;
    const people = new Map<string, number>();
    for (const e of inRange) {
      byType[e.type] += 1;
      if (e.direction) byDirection[e.direction] += 1;
      if (e.person) people.set(e.person, (people.get(e.person) ?? 0) + 1);
    }
    return {
      total: inRange.length,
      byType,
      byDirection,
      byPerson: [...people.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([person, count]) => ({ person, count })),
    };
  }

  async exportAll(): Promise<Entry[]> {
    return sortNewestFirst(this.entries);
  }

  async importAll(entries: Entry[], mode: 'merge' | 'replace'): Promise<number> {
    const byId = new Map(
      (mode === 'replace' ? [] : this.entries).map((e) => [e.id, e] as const)
    );
    for (const e of entries) byId.set(e.id, { ...e, updatedAt: e.updatedAt ?? e.createdAt });
    this.entries = [...byId.values()];
    this.persist();
    return entries.length;
  }
}

function sortNewestFirst(list: Entry[]): Entry[] {
  return [...list].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
  );
}

function normalize(s?: string): string | undefined {
  const t = s?.trim();
  return t ? t : undefined;
}
