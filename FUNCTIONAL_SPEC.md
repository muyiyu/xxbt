# 医疗信息卡应用功能说明书（原生应用重建版）

本说明书面向全新重建的原生应用（iOS/Android），不包含任何小程序相关内容。目标是在紧急场景下安全、准确地展示用户的关键医疗信息，并提供方便的编辑、存储、分享与扫码查看能力。

## 1. 项目概述
- 目标：
  - 提供可编辑的“医疗信息卡”，生成紧急救援用二维码，扫码后快速展示关键医疗信息。
  - 保证隐私与安全，支持离线使用与登录后云端同步。
- 适用平台：
  - 原生 App（iOS、Android）。未来可选支持 Web 预览（不在本说明必需范围）。
- 用户角色：
  - 普通用户：创建/编辑自身医疗信息卡，生成二维码，管理隐私与共享。
  - 急救人员/旁人：在紧急场景通过扫码查看医疗信息摘要。

## 2. 核心功能
- 首次启动与引导：隐私协议、权限说明、基础设置。
- 登录与身份（可选）：手机号验证码或第三方登录；支持匿名模式使用核心功能。
- 医疗信息编辑：基础信息、病史与过敏、长期用药、生命体征、紧急联系人；表单校验；草稿与保存。
- 紧急二维码：生成带深链接的二维码；支持保存到相册与分享。
- 扫码与展示：内置扫码器扫描二维码，展示解析后的医疗信息摘要与详情。
- 安全检测（可选）：文本与图片内容安全检测。
- 本地存储与云同步：离线可用；登录后云端同步与数据恢复。
- 设置与隐私：敏感字段显示开关、分享权限、单位与语言设置。
- 帮助与说明：急救场景说明与使用指南。

## 3. 页面规格
- 首页（Home）
  - 展示入口：编辑医疗卡、紧急二维码、扫码。
  - 信息：最近保存时间、同步状态、隐私说明入口。
  - 操作：跳转到各入口；查看隐私政策与帮助文档。
- 编辑医疗卡（Edit Card）
  - 分区：
    - 基础信息（姓名、性别、出生年月、血型 ABO/Rh）。
    - 病史与过敏（诊断、过敏、手术史）。
    - 长期用药（药名、剂量、频率、用药时段）。
    - 生命体征（身高、体重、血压、心率）。
    - 紧急联系人（主要联系人、其他联系人）。
  - 表单校验：必填项、格式与范围校验、逻辑一致性（如收缩压>舒张压）。
  - 操作：保存（本地与云端）、预览卡片、丢弃更改。
- 紧急二维码（Emergency QR）
  - 展示二维码与内容摘要（不泄露医疗详情）。
  - 操作：保存到相册、分享、复制深链接；可调二维码尺寸。
- 扫码器（Scanner）
  - 权限：请求相机权限；拒绝时提供相册导入或手动输入二维码 ID。
  - 操作：扫码后跳转“扫码结果”；手电筒开关；错误重试。
- 扫码结果（Scan Result）
  - 展示摘要：姓名、血型、过敏史、主要病史、紧急联系人。
  - 操作：展开/收起详情；复制联系人电话；隐私提示与免责声明。
- 设置（Settings）
  - 隐私开关：是否展示具体联系人、是否展示详细病史。
  - 单位与语言：身高/体重单位切换；语言切换（中文/英文）。
- 登录（Login，可选）
  - 手机号验证码登录；展示隐私协议与用户协议；登录后启用云端同步。

## 4. 数据模型（JSON 规范）
- BasicInfo
  - 字段：`name`(string, 必填, ≤32)、`gender`(string: 男/女/未知)、`birthDate`(string: YYYY-MM)、`aboBloodType`(string: A/B/AB/O/未知)、`rhBloodType`(string: Rh阳/Rh阴/未知)
  - 校验：`name` 非空；`birthDate` 格式合法；血型枚举合法。
- HistoryInfo
  - 字段：`diagnoses`(string[])、`allergies`(string[])、`surgeries`(string[])
  - 校验：数组项非空、长度≤64；常见过敏项可高亮提醒。
- Medication
  - 字段：`name`、`dosage`、`frequency`、`timing`（均为 string，非空）
  - 校验：非空；剂量格式建议标准化（如 “10 mg qd”）。
- VitalSigns
  - 字段：`height`(number, cm, 50–250)、`weight`(number, kg, 3–300)、`bpSystolic`(number, 70–220)、`bpDiastolic`(number, 40–140)、`heartRate`(number, 30–200)
  - 校验：范围合法；`bpSystolic > bpDiastolic`。
- ContactInfo
  - 字段：`name`、`relation`(枚举：父母/子女/配偶/朋友/其他)、`phone`（string, 手机号）
- Contacts
  - 字段：`primary`(ContactInfo, 建议必填)、`others`(ContactInfo[])
- MedicalInfo（聚合）
  - 字段：`basicInfo`、`history`、`medications`(Medication[])、`vitals`、`contacts`
  - 规则：空字段不输出；可选 `schemaVersion` 便于未来兼容。

示例：
```json
{
  "basicInfo": {"name": "张三", "gender": "男", "birthDate": "1990-05", "aboBloodType": "A", "rhBloodType": "Rh阳"},
  "history": {"diagnoses": ["高血压"], "allergies": ["青霉素"], "surgeries": []},
  "medications": [{"name": "缬沙坦", "dosage": "80mg", "frequency": "qd", "timing": "早"}],
  "vitals": {"height": 175, "weight": 70, "bpSystolic": 130, "bpDiastolic": 85, "heartRate": 72},
  "contacts": {"primary": {"name": "李四", "relation": "配偶", "phone": "13800138000"}, "others": []}
}
```

## 5. 二维码内容规范
- 深链接格式：
  - `xxbt://medical/emergency?user=<userId>&v=<schemaVersion>` 或 `xxbt://medical/card?qr=<qrId>`
- 解析流程：
  - App 端扫码提取 `qrId` 或 `userId`，向后端请求医疗信息；二维码本身不包含明文医疗数据。
- 尺寸与容错：默认 512px，容错等级 `M`；支持 300dpi 导出用于打印。
- 隐私保护：二维码不暴露敏感字段；服务端控制展示范围（摘要为主）。

## 6. 接口契约（HTTP）
- 统一约定：
  - 前缀：`/api`
  - 认证：`Authorization: Bearer <token>`（登录后）；匿名模式可无认证但接口受限。
  - 响应结构：`{ success: boolean, data?: any, error?: string }`
- 端点定义：
  - `POST /api/medical/save` 请求 `{ medicalInfo, metadata }` 返回 `{ updated: true }`
  - `GET /api/medical/load` 返回 `{ medicalInfo }`
  - `POST /api/medical/parse-qrcode` 请求 `{ qrId, accessType }` 返回 `{ medicalInfo }`
  - `POST /api/security/check-text` 请求 `{ fields }` 返回 `{ passed }`
  - `POST /api/security/check-image` 上传图片表单 返回 `{ passed }`
  - `POST /api/qr/generate` 请求 `{ content, size }` 返回 `{ imageUrl }`
  - `POST /api/auth/login`（可选）请求 `{ phone, code }` 返回 `{ token }`
- 错误码与重试：
  - 400 参数错误；401 未授权；403 禁止访问；404 未找到；429 限流；500 服务错误。
  - 客户端采用指数退避重试（最多 3 次），统一错误文案。

## 7. 权限与隐私
- 相机权限：用于扫码；拒绝后提供相册导入或手动输入。
- 相册与存储：保存二维码图片、导出卡片图像。
- 网络权限：接口访问；失败时离线退化处理。
- 隐私协议：首次启动与登录页必须展示；设置页可随时查看。
- 数据保护：HTTPS 传输；敏感字段本地加密；数据最小化原则。

## 8. 离线与同步
- 离线编辑：本地缓存草稿；恢复在线后提示“云端未同步”。
- 同步策略：登录后与服务端合并；最近编辑优先；冲突提示可延期实现。
- 匿名模式：允许本地使用核心功能；登录后数据迁移与绑定。

## 9. 错误与边界场景
- 扫码失败：提示“无法识别或已过期”；提供重试与手动输入。
- 权限拒绝：引导到系统设置；提供替代方案。
- 保存失败：提示原因（网络/校验/服务器）；保留草稿。
- 安全检测不通过：标注具体字段；提供修改建议。
- 大数据量：长列表折叠显示；提供搜索与快速跳转。

## 10. 国际化与可访问性
- 语言：默认中文；可切换英文；统一文案键值驱动。
- 单位切换：身高 cm/in；体重 kg/lb；自动换算。
- 可访问性：字号、对比度、触控区域≥44×44；清晰错误提示。

## 11. 性能与体验
- 表单响应：输入延迟 < 50ms。
- 二维码生成：本地≤200ms；服务端生成图片≤800ms。
- 扫码展示：解析接口≤1s；失败重试最多 3 次。
- 图像导出：支持 300dpi；滚动与缩放流畅。

## 12. 日志与统计（可选）
- 事件：进入页面、保存成功/失败、扫码成功/失败、权限授予/拒绝。
- 错误上报：接口错误、解析错误、设备权限问题。

## 13. 架构建议
- 客户端技术栈（建议）：
  - 原生跨平台：Flutter（路由 `go_router`，状态 `Riverpod`，网络 `Dio`，权限 `permission_handler`，扫码 `mobile_scanner`，二维码 `qr_flutter`，本地存储 `shared_preferences`/`secure_storage`）。
  - 或 React Native（路由 `react-navigation`，网络 `axios`，权限 `react-native-permissions`，扫码 `react-native-camera` 或 `vision-camera`）。
- 客户端目录结构（示例）：
  - `lib/models` 数据模型
  - `lib/services` 网络/存储服务
  - `lib/adapters` API 适配器
  - `lib/screens` 页面组件
  - `lib/app_router.dart` 路由配置
  - `lib/utils` 工具与常量
- 服务端建议：
  - 统一 HTTP API；鉴权使用 JWT；速率限制与内容安全；日志与监控。

## 14. 构建与发布
- 配置：区分 `dev/staging/prod` 环境；使用 `.env` 或平台安全存储管理密钥。
- CI/CD：代码质量检查、单元测试、构建产物归档；灰度发布流程。
- 商店合规：隐私政策与数据使用说明；权限说明与拒绝处理策略。

## 15. MVP 范围与验收标准
- 必须交付：
  - 首页、编辑医疗卡、紧急二维码、扫码器、扫码结果、设置（基本项）、登录（可选）。
  - 数据模型、HTTP 适配层、权限管理、离线存储、基础安全检测接入。
- 验收标准：
  - 表单校验与保存成功；二维码生成并可保存；扫码展示正确；离线编辑与同步生效；权限与错误处理符合说明；性能指标达标。

## 16. 里程碑计划（10 天参考）
- 第 1–2 天：项目初始化、路由与页面骨架、数据模型与适配器。
- 第 3–5 天：编辑表单与校验、保存/加载接口、二维码生成与保存。
- 第 6–7 天：扫码器与结果页、权限与隐私设置、离线缓存与同步。
- 第 8–10 天：联调与边界处理、国际化与文案、验收测试与优化。

## 17. 风险与缓解
- 权限差异：相机/相册权限在不同设备的差异与拒绝路径处理。
- 性能瓶颈：二维码生成与图像导出；可采用本地生成与异步处理结合。
- 同步冲突：云端数据合并策略；提供最近编辑优先与提示。
- 安全与合规：隐私合规检查与数据最小化；本地敏感信息加密存储。

---

如需按本说明直接创建项目骨架，我可以为你生成 Flutter 或 React Native 初始化模板与目录结构，并补充 API 适配层的示例代码与单元测试样例。

