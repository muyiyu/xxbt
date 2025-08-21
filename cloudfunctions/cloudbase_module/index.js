// cloudbase_module 云函数 - 官方云模板统一入口
// 支持 wx_user 用户信息云模板和 wx_qrcode 小程序码云模板
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 云函数入口函数
exports.main = async (event, context) => {
  const { name, data, ...params } = event
  
  try {
    switch (name) {
      // wx_user 用户信息云模板接口
      case 'wx_user_get_open_id':
        return await getOpenId(data || params, context)
      case 'wx_user_get_phone_number':
        return await getPhoneNumber(data || params, context)
      
      // wx_qrcode 小程序码云模板接口
      case 'wx_qrcode_get_qrcode':
        return await getQRCode(data || params, context)
      case 'wx_qrcode_get_unlimited_qrcode':
        return await getUnlimitedQRCode(data || params, context)
      case 'wx_qrcode_get_short_link':
        return await getShortLink(data || params, context)
      
      // wx_security 安全能力云模板接口
      case 'wx_security_msg_sec_check':
        return await msgSecCheck(data || params, context)
      case 'wx_security_media_check':
        return await mediaCheck(data || params, context)
      
      default:
        return {
          success: false,
          error: 'Unknown module name',
          message: `未知的模块名称: ${name}`
        }
    }
  } catch (error) {
    console.error('cloudbase_module 云函数执行失败:', error)
    
    // 对于安全检测相关的接口，返回统一的错误格式
    if (name === 'wx_security_media_check' || name === 'wx_security_msg_sec_check') {
      return {
        errcode: -1,
        errmsg: error.message || '服务暂时不可用',
        trace_id: null
      }
    }
    
    return {
      success: false,
      error: error.message,
      message: '操作失败，请重试'
    }
  }
}

/**
 * 获取用户 OpenID
 * 官方 wx_user 云模板接口
 */
async function getOpenId(params, context) {
  const wxContext = cloud.getWXContext()
  
  return {
    success: true,
    result: {
      openId: wxContext.OPENID,
      appId: wxContext.APPID,
      unionId: wxContext.UNIONID
    },
    requestId: context.requestId
  }
}

/**
 * 获取用户手机号
 * 官方 wx_user 云模板接口
 */
async function getPhoneNumber(params, context) {
  const { code } = params
  
  if (!code) {
    return {
      success: false,
      error: 'Missing code parameter',
      message: '缺少 code 参数'
    }
  }
  
  try {
    // 调用微信API获取手机号
    const result = await cloud.openapi.phonenumber.getPhoneNumber({
      code: code
    })
    
    if (result.errCode === 0) {
      return {
        success: true,
        result: {
          phoneNumber: result.phoneInfo.phoneNumber,
          purePhoneNumber: result.phoneInfo.purePhoneNumber,
          countryCode: result.phoneInfo.countryCode
        },
        requestId: context.requestId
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

/**
 * 获取小程序码
 * 官方 wx_qrcode 云模板接口
 * 适用于需要的码数量较少的业务场景，永久有效，有数量限制
 */
async function getQRCode(params, context) {
  const { 
    path = 'pages/index/index', 
    width = 430, 
    auto_color = false, 
    line_color = {"r":0,"g":0,"b":0}, 
    is_hyaline = false,
    env_version = 'trial'
  } = params
  
  try {
    // 调用微信API生成小程序码
    const result = await cloud.openapi.wxacode.getUnlimited({
      scene: 'default',
      page: path,
      width: width,
      autoColor: auto_color,
      lineColor: line_color,
      isHyaline: is_hyaline
    })
    
    if (result.errCode === 0) {
      return {
        success: true,
        result: {
          buffer: result.buffer,
          contentType: result.contentType || 'image/jpeg'
        },
        requestId: context.requestId
      }
    } else {
      return {
        success: false,
        error: result.errMsg,
        message: '生成小程序码失败'
      }
    }
  } catch (error) {
    console.error('生成小程序码失败:', error)
    return {
      success: false,
      error: error.message,
      message: '生成小程序码失败'
    }
  }
}

/**
 * 获取无限制小程序码
 * 官方 wx_qrcode 云模板接口
 * 适用于需要的码数量极多的业务场景，永久有效，数量暂无限制
 */
async function getUnlimitedQRCode(params, context) {
  const { 
    scene = '', 
    page = 'pages/index/index', 
    width = 430, 
    auto_color = false, 
    line_color = {"r":0,"g":0,"b":0}, 
    is_hyaline = false,
    env_version = 'trial',
    check_path = false
  } = params
  
  try {
    // 调用微信API生成无限制小程序码
    const result = await cloud.openapi.wxacode.getUnlimited({
      scene: scene,
      page: page,
      width: width,
      auto_color: auto_color,
      line_color: line_color,
      is_hyaline: is_hyaline,
      env_version: env_version,
      check_path: check_path
    })
    
    if (result.errCode === 0) {
      return {
        success: true,
        result: {
          buffer: result.buffer,
          contentType: result.contentType || 'image/jpeg'
        },
        requestId: context.requestId
      }
    } else {
      return {
        success: false,
        error: result.errMsg,
        message: '生成无限制小程序码失败'
      }
    }
  } catch (error) {
    console.error('生成无限制小程序码失败:', error)
    return {
      success: false,
      error: error.message,
      message: '生成无限制小程序码失败'
    }
  }
}

/**
 * 获取短链接
 * 官方 wx_qrcode 云模板接口
 */
async function getShortLink(params, context) {
  const { 
    page_url, 
    page_title = '', 
    is_permanent = false 
  } = params
  
  if (!page_url) {
    return {
      success: false,
      error: 'Missing page_url parameter',
      message: '缺少 page_url 参数'
    }
  }
  
  try {
    // 调用微信API生成短链接
    const result = await cloud.openapi.urllink.generate({
      path: page_url,
      query: '',
      is_expire: !is_permanent,
      expire_type: is_permanent ? 0 : 1,
      expire_interval: is_permanent ? 0 : 30,
      cloud_base: {
        env: cloud.DYNAMIC_CURRENT_ENV,
        domain: ''
      }
    })
    
    if (result.errCode === 0) {
      return {
        success: true,
        result: {
          url_link: result.url_link
        },
        requestId: context.requestId
      }
    } else {
      return {
        success: false,
        error: result.errMsg,
        message: '生成短链接失败'
      }
    }
  } catch (error) {
    console.error('生成短链接失败:', error)
    return {
      success: false,
      error: error.message,
      message: '生成短链接失败'
    }
  }
}

/**
 * 文本内容安全识别
 * 官方 wx_security 云模板接口
 */
async function msgSecCheck(params, context) {
  try {
    const { scene = 1, version = 2, content, openid } = params
    
    if (!content) {
      return {
        errcode: -1,
        errmsg: '缺少必需参数: content',
        detail: null,
        result: null
      }
    }
    
    const result = await cloud.openapi.security.msgSecCheck({
      scene: scene,
      version: version,
      content: content,
      openid: openid || context.OPENID
    })
    
    return {
      errcode: result.errCode || 0,
      errmsg: result.errMsg || 'ok',
      detail: result.detail || null,
      result: result.result || null
    }
  } catch (error) {
    console.error('msgSecCheck 执行失败:', error)
    return {
      errcode: -1,
      errmsg: error.message || '文本安全检测失败',
      detail: null,
      result: null
    }
  }
}

/**
 * 音视频内容安全识别
 * 官方 wx_security 云模板接口
 */
async function mediaCheck(params, context) {
  try {
    const { media_url, media_type = 2, version = 2, openid } = params
    
    if (!media_url) {
      return {
        errcode: -1,
        errmsg: '缺少必需参数: media_url',
        trace_id: null
      }
    }
    
    // 检查是否为有效的URL
    if (!media_url.startsWith('http://') && !media_url.startsWith('https://')) {
      return {
        errcode: -1,
        errmsg: '媒体URL格式不正确，必须是完整的HTTP/HTTPS链接',
        trace_id: null
      }
    }
    
    console.log('开始调用微信媒体安全检测API:', {
      mediaUrl: media_url,
      mediaType: media_type,
      version: version,
      openid: openid || context.OPENID
    })
    
    const result = await cloud.openapi.security.mediaCheckAsync({
      mediaUrl: media_url,
      mediaType: media_type,
      version: version,
      openid: openid || context.OPENID
    })

    console.log('微信 mediaCheckAsync 原始返回结果:', result)

    // mediaCheckAsync 是异步检测，成功调用时返回 traceId
    // 如果有 traceId 说明调用成功，需要后续查询结果
    if (result.traceId) {
      return {
        errcode: 0,
        errmsg: 'ok',
        trace_id: result.traceId
      }
    }
    
    // 处理微信API返回的错误情况
    const errCode = result.errCode !== undefined ? result.errCode : (result.errcode !== undefined ? result.errcode : -1)
    const errMsg = result.errMsg || result.errmsg || 'unknown error'
    
    return {
      errcode: errCode,
      errmsg: errMsg,
      trace_id: null
    }
  } catch (error) {
    console.error('mediaCheck 执行失败:', error)
    
    // 特殊处理权限相关错误
    if (error.errCode === -501007) {
      return {
        errcode: -501007,
        errmsg: '媒体安全检测功能暂未开通，请在微信公众平台开通相关权限',
        trace_id: null
      }
    }
    
    return {
      errcode: -1,
      errmsg: error.message || '媒体安全检测失败',
      trace_id: null
    }
  }
}