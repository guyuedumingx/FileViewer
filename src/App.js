import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Plus, Trash2, Menu, LayoutTemplate, 
  History, GripHorizontal, ExternalLink
} from 'lucide-react';
import FilePreview from './components/FilePreview';
import ExcelPreview from './components/ExcelPreview';
import ArchivePreview from './components/ArchivePreview';
import { getFileType } from './utils/fileType';
import './App.css';

const App = () => {
  // --- 核心数据状态 ---
  const [urls, setUrls] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [history, setHistory] = useState([]);
  
  // --- 视图状态 ---
  // 存储当前正在显示的 URL 字符串
  const [activeUrls, setActiveUrls] = useState({ top: null, bottom: null });
  const [activePane, setActivePane] = useState('top'); // 'top' | 'bottom'
  const [splitRatio, setSplitRatio] = useState(50); // 上方窗口占比 0-100%
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [sidebarTab, setSidebarTab] = useState('list'); // 'list' | 'history'
  const [isSingleWindow, setIsSingleWindow] = useState(false); // 单窗口模式
  const [quickSwitchVisible, setQuickSwitchVisible] = useState(false); // 快捷切换窗口
  const [quickSwitchIndex, setQuickSwitchIndex] = useState(0); // 快捷切换索引
  
  // --- 缓存/预加载控制 ---
  // 记录所有已经加载过的 URL，保证前5个默认加载，后续点击的也会加入
  const [loadedUrlSet, setLoadedUrlSet] = useState(new Set());

  // --- WebSocket 连接 ---
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);

  // --- WebSocket 连接管理 ---
  useEffect(() => {
    // 设置超时，即使 WebSocket 未连接也允许使用
    const loadingTimeout = setTimeout(() => {
      setIsLoading(false);
    }, 2000);

    const connectWebSocket = () => {
      try {
        const ws = new WebSocket('ws://localhost:8001');
        
        ws.onopen = () => {
          console.log('WebSocket connected');
          clearTimeout(loadingTimeout);
          setIsLoading(false);
        };
        
        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            
            // 处理 URL 列表更新
            if (data.type === 'urls-updated' && Array.isArray(data.urls)) {
              const urlList = data.urls.map((url, index) => {
                // 如果 url 是字符串，转换为对象格式
                if (typeof url === 'string') {
                  // 生成标题：对于本地路径，使用文件名；对于 URL，使用域名
                  let title = url;
                  if (url.startsWith('/')) {
                    // 本地路径，使用文件名
                    title = url.split('/').pop() || url;
                  } else if (url.startsWith('http://') || url.startsWith('https://')) {
                    // URL，使用域名
                    title = url.replace(/^https?:\/\//, '').split('/')[0] || url;
                  }
                  
                  return {
                    id: `url-${index}-${url}`,
                    url: url,
                    title: title
                  };
                }
                // 如果已经是对象格式，直接使用
                return url;
              });
              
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
            }
            
            // 处理激活 URL 更新
            if (data.type === 'active-urls-updated') {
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
            }
            
            // 处理预加载 URL 列表更新
            if (data.type === 'preload-urls-updated' && Array.isArray(data.urls)) {
              setLoadedUrlSet(prev => {
                const newSet = new Set(prev);
                data.urls.forEach(url => newSet.add(url));
                return newSet;
              });
            }
          } catch (error) {
            console.error('WebSocket message parse error:', error);
          }
        };
        
        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
        };
        
        ws.onclose = () => {
          console.log('WebSocket disconnected, reconnecting...');
          // 延迟重连
          reconnectTimeoutRef.current = setTimeout(() => {
            connectWebSocket();
          }, 3000);
        };
        
        wsRef.current = ws;
      } catch (error) {
        console.error('WebSocket connection error:', error);
        setIsLoading(false);
        // 延迟重连
        reconnectTimeoutRef.current = setTimeout(() => {
          connectWebSocket();
        }, 3000);
      }
    };

    connectWebSocket();

    return () => {
      clearTimeout(loadingTimeout);
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  // --- 拖拽调整大小逻辑 ---
  const containerRef = useRef(null);
  const isDragging = useRef(false);

  // --- Alt/Option + 滚轮快捷切换 ---
  const handleQuickSwitchWheel = useCallback((e) => {
    if (e.altKey || e.metaKey) {
      e.preventDefault();
      e.stopPropagation();
      
      if (!quickSwitchVisible && urls.length > 0) {
        setQuickSwitchVisible(true);
        setQuickSwitchIndex(0);
      } else if (quickSwitchVisible) {
        const delta = e.deltaY > 0 ? 1 : -1;
        setQuickSwitchIndex(prev => {
          const newIndex = prev + delta;
          return Math.max(0, Math.min(urls.length - 1, newIndex));
        });
      }
    }
  }, [quickSwitchVisible, urls.length]);

  const handleQuickSwitchKeyUp = useCallback((e) => {
    if (e.key === 'Alt' || e.key === 'Meta') {
      if (quickSwitchVisible && urls[quickSwitchIndex]) {
        // 延迟调用 handleUrlSelect，避免循环依赖
        setTimeout(() => {
          const url = urls[quickSwitchIndex]?.url;
          if (url) {
            setActiveUrls(prev => ({ ...prev, [activePane]: url }));
            setLoadedUrlSet(prev => {
              const newSet = new Set(prev);
              newSet.add(url);
              return newSet;
            });
          }
        }, 0);
      }
      setQuickSwitchVisible(false);
    }
  }, [quickSwitchVisible, quickSwitchIndex, urls, activePane]);

  useEffect(() => {
    if (quickSwitchVisible) {
      document.addEventListener('keyup', handleQuickSwitchKeyUp);
      return () => {
        document.removeEventListener('keyup', handleQuickSwitchKeyUp);
      };
    }
  }, [quickSwitchVisible, handleQuickSwitchKeyUp]);

  const handleMouseMove = useCallback((e) => {
    if (!isDragging.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const offsetY = e.clientY - rect.top;
    let newRatio = (offsetY / rect.height) * 100;
    // 限制最小最大高度 (10% - 90%)
    newRatio = Math.max(10, Math.min(90, newRatio));
    setSplitRatio(newRatio);
  }, []);

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
    document.body.style.userSelect = '';
    document.body.style.cursor = '';
  }, [handleMouseMove]);

  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    isDragging.current = true;
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    // 添加遮罩防止 iframe 捕获鼠标事件
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'row-resize';
  }, [handleMouseMove, handleMouseUp]);

  // --- 业务逻辑 ---

  const handleUrlSelect = (url) => {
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
  };

  const handleAddUrl = (e, inputUrl) => {
    e.preventDefault();
    if (!inputUrl || !inputUrl.trim()) return;
    
    let formatted = inputUrl.trim();
    // 如果是本地路径（以 / 开头），保持原样
    // 否则如果是网址但没有协议，添加 https://
    if (!formatted.startsWith('/') && !formatted.startsWith('http://') && !formatted.startsWith('https://')) {
      formatted = 'https://' + formatted;
    }
    
    // 生成标题
    let title = formatted;
    if (formatted.startsWith('/')) {
      title = formatted.split('/').pop() || formatted;
    } else if (formatted.startsWith('http://') || formatted.startsWith('https://')) {
      title = formatted.replace(/^https?:\/\//, '').split('/')[0] || formatted;
    }
    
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
      wsRef.current.send(JSON.stringify({
        type: 'set-urls',
        urls: updatedUrls
      }));
    }
  };

  // --- 渲染器 ---

  return (
    <div className="flex h-screen w-screen bg-white text-gray-900 font-sans overflow-hidden">
      
      {/* 左侧边栏 - 固定宽度，Flex布局防止遮挡 */}
      <div 
        className={`flex flex-col bg-gray-50 border-r border-gray-200 transition-all duration-300 ease-in-out
          ${isSidebarOpen ? 'w-72 opacity-100' : 'w-0 opacity-0 overflow-hidden'}
        `}
      >
        {/* 侧边栏头部 */}
        <div className="h-12 border-b border-gray-200 flex items-center justify-between px-4 bg-white">
          <div className="font-bold flex items-center gap-2 text-blue-600">
            <LayoutTemplate size={18} />
            <span>资源管理器</span>
          </div>
          <div className="flex bg-gray-100 rounded p-0.5">
            <button 
              onClick={() => setSidebarTab('list')}
              className={`p-1 rounded ${sidebarTab === 'list' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
              title="列表"
            >
              <Menu size={14} />
            </button>
            <button 
              onClick={() => setSidebarTab('history')}
              className={`p-1 rounded ${sidebarTab === 'history' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
              title="历史记录"
            >
              <History size={14} />
            </button>
          </div>
        </div>

        {/* 侧边栏内容 */}
        <div className="flex-1 overflow-y-auto p-2">
          {isLoading ? (
            <div className="text-center text-gray-400 mt-10 animate-pulse">加载资源中...</div>
          ) : sidebarTab === 'list' ? (
            <UrlList 
              urls={urls} 
              activeUrls={activeUrls} 
              activePane={activePane}
              onSelect={handleUrlSelect}
              onOpenLocal={(url) => {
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
              }}
              onDelete={(id) => {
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
                  wsRef.current.send(JSON.stringify({
                    type: 'set-urls',
                    urls: updatedUrls.map(item => item.url)
                  }));
                }
              }}
            />
          ) : (
            <HistoryList history={history} onSelect={handleUrlSelect} />
          )}
        </div>

        {/* 底部添加栏 */}
        <div className="p-3 border-t border-gray-200 bg-white">
          <AddUrlForm onAdd={handleAddUrl} />
        </div>
      </div>

      {/* 主内容区域 */}
      <div className="flex-1 flex flex-col h-full relative min-w-0">
        
        {/* 顶部全局工具条 */}
        <div className="h-10 bg-white border-b border-gray-200 flex items-center px-2 gap-3 shrink-0 z-20">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-1.5 hover:bg-gray-100 rounded text-gray-700 transition-colors"
          >
            <Menu size={18} />
          </button>
          
          <div className="h-4 w-px bg-gray-300 mx-1" />
          
          <div className="text-xs text-gray-600 flex items-center gap-2">
             <span className={`px-2 py-0.5 rounded ${activePane === 'top' ? 'bg-blue-50 text-blue-600 border border-blue-200' : 'bg-gray-100 text-gray-600'}`}>
               上方窗口
             </span>
             <span className={`px-2 py-0.5 rounded ${activePane === 'bottom' ? 'bg-blue-50 text-blue-600 border border-blue-200' : 'bg-gray-100 text-gray-600'}`}>
               下方窗口
             </span>
             <span className="ml-2 opacity-60 hidden md:inline">点击窗口激活控制权</span>
          </div>
          
          <div className="flex-1" />
          <div className="text-xs text-gray-500">
            {isSingleWindow ? '单窗口模式' : '双窗口模式'} | 双击切换
          </div>
          <div className="text-[10px] text-gray-400 font-mono ml-2">
            {wsRef.current?.readyState === WebSocket.OPEN ? 'WebSocket Connected' : 'Connecting...'}
          </div>
        </div>

        {/* 分屏容器 (Relative) */}
        <div 
          ref={containerRef} 
          className="flex-1 relative w-full overflow-hidden bg-white"
          onDoubleClick={(e) => {
            // 双击切换单窗口/双窗口模式
            e.preventDefault();
            setIsSingleWindow(prev => !prev);
          }}
          onWheel={handleQuickSwitchWheel}
        >
          
          {/* 这里是核心魔法：Content Pool 
              我们不根据 top/bottom 渲染内容，而是渲染所有 loadedUrlSet 中的内容。
              然后通过 CSS 绝对定位把它们"贴"到对应的位置。
          */}
          {Array.from(loadedUrlSet).map(url => {
            // 计算该 URL 应该显示的位置
            const isTop = activeUrls.top === url;
            const isBottom = activeUrls.bottom === url;
            
            // 单窗口模式下，只显示当前激活的窗口
            const shouldShow = isSingleWindow 
              ? ((activePane === 'top' && isTop) || (activePane === 'bottom' && isBottom))
              : (isTop || isBottom);
            
            // 如果既不在上面也不在下面，就隐藏（但保持 DOM 存在，不刷新）
            const isHidden = !shouldShow;

            // 计算样式
            let style = {};
            if (isHidden) {
              style = { display: 'none' };
            } else if (isSingleWindow) {
              // 单窗口模式：全屏显示
              style = { top: 0, height: '100%', display: 'block' };
            } else if (isTop) {
              style = { top: 0, height: `${splitRatio}%`, display: 'block' };
            } else if (isBottom) {
              style = { top: `${splitRatio}%`, height: `${100 - splitRatio}%`, display: 'block' };
            }

            // 处理本地文件路径，转换为服务器 URL
            const getServerUrl = (url) => {
              if (!url) return '';
              // http(s) 直链直接返回
              if (/^https?:\/\//i.test(url)) return url;
              // 绝对路径通过本地服务映射
              if (url.startsWith('/')) return `http://localhost:8000/files${url}`;
              // 其他情况原样返回
              return url;
            };

            const serverUrl = getServerUrl(url);
            const fileType = getFileType(url);
            const isActive = (isTop && activePane === 'top') || (isBottom && activePane === 'bottom');

            return (
              <div 
                key={url}
                className="absolute left-0 w-full bg-white transition-none"
                style={style}
              >
                {/* 遮罩：当不是激活窗口时，添加透明遮罩以便点击激活 */}
                {!isSingleWindow && (
                  <div 
                    className={`absolute inset-0 z-10 ${
                      isActive
                        ? 'pointer-events-none' // 激活时，鼠标事件穿透
                        : 'cursor-pointer bg-gray-100/30 hover:bg-gray-100/10' // 未激活时，拦截点击
                    }`}
                    onMouseDown={() => setActivePane(isTop ? 'top' : 'bottom')}
                  />
                )}
                
                {/* 简单的加载状态条 */}
                <div className="absolute top-0 left-0 right-0 h-0.5 bg-blue-100 z-20">
                   <div className="h-full w-1/3 bg-blue-500 animate-[shimmer_2s_infinite]"></div>
                </div>

                {/* 根据文件类型选择预览方式 */}
                {fileType === 'image' || fileType === 'pdf' ? (
                  <FilePreview url={url} serverUrl={serverUrl} />
                ) : fileType === 'excel' ? (
                  <ExcelPreview serverUrl={serverUrl} />
                ) : fileType === 'archive' ? (
                  <ArchivePreview url={url} serverUrl={serverUrl} />
                ) : (
                  <iframe
                    src={serverUrl}
                    className="w-full h-full border-none"
                    style={{ display: 'block' }}
                    sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-downloads"
                    title={url}
                  />
                )}
              </div>
            );
          })}

          {/* 分屏拖拽手柄 - 只在双窗口模式下显示 */}
          {!isSingleWindow && (
            <div 
              className="absolute left-0 w-full z-30 flex items-center justify-center hover:bg-blue-50 transition-colors group cursor-row-resize"
              style={{ top: `calc(${splitRatio}% - 4px)`, height: '8px' }}
              onMouseDown={handleMouseDown}
            >
              <div className="h-px w-full bg-gray-300 group-hover:bg-blue-400 shadow-sm"></div>
              <div className="absolute bg-white border border-gray-300 rounded-full p-0.5 text-gray-500 group-hover:text-blue-600 group-hover:border-blue-400 shadow-sm">
                <GripHorizontal size={12} />
              </div>
            </div>
          )}

          {/* 空状态提示 */}
          {!activeUrls.top && (
            <div 
              className="absolute w-full flex items-center justify-center text-gray-400"
              style={{ top: 0, height: `${splitRatio}%` }}
              onClick={() => setActivePane('top')}
            >
              <div className="flex flex-col items-center gap-2">
                <LayoutTemplate size={32} className="opacity-30"/>
                <p className="text-sm">点击左侧选择 URL 显示在上方</p>
              </div>
            </div>
          )}
          {!activeUrls.bottom && (
            <div 
              className="absolute w-full flex items-center justify-center text-gray-400"
              style={{ top: `${splitRatio}%`, height: `${100 - splitRatio}%` }}
              onClick={() => setActivePane('bottom')}
            >
               <div className="flex flex-col items-center gap-2">
                <LayoutTemplate size={32} className="opacity-30"/>
                <p className="text-sm">点击左侧选择 URL 显示在下方</p>
              </div>
            </div>
          )}

          {/* 快捷切换窗口 */}
          {quickSwitchVisible && urls.length > 0 && (
            <div className="absolute inset-0 flex items-center justify-center z-50 pointer-events-none">
              <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-200/50 p-6 min-w-[400px] max-w-[600px] pointer-events-auto">
                <div className="text-sm font-semibold text-gray-700 mb-4 flex items-center justify-between">
                  <span>快捷切换 (Alt/Option + 滚轮)</span>
                  <span className="text-xs text-gray-500 font-normal">{quickSwitchIndex + 1} / {urls.length}</span>
                </div>
                <div className="max-h-[400px] overflow-y-auto space-y-1">
                  {urls.map((item, index) => (
                    <div
                      key={item.id}
                      className={`p-3 rounded-lg cursor-pointer transition-all ${
                        index === quickSwitchIndex
                          ? 'bg-blue-500 text-white shadow-lg scale-105'
                          : 'bg-gray-50 hover:bg-gray-100 text-gray-700'
                      }`}
                      onClick={() => {
                        handleUrlSelect(item.url);
                        setQuickSwitchVisible(false);
                      }}
                    >
                      <div className="font-medium text-sm">{item.title}</div>
                      <div className={`text-xs mt-1 ${index === quickSwitchIndex ? 'text-blue-100' : 'text-gray-500'}`}>
                        {item.url}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 text-xs text-gray-500 text-center">
                  释放 Alt/Option 键确认选择
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

// --- 子组件：URL 列表 ---
const UrlList = ({ urls, activeUrls, activePane, onSelect, onOpenLocal, onDelete }) => {
  if (urls.length === 0) return <div className="text-gray-400 text-xs p-4 text-center">无数据</div>;

  return (
    <div className="space-y-1">
      {urls.map((item) => {
        const isTop = activeUrls.top === item.url;
        const isBtm = activeUrls.bottom === item.url;
        // 如果当前激活的pane正是显示这个url，则高亮
        const isActive = (activePane === 'top' && isTop) || (activePane === 'bottom' && isBtm);

        return (
          <div 
            key={item.id}
            onClick={() => onSelect(item.url)}
            className={`
              group flex items-center gap-3 p-2 rounded cursor-pointer transition-all border border-transparent
              ${isActive ? 'bg-blue-50 border-blue-200 text-blue-700' : 'hover:bg-gray-100 text-gray-700'}
            `}
          >
            <div className="flex flex-col gap-1 w-1">
               {isTop && <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_5px_rgba(59,130,246,0.5)]"></div>}
               {isBtm && <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 shadow-[0_0_5px_rgba(99,102,241,0.5)]"></div>}
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="truncate text-sm font-medium text-gray-900 group-hover:text-gray-700">{item.title}</div>
              <div className="truncate text-[10px] text-gray-500">{item.url}</div>
            </div>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button 
                onClick={(e) => { e.stopPropagation(); onOpenLocal(item.url); }}
                className="p-1.5 hover:bg-blue-50 hover:text-blue-600 rounded transition-colors"
                title="用系统默认方式打开"
              >
                <ExternalLink size={12} />
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
                className="p-1.5 hover:bg-red-50 hover:text-red-600 rounded transition-colors"
                title="删除"
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// --- 子组件：历史记录 ---
const HistoryList = ({ history, onSelect }) => (
  <div className="space-y-1">
    {history.length === 0 ? (
      <div className="text-gray-400 text-xs p-4 text-center">暂无历史记录</div>
    ) : history.map((h, i) => (
      <div 
        key={i} 
        onClick={() => onSelect(h.url)}
        className="flex items-center gap-2 p-2 hover:bg-gray-100 rounded cursor-pointer text-gray-600 text-xs transition-colors"
      >
        <span className="text-[10px] font-mono text-gray-400">{h.time}</span>
        <span className="truncate flex-1">{h.url}</span>
        <span className={`text-[9px] px-1 rounded ${h.pane === 'top' ? 'bg-blue-100 text-blue-700' : 'bg-indigo-100 text-indigo-700'}`}>
          {h.pane === 'top' ? 'TOP' : 'BTM'}
        </span>
      </div>
    ))}
  </div>
);

// --- 子组件：添加表单 ---
const AddUrlForm = ({ onAdd }) => {
  const [val, setVal] = useState('');
  return (
    <form onSubmit={(e) => { onAdd(e, val); setVal(''); }} className="flex gap-2">
      <input
        className="flex-1 bg-white border border-gray-300 rounded px-2 py-1.5 text-xs text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        placeholder="输入网址或本地文件路径..."
        value={val}
        onChange={e => setVal(e.target.value)}
      />
      <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white p-1.5 rounded transition-colors shadow-sm">
        <Plus size={14} />
      </button>
    </form>
  );
};

export default App;
