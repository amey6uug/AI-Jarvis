const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const si = require('systeminformation');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    backgroundColor: '#0f172a',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    titleBarStyle: 'default',
    icon: path.join(__dirname, '../build/icon.png'),
  });

  // Load app
  if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// App lifecycle
app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers

// System metrics
ipcMain.handle('system:metrics', async () => {
  try {
    const [cpu, mem, disk, network, temp] = await Promise.all([
      si.currentLoad(),
      si.mem(),
      si.fsStats(),
      si.networkStats(),
      si.cpuTemperature(),
    ]);

    return {
      cpu: {
        usage: cpu.currentLoad,
        cores: cpu.cpus.map(c => c.load),
      },
      memory: {
        total: mem.total,
        used: mem.used,
        free: mem.free,
        usagePercent: (mem.used / mem.total) * 100,
      },
      disk: {
        readPerSec: disk?.rx_sec || 0,
        writePerSec: disk?.wx_sec || 0,
      },
      network: {
        rx: network?.[0]?.rx_sec || 0,
        tx: network?.[0]?.tx_sec || 0,
      },
      temperature: {
        main: temp?.main || 0,
        max: temp?.max || 0,
      },
    };
  } catch (error) {
    console.error('Error getting system metrics:', error);
    return null;
  }
});

// Orchestrator configuration
ipcMain.handle('config:get', async () => {
  // Load from config file or return defaults
  return {
    orchestratorUrl: 'https://localhost:8443',
    wsUrl: 'wss://localhost:8443/ws',
    autoReconnect: true,
    heartbeatInterval: 30000,
    theme: 'dark',
  };
});

ipcMain.handle('config:set', async (event, config) => {
  // Save config to file
  console.log('Config updated:', config);
  return { success: true };
});

// File operations for certificates
ipcMain.handle('file:readCert', async (event, filePath) => {
  try {
    const fs = require('fs');
    return fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    console.error('Error reading cert:', error);
    return null;
  }
});

// Macro storage
ipcMain.handle('macros:list', async () => {
  // Load from file or return empty array
  return [];
});

ipcMain.handle('macros:save', async (event, macro) => {
  console.log('Saving macro:', macro);
  return { success: true };
});

ipcMain.handle('macros:delete', async (event, macroId) => {
  console.log('Deleting macro:', macroId);
  return { success: true };
});

// Export for testing
module.exports = { createWindow };
