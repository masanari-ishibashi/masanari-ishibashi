// One behavioural suite run against every EntryRepository implementation, so
// the native (SQLite) and web-preview (memory) stores can never drift apart —
// and so a future cloud implementation has a ready-made spec to pass.
import { MemoryEntryRepository, type KeyValueStorage } from '../memory';
import type { EntryRepository } from '../repository';
import { SqliteEntryRepository } from '../sqlite';
import type { Entry, NewEntry } from '../types';

jest.mock('expo-sqlite', () => require('@/test/sqliteShim'));
jest.mock('expo-crypto', () => ({ randomUUID: () => globalThis.crypto.randomUUID() }));

const base: NewEntry = { type: 'kindness', note: 'note', date: '2026-05-10' };

const implementations: [string, () => EntryRepository][] = [
  ['SqliteEntryRepository', () => new SqliteEntryRepository()],
  ['MemoryEntryRepository', () => new MemoryEntryRepository()],
];

describe.each(implementations)('%s', (_name, make) => {
  let repo: EntryRepository;

  beforeEach(async () => {
    repo = make();
    await repo.init();
  });

  // Distinct createdAt values so ordering ties are deterministic.
  async function add(input: Partial<NewEntry>) {
    const entry = await repo.create({ ...base, ...input });
    await new Promise((r) => setTimeout(r, 2));
    return entry;
  }

  it('creates an entry with id/timestamps and normalized text', async () => {
    const e = await repo.create({
      ...base,
      note: '  道案内をした  ',
      person: '   ',
      emoji: '🌱',
      direction: 'did',
    });
    expect(e.id).toMatch(/[0-9a-f-]{36}/);
    expect(e.note).toBe('道案内をした');
    expect(e.person).toBeUndefined(); // whitespace-only person is dropped
    expect(e.createdAt).toBe(e.updatedAt);
    expect(await repo.getById(e.id)).toEqual(e);
  });

  it('returns null for an unknown id', async () => {
    expect(await repo.getById('nope')).toBeNull();
  });

  it('lists newest date first, then newest created first', async () => {
    const older = await add({ note: 'older', date: '2026-05-01' });
    const sameDayFirst = await add({ note: 'same-1', date: '2026-05-09' });
    const sameDaySecond = await add({ note: 'same-2', date: '2026-05-09' });
    const newest = await add({ note: 'newest', date: '2026-05-10' });
    const ids = (await repo.list()).map((e) => e.id);
    expect(ids).toEqual([newest.id, sameDaySecond.id, sameDayFirst.id, older.id]);
  });

  it('paginates with limit/offset without gaps or duplicates', async () => {
    for (let i = 1; i <= 7; i++) {
      await add({ note: `n${i}`, date: `2026-05-0${i}` });
    }
    const page1 = await repo.list({ limit: 3, offset: 0 });
    const page2 = await repo.list({ limit: 3, offset: 3 });
    const page3 = await repo.list({ limit: 3, offset: 6 });
    expect([...page1, ...page2, ...page3].map((e) => e.note)).toEqual([
      'n7', 'n6', 'n5', 'n4', 'n3', 'n2', 'n1',
    ]);
    expect(page3).toHaveLength(1);
  });

  it('filters by type, direction and person (combined with AND)', async () => {
    await add({ type: 'gratitude', person: '母', direction: 'received' });
    await add({ type: 'gratitude', person: '同僚', direction: 'received' });
    await add({ type: 'gift', person: '母', direction: 'did' });
    await add({ type: 'kindness' });

    expect(await repo.list({ type: 'gratitude' })).toHaveLength(2);
    expect(await repo.list({ person: '母' })).toHaveLength(2);
    expect(await repo.list({ direction: 'did' })).toHaveLength(1);
    const both = await repo.list({ type: 'gratitude', person: '母' });
    expect(both).toHaveLength(1);
    expect(both[0].direction).toBe('received');
  });

  it('updates fields, bumps updatedAt, and supports clearing person', async () => {
    const e = await add({ person: '母', note: 'before' });
    await new Promise((r) => setTimeout(r, 5));
    const u = await repo.update(e.id, { note: '  after ', type: 'gift', person: '' });
    expect(u.note).toBe('after');
    expect(u.type).toBe('gift');
    expect(u.person).toBeUndefined();
    expect(u.createdAt).toBe(e.createdAt);
    expect(u.updatedAt > e.updatedAt).toBe(true);
    expect(await repo.getById(e.id)).toEqual(u);
  });

  it('throws when updating a missing entry', async () => {
    await expect(repo.update('missing', { note: 'x' })).rejects.toThrow();
  });

  it('removes an entry', async () => {
    const e = await add({});
    await repo.remove(e.id);
    expect(await repo.getById(e.id)).toBeNull();
    expect(await repo.list()).toHaveLength(0);
  });

  it('suggests people by frequency, then most recent', async () => {
    await add({ person: 'A' });
    await add({ person: 'B' });
    await add({ person: 'B' });
    await add({ person: 'C' }); // ties with A on count but is more recent
    expect(await repo.listPeople()).toEqual(['B', 'C', 'A']);
  });

  it('summarizes a half-open date range', async () => {
    await add({ type: 'kindness', date: '2026-04-30' }); // before range
    await add({ type: 'kindness', date: '2026-05-01', direction: 'did', person: '母' });
    await add({ type: 'gratitude', date: '2026-05-15', direction: 'received', person: '母' });
    await add({ type: 'gift', date: '2026-05-31', person: '友人' });
    await add({ type: 'gift', date: '2026-06-01' }); // excluded: `to` is exclusive

    const s = await repo.summary('2026-05-01', '2026-06-01');
    expect(s.total).toBe(3);
    expect(s.byType).toEqual({ kindness: 1, gratitude: 1, gift: 1 });
    expect(s.byDirection).toEqual({ did: 1, received: 1 });
    expect(s.byPerson).toEqual([
      { person: '母', count: 2 },
      { person: '友人', count: 1 },
    ]);
  });

  it('returns zeroed aggregates for an empty range', async () => {
    const s = await repo.summary('2026-01-01', '2026-02-01');
    expect(s).toEqual({
      total: 0,
      byType: { kindness: 0, gratitude: 0, gift: 0 },
      byDirection: { did: 0, received: 0 },
      byPerson: [],
    });
  });

  it('round-trips export → import (replace) losslessly', async () => {
    await add({ type: 'gift', person: '母', emoji: '🎁', direction: 'did' });
    await add({ type: 'gratitude' });
    const dump = await repo.exportAll();

    const fresh = make();
    await fresh.init();
    expect(await fresh.importAll(dump, 'replace')).toBe(2);
    expect(await fresh.exportAll()).toEqual(dump);
  });

  it('merge keeps existing rows and overwrites matching ids', async () => {
    const keep = await add({ note: 'keep' });
    const changed = await add({ note: 'old' });
    const incoming: Entry[] = [
      { ...changed, note: 'new' },
      { ...changed, id: 'imported-id', note: 'imported' },
    ];
    await repo.importAll(incoming, 'merge');
    const notes = (await repo.exportAll()).map((e) => e.note).sort();
    expect(notes).toEqual(['imported', 'keep', 'new']);
    expect((await repo.getById(keep.id))?.note).toBe('keep');
  });

  it('replace discards existing rows', async () => {
    await add({ note: 'old' });
    await repo.importAll([{ ...(await add({ note: 'tmp' })), id: 'x', note: 'only' }], 'replace');
    expect((await repo.exportAll()).map((e) => e.note)).toEqual(['only']);
  });
});

describe('MemoryEntryRepository persistence', () => {
  it('reloads entries from storage on init', async () => {
    const data = new Map<string, string>();
    const storage: KeyValueStorage = {
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => void data.set(k, v),
    };
    const first = new MemoryEntryRepository(storage);
    await first.init();
    const e = await first.create(base);

    const second = new MemoryEntryRepository(storage);
    await second.init();
    expect(await second.getById(e.id)).toEqual(e);
  });

  it('ignores corrupted storage instead of crashing', async () => {
    const storage: KeyValueStorage = { getItem: () => '{not json', setItem: () => {} };
    const repo = new MemoryEntryRepository(storage);
    await repo.init();
    expect(await repo.list()).toEqual([]);
  });
});
