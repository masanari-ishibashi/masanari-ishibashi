import { MemoryEntryRepository } from './memory';
import type { EntryRepository } from './repository';

// Web preview: Metro picks this file over index.ts on web. Entries persist in
// localStorage. Native builds keep using SQLite (see index.ts).
let instance: EntryRepository | null = null;

export function getRepository(): EntryRepository {
  if (!instance) {
    const storage = typeof localStorage === 'undefined' ? undefined : localStorage;
    instance = new MemoryEntryRepository(storage);
  }
  return instance;
}

export type { EntryRepository } from './repository';
export * from './types';
