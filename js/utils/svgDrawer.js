/**
 * svgDrawer.js
 * 通用軸向電子元件 (電阻、電感等) SVG 色環繪圖輔助工具
 * 負責金屬引腳、不同元件本體外觀 (電阻/電感) 以及動態立體色環之繪製，提供跨模組共用
 */

const SvgDrawer = {
  /**
   * 繪製軸向元件之 SVG 示意圖
   * @param {Object} options 繪製設定
   * @param {HTMLElement} options.container 掛載容器
   * @param {Array<Object>} options.colors 顏色物件陣列 (來自 colorCodeData)
   * @param {string} options.type 元件型態: 'resistor' (電阻) 或 'inductor' (電感)
   * @param {number} [options.totalBands] 總環數 (預設為 colors.length)
   */
  drawComponentSvg(options) {
    const { container, colors, type = 'resistor' } = options;
    if (!container || !Array.isArray(colors)) return;

    const totalBands = options.totalBands || colors.length;
    if (totalBands < 3) return;

    // 色環幾何 X 座標位置計算 (主體寬度約在 150 ~ 450 之間)
    let bandPositions = [];
    if (totalBands === 4) {
      // 4 環 (前兩碼, 倍率, 誤差)
      bandPositions = [190, 230, 270, 390];
    } else if (totalBands === 5) {
      // 5 環 (前三碼, 倍率, 誤差)
      bandPositions = [185, 215, 245, 295, 395];
    } else if (totalBands === 6) {
      // 6 環 (前三碼, 倍率, 誤差, 溫飄)
      bandPositions = [180, 210, 240, 280, 370, 405];
    } else {
      // 泛用平均分佈
      const step = 240 / (totalBands + 1);
      for (let i = 0; i < totalBands; i++) {
        bandPositions.push(180 + i * step);
      }
    }

    // 生成色環 SVG 標籤
    const bandsSvg = colors.map((c, i) => {
      const x = bandPositions[i] || (180 + i * 38);
      const colorHex = c ? c.hex : '#999999';
      const isMetallic = (c && (c.id === 'gold' || c.id === 'silver'));
      const width = (i === totalBands - 1 || isMetallic) ? 15 : 13;

      return `
        <g class="svg-band-group" data-band-index="${i + 1}">
          <!-- 色環主體與陰影 -->
          <rect x="${x}" y="36" width="${width}" height="68" rx="2" fill="${colorHex}" filter="url(#band-glow)" />
          <!-- 立體圓柱高光 -->
          <rect x="${x}" y="36" width="${width}" height="68" rx="2" fill="url(#band-highlight)" opacity="0.45" />
          <!-- 色環文字標註 (名稱與順序) -->
          <text x="${x + width / 2}" y="124" text-anchor="middle" font-size="11" font-weight="700" fill="#44403c">${c ? c.name : ''}</text>
          <text x="${x + width / 2}" y="138" text-anchor="middle" font-size="9" font-weight="600" fill="#78716c">${i + 1}</text>
        </g>
      `;
    }).join('');

    // 根據元件類型決定外殼形貌與漸層色彩
    const isInductor = (type === 'inductor');
    const bodyGradientId = isInductor ? 'inductor-body-gradient' : 'resistor-body-gradient';

    // 電阻：經典碳膜電阻米黃/象牙色漸層
    // 電感：經典模壓色碼電感水藍綠色 (Teal / Sea Green) 漸層
    const bodyGradientsSvg = isInductor ? `
      <linearGradient id="inductor-body-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#80cbc4" />
        <stop offset="18%" stop-color="#b2dfdb" />
        <stop offset="45%" stop-color="#4db6ac" />
        <stop offset="85%" stop-color="#00897b" />
        <stop offset="100%" stop-color="#00695c" />
      </linearGradient>
    ` : `
      <linearGradient id="resistor-body-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#f7efe0" />
        <stop offset="18%" stop-color="#fffdf8" />
        <stop offset="45%" stop-color="#ebd9bd" />
        <stop offset="85%" stop-color="#d6c09b" />
        <stop offset="100%" stop-color="#c2a980" />
      </linearGradient>
    `;

    // 本體幾何形狀：電阻為經典凸端，電感為略帶紡錘狀微凹腰身與雙端凸環 (Axial Molded Choke)
    const bodyPathSvg = isInductor ? `
      <!-- 模壓電感主體 (稍具弧度之圓柱腰身) -->
      <path d="
        M 152,70
        C 152,44 168,36 182,36
        L 418,36
        C 432,36 448,44 448,70
        C 448,96 432,104 418,104
        L 182,104
        C 168,104 152,96 152,70
        Z"
        fill="url(#${bodyGradientId})"
      />
      <!-- 電感端蓋凸環 -->
      <rect x="150" y="33" width="22" height="74" rx="8" fill="url(#${bodyGradientId})" />
      <rect x="428" y="33" width="22" height="74" rx="8" fill="url(#${bodyGradientId})" />
      <!-- 電感中心微凹腰身線圈質感修飾 -->
      <line x1="172" y1="36" x2="172" y2="104" stroke="#004d40" stroke-width="2" opacity="0.3" />
      <line x1="428" y1="36" x2="428" y2="104" stroke="#004d40" stroke-width="2" opacity="0.3" />
    ` : `
      <!-- 電阻經典圓球冠輪廓 -->
      <path d="
        M 150,70
        C 150,45 165,36 180,36
        L 420,36
        C 435,36 450,45 450,70
        C 450,95 435,104 420,104
        L 180,104
        C 165,104 150,95 150,70
        Z"
        fill="url(#${bodyGradientId})"
      />
      <rect x="150" y="32" width="22" height="76" rx="10" fill="url(#${bodyGradientId})" />
      <rect x="428" y="32" width="22" height="76" rx="10" fill="url(#${bodyGradientId})" />
    `;

    const svgHtml = `
      <svg viewBox="0 0 600 155" class="component-svg ${type}-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <!-- 金屬引腳漸層 -->
          <linearGradient id="lead-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#b0bec5" />
            <stop offset="30%" stop-color="#eceff1" />
            <stop offset="70%" stop-color="#90a4ae" />
            <stop offset="100%" stop-color="#607d8b" />
          </linearGradient>

          <!-- 元件本體漸層 -->
          ${bodyGradientsSvg}

          <!-- 色環立體圓柱反射漸層 -->
          <linearGradient id="band-highlight" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#000000" stop-opacity="0.5" />
            <stop offset="25%" stop-color="#ffffff" stop-opacity="0.6" />
            <stop offset="50%" stop-color="#ffffff" stop-opacity="0.1" />
            <stop offset="80%" stop-color="#000000" stop-opacity="0.3" />
            <stop offset="100%" stop-color="#000000" stop-opacity="0.7" />
          </linearGradient>

          <!-- 陰影濾鏡 -->
          <filter id="component-shadow" x="-5%" y="-10%" width="110%" height="130%">
            <feDropShadow dx="0" dy="5" stdDeviation="6" flood-color="#4a3728" flood-opacity="0.22"/>
          </filter>
          
          <filter id="band-glow">
            <feDropShadow dx="0" dy="0" stdDeviation="1" flood-color="#4a3728" flood-opacity="0.2"/>
          </filter>
        </defs>

        <!-- 背景微細標尺線 -->
        <line x1="30" y1="70" x2="570" y2="70" stroke="#bfb099" stroke-dasharray="3 3" stroke-width="1" opacity="0.65" />

        <!-- 左金屬引腳 -->
        <rect x="30" y="66" width="130" height="8" rx="2" fill="url(#lead-gradient)" filter="url(#component-shadow)" />
        
        <!-- 右金屬引腳 -->
        <rect x="440" y="66" width="130" height="8" rx="2" fill="url(#lead-gradient)" filter="url(#component-shadow)" />

        <!-- 元件主體外框 -->
        <g filter="url(#component-shadow)">
          ${bodyPathSvg}
        </g>

        <!-- 動態色帶容器 -->
        <g class="bands-container">
          ${bandsSvg}
        </g>
      </svg>
    `;

    container.innerHTML = svgHtml;
  }
};

// 掛載至全域
window.SvgDrawer = SvgDrawer;
