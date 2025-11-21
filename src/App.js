/**
 * 主应用组件
 * 整合所有子组件，管理全局状态
 */

import React, { useState, useCallback, useEffect } from 'react';
import { useWebSocket } from './hooks/useWebSocket';
import { useSplitPane } from './hooks/useSplitPane';
import { useQuickSwitch } from './hooks/useQuickSwitch';
import { formatUrl, generateTitleFromUrl } from './utils/urlUtils';
import Sidebar from './components/Sidebar';
import Toolbar from './components/Toolbar';
import PreviewPane from './components/PreviewPane';
import QuickSwitch from './components/QuickSwitch';
import './App.css';

const App = () => {
  // --- 核心数据状态 ---
  const [urls, setUrls] = useState([]);
  const [history, setHistory] = useState([]);
  
  // --- 视图状态 ---
  const [activeUrls, setActiveUrls] = useState({ top: null, bottom: null });
  const [activePane, setActivePane] = useState('top'); // 'top' | 'bottom'
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [sidebarTab, setSidebarTab] = useState('list'); // 'list' | 'history'
  const [isSingleWindow, setIsSingleWindow] = useState(false); // 单窗口模式
  const [isAlwaysOnTop, setIsAlwaysOnTop] = useState(false); // 窗口置顶状态
  
  // --- 缓存/预加载控制 ---
  // 记录所有已经加载过的 URL，保证前5个默认加载，后续点击的也会加入
  const [loadedUrlSet, setLoadedUrlSet] = useState(new Set());

  // --- WebSocket 连接管理 ---
  const handleUrlsUpdated = useCallback((urlList) => {
    setUrls(prevUrls => {
      // 只在 URL 列表真正改变时更新
      const prevUrlStrings = prevUrls.map(u => u.url).join(',');
      const newUrlStrings = urlList.map(u => u.url).join(',');
      if (prevUrlStrings !== newUrlStrings) {
        return urlList;
      }
      return prevUrls;
    });
    
    // 如果还没有激活的 URL，初始化前两个
    setActiveUrls(prev => {
      if (!prev.top && !prev.bottom && urlList.length > 0) {
        const newActive = { top: null, bottom: null };
        if (urlList.length >= 1) {
          newActive.top = urlList[0].url;
        }
        if (urlList.length >= 2) {
          newActive.bottom = urlList[1].url;
        } else if (urlList.length === 1) {
          newActive.bottom = urlList[0].url;
        }
        // 预加载前5个
        const initialLoad = new Set();
        urlList.slice(0, 5).forEach(item => initialLoad.add(item.url));
        setLoadedUrlSet(initialLoad);
        return newActive;
      }
      return prev;
    });
  }, []);

  const handleActiveUrlsUpdated = useCallback((data) => {
    setActiveUrls({
      top: data.top || null,
      bottom: data.bottom || null
    });
    // 确保这些 URL 被加入渲染池
    setLoadedUrlSet(prev => {
      const newSet = new Set(prev);
      if (data.top) newSet.add(data.top);
      if (data.bottom) newSet.add(data.bottom);
      return newSet;
    });
  }, []);

  const handlePreloadUrlsUpdated = useCallback((urls) => {
    setLoadedUrlSet(prev => {
      const newSet = new Set(prev);
      urls.forEach(url => newSet.add(url));
      return newSet;
    });
  }, []);

  const { wsRef, isConnected, isLoading, sendMessage } = useWebSocket({
    onUrlsUpdated: handleUrlsUpdated,
    onActiveUrlsUpdated: handleActiveUrlsUpdated,
    onPreloadUrlsUpdated: handlePreloadUrlsUpdated
  });

  // --- 分屏拖拽逻辑 ---
  const { splitRatio, handleMouseDown, containerRef } = useSplitPane(50);

  // --- 业务逻辑 ---

  /**
   * URL 选择处理
   */
  const handleUrlSelect = useCallback((url) => {
    // 更新当前激活窗格的 URL
    setActiveUrls(prev => ({ ...prev, [activePane]: url }));
    
    // 确保这个 URL 被加入渲染池 (Keep-Alive)
    setLoadedUrlSet(prev => {
      const newSet = new Set(prev);
      newSet.add(url);
      return newSet;
    });

    // 记录历史
    const timestamp = new Date().toLocaleTimeString();
    setHistory(prev => [{ url, time: timestamp, pane: activePane }, ...prev].slice(0, 50));
  }, [activePane]);

  /**
   * 添加 URL
   */
  const handleAddUrl = useCallback((e, inputUrl) => {
    e.preventDefault();
    if (!inputUrl || !inputUrl.trim()) return;
    
    const formatted = formatUrl(inputUrl);
    const title = generateTitleFromUrl(formatted);
    
    const newItem = {
      id: `url-${Date.now()}-${formatted}`,
      url: formatted,
      title: title
    };
    
    // 先更新本地状态（无论 WebSocket 是否连接）
    setUrls(prev => [...prev, newItem]);
    
    // 将新 URL 添加到渲染池
    setLoadedUrlSet(prev => {
      const newSet = new Set(prev);
      newSet.add(formatted);
      return newSet;
    });
    
    // 立即选择新添加的 URL
    handleUrlSelect(formatted);
    
    // 如果 WebSocket 已连接，同步到服务器
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      const currentUrlStrings = urls.map(item => item.url);
      const updatedUrls = [...currentUrlStrings, formatted];
      sendMessage({
        type: 'set-urls',
        urls: updatedUrls
      });
    }
  }, [urls, handleUrlSelect, sendMessage, wsRef]);

  /**
   * 删除 URL
   */
  const handleDelete = useCallback((id) => {
    const itemToDelete = urls.find(x => x.id === id);
    const updatedUrls = urls.filter(x => x.id !== id);
    
    // 先更新本地状态
    setUrls(updatedUrls);
    
    // 如果删除的 URL 正在显示，清除显示
    if (itemToDelete) {
      setActiveUrls(prev => {
        const newActive = { ...prev };
        if (prev.top === itemToDelete.url) {
          newActive.top = null;
        }
        if (prev.bottom === itemToDelete.url) {
          newActive.bottom = null;
        }
        return newActive;
      });
    }
    
    // 如果 WebSocket 已连接，同步到服务器
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      sendMessage({
        type: 'set-urls',
        urls: updatedUrls.map(item => item.url)
      });
    }
  }, [urls, sendMessage, wsRef]);

  /**
   * 本地打开文件
   */
  const handleOpenLocal = useCallback((url) => {
    // 使用 Electron 的 shell.openExternal 或 shell.openPath
    if (window.require) {
      const { shell } = window.require('electron');
      if (url.startsWith('http://') || url.startsWith('https://')) {
        shell.openExternal(url);
      } else if (url.startsWith('/')) {
        shell.openPath(url).catch(err => {
          console.error('打开文件失败:', err);
        });
      }
    } else {
      // 降级方案：尝试使用 window.open
      if (url.startsWith('http://') || url.startsWith('https://')) {
        window.open(url, '_blank');
      }
    }
  }, []);

  // --- Alt/Option + 滚轮快捷切换 ---
  const {
    quickSwitchVisible,
    quickSwitchIndex,
    handleQuickSwitchWheel,
    setQuickSwitchVisible
  } = useQuickSwitch(urls, handleUrlSelect, activePane);

  /**
   * 双击切换单窗口/双窗口模式
   */
  const handleDoubleClick = useCallback((e) => {
    e.preventDefault();
    setIsSingleWindow(prev => !prev);
  }, []);

  /**
   * 切换窗口置顶状态
   */
  const handleToggleAlwaysOnTop = useCallback(async () => {
    if (window.electronAPI) {
      try {
        const newState = !isAlwaysOnTop;
        await window.electronAPI.setAlwaysOnTop(newState);
        setIsAlwaysOnTop(newState);
      } catch (error) {
        console.error('设置窗口置顶失败:', error);
      }
    }
  }, [isAlwaysOnTop]);

  // 初始化时获取窗口置顶状态
  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.isAlwaysOnTop().then(state => {
        setIsAlwaysOnTop(state);
      }).catch(err => {
        console.error('获取窗口置顶状态失败:', err);
      });
    }
  }, []);

  // --- 监听系统文件打开事件 ---
  useEffect(() => {
    // 检查是否在 Electron 环境中
    if (window.electronAPI) {
      // 监听文件打开事件
      window.electronAPI.onFileOpened((filePath) => {
        console.log('收到文件打开事件:', filePath);
        // 模拟表单提交事件
        const fakeEvent = { preventDefault: () => {} };
        handleAddUrl(fakeEvent, filePath);
      });

      // 清理函数
      return () => {
        window.electronAPI.removeFileOpenedListener();
      };
    }
  }, [handleAddUrl]);

  return (
    <div className="flex h-screen w-screen bg-white text-gray-900 font-sans overflow-hidden">
      {/* 左侧边栏 */}
      <Sidebar
        isOpen={isSidebarOpen}
        sidebarTab={sidebarTab}
        setSidebarTab={setSidebarTab}
        isLoading={isLoading}
        urls={urls}
        activeUrls={activeUrls}
        activePane={activePane}
        onUrlSelect={handleUrlSelect}
        onOpenLocal={handleOpenLocal}
        onDelete={handleDelete}
        history={history}
        onAddUrl={handleAddUrl}
      />

      {/* 主内容区域 */}
      <div className="flex-1 flex flex-col h-full relative min-w-0">
        {/* 顶部全局工具条 */}
        <Toolbar
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          activePane={activePane}
          setActivePane={setActivePane}
          isSingleWindow={isSingleWindow}
          isConnected={isConnected}
          isAlwaysOnTop={isAlwaysOnTop}
          onToggleAlwaysOnTop={handleToggleAlwaysOnTop}
        />

        {/* 预览窗口 */}
        <PreviewPane
          activeUrls={activeUrls}
          activePane={activePane}
          setActivePane={setActivePane}
          splitRatio={splitRatio}
          handleMouseDown={handleMouseDown}
          containerRef={containerRef}
          isSingleWindow={isSingleWindow}
          loadedUrlSet={loadedUrlSet}
          onDoubleClick={handleDoubleClick}
          onWheel={handleQuickSwitchWheel}
        />

        {/* 快捷切换窗口 */}
        <QuickSwitch
          visible={quickSwitchVisible}
          urls={urls}
          currentIndex={quickSwitchIndex}
          onSelect={(url) => {
            handleUrlSelect(url);
            setQuickSwitchVisible(false);
          }}
        />
      </div>
    </div>
  );
};

export default App;
