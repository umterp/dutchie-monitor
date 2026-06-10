import type { DutchieProduct, DutchieRoomQuantity } from './dutchieProduct';

export interface ZeroStockEvent {
  eventId: string;
  eventType: 'INVENTORY_ZERO_STOCK';
  occurredAt: string;
  item: DutchieProduct;
}

export interface RoomQuantityZeroStockEvent {
  eventId: string;
  eventType: 'ROOM_QUANTITY_ZERO_STOCK';
  occurredAt: string;
  item: DutchieProduct;
  room: DutchieRoomQuantity;
}

export type AnyZeroStockEvent = ZeroStockEvent | RoomQuantityZeroStockEvent;

export interface AppSettings {
  DUTCHIE_API_KEY: string;
  DUTCHIE_BASE_URL: string;
  POLL_INTERVAL_SECONDS: string;
  MONDAY_API_URL: string;
  MONDAY_API_KEY: string;
  MONDAY_BOARD_ID: string;
  MONDAY_GROUP_ID: string;
  MONDAY_GROUP_ID_2: string;
  MONDAY_METRC_COLUMN_ID: string;
  LOG_LEVEL: string;
}

export interface AppConfig {
  dutchie: { baseUrl: string; apiKey: string };
  polling: { intervalSeconds: number };
  monday: {
    apiUrl: string;
    apiKey: string;
    boardId: number;
    groupId: string;
    groupId2: string;
    metrcColumnId: string;
  };
  log: { level: string };
}

export interface LogEntry {
  id?: number;
  level: string;
  message: string;
  meta?: Record<string, unknown>;
  timestamp: string;
}

export interface StoredEvent {
  id: number;
  eventId: string;
  eventType: string;
  occurredAt: string;
  itemJson: string;
  createdAt: string;
}
