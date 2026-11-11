/**
 * icPinout.js
 * 常見 IC 腳位速查模組
 * 專為電子學與數位邏輯實驗課設計，提供直觀互動式 SVG 晶片圖、腳位定義表、規格與實務避坑翻車指南
 */

(function() {
  'use strict';

  const IcPinoutModule = {
    id: 'icPinout',
    name: '常見IC腳位速查',
    subtitle: '實驗課晶片腳位圖與避坑指南',
    category: '參考指南',
    icon: `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="4" y="4" width="16" height="16" rx="2"></rect>
        <rect x="9" y="9" width="6" height="6"></rect>
        <line x1="9" y1="1" x2="9" y2="4"></line>
        <line x1="15" y1="1" x2="15" y2="4"></line>
        <line x1="9" y1="20" x2="9" y2="23"></line>
        <line x1="15" y1="20" x2="15" y2="23"></line>
        <line x1="20" y1="9" x2="23" y2="9"></line>
        <line x1="20" y1="14" x2="23" y2="14"></line>
        <line x1="1" y1="9" x2="4" y2="9"></line>
        <line x1="1" y1="14" x2="4" y2="14"></line>
      </svg>
    `,

    // 當前選取的晶片 ID (預設為 NE555)
    selectedChipId: 'ne555',

    // 當前選取的分類過濾
    selectedCategory: 'all',

    // 搜尋關鍵字
    searchQuery: '',

    // 當前滑鼠懸停/點選聚焦的腳位編號 (null 代表無)
    activePinNum: null,

    // 容器參考
    container: null,

    mount(container) {
      this.container = container;
      this.render();
      this.bindEvents();
      this.updateDisplay();
    },

    unmount() {
      this.container = null;
    },

    render() {
      if (!this.container) return;

      const categories = window.IcDatabase ? window.IcDatabase.categories : [];

      this.container.innerHTML = `
        <div class="calculator-card ic-calculator-card">
          <!-- 頂部搜尋與分類過濾區 -->
          <div class="ic-filter-section">
            <div class="ic-search-row">
              <div class="input-with-action ic-search-wrap">
                <span class="ic-search-icon">🔍</span>
                <input type="text" id="ic-search-input" class="form-input ic-search-input" 
                  placeholder="搜尋晶片型號或功能 (例如: 555, 741, 7400, 7805, 運放, 七段, 計數器...)" 
                  value="${this.searchQuery}" autocomplete="off">
                <button type="button" class="action-clear-btn" id="ic-search-clear" title="清除搜尋" style="${this.searchQuery ? '' : 'display:none;'}">✕</button>
              </div>

              <!-- 晶片快速下拉清單 -->
              <div class="ic-dropdown-wrap">
                <select id="ic-select-dropdown" class="form-select ic-dropdown-select">
                  <!-- 動態載入晶片選項 -->
                </select>
              </div>
            </div>

            <!-- 分類標籤清單 -->
            <div class="ic-category-pills" id="ic-category-pills">
              ${categories.map(cat => `
                <button type="button" class="category-pill ${this.selectedCategory === cat.id ? 'active' : ''}" data-cat="${cat.id}">
                  ${cat.name}
                </button>
              `).join('')}
            </div>
          </div>

          <!-- 搜尋無結果提示 -->
          <div id="ic-empty-result" class="ic-empty-result" style="display: none;">
            <div class="empty-icon">🔌</div>
            <h4>找不到相符的晶片資料</h4>
            <p>請嘗試使用其他關鍵字（如「運放」、「555」、「7805」）或切換分類標籤。</p>
          </div>

          <!-- 晶片詳細資料展示區 -->
          <div id="ic-content-area" class="ic-content-area">
            <!-- 晶片標題列 -->
            <div class="ic-header-banner">
              <div class="ic-header-title-row">
                <h3 class="ic-part-number" id="ic-display-part">--</h3>
                <span class="ic-chip-name" id="ic-display-name">--</span>
              </div>
              <div class="ic-header-tags" id="ic-header-tags">
                <span class="ic-meta-tag tag-package" id="ic-tag-package">DIP-8</span>
                <span class="ic-meta-tag tag-voltage" id="ic-tag-voltage">-- V</span>
                <span class="ic-meta-tag tag-category" id="ic-tag-category">--</span>
              </div>
              <p class="ic-summary-text" id="ic-display-summary">--</p>
            </div>

            <!-- 主體兩欄網格：左側 SVG 晶片圖，右側腳位表 -->
            <div class="ic-main-grid">
              <!-- 左側：擬真 SVG 晶片腳位圖 -->
              <div class="ic-svg-card">
                <div class="card-subtitle-bar">
                  <span>實體腳位示意圖 (Pinout Diagram)</span>
                  <span class="interactive-hint">💡 滑鼠懸停接腳可雙向高亮</span>
                </div>
                <div class="ic-svg-wrapper" id="ic-svg-container">
                  <!-- SVG 圖形動態注入 -->
                </div>

                <!-- 腳位顏色圖例 (Legend) -->
                <div class="ic-pin-legend">
                  <span class="legend-item"><i class="legend-dot dot-vcc"></i>電源 (VCC)</span>
                  <span class="legend-item"><i class="legend-dot dot-gnd"></i>接地 (GND)</span>
                  <span class="legend-item"><i class="legend-dot dot-in"></i>輸入 (Input)</span>
                  <span class="legend-item"><i class="legend-dot dot-out"></i>輸出 (Output)</span>
                  <span class="legend-item"><i class="legend-dot dot-ctrl"></i>控制/時鐘</span>
                </div>
              </div>

              <!-- 右側：詳細腳位功能清單 -->
              <div class="ic-table-card">
                <div class="card-subtitle-bar">
                  <span>接腳功能定義表</span>
                  <span id="ic-active-pin-badge" class="active-pin-badge" style="display: none;">已選取第 1 腳</span>
                </div>
                <div class="ic-table-scroll-wrap">
                  <table class="ic-pins-table" id="ic-pins-table">
                    <thead>
                      <tr>
                        <th style="width: 55px;">Pin #</th>
                        <th style="width: 85px;">名稱</th>
                        <th style="width: 85px;">類型</th>
                        <th>功能說明</th>
                      </tr>
                    </thead>
                    <tbody id="ic-pins-tbody">
                      <!-- 動態填入接腳資料 -->
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <!-- 底部兩大資訊區：實習避坑指南 + 典型應用 -->
            <div class="ic-info-sections">
              <!-- 1. 實驗課避坑指南 (極高實用價值) -->
              <div class="ic-pitfalls-box">
                <div class="pitfalls-header">
                  <span class="pitfalls-icon">⚠️</span>
                  <h4>實驗課常見翻車雷點 / 實務避坑指南</h4>
                </div>
                <ul class="pitfalls-list" id="ic-pitfalls-list">
                  <!-- 動態注入避坑項目 -->
                </ul>
              </div>

              <!-- 2. 典型應用電路提示 -->
              <div class="ic-apps-box">
                <div class="apps-header">
                  <span class="apps-icon">💡</span>
                  <h4>典型實習專案與應用電路</h4>
                </div>
                <div class="apps-tags-wrap" id="ic-apps-wrap">
                  <!-- 動態注入應用標籤 -->
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      this.populateDropdown();
    },

    /**
     * 填充下拉選單選項 (依分類分組 optgroup)
     */
    populateDropdown() {
      const selectEl = this.container.querySelector('#ic-select-dropdown');
      if (!selectEl || !window.IcDatabase) return;

      selectEl.innerHTML = '';

      // 取得符合當前分類與搜尋的晶片
      const chips = window.IcDatabase.search(this.searchQuery, this.selectedCategory);

      if (chips.length === 0) {
        selectEl.innerHTML = '<option value="">無符合之晶片</option>';
        return;
      }

      // 依分類進行分組
      const groups = {};
      chips.forEach(c => {
        const catKey = c.category || 'other';
        if (!groups[catKey]) groups[catKey] = [];
        groups[catKey].push(c);
      });

      Object.keys(groups).forEach(catKey => {
        const catObj = window.IcDatabase.categories.find(k => k.id === catKey);
        const optgroup = document.createElement('optgroup');
        optgroup.label = catObj ? catObj.name : catKey;

        groups[catKey].forEach(c => {
          const opt = document.createElement('option');
          opt.value = c.id;
          opt.textContent = `${c.partNumber} - ${c.name}`;
          if (c.id === this.selectedChipId) {
            opt.selected = true;
          }
          optgroup.appendChild(opt);
        });

        selectEl.appendChild(optgroup);
      });
    },

    bindEvents() {
      const searchInput = this.container.querySelector('#ic-search-input');
      const searchClear = this.container.querySelector('#ic-search-clear');
      const selectDropdown = this.container.querySelector('#ic-select-dropdown');
      const catPills = this.container.querySelectorAll('.category-pill');

      // 搜尋框即時輸入
      if (searchInput) {
        searchInput.addEventListener('input', (e) => {
          this.searchQuery = e.target.value.trim();
          if (searchClear) {
            searchClear.style.display = this.searchQuery ? 'block' : 'none';
          }
          this.filterChips();
        });
      }

      // 清除搜尋按鈕
      if (searchClear && searchInput) {
        searchClear.addEventListener('click', () => {
          searchInput.value = '';
          this.searchQuery = '';
          searchClear.style.display = 'none';
          this.filterChips();
          searchInput.focus();
        });
      }

      // 下拉選單變更
      if (selectDropdown) {
        selectDropdown.addEventListener('change', (e) => {
          if (e.target.value) {
            this.selectedChipId = e.target.value;
            this.activePinNum = null;
            this.updateDisplay();
          }
        });
      }

      // 分類標籤點選
      catPills.forEach(pill => {
        pill.addEventListener('click', () => {
          const cat = pill.dataset.cat;
          if (cat === this.selectedCategory) return;
          this.selectedCategory = cat;

          catPills.forEach(p => p.classList.remove('active'));
          pill.classList.add('active');

          this.filterChips();
        });
      });
    },

    /**
     * 依搜尋與分類過濾晶片清單
     */
    filterChips() {
      if (!window.IcDatabase) return;
      const matchedChips = window.IcDatabase.search(this.searchQuery, this.selectedCategory);
      
      const emptyEl = this.container.querySelector('#ic-empty-result');
      const contentEl = this.container.querySelector('#ic-content-area');

      if (matchedChips.length === 0) {
        if (emptyEl) emptyEl.style.display = 'block';
        if (contentEl) contentEl.style.display = 'none';
        this.populateDropdown();
        return;
      }

      if (emptyEl) emptyEl.style.display = 'none';
      if (contentEl) contentEl.style.display = 'block';

      // 若目前選取的晶片不在過濾結果中，自動選中結果的第一顆
      const stillInList = matchedChips.some(c => c.id === this.selectedChipId);
      if (!stillInList && matchedChips.length > 0) {
        this.selectedChipId = matchedChips[0].id;
      }

      this.populateDropdown();
      this.updateDisplay();
    },

    /**
     * 更新主內容顯示
     */
    updateDisplay() {
      if (!window.IcDatabase) return;
      const chip = window.IcDatabase.getById(this.selectedChipId) || window.IcDatabase.chips[0];
      if (!chip) return;

      // 1. 更新頂部標題與規格標籤
      const partEl = this.container.querySelector('#ic-display-part');
      const nameEl = this.container.querySelector('#ic-display-name');
      const pkgTag = this.container.querySelector('#ic-tag-package');
      const voltTag = this.container.querySelector('#ic-tag-voltage');
      const catTag = this.container.querySelector('#ic-tag-category');
      const summaryEl = this.container.querySelector('#ic-display-summary');

      if (partEl) partEl.textContent = chip.partNumber;
      if (nameEl) nameEl.textContent = chip.name;
      if (pkgTag) pkgTag.textContent = `封裝: ${chip.package}`;
      if (voltTag) voltTag.textContent = `電壓: ${chip.voltageRange}`;
      if (catTag) {
        const catObj = window.IcDatabase.categories.find(c => c.id === chip.category);
        catTag.textContent = catObj ? catObj.name : chip.category;
      }
      if (summaryEl) summaryEl.textContent = chip.summary;

      // 2. 渲染 SVG 晶片圖
      this.renderChipSvg(chip);

      // 3. 渲染腳位表格
      this.renderPinsTable(chip);

      // 4. 渲染實習避坑指南
      const pitfallsList = this.container.querySelector('#ic-pitfalls-list');
      if (pitfallsList) {
        pitfallsList.innerHTML = chip.pitfalls.map(p => `
          <li class="pitfall-item">
            <span class="pitfall-text">${this.formatPitfallText(p)}</span>
          </li>
        `).join('');
      }

      // 5. 渲染典型應用電路標籤
      const appsWrap = this.container.querySelector('#ic-apps-wrap');
      if (appsWrap) {
        appsWrap.innerHTML = chip.applications.map(app => `
          <span class="app-tag-pill">${app}</span>
        `).join('');
      }

      // 同步下拉選單
      const selectDropdown = this.container.querySelector('#ic-select-dropdown');
      if (selectDropdown && selectDropdown.value !== chip.id) {
        selectDropdown.value = chip.id;
      }
    },

    /**
     * 格式化避坑文字，將【】內的標題加強高亮
     */
    formatPitfallText(text) {
      return text.replace(/【(.*?)】/g, '<strong>【$1】</strong>');
    },

    /**
     * 渲染擬真 SVG 晶片圖 (支援 DIP 系列與 TO-220 系列)
     */
    renderChipSvg(chip) {
      const container = this.container.querySelector('#ic-svg-container');
      if (!container) return;

      if (chip.packageType === 'to220') {
        this.renderTo220Svg(container, chip);
      } else {
        this.renderDipSvg(container, chip);
      }
    },

    /**
     * 繪製 DIP 雙列直插式晶片 SVG (DIP-4, DIP-8, DIP-14, DIP-16, DIP-20)
     */
    renderDipSvg(container, chip) {
      const pinCount = chip.pinCount;
      const pinsPerSide = pinCount / 2;

      // 晶片主體動態高度與寬度
      const pinSpacing = 36;
      const chipTopPad = 40;
      const chipHeight = chipTopPad * 2 + (pinsPerSide - 1) * pinSpacing;
      const chipWidth = 140;
      const leadLength = 48;

      const totalSvgWidth = chipWidth + leadLength * 2 + 160; // 兩側預留文字空間
      const totalSvgHeight = chipHeight + 40;

      const chipX = totalSvgWidth / 2 - chipWidth / 2;
      const chipY = 20;

      // 繪製兩側引腳與信號標籤
      let leadsSvg = '';

      chip.pins.forEach((p, idx) => {
        const isLeft = (idx < pinsPerSide);
        const sideIdx = isLeft ? idx : (pinCount - 1 - idx);
        const y = chipY + chipTopPad + sideIdx * pinSpacing;

        const pinColor = this.getPinTypeColor(p.type);
        const isHovered = (this.activePinNum === p.num);

        if (isLeft) {
          // 左側引腳 (Pin 1 ~ Pin N/2)
          const leadX = chipX - leadLength;
          leadsSvg += `
            <g class="svg-pin-group ${isHovered ? 'hovered' : ''}" data-pin="${p.num}" style="cursor: pointer;">
              <!-- 金屬引腳本體 -->
              <rect x="${leadX}" y="${y - 4}" width="${leadLength}" height="8" rx="2" fill="url(#ic-lead-gradient)" stroke="#94a3b8" stroke-width="0.5" />
              <!-- 接腳端點彩色圓點與編號 -->
              <circle cx="${leadX - 10}" cy="${y}" r="9" fill="${pinColor}" />
              <text x="${leadX - 10}" y="${y + 3.5}" text-anchor="middle" font-size="9" font-weight="800" fill="#ffffff">${p.num}</text>
              <!-- 接腳名稱標籤 -->
              <text x="${leadX - 24}" y="${y + 4}" text-anchor="end" font-size="12" font-family="'JetBrains Mono', monospace" font-weight="700" fill="${pinColor}">${p.name}</text>
            </g>
          `;
        } else {
          // 右側引腳 (Pin N/2+1 ~ Pin N)
          const leadX = chipX + chipWidth;
          leadsSvg += `
            <g class="svg-pin-group ${isHovered ? 'hovered' : ''}" data-pin="${p.num}" style="cursor: pointer;">
              <!-- 金屬引腳本體 -->
              <rect x="${leadX}" y="${y - 4}" width="${leadLength}" height="8" rx="2" fill="url(#ic-lead-gradient)" stroke="#94a3b8" stroke-width="0.5" />
              <!-- 接腳端點彩色圓點與編號 -->
              <circle cx="${leadX + leadLength + 10}" cy="${y}" r="9" fill="${pinColor}" />
              <text x="${leadX + leadLength + 10}" y="${y + 3.5}" text-anchor="middle" font-size="9" font-weight="800" fill="#ffffff">${p.num}</text>
              <!-- 接腳名稱標籤 -->
              <text x="${leadX + leadLength + 24}" y="${y + 4}" text-anchor="start" font-size="12" font-family="'JetBrains Mono', monospace" font-weight="700" fill="${pinColor}">${p.name}</text>
            </g>
          `;
        }
      });

      const svgHtml = `
        <svg viewBox="0 0 ${totalSvgWidth} ${totalSvgHeight}" class="ic-chip-svg" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <!-- 金屬引腳金屬光澤漸層 -->
            <linearGradient id="ic-lead-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#cbd5e1" />
              <stop offset="35%" stop-color="#f8fafc" />
              <stop offset="70%" stop-color="#94a3b8" />
              <stop offset="100%" stop-color="#64748b" />
            </linearGradient>

            <!-- 晶片環氧樹脂本體暗黑科技質感漸層 -->
            <linearGradient id="ic-body-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#2d3748" />
              <stop offset="50%" stop-color="#1a202c" />
              <stop offset="100%" stop-color="#111827" />
            </linearGradient>

            <!-- 陰影濾鏡 -->
            <filter id="ic-shadow" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#4a3728" flood-opacity="0.25"/>
            </filter>
          </defs>

          <!-- 引腳群組 -->
          ${leadsSvg}

          <!-- 晶片黑色塑料主體 -->
          <g filter="url(#ic-shadow)">
            <rect x="${chipX}" y="${chipY}" width="${chipWidth}" height="${chipHeight}" rx="8" fill="url(#ic-body-gradient)" stroke="#475569" stroke-width="1.5" />
            
            <!-- 頂部防呆半圓缺口 (Notch) -->
            <path d="M ${chipX + chipWidth / 2 - 14},${chipY} A 14,14 0 0,0 ${chipX + chipWidth / 2 + 14},${chipY}" fill="#111827" stroke="#475569" stroke-width="1" />
            
            <!-- 第 1 腳識別小圓點 (Pin 1 Dot Marker) -->
            <circle cx="${chipX + 16}" cy="${chipY + 20}" r="4.5" fill="#475569" opacity="0.8" />

            <!-- 晶片絲印印刷字樣 -->
            <text x="${chipX + chipWidth / 2}" y="${chipY + chipHeight / 2 - 8}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="14" font-weight="800" fill="#e2e8f0" letter-spacing="1.5">${chip.partNumber.split('/')[0]}</text>
            <text x="${chipX + chipWidth / 2}" y="${chipY + chipHeight / 2 + 12}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="9" font-weight="600" fill="#94a3b8" letter-spacing="0.5">${chip.package}</text>
          </g>
        </svg>
      `;

      container.innerHTML = svgHtml;
      this.bindSvgInteractions(container);
    },

    /**
     * 繪製 TO-220 三端穩壓外觀 (LM7805 / LM7905 / LM317)
     */
    renderTo220Svg(container, chip) {
      const svgWidth = 380;
      const svgHeight = 240;

      const bodyWidth = 140;
      const bodyHeight = 110;
      const bodyX = svgWidth / 2 - bodyWidth / 2;
      const bodyY = 45;

      const pin1Color = this.getPinTypeColor(chip.pins[0].type);
      const pin2Color = this.getPinTypeColor(chip.pins[1].type);
      const pin3Color = this.getPinTypeColor(chip.pins[2].type);

      const isP1 = (this.activePinNum === 1);
      const isP2 = (this.activePinNum === 2);
      const isP3 = (this.activePinNum === 3);

      const svgHtml = `
        <svg viewBox="0 0 ${svgWidth} ${svgHeight}" class="ic-chip-svg" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <!-- 金屬散熱片光澤 -->
            <linearGradient id="to220-tab-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#e2e8f0" />
              <stop offset="40%" stop-color="#cbd5e1" />
              <stop offset="80%" stop-color="#94a3b8" />
              <stop offset="100%" stop-color="#64748b" />
            </linearGradient>

            <!-- 塑料封裝體漸層 -->
            <linearGradient id="to220-body-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#334155" />
              <stop offset="25%" stop-color="#1e293b" />
              <stop offset="100%" stop-color="#0f172a" />
            </linearGradient>

            <filter id="to220-shadow" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#4a3728" flood-opacity="0.25"/>
            </filter>
          </defs>

          <!-- 頂部金屬散熱片 (Heatsink Tab) 與螺絲固定孔 -->
          <g filter="url(#to220-shadow)">
            <rect x="${bodyX + 5}" y="15" width="${bodyWidth - 10}" height="45" rx="3" fill="url(#to220-tab-gradient)" stroke="#64748b" stroke-width="1" />
            <!-- 螺絲孔 -->
            <circle cx="${svgWidth / 2}" cy="35" r="10" fill="#f7f4ec" stroke="#64748b" stroke-width="1.5" />
          </g>

          <!-- 底部三根直插金屬引腳 -->
          <!-- Pin 1 -->
          <g class="svg-pin-group ${isP1 ? 'hovered' : ''}" data-pin="1" style="cursor: pointer;">
            <rect x="${bodyX + 25}" y="${bodyY + bodyHeight}" width="12" height="55" rx="2" fill="url(#ic-lead-gradient)" stroke="#94a3b8" stroke-width="0.5" />
            <circle cx="${bodyX + 31}" cy="${bodyY + bodyHeight + 66}" r="9" fill="${pin1Color}" />
            <text x="${bodyX + 31}" y="${bodyY + bodyHeight + 69.5}" text-anchor="middle" font-size="9" font-weight="800" fill="#ffffff">1</text>
            <text x="${bodyX + 31}" y="${bodyY + bodyHeight + 88}" text-anchor="middle" font-size="11" font-family="'JetBrains Mono', monospace" font-weight="800" fill="${pin1Color}">${chip.pins[0].name}</text>
          </g>

          <!-- Pin 2 -->
          <g class="svg-pin-group ${isP2 ? 'hovered' : ''}" data-pin="2" style="cursor: pointer;">
            <rect x="${bodyX + 64}" y="${bodyY + bodyHeight}" width="12" height="55" rx="2" fill="url(#ic-lead-gradient)" stroke="#94a3b8" stroke-width="0.5" />
            <circle cx="${bodyX + 70}" cy="${bodyY + bodyHeight + 66}" r="9" fill="${pin2Color}" />
            <text x="${bodyX + 70}" y="${bodyY + bodyHeight + 69.5}" text-anchor="middle" font-size="9" font-weight="800" fill="#ffffff">2</text>
            <text x="${bodyX + 70}" y="${bodyY + bodyHeight + 88}" text-anchor="middle" font-size="11" font-family="'JetBrains Mono', monospace" font-weight="800" fill="${pin2Color}">${chip.pins[1].name}</text>
          </g>

          <!-- Pin 3 -->
          <g class="svg-pin-group ${isP3 ? 'hovered' : ''}" data-pin="3" style="cursor: pointer;">
            <rect x="${bodyX + 103}" y="${bodyY + bodyHeight}" width="12" height="55" rx="2" fill="url(#ic-lead-gradient)" stroke="#94a3b8" stroke-width="0.5" />
            <circle cx="${bodyX + 109}" cy="${bodyY + bodyHeight + 66}" r="9" fill="${pin3Color}" />
            <text x="${bodyX + 109}" y="${bodyY + bodyHeight + 69.5}" text-anchor="middle" font-size="9" font-weight="800" fill="#ffffff">3</text>
            <text x="${bodyX + 109}" y="${bodyY + bodyHeight + 88}" text-anchor="middle" font-size="11" font-family="'JetBrains Mono', monospace" font-weight="800" fill="${pin3Color}">${chip.pins[2].name}</text>
          </g>

          <!-- 塑料黑色本體 (主體覆蓋在金屬片上方) -->
          <g filter="url(#to220-shadow)">
            <rect x="${bodyX}" y="${bodyY}" width="${bodyWidth}" height="${bodyHeight}" rx="4" fill="url(#to220-body-gradient)" stroke="#475569" stroke-width="1.5" />
            
            <!-- 表面斜角切痕 -->
            <polygon points="${bodyX},${bodyY} ${bodyX + 15},${bodyY} ${bodyX},${bodyY + 15}" fill="#1e293b" />
            <polygon points="${bodyX + bodyWidth},${bodyY} ${bodyX + bodyWidth - 15},${bodyY} ${bodyX + bodyWidth},${bodyY + 15}" fill="#1e293b" />

            <!-- 絲印型號 -->
            <text x="${svgWidth / 2}" y="${bodyY + 45}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="15" font-weight="900" fill="#f8fafc" letter-spacing="1">${chip.partNumber.split('/')[0]}</text>
            <text x="${svgWidth / 2}" y="${bodyY + 68}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="10" font-weight="600" fill="#94a3b8">TO-220 REGULATOR</text>
          </g>
        </svg>
      `;

      container.innerHTML = svgHtml;
      this.bindSvgInteractions(container);
    },

    /**
     * 綁定 SVG 接腳點選與懸停互動
     */
    bindSvgInteractions(container) {
      const pinGroups = container.querySelectorAll('.svg-pin-group');
      pinGroups.forEach(group => {
        const pinNum = parseInt(group.dataset.pin, 10);

        group.addEventListener('mouseenter', () => {
          this.highlightPin(pinNum);
        });

        group.addEventListener('mouseleave', () => {
          this.highlightPin(null);
        });

        group.addEventListener('click', () => {
          this.highlightPin(pinNum, true);
        });
      });
    },

    /**
     * 高亮指定接腳 (SVG 與 表格同步)
     */
    highlightPin(pinNum, scrollIntoView = false) {
      this.activePinNum = pinNum;

      // 1. 更新 SVG 群組樣式
      const svgGroups = this.container.querySelectorAll('.svg-pin-group');
      svgGroups.forEach(g => {
        if (pinNum !== null && parseInt(g.dataset.pin, 10) === pinNum) {
          g.classList.add('hovered');
        } else {
          g.classList.remove('hovered');
        }
      });

      // 2. 更新表格列樣式
      const rows = this.container.querySelectorAll('.ic-pin-row');
      rows.forEach(r => {
        if (pinNum !== null && parseInt(r.dataset.pin, 10) === pinNum) {
          r.classList.add('highlight-row');
          if (scrollIntoView) {
            r.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        } else {
          r.classList.remove('highlight-row');
        }
      });

      // 3. 更新上方選取徽章
      const activeBadge = this.container.querySelector('#ic-active-pin-badge');
      if (activeBadge) {
        if (pinNum !== null) {
          activeBadge.textContent = `第 ${pinNum} 腳已鎖定`;
          activeBadge.style.display = 'inline-block';
        } else {
          activeBadge.style.display = 'none';
        }
      }
    },

    /**
     * 渲染接腳表格
     */
    renderPinsTable(chip) {
      const tbody = this.container.querySelector('#ic-pins-tbody');
      if (!tbody) return;

      tbody.innerHTML = chip.pins.map(p => {
        const typeInfo = this.getPinTypeBadge(p.type);
        const isHovered = (this.activePinNum === p.num);

        return `
          <tr class="ic-pin-row ${isHovered ? 'highlight-row' : ''}" data-pin="${p.num}">
            <td class="col-num font-mono"><strong>#${p.num}</strong></td>
            <td class="col-name font-mono"><strong>${p.name}</strong></td>
            <td class="col-type"><span class="pin-type-pill ${typeInfo.className}">${typeInfo.label}</span></td>
            <td class="col-desc">${p.desc}</td>
          </tr>
        `;
      }).join('');

      // 表格列懸停連動
      tbody.querySelectorAll('.ic-pin-row').forEach(row => {
        const pinNum = parseInt(row.dataset.pin, 10);
        row.addEventListener('mouseenter', () => {
          this.highlightPin(pinNum);
        });
        row.addEventListener('mouseleave', () => {
          this.highlightPin(null);
        });
      });
    },

    getPinTypeColor(type) {
      switch (type) {
        case 'power-vcc': return '#dc2626'; // 紅色
        case 'power-ground': return '#334155'; // 深藍灰/黑
        case 'input': return '#2563eb'; // 藍色
        case 'output': return '#059669'; // 綠色
        case 'control': return '#d97706'; // 琥珀金/橘色
        case 'passive': default: return '#78716c'; // 灰色
      }
    },

    getPinTypeBadge(type) {
      switch (type) {
        case 'power-vcc': return { label: '電源正', className: 'type-vcc' };
        case 'power-ground': return { label: '接地', className: 'type-gnd' };
        case 'input': return { label: '輸入', className: 'type-in' };
        case 'output': return { label: '輸出', className: 'type-out' };
        case 'control': return { label: '控制', className: 'type-ctrl' };
        case 'passive': default: return { label: '被動/空', className: 'type-passive' };
      }
    }
  };

  // 註冊至全域 App
  window.App.register(IcPinoutModule);
})();
