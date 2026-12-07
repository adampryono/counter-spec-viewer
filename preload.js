const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  selectFolder: () => ipcRenderer.invoke('select-folder'),
  getDefaultRoot: () => ipcRenderer.invoke('get-default-root'),
  scanTree: (rootPath) => ipcRenderer.invoke('scan-tree', rootPath),
  globalSearch: (query, options) => ipcRenderer.invoke('global-search', query, options),
  listFiles: (dirPath) => ipcRenderer.invoke('list-files', dirPath),
  readExcel: (filePath) => ipcRenderer.invoke('read-excel', filePath),
  openExternal: (filePath) => ipcRenderer.invoke('open-external', filePath),
  getStats: (rootPath) => ipcRenderer.invoke('get-stats', rootPath),
  translateBatch: (texts) => ipcRenderer.invoke('translate-batch', texts),
});
