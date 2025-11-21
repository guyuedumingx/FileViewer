import React, { useState, useEffect, useCallback } from 'react';
import JSZip from 'jszip';
import { getFileType, isImageFile, isPdfFile, isExcelFile } from '../utils/fileType';
import FilePreview from './FilePreview';
import ExcelPreview from './ExcelPreview';

const ArchivePreview = ({ url, serverUrl, onLoadStart, onLoadEnd, onError }) => {
  const [files, setFiles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedFileUrl, setSelectedFileUrl] = useState(null);

  // 文件选择处理函数
  const handleFileSelect = useCallback(async (fileItem) => {
    try {
      setSelectedFile(fileItem);
      const content = await fileItem.file.async('blob');
      const blobUrl = URL.createObjectURL(content);
      setSelectedFileUrl(blobUrl);
    } catch (err) {
      console.error('文件加载错误:', err);
      setError('无法加载文件: ' + fileItem.name);
    }
  }, []);

  useEffect(() => {
    const extractArchive = async () => {
      try {
        setIsLoading(true);
        setError(null);
        if (onLoadStart) onLoadStart();

        // 只支持 ZIP 文件（7Z 需要后端支持）
        if (!url.toLowerCase().endsWith('.zip')) {
          const errorMsg = '目前只支持 ZIP 文件解压，7Z 文件需要后端支持';
          setError(errorMsg);
          setIsLoading(false);
          if (onError) onError(errorMsg);
          if (onLoadEnd) onLoadEnd();
          return;
        }

        const response = await fetch(serverUrl);
        const arrayBuffer = await response.arrayBuffer();
        const zip = await JSZip.loadAsync(arrayBuffer);

        const fileList = [];
        zip.forEach((relativePath, file) => {
          if (!file.dir) {
            fileList.push({
              name: relativePath,
              file: file,
            });
          }
        });

        // 按文件名排序
        fileList.sort((a, b) => a.name.localeCompare(b.name));
        setFiles(fileList);

        // 默认选择第一个文件
        if (fileList.length > 0) {
          handleFileSelect(fileList[0]);
        }
        if (onLoadEnd) onLoadEnd();
      } catch (err) {
        console.error('解压错误:', err);
        const errorMsg = '无法解压文件: ' + err.message;
        setError(errorMsg);
        if (onError) onError(errorMsg);
        if (onLoadEnd) onLoadEnd();
      } finally {
        setIsLoading(false);
      }
    };

    if (serverUrl) {
      extractArchive();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverUrl, url, handleFileSelect]);

  const getFileIcon = (fileName) => {
    if (isImageFile(fileName)) return '🖼️';
    if (isPdfFile(fileName)) return '📄';
    if (isExcelFile(fileName)) return '📊';
    return '📁';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-gray-500">正在解压文件...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-red-500">{error}</div>
      </div>
    );
  }

  const fileType = selectedFile ? getFileType(selectedFile.name) : null;

  return (
    <div className="w-full h-full flex bg-white">
      {/* 左侧文件列表 */}
      <div className="w-64 border-r border-gray-200 bg-gray-50 overflow-y-auto">
        <div className="p-3 border-b border-gray-200 bg-white">
          <h3 className="text-sm font-semibold text-gray-700">文件列表 ({files.length})</h3>
        </div>
        <div className="p-2">
          {files.map((fileItem, index) => (
            <button
              key={index}
              onClick={() => handleFileSelect(fileItem)}
              className={`w-full text-left px-3 py-2 rounded text-sm transition-colors ${
                selectedFile?.name === fileItem.name
                  ? 'bg-blue-100 text-blue-700 font-medium'
                  : 'hover:bg-gray-100 text-gray-700'
              }`}
            >
              <span className="mr-2">{getFileIcon(fileItem.name)}</span>
              <span className="truncate block">{fileItem.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 右侧预览区域 */}
      <div className="flex-1 overflow-hidden">
        {selectedFileUrl && fileType ? (
          <>
            {fileType === 'image' || fileType === 'pdf' ? (
              <FilePreview url={selectedFile.name} serverUrl={selectedFileUrl} />
            ) : fileType === 'excel' ? (
              <ExcelPreview serverUrl={selectedFileUrl} />
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="text-gray-500">不支持预览此文件类型: {selectedFile.name}</div>
              </div>
            )}
          </>
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-gray-500">请从左侧选择文件</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ArchivePreview;

