// 云函数入口文件
const cloud = require('wx-server-sdk')
const crypto = require('crypto')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 加密配置（与generateQRCode保持一致）
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'your-32-char-secret-key-here-123'
const QR_SECRET = process.env.QR_SECRET || 'qr-secret-key-for-medical-info'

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

// 解密敏感医疗信息
function decryptSensitiveData(encryptedText) {
  if (!encryptedText) return ''
  
  try {
    const decipher = crypto.createDecipher('aes-256-cbc', ENCRYPTION_KEY)
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    return decrypted
  } catch (error) {
    console.error('解密敏感数据失败:', error)
    return ''
  }
}

// 解密医疗信息
function decryptMedicalInfo(encryptedMedicalInfo) {
  if (!encryptedMedicalInfo) return null
  
  const decrypted = { ...encryptedMedicalInfo }
  
  // 解密敏感字段
  if (decrypted.basicInfo) {
    if (decrypted.basicInfo.name) {
      decrypted.basicInfo.name = decryptSensitiveData(decrypted.basicInfo.name)
    }
    if (decrypted.basicInfo.idCard) {
      decrypted.basicInfo.idCard = decryptSensitiveData(decrypted.basicInfo.idCard)
    }
  }
  
  if (decrypted.emergencyContact) {
    if (decrypted.emergencyContact.name) {
      decrypted.emergencyContact.name = decryptSensitiveData(decrypted.emergencyContact.name)
    }
    if (decrypted.emergencyContact.phone) {
      decrypted.emergencyContact.phone = decryptSensitiveData(decrypted.emergencyContact.phone)
    }
  }
  
  return decrypted
}

// 云函数入口函数
exports.main = async (event, context) => {
  try {
    const { qrId, qr, accessType = 'scan' } = event
    const { OPENID } = cloud.getWXContext()
    
    console.log('解析二维码请求:', { qrId, qr, accessType, OPENID })
    
    // 支持两种参数格式：qrId（旧版）和qr（新版加密）
    const targetQrId = qr || qrId
    
    if (!targetQrId) {
      return {
        success: false,
        message: '二维码标识不能为空'
      }
    }
    
    // 从数据库查询二维码信息
    const qrResult = await db.collection('medical_qrcodes')
      .where({
        qrId: targetQrId
      })
      .get()
    
    if (qrResult.data.length === 0) {
      return {
        success: false,
        message: '二维码不存在或已失效'
      }
    }
    
    const qrData = qrResult.data[0]
    
    // 验证二维码是否有效
    if (!qrData.isActive) {
      return {
        success: false,
        message: '二维码已失效'
      }
    }
    
    // 解密二维码数据（如果有加密数据）
    let decryptedQRData = null
    if (qrData.encryptedData) {
      decryptedQRData = decryptQRId(qrData.encryptedData)
      if (!decryptedQRData) {
        return {
          success: false,
          message: '二维码数据解析失败'
        }
      }
      
      // 验证时间戳（可选：检查二维码是否过期）
      const qrAge = Date.now() - decryptedQRData.ts
      const maxAge = 30 * 24 * 60 * 60 * 1000 // 30天
      if (qrAge > maxAge) {
        return {
          success: false,
          message: '二维码已过期'
        }
      }
    }
    
    // 获取医疗信息（通过medicalInfoId查询medical_info集合）
    let medicalInfo = null
    
    if (qrData.medicalInfo) {
      // 如果二维码记录中直接包含医疗信息（旧版格式）
      medicalInfo = qrData.medicalInfo
    } else if (qrData.medicalInfoId) {
      // 如果二维码记录中只有medicalInfoId（新版格式）
      const medicalInfoResult = await db.collection('medical_info')
        .doc(qrData.medicalInfoId)
        .get()
      
      if (medicalInfoResult.data) {
        medicalInfo = medicalInfoResult.data
      }
    }

    if (!medicalInfo) {
      return {
        success: false,
        error: '医疗信息数据不完整'
      }
    }
    
    // 验证医疗信息完整性
    if (!medicalInfo.basicInfo || !medicalInfo.basicInfo.name) {
      return {
        success: false,
        error: '医疗信息数据不完整'
      }
    }
    
    // 解密医疗信息
    medicalInfo = decryptMedicalInfo(medicalInfo)
    
    // 更新访问记录
    await db.collection('medical_qrcodes')
      .doc(qrData._id)
      .update({
        data: {
          accessCount: (qrData.accessCount || 0) + 1,
          lastAccessTime: new Date(),
          accessLog: db.command.push({
            accessTime: new Date(),
            accessType: accessType,
            scannerOpenId: OPENID || 'anonymous',
            userAgent: event.userAgent || 'unknown'
          })
        }
      })
    
    // 显示完整医疗信息（不进行脱敏处理）
    console.log('显示完整医疗信息，访问类型:', accessType)
    
    return {
      success: true,
      data: {
        qrId: qrData.qrId,
        medicalInfo: medicalInfo,
        createTime: qrData.createTime,
        updateTime: qrData.updateTime,
        accessCount: (qrData.accessCount || 0) + 1,
        fullAccess: accessType === 'emergency',
        version: qrData.version || 1
      },
      message: '医疗信息获取成功'
    }
    
  } catch (error) {
    console.error('解析二维码失败:', error)
    return {
      success: false,
      message: '解析二维码失败',
      error: error.message
    }
  }
}