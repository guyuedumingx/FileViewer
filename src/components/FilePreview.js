import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { isImageFile, isPdfFile } from '../utils/fileType';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';

// 设置 PDF.js worker - 使用本地文件
// 从 public 目录加载 worker 文件（在 Create React App 中，public 目录的文件可以通过根路径访问）
const publicUrl = process.env.PUBLIC_URL || '';
pdfjs.GlobalWorkerOptions.workerSrc = `${publicUrl}/pdf.worker.min.js`;

// 预设缩放比例（组件外部常量）
const SCALE_PRESETS = [0.5, 0.75, 1.0, 1.5, 2.0, 3.0];

const FilePreview = ({ url, serverUrl, onLoadStart, onLoadEnd, onError }) => {
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1.0);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [isImage, setIsImage] = useState(false);
  const [isPdf, setIsPdf] = useState(false);
  const [isToolbarVisible, setIsToolbarVisible] = useState(true);
  const [rotation, setRotation] = useState(0); // 图片旋转角度
  const [presetScale, setPresetScale] = useState(1.0); // 预设缩放比例

  // 检测文件类型
  useEffect(() => {
    setIsImage(isImageFile(url));
    setIsPdf(isPdfFile(url));
    
    // 通知开始加载（只在 URL 变化时调用，不依赖回调函数）
    if (onLoadStart) onLoadStart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  // 同步 pageInput 和 pageNumber
  useEffect(() => {
    setPageInput(pageNumber.toString());
  }, [pageNumber]);

  // 缩放处理 - Ctrl/Cmd + 滚轮缩放，普通滚轮滚动
  // 使用 useEffect 手动添加事件监听器，设置 passive: false 以允许 preventDefault
  // 使用捕获阶段确保事件在 PDF 内容之前被捕获
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e) => {
      // 只在 Ctrl/Cmd + 滚轮时处理缩放并阻止默认行为
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        const delta = e.deltaY > 0 ? -0.1 : 0.1;
        setScale(prev => {
          const newScale = Math.max(0.5, Math.min(5, prev + delta));
          // 如果接近预设值，更新预设值
          const closestPreset = SCALE_PRESETS.find(p => Math.abs(p - newScale) < 0.05);
          if (closestPreset) {
            setPresetScale(closestPreset);
          }
          return newScale;
        });
        return false; // 阻止事件继续传播
      }
      // 普通滚轮：不阻止默认行为，让浏览器自然滚动
    };

    // 添加事件监听器，使用捕获阶段确保事件被捕获
    // 设置 passive: false 以允许在需要时 preventDefault
    container.addEventListener('wheel', handleWheel, { passive: false, capture: true });

    return () => {
      container.removeEventListener('wheel', handleWheel, { capture: true });
    };
  }, []);

  // 图片旋转
  const rotateLeft = () => {
    setRotation(prev => (prev - 90) % 360);
  };

  const rotateRight = () => {
    setRotation(prev => (prev + 90) % 360);
  };

  // 预设缩放
  const handlePresetScale = (preset) => {
    setPresetScale(preset);
    setScale(preset);
  };

  // PDF 预设缩放（与图片预览保持一致）
  const handlePdfPresetScale = (preset) => {
    setPresetScale(preset);
    setScale(preset);
  };

  // 鼠标拖拽
  const handleMouseDown = useCallback((e) => {
    if (e.button === 0) { // 左键
      setIsDragging(true);
      setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
    }
  }, [position]);

  const handleMouseMove = useCallback((e) => {
    if (isDragging) {
      setPosition({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  }, [isDragging, dragStart]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  // PDF 加载完成
  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
    setPageNumber(1);
    setPageInput('1');
    if (onLoadEnd) onLoadEnd();
  };

  // PDF 加载失败
  const onDocumentLoadError = (error) => {
    console.error('PDF 加载失败:', error);
    if (onError) {
      onError('PDF 文件加载失败，请检查文件是否损坏或路径是否正确');
    }
    if (onLoadEnd) onLoadEnd();
  };

  // PDF 翻页
  const goToPrevPage = () => {
    const newPage = Math.max(1, pageNumber - 1);
    setPageNumber(newPage);
    setPageInput(newPage.toString());
  };

  const goToNextPage = () => {
    const newPage = Math.min(numPages, pageNumber + 1);
    setPageNumber(newPage);
    setPageInput(newPage.toString());
  };

  const handlePageInputChange = (e) => {
    setPageInput(e.target.value);
  };

  const handlePageInputBlur = () => {
    const page = parseInt(pageInput, 10);
    if (!isNaN(page) && page >= 1 && page <= numPages) {
      setPageNumber(page);
      setPageInput(page.toString());
    } else {
      setPageInput(pageNumber.toString());
    }
  };

  const handlePageInputKeyDown = (e) => {
    if (e.key === 'Enter') {
      handlePageInputBlur();
    }
  };

  if (!isImage && !isPdf) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full overflow-auto bg-gray-100"
      style={{ cursor: isDragging ? 'grabbing' : 'default' }}
    >
      {isImage && (
        <>
          <div
            className="flex items-center justify-center min-h-full p-4"
            onMouseDown={handleMouseDown}
            style={{
              transform: `translate(${position.x}px, ${position.y}px) scale(${scale}) rotate(${rotation}deg)`,
              transformOrigin: 'center center',
              transition: isDragging ? 'none' : 'transform 0.1s',
              cursor: isDragging ? 'grabbing' : 'grab',
            }}
          >
            <img
              src={serverUrl}
              alt="Preview"
              className="max-w-none shadow-lg"
              style={{
                userSelect: 'none',
                pointerEvents: 'none',
              }}
              draggable={false}
              onLoad={() => {
                if (onLoadEnd) onLoadEnd();
              }}
              onError={(e) => {
                if (onError) {
                  onError('图片加载失败，请检查文件路径是否正确');
                }
                if (onLoadEnd) onLoadEnd();
              }}
            />
          </div>
          
          {/* 图片工具栏 */}
          {isToolbarVisible && (
            <div className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/95 backdrop-blur-sm px-1.5 py-2 rounded-lg shadow-lg flex flex-col items-center gap-1.5 z-50 border border-gray-200/50">
              <button
                onClick={rotateLeft}
                className="w-7 h-7 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded flex items-center justify-center text-sm transition-colors"
                title="左旋转90°"
              >
                ↶
              </button>
              <button
                onClick={rotateRight}
                className="w-7 h-7 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded flex items-center justify-center text-sm transition-colors"
                title="右旋转90°"
              >
                ↷
              </button>
              <div className="h-px w-6 bg-gray-300 my-0.5"></div>
              {SCALE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  onClick={() => handlePresetScale(preset)}
                  className={`w-7 h-7 text-[10px] rounded flex items-center justify-center transition-colors ${
                    presetScale === preset
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                  }`}
                  title={`${preset * 100}%`}
                >
                  {preset === 1.0 ? '100%' : `${preset * 100}%`}
                </button>
              ))}
              <div className="h-px w-6 bg-gray-300 my-0.5"></div>
              <button
                onClick={() => setIsToolbarVisible(false)}
                className="w-7 h-7 bg-gray-400 hover:bg-gray-500 text-white rounded flex items-center justify-center text-xs transition-colors"
                title="隐藏工具栏"
              >
                ✕
              </button>
            </div>
          )}
          {!isToolbarVisible && (
            <button
              onClick={() => setIsToolbarVisible(true)}
              className="absolute right-4 top-4 bg-white/90 hover:bg-white px-2 py-1.5 rounded-lg shadow-lg z-50 border border-gray-200/50 text-xs text-gray-600 font-medium transition-all"
              title="显示工具栏"
            >
              显示
            </button>
          )}
        </>
      )}

      {isPdf && (
        <div className="flex flex-col items-center p-4">
          <Document
            file={serverUrl}
            onLoadSuccess={onDocumentLoadSuccess}
            onLoadError={onDocumentLoadError}
            loading={
              <div className="flex items-center justify-center h-screen">
                <div className="text-gray-500">加载 PDF...</div>
              </div>
            }
            error={
              <div className="flex items-center justify-center h-screen">
                <div className="text-red-500">PDF 加载失败</div>
              </div>
            }
          >
            <div
              className="mb-4"
              onMouseDown={handleMouseDown}
              style={{
                transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                transformOrigin: 'center top',
                transition: isDragging ? 'none' : 'transform 0.1s',
                cursor: isDragging ? 'grabbing' : 'grab',
              }}
            >
              <Page
                pageNumber={pageNumber}
                scale={scale}
                renderTextLayer={true}
                renderAnnotationLayer={true}
              />
            </div>
          </Document>

          {numPages && isToolbarVisible && (
            <div className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/95 backdrop-blur-sm px-1.5 py-2 rounded-lg shadow-lg flex flex-col items-center gap-1.5 z-50 border border-gray-200/50">
              <button
                onClick={goToPrevPage}
                disabled={pageNumber <= 1}
                className="w-7 h-7 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded disabled:bg-gray-300 disabled:cursor-not-allowed disabled:text-gray-400 flex items-center justify-center text-xs transition-colors"
                title="上一页"
              >
                ↑
              </button>
              <div className="flex flex-col items-center gap-0.5">
                <input
                  type="text"
                  value={pageInput}
                  onChange={handlePageInputChange}
                  onBlur={handlePageInputBlur}
                  onKeyDown={handlePageInputKeyDown}
                  className="w-10 h-6 text-center text-xs border border-gray-300 rounded focus:outline-none focus:border-blue-500 bg-white"
                />
                <span className="text-[10px] text-gray-500">
                  /{numPages}
                </span>
              </div>
              <button
                onClick={goToNextPage}
                disabled={pageNumber >= numPages}
                className="w-7 h-7 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded disabled:bg-gray-300 disabled:cursor-not-allowed disabled:text-gray-400 flex items-center justify-center text-xs transition-colors"
                title="下一页"
              >
                ↓
              </button>
              <div className="h-px w-6 bg-gray-300 my-0.5"></div>
              {/* 缩放比例按钮 */}
              {SCALE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  onClick={() => handlePdfPresetScale(preset)}
                  className={`w-7 h-7 text-[10px] rounded flex items-center justify-center transition-colors ${
                    presetScale === preset
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                  }`}
                  title={`${preset * 100}%`}
                >
                  {preset === 1.0 ? '100%' : `${preset * 100}%`}
                </button>
              ))}
              <div className="h-px w-6 bg-gray-300 my-0.5"></div>
              <button
                onClick={() => setIsToolbarVisible(false)}
                className="w-7 h-7 bg-gray-400 hover:bg-gray-500 text-white rounded flex items-center justify-center text-xs transition-colors"
                title="隐藏工具栏"
              >
                ✕
              </button>
            </div>
          )}
          {numPages && !isToolbarVisible && (
            <button
              onClick={() => setIsToolbarVisible(true)}
              className="absolute right-4 top-4 bg-white/90 hover:bg-white px-2 py-1.5 rounded-lg shadow-lg z-50 border border-gray-200/50 text-xs text-gray-600 font-medium transition-all"
              title="显示工具栏"
            >
              显示
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default FilePreview;

