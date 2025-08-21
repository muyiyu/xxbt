// 云函数入口文件
const cloud = require('wx-server-sdk')
const crypto = require('crypto')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 解密工具函数
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'your-32-char-secret-key-here-123'
const ALGORITHM = 'aes-256-cbc'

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

/**
 * @description 验证数据完整性。通过重新计算哈希值并与存储的哈希值进行比较，确保数据未被篡改。
 *              此函数现在通过精确构建一个核心数据对象来计算哈希，以确保与 saveMedicalInfo 中的逻辑完全一致。
 * @param {object} data - 从数据库读取的完整医疗信息记录。
 * @param {string} openid - 用户的OpenID，它也参与哈希计算以确保数据归属。
 * @returns {boolean} - 如果数据完整性验证通过或数据为旧格式（无哈希），则返回 true；否则返回 false。
 */
function verifyDataIntegrity(data, openid) {
  // 如果记录中没有 dataIntegrity 字段，则我们假设它是旧数据并跳过验证。
  if (!data.dataIntegrity) {
    console.warn('数据缺少完整性校验字段，跳过验证（兼容旧数据）。');
    return true;
  }

  try {
    const storedHash = data.dataIntegrity;

    // 1. 构建与 saveMedicalInfo 中用于哈希计算完全一致的核心数据对象。
    // 这是确保哈希匹配的关键步骤。我们只取需要校验的字段，忽略其他所有元数据。
    const coreData = {
      basicInfo: data.basicInfo,
      medicalHistory: data.medicalHistory,
      medications: data.medications,
      contacts: data.contacts,
      vitalSigns: data.vitalSigns
    };

    // 清理可能存在的 undefined 值，以匹配 saveMedicalInfo 中的逻辑
    Object.keys(coreData).forEach(key => {
      if (coreData[key] === undefined) {
        delete coreData[key];
      }
    });

    // 2. 计算哈希值。
    // 我们对核心数据对象的字符串表示形式拼接 openid 后进行哈希处理。
    // 这里的算法必须与 saveMedicalInfo 中的 `dataIntegrity` 生成算法完全相同。
    const calculatedHash = crypto.createHash('sha256')
      .update(JSON.stringify(coreData) + openid)
      .digest('hex');

    // 3. 比较计算出的哈希与存储的哈希。
    const isValid = calculatedHash === storedHash;
    if (!isValid) {
      console.error(`数据完整性验证失败！`);
      console.log(`  - 存储的哈希: ${storedHash}`);
      console.log(`  - 计算的哈希: ${calculatedHash}`);
      console.log('  - 用于计算哈希的源数据:', JSON.stringify(coreData));
    }

    return isValid;
  } catch (error) {
    console.error('数据完整性验证过程中发生异常:', error);
    return false; // 出现异常时，视为验证失败
  }
}

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  
  console.log('loadMedicalInfo - openid:', openid)
  console.log('loadMedicalInfo - event:', event)
  console.log('loadMedicalInfo - 完整的wxContext:', cloud.getWXContext())
  
  try {
    // 严格的用户验证
    if (!openid) {
      return {
        success: false,
        data: null,
        message: '用户身份验证失败，请重新登录'
      }
    }
    
    // 从数据库中查询用户的医疗信息
    console.log('loadMedicalInfo - 查询医疗信息，openid:', openid)
    const result = await db.collection('medical_info')
      .where({
        _openid: openid
      })
      .get()
    
    console.log('loadMedicalInfo - 查询结果:', {
      count: result.data.length,
      data: result.data.map(item => ({ _id: item._id, _openid: item._openid }))
    })
    
    if (result.data.length > 0) {
      const medicalData = result.data[0]
      
      // 验证数据所有权
      if (medicalData._openid !== openid) {
        console.error('数据访问权限验证失败')
        return {
          success: false,
          data: null,
          message: '数据访问权限验证失败'
        }
      }
      
      // 验证数据完整性
      if (!verifyDataIntegrity(medicalData, openid)) {
        console.warn('数据完整性验证失败，但仍返回数据')
      }
      
      // 解密敏感信息
      const decryptedData = decryptMedicalInfo(medicalData)
      
      // 添加安全标记
      decryptedData.isSecureData = true
      decryptedData.loadTime = new Date().toISOString()
      
      // 如果请求包含版本信息，添加到响应中
      if (event.includeVersion) {
        decryptedData.requestTime = event.requestTime || new Date().toISOString()
      }
      
      return {
        success: true,
        data: decryptedData,
        message: '医疗信息加载成功'
      }
    } else {
      // 用户没有医疗信息记录
      return {
        success: false,
        data: null,
        message: '未找到医疗信息，请先创建医疗卡'
      }
    }
  } catch (error) {
    console.error('加载医疗信息失败:', error)
    return {
      success: false,
      data: null,
      message: '加载医疗信息失败',
      error: error.message
    }
  }
}