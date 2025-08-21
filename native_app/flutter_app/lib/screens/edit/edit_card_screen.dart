import 'package:flutter/material.dart';

class EditCardScreen extends StatefulWidget {
  const EditCardScreen({super.key});

  @override
  State<EditCardScreen> createState() => _EditCardScreenState();
}

class _EditCardScreenState extends State<EditCardScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _genderController = TextEditingController();
  final _phoneController = TextEditingController();

  @override
  void dispose() {
    _nameController.dispose();
    _genderController.dispose();
    _phoneController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('编辑医疗卡')),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            TextFormField(
              controller: _nameController,
              decoration: const InputDecoration(labelText: '姓名'),
              validator: (v) => (v == null || v.isEmpty) ? '请输入姓名' : null,
            ),
            TextFormField(
              controller: _genderController,
              decoration: const InputDecoration(labelText: '性别'),
            ),
            TextFormField(
              controller: _phoneController,
              decoration: const InputDecoration(labelText: '紧急联系人电话'),
              keyboardType: TextInputType.phone,
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () {
                if (_formKey.currentState?.validate() == true) {
                  ScaffoldMessenger.of(context)
                      .showSnackBar(const SnackBar(content: Text('已保存(示例)')));
                }
              },
              child: const Text('保存'),
            ),
          ],
        ),
      ),
    );
  }
}

