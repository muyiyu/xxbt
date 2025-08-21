// 用户医疗信息数据模型
const defaultUserMedicalInfo = {
  basicInfo: {
    name: '',
    gender: '',
    birthDate: '', // 出生年月日，格式：YYYY-MM-DD
    bloodType: '',
    weight: '',
    height: ''
  },
  medicalHistory: {
    mainDiagnosis: [], // 主要诊断/病史
    allergies: [],     // 过敏史
    surgeries: []      // 手术史
  },
  medications: [],     // 用药信息
  vitalSigns: {        // 最近体征
    bloodPressure: '',
    heartRate: '',
    bloodSugar: '',
    updateTime: ''
  },
  contacts: {          // 紧急联系人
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

// 示例数据
const sampleUserMedicalInfo = {
  basicInfo: {
    name: '张三',
    gender: '男',
    birthDate: '1960-05-15', // 出生年月日
    bloodType: 'A型',
    weight: '70kg',
    height: '175cm'
  },
  medicalHistory: {
    mainDiagnosis: ['2型糖尿病(10年)', '高血压(8年)', '冠心病(5年)'],
    allergies: ['青霉素', '磺胺类药物'],
    surgeries: ['2018年冠状动脉支架植入']
  },
  medications: [
    {
      name: '格列美脲片',
      dosage: '2mg',
      frequency: '每日1次',
      timing: '早餐前30分钟'
    },
    {
      name: '缬沙坦胶囊',
      dosage: '80mg',
      frequency: '每日1次',
      timing: '早餐后'
    },
    {
      name: '阿司匹林肠溶片',
      dosage: '100mg',
      frequency: '每日1次',
      timing: '晚餐后'
    },
    {
      name: '瑞舒伐他汀钙片',
      dosage: '10mg',
      frequency: '每日1次',
      timing: '睡前'
    }
  ],
  vitalSigns: {
    bloodPressure: '135/85mmHg',
    heartRate: '72次/分',
    bloodSugar: '空腹6.2mmol/L',
    updateTime: '2025-08-15'
  },
  contacts: {
    primary: {
      name: '李四',
      relation: '儿子',
      phone: '13800138000'
    },
    doctor: {
      name: '王医生',
      hospital: '协和医院',
      department: '内分泌科',
      phone: '13900139000'
    }
  }
};

module.exports = {
  defaultUserMedicalInfo,
  sampleUserMedicalInfo
};