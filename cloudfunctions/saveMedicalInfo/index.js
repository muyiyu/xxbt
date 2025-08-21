// 云函数入口文件
const cloud = require('wx-server-sdk')
const crypto = require('crypto')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 加密工具函数
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'your-32-char-secret-key-here-123'
const ALGORITHM = 'aes-256-cbc'

// 加密敏感信息
function encryptSensitiveData(text) {
  if (!text) return text
  
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipher(ALGORITHM, ENCRYPTION_KEY)
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  
  return iv.toString('hex') + ':' + encrypted
}

// 加密医疗信息中的敏感字段
function encryptMedicalInfo(medicalInfo) {
  const sensitiveFields = [
    'basicInfo.name',
    'basicInfo.idCard',
    'contacts.primary.name',
    'contacts.primary.phone',
    'contacts.doctor.name',
    'contacts.doctor.phone'
  ]
  
  const encrypted = JSON.parse(JSON.stringify(medicalInfo))
  
  sensitiveFields.forEach(field => {
    const keys = field.split('.')
    let obj = encrypted
    
    for (let i = 0; i < keys.length - 1; i++) {
      if (obj[keys[i]]) {
        obj = obj[keys[i]]
      } else {
        return
      }
    }
    
    const lastKey = keys[keys.length - 1]
    if (obj[lastKey]) {
      obj[lastKey] = encryptSensitiveData(obj[lastKey])
    }
  })
  
  return encrypted
}

// 生成安全的医疗信息ID
function generateSecureMedicalId() {
  const timestamp = Date.now().toString()
  const randomBytes = crypto.randomBytes(8).toString('hex')
  const hash = crypto.createHash('sha256')
    .update(timestamp + randomBytes + ENCRYPTION_KEY)
    .digest('hex')
    .substring(0, 16)
  
  return `med_${timestamp}_${hash}`
}

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  
  console.log('openid:', openid)
  console.log('event action:', event.action)
  
  try {
    const { medicalInfo, action } = event
    
    if (!medicalInfo) {
      return {
        success: false,
        message: '医疗信息不能为空'
      }
    }
    
    // 严格的用户验证 - 生产环境必须有openid
    if (!openid) {
      return {
        success: false,
        message: '用户身份验证失败，请重新登录'
      }
    }
    
    console.log('使用的用户ID:', openid)
    
    // 数据验证
    if (!medicalInfo.basicInfo || !medicalInfo.basicInfo.name) {
      return {
        success: false,
        message: '基本信息不完整'
      }
    }
    
    // 1. 显式定义核心医疗数据，确保用于哈希计算的数据源是纯净的
    const coreMedicalInfo = {
      basicInfo: medicalInfo.basicInfo,
      medicalHistory: medicalInfo.medicalHistory,
      medications: medicalInfo.medications,
      contacts: medicalInfo.contacts,
      vitalSigns: medicalInfo.vitalSigns
    };

    // 清理可能从前端传来的 undefined 值，避免影响哈希结果
    Object.keys(coreMedicalInfo).forEach(key => {
      if (coreMedicalInfo[key] === undefined) {
        delete coreMedicalInfo[key];
      }
    });

    // 2. 加密核心医疗信息
    const encryptedCoreInfo = encryptMedicalInfo(coreMedicalInfo);

    // 3. 基于加密后的核心数据和 openid 计算数据完整性哈希
    // 注意：这里的 JSON.stringify 的对象 (encryptedCoreInfo) 和 loadMedicalInfo 中构造的对象必须结构一致
    const dataIntegrity = crypto.createHash('sha256')
      .update(JSON.stringify(encryptedCoreInfo) + openid)
      .digest('hex');

    // 4. 组合要存入数据库的最终对象
    const dataToSave = {
      ...encryptedCoreInfo, // 包含加密的核心字段
      _openid: openid,
      secureId: generateSecureMedicalId(),
      updateTime: new Date(),
      // createTime 保留原有逻辑，但它不参与哈希计算
      createTime: medicalInfo.createTime || new Date(),
      version: '2.2', // 版本升级，反映新的哈希逻辑
      dataIntegrity: dataIntegrity
    };
    
    let result
    
    // 查询是否已存在用户记录（每个用户只能有一个医疗信息）
    const existingRecord = await db.collection('medical_info')
      .where({
        _openid: openid
      })
      .get()
    
    if (existingRecord.data.length > 0) {
      console.log('更新现有医疗信息记录')
      
      // 验证数据完整性
      const existingData = existingRecord.data[0]
      if (existingData._openid !== openid) {
        return {
          success: false,
          message: '数据访问权限验证失败'
        }
      }
      
      // 更新现有记录
      const updateData = { ...dataToSave }
      delete updateData._openid // _openid 不能在 update 中修改
      delete updateData._id // _id 不能在 update 中修改
      
      result = await db.collection('medical_info')
        .doc(existingData._id)
        .update({
          data: updateData
        })
      
      result._id = existingData._id
      result.secureId = dataToSave.secureId
      
    } else {
      console.log('创建新的医疗信息记录')
      
      // 创建新记录
      result = await db.collection('medical_info')
        .add({
          data: dataToSave
        })
      
      result.secureId = dataToSave.secureId
    }
    
    return {
      success: true,
      data: result,
      message: '医疗信息保存成功'
    }
  } catch (error) {
    console.error('保存医疗信息失败:', error)
    return {
      success: false,
      message: '保存医疗信息失败',
      error: error.message
    }
  }
}