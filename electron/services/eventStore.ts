import { getDb } from './database';
import type { AnyZeroStockEvent, StoredEvent } from '../models/types';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export function saveEvent(event: AnyZeroStockEvent): void {
  const db = getDb();
  const eventId = event.eventId || generateId();
  db.prepare(
    `INSERT OR IGNORE INTO events (event_id, event_type, occurred_at, item_json)
     VALUES (?, ?, ?, ?)`
  ).run(eventId, event.eventType, event.occurredAt, JSON.stringify(event.item));
}

export function getRecentEvents(limit = 100): StoredEvent[] {
  const db = getDb();
  return db
    .prepare('SELECT * FROM events ORDER BY created_at DESC LIMIT ?')
    .all(limit) as StoredEvent[];
}
