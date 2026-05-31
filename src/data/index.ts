import type { EntryRepository } from './repository';
import { SqliteEntryRepository } from './sqlite';

// App-wide singleton. Swap the implementation here (e.g. a SupabaseRepository
// that satisfies the same interface) to move storage to the cloud later.
let instance: EntryRepository | null = null;

export function getRepository(): EntryRepository {
  if (!instance) {
    instance = new SqliteEntryRepository();
  }
  return instance;
}

export type { EntryRepository } from './repository';
export * from './types';
