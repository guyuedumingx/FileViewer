const { app, BrowserWindow } = require('electron');
const path = require('path');
const express = require('express');
const cors = require('cors');
const WebSocket = require('ws');

const expressApp = express();
expressApp.use(cors());
expressApp.use(express.json());
const port = 8000;

// 静态文件: 允许以绝对路径映射到 http://localhost:8000/files/<abs-path>
// 为了安全，仅做演示用途。生产环境请限制可访问目录。
expressApp.use('/files', express.static('/'));

// 内存存储预览 URL 列表（存储为字符串数组）
let previewUrls = [];
let activeTopUrl = null;
let activeBottomUrl = null;
let preloadUrls = [];

// 设置预览 URL 列表
expressApp.post('/api/preview-urls', (req, res) => {
  const { urls } = req.body || {};
  if (!Array.isArray(urls)) {
    return res.status(400).json({ message: 'urls must be an array' });
  }
  previewUrls = urls;
  // 广播给所有 WebSocket 客户端
  broadcastToClients({ type: 'urls-updated', urls: previewUrls });
  return res.json({ ok: true, count: previewUrls.length });
});

// 获取预览 URL 列表
expressApp.get('/api/preview-urls', (_req, res) => {
  return res.json({ urls: previewUrls });
});

expressApp.listen(port, () => {
  console.log(`File server listening at http://localhost:${port}`);
});

// WebSocket 服务器
const wss = new WebSocket.Server({ port: 8001 });
const clients = new Set();

wss.on('connection', (ws) => {
  console.log('WebSocket client connected');
  clients.add(ws);
  
  // 发送当前 URL 列表给新连接的客户端
  ws.send(JSON.stringify({ type: 'urls-updated', urls: previewUrls }));
  
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      
      if (data.type === 'set-urls') {
        const { urls } = data;
        if (Array.isArray(urls)) {
          previewUrls = urls;
          // 广播给所有客户端
          broadcastToClients({ type: 'urls-updated', urls: previewUrls });
        }
      } else if (data.type === 'set-current-url') {
        // 设置当前激活窗口的 URL
        const { url, pane } = data;
        if (url && (pane === 'top' || pane === 'bottom')) {
          if (pane === 'top') {
            activeTopUrl = url;
          } else {
            activeBottomUrl = url;
          }
          broadcastToClients({ type: 'active-urls-updated', top: activeTopUrl, bottom: activeBottomUrl });
        }
      } else if (data.type === 'set-top-url') {
        // 设置上窗口 URL
        const { url } = data;
        if (url) {
          activeTopUrl = url;
          broadcastToClients({ type: 'active-urls-updated', top: activeTopUrl, bottom: activeBottomUrl });
        }
      } else if (data.type === 'set-bottom-url') {
        // 设置下窗口 URL
        const { url } = data;
        if (url) {
          activeBottomUrl = url;
          broadcastToClients({ type: 'active-urls-updated', top: activeTopUrl, bottom: activeBottomUrl });
        }
      } else if (data.type === 'clear-urls') {
        // 清空 URL 列表
        previewUrls = [];
        activeTopUrl = null;
        activeBottomUrl = null;
        preloadUrls = [];
        broadcastToClients({ type: 'urls-updated', urls: [] });
        broadcastToClients({ type: 'active-urls-updated', top: null, bottom: null });
      } else if (data.type === 'set-preload-urls') {
        // 设置预加载 URL 列表
        const { urls } = data;
        if (Array.isArray(urls)) {
          preloadUrls = urls;
          broadcastToClients({ type: 'preload-urls-updated', urls: preloadUrls });
        }
      }
    } catch (error) {
      console.error('WebSocket message error:', error);
    }
  });
  
  ws.on('close', () => {
    console.log('WebSocket client disconnected');
    clients.delete(ws);
  });
  
  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

function broadcastToClients(data) {
  const message = JSON.stringify(data);
  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

console.log(`WebSocket server listening on ws://localhost:8001`);

function createWindow () {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      // No preload script needed for this setup yet, but keep the structure
      // preload: path.join(__dirname, 'preload.js'),
      webSecurity: false, // Required to load local files in webview
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true, // 启用 webview 标签
    }
  });

  // 判断是否为开发环境：使用 app.isPackaged 或环境变量
  const isDevelopment = !app.isPackaged || process.env.NODE_ENV === 'development';
  const startUrl = isDevelopment
    ? 'http://localhost:3000'
    : `file://${path.join(__dirname, '../build/index.html')}`;
  
  win.loadURL(startUrl);

  if (isDevelopment) {
    win.webContents.openDevTools();
  }
}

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
