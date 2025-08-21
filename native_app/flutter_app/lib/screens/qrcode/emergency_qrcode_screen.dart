import 'package:flutter/material.dart';
import 'package:qr_flutter/qr_flutter.dart';

class EmergencyQrCodeScreen extends StatelessWidget {
  const EmergencyQrCodeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    const demoContent = 'xxbt://medical/emergency?user=demo_user_1';
    return Scaffold(
      appBar: AppBar(title: const Text('紧急医疗卡二维码')),
      body: Center(
        child: QrImageView(
          data: demoContent,
          version: QrVersions.auto,
          size: 240.0,
        ),
      ),
    );
  }
}

