const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  printReceiptSilent: (html) => ipcRenderer.invoke('print-receipt-silent', html),
});
