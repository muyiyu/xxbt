// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  
  try {
    const { medicalData } = event
    
    if (!medicalData) {
      return {
        success: false,
        message: '医疗数据不能为空',
        errors: ['medicalData is required']
      }
    }
    
    const errors = []
    const warnings = []
    
    // 验证基本信息
    if (medicalData.basicInfo) {
      const { name, gender, age, idCard, phone } = medicalData.basicInfo
      
      if (!name || name.trim().length === 0) {
        errors.push('姓名不能为空')
      }
      
      if (!gender || !['男', '女'].includes(gender)) {
        errors.push('性别必须为男或女')
      }
      
      if (!age || age < 0 || age > 150) {
        errors.push('年龄必须在0-150之间')
      }
      
      if (phone && !/^1[3-9]\d{9}$/.test(phone)) {
        warnings.push('手机号格式可能不正确')
      }
      
      if (idCard && !/^[1-9]\d{5}(18|19|20)\d{2}((0[1-9])|(1[0-2]))(([0-2][1-9])|10|20|30|31)\d{3}[0-9Xx]$/.test(idCard)) {
        warnings.push('身份证号格式可能不正确')
      }
    } else {
      errors.push('基本信息不能为空')
    }
    
    // 验证紧急联系人
    if (medicalData.emergencyContacts && medicalData.emergencyContacts.length > 0) {
      medicalData.emergencyContacts.forEach((contact, index) => {
        if (!contact.name || contact.name.trim().length === 0) {
          errors.push(`紧急联系人${index + 1}的姓名不能为空`)
        }
        
        if (!contact.phone || !/^1[3-9]\d{9}$/.test(contact.phone)) {
          errors.push(`紧急联系人${index + 1}的手机号格式不正确`)
        }
        
        if (!contact.relationship || contact.relationship.trim().length === 0) {
          warnings.push(`紧急联系人${index + 1}的关系信息为空`)
        }
      })
    }
    
    // 验证用药信息
    if (medicalData.medications && medicalData.medications.length > 0) {
      medicalData.medications.forEach((medication, index) => {
        if (!medication.name || medication.name.trim().length === 0) {
          warnings.push(`用药${index + 1}的药品名称为空`)
        }
        
        if (!medication.dosage || medication.dosage.trim().length === 0) {
          warnings.push(`用药${index + 1}的剂量信息为空`)
        }
      })
    }
    
    // 验证生命体征
    if (medicalData.vitals) {
      const { bloodPressure, heartRate, temperature, weight, height } = medicalData.vitals
      
      if (heartRate && (heartRate < 30 || heartRate > 200)) {
        warnings.push('心率数值可能异常')
      }
      
      if (temperature && (temperature < 35 || temperature > 42)) {
        warnings.push('体温数值可能异常')
      }
      
      if (weight && (weight < 20 || weight > 300)) {
        warnings.push('体重数值可能异常')
      }
      
      if (height && (height < 50 || height > 250)) {
        warnings.push('身高数值可能异常')
      }
    }
    
    const isValid = errors.length === 0
    
    return {
      success: true,
      data: {
        isValid,
        errors,
        warnings,
        summary: {
          totalErrors: errors.length,
          totalWarnings: warnings.length,
          validationStatus: isValid ? 'passed' : 'failed'
        }
      },
      message: isValid ? '医疗数据验证通过' : '医疗数据验证失败'
    }
  } catch (error) {
    console.error('验证医疗数据失败:', error)
    return {
      success: false,
      message: '验证医疗数据失败',
      error: error.message
    }
  }
}