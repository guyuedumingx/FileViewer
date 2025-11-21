# File Viewer - Electron 文件预览器

基于 Electron + React + Tailwind CSS 构建的文件预览器，支持通过 WebSocket 接收外部 URL 输入。

## 功能特性

- ✅ 双窗口分屏预览（上下两个 iframe）
- ✅ 支持本地文件（PDF、图片等）和 HTTP/HTTPS URL
- ✅ WebSocket 实时通信，支持外部程序输入 URLs
- ✅ 可拖拽调整窗口大小比例
- ✅ 侧边栏资源管理器，支持列表和历史记录
- ✅ 美观的现代化 UI（Tailwind CSS + Lucide Icons）
- ✅ iframe 缓存机制，切换不刷新
- ✅ 可配置的目录监听功能，自动检测新增PDF文件

## 安装依赖

```bash
npm install
```

## 运行应用

```bash
npm start
```

这会同时启动：
- React 开发服务器（端口 3000）
- Electron 应用
- Express 文件服务器（端口 8000）
- WebSocket 服务器（端口 8001）

## 目录监听功能（自动检测PDF文件）

应用支持监听指定目录，当目录及其子目录中新增PDF文件时，自动将其添加到URL列表中。

### 配置方法

1. 复制配置文件示例：
```bash
cp config.example.json config.json
```

2. 编辑 `config.json` 文件：
```json
{
  "watchDirectories": {
    "enabled": true,
    "directories": [
      "/Users/yourname/Documents",
      "/Users/yourname/Downloads"
    ]
  }
}
```

3. 配置说明：
   - `enabled`: 设置为 `true` 启用目录监听，`false` 禁用
   - `directories`: 要监听的目录路径数组（支持多个目录）

4. 重启应用后，监听功能会自动启动

### 功能说明

- ✅ 自动扫描配置目录中的所有PDF文件（包括子目录）
- ✅ 实时监听新添加的PDF文件
- ✅ 自动将新PDF文件添加到URL列表
- ✅ 通过WebSocket实时通知所有客户端
- ✅ 忽略隐藏文件（以 `.` 开头的文件）

**注意**：请确保配置的目录路径存在且有读取权限。

## 通过 WebSocket 发送 URLs

### 方法 1: 使用 Node.js 客户端

```javascript
const WebSocket = require('ws');

const ws = new WebSocket('ws://localhost:8001');

ws.on('open', () => {
  // 发送 URL 列表
  ws.send(JSON.stringify({
    type: 'set-urls',
    urls: [
      'https://www.wikipedia.org',
      'https://react.dev',
      '/Users/yourname/Documents/file.pdf',  // 本地文件路径
      '/Users/yourname/Pictures/image.jpg'    // 本地图片路径
    ]
  }));
});

ws.on('message', (data) => {
  console.log('收到消息:', data.toString());
});
```

### 方法 2: 使用 Python 客户端

```python
import asyncio
import websockets
import json

async def send_urls():
    uri = "ws://localhost:8001"
    async with websockets.connect(uri) as websocket:
        # 发送 URL 列表
        message = json.dumps({
            "type": "set-urls",
            "urls": [
                "https://www.wikipedia.org",
                "https://react.dev",
                "/Users/yourname/Documents/file.pdf",  # 本地文件路径
                "/Users/yourname/Pictures/image.jpg"   # 本地图片路径
            ]
        })
        await websocket.send(message)
        
        # 接收响应
        response = await websocket.recv()
        print(f"收到: {response}")

asyncio.run(send_urls())
```

### 方法 3: 使用 HTTP API（备用）

```bash
curl -X POST http://localhost:8000/api/preview-urls \
  -H 'Content-Type: application/json' \
  -d '{
    "urls": [
      "https://www.wikipedia.org",
      "https://react.dev",
      "/Users/yourname/Documents/file.pdf"
    ]
  }'
```

## WebSocket 消息格式

### 发送消息（客户端 → 服务器）

```json
{
  "type": "set-urls",
  "urls": [
    "https://example.com",
    "/absolute/path/to/file.pdf"
  ]
}
```

### 接收消息（服务器 → 客户端）

```json
{
  "type": "urls-updated",
  "urls": [
    "https://example.com",
    "/absolute/path/to/file.pdf"
  ]
}
```

## 支持的 URL 格式

1. **HTTP/HTTPS URL**: 直接显示在 iframe 中
   - `https://www.example.com`
   - `http://localhost:3000`

2. **本地文件路径**: 通过 Express 服务器映射
   - `/Users/username/Documents/file.pdf`
   - `/Users/username/Pictures/image.jpg`
   - 访问地址: `http://localhost:8000/files<绝对路径>`

## 使用说明

1. **启动应用**: 运行 `npm start`
2. **发送 URLs**: 通过 WebSocket 或 HTTP API 发送要预览的 URL 列表
3. **选择 URL**: 在左侧边栏点击 URL，会在当前激活的窗口（上方/下方）显示
4. **切换窗口**: 点击窗口区域激活对应的窗口控制权
5. **调整大小**: 拖拽中间的分隔线调整上下窗口比例
6. **添加 URL**: 在底部输入框输入 URL 或本地路径，点击 + 按钮添加

## 技术栈

- **Electron**: 桌面应用框架
- **React**: UI 框架
- **Tailwind CSS**: 样式框架
- **Lucide React**: 图标库
- **WebSocket (ws)**: WebSocket 服务器
- **Express**: HTTP 服务器和文件服务

## 开发

```bash
# 安装依赖
npm install

# 启动开发模式
npm start

# 构建生产版本
npm run build

# 运行测试
npm test
```

## 注意事项

- 本地文件路径必须是绝对路径
- WebSocket 服务器运行在 `ws://localhost:8001`
- HTTP API 服务器运行在 `http://localhost:8000`
- 生产环境请限制文件服务器的可访问目录范围
