/**
 * Preload 脚本
 * 在渲染进程中安全地暴露 Electron API
 */

const { contextBridge, ipcRenderer } = require('electron');

// 暴露安全的 API 给渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
  // 监听文件打开事件
  onFileOpened: (callback) => {
    ipcRenderer.on('file-opened', (event, filePath) => {
      callback(filePath);
    });
  },

  // 移除文件打开事件监听器
  removeFileOpenedListener: () => {
    ipcRenderer.removeAllListeners('file-opened');
  },

  // 设置窗口置顶
  setAlwaysOnTop: (flag) => {
    return ipcRenderer.invoke('set-always-on-top', flag);
  },

  // 获取窗口置顶状态
  isAlwaysOnTop: () => {
    return ipcRenderer.invoke('is-always-on-top');
  }
});

