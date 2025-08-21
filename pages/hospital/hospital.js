// hospital.js - 我的医院页面
Page({
  data: {
    doctorInfo: null,
    loading: false,
    hasDoctor: false,
    initialized: false
  },

  onLoad() {
    // 同步加载数据，避免闪烁
    this.loadDoctorInfoSync();
  },

  onShow() {
    // 只有在已初始化后才重新加载
    if (this.data.initialized) {
      this.loadDoctorInfoSync();
    }
  },

  // 同步加载主治医生信息，避免闪烁
  loadDoctorInfoSync() {
    try {
      // 从本地存储获取医疗信息
      const medicalInfo = wx.getStorageSync('medicalInfo');
      
      if (medicalInfo) {
        const info = JSON.parse(medicalInfo);
        const doctorData = info.contacts && info.contacts.doctor;
        
        if (doctorData && doctorData.name) {
          this.setData({
            doctorInfo: {
              name: doctorData.name || '',
              hospital: doctorData.hospital || '',
              department: doctorData.department || '',
              phone: doctorData.phone || ''
            },
            hasDoctor: true,
            loading: false,
            initialized: true
          });
        } else {
          this.setData({
            hasDoctor: false,
            loading: false,
            initialized: true
          });
        }
      } else {
        this.setData({
          hasDoctor: false,
          loading: false,
          initialized: true
        });
      }
    } catch (error) {
      console.error('加载医生信息失败:', error);
      this.setData({
        hasDoctor: false,
        loading: false
      });
      wx.showToast({
        title: '加载失败',
        icon: 'error'
      });
    }
  },

  // 拨打电话
  makePhoneCall() {
    const { doctorInfo } = this.data;
    if (!doctorInfo || !doctorInfo.phone) {
      wx.showToast({
        title: '暂无联系电话',
        icon: 'none'
      });
      return;
    }

    wx.makePhoneCall({
      phoneNumber: doctorInfo.phone,
      fail: (err) => {
        console.error('拨打电话失败:', err);
        wx.showToast({
          title: '拨打失败',
          icon: 'error'
        });
      }
    });
  },

  // 编辑医生信息（跳转到医疗卡编辑页面的联系人标签）
  editDoctorInfo() {
    wx.navigateTo({
      url: '/pages/medical-card/edit-card?tab=contacts'
    });
  },

  // 添加医生信息
  addDoctorInfo() {
    wx.navigateTo({
      url: '/pages/medical-card/edit-card?tab=contacts'
    });
  },

  // 复制电话号码
  copyPhone() {
    const { doctorInfo } = this.data;
    if (!doctorInfo || !doctorInfo.phone) {
      wx.showToast({
        title: '暂无联系电话',
        icon: 'none'
      });
      return;
    }

    wx.setClipboardData({
      data: doctorInfo.phone,
      success: () => {
        wx.showToast({
          title: '已复制电话',
          icon: 'success'
        });
      },
      fail: () => {
        wx.showToast({
          title: '复制失败',
          icon: 'error'
        });
      }
    });
  }
});