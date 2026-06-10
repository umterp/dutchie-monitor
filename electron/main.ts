import { app, BrowserWindow, shell } from 'electron';
import path from 'path';
import { initDatabase, closeDatabase } from './services/database';
import { registerIpcHandlers, cleanupPolling } from './services/ipcHandlers';

const isDev = process.env.NODE_ENV === 'development';

let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 720,
    minWidth: 800,
    minHeight: 560,
    title: 'Dutchie Monitor',
    backgroundColor: '#111827',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  registerIpcHandlers(mainWindow);

  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../out/index.html'));
  }

  // Handle in-app navigation for production file:// protocol
  if (!isDev) {
    mainWindow.webContents.on('will-navigate', (event, url) => {
      // Open external links in system browser
      if (!url.startsWith('file://')) {
        event.preventDefault();
        shell.openExternal(url);
        return;
      }

      // Translate /path to file://...out/path/index.html
      event.preventDefault();
      try {
        const urlObj = new URL(url);
        const pathname = urlObj.pathname.replace(/\/$/, '') || '/';
        const filePath =
          pathname === '/'
            ? path.join(__dirname, '../out/index.html')
            : path.join(__dirname, '../out', pathname, 'index.html');
        mainWindow?.loadFile(filePath);
      } catch {
        mainWindow?.loadFile(path.join(__dirname, '../out/index.html'));
      }
    });
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  initDatabase();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  cleanupPolling();
  closeDatabase();
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  cleanupPolling();
  closeDatabase();
});
