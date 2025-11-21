/**
 * 快速切换组件
 * 通过 Alt/Option + 滚轮快速切换 URL
 */

import React from 'react';

/**
 * 快速切换组件
 * @param {boolean} visible - 是否显示
 * @param {Array} urls - URL 列表
 * @param {number} currentIndex - 当前选中的索引
 * @param {Function} onSelect - 选择回调
 */
const QuickSwitch = ({ visible, urls, currentIndex, onSelect }) => {
  if (!visible || urls.length === 0) {
    return null;
  }

  return (
    <div className="absolute inset-0 flex items-center justify-center z-50 pointer-events-none">
      <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-200/50 p-6 min-w-[400px] max-w-[600px] pointer-events-auto">
        {/* 标题 */}
        <div className="text-sm font-semibold text-gray-700 mb-4 flex items-center justify-between">
          <span>快捷切换 (Alt/Option + 滚轮)</span>
          <span className="text-xs text-gray-500 font-normal">
            {currentIndex + 1} / {urls.length}
          </span>
        </div>
        
        {/* URL 列表 */}
        <div className="max-h-[400px] overflow-y-auto space-y-1">
          {urls.map((item, index) => (
            <div
              key={item.id}
              className={`p-3 rounded-lg cursor-pointer transition-all ${
                index === currentIndex
                  ? 'bg-blue-500 text-white shadow-lg scale-105'
                  : 'bg-gray-50 hover:bg-gray-100 text-gray-700'
              }`}
              onClick={() => {
                onSelect(item.url);
              }}
            >
              <div className="font-medium text-sm">{item.title}</div>
              <div className={`text-xs mt-1 ${
                index === currentIndex ? 'text-blue-100' : 'text-gray-500'
              }`}>
                {item.url}
              </div>
            </div>
          ))}
        </div>
        
        {/* 提示信息 */}
        <div className="mt-4 text-xs text-gray-500 text-center">
          释放 Alt/Option 键确认选择
        </div>
      </div>
    </div>
  );
};

export default QuickSwitch;

