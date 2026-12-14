const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('omnistockDesktop', {
  isDesktop: true,
  platform: process.platform,
  getDiagnostics: () => ipcRenderer.invoke('omnistock:get-diagnostics'),
  openDataFolder: () => ipcRenderer.invoke('omnistock:open-data-folder'),
  checkForUpdates: () => ipcRenderer.invoke('omnistock:check-updates'),
  downloadUpdate: () => ipcRenderer.invoke('omnistock:download-update'),
  quitAndInstall: () => ipcRenderer.invoke('omnistock:quit-and-install'),
  onUpdateStatus: (callback) => {
    const listener = (_event, data) => callback(data);
    ipcRenderer.on('omnistock:update-status', listener);
    return () => ipcRenderer.removeListener('omnistock:update-status', listener);
  },
});
