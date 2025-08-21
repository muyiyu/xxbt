import 'package:flutter/material.dart';

class ScanResultScreen extends StatelessWidget {
  final String? qrId;
  const ScanResultScreen({super.key, this.qrId});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('扫码结果')),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('二维码ID: ${qrId ?? '-'}'),
            const SizedBox(height: 12),
            const Text('患者：张三'),
            const Text('血型：A型，Rh阳'),
            const Text('过敏史：青霉素'),
            const SizedBox(height: 12),
            const Text('此页面将展示后端解析的医疗信息'),
          ],
        ),
      ),
    );
  }
}

