// wx_user 云模板 - 用户信息获取
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 云函数入口函数
exports.main = async (event, context) => {
  const { action } = event
  
  try {
    switch (action) {
      case 'wx_user_get_open_id':
        return await getOpenId(event, context)
      case 'wx_user_get_phone_number':
        return await getPhoneNumber(event, context)
      default:
        return {
          success: false,
          error: 'Unknown action',
          message: '未知的操作类型'
        }
    }
  } catch (error) {
    console.error('wx_user 云函数执行失败:', error)
    return {
      success: false,
      error: error.message,
      message: '操作失败，请重试'
    }
  }
}

/**
 * 获取用户 OpenID
 */
async function getOpenId(event, context) {
  const wxContext = cloud.getWXContext()
  
  return {
    success: true,
    data: {
      openid: wxContext.OPENID,
      appid: wxContext.APPID,
      unionid: wxContext.UNIONID,
      timestamp: new Date().toISOString()
    },
    message: '获取 OpenID 成功'
  }
}

/**
 * 获取用户手机号
 */
async function getPhoneNumber(event, context) {
  const { code } = event
  
  if (!code) {
    return {
      success: false,
      error: 'Missing code parameter',
      message: '缺少 code 参数'
    }
  }
  
  try {
    // 调用微信接口获取手机号
    const result = await cloud.openapi.phonenumber.getPhoneNumber({
      code: code
    })
    
    if (result.errCode === 0) {
      return {
        success: true,
        data: {
          phoneNumber: result.phoneInfo.phoneNumber,
          purePhoneNumber: result.phoneInfo.purePhoneNumber,
          countryCode: result.phoneInfo.countryCode,
          timestamp: new Date().toISOString()
        },
        message: '获取手机号成功'
      }
    } else {
      return {
        success: false,
        error: result.errMsg,
        message: '获取手机号失败'
      }
    }
  } catch (error) {
    console.error('获取手机号失败:', error)
    return {
      success: false,
      error: error.message,
      message: '获取手机号失败'
    }
  }
}