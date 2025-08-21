const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

/**
 * 删除用户的核心医疗信息、关联的二维码记录和云存储文件。
 * 这是一个精确、高风险的操作，只应在用户明确请求时调用。
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  if (!openid) {
    return {
      success: false,
      error: '用户身份无法验证'
    };
  }

  try {
    // 1. 查找用户的 medical_info 记录，以获取其 _id
    const medicalInfoRecord = await db.collection('medical_info').where({ _openid: openid }).get();

    if (medicalInfoRecord.data.length === 0) {
      return {
        success: true, // 用户没有医疗信息，视为成功
        message: '未找到医疗信息，无需删除'
      };
    }
    const medicalInfoId = medicalInfoRecord.data[0]._id;

    // 2. 根据 medicalInfoId 查找关联的二维码文件 ID
    const qrCodeRecords = await db.collection('medical_qrcodes').where({ medicalInfoId: medicalInfoId }).get();
    const fileIDsToDelete = qrCodeRecords.data.map(record => record.qrCodeFileID).filter(id => id);

    // 3. 并行执行所有删除操作
    const deletePromises = [];

    // 3.1 删除云存储中的二维码文件
    if (fileIDsToDelete.length > 0) {
      deletePromises.push(cloud.deleteFile({ fileList: fileIDsToDelete }));
    }

    // 3.2 删除 medical_info 集合中的主记录
    deletePromises.push(db.collection('medical_info').where({ _openid: openid }).remove());

    // 3.3 删除 medical_qrcodes 集合中的二维码记录
    deletePromises.push(db.collection('medical_qrcodes').where({ medicalInfoId: medicalInfoId }).remove());

    // 3.4 删除 qr_access_logs 集合中的访问日志
    deletePromises.push(db.collection('qr_access_logs').where({ medicalInfoId: medicalInfoId }).remove());

    const results = await Promise.all(deletePromises.map(p => p.catch(e => e)));

    // 4. 检查并报告错误
    const errors = results.filter(res => res instanceof Error || (res.errMsg && !res.errMsg.includes('ok')));
    if (errors.length > 0) {
        console.error("删除过程中出现错误:", errors);
        // 即使部分失败，也返回一个通用的成功提示给前端，因为核心数据可能已删除
        return {
            success: false,
            error: '部分数据清理失败，请联系管理员'
        };
    }

    return {
      success: true,
      message: '医疗信息及关联数据已成功删除'
    };

  } catch (err) {
    console.error('删除用户医疗数据时发生严重错误:', err);
    return {
      success: false,
      error: '删除失败，发生未知错误'
    };
  }
};