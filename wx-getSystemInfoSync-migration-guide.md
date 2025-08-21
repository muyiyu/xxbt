# wx.getSystemInfoSync 弃用警告迁移指南

## 问题描述

从微信小程序基础库 2.20.1 开始，`wx.getSystemInfoSync` 接口停止维护并被标记为弃用 <mcreference link="https://github.com/dcloudio/uni-app/issues/5215" index="2">2</mcreference>。

**警告信息：**
```
wx.getSystemInfoSync is deprecated. 
Please use wx.getSystemSetting/wx.getAppAuthorizeSetting/wx.getDeviceInfo/wx.getWindowInfo/wx.getAppBaseInfo instead.
```

## 官方推荐的替代方案

微信官方将原来的 `wx.getSystemInfoSync` 功能拆分为5个更专业的API <mcreference link="https://blog.csdn.net/weixin_52173250/article/details/146189776" index="4">4</mcreference>：

### 1. 获取设备信息 - `wx.getDeviceInfo()`

**替代内容：** 设备相关信息

```javascript
const deviceInfo = wx.getDeviceInfo()
console.log(deviceInfo.abi)           // 应用二进制接口类型
console.log(deviceInfo.benchmarkLevel) // 设备性能等级
console.log(deviceInfo.brand)         // 设备品牌
console.log(deviceInfo.model)         // 设备型号
console.log(deviceInfo.platform)     // 客户端平台
console.log(deviceInfo.system)       // 操作系统及版本
```

### 2. 获取窗口信息 - `wx.getWindowInfo()`

**替代内容：** 窗口和屏幕相关信息

```javascript
const windowInfo = wx.getWindowInfo()
console.log(windowInfo.pixelRatio)     // 设备像素比
console.log(windowInfo.screenWidth)   // 屏幕宽度
console.log(windowInfo.screenHeight)  // 屏幕高度
console.log(windowInfo.windowWidth)   // 可使用窗口宽度
console.log(windowInfo.windowHeight)  // 可使用窗口高度
console.log(windowInfo.statusBarHeight) // 状态栏高度
console.log(windowInfo.safeArea)      // 安全区域
console.log(windowInfo.screenTop)     // 窗口上边缘的y值
```

### 3. 获取应用基础信息 - `wx.getAppBaseInfo()`

**替代内容：** 应用基础信息

```javascript
const appBaseInfo = wx.getAppBaseInfo()
console.log(appBaseInfo.SDKVersion)   // 客户端基础库版本
console.log(appBaseInfo.enableDebug)  // 是否已打开调试
console.log(appBaseInfo.host)         // 当前小程序运行的宿主环境
console.log(appBaseInfo.language)     // 微信设置的语言
console.log(appBaseInfo.version)      // 微信版本号
console.log(appBaseInfo.theme)        // 系统当前主题
```

### 4. 获取系统设置 - `wx.getSystemSetting()`

**替代内容：** 系统设置相关信息

```javascript
const systemSetting = wx.getSystemSetting()
console.log(systemSetting.bluetoothEnabled)    // 蓝牙是否开启
console.log(systemSetting.deviceOrientation)  // 设备方向
console.log(systemSetting.locationEnabled)    // 地理位置是否开启
console.log(systemSetting.wifiEnabled)        // Wi-Fi 是否开启
```

### 5. 获取应用授权设置 - `wx.getAppAuthorizeSetting()`

**替代内容：** 应用授权设置信息

```javascript
const appAuthorizeSetting = wx.getAppAuthorizeSetting()
console.log(appAuthorizeSetting.albumAuthorized)              // 允许微信使用相册
console.log(appAuthorizeSetting.bluetoothAuthorized)          // 允许微信使用蓝牙
console.log(appAuthorizeSetting.cameraAuthorized)             // 允许微信使用摄像头
console.log(appAuthorizeSetting.locationAuthorized)           // 允许微信使用定位
console.log(appAuthorizeSetting.locationReducedAccuracy)      // 定位准确度
console.log(appAuthorizeSetting.microphoneAuthorized)         // 允许微信使用麦克风
console.log(appAuthorizeSetting.notificationAuthorized)       // 允许微信通知
```

## 迁移策略

### 方案一：按需替换（推荐）

根据实际使用的字段，选择对应的新API：

```javascript
// 原代码
const systemInfo = wx.getSystemInfoSync()
const { screenWidth, screenHeight, platform, version } = systemInfo

// 新代码
const windowInfo = wx.getWindowInfo()
const deviceInfo = wx.getDeviceInfo()
const appBaseInfo = wx.getAppBaseInfo()

const screenWidth = windowInfo.screenWidth
const screenHeight = windowInfo.screenHeight
const platform = deviceInfo.platform
const version = appBaseInfo.version
```

### 方案二：兼容性封装

创建一个兼容函数，保持原有调用方式：

```javascript
// utils/systemInfo.js
function getSystemInfoSync() {
  const deviceInfo = wx.getDeviceInfo()
  const windowInfo = wx.getWindowInfo()
  const appBaseInfo = wx.getAppBaseInfo()
  const systemSetting = wx.getSystemSetting()
  const appAuthorizeSetting = wx.getAppAuthorizeSetting()
  
  return {
    // 设备信息
    brand: deviceInfo.brand,
    model: deviceInfo.model,
    platform: deviceInfo.platform,
    system: deviceInfo.system,
    
    // 窗口信息
    screenWidth: windowInfo.screenWidth,
    screenHeight: windowInfo.screenHeight,
    windowWidth: windowInfo.windowWidth,
    windowHeight: windowInfo.windowHeight,
    pixelRatio: windowInfo.pixelRatio,
    statusBarHeight: windowInfo.statusBarHeight,
    safeArea: windowInfo.safeArea,
    
    // 应用信息
    version: appBaseInfo.version,
    SDKVersion: appBaseInfo.SDKVersion,
    language: appBaseInfo.language,
    theme: appBaseInfo.theme,
    
    // 系统设置
    bluetoothEnabled: systemSetting.bluetoothEnabled,
    locationEnabled: systemSetting.locationEnabled,
    wifiEnabled: systemSetting.wifiEnabled,
    
    // 授权设置
    locationAuthorized: appAuthorizeSetting.locationAuthorized,
    cameraAuthorized: appAuthorizeSetting.cameraAuthorized,
    microphoneAuthorized: appAuthorizeSetting.microphoneAuthorized
  }
}

module.exports = {
  getSystemInfoSync
}
```

### 方案三：全局替换（适用于大型项目）

对于使用 uni-app 或其他框架的项目，可以考虑全局替换 <mcreference link="https://blog.csdn.net/m0_65546127/article/details/144076272" index="1">1</mcreference>：

```javascript
// 在项目入口文件中
if (typeof wx !== 'undefined') {
  // 重写 wx.getSystemInfoSync
  const originalGetSystemInfoSync = wx.getSystemInfoSync
  wx.getSystemInfoSync = function() {
    console.warn('wx.getSystemInfoSync is deprecated, using new APIs instead')
    return getSystemInfoSync() // 使用上面的兼容函数
  }
}
```

## 注意事项

1. **向后兼容性**：新API从基础库 2.20.1 开始支持，需要做兼容性处理
2. **性能考虑**：新API按需调用，避免获取不必要的信息
3. **错误处理**：每个新API都可能失败，需要添加适当的错误处理
4. **测试验证**：迁移后需要充分测试各种设备和场景

## 兼容性处理示例

```javascript
function getSystemInfo() {
  try {
    // 优先使用新API
    if (wx.getDeviceInfo) {
      return {
        deviceInfo: wx.getDeviceInfo(),
        windowInfo: wx.getWindowInfo(),
        appBaseInfo: wx.getAppBaseInfo(),
        systemSetting: wx.getSystemSetting(),
        appAuthorizeSetting: wx.getAppAuthorizeSetting()
      }
    } else {
      // 降级到旧API
      console.warn('Using deprecated wx.getSystemInfoSync')
      return { legacy: wx.getSystemInfoSync() }
    }
  } catch (error) {
    console.error('Failed to get system info:', error)
    return null
  }
}
```

## 总结

- **立即行动**：`wx.getSystemInfoSync` 已被官方弃用，应尽快迁移
- **按需选择**：根据实际需求选择对应的新API，提高性能
- **兼容处理**：考虑旧版本基础库的兼容性
- **充分测试**：确保迁移后功能正常

通过使用新的专业化API，不仅能解决弃用警告，还能获得更好的性能和更清晰的代码结构 <mcreference link="https://ask.dcloud.net.cn/question/206680" index="3">3</mcreference>。