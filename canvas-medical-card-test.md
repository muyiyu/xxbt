# 紧急医疗卡 Canvas 绘制功能测试指南

## 修复的问题

### 1. Canvas API 兼容性修复
- **问题**: `ctx.setFont is not a function`
- **原因**: 微信小程序 Canvas API 与标准 HTML5 Canvas API 不同
- **修复**: 将所有 `ctx.setFont()` 替换为 `ctx.setFontSize()`

### 2. Canvas 上下文创建修复
- **问题**: Canvas 上下文可能无法正确绑定到页面实例
- **修复**: 在 `wx.createCanvasContext()` 中添加 `this` 参数

## 修复详情

### API 替换列表
```javascript
// 修复前（错误）
ctx.setFont('bold 32px sans-serif');
ctx.setFont('24px sans-serif');
ctx.setFont('20px sans-serif');
ctx.setFont('16px sans-serif');

// 修复后（正确）
ctx.setFontSize(32);
ctx.setFontSize(24);
ctx.setFontSize(20);
ctx.setFontSize(16);
```

### Canvas 上下文创建
```javascript
// 修复前
const ctx = wx.createCanvasContext('medicalCardCanvas');

// 修复后
const ctx = wx.createCanvasContext('medicalCardCanvas', this);
```

## 测试步骤

### 1. 准备测试数据
1. 打开小程序
2. 进入紧急医疗卡编辑页面
3. 填写完整的医疗信息：
   - 基本信息：姓名、性别、年龄、血型
   - 医疗信息：过敏史、主要诊断、重要用药、手术史
   - 紧急联系人：姓名、关系、电话

### 2. 测试 Canvas 绘制
1. 保存医疗信息
2. 进入二维码展示页面
3. 点击"保存图片"按钮
4. 观察是否出现加载提示
5. 检查是否成功保存到相册

### 3. 验证图片内容
1. 打开手机相册
2. 查看最新保存的图片
3. 验证图片包含：
   - 标题："紧急医疗信息卡"
   - 基本信息区域
   - 医疗信息区域
   - 紧急联系人信息
   - 二维码（如果有）

## 预期结果

### 成功情况
- ✅ 不再出现 `ctx.setFont is not a function` 错误
- ✅ Canvas 成功绘制完整的医疗卡
- ✅ 图片保存到相册成功
- ✅ 图片内容完整且格式正确

### 图片规格
- **尺寸**: 750px × 1000px
- **格式**: PNG
- **背景**: 白色
- **字体颜色**: 标题红色，内容黑色/灰色

## 技术特点

### Canvas 绘制层次
1. **背景层**: 白色背景
2. **标题层**: 红色标题 + 分割线
3. **信息层**: 分区域显示各类信息
4. **二维码层**: 右下角二维码（如果存在）

### 文本处理
- **自动换行**: 长文本自动换行显示
- **字体大小**: 标题32px，小标题24px，内容20px，说明16px
- **对齐方式**: 标题居中，内容左对齐

## 注意事项

1. **权限确认**: 首次保存需要用户授权访问相册
2. **网络依赖**: 二维码需要从云存储下载
3. **性能考虑**: Canvas 绘制可能需要几秒时间
4. **兼容性**: 仅支持微信小程序环境

## 故障排除

### 如果仍然出现错误
1. 检查微信开发者工具版本
2. 确认基础库版本 >= 2.0.0
3. 检查 Canvas 元素是否正确添加到 WXML
4. 验证 canvas-id 是否匹配

### 常见问题
- **图片为空**: 检查数据是否正确加载
- **二维码缺失**: 检查云存储文件是否存在
- **文字显示异常**: 检查字体设置和文本处理逻辑

---

**测试完成后，请确认所有功能正常工作，特别是 Canvas 绘制和图片保存功能。**