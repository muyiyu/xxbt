// 云函数入口文件
const cloud = require('wx-server-sdk')
const QRCode = require('qrcode')
const crypto = require('crypto')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 加密配置
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'your-32-char-secret-key-here-123'
const QR_SECRET = process.env.QR_SECRET || 'qr-secret-key-for-medical-info'

// 生成加密的二维码标识符
function generateEncryptedQRId(medicalInfoId, openid) {
  const timestamp = Date.now()
  const randomBytes = crypto.randomBytes(8).toString('hex')
  
  // 创建包含医疗信息ID和用户ID的数据
  const qrData = {
    mid: medicalInfoId, // 医疗信息ID
    uid: openid, // 用户ID
    ts: timestamp, // 时间戳
    rnd: randomBytes // 随机数
  }
  
  // 加密二维码数据
  const cipher = crypto.createCipher('aes-256-cbc', QR_SECRET)
  let encrypted = cipher.update(JSON.stringify(qrData), 'utf8', 'hex')
  encrypted += cipher.final('hex')
  
  // 生成最终的二维码ID
  const qrId = `qr_${timestamp}_${crypto.createHash('sha256')
    .update(encrypted + QR_SECRET)
    .digest('hex')
    .substring(0, 16)}`
  
  return {
    qrId,
    encryptedData: encrypted,
    originalData: qrData
  }
}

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

// 云函数入口函数
exports.main = async (event, context) => {
  try {
    const { medicalInfoId } = event
    const { OPENID } = cloud.getWXContext()
    
    console.log('生成二维码请求:', { medicalInfoId, OPENID })
    console.log('generateQRCode - 完整的wxContext:', cloud.getWXContext())
    
    if (!OPENID) {
      return {
        success: false,
        message: '用户身份验证失败'
      }
    }
    
    let medicalInfo
    
    // 获取用户的医疗信息（每个用户只有一个）
    console.log('generateQRCode - 查询医疗信息，OPENID:', OPENID)
    const result = await db.collection('medical_info')
      .where({
        _openid: OPENID
      })
      .get()
    
    console.log('generateQRCode - 查询结果:', {
      count: result.data.length,
      data: result.data.map(item => ({ _id: item._id, _openid: item._openid }))
    })
    
    if (result.data.length === 0) {
      return {
        success: false,
        message: '未找到医疗信息，请先创建医疗卡'
      }
    }
    
    medicalInfo = result.data[0]
    
    // 验证医疗信息的完整性
    if (!medicalInfo.secureId) {
      return {
        success: false,
        message: '医疗信息数据不完整，请重新保存医疗信息'
      }
    }
    
    // 生成加密的二维码标识符
    const qrResult = generateEncryptedQRId(medicalInfo._id, OPENID)
    
    // 从事件中获取 fileID
    const { fileID } = event

    // 检查是否已存在该用户的二维码记录
    const existingQRCode = await db.collection('medical_qrcodes')
      .where({
        userId: OPENID,
        medicalInfoId: medicalInfo._id
      })
      .get()
    
    let qrCodeRecord
    
    if (existingQRCode.data.length > 0) {
      const oldFileID = existingQRCode.data[0].qrCodeFileID
      // 更新现有二维码记录
      const updateData = {
        qrId: qrResult.qrId,
        encryptedData: qrResult.encryptedData,
        updateTime: new Date(),
        version: medicalInfo.version || 1,
        qrCodeFileID: fileID // 更新 fileID
      }
      
      await db.collection('medical_qrcodes')
        .doc(existingQRCode.data[0]._id)
        .update({
          data: updateData
        })
      
      // 如果有新的 fileID 且与旧的不同，则删除旧文件
      if (fileID && oldFileID && fileID !== oldFileID) {
        await cloud.deleteFile({
          fileList: [oldFileID],
        })
      }
      
      qrCodeRecord = {
        ...existingQRCode.data[0],
        ...updateData,
        _id: existingQRCode.data[0]._id
      }
    } else {
      // 创建新的二维码记录
      const qrCodeData = {
        qrId: qrResult.qrId,
        encryptedData: qrResult.encryptedData,
        medicalInfoId: medicalInfo._id,
        secureId: medicalInfo.secureId,
        userId: OPENID,
        createTime: new Date(),
        updateTime: new Date(),
        version: medicalInfo.version || 1,
        qrCodeFileID: fileID // 保存 fileID
      }
      
      const addResult = await db.collection('medical_qrcodes').add({
        data: qrCodeData
      })
      
      qrCodeRecord = {
        ...qrCodeData,
        _id: qrCodeResult._id
      }
    }
    
    // 生成二维码内容（小程序内部页面路径）
    const qrContent = `pages/medical-card/scan-result?qr=${qrResult.qrId}&t=${Date.now()}`
    
    // 生成二维码图片
    const qrCodeBuffer = await QRCode.toBuffer(qrContent, {
      type: 'png',
      width: 400,
      margin: 2,
      color: {
        dark: '#2c3e50',
        light: '#ffffff'
      },
      errorCorrectionLevel: 'M'
    })
    
    // 将二维码图片上传到云存储
    const timestamp = Date.now()
    const uploadResult = await cloud.uploadFile({
      cloudPath: `medical-qrcodes/${OPENID}/${timestamp}.png`,
      fileContent: qrCodeBuffer
    })
    
    // 更新数据库记录，添加文件信息
    await db.collection('medical_qrcodes')
      .doc(qrCodeRecord._id)
      .update({
        data: {
          fileId: uploadResult.fileID,
          cloudPath: uploadResult.fileID,
          qrImageUrl: uploadResult.fileID
        }
      })
    
    console.log('二维码生成成功:', {
      qrId: qrResult.qrId,
      fileId: uploadResult.fileID
    })
    
    return {
      success: true,
      qrId: qrResult.qrId,
      fileId: uploadResult.fileID,
      cloudPath: uploadResult.fileID,
      qrImageUrl: uploadResult.fileID,
      content: qrContent,
      encryptedData: qrResult.encryptedData,
      message: '二维码生成成功'
    }
    
  } catch (error) {
    console.error('生成二维码失败:', error)
    return {
      success: false,
      message: '生成二维码失败',
      error: error.message || '生成二维码失败'
    }
  }
}