// security.js - 安全检测工具函数

/**
 * 文本内容安全检测
 * @param {string} content - 要检测的文本内容
 * @param {number} scene - 场景值，1=资料，2=评论，3=论坛，4=社交日志
 * @param {function} successCallback - 成功回调函数
 * @param {function} failCallback - 失败回调函数
 */
function checkTextSecurity(content, scene = 1, successCallback, failCallback) {
  if (!content || typeof content !== 'string') {
    console.warn('文本内容安全检测：内容为空或格式不正确');
    if (successCallback) successCallback({ safe: true, message: '内容为空，跳过检测' });
    return;
  }

  // 显示检测提示
  wx.showLoading({
    title: '安全检测中...',
    mask: true
  });

  wx.cloud.callFunction({
    name: 'cloudbase_module',
    data: {
      name: 'wx_security_msg_sec_check',
      data: {
        scene: scene,
        version: 2,
        content: content
      }
    },
    success: (res) => {
      wx.hideLoading();
      console.log('文本安全检测结果:', res.result);
      
      const { errcode, errmsg, detail, result } = res.result;
      
      // 如果有result字段，说明检测成功返回了结果
      if (result) {
        if (result.suggest === 'pass') {
          // 内容安全
          if (successCallback) {
            successCallback({
              safe: true,
              message: '内容安全检测通过',
              detail: detail
            });
          }
        } else {
          // 内容可能存在风险
          const riskMessage = getRiskMessage(result);
          if (failCallback) {
            failCallback({
              safe: false,
              message: riskMessage,
              detail: detail,
              result: result
            });
          }
        }
      } else if (errcode === 0) {
        // 检测成功但没有result字段
        if (successCallback) {
          successCallback({
            safe: true,
            message: '内容安全检测通过',
            detail: detail
          });
        }
      } else {
        // 检测失败
        console.error('文本安全检测失败:', errcode, errmsg);
        if (failCallback) {
          failCallback({
            safe: false,
            message: `安全检测失败: ${errmsg || '未知错误'}`,
            errcode: errcode
          });
        }
      }
    },
    fail: (err) => {
      wx.hideLoading();
      console.error('调用文本安全检测云函数失败:', err);
      if (failCallback) {
        failCallback({
          safe: false,
          message: err && err.errMsg ? `安全检测失败: ${err.errMsg}` : '安全检测服务暂时不可用，请稍后重试',
          error: err
        });
      }
    }
  });
}

/**
 * 媒体内容安全检测
 * @param {string} mediaUrl - 媒体文件URL
 * @param {number} mediaType - 媒体类型，1=音频，2=图片
 * @param {function} successCallback - 成功回调函数
 * @param {function} failCallback - 失败回调函数
 */
function checkMediaSecurity(mediaUrl, mediaType = 2, successCallback, failCallback) {
  if (!mediaUrl || typeof mediaUrl !== 'string') {
    console.warn('媒体内容安全检测：媒体URL为空或格式不正确');
    if (successCallback) successCallback({ safe: true, message: '媒体URL为空，跳过检测' });
    return;
  }

  // 显示检测提示
  wx.showLoading({
    title: '媒体安全检测中...',
    mask: true
  });

  wx.cloud.callFunction({
    name: 'cloudbase_module',
    data: {
      name: 'wx_security_media_check',
      data: {
        media_url: mediaUrl,
        media_type: mediaType,
        version: 2
      }
    },
    success: (res) => {
      wx.hideLoading();
      console.log('媒体安全检测完整响应:', res);
      console.log('媒体安全检测结果:', res.result);
      console.log('res.result类型:', typeof res.result);
      console.log('res.result详细内容:', JSON.stringify(res.result, null, 2));
      
      // 检查 res.result 是否存在
      if (!res.result) {
        console.error('云函数返回结果为空');
        if (failCallback) failCallback({ 
          safe: false, 
          message: '媒体安全检测服务异常，请稍后重试', 
          errcode: 'no_result' 
        });
        return;
      }
      
      // 云函数返回的字段名可能是 traceId 而不是 trace_id
      const { errcode, errmsg, trace_id, traceId } = res.result;
      const actualTraceId = trace_id || traceId;
      console.log('解构后的值:', { errcode, errmsg, trace_id, traceId, actualTraceId });
      
      // 如果有 traceId 但没有 errcode，说明调用成功
      if (errcode === 0 || (actualTraceId && errcode === undefined)) {
        // 检测提交成功，需要后续查询结果
        console.log('媒体安全检测调用成功，trace_id:', actualTraceId)
        // 媒体安全检测是异步的，errcode=0 表示调用成功
        // 实际的检测结果需要通过 trace_id 查询，这里先返回成功
        if (successCallback) {
          successCallback({
            safe: true,
            message: '媒体安全检测已提交',
            trace_id: actualTraceId
          });
        }
      } else {
        // 检测失败 - 使用已解构的 errcode 和 errmsg
        console.log('媒体安全检测失败，错误信息:', { errcode, errmsg, result: res.result })
        console.log('errcode 类型和值:', typeof errcode, errcode)
        console.log('errmsg 类型和值:', typeof errmsg, errmsg)
          
        // 特殊处理权限相关错误
        let userMessage = errmsg || '未知错误'
        if (errcode === -501007) {
          userMessage = '媒体安全检测功能暂未开通，请联系管理员开通相关权限'
        } else if (errcode === -1 && errmsg && errmsg.includes('wxCloudApiToken')) {
          userMessage = '媒体安全检测服务配置异常，请联系技术支持'
        } else if (errcode === undefined || errcode === null) {
          userMessage = '媒体安全检测服务返回格式异常，请联系技术支持'
          console.error('errcode 为 undefined 或 null，完整响应:', res)
        }
        
        console.error('媒体安全检测失败:', errcode || 'unknown_code', errmsg || '未知错误')
        if (failCallback) failCallback({ 
          safe: false, 
          message: `媒体安全检测失败: ${userMessage}`, 
          errcode: errcode 
        })
      }
    },
    fail: (err) => {
      wx.hideLoading();
      console.error('调用媒体安全检测云函数失败:', err);
      if (failCallback) {
        failCallback({
          safe: false,
          message: err && err.errMsg ? `媒体安全检测失败: ${err.errMsg}` : '媒体安全检测服务暂时不可用，请稍后重试',
          error: err
        });
      }
    }
  });
}

/**
 * 批量文本安全检测
 * @param {Array} textList - 文本数组
 * @param {number} scene - 场景值
 * @param {function} successCallback - 成功回调函数
 * @param {function} failCallback - 失败回调函数
 */
function checkMultipleTextSecurity(textList, scene = 1, successCallback, failCallback) {
  if (!Array.isArray(textList) || textList.length === 0) {
    if (successCallback) successCallback({ safe: true, message: '文本列表为空，跳过检测' });
    return;
  }

  let completedCount = 0;
  let hasRisk = false;
  let riskMessages = [];
  const totalCount = textList.length;

  wx.showLoading({
    title: `安全检测中 0/${totalCount}`,
    mask: true
  });

  textList.forEach((text, index) => {
    checkTextSecurity(
      text,
      scene,
      (result) => {
        // 单个检测成功
        completedCount++;
        wx.showLoading({
          title: `安全检测中 ${completedCount}/${totalCount}`,
          mask: true
        });
        
        if (completedCount === totalCount) {
          wx.hideLoading();
          if (hasRisk) {
            if (failCallback) {
              failCallback({
                safe: false,
                message: '部分内容存在安全风险',
                riskMessages: riskMessages
              });
            }
          } else {
            if (successCallback) {
              successCallback({
                safe: true,
                message: '所有内容安全检测通过'
              });
            }
          }
        }
      },
      (result) => {
        // 单个检测失败
        completedCount++;
        hasRisk = true;
        riskMessages.push(`第${index + 1}项: ${result.message || '检测失败'}`);
        
        wx.showLoading({
          title: `安全检测中 ${completedCount}/${totalCount}`,
          mask: true
        });
        
        if (completedCount === totalCount) {
          wx.hideLoading();
          if (failCallback) {
            failCallback({
              safe: false,
              message: '部分内容存在安全风险',
              riskMessages: riskMessages
            });
          }
        }
      }
    );
  });
}

/**
 * 获取风险提示信息
 * @param {Object} result - 检测结果
 * @returns {string} 风险提示信息
 */
function getRiskMessage(result) {
  if (!result) return '内容可能存在安全风险';
  
  const { suggest, label } = result;
  
  switch (suggest) {
    case 'risky':
      return `内容存在安全风险${label ? `: ${label}` : ''}`;
    case 'review':
      return `内容需要人工审核${label ? `: ${label}` : ''}`;
    default:
      return '内容可能存在安全风险';
  }
}

/**
 * 医疗信息安全检测
 * 专门用于检测医疗卡中的敏感信息
 * @param {Object} medicalInfo - 医疗信息对象
 * @param {function} successCallback - 成功回调函数
 * @param {function} failCallback - 失败回调函数
 */
function checkMedicalInfoSecurity(medicalInfo, successCallback, failCallback) {
  if (!medicalInfo || typeof medicalInfo !== 'object') {
    if (successCallback) successCallback({ safe: true, message: '医疗信息为空，跳过检测' });
    return;
  }

  // 提取需要检测的文本字段
  const textFields = [];
  const fieldNames = [];
  
  // 检测姓名
  if (medicalInfo.name) {
    textFields.push(medicalInfo.name);
    fieldNames.push('姓名');
  }
  
  // 检测过敏史
  if (medicalInfo.allergies) {
    textFields.push(medicalInfo.allergies);
    fieldNames.push('过敏史');
  }
  
  // 检测重要用药
  if (medicalInfo.medications) {
    textFields.push(medicalInfo.medications);
    fieldNames.push('重要用药');
  }
  
  // 检测主要诊断
  if (medicalInfo.mainDiagnosis) {
    textFields.push(medicalInfo.mainDiagnosis);
    fieldNames.push('主要诊断');
  }
  
  // 检测手术史
  if (medicalInfo.surgeries) {
    textFields.push(medicalInfo.surgeries);
    fieldNames.push('手术史');
  }
  
  // 检测紧急联系人信息
  if (medicalInfo.emergencyContact) {
    if (medicalInfo.emergencyContact.name) {
      textFields.push(medicalInfo.emergencyContact.name);
      fieldNames.push('紧急联系人姓名');
    }
    if (medicalInfo.emergencyContact.relation) {
      textFields.push(medicalInfo.emergencyContact.relation);
      fieldNames.push('紧急联系人关系');
    }
  }

  if (textFields.length === 0) {
    if (successCallback) successCallback({ safe: true, message: '无需检测的文本内容' });
    return;
  }

  // 批量检测
  let completedCount = 0;
  let hasRisk = false;
  let riskFields = [];
  const totalCount = textFields.length;

  wx.showLoading({
    title: `医疗信息安全检测中...`,
    mask: true
  });

  textFields.forEach((text, index) => {
    checkTextSecurity(
      text,
      1, // 场景值1表示资料
      (result) => {
        // 单个检测成功
        completedCount++;
        
        if (completedCount === totalCount) {
          wx.hideLoading();
          if (hasRisk) {
            if (failCallback) {
              failCallback({
                safe: false,
                message: '医疗信息中部分内容存在安全风险',
                riskFields: riskFields
              });
            }
          } else {
            if (successCallback) {
              successCallback({
                safe: true,
                message: '医疗信息安全检测通过'
              });
            }
          }
        }
      },
      (result) => {
        // 单个检测失败
        completedCount++;
        hasRisk = true;
        riskFields.push({
          field: fieldNames[index],
          message: result.message
        });
        
        if (completedCount === totalCount) {
          wx.hideLoading();
          if (failCallback) {
            failCallback({
              safe: false,
              message: '医疗信息中部分内容存在安全风险',
              riskFields: riskFields
            });
          }
        }
      }
    );
  });
}

module.exports = {
  checkTextSecurity,
  checkMediaSecurity,
  checkMultipleTextSecurity,
  checkMedicalInfoSecurity
};