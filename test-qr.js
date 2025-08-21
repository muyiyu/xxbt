// 测试二维码生成和解析功能的Node.js脚本
const cloud = require('wx-server-sdk');

// 初始化云开发
cloud.init({
  env: 'your-env-id' // 请替换为实际的环境ID
});

const db = cloud.database();

// 测试函数
async function testQRCodeFlow() {
  console.log('开始测试二维码流程...');
  
  try {
    // 1. 查询现有的二维码记录
    console.log('\n1. 查询现有二维码记录:');
    const qrCodes = await db.collection('medical_qrcodes').limit(5).get();
    console.log('找到', qrCodes.data.length, '条二维码记录');
    
    if (qrCodes.data.length > 0) {
      const testQR = qrCodes.data[0];
      console.log('测试二维码ID:', testQR.qrId);
      
      // 2. 测试解析二维码
      console.log('\n2. 测试解析二维码:');
      const parseResult = await cloud.callFunction({
        name: 'parseQRCode',
        data: {
          qrId: testQR.qrId,
          accessType: 'scan'
        }
      });
      
      console.log('解析结果:', parseResult.result);
      
      if (parseResult.result.success) {
        console.log('✅ 二维码解析成功!');
        console.log('医疗信息:', JSON.stringify(parseResult.result.data, null, 2));
      } else {
        console.log('❌ 二维码解析失败:', parseResult.result.error);
      }
    } else {
      console.log('❌ 没有找到二维码记录，请先生成二维码');
    }
    
  } catch (error) {
    console.error('测试过程中出现错误:', error);
  }
}

// 运行测试
testQRCodeFlow();