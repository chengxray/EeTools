/**
 * capacitor.js
 * 陶瓷電容計算模組
 * 支援 3 碼 EIA 標示代碼（含誤差字母）與各常用電容單位 (pF/nF/µF/mF/F) 雙向換算
 * 包含動態 SVG 圓盤陶瓷電容即時印字視覺化
 */

(function() {
  'use strict';

  const CapacitorModule = {
    id: 'capacitor',
    name: '陶瓷電容計算機',
    subtitle: '3碼標示代碼 (EIA) 與容值雙向換算',
    category: '被動元件',
    icon: `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M2 12h8"></path>
        <path d="M14 12h8"></path>
        <path d="M10 5v14"></path>
        <path d="M14 5v14"></path>
      </svg>
    `,

    // 當前模式: 'codeToValue' (代碼轉容值) 或 'valueToCode' (容值轉代碼)
    currentMode: 'codeToValue',

    // 常見電容誤差代碼表 (EIA Standard Tolerance Codes)
    toleranceCodes: {
      'B': { code: 'B', desc: '±0.1 pF', percent: 0.1, isAbsolute: true },
      'C': { code: 'C', desc: '±0.25 pF', percent: 0.25, isAbsolute: true },
      'D': { code: 'D', desc: '±0.5 pF', percent: 0.5, isAbsolute: true },
      'F': { code: 'F', desc: '±1%', percent: 1 },
      'G': { code: 'G', desc: '±2%', percent: 2 },
      'J': { code: 'J', desc: '±5% (精密金屬膜/高精度陶瓷)', percent: 5 },
      'K': { code: 'K', desc: '±10% (標準陶瓷電容最常見)', percent: 10 },
      'M': { code: 'M', desc: '±20% (常見大容差陶瓷)', percent: 20 },
      'Z': { code: 'Z', desc: '+80% / -20% (高介電質濾波電容)', percent: 80 }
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
     * 渲染介面主框架
     */
    render() {
      if (!this.container) return;

      this.container.innerHTML = `
        <div class="calculator-card">
          <!-- 頂部模式切換分頁 -->
          <div class="tabs-header">
            <button type="button" class="tab-btn ${this.currentMode === 'codeToValue' ? 'active' : ''}" data-mode="codeToValue">
              <span class="tab-icon">🏷️</span> 代碼 → 電容值計算
            </button>
            <button type="button" class="tab-btn ${this.currentMode === 'valueToCode' ? 'active' : ''}" data-mode="valueToCode">
              <span class="tab-icon">⚙️</span> 電容值 → 標記代碼反推
            </button>
          </div>

          <!-- 陶瓷電容 SVG 即時視覺化展示區 -->
          <div class="resistor-preview-section capacitor-preview-section">
            <div class="preview-header">
              <span class="preview-badge">SVG 實體擬真</span>
              <span id="capacitor-preview-tag" class="preview-tag">陶瓷圓盤電容 (Disc Capacitor)</span>
            </div>
            <div class="capacitor-svg-wrapper" id="capacitor-svg-container">
              <!-- SVG 陶瓷電容繪圖由此動態注入 -->
            </div>
          </div>

          <!-- 代碼轉容值模式 面板 -->
          <div id="panel-code-to-value" class="mode-panel ${this.currentMode === 'codeToValue' ? 'active' : ''}">
            <div class="form-grid">
              <div class="form-field full-width">
                <label for="c2v-code-input">
                  輸入電容表面印刷代碼
                  <span class="field-hint">（支援 3 碼如 104、223，或帶誤差字母如 104K、471J、4R7）</span>
                </label>
                <div class="input-with-action">
                  <input type="text" id="c2v-code-input" class="form-input font-mono uppercase-input" 
                    placeholder="例如: 104K, 223, 471J" value="104K" maxlength="6" autocomplete="off">
                  <button type="button" class="action-clear-btn" id="c2v-btn-clear" title="清空輸入">✕</button>
                </div>
                <div id="c2v-input-error" class="input-inline-error" style="display: none;"></div>
              </div>
            </div>

            <!-- 常見代碼快速點選標籤 -->
            <div class="quick-presets">
              <span class="preset-label">常見熱門電容代碼快捷：</span>
              <div class="preset-buttons" id="c2v-presets">
                <button type="button" class="preset-btn" data-code="101">101 (100 pF)</button>
                <button type="button" class="preset-btn" data-code="102">102 (1 nF)</button>
                <button type="button" class="preset-btn" data-code="103">103 (10 nF)</button>
                <button type="button" class="preset-btn" data-code="104K">104K (0.1 µF)</button>
                <button type="button" class="preset-btn" data-code="223">223 (22 nF)</button>
                <button type="button" class="preset-btn" data-code="471J">471J (470 pF)</button>
                <button type="button" class="preset-btn" data-code="473">473 (47 nF)</button>
                <button type="button" class="preset-btn" data-code="224M">224M (0.22 µF)</button>
              </div>
            </div>

            <!-- 代碼轉容值 計算結果看板 -->
            <div class="result-dashboard" id="code-to-value-dashboard">
              <div class="result-main-box">
                <div class="result-label">推薦最佳閱讀容值</div>
                <div class="result-primary-value font-mono" id="c2v-best-value">--</div>
                <div class="result-tolerance-badge" id="c2v-tolerance-display">誤差: --</div>
              </div>

              <!-- 常用五大單位換算比對表 -->
              <div class="unit-breakdown-section">
                <div class="breakdown-title">常用單位精準對照換算表</div>
                <div class="units-table-grid">
                  <div class="unit-card" data-unit="pF" id="ucard-pF">
                    <span class="ucard-unit">皮法 (pF / 微微法)</span>
                    <span class="ucard-val font-mono" id="uval-pF">-- pF</span>
                    <span class="ucard-sub">10⁻¹² F</span>
                  </div>
                  <div class="unit-card" data-unit="nF" id="ucard-nF">
                    <span class="ucard-unit">奈法 (nF / 毫微法)</span>
                    <span class="ucard-val font-mono" id="uval-nF">-- nF</span>
                    <span class="ucard-sub">10⁻⁹ F</span>
                  </div>
                  <div class="unit-card" data-unit="µF" id="ucard-uF">
                    <span class="ucard-unit">微法 (µF / uF)</span>
                    <span class="ucard-val font-mono" id="uval-uF">-- µF</span>
                    <span class="ucard-sub">10⁻⁶ F</span>
                  </div>
                  <div class="unit-card" data-unit="mF" id="ucard-mF">
                    <span class="ucard-unit">毫法 (mF)</span>
                    <span class="ucard-val font-mono" id="uval-mF">-- mF</span>
                    <span class="ucard-sub">10⁻³ F</span>
                  </div>
                  <div class="unit-card" data-unit="F" id="ucard-F">
                    <span class="ucard-unit">法拉 (F / 基準)</span>
                    <span class="ucard-val font-mono" id="uval-F">-- F</span>
                    <span class="ucard-sub">1 F</span>
                  </div>
                </div>
              </div>

              <!-- 解析解說框 -->
              <div class="v2c-explanation" id="c2v-code-breakdown">
                <!-- 動態代碼分解說明 -->
              </div>
            </div>
          </div>

          <!-- 容值轉代碼模式 面板 -->
          <div id="panel-value-to-code" class="mode-panel ${this.currentMode === 'valueToCode' ? 'active' : ''}">
            <div class="form-grid">
              <div class="form-field">
                <label for="v2c-cap-input">目標電容量數值</label>
                <div class="input-with-select">
                  <input type="number" id="v2c-cap-input" class="form-input" placeholder="例如: 0.1" step="any" min="0" value="0.1">
                  <select id="v2c-cap-unit" class="form-select unit-select">
                    <option value="pF">pF (皮法)</option>
                    <option value="nF">nF (奈法)</option>
                    <option value="µF" selected>µF (微法)</option>
                    <option value="mF">mF (毫法)</option>
                    <option value="F">F (法拉)</option>
                  </select>
                </div>
              </div>

              <div class="form-field">
                <label for="v2c-cap-tolerance">容許誤差等級</label>
                <select id="v2c-cap-tolerance" class="form-select">
                  <option value="K" selected>K : ±10% (最常見標準品)</option>
                  <option value="J">J : ±5% (高精度)</option>
                  <option value="M">M : ±20% (常規容差)</option>
                  <option value="F">F : ±1% (超精密)</option>
                  <option value="Z">Z : +80% / -20% (旁路濾波)</option>
                  <option value="NONE">未指定誤差字母</option>
                </select>
              </div>
            </div>

            <!-- 常見數值快速點擊 -->
            <div class="quick-presets">
              <span class="preset-label">快速帶入常見標準容值：</span>
              <div class="preset-buttons">
                <button type="button" class="preset-btn" data-v="100" data-u="pF">100 pF</button>
                <button type="button" class="preset-btn" data-v="470" data-u="pF">470 pF</button>
                <button type="button" class="preset-btn" data-v="1" data-u="nF">1 nF</button>
                <button type="button" class="preset-btn" data-v="10" data-u="nF">10 nF</button>
                <button type="button" class="preset-btn" data-v="22" data-u="nF">22 nF</button>
                <button type="button" class="preset-btn" data-v="0.01" data-u="µF">0.01 µF</button>
                <button type="button" class="preset-btn" data-v="0.1" data-u="µF">0.1 µF (104)</button>
                <button type="button" class="preset-btn" data-v="1" data-u="µF">1 µF</button>
              </div>
            </div>

            <!-- 反推結果卡片 -->
            <div class="v2c-result-box" id="v2c-cap-result">
              <div class="v2c-result-header">
                <h4>陶瓷電容標示代碼反推結果</h4>
                <span id="v2c-cap-status" class="status-note success">計算完成</span>
              </div>
              
              <div class="cap-code-showcase">
                <div class="showcase-code-label">表面印刷代碼</div>
                <div class="showcase-code-stamp font-mono" id="v2c-target-code">104K</div>
              </div>

              <div class="v2c-explanation" id="v2c-cap-explanation">
                <!-- 拆解換算公式 -->
              </div>
            </div>
          </div>
        </div>
      `;
    },

    /**
     * 綁定使用者操作事件
     */
    bindEvents() {
      // 模式切換按鈕
      const tabBtns = this.container.querySelectorAll('.tab-btn');
      tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const mode = btn.dataset.mode;
          if (mode === this.currentMode) return;
          this.currentMode = mode;

          tabBtns.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');

          const panelC2V = this.container.querySelector('#panel-code-to-value');
          const panelV2C = this.container.querySelector('#panel-value-to-code');
          if (mode === 'codeToValue') {
            panelC2V.classList.add('active');
            panelV2C.classList.remove('active');
          } else {
            panelC2V.classList.remove('active');
            panelV2C.classList.add('active');
          }

          this.updateCalculation();
        });
      });

      // 代碼轉容值輸入框
      const codeInput = this.container.querySelector('#c2v-code-input');
      const clearBtn = this.container.querySelector('#c2v-btn-clear');

      if (codeInput) {
        codeInput.addEventListener('input', () => {
          this.updateCalculation();
        });
      }

      if (clearBtn && codeInput) {
        clearBtn.addEventListener('click', () => {
          codeInput.value = '';
          codeInput.focus();
          this.updateCalculation();
        });
      }

      // 代碼快捷按鈕
      const c2vPresets = this.container.querySelectorAll('#c2v-presets .preset-btn');
      c2vPresets.forEach(btn => {
        btn.addEventListener('click', () => {
          if (codeInput) {
            codeInput.value = btn.dataset.code;
            this.updateCalculation();
          }
        });
      });

      // 容值轉代碼輸入控制
      const v2cInput = this.container.querySelector('#v2c-cap-input');
      const v2cUnit = this.container.querySelector('#v2c-cap-unit');
      const v2cTol = this.container.querySelector('#v2c-cap-tolerance');

      [v2cInput, v2cUnit, v2cTol].forEach(el => {
        if (!el) return;
        el.addEventListener('input', () => this.updateCalculation());
        el.addEventListener('change', () => this.updateCalculation());
      });

      // 容值轉代碼快速鍵
      const v2cPresets = this.container.querySelectorAll('#panel-value-to-code .preset-btn');
      v2cPresets.forEach(btn => {
        btn.addEventListener('click', () => {
          if (v2cInput) v2cInput.value = btn.dataset.v;
          if (v2cUnit) v2cUnit.value = btn.dataset.u;
          this.updateCalculation();
        });
      });
    },

    /**
     * 核心計算與視覺化調度
     */
    updateCalculation() {
      if (this.currentMode === 'codeToValue') {
        this.calculateCodeToValue();
      } else {
        this.calculateValueToCode();
      }
    },

    /**
     * 模式一：代碼 → 電容值計算
     */
    calculateCodeToValue() {
      const codeInput = this.container.querySelector('#c2v-code-input');
      const errorEl = this.container.querySelector('#c2v-input-error');
      const dashboard = this.container.querySelector('#code-to-value-dashboard');

      const rawText = (codeInput ? codeInput.value : '').trim().toUpperCase();

      if (!rawText) {
        this.showInputError('請輸入陶瓷電容代碼（例如 104 或 104K）');
        this.renderCapacitorSvg('');
        this.clearDashboard();
        return;
      }

      // 解析代碼
      const parsed = this.parseCapacitorCode(rawText);

      if (!parsed.valid) {
        this.showInputError(parsed.errorMsg || '代碼格式不正確');
        this.renderCapacitorSvg(rawText);
        this.clearDashboard();
        return;
      }

      // 清除錯誤提示
      if (errorEl) errorEl.style.display = 'none';

      // 進行全單位換算
      const breakdown = window.UnitConverter.getCapacitanceBreakdown(parsed.valueInPf, 'pF');
      if (!breakdown) {
        this.showInputError('計算數值溢位或無效');
        return;
      }

      // 更新主結果卡片
      const bestValEl = this.container.querySelector('#c2v-best-value');
      const tolDispEl = this.container.querySelector('#c2v-tolerance-display');

      if (bestValEl) {
        bestValEl.textContent = breakdown.bestFormatted;
      }

      if (tolDispEl) {
        if (parsed.toleranceInfo) {
          tolDispEl.textContent = `容許誤差: ${parsed.toleranceInfo.desc} (${parsed.toleranceInfo.code})`;
          tolDispEl.className = 'result-tolerance-badge active';
        } else {
          tolDispEl.textContent = '容許誤差: 未標記代碼字母';
          tolDispEl.className = 'result-tolerance-badge muted';
        }
      }

      // 更新各單位數值卡片
      this.updateUnitCard('pF', breakdown.pF, breakdown.bestUnit === 'pF');
      this.updateUnitCard('nF', breakdown.nF, breakdown.bestUnit === 'nF');
      this.updateUnitCard('µF', breakdown.uF, breakdown.bestUnit === 'µF');
      this.updateUnitCard('mF', breakdown.mF, breakdown.bestUnit === 'mF');
      this.updateUnitCard('F', breakdown.F, breakdown.bestUnit === 'F');

      // 更新解析說明
      const breakdownEl = this.container.querySelector('#c2v-code-breakdown');
      if (breakdownEl) {
        breakdownEl.innerHTML = `
          <div class="calc-breakdown">
            <strong>代碼拆解解析：</strong>
            ${parsed.explanation}
            <br>
            <strong>常用等值對照：</strong>
            <span class="font-mono text-cyan">${breakdown.comparisonText}</span>
          </div>
        `;
      }

      // 更新 SVG 陶瓷電容印字
      this.renderCapacitorSvg(rawText);
    },

    /**
     * 模式二：電容值 → 代碼反推
     */
    calculateValueToCode() {
      const inputValEl = this.container.querySelector('#v2c-cap-input');
      const inputUnitEl = this.container.querySelector('#v2c-cap-unit');
      const tolSelectEl = this.container.querySelector('#v2c-cap-tolerance');

      const rawVal = parseFloat(inputValEl ? inputValEl.value : 0);
      const unit = inputUnitEl ? inputUnitEl.value : 'µF';
      const tolLetter = tolSelectEl ? tolSelectEl.value : 'K';

      const targetCodeEl = this.container.querySelector('#v2c-target-code');
      const statusEl = this.container.querySelector('#v2c-cap-status');
      const explEl = this.container.querySelector('#v2c-cap-explanation');

      if (isNaN(rawVal) || rawVal <= 0) {
        if (statusEl) {
          statusEl.textContent = '請輸入大於 0 的電容數值';
          statusEl.className = 'status-note error';
        }
        if (targetCodeEl) targetCodeEl.textContent = '---';
        if (explEl) explEl.innerHTML = '';
        this.renderCapacitorSvg('');
        return;
      }

      // 轉換成基準單位 pF
      let valueInPf = window.UnitConverter.convertCapacitance(rawVal, unit, 'pF');
      
      // 陶瓷電容 3 碼 EIA 反推演算法
      const result = this.deriveCapacitorCode(valueInPf);

      let finalCode = result.code;
      if (tolLetter !== 'NONE') {
        finalCode += tolLetter;
      }

      if (statusEl) {
        statusEl.textContent = result.isExact ? '精準匹配標準代碼' : '近似標準標示代碼';
        statusEl.className = result.isExact ? 'status-note success' : 'status-note warning';
      }

      if (targetCodeEl) {
        targetCodeEl.textContent = finalCode;
      }

      const tolDesc = tolLetter !== 'NONE' && this.toleranceCodes[tolLetter] 
        ? ` (${this.toleranceCodes[tolLetter].desc})` 
        : '';

      if (explEl) {
        explEl.innerHTML = `
          <div class="calc-breakdown">
            <strong>反推解析步驟：</strong><br>
            1. 將輸入容值換算為基準皮法 (pF)：<span class="font-mono text-cyan">${rawVal} ${unit} ＝ ${window.UnitConverter.cleanNumber(valueInPf, 3)} pF</span><br>
            2. ${result.explanation}<br>
            3. 附加容許誤差等級代碼：<strong>${tolLetter !== 'NONE' ? tolLetter : '無'}</strong>${tolDesc}<br>
            👉 最終印刷代碼：<span class="font-mono text-highlight">${finalCode}</span>
          </div>
        `;
      }

      // 更新 SVG
      this.renderCapacitorSvg(finalCode);
    },

    /**
     * 解析使用者輸入的陶瓷電容字串代碼
     * 支援:
     * - 3 位標準 EIA: '104', '223'
     * - 3 位 + 誤差字母: '104K', '471J'
     * - 1~2 位直接數值: '47', '22' (即 47pF, 22pF)
     * - 帶 R 小數點代碼: '4R7' (4.7pF), '1R5' (1.5pF)
     */
    parseCapacitorCode(rawStr) {
      const clean = rawStr.trim().toUpperCase();

      // 1. 檢查帶 R 標示 (如 4R7 = 4.7 pF)
      const rMatch = clean.match(/^(\d+)R(\d*)([A-Z]?)$/);
      if (rMatch) {
        const intPart = rMatch[1];
        const decPart = rMatch[2] || '0';
        const tolChar = rMatch[3];
        const val = parseFloat(`${intPart}.${decPart}`);
        return {
          valid: true,
          valueInPf: val,
          toleranceInfo: tolChar ? this.toleranceCodes[tolChar] : null,
          explanation: `R 標記表示小數點：${intPart}R${decPart} ＝ ${val} pF`
        };
      }

      // 2. 檢查標準 3 碼數字 + 選填字母 (如 104, 104K, 471J)
      const standardMatch = clean.match(/^(\d{3})([A-Z]?)$/);
      if (standardMatch) {
        const digits = standardMatch[1];
        const tolChar = standardMatch[2];

        const d1 = parseInt(digits[0], 10);
        const d2 = parseInt(digits[1], 10);
        const multDigit = parseInt(digits[2], 10);

        let multiplier = 1;
        let multDesc = '';

        if (multDigit === 8) {
          multiplier = 0.01;
          multDesc = '× 0.01 (10⁻²)';
        } else if (multDigit === 9) {
          multiplier = 0.1;
          multDesc = '× 0.1 (10⁻¹)';
        } else {
          multiplier = Math.pow(10, multDigit);
          multDesc = `× 10^${multDigit} (${multiplier.toLocaleString()})`;
        }

        const baseSig = d1 * 10 + d2;
        const totalPf = baseSig * multiplier;

        const tolObj = tolChar ? (this.toleranceCodes[tolChar] || { code: tolChar, desc: `代碼 ${tolChar}` }) : null;

        return {
          valid: true,
          valueInPf: totalPf,
          toleranceInfo: tolObj,
          explanation: `前兩碼有效數字為 <strong>${baseSig}</strong>，第 3 碼倍率為 <strong>${multDesc}</strong>，乘積 ＝ <strong>${totalPf.toLocaleString()} pF</strong>。`
        };
      }

      // 3. 檢查 1~2 碼直接 pF 數值 (如 47, 10, 5, 22J)
      const directMatch = clean.match(/^(\d{1,2})([A-Z]?)$/);
      if (directMatch) {
        const val = parseInt(directMatch[1], 10);
        const tolChar = directMatch[2];
        const tolObj = tolChar ? (this.toleranceCodes[tolChar] || null) : null;
        return {
          valid: true,
          valueInPf: val,
          toleranceInfo: tolObj,
          explanation: `小容量直接標示：數值 <strong>${val} pF</strong>。`
        };
      }

      return {
        valid: false,
        errorMsg: '代碼格式不符。常見格式為 3 碼數字（如 104、223）或 3 碼+誤差字母（如 104K）'
      };
    },

    /**
     * 從 pF 數值反推 3 碼 EIA 代碼
     * @param {number} pf 基準 pF 數值
     */
    deriveCapacitorCode(pf) {
      if (pf < 1) {
        // 小於 1 pF 使用小數或 8/9 倍率 (例如 0.47 pF -> 47 * 0.01 -> 478)
        const mult8 = Math.round(pf / 0.01);
        if (mult8 < 100) {
          return {
            code: `${mult8.toString().padStart(2, '0')}8`,
            isExact: true,
            explanation: `有效數字 ${mult8} × 0.01 pF 得到代碼`
          };
        }
      }

      if (pf < 10) {
        // 1 ~ 9.9 pF
        // 例如 4.7 pF -> 4R7 或 479
        const rounded = Math.round(pf * 10) / 10;
        const codeR = rounded.toString().replace('.', 'R');
        return {
          code: codeR,
          isExact: true,
          explanation: `小於 10 pF 通常採用 R 表示法：${rounded} pF → ${codeR}`
        };
      }

      if (pf < 100) {
        // 10 ~ 99 pF 直接表示或標示 0 倍率 (如 47 或 470)
        return {
          code: `${Math.round(pf)}0`,
          isExact: true,
          explanation: `兩位有效數字 ${Math.round(pf)}，倍率 10⁰ (0) → ${Math.round(pf)}0`
        };
      }

      // 大於等於 100 pF: 拆解為 2 位有效數字 + 0 的個數
      let exponent = Math.floor(Math.log10(pf));
      let multiplierExponent = exponent - 1; // 留 2 位有效數字
      let multiplier = Math.pow(10, multiplierExponent);
      let significant = Math.round(pf / multiplier);

      if (significant >= 100) {
        significant = Math.round(significant / 10);
        multiplierExponent += 1;
      }

      const code = `${significant}${multiplierExponent}`;
      const actualPf = significant * Math.pow(10, multiplierExponent);
      const isExact = Math.abs(actualPf - pf) / pf < 0.001;

      return {
        code: code,
        isExact: isExact,
        explanation: `拆解為有效數字 <strong>${significant}</strong> 伴隨 <strong>${multiplierExponent}</strong> 個零 (10^${multiplierExponent})`
      };
    },

    /**
     * 更新單位卡片高亮與數值
     */
    updateUnitCard(unit, val, isBest) {
      const card = this.container.querySelector(`#ucard-${unit === 'µF' ? 'uF' : unit}`);
      const valEl = this.container.querySelector(`#uval-${unit === 'µF' ? 'uF' : unit}`);
      if (!card || !valEl) return;

      valEl.textContent = `${this.formatFriendlyNumber(val)} ${unit}`;
      if (isBest) {
        card.classList.add('best-unit');
      } else {
        card.classList.remove('best-unit');
      }
    },

    /**
     * 格式化友善小數呈現
     */
    formatFriendlyNumber(num) {
      if (typeof num !== 'number') return '0';
      if (num === 0) return '0';
      // 若極小使用科學記號
      if (num < 1e-6 && num > 0) {
        return num.toExponential(4);
      }
      // 一般保留最適位數
      return num.toLocaleString(undefined, { maximumFractionDigits: 6 });
    },

    /**
     * 繪製動態陶瓷電容 SVG
     * @param {string} stampText 印在電容表面的字樣 (如 104K)
     */
    renderCapacitorSvg(stampText) {
      const container = this.container.querySelector('#capacitor-svg-container');
      if (!container) return;

      const displayStamp = stampText || '---';

      const svgHtml = `
        <svg viewBox="0 0 400 240" class="capacitor-svg" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <!-- 金屬引腳漸層 -->
            <linearGradient id="cap-lead-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#78909c" />
              <stop offset="35%" stop-color="#cfd8dc" />
              <stop offset="70%" stop-color="#b0bec5" />
              <stop offset="100%" stop-color="#546e7a" />
            </linearGradient>

            <!-- 經典黃土色/紅棕色圓盤陶瓷本體漸層 -->
            <radialGradient id="ceramic-body-gradient" cx="42%" cy="38%" r="60%">
              <stop offset="0%" stop-color="#ffb74d" />
              <stop offset="45%" stop-color="#f57c00" />
              <stop offset="85%" stop-color="#e65100" />
              <stop offset="100%" stop-color="#bf360c" />
            </radialGradient>

            <!-- 圓盤表面微弧形反光 -->
            <linearGradient id="ceramic-sheen" x1="20%" y1="10%" x2="80%" y2="90%">
              <stop offset="0%" stop-color="#ffffff" stop-opacity="0.35" />
              <stop offset="50%" stop-color="#ffffff" stop-opacity="0.05" />
              <stop offset="100%" stop-color="#000000" stop-opacity="0.45" />
            </linearGradient>

            <!-- 陰影濾鏡 -->
            <filter id="cap-shadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#4a3728" flood-opacity="0.22"/>
            </filter>
          </defs>

          <!-- 金屬引腳 (Radial Leaded) 帶有引腳彎折處 (Kinked Leads) -->
          <g filter="url(#cap-shadow)">
            <!-- 左引腳 -->
            <path d="
              M 175,130 
              L 175,170 
              L 165,185 
              L 165,230" 
              fill="none" stroke="url(#cap-lead-gradient)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />

            <!-- 右引腳 -->
            <path d="
              M 225,130 
              L 225,170 
              L 235,185 
              L 235,230" 
              fill="none" stroke="url(#cap-lead-gradient)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
          </g>

          <!-- 陶瓷圓盤本體 -->
          <g filter="url(#cap-shadow)">
            <!-- 圓形主體 -->
            <circle cx="200" cy="95" r="70" fill="url(#ceramic-body-gradient)" />
            <!-- 立體高光與弧形質感疊層 -->
            <circle cx="200" cy="95" r="70" fill="url(#ceramic-sheen)" />
            <!-- 底部封膠環 (樹脂環底邊) -->
            <path d="M 155,135 Q 200,165 245,135 Q 200,150 155,135 Z" fill="#bf360c" opacity="0.6" />
          </g>

          <!-- 印刷文字 (絲印仿墨印刷效果) -->
          <g class="capacitor-stamp-group">
            <!-- 頂部工廠/品牌代號微標記 -->
            <text x="200" y="72" text-anchor="middle" font-family="'Courier New', Courier, monospace" 
              font-size="12" font-weight="bold" fill="#3e2723" letter-spacing="2" opacity="0.85">SEC</text>
            
            <!-- 主要容量與誤差印字 (例如: 104K) -->
            <text x="200" y="102" text-anchor="middle" font-family="'Courier New', Courier, monospace" 
              font-size="24" font-weight="900" fill="#271202" letter-spacing="1.5">${displayStamp}</text>
            
            <!-- 額定耐壓底線標記 (例如 50V 微線) -->
            <line x1="168" y1="112" x2="232" y2="112" stroke="#271202" stroke-width="2.5" opacity="0.8" />
            <text x="200" y="125" text-anchor="middle" font-family="'Courier New', Courier, monospace" 
              font-size="10" font-weight="bold" fill="#3e2723" opacity="0.75">50V</text>
          </g>
        </svg>
      `;

      container.innerHTML = svgHtml;
    },

    showInputError(msg) {
      const errorEl = this.container.querySelector('#c2v-input-error');
      if (errorEl) {
        errorEl.textContent = msg;
        errorEl.style.display = 'block';
      }
    },

    clearDashboard() {
      const bestValEl = this.container.querySelector('#c2v-best-value');
      const tolDispEl = this.container.querySelector('#c2v-tolerance-display');
      const breakdownEl = this.container.querySelector('#c2v-code-breakdown');

      if (bestValEl) bestValEl.textContent = '--';
      if (tolDispEl) {
        tolDispEl.textContent = '誤差: --';
        tolDispEl.className = 'result-tolerance-badge muted';
      }
      if (breakdownEl) breakdownEl.innerHTML = '';

      ['pF', 'nF', 'µF', 'mF', 'F'].forEach(u => {
        this.updateUnitCard(u, 0, false);
      });
    }
  };

  // 註冊到全域 App
  window.App.register(CapacitorModule);
})();
