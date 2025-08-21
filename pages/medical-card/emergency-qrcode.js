// emergency-qrcode.js
Page({
  data: {
    emergencyInfo: null,
    qrCodeUrl: '/static/images/placeholder.png' // 默认占位图
  },
  
  onLoad() {
    // 获取紧急医疗信息
    const emergencyInfo = wx.getStorageSync('emergencyInfo');
    if (emergencyInfo) {
      const parsedInfo = JSON.parse(emergencyInfo);
      this.setData({
        emergencyInfo: parsedInfo
      });
      
      // 生成二维码
      this.generateQRCode(parsedInfo);
    } else {
      wx.showToast({
        title: '未找到紧急医疗信息',
        icon: 'none'
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }
  },
  
  // 生成二维码
  generateQRCode(info) {
    // 在实际应用中，这里会调用后端API生成二维码
    // 这里使用模拟数据
    
    // 模拟生成二维码的延迟
    wx.showLoading({
      title: '生成二维码中',
    });
    
    setTimeout(() => {
      // 实际应用中，这里会设置真实的二维码URL
      this.setData({
        qrCodeUrl: '/static/images/placeholder.png'
      });
      wx.hideLoading();
    }, 1000);
  },
  
  // 保存到相册
  saveToAlbum() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
    
    // 实际应用中，这里会实现保存二维码到相册的功能
    // wx.saveImageToPhotosAlbum({
    //   filePath: 'path/to/qrcode.png',
    //   success: () => {
    //     wx.showToast({
    //       title: '保存成功',
    //       icon: 'success'
    //     });
    //   },
    //   fail: () => {
    //     wx.showToast({
    //       title: '保存失败',
    //       icon: 'none'
    //     });
    //   }
    // });
  },
  
  // 打印二维码
  printQRCode() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
    
    // 实际应用中，这里会实现打印二维码的功能
  },
  
  // 返回上一页
  navigateBack() {
    wx.navigateBack();
  },
  
  // 分享功能
  onShareAppMessage() {
    return {
      title: '紧急医疗信息卡',
      path: '/pages/medical-card/emergency-card',
      imageUrl: '/static/images/placeholder.png'
    };
  }
});