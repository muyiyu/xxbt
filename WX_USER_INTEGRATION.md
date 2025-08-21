# 官方 wx_user 云模板集成说明

## 概述

本项目已成功集成微信官方的 `wx_user` 云模板，提供了标准化的用户信息获取功能。通过 `cloudbase_module` 云函数，可以安全、便捷地获取用户的 OpenID 和手机号等信息。

## 功能特性

- **自动鉴权**：微信服务器自动处理鉴权，无需手动管理 access_token
- **安全无忧**：鉴权交给微信服务器，保障云调用安全
- **专注业务**：提供简洁的接口，专注业务逻辑开发
- **性能卓越**：底层自动扩展收缩，支持高并发处理

## 已部署的云函数

### cloudbase_module
官方 wx_user 云模板的入口函数，提供以下接口：

1. **wx_user_get_open_id**: 获取用户 OpenID、AppID、UnionID
2. **wx_user_get_phone_number**: 获取用户手机号（需要用户授权）

## 代码集成

### 1. 云开发初始化 (app.js)

```javascript
wx.cloud.init({
  env: wx.cloud.DYNAMIC_CURRENT_ENV,
  traceUser: true,
});
```

### 2. 认证工具函数 (utils/auth.js)

#### 获取用户 OpenID
```javascript
const authUtils = require('./utils/auth.js');

authUtils.getUserOpenId()
  .then(result => {
    console.log('用户信息:', result);
    // result.openid - 用户 OpenID
    // result.appid - 小程序 AppID  
    // result.unionid - 用户 UnionID
  })
  .catch(err => {
    console.error('获取失败:', err);
  });
```

#### 获取用户手机号
```javascript
// 在 WXML 中
<button open-type="getPhoneNumber" bindgetphonenumber="getPhoneNumber">
  获取手机号
</button>

// 在 JS 中
getPhoneNumber: function(e) {
  if (e.detail.code) {
    authUtils.getUserPhoneNumber(e.detail.code)
      .then(result => {
        console.log('手机号信息:', result.phoneInfo);
      })
      .catch(err => {
        console.error('获取手机号失败:', err);
      });
  }
}
```

### 3. 直接调用云函数

```javascript
// 获取 OpenID
wx.cloud.callFunction({
  name: 'cloudbase_module',
  data: {
    name: 'wx_user_get_open_id'
  },
  success: (res) => {
    const openId = res.result?.result?.openId;
    console.log('OpenID:', openId);
  }
});

// 获取手机号
wx.cloud.callFunction({
  name: 'cloudbase_module',
  data: {
    name: 'wx_user_get_phone_number',
    code: code // 从 wx.getPhoneNumber 获取
  },
  success: (res) => {
    const phoneInfo = res.result?.result?.phoneInfo;
    console.log('手机号信息:', phoneInfo);
  }
});
```

## 测试页面

项目中包含了一个专门的测试页面 `pages/wx-user-test/wx-user-test`，可以用来测试 wx_user 云模板的各项功能：

- 测试获取用户 OpenID
- 测试获取用户手机号
- 查看详细的返回结果

## 向后兼容

为了保证平滑迁移，项目保留了原有的登录逻辑作为备用方案：

- `checkLoginStatus()`: 使用新的 wx_user 云模板
- `checkLoginStatusLegacy()`: 使用原有的 login 云函数

在 `app.js` 和相关页面中，会优先尝试使用新的 wx_user 模板，如果失败则自动回退到旧版本。

## 安全注意事项

1. **手机号获取**：需要用户主动授权，不能强制获取
2. **数据存储**：获取到的用户信息应当安全存储，避免泄露
3. **权限控制**：根据业务需要合理使用用户信息

## 相关文件

- `cloudfunctions/cloudbase_module/` - 官方 wx_user 云模板入口
- `utils/auth.js` - 认证工具函数
- `app.js` - 云开发初始化
- `pages/wx-user-test/` - 功能测试页面
- `pages/profile/profile.js` - 用户资料页面（已更新）

## 更新日志

- ✅ 部署官方 cloudbase_module 云函数
- ✅ 更新认证工具函数支持新接口
- ✅ 添加云开发初始化配置
- ✅ 创建功能测试页面
- ✅ 保持向后兼容性
- ✅ 更新相关页面的登录逻辑

通过以上集成，项目现在完全支持微信官方的 wx_user 云模板，提供了更加标准化和安全的用户信息获取方案。