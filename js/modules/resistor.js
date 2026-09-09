/**
 * resistor.js
 * 電阻色碼計算模組
 * 支援 4 環、5 環、6 環 色碼與數值雙向換算，包含即時動態 SVG 視覺化
 */

(function() {
  'use strict';

  const ResistorModule = {
    id: 'resistor',
    name: '電阻色碼計算機',
    subtitle: '4環 / 5環 / 6環 色碼與阻值雙向換算',
    category: '被動元件',
    icon: `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M2 12h3l2-4 3 8 3-8 3 8 3-8 2 4h3"></path>
      </svg>
    `,

    // 當前模式: 'colorToValue' (色碼轉數值) 或 'valueToColor' (數值轉色碼)
    currentMode: 'colorToValue',

    // 當前環數: 4, 5, 6
    bandCount: 4,

    // 各環當前選取之顏色 ID
    // 預設 4 環: 棕 (1), 黑 (0), 紅 (10^2 = x100) -> 1000 Ω = 1 kΩ, 金 (±5%)
    bandsState: {
      band1: 'brown',
      band2: 'black',
      band3: 'red',
      band4: 'gold',
      band5: 'brown',
      band6: 'brown'
    },

    // 容器參考
    container: null,

    /**
     * 模組掛載進入點
     */
    mount(container) {
      this.container = container;
      this.render();
      this.bindEvents();
      this.updateCalculation();
    },

    /**
     * 模組卸載清理
     */
    unmount() {
      this.container = null;
    },

    /**
     * 主渲染介面骨架
     */
    render() {
      if (!this.container) return;

      this.container.innerHTML = `
        <div class="calculator-card">
          <!-- 頂部模式切換分頁 -->
          <div class="tabs-header">
            <button type="button" class="tab-btn ${this.currentMode === 'colorToValue' ? 'active' : ''}" data-mode="colorToValue">
              <span class="tab-icon">🎨</span> 色碼 → 阻值計算
            </button>
            <button type="button" class="tab-btn ${this.currentMode === 'valueToColor' ? 'active' : ''}" data-mode="valueToColor">
              <span class="tab-icon">🔢</span> 阻值 → 色碼反推
            </button>
          </div>

          <!-- 電阻 SVG 即時視覺化展示區 -->
          <div class="resistor-preview-section">
            <div class="preview-header">
              <span class="preview-badge">SVG 即時視覺化</span>
              <span id="resistor-preview-tag" class="preview-tag">4 環電阻</span>
            </div>
            <div class="resistor-svg-wrapper" id="resistor-svg-container">
              <!-- SVG 繪圖由此動態注入 -->
            </div>
          </div>

          <!-- 色碼轉阻值模式 面板 -->
          <div id="panel-color-to-value" class="mode-panel ${this.currentMode === 'colorToValue' ? 'active' : ''}">
            <div class="control-row band-selector-row">
              <label class="control-label">選擇電阻環數：</label>
              <div class="radio-pill-group" id="band-count-selector">
                <label class="radio-pill">
                  <input type="radio" name="band-count" value="4" ${this.bandCount === 4 ? 'checked' : ''}>
                  <span>4 環 (標準)</span>
                </label>
                <label class="radio-pill">
                  <input type="radio" name="band-count" value="5" ${this.bandCount === 5 ? 'checked' : ''}>
                  <span>5 環 (精密 1%)</span>
                </label>
                <label class="radio-pill">
                  <input type="radio" name="band-count" value="6" ${this.bandCount === 6 ? 'checked' : ''}>
                  <span>6 環 (精密溫飄)</span>
                </label>
              </div>
            </div>

            <!-- 色環下拉選擇控制列 (動態產生) -->
            <div class="bands-dropdown-grid" id="bands-dropdown-container">
              <!-- 各環選擇器 -->
            </div>

            <!-- 計算結果資訊面板 -->
            <div class="result-dashboard" id="color-to-value-result">
              <div class="result-main-box">
                <div class="result-label">計算電阻值</div>
                <div class="result-primary-value" id="c2v-main-value">-- Ω</div>
                <div class="result-tolerance-badge" id="c2v-tolerance-badge">± --%</div>
              </div>

              <div class="result-details-grid">
                <div class="detail-item">
                  <span class="detail-name">精確歐姆值</span>
                  <span class="detail-val font-mono" id="c2v-raw-ohms">-- Ω</span>
                </div>
                <div class="detail-item">
                  <span class="detail-name">容許誤差範圍</span>
                  <span class="detail-val font-mono" id="c2v-range-value">-- ~ --</span>
                </div>
                <div class="detail-item" id="c2v-tempcoef-box" style="display: none;">
                  <span class="detail-name">溫度係數 (TCR)</span>
                  <span class="detail-val font-mono" id="c2v-tempcoef-value">-- ppm/°C</span>
                </div>
                <div class="detail-item">
                  <span class="detail-name">標示規範</span>
                  <span class="detail-val" id="c2v-standard-desc">IEC 60062 標準</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 阻值轉色碼反推模式 面板 -->
          <div id="panel-value-to-color" class="mode-panel ${this.currentMode === 'valueToColor' ? 'active' : ''}">
            <div class="control-row band-selector-row">
              <label class="control-label">目標電阻環數：</label>
              <div class="radio-pill-group" id="v2c-band-count-selector">
                <label class="radio-pill">
                  <input type="radio" name="v2c-band-count" value="4" ${this.bandCount === 4 ? 'checked' : ''}>
                  <span>4 環</span>
                </label>
                <label class="radio-pill">
                  <input type="radio" name="v2c-band-count" value="5" ${this.bandCount === 5 ? 'checked' : ''}>
                  <span>5 環</span>
                </label>
                <label class="radio-pill">
                  <input type="radio" name="v2c-band-count" value="6" ${this.bandCount === 6 ? 'checked' : ''}>
                  <span>6 環</span>
                </label>
              </div>
            </div>

            <div class="form-grid">
              <div class="form-field">
                <label for="v2c-input-value">電阻數值</label>
                <div class="input-with-select">
                  <input type="number" id="v2c-input-value" class="form-input" placeholder="例如: 4.7" step="any" min="0" value="4.7">
                  <select id="v2c-input-unit" class="form-select unit-select">
                    <option value="Ω">Ω</option>
                    <option value="kΩ" selected>kΩ</option>
                    <option value="MΩ">MΩ</option>
                    <option value="GΩ">GΩ</option>
                  </select>
                </div>
              </div>

              <div class="form-field">
                <label for="v2c-select-tolerance">容許誤差 (Tolerance)</label>
                <select id="v2c-select-tolerance" class="form-select">
                  <option value="5" selected>±5% (金 - 最常用 4 環)</option>
                  <option value="1">±1% (棕 - 最常用 5/6 環)</option>
                  <option value="2">±2% (紅)</option>
                  <option value="0.5">±0.5% (綠)</option>
                  <option value="0.25">±0.25% (藍)</option>
                  <option value="0.1">±0.1% (紫)</option>
                  <option value="0.05">±0.05% (灰)</option>
                  <option value="10">±10% (銀)</option>
                </select>
              </div>

              <div class="form-field" id="v2c-tempcoef-field" style="display: none;">
                <label for="v2c-select-tempcoef">溫度係數 (ppm/°C)</label>
                <select id="v2c-select-tempcoef" class="form-select">
                  <option value="100" selected>100 ppm/°C (棕)</option>
                  <option value="50">50 ppm/°C (紅)</option>
                  <option value="15">15 ppm/°C (橙)</option>
                  <option value="25">25 ppm/°C (黃)</option>
                  <option value="20">20 ppm/°C (綠)</option>
                  <option value="10">10 ppm/°C (藍)</option>
                  <option value="5">5 ppm/°C (紫)</option>
                  <option value="1">1 ppm/°C (灰)</option>
                  <option value="250">250 ppm/°C (黑)</option>
                </select>
              </div>
            </div>

            <!-- 常見常用阻值快速鍵 -->
            <div class="quick-presets">
              <span class="preset-label">快速帶入常見常用阻值：</span>
              <div class="preset-buttons">
                <button type="button" class="preset-btn" data-val="100" data-unit="Ω">100 Ω</button>
                <button type="button" class="preset-btn" data-val="220" data-unit="Ω">220 Ω</button>
                <button type="button" class="preset-btn" data-val="330" data-unit="Ω">330 Ω</button>
                <button type="button" class="preset-btn" data-val="1" data-unit="kΩ">1 kΩ</button>
                <button type="button" class="preset-btn" data-val="4.7" data-unit="kΩ">4.7 kΩ</button>
                <button type="button" class="preset-btn" data-val="10" data-unit="kΩ">10 kΩ</button>
                <button type="button" class="preset-btn" data-val="47" data-unit="kΩ">47 kΩ</button>
                <button type="button" class="preset-btn" data-val="100" data-unit="kΩ">100 kΩ</button>
                <button type="button" class="preset-btn" data-val="1" data-unit="MΩ">1 MΩ</button>
              </div>
            </div>

            <!-- 反推結果：色碼組合列表 -->
            <div class="v2c-result-box" id="v2c-result-box">
              <div class="v2c-result-header">
                <h4>匹配色環組合</h4>
                <span id="v2c-status-note" class="status-note">精確匹配</span>
              </div>
              <div class="bands-sequence-display" id="v2c-bands-sequence">
                <!-- 色環序列徽章 -->
              </div>
              <div class="v2c-explanation" id="v2c-explanation">
                <!-- 詳細換算拆解文字 -->
              </div>
            </div>
          </div>
        </div>
      `;

      // 渲染各環下拉選單
      this.renderBandDropdowns();
    },

    /**
     * 依照目前環數 (4/5/6) 動態生成色環選擇器
     */
    renderBandDropdowns() {
      const container = document.getElementById('bands-dropdown-container');
      if (!container) return;

      container.innerHTML = '';

      // 定義各環的角色彩與規範
      const bandConfigs = this.getBandDefinitions(this.bandCount);

      bandConfigs.forEach((config, idx) => {
        const bandKey = `band${idx + 1}`;
        const currentSelectedColorId = this.bandsState[bandKey] || config.defaultColor;

        const card = document.createElement('div');
        card.className = 'band-select-card';

        // 建立色塊與下拉清單
        const selectedColorObj = window.ResistorColorData.getColorById(currentSelectedColorId) || config.options[0];
        const isLight = selectedColorObj.textColor === '#000000';

        card.innerHTML = `
          <div class="band-card-header">
            <span class="band-badge">${config.label}</span>
            <span class="band-role-tip">${config.role}</span>
          </div>
          <div class="band-select-wrapper">
            <div class="color-indicator-swatch" id="swatch-${bandKey}" style="background-color: ${selectedColorObj.hex}; color: ${selectedColorObj.textColor}; border: 1px solid ${selectedColorObj.border || 'transparent'}">
              <span class="swatch-text">${selectedColorObj.name}</span>
            </div>
            <select class="band-select-input" id="select-${bandKey}" data-band-key="${bandKey}">
              ${config.options.map(c => `
                <option value="${c.id}" ${c.id === currentSelectedColorId ? 'selected' : ''}>
                  ${c.name} (${c.enName}) - ${config.getOptionText(c)}
                </option>
              `).join('')}
            </select>
          </div>
        `;

        container.appendChild(card);

        // 下拉選單變更事件
        const selectEl = card.querySelector(`#select-${bandKey}`);
        selectEl.addEventListener('change', (e) => {
          const newColorId = e.target.value;
          this.bandsState[bandKey] = newColorId;
          
          // 更新即時色塊樣式
          const newColorObj = window.ResistorColorData.getColorById(newColorId);
          const swatch = card.querySelector(`#swatch-${bandKey}`);
          if (swatch && newColorObj) {
            swatch.style.backgroundColor = newColorObj.hex;
            swatch.style.color = newColorObj.textColor;
            swatch.style.border = newColorObj.border ? `1px solid ${newColorObj.border}` : 'none';
            swatch.querySelector('.swatch-text').textContent = newColorObj.name;
          }

          // 重新計算阻值與繪製 SVG
          this.updateCalculation();
        });
      });
    },

    /**
     * 取得指定環數之每環角色與候選顏色
     */
    getBandDefinitions(count) {
      const allColors = window.ResistorColorData.colors;
      const digitColors = window.ResistorColorData.getDigitColors(true);
      const firstDigitColors = window.ResistorColorData.getDigitColors(false); // 通常第一環不為黑 (0)
      const multiplierColors = window.ResistorColorData.getMultiplierColors();
      const toleranceColors = window.ResistorColorData.getToleranceColors();
      const tempCoefColors = window.ResistorColorData.getTempCoefColors();

      if (count === 4) {
        return [
          {
            label: '第 1 環',
            role: '第 1 位有效數字',
            defaultColor: 'brown',
            options: firstDigitColors,
            getOptionText: c => `數值: ${c.digit}`
          },
          {
            label: '第 2 環',
            role: '第 2 位有效數字',
            defaultColor: 'black',
            options: digitColors,
            getOptionText: c => `數值: ${c.digit}`
          },
          {
            label: '第 3 環',
            role: '倍率乘數',
            defaultColor: 'red',
            options: multiplierColors,
            getOptionText: c => `× ${this.formatMultiplierText(c.multiplier)}`
          },
          {
            label: '第 4 環',
            role: '容許誤差',
            defaultColor: 'gold',
            options: toleranceColors,
            getOptionText: c => `±${c.tolerance}%`
          }
        ];
      } else if (count === 5) {
        return [
          {
            label: '第 1 環',
            role: '第 1 位有效數字',
            defaultColor: 'yellow',
            options: firstDigitColors,
            getOptionText: c => `數值: ${c.digit}`
          },
          {
            label: '第 2 環',
            role: '第 2 位有效數字',
            defaultColor: 'violet',
            options: digitColors,
            getOptionText: c => `數值: ${c.digit}`
          },
          {
            label: '第 3 環',
            role: '第 3 位有效數字',
            defaultColor: 'black',
            options: digitColors,
            getOptionText: c => `數值: ${c.digit}`
          },
          {
            label: '第 4 環',
            role: '倍率乘數',
            defaultColor: 'red',
            options: multiplierColors,
            getOptionText: c => `× ${this.formatMultiplierText(c.multiplier)}`
          },
          {
            label: '第 5 環',
            role: '容許誤差',
            defaultColor: 'brown',
            options: toleranceColors,
            getOptionText: c => `±${c.tolerance}%`
          }
        ];
      } else {
        // 6 環
        return [
          {
            label: '第 1 環',
            role: '第 1 位有效數字',
            defaultColor: 'brown',
            options: firstDigitColors,
            getOptionText: c => `數值: ${c.digit}`
          },
          {
            label: '第 2 環',
            role: '第 2 位有效數字',
            defaultColor: 'black',
            options: digitColors,
            getOptionText: c => `數值: ${c.digit}`
          },
          {
            label: '第 3 環',
            role: '第 3 位有效數字',
            defaultColor: 'black',
            options: digitColors,
            getOptionText: c => `數值: ${c.digit}`
          },
          {
            label: '第 4 環',
            role: '倍率乘數',
            defaultColor: 'orange',
            options: multiplierColors,
            getOptionText: c => `× ${this.formatMultiplierText(c.multiplier)}`
          },
          {
            label: '第 5 環',
            role: '容許誤差',
            defaultColor: 'brown',
            options: toleranceColors,
            getOptionText: c => `±${c.tolerance}%`
          },
          {
            label: '第 6 環',
            role: '溫度係數',
            defaultColor: 'red',
            options: tempCoefColors,
            getOptionText: c => `${c.tempCoef} ppm/°C`
          }
        ];
      }
    },

    /**
     * 格式化倍率顯示文字
     */
    formatMultiplierText(m) {
      if (m >= 1e9) return `${m / 1e9} G (10⁹)`;
      if (m >= 1e6) return `${m / 1e6} M (10⁶)`;
      if (m >= 1e3) return `${m / 1e3} k (10³)`;
      if (m === 100) return '100 (10²)';
      if (m === 10) return '10 (10¹)';
      if (m === 1) return '1 (10⁰)';
      if (m === 0.1) return '0.1 (10⁻¹)';
      if (m === 0.01) return '0.01 (10⁻²)';
      return m.toString();
    },

    /**
     * 事件監聽綁定
     */
    bindEvents() {
      // 模式切換按鈕 (色碼轉數值 / 數值轉色碼)
      const tabBtns = this.container.querySelectorAll('.tab-btn');
      tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const mode = btn.dataset.mode;
          if (mode === this.currentMode) return;
          this.currentMode = mode;
          
          tabBtns.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');

          const panelC2V = this.container.querySelector('#panel-color-to-value');
          const panelV2C = this.container.querySelector('#panel-value-to-color');
          if (mode === 'colorToValue') {
            panelC2V.classList.add('active');
            panelV2C.classList.remove('active');
          } else {
            panelC2V.classList.remove('active');
            panelV2C.classList.add('active');
          }

          this.updateCalculation();
        });
      });

      // 環數切換 Radio (色碼轉數值)
      const bandRadios = this.container.querySelectorAll('input[name="band-count"]');
      bandRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
          this.setBandCount(parseInt(e.target.value, 10));
        });
      });

      // 環數切換 Radio (數值轉色碼)
      const v2cBandRadios = this.container.querySelectorAll('input[name="v2c-band-count"]');
      v2cBandRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
          this.setBandCount(parseInt(e.target.value, 10));
        });
      });

      // 數值轉色碼：輸入數值
      const v2cInput = this.container.querySelector('#v2c-input-value');
      const v2cUnit = this.container.querySelector('#v2c-input-unit');
      const v2cTol = this.container.querySelector('#v2c-select-tolerance');
      const v2cTemp = this.container.querySelector('#v2c-select-tempcoef');

      [v2cInput, v2cUnit, v2cTol, v2cTemp].forEach(el => {
        if (!el) return;
        el.addEventListener('input', () => this.updateCalculation());
        el.addEventListener('change', () => this.updateCalculation());
      });

      // 快速阻值帶入按鈕
      const presetBtns = this.container.querySelectorAll('.preset-btn');
      presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const val = btn.dataset.val;
          const unit = btn.dataset.unit;
          if (v2cInput) v2cInput.value = val;
          if (v2cUnit) v2cUnit.value = unit;
          this.updateCalculation();
        });
      });
    },

    /**
     * 設定環數並重新建構選單
     */
    setBandCount(count) {
      this.bandCount = count;

      // 同步兩側 radio
      const r1 = this.container.querySelector(`input[name="band-count"][value="${count}"]`);
      if (r1) r1.checked = true;
      const r2 = this.container.querySelector(`input[name="v2c-band-count"][value="${count}"]`);
      if (r2) r2.checked = true;

      // 6 環專屬溫飄欄位顯示/隱藏
      const v2cTempField = this.container.querySelector('#v2c-tempcoef-field');
      if (v2cTempField) {
        v2cTempField.style.display = count === 6 ? 'block' : 'none';
      }

      // 重新渲染色碼選單
      this.renderBandDropdowns();
      this.updateCalculation();
    },

    /**
     * 核心計算與視覺化更新調度
     */
    updateCalculation() {
      // 更新上方預覽標籤
      const previewTag = this.container.querySelector('#resistor-preview-tag');
      if (previewTag) {
        previewTag.textContent = `${this.bandCount} 環電阻 (${this.currentMode === 'colorToValue' ? '色碼推算' : '數值反推'})`;
      }

      if (this.currentMode === 'colorToValue') {
        this.calculateColorToValue();
      } else {
        this.calculateValueToColor();
      }
    },

    /**
     * 模式一：色碼 → 數值計算
     */
    calculateColorToValue() {
      const b1 = window.ResistorColorData.getColorById(this.bandsState.band1);
      const b2 = window.ResistorColorData.getColorById(this.bandsState.band2);
      const b3 = window.ResistorColorData.getColorById(this.bandsState.band3);
      const b4 = window.ResistorColorData.getColorById(this.bandsState.band4);
      const b5 = window.ResistorColorData.getColorById(this.bandsState.band5);
      const b6 = window.ResistorColorData.getColorById(this.bandsState.band6);

      let resistanceOhms = 0;
      let tolerance = 5;
      let tempCoef = null;
      let activeColors = [];

      if (this.bandCount === 4) {
        // 4 環: d1, d2, multiplier, tolerance
        const d1 = (b1 && b1.digit !== null) ? b1.digit : 0;
        const d2 = (b2 && b2.digit !== null) ? b2.digit : 0;
        const mult = (b3 && b3.multiplier !== null) ? b3.multiplier : 1;
        tolerance = (b4 && b4.tolerance !== null) ? b4.tolerance : 5;

        const baseDigits = d1 * 10 + d2;
        resistanceOhms = baseDigits * mult;
        activeColors = [b1, b2, b3, b4];
      } else if (this.bandCount === 5) {
        // 5 環: d1, d2, d3, multiplier, tolerance
        const d1 = (b1 && b1.digit !== null) ? b1.digit : 0;
        const d2 = (b2 && b2.digit !== null) ? b2.digit : 0;
        const d3 = (b3 && b3.digit !== null) ? b3.digit : 0;
        const mult = (b4 && b4.multiplier !== null) ? b4.multiplier : 1;
        tolerance = (b5 && b5.tolerance !== null) ? b5.tolerance : 1;

        const baseDigits = d1 * 100 + d2 * 10 + d3;
        resistanceOhms = baseDigits * mult;
        activeColors = [b1, b2, b3, b4, b5];
      } else {
        // 6 環: d1, d2, d3, multiplier, tolerance, tempCoef
        const d1 = (b1 && b1.digit !== null) ? b1.digit : 0;
        const d2 = (b2 && b2.digit !== null) ? b2.digit : 0;
        const d3 = (b3 && b3.digit !== null) ? b3.digit : 0;
        const mult = (b4 && b4.multiplier !== null) ? b4.multiplier : 1;
        tolerance = (b5 && b5.tolerance !== null) ? b5.tolerance : 1;
        tempCoef = (b6 && b6.tempCoef !== null) ? b6.tempCoef : 100;

        const baseDigits = d1 * 100 + d2 * 10 + d3;
        resistanceOhms = baseDigits * mult;
        activeColors = [b1, b2, b3, b4, b5, b6];
      }

      // 自動單位格式化 (e.g. 4.7 kΩ)
      const formatted = window.UnitConverter.formatResistance(resistanceOhms);

      // 計算誤差範圍 (Min ~ Max)
      const minOhms = resistanceOhms * (1 - tolerance / 100);
      const maxOhms = resistanceOhms * (1 + tolerance / 100);
      const minFormatted = window.UnitConverter.formatResistance(minOhms).formatted;
      const maxFormatted = window.UnitConverter.formatResistance(maxOhms).formatted;

      // 更新 DOM 結果
      const mainValEl = this.container.querySelector('#c2v-main-value');
      const tolBadgeEl = this.container.querySelector('#c2v-tolerance-badge');
      const rawOhmsEl = this.container.querySelector('#c2v-raw-ohms');
      const rangeEl = this.container.querySelector('#c2v-range-value');
      const tempBoxEl = this.container.querySelector('#c2v-tempcoef-box');
      const tempValEl = this.container.querySelector('#c2v-tempcoef-value');

      if (mainValEl) mainValEl.textContent = formatted.formatted;
      if (tolBadgeEl) tolBadgeEl.textContent = `±${tolerance}%`;
      if (rawOhmsEl) rawOhmsEl.textContent = `${this.formatBigNumber(resistanceOhms)} Ω`;
      if (rangeEl) rangeEl.textContent = `${minFormatted} ~ ${maxFormatted}`;

      if (tempBoxEl && tempValEl) {
        if (this.bandCount === 6 && tempCoef !== null) {
          tempBoxEl.style.display = 'flex';
          tempValEl.textContent = `${tempCoef} ppm/°C`;
        } else {
          tempBoxEl.style.display = 'none';
        }
      }

      // 繪製 SVG 電阻示意圖
      this.renderResistorSvg(activeColors);
    },

    /**
     * 模式二：數值 → 色碼反推
     */
    calculateValueToColor() {
      const inputValEl = this.container.querySelector('#v2c-input-value');
      const inputUnitEl = this.container.querySelector('#v2c-input-unit');
      const tolSelectEl = this.container.querySelector('#v2c-select-tolerance');
      const tempSelectEl = this.container.querySelector('#v2c-select-tempcoef');

      const rawInput = parseFloat(inputValEl ? inputValEl.value : 0);
      const unit = inputUnitEl ? inputUnitEl.value : 'kΩ';
      const tolerance = parseFloat(tolSelectEl ? tolSelectEl.value : 5);
      const tempCoef = parseFloat(tempSelectEl ? tempSelectEl.value : 100);

      const statusNoteEl = this.container.querySelector('#v2c-status-note');
      const seqDisplayEl = this.container.querySelector('#v2c-bands-sequence');
      const explEl = this.container.querySelector('#v2c-explanation');

      if (isNaN(rawInput) || rawInput <= 0) {
        if (statusNoteEl) {
          statusNoteEl.textContent = '請輸入大於 0 的有效電阻數值';
          statusNoteEl.className = 'status-note error';
        }
        if (seqDisplayEl) seqDisplayEl.innerHTML = '<div class="hint-muted">待輸入有效數值...</div>';
        if (explEl) explEl.innerHTML = '';
        return;
      }

      // 轉換成基準單位 Ω (Ohms)
      const targetOhms = window.UnitConverter.convertResistance(rawInput, unit, 'Ω');

      // 根據目標環數反推有效位數
      // 4 環: 2 位有效數字
      // 5/6 環: 3 位有效數字
      const requiredDigits = this.bandCount === 4 ? 2 : 3;

      const solution = this.decomposeResistance(targetOhms, requiredDigits);

      if (!solution) {
        if (statusNoteEl) {
          statusNoteEl.textContent = '超出可標示之色碼範圍 (0.01 Ω ~ 999 GΩ)';
          statusNoteEl.className = 'status-note error';
        }
        return;
      }

      // 尋找對應的顏色
      const colorBands = [];
      let isExact = solution.isExact;

      // 1. 有效數字色環
      solution.digits.forEach(d => {
        const c = window.ResistorColorData.getColorByDigit(d);
        colorBands.push({
          role: '有效數字',
          value: d,
          color: c
        });
      });

      // 2. 倍率色環
      const multColor = window.ResistorColorData.getColorByMultiplier(solution.multiplier);
      if (!multColor) {
        if (statusNoteEl) {
          statusNoteEl.textContent = '無法匹配標準色碼倍率';
          statusNoteEl.className = 'status-note error';
        }
        return;
      }
      colorBands.push({
        role: '倍率乘數',
        value: `× ${this.formatMultiplierText(solution.multiplier)}`,
        color: multColor
      });

      // 3. 誤差色環
      const tolColor = window.ResistorColorData.getColorByTolerance(tolerance) || window.ResistorColorData.getColorById('gold');
      colorBands.push({
        role: '容許誤差',
        value: `±${tolerance}%`,
        color: tolColor
      });

      // 4. 若 6 環，加入溫度係數色環
      if (this.bandCount === 6) {
        const tempColor = window.ResistorColorData.getColorByTempCoef(tempCoef) || window.ResistorColorData.getColorById('brown');
        colorBands.push({
          role: '溫度係數',
          value: `${tempCoef} ppm/°C`,
          color: tempColor
        });
      }

      // 更新狀態標籤
      if (statusNoteEl) {
        statusNoteEl.textContent = isExact ? '精確匹配標準色碼' : '近似標準色碼 (已四捨五入至有效位數)';
        statusNoteEl.className = isExact ? 'status-note success' : 'status-note warning';
      }

      // 渲染反推的色環標籤清單
      if (seqDisplayEl) {
        seqDisplayEl.innerHTML = colorBands.map((b, i) => `
          <div class="band-badge-item">
            <span class="badge-idx">第 ${i + 1} 環</span>
            <span class="badge-color-dot" style="background-color: ${b.color.hex}; border: 1px solid ${b.color.border || 'transparent'}"></span>
            <span class="badge-name">${b.color.name}色</span>
            <span class="badge-val">${b.value}</span>
          </div>
        `).join('');
      }

      // 詳細算式文字
      if (explEl) {
        const digitsStr = solution.digits.join('');
        const actualOhms = parseInt(digitsStr, 10) * solution.multiplier;
        const actualFormatted = window.UnitConverter.formatResistance(actualOhms).formatted;

        explEl.innerHTML = `
          <div class="calc-breakdown">
            <strong>換算解析：</strong>
            ${digitsStr} × ${this.formatMultiplierText(solution.multiplier)} 
            ＝ <strong>${actualFormatted}</strong> (±${tolerance}%)
            ${this.bandCount === 6 ? `，溫度係數：${tempCoef} ppm/°C` : ''}
          </div>
        `;
      }

      // 繪製 SVG
      this.renderResistorSvg(colorBands.map(b => b.color));
    },

    /**
     * 阻值反向分解演算法：拆解為有效數字陣列與倍率
     * @param {number} ohms 目標歐姆數
     * @param {number} digitsCount 需要的有效位數 (2 或 3)
     */
    decomposeResistance(ohms, digitsCount) {
      if (ohms < 0.01 || ohms > 9.99e11) return null;

      // 計算以 10 為底之對數決定數量級
      let exponent = Math.floor(Math.log10(ohms));
      // 目標將有效數字縮放至 [10^(digitsCount-1), 10^digitsCount) 區間
      let multiplierExponent = exponent - (digitsCount - 1);

      // 電阻標準倍率範圍：-2 (銀 0.01) 到 9 (白 1G)
      if (multiplierExponent < -2) multiplierExponent = -2;
      if (multiplierExponent > 9) multiplierExponent = 9;

      let multiplier = Math.pow(10, multiplierExponent);
      let rawSignificant = ohms / multiplier;

      // 圓整至整數有效數字
      let roundedSignificant = Math.round(rawSignificant);

      // 若四捨五入後進位（例如 99.6 -> 100 在 2 位時）
      const maxLimit = Math.pow(10, digitsCount);
      if (roundedSignificant >= maxLimit && multiplierExponent < 9) {
        multiplierExponent += 1;
        multiplier = Math.pow(10, multiplierExponent);
        roundedSignificant = Math.round(ohms / multiplier);
      }

      const digitsStr = roundedSignificant.toString().padStart(digitsCount, '0');
      const digits = digitsStr.split('').map(Number);

      const isExact = Math.abs(roundedSignificant * multiplier - ohms) / ohms < 0.0001;

      return {
        digits: digits,
        multiplier: multiplier,
        isExact: isExact
      };
    },

    /**
     * 繪製動態電阻 SVG
     * 包含金屬引腳、漸層立體本體、以及依環數排列之精美色帶
     * @param {Array<Object>} colors 顏色物件陣列
     */
    renderResistorSvg(colors) {
      const container = this.container.querySelector('#resistor-svg-container');
      if (!container) return;

      const totalBands = colors.length;
      if (totalBands < 4) return;

      // 計算各色環在電阻本體上的 X 座標分佈
      // 電阻主體區域：X 從 150 到 450，寬度 300
      let bandPositions = [];

      if (totalBands === 4) {
        // 4 環：前兩環在左側，第 3 環稍隔開，第 4 環（誤差）在右端
        bandPositions = [190, 230, 270, 390];
      } else if (totalBands === 5) {
        // 5 環：前三環緊鄰，第 4 環倍率，第 5 環（誤差）在右端
        bandPositions = [185, 215, 245, 295, 395];
      } else if (totalBands === 6) {
        // 6 環：前三環緊鄰，第 4 環倍率，第 5 環誤差，第 6 環溫飄在最右端
        bandPositions = [180, 210, 240, 280, 370, 405];
      }

      // 動態生成色環 SVG 標籤
      const bandsSvg = colors.map((c, i) => {
        const x = bandPositions[i] || (180 + i * 40);
        const colorHex = c ? c.hex : '#999999';
        const isMetallic = (c && (c.id === 'gold' || c.id === 'silver'));
        
        // 色環寬度 14，若是金/銀或誤差環稍寬
        const width = (i === totalBands - 1 || isMetallic) ? 15 : 13;

        return `
          <g class="svg-band-group" data-band-index="${i + 1}">
            <!-- 色環陰影與反光濾鏡層 -->
            <rect x="${x}" y="36" width="${width}" height="68" rx="2" fill="${colorHex}" filter="url(#band-glow)" />
            <!-- 立體高光覆蓋 -->
            <rect x="${x}" y="36" width="${width}" height="68" rx="2" fill="url(#band-highlight)" opacity="0.45" />
            <!-- 色環名稱浮動文字（於下方微標示） -->
            <text x="${x + width / 2}" y="124" text-anchor="middle" font-size="11" font-weight="700" fill="#44403c">${c ? c.name : ''}</text>
            <text x="${x + width / 2}" y="138" text-anchor="middle" font-size="9" font-weight="600" fill="#78716c">${i + 1}</text>
          </g>
        `;
      }).join('');

      const svgHtml = `
        <svg viewBox="0 0 600 155" class="resistor-svg" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <!-- 金屬引腳漸層 -->
            <linearGradient id="lead-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#b0bec5" />
              <stop offset="30%" stop-color="#eceff1" />
              <stop offset="70%" stop-color="#90a4ae" />
              <stop offset="100%" stop-color="#607d8b" />
            </linearGradient>

            <!-- 電阻本體陶瓷塗層漸層 (經典碳膜電阻標準米黃/象牙色外殼) -->
            <linearGradient id="body-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#f7efe0" />
              <stop offset="18%" stop-color="#fffdf8" />
              <stop offset="45%" stop-color="#ebd9bd" />
              <stop offset="85%" stop-color="#d6c09b" />
              <stop offset="100%" stop-color="#c2a980" />
            </linearGradient>

            <!-- 色環立體圓柱反射漸層 -->
            <linearGradient id="band-highlight" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#000000" stop-opacity="0.5" />
              <stop offset="25%" stop-color="#ffffff" stop-opacity="0.6" />
              <stop offset="50%" stop-color="#ffffff" stop-opacity="0.1" />
              <stop offset="80%" stop-color="#000000" stop-opacity="0.3" />
              <stop offset="100%" stop-color="#000000" stop-opacity="0.7" />
            </linearGradient>

            <!-- 陰影濾鏡 -->
            <filter id="resistor-shadow" x="-5%" y="-10%" width="110%" height="130%">
              <feDropShadow dx="0" dy="5" stdDeviation="6" flood-color="#4a3728" flood-opacity="0.22"/>
            </filter>
            
            <filter id="band-glow">
              <feDropShadow dx="0" dy="0" stdDeviation="1" flood-color="#4a3728" flood-opacity="0.2"/>
            </filter>
          </defs>

          <!-- 背景微細標尺線 -->
          <line x1="30" y1="70" x2="570" y2="70" stroke="#bfb099" stroke-dasharray="3 3" stroke-width="1" opacity="0.65" />

          <!-- 左金屬引腳 -->
          <rect x="30" y="66" width="130" height="8" rx="2" fill="url(#lead-gradient)" filter="url(#resistor-shadow)" />
          
          <!-- 右金屬引腳 -->
          <rect x="440" y="66" width="130" height="8" rx="2" fill="url(#lead-gradient)" filter="url(#resistor-shadow)" />

          <!-- 電阻本體外框與陰影 (經典波浪凸起端頭) -->
          <g filter="url(#resistor-shadow)">
            <!-- 主體外形 -->
            <path d="
              M 150,70
              C 150,45 165,36 180,36
              L 420,36
              C 435,36 450,45 450,70
              C 450,95 435,104 420,104
              L 180,104
              C 165,104 150,95 150,70
              Z"
              fill="url(#body-gradient)"
            />
            
            <!-- 左凸起球冠 -->
            <rect x="150" y="32" width="22" height="76" rx="10" fill="url(#body-gradient)" />
            <!-- 右凸起球冠 -->
            <rect x="428" y="32" width="22" height="76" rx="10" fill="url(#body-gradient)" />
          </g>

          <!-- 色環清單 -->
          <g class="bands-container">
            ${bandsSvg}
          </g>
        </svg>
      `;

      container.innerHTML = svgHtml;
    },

    /**
     * 格式化大數字顯示千分位
     */
    formatBigNumber(num) {
      if (typeof num !== 'number') return '0';
      // 避免小數點長度過長
      const parts = num.toString().split('.');
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return parts.join('.');
    }
  };

  // 註冊到全域 App
  window.App.register(ResistorModule);
})();
