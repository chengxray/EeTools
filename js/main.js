/**
 * main.js
 * 核心應用控制器與模組註冊中心 (Module Registry)
 * 職責：
 * 1. 模組註冊表管理 (App.register, App.modules)
 * 2. 側邊欄動態選單生成與點擊切換 (SPA 路由)
 * 3. 模組生命週期調度 (mount / unmount)
 * 4. 響應式佈局控制 (Mobile Drawer / Hamburger)
 * 5. 保證無儲存記憶 (重新整理保持初始乾淨狀態)
 */

(function() {
  'use strict';

  const App = {
    // 模組註冊清單（陣列儲存所有已註冊模組之規格與實作）
    modules: [],
    
    // 當前啟用的模組 ID
    activeModuleId: null,

    // 當前掛載的模組實例
    activeModule: null,

    // DOM 元素快取
    elements: {
      sidebarNav: null,
      contentArea: null,
      pageTitle: null,
      pageSubtitle: null,
      sidebarToggleBtn: null,
      sidebar: null,
      sidebarOverlay: null
    },

    /**
     * 註冊一個新模組
     * 未來擴充只需編寫模組並呼叫 App.register(moduleConfig)
     * @param {Object} moduleConfig 模組設定物件
     * 規格要求：
     *   - id: {string} 唯一識別字串
     *   - name: {string} 模組中文標題
     *   - subtitle: {string} 模組副標題或功能摘要
     *   - icon: {string} SVG 圖示字串
     *   - category: {string} 所屬分類（例如：被動元件、電路計算）
     *   - mount: {function(container)} 渲染並啟動模組
     *   - unmount: {function()} 可選，銷毀與清理資源
     */
    register(moduleConfig) {
      if (!moduleConfig || !moduleConfig.id) {
        console.error('註冊模組失敗：缺少有效 id', moduleConfig);
        return;
      }
      
      // 避免重複註冊
      const existingIndex = this.modules.findIndex(m => m.id === moduleConfig.id);
      if (existingIndex !== -1) {
        this.modules[existingIndex] = moduleConfig;
      } else {
        this.modules.push(moduleConfig);
      }
    },

    /**
     * 初始化主程式
     */
    init() {
      // 綁定主要 DOM
      this.elements.sidebarNav = document.getElementById('sidebar-nav');
      this.elements.contentArea = document.getElementById('main-content');
      this.elements.pageTitle = document.getElementById('header-title');
      this.elements.pageSubtitle = document.getElementById('header-subtitle');
      this.elements.sidebarToggleBtn = document.getElementById('sidebar-toggle');
      this.elements.sidebar = document.getElementById('app-sidebar');
      this.elements.sidebarOverlay = document.getElementById('sidebar-overlay');

      // 初始化 RWD 手機版漢堡選單互動
      this.setupMobileMenu();

      // 渲染左側選單
      this.renderSidebar();

      // 預設啟用第一個模組
      if (this.modules.length > 0) {
        this.switchModule(this.modules[0].id);
      } else {
        this.elements.contentArea.innerHTML = `
          <div class="empty-state">
            <h3>尚未載入任何計算模組</h3>
            <p>請檢查模組檔案是否已正確引入。</p>
          </div>
        `;
      }

      console.log('電子零件計算機核心初始化完成，共載入模組數：', this.modules.length);
    },

    /**
     * 動態生成左側邊欄模組項目
     */
    renderSidebar() {
      if (!this.elements.sidebarNav) return;
      this.elements.sidebarNav.innerHTML = '';

      // 依分類組織模組
      const categories = {};
      this.modules.forEach(mod => {
        const cat = mod.category || '通用工具';
        if (!categories[cat]) categories[cat] = [];
        categories[cat].push(mod);
      });

      Object.keys(categories).forEach(catName => {
        const groupEl = document.createElement('div');
        groupEl.className = 'nav-group';

        const titleEl = document.createElement('div');
        titleEl.className = 'nav-group-title';
        titleEl.textContent = catName;
        groupEl.appendChild(titleEl);

        const listEl = document.createElement('ul');
        listEl.className = 'nav-list';

        categories[catName].forEach(mod => {
          const itemEl = document.createElement('li');
          itemEl.className = 'nav-item';
          itemEl.dataset.moduleId = mod.id;

          itemEl.innerHTML = `
            <button class="nav-button" type="button" id="nav-btn-${mod.id}">
              <span class="nav-icon">${mod.icon || this.getDefaultIcon()}</span>
              <span class="nav-label-wrap">
                <span class="nav-label">${mod.name}</span>
                <span class="nav-sub">${mod.subtitle || ''}</span>
              </span>
            </button>
          `;

          itemEl.querySelector('button').addEventListener('click', () => {
            this.switchModule(mod.id);
            // 手機版點擊後自動收起側邊欄
            this.closeMobileSidebar();
          });

          listEl.appendChild(itemEl);
        });

        groupEl.appendChild(listEl);
        this.elements.sidebarNav.appendChild(groupEl);
      });
    },

    /**
     * 切換主內容顯示之模組
     * @param {string} moduleId 目標模組 ID
     */
    switchModule(moduleId) {
      if (this.activeModuleId === moduleId && this.activeModule) {
        return; // 已在此模組，無需重複切換
      }

      const targetMod = this.modules.find(m => m.id === moduleId);
      if (!targetMod) {
        console.error(`找不到模組 ID: ${moduleId}`);
        return;
      }

      // 1. 若有舊模組，先呼叫其卸載函式 unmount() 釋放資源
      if (this.activeModule && typeof this.activeModule.unmount === 'function') {
        try {
          this.activeModule.unmount();
        } catch (err) {
          console.warn('模組 unmount 過程發生錯誤:', err);
        }
      }

      // 2. 更新當前狀態
      this.activeModuleId = moduleId;
      this.activeModule = targetMod;

      // 3. 更新側邊欄按鈕啟用 (active) 狀態樣式
      document.querySelectorAll('.nav-item').forEach(el => {
        if (el.dataset.moduleId === moduleId) {
          el.classList.add('active');
        } else {
          el.classList.remove('active');
        }
      });

      // 4. 更新頂部標題
      if (this.elements.pageTitle) {
        this.elements.pageTitle.textContent = targetMod.name;
      }
      if (this.elements.pageSubtitle) {
        this.elements.pageSubtitle.textContent = targetMod.subtitle || '';
      }

      // 5. 清空容器並呼叫目標模組之 mount() 函式渲染新介面
      if (this.elements.contentArea) {
        this.elements.contentArea.innerHTML = '';
        
        // 建立模組的專屬掛載容器
        const moduleContainer = document.createElement('div');
        moduleContainer.className = `module-container module-${targetMod.id}`;
        this.elements.contentArea.appendChild(moduleContainer);

        try {
          if (typeof targetMod.mount === 'function') {
            targetMod.mount(moduleContainer);
          } else if (typeof targetMod.init === 'function') {
            targetMod.init(moduleContainer);
          } else {
            moduleContainer.innerHTML = `<div class="error-box">模組 ${targetMod.name} 尚未實作 mount() 介面。</div>`;
          }
        } catch (err) {
          console.error(`模組 ${targetMod.id} 渲染時發生例外錯誤:`, err);
          moduleContainer.innerHTML = `
            <div class="error-box">
              <h4>模組加載異常</h4>
              <p>${err.message}</p>
            </div>
          `;
        }
      }
    },

    /**
     * 手機版側邊欄控制
     */
    setupMobileMenu() {
      if (this.elements.sidebarToggleBtn) {
        this.elements.sidebarToggleBtn.addEventListener('click', () => {
          this.toggleMobileSidebar();
        });
      }

      if (this.elements.sidebarOverlay) {
        this.elements.sidebarOverlay.addEventListener('click', () => {
          this.closeMobileSidebar();
        });
      }

      // 監聽鍵盤 ESC 關閉側邊欄
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          this.closeMobileSidebar();
        }
      });
    },

    toggleMobileSidebar() {
      if (!this.elements.sidebar) return;
      const isOpen = this.elements.sidebar.classList.contains('open');
      if (isOpen) {
        this.closeMobileSidebar();
      } else {
        this.openMobileSidebar();
      }
    },

    openMobileSidebar() {
      if (this.elements.sidebar) this.elements.sidebar.classList.add('open');
      if (this.elements.sidebarOverlay) this.elements.sidebarOverlay.classList.add('visible');
      document.body.classList.add('sidebar-active');
    },

    closeMobileSidebar() {
      if (this.elements.sidebar) this.elements.sidebar.classList.remove('open');
      if (this.elements.sidebarOverlay) this.elements.sidebarOverlay.classList.remove('visible');
      document.body.classList.remove('sidebar-active');
    },

    getDefaultIcon() {
      return `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="16"></line>
          <line x1="8" y1="12" x2="16" y2="12"></line>
        </svg>
      `;
    }
  };

  // 掛載至全域
  window.App = App;
})();
