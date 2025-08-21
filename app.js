// app.js
App({
  onLaunch: function () {
    this.globalData.cloudReady = new Promise(resolve => {
      wx.cloud.init({
        env: wx.cloud.DYNAMIC_CURRENT_ENV,
        traceUser: true,
      });
      // DYNAMIC_CURRENT_ENV 在基础库 2.2.3 开始支持，
      // 可在登录后根据 openid 获取所属环境，因此这里先设置为 DYNAMIC_CURRENT_ENV
      this.globalData.cloudEnvId = wx.cloud.DYNAMIC_CURRENT_ENV;
      console.log('云开发环境初始化开始...');
      
      // 不再通过调用“login”云函数来检查环境，避免任何隐式登录行为
      // 直接标记云环境已初始化，后续页面在调用云函数前自行检查登录状态
      resolve();
    });

    // 展示本地存储能力
    const logs = wx.getStorageSync('logs') || []
    logs.unshift(Date.now())
    wx.setStorageSync('logs', logs)

    // 仅检查登录状态，不进行任何自动登录
    const authUtils = require('./utils/auth.js');
    authUtils.checkLoginStatus()
      .then(() => {
        console.log('用户登录状态检查成功');
        // 获取用户信息并保存到全局数据
        const userLoginInfo = wx.getStorageSync('userLoginInfo');
        if (userLoginInfo) {
          this.globalData.userInfo = userLoginInfo;
          console.log('用户信息已加载到全局数据:', userLoginInfo.openid);
        }
      })
      .catch(err => {
        console.log('用户未登录或选择不自动登录。');
        // 不再尝试使用旧版本登录方法作为备用
      });
  },
  // 移除原有的 checkCloudReady 中对 login 云函数的调用，避免隐式登录
  checkCloudReady: function(resolve) {
    try {
      // 如果需要更严格的就绪检查，可以在此加入非登录类的云函数或数据库探测
      // 当前逻辑直接认为初始化完成即可
      resolve();
    } catch (err) {
      console.warn('云开发环境检查失败，1秒后重试...', err);
      setTimeout(() => {
        this.checkCloudReady(resolve);
      }, 1000);
    }
  },
  globalData: {
    userInfo: null,
    cloudEnvId: null,
    cloudReady: null,
  }
})