// scan-result.js
Page({
  data: {
    medicalInfo: null,
    scanResult: '',
    isLoading: true,
    emergencyActions: [
      { id: 'call', name: '紧急呼叫', icon: '📞' },
      { id: 'message', name: '发送消息', icon: '💬' },
      { id: 'navigate', name: '导航医院', icon: '🏥' }
    ]
  },
  
  onLoad(options) {
    // 获取扫描结果
    if (options.result) {
      this.setData({
        scanResult: decodeURIComponent(options.result)
      });
      
      // 模拟从服务器获取数据
      this.fetchMedicalInfo();
    } else {
      wx.showToast({
        title: '未获取到扫描结果',
        icon: 'none'
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }
  },
  
  // 模拟从服务器获取数据
  fetchMedicalInfo() {
    wx.showLoading({
      title: '加载中',
    });
    
    // 模拟网络请求延迟
    setTimeout(() => {
      // 使用本地存储的示例数据
      const medicalInfo = wx.getStorageSync('medicalInfo');
      if (medicalInfo) {
        this.setData({
          medicalInfo: JSON.parse(medicalInfo),
          isLoading: false
        });
      } else {
        wx.showToast({
          title: '未找到医疗信息',
          icon: 'none'
        });
      }
      
      wx.hideLoading();
    }, 1500);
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
    wx.navigateBack();
  }
})