/**
 * 侧边栏组件
 * 包含资源管理器、URL 列表、历史记录和添加 URL 表单
 */

import React from 'react';
import { Menu, LayoutTemplate, History } from 'lucide-react';
import UrlList from './UrlList';
import HistoryList from './HistoryList';
import AddUrlForm from './AddUrlForm';

/**
 * 侧边栏组件
 * @param {boolean} isOpen - 是否打开
 * @param {string} sidebarTab - 当前标签页 'list' | 'history'
 * @param {Function} setSidebarTab - 设置标签页回调
 * @param {boolean} isLoading - 是否加载中
 * @param {Array} urls - URL 列表
 * @param {Object} activeUrls - 激活的 URL
 * @param {string} activePane - 激活的窗格
 * @param {Function} onUrlSelect - URL 选择回调
 * @param {Function} onOpenLocal - 本地打开回调
 * @param {Function} onDelete - 删除回调
 * @param {Array} history - 历史记录
 * @param {Function} onAddUrl - 添加 URL 回调
 */
const Sidebar = ({
  isOpen,
  sidebarTab,
  setSidebarTab,
  isLoading,
  urls,
  activeUrls,
  activePane,
  onUrlSelect,
  onOpenLocal,
  onDelete,
  history,
  onAddUrl
}) => {
  /**
   * 处理拖拽进入事件
   */
  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  /**
   * 处理拖拽悬停事件
   */
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
  };

  /**
   * 处理拖拽离开事件
   */
  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  /**
   * 处理拖拽放下事件
   */
  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();

    // 处理文件拖拽
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      files.forEach(file => {
        // 检查文件类型
        const fileName = file.name.toLowerCase();
        const isSupported = 
          fileName.endsWith('.pdf') ||
          fileName.endsWith('.jpg') || fileName.endsWith('.jpeg') ||
          fileName.endsWith('.png') || fileName.endsWith('.gif') ||
          fileName.endsWith('.bmp') || fileName.endsWith('.webp') ||
          fileName.endsWith('.xlsx') || fileName.endsWith('.xls') ||
          fileName.endsWith('.xlsm') || fileName.endsWith('.xlsb');

        if (isSupported) {
          // 使用文件路径
          const filePath = file.path;
          if (filePath) {
            // 模拟表单提交事件
            const fakeEvent = { preventDefault: () => {} };
            onAddUrl(fakeEvent, filePath);
          }
        }
      });
      return;
    }

    // 处理 URL 拖拽
    const url = e.dataTransfer.getData('text/plain');
    if (url && (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('file://'))) {
      let filePath = url;
      // 处理 file:// URL
      if (url.startsWith('file://')) {
        filePath = url.replace(/^file:\/\//, '');
        // 解码 URL 编码
        try {
          filePath = decodeURIComponent(filePath);
        } catch (e) {
          console.warn('URL 解码失败:', e);
        }
      }
      
      const fakeEvent = { preventDefault: () => {} };
      onAddUrl(fakeEvent, filePath);
    }
  };

  return (
    <div 
      className={`flex flex-col bg-gray-50 border-r border-gray-200 transition-all duration-300 ease-in-out
        ${isOpen ? 'w-72 opacity-100' : 'w-0 opacity-0 overflow-hidden'}
      `}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* 侧边栏头部 */}
      <div className="h-12 border-b border-gray-200 flex items-center justify-between px-4 bg-white">
        <div className="font-bold flex items-center gap-2 text-blue-600">
          <LayoutTemplate size={18} />
          <span>资源管理器</span>
        </div>
        
        {/* 标签切换按钮 */}
        <div className="flex bg-gray-100 rounded p-0.5">
          <button 
            onClick={() => setSidebarTab('list')}
            className={`p-1 rounded ${
              sidebarTab === 'list' 
                ? 'bg-white text-gray-900 shadow-sm' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
            title="列表"
          >
            <Menu size={14} />
          </button>
          <button 
            onClick={() => setSidebarTab('history')}
            className={`p-1 rounded ${
              sidebarTab === 'history' 
                ? 'bg-white text-gray-900 shadow-sm' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
            title="历史记录"
          >
            <History size={14} />
          </button>
        </div>
      </div>

      {/* 侧边栏内容 */}
      <div className="flex-1 overflow-y-auto p-2">
        {isLoading ? (
          <div className="text-center text-gray-400 mt-10 animate-pulse">
            加载资源中...
          </div>
        ) : sidebarTab === 'list' ? (
          <UrlList 
            urls={urls} 
            activeUrls={activeUrls} 
            activePane={activePane}
            onSelect={onUrlSelect}
            onOpenLocal={onOpenLocal}
            onDelete={onDelete}
          />
        ) : (
          <HistoryList 
            history={history} 
            onSelect={onUrlSelect} 
          />
        )}
      </div>

      {/* 底部添加栏 */}
      <div className="p-3 border-t border-gray-200 bg-white">
        <AddUrlForm onAdd={onAddUrl} />
      </div>
    </div>
  );
};

export default Sidebar;

