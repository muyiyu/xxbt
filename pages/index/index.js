// pages/index/index.js
const dataUtils = require('../../utils/data');
const { defaultUserMedicalInfo, sampleUserMedicalInfo } = dataUtils;

Page({
  data: {
    userInfo: {},
    hasUserInfo: false,
    medicalInfo: defaultUserMedicalInfo,
    isLoggedIn: false, // 新增：用于跟踪用户登录状态
    age: '', // 计算得到的年龄
    showPrivacy: false,
    privacyContractName: '',
    pendingAction: ''
  },
  
  onLoad(options) {
    // 监听隐私协议被动授权事件（基础库 >= 2.32.3）
    if (wx.onNeedPrivacyAuthorization) {
      wx.onNeedPrivacyAuthorization((resolve, eventInfo) => {
        console.log('触发本次事件的接口是：' + ((eventInfo && eventInfo.referrer) || ''));
        // 弹出开发者自定义的隐私授权弹窗，并保存 resolve 以便同意时回传
        this.resolvePrivacyAuthorization = resolve;
        this.setData({
          showPrivacy: true
        });
      });
    }
    // this.loadMedicalInfo(); // 移除此处的调用
  },

  onShow() {
    // 如果用户刚刚清除了数据，直接重置首页，不进行云端加载
    const dataCleared = wx.getStorageSync('dataCleared');
    if (dataCleared) {
      this.resetHomeStateAfterClear();
      return;
    }
  
    const authUtils = require('../../utils/auth.js');
    authUtils.checkLoginStatus()
      .then(() => {
        this.setData({ isLoggedIn: true });
        this.loadMedicalInfo();
      })
      .catch(() => {
        // 未登录，不进行任何自动登录或静默获取 openid
        this.setData({
          isLoggedIn: false,
          medicalInfo: defaultUserMedicalInfo
        });
        this.loadFromLocalStorage();
      });
  },

  // 加载医疗信息
  loadMedicalInfo() {
    // 清除标记存在时，不进行云端加载，直接重置展示
    const dataCleared = wx.getStorageSync('dataCleared');
    if (dataCleared) {
      this.resetHomeStateAfterClear();
      return;
    }
  
    // 确保云开发已初始化
    if (!wx.cloud) {
      console.error('云开发未初始化');
      this.loadFromLocalStorage(); // 降级到本地数据
      return;
    }
  
    // 尝试从云端加载
    this.loadMedicalInfoFromCloud();
  },

  // 从云端加载医疗信息
  loadMedicalInfoFromCloud() {
    const authUtils = require('../../utils/auth.js');

    // 尝试从云数据库加载
    authUtils.safeCallFunction('loadMedicalInfo', {
      includeVersion: true,
      requestTime: new Date().toISOString()
    }).then(res => {
      if (res.result.success && res.result.data) {
        // 云数据库加载成功
        const medicalInfo = res.result.data;

        // 数据完整性由云函数保证，前端直接处理数据
        // 计算年龄并格式化数据
        const processedData = this.processMedicalData(medicalInfo);

        this.setData({
          medicalInfo: processedData.medicalInfo,
          showEmptyState: false,
          age: processedData.age,
          displayBloodType: processedData.displayBloodType,
          hasData: true,
          lastUpdateTime: medicalInfo.updateTime || new Date().toISOString(),
          dataVersion: medicalInfo.version || '1.0'
        });

        // 同步到本地存储（仅存储非敏感信息）
        try {
          const safeData = this.createSafeLocalData(processedData.medicalInfo);
          wx.setStorageSync('medicalInfo', JSON.stringify(safeData));
        } catch (e) {
          console.warn('本地存储同步失败:', e);
        }

        // 数据加载成功，静默处理

        // 检查数据新鲜度
        this.checkDataFreshness();
      } else {
        // 云数据库没有数据，或数据加载失败
        if (res.result && res.result.message) {
          wx.showToast({
            title: res.result.message,
            icon: 'none'
          });
        }
        this.loadFromLocalStorage();
      }
    }).catch(error => {
      console.error('云函数调用失败:', error);

      // 显示网络错误提示
      wx.showToast({
        title: '网络异常，已加载本地数据',
        icon: 'none',
        duration: 2000
      });

      // 云函数调用失败，从本地存储加载
      this.loadFromLocalStorage();
    });
  },

  // 从本地存储加载医疗信息
  loadFromLocalStorage() {
    const medicalInfo = wx.getStorageSync('medicalInfo');
    if (medicalInfo) {
      try {
        const parsedInfo = JSON.parse(medicalInfo);
        const processedData = this.processMedicalData(parsedInfo);

        this.setData({
          medicalInfo: processedData.medicalInfo,
          age: processedData.age,
          displayBloodType: processedData.displayBloodType
        });

        // 提示用户数据来自本地缓存
        wx.showToast({
          title: '已加载本地数据',
          icon: 'none',
          duration: 1500
        });
      } catch (e) {
        console.error('本地数据解析失败:', e);
        // 清除损坏的本地数据
        wx.removeStorageSync('medicalInfo');
        this.setData({
          medicalInfo: defaultUserMedicalInfo
        });
      }
    } else {
      this.setData({
        medicalInfo: defaultUserMedicalInfo
      });
    }
  },

  // 创建本地存储数据（不脱敏处理）
  createSafeLocalData(medicalInfo) {
    const safeData = JSON.parse(JSON.stringify(medicalInfo));
    
    // 移除加密相关字段
    delete safeData.secureId;
    delete safeData.dataIntegrity;
    delete safeData.encryptedData;
    delete safeData.securityHash;
    
    // 标记为本地数据
    safeData.isLocalData = true;
    safeData.localSaveTime = new Date().toISOString();
    safeData.displayMode = 'full'; // 标记为完整显示模式
    
    return safeData;
  },
  
  // 格式化显示时间
  formatDisplayTime(timeString) {
    if (!timeString) return '未知';
    
    try {
      const date = new Date(timeString);
      const now = new Date();
      const diffMs = now - date;
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      
      if (diffDays === 0) {
        return '今天';
      } else if (diffDays === 1) {
        return '昨天';
      } else if (diffDays < 7) {
        return `${diffDays}天前`;
      } else {
        return date.toLocaleDateString('zh-CN');
      }
    } catch (e) {
      return '未知';
    }
  },
  
  // 检查数据新鲜度
  checkDataFreshness() {
    const lastUpdateTime = this.data.lastUpdateTime;
    if (!lastUpdateTime) return;
    
    const updateDate = new Date(lastUpdateTime);
    const now = new Date();
    const diffDays = (now - updateDate) / (1000 * 60 * 60 * 24);
    
    // 如果数据超过7天未更新，提示用户
    if (diffDays > 7) {
      wx.showModal({
        title: '数据提醒',
        content: '您的医疗信息已超过7天未更新，建议及时更新以确保信息准确性',
        confirmText: '去更新',
        cancelText: '稍后',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: '/pages/medical-card/edit-card'
            });
          }
        }
      });
    }
  },
  


  // 处理医疗数据（格式化和计算年龄）
  processMedicalData(medicalInfo) {
    // 深拷贝数据
    const processedInfo = JSON.parse(JSON.stringify(medicalInfo));
    
    // 计算年龄
    let calculatedAge = '';
    if (processedInfo.basicInfo.calculatedAge) {
      calculatedAge = processedInfo.basicInfo.calculatedAge;
    } else if (processedInfo.basicInfo.birthDate) {
      calculatedAge = this.calculateAge(processedInfo.basicInfo.birthDate);
    } else if (processedInfo.basicInfo.age) {
      calculatedAge = processedInfo.basicInfo.age;
    }
    
    // 格式化各种数据
    if (processedInfo.basicInfo.bloodType) {
      processedInfo.basicInfo.bloodType = this.formatBloodType(processedInfo.basicInfo.bloodType);
    }
    
    // 添加格式化后的血型显示
    processedInfo.displayBloodType = this.formatBloodTypeDisplay(processedInfo);
    if (processedInfo.basicInfo.weight) {
      processedInfo.basicInfo.weight = this.formatWeight(processedInfo.basicInfo.weight);
    }
    if (processedInfo.basicInfo.height) {
      processedInfo.basicInfo.height = this.formatHeight(processedInfo.basicInfo.height);
    }
    if (processedInfo.vitalSigns && processedInfo.vitalSigns.bloodPressure) {
      processedInfo.vitalSigns.bloodPressure = this.formatBloodPressure(processedInfo.vitalSigns.bloodPressure);
    }
    if (processedInfo.vitalSigns && processedInfo.vitalSigns.heartRate) {
      processedInfo.vitalSigns.heartRate = this.formatHeartRate(processedInfo.vitalSigns.heartRate);
    }
    if (processedInfo.vitalSigns && processedInfo.vitalSigns.bloodSugar) {
      processedInfo.vitalSigns.bloodSugar = this.formatBloodSugar(processedInfo.vitalSigns.bloodSugar);
    }
    
    return {
      medicalInfo: processedInfo,
      age: calculatedAge,
      displayBloodType: processedInfo.displayBloodType
    };
  },
  
  // 计算年龄的方法 - 兼容直接存储的年龄值和出生日期
  calculateAge(birthDateStr) {
    // 仅根据传入的出生日期或直接的年龄字符串计算，不读取页面状态
    if (!birthDateStr) {
      return '';
    }
    try {
      const birthDate = new Date(birthDateStr);
      if (isNaN(birthDate.getTime())) {
        const maybeAge = parseInt(birthDateStr, 10);
        return isNaN(maybeAge) ? '' : maybeAge;
      }
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      return age;
    } catch (e) {
      return '';
    }
  },

  // 格式化血型显示（支持新格式）
  formatBloodTypeDisplay(medicalInfo) {
    // 如果有新格式的血型字段
    if (medicalInfo.basicInfo && medicalInfo.basicInfo.aboBloodType) {
      const aboType = medicalInfo.basicInfo.aboBloodType || '';
      const rhType = medicalInfo.basicInfo.rhBloodType || '';
      
      // 如果ABO血型为未知，直接返回---
      if (aboType === '未知') {
        return '---';
      }
      
      if (aboType && rhType && rhType !== '未知') {
        return `${aboType}型${rhType}性`;
      } else if (aboType) {
        return `${aboType}型`;
      }
    }
    
    // 兼容旧格式的血型字段
    if (medicalInfo.basicInfo && medicalInfo.basicInfo.bloodType) {
      return this.formatBloodType(medicalInfo.basicInfo.bloodType);
    }
    
    // 如果都没有，返回默认值
    return '--';
  },
  
  // 血型格式化处理
  formatBloodType(bloodType) {
    // 去除首尾空格
    bloodType = bloodType.trim();
    
    // 如果为空，直接返回
    if (!bloodType) return bloodType;
    
    // 转换为大写
    bloodType = bloodType.toUpperCase();
    
    // 常见血型类型
    var bloodTypes = ['A', 'B', 'AB', 'O'];
    var rhTypes = ['RH+', 'RH-', 'RH阳性', 'RH阴性'];
    
    // 检查是否已包含"型"字
    if (bloodType.indexOf('型') > -1) {
      return bloodType;
    }
    
    // 检查是否为常见血型缩写
    for (var i = 0; i < bloodTypes.length; i++) {
      var type = bloodTypes[i];
      if (bloodType === type) {
        return bloodType + '型';
      }
    }
    
    // 检查是否包含RH因子信息
    for (var j = 0; j < rhTypes.length; j++) {
      var rhType = rhTypes[j];
      if (bloodType.indexOf(rhType) > -1) {
        // 如果包含RH因子信息但不包含基础血型，则不添加"型"字
        for (var k = 0; k < bloodTypes.length; k++) {
          var baseType = bloodTypes[k];
          if (bloodType.indexOf(baseType) > -1) {
            // 找到基础血型位置
            var index = bloodType.indexOf(baseType);
            // 如果基础血型后面没有"型"字，则添加
            if (bloodType.charAt(index + baseType.length) !== '型') {
              return bloodType.substring(0, index + baseType.length) + '型' + bloodType.substring(index + baseType.length);
            }
          }
        }
      }
    }
    
    // 其他情况，如果不包含"型"字，则添加
    return bloodType + '型';
  },
  
  // 体重格式化处理
  formatWeight(weight) {
    // 去除首尾空格
    weight = weight.trim();
    
    // 如果为空，直接返回
    if (!weight) return weight;
    
    // 检查是否已包含单位
    if (weight.indexOf('kg') > -1 || weight.indexOf('千克') > -1 || weight.indexOf('公斤') > -1) {
      return weight;
    }
    
    // 尝试提取数字部分
    var numericPart = parseFloat(weight);
    if (!isNaN(numericPart)) {
      // 如果是纯数字，添加单位
      return weight + 'kg';
    }
    
    // 其他情况，直接返回原值
    return weight;
  },
  
  // 身高格式化处理
  formatHeight(height) {
    // 去除首尾空格
    height = height.trim();
    
    // 如果为空，直接返回
    if (!height) return height;
    
    // 检查是否已包含单位
    if (height.indexOf('cm') > -1 || height.indexOf('厘米') > -1) {
      return height;
    }
    
    // 尝试提取数字部分
    var numericPart = parseFloat(height);
    if (!isNaN(numericPart)) {
      // 如果是纯数字，添加单位
      return height + 'cm';
    }
    
    // 其他情况，直接返回原值
    return height;
  },
  
  // 血压格式化处理
  formatBloodPressure(bloodPressure) {
    // 去除首尾空格
    bloodPressure = bloodPressure.trim();
    
    // 如果为空，直接返回
    if (!bloodPressure) return bloodPressure;
    
    // 检查是否已包含单位
    if (bloodPressure.indexOf('mmHg') > -1) {
      return bloodPressure;
    }
    
    // 检查是否是常见的血压格式（如120/80）
    if (/^\d+\/\d+$/.test(bloodPressure)) {
      return bloodPressure + ' mmHg';
    }
    
    // 检查是否只包含数字和常见分隔符
    if (/^[\d\s\/\-\.]+$/.test(bloodPressure)) {
      return bloodPressure + ' mmHg';
    }
    
    // 其他情况，直接返回原值
    return bloodPressure;
  },
  
  // 心率格式化处理
  formatHeartRate(heartRate) {
    // 去除首尾空格
    heartRate = heartRate.trim();
    
    // 如果为空，直接返回
    if (!heartRate) return heartRate;
    
    // 检查是否已包含单位
    if (heartRate.indexOf('次/分') > -1 || heartRate.indexOf('bpm') > -1) {
      return heartRate;
    }
    
    // 尝试提取数字部分
    var numericPart = parseFloat(heartRate);
    if (!isNaN(numericPart)) {
      // 如果是纯数字，添加单位
      return heartRate + ' 次/分';
    }
    
    // 其他情况，直接返回原值
    return heartRate;
  },
  
  // 血糖格式化处理
  formatBloodSugar(bloodSugar) {
    // 去除首尾空格
    bloodSugar = bloodSugar.trim();
    
    // 如果为空，直接返回
    if (!bloodSugar) return bloodSugar;
    
    // 检查是否已包含单位
    if (bloodSugar.indexOf('mmol/L') > -1) {
      return bloodSugar;
    }
    
    // 尝试提取数字部分
    var numericPart = parseFloat(bloodSugar);
    if (!isNaN(numericPart)) {
      // 如果是纯数字，添加单位
      return bloodSugar + ' mmol/L';
    }
    
    // 其他情况，直接返回原值
    return bloodSugar;
  },
  
  // 创建新医疗卡
  createNewCard() {
    wx.navigateTo({
      url: '/pages/medical-card/edit-card'
    });
  },
  
  editCard() {
    // 跳转到编辑页面前进行登录与隐私协议检查
    if (!this.data.isLoggedIn) {
      wx.showModal({
        title: '需要登录',
        content: '请前往“我的”页面手动登录后再编辑医疗卡',
        confirmText: '去登录',
        cancelText: '取消',
        success: (res) => {
          if (res.confirm) {
            wx.switchTab({ url: '/pages/profile/profile' });
          }
        }
      });
      return;
    }
    // 无论隐私状态如何，点击即弹出隐私弹窗
    this.setData({
      showPrivacy: true,
      pendingAction: 'editCard'
    });
    // 可选：显示隐私协议名称
    if (typeof wx.getPrivacySetting === 'function') {
      wx.getPrivacySetting({
        success: (res) => {
          this.setData({
            privacyContractName: (res && res.privacyContractName) ? res.privacyContractName : '《小程序用户隐私保护指引》'
          });
        },
        fail: () => {
          this.setData({ privacyContractName: '《小程序用户隐私保护指引》' });
        }
      });
    } else {
      this.setData({ privacyContractName: '《小程序用户隐私保护指引》' });
    }
    // 主动模拟隐私接口调用以获取被动监听的 resolve（如基础库支持）
    if (typeof wx.requirePrivacyAuthorize === 'function') {
      try { wx.requirePrivacyAuthorize(); } catch (e) {}
    }
  },
  
  showQRCode() {
    // 跳转到二维码页面
    wx.navigateTo({
      url: '/pages/medical-card/qrcode'
    });
  },
  
  // 创建紧急医疗卡
  createEmergencyCard() {
    wx.navigateTo({
      url: '/pages/medical-card/emergency-card'
    });
  },

  // 扫描二维码
  scanQRCode() {
    wx.scanCode({
      success: (res) => {
        console.log('扫描结果:', res.result);
        // 跳转到扫描结果页面
        wx.navigateTo({
          url: `/pages/medical-card/scan-result?result=${encodeURIComponent(res.result)}`
        });
      },
      fail: (err) => {
        console.error('扫描失败:', err);
        wx.showToast({
          title: '扫描失败',
          icon: 'none'
        });
      }
    });
  },

  // 拨打联系人电话
  callContact(e) {
    const phone = e.currentTarget.dataset.phone;
    if (phone) {
      wx.makePhoneCall({
        phoneNumber: phone,
        fail: () => {
          wx.showToast({
            title: '拨号失败',
            icon: 'none'
          });
        }
      });
    }
  },

  // 跳转到测试页面
  goToTest() {
    wx.navigateTo({
      url: '/pages/test/test'
    });
  },

  // 清除后的首页重置逻辑：清空派生显示变量并展示空状态
  handleOpenPrivacyContract() {
    wx.openPrivacyContract({
      success: () => {},
      fail: () => {},
      complete: () => {}
    });
  },

  handleAgreePrivacyAuthorization() {
    // 用户点击同意按钮后，通知平台已同意（如果存在被动监听的 resolve）
    if (this.resolvePrivacyAuthorization) {
      try {
        this.resolvePrivacyAuthorization({ buttonId: 'agree-btn', event: 'agree' });
      } catch (e) {}
      this.resolvePrivacyAuthorization = null;
    }
    // 用户已同意隐私协议，执行待处理操作
    const action = this.data.pendingAction;
    this.setData({ showPrivacy: false, pendingAction: '' });
    if (action === 'editCard') {
      wx.navigateTo({ url: '/pages/medical-card/edit-card' });
    }
  },

  handleDisagreePrivacyAuthorization() {
    // 用户点击拒绝
    if (this.resolvePrivacyAuthorization) {
      try {
        this.resolvePrivacyAuthorization({ event: 'disagree' });
      } catch (e) {}
      this.resolvePrivacyAuthorization = null;
    }
    // 关闭弹窗并返回首页
    this.setData({ showPrivacy: false, pendingAction: '' });
    wx.switchTab({ url: '/pages/index/index' });
  },
  resetHomeStateAfterClear() {
    this.setData({
      isLoggedIn: false,
      medicalInfo: defaultUserMedicalInfo,
      age: '--',
      displayBloodType: '--',
      hasData: false,
      showEmptyState: true,
      lastUpdateTime: '',
      dataVersion: ''
    });
  }
})