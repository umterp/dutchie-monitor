import axios from 'axios';
import axiosRetry from 'axios-retry';
import { logger } from './logger';
import type { AnyZeroStockEvent, AppConfig } from '../models/types';
import type { RoomQuantityZeroStockEvent } from '../models/types';

const GROUP_2_KEYWORDS = ['cart', 'disposable', 'edible', 'rso', 'gummies'];

function resolveGroupId(category: string, config: AppConfig): string {
  const lower = category.toLowerCase();
  const isGroup2 = GROUP_2_KEYWORDS.some((kw) => lower.includes(kw));
  return isGroup2 ? config.monday.groupId2 : config.monday.groupId;
}

function buildItemName(event: AnyZeroStockEvent): string {
  if (event.eventType === 'ROOM_QUANTITY_ZERO_STOCK') {
    const roomEvent = event as RoomQuantityZeroStockEvent;
    return roomEvent.room?.room
      ? `${event.item.productName} – ${roomEvent.room.room}`
      : event.item.productName;
  }
  return event.item.productName;
}

export async function createMondayItem(event: AnyZeroStockEvent, config: AppConfig): Promise<void> {
  const http = axios.create({
    baseURL: config.monday.apiUrl,
    timeout: 15_000,
    headers: {
      'Content-Type': 'application/json',
      Authorization: config.monday.apiKey,
    },
  });

  axiosRetry(http, {
    retries: 3,
    retryDelay: axiosRetry.exponentialDelay,
    retryCondition: (error) =>
      axiosRetry.isNetworkOrIdempotentRequestError(error) ||
      (error.response?.status !== undefined && error.response.status >= 500),
    onRetry: (retryCount, error) => {
      logger.warn('Retrying Monday.com API call', {
        attempt: retryCount,
        status: error.response?.status,
      });
    },
  });

  const itemName = buildItemName(event);
  const groupId = resolveGroupId(event.item.category, config);
  const columnValues = JSON.stringify({
    [config.monday.metrcColumnId]: event.item.externalPackageId ?? '',
  });

  const query = `mutation {
    create_item(
      board_id: ${config.monday.boardId},
      group_id: "${groupId}",
      item_name: ${JSON.stringify(itemName)},
      column_values: ${JSON.stringify(columnValues)}
    ) { id name }
  }`;

  logger.info('Creating Monday.com item', {
    product: event.item.productName,
    category: event.item.category,
    itemName,
    groupId,
    eventType: event.eventType,
  });

  try {
    await http.post('', { query });
    logger.info('Monday.com item created', { itemName, groupId });
  } catch (err) {
    const e = err as { response?: { status: number; data: unknown }; message: string };
    logger.error('Failed to create Monday.com item', {
      eventType: event.eventType,
      product: event.item.productName,
      status: e.response?.status,
      message: e.message,
    });
    throw err;
  }
}
