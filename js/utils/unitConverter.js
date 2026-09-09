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
