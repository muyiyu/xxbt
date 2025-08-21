// 血型数据同步测试脚本
const testBloodTypeSync = () => {
  console.log('=== 血型数据同步测试开始 ===');
  
  // 1. 检查本地存储的医疗信息
  const medicalInfo = wx.getStorageSync('medicalInfo');
  if (medicalInfo) {
    try {
      const parsedInfo = JSON.parse(medicalInfo);
      console.log('本地存储的医疗信息:', parsedInfo);
      
      // 检查血型字段
      const basicInfo = parsedInfo.basicInfo || {};
      console.log('ABO血型:', basicInfo.aboBloodType);
      console.log('Rh血型:', basicInfo.rhBloodType);
      console.log('旧格式血型:', basicInfo.bloodType);
      
      // 测试血型显示格式化
      const formatBloodTypeDisplay = (medicalInfo) => {
        if (!medicalInfo || !medicalInfo.basicInfo) {
          return '';
        }
        
        const basicInfo = medicalInfo.basicInfo;
        
        // 优先使用新格式的血型数据
        if (basicInfo.aboBloodType && basicInfo.rhBloodType) {
          const aboType = basicInfo.aboBloodType.replace(/型$/g, '').toUpperCase();
          const rhType = basicInfo.rhBloodType.replace(/Rh/g, '').toLowerCase();
          
          if (aboType === '未知' || rhType === '未知') {
            return '未知';
          }
          
          return `${aboType}型Rh${rhType}`;
        }
        
        // 兼容旧格式
        if (basicInfo.bloodType) {
          return formatBloodType(basicInfo.bloodType);
        }
        
        return '';
      };
      
      const formatBloodType = (bloodType) => {
        if (!bloodType || bloodType === '未知') {
          return '未知';
        }
        
        // 标准化血型格式
        let formattedType = bloodType.toString().trim();
        
        // 处理常见的血型格式
        const bloodTypeMap = {
          'A': 'A型',
          'B': 'B型', 
          'AB': 'AB型',
          'O': 'O型',
          'A型': 'A型',
          'B型': 'B型',
          'AB型': 'AB型', 
          'O型': 'O型'
        };
        
        // 提取ABO血型部分
        let aboType = '';
        for (const [key, value] of Object.entries(bloodTypeMap)) {
          if (formattedType.toUpperCase().includes(key.toUpperCase())) {
            aboType = value;
            break;
          }
        }
        
        // 检查Rh因子
        let rhType = '';
        if (formattedType.includes('+') || formattedType.toLowerCase().includes('阳')) {
          rhType = 'Rh阳';
        } else if (formattedType.includes('-') || formattedType.toLowerCase().includes('阴')) {
          rhType = 'Rh阴';
        }
        
        // 组合结果
        if (aboType && rhType) {
          return `${aboType}${rhType}`;
        } else if (aboType) {
          return aboType;
        }
        
        return formattedType;
      };
      
      const displayBloodType = formatBloodTypeDisplay(parsedInfo);
      console.log('格式化后的血型显示:', displayBloodType);
      
    } catch (error) {
      console.error('解析医疗信息失败:', error);
    }
  } else {
    console.log('本地存储中没有医疗信息');
  }
  
  console.log('=== 血型数据同步测试结束 ===');
};

// 导出测试函数
module.exports = {
  testBloodTypeSync
};