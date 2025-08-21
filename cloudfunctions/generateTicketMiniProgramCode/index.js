const cloud = require('wx-server-sdk');
const crypto = require('crypto');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  console.log('generateTicketMiniProgramCode 云函数开始执行');
  console.log('接收到的参数:', event);
  
  try {
    const { qrId } = event;
    
    if (!qrId) {
      return {
        success: false,
        message: '缺少必要参数 qrId'
      };
    }
    
    // 调用微信官方接口生成小程序码
    // wxacode.get 接口使用 path 参数传递页面路径和参数，不使用 scene
    const result = await cloud.openapi.wxacode.get({
      path: `pages/medical-card/scan-result?qrId=${qrId}`,
      width: 430,
      autoColor: false,
      lineColor: {
        r: 0,
        g: 0,
        b: 0
      },
      isHyaline: false,
      envVersion: 'trial' // 设置为体验版，避免"小程序尚未发布"错误
    });
    
    console.log('微信接口调用结果:', result);
    
    if (result.errCode !== 0) {
      console.error('微信接口调用失败:', result);
      return {
        success: false,
        message: `微信接口调用失败: ${result.errMsg}`,
        errCode: result.errCode
      };
    }
    
    // 生成文件名
    const timestamp = new Date().getTime();
    const fileName = `miniprogram-code-ticket-${qrId}-${timestamp}.png`;
    const cloudPath = `miniprogram-codes/${fileName}`;
    
    // 上传到云存储
    const uploadResult = await cloud.uploadFile({
      cloudPath: cloudPath,
      fileContent: result.buffer
    });
    
    console.log('文件上传结果:', uploadResult);
    
    if (!uploadResult.fileID) {
      return {
        success: false,
        message: '文件上传失败'
      };
    }
    
    // 获取文件的临时链接
    const tempUrlResult = await cloud.getTempFileURL({
      fileList: [uploadResult.fileID]
    });
    
    console.log('临时链接获取结果:', tempUrlResult);
    
    if (!tempUrlResult.fileList || tempUrlResult.fileList.length === 0) {
      return {
        success: false,
        message: '获取文件链接失败'
      };
    }
    
    const tempUrl = tempUrlResult.fileList[0].tempFileURL;
    
    // 更新数据库记录
    const updateResult = await db.collection('medical_qrcodes').where({
      qrId: qrId
    }).update({
      data: {
        miniProgramCodeUrl: tempUrl,
        miniProgramCodeFileId: uploadResult.fileID,
        miniProgramCodeType: 'ticket',
        miniProgramCodeGenerateTime: new Date(),
        updateTime: new Date()
      }
    });
    
    console.log('数据库更新结果:', updateResult);
    
    return {
      success: true,
      message: 'Ticket小程序码生成成功',
      qrId: qrId,
      miniProgramCodeUrl: tempUrl,
      fileId: uploadResult.fileID,
      type: 'ticket'
    };
    
  } catch (error) {
    console.error('generateTicketMiniProgramCode 执行出错:', error);
    return {
      success: false,
      message: '服务器内部错误: ' + error.message,
      error: error.toString()
    };
  }
};