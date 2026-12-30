// Test-only stand-in for `expo-sqlite`, backed by Node's built-in SQLite so the
// real SQL in src/data/sqlite.ts runs against a real engine (in memory).
// Only the subset of the async API the repository uses is implemented.

type Param = string | number | null;

type NodeStatement = {
  run(...params: Param[]): unknown;
  all(...params: Param[]): unknown[];
  get(...params: Param[]): unknown;
};
type NodeDatabase = {
  exec(sql: string): void;
  prepare(sql: string): NodeStatement;
};

// getBuiltinModule sidesteps Jest's resolver, which predates `node:sqlite`.
const { DatabaseSync } = (
  process as unknown as {
    getBuiltinModule(id: string): { DatabaseSync: new (path: string) => NodeDatabase };
  }
).getBuiltinModule('node:sqlite');

export async function openDatabaseAsync(_name: string) {
  const db = new DatabaseSync(':memory:');
  const api = {
    async execAsync(sql: string) {
      db.exec(sql);
    },
    async runAsync(sql: string, params: Param[] = []) {
      db.prepare(sql).run(...params);
    },
    async getAllAsync<T>(sql: string, params: Param[] = []): Promise<T[]> {
      return db.prepare(sql).all(...params) as T[];
    },
    async getFirstAsync<T>(sql: string, params: Param[] = []): Promise<T | null> {
      return (db.prepare(sql).get(...params) as T | undefined) ?? null;
    },
    async withTransactionAsync(fn: () => Promise<void>) {
      db.exec('BEGIN');
      try {
        await fn();
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
  return api;
}
