import 'package:dio/dio.dart';
import '../services/api_client.dart';
import '../models/medical_info.dart';

class CloudApiAdapter {
  final ApiClient client;
  CloudApiAdapter(this.client);

  Future<MedicalInfo> parseQRCode(String qrId) async {
    final res = await client.dio.post('/medical/parse-qrcode', data: {
      'qrId': qrId,
      'accessType': 'scan',
    });
    if (res.data['success'] != true) {
      throw Exception(res.data['error'] ?? '解析失败');
    }
    return MedicalInfo.fromJson(res.data['data']['medicalInfo']);
  }

  Future<bool> saveMedicalInfo(MedicalInfo info) async {
    final res = await client.dio.post('/medical/save', data: {
      'medicalInfo': info.toJson(),
      'metadata': {
        'source': 'app',
        'timestamp': DateTime.now().millisecondsSinceEpoch,
      }
    });
    if (res.data['success'] != true) {
      throw Exception(res.data['error'] ?? '保存失败');
    }
    return res.data['data']['updated'] == true;
  }

  Future<MedicalInfo> loadMedicalInfo() async {
    final res = await client.dio.get('/medical/load');
    if (res.data['success'] != true) {
      throw Exception(res.data['error'] ?? '加载失败');
    }
    return MedicalInfo.fromJson(res.data['data']['medicalInfo']);
  }

  Future<bool> checkTextSecurity(Map<String, dynamic> fields) async {
    final res = await client.dio.post('/security/check-text', data: {
      'fields': fields,
    });
    if (res.data['success'] != true) {
      throw Exception(res.data['error'] ?? '文本安全检测失败');
    }
    return res.data['data']['passed'] == true;
  }

  Future<bool> checkImageSecurity(String filePath) async {
    final formData = FormData.fromMap({
      'file': await MultipartFile.fromFile(filePath),
    });
    final res = await client.dio.post('/security/check-image', data: formData);
    if (res.data['success'] != true) {
      throw Exception(res.data['error'] ?? '图片安全检测失败');
    }
    return res.data['data']['passed'] == true;
  }

  Future<String> generateQRCode(String content, {int size = 512}) async {
    final res = await client.dio.post('/qr/generate', data: {
      'content': content,
      'size': size,
    });
    if (res.data['success'] != true) {
      throw Exception(res.data['error'] ?? '二维码生成失败');
    }
    return res.data['data']['imageUrl'] as String;
  }
}

