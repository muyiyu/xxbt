// emergency-card.js
Page({
  // 格式化血型显示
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
      return medicalInfo.basicInfo.bloodType;
    }
    
    // 如果都没有，返回默认值
    return '---';
  },

  data: {
    // 紧急医疗信息
    emergencyInfo: {
      name: '',
      gender: '',
      age: '',
      aboBloodType: '',
      rhBloodType: '',
      allergies: [],
      mainDiagnosis: [],
      surgeries: [],
      medications: [],
      contact: {
        name: '',
        relation: '',
        phone: ''
      }
    },
    // 选中的字段
    selectedFields: {
      // age 现在是必填项，不再需要选择
    },
    // 选中的药物（数组，每个元素对应一个药物是否选中）
    selectedMedications: [],
    // 选中的诊断（数组，每个元素对应一个诊断是否选中）
    selectedDiagnosis: [],
    // 选中的手术史（数组，每个元素对应一个手术是否选中）
    selectedSurgeries: [],
    // 完整的医疗卡信息
    medicalInfo: null
  },
  
  onLoad() {
    // 获取已保存的紧急医疗信息
    const emergencyInfo = wx.getStorageSync('emergencyInfo');
    if (emergencyInfo) {
      try {
        let parsedEmergencyInfo;
        // 检查数据类型，如果已经是对象则直接使用，否则解析JSON
        if (typeof emergencyInfo === 'string') {
          parsedEmergencyInfo = JSON.parse(emergencyInfo);
        } else if (typeof emergencyInfo === 'object') {
          parsedEmergencyInfo = emergencyInfo;
        } else {
          console.warn('紧急信息格式异常');
          return;
        }
        
        this.setData({
          emergencyInfo: parsedEmergencyInfo,
          selectedMedications: new Array(parsedEmergencyInfo.medications ? parsedEmergencyInfo.medications.length : 0).fill(false),
          selectedDiagnosis: new Array(parsedEmergencyInfo.mainDiagnosis ? parsedEmergencyInfo.mainDiagnosis.length : 0).fill(false),
          selectedSurgeries: new Array(parsedEmergencyInfo.surgeries ? parsedEmergencyInfo.surgeries.length : 0).fill(false)
        });
      } catch (error) {
        console.error('解析紧急医疗信息失败:', error);
        wx.removeStorageSync('emergencyInfo'); // 清除损坏的数据
        wx.showToast({
          title: '紧急信息格式错误，已重置',
          icon: 'none'
        });
      }
    }
    
    // 获取完整的医疗卡信息
    const medicalInfo = wx.getStorageSync('medicalInfo');
    if (medicalInfo) {
      try {
        let parsedMedicalInfo;
        // 检查数据类型，如果已经是对象则直接使用，否则解析JSON
        if (typeof medicalInfo === 'string') {
          parsedMedicalInfo = JSON.parse(medicalInfo);
        } else if (typeof medicalInfo === 'object') {
          parsedMedicalInfo = medicalInfo;
        } else {
          console.warn('医疗信息格式异常');
          return;
        }
        
        this.setData({
          medicalInfo: parsedMedicalInfo
        });
      } catch (error) {
        console.error('解析医疗信息失败:', error);
        wx.removeStorageSync('medicalInfo'); // 清除损坏的数据
        wx.showToast({
          title: '医疗信息格式错误，已重置',
          icon: 'none'
        });
        return;
      }
      
      // 自动从医疗卡导入最新信息
      this.importFromMedicalCard();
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
    
    // 必选字段不允许取消选择
    const requiredFields = ['name', 'gender', 'age', 'aboBloodType', 'rhBloodType', 'allergies', 'contact'];
    if (requiredFields.includes(field) && !checked) {
      wx.showToast({
        title: '该字段为必选项',
        icon: 'none'
      });
      return;
    }
    
    this.setData({
      [`selectedFields.${field}`]: checked
    });
  },

  // 切换单个药物的选择状态
  toggleMedicationSelection(e) {
    const index = parseInt(e.currentTarget.dataset.index);
    let checked;
    
    if (e.type === 'change') {
      // checkbox change事件
      checked = e.detail.value.length > 0;
    } else if (e.type === 'tap') {
      // tap事件，手动切换状态
      const selectedMedications = this.data.selectedMedications;
      checked = !selectedMedications[index];
    }
    
    const selectedMedications = [...this.data.selectedMedications];
    selectedMedications[index] = checked;
    
    this.setData({
      selectedMedications: selectedMedications
    });
  },



  // 切换单个诊断的选择状态
  toggleDiagnosisSelection(e) {
    const index = parseInt(e.currentTarget.dataset.index);
    let checked;
    
    if (e.type === 'change') {
      // checkbox change事件
      checked = e.detail.value.length > 0;
    } else if (e.type === 'tap') {
      // tap事件，手动切换状态
      const selectedDiagnosis = this.data.selectedDiagnosis;
      checked = !selectedDiagnosis[index];
    }
    
    const selectedDiagnosis = [...this.data.selectedDiagnosis];
    selectedDiagnosis[index] = checked;
    
    this.setData({
      selectedDiagnosis: selectedDiagnosis
    });
  },

  // 切换单个手术的选择状态
  toggleSurgerySelection(e) {
    const index = parseInt(e.currentTarget.dataset.index);
    let checked;
    
    if (e.type === 'change') {
      // checkbox change事件
      checked = e.detail.value.length > 0;
    } else if (e.type === 'tap') {
      // tap事件，手动切换状态
      const selectedSurgeries = this.data.selectedSurgeries;
      checked = !selectedSurgeries[index];
    }
    
    const selectedSurgeries = [...this.data.selectedSurgeries];
    selectedSurgeries[index] = checked;
    
    this.setData({
      selectedSurgeries: selectedSurgeries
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
      bloodType: this.formatBloodTypeDisplay(medicalInfo),
      // 同步新格式的血型字段
      aboBloodType: medicalInfo.basicInfo.aboBloodType || '',
      rhBloodType: medicalInfo.basicInfo.rhBloodType || '',
      allergies: medicalInfo.medicalHistory.allergies || [],
      mainDiagnosis: medicalInfo.medicalHistory.mainDiagnosis || [],
      surgeries: medicalInfo.medicalHistory.surgeries || [],
      medications: medicalInfo.medications || [],
      contact: {
        name: medicalInfo.contacts && medicalInfo.contacts.primary ? medicalInfo.contacts.primary.name : '',
        relation: medicalInfo.contacts && medicalInfo.contacts.primary ? medicalInfo.contacts.primary.relation : '',
        phone: medicalInfo.contacts && medicalInfo.contacts.primary ? medicalInfo.contacts.primary.phone : ''
      }
    };
    
    // 初始化药物选择状态（默认都不选中）
    const selectedMedications = new Array(emergencyInfo.medications.length).fill(false);
    // 初始化诊断选择状态（默认都不选中）
    const selectedDiagnosis = new Array(emergencyInfo.mainDiagnosis.length).fill(false);
    // 初始化手术史选择状态（默认都不选中）
    const selectedSurgeries = new Array(emergencyInfo.surgeries.length).fill(false);
    
    const displayBloodType = this.formatBloodTypeDisplay(medicalInfo);
    
    this.setData({ 
      emergencyInfo,
      displayBloodType: displayBloodType,
      selectedMedications,
      selectedDiagnosis,
      selectedSurgeries
    });
    

    
    wx.showToast({
      title: '导入成功',
      icon: 'success'
    });
  },
  
  // 保存紧急医疗卡
  saveEmergencyCard() {
    const { emergencyInfo, selectedFields } = this.data;
    
    // 验证必选字段（血型从医疗卡自动同步，不需要用户填写）
    const requiredFields = {
      name: '姓名',
      gender: '性别',
      age: '年龄',
      contact: '紧急联系人'
    };
    
    for (const [field, label] of Object.entries(requiredFields)) {
      if (field === 'contact') {
        if (!emergencyInfo.contact || !emergencyInfo.contact.name || !emergencyInfo.contact.phone) {
          wx.showToast({
            title: `请完善${label}信息`,
            icon: 'none'
          });
          return;
        }
      } else {
        if (!emergencyInfo[field]) {
          wx.showToast({
            title: `请填写${label}`,
            icon: 'none'
          });
          return;
        }
      }
    }
    
    // 根据选择过滤信息
    const filteredInfo = {
      name: emergencyInfo.name,
      gender: emergencyInfo.gender,
      age: emergencyInfo.age,
      bloodType: emergencyInfo.bloodType,
      allergies: emergencyInfo.allergies,
      mainDiagnosis: emergencyInfo.mainDiagnosis.filter((diagnosis, index) => 
        this.data.selectedDiagnosis[index]
      ),
      surgeries: emergencyInfo.surgeries.filter((surgery, index) => 
        this.data.selectedSurgeries[index]
      ),
      medications: emergencyInfo.medications.filter((medication, index) => 
        this.data.selectedMedications[index]
      ),
      contact: emergencyInfo.contact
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