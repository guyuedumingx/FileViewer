# WebSocket API 文档

## 连接地址
```
ws://localhost:8001
```

## 消息格式

所有消息都是 JSON 格式。

### 客户端 → 服务器

#### 1. 设置 URL 列表
```json
{
  "type": "set-urls",
  "urls": [
    "https://www.example.com",
    "/Users/username/Documents/file.pdf"
  ]
}
```

#### 2. 设置当前激活窗口的 URL
```json
{
  "type": "set-current-url",
  "url": "https://www.example.com",
  "pane": "top"  // 或 "bottom"
}
```

#### 3. 设置上窗口 URL
```json
{
  "type": "set-top-url",
  "url": "https://www.example.com"
}
```

#### 4. 设置下窗口 URL
```json
{
  "type": "set-bottom-url",
  "url": "https://www.example.com"
}
```

#### 5. 清空 URL 列表
```json
{
  "type": "clear-urls"
}
```

#### 6. 设置预加载 URL 列表
```json
{
  "type": "set-preload-urls",
  "urls": [
    "https://www.example.com",
    "/Users/username/Documents/file.pdf"
  ]
}
```

### 服务器 → 客户端

#### 1. URL 列表更新
```json
{
  "type": "urls-updated",
  "urls": [
    "https://www.example.com",
    "/Users/username/Documents/file.pdf"
  ]
}
```

#### 2. 激活 URL 更新
```json
{
  "type": "active-urls-updated",
  "top": "https://www.example.com",
  "bottom": "/Users/username/Documents/file.pdf"
}
```

#### 3. 预加载 URL 列表更新
```json
{
  "type": "preload-urls-updated",
  "urls": [
    "https://www.example.com",
    "/Users/username/Documents/file.pdf"
  ]
}
```

## 使用示例

### Node.js
```javascript
const WebSocket = require('ws');

const ws = new WebSocket('ws://localhost:8001');

ws.on('open', () => {
  // 设置 URL 列表
  ws.send(JSON.stringify({
    type: 'set-urls',
    urls: ['https://www.example.com', '/path/to/file.pdf']
  }));
  
  // 设置上窗口 URL
  ws.send(JSON.stringify({
    type: 'set-top-url',
    url: 'https://www.example.com'
  }));
  
  // 设置下窗口 URL
  ws.send(JSON.stringify({
    type: 'set-bottom-url',
    url: '/path/to/file.pdf'
  }));
  
  // 设置预加载列表
  ws.send(JSON.stringify({
    type: 'set-preload-urls',
    urls: ['https://www.example.com', '/path/to/file.pdf']
  }));
  
  // 清空列表
  ws.send(JSON.stringify({
    type: 'clear-urls'
  }));
});

ws.on('message', (data) => {
  const message = JSON.parse(data);
  console.log('收到消息:', message);
});
```

### Python
```python
import asyncio
import websockets
import json

async def client():
    uri = "ws://localhost:8001"
    async with websockets.connect(uri) as websocket:
        # 设置 URL 列表
        await websocket.send(json.dumps({
            "type": "set-urls",
            "urls": ["https://www.example.com", "/path/to/file.pdf"]
        }))
        
        # 设置上窗口 URL
        await websocket.send(json.dumps({
            "type": "set-top-url",
            "url": "https://www.example.com"
        }))
        
        # 接收响应
        response = await websocket.recv()
        print(f"收到: {response}")

asyncio.run(client())
```

