import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'screens/home/home_screen.dart';
import 'screens/edit/edit_card_screen.dart';
import 'screens/qrcode/emergency_qrcode_screen.dart';
import 'screens/scan/scan_result_screen.dart';

class AppRouter {
  static final GoRouter router = GoRouter(
    routes: [
      GoRoute(
        path: '/',
        name: 'home',
        builder: (context, state) => const HomeScreen(),
      ),
      GoRoute(
        path: '/edit-card',
        name: 'editCard',
        builder: (context, state) => const EditCardScreen(),
      ),
      GoRoute(
        path: '/emergency-qrcode',
        name: 'emergencyQrcode',
        builder: (context, state) => const EmergencyQrCodeScreen(),
      ),
      GoRoute(
        path: '/scan-result',
        name: 'scanResult',
        builder: (context, state) {
          final qrId = state.uri.queryParameters['qr'] ?? '';
          return ScanResultScreen(qrId: qrId);
        },
      ),
    ],
    errorBuilder: (context, state) => Scaffold(
      appBar: AppBar(title: const Text('错误')),
      body: Center(child: Text(state.error.toString())),
    ),
  );
}
