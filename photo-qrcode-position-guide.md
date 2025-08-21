# 照片和二维码位置调整指南

## 位置参数说明

在 `drawRightColumn` 函数中，照片和二维码的位置由以下参数控制：

```javascript
const rightX = 200;        // 右侧区域起始X坐标
const photoY = 20;         // 照片Y坐标
const qrY = 110;           // 二维码Y坐标
const photoWidth = 60;     // 一寸照片宽度 (缩小版)
const photoHeight = 80;    // 一寸照片高度 (缩小版)
const qrWidth = 80;        // 二维码宽度
const qrHeight = 80;       // 二维码高度
```

### 一寸照片标准说明

照片已设置为一寸照片的标准尺寸：
- **物理尺寸**：25mm × 35mm
- **像素尺寸**：95px × 130px（按96DPI计算）
- **比例**：约 1:1.37（宽:高）

这是中国标准的一寸照片尺寸，适用于身份证件等用途。

## 位置调整方法

### 1. 水平位置调整

**向左移动**：减小 `rightX` 值
```javascript
const rightX = 500; // 向左移动100像素
```

**向右移动**：增大 `rightX` 值
```javascript
const rightX = 700; // 向右移动100像素
```

**注意**：确保 `rightX + photoWidth` 或 `rightX + qrWidth` 不超过 `canvasWidth`（323像素）

### 2. 照片垂直位置调整

**向上移动**：减小 `photoY` 值
```javascript
const photoY = 30; // 向上移动20像素
```

**向下移动**：增大 `photoY` 值
```javascript
const photoY = 80; // 向下移动30像素
```

### 3. 二维码垂直位置调整

**向上移动**：减小 `qrY` 值
```javascript
const qrY = 200; // 向上移动50像素
```

**向下移动**：增大 `qrY` 值
```javascript
const qrY = 300; // 向下移动50像素
```

**注意**：确保 `qrY + qrHeight` 不超过 `canvasHeight`（204像素）

### 4. 尺寸调整

**调整照片尺寸**：
```javascript
const photoWidth = 120;   // 照片宽度
const photoHeight = 160;  // 照片高度
```

**调整二维码尺寸**：
```javascript
const qrWidth = 130;      // 二维码宽度
const qrHeight = 130;     // 二维码高度
```

**不同尺寸设置示例**：
```javascript
const photoWidth = 150;
const photoHeight = 120;  // 照片矩形
const qrWidth = 130;
const qrHeight = 130;     // 二维码正方形
```

## 常见布局方案（适用于323×204像素）

### 方案1：当前布局（推荐）
```javascript
const rightX = 200;      // 右侧区域
const photoY = 20;       // 照片顶部
const qrY = 130;         // 二维码位置（适应一寸照片）
const photoWidth = 96;   // 一寸照片标准宽度
const photoHeight = 128; // 一寸照片标准高度
const qrWidth = 60;      // 二维码60×60像素
const qrHeight = 60;
```

### 方案2：紧凑布局
```javascript
const rightX = 220;      // 更靠右
const photoY = 15;       // 照片更靠上
const qrY = 125;         // 二维码紧贴照片
const photoWidth = 80;   // 照片稍小
const photoHeight = 106; // 保持一寸比例
const qrWidth = 50;      // 二维码更小
const qrHeight = 50;
```

### 方案3：宽松布局
```javascript
const rightX = 180;      // 更靠左
const photoY = 10;       // 照片靠上
const qrY = 140;         // 二维码下方
const photoWidth = 110;  // 照片稍大
const photoHeight = 146; // 保持一寸比例
const qrWidth = 70;      // 二维码稍大
const qrHeight = 70;
```

## 修改步骤

1. **打开文件**：`pages/medical-card/emergency-qrcode.js`

2. **找到函数**：定位到 `drawRightColumn` 函数（约第341行）

3. **修改参数**：调整以下变量的值：
   ```javascript
   const rightX = [新的X坐标];      // 水平位置
   const photoY = [新的照片Y坐标];   // 照片垂直位置
   const qrY = [新的二维码Y坐标];    // 二维码垂直位置
   const photoWidth = [新的照片宽度];  // 照片宽度
   const photoHeight = [新的照片高度]; // 照片高度
   const qrWidth = [新的二维码宽度];   // 二维码宽度
   const qrHeight = [新的二维码高度];  // 二维码高度
   ```

4. **保存并测试**：调用 `saveCompleteCard()` 查看效果

## 坐标系说明

- **原点(0,0)**：Canvas左上角
- **X轴**：从左到右，0-323像素
- **Y轴**：从上到下，0-204像素
- **Canvas尺寸**：323×204像素 (85.6×54mm，标准银行卡尺寸)
- **边界**：无边框设计，有效绘制区域为整个Canvas

## 位置计算公式

### 水平居中
```javascript
// 照片水平居中
const rightX = (canvasWidth - photoWidth) / 2 + leftColumnWidth;
// 二维码水平居中
const rightX = (canvasWidth - qrWidth) / 2 + leftColumnWidth;
```

### 垂直居中
```javascript
// 照片垂直居中
const centerPhotoY = (canvasHeight - photoHeight) / 2;
// 二维码垂直居中
const centerQrY = (canvasHeight - qrHeight) / 2;
```

### 等间距分布
```javascript
const spacing = (canvasHeight - photoHeight - qrHeight - 2 * marginTop) / 3;
const photoY = marginTop;
const qrY = photoY + photoHeight + spacing;
```

## 注意事项

1. **边界检查**：确保元素不超出Canvas边界
2. **重叠避免**：照片和二维码之间保持适当间距
3. **比例协调**：与左侧信息列保持视觉平衡
4. **测试验证**：修改后及时测试生成效果

## 调试技巧

1. **添加边框**：临时添加边框查看实际位置
   ```javascript
   // 照片边框
   ctx.setStrokeStyle('#ff0000');
   ctx.strokeRect(rightX, photoY, photoWidth, photoHeight);
   // 二维码边框
   ctx.setStrokeStyle('#00ff00');
   ctx.strokeRect(rightX, qrY, qrWidth, qrHeight);
   ```

2. **控制台输出**：打印坐标值进行调试
   ```javascript
   console.log('照片位置:', rightX, photoY);
   console.log('二维码位置:', rightX, qrY);
   ```

3. **分步测试**：先调整一个元素，确认效果后再调整另一个

通过调整这些参数，您可以灵活控制照片和二维码在紧急医疗卡中的显示位置和大小。