/**
 * ledResistor.js
 * LED 限流電阻計算模組
 * 支援歐姆定律四參數（Vin、Vf、If、R）任三求一、多顆 LED 串聯、E24 標準標稱阻值推薦與電阻瓦數額定推算
 */

(function() {
  'use strict';

  // 純函式計算邏輯：與 UI 完全解耦，利於未來其他電路計算模組複用
  const LedCalculatorCore = {
    /**
     * 核心四參數計算函式
     * @param {Object} params 計算參數
     * @param {string} params.target 求解項目: 'r' | 'if' | 'vin' | 'vf'
     * @param {number} [params.vin] 電源電壓 (V)
     * @param {number} [params.vf] 單顆 LED 順向壓降 (V)
     * @param {number} [params.ifCurrent] LED 順向工作電流 (A)
     * @param {number} [params.r] 限流電阻值 (Ω)
     * @param {number} [params.count] LED 串聯顆數 (預設 1)
     */
    calculate(params) {
      const { target, count = 1 } = params;
      const numLeds = Math.max(1, parseInt(count, 10) || 1);

      let vin = params.vin;
      let vf = params.vf;
      let ifA = params.ifCurrent;
      let r = params.r;

      // 檢查欲求解項目
      if (target === 'r') {
        // 求解 R = (Vin - N*Vf) / If
        if (vin === undefined || vf === undefined || ifA === undefined || isNaN(vin) || isNaN(vf) || isNaN(ifA)) {
          return { isValid: false, errorMsg: '請完整填寫電源電壓 (Vin)、LED 壓降 (Vf) 與工作電流 (If)' };
        }
        if (ifA <= 0) {
          return { isValid: false, errorMsg: '工作電流 (If) 必須大於 0' };
        }
        const totalVf = numLeds * vf;
        if (vin <= totalVf) {
          return {
            isValid: false,
            errorMsg: `電源電壓 (${vin}V) 必須大於 LED 總順向壓降 (${window.UnitConverter.cleanNumber(totalVf, 2)}V，共 ${numLeds} 顆)，否則 LED 無法導通`
          };
        }
        const vDropOnR = vin - totalVf;
        const calculatedR = vDropOnR / ifA;
        const powerWatts = ifA * ifA * calculatedR;

        return {
          isValid: true,
          target: 'r',
          calculatedR: calculatedR,
          vDropOnR: vDropOnR,
          totalVf: totalVf,
          ifA: ifA,
          powerWatts: powerWatts,
          wattageRating: this.getRecommendedWattage(powerWatts),
          e24: window.UnitConverter.getNearestE24(calculatedR),
          explanation: `R ＝ (${vin}V － ${numLeds} × ${vf}V) ÷ ${window.UnitConverter.cleanNumber(ifA * 1000, 2)}mA ＝ ${window.UnitConverter.cleanNumber(calculatedR, 2)} Ω`
        };
      } else if (target === 'if') {
        // 求解 If = (Vin - N*Vf) / R
        if (vin === undefined || vf === undefined || r === undefined || isNaN(vin) || isNaN(vf) || isNaN(r)) {
          return { isValid: false, errorMsg: '請完整填寫電源電壓 (Vin)、LED 壓降 (Vf) 與限流電阻 (R)' };
        }
        if (r <= 0) {
          return { isValid: false, errorMsg: '電阻值 (R) 必須大於 0' };
        }
        const totalVf = numLeds * vf;
        if (vin <= totalVf) {
          return {
            isValid: false,
            errorMsg: `電源電壓 (${vin}V) 必須大於 LED 總順向壓降 (${window.UnitConverter.cleanNumber(totalVf, 2)}V)`
          };
        }
        const vDropOnR = vin - totalVf;
        const calculatedIf = vDropOnR / r;
        const powerWatts = calculatedIf * calculatedIf * r;

        return {
          isValid: true,
          target: 'if',
          calculatedIf: calculatedIf,
          calculatedIfMa: calculatedIf * 1000,
          vDropOnR: vDropOnR,
          totalVf: totalVf,
          r: r,
          powerWatts: powerWatts,
          wattageRating: this.getRecommendedWattage(powerWatts),
          explanation: `If ＝ (${vin}V － ${numLeds} × ${vf}V) ÷ ${r}Ω ＝ ${window.UnitConverter.cleanNumber(calculatedIf * 1000, 2)} mA`
        };
      } else if (target === 'vin') {
        // 求解 Vin = N*Vf + If * R
        if (vf === undefined || ifA === undefined || r === undefined || isNaN(vf) || isNaN(ifA) || isNaN(r)) {
          return { isValid: false, errorMsg: '請完整填寫 LED 壓降 (Vf)、工作電流 (If) 與限流電阻 (R)' };
        }
        const totalVf = numLeds * vf;
        const vDropOnR = ifA * r;
        const calculatedVin = totalVf + vDropOnR;
        const powerWatts = ifA * ifA * r;

        return {
          isValid: true,
          target: 'vin',
          calculatedVin: calculatedVin,
          vDropOnR: vDropOnR,
          totalVf: totalVf,
          powerWatts: powerWatts,
          wattageRating: this.getRecommendedWattage(powerWatts),
          explanation: `Vin ＝ ${numLeds} × ${vf}V ＋ (${window.UnitConverter.cleanNumber(ifA * 1000, 2)}mA × ${r}Ω) ＝ ${window.UnitConverter.cleanNumber(calculatedVin, 2)} V`
        };
      } else if (target === 'vf') {
        // 求解 Vf = (Vin - If * R) / N
        if (vin === undefined || ifA === undefined || r === undefined || isNaN(vin) || isNaN(ifA) || isNaN(r)) {
          return { isValid: false, errorMsg: '請完整填寫電源電壓 (Vin)、工作電流 (If) 與限流電阻 (R)' };
        }
        const vDropOnR = ifA * r;
        if (vin <= vDropOnR) {
          return { isValid: false, errorMsg: `電源電壓 (${vin}V) 低於電阻壓降 (${window.UnitConverter.cleanNumber(vDropOnR, 2)}V)，計算無實體意義` };
        }
        const remainingV = vin - vDropOnR;
        const calculatedVf = remainingV / numLeds;
        const powerWatts = ifA * ifA * r;

        return {
          isValid: true,
          target: 'vf',
          calculatedVf: calculatedVf,
          totalVf: remainingV,
          vDropOnR: vDropOnR,
          powerWatts: powerWatts,
          wattageRating: this.getRecommendedWattage(powerWatts),
          explanation: `Vf ＝ (${vin}V － ${window.UnitConverter.cleanNumber(vDropOnR, 2)}V) ÷ ${numLeds} ＝ ${window.UnitConverter.cleanNumber(calculatedVf, 3)} V`
        };
      }

      return { isValid: false, errorMsg: '未知的求解目標' };
    },

    /**
     * 根據電阻發熱耗損功率推算建議採購之標準電阻額定瓦數 (含 1.5 ~ 2 倍安全餘裕)
     */
    getRecommendedWattage(watts) {
      if (watts <= 0) return { rating: '1/8 W (0.125W)', desc: '微功率' };
      // 加入 1.6 倍工程安全餘裕
      const safeWatts = watts * 1.6;

      if (safeWatts <= 0.125) {
        return { rating: '1/8 W (0.125W)', safeWatts, desc: '極小發熱，標準 1/8W 或更高等級即可' };
      } else if (safeWatts <= 0.25) {
        return { rating: '1/4 W (0.25W)', safeWatts, desc: '最普遍常見之 1/4W 碳膜/金屬膜電阻' };
      } else if (safeWatts <= 0.5) {
        return { rating: '1/2 W (0.5W)', safeWatts, desc: '建議選用 1/2W (0.5W) 中功率電阻' };
      } else if (safeWatts <= 1.0) {
        return { rating: '1 W', safeWatts, desc: '發熱明顯，務必選用 1W 功率電阻' };
      } else if (safeWatts <= 2.0) {
        return { rating: '2 W', safeWatts, desc: '較大發熱，建議選用 2W 氧化金屬膜電阻' };
      } else {
        const ceilWatts = Math.ceil(safeWatts);
        return { rating: `${ceilWatts} W 水泥/鋁殼電阻`, safeWatts, desc: '大功率發熱，需加強通風或選用水泥散熱型電阻' };
      }
    }
  };

  const LedResistorModule = {
    id: 'ledResistor',
    name: 'LED限流電阻計算',
    subtitle: '歐姆定律與功率額定推算',
    category: '電路計算',
    icon: `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 2v6"></path>
        <path d="M8 8h8l-4 8z"></path>
        <path d="M8 16h8"></path>
        <path d="M12 16v6"></path>
        <path d="M18 5l3-3"></path>
        <path d="M17 2h4v4"></path>
      </svg>
    `,

    // 當前求解項目: 'r' (求電阻) | 'if' (求電流) | 'vin' (求電源電壓) | 'vf' (求LED壓降)
    solveTarget: 'r',

    // 容器參考
    container: null,

    // 常見 LED 色彩典型規格表
    ledPresets: [
      { name: '紅光 (Red)', vf: 2.0, ifMa: 20 },
      { name: '綠光 (Green)', vf: 2.2, ifMa: 20 },
      { name: '黃光 (Yellow)', vf: 2.1, ifMa: 20 },
      { name: '藍光 (Blue)', vf: 3.2, ifMa: 20 },
      { name: '白光 (White)', vf: 3.2, ifMa: 20 },
      { name: '紫外光 (UV)', vf: 3.4, ifMa: 20 },
      { name: '紅外線 (IR)', vf: 1.4, ifMa: 20 }
    ],

    mount(container) {
      this.container = container;
      this.render();
      this.bindEvents();
      this.updateCalculation();
    },

    unmount() {
      this.container = null;
    },

    render() {
      if (!this.container) return;

      this.container.innerHTML = `
        <div class="calculator-card">
          <!-- 頂部求解目標選擇標籤 -->
          <div class="tabs-header">
            <button type="button" class="tab-btn ${this.solveTarget === 'r' ? 'active' : ''}" data-target="r">
              <span class="tab-icon">⚡</span> 求解【限流電阻 R】
            </button>
            <button type="button" class="tab-btn ${this.solveTarget === 'if' ? 'active' : ''}" data-target="if">
              <span class="tab-icon">💡</span> 求解【工作電流 If】
            </button>
            <button type="button" class="tab-btn ${this.solveTarget === 'vin' ? 'active' : ''}" data-target="vin">
              <span class="tab-icon">🔋</span> 求解【電源電壓 Vin】
            </button>
            <button type="button" class="tab-btn ${this.solveTarget === 'vf' ? 'active' : ''}" data-target="vf">
              <span class="tab-icon">📐</span> 求解【LED 壓降 Vf】
            </button>
          </div>

          <div class="mode-panel active">
            <!-- 常見 LED 規格快捷按鈕 -->
            <div class="quick-presets">
              <span class="preset-label">快速帶入常見 LED 典型導通壓降 (Vf) 與電流 (If)：</span>
              <div class="preset-buttons" id="led-preset-buttons">
                ${this.ledPresets.map(p => `
                  <button type="button" class="preset-btn" data-vf="${p.vf}" data-if="${p.ifMa}">
                    ${p.name} (~${p.vf}V)
                  </button>
                `).join('')}
              </div>
            </div>

            <!-- 輸入表單網格 -->
            <div class="form-grid">
              <!-- 1. 電源電壓 Vin -->
              <div class="form-field" id="field-vin-container">
                <label for="input-vin">電源電壓 (Vin)</label>
                <div class="input-with-select">
                  <input type="number" id="input-vin" class="form-input" placeholder="例如: 5 或 12" step="any" min="0" value="5">
                  <span class="input-unit-tag">V (伏特)</span>
                </div>
              </div>

              <!-- 2. 單顆 LED 壓降 Vf -->
              <div class="form-field" id="field-vf-container">
                <label for="input-vf">單顆 LED 順向壓降 (Vf)</label>
                <div class="input-with-select">
                  <input type="number" id="input-vf" class="form-input" placeholder="例如: 2.0 或 3.2" step="any" min="0" value="2.0">
                  <span class="input-unit-tag">V (伏特)</span>
                </div>
              </div>

              <!-- 3. LED 串聯顆數 N -->
              <div class="form-field">
                <label for="input-led-count">
                  LED 串聯顆數 (N)
                  <span class="field-hint">（同串多顆時自動相加總壓降）</span>
                </label>
                <div class="input-with-select">
                  <input type="number" id="input-led-count" class="form-input" placeholder="1" step="1" min="1" max="100" value="1">
                  <span class="input-unit-tag">顆 (串聯)</span>
                </div>
              </div>

              <!-- 4. LED 順向電流 If -->
              <div class="form-field" id="field-if-container">
                <label for="input-if">LED 順向工作電流 (If)</label>
                <div class="input-with-select">
                  <input type="number" id="input-if" class="form-input" placeholder="例如: 20" step="any" min="0" value="20">
                  <select id="select-if-unit" class="form-select unit-select">
                    <option value="mA" selected>mA (毫安)</option>
                    <option value="A">A (安培)</option>
                  </select>
                </div>
              </div>

              <!-- 5. 限流電阻值 R -->
              <div class="form-field" id="field-r-container">
                <label for="input-r">限流電阻值 (R)</label>
                <div class="input-with-select">
                  <input type="number" id="input-r" class="form-input" placeholder="例如: 150" step="any" min="0" value="150">
                  <select id="select-r-unit" class="form-select unit-select">
                    <option value="Ω" selected>Ω (歐姆)</option>
                    <option value="kΩ">kΩ (千歐)</option>
                  </select>
                </div>
              </div>
            </div>

            <!-- 即時錯誤防呆提示 -->
            <div id="led-calc-error" class="input-inline-error" style="display: none; margin-bottom: 20px; font-size: 0.9rem;"></div>

            <!-- 計算結果看板 -->
            <div class="result-dashboard" id="led-result-dashboard">
              <div class="result-main-box">
                <div class="result-label" id="led-main-label">計算所需限流電阻</div>
                <div class="result-primary-value" id="led-main-result">--</div>
                <div class="result-tolerance-badge" id="led-sub-badge">狀態正常</div>
              </div>

              <!-- 詳細電路分析網格 -->
              <div class="result-details-grid">
                <div class="detail-item">
                  <span class="detail-name">建議 E24 標稱電阻</span>
                  <span class="detail-val font-mono text-cyan" id="led-res-e24">--</span>
                </div>
                <div class="detail-item">
                  <span class="detail-name">電阻消耗功率 (P)</span>
                  <span class="detail-val font-mono" id="led-res-power">-- mW</span>
                </div>
                <div class="detail-item">
                  <span class="detail-name">建議選用電阻耐瓦數</span>
                  <span class="detail-val font-mono" id="led-res-wattage">--</span>
                </div>
                <div class="detail-item">
                  <span class="detail-name">LED 總壓降與電阻壓降</span>
                  <span class="detail-val font-mono" id="led-res-drops">--</span>
                </div>
              </div>

              <!-- 詳細算式步驟分解 -->
              <div class="v2c-explanation" id="led-res-explanation">
                <!-- 動態注入算式說明 -->
              </div>
            </div>
          </div>
        </div>
      `;

      // 根據當前求解目標高亮與禁用對應的輸入欄位
      this.updateFieldStates();
    },

    /**
     * 依當前求解項目 (R, If, Vin, Vf) 調整輸入欄位的啟用狀態
     */
    updateFieldStates() {
      const fieldContainers = {
        r: this.container.querySelector('#field-r-container'),
        if: this.container.querySelector('#field-if-container'),
        vin: this.container.querySelector('#field-vin-container'),
        vf: this.container.querySelector('#field-vf-container')
      };

      // 重設所有欄位
      Object.keys(fieldContainers).forEach(key => {
        const c = fieldContainers[key];
        if (!c) return;
        const input = c.querySelector('input');
        if (key === this.solveTarget) {
          // 當前求解項目：作為計算結果，在此處標記為輸出態
          c.classList.add('field-is-target');
          if (input) {
            input.disabled = true;
            input.placeholder = '（由程式自動計算）';
          }
        } else {
          c.classList.remove('field-is-target');
          if (input) {
            input.disabled = false;
          }
        }
      });
    },

    bindEvents() {
      // 分頁標籤切換
      const tabBtns = this.container.querySelectorAll('.tab-btn');
      tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const target = btn.dataset.target;
          if (target === this.solveTarget) return;
          this.solveTarget = target;

          tabBtns.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');

          this.updateFieldStates();
          this.updateCalculation();
        });
      });

      // 輸入框即時監聽
      const inputs = this.container.querySelectorAll('.form-input, .form-select');
      inputs.forEach(el => {
        el.addEventListener('input', () => this.updateCalculation());
        el.addEventListener('change', () => this.updateCalculation());
      });

      // LED 規格快捷按鈕
      const presetBtns = this.container.querySelectorAll('#led-preset-buttons .preset-btn');
      presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const vfVal = btn.dataset.vf;
          const ifVal = btn.dataset.if;
          const vfInput = this.container.querySelector('#input-vf');
          const ifInput = this.container.querySelector('#input-if');
          const ifUnit = this.container.querySelector('#select-if-unit');

          if (vfInput && !vfInput.disabled) vfInput.value = vfVal;
          if (ifInput && !ifInput.disabled) ifInput.value = ifVal;
          if (ifUnit) ifUnit.value = 'mA';

          this.updateCalculation();
        });
      });
    },

    updateCalculation() {
      const vinInput = this.container.querySelector('#input-vin');
      const vfInput = this.container.querySelector('#input-vf');
      const countInput = this.container.querySelector('#input-led-count');
      const ifInput = this.container.querySelector('#input-if');
      const ifUnitSelect = this.container.querySelector('#select-if-unit');
      const rInput = this.container.querySelector('#input-r');
      const rUnitSelect = this.container.querySelector('#select-r-unit');

      const errorEl = this.container.querySelector('#led-calc-error');
      const mainLabelEl = this.container.querySelector('#led-main-label');
      const mainResultEl = this.container.querySelector('#led-main-result');
      const subBadgeEl = this.container.querySelector('#led-sub-badge');
      const e24El = this.container.querySelector('#led-res-e24');
      const powerEl = this.container.querySelector('#led-res-power');
      const wattageEl = this.container.querySelector('#led-res-wattage');
      const dropsEl = this.container.querySelector('#led-res-drops');
      const explEl = this.container.querySelector('#led-res-explanation');

      // 提取數值
      const vin = parseFloat(vinInput ? vinInput.value : 0);
      const vf = parseFloat(vfInput ? vfInput.value : 0);
      const count = parseInt(countInput ? countInput.value : 1, 10) || 1;
      
      const rawIf = parseFloat(ifInput ? ifInput.value : 0);
      const ifUnit = ifUnitSelect ? ifUnitSelect.value : 'mA';
      const ifCurrentA = ifUnit === 'mA' ? rawIf / 1000 : rawIf;

      const rawR = parseFloat(rInput ? rInput.value : 0);
      const rUnit = rUnitSelect ? rUnitSelect.value : 'Ω';
      const rOhms = rUnit === 'kΩ' ? rawR * 1000 : rawR;

      // 呼叫純函式計算核心
      const result = LedCalculatorCore.calculate({
        target: this.solveTarget,
        vin: vin,
        vf: vf,
        ifCurrent: ifCurrentA,
        r: rOhms,
        count: count
      });

      if (!result.isValid) {
        if (errorEl) {
          errorEl.textContent = `⚠️ ${result.errorMsg}`;
          errorEl.style.display = 'block';
        }
        if (mainResultEl) mainResultEl.textContent = '--';
        if (subBadgeEl) {
          subBadgeEl.textContent = '條件待補充';
          subBadgeEl.className = 'result-tolerance-badge muted';
        }
        if (e24El) e24El.textContent = '--';
        if (powerEl) powerEl.textContent = '--';
        if (wattageEl) wattageEl.textContent = '--';
        if (dropsEl) dropsEl.textContent = '--';
        if (explEl) explEl.innerHTML = '';
        return;
      }

      // 清除錯誤提示
      if (errorEl) errorEl.style.display = 'none';

      // 依求解目標更新主結果
      if (this.solveTarget === 'r') {
        if (mainLabelEl) mainLabelEl.textContent = '計算所需限流電阻 (R)';
        const formattedR = window.UnitConverter.formatResistance(result.calculatedR);
        if (mainResultEl) mainResultEl.textContent = formattedR.formatted;
        if (subBadgeEl) {
          subBadgeEl.textContent = `精確值: ${window.UnitConverter.cleanNumber(result.calculatedR, 2)} Ω`;
          subBadgeEl.className = 'result-tolerance-badge active';
        }
        // 反填輸入框供比對
        if (rInput && rInput.disabled) {
          rInput.value = window.UnitConverter.cleanNumber(result.calculatedR, 2);
          if (rUnitSelect) rUnitSelect.value = 'Ω';
        }
      } else if (this.solveTarget === 'if') {
        if (mainLabelEl) mainLabelEl.textContent = '計算實際工作電流 (If)';
        if (mainResultEl) mainResultEl.textContent = `${window.UnitConverter.cleanNumber(result.calculatedIfMa, 2)} mA`;
        if (subBadgeEl) {
          subBadgeEl.textContent = `${window.UnitConverter.cleanNumber(result.calculatedIf, 5)} A`;
          subBadgeEl.className = 'result-tolerance-badge active';
        }
        if (ifInput && ifInput.disabled) {
          ifInput.value = window.UnitConverter.cleanNumber(result.calculatedIfMa, 2);
          if (ifUnitSelect) ifUnitSelect.value = 'mA';
        }
      } else if (this.solveTarget === 'vin') {
        if (mainLabelEl) mainLabelEl.textContent = '計算所需電源電壓 (Vin)';
        if (mainResultEl) mainResultEl.textContent = `${window.UnitConverter.cleanNumber(result.calculatedVin, 2)} V`;
        if (subBadgeEl) {
          subBadgeEl.textContent = '電源電壓已達標';
          subBadgeEl.className = 'result-tolerance-badge active';
        }
        if (vinInput && vinInput.disabled) {
          vinInput.value = window.UnitConverter.cleanNumber(result.calculatedVin, 2);
        }
      } else if (this.solveTarget === 'vf') {
        if (mainLabelEl) mainLabelEl.textContent = '推算單顆 LED 壓降 (Vf)';
        if (mainResultEl) mainResultEl.textContent = `${window.UnitConverter.cleanNumber(result.calculatedVf, 3)} V`;
        if (subBadgeEl) {
          subBadgeEl.textContent = `總壓降: ${window.UnitConverter.cleanNumber(result.totalVf, 2)} V (${count} 顆)`;
          subBadgeEl.className = 'result-tolerance-badge active';
        }
        if (vfInput && vfInput.disabled) {
          vfInput.value = window.UnitConverter.cleanNumber(result.calculatedVf, 3);
        }
      }

      // 更新 E24 標準電阻推薦
      if (e24El) {
        if (result.e24) {
          e24El.innerHTML = `推薦 <strong>${result.e24.higherFormatted}</strong> <span class="field-hint">(最接近: ${result.e24.nearestFormatted})</span>`;
        } else {
          e24El.textContent = '--';
        }
      }

      // 更新電阻功耗與耐瓦數
      const powerMw = window.UnitConverter.cleanNumber(result.powerWatts * 1000, 1);
      const powerW = window.UnitConverter.cleanNumber(result.powerWatts, 3);
      if (powerEl) {
        powerEl.textContent = `${powerMw} mW (${powerW} W)`;
      }

      if (wattageEl && result.wattageRating) {
        wattageEl.innerHTML = `<strong>${result.wattageRating.rating}</strong> <span class="field-hint">(${result.wattageRating.desc})</span>`;
      }

      // 更新壓降分佈
      if (dropsEl) {
        dropsEl.textContent = `LED總壓降: ${window.UnitConverter.cleanNumber(result.totalVf, 2)}V ｜ 電阻壓降: ${window.UnitConverter.cleanNumber(result.vDropOnR, 2)}V`;
      }

      // 算式說明
      if (explEl) {
        explEl.innerHTML = `
          <div class="calc-breakdown">
            <strong>換算公式：</strong> ${result.explanation}<br>
            <strong>電阻發熱功率：</strong> P ＝ I² × R ＝ (${window.UnitConverter.cleanNumber((ifCurrentA || result.calculatedIf || 0) * 1000, 2)}mA)² × ${(result.calculatedR || rOhms || 0).toFixed(1)}Ω ＝ <strong>${powerMw} mW</strong><br>
            💡 <em>工程實務提示：為確保長效穩定工作，電阻額定功率建議預留 1.5 ~ 2 倍餘量。</em>
          </div>
        `;
      }
    }
  };

  // 註冊到全域 App 與全域工具
  window.LedCalculatorCore = LedCalculatorCore;
  window.App.register(LedResistorModule);
})();
