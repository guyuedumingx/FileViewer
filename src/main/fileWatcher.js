/**
 * 文件监听模块
 * 监听指定目录，自动检测新增的 PDF 文件并添加到 URL 列表
 */

const fs = require('fs');
const path = require('path');
const chokidar = require('chokidar');
const dataStore = require('./dataStore');

// 已监听到的 PDF 文件集合（用于去重）
let watchedPdfFiles = new Set();

// 文件监听器数组
let watchers = [];

/**
 * 检查文件是否为 PDF 格式
 * @param {string} filePath - 文件路径
 * @returns {boolean} 是否为 PDF 文件
 */
function isPdfFile(filePath) {
  return /\.pdf$/i.test(filePath);
}

/**
 * 递归扫描目录中的所有 PDF 文件
 * @param {string} dirPath - 要扫描的目录路径
 * @param {Array<string>} pdfFiles - PDF 文件列表（用于递归）
 * @returns {Array<string>} 找到的所有 PDF 文件路径
 */
function scanDirectoryForPdfs(dirPath, pdfFiles = []) {
  try {
    // 读取目录内容
    const items = fs.readdirSync(dirPath, { withFileTypes: true });

    for (const item of items) {
      const fullPath = path.join(dirPath, item.name);

      try {
        if (item.isDirectory()) {
          // 递归扫描子目录
          scanDirectoryForPdfs(fullPath, pdfFiles);
        } else if (item.isFile() && isPdfFile(fullPath)) {
          // 找到 PDF 文件，添加到列表
          pdfFiles.push(fullPath);
        }
      } catch (err) {
        // 忽略无法访问的文件或目录（权限问题等）
        console.warn(`无法访问: ${fullPath}`, err.message);
      }
    }
  } catch (error) {
    console.error(`扫描目录失败: ${dirPath}`, error.message);
  }

  return pdfFiles;
}

/**
 * 添加 PDF 文件到 URL 列表
 * @param {string} pdfPath - PDF 文件路径
 * @param {Function} broadcastCallback - 广播回调函数
 */
function addPdfToUrls(pdfPath, broadcastCallback) {
  // 检查是否已存在，避免重复添加
  if (watchedPdfFiles.has(pdfPath)) {
    return;
  }

  // 添加到已监听集合
  watchedPdfFiles.add(pdfPath);

  // 获取当前 URL 列表
  const currentUrls = dataStore.getPreviewUrls();

  // 如果 URL 列表中不存在，则添加
  if (!currentUrls.includes(pdfPath)) {
    currentUrls.push(pdfPath);
    dataStore.setPreviewUrls(currentUrls);
    console.log(`自动添加 PDF 文件: ${pdfPath}`);

    // 广播更新给所有客户端
    if (broadcastCallback) {
      broadcastCallback({ 
        type: 'urls-updated', 
        urls: currentUrls 
      });
    }
  }
}

/**
 * 初始化目录监听
 * @param {Object} watchConfig - 监听配置对象
 * @param {Function} broadcastCallback - 广播回调函数
 */
function initializeDirectoryWatchers(watchConfig, broadcastCallback) {
  // 检查是否启用监听功能
  if (!watchConfig.enabled || !Array.isArray(watchConfig.directories)) {
    console.log('目录监听功能未启用');
    return;
  }

  console.log('开始初始化目录监听...');

  // 清理旧的监听器
  watchers.forEach(watcher => watcher.close());
  watchers = [];
  watchedPdfFiles.clear();

  // 为每个配置的目录创建监听器
  watchConfig.directories.forEach((dirPath) => {
    // 检查目录是否存在
    if (!fs.existsSync(dirPath)) {
      console.warn(`目录不存在，跳过: ${dirPath}`);
      return;
    }

    // 检查是否为目录
    if (!fs.statSync(dirPath).isDirectory()) {
      console.warn(`路径不是目录，跳过: ${dirPath}`);
      return;
    }

    console.log(`开始监听目录: ${dirPath}`);

    // 先扫描现有 PDF 文件
    const existingPdfs = scanDirectoryForPdfs(dirPath);
    const currentUrls = dataStore.getPreviewUrls();

    existingPdfs.forEach(pdfPath => {
      watchedPdfFiles.add(pdfPath);
      if (!currentUrls.includes(pdfPath)) {
        currentUrls.push(pdfPath);
      }
    });

    // 更新 URL 列表
    if (existingPdfs.length > 0) {
      dataStore.setPreviewUrls(currentUrls);
    }

    console.log(`在 ${dirPath} 中找到 ${existingPdfs.length} 个 PDF 文件`);

    // 创建文件系统监听器
    const watcher = chokidar.watch(dirPath, {
      ignored: /(^|[/\\])\./, // 忽略隐藏文件（以 . 开头的文件）
      persistent: true, // 持续监听
      ignoreInitial: false, // 不忽略初始扫描
      depth: Infinity, // 递归监听所有子目录
    });

    // 监听文件添加事件
    watcher.on('add', (filePath) => {
      if (isPdfFile(filePath)) {
        console.log(`检测到新 PDF 文件: ${filePath}`);
        addPdfToUrls(filePath, broadcastCallback);
      }
    });

    // 监听文件变化事件（文件可能被移动或重命名）
    watcher.on('change', (filePath) => {
      if (isPdfFile(filePath) && !watchedPdfFiles.has(filePath)) {
        console.log(`检测到变化的 PDF 文件: ${filePath}`);
        addPdfToUrls(filePath, broadcastCallback);
      }
    });

    // 监听错误事件
    watcher.on('error', (error) => {
      console.error(`监听目录出错 ${dirPath}:`, error);
    });

    // 保存监听器引用
    watchers.push(watcher);
  });

  // 广播初始 URL 列表（如果有新发现的文件）
  const finalUrls = dataStore.getPreviewUrls();
  if (finalUrls.length > 0 && broadcastCallback) {
    broadcastCallback({ 
      type: 'urls-updated', 
      urls: finalUrls 
    });
  }

  console.log(`目录监听初始化完成，共监听 ${watchers.length} 个目录`);
}

/**
 * 停止所有文件监听器
 */
function stopAllWatchers() {
  watchers.forEach(watcher => watcher.close());
  watchers = [];
  watchedPdfFiles.clear();
  console.log('所有文件监听器已停止');
}

module.exports = {
  initializeDirectoryWatchers,
  stopAllWatchers
};

