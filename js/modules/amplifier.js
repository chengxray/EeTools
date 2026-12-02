/**
 * amplifier.js
 * BJT / MOSFET 放大器互動分析與模擬模組
 * 涵蓋六大基本組態 (BJT: CE/CC/CB, MOSFET: CS/CD/CG)：
 *  1. 實際偏壓電路圖 SVG (即時標註元件阻值與直流工作點)
 *  2. 小訊號等效電路圖 SVG (混合 π / T 模型與即時 gm, rπ, ro, Rin, Rout)
 *  3. 雙通道示波器放大模擬 (含飽和/截止/三極管區物理削波失真偵測)
 *  4. 特性評級、動態公式代入、優缺點、避坑指南與六大組態橫向對照總表
 */

(function() {
  'use strict';

  const AmplifierModule = {
    id: 'amplifier',
    name: 'BJT / MOSFET 放大器',
    subtitle: '六大組態電路圖、小訊號模型與模擬',
    category: '電路計算',
    icon: `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="9"></circle>
        <line x1="5" y1="12" x2="10" y2="12"></line>
        <line x1="10" y1="8" x2="10" y2="16"></line>
        <line x1="10" y1="10" x2="15" y2="6"></line>
        <line x1="10" y1="14" x2="15" y2="18"></line>
        <polyline points="12.5 17.5 15 18 14.5 15.5"></polyline>
      </svg>
    `,

    // 模組狀態
    selectedTopoId: 'bjt-ce',
    familyFilter: 'ALL', // 'ALL' | 'BJT' | 'MOSFET'
    viewMode: 'split',   // 'split' | 'schematic' | 'small-signal'
    waveform: 'sine',    // 'sine' | 'triangle'
    coupling: 'AC',      // 'AC' | 'DC'
    params: {},
    container: null,

    mount(container) {
      this.container = container;
      this.loadTopologyDefaults(this.selectedTopoId);
      this.renderShell();
      this.renderTopologyWorkspace();
    },

    unmount() {
      this.container = null;
    },

    /**
     * 載入指定組態之預設參數
     */
    loadTopologyDefaults(topoId) {
      const topo = window.AmplifierData.TOPOLOGIES[topoId];
      if (!topo) return;
      this.selectedTopoId = topoId;
      this.params = Object.assign({}, topo.defaults);
    },

    /**
     * 依元件篩選條件產生下拉選單選項
     */
    buildDropdownOptionsHtml() {
      const topos = window.AmplifierData.TOPOLOGIES;
      const bjtIds = ['bjt-ce', 'bjt-cc', 'bjt-cb'];
      const mosIds = ['mos-cs', 'mos-cd', 'mos-cg'];
      let html = '';

      if (this.familyFilter === 'ALL' || this.familyFilter === 'BJT') {
        html += `<optgroup label="BJT 雙極性電晶體 (電流控制)">`;
        bjtIds.forEach(id => {
          const t = topos[id];
          html += `<option value="${t.id}" ${t.id === this.selectedTopoId ? 'selected' : ''}>${t.dropdownLabel}</option>`;
        });
        html += `</optgroup>`;
      }

      if (this.familyFilter === 'ALL' || this.familyFilter === 'MOSFET') {
        html += `<optgroup label="MOSFET 場效電晶體 (電壓控制)">`;
        mosIds.forEach(id => {
          const t = topos[id];
          html += `<option value="${t.id}" ${t.id === this.selectedTopoId ? 'selected' : ''}>${t.dropdownLabel}</option>`;
        });
        html += `</optgroup>`;
      }

      return html;
    },

    /**
     * 渲染外層框架 (頂部下拉式選單控制列 + 動態工作區 + 六大組態對照總表)
     */
    renderShell() {
      if (!this.container) return;

      this.container.innerHTML = `
        <div class="calculator-card amp-module-card">
          <!-- 頂部美化下拉式選單列 -->
          <div class="amp-selector-bar">
            <div class="amp-dropdown-row">
              <div class="amp-dropdown-field">
                <label for="amp-topo-dropdown" class="amp-select-label">
                  <span class="label-icon">⚡</span> 選擇放大器接法組態
                </label>
                <div class="amp-select-wrap">
                  <select id="amp-topo-dropdown" class="form-select amp-topo-select">
                    ${this.buildDropdownOptionsHtml()}
                  </select>
                </div>
              </div>

              <div class="amp-filter-side">
                <span class="amp-select-label">快速篩選元件類型</span>
                <div class="amp-family-filter" id="amp-family-filter">
                  <button type="button" class="amp-filter-pill ${this.familyFilter === 'ALL' ? 'active' : ''}" data-family="ALL">全部 (6)</button>
                  <button type="button" class="amp-filter-pill ${this.familyFilter === 'BJT' ? 'active' : ''}" data-family="BJT">BJT (3)</button>
                  <button type="button" class="amp-filter-pill ${this.familyFilter === 'MOSFET' ? 'active' : ''}" data-family="MOSFET">MOSFET (3)</button>
                </div>
              </div>
            </div>
          </div>

          <!-- 動態組態主工作區 -->
          <div id="amp-workspace" class="amp-workspace"></div>

          <!-- 底部：BJT & MOSFET 六大組態特性橫向對照總表 -->
          <div class="amp-matrix-section">
            <div class="amp-section-head">
              <h4>📊 BJT / MOSFET 六大放大器組態特性速查總表</h4>
              <span class="interactive-hint">點擊任一列即可切換模擬該組態</span>
            </div>
            <div class="amp-matrix-scroll">
              <table class="amp-matrix-table">
                <thead>
                  <tr>
                    <th>元件</th>
                    <th>組態名稱</th>
                    <th>輸入 / 輸出</th>
                    <th>電壓增益 Av</th>
                    <th>電流增益 Ai</th>
                    <th>輸入阻抗 Rin</th>
                    <th>輸出阻抗 Rout</th>
                    <th>高頻頻寬</th>
                    <th>典型用途</th>
                  </tr>
                </thead>
                <tbody id="amp-matrix-tbody">
                  ${window.AmplifierData.COMPARISON_MATRIX.map(row => `
                    <tr class="amp-matrix-row ${row.id === this.selectedTopoId ? 'active-row' : ''}" data-topo="${row.id}">
                      <td><span class="amp-family-badge ${row.family === 'BJT' ? 'badge-bjt' : 'badge-mos'}">${row.family}</span></td>
                      <td class="font-mono"><strong>${row.name}</strong></td>
                      <td>${row.io}</td>
                      <td>${row.av}</td>
                      <td>${row.ai}</td>
                      <td>${row.rin}</td>
                      <td>${row.rout}</td>
                      <td>${row.bw}</td>
                      <td>${row.use}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;

      // 綁定下拉選單變更事件
      const dropdown = this.container.querySelector('#amp-topo-dropdown');
      if (dropdown) {
        dropdown.addEventListener('change', (e) => {
          const targetId = e.target.value;
          if (!targetId || targetId === this.selectedTopoId) return;
          this.loadTopologyDefaults(targetId);
          this.syncActiveControls();
          this.renderTopologyWorkspace();
        });
      }

      // 綁定元件家族篩選按鈕
      const filterBtns = this.container.querySelectorAll('.amp-filter-pill');
      filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const fam = btn.dataset.family;
          if (fam === this.familyFilter) return;
          this.familyFilter = fam;

          filterBtns.forEach(b => b.classList.toggle('active', b.dataset.family === fam));

          // 若目前選中的組態不屬於新篩選家族，自動切到該家族第一個組態
          const curTopo = window.AmplifierData.TOPOLOGIES[this.selectedTopoId];
          if (fam !== 'ALL' && curTopo && curTopo.family !== fam) {
            const firstId = fam === 'BJT' ? 'bjt-ce' : 'mos-cs';
            this.loadTopologyDefaults(firstId);
            this.renderTopologyWorkspace();
          }

          if (dropdown) {
            dropdown.innerHTML = this.buildDropdownOptionsHtml();
            dropdown.value = this.selectedTopoId;
          }
          this.syncActiveControls();
        });
      });

      // 綁定底部對照表點擊切換
      this.container.querySelectorAll('.amp-matrix-row').forEach(row => {
        row.addEventListener('click', () => {
          const targetId = row.dataset.topo;
          if (!targetId || targetId === this.selectedTopoId) return;
          const targetTopo = window.AmplifierData.TOPOLOGIES[targetId];
          if (this.familyFilter !== 'ALL' && targetTopo && targetTopo.family !== this.familyFilter) {
            this.familyFilter = 'ALL';
            filterBtns.forEach(b => b.classList.toggle('active', b.dataset.family === 'ALL'));
            if (dropdown) dropdown.innerHTML = this.buildDropdownOptionsHtml();
          }
          this.loadTopologyDefaults(targetId);
          this.syncActiveControls();
          this.renderTopologyWorkspace();
          this.container.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });
    },

    syncActiveControls() {
      if (!this.container) return;
      const dropdown = this.container.querySelector('#amp-topo-dropdown');
      if (dropdown && dropdown.value !== this.selectedTopoId) {
        dropdown.value = this.selectedTopoId;
      }
      this.container.querySelectorAll('.amp-matrix-row').forEach(row => {
        row.classList.toggle('active-row', row.dataset.topo === this.selectedTopoId);
      });
    },

    /**
     * 渲染當前選中組態的完整介面 (純白白話重點白板 + 電路圖/小訊號圖 + 模擬面板 + 特性資料)
     */
    renderTopologyWorkspace() {
      const ws = this.container.querySelector('#amp-workspace');
      if (!ws) return;

      const topo = window.AmplifierData.TOPOLOGIES[this.selectedTopoId];
      const isBjt = topo.family === 'BJT';
      const sliders = this.getSliderConfigs(topo);

      ws.innerHTML = `
        <!-- 1. 純白白話重點解說白板 (Whiteboard Explanation Card) -->
        <div class="amp-whiteboard-card">
          <div class="amp-wb-header">
            <div class="amp-wb-title-block">
              <div class="amp-banner-title-row">
                <span class="amp-family-badge ${isBjt ? 'badge-bjt' : 'badge-mos'}">${topo.family} · ${topo.code}</span>
                <h3 class="amp-topo-name">${topo.name}</h3>
                <span class="amp-topo-en font-mono">${topo.enName}</span>
              </div>
              <p class="amp-topo-desc">${topo.shortDesc}</p>
            </div>
            <div class="amp-banner-badges">
              <span class="amp-meta-pill pill-phase ${topo.phaseType === 'inverting' ? 'is-inv' : 'is-noninv'}">
                相位：${topo.phase}
              </span>
              <span class="amp-meta-pill pill-region" id="amp-region-pill">--</span>
            </div>
          </div>

          <!-- 一句話白話看懂 -->
          <div class="amp-wb-callout">
            <div class="wb-callout-tag">📝 白話重點白板 — 一句話看懂</div>
            <p class="wb-callout-text">${topo.plainSummary}</p>
          </div>

          <!-- 接法三端點視覺卡片 -->
          <div class="amp-terminal-cards">
            <div class="terminal-card tc-in">
              <span class="tc-label">訊號從哪進（輸入端）</span>
              <strong class="tc-val">${topo.terminals.input}</strong>
            </div>
            <div class="terminal-card tc-out">
              <span class="tc-label">放大從哪出（輸出端）</span>
              <strong class="tc-val">${topo.terminals.output}</strong>
            </div>
            <div class="terminal-card tc-gnd">
              <span class="tc-label">交流參考點（共用端）</span>
              <strong class="tc-val">${topo.terminals.common}</strong>
            </div>
            <div class="terminal-card tc-model">
              <span class="tc-label">小訊號等效模型</span>
              <strong class="tc-val">${topo.modelName}</strong>
            </div>
          </div>

          <!-- 三大白話關鍵筆記 -->
          <div class="amp-wb-points">
            ${topo.whiteboardPoints.map((pt, idx) => `
              <div class="wb-point-item">
                <div class="wb-point-head">
                  <span class="wb-point-num">${idx + 1}</span>
                  <strong>${pt.title}</strong>
                </div>
                <p>${pt.text}</p>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- 2. 實際電路圖與小訊號等效電路圖展示區 -->
        <div class="amp-diagrams-card">
          <div class="amp-diagrams-toolbar">
            <div class="amp-view-pills">
              <button type="button" class="amp-view-btn ${this.viewMode === 'split' ? 'active' : ''}" data-view="split">雙圖並排對照</button>
              <button type="button" class="amp-view-btn ${this.viewMode === 'schematic' ? 'active' : ''}" data-view="schematic">實際偏壓電路圖</button>
              <button type="button" class="amp-view-btn ${this.viewMode === 'small-signal' ? 'active' : ''}" data-view="small-signal">小訊號等效模型</button>
            </div>

            ${topo.hasBypassCap ? `
              <label class="amp-bypass-toggle">
                <input type="checkbox" id="amp-bypass-checkbox" ${this.params.bypassed ? 'checked' : ''}>
                <span class="toggle-track"><span class="toggle-thumb"></span></span>
                <span class="toggle-label">${topo.bypassLabel}：<strong id="amp-bypass-state">${this.params.bypassed ? '已接上 (高增益)' : '已移除 (負回授退化)'}</strong></span>
              </label>
            ` : `
              <span class="interactive-hint">💡 調整下方參數將即時更新圖面數值與工作點</span>
            `}
          </div>

          <div id="amp-diagrams-grid" class="amp-diagrams-grid mode-${this.viewMode}">
            <div class="amp-diagram-pane" id="amp-pane-schematic">
              <div id="amp-svg-schematic" class="amp-svg-box"></div>
            </div>
            <div class="amp-diagram-pane" id="amp-pane-smallsignal">
              <div id="amp-svg-smallsignal" class="amp-svg-box"></div>
            </div>
          </div>
        </div>

        <!-- 3. 互動放大模擬區 (左側參數調校 + 右側示波器與即時指標) -->
        <div class="amp-sim-grid">
          <!-- 左側：參數控制與快速情境 -->
          <div class="amp-controls-card">
            <div class="card-subtitle-bar">
              <span>🎛️ 電路與輸入訊號參數模擬</span>
              <button type="button" id="amp-reset-btn" class="amp-mini-btn" title="恢復此組態預設參數">↺ 重設</button>
            </div>

            <!-- 快速實驗範例按鈕 -->
            <div class="amp-presets-bar">
              ${topo.presets.map((pr, idx) => `
                <button type="button" class="preset-btn amp-preset-btn" data-preset-idx="${idx}" title="${pr.desc}">
                  ${pr.name}
                </button>
              `).join('')}
            </div>

            <!-- 參數滑桿群組 -->
            <div class="amp-sliders-list" id="amp-sliders-list">
              ${sliders.map(s => this.renderSliderRow(s)).join('')}
            </div>

            <!-- 示波器輸入波型與耦合選項 -->
            <div class="amp-signal-options">
              <div class="amp-opt-group">
                <span class="opt-label">輸入波形</span>
                <div class="radio-pill-group compact">
                  <label class="radio-pill"><input type="radio" name="amp-wave" value="sine" ${this.waveform === 'sine' ? 'checked' : ''}><span>正弦波</span></label>
                  <label class="radio-pill"><input type="radio" name="amp-wave" value="triangle" ${this.waveform === 'triangle' ? 'checked' : ''}><span>三角波</span></label>
                </div>
              </div>
              <div class="amp-opt-group">
                <span class="opt-label">CH2 顯示模式</span>
                <div class="radio-pill-group compact">
                  <label class="radio-pill"><input type="radio" name="amp-coupling" value="AC" ${this.coupling === 'AC' ? 'checked' : ''}><span>AC 交流</span></label>
                  <label class="radio-pill"><input type="radio" name="amp-coupling" value="DC" ${this.coupling === 'DC' ? 'checked' : ''}><span>DC + AC</span></label>
                </div>
              </div>
            </div>
          </div>

          <!-- 右側：雙通道示波器 + 即時數據看板 -->
          <div class="amp-scope-card">
            <div class="card-subtitle-bar">
              <span>📈 即時放大波形示波器 (Oscilloscope)</span>
              <span class="amp-clip-badge" id="amp-clip-badge">--</span>
            </div>

            <div id="amp-scope-svg-wrap" class="amp-scope-wrap"></div>

            <!-- 工作點與失真診斷橫幅 -->
            <div id="amp-diag-banner" class="amp-diag-banner"></div>

            <!-- 核心交流放大指標 (4 大指標) -->
            <div class="amp-metrics-grid">
              <div class="amp-metric-box primary-metric">
                <span class="metric-label">電壓增益 Av</span>
                <span class="metric-value font-mono" id="amp-val-av">--</span>
                <span class="metric-sub font-mono" id="amp-val-avdb">-- dB</span>
              </div>
              <div class="amp-metric-box">
                <span class="metric-label">輸入阻抗 Rin</span>
                <span class="metric-value font-mono" id="amp-val-rin">--</span>
                <span class="metric-sub" id="amp-val-rin-sub">--</span>
              </div>
              <div class="amp-metric-box">
                <span class="metric-label">輸出阻抗 Rout</span>
                <span class="metric-value font-mono" id="amp-val-rout">--</span>
                <span class="metric-sub" id="amp-val-rout-sub">--</span>
              </div>
              <div class="amp-metric-box">
                <span class="metric-label">電流增益 Ai</span>
                <span class="metric-value font-mono" id="amp-val-ai">--</span>
                <span class="metric-sub font-mono" id="amp-val-gm">gm = --</span>
              </div>
            </div>

            <!-- 直流工作點 Q-Point 與小訊號詳細數值條 -->
            <div class="amp-qpoint-panel">
              <div class="qpoint-header">
                <span>直流靜態工作點 (DC Q-Point) 與小訊號參數</span>
                <span class="font-mono" id="amp-swing-text">擺幅餘裕: --</span>
              </div>
              <div class="qpoint-chips" id="amp-qpoint-chips"></div>
            </div>
          </div>
        </div>

        <!-- 4. 特性評級與即時公式分解 -->
        <div class="amp-details-grid">
          <!-- 特性評級 -->
          <div class="amp-info-card">
            <div class="card-subtitle-bar">
              <span>⚡ 核心特性評級</span>
              <span class="font-mono text-highlight">${topo.family} ${topo.code}</span>
            </div>
            <div class="amp-ratings-list">
              ${this.renderRatingRow('電壓增益 (Av)', topo.ratings.av)}
              ${this.renderRatingRow('電流增益 (Ai)', topo.ratings.ai)}
              ${this.renderRatingRow('輸入阻抗 (Rin)', topo.ratings.rin)}
              ${this.renderRatingRow('輸出阻抗 (Rout)', topo.ratings.rout)}
              ${this.renderRatingRow('高頻頻寬 (BW)', topo.ratings.bandwidth)}
            </div>
          </div>

          <!-- 動態公式代入推導 -->
          <div class="amp-info-card">
            <div class="card-subtitle-bar">
              <span>📐 核心公式與即時計算推導</span>
              <span class="interactive-hint">隨參數同步更新</span>
            </div>
            <div id="amp-formulas-list" class="amp-formulas-list"></div>
          </div>
        </div>

        <!-- 5. 優缺點、應用場景與實驗避坑指南 -->
        <div class="amp-knowledge-grid">
          <div class="amp-info-card">
            <div class="card-subtitle-bar"><span>✅ 優點與限制對照</span></div>
            <div class="amp-procon-wrap">
              <div class="procon-col pro-col">
                <h5>主要優勢</h5>
                <ul>${topo.pros.map(item => `<li>${item}</li>`).join('')}</ul>
              </div>
              <div class="procon-col con-col">
                <h5>設計限制</h5>
                <ul>${topo.cons.map(item => `<li>${item}</li>`).join('')}</ul>
              </div>
            </div>
            <div class="amp-apps-row">
              <span class="apps-mini-title">💡 典型應用：</span>
              <div class="apps-tags-wrap">
                ${topo.applications.map(a => `<span class="app-tag-pill">${a}</span>`).join('')}
              </div>
            </div>
          </div>

          <div class="ic-pitfalls-box amp-pitfalls-card">
            <div class="pitfalls-header">
              <span class="pitfalls-icon">⚠️</span>
              <h4>實作除錯與常見翻車避坑指南</h4>
            </div>
            <ul class="pitfalls-list">
              ${topo.pitfalls.map(p => `
                <li class="pitfall-item">
                  <span class="pitfall-text">${p.replace(/【(.*?)】/g, '<strong>【$1】</strong>')}</span>
                </li>
              `).join('')}
            </ul>
          </div>
        </div>
      `;

      this.bindWorkspaceEvents(topo);
      this.updateSimulation();
    },

    /**
     * 產生當前組態的參數滑桿設定清單
     */
    getSliderConfigs(topo) {
      const isBjt = topo.family === 'BJT';
      const list = [];

      if (isBjt) {
        list.push(
          { key: 'vcc', label: '電源電壓 VCC', min: 5, max: 24, step: 0.5, unit: 'V', fmt: v => `${v.toFixed(1)} V` },
          { key: 'r1', label: '上偏壓電阻 R1', min: 4700, max: 150000, step: 1000, unit: 'Ω', fmt: v => window.AmplifierData.formatters.fmtR(v) },
          { key: 'r2', label: '下偏壓電阻 R2', min: 2200, max: 100000, step: 1000, unit: 'Ω', fmt: v => window.AmplifierData.formatters.fmtR(v) }
        );
        if (topo.hasCollectorDrainR) {
          list.push({ key: 'rc', label: '集極電阻 RC', min: 470, max: 12000, step: 100, unit: 'Ω', fmt: v => window.AmplifierData.formatters.fmtR(v) });
        }
        list.push(
          { key: 're', label: '射極電阻 RE', min: 100, max: 4700, step: 50, unit: 'Ω', fmt: v => window.AmplifierData.formatters.fmtR(v) },
          { key: 'rl', label: '負載電阻 RL', min: 100, max: 47000, step: 100, unit: 'Ω', fmt: v => window.AmplifierData.formatters.fmtR(v) },
          { key: 'beta', label: '電流增益 β (hFE)', min: 30, max: 300, step: 5, unit: '', fmt: v => `${Math.round(v)}` },
          { key: 'vinPeakMv', label: '輸入訊號振幅 vin', min: 5, max: topo.code === 'CC' ? 3000 : 1000, step: topo.code === 'CC' ? 25 : 5, unit: 'mVp', fmt: v => v >= 1000 ? `${(v / 1000).toFixed(2)} Vp` : `${Math.round(v)} mVp` }
        );
      } else {
        list.push(
          { key: 'vdd', label: '電源電壓 VDD', min: 5, max: 24, step: 0.5, unit: 'V', fmt: v => `${v.toFixed(1)} V` },
          { key: 'r1', label: '上閘極電阻 R1', min: 100000, max: 2000000, step: 50000, unit: 'Ω', fmt: v => window.AmplifierData.formatters.fmtR(v) },
          { key: 'r2', label: '下閘極電阻 R2', min: 100000, max: 2000000, step: 50000, unit: 'Ω', fmt: v => window.AmplifierData.formatters.fmtR(v) }
        );
        if (topo.hasCollectorDrainR) {
          list.push({ key: 'rd', label: '汲極電阻 RD', min: 470, max: 12000, step: 100, unit: 'Ω', fmt: v => window.AmplifierData.formatters.fmtR(v) });
        }
        list.push(
          { key: 'rs', label: '源極電阻 RS', min: 100, max: 4700, step: 50, unit: 'Ω', fmt: v => window.AmplifierData.formatters.fmtR(v) },
          { key: 'rl', label: '負載電阻 RL', min: 220, max: 47000, step: 100, unit: 'Ω', fmt: v => window.AmplifierData.formatters.fmtR(v) },
          { key: 'kn', label: '跨導參數 kn', min: 0.5, max: 30, step: 0.5, unit: 'mA/V²', fmt: v => `${v.toFixed(1)} mA/V²` },
          { key: 'vth', label: '臨界電壓 Vth', min: 0.5, max: 4.0, step: 0.1, unit: 'V', fmt: v => `${v.toFixed(1)} V` },
          { key: 'vinPeakMv', label: '輸入訊號振幅 vin', min: 10, max: topo.code === 'CD' ? 3000 : 1200, step: 10, unit: 'mVp', fmt: v => v >= 1000 ? `${(v / 1000).toFixed(2)} Vp` : `${Math.round(v)} mVp` }
        );
      }

      return list;
    },

    renderSliderRow(s) {
      const curVal = this.params[s.key];
      return `
        <div class="amp-slider-row">
          <div class="slider-row-head">
            <label for="amp-slider-${s.key}">${s.label}</label>
            <span class="slider-val-readout font-mono" id="amp-readout-${s.key}">${s.fmt(curVal)}</span>
          </div>
          <input type="range" id="amp-slider-${s.key}" class="amp-range-input"
            data-key="${s.key}" min="${s.min}" max="${s.max}" step="${s.step}" value="${curVal}">
        </div>
      `;
    },

    renderRatingRow(label, rating) {
      return `
        <div class="amp-rating-row">
          <div class="rating-head">
            <span class="rating-name">${label}</span>
            <span class="rating-level-badge">${rating.level}</span>
          </div>
          <div class="rating-bar-track">
            <div class="rating-bar-fill" style="width: ${rating.score}%;"></div>
          </div>
          <div class="rating-note">${rating.note}</div>
        </div>
      `;
    },

    /**
     * 綁定工作區互動事件 (不重建 DOM，確保滑桿拖曳極致流暢)
     */
    bindWorkspaceEvents(topo) {
      const ws = this.container.querySelector('#amp-workspace');
      if (!ws) return;

      // 1. 檢視模式切換 (雙圖 / 實際電路圖 / 小訊號圖)
      const viewBtns = ws.querySelectorAll('.amp-view-btn');
      const gridEl = ws.querySelector('#amp-diagrams-grid');
      viewBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          this.viewMode = btn.dataset.view;
          viewBtns.forEach(b => b.classList.toggle('active', b.dataset.view === this.viewMode));
          if (gridEl) {
            gridEl.className = `amp-diagrams-grid mode-${this.viewMode}`;
          }
        });
      });

      // 2. 旁路電容切換 (CE / CS)
      const bypassChk = ws.querySelector('#amp-bypass-checkbox');
      if (bypassChk) {
        bypassChk.addEventListener('change', () => {
          this.params.bypassed = bypassChk.checked;
          const st = ws.querySelector('#amp-bypass-state');
          if (st) st.textContent = bypassChk.checked ? '已接上 (高增益)' : '已移除 (負回授退化)';
          this.updateSimulation();
        });
      }

      // 3. 參數滑桿即時監聽
      const sliderConfigs = this.getSliderConfigs(topo);
      const configMap = {};
      sliderConfigs.forEach(c => { configMap[c.key] = c; });

      ws.querySelectorAll('.amp-range-input').forEach(input => {
        input.addEventListener('input', () => {
          const key = input.dataset.key;
          const val = parseFloat(input.value);
          this.params[key] = val;
          const readout = ws.querySelector(`#amp-readout-${key}`);
          if (readout && configMap[key]) {
            readout.textContent = configMap[key].fmt(val);
          }
          this.updateSimulation();
        });
      });

      // 4. 快速情境套用
      ws.querySelectorAll('.amp-preset-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.presetIdx, 10);
          const preset = topo.presets[idx];
          if (!preset) return;
          this.params = Object.assign({}, this.params, preset.params);
          this.syncControlsFromParams(topo, configMap);
          this.updateSimulation();
        });
      });

      // 5. 重設預設值
      const resetBtn = ws.querySelector('#amp-reset-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          this.params = Object.assign({}, topo.defaults);
          this.syncControlsFromParams(topo, configMap);
          this.updateSimulation();
        });
      }

      // 6. 波形與耦合模式切換
      ws.querySelectorAll('input[name="amp-wave"]').forEach(radio => {
        radio.addEventListener('change', () => {
          if (radio.checked) {
            this.waveform = radio.value;
            this.updateSimulation();
          }
        });
      });

      ws.querySelectorAll('input[name="amp-coupling"]').forEach(radio => {
        radio.addEventListener('change', () => {
          if (radio.checked) {
            this.coupling = radio.value;
            this.updateSimulation();
          }
        });
      });
    },

    /**
     * 套用預設情境或重設時，同步更新所有滑桿與開關顯示
     */
    syncControlsFromParams(topo, configMap) {
      const ws = this.container.querySelector('#amp-workspace');
      if (!ws) return;

      Object.keys(configMap).forEach(key => {
        const slider = ws.querySelector(`#amp-slider-${key}`);
        const readout = ws.querySelector(`#amp-readout-${key}`);
        if (slider && this.params[key] !== undefined) {
          slider.value = this.params[key];
        }
        if (readout && this.params[key] !== undefined) {
          readout.textContent = configMap[key].fmt(this.params[key]);
        }
      });

      const bypassChk = ws.querySelector('#amp-bypass-checkbox');
      const bypassState = ws.querySelector('#amp-bypass-state');
      if (bypassChk && topo.hasBypassCap) {
        bypassChk.checked = Boolean(this.params.bypassed);
        if (bypassState) {
          bypassState.textContent = bypassChk.checked ? '已接上 (高增益)' : '已移除 (負回授退化)';
        }
      }
    },

    /**
     * 執行核心電路計算並即時刷新圖表、示波器、數據指標與公式推導
     */
    updateSimulation() {
      const ws = this.container.querySelector('#amp-workspace');
      if (!ws || !window.AmplifierEngine || !window.AmplifierSvg) return;

      const fmt = window.AmplifierData.formatters;
      const analysis = window.AmplifierEngine.analyze(this.selectedTopoId, this.params);
      if (!analysis) return;

      const waveData = window.AmplifierEngine.simulateWaveforms(analysis, {
        waveform: this.waveform,
        cycles: 2,
        samples: 240
      });

      // 1. 更新實際電路圖與小訊號模型 SVG
      const schEl = ws.querySelector('#amp-svg-schematic');
      const ssEl = ws.querySelector('#amp-svg-smallsignal');
      if (schEl) schEl.innerHTML = window.AmplifierSvg.drawSchematic(this.selectedTopoId, this.params, analysis);
      if (ssEl) ssEl.innerHTML = window.AmplifierSvg.drawSmallSignal(this.selectedTopoId, this.params, analysis);

      // 2. 更新示波器 SVG
      const scopeEl = ws.querySelector('#amp-scope-svg-wrap');
      if (scopeEl) {
        scopeEl.innerHTML = window.AmplifierSvg.drawOscilloscope(analysis, waveData, {
          coupling: this.coupling,
          freqHz: this.params.freqHz || 1000
        });
      }

      // 3. 更新工作區徽章與診斷橫幅
      const regionPill = ws.querySelector('#amp-region-pill');
      if (regionPill) {
        regionPill.textContent = analysis.regionLabel;
        regionPill.className = `amp-meta-pill pill-region status-${analysis.regionStatus}`;
      }

      const clipBadge = ws.querySelector('#amp-clip-badge');
      const diagBanner = ws.querySelector('#amp-diag-banner');
      const isNormal = (analysis.family === 'BJT' && analysis.region === 'active') ||
                       (analysis.family === 'MOSFET' && analysis.region === 'saturation');

      let diagClass = 'diag-ok';
      let diagText = '';
      if (!isNormal) {
        diagClass = 'diag-error';
        diagText = `🔴 ${analysis.regionHint}`;
        if (clipBadge) {
          clipBadge.textContent = '非線性失真';
          clipBadge.className = 'amp-clip-badge badge-err';
        }
      } else if (waveData.anyClipPos || waveData.anyClipNeg) {
        diagClass = 'diag-warn';
        const sideText = waveData.anyClipPos && waveData.anyClipNeg
          ? '正負半週皆發生削波'
          : (waveData.anyClipPos ? '正半週達截止削波上限' : '負半週達飽和/三極管削波下限');
        diagText = `⚠️ 輸出波形發生削波失真（${sideText}）！理想峰值 ${analysis.sim.voutIdealPeak.toFixed(2)}Vp 超出可用擺幅，請減小輸入振幅 vin 或調整 Q 點偏壓。`;
        if (clipBadge) {
          clipBadge.textContent = '⚠️ 削波失真';
          clipBadge.className = 'amp-clip-badge badge-warn';
        }
      } else {
        diagClass = analysis.regionStatus === 'warn' ? 'diag-warn' : 'diag-ok';
        diagText = analysis.regionStatus === 'warn'
          ? `⚠️ ${analysis.regionHint}`
          : `✅ 放大波形無失真！輸入 ${(analysis.sim.vinPeakV * 1000).toFixed(0)} mVp → 輸出 ${waveData.voutPeakActual.toFixed(2)} Vp（${analysis.topo.phase}）。`;
        if (clipBadge) {
          clipBadge.textContent = '波形正常無削波';
          clipBadge.className = 'amp-clip-badge badge-ok';
        }
      }

      if (diagBanner) {
        diagBanner.className = `amp-diag-banner ${diagClass}`;
        diagBanner.textContent = diagText;
      }

      // 4. 更新四大核心交流指標
      const avEl = ws.querySelector('#amp-val-av');
      const avDbEl = ws.querySelector('#amp-val-avdb');
      const rinEl = ws.querySelector('#amp-val-rin');
      const rinSub = ws.querySelector('#amp-val-rin-sub');
      const routEl = ws.querySelector('#amp-val-rout');
      const routSub = ws.querySelector('#amp-val-rout-sub');
      const aiEl = ws.querySelector('#amp-val-ai');
      const gmEl = ws.querySelector('#amp-val-gm');

      const av = analysis.ac.av;
      if (avEl) {
        avEl.textContent = Math.abs(av) >= 10
          ? `${av >= 0 ? '+' : ''}${av.toFixed(1)}×`
          : `${av >= 0 ? '+' : ''}${av.toFixed(3)}×`;
      }
      if (avDbEl) {
        avDbEl.textContent = isFinite(analysis.ac.avDb)
          ? `${analysis.ac.avDb >= 0 ? '+' : ''}${analysis.ac.avDb.toFixed(1)} dB`
          : '-∞ dB';
      }
      if (rinEl) rinEl.textContent = fmt.fmtR(analysis.ac.rin);
      if (rinSub) {
        rinSub.textContent = analysis.family === 'MOSFET' && analysis.topo.code !== 'CG'
          ? '由 RG = R1∥R2 決定'
          : (analysis.topo.code === 'CB' || analysis.topo.code === 'CG' ? '低輸入阻抗端' : '含偏壓電阻分流');
      }
      if (routEl) routEl.textContent = fmt.fmtR(analysis.ac.rout);
      if (routSub) {
        routSub.textContent = (analysis.topo.code === 'CC' || analysis.topo.code === 'CD')
          ? '低輸出阻抗緩衝'
          : '未含外接負載 RL';
      }
      if (aiEl) {
        const ai = analysis.ac.ai;
        aiEl.textContent = Math.abs(ai) >= 100
          ? `${ai >= 0 ? '+' : ''}${ai.toFixed(0)}×`
          : `${ai >= 0 ? '+' : ''}${ai.toFixed(2)}×`;
      }
      if (gmEl) gmEl.textContent = `gm = ${fmt.fmtGm(analysis.ac.gm)}`;

      // 5. 更新直流 Q-Point 數據條與擺幅資訊
      const swingEl = ws.querySelector('#amp-swing-text');
      if (swingEl) {
        swingEl.textContent = `不失真擺幅：+${analysis.sim.maxPosSwing.toFixed(2)}V / ${analysis.sim.maxNegSwing.toFixed(2)}V`;
      }

      const chipsEl = ws.querySelector('#amp-qpoint-chips');
      if (chipsEl) {
        const dc = analysis.dc;
        const ac = analysis.ac;
        const chips = analysis.family === 'BJT'
          ? [
              { k: 'IC', v: fmt.fmtI(dc.iMain) },
              { k: 'IB', v: fmt.fmtI(dc.iCtrl) },
              { k: 'VCE', v: `${dc.vDiff.toFixed(2)} V` },
              { k: 'VB', v: `${dc.vNode1.toFixed(2)} V` },
              { k: 'VC', v: `${dc.vNode2.toFixed(2)} V` },
              { k: 'VE', v: `${dc.vNode3.toFixed(2)} V` },
              { k: 'rπ', v: isFinite(ac.rpi) ? fmt.fmtR(ac.rpi) : '∞' },
              { k: 're', v: isFinite(ac.reSmall) ? fmt.fmtR(ac.reSmall) : '∞' },
              { k: 'ro', v: isFinite(ac.ro) ? fmt.fmtR(ac.ro) : '∞' }
            ]
          : [
              { k: 'ID', v: fmt.fmtI(dc.iMain) },
              { k: 'VGS', v: `${dc.vgs.toFixed(2)} V` },
              { k: 'VOV', v: `${dc.vov.toFixed(2)} V` },
              { k: 'VDS', v: `${dc.vDiff.toFixed(2)} V` },
              { k: 'VG', v: `${dc.vNode1.toFixed(2)} V` },
              { k: 'VD', v: `${dc.vNode2.toFixed(2)} V` },
              { k: 'VS', v: `${dc.vNode3.toFixed(2)} V` },
              { k: '1/gm', v: isFinite(ac.reSmall) ? fmt.fmtR(ac.reSmall) : '∞' },
              { k: 'ro', v: isFinite(ac.ro) ? fmt.fmtR(ac.ro) : '∞' }
            ];

        chipsEl.innerHTML = chips.map(c => `
          <div class="qpoint-chip">
            <span class="qchip-key">${c.k}</span>
            <span class="qchip-val font-mono">${c.v}</span>
          </div>
        `).join('');
      }

      // 6. 更新即時公式代入清單
      const formulasEl = ws.querySelector('#amp-formulas-list');
      if (formulasEl) {
        formulasEl.innerHTML = analysis.formulas.map(f => `
          <div class="amp-formula-item">
            <div class="formula-top">
              <span class="formula-cat">${f.category}</span>
              <span class="formula-title">${f.title}</span>
            </div>
            <div class="formula-expr font-mono">${f.formula}</div>
            <div class="formula-result font-mono">⇒ ${f.result}</div>
          </div>
        `).join('');
      }
    }
  };

  window.App.register(AmplifierModule);
})();
