/**
 * 分屏拖拽 Hook
 * 管理上下窗口的分割比例和拖拽调整逻辑
 */

import { useState, useRef, useCallback } from 'react';

/**
 * 分屏拖拽 Hook
 * @param {number} initialRatio - 初始分割比例（0-100）
 * @returns {Object} { splitRatio, handleMouseDown, containerRef }
 */
export function useSplitPane(initialRatio = 50) {
  const [splitRatio, setSplitRatio] = useState(initialRatio);
  const containerRef = useRef(null);
  const isDragging = useRef(false);

  /**
   * 鼠标移动处理函数
   */
  const handleMouseMove = useCallback((e) => {
    if (!isDragging.current || !containerRef.current) return;
    
    const rect = containerRef.current.getBoundingClientRect();
    const offsetY = e.clientY - rect.top;
    let newRatio = (offsetY / rect.height) * 100;
    
    // 限制最小最大高度 (10% - 90%)
    newRatio = Math.max(10, Math.min(90, newRatio));
    setSplitRatio(newRatio);
  }, []);

  /**
   * 鼠标释放处理函数
   */
  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
    document.body.style.userSelect = '';
    document.body.style.cursor = '';
  }, [handleMouseMove]);

  /**
   * 鼠标按下处理函数（开始拖拽）
   */
  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    isDragging.current = true;
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    
    // 添加遮罩防止 iframe 捕获鼠标事件
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'row-resize';
  }, [handleMouseMove, handleMouseUp]);

  return {
    splitRatio,
    setSplitRatio,
    handleMouseDown,
    containerRef
  };
}

