/**
 * unitConverter.js
 * 通用工程單位轉換工具庫
 * 支援電容 (pF/nF/µF/mF/F)、電阻 (Ω/kΩ/MΩ/GΩ) 及通用 SI 詞頭轉換
 */

const UnitConverter = {
  // 電容單位權重（相對於基準單位 Farad: F）
  capacitanceFactors: {
    'pF': 1e-12,
    'nF': 1e-9,
    'µF': 1e-6,
    'uF': 1e-6,
    'mF': 1e-3,
    'F': 1
  },

  // 電阻單位權重（相對於基準單位 Ohm: Ω）
  resistanceFactors: {
    'mΩ': 1e-3,
    'Ω': 1,
    'kΩ': 1e3,
    'MΩ': 1e6,
    'GΩ': 1e9
  },

  // 電感單位權重（相對於基準單位 Henry: H，色碼標準常以 µH 為底）
  inductanceFactors: {
    'nH': 1e-9,
    'µH': 1e-6,
    'uH': 1e-6,
    'mH': 1e-3,
    'H': 1
  },

  // EIA E24 標稱電阻基準係數 (±5% 標準精度常用系列)
  e24BaseValues: [
    1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0,
    3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1
  ],

  /**
   * 電容單位轉換
   * @param {number} value 數值
   * @param {string} fromUnit 原始單位 ('pF', 'nF', 'µF', 'mF', 'F')
   * @param {string} toUnit 目標單位
   * @returns {number} 轉換後數值
   */
  convertCapacitance(value, fromUnit, toUnit) {
    if (typeof value !== 'number' || isNaN(value)) return NaN;
    const factorFrom = this.capacitanceFactors[fromUnit];
    const factorTo = this.capacitanceFactors[toUnit];
    if (factorFrom === undefined || factorTo === undefined) {
      throw new Error(`不支援的電容單位: ${fromUnit} 或 ${toUnit}`);
    }
    // 先轉為基準單位 F，再轉為目標單位
    const inFarads = value * factorFrom;
    return inFarads / factorTo;
  },

  /**
   * 電阻單位轉換
   * @param {number} value 數值
   * @param {string} fromUnit 原始單位 ('Ω', 'kΩ', 'MΩ', 'GΩ')
   * @param {string} toUnit 目標單位
   * @returns {number} 轉換後數值
   */
  convertResistance(value, fromUnit, toUnit) {
    if (typeof value !== 'number' || isNaN(value)) return NaN;
    const factorFrom = this.resistanceFactors[fromUnit];
    const factorTo = this.resistanceFactors[toUnit];
    if (factorFrom === undefined || factorTo === undefined) {
      throw new Error(`不支援的電阻單位: ${fromUnit} 或 ${toUnit}`);
    }
    const inOhms = value * factorFrom;
    return inOhms / factorTo;
  },

  /**
   * 自動為電阻值挑選最適合閱讀的工程單位
   * 例如: 4700 Ω -> "4.7 kΩ", 1000000 Ω -> "1 MΩ", 0.5 Ω -> "0.5 Ω"
   * @param {number} ohms 歐姆值
   * @returns {{ value: number, unit: string, formatted: string }}
   */
  formatResistance(ohms) {
    if (typeof ohms !== 'number' || isNaN(ohms) || ohms < 0) {
      return { value: 0, unit: 'Ω', formatted: '0 Ω' };
    }
    if (ohms === 0) {
      return { value: 0, unit: 'Ω', formatted: '0 Ω' };
    }

    let unit = 'Ω';
    let val = ohms;

    if (ohms >= 1e9) {
      unit = 'GΩ';
      val = ohms / 1e9;
    } else if (ohms >= 1e6) {
      unit = 'MΩ';
      val = ohms / 1e6;
    } else if (ohms >= 1e3) {
      unit = 'kΩ';
      val = ohms / 1e3;
    } else if (ohms < 1 && ohms > 0) {
      // 保持歐姆或毫歐姆
      unit = 'Ω';
      val = ohms;
    }

    // 格式化消除浮點瑕疵，最多保留 3 位有效小數
    const formattedVal = this.cleanNumber(val, 3);
    return {
      value: formattedVal,
      unit: unit,
      formatted: `${formattedVal} ${unit}`
    };
  },

  /**
   * 計算並列出電容值在所有常見單位中的數值，並挑選推薦的最佳閱讀單位
   * @param {number} value 數值
   * @param {string} unit 傳入的單位 (預設為 'pF')
   * @returns {object} 包含 pF, nF, µF, mF, F 及推薦單位的資料物件
   */
  getCapacitanceBreakdown(value, unit = 'pF') {
    if (typeof value !== 'number' || isNaN(value) || value < 0) {
      return null;
    }

    // 先轉為 Farads
    const farads = value * (this.capacitanceFactors[unit] || 1e-12);

    const pF = farads / 1e-12;
    const nF = farads / 1e-9;
    const uF = farads / 1e-6;
    const mF = farads / 1e-3;
    const F = farads;

    // 推薦最適閱讀單位規則：介於 1 ~ 999 之間為佳
    let best = { val: pF, unit: 'pF' };
    if (farads >= 1) {
      best = { val: F, unit: 'F' };
    } else if (farads >= 1e-3) {
      best = { val: mF, unit: 'mF' };
    } else if (farads >= 1e-6) {
      best = { val: uF, unit: 'µF' };
    } else if (farads >= 1e-9) {
      best = { val: nF, unit: 'nF' };
    } else {
      best = { val: pF, unit: 'pF' };
    }

    return {
      pF: this.cleanNumber(pF, 4),
      nF: this.cleanNumber(nF, 4),
      uF: this.cleanNumber(uF, 6),
      mF: this.cleanNumber(mF, 6),
      F: this.cleanNumber(F, 9),
      farads: farads,
      bestUnit: best.unit,
      bestValue: this.cleanNumber(best.val, 4),
      bestFormatted: `${this.cleanNumber(best.val, 4)} ${best.unit}`,
      // 常用三單位並列字串（陶瓷電容最常比對 pF / nF / µF）
      comparisonText: `${this.cleanNumber(pF, 2)} pF = ${this.cleanNumber(nF, 3)} nF = ${this.cleanNumber(uF, 4)} µF`
    };
  },

  /**
   * 電感單位轉換
   * @param {number} value 數值
   * @param {string} fromUnit 原始單位 ('nH', 'µH', 'mH', 'H')
   * @param {string} toUnit 目標單位
   * @returns {number} 轉換後數值
   */
  convertInductance(value, fromUnit, toUnit) {
    if (typeof value !== 'number' || isNaN(value)) return NaN;
    const factorFrom = this.inductanceFactors[fromUnit];
    const factorTo = this.inductanceFactors[toUnit];
    if (factorFrom === undefined || factorTo === undefined) {
      throw new Error(`不支援的電感單位: ${fromUnit} 或 ${toUnit}`);
    }
    const inHenries = value * factorFrom;
    return inHenries / factorTo;
  },

  /**
   * 自動為電感值挑選最適閱讀單位 (傳入微亨 µH)
   * @param {number} microHenries 微亨 (µH) 數值
   * @returns {{ value: number, unit: string, formatted: string }}
   */
  formatInductance(microHenries) {
    if (typeof microHenries !== 'number' || isNaN(microHenries) || microHenries < 0) {
      return { value: 0, unit: 'µH', formatted: '0 µH' };
    }
    if (microHenries === 0) {
      return { value: 0, unit: 'µH', formatted: '0 µH' };
    }

    let unit = 'µH';
    let val = microHenries;

    if (microHenries >= 1e6) {
      unit = 'H';
      val = microHenries / 1e6;
    } else if (microHenries >= 1e3) {
      unit = 'mH';
      val = microHenries / 1e3;
    } else if (microHenries < 1 && microHenries > 0) {
      unit = 'nH';
      val = microHenries * 1e3;
    } else {
      unit = 'µH';
      val = microHenries;
    }

    const formattedVal = this.cleanNumber(val, 3);
    return {
      value: formattedVal,
      unit: unit,
      formatted: `${formattedVal} ${unit}`
    };
  },

  /**
   * 比對找出最接近之 EIA E24 系列標準電阻值 (5% 精度標稱值)
   * 包含絕對最接近值 (nearest) 與推薦向上取安全值 (higher, 適用於 LED 限流確保不超載)
   * @param {number} ohms 理想電阻歐姆值
   * @returns {{ nearest: number, nearestFormatted: string, higher: number, higherFormatted: string, diffPercent: number }}
   */
  getNearestE24(ohms) {
    if (typeof ohms !== 'number' || isNaN(ohms) || ohms <= 0) {
      return null;
    }

    // 計算數量級次方
    const exponent = Math.floor(Math.log10(ohms));
    const decade = Math.pow(10, exponent);
    const normalized = ohms / decade; // 落在 [1.0, 10.0)

    // 在 E24 基準中找出所有候選值 (包含前後數量級銜接)
    let bestNearest = this.e24BaseValues[0] * decade;
    let minDiff = Math.abs(bestNearest - ohms);
    let bestHigher = null;

    // 擴大搜索涵蓋跨階 (例如 9.1 到 10.0 / 1.0 到 0.91)
    const candidates = [];
    // 前一階
    candidates.push(9.1 * Math.pow(10, exponent - 1));
    // 當前階
    this.e24BaseValues.forEach(base => {
      candidates.push(base * decade);
    });
    // 下一階
    candidates.push(1.0 * Math.pow(10, exponent + 1));
    candidates.push(1.1 * Math.pow(10, exponent + 1));

    candidates.forEach(cand => {
      const diff = Math.abs(cand - ohms);
      if (diff < minDiff) {
        minDiff = diff;
        bestNearest = cand;
      }
      if (cand >= ohms) {
        if (bestHigher === null || cand < bestHigher) {
          bestHigher = cand;
        }
      }
    });

    if (bestHigher === null) {
      bestHigher = bestNearest;
    }

    const cleanedNearest = this.cleanNumber(bestNearest, 2);
    const cleanedHigher = this.cleanNumber(bestHigher, 2);
    const nearestObj = this.formatResistance(cleanedNearest);
    const higherObj = this.formatResistance(cleanedHigher);
    const diffPercent = this.cleanNumber(((cleanedNearest - ohms) / ohms) * 100, 1);

    return {
      nearest: cleanedNearest,
      nearestFormatted: nearestObj.formatted,
      higher: cleanedHigher,
      higherFormatted: higherObj.formatted,
      diffPercent: diffPercent
    };
  },

  /**
   * 修整浮點數精度，去除如 0.000000000000001 的微小瑕疵
   */
  cleanNumber(num, maxDecimals = 4) {
    if (typeof num !== 'number' || isNaN(num)) return 0;
    // 使用 toPrecision / toFixed 處理
    const fixed = parseFloat(num.toFixed(maxDecimals));
    // 避免 -0 的情況
    return Object.is(fixed, -0) ? 0 : fixed;
  }
};

// 掛載至全域
window.UnitConverter = UnitConverter;
