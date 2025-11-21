/**
 * 预览窗口组件
 * 管理预览内容的显示、分屏、拖拽等功能
 */

import React, { useCallback, useState, useRef } from 'react';
import { LayoutTemplate, GripHorizontal, AlertCircle, ExternalLink } from 'lucide-react';
import FilePreview from './FilePreview';
import ExcelPreview from './ExcelPreview';
import ArchivePreview from './ArchivePreview';
import { getFileType } from '../utils/fileType';
import { getServerUrl } from '../utils/urlUtils';

/**
 * 预览窗口组件
 * @param {Object} props - 组件属性
 */
const PreviewPane = ({
  activeUrls,
  activePane,
  setActivePane,
  splitRatio,
  handleMouseDown,
  containerRef,
  isSingleWindow,
  loadedUrlSet,
  onDoubleClick,
  onWheel
}) => {
  // 加载状态管理：记录每个 URL 的加载状态
  const [loadingStates, setLoadingStates] = useState(new Map());
  // 错误状态管理：记录每个 URL 的错误信息
  const [errorStates, setErrorStates] = useState(new Map());

  /**
   * 设置 URL 的加载状态
   * 使用函数式更新避免依赖问题
   */
  const setUrlLoading = useCallback((url, isLoading) => {
    setLoadingStates(prev => {
      const newMap = new Map(prev);
      if (isLoading) {
        newMap.set(url, true);
      } else {
        newMap.delete(url);
      }
      return newMap;
    });
  }, []);

  /**
   * 设置 URL 的错误状态
   * 使用函数式更新避免依赖问题
   */
  const setUrlError = useCallback((url, error) => {
    setErrorStates(prev => {
      const newMap = new Map(prev);
      if (error) {
        newMap.set(url, error);
      } else {
        newMap.delete(url);
      }
      return newMap;
    });
    // 清除加载状态（使用函数式更新）
    setLoadingStates(prev => {
      const newMap = new Map(prev);
      newMap.delete(url);
      return newMap;
    });
  }, []);

  return (
    <div 
      ref={containerRef} 
      className="flex-1 relative w-full overflow-hidden bg-white"
      onDoubleClick={onDoubleClick}
      onWheel={onWheel}
    >
      {/* 内容池：渲染所有已加载的 URL */}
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

        const serverUrl = getServerUrl(url);
        const fileType = getFileType(url);
        const isActive = (isTop && activePane === 'top') || (isBottom && activePane === 'bottom');

        return (
          <PreviewContentWrapper
            key={url}
            url={url}
            serverUrl={serverUrl}
            fileType={fileType}
            style={style}
            isActive={isActive}
            isSingleWindow={isSingleWindow}
            setActivePane={setActivePane}
            isTop={isTop}
            loadingStates={loadingStates}
            errorStates={errorStates}
            setUrlLoading={setUrlLoading}
            setUrlError={setUrlError}
          />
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

      {/* 空状态提示 - 上方窗口 */}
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
      
      {/* 空状态提示 - 下方窗口 */}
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
    </div>
  );
};

/**
 * 预览内容包装组件
 * 使用 useMemo 和 useRef 避免无限循环
 */
const PreviewContentWrapper = React.memo(({
  url,
  serverUrl,
  fileType,
  style,
  isActive,
  isSingleWindow,
  setActivePane,
  isTop,
  loadingStates,
  errorStates,
  setUrlLoading,
  setUrlError
}) => {
  // 使用 useRef 存储回调函数，避免依赖问题
  const callbacksRef = useRef({
    onLoadStart: () => setUrlLoading(url, true),
    onLoadEnd: () => setUrlLoading(url, false),
    onError: (error) => setUrlError(url, error || '加载失败')
  });

  // 更新回调函数引用（只在 url 变化时）
  React.useEffect(() => {
    callbacksRef.current = {
      onLoadStart: () => setUrlLoading(url, true),
      onLoadEnd: () => setUrlLoading(url, false),
      onError: (error) => setUrlError(url, error || '加载失败')
    };
  }, [url, setUrlLoading, setUrlError]);

  // 创建稳定的回调函数
  const handleLoadStart = useCallback(() => {
    callbacksRef.current.onLoadStart();
  }, []);

  const handleLoadEnd = useCallback(() => {
    callbacksRef.current.onLoadEnd();
  }, []);

  const handleError = useCallback((error) => {
    callbacksRef.current.onError(error);
  }, []);

  const isLoading = loadingStates.get(url);
  const error = errorStates.get(url);

  return (
    <div 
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
      
      {/* 加载状态条 - 只在加载时显示 */}
      {isLoading && (
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-blue-100 z-20">
          <div className="h-full w-1/3 bg-blue-500 animate-[shimmer_2s_infinite]"></div>
        </div>
      )}

      {/* 错误提示 - CSP 或其他错误 */}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50 z-30">
          <div className="text-center p-6 max-w-md">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">无法加载内容</h3>
            <p className="text-sm text-gray-600 mb-4">
              {error}
            </p>
            {url.startsWith('http://') || url.startsWith('https://') ? (
              <button
                onClick={() => {
                  if (window.require) {
                    const { shell } = window.require('electron');
                    shell.openExternal(url);
                  } else {
                    window.open(url, '_blank');
                  }
                }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <ExternalLink size={16} />
                在新窗口中打开
              </button>
            ) : null}
          </div>
        </div>
      )}

      {/* 根据文件类型选择预览方式 */}
      {!error && (
        <>
          {fileType === 'image' || fileType === 'pdf' ? (
            <FilePreview 
              url={url} 
              serverUrl={serverUrl}
              onLoadStart={handleLoadStart}
              onLoadEnd={handleLoadEnd}
              onError={handleError}
            />
          ) : fileType === 'excel' ? (
            <ExcelPreview 
              serverUrl={serverUrl}
              onLoadStart={handleLoadStart}
              onLoadEnd={handleLoadEnd}
              onError={handleError}
            />
          ) : fileType === 'archive' ? (
            <ArchivePreview 
              url={url} 
              serverUrl={serverUrl}
              onLoadStart={handleLoadStart}
              onLoadEnd={handleLoadEnd}
              onError={handleError}
            />
          ) : (
            <WebViewContent
              url={url}
              serverUrl={serverUrl}
              onLoadStart={handleLoadStart}
              onLoadEnd={handleLoadEnd}
              onError={handleError}
            />
          )}
        </>
      )}
    </div>
  );
});

/**
 * WebView 内容组件
 * 处理网页加载，包括 CSP 错误检测
 */
const WebViewContent = React.memo(({ url, serverUrl, onLoadStart, onLoadEnd, onError }) => {
  const iframeRef = useRef(null);
  const loadTimeoutRef = useRef(null);
  const callbacksRef = useRef({ onLoadStart, onLoadEnd, onError });

  // 更新回调函数引用
  React.useEffect(() => {
    callbacksRef.current = { onLoadStart, onLoadEnd, onError };
  }, [onLoadStart, onLoadEnd, onError]);

  React.useEffect(() => {
    if (callbacksRef.current.onLoadStart) {
      callbacksRef.current.onLoadStart();
    }

    // 设置超时检测
    const timeout = setTimeout(() => {
      // 检查 iframe 是否成功加载
      try {
        const iframe = iframeRef.current;
        if (iframe && iframe.contentWindow) {
          // 尝试访问 iframe 内容，如果失败可能是 CSP 限制
          try {
            // 尝试访问 location，如果失败说明有 CSP 限制
            const href = iframe.contentWindow.location.href;
            // 如果能访问，检查是否是空白页（可能被 CSP 阻止）
            if (!href || href === 'about:blank') {
              if (callbacksRef.current.onError) {
                callbacksRef.current.onError('此网站不允许在 iframe 中加载（CSP 安全策略限制）');
              }
              if (callbacksRef.current.onLoadEnd) {
                callbacksRef.current.onLoadEnd();
              }
              return;
            }
          } catch (e) {
            // 跨域或 CSP 限制
            if (callbacksRef.current.onError) {
              callbacksRef.current.onError('此网站不允许在 iframe 中加载（CSP 安全策略限制）');
            }
            if (callbacksRef.current.onLoadEnd) {
              callbacksRef.current.onLoadEnd();
            }
            return;
          }
        }
      } catch (e) {
        // 无法访问 iframe 内容
        console.warn('无法检测 iframe 加载状态:', e);
      }
    }, 3000);

    loadTimeoutRef.current = timeout;

    return () => {
      if (loadTimeoutRef.current) {
        clearTimeout(loadTimeoutRef.current);
        loadTimeoutRef.current = null;
      }
    };
  }, [serverUrl]); // 只在 serverUrl 变化时重新执行

  const handleLoad = useCallback(() => {
    if (loadTimeoutRef.current) {
      clearTimeout(loadTimeoutRef.current);
      loadTimeoutRef.current = null;
    }
    if (callbacksRef.current.onLoadEnd) {
      callbacksRef.current.onLoadEnd();
    }
  }, []);

  const handleError = useCallback(() => {
    if (loadTimeoutRef.current) {
      clearTimeout(loadTimeoutRef.current);
      loadTimeoutRef.current = null;
    }
    if (callbacksRef.current.onError) {
      callbacksRef.current.onError('网页加载失败，可能是网络问题或 CSP 安全策略限制');
    }
    if (callbacksRef.current.onLoadEnd) {
      callbacksRef.current.onLoadEnd();
    }
  }, []);

  return (
    <iframe
      ref={iframeRef}
      src={serverUrl}
      className="w-full h-full border-none"
      style={{ display: 'block' }}
      sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-downloads allow-top-navigation"
      title={url}
      onLoad={handleLoad}
      onError={handleError}
    />
  );
});

export default PreviewPane;
