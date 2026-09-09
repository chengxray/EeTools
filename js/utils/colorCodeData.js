/**
 * colorCodeData.js
 * 標準電阻色碼對照表 (遵循 IEC 60062 國際標準規範)
 * 獨立資料層，便於未來維護或供其他模組（如電感色碼）共用
 */

const ResistorColorData = {
  // 色碼標準定義清單
  colors: [
    {
      id: 'black',
      name: '黑',
      enName: 'Black',
      digit: 0,
      multiplier: 1, // 10^0
      tolerance: null,
      tempCoef: 250, // ppm/°C
      hex: '#1a1a1a',
      textColor: '#ffffff',
      border: '#333333'
    },
    {
      id: 'brown',
      name: '棕',
      enName: 'Brown',
      digit: 1,
      multiplier: 10, // 10^1
      tolerance: 1, // ±1%
      tempCoef: 100,
      hex: '#795548',
      textColor: '#ffffff'
    },
    {
      id: 'red',
      name: '紅',
      enName: 'Red',
      digit: 2,
      multiplier: 100, // 10^2
      tolerance: 2, // ±2%
      tempCoef: 50,
      hex: '#e53935',
      textColor: '#ffffff'
    },
    {
      id: 'orange',
      name: '橙',
      enName: 'Orange',
      digit: 3,
      multiplier: 1000, // 10^3
      tolerance: 0.05, // ±0.05%
      tempCoef: 15,
      hex: '#fb8c00',
      textColor: '#000000'
    },
    {
      id: 'yellow',
      name: '黃',
      enName: 'Yellow',
      digit: 4,
      multiplier: 10000, // 10^4
      tolerance: 0.02, // ±0.02%
      tempCoef: 25,
      hex: '#fdd835',
      textColor: '#000000'
    },
    {
      id: 'green',
      name: '綠',
      enName: 'Green',
      digit: 5,
      multiplier: 100000, // 10^5
      tolerance: 0.5, // ±0.5%
      tempCoef: 20,
      hex: '#43a047',
      textColor: '#ffffff'
    },
    {
      id: 'blue',
      name: '藍',
      enName: 'Blue',
      digit: 6,
      multiplier: 1000000, // 10^6
      tolerance: 0.25, // ±0.25%
      tempCoef: 10,
      hex: '#1e88e5',
      textColor: '#ffffff'
    },
    {
      id: 'violet',
      name: '紫',
      enName: 'Violet',
      digit: 7,
      multiplier: 10000000, // 10^7
      tolerance: 0.1, // ±0.1%
      tempCoef: 5,
      hex: '#8e24aa',
      textColor: '#ffffff'
    },
    {
      id: 'gray',
      name: '灰',
      enName: 'Gray',
      digit: 8,
      multiplier: 100000000, // 10^8
      tolerance: 0.05, // ±0.05%
      tempCoef: 1,
      hex: '#757575',
      textColor: '#ffffff'
    },
    {
      id: 'white',
      name: '白',
      enName: 'White',
      digit: 9,
      multiplier: 1000000000, // 10^9
      tolerance: null,
      tempCoef: null,
      hex: '#f5f5f5',
      textColor: '#000000',
      border: '#cccccc'
    },
    {
      id: 'gold',
      name: '金',
      enName: 'Gold',
      digit: null,
      multiplier: 0.1, // 10^-1
      tolerance: 5, // ±5%
      tempCoef: null,
      hex: '#d4af37',
      textColor: '#000000'
    },
    {
      id: 'silver',
      name: '銀',
      enName: 'Silver',
      digit: null,
      multiplier: 0.01, // 10^-2
      tolerance: 10, // ±10%
      tempCoef: null,
      hex: '#c0c0c0',
      textColor: '#000000'
    }
  ],

  // 輔助函式：取得指定色碼物件
  getColorById(id) {
    return this.colors.find(c => c.id === id) || null;
  },

  // 取得可用於「有效數字」的顏色（0~9）
  getDigitColors(allowZero = true) {
    return this.colors.filter(c => c.digit !== null && (allowZero || c.digit > 0));
  },

  // 取得可用於「倍率」的顏色
  getMultiplierColors() {
    return this.colors.filter(c => c.multiplier !== null);
  },

  // 取得可用於「誤差值」的顏色
  getToleranceColors() {
    return this.colors.filter(c => c.tolerance !== null);
  },

  // 取得可用於「溫度係數」的顏色
  getTempCoefColors() {
    return this.colors.filter(c => c.tempCoef !== null);
  },

  // 依有效數字反查顏色物件
  getColorByDigit(digit) {
    return this.colors.find(c => c.digit === digit) || null;
  },

  // 依倍率反查最接近的顏色物件
  getColorByMultiplier(multiplier) {
    return this.colors.find(c => c.multiplier !== null && Math.abs(c.multiplier - multiplier) < 0.00001) || null;
  },

  // 依誤差百分比反查顏色物件
  getColorByTolerance(tol) {
    return this.colors.find(c => c.tolerance !== null && Math.abs(c.tolerance - tol) < 0.001) || null;
  },

  // 依溫度係數反查顏色物件
  getColorByTempCoef(ppm) {
    return this.colors.find(c => c.tempCoef === ppm) || null;
  },

  // 電感專用公差對照表 (遵循 EIA-RS-279 / MIL-C-15305 色碼電感標準)
  // 黑: ±20% (M), 棕: ±1% (F), 紅: ±2% (G), 金: ±5% (J), 銀: ±10% (K)
  inductorTolerances: [
    { colorId: 'gold', tolerance: 5, letter: 'J', name: '金', desc: '±5% (J)' },
    { colorId: 'silver', tolerance: 10, letter: 'K', name: '銀', desc: '±10% (K - 最常用)' },
    { colorId: 'black', tolerance: 20, letter: 'M', name: '黑', desc: '±20% (M)' },
    { colorId: 'brown', tolerance: 1, letter: 'F', name: '棕', desc: '±1% (F - 精密)' },
    { colorId: 'red', tolerance: 2, letter: 'G', name: '紅', desc: '±2% (G)' }
  ],

  // 取得可用於電感誤差的顏色清單
  getInductorToleranceColors() {
    return this.inductorTolerances.map(item => {
      const colorObj = this.getColorById(item.colorId);
      return {
        ...colorObj,
        tolerance: item.tolerance,
        letter: item.letter,
        desc: item.desc
      };
    });
  },

  // 依電感公差反查顏色物件
  getColorByInductorTolerance(tol) {
    const item = this.inductorTolerances.find(t => Math.abs(t.tolerance - tol) < 0.01);
    return item ? this.getColorById(item.colorId) : this.getColorById('silver');
  }
};

// 掛載至全域
window.ResistorColorData = ResistorColorData;
