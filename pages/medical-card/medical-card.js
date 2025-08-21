// medical-card.js
const dataUtils = require('../../utils/data');
const { sampleUserMedicalInfo } = dataUtils;

Page({
  data: {
    userInfo: {},
    hasUserInfo: false,
    medicalInfo: null,
    showEmptyState: true,
    age: '' // 计算得到的年龄
  },
  
  onLoad() {
    // 检查是否有保存的医疗信息
    const medicalInfo = wx.getStorageSync('medicalInfo');
    if (medicalInfo) {
      const parsedInfo = JSON.parse(medicalInfo);
      // 计算年龄
      const age = this.calculateAge(parsedInfo.basicInfo.birthDate);
      
      // 处理血型显示格式
      if (parsedInfo.basicInfo.bloodType) {
        parsedInfo.basicInfo.bloodType = this.formatBloodType(parsedInfo.basicInfo.bloodType);
      }
      
      this.setData({
        medicalInfo: parsedInfo,
        showEmptyState: false,
        age: age
      });
    }
  },
  
  // 计算年龄的方法 - 兼容直接存储的年龄值和出生日期
  calculateAge(birthDateStr) {
    // 如果没有出生日期，返回空字符串
    if (!birthDateStr) {
      // 检查是否有直接存储的年龄值
      if (this.data.medicalInfo && this.data.medicalInfo.basicInfo && this.data.medicalInfo.basicInfo.age) {
        return this.data.medicalInfo.basicInfo.age;
      }
      return '';
    }
    
    // 尝试解析出生日期
    try {
      const birthDate = new Date(birthDateStr);
      // 检查日期是否有效
      if (isNaN(birthDate.getTime())) {
        // 如果日期无效但可能是直接存储的年龄值
        if (!isNaN(parseInt(birthDateStr))) {
          return parseInt(birthDateStr);
        }
        return '';
      }
      
      const today = new Date();
      
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      
      // 如果当前月份小于出生月份，或者当前月份等于出生月份但当前日期小于出生日期，则年龄减1
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      
      return age;
    } catch (e) {
      // 如果解析出错，尝试直接返回可能存储的年龄值
      if (this.data.medicalInfo && this.data.medicalInfo.basicInfo && this.data.medicalInfo.basicInfo.age) {
        return this.data.medicalInfo.basicInfo.age;
      }
      return '';
    }
  },
  
  onShow() {
    // 页面显示时重新获取数据，以便在编辑后更新
    const medicalInfo = wx.getStorageSync('medicalInfo');
    if (medicalInfo) {
      const parsedInfo = JSON.parse(medicalInfo);
      
      // 计算年龄 - 优先使用已计算的年龄，其次使用出生日期计算，最后尝试使用直接存储的年龄
      let calculatedAge = '';
      if (parsedInfo.basicInfo.calculatedAge) {
        calculatedAge = parsedInfo.basicInfo.calculatedAge;
      } else if (parsedInfo.basicInfo.birthDate) {
        calculatedAge = this.calculateAge(parsedInfo.basicInfo.birthDate);
      } else if (parsedInfo.basicInfo.age) {
        calculatedAge = parsedInfo.basicInfo.age;
      }
      
      // 处理血型显示格式
      if (parsedInfo.basicInfo.bloodType) {
        parsedInfo.basicInfo.bloodType = this.formatBloodType(parsedInfo.basicInfo.bloodType);
      }
      
      // 处理体重显示格式
      if (parsedInfo.basicInfo.weight) {
        parsedInfo.basicInfo.weight = this.formatWeight(parsedInfo.basicInfo.weight);
      }
      
      // 处理身高显示格式
      if (parsedInfo.basicInfo.height) {
        parsedInfo.basicInfo.height = this.formatHeight(parsedInfo.basicInfo.height);
      }
      
      // 处理血压显示格式
      if (parsedInfo.vitalSigns.bloodPressure) {
        parsedInfo.vitalSigns.bloodPressure = this.formatBloodPressure(parsedInfo.vitalSigns.bloodPressure);
      }
      
      // 处理心率显示格式
      if (parsedInfo.vitalSigns.heartRate) {
        parsedInfo.vitalSigns.heartRate = this.formatHeartRate(parsedInfo.vitalSigns.heartRate);
      }
      
      // 处理血糖显示格式
      if (parsedInfo.vitalSigns.bloodSugar) {
        parsedInfo.vitalSigns.bloodSugar = this.formatBloodSugar(parsedInfo.vitalSigns.bloodSugar);
      }
      
      this.setData({
        medicalInfo: parsedInfo,
        showEmptyState: false,
        age: calculatedAge
      });
    }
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
  
  createNewCard() {
    // 创建新卡片，使用示例数据
    const newMedicalInfo = JSON.parse(JSON.stringify(sampleUserMedicalInfo));
    
    // 处理示例数据中的血型格式
    if (newMedicalInfo.basicInfo.bloodType) {
      newMedicalInfo.basicInfo.bloodType = this.formatBloodType(newMedicalInfo.basicInfo.bloodType);
    }
    
    wx.setStorageSync('medicalInfo', JSON.stringify(newMedicalInfo));
    this.setData({
      medicalInfo: newMedicalInfo,
      showEmptyState: false
    });
    
    wx.showToast({
      title: '已创建示例卡片',
      icon: 'success'
    });
  },
  
  editCard() {
    // 跳转到编辑页面
    wx.navigateTo({
      url: '/pages/medical-card/edit-card'
    });
  },
  
  showQRCode() {
    // 跳转到二维码页面
    wx.navigateTo({
      url: '/pages/medical-card/qrcode'
    });
  },
  
  exportCard() {
    // 导出卡片（在实际应用中，这里会生成PDF或图片）
    wx.showToast({
      title: '导出功能开发中',
      icon: 'none'
    });
  },
  
  // 创建紧急医疗卡
  createEmergencyCard() {
    wx.navigateTo({
      url: '/pages/medical-card/emergency-card'
    });
  },
  
  scanQRCode() {
    // 扫描二维码
    wx.scanCode({
      success: (res) => {
        // 在实际应用中，这里会解析扫描结果并跳转到结果页面
        wx.navigateTo({
          url: '/pages/medical-card/scan-result?result=' + encodeURIComponent(res.result)
        });
      },
      fail: () => {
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
            title: '拨号取消',
            icon: 'none'
          });
        }
      });
    } else {
      wx.showToast({
        title: '电话号码无效',
        icon: 'none'
      });
    }
  }
})