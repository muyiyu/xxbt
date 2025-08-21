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
    // scene参数只支持数字、大小写英文以及特殊字符：!#$&'()*+,/:;=?@-._~
    // 需要对qrId进行编码，将不支持的字符（如下划线）替换为支持的字符
    let sceneValue = qrId || scene || 'default'
    if (qrId) {
      // 将下划线替换为连字符，确保符合scene参数要求
      sceneValue = qrId.replace(/_/g, '-')
    }
    
    // 调用微信API生成小程序码
    const result = await cloud.openapi.wxacode.getUnlimited({
      scene: sceneValue,
      page: page,
      width: width,
      autoColor: autoColor,
      lineColor: lineColor,
      isHyaline: false,
      envVersion: 'trial', // 设置为体验版，避免"小程序尚未发布"错误
      checkPath: false // 允许页面不存在，避免页面检查错误
    })
    
    if (result.errCode === 0) {
      let uploadResult = null
      
      // 如果提供了qrId，将小程序码保存到云存储并更新数据库
      if (qrId) {
        try {
          // 生成文件名
          const timestamp = new Date().getTime()
          const fileName = `miniprogram-code-unlimited-${qrId}-${timestamp}.png`
          const cloudPath = `miniprogram-codes/${fileName}`
          
          uploadResult = await cloud.uploadFile({
            cloudPath: cloudPath,
            fileContent: result.buffer
          })
          
          // 获取文件的临时链接
          const tempUrlResult = await cloud.getTempFileURL({
            fileList: [uploadResult.fileID]
          })
          
          const tempUrl = tempUrlResult.fileList && tempUrlResult.fileList.length > 0 
            ? tempUrlResult.fileList[0].tempFileURL 
            : null
          
          // 更新数据库记录
          await db.collection('medical_qrcodes')
            .where({
              qrId: qrId
            })
            .update({
              data: {
                miniProgramCodeUrl: tempUrl,
                miniProgramCodeFileId: uploadResult.fileID,
                miniProgramCodeType: 'unlimited',
                miniProgramCodeGenerated: true,
                miniProgramCodeGenerateTime: new Date(),
                updateTime: new Date()
              }
            })
        } catch (uploadError) {
          console.error('上传小程序码失败:', uploadError)
          return {
            success: false,
            message: '上传小程序码失败: ' + uploadError.message,
            error: uploadError.toString()
          }
        }
      }
      
      return {
        success: true,
        qrId: qrId,
        scene: sceneValue,
        miniProgramCodeUrl: uploadResult && uploadResult.fileID ? 
          (await cloud.getTempFileURL({ fileList: [uploadResult.fileID] })).fileList[0].tempFileURL : null,
        fileId: uploadResult ? uploadResult.fileID : null,
        type: 'unlimited',
        message: '无限制小程序码生成成功'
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
      message: '生成小程序码失败: ' + error.message,
      error: error.toString()
    }
  }
}