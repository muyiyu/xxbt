// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  
  try {
    const { qrId, scene, page = 'pages/medical-card/scan-result', width = 430, autoColor = false, lineColor = {"r":0,"g":0,"b":0} } = event
    
    // 如果提供了qrId，验证二维码是否存在
    if (qrId) {
      const qrResult = await db.collection('medical_qrcodes')
        .where({
          qrId: qrId
        })
        .get()
      
      if (qrResult.data.length === 0) {
        return {
          success: false,
          error: '二维码不存在'
        }
      }
    }
    
    // 使用qrId作为scene，如果没有qrId则使用传入的scene
    const sceneValue = qrId || scene || 'default'
    
    // 调用微信API生成小程序码
    const result = await cloud.openapi.wxacode.getUnlimited({
      scene: sceneValue,
      page: page,
      width: width,
      autoColor: autoColor,
      lineColor: lineColor,
      isHyaline: false
    })
    
    if (result.errCode === 0) {
      let uploadResult = null
      
      // 如果提供了qrId，将小程序码保存到云存储并更新数据库
      if (qrId) {
        try {
          uploadResult = await cloud.uploadFile({
            cloudPath: `qrcodes/${qrId}_miniprogram.jpg`,
            fileContent: result.buffer
          })
          
          // 更新数据库记录
          await db.collection('medical_qrcodes')
            .where({
              qrId: qrId
            })
            .update({
              data: {
                miniProgramCodeUrl: uploadResult.fileID,
                miniProgramCodeGenerated: true,
                updatedAt: new Date()
              }
            })
        } catch (uploadError) {
          console.error('上传小程序码失败:', uploadError)
          // 即使上传失败，也返回生成的buffer
        }
      }
      
      return {
        success: true,
        qrId: qrId,
        scene: sceneValue,
        buffer: result.buffer,
        contentType: result.contentType,
        miniProgramCodeUrl: uploadResult ? uploadResult.fileID : null,
        message: '小程序码生成成功'
      }
    } else {
      return {
        success: false,
        message: '小程序码生成失败',
        errCode: result.errCode,
        error: result.errMsg
      }
    }
  } catch (error) {
    console.error('生成小程序码失败:', error)
    return {
      success: false,
      message: '生成小程序码失败',
      error: error.message
    }
  }
}