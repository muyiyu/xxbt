// 云函数入口文件
const cloud = require('wx-server-sdk')
const crypto = require('crypto')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 解密配置
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'your-32-char-secret-key-here-123'
const QR_SECRET = process.env.QR_SECRET || 'qr-secret-key-for-medical-info'
const ALGORITHM = 'aes-256-cbc'

// 解密二维码标识符
function decryptQRId(encryptedData) {
  try {
    const decipher = crypto.createDecipher('aes-256-cbc', QR_SECRET)
    let decrypted = decipher.update(encryptedData, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    
    return JSON.parse(decrypted)
  } catch (error) {
    console.error('解密二维码数据失败:', error)
    return null
  }
}

// 解密敏感信息
function decryptSensitiveData(encryptedText) {
  if (!encryptedText || typeof encryptedText !== 'string' || !encryptedText.includes(':')) {
    return encryptedText
  }
  
  try {
    const parts = encryptedText.split(':')
    if (parts.length !== 2) return encryptedText
    
    const iv = Buffer.from(parts[0], 'hex')
    const encrypted = parts[1]
    
    const decipher = crypto.createDecipher(ALGORITHM, ENCRYPTION_KEY)
    let decrypted = decipher.update(encrypted, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    
    return decrypted
  } catch (error) {
    console.error('解密失败:', error)
    return encryptedText
  }
}

// 解密医疗信息中的敏感字段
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
    
    for (let i = 0; i < keys.length - 1; i++) {
      if (obj[keys[i]]) {
        obj = obj[keys[i]]
      } else {
        return
      }
    }
    
    const lastKey = keys[keys.length - 1]
    if (obj[lastKey]) {
      obj[lastKey] = decryptSensitiveData(obj[lastKey])
    }
  })
  
  return decrypted
}

// 验证二维码的有效性和时效性
function validateQRCode(qrData) {
  if (!qrData || !qrData.ts || !qrData.mid || !qrData.uid) {
    return { valid: false, reason: '二维码数据格式无效' }
  }
  
  // 检查时效性（7天有效期）
  const currentTime = Date.now()
  const qrTime = qrData.ts
  const maxAge = 7 * 24 * 60 * 60 * 1000 // 7天
  
  if (currentTime - qrTime > maxAge) {
    return { valid: false, reason: '二维码已过期，请重新生成' }
  }
  
  return { valid: true }
}

// 记录访问日志
async function logAccess(qrCodeId, scannerOpenId, medicalInfoId) {
  try {
    const accessLog = {
      scannerOpenId: scannerOpenId || 'anonymous',
      scanTime: new Date(),
      ipAddress: 'unknown', // 小程序环境无法获取真实IP
      userAgent: 'miniprogram'
    }
    
    // 更新二维码记录的访问次数和日志
    await db.collection('medical_qrcodes')
      .where({
        qrId: qrCodeId
      })
      .update({
        data: {
          accessCount: db.command.inc(1),
          lastAccessTime: new Date(),
          accessLog: db.command.push([accessLog])
        }
      })
    
    console.log('访问日志记录成功:', { qrCodeId, scannerOpenId })
  } catch (error) {
    console.error('记录访问日志失败:', error)
  }
}

// 云函数入口函数
exports.main = async (event, context) => {
  try {
    const { qrId, qrContent } = event
    const { OPENID } = cloud.getWXContext()
    
    console.log('扫描二维码请求:', { qrId, OPENID })
    
    if (!qrId) {
      return {
        success: false,
        message: '二维码标识符不能为空'
      }
    }
    
    // 从数据库查找二维码记录
    const qrCodeResult = await db.collection('medical_qrcodes')
      .where({
        qrId: qrId
      })
      .get()
    
    if (qrCodeResult.data.length === 0) {
      return {
        success: false,
        message: '二维码不存在或已失效'
      }
    }
    
    const qrCodeRecord = qrCodeResult.data[0]
    
    // 检查二维码是否激活
    if (!qrCodeRecord.isActive) {
      return {
        success: false,
        message: '二维码已被禁用'
      }
    }
    
    // 解密二维码数据
    const qrData = decryptQRId(qrCodeRecord.encryptedData)
    if (!qrData) {
      return {
        success: false,
        message: '二维码数据解析失败'
      }
    }
    
    // 验证二维码有效性
    const validation = validateQRCode(qrData)
    if (!validation.valid) {
      return {
        success: false,
        message: validation.reason
      }
    }
    
    // 获取医疗信息
    const medicalInfoResult = await db.collection('medical_info')
      .where({
        _id: qrData.mid,
        _openid: qrData.uid
      })
      .get()
    
    if (medicalInfoResult.data.length === 0) {
      return {
        success: false,
        message: '医疗信息不存在或已被删除'
      }
    }
    
    const medicalInfo = medicalInfoResult.data[0]
    
    // 验证数据完整性
    if (medicalInfo.secureId !== qrCodeRecord.secureId) {
      console.warn('数据完整性验证失败')
      return {
        success: false,
        message: '医疗信息数据完整性验证失败'
      }
    }
    
    // 记录访问日志
    await logAccess(qrId, OPENID, qrData.mid)
    
    // 解密医疗信息
    const decryptedMedicalInfo = decryptMedicalInfo(medicalInfo)
    
    // 移除敏感的系统字段
    delete decryptedMedicalInfo._id
    delete decryptedMedicalInfo._openid
    delete decryptedMedicalInfo.secureId
    delete decryptedMedicalInfo.dataIntegrity
    
    // 添加扫描信息
    decryptedMedicalInfo.scanInfo = {
      scanTime: new Date().toISOString(),
      qrId: qrId,
      isEmergencyAccess: true
    }
    
    console.log('二维码扫描成功:', { qrId, medicalInfoId: qrData.mid })
    
    return {
      success: true,
      data: decryptedMedicalInfo,
      message: '医疗信息获取成功'
    }
    
  } catch (error) {
    console.error('扫描二维码失败:', error)
    return {
      success: false,
      message: '扫描二维码失败',
      error: error.message
    }
  }
}