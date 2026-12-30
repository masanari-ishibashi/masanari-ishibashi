import * as SQLite from 'expo-sqlite';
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

const DB_NAME = 'kindness.db';

// Shape of a row as stored in SQLite (nullable text columns).
type Row = {
  id: string;
  type: string;
  direction: string | null;
  person: string | null;
  note: string;
  emoji: string | null;
  date: string;
  created_at: string;
  updated_at: string;
};

function rowToEntry(r: Row): Entry {
  return {
    id: r.id,
    type: r.type as EntryType,
    direction: (r.direction ?? undefined) as Direction | undefined,
    person: r.person ?? undefined,
    note: r.note,
    emoji: r.emoji ?? undefined,
    date: r.date,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

// SQLite-backed repository. The only file that knows about SQL; everything
// else speaks the EntryRepository interface.
export class SqliteEntryRepository implements EntryRepository {
  // Memoize the open promise (not the handle) so concurrent first calls
  // share one connection instead of racing to open two.
  private dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

  private getDb(): Promise<SQLite.SQLiteDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = SQLite.openDatabaseAsync(DB_NAME).catch((e) => {
        this.dbPromise = null; // allow a retry after a failed open
        throw e;
      });
    }
    return this.dbPromise;
  }

  async init(): Promise<void> {
    const db = await this.getDb();
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS entries (
        id TEXT PRIMARY KEY NOT NULL,
        type TEXT NOT NULL,
        direction TEXT,
        person TEXT,
        note TEXT NOT NULL,
        emoji TEXT,
        date TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_entries_date ON entries(date DESC, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_entries_type ON entries(type);
      CREATE INDEX IF NOT EXISTS idx_entries_person ON entries(person);
    `);
  }

  async create(input: NewEntry): Promise<Entry> {
    const db = await this.getDb();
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
    await db.runAsync(
      `INSERT INTO entries (id, type, direction, person, note, emoji, date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        entry.id,
        entry.type,
        entry.direction ?? null,
        entry.person ?? null,
        entry.note,
        entry.emoji ?? null,
        entry.date,
        entry.createdAt,
        entry.updatedAt,
      ]
    );
    return entry;
  }

  async update(id: string, patch: EntryPatch): Promise<Entry> {
    const db = await this.getDb();
    const existing = await this.getById(id);
    if (!existing) throw new Error(`Entry not found: ${id}`);

    const next: Entry = {
      ...existing,
      ...patch,
      person:
        patch.person !== undefined ? normalize(patch.person) : existing.person,
      note: patch.note !== undefined ? patch.note.trim() : existing.note,
      updatedAt: new Date().toISOString(),
    };
    await db.runAsync(
      `UPDATE entries
       SET type = ?, direction = ?, person = ?, note = ?, emoji = ?, date = ?, updated_at = ?
       WHERE id = ?`,
      [
        next.type,
        next.direction ?? null,
        next.person ?? null,
        next.note,
        next.emoji ?? null,
        next.date,
        next.updatedAt,
        id,
      ]
    );
    return next;
  }

  async remove(id: string): Promise<void> {
    const db = await this.getDb();
    await db.runAsync(`DELETE FROM entries WHERE id = ?`, [id]);
  }

  async getById(id: string): Promise<Entry | null> {
    const db = await this.getDb();
    const row = await db.getFirstAsync<Row>(
      `SELECT * FROM entries WHERE id = ?`,
      [id]
    );
    return row ? rowToEntry(row) : null;
  }

  async list(query: EntryQuery = {}): Promise<Entry[]> {
    const db = await this.getDb();
    const where: string[] = [];
    const params: (string | number)[] = [];

    if (query.type) {
      where.push('type = ?');
      params.push(query.type);
    }
    if (query.direction) {
      where.push('direction = ?');
      params.push(query.direction);
    }
    if (query.person) {
      where.push('person = ?');
      params.push(query.person);
    }

    const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const limit = query.limit ?? 50;
    const offset = query.offset ?? 0;

    const rows = await db.getAllAsync<Row>(
      `SELECT * FROM entries
       ${whereClause}
       ORDER BY date DESC, created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    return rows.map(rowToEntry);
  }

  async listPeople(): Promise<string[]> {
    const db = await this.getDb();
    const rows = await db.getAllAsync<{ person: string }>(
      `SELECT person FROM entries
       WHERE person IS NOT NULL AND person <> ''
       GROUP BY person
       ORDER BY COUNT(*) DESC, MAX(created_at) DESC
       LIMIT 30`
    );
    return rows.map((r) => r.person);
  }

  async summary(from: string, to: string): Promise<Summary> {
    const db = await this.getDb();
    const range: [string, string] = [from, to];

    const totalRow = await db.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM entries WHERE date >= ? AND date < ?`,
      range
    );

    const typeRows = await db.getAllAsync<{ type: string; n: number }>(
      `SELECT type, COUNT(*) AS n FROM entries
       WHERE date >= ? AND date < ? GROUP BY type`,
      range
    );
    const dirRows = await db.getAllAsync<{ direction: string | null; n: number }>(
      `SELECT direction, COUNT(*) AS n FROM entries
       WHERE date >= ? AND date < ? AND direction IS NOT NULL GROUP BY direction`,
      range
    );
    const personRows = await db.getAllAsync<{ person: string; n: number }>(
      `SELECT person, COUNT(*) AS n FROM entries
       WHERE date >= ? AND date < ? AND person IS NOT NULL AND person <> ''
       GROUP BY person ORDER BY n DESC LIMIT 8`,
      range
    );

    const byType = Object.fromEntries(
      ENTRY_TYPES.map((t) => [t, 0])
    ) as Record<EntryType, number>;
    for (const r of typeRows) byType[r.type as EntryType] = r.n;

    const byDirection = Object.fromEntries(
      DIRECTIONS.map((d) => [d, 0])
    ) as Record<Direction, number>;
    for (const r of dirRows) {
      if (r.direction) byDirection[r.direction as Direction] = r.n;
    }

    return {
      total: totalRow?.n ?? 0,
      byType,
      byDirection,
      byPerson: personRows.map((r) => ({ person: r.person, count: r.n })),
    };
  }

  async exportAll(): Promise<Entry[]> {
    const db = await this.getDb();
    const rows = await db.getAllAsync<Row>(
      `SELECT * FROM entries ORDER BY date DESC, created_at DESC`
    );
    return rows.map(rowToEntry);
  }

  async importAll(
    entries: Entry[],
    mode: 'merge' | 'replace'
  ): Promise<number> {
    const db = await this.getDb();
    let written = 0;
    await db.withTransactionAsync(async () => {
      if (mode === 'replace') {
        await db.runAsync(`DELETE FROM entries`);
      }
      for (const e of entries) {
        // On merge, INSERT OR REPLACE keeps the imported version for matching ids.
        await db.runAsync(
          `INSERT OR REPLACE INTO entries
           (id, type, direction, person, note, emoji, date, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            e.id,
            e.type,
            e.direction ?? null,
            e.person ?? null,
            e.note,
            e.emoji ?? null,
            e.date,
            e.createdAt,
            e.updatedAt ?? e.createdAt,
          ]
        );
        written += 1;
      }
    });
    return written;
  }
}

function normalize(s?: string): string | undefined {
  const t = s?.trim();
  return t ? t : undefined;
}
