import { getDb } from './database';
import type { DutchieProduct } from '../models/dutchieProduct';

export interface CacheRoomUpdate {
  productId: number;
  roomId: number;
  quantity: number;
}

export function bulkSetCachedQuantities(updates: CacheRoomUpdate[]): void {
  const db = getDb();
  const upsert = db.prepare(
    `INSERT INTO inventory_cache (cache_key, quantity, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(cache_key) DO UPDATE SET quantity = excluded.quantity, updated_at = excluded.updated_at`
  );

  const now = new Date().toISOString();
  const run = db.transaction(() => {
    for (const u of updates) {
      const key = u.roomId ? `${u.productId}:${u.roomId}` : String(u.productId);
      upsert.run(key, u.quantity, now);
    }
  });
  run();
}

export function getPreviousSnapshot(): DutchieProduct[] | null {
  const db = getDb();
  const row = db.prepare('SELECT snapshot_json FROM inventory_snapshot WHERE id = 1').get() as
    | { snapshot_json: string }
    | undefined;

  if (!row) return null;
  try {
    return JSON.parse(row.snapshot_json) as DutchieProduct[];
  } catch {
    return null;
  }
}

export function setPreviousSnapshot(items: DutchieProduct[]): void {
  const db = getDb();
  const json = JSON.stringify(items);
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO inventory_snapshot (id, snapshot_json, updated_at)
     VALUES (1, ?, ?)
     ON CONFLICT(id) DO UPDATE SET snapshot_json = excluded.snapshot_json, updated_at = excluded.updated_at`
  ).run(json, now);
}
