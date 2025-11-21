/**
 * WebSocket 客户端示例
 * 用于向 File Viewer 发送 URLs
 * 
 * 使用方法:
 * node websocket-client-example.js
 */

const WebSocket = require('ws');

const ws = new WebSocket('ws://localhost:8001');

ws.on('open', () => {
  console.log('✅ 已连接到 WebSocket 服务器');
  
  // 示例 1: 发送一些网页 URL
  console.log('\n📤 发送网页 URLs...');
  ws.send(JSON.stringify({
    type: 'set-urls',
    urls: [
      '/Users/yohoyes/Downloads/1.pdf',
      '/Users/yohoyes/Downloads/2.jpg',
      '/Users/yohoyes/Downloads/3.xlsx',
      'https://www.baidu.com'
    ]
  }));
  
  // 示例 2: 发送本地文件路径（需要替换为你的实际路径）
  // setTimeout(() => {
  //   console.log('\n📤 发送本地文件路径...');
  //   ws.send(JSON.stringify({
  //     type: 'set-urls',
  //     urls: [
  //       '/Users/yourname/Documents/sample.pdf',
  //       '/Users/yourname/Pictures/photo.jpg'
  //     ]
  //   }));
  // }, 2000);
});

ws.on('message', (data) => {
  try {
    const message = JSON.parse(data.toString());
    if (message.type === 'urls-updated') {
      console.log('✅ 收到 URL 更新:', message.urls);
    } else {
      console.log('📨 收到消息:', message);
    }
  } catch (error) {
    console.log('📨 收到原始消息:', data.toString());
  }
});

ws.on('error', (error) => {
  console.error('❌ WebSocket 错误:', error.message);
  console.log('💡 请确保 File Viewer 应用已启动');
});

ws.on('close', () => {
  console.log('🔌 WebSocket 连接已关闭');
});

// 保持进程运行
process.on('SIGINT', () => {
  console.log('\n👋 正在关闭连接...');
  ws.close();
  process.exit(0);
});

