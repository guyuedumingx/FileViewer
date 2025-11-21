/**
 * 添加 URL 表单组件
 * 提供输入框和添加按钮，用于添加新的 URL
 */

import React, { useState } from 'react';
import { Plus } from 'lucide-react';

/**
 * 添加 URL 表单组件
 * @param {Function} onAdd - 添加 URL 回调函数 (e, url) => void
 */
const AddUrlForm = ({ onAdd }) => {
  const [val, setVal] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (val.trim()) {
      onAdd(e, val);
      setVal(''); // 清空输入框
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        className="flex-1 bg-white border border-gray-300 rounded px-2 py-1.5 text-xs text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        placeholder="输入网址或本地文件路径..."
        value={val}
        onChange={e => setVal(e.target.value)}
      />
      <button 
        type="submit" 
        className="bg-blue-600 hover:bg-blue-700 text-white p-1.5 rounded transition-colors shadow-sm"
        title="添加 URL"
      >
        <Plus size={14} />
      </button>
    </form>
  );
};

export default AddUrlForm;

