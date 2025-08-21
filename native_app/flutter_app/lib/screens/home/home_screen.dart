import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('首页')),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ElevatedButton(
              onPressed: () => context.go('/edit-card'),
              child: const Text('编辑医疗卡'),
            ),
            const SizedBox(height: 12),
            ElevatedButton(
              onPressed: () => context.go('/emergency-qrcode'),
              child: const Text('紧急医疗卡二维码'),
            ),
            const SizedBox(height: 12),
            ElevatedButton(
              onPressed: () => context.go('/scan-result?qr=demo_qr_123'),
              child: const Text('扫码结果示例'),
            ),
          ],
        ),
      ),
    );
  }
}

