import winston from 'winston';
import type { LogEntry } from '../models/types';
import { getDb } from './database';

type LogEmitter = (entry: LogEntry) => void;
let emitter: LogEmitter | null = null;

export function setLogEmitter(fn: LogEmitter): void {
  emitter = fn;
}

// Custom transport that stores to SQLite and emits IPC events
class AppTransport extends winston.transports.Console {
  log(info: winston.Logform.TransformableInfo, callback: () => void): void {
    const entry: LogEntry = {
      level: info.level,
      message: String(info.message),
      meta: (() => {
        const { level, message, ...rest } = info;
        void level; void message;
        return Object.keys(rest).length ? (rest as Record<string, unknown>) : undefined;
      })(),
      timestamp: new Date().toISOString(),
    };

    // Persist to SQLite (non-blocking — synchronous but fast)
    try {
      const db = getDb();
      db.prepare(
        `INSERT INTO logs (level, message, meta, timestamp) VALUES (?, ?, ?, ?)`
      ).run(entry.level, entry.message, entry.meta ? JSON.stringify(entry.meta) : null, entry.timestamp);
    } catch {
      // DB may not be ready on first log
    }

    // Emit to renderer
    emitter?.(entry);

    callback();
  }
}

export const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [new AppTransport()],
});

export function setLogLevel(level: string): void {
  logger.level = level;
}
