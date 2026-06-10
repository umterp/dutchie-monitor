import { contextBridge, ipcRenderer } from 'electron';
import type { AppSettings, LogEntry } from './models/types';

contextBridge.exposeInMainWorld('electronAPI', {
  // Auth
  hasAccount: () => ipcRenderer.invoke('auth:hasAccount') as Promise<boolean>,
  getUsername: () => ipcRenderer.invoke('auth:getUsername') as Promise<string | null>,
  setupAccount: (username: string, password: string) =>
    ipcRenderer.invoke('auth:setup', username, password) as Promise<{ ok: boolean }>,
  login: (username: string, password: string) =>
    ipcRenderer.invoke('auth:login', username, password) as Promise<{ ok: boolean }>,
  updateUsername: (currentPassword: string, newUsername: string) =>
    ipcRenderer.invoke('auth:updateUsername', currentPassword, newUsername) as Promise<{ ok: boolean }>,
  updatePassword: (currentPassword: string, newPassword: string) =>
    ipcRenderer.invoke('auth:updatePassword', currentPassword, newPassword) as Promise<{ ok: boolean }>,

  // Settings
  getSettings: () => ipcRenderer.invoke('settings:get') as Promise<AppSettings>,
  saveSettings: (settings: Partial<AppSettings>) =>
    ipcRenderer.invoke('settings:save', settings) as Promise<{ ok: boolean }>,

  // Polling
  startPolling: () =>
    ipcRenderer.invoke('polling:start') as Promise<{ ok: boolean; message?: string }>,
  stopPolling: () => ipcRenderer.invoke('polling:stop') as Promise<{ ok: boolean }>,
  getPollingStatus: () => ipcRenderer.invoke('polling:status') as Promise<{ running: boolean }>,

  // Log streaming
  getLogs: (limit?: number) => ipcRenderer.invoke('logs:get', limit) as Promise<LogEntry[]>,
  clearLogs: () => ipcRenderer.invoke('logs:clear') as Promise<{ ok: boolean }>,
  onLog: (callback: (entry: LogEntry) => void) => {
    const handler = (_: Electron.IpcRendererEvent, entry: LogEntry) => callback(entry);
    ipcRenderer.on('log:entry', handler);
    return () => ipcRenderer.removeListener('log:entry', handler);
  },
  onPollingStatus: (callback: (status: { running: boolean }) => void) => {
    const handler = (_: Electron.IpcRendererEvent, status: { running: boolean }) => callback(status);
    ipcRenderer.on('polling:status', handler);
    return () => ipcRenderer.removeListener('polling:status', handler);
  },
});
