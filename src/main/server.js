/**
 * Express HTTP 服务器模块
 * 提供文件服务和 REST API
 */

const express = require('express');
const cors = require('cors');
const dataStore = require('./dataStore');

// 创建 Express 应用实例
const expressApp = express();

// 启用 CORS（跨域资源共享）
expressApp.use(cors());

// 解析 JSON 请求体
expressApp.use(express.json());

// 服务器端口
const port = 8000;

/**
 * 静态文件服务
 * 允许以绝对路径映射到 http://localhost:8000/files/<abs-path>
 * 注意：为了安全，生产环境请限制可访问目录范围
 */
expressApp.use('/files', express.static('/'));

/**
 * POST /api/preview-urls
 * 设置预览 URL 列表
 */
expressApp.post('/api/preview-urls', (req, res) => {
  const { urls } = req.body || {};
  
  // 验证请求数据
  if (!Array.isArray(urls)) {
    return res.status(400).json({ 
      message: 'urls must be an array' 
    });
  }

  // 更新 URL 列表
  dataStore.setPreviewUrls(urls);

  // 通过 WebSocket 广播更新给所有客户端
  const broadcastCallback = dataStore.getBroadcastCallback();
  if (broadcastCallback) {
    broadcastCallback({ 
      type: 'urls-updated', 
      urls: urls 
    });
  }

  // 返回成功响应
  return res.json({ 
    ok: true, 
    count: urls.length 
  });
});

/**
 * GET /api/preview-urls
 * 获取预览 URL 列表
 */
expressApp.get('/api/preview-urls', (_req, res) => {
  const urls = dataStore.getPreviewUrls();
  return res.json({ urls });
});

/**
 * 启动 HTTP 服务器
 * @param {Function} broadcastCallback - WebSocket 广播回调函数（可选）
 */
function startServer(broadcastCallback) {
  // 将广播函数保存到 dataStore，供其他模块使用
  if (broadcastCallback) {
    dataStore.setBroadcastCallback(broadcastCallback);
  }

  expressApp.listen(port, () => {
    console.log(`文件服务器已启动: http://localhost:${port}`);
  });
}

module.exports = {
  startServer,
  expressApp
};

