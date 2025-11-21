import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  ChevronLeft, ChevronRight, Plus, Trash2, Menu, Globe, 
  ExternalLink, Maximize2, Minimize2, LayoutTemplate, 
  History, Settings, MoreVertical, RefreshCw, GripHorizontal
} from 'lucide-react';

/**
 * 模拟后端数据接口
 */
const fetchUrlsFromBackend = () => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve([
        { id: '1', url: "https://www.wikipedia.org", title: "Wikipedia" },
        { id: '2', url: "https://react.dev", title: "React Documentation" },
        { id: '3', url: "https://developer.mozilla.org", title: "MDN Web Docs" },
        { id: '4', url: "https://www.bing.com", title: "Bing Search" },
        { id: '5', url: "https://tailwindcss.com", title: "Tailwind CSS" },
        { id: '6', url: "https://example.com", title: "Example Domain" },
      ]);
    }, 800); // 模拟网络延迟
  });
};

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
  
  // --- 缓存/预加载控制 ---
  // 记录所有已经加载过的 URL，保证前5个默认加载，后续点击的也会加入
  const [loadedUrlSet, setLoadedUrlSet] = useState(new Set());

  // --- 初始化数据 ---
  useEffect(() => {
    fetchUrlsFromBackend().then(data => {
      setUrls(data);
      setIsLoading(false);
      
      if (data.length >= 2) {
        // 初始化视图
        setActiveUrls({ top: data[0].url, bottom: data[1].url });
        // 预加载前5个
        const initialLoad = new Set();
        data.slice(0, 5).forEach(item => initialLoad.add(item.url));
        setLoadedUrlSet(initialLoad);
      }
    });
  }, []);

  // --- 拖拽调整大小逻辑 ---
  const containerRef = useRef(null);
  const isDragging = useRef(false);

  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    isDragging.current = true;
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    // 添加遮罩防止 iframe 捕获鼠标事件
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'row-resize';
  }, []);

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
  }, []);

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
    if (!inputUrl) return;
    let formatted = inputUrl;
    if (!formatted.startsWith('http')) formatted = 'https://' + formatted;
    
    const newItem = { 
      id: Date.now().toString(), 
      url: formatted, 
      title: formatted.replace('https://', '').split('/')[0] 
    };
    
    setUrls(prev => [...prev, newItem]);
    handleUrlSelect(newItem.url);
  };

  // --- 渲染器 ---

  return (
    <div className="flex h-screen w-screen bg-gray-900 text-gray-100 font-sans overflow-hidden">
      
      {/* 左侧边栏 - 固定宽度，Flex布局防止遮挡 */}
      <div 
        className={`flex flex-col bg-gray-800 border-r border-gray-700 transition-all duration-300 ease-in-out
          ${isSidebarOpen ? 'w-72 opacity-100' : 'w-0 opacity-0 overflow-hidden'}
        `}
      >
        {/* 侧边栏头部 */}
        <div className="h-12 border-b border-gray-700 flex items-center justify-between px-4 bg-gray-900/50">
          <div className="font-bold flex items-center gap-2 text-blue-400">
            <LayoutTemplate size={18} />
            <span>资源管理器</span>
          </div>
          <div className="flex bg-gray-700 rounded p-0.5">
            <button 
              onClick={() => setSidebarTab('list')}
              className={`p-1 rounded ${sidebarTab === 'list' ? 'bg-gray-600 text-white' : 'text-gray-400 hover:text-white'}`}
              title="列表"
            >
              <Menu size={14} />
            </button>
            <button 
              onClick={() => setSidebarTab('history')}
              className={`p-1 rounded ${sidebarTab === 'history' ? 'bg-gray-600 text-white' : 'text-gray-400 hover:text-white'}`}
              title="历史记录"
            >
              <History size={14} />
            </button>
          </div>
        </div>

        {/* 侧边栏内容 */}
        <div className="flex-1 overflow-y-auto p-2">
          {isLoading ? (
            <div className="text-center text-gray-500 mt-10 animate-pulse">加载资源中...</div>
          ) : sidebarTab === 'list' ? (
            <UrlList 
              urls={urls} 
              activeUrls={activeUrls} 
              activePane={activePane}
              onSelect={handleUrlSelect}
              onDelete={(id) => setUrls(u => u.filter(x => x.id !== id))}
            />
          ) : (
            <HistoryList history={history} onSelect={handleUrlSelect} />
          )}
        </div>

        {/* 底部添加栏 */}
        <div className="p-3 border-t border-gray-700 bg-gray-900/50">
          <AddUrlForm onAdd={handleAddUrl} />
        </div>
      </div>

      {/* 主内容区域 */}
      <div className="flex-1 flex flex-col h-full relative min-w-0">
        
        {/* 顶部全局工具条 */}
        <div className="h-10 bg-gray-800 border-b border-gray-700 flex items-center px-2 gap-3 shrink-0 z-20">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-1.5 hover:bg-gray-700 rounded text-gray-300 transition-colors"
          >
            <Menu size={18} />
          </button>
          
          <div className="h-4 w-px bg-gray-600 mx-1" />
          
          <div className="text-xs text-gray-400 flex items-center gap-2">
             <span className={`px-2 py-0.5 rounded ${activePane === 'top' ? 'bg-blue-900/50 text-blue-300 border border-blue-800' : 'bg-gray-700'}`}>
               上方窗口
             </span>
             <span className={`px-2 py-0.5 rounded ${activePane === 'bottom' ? 'bg-blue-900/50 text-blue-300 border border-blue-800' : 'bg-gray-700'}`}>
               下方窗口
             </span>
             <span className="ml-2 opacity-50 hidden md:inline">点击窗口激活控制权</span>
          </div>
          
          <div className="flex-1" />
          <div className="text-[10px] text-gray-500 font-mono">
            Electron Mode Ready
          </div>
        </div>

        {/* 分屏容器 (Relative) */}
        <div ref={containerRef} className="flex-1 relative w-full overflow-hidden bg-gray-900">
          
          {/* 这里是核心魔法：Iframe Pool 
              我们不根据 top/bottom 渲染 iframe，而是渲染所有 loadedUrlSet 中的 iframe。
              然后通过 CSS 绝对定位把它们“贴”到对应的位置。
          */}
          {Array.from(loadedUrlSet).map(url => {
            // 计算该 URL 应该显示的位置
            const isTop = activeUrls.top === url;
            const isBottom = activeUrls.bottom === url;
            
            // 如果既不在上面也不在下面，就隐藏（但保持 DOM 存在，不刷新）
            const isHidden = !isTop && !isBottom;

            // 计算样式
            let style = {};
            if (isHidden) {
              style = { display: 'none' };
            } else if (isTop) {
              style = { top: 0, height: `${splitRatio}%`, display: 'block' };
            } else if (isBottom) {
              style = { top: `${splitRatio}%`, height: `${100 - splitRatio}%`, display: 'block' };
            }

            return (
              <div 
                key={url}
                className="absolute left-0 w-full bg-white transition-none"
                style={style}
              >
                {/* 遮罩：当不是激活窗口时，添加透明遮罩以便点击激活 */}
                <div 
                  className={`absolute inset-0 z-10 ${
                    (isTop && activePane === 'top') || (isBottom && activePane === 'bottom') 
                    ? 'pointer-events-none' // 激活时，鼠标事件穿透给 iframe
                    : 'cursor-pointer bg-black/5 hover:bg-black/0' // 未激活时，拦截点击
                  }`}
                  onMouseDown={() => setActivePane(isTop ? 'top' : 'bottom')}
                />
                
                {/* 简单的加载状态条 */}
                <div className="absolute top-0 left-0 right-0 h-0.5 bg-blue-500/20 z-20">
                   <div className="h-full w-1/3 bg-blue-500 animate-[shimmer_2s_infinite]"></div>
                </div>

                <iframe
                  src={url}
                  className="w-full h-full border-none"
                  sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
                  title={url}
                />
              </div>
            );
          })}

          {/* 分屏拖拽手柄 */}
          <div 
            className="absolute left-0 w-full z-30 flex items-center justify-center hover:bg-blue-500/20 transition-colors group cursor-row-resize"
            style={{ top: `calc(${splitRatio}% - 4px)`, height: '8px' }}
            onMouseDown={handleMouseDown}
          >
            <div className="h-px w-full bg-gray-700 group-hover:bg-blue-400 shadow-sm"></div>
            <div className="absolute bg-gray-800 border border-gray-600 rounded-full p-0.5 text-gray-400 group-hover:text-white group-hover:border-blue-400">
              <GripHorizontal size={12} />
            </div>
          </div>

          {/* 空状态提示 */}
          {!activeUrls.top && (
            <div 
              className="absolute w-full flex items-center justify-center text-gray-600"
              style={{ top: 0, height: `${splitRatio}%` }}
              onClick={() => setActivePane('top')}
            >
              <div className="flex flex-col items-center gap-2">
                <LayoutTemplate size={32} className="opacity-20"/>
                <p>点击左侧选择 URL 显示在上方</p>
              </div>
            </div>
          )}
          {!activeUrls.bottom && (
            <div 
              className="absolute w-full flex items-center justify-center text-gray-600"
              style={{ top: `${splitRatio}%`, height: `${100 - splitRatio}%` }}
              onClick={() => setActivePane('bottom')}
            >
               <div className="flex flex-col items-center gap-2">
                <LayoutTemplate size={32} className="opacity-20"/>
                <p>点击左侧选择 URL 显示在下方</p>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

// --- 子组件：URL 列表 ---
const UrlList = ({ urls, activeUrls, activePane, onSelect, onDelete }) => {
  if (urls.length === 0) return <div className="text-gray-500 text-xs p-4 text-center">无数据</div>;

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
              ${isActive ? 'bg-blue-900/30 border-blue-500/30 text-blue-200' : 'hover:bg-gray-700/50 text-gray-400'}
            `}
          >
            <div className="flex flex-col gap-1 w-1">
               {isTop && <div className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_5px_rgba(96,165,250,0.8)]"></div>}
               {isBtm && <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 shadow-[0_0_5px_rgba(129,140,248,0.8)]"></div>}
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="truncate text-sm font-medium text-gray-300 group-hover:text-white">{item.title}</div>
              <div className="truncate text-[10px] opacity-50">{item.url}</div>
            </div>
            <button 
              onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
              className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-900/50 hover:text-red-400 rounded"
            >
              <Trash2 size={12} />
            </button>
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
      <div className="text-gray-500 text-xs p-4 text-center">暂无历史记录</div>
    ) : history.map((h, i) => (
      <div 
        key={i} 
        onClick={() => onSelect(h.url)}
        className="flex items-center gap-2 p-2 hover:bg-gray-700/50 rounded cursor-pointer text-gray-400 text-xs"
      >
        <span className="text-[10px] font-mono opacity-50">{h.time}</span>
        <span className="truncate flex-1">{h.url}</span>
        <span className={`text-[9px] px-1 rounded ${h.pane === 'top' ? 'bg-blue-900 text-blue-300' : 'bg-indigo-900 text-indigo-300'}`}>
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
        className="flex-1 bg-gray-800 border border-gray-600 rounded px-2 py-1 text-xs text-white focus:border-blue-500 focus:outline-none"
        placeholder="输入网址..."
        value={val}
        onChange={e => setVal(e.target.value)}
      />
      <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-white p-1.5 rounded">
        <Plus size={14} />
      </button>
    </form>
  );
};

export default App;