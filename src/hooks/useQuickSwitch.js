/**
 * 快速切换 Hook
 * 管理 Alt/Option + 滚轮的快速切换功能
 */

import { useState, useCallback, useEffect } from 'react';

/**
 * 快速切换 Hook
 * @param {Array} urls - URL 列表
 * @param {Function} onSelect - URL 选择回调
 * @param {string} activePane - 当前激活的窗格
 * @returns {Object} { quickSwitchVisible, quickSwitchIndex, handleWheel }
 */
export function useQuickSwitch(urls, onSelect, activePane) {
  const [quickSwitchVisible, setQuickSwitchVisible] = useState(false);
  const [quickSwitchIndex, setQuickSwitchIndex] = useState(0);

  /**
   * 滚轮事件处理（Alt/Option + 滚轮）
   */
  const handleQuickSwitchWheel = useCallback((e) => {
    if (e.altKey || e.metaKey) {
      e.preventDefault();
      e.stopPropagation();
      
      if (!quickSwitchVisible && urls.length > 0) {
        // 显示快速切换界面
        setQuickSwitchVisible(true);
        setQuickSwitchIndex(0);
      } else if (quickSwitchVisible) {
        // 切换索引
        const delta = e.deltaY > 0 ? 1 : -1;
        setQuickSwitchIndex(prev => {
          const newIndex = prev + delta;
          return Math.max(0, Math.min(urls.length - 1, newIndex));
        });
      }
    }
  }, [quickSwitchVisible, urls.length]);

  /**
   * 键盘释放事件处理（释放 Alt/Option 键时确认选择）
   */
  const handleQuickSwitchKeyUp = useCallback((e) => {
    if (e.key === 'Alt' || e.key === 'Meta') {
      if (quickSwitchVisible && urls[quickSwitchIndex]) {
        // 延迟调用，避免循环依赖
        setTimeout(() => {
          const url = urls[quickSwitchIndex]?.url;
          if (url && onSelect) {
            onSelect(url);
          }
        }, 0);
      }
      setQuickSwitchVisible(false);
    }
  }, [quickSwitchVisible, quickSwitchIndex, urls, onSelect]);

  // 监听键盘释放事件
  useEffect(() => {
    if (quickSwitchVisible) {
      document.addEventListener('keyup', handleQuickSwitchKeyUp);
      return () => {
        document.removeEventListener('keyup', handleQuickSwitchKeyUp);
      };
    }
  }, [quickSwitchVisible, handleQuickSwitchKeyUp]);

  return {
    quickSwitchVisible,
    quickSwitchIndex,
    handleQuickSwitchWheel,
    setQuickSwitchVisible
  };
}

