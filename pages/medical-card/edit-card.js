// edit-card.js
Page({
  data: {
    medicalInfo: null,
    currentTab: 'basic', // 当前编辑的标签页：basic, history, medications, vitals, contacts
    currentDate: '', // 当前日期，用于日期选择器的结束日期
    birthDateArray: [[], []], // 年月选择器的数据
    birthDateIndex: [0, 0], // 年月选择器的索引
    // 血型选择器数据
    bloodTypeArray: [['A', 'B', 'AB', 'O', '未知'], ['Rh阳', 'Rh阴', '未知']],
    bloodTypeIndex: [0, 0],
    // 动态血型第二栏选项（根据第一栏选择动态变化）
    dynamicBloodTypeArray: [['A', 'B', 'AB', 'O', '未知'], ['Rh阳', 'Rh阴', '未知']],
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
  
  onLoad(options) {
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
    
    // 检查是否有指定的标签页参数
    const targetTab = options.tab || 'basic';
    
    this.setData({
      currentDate: currentDate,
      birthDateArray: [years, months],
      birthDateIndex: [0, 0],
      currentTab: targetTab
    });
    
    // 验证用户身份并加载医疗信息
    this.validateUserAndLoadData();
  },
  
  // 验证用户身份并加载数据
  validateUserAndLoadData() {
    // 确保云开发已初始化
    if (!wx.cloud) {
      this.loadFromLocalStorage();
      return;
    }
    
    // 重新初始化云开发
    try {
      wx.cloud.init({
        env: 'tatlin-6g6owcdr840e0401',
        traceUser: true
      });
    } catch (error) {
      console.error('云开发初始化失败:', error);
    }
    
    // 严格遵循“仅在“我的”界面手动登录”规则：不自动登录
    const authUtils = require('../../utils/auth.js');
    authUtils.checkLoginStatus()
      .then(() => {
        // 已登录，加载云端数据
        this.loadMedicalInfoFromCloud();
      })
      .catch(() => {
        // 未登录，提示并加载本地数据
        wx.showToast({
          title: '请先在“我的”界面登录',
          icon: 'none'
        });
        this.loadFromLocalStorage();
      });
  },
  
  // 从云端加载医疗信息
  loadMedicalInfoFromCloud() {
    const authUtils = require('../../utils/auth.js');
    
    authUtils.safeCallFunction('loadMedicalInfo', {})
    .then(res => {
      if (res.result.success && res.result.data) {
        // 云数据库加载成功
        const medicalInfo = res.result.data;
        
        // 验证数据完整性
        if (this.validateMedicalDataIntegrity(medicalInfo)) {
          this.processMedicalInfoForEdit(medicalInfo);
        } else {
          wx.showToast({
            title: '数据异常，将创建新记录',
            icon: 'none'
          });
          this.createNewMedicalInfo();
        }
      } else {
        // 云数据库没有数据，创建新的医疗信息
        this.createNewMedicalInfo();
      }
    }).catch(error => {
      console.error('云函数调用失败:', error);
      
      // 云函数调用失败，尝试从本地存储加载
      this.loadFromLocalStorage();
    });
  },
  
  // 从本地存储加载医疗信息
  loadFromLocalStorage() {
    const medicalInfo = wx.getStorageSync('medicalInfo');
    if (medicalInfo) {
      try {
        const parsedInfo = JSON.parse(medicalInfo);
        this.processMedicalInfoForEdit(parsedInfo);
      } catch (e) {
        console.error('解析医疗信息失败:', e);
        // 清除损坏的本地数据
        wx.removeStorageSync('medicalInfo');
        this.createNewMedicalInfo();
      }
    } else {
      // 如果没有本地数据，创建新的医疗信息结构
      this.createNewMedicalInfo();
    }
  },
  
  // 处理医疗信息用于编辑
  processMedicalInfoForEdit(medicalInfo) {
    // 设置年月选择器的初始值
    let yearIndex = 0;
    let monthIndex = 0;
    
    if (medicalInfo.basicInfo && medicalInfo.basicInfo.birthDate) {
      const parts = medicalInfo.basicInfo.birthDate.split('-');
      if (parts.length >= 2) {
        const year = parseInt(parts[0]);
        const month = parseInt(parts[1]);
        
        yearIndex = this.data.birthDateArray[0].findIndex(y => parseInt(y) === year);
        monthIndex = this.data.birthDateArray[1].findIndex(m => parseInt(m) === month);
        
        // 如果找不到对应的索引，设为默认值
        yearIndex = yearIndex === -1 ? 0 : yearIndex;
        monthIndex = monthIndex === -1 ? 0 : monthIndex;
      }
    }
    
    // 设置血型选择器的初始值
    let aboBloodTypeIndex = 0;
    let rhBloodTypeIndex = 0;
    
    if (medicalInfo.basicInfo) {
      // 处理ABO血型
      if (medicalInfo.basicInfo.aboBloodType) {
        const aboIndex = this.data.bloodTypeArray[0].findIndex(type => type === medicalInfo.basicInfo.aboBloodType);
        aboBloodTypeIndex = aboIndex === -1 ? 0 : aboIndex;
      }
      
      // 处理Rh血型
      if (medicalInfo.basicInfo.rhBloodType) {
        const rhIndex = this.data.bloodTypeArray[1].findIndex(type => type === medicalInfo.basicInfo.rhBloodType);
        rhBloodTypeIndex = rhIndex === -1 ? 0 : rhIndex;
      }
      
      // 兼容旧版本的bloodType字段
      if (medicalInfo.basicInfo.bloodType && !medicalInfo.basicInfo.aboBloodType && !medicalInfo.basicInfo.rhBloodType) {
        // 尝试解析旧的血型格式，如"A型Rh阳"、"O型"等
        const bloodType = medicalInfo.basicInfo.bloodType;
        
        // 提取ABO血型
        if (bloodType.includes('A')) {
          medicalInfo.basicInfo.aboBloodType = 'A';
          aboBloodTypeIndex = 0;
        } else if (bloodType.includes('B') && !bloodType.includes('AB')) {
          medicalInfo.basicInfo.aboBloodType = 'B';
          aboBloodTypeIndex = 1;
        } else if (bloodType.includes('AB')) {
          medicalInfo.basicInfo.aboBloodType = 'AB';
          aboBloodTypeIndex = 2;
        } else if (bloodType.includes('O')) {
          medicalInfo.basicInfo.aboBloodType = 'O';
          aboBloodTypeIndex = 3;
        }
        
        // 提取Rh血型
        if (bloodType.includes('阳') || bloodType.includes('+')) {
          medicalInfo.basicInfo.rhBloodType = 'Rh阳';
          rhBloodTypeIndex = 0;
        } else if (bloodType.includes('阴') || bloodType.includes('-')) {
          medicalInfo.basicInfo.rhBloodType = 'Rh阴';
          rhBloodTypeIndex = 1;
        } else {
          medicalInfo.basicInfo.rhBloodType = '未知';
          rhBloodTypeIndex = 2;
        }
        
        // 删除旧的bloodType字段
        delete medicalInfo.basicInfo.bloodType;
      }
    }
    
    // 根据ABO血型设置动态血型数组
    let dynamicArray = [['A', 'B', 'AB', 'O', '未知'], ['Rh阳', 'Rh阴', '未知']];
    if (medicalInfo.basicInfo && medicalInfo.basicInfo.aboBloodType === '未知') {
      dynamicArray[1] = ['未知'];
      rhBloodTypeIndex = 0; // 当第二栏只有"未知"时，索引为0
      // 确保rhBloodType也设置为"未知"
      medicalInfo.basicInfo.rhBloodType = '未知';
    }
    
    // 直接设置所有数据
    this.setData({
      medicalInfo: medicalInfo,
      birthDateIndex: [yearIndex, monthIndex],
      bloodTypeIndex: [aboBloodTypeIndex, rhBloodTypeIndex],
      dynamicBloodTypeArray: dynamicArray
    });
  },
  
  // 验证医疗数据完整性
  validateMedicalDataIntegrity(medicalInfo) {
    if (!medicalInfo) return false;
    
    // 检查基本信息结构
    if (!medicalInfo.basicInfo || typeof medicalInfo.basicInfo !== 'object') {
      console.warn('医疗数据缺少基本信息');
      return false;
    }
    
    return true;
  },
  
  // 创建新的医疗信息结构
  createNewMedicalInfo() {
    const newMedicalInfo = {
      basicInfo: {
        name: '',
        gender: '',
        birthDate: '',
        aboBloodType: '',
        rhBloodType: '',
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
        updateTime: this.data.currentDate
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
      medicalInfo: newMedicalInfo
    });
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
  
  // 更新ABO血型
  // 血型选择器列变化事件（实时联动）
  updateBloodTypeColumn(e) {
    console.log('血型选择器列变化:', e.detail);
    const column = e.detail.column; // 变化的列（0或1）
    const value = e.detail.value;   // 变化的值（索引）
    
    let data = {
      bloodTypeIndex: [...this.data.bloodTypeIndex],
      dynamicBloodTypeArray: [...this.data.dynamicBloodTypeArray.map(arr => [...arr])]
    };
    
    // 更新变化的列的索引
    data.bloodTypeIndex[column] = value;
    
    // 如果第一列（ABO血型）发生变化
    if (column === 0) {
      const aboBloodType = this.data.bloodTypeArray[0][value];
      console.log('ABO血型变化为:', aboBloodType);
      
      if (aboBloodType === '未知') {
        // ABO血型为"未知"时，Rh血型第二栏只显示"未知"
        data.dynamicBloodTypeArray[1] = ['未知'];
        data.bloodTypeIndex[1] = 0; // 重置第二栏索引
        console.log('ABO血型为未知，第二栏重置为只显示未知');
      } else {
        // ABO血型非"未知"时，Rh血型第二栏显示完整选项
        data.dynamicBloodTypeArray[1] = ['Rh阳', 'Rh阴', '未知'];
        data.bloodTypeIndex[1] = 0; // 重置第二栏索引为第一个选项
        console.log('ABO血型非未知，第二栏恢复完整选项');
      }
    }
    
    console.log('更新后的索引:', data.bloodTypeIndex);
    console.log('更新后的动态数组:', data.dynamicBloodTypeArray);
    
    // 立即更新数据
    this.setData(data);
  },
  
  // 血型选择器确认选择事件
  updateBloodType(e) {
    const indexes = e.detail.value;
    console.log('血型选择器确认选择:', indexes);
    
    const aboBloodType = this.data.bloodTypeArray[0][indexes[0]];
    const rhBloodType = this.data.dynamicBloodTypeArray[1][indexes[1]];
    
    console.log('确认选择的血型:', aboBloodType, rhBloodType);
    
    // 更新医疗信息
    this.setData({
      'medicalInfo.basicInfo.aboBloodType': aboBloodType,
      'medicalInfo.basicInfo.rhBloodType': rhBloodType,
      bloodTypeIndex: indexes,
      'validationErrors.aboBloodType': false,
      'validationErrors.rhBloodType': false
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

  // 专门用于保存时格式化数据副本的方法
  formatVitalSignsUnitsForSave(medicalInfo) {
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
    
    if (!medicalInfo.basicInfo.aboBloodType || !medicalInfo.basicInfo.rhBloodType) {
      errors.aboBloodType = true;
      errors.rhBloodType = true;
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
    
    if (validationErrors.name || validationErrors.gender || validationErrors.birthDate || validationErrors.aboBloodType || validationErrors.rhBloodType) {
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
    
    // 验证电话号码格式
    const primaryPhone = this.data.medicalInfo.contacts.primary.phone;
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (primaryPhone && !phoneRegex.test(primaryPhone)) {
      wx.showToast({
        title: '请输入正确的手机号码',
        icon: 'none'
      });
      this.setData({ currentTab: 'contacts' });
      return;
    }
    
    // 先检查数据是否有变化（在添加自动计算字段之前）
    const originalData = wx.getStorageSync('medicalInfo');
    let hasDataChanged = true;
    
    if (originalData) {
      try {
        const parsedOriginalData = JSON.parse(originalData);
        // compareMedicalData 返回 true 表示有变化，false 表示无变化
        hasDataChanged = this.compareMedicalData(parsedOriginalData, this.data.medicalInfo);
      } catch (e) {
        console.error('解析原始数据失败:', e);
      }
    }
    
    // 如果数据无变化，直接提示并返回（不执行后续的自动计算和格式化）
    if (!hasDataChanged) {
      wx.showToast({
        title: '数据已是最新',
        icon: 'none',
        duration: 1000
      });
      setTimeout(() => {
        this.safeBack();
      }, 1500);
      return;
    }
    
    // 只有在数据有变化时才进行自动计算和格式化
    // 创建数据副本进行格式化，避免影响原始数据比较
    const medicalInfoCopy = JSON.parse(JSON.stringify(this.data.medicalInfo));
    
    // 在保存前计算年龄并添加到数据副本中
    const birthDate = medicalInfoCopy.basicInfo.birthDate;
    if (birthDate) {
      // 计算年龄并添加到数据中，但不显示在界面上
      const calculatedAge = this.calculateAge(birthDate);
      // 将计算的年龄保存到数据中，确保medical-card.js可以读取
      medicalInfoCopy.basicInfo.calculatedAge = calculatedAge;
    }
    
    // 在保存前格式化体征信息的单位（在副本上操作）
    this.formatVitalSignsUnitsForSave(medicalInfoCopy);
    
    // 清理旧的血型字段，确保数据一致性
    if (medicalInfoCopy.basicInfo && medicalInfoCopy.basicInfo.bloodType) {
      delete medicalInfoCopy.basicInfo.bloodType;
    }
    
    // 更新 this.data.medicalInfo 为格式化后的副本
    this.setData({ medicalInfo: medicalInfoCopy });
    
    // 显示保存中提示
    wx.showLoading({
      title: '保存中...',
    });
    
    // 确保云开发已初始化
    if (!wx.cloud) {
      wx.hideLoading();
      wx.showToast({
        title: '网络连接失败，已保存到本地',
        icon: 'none'
      });
      this.saveToLocalStorage();
      return;
    }
    
    // 不自动登录，改为检查登录状态
    const authUtils = require('../../utils/auth.js');
    authUtils.checkLoginStatus()
      .then(() => {
        this.saveToCloud();
      })
      .catch(() => {
        wx.hideLoading();
        wx.showToast({
          title: '请先在“我的”界面登录，已保存到本地',
          icon: 'none'
        });
        this.saveToLocalStorage();
      });
  },
  
  // 保存到云端
  saveToCloud() {
    // 重新初始化云开发（确保环境正确）
    try {
      wx.cloud.init({
        env: 'tatlin-6g6owcdr840e0401',
        traceUser: true
      });
    } catch (error) {
      console.error('云开发初始化失败:', error);
    }
    
    // 获取原始数据进行比较
    const originalData = wx.getStorageSync('medicalInfo');
    let hasDataChanged = true;
    
    if (originalData) {
      try {
        const parsedOriginalData = JSON.parse(originalData);
        hasDataChanged = this.compareMedicalData(parsedOriginalData, this.data.medicalInfo);
      } catch (e) {
        console.error('解析原始数据失败:', e);
      }
    }
    
    // 确定保存操作类型
    const action = this.data.medicalInfo._id ? 'update' : 'create';
    
    // 准备保存数据
    const saveData = {
      ...this.data.medicalInfo,
      updateTime: new Date().toISOString(),
      version: '2.0',
      securityHash: this.generateSecurityHash(this.data.medicalInfo)
    };
    
    // 调用云函数保存到数据库
    const authUtils = require('../../utils/auth.js');
    
    authUtils.safeCallFunction('saveMedicalInfo', {
      medicalInfo: saveData,
      action: action
    })
    .then(res => {
      wx.hideLoading();
      
      if (res.result.success) {
        // 更新本地数据ID
        if (res.result.data._id) {
          const updatedMedicalInfo = { ...this.data.medicalInfo, _id: res.result.data._id };
          this.setData({
            medicalInfo: updatedMedicalInfo
          });
        }
        
        // 保存本地数据（不包含同步，因为我们在这里直接同步）
        const safeLocalData = this.createSafeLocalData(this.data.medicalInfo);
        wx.setStorageSync('medicalInfo', JSON.stringify(safeLocalData));
        
        // 只有当数据发生变化时才触发健康数据同步和显示提示
        if (hasDataChanged) {
          this.triggerHealthDataSync();
          
          wx.showToast({
            title: res.result.message || '保存成功',
            icon: 'success'
          });
        } else {
          console.log('数据未发生变化，不显示保存提示');
          wx.showToast({
            title: '数据已是最新',
            icon: 'none',
            duration: 1000
          });
        }
        
        setTimeout(() => {
          this.safeBack();
        }, 1500);
      } else {
        wx.showToast({
          title: res.result.error || '保存失败，已保存到本地',
          icon: 'none'
        });
        this.saveToLocalStorage();
      }
    }).catch(error => {
      wx.hideLoading();
      console.error('云函数调用失败:', error);
      
      wx.showToast({
        title: '网络异常，已保存到本地',
        icon: 'none'
      });
      this.saveToLocalStorage();
    });
  },
  
  // 保存到本地存储
  saveToLocalStorage() {
    try {
      // 获取原始数据进行比较
      const originalData = wx.getStorageSync('medicalInfo');
      let hasDataChanged = true;
      
      if (originalData) {
        try {
          const parsedOriginalData = JSON.parse(originalData);
          hasDataChanged = this.compareMedicalData(parsedOriginalData, this.data.medicalInfo);
        } catch (e) {
          console.error('解析原始数据失败:', e);
        }
      }
      
      // 创建本地存储数据
      const safeLocalData = this.createSafeLocalData(this.data.medicalInfo);
      wx.setStorageSync('medicalInfo', JSON.stringify(safeLocalData));
      
      // 只有当数据发生变化时才触发健康数据同步和显示提示
      if (hasDataChanged) {
        this.triggerHealthDataSync();
        
        wx.showToast({
          title: '已保存到本地',
          icon: 'success'
        });
      } else {
        console.log('数据未发生变化，不显示保存提示');
        wx.showToast({
          title: '数据已是最新',
          icon: 'none',
          duration: 1000
        });
      }
      
      setTimeout(() => {
        this.safeBack();
      }, 1500);
    } catch (e) {
      console.error('本地存储失败:', e);
      wx.showToast({
        title: '本地存储失败',
        icon: 'none'
      });
    }
  },
  
  // 创建本地存储数据（不脱敏处理）
  createSafeLocalData(medicalInfo) {
    const safeData = JSON.parse(JSON.stringify(medicalInfo));
    
    // 移除加密相关字段
    delete safeData.encryptedData;
    delete safeData.securityHash;
    
    // 标记为本地数据
    safeData.isLocalData = true;
    safeData.localSaveTime = new Date().toISOString();
    
    return safeData;
  },
  
  // 生成安全哈希
  generateSecurityHash(medicalInfo) {
    // 简单的数据完整性校验
    const keyFields = [
      medicalInfo.basicInfo?.name || '',
      medicalInfo.basicInfo?.birthDate || '',
      medicalInfo.contacts?.primary?.phone || ''
    ];
    
    return keyFields.join('|').length.toString();
  },

  // 标准化数据值，去除单位等格式化内容
  normalizeValue(value, field) {
    if (!value) return value;
    
    const str = String(value).trim();
    
    // 处理血型标准化
    if (field === 'aboBloodType' || field === 'rhBloodType') {
      return str.replace(/型$/, '').toUpperCase();
    }
    
    // 处理身高体重标准化（去除单位）
    if (field === 'height' || field === 'weight') {
      return str.replace(/(cm|kg|公斤|厘米)$/i, '').trim();
    }
    
    // 处理体征信息标准化
    if (field === 'bloodPressure') {
      return str.replace(/\s*mmHg$/i, '').trim();
    }
    
    if (field === 'heartRate') {
      return str.replace(/\s*(次\/分|bpm)$/i, '').trim();
    }
    
    if (field === 'bloodSugar') {
      return str.replace(/\s*mmol\/L$/i, '').trim();
    }
    
    return str;
  },

  // 比较医疗数据是否发生变化
  compareMedicalData(originalData, newData) {
    // 如果原数据为空，新数据不为空，则认为有变化
    if (!originalData && newData) {
      return true;
    }
    
    // 如果原数据不为空，新数据为空，则认为有变化
    if (originalData && !newData) {
      return true;
    }
    
    // 比较关键字段
    try {
      // 比较基本信息
      const originalBasic = originalData.basicInfo || {};
      const newBasic = newData.basicInfo || {};
      
      // 处理血型字段的特殊比较逻辑
      // 如果原始数据有旧格式的bloodType，需要转换后再比较
      let originalAboBloodType = originalBasic.aboBloodType;
      let originalRhBloodType = originalBasic.rhBloodType;
      
      if (originalBasic.bloodType && !originalAboBloodType && !originalRhBloodType) {
        // 转换旧格式血型
        const bloodType = originalBasic.bloodType;
        if (bloodType.includes('A') && !bloodType.includes('AB')) {
          originalAboBloodType = 'A';
        } else if (bloodType.includes('B') && !bloodType.includes('AB')) {
          originalAboBloodType = 'B';
        } else if (bloodType.includes('AB')) {
          originalAboBloodType = 'AB';
        } else if (bloodType.includes('O')) {
          originalAboBloodType = 'O';
        }
        
        if (bloodType.includes('阳') || bloodType.includes('+')) {
          originalRhBloodType = 'Rh阳';
        } else if (bloodType.includes('阴') || bloodType.includes('-')) {
          originalRhBloodType = 'Rh阴';
        } else {
          originalRhBloodType = '未知';
        }
      }
      
      // 比较血型字段
      const originalAboNormalized = this.normalizeValue(originalAboBloodType, 'aboBloodType');
      const newAboNormalized = this.normalizeValue(newBasic.aboBloodType, 'aboBloodType');
      const originalRhNormalized = this.normalizeValue(originalRhBloodType, 'rhBloodType');
      const newRhNormalized = this.normalizeValue(newBasic.rhBloodType, 'rhBloodType');
      
      if (originalAboNormalized !== newAboNormalized) {
        console.log(`ABO血型发生变化: ${originalAboBloodType} -> ${newBasic.aboBloodType} (标准化后: ${originalAboNormalized} -> ${newAboNormalized})`);
        return true;
      }
      
      if (originalRhNormalized !== newRhNormalized) {
        console.log(`Rh血型发生变化: ${originalRhBloodType} -> ${newBasic.rhBloodType} (标准化后: ${originalRhNormalized} -> ${newRhNormalized})`);
        return true;
      }
      
      // 比较其他基本信息字段
      const basicFields = ['name', 'gender', 'birthDate', 'height', 'weight'];
      for (const field of basicFields) {
        const originalValue = this.normalizeValue(originalBasic[field], field);
        const newValue = this.normalizeValue(newBasic[field], field);
        
        if (originalValue !== newValue) {
          console.log(`基本信息字段 ${field} 发生变化: ${originalBasic[field]} -> ${newBasic[field]} (标准化后: ${originalValue} -> ${newValue})`);
          return true;
        }
      }
      
      // 比较体征信息
      const originalVital = originalData.vitalSigns || {};
      const newVital = newData.vitalSigns || {};
      
      const vitalFields = ['bloodPressure', 'heartRate', 'bloodSugar'];
      for (const field of vitalFields) {
        const originalValue = this.normalizeValue(originalVital[field], field);
        const newValue = this.normalizeValue(newVital[field], field);
        
        if (originalValue !== newValue) {
          console.log(`体征信息字段 ${field} 发生变化: ${originalVital[field]} -> ${newVital[field]} (标准化后: ${originalValue} -> ${newValue})`);
          return true;
        }
      }
      
      // 比较医疗史
      const originalHistory = originalData.medicalHistory || {};
      const newHistory = newData.medicalHistory || {};
      
      // 比较过敏史数组
      if (!this.compareArrays(originalHistory.allergies || [], newHistory.allergies || [])) {
        console.log('过敏史发生变化');
        return true;
      }
      
      // 比较主要诊断数组
      if (!this.compareArrays(originalHistory.mainDiagnosis || [], newHistory.mainDiagnosis || [])) {
        console.log('主要诊断发生变化');
        return true;
      }
      
      // 比较手术史数组
      if (!this.compareArrays(originalHistory.surgeries || [], newHistory.surgeries || [])) {
        console.log('手术史发生变化');
        return true;
      }
      
      // 比较药物信息数组
      if (!this.compareMedicationArrays(originalData.medications || [], newData.medications || [])) {
        console.log('药物信息发生变化');
        return true;
      }
      
      // 比较联系人信息
      const originalContacts = originalData.contacts || {};
      const newContacts = newData.contacts || {};
      
      // 比较主要联系人
      const originalPrimary = originalContacts.primary || {};
      const newPrimary = newContacts.primary || {};
      
      const contactFields = ['name', 'relation', 'phone'];
      for (const field of contactFields) {
        if (originalPrimary[field] !== newPrimary[field]) {
          console.log(`主要联系人字段 ${field} 发生变化: ${originalPrimary[field]} -> ${newPrimary[field]}`);
          return true;
        }
      }
      
      // 比较医生联系人
      const originalDoctor = originalContacts.doctor || {};
      const newDoctor = newContacts.doctor || {};
      
      const doctorFields = ['name', 'hospital', 'department', 'phone'];
      for (const field of doctorFields) {
        if (originalDoctor[field] !== newDoctor[field]) {
          console.log(`医生联系人字段 ${field} 发生变化: ${originalDoctor[field]} -> ${newDoctor[field]}`);
          return true;
        }
      }
      
      // 所有数据都相同
      console.log('医疗数据未发生变化');
      return false;
      
    } catch (error) {
      console.error('比较医疗数据时出错:', error);
      // 出错时认为有变化，确保数据能够保存
      return true;
    }
  },

  // 比较简单数组
  compareArrays(arr1, arr2) {
    if (arr1.length !== arr2.length) {
      return false;
    }
    
    for (let i = 0; i < arr1.length; i++) {
      if (arr1[i] !== arr2[i]) {
        return false;
      }
    }
    
    return true;
  },

  // 比较药物信息数组
  compareMedicationArrays(arr1, arr2) {
    if (arr1.length !== arr2.length) {
      return false;
    }
    
    for (let i = 0; i < arr1.length; i++) {
      const med1 = arr1[i] || {};
      const med2 = arr2[i] || {};
      
      if (med1.name !== med2.name || 
          med1.dosage !== med2.dosage || 
          med1.frequency !== med2.frequency || 
          med1.timing !== med2.timing) {
        return false;
      }
    }
    
    return true;
  },

  // 触发健康数据同步
  triggerHealthDataSync() {
    try {
      // 获取当前页面栈
      const pages = getCurrentPages();
      
      // 查找profile页面
      const profilePage = pages.find(page => page.route === 'pages/profile/profile');
      
      if (profilePage && profilePage.syncHealthDataFromMedicalCard) {
        // 如果profile页面存在且有同步方法，直接调用
        console.log('直接调用profile页面的同步方法');
        profilePage.syncHealthDataFromMedicalCard();
      } else {
        // 如果profile页面不在页面栈中，设置一个标记，让profile页面在下次显示时自动同步
        console.log('设置健康数据同步标记');
        wx.setStorageSync('needHealthDataSync', true);
      }
    } catch (error) {
      console.error('触发健康数据同步失败:', error);
      // 设置标记作为备用方案
      wx.setStorageSync('needHealthDataSync', true);
    }
  },

  // 安全返回，避免页面栈不足时返回失败
  safeBack() {
    try {
      const pages = getCurrentPages();
      if (pages && pages.length > 1) {
        wx.navigateBack();
      } else {
        wx.switchTab({ url: '/pages/index/index' });
      }
    } catch (e) {
      wx.switchTab({ url: '/pages/index/index' });
    }
  }
})