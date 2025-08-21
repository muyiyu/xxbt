// 紧急医疗信息卡 - 缩略图版本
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
    if (medicalInfo.bloodType) {
      return medicalInfo.bloodType;
    }
    
    // 如果都没有，返回默认值
    return '---';
  },
  data: {
    patientInfo: {
      name: '张三',
      aboBloodType: 'A',
      rhBloodType: 'Rh阳',
      gender: '男',
      age: '35岁',
      allergies: '青霉素',
      diagnosis: '高血压',
      medications: '降压药',
      surgeries: '无',
      emergencyContact: '李四 138****8888'
    }
  },

  onLoad: function (options) {
    // 页面加载时的逻辑
    console.log('紧急医疗信息卡缩略图版本加载');
    
    // 获取紧急医疗信息
    const emergencyInfo = wx.getStorageSync('emergencyInfo');
    if (emergencyInfo) {
      try {
        let parsedInfo;
        // 检查数据类型，如果已经是对象则直接使用，否则解析JSON
        if (typeof emergencyInfo === 'string') {
          parsedInfo = JSON.parse(emergencyInfo);
        } else if (typeof emergencyInfo === 'object') {
          parsedInfo = emergencyInfo;
        } else {
          console.warn('紧急信息格式异常');
          return;
        }
      
      // 处理各种医疗信息字段，确保以字符串形式显示
      let processedMedications = parsedInfo.medications || [];
      if (processedMedications.length > 0 && typeof processedMedications[0] === 'object') {
        processedMedications = processedMedications.map(item => item.name).join('、');
      } else if (Array.isArray(processedMedications)) {
        processedMedications = processedMedications.join('、');
      }
      // 如果处理后为空字符串，设置为空字符串以便WXML显示默认值
      if (!processedMedications) {
        processedMedications = '';
      }
      
      let processedAllergies = parsedInfo.allergies || [];
      if (Array.isArray(processedAllergies)) {
        processedAllergies = processedAllergies.join('、');
      }
      
      let processedMainDiagnosis = parsedInfo.mainDiagnosis || [];
      if (Array.isArray(processedMainDiagnosis)) {
        processedMainDiagnosis = processedMainDiagnosis.join('、');
      }
      
      let processedSurgeries = parsedInfo.surgeries || [];
      if (Array.isArray(processedSurgeries)) {
        processedSurgeries = processedSurgeries.join('、');
      }
      
      const displayBloodType = this.formatBloodTypeDisplay(parsedInfo) || 'A型';
      
      this.setData({
        patientInfo: {
          ...parsedInfo,
          allergies: processedAllergies,
          medications: processedMedications,
          diagnosis: processedMainDiagnosis,
          surgeries: processedSurgeries,
          bloodType: displayBloodType
        },
        displayBloodType: displayBloodType
      });
      } catch (error) {
        console.error('解析紧急医疗信息失败:', error);
        wx.removeStorageSync('emergencyInfo'); // 清除损坏的数据
        wx.showToast({
          title: '医疗信息格式错误，已重置',
          icon: 'none'
        });
      }
    }
  },

  onReady: function () {
    // 页面初次渲染完成
  },

  onShow: function () {
    // 页面显示
  },

  onHide: function () {
    // 页面隐藏
  },

  onUnload: function () {
    // 页面卸载
  }
});