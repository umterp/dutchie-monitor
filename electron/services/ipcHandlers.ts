import { ipcMain, type BrowserWindow } from 'electron';
import { hasAccount, createAccount, verifyCredentials, updateUsername, updatePassword, getUsername } from './auth';
import { getSettings, saveSettings } from './settings';
import { buildConfig } from './settings';
import { runPollCycle } from './monitor';
import { setLogLevel, setLogEmitter } from './logger';
import { getDb } from './database';
import type { LogEntry, AppSettings } from '../models/types';

let pollingInterval: NodeJS.Timeout | null = null;
let isPolling = false;

export function registerIpcHandlers(mainWindow: BrowserWindow): void {
  // ── Emit logs to renderer ────────────────────────────────────────────────────
  setLogEmitter((entry: LogEntry) => {
    mainWindow.webContents.send('log:entry', entry);
  });

  // ── Auth ─────────────────────────────────────────────────────────────────────
  ipcMain.handle('auth:hasAccount', () => hasAccount());

  ipcMain.handle('auth:getUsername', () => getUsername());

  ipcMain.handle('auth:setup', async (_e, username: string, password: string) => {
    await createAccount(username, password);
    return { ok: true };
  });

  ipcMain.handle('auth:login', async (_e, username: string, password: string) => {
    const ok = await verifyCredentials(username, password);
    return { ok };
  });

  ipcMain.handle('auth:updateUsername', async (_e, currentPassword: string, newUsername: string) => {
    await updateUsername(currentPassword, newUsername);
    return { ok: true };
  });

  ipcMain.handle('auth:updatePassword', async (_e, currentPassword: string, newPassword: string) => {
    await updatePassword(currentPassword, newPassword);
    return { ok: true };
  });

  // ── Settings ─────────────────────────────────────────────────────────────────
  ipcMain.handle('settings:get', () => getSettings());

  ipcMain.handle('settings:save', (_e, settings: Partial<AppSettings>) => {
    saveSettings(settings);
    const cfg = buildConfig();
    setLogLevel(cfg.log.level);
    return { ok: true };
  });

  // ── Polling ───────────────────────────────────────────────────────────────────
  ipcMain.handle('polling:start', async () => {
    if (isPolling) return { ok: true, message: 'Already running' };

    const config = buildConfig();
    if (!config.dutchie.apiKey) {
      return { ok: false, message: 'Dutchie API Key is not configured. Go to Settings.' };
    }

    isPolling = true;
    mainWindow.webContents.send('polling:status', { running: true });

    // Run first cycle immediately
    runPollCycle(config).catch(() => {});

    pollingInterval = setInterval(() => {
      const cfg = buildConfig(); // re-read config each cycle in case settings changed
      runPollCycle(cfg).catch(() => {});
    }, config.polling.intervalSeconds * 1000);

    return { ok: true };
  });

  ipcMain.handle('polling:stop', () => {
    if (pollingInterval) {
      clearInterval(pollingInterval);
      pollingInterval = null;
    }
    isPolling = false;
    mainWindow.webContents.send('polling:status', { running: false });
    return { ok: true };
  });

  ipcMain.handle('polling:status', () => ({ running: isPolling }));

  // ── Logs ──────────────────────────────────────────────────────────────────────
  ipcMain.handle('logs:get', (_e, limit = 500) => {
    const db = getDb();
    const rows = db
      .prepare('SELECT level, message, meta, timestamp FROM logs ORDER BY id DESC LIMIT ?')
      .all(limit) as Array<{ level: string; message: string; meta: string | null; timestamp: string }>;

    return rows.reverse().map((r) => ({
      level: r.level,
      message: r.message,
      meta: r.meta ? JSON.parse(r.meta) : undefined,
      timestamp: r.timestamp,
    }));
  });

  ipcMain.handle('logs:clear', () => {
    const db = getDb();
    db.prepare('DELETE FROM logs').run();
    return { ok: true };
  });
}

export function cleanupPolling(): void {
  if (pollingInterval) {
    clearInterval(pollingInterval);
    pollingInterval = null;
  }
}
