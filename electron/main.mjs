/**
 * Electron 主进程：在 127.0.0.1 启动 sirv 静态服务后加载 Vite 构建产物，
 * 避免 file:// 下 WASM / ES Module 限制。
 */
import { app, BrowserWindow } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import sirv from 'sirv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function distPath() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'app.asar.unpacked', 'frontend', 'dist');
  }
  return path.join(__dirname, '..', 'frontend', 'dist');
}

/** @type {http.Server | null} */
let httpServer = null;
let servedPort = 0;

function startSirv(rootDir) {
  const handler = sirv(rootDir, { etag: true });
  return new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      handler(req, res, () => {
        res.statusCode = 404;
        res.end('Not Found');
      });
    });
    srv.listen(0, '127.0.0.1', () => {
      httpServer = srv;
      const addr = srv.address();
      resolve(typeof addr === 'object' && addr ? addr.port : 0);
    });
    srv.on('error', reject);
  });
}

async function ensureServerPort() {
  if (servedPort > 0) return servedPort;
  const root = distPath();
  servedPort = await startSirv(root);
  return servedPort;
}

function stopServer() {
  if (httpServer) {
    httpServer.close();
    httpServer = null;
    servedPort = 0;
  }
}

async function createWindow() {
  const port = await ensureServerPort();
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    title: '曲率的本质',
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
    },
  });
  await win.loadURL(`http://127.0.0.1:${port}/index.vite.html`);
}

app.whenReady().then(async () => {
  await createWindow();
  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) await createWindow();
  });
});

app.on('window-all-closed', () => {
  stopServer();
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  stopServer();
});
