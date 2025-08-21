// scan-result.js
Page({
  data: {
    medicalInfo: null,
    scanResult: '',
    isLoading: true,
    qrInfo: null,
    emergencyActions: [
      { id: 'call', name: '紧急呼叫', icon: '📞' },
      { id: 'message', name: '发送消息', icon: '💬' },
      { id: 'navigate', name: '导航医院', icon: '🏥' }
    ]
  },
  
  onLoad(options) {
    let qrId = null;
    
    // 处理不同来源的qrId参数
    if (options.qr) {
      // 直接传递的qr参数
      qrId = options.qr;
    } else if (options.scene) {
      // 微信扫一扫小程序码传递的scene参数
      // 需要将连字符还原为下划线，因为scene参数中的下划线被替换为了连字符
      qrId = options.scene.replace(/-/g, '_');
    } else if (options.result) {
      // 小程序内扫码传递的result参数
      try {
        const decodedResult = decodeURIComponent(options.result);
        // 检查数据类型，确保是字符串才进行JSON解析
        if (typeof decodedResult === 'string') {
          const qrContent = JSON.parse(decodedResult);
          qrId = qrContent.id;
        } else {
          qrId = options.result;
        }
      } catch (error) {
        console.warn('解析扫码结果失败:', error);
        qrId = options.result;
      }
    }
    
    console.log('scan-result页面接收到的参数:', options);
    console.log('解析出的qrId:', qrId);
    
    if (qrId) {
      this.setData({
        scanResult: qrId
      });
      
      this.fetchMedicalInfo(qrId);
    } else {
      wx.showToast({
        title: '未获取到扫描结果',
        icon: 'none'
      });
      setTimeout(() => {
        this.safeBack();
      }, 1500);
    }
  },
  
  fetchMedicalInfo(qrId) {
    wx.showLoading({
      title: '解析中',
    });
    
    const authUtils = require('../../utils/auth.js');
    
    const callData = {
      qrId: qrId,
      accessType: 'scan'
    };
    
    authUtils.safeCallFunction('parseQRCode', callData)
      .then(res => {
        wx.hideLoading();
        
        if (res.result && res.result.success) {
          const medicalInfo = res.result.data.medicalInfo;
          const displayBloodType = this.formatBloodTypeDisplay(medicalInfo);
          
          this.setData({
            medicalInfo: medicalInfo,
            displayBloodType: displayBloodType,
            isLoading: false,
            qrInfo: res.result.data
          });
        } else {
          const errorMsg = (res.result && res.result.error) || (res.result && res.result.message) || '解析失败';
          wx.showToast({
            title: errorMsg,
            icon: 'none'
          });
          setTimeout(() => {
            this.safeBack();
          }, 1500);
        }
      })
      .catch(err => {
        wx.hideLoading();
        console.error('云函数调用失败:', err);
        
        let errorMsg = '网络错误，请重试';
        if (err.message && err.message.includes('登录')) {
          errorMsg = '用户登录失败，请重试';
        }
        
        wx.showToast({
          title: errorMsg,
          icon: 'none'
        });
        setTimeout(() => {
          this.safeBack();
        }, 1500);
      });
  },
  
  // 格式化血型显示
  formatBloodTypeDisplay(medicalInfo) {
    if (!medicalInfo || !medicalInfo.basicInfo) {
      return '---';
    }
    
    const basicInfo = medicalInfo.basicInfo;
    
    // 优先使用新的分离字段
    if (basicInfo.aboBloodType || basicInfo.rhBloodType) {
      const abo = basicInfo.aboBloodType || '';
      const rh = basicInfo.rhBloodType || '';
      
      // 如果ABO血型为未知，直接返回---
      if (abo === '未知') {
        return '---';
      }
      
      if (abo && rh) {
        return `${abo}${rh}`;
      } else if (abo) {
        return abo;
      } else if (rh) {
        return rh;
      }
    }
    
    // 兼容旧的bloodType字段
    if (basicInfo.bloodType) {
      return basicInfo.bloodType;
    }
    
    return '---';
  },
  
  // 处理紧急操作
  handleEmergencyAction(e) {
    const actionId = e.currentTarget.dataset.id;
    const { medicalInfo } = this.data;
    
    switch (actionId) {
      case 'call':
        // 拨打紧急联系人电话
        if (medicalInfo && medicalInfo.contacts && medicalInfo.contacts.primary) {
          wx.makePhoneCall({
            phoneNumber: medicalInfo.contacts.primary.phone,
            fail: () => {
              wx.showToast({
                title: '拨号失败',
                icon: 'none'
              });
            }
          });
        }
        break;
      case 'message':
        // 发送消息
        wx.showToast({
          title: '消息功能开发中',
          icon: 'none'
        });
        break;
      case 'navigate':
        // 导航到医院
        wx.showToast({
          title: '导航功能开发中',
          icon: 'none'
        });
        break;
    }
  },
  
  // 返回上一页
  goBack() {
    this.safeBack();
  },
  
  // 安全返回，避免页面栈不足时返回失败
  safeBack() {
    try {
      const pages = getCurrentPages();
      if (pages && pages.length > 1) {
        wx.navigateBack();
      } else {
        wx.switchTab({ url: '/pages/index/index' });
      }
    } catch (e) {
      wx.switchTab({ url: '/pages/index/index' });
    }
  }
})