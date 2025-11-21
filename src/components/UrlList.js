/**
 * URL 列表组件
 * 显示 URL 列表，支持选择、删除和本地打开
 */

import React from 'react';
import { Trash2, ExternalLink } from 'lucide-react';

/**
 * URL 列表组件
 * @param {Array} urls - URL 列表
 * @param {Object} activeUrls - 当前激活的 URL { top, bottom }
 * @param {string} activePane - 当前激活的窗格 'top' | 'bottom'
 * @param {Function} onSelect - URL 选择回调
 * @param {Function} onOpenLocal - 本地打开回调
 * @param {Function} onDelete - 删除回调
 */
const UrlList = ({ urls, activeUrls, activePane, onSelect, onOpenLocal, onDelete }) => {
  if (urls.length === 0) {
    return (
      <div className="text-gray-400 text-xs p-4 text-center">
        无数据
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {urls.map((item) => {
        const isTop = activeUrls.top === item.url;
        const isBtm = activeUrls.bottom === item.url;
        // 如果当前激活的 pane 正是显示这个 url，则高亮
        const isActive = (activePane === 'top' && isTop) || (activePane === 'bottom' && isBtm);

        return (
          <div 
            key={item.id}
            onClick={() => onSelect(item.url)}
            className={`
              group flex items-center gap-3 p-2 rounded cursor-pointer transition-all border border-transparent
              ${isActive 
                ? 'bg-blue-50 border-blue-200 text-blue-700' 
                : 'hover:bg-gray-100 text-gray-700'
              }
            `}
          >
            {/* 窗口指示器 */}
            <div className="flex flex-col gap-1 w-1">
              {isTop && (
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_5px_rgba(59,130,246,0.5)]"></div>
              )}
              {isBtm && (
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 shadow-[0_0_5px_rgba(99,102,241,0.5)]"></div>
              )}
            </div>
            
            {/* URL 信息 */}
            <div className="flex-1 overflow-hidden">
              <div className="truncate text-sm font-medium text-gray-900 group-hover:text-gray-700">
                {item.title}
              </div>
              <div className="truncate text-[10px] text-gray-500">
                {item.url}
              </div>
            </div>
            
            {/* 操作按钮 */}
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button 
                onClick={(e) => { 
                  e.stopPropagation(); 
                  onOpenLocal(item.url); 
                }}
                className="p-1.5 hover:bg-blue-50 hover:text-blue-600 rounded transition-colors"
                title="用系统默认方式打开"
              >
                <ExternalLink size={12} />
              </button>
              <button 
                onClick={(e) => { 
                  e.stopPropagation(); 
                  onDelete(item.id); 
                }}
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

export default UrlList;

