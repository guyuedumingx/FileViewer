import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';

const ExcelPreview = ({ serverUrl, onLoadStart, onLoadEnd, onError }) => {
  const [workbook, setWorkbook] = useState(null);
  const [sheetNames, setSheetNames] = useState([]);
  const [activeSheet, setActiveSheet] = useState('');
  const [sheetData, setSheetData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadExcel = async () => {
      try {
        setIsLoading(true);
        setError(null);
        if (onLoadStart) onLoadStart();
        
        const response = await fetch(serverUrl);
        const arrayBuffer = await response.arrayBuffer();
        const data = new Uint8Array(arrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        
        setWorkbook(wb);
        const names = wb.SheetNames;
        setSheetNames(names);
        if (names.length > 0) {
          setActiveSheet(names[0]);
        }
        if (onLoadEnd) onLoadEnd();
      } catch (err) {
        console.error('Excel 加载错误:', err);
        const errorMsg = '无法加载 Excel 文件';
        setError(errorMsg);
        if (onError) onError(errorMsg);
        if (onLoadEnd) onLoadEnd();
      } finally {
        setIsLoading(false);
      }
    };

    if (serverUrl) {
      loadExcel();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverUrl]);

  useEffect(() => {
    if (workbook && activeSheet) {
      const worksheet = workbook.Sheets[activeSheet];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
      setSheetData(jsonData);
    }
  }, [workbook, activeSheet]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-gray-500">加载 Excel 文件...</div>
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

  if (!workbook || sheetNames.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-gray-500">Excel 文件为空</div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col bg-white">
      {/* 工作表标签 */}
      {sheetNames.length > 1 && (
        <div className="flex gap-2 p-2 bg-gray-50 border-b border-gray-200 overflow-x-auto">
          {sheetNames.map((name) => (
            <button
              key={name}
              onClick={() => setActiveSheet(name)}
              className={`px-4 py-2 rounded-t-lg text-sm font-medium transition-colors ${
                activeSheet === name
                  ? 'bg-white text-blue-600 border-b-2 border-blue-600'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      )}

      {/* 表格内容 */}
      <div className="flex-1 overflow-auto">
        <table className="min-w-full border-collapse">
          <tbody>
            {sheetData.map((row, rowIndex) => (
              <tr key={rowIndex} className={rowIndex === 0 ? 'bg-gray-50' : ''}>
                {row.map((cell, cellIndex) => (
                  <td
                    key={cellIndex}
                    className={`border border-gray-300 px-3 py-2 text-sm ${
                      rowIndex === 0 ? 'font-semibold bg-gray-100' : ''
                    }`}
                  >
                    {cell || ''}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ExcelPreview;

