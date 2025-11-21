/**
 * 数据存储模块
 * 管理应用的内存数据状态
 */

// 预览 URL 列表（存储为字符串数组）
let previewUrls = [];

// 当前激活的窗口 URL
let activeTopUrl = null;
let activeBottomUrl = null;

// 预加载 URL 列表
let preloadUrls = [];

/**
 * 获取预览 URL 列表
 * @returns {Array<string>} URL 列表
 */
function getPreviewUrls() {
  return previewUrls;
}

/**
 * 设置预览 URL 列表
 * @param {Array<string>} urls - URL 列表
 */
function setPreviewUrls(urls) {
  previewUrls = urls;
}

/**
 * 获取激活的窗口 URL
 * @returns {Object} 包含 top 和 bottom 的 URL 对象
 */
function getActiveUrls() {
  return {
    top: activeTopUrl,
    bottom: activeBottomUrl
  };
}

/**
 * 设置上窗口 URL
 * @param {string|null} url - URL 地址
 */
function setActiveTopUrl(url) {
  activeTopUrl = url;
}

/**
 * 设置下窗口 URL
 * @param {string|null} url - URL 地址
 */
function setActiveBottomUrl(url) {
  activeBottomUrl = url;
}

/**
 * 清空所有 URL 数据
 */
function clearAllUrls() {
  previewUrls = [];
  activeTopUrl = null;
  activeBottomUrl = null;
  preloadUrls = [];
}

/**
 * 获取预加载 URL 列表
 * @returns {Array<string>} 预加载 URL 列表
 */
function getPreloadUrls() {
  return preloadUrls;
}

/**
 * 设置预加载 URL 列表
 * @param {Array<string>} urls - 预加载 URL 列表
 */
function setPreloadUrls(urls) {
  preloadUrls = urls;
}

// WebSocket 广播回调函数（由 websocket 模块设置）
let broadcastCallback = null;

/**
 * 设置广播回调函数
 * @param {Function} callback - 广播回调函数
 */
function setBroadcastCallback(callback) {
  broadcastCallback = callback;
}

/**
 * 获取广播回调函数
 * @returns {Function|null} 广播回调函数
 */
function getBroadcastCallback() {
  return broadcastCallback;
}

module.exports = {
  getPreviewUrls,
  setPreviewUrls,
  getActiveUrls,
  setActiveTopUrl,
  setActiveBottomUrl,
  clearAllUrls,
  getPreloadUrls,
  setPreloadUrls,
  setBroadcastCallback,
  getBroadcastCallback
};

