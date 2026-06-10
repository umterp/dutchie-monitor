import { getDb } from './database';
import type { AppSettings, AppConfig } from '../models/types';

export function getSettings(): AppSettings {
  const db = getDb();
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));

  return {
    DUTCHIE_API_KEY: map.DUTCHIE_API_KEY ?? '',
    DUTCHIE_BASE_URL: map.DUTCHIE_BASE_URL ?? 'https://api.pos.dutchie.com',
    POLL_INTERVAL_SECONDS: map.POLL_INTERVAL_SECONDS ?? '60',
    MONDAY_API_URL: map.MONDAY_API_URL ?? 'https://api.monday.com/v2',
    MONDAY_API_KEY: map.MONDAY_API_KEY ?? '',
    MONDAY_BOARD_ID: map.MONDAY_BOARD_ID ?? '',
    MONDAY_GROUP_ID: map.MONDAY_GROUP_ID ?? '',
    MONDAY_GROUP_ID_2: map.MONDAY_GROUP_ID_2 ?? '',
    MONDAY_METRC_COLUMN_ID: map.MONDAY_METRC_COLUMN_ID ?? '',
    LOG_LEVEL: map.LOG_LEVEL ?? 'info',
  };
}

export function saveSettings(settings: Partial<AppSettings>): void {
  const db = getDb();
  const upsert = db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  );

  const saveMany = db.transaction((entries: [string, string][]) => {
    for (const [key, value] of entries) {
      upsert.run(key, value);
    }
  });

  saveMany(Object.entries(settings) as [string, string][]);
}

export function buildConfig(): AppConfig {
  const s = getSettings();
  return {
    dutchie: {
      baseUrl: s.DUTCHIE_BASE_URL || 'https://api.pos.dutchie.com',
      apiKey: s.DUTCHIE_API_KEY,
    },
    polling: {
      intervalSeconds: parseInt(s.POLL_INTERVAL_SECONDS, 10) || 60,
    },
    monday: {
      apiUrl: s.MONDAY_API_URL || 'https://api.monday.com/v2',
      apiKey: s.MONDAY_API_KEY,
      boardId: parseInt(s.MONDAY_BOARD_ID, 10) || 0,
      groupId: s.MONDAY_GROUP_ID,
      groupId2: s.MONDAY_GROUP_ID_2,
      metrcColumnId: s.MONDAY_METRC_COLUMN_ID,
    },
    log: {
      level: s.LOG_LEVEL || 'info',
    },
  };
}
