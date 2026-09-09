/**
 * inductor.js
 * 電感色碼計算模組
 * 支援 4 環色碼電感微亨 (µH) 與數值雙向換算，包含即時動態 SVG 模壓電感擬真視覺化
 */

(function() {
  'use strict';

  const InductorModule = {
    id: 'inductor',
    name: '電感色碼計算機',
    subtitle: '4環色碼電感微亨 (µH) 雙向換算',
    category: '被動元件',
    icon: `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M2 12h2"></path>
        <path d="M4 12a3 3 0 0 1 5 0"></path>
        <path d="M9 12a3 3 0 0 1 5 0"></path>
        <path d="M14 12a3 3 0 0 1 5 0"></path>
        <path d="M19 12h3"></path>
      </svg>
    `,

    // 當前模式: 'colorToValue' (色碼轉電感值) 或 'valueToColor' (電感值轉色碼)
    currentMode: 'colorToValue',

    // 預設 4 環電感狀態：黃 (4), 紫 (7), 黑 (x1) -> 47 µH, 銀 (±10%)
    bandsState: {
      band1: 'yellow',
      band2: 'violet',
      band3: 'black',
      band4: 'silver'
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
              <span class="tab-icon">🎨</span> 色碼 → 電感值計算
            </button>
            <button type="button" class="tab-btn ${this.currentMode === 'valueToColor' ? 'active' : ''}" data-mode="valueToColor">
              <span class="tab-icon">🔢</span> 電感值 → 色碼反推
            </button>
          </div>

          <!-- 電感 SVG 即時視覺化展示區 -->
          <div class="resistor-preview-section">
            <div class="preview-header">
              <span class="preview-badge">SVG 實體擬真</span>
              <span id="inductor-preview-tag" class="preview-tag">4 環模壓色碼電感 (Axial Molded Inductor)</span>
            </div>
            <div class="resistor-svg-wrapper" id="inductor-svg-container">
              <!-- SVG 軸向電感繪圖由此動態注入 -->
            </div>
          </div>

          <!-- 色碼轉電感值模式 面板 -->
          <div id="panel-color-to-value" class="mode-panel ${this.currentMode === 'colorToValue' ? 'active' : ''}">
            <div class="control-row">
              <span class="field-hint">標準 4 環色碼電感基準單位為微亨 (µH)，前兩環為有效數字，第 3 環為乘數，第 4 環為公差。</span>
            </div>

            <!-- 色環下拉選擇控制列 -->
            <div class="bands-dropdown-grid" id="inductor-bands-dropdown-container">
              <!-- 各環選擇器 -->
            </div>

            <!-- 計算結果資訊面板 -->
            <div class="result-dashboard" id="color-to-value-result">
              <div class="result-main-box">
                <div class="result-label">計算電感值</div>
                <div class="result-primary-value" id="c2v-main-inductance">-- µH</div>
                <div class="result-tolerance-badge" id="c2v-inductance-tol-badge">± --%</div>
              </div>

              <div class="result-details-grid">
                <div class="detail-item">
                  <span class="detail-name">基準微亨值 (µH)</span>
                  <span class="detail-val font-mono" id="c2v-raw-uh">-- µH</span>
                </div>
                <div class="detail-item">
                  <span class="detail-name">奈亨 (nH) / 毫亨 (mH)</span>
                  <span class="detail-val font-mono" id="c2v-alt-units">--</span>
                </div>
                <div class="detail-item">
                  <span class="detail-name">容許誤差範圍</span>
                  <span class="detail-val font-mono" id="c2v-range-inductance">-- ~ --</span>
                </div>
                <div class="detail-item">
                  <span class="detail-name">標示規範</span>
                  <span class="detail-val">EIA-RS-279 / MIL-C-15305</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 電感值轉色碼反推模式 面板 -->
          <div id="panel-value-to-color" class="mode-panel ${this.currentMode === 'valueToColor' ? 'active' : ''}">
            <div class="form-grid">
              <div class="form-field">
                <label for="v2c-ind-value">電感數值</label>
                <div class="input-with-select">
                  <input type="number" id="v2c-ind-value" class="form-input" placeholder="例如: 47" step="any" min="0" value="47">
                  <select id="v2c-ind-unit" class="form-select unit-select">
                    <option value="nH">nH</option>
                    <option value="µH" selected>µH</option>
                    <option value="mH">mH</option>
                    <option value="H">H</option>
                  </select>
                </div>
              </div>

              <div class="form-field">
                <label for="v2c-ind-tolerance">容許公差 (Tolerance)</label>
                <select id="v2c-ind-tolerance" class="form-select">
                  <option value="10" selected>±10% (銀 - 最常見 K 級)</option>
                  <option value="5">±5% (金 - 精密 J 級)</option>
                  <option value="20">±20% (黑 - 常規 M 級)</option>
                  <option value="1">±1% (棕 - 精密 F 級)</option>
                  <option value="2">±2% (紅 - 精密 G 級)</option>
                </select>
              </div>
            </div>

            <!-- 常見電感常用值快速鍵 -->
            <div class="quick-presets">
              <span class="preset-label">快速帶入常見標準電感值：</span>
              <div class="preset-buttons">
                <button type="button" class="preset-btn" data-v="1" data-u="µH">1 µH (100)</button>
                <button type="button" class="preset-btn" data-v="2.2" data-u="µH">2.2 µH</button>
                <button type="button" class="preset-btn" data-v="4.7" data-u="µH">4.7 µH</button>
                <button type="button" class="preset-btn" data-v="10" data-u="µH">10 µH (100)</button>
                <button type="button" class="preset-btn" data-v="22" data-u="µH">22 µH</button>
                <button type="button" class="preset-btn" data-v="47" data-u="µH">47 µH (470)</button>
                <button type="button" class="preset-btn" data-v="100" data-u="µH">100 µH (101)</button>
                <button type="button" class="preset-btn" data-v="1" data-u="mH">1 mH (102)</button>
                <button type="button" class="preset-btn" data-v="10" data-u="mH">10 mH (103)</button>
              </div>
            </div>

            <!-- 反推結果：色碼組合列表 -->
            <div class="v2c-result-box" id="v2c-ind-result-box">
              <div class="v2c-result-header">
                <h4>匹配色環組合 (4 環電感)</h4>
                <span id="v2c-ind-status-note" class="status-note success">計算完成</span>
              </div>
              <div class="bands-sequence-display" id="v2c-ind-bands-sequence">
                <!-- 色環序列徽章 -->
              </div>
              <div class="v2c-explanation" id="v2c-ind-explanation">
                <!-- 詳細換算拆解文字 -->
              </div>
            </div>
          </div>
        </div>
      `;

      this.renderBandDropdowns();
    },

    /**
     * 渲染 4 環電感選擇器
     */
    renderBandDropdowns() {
      const container = document.getElementById('inductor-bands-dropdown-container');
      if (!container) return;

      container.innerHTML = '';

      const bandConfigs = this.getBandDefinitions();

      bandConfigs.forEach((config, idx) => {
        const bandKey = `band${idx + 1}`;
        const currentSelectedColorId = this.bandsState[bandKey] || config.defaultColor;

        const card = document.createElement('div');
        card.className = 'band-select-card';

        const selectedColorObj = window.ResistorColorData.getColorById(currentSelectedColorId) || config.options[0];

        card.innerHTML = `
          <div class="band-card-header">
            <span class="band-badge">${config.label}</span>
            <span class="band-role-tip">${config.role}</span>
          </div>
          <div class="band-select-wrapper">
            <div class="color-indicator-swatch" id="ind-swatch-${bandKey}" style="background-color: ${selectedColorObj.hex}; color: ${selectedColorObj.textColor}; border: 1px solid ${selectedColorObj.border || 'transparent'}">
              <span class="swatch-text">${selectedColorObj.name}</span>
            </div>
            <select class="band-select-input" id="ind-select-${bandKey}" data-band-key="${bandKey}">
              ${config.options.map(c => `
                <option value="${c.id}" ${c.id === currentSelectedColorId ? 'selected' : ''}>
                  ${c.name} (${c.enName}) - ${config.getOptionText(c)}
                </option>
              `).join('')}
            </select>
          </div>
        `;

        container.appendChild(card);

        const selectEl = card.querySelector(`#ind-select-${bandKey}`);
        selectEl.addEventListener('change', (e) => {
          const newColorId = e.target.value;
          this.bandsState[bandKey] = newColorId;

          const newColorObj = window.ResistorColorData.getColorById(newColorId);
          const swatch = card.querySelector(`#ind-swatch-${bandKey}`);
          if (swatch && newColorObj) {
            swatch.style.backgroundColor = newColorObj.hex;
            swatch.style.color = newColorObj.textColor;
            swatch.style.border = newColorObj.border ? `1px solid ${newColorObj.border}` : 'none';
            swatch.querySelector('.swatch-text').textContent = newColorObj.name;
          }

          this.updateCalculation();
        });
      });
    },

    /**
     * 取得電感 4 環規格定義
     * 重複使用 colorCodeData.js 數值與倍率，誤差採用電感專用公差表
     */
    getBandDefinitions() {
      const firstDigitColors = window.ResistorColorData.getDigitColors(false); // 通常第一環不為黑 (0)
      const digitColors = window.ResistorColorData.getDigitColors(true);
      const multiplierColors = window.ResistorColorData.getMultiplierColors();
      const tolColors = window.ResistorColorData.getInductorToleranceColors();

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
          role: '倍率乘數 (µH)',
          defaultColor: 'black',
          options: multiplierColors,
          getOptionText: c => `× ${this.formatMultiplierText(c.multiplier)}`
        },
        {
          label: '第 4 環',
          role: '容許公差',
          defaultColor: 'silver',
          options: tolColors,
          getOptionText: c => c.desc || `±${c.tolerance}%`
        }
      ];
    },

    formatMultiplierText(m) {
      if (m >= 1e6) return `${m / 1e6} M`;
      if (m >= 1e3) return `${m / 1e3} k (1 mH)`;
      if (m === 100) return '100 (10²)';
      if (m === 10) return '10 (10¹)';
      if (m === 1) return '1 (10⁰ = 1 µH)';
      if (m === 0.1) return '0.1 (10⁻¹)';
      if (m === 0.01) return '0.01 (10⁻²)';
      return m.toString();
    },

    /**
     * 綁定使用者操作事件
     */
    bindEvents() {
      // 模式切換分頁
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

      // 反推輸入事件
      const v2cInput = this.container.querySelector('#v2c-ind-value');
      const v2cUnit = this.container.querySelector('#v2c-ind-unit');
      const v2cTol = this.container.querySelector('#v2c-ind-tolerance');

      [v2cInput, v2cUnit, v2cTol].forEach(el => {
        if (!el) return;
        el.addEventListener('input', () => this.updateCalculation());
        el.addEventListener('change', () => this.updateCalculation());
      });

      // 快速鍵
      const presetBtns = this.container.querySelectorAll('#panel-value-to-color .preset-btn');
      presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          if (v2cInput) v2cInput.value = btn.dataset.v;
          if (v2cUnit) v2cUnit.value = btn.dataset.u;
          this.updateCalculation();
        });
      });
    },

    /**
     * 核心計算與繪圖調度
     */
    updateCalculation() {
      if (this.currentMode === 'colorToValue') {
        this.calculateColorToValue();
      } else {
        this.calculateValueToColor();
      }
    },

    /**
     * 模式一：色碼 → 電感值
     */
    calculateColorToValue() {
      const b1 = window.ResistorColorData.getColorById(this.bandsState.band1);
      const b2 = window.ResistorColorData.getColorById(this.bandsState.band2);
      const b3 = window.ResistorColorData.getColorById(this.bandsState.band3);
      const b4 = window.ResistorColorData.getColorById(this.bandsState.band4);

      const d1 = (b1 && b1.digit !== null) ? b1.digit : 0;
      const d2 = (b2 && b2.digit !== null) ? b2.digit : 0;
      const mult = (b3 && b3.multiplier !== null) ? b3.multiplier : 1;

      // 電感容差判斷
      let tolerance = 10;
      const tolItem = window.ResistorColorData.inductorTolerances.find(t => t.colorId === this.bandsState.band4);
      if (tolItem) {
        tolerance = tolItem.tolerance;
      } else if (b4 && b4.tolerance !== null) {
        tolerance = b4.tolerance;
      }

      // 電感標準基準單位為微亨 (µH)
      const baseDigits = d1 * 10 + d2;
      const inductanceMicroHenries = baseDigits * mult;

      // 自動單位顯示
      const formatted = window.UnitConverter.formatInductance(inductanceMicroHenries);

      // 轉換成 nH 與 mH 作為輔助對照
      const inNano = window.UnitConverter.cleanNumber(inductanceMicroHenries * 1000, 2);
      const inMilli = window.UnitConverter.cleanNumber(inductanceMicroHenries / 1000, 4);

      // 容差範圍 (Min ~ Max)
      const minVal = inductanceMicroHenries * (1 - tolerance / 100);
      const maxVal = inductanceMicroHenries * (1 + tolerance / 100);
      const minFmt = window.UnitConverter.formatInductance(minVal).formatted;
      const maxFmt = window.UnitConverter.formatInductance(maxVal).formatted;

      // 更新 DOM
      const mainValEl = this.container.querySelector('#c2v-main-inductance');
      const tolBadgeEl = this.container.querySelector('#c2v-inductance-tol-badge');
      const rawUhEl = this.container.querySelector('#c2v-raw-uh');
      const altUnitsEl = this.container.querySelector('#c2v-alt-units');
      const rangeEl = this.container.querySelector('#c2v-range-inductance');

      if (mainValEl) mainValEl.textContent = formatted.formatted;
      if (tolBadgeEl) tolBadgeEl.textContent = `±${tolerance}% (${tolItem ? tolItem.letter : 'K'})`;
      if (rawUhEl) rawUhEl.textContent = `${inductanceMicroHenries.toLocaleString()} µH`;
      if (altUnitsEl) altUnitsEl.textContent = `${inNano} nH ＝ ${inMilli} mH`;
      if (rangeEl) rangeEl.textContent = `${minFmt} ~ ${maxFmt}`;

      // 呼叫共用 SVG 色環繪圖函式 (指定元件型態為 'inductor')
      this.renderInductorSvg([b1, b2, b3, b4]);
    },

    /**
     * 模式二：電感值 → 色碼反推
     */
    calculateValueToColor() {
      const inputValEl = this.container.querySelector('#v2c-ind-value');
      const inputUnitEl = this.container.querySelector('#v2c-ind-unit');
      const tolSelectEl = this.container.querySelector('#v2c-ind-tolerance');

      const rawInput = parseFloat(inputValEl ? inputValEl.value : 0);
      const unit = inputUnitEl ? inputUnitEl.value : 'µH';
      const tolerance = parseFloat(tolSelectEl ? tolSelectEl.value : 10);

      const statusNoteEl = this.container.querySelector('#v2c-ind-status-note');
      const seqDisplayEl = this.container.querySelector('#v2c-ind-bands-sequence');
      const explEl = this.container.querySelector('#v2c-ind-explanation');

      if (isNaN(rawInput) || rawInput <= 0) {
        if (statusNoteEl) {
          statusNoteEl.textContent = '請輸入大於 0 的有效電感數值';
          statusNoteEl.className = 'status-note error';
        }
        if (seqDisplayEl) seqDisplayEl.innerHTML = '<div class="hint-muted">待輸入有效電感數值...</div>';
        if (explEl) explEl.innerHTML = '';
        return;
      }

      // 轉換為電感標準基準單位 µH
      const targetUh = window.UnitConverter.convertInductance(rawInput, unit, 'µH');

      // 4 環色碼電感分解為 2 位有效數字 + 倍率
      const solution = this.decomposeInductance(targetUh);

      if (!solution) {
        if (statusNoteEl) {
          statusNoteEl.textContent = '超出可標示之色碼範圍 (0.01 µH ~ 99,000 µH)';
          statusNoteEl.className = 'status-note error';
        }
        return;
      }

      // 尋找顏色
      const c1 = window.ResistorColorData.getColorByDigit(solution.digits[0]);
      const c2 = window.ResistorColorData.getColorByDigit(solution.digits[1]);
      const c3 = window.ResistorColorData.getColorByMultiplier(solution.multiplier);
      const c4 = window.ResistorColorData.getColorByInductorTolerance(tolerance);

      if (!c1 || !c2 || !c3 || !c4) {
        if (statusNoteEl) {
          statusNoteEl.textContent = '無法匹配標準色碼';
          statusNoteEl.className = 'status-note error';
        }
        return;
      }

      const colorBands = [
        { role: '第 1 位有效數字', value: solution.digits[0], color: c1 },
        { role: '第 2 位有效數字', value: solution.digits[1], color: c2 },
        { role: '倍率乘數 (µH)', value: `× ${this.formatMultiplierText(solution.multiplier)}`, color: c3 },
        { role: '容許公差', value: `±${tolerance}%`, color: c4 }
      ];

      // 更新狀態標記
      if (statusNoteEl) {
        statusNoteEl.textContent = solution.isExact ? '精確匹配標準色碼' : '近似標準色碼 (已四捨五入至 2 位有效數字)';
        statusNoteEl.className = solution.isExact ? 'status-note success' : 'status-note warning';
      }

      // 渲染徽章序列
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

      // 拆解算式
      if (explEl) {
        const digitsStr = solution.digits.join('');
        const actualUh = parseInt(digitsStr, 10) * solution.multiplier;
        const actualFmt = window.UnitConverter.formatInductance(actualUh).formatted;

        explEl.innerHTML = `
          <div class="calc-breakdown">
            <strong>反推解析：</strong>
            輸入數值換算為基準單位：<strong>${rawInput} ${unit} ＝ ${targetUh} µH</strong><br>
            拆解為有效數字 <strong>${digitsStr}</strong> × 倍率 <strong>${this.formatMultiplierText(solution.multiplier)}</strong>
            ＝ <strong>${actualFmt}</strong> (±${tolerance}%)
          </div>
        `;
      }

      // 呼叫共用 SVG
      this.renderInductorSvg([c1, c2, c3, c4]);
    },

    /**
     * 電感值分解演算法 (基準單位 µH)
     */
    decomposeInductance(uh) {
      if (uh < 0.01 || uh > 990000) return null;

      let exponent = Math.floor(Math.log10(uh));
      let multiplierExponent = exponent - 1; // 保留 2 位有效位

      if (multiplierExponent < -2) multiplierExponent = -2;
      if (multiplierExponent > 5) multiplierExponent = 5;

      let multiplier = Math.pow(10, multiplierExponent);
      let rawSignificant = uh / multiplier;
      let roundedSignificant = Math.round(rawSignificant);

      if (roundedSignificant >= 100 && multiplierExponent < 5) {
        multiplierExponent += 1;
        multiplier = Math.pow(10, multiplierExponent);
        roundedSignificant = Math.round(uh / multiplier);
      }

      const digitsStr = roundedSignificant.toString().padStart(2, '0');
      const digits = digitsStr.split('').map(Number);
      const isExact = Math.abs(roundedSignificant * multiplier - uh) / uh < 0.0001;

      return {
        digits: digits,
        multiplier: multiplier,
        isExact: isExact
      };
    },

    /**
     * 呼叫共用 SVG 繪圖核心
     */
    renderInductorSvg(colors) {
      const container = this.container.querySelector('#inductor-svg-container');
      if (!container) return;

      if (window.SvgDrawer) {
        window.SvgDrawer.drawComponentSvg({
          container: container,
          colors: colors,
          totalBands: 4,
          type: 'inductor'
        });
      }
    }
  };

  // 註冊到全域 App
  window.App.register(InductorModule);
})();
