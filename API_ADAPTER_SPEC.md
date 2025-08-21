# 云函数到HTTP接口适配规范

本文档用于指导将现有小程序云函数（CloudBase）语义映射到HTTP接口，以便原生App通过HTTP统一调用。

## 总体设计
- 统一前缀：`/api`，建议版本化：`/api/v1`。
- 认证：
  - 登录接口返回 `access_token`（JWT或自定义Token）。
  - 其他接口通过 `Authorization: Bearer <token>` 传递。
- 错误格式：
```
{ "success": false, "error": "错误消息", "code": "ERROR_CODE" }
```
- 成功格式：
```
{ "success": true, "data": { ... } }
```

## 接口列表

### 1. 解析二维码
- 云函数：`parseQRCode`
- HTTP：`POST /api/medical/parse-qrcode`
- 请求：
```
{ "qrId": "string", "accessType": "scan" }
```
- 响应：
```
{
  "success": true,
  "data": {
    "qrInfo": { "id": "string", "source": "scan" },
    "medicalInfo": {
      "basicInfo": { "name": "张三", "gender": "男", "birthDate": "1990-01", "aboBloodType": "A", "rhBloodType": "Rh阳" },
      "history": { "diagnoses": [], "allergies": [], "surgeries": [] },
      "medications": [ { "name": "药物A", "dosage": "10mg", "frequency": "qd", "timing": "早" } ],
      "vitals": { "height": 175, "weight": 70, "bpSystolic": 120, "bpDiastolic": 80, "heartRate": 70 },
      "contacts": { "primary": { "name": "李四", "relation": "朋友", "phone": "138****8888" }, "others": [] }
    }
  }
}
```

### 2. 保存医疗信息
- 云函数：`saveMedicalInfo`
- HTTP：`POST /api/medical/save`
- 请求：
```
{
  "medicalInfo": { ... 与上文结构一致 ... },
  "metadata": { "source": "app", "timestamp": 1710000000 }
}
```
- 响应：
```
{ "success": true, "data": { "updated": true, "hash": "sha256-..." } }
```

### 3. 加载医疗信息
- 云函数：`loadMedicalInfo`
- HTTP：`GET /api/medical/load`
- 查询参数：`?userId=<id>` 或 使用Token识别用户
- 响应：
```
{ "success": true, "data": { "medicalInfo": { ... } } }
```

### 4. 文本安全检测
- 云函数：`validateMedicalData`
- HTTP：`POST /api/security/check-text`
- 请求：
```
{ "fields": { "mainDiagnosis": "文本...", "allergies": ["..."], "medications": ["..."] } }
```
- 响应：
```
{ "success": true, "data": { "passed": true, "details": [] } }
```

### 5. 图片安全检测
- 云函数：`checkMediaSecurity`（现有utils/security.js中有调用）
- HTTP：`POST /api/security/check-image`
- 请求：multipart/form-data 或 先上传文件再校验
- 响应：
```
{ "success": true, "data": { "passed": true, "details": [] } }
```

### 6. 生成二维码
- 云函数：`generateQRCode`
- HTTP：`POST /api/qr/generate`
- 请求：
```
{ "content": "string", "size": 512 }
```
- 响应：
```
{ "success": true, "data": { "imageUrl": "https://.../qr.png" } }
```

### 7. 用户登录
- 云函数：`login`
- HTTP：`POST /api/user/login`
- 请求（示例：手机号验证码登录）：
```
{ "phone": "13800000000", "code": "123456" }
```
- 响应：
```
{ "success": true, "data": { "access_token": "...", "expires_in": 7200, "user": { "id": "u123", "nickname": "张三" } } }
```

## 客户端适配器（伪代码）
```dart
class CloudApiAdapter {
  final Dio dio;
  CloudApiAdapter(this.dio);

  Future<MedicalInfo> parseQRCode(String qrId) async {
    final res = await dio.post('/api/medical/parse-qrcode', data: {
      'qrId': qrId,
      'accessType': 'scan',
    });
    return MedicalInfo.fromJson(res.data['data']['medicalInfo']);
  }

  Future<bool> saveMedicalInfo(MedicalInfo info) async {
    final res = await dio.post('/api/medical/save', data: {
      'medicalInfo': info.toJson(),
      'metadata': {
        'source': 'app',
        'timestamp': DateTime.now().millisecondsSinceEpoch,
      }
    });
    return res.data['data']['updated'] == true;
  }

  Future<MedicalInfo> loadMedicalInfo() async {
    final res = await dio.get('/api/medical/load');
    return MedicalInfo.fromJson(res.data['data']['medicalInfo']);
  }

  Future<bool> checkTextSecurity(Map<String, dynamic> fields) async {
    final res = await dio.post('/api/security/check-text', data: {
      'fields': fields,
    });
    return res.data['data']['passed'] == true;
  }

  Future<bool> checkImageSecurity(String filePath) async {
    final formData = FormData.fromMap({
      'file': await MultipartFile.fromFile(filePath),
    });
    final res = await dio.post('/api/security/check-image', data: formData);
    return res.data['data']['passed'] == true;
  }

  Future<String> generateQRCode(String content, {int size = 512}) async {
    final res = await dio.post('/api/qr/generate', data: {
      'content': content,
      'size': size,
    });
    return res.data['data']['imageUrl'];
  }
}
```

## 安全与错误处理
- 统一拦截器：401自动刷新或跳登录；5xx提示重试。
- 超时与重试：解析二维码与保存医疗信息建议设置合理超时与重试策略。
- 日志：关键操作（保存、导出、扫码）记录本地日志，便于问题定位。

## 上线与联调
- 先在测试环境提供HTTP接口，联调通过后切到生产域名。
- App端配置域名白名单与证书校验，确保HTTPS。

