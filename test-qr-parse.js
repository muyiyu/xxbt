// 测试二维码解析功能
const cloud = require('wx-server-sdk');

// 初始化云开发
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

async function testParseQRCode() {
  try {
    console.log('开始测试二维码解析...');
    
    const result = await cloud.callFunction({
      name: 'parseQRCode',
      data: {
        qrId: 'medical_1756014648605_4mf1iqs99',
        accessType: 'scan'
      }
    });
    
    console.log('解析结果:', JSON.stringify(result, null, 2));
    
    if (result.result.success) {
      console.log('✅ 二维码解析成功!');
      console.log('医疗信息:', result.result.data.medicalInfo.basicInfo);
    } else {
      console.log('❌ 二维码解析失败:', result.result.error);
    }
  } catch (error) {
    console.error('❌ 测试失败:', error);
  }
}

// 运行测试
testParseQRCode();