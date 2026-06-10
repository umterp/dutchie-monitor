import type { AppSettings, LogEntry } from '../../electron/models/types';

declare global {
  interface Window {
    electronAPI: {
      // Auth
      hasAccount(): Promise<boolean>;
      getUsername(): Promise<string | null>;
      setupAccount(username: string, password: string): Promise<{ ok: boolean }>;
      login(username: string, password: string): Promise<{ ok: boolean }>;
      updateUsername(currentPassword: string, newUsername: string): Promise<{ ok: boolean }>;
      updatePassword(currentPassword: string, newPassword: string): Promise<{ ok: boolean }>;

      // Settings
      getSettings(): Promise<AppSettings>;
      saveSettings(settings: Partial<AppSettings>): Promise<{ ok: boolean }>;

      // Polling
      startPolling(): Promise<{ ok: boolean; message?: string }>;
      stopPolling(): Promise<{ ok: boolean }>;
      getPollingStatus(): Promise<{ running: boolean }>;

      // Logs
      getLogs(limit?: number): Promise<LogEntry[]>;
      clearLogs(): Promise<{ ok: boolean }>;
      onLog(callback: (entry: LogEntry) => void): () => void;
      onPollingStatus(callback: (status: { running: boolean }) => void): () => void;
    };
  }
}

export {};
