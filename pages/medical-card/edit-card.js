// edit-card.js
Page({
  data: {
    medicalInfo: null,
    currentTab: 'basic', // 当前编辑的标签页：basic, history, medications, vitals, contacts
    currentDate: '', // 当前日期，用于日期选择器的结束日期
    birthDateArray: [[], []], // 年月选择器的数据
    birthDateIndex: [0, 0], // 年月选择器的索引
    tabs: [
      { id: 'basic', name: '基本信息' },
      { id: 'history', name: '病史' },
      { id: 'medications', name: '用药' },
      { id: 'vitals', name: '体征' },
      { id: 'contacts', name: '联系人' }
    ],
    // 用于添加新药物的临时数据
    newMedication: {
      name: '',
      dosage: '',
      frequency: '',
      timing: ''
    },
    // 用于添加新诊断/过敏/手术的临时数据
    newDiagnosis: '',
    newAllergy: '',
    newSurgery: '',
    // 输入框焦点状态
    inputFocus: {
      basic: {},
      history: {},
      medications: {},
      vitals: {},
      contacts: {}
    },
    // 必填项验证状态
    validationErrors: {}
  },
  
  onLoad() {
    // 获取当前日期
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth() + 1;
    const currentDate = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    
    // 初始化年月选择器数据
    const years = [];
    const months = [];
    
    // 年份范围：1900年至今
    for (let i = 1900; i <= currentYear; i++) {
      years.push(i + '年');
    }
    
    // 月份范围：1-12月
    for (let i = 1; i <= 12; i++) {
      months.push(String(i).padStart(2, '0') + '月');
    }
    
    // 获取已保存的医疗信息
    const medicalInfo = wx.getStorageSync('medicalInfo');
    if (medicalInfo) {
      const parsedInfo = JSON.parse(medicalInfo);
      
      // 设置年月选择器的初始值
      let yearIndex = 0;
      let monthIndex = 0;
      
      if (parsedInfo.basicInfo.birthDate) {
        const parts = parsedInfo.basicInfo.birthDate.split('-');
        if (parts.length >= 2) {
          const year = parseInt(parts[0]);
          const month = parseInt(parts[1]);
          
          yearIndex = years.findIndex(y => parseInt(y) === year);
          monthIndex = months.findIndex(m => parseInt(m) === month);
          
          // 如果找不到对应的索引，设为默认值
          yearIndex = yearIndex === -1 ? 0 : yearIndex;
          monthIndex = monthIndex === -1 ? 0 : monthIndex;
        }
      }
      
      this.setData({
        medicalInfo: parsedInfo,
        currentDate: currentDate,
        birthDateArray: [years, months],
        birthDateIndex: [yearIndex, monthIndex]
      });
    } else {
      // 创建新的医疗信息结构
      const newMedicalInfo = {
        basicInfo: {
          name: '',
          gender: '',
          birthDate: '',
          bloodType: '',
          height: '',
          weight: '',
          calculatedAge: ''
        },
        medicalHistory: {
          mainDiagnosis: [],
          allergies: [],
          surgeries: []
        },
        medications: [],
        vitalSigns: {
          bloodPressure: '',
          heartRate: '',
          bloodSugar: '',
          updateTime: currentDate
        },
        contacts: {
          primary: {
            name: '',
            relation: '',
            phone: ''
          },
          doctor: {
            name: '',
            hospital: '',
            department: '',
            phone: ''
          }
        }
      };
      
      this.setData({
        medicalInfo: newMedicalInfo,
        currentDate: currentDate,
        birthDateArray: [years, months],
        birthDateIndex: [0, 0]
      });
    }
  },
  
  // 计算年龄的方法 - 只根据年月计算
  calculateAge(birthDateStr) {
    if (!birthDateStr) return '';
    
    try {
      // 解析出生年月
      const parts = birthDateStr.split('-');
      if (parts.length < 2) return '';
      
      const birthYear = parseInt(parts[0]);
      const birthMonth = parseInt(parts[1]);
      
      if (isNaN(birthYear) || isNaN(birthMonth)) return '';
      
      const today = new Date();
      const currentYear = today.getFullYear();
      const currentMonth = today.getMonth() + 1;
      
      // 计算年龄
      let age = currentYear - birthYear;
      
      // 如果当前月份小于出生月份，则年龄减1
      if (currentMonth < birthMonth) {
        age--;
      }
      
      return age;
    } catch (e) {
      console.error('计算年龄出错:', e);
      return '';
    }
  },
  
  // 更新出生年月
  updateBirthYearMonth(e) {
    const value = e.detail.value;
    const [yearIndex, monthIndex] = value;
    
    // 获取选择的年月
    const yearText = this.data.birthDateArray[0][yearIndex];
    const monthText = this.data.birthDateArray[1][monthIndex];
    
    // 提取数字部分
    const year = parseInt(yearText);
    const month = parseInt(monthText);
    
    // 格式化为YYYY-MM格式
    const formattedDate = `${year}-${String(month).padStart(2, '0')}`;
    
    this.setData({
      'medicalInfo.basicInfo.birthDate': formattedDate,
      birthDateIndex: value,
      'validationErrors.birthDate': false
    });
  },
  
  // 切换标签页
  switchTab(e) {
    const tabId = e.currentTarget.dataset.id;
    this.setData({
      currentTab: tabId
    });
  },
  
  // 处理输入框获取焦点
  handleInputFocus(e) {
    const { section, focusField } = e.currentTarget.dataset;
    const field = focusField || e.currentTarget.dataset.field;
    const path = `inputFocus.${section}.${field}`;
    this.setData({
      [path]: true
    });
    
    // 当输入框获取焦点时，预设文字消失
    // 这部分已通过CSS样式实现
  },
  
  // 处理输入框失去焦点
  handleInputBlur(e) {
    const { section, focusField } = e.currentTarget.dataset;
    const field = focusField || e.currentTarget.dataset.field;
    const path = `inputFocus.${section}.${field}`;
    
    // 当输入框失去焦点时，如果没有内容，则显示预设文字
    this.setData({
      [path]: false
    });
    // 预设文字的显示通过CSS样式控制
  },
  
  // 更新基本信息
  updateBasicInfo(e) {
    const { field } = e.currentTarget.dataset;
    let value = e.detail.value;
    
    // 在编辑界面不对血型进行处理，允许用户自由编辑
    this.setData({
      [`medicalInfo.basicInfo.${field}`]: value,
      [`validationErrors.${field}`]: false
    });
  },
  
  // 输入新诊断
  inputNewDiagnosis(e) {
    this.setData({
      newDiagnosis: e.detail.value
    });
  },
  
  // 添加主要诊断
  addDiagnosis() {
    if (!this.data.newDiagnosis.trim()) return;
    
    const mainDiagnosis = this.data.medicalInfo.medicalHistory.mainDiagnosis || [];
    mainDiagnosis.push(this.data.newDiagnosis);
    
    this.setData({
      'medicalInfo.medicalHistory.mainDiagnosis': mainDiagnosis,
      'newDiagnosis': ''
    });
  },
  
  // 输入新过敏史
  inputNewAllergy(e) {
    this.setData({
      newAllergy: e.detail.value
    });
  },
  
  // 添加过敏史
  addAllergy() {
    if (!this.data.newAllergy.trim()) return;
    
    const allergies = this.data.medicalInfo.medicalHistory.allergies || [];
    allergies.push(this.data.newAllergy);
    
    this.setData({
      'medicalInfo.medicalHistory.allergies': allergies,
      'newAllergy': '',
      'validationErrors.allergies': false
    });
  },
  
  // 输入新手术史
  inputNewSurgery(e) {
    this.setData({
      newSurgery: e.detail.value
    });
  },
  
  // 添加手术史
  addSurgery() {
    if (!this.data.newSurgery.trim()) return;
    
    const surgeries = this.data.medicalInfo.medicalHistory.surgeries || [];
    surgeries.push(this.data.newSurgery);
    
    this.setData({
      'medicalInfo.medicalHistory.surgeries': surgeries,
      'newSurgery': ''
    });
  },
  
  // 删除病史项目
  deleteHistoryItem(e) {
    const { type, index } = e.currentTarget.dataset;
    const path = `medicalInfo.medicalHistory.${type}`;
    const items = this.data.medicalInfo.medicalHistory[type];
    items.splice(index, 1);
    
    this.setData({
      [path]: items
    });
    
    // 如果删除的是过敏史，且删除后列表为空，则添加验证错误
    if (type === 'allergies' && items.length === 0) {
      this.setData({
        'validationErrors.allergies': true
      });
    }
  },
  
  // 更新新药物信息
  updateNewMedication(e) {
    const { field } = e.currentTarget.dataset;
    const value = e.detail.value;
    
    this.setData({
      [`newMedication.${field}`]: value
    });
  },
  
  // 添加新药物
  addMedication() {
    const { name, dosage, frequency, timing } = this.data.newMedication;
    if (!name.trim() || !dosage.trim() || !frequency.trim() || !timing.trim()) {
      wx.showToast({
        title: '请填写完整药物信息',
        icon: 'none'
      });
      return;
    }
    
    const medications = this.data.medicalInfo.medications || [];
    medications.push({
      name,
      dosage,
      frequency,
      timing
    });
    
    this.setData({
      'medicalInfo.medications': medications,
      'newMedication': {
        name: '',
        dosage: '',
        frequency: '',
        timing: ''
      }
    });
  },
  
  // 删除药物
  deleteMedication(e) {
    const index = e.currentTarget.dataset.index;
    const medications = this.data.medicalInfo.medications;
    medications.splice(index, 1);
    
    this.setData({
      'medicalInfo.medications': medications
    });
  },
  
  // 更新体重和身高信息
  updatePhysicalInfo(e) {
    const { field } = e.currentTarget.dataset;
    const value = e.detail.value;
    
    this.setData({
      [`medicalInfo.basicInfo.${field}`]: value,
      [`validationErrors.${field}`]: false
    });
    
    // 更新时间 - 同步更新体征信息的更新时间
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    
    this.setData({
      'medicalInfo.vitalSigns.updateTime': `${year}-${month}-${day}`
    });
  },
  
  // 更新体征信息
  updateVitalSigns(e) {
    const { field } = e.currentTarget.dataset;
    const value = e.detail.value;
    
    this.setData({
      [`medicalInfo.vitalSigns.${field}`]: value
    });
    
    // 更新时间
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    
    this.setData({
      'medicalInfo.vitalSigns.updateTime': `${year}-${month}-${day}`
    });
  },
  
  // 在保存前格式化体征信息的单位
  formatVitalSignsUnits() {
    const { medicalInfo } = this.data;
    
    // 格式化血压单位
    if (medicalInfo.vitalSigns.bloodPressure && 
        !medicalInfo.vitalSigns.bloodPressure.includes('mmHg')) {
      // 检查是否是常见的血压格式（如120/80）或只包含数字和常见分隔符
      if (/^\d+\/\d+$/.test(medicalInfo.vitalSigns.bloodPressure) || 
          /^[\d\s\/\-\.]+$/.test(medicalInfo.vitalSigns.bloodPressure)) {
        medicalInfo.vitalSigns.bloodPressure += ' mmHg';
      }
    }
    
    // 格式化心率单位
    if (medicalInfo.vitalSigns.heartRate && 
        !medicalInfo.vitalSigns.heartRate.includes('次/分') && 
        !medicalInfo.vitalSigns.heartRate.includes('bpm')) {
      // 尝试提取数字部分
      const numericPart = parseFloat(medicalInfo.vitalSigns.heartRate);
      if (!isNaN(numericPart)) {
        medicalInfo.vitalSigns.heartRate += ' 次/分';
      }
    }
    
    // 格式化血糖单位
    if (medicalInfo.vitalSigns.bloodSugar && 
        !medicalInfo.vitalSigns.bloodSugar.includes('mmol/L')) {
      // 尝试提取数字部分
      const numericPart = parseFloat(medicalInfo.vitalSigns.bloodSugar);
      if (!isNaN(numericPart)) {
        medicalInfo.vitalSigns.bloodSugar += ' mmol/L';
      }
    }
    
    this.setData({
      medicalInfo: medicalInfo
    });
  },
  
  // 更新联系人信息
  updateContactInfo(e) {
    const { type, field } = e.currentTarget.dataset;
    const value = e.detail.value;
    
    this.setData({
      [`medicalInfo.contacts.${type}.${field}`]: value,
      [`validationErrors.${type}${field}`]: false
    });
  },
  
  // 验证必填项
  validateRequiredFields() {
    const { medicalInfo } = this.data;
    const errors = {};
    let isValid = true;
    
    // 验证基本信息
    if (!medicalInfo.basicInfo.name) {
      errors.name = true;
      isValid = false;
    }
    
    if (!medicalInfo.basicInfo.gender) {
      errors.gender = true;
      isValid = false;
    }
    
    if (!medicalInfo.basicInfo.birthDate) {
      errors.birthDate = true;
      isValid = false;
    }
    
    if (!medicalInfo.basicInfo.bloodType) {
      errors.bloodType = true;
      isValid = false;
    }
    
    // 验证过敏史
    if (!medicalInfo.medicalHistory.allergies || medicalInfo.medicalHistory.allergies.length === 0) {
      errors.allergies = true;
      isValid = false;
    }
    
    // 验证紧急联系人
    if (!medicalInfo.contacts.primary.name) {
      errors.primaryname = true;
      isValid = false;
    }
    
    if (!medicalInfo.contacts.primary.relation) {
      errors.primaryrelation = true;
      isValid = false;
    }
    
    if (!medicalInfo.contacts.primary.phone) {
      errors.primaryphone = true;
      isValid = false;
    }
    
    this.setData({
      validationErrors: errors
    });
    
    return isValid;
  },
  
  // 显示验证错误提示
  showValidationErrorToast() {
    const { validationErrors } = this.data;
    
    if (validationErrors.name || validationErrors.gender || validationErrors.birthDate || validationErrors.bloodType) {
      this.setData({ currentTab: 'basic' });
      wx.showToast({
        title: '请填写基本信息必填项',
        icon: 'none'
      });
      return;
    }
    
    if (validationErrors.allergies) {
      this.setData({ currentTab: 'history' });
      wx.showToast({
        title: '请至少添加一项过敏史（如无过敏，请添加"无"）',
        icon: 'none'
      });
      return;
    }
    
    if (validationErrors.primaryname || validationErrors.primaryrelation || validationErrors.primaryphone) {
      this.setData({ currentTab: 'contacts' });
      wx.showToast({
        title: '请填写紧急联系人信息',
        icon: 'none'
      });
      return;
    }
  },
  
  // 保存所有信息
  saveAllInfo() {
    // 验证必填项
    if (!this.validateRequiredFields()) {
      this.showValidationErrorToast();
      return;
    }
    
    // 在保存前计算年龄并添加到数据中
    const birthDate = this.data.medicalInfo.basicInfo.birthDate;
    if (birthDate) {
      // 计算年龄并添加到数据中，但不显示在界面上
      const calculatedAge = this.calculateAge(birthDate);
      // 将计算的年龄保存到数据中，确保medical-card.js可以读取
      this.data.medicalInfo.basicInfo.calculatedAge = calculatedAge;
    }
    
    // 在保存前格式化体征信息的单位
    this.formatVitalSignsUnits();
    
    // 确保数据格式正确
    try {
      wx.setStorageSync('medicalInfo', JSON.stringify(this.data.medicalInfo));
      wx.showToast({
        title: '保存成功',
        icon: 'success'
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    } catch (e) {
      wx.showToast({
        title: '保存失败，请重试',
        icon: 'none'
      });
      console.error('保存医疗信息失败:', e);
    }
  }
})