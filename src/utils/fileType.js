/**
 * 文件类型检测工具
 */

/**
 * 检测文件是否为图片
 */
export const isImageFile = (url) => {
  if (!url) return false;
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg', '.ico'];
  const lowerUrl = url.toLowerCase();
  return imageExtensions.some(ext => lowerUrl.endsWith(ext));
};

/**
 * 检测文件是否为 PDF
 */
export const isPdfFile = (url) => {
  if (!url) return false;
  const lowerUrl = url.toLowerCase();
  return lowerUrl.endsWith('.pdf');
};

/**
 * 检测文件是否为 Excel
 */
export const isExcelFile = (url) => {
  if (!url) return false;
  const excelExtensions = ['.xlsx', '.xls', '.xlsm', '.xlsb'];
  const lowerUrl = url.toLowerCase();
  return excelExtensions.some(ext => lowerUrl.endsWith(ext));
};

/**
 * 检测文件是否为压缩文件
 */
export const isArchiveFile = (url) => {
  if (!url) return false;
  const archiveExtensions = ['.zip', '.7z', '.rar'];
  const lowerUrl = url.toLowerCase();
  return archiveExtensions.some(ext => lowerUrl.endsWith(ext));
};

/**
 * 检测文件是否为 ZIP
 */
export const isZipFile = (url) => {
  if (!url) return false;
  const lowerUrl = url.toLowerCase();
  return lowerUrl.endsWith('.zip');
};

/**
 * 检测文件类型
 * @returns 'image' | 'pdf' | 'excel' | 'archive' | 'web'
 */
export const getFileType = (url) => {
  if (isImageFile(url)) return 'image';
  if (isPdfFile(url)) return 'pdf';
  if (isExcelFile(url)) return 'excel';
  if (isArchiveFile(url)) return 'archive';
  return 'web';
};

