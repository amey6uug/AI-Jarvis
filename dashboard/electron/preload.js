const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // System metrics
  getSystemMetrics: () => ipcRenderer.invoke('system:metrics'),

  // Configuration
  getConfig: () => ipcRenderer.invoke('config:get'),
  setConfig: (config) => ipcRenderer.invoke('config:set', config),

  // File operations
  readCert: (filePath) => ipcRenderer.invoke('file:readCert', filePath),

  // Macro storage
  listMacros: () => ipcRenderer.invoke('macros:list'),
  saveMacro: (macro) => ipcRenderer.invoke('macros:save', macro),
  deleteMacro: (macroId) => ipcRenderer.invoke('macros:delete', macroId),

  // Platform info
  platform: process.platform,
});
