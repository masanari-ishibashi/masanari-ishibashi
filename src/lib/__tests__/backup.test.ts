import { parseBackup } from '../backup';

// backup.ts pulls in native modules at import time; only the pure parser is tested.
jest.mock('expo-document-picker', () => ({}));
jest.mock('expo-file-system/legacy', () => ({}));
jest.mock('expo-sharing', () => ({}));
jest.mock('@/data', () => ({ getRepository: jest.fn() }));

const valid = {
  id: 'a',
  type: 'gift',
  note: '手紙',
  date: '2026-05-01',
  createdAt: '2026-05-01T10:00:00.000Z',
  updatedAt: '2026-05-02T10:00:00.000Z',
  person: '母',
  emoji: '🎁',
  direction: 'did',
};

describe('parseBackup', () => {
  it('accepts the app export format', () => {
    const raw = JSON.stringify({ schema: 'sottocho', version: 1, entries: [valid] });
    expect(parseBackup(raw)).toEqual([valid]);
  });

  it('accepts a bare array of entries', () => {
    expect(parseBackup(JSON.stringify([valid]))).toHaveLength(1);
  });

  it('skips invalid rows and keeps valid ones', () => {
    const raw = JSON.stringify([
      valid,
      { ...valid, id: 'b', type: 'unknown' },
      { ...valid, id: 'c', note: 42 },
      { id: 'd' },
    ]);
    expect(parseBackup(raw).map((e) => e.id)).toEqual(['a']);
  });

  it('drops unknown direction values and fills missing timestamps', () => {
    const [e] = parseBackup(
      JSON.stringify([{ id: 'x', type: 'kindness', note: 'n', date: '2026-05-01', direction: 'sideways' }])
    );
    expect(e.direction).toBeUndefined();
    expect(e.createdAt).toEqual(expect.any(String));
    expect(e.updatedAt).toBe(e.createdAt);
  });

  it('falls back to createdAt when updatedAt is missing', () => {
    const { updatedAt: _omit, ...noUpdated } = valid;
    expect(parseBackup(JSON.stringify([noUpdated]))[0].updatedAt).toBe(valid.createdAt);
  });

  it('throws friendly errors for unreadable or empty files', () => {
    expect(() => parseBackup('not json')).toThrow('JSON を読み取れませんでした');
    expect(() => parseBackup('{"foo":1}')).toThrow('対応していない形式');
    expect(() => parseBackup('[]')).toThrow('取り込める記録が見つかりません');
  });
});
