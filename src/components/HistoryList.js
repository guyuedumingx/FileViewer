/**
 * 历史记录列表组件
 * 显示 URL 访问历史记录
 */

import React from 'react';

/**
 * 历史记录列表组件
 * @param {Array} history - 历史记录数组
 * @param {Function} onSelect - URL 选择回调
 */
const HistoryList = ({ history, onSelect }) => {
  if (history.length === 0) {
    return (
      <div className="text-gray-400 text-xs p-4 text-center">
        暂无历史记录
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {history.map((h, i) => (
        <div 
          key={i} 
          onClick={() => onSelect(h.url)}
          className="flex items-center gap-2 p-2 hover:bg-gray-100 rounded cursor-pointer text-gray-600 text-xs transition-colors"
        >
          {/* 时间戳 */}
          <span className="text-[10px] font-mono text-gray-400">
            {h.time}
          </span>
          
          {/* URL */}
          <span className="truncate flex-1">
            {h.url}
          </span>
          
          {/* 窗格标签 */}
          <span className={`text-[9px] px-1 rounded ${
            h.pane === 'top' 
              ? 'bg-blue-100 text-blue-700' 
              : 'bg-indigo-100 text-indigo-700'
          }`}>
            {h.pane === 'top' ? 'TOP' : 'BTM'}
          </span>
        </div>
      ))}
    </div>
  );
};

export default HistoryList;

