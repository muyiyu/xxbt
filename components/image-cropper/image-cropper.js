// components/image-cropper/image-cropper.js
Component({
  properties: {
    // 图片源地址
    imgSrc: {
      type: String,
      value: ''
    },
    // 裁剪框宽度
    width: {
      type: Number,
      value: 250
    },
    // 裁剪框高度
    height: {
      type: Number,
      value: 250
    },
    // 禁止旋转
    disableRotate: {
      type: Boolean,
      value: true
    },
    // 限制移动范围
    limitMove: {
      type: Boolean,
      value: true
    },
    // 锁定裁剪框比例
    disableRatio: {
      type: Boolean,
      value: true
    },
    // 输出图片比例
    exportScale: {
      type: Number,
      value: 3
    },
    // 图片质量
    quality: {
      type: Number,
      value: 1
    },
    // 最小缩放比
    minScale: {
      type: Number,
      value: 0.5
    },
    // 最大缩放比
    maxScale: {
      type: Number,
      value: 3
    }
  },

  data: {
    // 画布尺寸
    canvasWidth: 0,
    canvasHeight: 0,
    // 临时画布ID
    tempCanvasId: Date.now(),
    // 图片信息
    imageInfo: null,
    imageLoaded: false,
    // 裁剪框
    cutBox: {
      x: 0,
      y: 0,
      width: 0,
      height: 0
    },
    // 图片变换
    imageTransform: {
      x: 0,
      y: 0,
      scale: 1,
      angle: 0
    },
    // 触摸信息
    touchInfo: {
      startX: 0,
      startY: 0,
      startDistance: 0,
      startScale: 1,
      moving: false,
      scaling: false
    },
    // 绘制节流
    drawTimer: null,
    isDrawing: false
  },

  lifetimes: {
    attached() {
      console.log('image-cropper组件attached');
      this.initCanvas();
    },
    ready() {
      console.log('image-cropper组件ready');
    },
    detached() {
      console.log('image-cropper组件detached');
      // 清理定时器
      if (this.data.drawTimer) {
        clearTimeout(this.data.drawTimer);
      }
    }
  },

  observers: {
    'imgSrc': function(newSrc) {
      console.log('image-cropper imgSrc changed:', newSrc);
      if (newSrc) {
        this.loadImage(newSrc);
      } else {
        console.log('image-cropper imgSrc is empty');
        this.setData({
          imageInfo: null,
          imageLoaded: false
        });
      }
    }
  },

  methods: {
    // 初始化画布
    initCanvas() {
      console.log('image-cropper initCanvas called');
      const query = this.createSelectorQuery();
      query.select('#cropper-canvas').boundingClientRect();
      query.exec((res) => {
        console.log('initCanvas query result:', res);
        if (res[0]) {
          const { width, height } = res[0];
          console.log('Canvas dimensions:', width, height);
          this.setData({
            canvasWidth: width,
            canvasHeight: height
          });
          this.initCutBox();
          this.triggerEvent('load', { width, height });
          
          // 测试canvas上下文获取
          setTimeout(() => {
            const ctx = wx.createCanvasContext('cropper-canvas', this);
            console.log('Canvas context:', ctx);
            if (ctx) {
              console.log('Canvas context获取成功');
            } else {
              console.error('Canvas context获取失败');
            }
          }, 100);
        } else {
          console.error('Failed to get canvas dimensions');
          // 使用默认尺寸
          const defaultWidth = this.data.width || 300;
          const defaultHeight = this.data.height || 320;
          console.log('Using default dimensions:', defaultWidth, defaultHeight);
          this.setData({
            canvasWidth: defaultWidth,
            canvasHeight: defaultHeight
          });
          this.initCutBox();
          this.triggerEvent('load', { width: defaultWidth, height: defaultHeight });
        }
      });
    },

    // 初始化裁剪框
    initCutBox() {
      const { width, height } = this.properties;
      const { canvasWidth, canvasHeight } = this.data;
      
      const cutWidth = Math.min(width, canvasWidth - 40);
      const cutHeight = Math.min(height, canvasHeight - 40);
      
      this.setData({
        'cutBox.x': (canvasWidth - cutWidth) / 2,
        'cutBox.y': (canvasHeight - cutHeight) / 2,
        'cutBox.width': cutWidth,
        'cutBox.height': cutHeight
      });
    },

    // 加载图片
    loadImage(src) {
      console.log('image-cropper loadImage called with src:', src);
      wx.getImageInfo({
        src: src,
        success: (res) => {
          console.log('image-cropper 图片加载成功:', res);
          this.setData({
            imageInfo: res,
            imageLoaded: true
          });
          this.resetImageTransform();
          // 立即尝试绘制一次，跳过节流
          setTimeout(() => {
            this.drawCanvasImmediate();
          }, 50);
          this.triggerEvent('imageload', res);
        },
        fail: (err) => {
          console.error('image-cropper 图片加载失败:', err);
          this.setData({
            imageInfo: null,
            imageLoaded: false
          });
          wx.showToast({
            title: '图片加载失败',
            icon: 'none'
          });
        }
      });
    },

    // 重置图片变换
    resetImageTransform() {
      const { imageInfo, canvasWidth, canvasHeight } = this.data;
      if (!imageInfo) return;

      const { width: imgWidth, height: imgHeight } = imageInfo;
      const canvasRatio = canvasWidth / canvasHeight;
      const imageRatio = imgWidth / imgHeight;

      let scale, x, y;
      
      if (imageRatio > canvasRatio) {
        // 图片更宽，以高度为准
        scale = canvasHeight / imgHeight;
        x = (canvasWidth - imgWidth * scale) / 2;
        y = 0;
      } else {
        // 图片更高，以宽度为准
        scale = canvasWidth / imgWidth;
        x = 0;
        y = (canvasHeight - imgHeight * scale) / 2;
      }

      this.setData({
        'imageTransform.x': x,
        'imageTransform.y': y,
        'imageTransform.scale': scale,
        'imageTransform.angle': 0
      }, () => {
        // setData完成后延迟绘制，确保图片资源准备就绪
        setTimeout(() => {
          this.drawCanvasImmediate();
        }, 300);
      });
    },

    // 绘制画布（带节流）
    drawCanvas() {
      console.log('image-cropper drawCanvas called');
      
      // 防止重复调用
      if (this.data.isDrawing) {
        console.log('正在绘制中，跳过此次调用');
        return;
      }
      
      // 清除之前的定时器
      if (this.data.drawTimer) {
        console.log('清除之前的定时器');
        clearTimeout(this.data.drawTimer);
      }
      
      // 设置绘制标志
      this.setData({ isDrawing: true });
      
      // 设置新的定时器，延迟50ms执行（约20fps，减少重绘频率）
      const timer = setTimeout(() => {
        this._actualDrawCanvas();
        this.setData({ 
          drawTimer: null,
          isDrawing: false 
        });
      }, 50);
      
      this.setData({ drawTimer: timer });
    },

    // 立即绘制画布（跳过节流）
    drawCanvasImmediate() {
      console.log('image-cropper drawCanvasImmediate called');
      this._actualDrawCanvas();
    },

    // 实际绘制画布
    _actualDrawCanvas() {
      console.log('image-cropper _actualDrawCanvas called');
      const ctx = wx.createCanvasContext('cropper-canvas', this);
      const { canvasWidth, canvasHeight, imageInfo, imageTransform, cutBox } = this.data;
      
      console.log('drawCanvas data:', {
        canvasWidth,
        canvasHeight,
        imageInfo: imageInfo ? 'loaded' : 'null',
        imageTransform,
        cutBox
      });
      
      if (!imageInfo) {
        console.log('No imageInfo, skipping draw');
        return;
      }

      // 清空画布
      ctx.clearRect(0, 0, canvasWidth, canvasHeight);
      
      // 绘制图片
      console.log('开始绘制图片:', {
        imagePath: imageInfo.path,
        imageWidth: imageInfo.width,
        imageHeight: imageInfo.height,
        transform: imageTransform
      });
      
      ctx.save();
      ctx.translate(imageTransform.x + imageInfo.width * imageTransform.scale / 2, 
                   imageTransform.y + imageInfo.height * imageTransform.scale / 2);
      ctx.scale(imageTransform.scale, imageTransform.scale);
      ctx.rotate(imageTransform.angle * Math.PI / 180);
      ctx.drawImage(imageInfo.path, -imageInfo.width / 2, -imageInfo.height / 2, 
                   imageInfo.width, imageInfo.height);
      ctx.restore();
      
      console.log('图片绘制完成');
       
       // 绘制遮罩
       ctx.setFillStyle('rgba(0, 0, 0, 0.5)');
       ctx.fillRect(0, 0, canvasWidth, canvasHeight);
       
       // 清除裁剪区域的遮罩
       ctx.clearRect(cutBox.x, cutBox.y, cutBox.width, cutBox.height);
       
       // 在裁剪区域重新绘制图片（简化版本）
       ctx.save();
       ctx.rect(cutBox.x, cutBox.y, cutBox.width, cutBox.height);
       ctx.clip();
       
       // 直接绘制图片，不进行复杂变换
       ctx.drawImage(imageInfo.path, 
                    imageTransform.x, imageTransform.y, 
                    imageInfo.width * imageTransform.scale, 
                    imageInfo.height * imageTransform.scale);
       ctx.restore();
       
       console.log('裁剪区域图片重绘完成');
       
       // 绘制裁剪框边框
       ctx.setStrokeStyle('#ffffff');
       ctx.setLineWidth(2);
       ctx.strokeRect(cutBox.x, cutBox.y, cutBox.width, cutBox.height);
       
       // 绘制裁剪框角点
       this.drawCorners(ctx);
       
       console.log('准备执行ctx.draw()');
       ctx.draw(false, () => {
         console.log('ctx.draw() 完成');
       });
    },

    // 绘制裁剪框角点
    drawCorners(ctx) {
      const { cutBox } = this.data;
      const cornerSize = 20;
      const cornerWidth = 3;
      
      ctx.setStrokeStyle('#ffffff');
      ctx.setLineWidth(cornerWidth);
      
      // 四个角点
      const corners = [
        { x: cutBox.x, y: cutBox.y }, // 左上
        { x: cutBox.x + cutBox.width, y: cutBox.y }, // 右上
        { x: cutBox.x, y: cutBox.y + cutBox.height }, // 左下
        { x: cutBox.x + cutBox.width, y: cutBox.y + cutBox.height } // 右下
      ];
      
      corners.forEach((corner, index) => {
        ctx.beginPath();
        
        if (index === 0) { // 左上角
          ctx.moveTo(corner.x, corner.y + cornerSize);
          ctx.lineTo(corner.x, corner.y);
          ctx.lineTo(corner.x + cornerSize, corner.y);
        } else if (index === 1) { // 右上角
          ctx.moveTo(corner.x - cornerSize, corner.y);
          ctx.lineTo(corner.x, corner.y);
          ctx.lineTo(corner.x, corner.y + cornerSize);
        } else if (index === 2) { // 左下角
          ctx.moveTo(corner.x, corner.y - cornerSize);
          ctx.lineTo(corner.x, corner.y);
          ctx.lineTo(corner.x + cornerSize, corner.y);
        } else { // 右下角
          ctx.moveTo(corner.x - cornerSize, corner.y);
          ctx.lineTo(corner.x, corner.y);
          ctx.lineTo(corner.x, corner.y - cornerSize);
        }
        
        ctx.stroke();
      });
    },

    // 触摸开始
    touchStart(e) {
      const { touches } = e;
      if (touches.length === 1) {
        // 单点触摸 - 移动
        this.setData({
          'touchInfo.startX': touches[0].x,
          'touchInfo.startY': touches[0].y,
          'touchInfo.moving': true,
          'touchInfo.scaling': false
        });
      } else if (touches.length === 2) {
        // 双点触摸 - 缩放
        const distance = this.getDistance(touches[0], touches[1]);
        this.setData({
          'touchInfo.startDistance': distance,
          'touchInfo.startScale': this.data.imageTransform.scale,
          'touchInfo.moving': false,
          'touchInfo.scaling': true
        });
      }
    },

    // 触摸移动
    touchMove(e) {
      const { touches } = e;
      const { touchInfo, imageTransform } = this.data;
      
      if (touchInfo.moving && touches.length === 1) {
        // 移动图片
        const deltaX = touches[0].x - touchInfo.startX;
        const deltaY = touches[0].y - touchInfo.startY;
        
        // 只有移动距离超过阈值才更新和重绘
        if (Math.abs(deltaX) > 1 || Math.abs(deltaY) > 1) {
          this.setData({
            'imageTransform.x': imageTransform.x + deltaX,
            'imageTransform.y': imageTransform.y + deltaY,
            'touchInfo.startX': touches[0].x,
            'touchInfo.startY': touches[0].y
          });
          
          this.drawCanvas();
        }
      } else if (touchInfo.scaling && touches.length === 2) {
        // 缩放图片
        const distance = this.getDistance(touches[0], touches[1]);
        const scale = touchInfo.startScale * (distance / touchInfo.startDistance);
        const { minScale, maxScale } = this.properties;
        
        const newScale = Math.max(minScale, Math.min(maxScale, scale));
        
        // 只有缩放变化超过阈值才更新和重绘
        if (Math.abs(newScale - imageTransform.scale) > 0.01) {
          this.setData({
            'imageTransform.scale': newScale
          });
          
          this.drawCanvas();
        }
      }
    },

    // 触摸结束
    touchEnd() {
      this.setData({
        'touchInfo.moving': false,
        'touchInfo.scaling': false
      });
    },

    // 计算两点距离
    getDistance(p1, p2) {
      return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
    },



    // 获取裁剪后的图片
    getCroppedImage(callback) {
      const { imageInfo, imageTransform, cutBox, canvasWidth, canvasHeight } = this.data;
      const { exportScale, quality } = this.properties;
      
      if (!imageInfo) {
        callback && callback(null);
        return;
      }

      // 创建临时画布
      const tempCanvasId = 'temp-canvas-' + this.data.tempCanvasId;
      const ctx = wx.createCanvasContext(tempCanvasId, this);
      
      // 计算裁剪区域在原图中的位置
      const scaleRatio = imageTransform.scale;
      const imgX = imageTransform.x;
      const imgY = imageTransform.y;
      
      // 裁剪区域相对于图片的位置
      const cropX = (cutBox.x - imgX) / scaleRatio;
      const cropY = (cutBox.y - imgY) / scaleRatio;
      const cropWidth = cutBox.width / scaleRatio;
      const cropHeight = cutBox.height / scaleRatio;
      
      // 输出尺寸
      const outputWidth = cutBox.width * exportScale;
      const outputHeight = cutBox.height * exportScale;
      
      // 绘制裁剪后的图片
      ctx.drawImage(
        imageInfo.path,
        cropX, cropY, cropWidth, cropHeight,
        0, 0, outputWidth, outputHeight
      );
      
      ctx.draw(false, () => {
        wx.canvasToTempFilePath({
          canvasId: tempCanvasId,
          width: outputWidth,
          height: outputHeight,
          quality: quality,
          success: (res) => {
            callback && callback({
              url: res.tempFilePath,
              width: outputWidth,
              height: outputHeight
            });
          },
          fail: (err) => {
            console.error('生成图片失败:', err);
            callback && callback(null);
          }
        }, this);
      });
    },

    // 重置图片
    imgReset() {
      this.resetImageTransform();
      this.drawCanvas();
    },

    // 设置图片
    pushImg(src) {
      this.setData({
        imgSrc: src
      });
      this.loadImage(src);
    }
  }
});