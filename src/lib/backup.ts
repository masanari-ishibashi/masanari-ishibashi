import * as DocumentPicker from 'expo-document-picker';
// Use the stable legacy string read/write API — simple and well-suited to a
// single JSON blob.
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

import { APP_NAME } from '@/config';
import { getRepository } from '@/data';
import { ENTRY_TYPES, type Entry } from '@/data/types';

const SCHEMA_VERSION = 1;

type BackupFile = {
  schema: 'sottocho';
  version: number;
  exportedAt: string;
  entries: Entry[];
};

// --- Export -------------------------------------------------------------

export async function exportEntries(): Promise<{ count: number; uri: string }> {
  const entries = await getRepository().exportAll();
  const payload: BackupFile = {
    schema: 'sottocho',
    version: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    entries,
  };

  const filename = `sottocho-backup-${new Date()
    .toISOString()
    .slice(0, 10)}.json`;
  const uri = (FileSystem.cacheDirectory ?? '') + filename;
  await FileSystem.writeAsStringAsync(uri, JSON.stringify(payload, null, 2));

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/json',
      dialogTitle: `${APP_NAME}のバックアップを保存`,
      UTI: 'public.json',
    });
  }
  return { count: entries.length, uri };
}

// --- Import -------------------------------------------------------------

export async function importEntries(
  mode: 'merge' | 'replace'
): Promise<{ imported: number } | { canceled: true }> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: 'application/json',
    copyToCacheDirectory: true,
  });
  if (picked.canceled || !picked.assets?.[0]) return { canceled: true };

  const raw = await FileSystem.readAsStringAsync(picked.assets[0].uri);
  const entries = parseBackup(raw);
  const imported = await getRepository().importAll(entries, mode);
  return { imported };
}

// Validates and normalizes incoming data. Throws a friendly error on bad input.
// Exported for tests.
export function parseBackup(raw: string): Entry[] {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error('JSON を読み取れませんでした。ファイルを確認してください。');
  }

  const list = Array.isArray(data)
    ? data
    : (data as BackupFile)?.entries;
  if (!Array.isArray(list)) {
    throw new Error('対応していない形式のファイルです。');
  }

  const valid: Entry[] = [];
  for (const item of list) {
    const e = item as Partial<Entry>;
    if (
      typeof e.id === 'string' &&
      typeof e.note === 'string' &&
      typeof e.date === 'string' &&
      typeof e.type === 'string' &&
      (ENTRY_TYPES as readonly string[]).includes(e.type)
    ) {
      valid.push({
        id: e.id,
        type: e.type as Entry['type'],
        direction:
          e.direction === 'did' || e.direction === 'received'
            ? e.direction
            : undefined,
        person: typeof e.person === 'string' ? e.person : undefined,
        note: e.note,
        emoji: typeof e.emoji === 'string' ? e.emoji : undefined,
        date: e.date,
        createdAt:
          typeof e.createdAt === 'string'
            ? e.createdAt
            : new Date().toISOString(),
        updatedAt:
          typeof e.updatedAt === 'string'
            ? e.updatedAt
            : typeof e.createdAt === 'string'
              ? e.createdAt
              : new Date().toISOString(),
      });
    }
  }
  if (valid.length === 0) {
    throw new Error('取り込める記録が見つかりませんでした。');
  }
  return valid;
}
