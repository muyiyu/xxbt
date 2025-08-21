# 原生App重新开发方案（Flutter）

## 目标与范围
- 目标平台：Android、iOS。
- 保留小程序端作为入口，同时新增独立App，功能覆盖首页、医疗卡编辑、紧急二维码、扫码解析、医院信息等。
- 优先保证医疗卡编辑与紧急二维码生成的稳定体验（Canvas导出、图片裁剪、相册保存）。

## 技术选型
- 前端框架：Flutter 3.x（Dart）。
  - 优势：跨平台一致UI、强绘制能力（CustomPainter）、丰富生态（图像裁剪、扫码、权限）。
  - 备选：React Native（需要更多原生模块桥接，Canvas能力相对分散）。
- 状态管理：Riverpod（或Provider）。
- 路由：go_router（或Navigator 2.0）。
- 网络：Dio（或http），统一适配HTTP接口。
- 本地存储：SharedPreferences + 加密存储（flutter_secure_storage）。
- 权限：permission_handler。
- 扫码：mobile_scanner（或qr_code_scanner）。
- 图片裁剪：image_cropper。
- 图片压缩：flutter_image_compress。
- 相册保存：image_gallery_saver（或gallery_saver）。
- 二维码生成：qr_flutter。
- 多语言：intl（结合现有 i18n/base.json 迁移）。

## 目录结构（建议）
```
lib/
  main.dart
  app_router.dart
  theme/
    app_theme.dart
  models/
    medical_info.dart
    blood_type.dart
  services/
    api_client.dart
    auth_service.dart
    storage_service.dart
    security_service.dart
  adapters/
    cloud_api_adapter.dart   # 将云函数语义映射到HTTP
  screens/
    home/
      home_screen.dart
    edit_card/
      edit_card_screen.dart
      widgets/
        basic_info_form.dart
        history_form.dart
        medications_form.dart
        vitals_form.dart
        contacts_form.dart
    emergency_qrcode/
      emergency_qrcode_screen.dart
      painter/
        medical_card_painter.dart   # 自定义绘制
    scan_result/
      scan_result_screen.dart
  widgets/
    safe_back_button.dart
    toast.dart
    confirm_dialog.dart
  utils/
    validators.dart
    formatters.dart
    logger.dart
```

## 模块拆分与职责
- models
  - `medical_info.dart`：与现有JSON结构一致，含基本信息、病史、用药、体征、联系人等。
  - `blood_type.dart`：ABO与Rh拆分字段，提供显示格式化方法。
- services
  - `api_client.dart`：HTTP客户端，统一拦截器（超时、鉴权、错误处理）。
  - `auth_service.dart`：App端登录（手机号验证码、或微信开放平台App登录）。
  - `storage_service.dart`：安全存储（token、最近一次编辑的草稿、本地缓存）。
  - `security_service.dart`：文本与图片安全检测（映射到后端HTTP接口）。
- adapters
  - `cloud_api_adapter.dart`：将小程序云函数语义（parseQRCode、saveMedicalInfo、loadMedicalInfo）转换为HTTP端点调用。
- screens
  - `edit_card_screen.dart`：表单分tab（basic/history/medications/vitals/contacts），支持校验、草稿、保存。
  - `emergency_qrcode_screen.dart`：载入医疗信息，Canvas绘制卡片，导出图片，保存相册。
  - `scan_result_screen.dart`：扫码后解析并显示医疗信息（含紧急操作拨号等）。
- widgets
  - `safe_back_button.dart`：封装安全返回（页面栈可pop则pop，否则跳首页）。
  - 常用弹窗、Toast统一样式。

## 路由与安全返回
- 使用 `go_router` 管理路由：
  - `/` 首页；`/edit-card`；`/emergency-qrcode`；`/scan-result`。
- 安全返回封装示例（伪代码）：
```
void safeBack(BuildContext context) {
  if (Navigator.of(context).canPop()) {
    Navigator.of(context).pop();
  } else {
    context.go('/');
  }
}
```

## 数据模型映射
- 对齐现有小程序的数据结构：
  - `basicInfo`：name、gender、birthDate、age、bloodType（拆分为 `aboBloodType` + `rhBloodType`）。
  - `history`：diagnoses、allergies、surgeries。
  - `medications`：药名、剂量、频次、时机。
  - `vitals`：身高、体重、血压、心率、BMI等（格式化单位）。
  - `contacts`：primary + others。

## 后端与云函数适配
- 小程序端继续：`wx.cloud.callFunction`。
- App端：新增HTTP入口（云托管或HTTP触发的云函数）：
  - `POST /api/medical/parse-qrcode` → parseQRCode
  - `POST /api/medical/save` → saveMedicalInfo
  - `GET  /api/medical/load` → loadMedicalInfo
  - `POST /api/security/check-text` → validateMedicalData
  - `POST /api/security/check-image` → checkMediaSecurity
  - 详见 `API_ADAPTER_SPEC.md`。

## Canvas绘制与导出
- 使用 `CustomPainter` 实现医疗卡绘制：背景、图标、左右列文本、行间距、缩放比（300DPI → 屏幕像素）。
- 图片保存：将Canvas导出为`ui.Image` → `ByteData` → 保存到相册。
- 注意：不同设备像素密度与权限差异，需在App端测试优化。

## 权限与兼容
- 相册、摄像头、存储权限：统一封装权限请求流程与错误提示。
- 扫码：调用摄像头扫码库，回传结果后解析。
- 大屏适配：约束最大宽度，支持横竖屏，确保文本排版稳定。

## 安全与合规
- 文本/图片安全接口调用前置校验，拦截不合规数据并提示。
- 敏感信息存储加密，导出图片仅在本地保存，不上传服务器。

## 迁移节奏与里程碑
- 第1周：项目骨架、路由、模型、适配器，打通首页/编辑页最小流程。
- 第2周：紧急二维码页面绘制与导出、图片裁剪与压缩、权限与相册保存。
- 第3周：扫码解析与展示、云函数HTTP接口联通、联调与测试。
- 第4周：细节优化、国际化、打包与上架准备（可并行）。

## 风险与应对
- 登录体系差异：改为手机号/第三方登录，HTTP鉴权统一Token。
- Canvas渲染性能：分层绘制与缓存，文本换行优化。
- 权限差异：统一封装、多设备测试清单。

## 下一步
- 搭建Flutter项目（本地执行）：
  - `flutter create medical_card_app`
  - 引入依赖（pubspec.yaml）：riverpod、go_router、dio、permission_handler、mobile_scanner、image_cropper、flutter_image_compress、image_gallery_saver、qr_flutter、intl。
- 将本仓库中的数据结构与i18n迁移到Flutter项目。
- 实现 `cloud_api_adapter.dart` 按 `API_ADAPTER_SPEC.md` 调用后端。

