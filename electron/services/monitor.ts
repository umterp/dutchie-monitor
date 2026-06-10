import { fetchAllInventory } from './dutchieClient';
import { bulkSetCachedQuantities, getPreviousSnapshot, setPreviousSnapshot, type CacheRoomUpdate } from './cache';
import { saveEvent } from './eventStore';
import { createMondayItem } from './mondayClient';
import { logger } from './logger';
import { DutchieProduct } from '../models/dutchieProduct';
import type { DutchieRoomQuantity } from '../models/dutchieProduct';
import type { AppConfig, AnyZeroStockEvent } from '../models/types';

interface PollStats {
  productZeros: number;
  roomZeros: number;
  mondayFailures: number;
  currentEntries: number;
  durationMs: number;
}

let cycleRunning = false;

function makeId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

async function processEvent(event: AnyZeroStockEvent, config: AppConfig): Promise<void> {
  saveEvent(event);
  try {
    await createMondayItem(event, config);
  } catch {
    // Already logged inside createMondayItem
  }
}

export async function runPollCycle(config: AppConfig): Promise<void> {
  if (cycleRunning) {
    logger.debug('Previous poll cycle still running – skipping tick');
    return;
  }
  cycleRunning = true;

  const cycleStart = Date.now();
  const stats: PollStats = {
    productZeros: 0,
    roomZeros: 0,
    mondayFailures: 0,
    currentEntries: 0,
    durationMs: 0,
  };

  try {
    const previousItems = getPreviousSnapshot();

    let currentItems: DutchieProduct[];
    try {
      currentItems = await fetchAllInventory(config);
    } catch (err) {
      logger.error('Failed to fetch inventory – skipping this cycle', {
        message: (err as Error).message,
      });
      return;
    }

    const currentByInventoryId = new Map<number, DutchieProduct>();
    for (const item of currentItems) {
      if (item.inventoryId != null) currentByInventoryId.set(item.inventoryId, item);
    }

    const eventPromises: Array<Promise<void>> = [];

    if (previousItems && previousItems.length > 0) {
      const previousByInventoryId = new Map<number, DutchieProduct>();
      for (const item of previousItems) {
        if (item.inventoryId != null) previousByInventoryId.set(item.inventoryId, item);
      }

      // Product-level zeros
      for (const [inventoryId, prevItem] of previousByInventoryId) {
        if (!currentByInventoryId.has(inventoryId)) {
          stats.productZeros++;
          const event: AnyZeroStockEvent = {
            eventId: makeId(),
            eventType: 'INVENTORY_ZERO_STOCK',
            occurredAt: new Date().toISOString(),
            item: prevItem,
          };
          eventPromises.push(
            processEvent(event, config).catch(() => {
              stats.mondayFailures++;
            })
          );
        }
      }

      // Room-level zeros
      for (const [inventoryId, currentItem] of currentByInventoryId) {
        const prevItem = previousByInventoryId.get(inventoryId);
        if (!prevItem) continue;

        const previousRooms: DutchieRoomQuantity[] = prevItem.roomQuantities ?? [];
        const currentRooms: DutchieRoomQuantity[] = currentItem.roomQuantities ?? [];
        const currentRoomIds = new Set(currentRooms.map((r) => r.roomId));

        for (const prevRoom of previousRooms) {
          if (!currentRoomIds.has(prevRoom.roomId)) {
            stats.roomZeros++;
            const event: AnyZeroStockEvent = {
              eventId: makeId(),
              eventType: 'ROOM_QUANTITY_ZERO_STOCK',
              occurredAt: new Date().toISOString(),
              item: currentItem,
              room: prevRoom,
            };
            eventPromises.push(
              processEvent(event, config).catch(() => {
                stats.mondayFailures++;
              })
            );
          }
        }
      }
    }

    await Promise.allSettled(eventPromises);

    // Update cache
    const cacheUpdates: CacheRoomUpdate[] = [];
    for (const item of currentItems) {
      if (!item.productId) continue;
      if (item.roomQuantities?.length) {
        for (const rq of item.roomQuantities) {
          cacheUpdates.push({ productId: item.productId, roomId: rq.roomId, quantity: rq.quantityAvailable ?? 0 });
        }
      } else {
        cacheUpdates.push({ productId: item.productId, roomId: 0, quantity: item.quantityAvailable ?? 0 });
      }
    }
    stats.currentEntries = cacheUpdates.length;
    bulkSetCachedQuantities(cacheUpdates);
    setPreviousSnapshot(currentItems);

    stats.durationMs = Date.now() - cycleStart;
    logger.info('Poll cycle complete', stats);
  } finally {
    cycleRunning = false;
  }
}
