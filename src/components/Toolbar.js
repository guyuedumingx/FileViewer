/**
 * 顶部工具栏组件
 * 显示侧边栏切换、窗口状态、连接状态等信息
 */

import React from 'react';
import { Menu, Pin, PinOff } from 'lucide-react';

/**
 * 顶部工具栏组件
 * @param {Function} onToggleSidebar - 切换侧边栏回调
 * @param {string} activePane - 当前激活的窗格
 * @param {Function} setActivePane - 设置激活窗格回调
 * @param {boolean} isSingleWindow - 是否单窗口模式
 * @param {boolean} isConnected - WebSocket 是否连接
 * @param {boolean} isAlwaysOnTop - 是否置顶
 * @param {Function} onToggleAlwaysOnTop - 切换置顶状态回调
 */
const Toolbar = ({
  onToggleSidebar,
  activePane,
  setActivePane,
  isSingleWindow,
  isConnected,
  isAlwaysOnTop,
  onToggleAlwaysOnTop
}) => {
  return (
    <div className="h-10 bg-white border-b border-gray-200 flex items-center px-2 gap-3 shrink-0 z-20">
      {/* 侧边栏切换按钮 */}
      <button 
        onClick={onToggleSidebar}
        className="p-1.5 hover:bg-gray-100 rounded text-gray-700 transition-colors"
        title="切换侧边栏"
      >
        <Menu size={18} />
      </button>
      
      <div className="h-4 w-px bg-gray-300 mx-1" />
      
      {/* 窗口状态指示 */}
      <div className="text-xs text-gray-600 flex items-center gap-2">
        <span 
          className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
            activePane === 'top' 
              ? 'bg-blue-50 text-blue-600 border border-blue-200' 
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
          onClick={() => setActivePane('top')}
        >
          上方窗口
        </span>
        <span 
          className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
            activePane === 'bottom' 
              ? 'bg-blue-50 text-blue-600 border border-blue-200' 
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
          onClick={() => setActivePane('bottom')}
        >
          下方窗口
        </span>
        <span className="ml-2 opacity-60 hidden md:inline">
          点击窗口激活控制权
        </span>
      </div>
      
      <div className="flex-1" />
      
      {/* 置顶按钮 */}
      <button
        onClick={onToggleAlwaysOnTop}
        className={`p-1.5 rounded transition-colors ${
          isAlwaysOnTop
            ? 'bg-blue-100 text-blue-600 hover:bg-blue-200'
            : 'hover:bg-gray-100 text-gray-700'
        }`}
        title={isAlwaysOnTop ? '取消置顶' : '窗口置顶'}
      >
        {isAlwaysOnTop ? <Pin size={16} className="fill-current" /> : <PinOff size={16} />}
      </button>
      
      <div className="h-4 w-px bg-gray-300 mx-1" />
      
      {/* 窗口模式指示 */}
      <div className="text-xs text-gray-500">
        {isSingleWindow ? '单窗口模式' : '双窗口模式'} | 双击切换
      </div>
      
      {/* WebSocket 连接状态 */}
      <div className="text-[10px] text-gray-400 font-mono ml-2">
        {isConnected ? 'WebSocket Connected' : 'Connecting...'}
      </div>
    </div>
  );
};

export default Toolbar;

