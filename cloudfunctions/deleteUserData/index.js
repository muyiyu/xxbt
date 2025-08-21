const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

/**
 * @file deleteUserData
 * @description 该云函数用于删除用户的个人数据，包括数据库记录和相关的云存储文件。
 * 
 * 函数功能：
 * 1. 接收客户端传递的 medicalInfoId（可选）。
 * 2. 获取当前用户的 OPENID。
 * 3. 如果客户端未提供 medicalInfoId，则根据 OPENID 从数据库中查找。
 * 4. 根据 medicalInfoId 或 OPENID 查找关联的云存储文件（如二维码）。
 * 5. 构建需要删除的数据库集合列表，对 medical_info, medical_qrcodes, qr_access_logs 等集合优先使用 medicalInfoId 进行精确删除。
 * 6. 并行执行所有数据库删除操作。
 * 7. 删除关联的云存储文件。
 * 8. 汇总所有操作结果并返回给客户端。
 * 
 * @param {object} event - 调用云函数时传入的参数。
 * @param {string} [event.medicalInfoId] - 可选参数，要删除的 medical_info 记录的 _id。如果提供，将用于精确删除。
 * @param {object} context - 云函数的调用上下文。
 * 
 * @returns {Promise<object>}
 * - success: {boolean} 操作是否完全成功。
 * - message: {string} 操作结果的描述信息。
 * - totalDeleted: {number} 成功删除的数据库记录总数。
 * - dbResults: {Array<object>} 每个集合的删除结果。
 * - storageResult: {object} 云存储文件删除结果。
 * - errors: {Array<object>} 操作过程中发生的错误列表。
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const log = cloud.logger();
  const logEntry = {
    timestamp: new Date(),
    function: 'deleteUserData',
    event,
    context,
    openid,
    steps: [],
    status: 'initiated'
  };

  log.info(logEntry);

  // 优先从 event 中获取 medicalInfoId
  let { medicalInfoId } = event;

  if (!openid) {
    logEntry.steps.push({ step: 'auth_check', status: 'failed', message: '用户身份验证失败，无法获取 OPENID' });
    logEntry.status = 'auth_failed';
    log.error(logEntry);
    return {
      success: false,
      message: '用户身份验证失败，无法获取 OPENID'
    }
  }

  logEntry.steps.push({ step: 'auth_check', status: 'success' });

  const db = cloud.database();
  const _ = db.command;
  let totalDeleted = 0;
  const errors = [];

  try {
    logEntry.steps.push({ step: 'get_medical_info_id', status: 'started', initialMedicalInfoId: medicalInfoId });
    // 如果 event 中没有传入 medicalInfoId，则尝试通过 openid 从数据库中获取
    if (!medicalInfoId) {
        const medicalInfoRecord = await db.collection('medical_info').where({ _openid: openid }).get();
        if (medicalInfoRecord.data.length > 0) {
            medicalInfoId = medicalInfoRecord.data[0]._id;
            logEntry.steps.push({ step: 'get_medical_info_id_from_db', status: 'success', medicalInfoId });
        } else {
            logEntry.steps.push({ step: 'get_medical_info_id_from_db', status: 'not_found' });
        }
    } else {
        logEntry.steps.push({ step: 'get_medical_info_id_from_event', status: 'success', medicalInfoId });
    }

    logEntry.steps.push({ step: 'find_files_to_delete', status: 'started' });
    // 2. 查找需要删除的云存储文件 fileID
    let fileIDsToDelete = [];
    if (medicalInfoId) {
        const qrCodeRecords = await db.collection('medical_qrcodes').where({
            medicalInfoId: medicalInfoId
        }).get();

        fileIDsToDelete = qrCodeRecords.data
            .map(record => record.qrCodeFileID)
            .filter(fileID => fileID); // 过滤掉空的 fileID
        logEntry.steps.push({ step: 'find_files_to_delete', status: 'success', count: fileIDsToDelete.length, fileIDs: fileIDsToDelete });
    } else {
        logEntry.steps.push({ step: 'find_files_to_delete', status: 'skipped', reason: 'medicalInfoId is null' });
    }

    logEntry.steps.push({ step: 'define_db_collections', status: 'started' });
    // 3. 定义要删除的数据库集合和查询条件
    const dbCollectionsToDelete = [
        // Use _id for medical_info if available, otherwise fall back to openid
        { name: 'medical_info', query: medicalInfoId ? { _id: medicalInfoId } : { _openid: openid } },
        { name: 'userHealthData', query: { _openid: openid } },
        { name: 'healthRecords', query: { _openid: openid } },
        { name: 'qrcode_generation_logs', query: { _openid: openid } }
    ];

    if (medicalInfoId) {
        dbCollectionsToDelete.push({ name: 'medical_qrcodes', query: { medicalInfoId: medicalInfoId } });
        dbCollectionsToDelete.push({ name: 'qr_access_logs', query: { medicalInfoId: medicalInfoId } });
    } else {
        // 如果没有 medicalInfoId，也尝试用 openid 删除
        dbCollectionsToDelete.push({ name: 'medical_qrcodes', query: { userId: openid } });
        dbCollectionsToDelete.push({ name: 'qr_access_logs', query: { userId: openid } });
    }
    logEntry.steps.push({ step: 'define_db_collections', status: 'success', collections: dbCollectionsToDelete.map(c => ({ name: c.name, query: c.query })) });

    logEntry.steps.push({ step: 'db_delete_operations', status: 'started' });
    // 4. 并行执行数据库删除操作
    const dbDeletePromises = dbCollectionsToDelete.map(async (collection) => {
        try {
            const result = await db.collection(collection.name).where(collection.query).remove();
            const deletedCount = result.stats.removed || 0;
            totalDeleted += deletedCount;
            return { collection: collection.name, deleted: deletedCount, status: 'success' };
        } catch (err) {
            if (err.errCode === -502005) {
                return { collection: collection.name, deleted: 0, status: 'skipped', reason: '集合不存在' };
            }
            errors.push({ collection: collection.name, error: err.message });
            return { collection: collection.name, deleted: 0, status: 'failed', error: err.message };
        }
    });

    logEntry.steps.push({ step: 'storage_delete_operation', status: 'started' });
    // 5. 执行云存储文件删除操作
    let storageDeletePromise = Promise.resolve(null);
    if (fileIDsToDelete.length > 0) {
        storageDeletePromise = cloud.deleteFile({ fileList: fileIDsToDelete }).then(result => {
            logEntry.steps.push({ step: 'storage_delete_operation', status: 'success', result });
            return { deletedFiles: result.fileList, status: 'success' };
        }).catch(err => {
            errors.push({ folder: 'CloudStorage', error: err.message });
            logEntry.steps.push({ step: 'storage_delete_operation', status: 'failed', error: err.message });
            return { status: 'failed', error: err.message };
        });
    }

    // 等待所有删除操作完成
    const dbResults = await Promise.all(dbDeletePromises);
    logEntry.steps.push({ step: 'db_delete_operations', status: 'completed', results: dbResults });
    const storageResult = await storageDeletePromise;

    logEntry.steps.push({ step: 'construct_result', status: 'started' });
    // 6. 构造并返回最终结果
    if (errors.length > 0) {
        logEntry.status = 'partial_failure';
        logEntry.errors = errors;
        log.warn(logEntry);
        return {
            success: false,
            message: `部分数据清除失败，删除了 ${totalDeleted} 条数据库记录。`,
            dbResults,
            storageResult,
            errors
        }
    }

    logEntry.status = 'success';
    log.info(logEntry);
    return {
        success: true,
        message: `所有关联数据清除成功，共删除 ${totalDeleted} 条数据库记录。`,
        dbResults,
        storageResult
    }

  } catch (err) {
    logEntry.status = 'critical_error';
    logEntry.error = err.message;
    log.error(logEntry);
    console.error('清除用户数据时发生严重错误:', err);
    return {
      success: false,
      message: '清除用户数据时发生严重错误',
      error: err.message
    }
  }
}