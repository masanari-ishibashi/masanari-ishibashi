import type { Entry, EntryPatch, EntryQuery, NewEntry, Summary } from './types';

// The single seam between the app and its storage. Everything above this line
// (store, screens) depends only on this interface, so swapping the local
// SQLite implementation for a cloud-synced one (Supabase, etc.) later is a
// matter of providing a new class — no UI changes required.
export interface EntryRepository {
  /** Create tables / run migrations. Safe to call repeatedly. */
  init(): Promise<void>;

  create(input: NewEntry): Promise<Entry>;
  update(id: string, patch: EntryPatch): Promise<Entry>;
  remove(id: string): Promise<void>;
  getById(id: string): Promise<Entry | null>;

  /** Newest-first list, with optional filtering + pagination. */
  list(query?: EntryQuery): Promise<Entry[]>;

  /** Distinct people previously entered, most-used first (for suggestions). */
  listPeople(): Promise<string[]>;

  /** Aggregates for a half-open date range [from, to) of ISO date strings. */
  summary(from: string, to: string): Promise<Summary>;

  /** Full dump for JSON export. */
  exportAll(): Promise<Entry[]>;

  /** Replace the entire dataset (used by JSON import). */
  importAll(entries: Entry[], mode: 'merge' | 'replace'): Promise<number>;
}
