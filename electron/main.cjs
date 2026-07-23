const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');
const fs = require('fs');

let mainWindow = null;
let server = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    fullscreenable: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWindow.loadURL('http://localhost:3001');
  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(async () => {
  const isPackaged = app.isPackaged;
  const basePath = isPackaged
    ? path.join(process.resourcesPath, 'app.asar.unpacked')
    : path.join(__dirname, '..');

  process.env.PORT = '3001';

  // Tell server where to store data and where dist is
  globalThis.__POS_DATA_DIR = isPackaged
    ? path.join(app.getPath('userData'), 'data')
    : path.join(basePath, 'data');
globalThis.__POS_DIST_DIR = isPackaged
      ? path.join(app.getAppPath(), 'dist')
      : path.join(basePath, 'dist');

  console.log('[Electron] basePath:', basePath);
  console.log('[Electron] dist path:', globalThis.__POS_DIST_DIR);
  console.log('[Electron] data path:', globalThis.__POS_DATA_DIR);
  console.log('[Electron] dist exists:', fs.existsSync(globalThis.__POS_DIST_DIR));
  console.log('[Electron] server path:', path.join(basePath, 'server', 'index.js'));

  // Ensure data directory exists
  if (!fs.existsSync(globalThis.__POS_DATA_DIR)) {
    fs.mkdirSync(globalThis.__POS_DATA_DIR, { recursive: true });
    console.log('[Electron] Created data directory');
  }

  try {
    const serverPath = path.join(basePath, 'server', 'index.js');
    console.log('[Electron] Importing server from:', serverPath);
    console.log('[Electron] Server file exists:', fs.existsSync(serverPath));

    const serverUrl = pathToFileURL(serverPath).href;
    console.log('[Electron] Server URL:', serverUrl);

    server = await import(serverUrl);

    console.log('[Electron] Server imported successfully');
    console.log('[Electron] Creating window...');

    try {
      createWindow();
      console.log('[Electron] Window created successfully');
    } catch (windowErr) {
      console.error('[Electron] Failed to create window:', windowErr.message);
    }
  } catch (err) {
    console.error('[Electron] Failed to start server:', err.message);
    console.error('[Electron] Stack:', err.stack);
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  if (server && typeof server.closeDb === 'function') {
    server.closeDb();
  }
});

app.on('activate', () => {
  if (!mainWindow) createWindow();
});

ipcMain.handle('print-receipt-silent', async (event, html) => {
  const printWindow = new BrowserWindow({ show: false, webPreferences: { nodeIntegration: false } });
  printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  return new Promise((resolve) => {
    printWindow.webContents.on('did-finish-load', () => {
      printWindow.webContents.print({ silent: true, printBackground: true }, (success, failureReason) => {
        printWindow.destroy();
        resolve(success);
      });
    });
  });
});

