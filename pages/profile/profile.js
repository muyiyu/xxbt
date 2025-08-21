// profile.js
Page({
  data: {
    userInfo: {
      avatarUrl: '/static/images/placeholder.png',
      nickName: '微信用户',
      role: '患者'
    },
    hasUserInfo: false,
    canIUseGetUserProfile: false,
    // 患者快捷帮助功能
    quickActions: [
      { id: 1, icon: '💬', name: '在线咨询', badge: 0 },
      { id: 2, icon: '🏥', name: '预约挂号', badge: 0 },
      { id: 3, icon: '📊', name: '报告查询', badge: 0 },
      { id: 4, icon: '💊', name: '用药提醒', badge: 2 },
      { id: 5, icon: '🚑', name: '紧急求助', badge: 0 }
    ],
    // 健康数据
    healthData: {
      lastUpdate: '今天 08:30',
      items: [
        { name: '血压', value: '125/85', unit: 'mmHg', trend: 'stable' },
        { name: '血糖', value: '5.6', unit: 'mmol/L', trend: 'down' },
        { name: '体重', value: '68', unit: 'kg', trend: 'up' }
      ]
    },
    // 其他功能菜单
    menuList: [
      { id: 1, icon: '👨‍⚕️', name: '我的医生', badge: 0 },
      { id: 2, icon: '🔔', name: '消息通知', badge: 3 },
      { id: 3, icon: '🏥', name: '我的医院', badge: 0 },
      { id: 4, icon: '📝', name: '健康记录', badge: 0 },
      { id: 5, icon: '⚙️', name: '设置', badge: 0 }
    ]
  },
  
  onLoad() {
    if (wx.getUserProfile) {
      this.setData({
        canIUseGetUserProfile: true
      })
    }
    
    // 检查是否有保存的医疗信息
    const medicalInfo = wx.getStorageSync('medicalInfo');
    if (medicalInfo) {
      const info = JSON.parse(medicalInfo);
      // 更新用户信息
      this.setData({
        'userInfo.nickName': info.basicInfo.name || '微信用户',
        hasUserInfo: true
      });
    }
  },
  
  getUserProfile() {
    wx.getUserProfile({
      desc: '用于完善患者资料',
      success: (res) => {
        this.setData({
          userInfo: {
            ...this.data.userInfo,
            avatarUrl: res.userInfo.avatarUrl,
            nickName: res.userInfo.nickName
          },
          hasUserInfo: true
        })
      }
    })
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
          wx.navigateTo({
            url: '/pages/message/message'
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
      url: '/pages/medical-card/medical-card'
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
    // 在实际应用中，这里可能需要跳转到对应的功能页面
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  }
})