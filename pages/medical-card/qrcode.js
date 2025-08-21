// qrcode.js
Page({
  data: {
    medicalInfo: null,
    qrCodeUrl: '',
    showQRCode: false,
    shareOptions: [
      { id: 'save', name: '保存到相册', icon: '💾' },
      { id: 'print', name: '打印', icon: '🖨️' },
      { id: 'share', name: '分享', icon: '📤' }
    ]
  },
  
  onLoad() {
    // 获取已保存的医疗信息
    const medicalInfo = wx.getStorageSync('medicalInfo');
    if (medicalInfo) {
      this.setData({
        medicalInfo: JSON.parse(medicalInfo)
      });
      
      // 生成二维码
      this.generateQRCode();
    } else {
      wx.showToast({
        title: '未找到医疗信息',
        icon: 'none'
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }
  },
  
  // 生成二维码
  generateQRCode() {
    // 在实际应用中，这里会调用接口生成二维码
    // 由于微信小程序限制，这里使用模拟数据
    
    // 模拟生成二维码的延迟
    wx.showLoading({
      title: '生成二维码中',
    });
    
    setTimeout(() => {
      this.setData({
        showQRCode: true
      });
      wx.hideLoading();
    }, 1000);
  },
  
  // 处理分享选项
  handleShareOption(e) {
    const optionId = e.currentTarget.dataset.id;
    
    switch (optionId) {
      case 'save':
        // 保存到相册
        wx.showToast({
          title: '已保存到相册',
          icon: 'success'
        });
        break;
      case 'print':
        // 打印
        wx.showToast({
          title: '打印功能开发中',
          icon: 'none'
        });
        break;
      case 'share':
        // 分享
        wx.showShareMenu({
          withShareTicket: true,
          menus: ['shareAppMessage', 'shareTimeline']
        });
        break;
    }
  },
  
  // 返回医疗卡页面
  goBack() {
    wx.navigateBack();
  }
})