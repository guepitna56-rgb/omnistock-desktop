const { app, BrowserWindow, utilityProcess, ipcMain, shell } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');
const fs = require('fs');
const net = require('net');
const http = require('http');

const GITHUB_OWNER = 'guepitna56-rgb';
const GITHUB_REPO = 'omnistock-desktop';

let mainWindow = null;
let serverProcess = null;
let activeDataDir = '';

// Trava de instância única: impede abrir duas janelas do sistema ao mesmo tempo
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

function waitForServer(url, timeoutMs = 25000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) {
          reject(new Error('Tempo esgotado aguardando o servidor local.'));
        } else {
          setTimeout(check, 250);
        }
      });
    };
    check();
  });
}

function ensureLocalDatabase() {
  const userDataDir = app.getPath('userData');
  const dataDir = path.join(userDataDir, 'data');
  const targetDb = path.join(dataDir, 'database.json');

  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  if (!fs.existsSync(targetDb)) {
    const seedDb = app.isPackaged
      ? path.join(process.resourcesPath, 'data', 'database.json')
      : path.join(app.getAppPath(), 'data', 'database.json');

    if (fs.existsSync(seedDb)) {
      fs.copyFileSync(seedDb, targetDb);
    }
  }

  activeDataDir = dataDir;
  return dataDir;
}

async function startNextServer(dataDir) {
  const port = await getFreePort();
  const standaloneDir = app.isPackaged
    ? path.join(process.resourcesPath, 'standalone')
    : path.join(app.getAppPath(), '.next', 'standalone');

  const serverScript = path.join(standaloneDir, 'server.js');

  serverProcess = utilityProcess.fork(serverScript, [], {
    cwd: standaloneDir,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(port),
      HOSTNAME: '127.0.0.1',
      OMNISTOCK_DATA_DIR: dataDir,
    },
    stdio: 'pipe',
  });

  const url = `http://127.0.0.1:${port}/login`;
  await waitForServer(url);
  return url;
}

function sendUpdateStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('omnistock:update-status', payload);
  }
}

function setupAutoUpdater() {
  if (!app.isPackaged) return;

  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowPrerelease = false;
  autoUpdater.setFeedURL({
    provider: 'github',
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
  });

  autoUpdater.on('checking-for-update', () => {
    sendUpdateStatus({ status: 'checking' });
  });

  autoUpdater.on('update-available', (info) => {
    sendUpdateStatus({ status: 'available', version: info.version });
  });

  autoUpdater.on('update-not-available', () => {
    sendUpdateStatus({ status: 'not-available' });
  });

  autoUpdater.on('download-progress', (progress) => {
    sendUpdateStatus({
      status: 'downloading',
      percent: Math.round(progress.percent || 0),
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    sendUpdateStatus({ status: 'downloaded', version: info.version });
  });

  // Silencioso se o computador estiver sem internet
  autoUpdater.on('error', () => {
    sendUpdateStatus({ status: 'offline-or-error' });
  });

  // Verifica 4 segundos após abrir o app
  setTimeout(() => {
    autoUpdater.checkForUpdates().catch(() => {});
  }, 4000);

  // E verifica novamente a cada 30 minutos caso o app fique aberto
  setInterval(() => {
    autoUpdater.checkForUpdates().catch(() => {});
  }, 30 * 60 * 1000);
}

function registerIpcHandlers() {
  ipcMain.handle('omnistock:get-diagnostics', () => {
    return {
      isDesktop: true,
      appVersion: app.getVersion(),
      userDataPath: app.getPath('userData'),
      dbDir: activeDataDir,
      dbFile: path.join(activeDataDir, 'database.json'),
      githubOwner: GITHUB_OWNER,
      githubRepo: GITHUB_REPO,
      isPackaged: app.isPackaged,
    };
  });

  ipcMain.handle('omnistock:open-data-folder', async () => {
    if (activeDataDir && fs.existsSync(activeDataDir)) {
      await shell.openPath(activeDataDir);
      return { ok: true };
    }
    return { ok: false };
  });

  ipcMain.handle('omnistock:check-updates', async () => {
    if (!app.isPackaged) return { ok: false, reason: 'dev' };
    try {
      const result = await autoUpdater.checkForUpdates();
      const latestVersion = result?.updateInfo?.version || app.getVersion();
      const hasUpdate = latestVersion !== app.getVersion();
      return { ok: true, hasUpdate, currentVersion: app.getVersion(), latestVersion };
    } catch {
      return { ok: false, reason: 'offline-or-error' };
    }
  });

  ipcMain.handle('omnistock:download-update', async () => {
    if (!app.isPackaged) return { ok: false };
    try {
      await autoUpdater.downloadUpdate();
      return { ok: true };
    } catch {
      return { ok: false };
    }
  });

  ipcMain.handle('omnistock:quit-and-install', () => {
    if (app.isPackaged) {
      autoUpdater.quitAndInstall();
    }
  });
}

function createWindow(url) {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 700,
    title: 'OmniStock Desktop — Gestão de Estoque e Armazém',
    icon: path.join(__dirname, 'icon.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadURL(url);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  if (!gotTheLock) return;
  try {
    registerIpcHandlers();
    const dataDir = ensureLocalDatabase();
    const url = await startNextServer(dataDir);
    createWindow(url);
    setupAutoUpdater();
  } catch (err) {
    console.error('Erro ao iniciar OmniStock Desktop:', err);
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (serverProcess) {
    serverProcess.kill();
    serverProcess = null;
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  if (serverProcess) {
    serverProcess.kill();
    serverProcess = null;
  }
});
