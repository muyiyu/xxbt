// 用户认证工具函数

/**
 * 使用官方 wx_user 云模板获取用户 OpenID
 * @returns {Promise<object>} 用户信息
 */
function getUserOpenId() {
  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({
      name: 'cloudbase_module',
      data: {
        name: 'wx_user_get_open_id'
      },
      success: (res) => {
        console.log('cloudbase_module 返回完整数据:', res);
        
        // 尝试多种数据结构来获取 openId
        let openId, appId, unionId;
        
        // 方式1: 从 res.result.result 获取（标准结构）
        if (res.result && res.result.result) {
          const resultData = res.result.result;
          openId = resultData.openId || resultData.openid;
          appId = resultData.appId || resultData.appid;
          unionId = resultData.unionId || resultData.unionid;
        }
        
        // 方式2: 直接从 res.result 获取
        if (!openId && res.result) {
          openId = res.result.openId || res.result.openid;
          appId = res.result.appId || res.result.appid;
          unionId = res.result.unionId || res.result.unionid;
        }
        
        // 方式3: 直接从 res 获取
        if (!openId && res) {
          openId = res.openId || res.openid;
          appId = res.appId || res.appid;
          unionId = res.unionId || res.unionid;
        }
        
        console.log('最终解析结果:', { openId, appId, unionId });
        
        if (openId) {
          console.log('获取用户 OpenID 成功:', { openId, appId, unionId });
          resolve({
            success: true,
            openid: openId,
            appid: appId,
            unionid: unionId
          });
        } else {
          console.error('无法获取 OpenID，完整返回数据:', res);
          reject(new Error('无法获取 OpenID'));
        }
      },
      fail: (err) => {
        console.error('cloudbase_module 云函数调用失败:', err);
        reject(err);
      }
    });
  });
}

/**
 * 检查用户登录状态（使用 wx_user 云模板）
 * @returns {Promise<boolean>} 是否已登录
 */
function checkLoginStatus() {
  return new Promise((resolve, reject) => {
    const userLoginInfo = wx.getStorageSync('userLoginInfo');
    const manualLogout = wx.getStorageSync('manualLogout');

    if (userLoginInfo && userLoginInfo.openid && !manualLogout) {
      console.log('用户已登录，返回登录信息');
      resolve(userLoginInfo);
    } else {
      console.log('用户未登录或已手动退出');
      reject({ errMsg: 'Not logged in or manual logout' });
    }
  });
}

/**
 * 兼容旧版本的登录方法（使用原 login 云函数）
 * @returns {Promise<boolean>} 是否已登录
 */
function checkLoginStatusLegacy() {
  return new Promise((resolve, reject) => {
    // 检查本地存储的登录信息
    const userLoginInfo = wx.getStorageSync('userLoginInfo');
    if (userLoginInfo && userLoginInfo.openid) {
      console.log('用户已登录:', userLoginInfo.openid);
      resolve(true);
      return;
    }

    // 如果没有登录信息，尝试重新登录
    console.log('用户未登录，尝试重新登录');
    wx.login({
      success: (res) => {
        if (res.code) {
          // 调用云函数进行登录验证
          wx.cloud.callFunction({
            name: 'login',
            data: {
              code: res.code
            },
            success: (loginRes) => {
              if (loginRes.result && loginRes.result.success) {
                // 保存用户登录信息
                wx.setStorageSync('userLoginInfo', loginRes.result.data);
                console.log('重新登录成功:', loginRes.result.data.openid);
                resolve(true);
              } else {
                console.error('登录验证失败:', loginRes.result);
                reject(new Error('登录验证失败'));
              }
            },
            fail: (err) => {
              console.error('云函数登录失败:', err);
              reject(err);
            }
          });
        } else {
          console.error('获取登录code失败');
          reject(new Error('获取登录code失败'));
        }
      },
      fail: (err) => {
        console.error('wx.login失败:', err);
        reject(err);
      }
    });
  });
}

/**
 * 确保云开发已初始化（不进行登录状态检查）
 * @returns {Promise<boolean>} 是否初始化成功
 */
function ensureCloudInit() {
  return new Promise((resolve, reject) => {
    if (!wx.cloud) {
      reject(new Error('云开发不可用，请使用 2.2.3 或以上的基础库'));
      return;
    }

    try {
      wx.cloud.init({
        env: 'tatlin-6g6owcdr840e0401',
        traceUser: true
      });
      console.log('云开发初始化成功');
      resolve(true);
    } catch (error) {
      console.error('云开发初始化失败:', error);
      reject(error);
    }
  });
}

/**
 * 安全调用云函数（除登录类云函数外，都要求已登录）
 * @param {string} name 云函数名称
 * @param {object} data 传递给云函数的数据
 * @returns {Promise} 云函数调用结果
 */
function safeCallFunction(name, data = {}) {
  return new Promise((resolve, reject) => {
    ensureCloudInit()
      .then(() => {
        // 登录云函数允许在未登录情况下调用
        const isLoginFunction = name === 'login';
        if (isLoginFunction) {
          return Promise.resolve();
        }
        // 其他云函数必须已登录
        return checkLoginStatus();
      })
      .then(() => {
        wx.cloud.callFunction({
          name: name,
          data: data,
          success: (res) => {
            resolve(res);
          },
          fail: (err) => {
            console.error(`云函数 ${name} 调用失败:`, err);
            reject(err);
          }
        });
      })
      .catch((err) => {
        console.error('云开发初始化或登录失败:', err);
        reject(err);
      });
  });
}

/**
 * 使用官方 wx_user 云模板获取用户手机号
 * @param {string} code - 通过 wx.getPhoneNumber 获取的 code
 * @returns {Promise<object>} 手机号信息
 */
function getUserPhoneNumber(code) {
  return new Promise((resolve, reject) => {
    if (!code) {
      reject(new Error('缺少 code 参数'));
      return;
    }

    wx.cloud.callFunction({
      name: 'cloudbase_module',
      data: {
        name: 'wx_user_get_phone_number',
        code: code
      },
      success: (res) => {
        if (res.result && res.result.success && res.result.result) {
          console.log('获取用户手机号成功:', res.result.result);
          resolve({
            success: true,
            phoneInfo: res.result.result.phoneInfo,
            openId: res.result.result.openId
          });
        } else {
          console.error('获取用户手机号失败:', res.result);
          reject(new Error(res.result.message || '获取手机号失败'));
        }
      },
      fail: (err) => {
        console.error('cloudbase_module 云函数调用失败:', err);
        reject(err);
      }
    });
  });
}

module.exports = {
  checkLoginStatus,
  checkLoginStatusLegacy,
  getUserOpenId,
  getUserPhoneNumber,
  ensureCloudInit,
  safeCallFunction
};