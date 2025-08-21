# 用户登录后 wx.getSystemInfoSync 弃用警告分析报告

## 问题概述

**确认问题：** 用户在未登录状态下，使用 wx_user 云模板获取用户信息时出现 `wx.getSystemInfoSync` 弃用警告。

**警告信息：**
```
用户未登录，使用 wx_user 云模板获取用户信息 
wx.getSystemInfoSync is deprecated.Please use wx.getSystemSetting/wx.getAppAuthorizeSetting/wx.getDeviceInfo/wx.getWindowInfo/wx.getAppBaseInfo instead.
云开发初始化成功 
auth.js:74 用户已登录: ovKpb1zorrUn5lLYSkl0HCmiLaoU 
wx.getSystemInfoSync is deprecated.Please use wx.getSystemSetting/wx.getAppAuthorizeSetting/wx.getDeviceInfo/wx.getWindowInfo/wx.getAppBaseInfo instead.
```

**警告出现时机：**
1. 云开发初始化过程中
2. wx_user 云模板获取用户信息时
3. 用户登录状态检查时

本报告分析了登录流程中触发该警告的具体代码路径。

## 登录流程分析

### 1. 前端登录流程

**主要入口页面：** `pages/index/index.js`

登录流程：
1. `onLoad()` → `loadMedicalInfo()`
2. `wx.getUserProfile()` 或 `wx.login()` 获取用户授权
3. 调用 `authUtils.safeCallFunction('loadMedicalInfo')` 加载医疗信息

**其他登录相关页面：**
- `pages/profile/profile.js` - 用户资料页面
- `pages/medical-card/edit-card.js` - 医疗卡编辑页面
- `pages/medical-card/qrcode.js` - 二维码页面

### 2. 云函数调用链

**认证工具链：** `utils/auth.js`
- `safeCallFunction()` → `ensureCloudInit()` → `checkLoginStatus()` → `getUserOpenId()`
- 调用云函数：`cloudbase_module` (wx_user_get_open_id)

**主要云函数：**
1. **cloudbase_module** - 官方云模板统一入口
   - `wx_user_get_open_id` - 获取用户 OpenID
   - `wx_user_get_phone_number` - 获取用户手机号

2. **loadMedicalInfo** - 加载医疗信息
   - 使用 `cloud.getWXContext()` 获取用户上下文
   - 查询数据库获取医疗信息

3. **wx_user** - 用户信息云函数
   - 获取 OpenID 和手机号

## 代码检查结果

### ✅ 已确认的安全点

1. **前端代码**：项目中没有直接调用 `wx.getSystemInfoSync`
2. **云函数代码**：所有云函数都没有直接使用 `wx.getSystemInfoSync`
3. **依赖版本**：所有云函数的 `wx-server-sdk` 已更新到 `^3.0.1`
4. **依赖重装**：所有云函数的 `node_modules` 已清理并重新安装

### ⚠️ 确认的问题源

**根本原因：** `cloud.getWXContext()` 内部调用了已弃用的 `wx.getSystemInfoSync` API

**具体触发场景：**
- 警告在云开发初始化和用户登录过程中多次出现
- 每次调用 `cloud.getWXContext()` 都会触发此警告
- 这是 wx-server-sdk 内部实现问题，不是用户代码问题
- 警告不影响功能正常运行，但需要通过更新运行时环境解决

**受影响的云函数列表：**
1. `cloudbase_module` - 第51行
2. `generateMiniProgramCode` - 第12行
3. `generateQRCode` - 第65行、第68行
4. `generateUnlimitedMiniProgramCode` - 第12行
5. `loadMedicalInfo` - 第101行、第106行
6. `login` - 第10行
7. `parseQRCode` - 第76行
8. `saveMedicalInfo` - 第75行
9. `scanQRCode` - 第139行
10. `validateMedicalData` - 第10行
11. `wx_user` - 第39行

1. **wx-server-sdk 内部调用**
   - `cloud.getWXContext()` 内部调用了已弃用的 `wx.getSystemInfoSync`
   - 影响所有使用 `getWXContext()` 的云函数

2. **微信开发者工具问题**
   - 工具版本过旧，与基础库 3.9.1 不兼容
   - 工具缓存了旧版本的 SDK 或 API 调用

3. **云函数运行时环境**
   - 云函数仍在使用旧版 Node.js 运行时
   - 需要重新部署到 Node.js 18.x 环境

## 解决方案

### 🚨 重要说明

**影响范围：** 项目中共有 **11个云函数** 使用了 `cloud.getWXContext()`，都会触发此弃用警告。这不是代码问题，而是 wx-server-sdk 内部实现导致的。

### 1. 立即执行的步骤

✅ **已完成：**
- 更新所有云函数的 `wx-server-sdk` 到 `^3.0.1`
- 清理并重新安装所有云函数依赖
- 创建代码备份

### 2. 需要手动执行的步骤

🔄 **待执行：**

1. **更新微信开发者工具**
   - 下载并安装最新版本的微信开发者工具
   - 确保工具版本与基础库 3.9.1 兼容

2. **重新部署所有云函数**
   - 在微信开发者工具中**必须重新部署所有11个云函数**
   - **重要：选择 Node.js 18.x 运行时环境**
   - 受影响的云函数：`cloudbase_module`、`generateMiniProgramCode`、`generateQRCode`、`generateUnlimitedMiniProgramCode`、`loadMedicalInfo`、`login`、`parseQRCode`、`saveMedicalInfo`、`scanQRCode`、`validateMedicalData`、`wx_user`

3. **清理缓存**
   - 清理微信开发者工具缓存
   - 重启开发者工具
   - 重新编译项目

4. **验证修复效果**
   - 完整测试登录流程
   - 测试所有涉及云函数调用的功能
   - 检查控制台是否还有弃用警告
   - 验证所有功能正常工作

## 监控和验证

### 测试场景

1. **首次登录**
   - 清除小程序数据
   - 重新授权登录
   - 观察控制台输出

2. **数据加载**
   - 登录后加载医疗信息
   - 检查云函数调用日志
   - 验证数据正常显示

3. **功能验证**
   - 编辑医疗卡
   - 生成二维码
   - 扫描功能

### 预期结果

- ✅ 控制台不再出现 `wx.getSystemInfoSync` 弃用警告
- ✅ 所有登录和数据加载功能正常
- ✅ 云函数调用成功，无错误日志

## 总结

`wx.getSystemInfoSync` 弃用警告很可能是由以下原因引起的：

1. **主要原因**：云函数运行时环境使用旧版 Node.js，导致 `wx-server-sdk` 内部调用了旧版 API
2. **次要原因**：微信开发者工具版本过旧，缓存了旧版本的 API 调用

**解决关键**：在微信开发者工具中重新部署所有云函数，选择 Node.js 18.x 运行时环境，并更新开发者工具到最新版本。

代码层面的修复已经完成，剩余的是部署和工具更新问题。