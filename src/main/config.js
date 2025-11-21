/**
 * 配置文件加载模块
 * 负责加载和解析 config.json 配置文件
 */

const fs = require('fs');
const path = require('path');

/**
 * 加载配置文件
 * @returns {Object} 配置对象，包含 watchDirectories 配置
 */
function loadConfig() {
  // 默认配置
  const defaultConfig = {
    watchDirectories: {
      enabled: false,
      directories: []
    }
  };

  try {
    const configPath = path.join(__dirname, '../../config.json');
    
    // 检查配置文件是否存在
    if (!fs.existsSync(configPath)) {
      console.log('配置文件不存在，使用默认配置');
      return defaultConfig;
    }

    // 读取配置文件内容
    const configData = fs.readFileSync(configPath, 'utf8');
    const config = JSON.parse(configData);

    // 验证并返回配置
    if (config.watchDirectories) {
      return config;
    }

    return defaultConfig;
  } catch (error) {
    console.error('加载配置文件失败:', error.message);
    return defaultConfig;
  }
}

module.exports = {
  loadConfig
};

