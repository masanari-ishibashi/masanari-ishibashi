// Core domain types. Kept free of any storage/UI concerns so the same shapes
// can later flow through a remote (e.g. Supabase) repository unchanged.

export const ENTRY_TYPES = ['kindness', 'gratitude', 'gift'] as const;
export type EntryType = (typeof ENTRY_TYPES)[number];

// Direction is purely for personal reflection ("did I do this / did I receive
// or feel it?"). It is optional and never implies sending anything to anyone.
export const DIRECTIONS = ['did', 'received'] as const;
export type Direction = (typeof DIRECTIONS)[number];

export type Entry = {
  id: string;
  type: EntryType;
  direction?: Direction;
  /** Free-text personal note about the other party. Never sent anywhere. */
  person?: string;
  note: string;
  emoji?: string;
  /** The day the entry is about (ISO date string). */
  date: string;
  /** When the row was created (ISO datetime). */
  createdAt: string;
  /** When the row was last edited (ISO datetime). */
  updatedAt: string;
};

// Fields a caller provides when creating an entry; the repository fills in
// id/createdAt/updatedAt.
export type NewEntry = {
  type: EntryType;
  direction?: Direction;
  person?: string;
  note: string;
  emoji?: string;
  date: string;
};

export type EntryPatch = Partial<NewEntry>;

// Filtering for the timeline. All fields are optional / additive.
export type EntryQuery = {
  type?: EntryType;
  person?: string;
  direction?: Direction;
  /** Page size for infinite scroll. */
  limit?: number;
  /** Offset for infinite scroll. */
  offset?: number;
};

// Aggregates for the reflection screen, scoped to a date range.
export type Summary = {
  total: number;
  byType: Record<EntryType, number>;
  byDirection: Record<Direction, number>;
  /** Top people by entry count, descending. */
  byPerson: { person: string; count: number }[];
};
