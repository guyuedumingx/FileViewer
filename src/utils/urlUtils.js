/**
 * URL 工具函数模块
 * 提供 URL 格式化、标题生成等工具函数
 */

/**
 * 格式化 URL
 * 如果是网址但没有协议，自动添加 https://
 * @param {string} inputUrl - 输入的 URL
 * @returns {string} 格式化后的 URL
 */
export function formatUrl(inputUrl) {
  if (!inputUrl || !inputUrl.trim()) return '';
  
  let formatted = inputUrl.trim();
  
  // 处理 file:// URL
  if (formatted.startsWith('file://')) {
    formatted = formatted.replace(/^file:\/\//, '');
    // 解码 URL 编码
    try {
      formatted = decodeURIComponent(formatted);
    } catch (e) {
      console.warn('URL 解码失败:', e);
    }
  }
  
  // 如果是本地路径（以 / 开头或 Windows 路径如 C:\），保持原样
  // 否则如果是网址但没有协议，添加 https://
  if (!formatted.startsWith('/') && 
      !formatted.match(/^[A-Za-z]:[\\/]/) && // Windows 路径
      !formatted.startsWith('http://') && 
      !formatted.startsWith('https://')) {
    formatted = 'https://' + formatted;
  }
  
  return formatted;
}

/**
 * 从 URL 生成标题
 * 对于本地路径，使用文件名；对于 URL，使用域名
 * @param {string} url - URL 地址
 * @returns {string} 生成的标题
 */
export function generateTitleFromUrl(url) {
  if (!url) return '';
  
  let title = url;
  
  if (url.startsWith('/')) {
    // 本地路径，使用文件名
    title = url.split('/').pop() || url;
  } else if (url.startsWith('http://') || url.startsWith('https://')) {
    // URL，使用域名
    title = url.replace(/^https?:\/\//, '').split('/')[0] || url;
  }
  
  return title;
}

/**
 * 将字符串 URL 转换为对象格式
 * @param {string|Object} url - URL 字符串或对象
 * @param {number} index - 索引（用于生成 ID）
 * @returns {Object} URL 对象 { id, url, title }
 */
export function normalizeUrl(url, index = 0) {
  // 如果已经是对象格式，直接返回
  if (typeof url === 'object' && url !== null) {
    return url;
  }
  
  // 如果是字符串，转换为对象格式
  if (typeof url === 'string') {
    return {
      id: `url-${index}-${url}`,
      url: url,
      title: generateTitleFromUrl(url)
    };
  }
  
  return null;
}

/**
 * 获取服务器 URL
 * 将本地文件路径转换为服务器访问地址
 * @param {string} url - 原始 URL
 * @returns {string} 服务器 URL
 */
export function getServerUrl(url) {
  if (!url) return '';
  
  // http(s) 直链直接返回
  if (/^https?:\/\//i.test(url)) return url;
  
  // 绝对路径通过本地服务映射
  if (url.startsWith('/')) {
    return `http://localhost:8000/files${url}`;
  }
  
  // 其他情况原样返回
  return url;
}

