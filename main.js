const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');

const { loadConfig, saveConfig, getInitialRoot } = require('./src/main/config');
const { buildTree, listFiles, searchGlobalIndex, getRootStats } = require('./src/main/fileScanner');
const { readExcelFile } = require('./src/main/excelReader');
const { translateBatch } = require('./src/main/translator');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'Counter Spec Viewer',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));
  mainWindow.setMenuBarVisibility(false);

  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });

ipcMain.handle('get-default-root', () => getInitialRoot(__dirname));

ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Select Counter Spec Root Folder',
  });
  if (result.canceled) return null;

  const chosen = result.filePaths[0];
  const cfg = loadConfig();
  cfg.rootPath = chosen;
  saveConfig(cfg);
  return chosen;
});

ipcMain.handle('scan-tree', (_event, rootPath) => buildTree(rootPath));
ipcMain.handle('global-search', (_event, query, options) => searchGlobalIndex(query, options));
ipcMain.handle('list-files', (_event, dirPath) => listFiles(dirPath));
ipcMain.handle('get-stats', (_event, rootPath) => getRootStats(rootPath));
ipcMain.handle('read-excel', (_event, filePath) => readExcelFile(filePath));
ipcMain.handle('translate-batch', (_event, texts) => translateBatch(texts));
ipcMain.handle('open-external', (_event, filePath) => shell.openPath(filePath));
