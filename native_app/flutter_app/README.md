# Flutter原生App骨架

该目录提供原生App（Flutter）最小骨架，路由与页面映射现有小程序功能（首页、医疗卡编辑、紧急二维码、扫码结果）。

## 使用步骤
1. 安装Flutter 3.x与Dart SDK。
2. 在此目录执行：
   - `flutter pub get`
   - `flutter run`
3. 根据 `API_ADAPTER_SPEC.md` 配置后端HTTP接口与域名。

## 对齐现有功能
- 首页：入口与导航。
- 医疗卡编辑：分Tab表单结构（basic/history/medications/vitals/contacts）。
- 紧急二维码：卡片绘制（后续使用CustomPainter实现细节）。
- 扫码结果：展示解析出的医疗信息与紧急操作。

