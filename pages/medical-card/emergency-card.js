// emergency-card.js
Page({
  data: {
    // 紧急医疗信息
    emergencyInfo: {
      name: '',
      gender: '',
      age: '',
      bloodType: '',
      allergies: [],
      mainDiagnosis: [],
      medications: [],
      contact: {
        name: '',
        relation: '',
        phone: ''
      }
    },
    // 选中的字段
    selectedFields: {
      name: true,
      gender: true,
      age: true,
      bloodType: true,
      allergies: true,
      mainDiagnosis: false,
      medications: true,
      contact: true
    },
    // 完整的医疗卡信息
    medicalInfo: null
  },
  
  onLoad() {
    // 获取已保存的紧急医疗信息
    const emergencyInfo = wx.getStorageSync('emergencyInfo');
    if (emergencyInfo) {
      this.setData({
        emergencyInfo: JSON.parse(emergencyInfo)
      });
    }
    
    // 获取完整的医疗卡信息
    const medicalInfo = wx.getStorageSync('medicalInfo');
    if (medicalInfo) {
      this.setData({
        medicalInfo: JSON.parse(medicalInfo)
      });
      
      // 如果紧急医疗信息为空，自动导入医疗卡信息
      if (!emergencyInfo) {
        this.importFromMedicalCard();
      }
    } else {
      wx.showToast({
        title: '未找到医疗卡信息',
        icon: 'none'
      });
    }
  },
  
  // 切换选择状态
  toggleSelection(e) {
    const field = e.currentTarget.dataset.field;
    const checked = e.detail.value.length > 0;
    
    this.setData({
      [`selectedFields.${field}`]: checked
    });
  },
  
  // 从医疗卡导入信息
  importFromMedicalCard() {
    const { medicalInfo } = this.data;
    if (!medicalInfo) {
      wx.showToast({
        title: '未找到医疗卡信息',
        icon: 'none'
      });
      return;
    }
    
    // 构建紧急医疗信息
    const emergencyInfo = {
      name: medicalInfo.basicInfo.name || '',
      gender: medicalInfo.basicInfo.gender || '',
      age: medicalInfo.basicInfo.calculatedAge || '',
      bloodType: medicalInfo.basicInfo.bloodType || '',
      allergies: medicalInfo.medicalHistory.allergies || [],
      mainDiagnosis: medicalInfo.medicalHistory.mainDiagnosis || [],
      medications: medicalInfo.medications || [],
      contact: {
        name: medicalInfo.contacts && medicalInfo.contacts.primary ? medicalInfo.contacts.primary.name : '',
        relation: medicalInfo.contacts && medicalInfo.contacts.primary ? medicalInfo.contacts.primary.relation : '',
        phone: medicalInfo.contacts && medicalInfo.contacts.primary ? medicalInfo.contacts.primary.phone : ''
      }
    };
    
    this.setData({ emergencyInfo });
    
    wx.showToast({
      title: '导入成功',
      icon: 'success'
    });
  },
  
  // 保存紧急医疗卡
  saveEmergencyCard() {
    const { emergencyInfo, selectedFields } = this.data;
    
    // 根据选择过滤信息
    const filteredInfo = {
      name: selectedFields.name ? emergencyInfo.name : '',
      gender: selectedFields.gender ? emergencyInfo.gender : '',
      age: selectedFields.age ? emergencyInfo.age : '',
      bloodType: selectedFields.bloodType ? emergencyInfo.bloodType : '',
      allergies: selectedFields.allergies ? emergencyInfo.allergies : [],
      mainDiagnosis: selectedFields.mainDiagnosis ? emergencyInfo.mainDiagnosis : [],
      medications: selectedFields.medications ? emergencyInfo.medications : [],
      contact: selectedFields.contact ? emergencyInfo.contact : {
        name: '',
        relation: '',
        phone: ''
      }
    };
    
    // 保存到本地存储
    try {
      wx.setStorageSync('emergencyInfo', JSON.stringify(filteredInfo));
      wx.showToast({
        title: '保存成功',
        icon: 'success'
      });
      
      // 生成紧急医疗卡二维码
      setTimeout(() => {
        wx.navigateTo({
          url: '/pages/medical-card/emergency-qrcode'
        });
      }, 1500);
    } catch (e) {
      wx.showToast({
        title: '保存失败，请重试',
        icon: 'none'
      });
      console.error('保存紧急医疗信息失败:', e);
    }
  },
  
  // 拨打联系人电话
  callContact() {
    const { phone } = this.data.emergencyInfo.contact;
    if (!phone) {
      wx.showToast({
        title: '未设置联系人电话',
        icon: 'none'
      });
      return;
    }
    
    wx.makePhoneCall({
      phoneNumber: phone,
      fail: () => {
        wx.showToast({
          title: '拨打电话失败',
          icon: 'none'
        });
      }
    });
  }
});