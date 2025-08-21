// profile.js
const authUtils = require('../../utils/auth.js');

// 新增：定义默认的空健康数据结构
const defaultHealthData = {
  lastUpdate: '',
  todayStatus: '',
  todayStatusText: '未同步',
  weekTrend: '',
  items: [
    { name: '血压', value: '--', unit: 'mmHg', trend: 'none', icon: '🩺', type: 'blood_pressure', status: 'unknown', statusText: '未同步', normalRange: '90-140/60-90' },
    { name: '血糖', value: '--', unit: 'mmol/L', trend: 'none', icon: '🍯', type: 'blood_sugar', status: 'unknown', statusText: '未同步', normalRange: '3.9-6.1' },
    { name: '心率', value: '--', unit: '次/分', trend: 'none', icon: '💓', type: 'heart_rate', status: 'unknown', statusText: '未同步', normalRange: '60-100' }
  ]
};

Page({
  data: {
    userInfo: {
      avatarUrl: '/static/images/placeholder.png',
      nickName: '微信用户',
      role: '用户',
      isOnline: true
    },
    hasUserInfo: false,
    canIUseGetUserProfile: false,
    isLoggedIn: false, // 新增：控制登录状态
    // 用户统计数据已移除
    // 功能开关控制
    showEmergencyHelp: false, // 控制紧急求助显示
    showQuickServices: false, // 控制快捷服务显示
    // 患者快捷帮助功能
    quickActions: [
      { id: 1, icon: '💬', name: '在线咨询', badge: 0 },
      { id: 2, icon: '🏥', name: '预约挂号', badge: 0 },
      { id: 3, icon: '📊', name: '报告查询', badge: 0 },
      { id: 4, icon: '💊', name: '用药提醒', badge: 2 },
      { id: 5, icon: '🚑', name: '紧急求助', badge: 0 }
    ],
    // 健康数据 - 使用新的默认空数据
    healthData: defaultHealthData,
    // 其他功能菜单
    menuList: [
      // { id: 1, icon: '👨‍⚕️', name: '我的医生', badge: 0 }, // 暂时隐藏
      // { id: 2, icon: '🔔', name: '消息通知', badge: 3 }, // 暂时隐藏
      { id: 3, icon: '🏥', name: '我的医院', badge: 0 },
      // { id: 4, icon: '🆔', name: '电子医疗卡', badge: 0 }, // 已删除
      // { id: 5, icon: '📝', name: '健康记录', badge: 0 }, // 暂时隐藏
      { id: 6, icon: '⚙️', name: '设置', badge: 0 }
    ]
  },
  
  onLoad() {
    if (wx.getUserProfile) {
      this.setData({
        canIUseGetUserProfile: true
      })
    }

    // 检查登录状态，但不自动登录
    const userLoginInfo = wx.getStorageSync('userLoginInfo');
    const manualLogout = wx.getStorageSync('manualLogout');

    if (userLoginInfo && userLoginInfo.openid && !manualLogout) {
      this.setData({ isLoggedIn: true });
      this.loadUserProfile();
      this.loadUserStats();
      this.loadHealthData();
    } else {
      this.setData({ 
        isLoggedIn: false,
        healthData: defaultHealthData // 未登录时，重置健康数据
      });
    }
  },

  // 页面显示时实时同步健康数据和登录状态
  onShow() {
    console.log('Profile页面显示，检查登录状态和同步数据');
    const userLoginInfo = wx.getStorageSync('userLoginInfo');
    const manualLogout = wx.getStorageSync('manualLogout');

    if (userLoginInfo && userLoginInfo.openid && !manualLogout) {
      this.setData({ isLoggedIn: true });
      // 检查是否有同步标记
      const needSync = wx.getStorageSync('needHealthDataSync');
      if (needSync) {
        console.log('检测到同步标记，开始同步健康数据');
        wx.removeStorageSync('needHealthDataSync');
        this.syncHealthDataFromMedicalCard();
      } else {
        console.log('无同步标记，执行常规同步检查');
        this.syncHealthDataFromMedicalCard();
      }
    } else {
      this.setData({ 
        isLoggedIn: false,
        healthData: defaultHealthData // 未登录时，重置健康数据
      });
    }
  },

  // 点击登录按钮
  handleLogin() {
    wx.removeStorageSync('manualLogout'); // 清除手动退出标记
    this.wxLogin();
  },
  
  // 微信登录
  wxLogin() {
    wx.login({
      success: (res) => {
        if (res.code) {
          console.log('登录成功，code:', res.code);
          // 将code发送到后端服务器
          this.sendCodeToServer(res.code);
        } else {
          console.log('登录失败！' + res.errMsg);
          wx.showToast({
            title: '登录失败',
            icon: 'error'
          });
        }
      },
      fail: (err) => {
        console.error('微信登录失败:', err);
        wx.showToast({
          title: '登录失败',
          icon: 'error'
        });
      }
    });
  },
  
  // 使用 wx_user 云模板获取用户信息
  sendCodeToServer(code) {
    wx.showLoading({
      title: '登录验证中...'
    });
    
    const authUtils = require('../../utils/auth.js');
    
    // 使用 wx_user 云模板获取用户 OpenID
    authUtils.getUserOpenId()
    .then(userInfo => {
        wx.hideLoading();
        console.log('wx_user 登录成功:', userInfo);
        
        // 保存用户登录状态
        wx.setStorageSync('userLoginInfo', userInfo);
        
        // 更新页面状态
        this.setData({
          hasUserInfo: true,
          isLoggedIn: true // 登录成功
        });

        // 重新加载用户信息和数据
        this.loadUserProfile();
        this.loadUserStats();
        this.loadHealthData();
        
        wx.showToast({
          title: '登录成功',
          icon: 'success'
        });
      })
      .catch(err => {
        wx.hideLoading();
        console.error('wx_user 登录失败:', err);
        
        // 如果 wx_user 失败，尝试使用旧版本登录方法作为备用
        console.log('尝试使用旧版本登录方法作为备用');
        authUtils.safeCallFunction('login', {
          code: code
        })
        .then(res => {
            console.log('旧版本登录成功:', res);
            
            if (res.result && res.result.success) {
              // 保存用户登录状态
              wx.setStorageSync('userLoginInfo', res.result.data);
              
              // 更新页面状态
              this.setData({
                hasUserInfo: true
              });
              
              wx.showToast({
                title: '登录成功',
                icon: 'success'
              });
            } else {
              // 云函数返回失败
              console.error('登录验证失败:', res.result);
              this.showLoginError(res.result ? res.result.message : '登录验证失败');
            }
          })
          .catch(legacyErr => {
            console.error('旧版本登录也失败:', legacyErr);
            
            // 根据错误类型显示不同的提示
            let errorMsg = '登录验证失败';
            if (legacyErr.errMsg) {
              if (legacyErr.errMsg.includes('cloud function not found')) {
                errorMsg = '登录服务暂不可用，请稍后重试';
              } else if (legacyErr.errMsg.includes('network')) {
                errorMsg = '网络连接失败，请检查网络';
              }
            }
            
            this.showLoginError(errorMsg);
          });
      });
  },
  
  // 加载已保存的用户头像信息
  loadUserProfile() {
    try {
      const userProfile = wx.getStorageSync('userProfile');
      if (userProfile && userProfile.avatarUrl) {
        this.setData({
          userInfo: {
            ...this.data.userInfo,
            avatarUrl: userProfile.avatarUrl
            // 只加载头像，不处理昵称
          },
          hasUserInfo: true
        });
        console.log('已加载保存的用户头像:', userProfile.avatarUrl);
      }
    } catch (error) {
      console.error('加载用户头像失败:', error);
    }
  },
  
  // 显示登录错误并提供重试选项
  showLoginError(message) {
    wx.showModal({
      title: '登录失败',
      content: message + '\n\n是否重新尝试登录？',
      confirmText: '重试',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          // 用户选择重试
          this.wxLogin();
        }
      }
    });
  },

  onChooseAvatar(e) {
    const { avatarUrl } = e.detail;
    if (!avatarUrl) {
      console.log('用户取消选择头像');
      return;
    }
    
    wx.showLoading({
      title: '更新头像中...',
    });

    // Here you would typically upload the avatar to your server and get a permanent URL.
    // For this example, we'll simulate that process.
    setTimeout(() => {
      this.setData({
        'userInfo.avatarUrl': avatarUrl,
        hasUserInfo: true,
      });
      
      try {
        wx.setStorageSync('userProfile', { avatarUrl });
        wx.hideLoading();
        wx.showToast({
          title: '头像更新成功',
          icon: 'success',
        });
      } catch (error) {
        wx.hideLoading();
        wx.showToast({
          title: '头像保存失败',
          icon: 'error',
        });
        console.error('保存用户头像失败:', error);
      }
    }, 1000); // Simulate network delay
  },
  
  // 处理快捷操作
  handleQuickAction(e) {
    const actionId = e.currentTarget.dataset.id;
    
    switch(actionId) {
      case 1: // 在线咨询
        wx.showToast({
          title: '正在连接医生...',
          icon: 'loading'
        });
        setTimeout(() => {
          wx.showToast({
            title: '在线咨询功能开发中',
            icon: 'none'
          });
        }, 1500);
        break;
      case 2: // 预约挂号
        wx.showToast({
          title: '正在进入预约系统',
          icon: 'loading'
        });
        setTimeout(() => {
          wx.showToast({
            title: '预约挂号功能开发中',
            icon: 'none'
          });
        }, 1000);
        break;
      case 3: // 报告查询
        wx.showToast({
          title: '报告查询功能开发中',
          icon: 'none'
        });
        break;
      case 4: // 用药提醒
        wx.showToast({
          title: '用药提醒功能开发中',
          icon: 'none'
        });
        break;
      case 5: // 紧急求助
        wx.showModal({
          title: '紧急求助',
          content: '是否拨打急救电话120？',
          confirmText: '确认拨打',
          confirmColor: '#FF0000',
          success (res) {
            if (res.confirm) {
              wx.makePhoneCall({
                phoneNumber: '120'
              });
            }
          }
        });
        break;
    }
  },
  
  // 查看医疗卡
  viewMedicalCard() {
    wx.switchTab({
      url: '/pages/index/index'
    });
  },
  
  // 编辑医疗卡
  editMedicalCard() {
    wx.navigateTo({
      url: '/pages/medical-card/edit-card'
    });
  },
  
  // 处理菜单项
  navigateToMenu(e) {
    const menuId = e.currentTarget.dataset.id;
    
    switch(menuId) {
      case 3: // 我的医院
        wx.navigateTo({
          url: '/pages/hospital/hospital'
        });
        break;
      case 6: // 设置
        wx.showToast({
          title: '功能开发中',
          icon: 'none'
        });
        break;
      default:
        wx.showToast({
          title: '功能开发中',
          icon: 'none'
        });
    }
  },

  // 控制功能显示的方法（供将来启用时使用）
  enableEmergencyFeatures() {
    this.setData({
      showEmergencyHelp: true,
      showQuickServices: true
    });
    wx.showToast({
      title: '紧急功能已启用',
      icon: 'success'
    });
  },

// 禁用紧急功能
  disableEmergencyFeatures() {
    this.setData({
      showEmergencyHelp: false,
      showQuickServices: false
    });
    
    wx.showToast({
      title: '紧急功能已禁用',
      icon: 'success'
    });
  },

  // 加载用户统计数据
  loadUserStats() {
    try {
      // 检查用户是否已登录
    const userLoginInfo = wx.getStorageSync('userLoginInfo');
    if (!userLoginInfo || (!userLoginInfo.openId && !userLoginInfo.openid)) {
      console.log('用户未登录，使用默认统计数据');
      this.setData({
        'userStats.recordDays': 0,
        'userStats.healthScore': 0
      });
      return;
    }
    
    const userId = userLoginInfo.openId || userLoginInfo.openid;
      const userHealthRecordsKey = `healthRecords_${userId}`;
      
      // 加载用户专属的健康记录
      const healthRecords = wx.getStorageSync(userHealthRecordsKey) || [];
      const recordDays = this.calculateRecordDays(healthRecords);
      const healthScore = this.calculateHealthScore();
      
      this.setData({
        'userStats.recordDays': recordDays,
        'userStats.healthScore': healthScore
      });
    } catch (error) {
      console.error('加载用户统计数据失败:', error);
    }
  },

  // 计算记录天数
  calculateRecordDays(records) {
    if (!records || records.length === 0) return 0;
    
    const uniqueDays = new Set();
    records.forEach(record => {
      if (record.date) {
        uniqueDays.add(record.date.split(' ')[0]); // 只取日期部分
      }
    });
    
    return uniqueDays.size;
  },

  // 计算健康评分
  calculateHealthScore() {
    const healthData = this.data.healthData.items;
    let totalScore = 0;
    let validItems = 0;
    
    healthData.forEach(item => {
      if (item.status === 'normal') {
        totalScore += 85;
      } else if (item.status === 'attention') {
        totalScore += 70;
      } else if (item.status === 'warning') {
        totalScore += 50;
      }
      validItems++;
    });
    
    return validItems > 0 ? Math.round(totalScore / validItems) : 0;
  },

  // 加载健康数据
  loadHealthData() {
    try {
      // 获取当前用户信息
      const userLoginInfo = wx.getStorageSync('userLoginInfo');
      if (!userLoginInfo || (!userLoginInfo.openId && !userLoginInfo.openid)) {
        console.log('用户未登录，使用默认健康数据');
        return;
      }
      
      // 首先尝试从医疗卡数据中同步体征信息
      this.syncHealthDataFromMedicalCard();
      
      const userId = userLoginInfo.openId || userLoginInfo.openid;
      const userHealthDataKey = `userHealthData_${userId}`;
      
      // 加载用户专属的健康数据
      const savedHealthData = wx.getStorageSync(userHealthDataKey);
      if (savedHealthData) {
        try {
          let healthData;
          // 检查数据类型，如果已经是对象则直接使用，否则解析JSON
          if (typeof savedHealthData === 'string') {
            healthData = JSON.parse(savedHealthData);
          } else if (typeof savedHealthData === 'object') {
            healthData = savedHealthData;
          } else {
            console.warn('健康数据格式异常，使用默认数据');
            healthData = {};
          }
          
          this.setData({
            healthData: {
              ...this.data.healthData,
              ...healthData,
              lastUpdate: this.formatUpdateTime(healthData.lastUpdateTime)
            }
          });
        } catch (error) {
          console.error('加载健康数据失败:', error);
          // 清除损坏的数据
          wx.removeStorageSync(userHealthDataKey);
          // 使用默认健康数据
          this.setData({
            'healthData.items': [],
            'healthData.lastUpdate': '暂无数据'
          });
        }
      } else {
        // 如果没有用户专属数据，初始化空的健康数据
        this.setData({
          'healthData.items': [],
          'healthData.lastUpdate': '暂无数据',
          'healthData.todayStatus': 'unknown',
          'healthData.todayStatusText': '暂无数据',
          'healthData.weekTrend': '暂无数据'
        });
      }
      
      // 更新健康状态
      this.updateHealthStatus();
    } catch (error) {
      console.error('加载健康数据失败:', error);
    }
  },

  // 格式化更新时间
  formatUpdateTime(timestamp) {
    if (!timestamp) return '暂无数据';
    
    const now = new Date();
    const updateTime = new Date(timestamp);
    const diffMs = now - updateTime;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffHours < 1) {
      return '刚刚更新';
    } else if (diffHours < 24) {
      return `${diffHours}小时前更新`;
    } else if (diffDays === 1) {
      return '昨天更新';
    } else {
      return `${diffDays}天前更新`;
    }
  },

  // 更新健康状态
  updateHealthStatus() {
    const items = this.data.healthData.items;
    let normalCount = 0;
    let attentionCount = 0;
    let warningCount = 0;
    
    items.forEach(item => {
      if (item.status === 'normal') normalCount++;
      else if (item.status === 'attention') attentionCount++;
      else if (item.status === 'warning') warningCount++;
    });
    
    let todayStatus, todayStatusText;
    if (warningCount > 0) {
      todayStatus = 'warning';
      todayStatusText = '需要关注';
    } else if (attentionCount > 0) {
      todayStatus = 'attention';
      todayStatusText = '基本正常';
    } else {
      todayStatus = 'good';
      todayStatusText = '良好';
    }
    
    this.setData({
      'healthData.todayStatus': todayStatus,
      'healthData.todayStatusText': todayStatusText
    });
  },

  // 添加健康数据
  addHealthData() {
    // 检查用户是否已登录
    const userLoginInfo = wx.getStorageSync('userLoginInfo');
    if (!userLoginInfo || (!userLoginInfo.openId && !userLoginInfo.openid)) {
      wx.showToast({
        title: '请先登录后再记录健康数据',
        icon: 'none'
      });
      return;
    }

    wx.showActionSheet({
      itemList: ['从医疗卡同步数据', '血压记录', '血糖记录', '体重记录', '其他指标'],
      success: (res) => {
        if (res.tapIndex === 0) {
          // 手动同步医疗卡数据
          this.syncHealthDataFromMedicalCard();
        } else {
          const types = ['blood_pressure', 'blood_sugar', 'weight', 'other'];
          const selectedType = types[res.tapIndex - 1];
          const typeNames = ['血压', '血糖', '体重', '其他'];
          
          // 模拟数据录入（实际应用中应该跳转到专门的录入页面）
          this.simulateDataEntry(selectedType, typeNames[res.tapIndex - 1]);
          
          // TODO: 实现具体的数据录入功能
          // wx.navigateTo({
          //   url: `/pages/health-record/health-record?type=${selectedType}`
          // });
        }
      }
    });
  },

  // 模拟数据录入（用于演示用户专属数据保存）
  simulateDataEntry(type, typeName) {
    wx.showModal({
      title: `记录${typeName}数据`,
      content: '这是一个演示功能，实际应用中会有专门的数据录入界面',
      confirmText: '模拟录入',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          // 模拟生成一条健康记录
          const mockRecord = {
            type: type,
            typeName: typeName,
            value: this.generateMockValue(type),
            timestamp: Date.now()
          };
          
          // 保存到用户专属的健康记录中
          if (this.saveUserHealthRecord(mockRecord)) {
            wx.showToast({
              title: `${typeName}数据记录成功`,
              icon: 'success'
            });
            
            // 重新加载健康数据和统计信息
            this.loadHealthData();
            this.loadUserStats();
          } else {
            wx.showToast({
              title: '数据保存失败',
              icon: 'error'
            });
          }
        }
      }
    });
  },

  // 生成模拟数据值
  generateMockValue(type) {
    switch (type) {
      case 'blood_pressure':
        return `${Math.floor(Math.random() * 40 + 110)}/${Math.floor(Math.random() * 20 + 70)}`;
      case 'blood_sugar':
        return (Math.random() * 2 + 4.5).toFixed(1);
      case 'heart_rate':
        return Math.floor(Math.random() * 40 + 60);
      default:
        return Math.floor(Math.random() * 100);
    }
  },

  // 从医疗卡数据中同步体征信息
  syncHealthDataFromMedicalCard() {
    const userLoginInfo = wx.getStorageSync('userLoginInfo');
    if (!userLoginInfo || (!userLoginInfo.openId && !userLoginInfo.openid)) {
      console.log('健康数据同步：用户未登录');
      wx.showToast({
        title: '请先登录',
        icon: 'none',
        duration: 2000
      });
      return;
    }

    // 获取医疗卡数据
    const medicalInfoStr = wx.getStorageSync('medicalInfo');
    if (!medicalInfoStr) {
      console.log('健康数据同步：未找到医疗卡数据');
      wx.showToast({
        title: '请先创建医疗卡并录入体征信息',
        icon: 'none',
        duration: 3000
      });
      return;
    }

    try {
      let medicalInfo;
      // 检查数据类型，如果已经是对象则直接使用，否则解析JSON
      if (typeof medicalInfoStr === 'string') {
        medicalInfo = JSON.parse(medicalInfoStr);
      } else if (typeof medicalInfoStr === 'object') {
        medicalInfo = medicalInfoStr;
      } else {
        console.warn('医疗信息格式异常');
        wx.showToast({
          title: '医疗信息格式错误',
          icon: 'none',
          duration: 3000
        });
        return;
      }
      
      if (!medicalInfo.vitalSigns) {
        console.log('健康数据同步：医疗卡中无体征信息');
        wx.showToast({
          title: '医疗卡中暂无体征信息',
          icon: 'none',
          duration: 3000
        });
        return;
      }

      const vitalSigns = medicalInfo.vitalSigns;
      console.log('医疗卡体征信息:', vitalSigns);
      
      // 检查是否有任何体征数据
      const hasAnyVitalData = vitalSigns.bloodPressure || vitalSigns.heartRate || vitalSigns.bloodSugar;
      if (!hasAnyVitalData) {
        console.log('健康数据同步：体征信息为空');
        wx.showToast({
          title: '请在医疗卡中录入血压、心率或血糖数据',
          icon: 'none',
          duration: 3000
        });
        return;
      }

      const userHealthDataKey = `userHealthData_${userLoginInfo.openId || userLoginInfo.openid}`;
      let healthData = wx.getStorageSync(userHealthDataKey) || [];
      const currentTime = new Date();
      const updateTime = vitalSigns.updateTime || currentTime.toISOString().split('T')[0];
      let syncCount = 0;

      // 同步血压数据
      if (vitalSigns.bloodPressure && vitalSigns.bloodPressure.trim()) {
        const bpMatch = vitalSigns.bloodPressure.match(/(\d+)\/(\d+)/);
        if (bpMatch) {
          const systolic = parseInt(bpMatch[1]);
          const diastolic = parseInt(bpMatch[2]);
          
          this.updateOrAddHealthRecord(healthData, {
            type: 'bloodPressure',
            name: '血压',
            value: `${systolic}/${diastolic}`,
            unit: 'mmHg',
            systolic: systolic,
            diastolic: diastolic,
            lastUpdate: updateTime,
            source: 'medical_card'
          });
          syncCount++;
          console.log(`同步血压数据: ${systolic}/${diastolic}`);
        }
      }

      // 同步心率数据
      if (vitalSigns.heartRate && vitalSigns.heartRate.trim()) {
        const hrMatch = vitalSigns.heartRate.match(/(\d+)/);
        if (hrMatch) {
          const heartRate = parseInt(hrMatch[1]);
          
          this.updateOrAddHealthRecord(healthData, {
            type: 'heartRate',
            name: '心率',
            value: heartRate,
            unit: '次/分',
            lastUpdate: updateTime,
            source: 'medical_card'
          });
          syncCount++;
          console.log(`同步心率数据: ${heartRate}`);
        }
      }

      // 同步血糖数据
      if (vitalSigns.bloodSugar && vitalSigns.bloodSugar.trim()) {
        const bsMatch = vitalSigns.bloodSugar.match(/([\d.]+)/);
        if (bsMatch) {
          const bloodSugar = parseFloat(bsMatch[1]);
          
          this.updateOrAddHealthRecord(healthData, {
            type: 'bloodSugar',
            name: '血糖',
            value: bloodSugar,
            unit: 'mmol/L',
            lastUpdate: updateTime,
            source: 'medical_card'
          });
          syncCount++;
          console.log(`同步血糖数据: ${bloodSugar}`);
        }
      }

      // 检查是否有数据变化
      const originalHealthData = wx.getStorageSync(userHealthDataKey) || [];
      const hasDataChanged = this.compareHealthData(originalHealthData, healthData);
      
      // 保存更新后的健康数据
      if (syncCount > 0) {
        wx.setStorageSync(userHealthDataKey, healthData);
        
        console.log(`已从医疗卡同步${syncCount}项体征信息到健康数据`);
        
        // 只有当数据发生变化时才显示提示
        if (hasDataChanged) {
          wx.showToast({
            title: `已同步${syncCount}项体征数据`,
            icon: 'success',
            duration: 2000
          });
        } else {
          console.log('健康数据与医疗卡数据一致，无需提示');
        }
        
        // 重新加载健康数据显示
        this.loadHealthDataDisplay();
      } else {
        console.log('医疗卡中的体征数据格式不正确或为空');
        // 只有在首次检查时才提示数据格式错误
        if (originalHealthData.length === 0) {
          wx.showToast({
            title: '体征数据格式不正确，请检查医疗卡中的数据',
            icon: 'none',
            duration: 3000
          });
        }
      }
    } catch (error) {
      console.error('同步医疗卡体征信息失败:', error);
    }
  },

  // 比较健康数据是否发生变化
  compareHealthData(originalData, newData) {
    // 如果原数据为空，新数据不为空，则认为有变化
    if (originalData.length === 0 && newData.length > 0) {
      return true;
    }
    
    // 如果数据长度不同，则认为有变化
    if (originalData.length !== newData.length) {
      return true;
    }
    
    // 比较每个数据项的关键字段
    for (let i = 0; i < newData.length; i++) {
      const newItem = newData[i];
      const originalItem = originalData.find(item => item.type === newItem.type);
      
      if (!originalItem) {
        // 新增了数据项
        return true;
      }
      
      // 比较关键字段：值、更新时间
      if (originalItem.value !== newItem.value || 
          originalItem.lastUpdate !== newItem.lastUpdate) {
        return true;
      }
      
      // 对于血压数据，还需要比较收缩压和舒张压
      if (newItem.type === 'bloodPressure') {
        if (originalItem.systolic !== newItem.systolic || 
            originalItem.diastolic !== newItem.diastolic) {
          return true;
        }
      }
    }
    
    // 所有数据都相同
    return false;
  },

  // 重新加载健康数据显示（不重新同步医疗卡数据）
  loadHealthDataDisplay() {
    try {
      // 获取当前用户信息
      const userLoginInfo = wx.getStorageSync('userLoginInfo');
      if (!userLoginInfo || (!userLoginInfo.openId && !userLoginInfo.openid)) {
        console.log('用户未登录，使用默认健康数据');
        return;
      }
      
      const userId = userLoginInfo.openId || userLoginInfo.openid;
      const userHealthDataKey = `userHealthData_${userId}`;
      
      // 加载用户专属的健康数据
      const savedHealthData = wx.getStorageSync(userHealthDataKey);
      if (savedHealthData && savedHealthData.length > 0) {
        // 转换数据格式以适配页面显示
        const healthItems = savedHealthData.map(item => ({
          name: item.name,
          value: item.value,
          unit: item.unit,
          icon: item.icon || this.getHealthDataIcon(item.type),
          type: item.type,
          status: item.status || 'normal',
          statusText: item.statusText || '正常',
          normalRange: item.normalRange || this.getNormalRange(item.type),
          // chartData已移除
          lastUpdate: item.lastUpdate,
          trend: 'stable'
        }));
        
        this.setData({
          'healthData.items': healthItems,
          'healthData.lastUpdate': this.formatUpdateTime(savedHealthData[0].lastUpdate),
          'healthData.todayStatus': 'good',
          'healthData.todayStatusText': '数据已同步',
          'healthData.weekTrend': '来自医疗卡'
        });
        
        console.log('健康数据显示已更新:', healthItems);
      } else {
        // 如果没有用户专属数据，显示空状态
        this.setData({
          'healthData.items': [],
          'healthData.lastUpdate': '暂无数据',
          'healthData.todayStatus': 'unknown',
          'healthData.todayStatusText': '暂无数据',
          'healthData.weekTrend': '暂无数据'
        });
      }
      
      // 更新健康状态
      this.updateHealthStatus();
    } catch (error) {
      console.error('加载健康数据显示失败:', error);
    }
  },

  // 更新或添加健康记录
  updateOrAddHealthRecord(healthData, newRecord) {
    const existingIndex = healthData.findIndex(item => item.type === newRecord.type);
    
    if (existingIndex >= 0) {
      // 如果记录存在，检查是否需要更新
      const existingRecord = healthData[existingIndex];
      const existingTime = new Date(existingRecord.lastUpdate || 0);
      const newTime = new Date(newRecord.lastUpdate);
      
      // 只有新数据更新时间更晚，或者来源是医疗卡时才更新
      if (newTime >= existingTime || newRecord.source === 'medical_card') {
        healthData[existingIndex] = {
          ...existingRecord,
          ...newRecord,
          icon: existingRecord.icon || this.getHealthDataIcon(newRecord.type),
          normalRange: existingRecord.normalRange || this.getNormalRange(newRecord.type),
          // chartData已移除
        };
      }
    } else {
      // 如果记录不存在，添加新记录
      healthData.push({
        ...newRecord,
        icon: this.getHealthDataIcon(newRecord.type),
        normalRange: this.getNormalRange(newRecord.type),
        // chartData已移除
        status: 'normal',
        statusText: '正常'
      });
    }
  },

  // 获取健康数据图标
  getHealthDataIcon(type) {
    const icons = {
      bloodPressure: '🩸',
      heartRate: '💓',
      bloodSugar: '🍯',
      weight: '⚖️',
      temperature: '🌡️'
    };
    return icons[type] || '📊';
  },

  // 获取正常范围
  getNormalRange(type) {
    const ranges = {
      bloodPressure: '90-140/60-90 mmHg',
      heartRate: '60-100 次/分',
      bloodSugar: '3.9-6.1 mmol/L',
      weight: '根据BMI计算',
      temperature: '36.1-37.2 °C'
    };
    return ranges[type] || '请咨询医生';
  },

  // 查看健康数据详情
  // viewHealthDetail方法已禁用 - 健康数据现在为只读状态
  // viewHealthDetail(e) {
  //   const type = e.currentTarget.dataset.type;
  //   
  //   wx.showToast({
  //     title: `查看${type}详情`,
  //     icon: 'none'
  //   });
  //   
  //   // TODO: 跳转到健康数据详情页面
  //   // wx.navigateTo({
  //   //   url: `/pages/health-detail/health-detail?type=${type}`
  //   // });
  // },

  // 保存用户专属的健康数据
  saveUserHealthData(healthData) {
    try {
      const userLoginInfo = wx.getStorageSync('userLoginInfo');
      if (!userLoginInfo || (!userLoginInfo.openId && !userLoginInfo.openid)) {
        console.error('用户未登录，无法保存健康数据');
        return false;
      }
      
      const userId = userLoginInfo.openId || userLoginInfo.openid;
      const userHealthDataKey = `userHealthData_${userId}`;
      
      // 添加时间戳
      const dataToSave = {
        ...healthData,
        lastUpdateTime: Date.now(),
        userId: userId
      };
      
      wx.setStorageSync(userHealthDataKey, JSON.stringify(dataToSave));
      console.log('用户健康数据保存成功:', userId);
      return true;
    } catch (error) {
      console.error('保存用户健康数据失败:', error);
      return false;
    }
  },

  // 保存用户专属的健康记录
  saveUserHealthRecord(record) {
    try {
      const userLoginInfo = wx.getStorageSync('userLoginInfo');
      if (!userLoginInfo || (!userLoginInfo.openId && !userLoginInfo.openid)) {
        console.error('用户未登录，无法保存健康记录');
        return false;
      }
      
      const userId = userLoginInfo.openId || userLoginInfo.openid;
      const userHealthRecordsKey = `healthRecords_${userId}`;
      
      // 获取现有记录
      const existingRecords = wx.getStorageSync(userHealthRecordsKey) || [];
      const records = Array.isArray(existingRecords) ? existingRecords : [];
      
      // 添加新记录
      const newRecord = {
        ...record,
        id: Date.now(),
        date: new Date().toISOString(),
        userId: userId
      };
      
      records.push(newRecord);
      
      // 保存更新后的记录
      wx.setStorageSync(userHealthRecordsKey, records);
      console.log('用户健康记录保存成功:', userId);
      return true;
    } catch (error) {
      console.error('保存用户健康记录失败:', error);
      return false;
    }
  },

  // 创建测试医疗卡数据（如果不存在）
  createTestMedicalDataIfNeeded() {
    try {
      const existingMedicalInfo = wx.getStorageSync('medicalInfo');
      if (existingMedicalInfo) {
        console.log('医疗卡数据已存在，跳过创建测试数据');
        return;
      }

      // 创建测试医疗卡数据
      const testMedicalData = {
        basicInfo: {
          name: '张三',
          gender: '男',
          age: '35',
          idCard: '110101198801011234',
          phone: '13800138000',
          emergencyContact: '李四',
          emergencyPhone: '13900139000',
          aboBloodType: 'A',
          rhBloodType: 'Rh阳',
          height: '175',
          weight: '70'
        },
        vitalSigns: {
          bloodPressure: '125/85',
          heartRate: '72',
          bloodSugar: '5.6',
          updateTime: new Date().toISOString().split('T')[0]
        },
        medicalHistory: {
          allergies: '青霉素过敏',
          chronicDiseases: '高血压',
          surgicalHistory: '无',
          familyHistory: '父亲有糖尿病史',
          currentMedications: '降压药（每日一次）'
        },
        createTime: new Date().toISOString(),
        lastUpdateTime: new Date().toISOString()
      };

      // 保存测试数据
      wx.setStorageSync('medicalInfo', JSON.stringify(testMedicalData));
      console.log('已创建测试医疗卡数据');
      
      // 显示提示信息
      wx.showToast({
        title: '已创建测试医疗卡数据，可体验健康数据同步功能',
        icon: 'none',
        duration: 3000
      });
      
    } catch (error) {
      console.error('创建测试医疗卡数据失败:', error);
    }
  },

  // 退出登录
  handleLogout() {
    wx.removeStorageSync('token');
    this.setData({
      hasUserInfo: false,
      userInfo: {},
      isLoggedIn: false
    });
    wx.showToast({
      title: '已退出登录',
      icon: 'none'
    });
  },

  clearUserInfo() {
    wx.showModal({
      title: '确认操作',
      content: '您确定要清除所有个人信息吗？此操作将删除您的本地和云端数据，且不可逆。',
      success: (res) => {
        if (res.confirm) {
          // 立即清除本地医疗信息，防止再次加载
          wx.removeStorageSync('medicalInfo');
          
          wx.showLoading({
            title: '正在清除...',
          });
    
          // 调用云函数删除云端数据
          wx.cloud.callFunction({
            name: 'deleteUserData',
            data: {
              medicalInfoId: this.data.medicalInfo ? this.data.medicalInfo._id : null
            },
            success: (res) => {
              console.log('云端数据删除成功', res);
              
              // 清除本地医疗信息与健康数据缓存，但保留头像和昵称（不清除 userInfo）
              wx.removeStorageSync('medicalInfo');
              
              const userLoginInfo = wx.getStorageSync('userLoginInfo');
              if (userLoginInfo && (userLoginInfo.openId || userLoginInfo.openid)) {
                const userId = userLoginInfo.openId || userLoginInfo.openid;
                wx.removeStorageSync(`userHealthData_${userId}`);
                wx.removeStorageSync(`healthRecords_${userId}`);
              }
    
              // 标记数据已被清除，供首页 onShow 检查，避免立刻云端加载
              wx.setStorageSync('dataCleared', true);
    
              // 保留已登录用户的头像和昵称：不重置 userInfo/hasUserInfo
              this.setData({
                medicalInfo: null,
                healthData: defaultHealthData,
                userStats: {
                  creationDate: 'N/A',
                  daysSinceCreation: 0,
                  recordCount: 0,
                  lastRecordDate: 'N/A'
                },
              });
    
              wx.hideLoading();
              wx.showToast({
                title: '个人信息已清除',
                icon: 'success'
              });
    
              // 通知首页刷新（首页会依据 dataCleared 标记显示空态）
              const pages = getCurrentPages();
              const homePage = pages.find(p => p.route === 'pages/index/index');
              if (homePage) {
                homePage.loadMedicalInfo(true); // 强制刷新
              }
    
            },
            fail: (err) => {
              wx.hideLoading();
              wx.showToast({
                title: '清除失败，请稍后重试',
                icon: 'none'
              });
              console.error('调用deleteUserData云函数失败', err);
            }
          });
        }
      }
    });
  }
});