import 'package:dio/dio.dart';

class ApiClient {
  final Dio dio;

  ApiClient({String? baseUrl, List<Interceptor>? interceptors})
      : dio = Dio(BaseOptions(
          baseUrl: baseUrl ?? 'https://example.com/api',
          connectTimeout: const Duration(seconds: 10),
          receiveTimeout: const Duration(seconds: 20),
        )) {
    dio.interceptors.add(LogInterceptor(responseBody: false));
    if (interceptors != null) {
      dio.interceptors.addAll(interceptors);
    }
  }

  void setToken(String token) {
    dio.options.headers['Authorization'] = 'Bearer $token';
  }
}

