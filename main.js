/**
 * Electron 主进程入口文件
 * 负责创建和管理应用窗口，初始化各种服务
 */

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

// 导入各个功能模块
const config = require('./src/main/config');
const server = require('./src/main/server');
const websocket = require('./src/main/websocket');
const fileWatcher = require('./src/main/fileWatcher');

// 全局窗口引用
let mainWindow = null;

/**
 * 创建应用主窗口
 */
function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      // 注意：生产环境应使用 preload 脚本来安全地暴露 API
      preload: path.join(__dirname, 'preload.js'),
      
      webSecurity: false, // 允许加载本地文件（开发环境需要）
      contextIsolation: true, // 启用上下文隔离（安全特性）
      nodeIntegration: false, // 禁用 Node.js 集成（安全特性）
      webviewTag: true, // 启用 webview 标签支持
    }
  });

  mainWindow = win;

  // 判断是否为开发环境
  // app.isPackaged: 应用是否已打包
  // process.env.NODE_ENV: 环境变量
  const isDevelopment = !app.isPackaged || process.env.NODE_ENV === 'development';

  // 根据环境选择加载地址
  const startUrl = isDevelopment
    ? 'http://localhost:3000' // 开发环境：React 开发服务器
    : `file://${path.join(__dirname, '../build/index.html')}`; // 生产环境：打包后的文件

  // 加载 URL
  win.loadURL(startUrl);

  // 开发环境下自动打开开发者工具
  if (isDevelopment) {
    win.webContents.openDevTools();
  }

  // 注册 IPC 处理器
  registerIpcHandlers(win);

  return win;
}

/**
 * 注册 IPC 处理器
 * @param {BrowserWindow} win - 窗口实例
 */
function registerIpcHandlers(win) {
  // 设置窗口置顶
  ipcMain.handle('set-always-on-top', (event, flag) => {
    if (win && !win.isDestroyed()) {
      win.setAlwaysOnTop(flag);
      return true;
    }
    return false;
  });

  // 获取窗口置顶状态
  ipcMain.handle('is-always-on-top', () => {
    if (win && !win.isDestroyed()) {
      return win.isAlwaysOnTop();
    }
    return false;
  });
}

/**
 * 应用初始化函数
 */
function initializeApp() {
  // 加载配置文件
  const appConfig = config.loadConfig();
  console.log('应用配置已加载');

  // 启动 WebSocket 服务器（先启动，以便后续设置广播回调）
  websocket.startWebSocketServer(8001);

  // 启动 HTTP 服务器，传入广播函数
  server.startServer(websocket.broadcastToClients);

  // 如果启用了目录监听功能，初始化文件监听器
  if (appConfig.watchDirectories && appConfig.watchDirectories.enabled) {
    // 延迟初始化，确保所有服务都已启动
    setTimeout(() => {
      fileWatcher.initializeDirectoryWatchers(
        appConfig.watchDirectories,
        websocket.broadcastToClients
      );
    }, 1000);
  } else {
    console.log('目录监听功能未启用');
  }
}

/**
 * 处理文件打开事件（从系统打开文件）
 * @param {string} filePath - 文件路径
 */
function handleFileOpen(filePath) {
  if (!filePath || !fs.existsSync(filePath)) {
    console.warn('文件不存在:', filePath);
    return;
  }

  // 确保窗口已创建
  if (!mainWindow) {
    // 如果窗口还没创建，延迟处理
    setTimeout(() => handleFileOpen(filePath), 500);
    return;
  }

  // 发送文件路径到渲染进程
  mainWindow.webContents.send('file-opened', filePath);
  console.log('打开文件:', filePath);
}

// 在应用启动前注册文件关联（macOS 需要）
if (process.platform === 'darwin') {
  // macOS: 注册文件关联
  app.on('open-file', (event, filePath) => {
    event.preventDefault();
    handleFileOpen(filePath);
  });
} else {
  // Windows/Linux: 处理命令行参数
  const gotTheLock = app.requestSingleInstanceLock();

  if (!gotTheLock) {
    // 如果已经有实例在运行，退出
    app.quit();
  } else {
    app.on('second-instance', (event, commandLine, workingDirectory) => {
      // 当第二个实例启动时，聚焦到现有窗口
      if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.focus();
      }

      // 处理命令行参数中的文件路径
      const filePath = commandLine.find(arg => {
        const ext = path.extname(arg).toLowerCase();
        return ['.pdf', '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.xlsx', '.xls', '.xlsm', '.xlsb'].includes(ext);
      });

      if (filePath) {
        handleFileOpen(filePath);
      }
    });
  }
}

// 处理 Windows/Linux 的命令行参数
if (process.platform !== 'darwin') {
  const filePath = process.argv.find(arg => {
    const ext = path.extname(arg).toLowerCase();
    return ['.pdf', '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.xlsx', '.xls', '.xlsm', '.xlsb'].includes(ext);
  });

  if (filePath) {
    app.once('ready', () => {
      setTimeout(() => handleFileOpen(filePath), 1000);
    });
  }
}

// 当 Electron 完成初始化并准备创建浏览器窗口时调用
app.whenReady().then(() => {
  // 初始化应用服务
  initializeApp();

  // 创建主窗口
  createWindow();

  // macOS 特定：当应用被激活时（点击 Dock 图标），如果没有窗口则创建新窗口
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// 当所有窗口都被关闭时退出应用
// macOS 除外：应用和菜单栏通常保持活动状态，直到用户使用 Cmd + Q 明确退出
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    // 非 macOS 平台：关闭所有窗口时退出应用
    app.quit();
  }
});

// 应用退出前的清理工作
app.on('before-quit', () => {
  // 停止文件监听器
  fileWatcher.stopAllWatchers();

  // 关闭 WebSocket 服务器
  websocket.closeWebSocketServer();

  console.log('应用正在退出...');
});
