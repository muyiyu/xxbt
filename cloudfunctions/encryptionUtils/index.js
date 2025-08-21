// 云函数入口文件
const cloud = require('wx-server-sdk')
const crypto = require('crypto')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 加密密钥（在生产环境中应该从环境变量获取）
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'your-32-char-secret-key-here-123'
const ALGORITHM = 'aes-256-cbc'

// 加密函数
function encrypt(text) {
  if (!text) return text
  
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipher(ALGORITHM, ENCRYPTION_KEY)
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  
  return iv.toString('hex') + ':' + encrypted
}

// 解密函数
function decrypt(encryptedText) {
  if (!encryptedText || !encryptedText.includes(':')) return encryptedText
  
  try {
    const textParts = encryptedText.split(':')
    const iv = Buffer.from(textParts.shift(), 'hex')
    const encryptedData = textParts.join(':')
    
    const decipher = crypto.createDecipher(ALGORITHM, ENCRYPTION_KEY)
    let decrypted = decipher.update(encryptedData, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    
    return decrypted
  } catch (error) {
    console.error('解密失败:', error)
    return encryptedText // 返回原文本，避免数据丢失
  }
}

// 加密敏感医疗信息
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
    
    // 导航到嵌套对象
    for (let i = 0; i < keys.length - 1; i++) {
      if (obj[keys[i]]) {
        obj = obj[keys[i]]
      } else {
        return // 字段不存在，跳过
      }
    }
    
    const lastKey = keys[keys.length - 1]
    if (obj[lastKey]) {
      obj[lastKey] = encrypt(obj[lastKey])
    }
  })
  
  return encrypted
}

// 解密敏感医疗信息
function decryptMedicalInfo(encryptedMedicalInfo) {
  const sensitiveFields = [
    'basicInfo.name',
    'basicInfo.idCard',
    'contacts.primary.name', 
    'contacts.primary.phone',
    'contacts.doctor.name',
    'contacts.doctor.phone'
  ]
  
  const decrypted = JSON.parse(JSON.stringify(encryptedMedicalInfo))
  
  sensitiveFields.forEach(field => {
    const keys = field.split('.')
    let obj = decrypted
    
    // 导航到嵌套对象
    for (let i = 0; i < keys.length - 1; i++) {
      if (obj[keys[i]]) {
        obj = obj[keys[i]]
      } else {
        return // 字段不存在，跳过
      }
    }
    
    const lastKey = keys[keys.length - 1]
    if (obj[lastKey]) {
      obj[lastKey] = decrypt(obj[lastKey])
    }
  })
  
  return decrypted
}

// 生成安全的唯一标识符
function generateSecureId(prefix = 'med') {
  const timestamp = Date.now().toString()
  const randomBytes = crypto.randomBytes(8).toString('hex')
  const hash = crypto.createHash('sha256')
    .update(timestamp + randomBytes + ENCRYPTION_KEY)
    .digest('hex')
    .substring(0, 16)
  
  return `${prefix}_${timestamp}_${hash}`
}

// 云函数入口函数
exports.main = async (event, context) => {
  const { action, data } = event
  
  try {
    switch (action) {
      case 'encrypt':
        return {
          success: true,
          data: encryptMedicalInfo(data)
        }
        
      case 'decrypt':
        return {
          success: true,
          data: decryptMedicalInfo(data)
        }
        
      case 'generateId':
        return {
          success: true,
          data: generateSecureId(data?.prefix)
        }
        
      case 'encryptText':
        return {
          success: true,
          data: encrypt(data?.text)
        }
        
      case 'decryptText':
        return {
          success: true,
          data: decrypt(data?.text)
        }
        
      default:
        return {
          success: false,
          error: '不支持的操作类型'
        }
    }
  } catch (error) {
    console.error('加密工具函数执行失败:', error)
    return {
      success: false,
      error: error.message || '加密操作失败'
    }
  }
}

// 导出工具函数供其他云函数使用
module.exports = {
  encrypt,
  decrypt,
  encryptMedicalInfo,
  decryptMedicalInfo,
  generateSecureId
}