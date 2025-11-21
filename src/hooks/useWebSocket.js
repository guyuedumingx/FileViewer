/**
 * WebSocket 连接 Hook
 * 管理 WebSocket 连接、消息处理和重连逻辑
 */

import { useEffect, useRef, useState } from 'react';
import { normalizeUrl } from '../utils/urlUtils';

/**
 * WebSocket Hook
 * @param {Function} onUrlsUpdated - URL 列表更新回调
 * @param {Function} onActiveUrlsUpdated - 激活 URL 更新回调
 * @param {Function} onPreloadUrlsUpdated - 预加载 URL 更新回调
 * @returns {Object} { wsRef, isConnected } - WebSocket 引用和连接状态
 */
export function useWebSocket({
  onUrlsUpdated,
  onActiveUrlsUpdated,
  onPreloadUrlsUpdated
}) {
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // 设置超时，即使 WebSocket 未连接也允许使用
    const loadingTimeout = setTimeout(() => {
      setIsLoading(false);
    }, 2000);

    /**
     * 连接 WebSocket 服务器
     */
    const connectWebSocket = () => {
      try {
        const ws = new WebSocket('ws://localhost:8001');
        
        // 连接成功
        ws.onopen = () => {
          console.log('WebSocket 已连接');
          clearTimeout(loadingTimeout);
          setIsLoading(false);
          setIsConnected(true);
        };
        
        // 接收消息
        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            
            // 处理 URL 列表更新
            if (data.type === 'urls-updated' && Array.isArray(data.urls)) {
              const urlList = data.urls.map((url, index) => normalizeUrl(url, index));
              
              if (onUrlsUpdated) {
                onUrlsUpdated(urlList);
              }
            }
            
            // 处理激活 URL 更新
            if (data.type === 'active-urls-updated') {
              if (onActiveUrlsUpdated) {
                onActiveUrlsUpdated({
                  top: data.top || null,
                  bottom: data.bottom || null
                });
              }
            }
            
            // 处理预加载 URL 列表更新
            if (data.type === 'preload-urls-updated' && Array.isArray(data.urls)) {
              if (onPreloadUrlsUpdated) {
                onPreloadUrlsUpdated(data.urls);
              }
            }
          } catch (error) {
            console.error('解析 WebSocket 消息失败:', error);
          }
        };
        
        // 连接错误
        ws.onerror = (error) => {
          console.error('WebSocket 连接错误:', error);
        };
        
        // 连接关闭
        ws.onclose = () => {
          console.log('WebSocket 已断开，正在重连...');
          setIsConnected(false);
          
          // 延迟重连
          reconnectTimeoutRef.current = setTimeout(() => {
            connectWebSocket();
          }, 3000);
        };
        
        wsRef.current = ws;
      } catch (error) {
        console.error('WebSocket 连接失败:', error);
        setIsLoading(false);
        setIsConnected(false);
        
        // 延迟重连
        reconnectTimeoutRef.current = setTimeout(() => {
          connectWebSocket();
        }, 3000);
      }
    };

    // 开始连接
    connectWebSocket();

    // 清理函数
    return () => {
      clearTimeout(loadingTimeout);
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [onUrlsUpdated, onActiveUrlsUpdated, onPreloadUrlsUpdated]);

  /**
   * 发送消息到 WebSocket 服务器
   * @param {Object} data - 要发送的数据
   */
  const sendMessage = (data) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data));
    }
  };

  return {
    wsRef,
    isConnected,
    isLoading,
    sendMessage
  };
}

