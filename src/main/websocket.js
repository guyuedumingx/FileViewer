/**
 * WebSocket 服务器模块
 * 处理实时通信，支持外部程序通过 WebSocket 发送 URL 更新
 */

const WebSocket = require('ws');
const dataStore = require('./dataStore');

// WebSocket 服务器实例
let wss = null;

// 已连接的客户端集合
const clients = new Set();

/**
 * 向所有连接的客户端广播消息
 * @param {Object} data - 要广播的数据对象
 */
function broadcastToClients(data) {
  const message = JSON.stringify(data);
  let successCount = 0;
  let failCount = 0;

  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      try {
        client.send(message);
        successCount++;
      } catch (error) {
        console.error('发送消息失败:', error);
        failCount++;
      }
    }
  });

  if (successCount > 0 || failCount > 0) {
    console.log(`广播消息: ${data.type}, 成功: ${successCount}, 失败: ${failCount}`);
  }
}

/**
 * 处理 WebSocket 客户端消息
 * @param {WebSocket} ws - WebSocket 连接对象
 * @param {Object} data - 解析后的消息数据
 */
function handleMessage(ws, data) {
  try {
    switch (data.type) {
      case 'set-urls':
        // 设置 URL 列表
        const { urls } = data;
        if (Array.isArray(urls)) {
          dataStore.setPreviewUrls(urls);
          broadcastToClients({ 
            type: 'urls-updated', 
            urls: dataStore.getPreviewUrls() 
          });
        }
        break;

      case 'set-current-url':
        // 设置当前激活窗口的 URL
        const { url, pane } = data;
        if (url && (pane === 'top' || pane === 'bottom')) {
          if (pane === 'top') {
            dataStore.setActiveTopUrl(url);
          } else {
            dataStore.setActiveBottomUrl(url);
          }
          const activeUrls = dataStore.getActiveUrls();
          broadcastToClients({ 
            type: 'active-urls-updated', 
            ...activeUrls 
          });
        }
        break;

      case 'set-top-url':
        // 设置上窗口 URL
        if (data.url) {
          dataStore.setActiveTopUrl(data.url);
          const activeUrls = dataStore.getActiveUrls();
          broadcastToClients({ 
            type: 'active-urls-updated', 
            ...activeUrls 
          });
        }
        break;

      case 'set-bottom-url':
        // 设置下窗口 URL
        if (data.url) {
          dataStore.setActiveBottomUrl(data.url);
          const activeUrls = dataStore.getActiveUrls();
          broadcastToClients({ 
            type: 'active-urls-updated', 
            ...activeUrls 
          });
        }
        break;

      case 'clear-urls':
        // 清空所有 URL 列表
        dataStore.clearAllUrls();
        broadcastToClients({ 
          type: 'urls-updated', 
          urls: [] 
        });
        broadcastToClients({ 
          type: 'active-urls-updated', 
          top: null, 
          bottom: null 
        });
        break;

      case 'set-preload-urls':
        // 设置预加载 URL 列表
        const { urls: preloadUrls } = data;
        if (Array.isArray(preloadUrls)) {
          dataStore.setPreloadUrls(preloadUrls);
          broadcastToClients({ 
            type: 'preload-urls-updated', 
            urls: preloadUrls 
          });
        }
        break;

      default:
        console.warn('未知的消息类型:', data.type);
    }
  } catch (error) {
    console.error('处理 WebSocket 消息时出错:', error);
  }
}

/**
 * 启动 WebSocket 服务器
 * @param {number} port - WebSocket 服务器端口，默认 8001
 */
function startWebSocketServer(port = 8001) {
  // 创建 WebSocket 服务器
  wss = new WebSocket.Server({ port });

  // 监听客户端连接
  wss.on('connection', (ws) => {
    console.log('WebSocket 客户端已连接');
    clients.add(ws);

    // 发送当前 URL 列表给新连接的客户端
    const currentUrls = dataStore.getPreviewUrls();
    ws.send(JSON.stringify({ 
      type: 'urls-updated', 
      urls: currentUrls 
    }));

    // 发送当前激活的 URL
    const activeUrls = dataStore.getActiveUrls();
    if (activeUrls.top || activeUrls.bottom) {
      ws.send(JSON.stringify({ 
        type: 'active-urls-updated', 
        ...activeUrls 
      }));
    }

    // 监听客户端消息
    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);
        handleMessage(ws, data);
      } catch (error) {
        console.error('解析 WebSocket 消息失败:', error);
      }
    });

    // 监听客户端断开连接
    ws.on('close', () => {
      console.log('WebSocket 客户端已断开连接');
      clients.delete(ws);
    });

    // 监听连接错误
    ws.on('error', (error) => {
      console.error('WebSocket 连接错误:', error);
    });
  });

  console.log(`WebSocket 服务器已启动: ws://localhost:${port}`);
}

/**
 * 关闭 WebSocket 服务器
 */
function closeWebSocketServer() {
  if (wss) {
    // 关闭所有客户端连接
    clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.close();
      }
    });
    clients.clear();

    // 关闭服务器
    wss.close(() => {
      console.log('WebSocket 服务器已关闭');
    });
  }
}

module.exports = {
  startWebSocketServer,
  closeWebSocketServer,
  broadcastToClients
};

