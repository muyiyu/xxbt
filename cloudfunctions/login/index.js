// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { code } = event
  
  try {
    // 获取微信用户信息
    const result = {
      openid: wxContext.OPENID,
      appid: wxContext.APPID,
      unionid: wxContext.UNIONID,
      code: code,
      loginTime: new Date().toISOString(),
      success: true
    }
    
    console.log('用户登录成功:', result)
    
    // 可以在这里添加用户信息到数据库的逻辑
    // const db = cloud.database()
    // await db.collection('users').add({
    //   data: {
    //     openid: wxContext.OPENID,
    //     loginTime: new Date(),
    //     lastActiveTime: new Date()
    //   }
    // })
    
    return {
      success: true,
      data: result,
      message: '登录成功'
    }
    
  } catch (error) {
    console.error('登录失败:', error)
    return {
      success: false,
      error: error.message,
      message: '登录失败，请重试'
    }
  }
}