// emergency-qrcode.js
const { checkMedicalInfoSecurity, checkMediaSecurity } = require('../../utils/security.js');

Page({
  data: {
    medicalInfo: {
      name: '张三',
      aboBloodType: 'A',
      rhBloodType: 'Rh阳',
      gender: '男',
      age: '30岁',
      allergies: '药物过敏史',
      medications: '重要用药信息',
      mainDiagnosis: '主要诊断信息',
      surgeries: '手术史记录',
      emergencyContact: {
        name: '李四',
        relation: '朋友',
        phone: '138****8888'
      }
    },
    miniProgramCodeUrl: '', // 小程序码URL
    photoPath: '', // 照片路径
    hasPhoto: false, // 是否有照片
    canvasWidth: 1012, // Canvas宽度 (85.6mm) - 300 DPI
    canvasHeight: 638, // Canvas高度 (54mm) - 300 DPI
    cardGenerated: false, // 卡片是否已生成
    canvasRetryCount: 0, // Canvas节点获取重试次数
    // 照片尺寸检测配置
    maxPhotoWidth: 800,
    maxPhotoHeight: 600,
    supportedFormats: ['jpg', 'jpeg', 'png', 'webp'],
    // 截选功能状态
    showCropModal: false,
    originalImagePath: '',
    cropImageInfo: null,
    // image-cropper组件配置
    cropperConfig: {
      width: 300,
      height: 320,
      exportScale: 3,
      quality: 1,
      minScale: 0.5,
      maxScale: 3
    },
    croppedImageResult: null,
    // 文字位置配置 - 分区域独立配置
    textLayout: {
      scale: 3.125, // 300 DPI / 96 DPI = 3.125
      // 基本信息区域（姓名、性别）
      basicInfo: {
        startY: 25, // 起始Y位置 (px)
        leftMargin: 15, // 左边距 (px)
        labelWidth: 25, // 标签宽度 (px)
        valueOffset: 5, // 值的偏移量 (px)
        rightColumnX: 100, // 右列起始位置 (px)
        rightValueOffset: 30, // 右列值偏移量 (px)
        lineHeight: 18 // 行高 (px)
      },
      // 医疗信息区域（过敏史、重要用药、主要诊断、手术史）
      medicalInfo: {
        startY: 59, // 起始Y位置 (px)
        leftMargin: 15, // 左边距 (px)
        labelWidth: 42, // 标签宽度 (px)
        valueOffset: 5, // 值的偏移量 (px)
        // 各医疗信息项的独立配置
        allergies: {
          lineHeight: 13, // 过敏史内部行间距
          bottomMargin: 2 // 过敏史与下一项的间距
        },
        medications: {
          lineHeight: 13, // 重要用药内部行间距
          bottomMargin: 2 // 重要用药与下一项的间距
        },
        mainDiagnosis: {
          lineHeight: 13, // 主要诊断内部行间距
          bottomMargin: 2 // 主要诊断与下一项的间距
        },
        surgeries: {
          lineHeight: 13, // 手术史内部行间距
          bottomMargin: 0 // 手术史与下一项的间距
        }
      },
      // 紧急联系人区域
      emergencyContact: {
        startY: 192, // 起始Y位置 (px)
        leftMargin: 30, // 左边距 (px)
        labelWidth: 52, // 标签宽度 (px)
        valueOffset: 5, // 值的偏移量 (px)
        lineHeight: 18 // 行高 (px) - 减少行间距
      }
    },
    // 隐私授权弹窗状态（上传照片前）
    showPrivacy: false,
    privacyContractName: '',
    pendingAction: '',
    resolvePrivacyAuthorization: null
  },

  // 格式化血型显示
  formatBloodTypeDisplay(medicalInfo) {
    // 如果有新格式的血型字段
    if (medicalInfo.basicInfo && medicalInfo.basicInfo.aboBloodType) {
      const aboType = medicalInfo.basicInfo.aboBloodType || '';
      const rhType = medicalInfo.basicInfo.rhBloodType || '';
      
      // 如果ABO血型为未知，直接返回---
      if (aboType === '未知') {
        return '---';
      }
      
      if (aboType && rhType && rhType !== '未知') {
        return `${aboType}型${rhType}性`;
      } else if (aboType) {
        return `${aboType}型`;
      }
    }
    
    // 兼容旧格式的血型字段
    if (medicalInfo.bloodType) {
      return medicalInfo.bloodType;
    }
    
    // 如果都没有，返回默认值
    return '---';
  },

  onLoad() {
    // 获取紧急医疗信息
    const emergencyInfo = wx.getStorageSync('emergencyInfo');
    if (emergencyInfo) {
      try {
        let parsedInfo;
        // 检查数据类型，如果已经是对象则直接使用，否则解析JSON
        if (typeof emergencyInfo === 'string') {
          parsedInfo = JSON.parse(emergencyInfo);
        } else if (typeof emergencyInfo === 'object') {
          parsedInfo = emergencyInfo;
        } else {
          console.warn('紧急信息格式异常');
          return;
        }
        
        // 处理各种医疗信息字段，确保以字符串形式显示
        let processedMedications = parsedInfo.medications || [];
      
      if (processedMedications.length > 0 && typeof processedMedications[0] === 'object') {
        processedMedications = processedMedications.map(item => item.name).join('、');
      } else if (Array.isArray(processedMedications)) {
        processedMedications = processedMedications.join('、');
      }
      // 如果处理后为空字符串，设置为空字符串以便WXML显示默认值
      if (!processedMedications) {
        processedMedications = '';
      }

      
      let processedAllergies = parsedInfo.allergies || [];
      if (Array.isArray(processedAllergies)) {
        processedAllergies = processedAllergies.join('、');
      }
      
      let processedMainDiagnosis = parsedInfo.mainDiagnosis || [];
      if (Array.isArray(processedMainDiagnosis)) {
        processedMainDiagnosis = processedMainDiagnosis.join('、');
      }
      
      let processedSurgeries = parsedInfo.surgeries || [];
      if (Array.isArray(processedSurgeries)) {
        processedSurgeries = processedSurgeries.join('、');
      }
      
      const medicalInfoData = {
        ...parsedInfo,
        allergies: processedAllergies,
        medications: processedMedications,
        mainDiagnosis: processedMainDiagnosis,
        surgeries: processedSurgeries,
        emergencyContact: parsedInfo.contact || {
          name: '',
          relation: '',
          phone: ''
        }
      };
      
      this.setData({
        medicalInfo: medicalInfoData,
        displayBloodType: this.formatBloodTypeDisplay(medicalInfoData)
      });
      
        // 进行医疗信息安全检测
        this.performSecurityCheck(medicalInfoData, parsedInfo);
      } catch (error) {
        console.error('解析紧急医疗信息失败:', error);
        wx.removeStorageSync('emergencyInfo'); // 清除损坏的数据
        wx.showToast({
          title: '医疗信息格式错误，已重置',
          icon: 'none'
        });
        setTimeout(() => {
          this.navigateBack();
        }, 1500);
        return;
      }
    } else {
      wx.showToast({
        title: '未找到紧急医疗信息',
        icon: 'none'
      });
      setTimeout(() => {
        this.navigateBack();
      }, 1500);
    }

    // 恢复保存的照片
    const savedPhoto = wx.getStorageSync('emergencyCardPhoto');
    if (savedPhoto && savedPhoto.photoPath) {
      this.setData({
        photoPath: savedPhoto.photoPath,
        hasPhoto: savedPhoto.hasPhoto
      });
    }
    // 被动监听隐私授权回调（2.32.3+）
    if (wx.onNeedPrivacyAuthorization) {
      wx.onNeedPrivacyAuthorization((resolve) => {
        this.setData({ resolvePrivacyAuthorization: resolve });
      });
    }
  },

  onReady() {
    // 确保canvas已渲染，即使是隐藏的，也需要初始化
    wx.nextTick(() => {
      this.drawMedicalCard();
    });
  },

  // 执行医疗信息安全检测
  performSecurityCheck(medicalInfoData, originalInfo) {
    checkMedicalInfoSecurity(
      medicalInfoData,
      (result) => {
        // 安全检测通过，小程序码生成功能已隐藏
        console.log('医疗信息安全检测通过:', result.message);
        // this.generateMiniProgramCode(originalInfo); // 已隐藏小程序码生成功能
      },
      (result) => {
        // 安全检测失败，显示风险提示
        console.warn('医疗信息安全检测失败:', result);
        
        let riskMessage = '医疗信息中检测到安全风险：\n';
        if (result.riskFields && result.riskFields.length > 0) {
          result.riskFields.forEach(risk => {
            riskMessage += `• ${risk.field}: 内容存在安全风险\n`;
          });
        } else {
          riskMessage += result.message;
        }
        
        wx.showModal({
          title: '内容安全提示',
          content: riskMessage + '\n请检查并修改相关内容后重新生成医疗卡。',
          showCancel: true,
          cancelText: '返回修改',
          confirmText: '仍要生成',
          success: (res) => {
            if (res.confirm) {
              // 用户选择仍要生成，但小程序码生成功能已隐藏
              console.log('用户选择忽略安全风险，但小程序码生成功能已隐藏');
              // this.generateMiniProgramCode(originalInfo); // 已隐藏小程序码生成功能
            } else {
              // 用户选择返回修改
              console.log('用户选择返回修改医疗信息');
              this.navigateBack();
            }
          }
        });
      }
    );
  },

  // 生成小程序码
   generateMiniProgramCode(info, retryCount = 0) {
     const maxRetries = 3;
     
     wx.showLoading({
       title: retryCount > 0 ? `重试中(${retryCount}/${maxRetries})` : '生成小程序码中',
     });
     
     const authUtils = require('../../utils/auth.js');
     
     // 调用云函数生成小程序码，直接使用医疗信息ID
     authUtils.safeCallFunction('generateMiniProgramCode', {
       medicalInfoId: info && info._id ? info._id : null,
       page: 'pages/medical-card/scan-result',
       width: 430
     })
     .then(res => {
       wx.hideLoading();
       if (res.result.success) {
         this.setData({
           miniProgramCodeUrl: res.result.miniProgramCodeUrl
         });
       } else {
         wx.showToast({
           title: res.result.error || '生成小程序码失败',
           icon: 'none'
         });
       }
     })
    .catch(err => {
      wx.hideLoading();
      console.error('调用云函数失败:', err);
      
      let errorMsg = '生成小程序码失败';
      let shouldRetry = false;
      
      // 判断错误类型
      if (err.message) {
        if (err.message.includes('Failed to fetch') || err.message.includes('网络')) {
          errorMsg = '网络连接失败';
          shouldRetry = true;
        } else if (err.message.includes('登录')) {
          errorMsg = '用户登录失败，请重试';
          shouldRetry = true;
        }
      }
      
      // 如果是网络错误且未达到最大重试次数，则自动重试
      if (shouldRetry && retryCount < maxRetries) {
        setTimeout(() => {
          this.generateMiniProgramCode(info, retryCount + 1);
        }, 2000); // 2秒后重试
        return;
      }
      
      // 显示错误信息和重试按钮
      wx.showModal({
        title: '生成失败',
        content: `${errorMsg}，请检查网络连接后重试`,
        showCancel: true,
        cancelText: '取消',
        confirmText: '重试',
        success: (res) => {
          if (res.confirm) {
            this.generateMiniProgramCode(info, 0); // 手动重试，重置重试计数
          }
        }
      });
    });
  },
  


  // 绘制完整医疗卡
  drawMedicalCard(callback) {
    const ctx = wx.createCanvasContext('medicalCardCanvas');
    const canvasWidth = this.data.canvasWidth;
    const canvasHeight = this.data.canvasHeight;

    // Start drawing
    this.drawMedicalBackground(ctx, canvasWidth, canvasHeight);
    this.drawLeftColumn(ctx, canvasWidth, canvasHeight);

    // The old API for drawRightColumn doesn't need to be async
    this.drawRightColumn(ctx, null, canvasWidth, canvasHeight);

    ctx.draw(false, () => {
      console.log('Canvas 绘制完成');
      if (callback) {
        callback();
      }
    });
  },

  // 绘制简洁现代医疗背景 
  drawMedicalBackground(ctx, canvasWidth, canvasHeight) {
    // 1. 绘制白色底色
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    
    // 2. 绘制左侧红色条带
    const redStripeWidth = 12;
    ctx.fillStyle = '#dc3545';
    ctx.fillRect(0, 0, redStripeWidth, canvasHeight);
    
    // 3. 绘制顶部浅灰色条带
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(redStripeWidth, 0, canvasWidth - redStripeWidth, 40);
    
    // 4. 绘制底部浅灰色区域
    ctx.fillStyle = '#f1f3f4';
    ctx.fillRect(redStripeWidth, canvasHeight - 60, canvasWidth - redStripeWidth, 60);
    
    // 5. 绘制装饰性几何图形
    this.drawGeometricPattern(ctx, canvasWidth, canvasHeight);
    
    // 6. 绘制医疗图标
    this.drawMedicalIcons(ctx, canvasWidth, canvasHeight);
    
    // 7. 绘制边框
    ctx.strokeStyle = '#e9ecef';
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, canvasWidth, canvasHeight);
  },

  // 绘制装饰性几何图形 
  drawGeometricPattern(ctx, canvasWidth, canvasHeight) {
    // 绘制右上角装饰圆形
    ctx.fillStyle = 'rgba(220, 53, 69, 0.05)';
    ctx.beginPath();
    ctx.arc(canvasWidth - 50, 50, 30, 0, 2 * Math.PI);
    ctx.fill();
    
    // 绘制左下角装饰三角形
    ctx.fillStyle = 'rgba(108, 117, 125, 0.03)';
    ctx.beginPath();
    ctx.moveTo(20, canvasHeight - 20);
    ctx.lineTo(60, canvasHeight - 20);
    ctx.lineTo(40, canvasHeight - 60);
    ctx.closePath();
    ctx.fill();
    
    // 绘制中间装饰线条
    ctx.strokeStyle = 'rgba(233, 236, 239, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(canvasWidth * 0.3, canvasHeight * 0.3);
    ctx.lineTo(canvasWidth * 0.7, canvasHeight * 0.3);
    ctx.stroke();
  },

  // 绘制医疗图标
  drawMedicalIcons(ctx, canvasWidth, canvasHeight) {
    // 绘制右上角小医疗十字
    ctx.fillStyle = 'rgba(220, 53, 69, 0.2)';
    const crossSize = 8;
    const crossX = canvasWidth - 30;
    const crossY = 25;
    
    // 十字横线
    ctx.fillRect(crossX - crossSize/2, crossY - 1, crossSize, 2);
    // 十字竖线
    ctx.fillRect(crossX - 1, crossY - crossSize/2, 2, crossSize);
    
    // 绘制底部小心形图标
    ctx.fillStyle = 'rgba(220, 53, 69, 0.15)';
    const heartX = canvasWidth - 40;
    const heartY = canvasHeight - 30;
    
    ctx.beginPath();
    ctx.arc(heartX - 3, heartY - 2, 3, 0, 2 * Math.PI);
    ctx.arc(heartX + 3, heartY - 2, 3, 0, 2 * Math.PI);
    ctx.fill();
    
    ctx.beginPath();
    ctx.moveTo(heartX - 6, heartY);
    ctx.lineTo(heartX, heartY + 6);
    ctx.lineTo(heartX + 6, heartY);
    ctx.closePath();
    ctx.fill();
  },



  // 绘制左侧信息列（300 DPI版本）
  drawLeftColumn(ctx) {
    const { medicalInfo, textLayout } = this.data;
    const { scale, basicInfo, medicalInfo: medicalConfig, emergencyContact } = textLayout;
    
ctx.fillStyle = '#333333';
    ctx.font = '33px sans-serif';
    ctx.textAlign = 'left';
    
    // === 基本信息区域（姓名、性别） ===
    let y = basicInfo.startY * scale;
    const basicLeftMargin = basicInfo.leftMargin * scale;
    const basicLabelWidth = basicInfo.labelWidth * scale;
    const basicValueX = basicLeftMargin + basicLabelWidth + basicInfo.valueOffset * scale;
    const basicRightColumnX = basicInfo.rightColumnX * scale;
    const basicRightValueX = basicRightColumnX + basicInfo.rightValueOffset * scale;
    
    // 第一行：姓名和血型
    ctx.fillStyle = '#666666';
    ctx.fillText('姓名：', basicLeftMargin, y);
    ctx.fillStyle = '#333333';
    ctx.fillText(medicalInfo.name || '张三', basicValueX, y);
    
    ctx.fillStyle = '#666666';
    ctx.fillText('血型：', basicRightColumnX, y);
    ctx.fillStyle = '#333333';
    ctx.fillText(this.formatBloodTypeDisplay(medicalInfo), basicRightValueX, y);
    
    y += basicInfo.lineHeight * scale;
    
    // 第二行：性别和年龄
    ctx.fillStyle = '#666666';
    ctx.fillText('性别：', basicLeftMargin, y);
    ctx.fillStyle = '#333333';
    ctx.fillText(medicalInfo.gender || '男', basicValueX, y);
    
    ctx.fillStyle = '#666666';
    ctx.fillText('年龄：', basicRightColumnX, y);
    ctx.fillStyle = '#333333';
    ctx.fillText(medicalInfo.age || '30岁', basicRightValueX, y);
    
    // === 医疗信息区域（过敏史、重要用药、主要诊断、手术史） ===
    y = medicalConfig.startY * scale;
    const medicalLeftMargin = medicalConfig.leftMargin * scale;
    const medicalLabelWidth = medicalConfig.labelWidth * scale;
    const medicalValueX = medicalLeftMargin + medicalLabelWidth + medicalConfig.valueOffset * scale;
    
    // 计算医疗信息区域的最大文本宽度（考虑右侧照片区域的边界）
    const medicalMaxWidth = (this.data.canvasWidth * 0.6) - medicalValueX;
    
    // 过敏史
    ctx.fillStyle = '#666666';
    ctx.fillText('过敏史：', medicalLeftMargin, y);
    ctx.fillStyle = '#333333';
    const allergiesLines = this.wrapText(ctx, medicalInfo.allergies || 'xxx', medicalMaxWidth);
    for (let i = 0; i < allergiesLines.length; i++) {
      ctx.fillText(allergiesLines[i], medicalValueX, y + i * medicalConfig.allergies.lineHeight * scale);
    }
    y += allergiesLines.length * medicalConfig.allergies.lineHeight * scale + medicalConfig.allergies.bottomMargin * scale;
    
    // 重要用药
    ctx.fillStyle = '#666666';
    ctx.fillText('重要用药：', medicalLeftMargin, y);
    ctx.fillStyle = '#333333';
    const medicationsLines = this.wrapText(ctx, medicalInfo.medications || 'xxx', medicalMaxWidth);
    for (let i = 0; i < medicationsLines.length; i++) {
      ctx.fillText(medicationsLines[i], medicalValueX, y + i * medicalConfig.medications.lineHeight * scale);
    }
    y += medicationsLines.length * medicalConfig.medications.lineHeight * scale + medicalConfig.medications.bottomMargin * scale;
    
    // 主要诊断
    ctx.fillStyle = '#666666';
    ctx.fillText('主要诊断：', medicalLeftMargin, y);
    ctx.fillStyle = '#333333';
    const diagnosisLines = this.wrapText(ctx, medicalInfo.mainDiagnosis || 'xxx', medicalMaxWidth);
    for (let i = 0; i < diagnosisLines.length; i++) {
      ctx.fillText(diagnosisLines[i], medicalValueX, y + i * medicalConfig.mainDiagnosis.lineHeight * scale);
    }
    y += diagnosisLines.length * medicalConfig.mainDiagnosis.lineHeight * scale + medicalConfig.mainDiagnosis.bottomMargin * scale;
    
    // 手术史
    ctx.fillStyle = '#666666';
    ctx.fillText('手术史：', medicalLeftMargin, y);
    ctx.fillStyle = '#333333';
    const surgeriesLines = this.wrapText(ctx, medicalInfo.surgeries || 'xxx', medicalMaxWidth);
    for (let i = 0; i < surgeriesLines.length; i++) {
      ctx.fillText(surgeriesLines[i], medicalValueX, y + i * medicalConfig.surgeries.lineHeight * scale);
    }
    y += surgeriesLines.length * medicalConfig.surgeries.lineHeight * scale + medicalConfig.surgeries.bottomMargin * scale;
    
    // === 紧急联系人区域 ===
    y = emergencyContact.startY * scale;
    const contactLeftMargin = emergencyContact.leftMargin * scale;
    const contactLabelWidth = emergencyContact.labelWidth * scale;
    const contactValueX = contactLeftMargin + contactLabelWidth + emergencyContact.valueOffset * scale;
    
    // 计算紧急联系人区域的最大文本宽度
    const contactMaxWidth = (this.data.canvasWidth * 0.6) - contactValueX;
    
    const contact = medicalInfo.emergencyContact || {};
    ctx.fillStyle = '#666666';
    ctx.fillText('紧急联系人：', contactLeftMargin, y);
    ctx.fillStyle = '#333333';
    const contactInfo = `${contact.name || 'xxx'} (${contact.relation || 'xxx'}) ${contact.phone || 'xxx'}`;
    // 紧急联系人只显示单行，不进行换行处理
    ctx.fillText(contactInfo, contactValueX, y);
  },

  // 绘制右侧照片和二维码列（300 DPI版本）
  drawRightColumn(ctx, canvas, canvasWidth, canvasHeight) {
    const scale = 3.125; // 300 DPI / 96 DPI = 3.125
    const margin = 11 * scale; // 右边距
    const photoY = 11 * scale;   // 照片Y坐标
    const photoWidth = 96 * scale;  // 一寸照片宽度
    const photoHeight = 102.4 * scale; // 一寸照片高度 (320/3.125=102.4)

    // 右对齐：从Canvas右边缘减去元素宽度和边距
    const photoX = canvasWidth - photoWidth - margin;

    // 只有在有照片时才绘制照片区域
    if (this.data.hasPhoto && this.data.photoPath) {
      ctx.drawImage(this.data.photoPath, photoX, photoY, photoWidth, photoHeight);
    }
  },

  // 文本截断辅助函数
  truncateText(text, maxLength) {
    if (!text) return 'xxx';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  },





  // 文本换行处理
  wrapText(ctx, text, maxWidth) {
    const words = text.split('');
    const lines = [];
    let currentLine = '';
    
    for (let i = 0; i < words.length; i++) {
      const testLine = currentLine + words[i];
      const metrics = ctx.measureText(testLine);
      
      if (metrics.width > maxWidth && currentLine !== '') {
        lines.push(currentLine);
        currentLine = words[i];
      } else {
        currentLine = testLine;
      }
    }
    
    if (currentLine) {
      lines.push(currentLine);
    }
    
    return lines.length > 0 ? lines : [text];
  },
  

  
  // 保存图片到相册（旧版API）
  handleSaveToAlbum() {
    wx.showLoading({ title: '正在生成图片...', mask: true });
    this.drawMedicalCard(() => {
      setTimeout(() => {
        this.saveCanvasToAlbum();
      }, 500); // 增加延迟确保绘制完成
    });
  },

  saveCanvasToAlbum() {
    wx.canvasToTempFilePath({
      canvasId: 'medicalCardCanvas',
      success: (res) => {
        wx.saveImageToPhotosAlbum({
          filePath: res.tempFilePath,
          success: () => {
            wx.hideLoading();
            wx.showToast({ title: '已保存到相册', icon: 'success' });
          },
          fail: (saveErr) => {
            wx.hideLoading();
            if (saveErr.errMsg.includes('auth deny')) {
              wx.showModal({
                title: '授权失败',
                content: '您需要授权保存到相册才能使用该功能',
                showCancel: false,
                confirmText: '去授权',
                success: () => wx.openSetting(),
              });
            } else {
              wx.showToast({ title: '保存失败', icon: 'none' });
            }
          }
        });
      },
      fail: (err) => {
        wx.hideLoading();
        console.error('生成临时文件失败:', err);
        wx.showToast({ title: '生成图片失败', icon: 'none' });
      }
    }, this);
  },




  
  // 选择照片
  choosePhoto() {
    // 弹出隐私授权弹窗并记录待执行动作
    this.setData({ showPrivacy: true, pendingAction: 'choosePhoto' });

    // 获取隐私协议名称（2.32.3+）
    if (wx.getPrivacySetting) {
      wx.getPrivacySetting({
        success: (res) => {
          if (res && res.privacyContractName) {
            this.setData({ privacyContractName: res.privacyContractName });
          }
        }
      });
    }

    // 主动触发隐私接口以获取 resolve（如果支持）
    if (wx.requirePrivacyAuthorize) {
      try {
        wx.requirePrivacyAuthorize({});
      } catch (e) {
        // 兼容旧版本，无需处理
      }
    }
  },

  // 原选择照片流程（在用户同意后执行）
  choosePhotoProceed() {
    wx.showActionSheet({
      itemList: ['从相册选择', '拍照', '移除照片'],
      success: (res) => {
        if (res.tapIndex === 0) {
          // 从相册选择
          this.selectPhotoFromAlbum();
        } else if (res.tapIndex === 1) {
          // 拍照
          this.takePhoto();
        } else if (res.tapIndex === 2) {
          // 移除照片
          this.removePhoto();
        }
      }
    });
  },

  // 查看隐私协议
  handleOpenPrivacyContract() {
    if (wx.openPrivacyContract) {
      wx.openPrivacyContract({});
    } else {
      wx.showToast({ title: '当前版本不支持查看隐私协议', icon: 'none' });
    }
  },

  // 同意隐私授权
  handleAgreePrivacyAuthorization(e) {
    const { resolvePrivacyAuthorization, pendingAction } = this.data;

    // 通知平台用户已同意
    if (resolvePrivacyAuthorization) {
      try {
        resolvePrivacyAuthorization({ event: 'agree', buttonId: 'agree-btn' });
      } catch (err) {
        // 忽略通知失败
      }
    }

    // 关闭弹窗
    this.setData({ showPrivacy: false, pendingAction: '' });

    // 执行待处理动作
    if (pendingAction === 'choosePhoto') {
      this.choosePhotoProceed();
    }
  },

  // 拒绝隐私授权
  handleDisagreePrivacyAuthorization() {
    const { resolvePrivacyAuthorization } = this.data;

    if (resolvePrivacyAuthorization) {
      try {
        resolvePrivacyAuthorization({ event: 'disagree' });
      } catch (err) {
        // 忽略通知失败
      }
    }

    this.setData({ showPrivacy: false, pendingAction: '' });
    wx.showToast({ title: '已取消上传', icon: 'none' });
  },

  // 从相册选择照片
  selectPhotoFromAlbum() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album'],
      success: (res) => {
        console.log('chooseImage success:', res);
        const tempFilePath = res.tempFilePaths[0];
        console.log('Selected image path:', tempFilePath);
        
        // 验证文件路径
        if (tempFilePath) {
          this.handlePhotoSelected(tempFilePath);
        } else {
          console.error('No valid image path returned');
          wx.showToast({
            title: '获取图片路径失败',
            icon: 'none'
          });
        }
      },
      fail: (err) => {
        console.error('选择照片失败:', err);
        wx.showToast({
          title: '选择照片失败',
          icon: 'none'
        });
      }
    });
  },

  // 拍照
  takePhoto() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['camera'],
      success: (res) => {
        console.log('takePhoto success:', res);
        const tempFilePath = res.tempFilePaths[0];
        console.log('Camera image path:', tempFilePath);
        
        // 验证文件路径
        if (tempFilePath) {
          this.handlePhotoSelected(tempFilePath);
        } else {
          console.error('No valid camera image path returned');
          wx.showToast({
            title: '获取拍照路径失败',
            icon: 'none'
          });
        }
      },
      fail: (err) => {
        console.error('拍照失败:', err);
        wx.showToast({
          title: '拍照失败',
          icon: 'none'
        });
      }
    });
  },

  // 处理选择的照片
  handlePhotoSelected(tempFilePath) {
    console.log('handlePhotoSelected called with:', tempFilePath);
    wx.showLoading({
      title: '加载照片中...'
    });

    // 先进行图片安全检测
    this.performImageSecurityCheck(tempFilePath);
  },

  // 执行图片安全检测
  performImageSecurityCheck(imagePath) {
    // 首先上传图片到云存储获取URL
    const cloudPath = `temp-images/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`;
    
    wx.cloud.uploadFile({
      cloudPath: cloudPath,
      filePath: imagePath,
      success: (uploadRes) => {
        console.log('图片上传成功:', uploadRes.fileID);
        
        // 进行媒体安全检测
        checkMediaSecurity(
          uploadRes.fileID,
          2, // 图片类型
          (result) => {
            // 安全检测通过，继续裁剪流程
            console.log('图片安全检测通过:', result.message);
            wx.hideLoading();
            this.showImageCropper(imagePath);
            
            // 清理临时云存储文件
            this.cleanupTempCloudFile(cloudPath);
          },
          (result) => {
            // 安全检测失败，显示风险提示
            console.warn('图片安全检测失败:', result);
            wx.hideLoading();
            
            wx.showModal({
              title: '图片安全提示',
              content: `图片内容存在安全风险：${result.message}\n\n请选择其他图片或确认继续使用。`,
              showCancel: true,
              cancelText: '重新选择',
              confirmText: '仍要使用',
              success: (res) => {
                if (res.confirm) {
                  // 用户选择仍要使用
                  console.log('用户选择忽略图片安全风险，继续使用');
                  this.showImageCropper(imagePath);
                } else {
                  // 用户选择重新选择
                  console.log('用户选择重新选择图片');
                  this.choosePhoto();
                }
                
                // 清理临时云存储文件
                this.cleanupTempCloudFile(cloudPath);
              }
            });
          }
        );
      },
      fail: (uploadErr) => {
        console.error('图片上传失败:', uploadErr);
        wx.hideLoading();
        
        // 上传失败，跳过安全检测直接进入裁剪
        wx.showToast({
          title: '安全检测跳过，直接使用',
          icon: 'none'
        });
        this.showImageCropper(imagePath);
      }
    });
  },

  // 显示图片裁剪器
  showImageCropper(imagePath) {
    wx.hideLoading();
    
    // 先显示裁剪模态框，然后延迟设置图片路径，以解决组件初始化时图片不显示的问题
    this.setData({
      showCropModal: true,
      originalImagePath: '' // 先设置为空
    }, () => {
      setTimeout(() => {
        this.setData({
          originalImagePath: imagePath
        });
        wx.showToast({
          title: '请调整照片并裁剪',
          icon: 'none',
          duration: 2000
        });
      }, 100); // 延迟100ms确保组件渲染完毕
    });
  },

  // 清理临时云存储文件
  cleanupTempCloudFile(cloudPath) {
    wx.cloud.deleteFile({
      fileList: [cloudPath],
      success: (res) => {
        console.log('临时云存储文件清理成功:', res);
      },
      fail: (err) => {
        console.warn('临时云存储文件清理失败:', err);
      }
    });
  },

  // 保存照片数据
  savePhotoData(photoPath) {
    // 压缩图片以确保质量和文件大小合理
    this.compressImage(photoPath, (compressedPath) => {
      // 保存照片到本地存储
      this.setData({
        photoPath: compressedPath,
        hasPhoto: true
      });

      // 保存到本地存储，以便下次打开时恢复
      wx.setStorageSync('emergencyCardPhoto', {
        photoPath: compressedPath,
        hasPhoto: true
      });

      wx.showToast({
        title: '照片设置成功',
        icon: 'success'
      });
    });
  },

  // 压缩图片
  compressImage(imagePath, callback) {
    const query = wx.createSelectorQuery().in(this);
    query.select('#medicalCardCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res[0] || !res[0].node) {
          console.error('无法获取到 canvas 节点 for compression');
          callback(imagePath); // Fallback to original image
          return;
        }
        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');

        wx.getImageInfo({
          src: imagePath,
          success: (imageInfo) => {
            const { width, height } = imageInfo;
            const { maxPhotoWidth, maxPhotoHeight } = this.data;

            if (width <= maxPhotoWidth && height <= maxPhotoHeight) {
              callback(imagePath);
              return;
            }

            const scaleX = maxPhotoWidth / width;
            const scaleY = maxPhotoHeight / height;
            const scale = Math.min(scaleX, scaleY);

            const targetWidth = Math.floor(width * scale);
            const targetHeight = Math.floor(height * scale);

            // Set canvas size for compression
            canvas.width = targetWidth;
            canvas.height = targetHeight;

            const image = canvas.createImage();
            image.onload = () => {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(image, 0, 0, targetWidth, targetHeight);

              wx.canvasToTempFilePath({
                canvas: canvas,
                width: targetWidth,
                height: targetHeight,
                quality: 0.8,
                success: (res) => {
                  callback(res.tempFilePath);
                },
                fail: (err) => {
                  console.error('图片压缩失败:', err);
                  callback(imagePath);
                }
              }, this);
            };
            image.onerror = () => {
                console.error('图片加载失败:', imagePath);
                callback(imagePath);
            };
            image.src = imagePath;
          },
          fail: (err) => {
            console.error('获取图片信息失败:', err);
            callback(imagePath);
          }
        });
      });
  },

  // 移除照片
  removePhoto() {
    this.setData({
      photoPath: '',
      hasPhoto: false
    });

    // 从本地存储中移除
    wx.removeStorageSync('emergencyCardPhoto');

    wx.showToast({
      title: '照片已移除',
      icon: 'success'
    });
  },
  
  // image-cropper组件事件处理方法
  // image-cropper组件加载完成事件
  onCropperLoad(e) {
    console.log('image-cropper组件加载完成');
  },
  
  // image-cropper图片加载完成事件
  onCropperImageLoad(e) {
    console.log('图片加载完成:', e.detail);
  },
  


  
  closeCropModal() {
    this.setData({
      showCropModal: false,
      originalImagePath: ''
    });
  },
  
  cancelCrop() {
    this.closeCropModal();
    wx.showToast({
      title: '已取消上传',
      icon: 'none'
    });
  },
  
  confirmCrop() {
    // 使用image-cropper组件的裁剪功能
    const imageCropper = this.selectComponent('#imageCropper');
    if (imageCropper) {
      imageCropper.getCroppedImage((res) => {
        if (res && res.url) {
          this.setData({
            croppedImageResult: res.url,
            showCropModal: false
          });
          this.savePhotoData(res.url);
        } else {
          wx.showToast({
            title: '裁剪失败',
            icon: 'none'
          });
        }
      });
    } else {
      wx.showToast({
        title: '组件未找到',
        icon: 'none'
      });
    }
  },

  // 返回上一页（安全返回）
  navigateBack() {
    try {
      const pages = getCurrentPages();
      if (pages && pages.length > 1) {
        this.safeBack ? this.safeBack() : wx.navigateBack();
      } else {
        wx.switchTab({ url: '/pages/index/index' });
      }
    } catch (e) {
      wx.switchTab({ url: '/pages/index/index' });
    }
  },
  
  // 更新文字位置配置
  updateTextLayout(newLayout) {
    const currentLayout = this.data.textLayout;
    const updatedLayout = {
      ...currentLayout,
      basicInfo: {
        ...currentLayout.basicInfo,
        ...(newLayout.basicInfo || {})
      },
      medicalInfo: {
        ...currentLayout.medicalInfo,
        ...(newLayout.medicalInfo || {})
      },
      emergencyContact: {
        ...currentLayout.emergencyContact,
        ...(newLayout.emergencyContact || {})
      }
    };
    
    // 如果有全局scale更新
    if (newLayout.scale !== undefined) {
      updatedLayout.scale = newLayout.scale;
    }
    
    this.setData({
      textLayout: updatedLayout
    });
    
    // 重新绘制医疗卡
    if (this.data.cardGenerated) {
      this.drawMedicalCard();
    }
  },

  // 重置文字位置为默认值
  resetTextLayout() {
    this.setData({
      textLayout: {
        scale: 3.125,
        basicInfo: {
          startY: 20,
          leftMargin: 10,
          labelWidth: 40,
          valueOffset: 5,
          rightColumnX: 120,
          rightValueOffset: 25,
          lineHeight: 20
        },
        medicalInfo: {
          startY: 60,
          leftMargin: 10,
          labelWidth: 40,
          valueOffset: 5,
          lineHeight: 20
        },
        emergencyContact: {
          startY: 140,
          leftMargin: 10,
          labelWidth: 40,
          valueOffset: 5,
          lineHeight: 20
        }
      }
    });
    // 重新绘制医疗卡
    if (this.data.cardGenerated) {
      this.drawMedicalCard();
    }
  },



  // 分享功能
  onShareAppMessage() {
    return {
      title: '我的紧急医疗卡',
      path: '/pages/medical-card/emergency-qrcode'
    };
  }
});