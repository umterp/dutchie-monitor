import Database from 'better-sqlite3';
import path from 'path';
import { app } from 'electron';

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) throw new Error('Database not initialized');
  return db;
}

export function initDatabase(): Database.Database {
  const userDataPath = app.getPath('userData');
  const dbPath = path.join(userDataPath, 'dutchie-monitor.db');

  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id TEXT UNIQUE NOT NULL,
      event_type TEXT NOT NULL,
      occurred_at TEXT NOT NULL,
      item_json TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS inventory_cache (
      cache_key TEXT PRIMARY KEY,
      quantity INTEGER NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inventory_snapshot (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      snapshot_json TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      level TEXT NOT NULL,
      message TEXT NOT NULL,
      meta TEXT,
      timestamp TEXT DEFAULT (datetime('now'))
    );
  `);

  // Seed default settings if not present
  const defaults: Record<string, string> = {
    DUTCHIE_BASE_URL: 'https://api.pos.dutchie.com',
    DUTCHIE_API_KEY: '',
    POLL_INTERVAL_SECONDS: '60',
    MONDAY_API_URL: 'https://api.monday.com/v2',
    MONDAY_API_KEY: '',
    MONDAY_BOARD_ID: '',
    MONDAY_GROUP_ID: '',
    MONDAY_GROUP_ID_2: '',
    MONDAY_METRC_COLUMN_ID: '',
    LOG_LEVEL: 'info',
  };

  const upsert = db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO NOTHING`
  );
  for (const [key, value] of Object.entries(defaults)) {
    upsert.run(key, value);
  }

  return db;
}

export function closeDatabase(): void {
  db?.close();
  db = null;
}
