/**
 * amplifierSvg.js
 * BJT / MOSFET 六大放大器組態之工程級 SVG 電路圖與小訊號等效電路圖繪製引擎
 * 支援即時標註元件阻值、直流工作點節點電壓與小訊號參數 (gm, rπ, re, ro)
 */

(function() {
  'use strict';

  const C = {
    bg: '#fcfaf5',
    grid: '#ebe3d5',
    wire: '#292524',
    comp: '#44403c',
    accent: '#b45309',
    accentBg: '#fef3c7',
    vcc: '#dc2626',
    vin: '#0284c7',
    vout: '#059669',
    muted: '#78716c',
    dashed: '#a8a29e'
  };

  function fmtR(val) {
    return window.AmplifierData ? window.AmplifierData.formatters.fmtR(val) : `${val}Ω`;
  }
  function fmtI(val) {
    return window.AmplifierData ? window.AmplifierData.formatters.fmtI(val) : `${(val * 1000).toFixed(2)}mA`;
  }
  function fmtGm(val) {
    return window.AmplifierData ? window.AmplifierData.formatters.fmtGm(val) : `${(val * 1000).toFixed(2)}mS`;
  }

  /**
   * 基礎 SVG 畫布外框 (含柔和工程格點背景)
   */
  function wrapSvg(inner, titleBadge, subBadge) {
    return `
      <svg viewBox="0 0 560 360" class="amp-schematic-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="amp-grid-pat" width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="10" cy="10" r="0.9" fill="${C.grid}" />
          </pattern>
          <marker id="arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="${C.accent}" />
          </marker>
          <marker id="arrow-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="${C.vin}" />
          </marker>
          <marker id="arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="${C.vout}" />
          </marker>
        </defs>
        <rect x="0" y="0" width="560" height="360" rx="8" fill="${C.bg}" />
        <rect x="0" y="0" width="560" height="360" rx="8" fill="url(#amp-grid-pat)" />
        ${titleBadge ? `<text x="16" y="22" font-size="11" font-weight="700" fill="${C.accent}" font-family="'Noto Sans TC', sans-serif">${titleBadge}</text>` : ''}
        ${subBadge ? `<text x="544" y="22" text-anchor="end" font-size="10" font-weight="600" fill="${C.muted}" font-family="'JetBrains Mono', monospace">${subBadge}</text>` : ''}
        ${inner}
      </svg>
    `;
  }

  /**
   * 繪製線段與節點
   */
  function line(x1, y1, x2, y2, color = C.wire, width = 2, dash = '') {
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" ${dash ? `stroke-dasharray="${dash}"` : ''} />`;
  }

  function dot(x, y, color = C.wire, r = 3.2) {
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" />`;
  }

  function terminal(x, y, label, color, labelPos = 'top') {
    let tx = x, ty = y - 11, anchor = 'middle';
    if (labelPos === 'left') { tx = x - 10; ty = y + 4; anchor = 'end'; }
    else if (labelPos === 'right') { tx = x + 10; ty = y + 4; anchor = 'start'; }
    else if (labelPos === 'bottom') { tx = x; ty = y + 18; anchor = 'middle'; }
    return `
      <circle cx="${x}" cy="${y}" r="4.5" fill="#ffffff" stroke="${color}" stroke-width="2.2" />
      <text x="${tx}" y="${ty}" text-anchor="${anchor}" font-size="12" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${color}">${label}</text>
    `;
  }

  function ground(x, y, label = '') {
    return `
      <g stroke="${C.wire}" stroke-width="2" stroke-linecap="round">
        <line x1="${x}" y1="${y}" x2="${x}" y2="${y + 8}" />
        <line x1="${x - 12}" y1="${y + 8}" x2="${x + 12}" y2="${y + 8}" />
        <line x1="${x - 7.5}" y1="${y + 13}" x2="${x + 7.5}" y2="${y + 13}" />
        <line x1="${x - 3.5}" y1="${y + 18}" x2="${x + 3.5}" y2="${y + 18}" />
      </g>
      ${label ? `<text x="${x}" y="${y + 30}" text-anchor="middle" font-size="9.5" font-weight="700" font-family="'JetBrains Mono', monospace" fill="${C.muted}">${label}</text>` : ''}
    `;
  }

  function vccRail(x, y, label) {
    return `
      <line x1="${x - 16}" y1="${y}" x2="${x + 16}" y2="${y}" stroke="${C.vcc}" stroke-width="2.5" stroke-linecap="round" />
      <text x="${x}" y="${y - 8}" text-anchor="middle" font-size="11.5" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${C.vcc}">${label}</text>
    `;
  }

  /**
   * 垂直電阻 (Zigzag 符號)
   */
  function resistorV(x, y1, y2, label, valText = '', side = 'right', color = C.comp) {
    const midY = (y1 + y2) / 2;
    const halfH = 19;
    const topZ = midY - halfH;
    const botZ = midY + halfH;
    const w = 7;
    const step = (halfH * 2) / 6;
    const pts = [
      `${x},${topZ}`,
      `${x + w},${topZ + step * 0.5}`,
      `${x - w},${topZ + step * 1.5}`,
      `${x + w},${topZ + step * 2.5}`,
      `${x - w},${topZ + step * 3.5}`,
      `${x + w},${topZ + step * 4.5}`,
      `${x - w},${topZ + step * 5.5}`,
      `${x},${botZ}`
    ].join(' ');

    const lx = side === 'left' ? x - 13 : x + 13;
    const anchor = side === 'left' ? 'end' : 'start';
    const labelY = valText ? midY - 3 : midY + 4;

    return `
      <line x1="${x}" y1="${y1}" x2="${x}" y2="${topZ}" stroke="${C.wire}" stroke-width="2" />
      <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
      <line x1="${x}" y1="${botZ}" x2="${x}" y2="${y2}" stroke="${C.wire}" stroke-width="2" />
      <text x="${lx}" y="${labelY}" text-anchor="${anchor}" font-size="11.5" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${C.wire}">${label}</text>
      ${valText ? `<text x="${lx}" y="${midY + 11}" text-anchor="${anchor}" font-size="9.5" font-weight="600" font-family="'JetBrains Mono', monospace" fill="${C.accent}">${valText}</text>` : ''}
    `;
  }

  /**
   * 水平電阻
   */
  function resistorH(x1, x2, y, label, valText = '', side = 'top', color = C.comp) {
    const midX = (x1 + x2) / 2;
    const halfW = 19;
    const leftZ = midX - halfW;
    const rightZ = midX + halfW;
    const h = 7;
    const step = (halfW * 2) / 6;
    const pts = [
      `${leftZ},${y}`,
      `${leftZ + step * 0.5},${y - h}`,
      `${leftZ + step * 1.5},${y + h}`,
      `${leftZ + step * 2.5},${y - h}`,
      `${leftZ + step * 3.5},${y + h}`,
      `${leftZ + step * 4.5},${y - h}`,
      `${leftZ + step * 5.5},${y + h}`,
      `${rightZ},${y}`
    ].join(' ');

    const ly = side === 'bottom' ? y + 21 : y - 14;
    const vy = side === 'bottom' ? y + 33 : y - 26;

    return `
      <line x1="${x1}" y1="${y}" x2="${leftZ}" y2="${y}" stroke="${C.wire}" stroke-width="2" />
      <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
      <line x1="${rightZ}" y1="${y}" x2="${x2}" y2="${y}" stroke="${C.wire}" stroke-width="2" />
      <text x="${midX}" y="${ly}" text-anchor="middle" font-size="11.5" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${C.wire}">${label}</text>
      ${valText ? `<text x="${midX}" y="${vy}" text-anchor="middle" font-size="9.5" font-weight="600" font-family="'JetBrains Mono', monospace" fill="${C.accent}">${valText}</text>` : ''}
    `;
  }

  /**
   * 水平耦合電容
   */
  function capH(x1, x2, y, label, side = 'top') {
    const midX = (x1 + x2) / 2;
    const gap = 4.5;
    const h = 11;
    const ly = side === 'bottom' ? y + 23 : y - 15;
    return `
      <line x1="${x1}" y1="${y}" x2="${midX - gap}" y2="${y}" stroke="${C.wire}" stroke-width="2" />
      <line x1="${midX - gap}" y1="${y - h}" x2="${midX - gap}" y2="${y + h}" stroke="${C.accent}" stroke-width="2.4" stroke-linecap="round" />
      <line x1="${midX + gap}" y1="${y - h}" x2="${midX + gap}" y2="${y + h}" stroke="${C.accent}" stroke-width="2.4" stroke-linecap="round" />
      <line x1="${midX + gap}" y1="${y}" x2="${x2}" y2="${y}" stroke="${C.wire}" stroke-width="2" />
      <text x="${midX}" y="${ly}" text-anchor="middle" font-size="11" font-weight="700" font-family="'JetBrains Mono', monospace" fill="${C.accent}">${label}</text>
    `;
  }

  /**
   * 垂直旁路電容 (支援啟用/未接虛線狀態)
   */
  function capV(x, y1, y2, label, side = 'right', enabled = true) {
    const midY = (y1 + y2) / 2;
    const gap = 4.5;
    const w = 11;
    const lx = side === 'left' ? x - 15 : x + 15;
    const anchor = side === 'left' ? 'end' : 'start';
    const strokeCol = enabled ? C.accent : C.dashed;
    const wireCol = enabled ? C.wire : C.dashed;
    const dash = enabled ? '' : '4,3';
    const opacity = enabled ? '1' : '0.55';

    return `
      <g opacity="${opacity}">
        <line x1="${x}" y1="${y1}" x2="${x}" y2="${midY - gap}" stroke="${wireCol}" stroke-width="2" ${dash ? `stroke-dasharray="${dash}"` : ''} />
        <line x1="${x - w}" y1="${midY - gap}" x2="${x + w}" y2="${midY - gap}" stroke="${strokeCol}" stroke-width="2.4" stroke-linecap="round" />
        <line x1="${x - w}" y1="${midY + gap}" x2="${x + w}" y2="${midY + gap}" stroke="${strokeCol}" stroke-width="2.4" stroke-linecap="round" />
        <line x1="${x}" y1="${midY + gap}" x2="${x}" y2="${y2}" stroke="${wireCol}" stroke-width="2" ${dash ? `stroke-dasharray="${dash}"` : ''} />
        <text x="${lx}" y="${midY + 2}" text-anchor="${anchor}" font-size="11" font-weight="700" font-family="'JetBrains Mono', monospace" fill="${strokeCol}">${label}</text>
        <text x="${lx}" y="${midY + 14}" text-anchor="${anchor}" font-size="9" font-weight="600" fill="${enabled ? C.vout : C.muted}">${enabled ? '已旁路' : '已移除'}</text>
      </g>
    `;
  }

  /**
   * 菱形相依電流源 (Dependent Current Source)
   */
  function depCurrentSourceV(x, y1, y2, label, valText = '', dir = 'down', side = 'right') {
    const midY = (y1 + y2) / 2;
    const r = 18;
    const pts = `${x},${midY - r} ${x + r},${midY} ${x},${midY + r} ${x - r},${midY}`;
    const lx = side === 'left' ? x - 23 : x + 23;
    const anchor = side === 'left' ? 'end' : 'start';

    // 箭頭方向
    const arrowSvg = dir === 'down'
      ? `<line x1="${x}" y1="${midY - 8}" x2="${x}" y2="${midY + 6}" stroke="${C.accent}" stroke-width="2.2" />
         <polygon points="${x - 4},${midY + 3} ${x + 4},${midY + 3} ${x},${midY + 10}" fill="${C.accent}" />`
      : `<line x1="${x}" y1="${midY + 8}" x2="${x}" y2="${midY - 6}" stroke="${C.accent}" stroke-width="2.2" />
         <polygon points="${x - 4},${midY - 3} ${x + 4},${midY - 3} ${x},${midY - 10}" fill="${C.accent}" />`;

    return `
      <line x1="${x}" y1="${y1}" x2="${x}" y2="${midY - r}" stroke="${C.wire}" stroke-width="2" />
      <polygon points="${pts}" fill="${C.accentBg}" stroke="${C.accent}" stroke-width="2" />
      ${arrowSvg}
      <line x1="${x}" y1="${midY + r}" x2="${x}" y2="${y2}" stroke="${C.wire}" stroke-width="2" />
      <text x="${lx}" y="${valText ? midY - 2 : midY + 4}" text-anchor="${anchor}" font-size="11" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${C.accent}">${label}</text>
      ${valText ? `<text x="${lx}" y="${midY + 11}" text-anchor="${anchor}" font-size="9" font-weight="600" font-family="'JetBrains Mono', monospace" fill="${C.muted}">${valText}</text>` : ''}
    `;
  }

  /**
   * NPN BJT 電晶體標準符號
   * 接點座標：Base = (cx - 24, cy), Collector = (cx + 14, cy - 30), Emitter = (cx + 14, cy + 30)
   */
  function bjtNpn(cx, cy, nameLabel = 'Q1 (NPN)') {
    return `
      <g>
        <circle cx="${cx + 2}" cy="${cy}" r="24" fill="${C.accentBg}" fill-opacity="0.55" stroke="${C.accent}" stroke-width="1.6" />
        <!-- Base 引腳與基極板 -->
        <line x1="${cx - 24}" y1="${cy}" x2="${cx - 7}" y2="${cy}" stroke="${C.wire}" stroke-width="2" />
        <line x1="${cx - 7}" y1="${cy - 13}" x2="${cx - 7}" y2="${cy + 13}" stroke="${C.wire}" stroke-width="3" stroke-linecap="round" />
        <!-- Collector 腳 -->
        <line x1="${cx - 7}" y1="${cy - 6}" x2="${cx + 14}" y2="${cy - 19}" stroke="${C.wire}" stroke-width="2" />
        <line x1="${cx + 14}" y1="${cy - 19}" x2="${cx + 14}" y2="${cy - 30}" stroke="${C.wire}" stroke-width="2" />
        <!-- Emitter 腳與向外箭頭 -->
        <line x1="${cx - 7}" y1="${cy + 6}" x2="${cx + 14}" y2="${cy + 19}" stroke="${C.wire}" stroke-width="2" />
        <polygon points="${cx + 9},${cy + 16} ${cx + 1},${cy + 15.5} ${cx + 4.5},${cy + 9.5}" fill="${C.wire}" />
        <line x1="${cx + 14}" y1="${cy + 19}" x2="${cx + 14}" y2="${cy + 30}" stroke="${C.wire}" stroke-width="2" />
        <!-- B / C / E 標記 -->
        <text x="${cx - 19}" y="${cy - 7}" font-size="9.5" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${C.accent}">B</text>
        <text x="${cx + 21}" y="${cy - 20}" font-size="9.5" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${C.accent}">C</text>
        <text x="${cx + 21}" y="${cy + 27}" font-size="9.5" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${C.accent}">E</text>
        <text x="${cx + 31}" y="${cy + 4}" font-size="9.5" font-weight="700" font-family="'JetBrains Mono', monospace" fill="${C.muted}">${nameLabel}</text>
      </g>
    `;
  }

  /**
   * N-Channel 增強型 MOSFET 標準符號
   * 接點座標：Gate = (cx - 24, cy), Drain = (cx + 14, cy - 30), Source = (cx + 14, cy + 30)
   */
  function nmosSym(cx, cy, nameLabel = 'M1 (NMOS)') {
    return `
      <g>
        <circle cx="${cx + 2}" cy="${cy}" r="24" fill="${C.accentBg}" fill-opacity="0.55" stroke="${C.accent}" stroke-width="1.6" />
        <!-- Gate 絕緣閘極 -->
        <line x1="${cx - 24}" y1="${cy}" x2="${cx - 10}" y2="${cy}" stroke="${C.wire}" stroke-width="2" />
        <line x1="${cx - 10}" y1="${cy - 13}" x2="${cx - 10}" y2="${cy + 13}" stroke="${C.wire}" stroke-width="2.4" stroke-linecap="round" />
        <!-- 增強型三段虛線通道 -->
        <line x1="${cx - 5}" y1="${cy - 13}" x2="${cx - 5}" y2="${cy - 6}" stroke="${C.wire}" stroke-width="2.2" stroke-linecap="round" />
        <line x1="${cx - 5}" y1="${cy - 3}" x2="${cx - 5}" y2="${cy + 3}" stroke="${C.wire}" stroke-width="2.2" stroke-linecap="round" />
        <line x1="${cx - 5}" y1="${cy + 6}" x2="${cx - 5}" y2="${cy + 13}" stroke="${C.wire}" stroke-width="2.2" stroke-linecap="round" />
        <!-- Drain 腳 -->
        <line x1="${cx - 5}" y1="${cy - 10}" x2="${cx + 14}" y2="${cy - 10}" stroke="${C.wire}" stroke-width="2" />
        <line x1="${cx + 14}" y1="${cy - 10}" x2="${cx + 14}" y2="${cy - 30}" stroke="${C.wire}" stroke-width="2" />
        <!-- Source 與基體向內箭頭 -->
        <line x1="${cx - 5}" y1="${cy + 10}" x2="${cx + 14}" y2="${cy + 10}" stroke="${C.wire}" stroke-width="2" />
        <line x1="${cx - 3}" y1="${cy}" x2="${cx + 14}" y2="${cy}" stroke="${C.wire}" stroke-width="1.6" />
        <polygon points="${cx - 4},${cy} ${cx + 2.5},${cy - 3.5} ${cx + 2.5},${cy + 3.5}" fill="${C.wire}" />
        <line x1="${cx + 14}" y1="${cy}" x2="${cx + 14}" y2="${cy + 30}" stroke="${C.wire}" stroke-width="2" />
        <!-- G / D / S 標記 -->
        <text x="${cx - 20}" y="${cy - 7}" font-size="9.5" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${C.accent}">G</text>
        <text x="${cx + 21}" y="${cy - 20}" font-size="9.5" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${C.accent}">D</text>
        <text x="${cx + 21}" y="${cy + 27}" font-size="9.5" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${C.accent}">S</text>
        <text x="${cx + 31}" y="${cy + 4}" font-size="9.5" font-weight="700" font-family="'JetBrains Mono', monospace" fill="${C.muted}">${nameLabel}</text>
      </g>
    `;
  }

  /**
   * 繪製即時數值浮動膠囊標註 (Live Node Voltage / Current Tag)
   */
  function nodeTag(x, y, text, color = C.accent) {
    const w = Math.max(44, text.length * 6.4 + 10);
    return `
      <g>
        <rect x="${x - w / 2}" y="${y - 9}" width="${w}" height="17" rx="4" fill="#ffffff" stroke="${color}" stroke-width="1" opacity="0.95" />
        <text x="${x}" y="${y + 3}" text-anchor="middle" font-size="9" font-weight="700" font-family="'JetBrains Mono', monospace" fill="${color}">${text}</text>
      </g>
    `;
  }

  /**
   * 阻抗看入指示箭頭 (Rin / Rout)
   */
  function impedanceArrow(x, y, label, valText, dir = 'right', color = C.vin) {
    if (dir === 'right') {
      return `
        <g>
          <path d="M ${x - 16} ${y} L ${x} ${y}" stroke="${color}" stroke-width="1.8" marker-end="url(#arrow-blue)" />
          <text x="${x - 8}" y="${y - 14}" text-anchor="middle" font-size="10" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${color}">${label}</text>
          <text x="${x - 8}" y="${y - 3}" text-anchor="middle" font-size="8.8" font-weight="700" font-family="'JetBrains Mono', monospace" fill="${color}">${valText}</text>
        </g>
      `;
    }
    return `
      <g>
        <path d="M ${x + 16} ${y} L ${x} ${y}" stroke="${color}" stroke-width="1.8" marker-end="url(#arrow-green)" />
        <text x="${x + 8}" y="${y - 14}" text-anchor="middle" font-size="10" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${color}">${label}</text>
        <text x="${x + 8}" y="${y - 3}" text-anchor="middle" font-size="8.8" font-weight="700" font-family="'JetBrains Mono', monospace" fill="${color}">${valText}</text>
      </g>
    `;
  }

  /**
   * 繪製 6 種實際放大器偏壓電路圖 (Full Circuit Schematic)
   */
  function drawSchematic(topoId, params, analysis) {
    const isBjt = topoId.startsWith('bjt-');
    const code = topoId.split('-')[1].toUpperCase();
    const vSupply = isBjt ? params.vcc : params.vdd;
    const supplyLabel = isBjt ? `+VCC (${vSupply}V)` : `+VDD (${vSupply}V)`;
    const rTopLabel = isBjt ? 'RC' : 'RD';
    const rBotLabel = isBjt ? 'RE' : 'RS';
    const rTopVal = isBjt ? params.rc : params.rd;
    const rBotVal = isBjt ? params.re : params.rs;
    const bypassLabel = isBjt ? 'CE' : 'CS';
    const dc = analysis.dc;

    // 1. CE / CS 共射極 / 共源極
    if (code === 'CE' || code === 'CS') {
      const bypassed = Boolean(params.bypassed);
      const inner = `
        <!-- 頂部電源匯流排 -->
        ${line(175, 48, 290, 48, C.vcc, 2.2)}
        ${vccRail(232, 48, supplyLabel)}
        ${dot(175, 48, C.vcc)}
        ${dot(290, 48, C.vcc)}

        <!-- 輸入信號與耦合電容 C1 -->
        ${terminal(46, 180, 'vin', C.vin, 'top')}
        ${capH(51, 175, 180, 'C1')}
        ${dot(175, 180)}

        <!-- 偏壓分壓電阻 R1, R2 -->
        ${resistorV(175, 48, 180, 'R1', fmtR(params.r1), 'left')}
        ${resistorV(175, 180, 316, 'R2', fmtR(params.r2), 'left')}

        <!-- 基極/閘極連線與電晶體本體 -->
        ${line(175, 180, 252, 180)}
        ${isBjt ? bjtNpn(276, 180, 'Q1') : nmosSym(276, 180, 'M1')}

        <!-- 集極/汲極負載電阻 RC / RD -->
        ${resistorV(290, 48, 134, rTopLabel, fmtR(rTopVal), 'left')}
        ${line(290, 134, 290, 150)}
        ${dot(290, 134)}

        <!-- 射極/源極穩定電阻 RE / RS -->
        ${line(290, 210, 290, 224)}
        ${dot(290, 224)}
        ${resistorV(290, 224, 316, rBotLabel, fmtR(rBotVal), 'left')}

        <!-- 旁路電容 CE / CS -->
        ${line(290, 224, 366, 224, bypassed ? C.wire : C.dashed, 2, bypassed ? '' : '4,3')}
        ${capV(366, 224, 316, bypassLabel, 'right', bypassed)}

        <!-- 輸出耦合電容 C2 與負載 RL -->
        ${capH(290, 448, 134, 'C2', 'bottom')}
        ${dot(448, 134)}
        ${resistorV(448, 134, 316, 'RL', fmtR(params.rl), 'right')}
        ${line(448, 134, 508, 134, C.vout, 2)}
        ${terminal(512, 134, 'vout', C.vout, 'top')}

        <!-- 底部共地匯流排 -->
        ${line(175, 316, 448, 316)}
        ${dot(290, 316)}
        ${bypassed ? dot(366, 316) : ''}
        ${ground(290, 316, 'GND')}

        <!-- 即時直流節點電壓標註 -->
        ${nodeTag(214, 162, `${isBjt ? 'VB' : 'VG'}=${dc.vNode1.toFixed(1)}V`, C.vin)}
        ${nodeTag(354, 110, `${isBjt ? 'VC' : 'VD'}=${dc.vNode2.toFixed(1)}V`, C.vout)}
        ${nodeTag(240, 226, `${isBjt ? 'VE' : 'VS'}=${dc.vNode3.toFixed(1)}V`, C.accent)}
        ${nodeTag(354, 72, `${isBjt ? 'IC' : 'ID'}=${fmtI(dc.iMain)}`, C.vcc)}
      `;
      return wrapSvg(inner, `${analysis.topo.name} — 實際偏壓電路圖`, `${analysis.topo.family} ${code} Schematic`);
    }

    // 2. CC / CD 共集極 / 共汲極 (隨耦器)
    if (code === 'CC' || code === 'CD') {
      const inner = `
        <!-- 頂部電源匯流排 (集極/汲極直接接電源) -->
        ${line(175, 48, 290, 48, C.vcc, 2.2)}
        ${vccRail(232, 48, supplyLabel)}
        ${dot(175, 48, C.vcc)}
        ${dot(290, 48, C.vcc)}

        <!-- 輸入與 C1 -->
        ${terminal(46, 172, 'vin', C.vin, 'top')}
        ${capH(51, 175, 172, 'C1')}
        ${dot(175, 172)}

        <!-- R1 / R2 分壓偏壓 -->
        ${resistorV(175, 48, 172, 'R1', fmtR(params.r1), 'left')}
        ${resistorV(175, 172, 316, 'R2', fmtR(params.r2), 'left')}

        <!-- 電晶體本體與集極/汲極直連 VCC/VDD -->
        ${line(175, 172, 252, 172)}
        ${isBjt ? bjtNpn(276, 172, 'Q1') : nmosSym(276, 172, 'M1')}
        ${line(290, 48, 290, 142, C.vcc, 2)}

        <!-- 射極/源極輸出節點與 RE / RS -->
        ${line(290, 202, 290, 224)}
        ${dot(290, 224)}
        ${resistorV(290, 224, 316, rBotLabel, fmtR(rBotVal), 'left')}

        <!-- 從射極/源極經 C2 輸出至 RL -->
        ${capH(290, 448, 224, 'C2')}
        ${dot(448, 224)}
        ${resistorV(448, 224, 316, 'RL', fmtR(params.rl), 'right')}
        ${line(448, 224, 508, 224, C.vout, 2)}
        ${terminal(512, 224, 'vout', C.vout, 'top')}

        <!-- 底部共地匯流排 -->
        ${line(175, 316, 448, 316)}
        ${dot(290, 316)}
        ${ground(290, 316, 'GND')}

        <!-- 即時直流節點電壓標註 -->
        ${nodeTag(214, 155, `${isBjt ? 'VB' : 'VG'}=${dc.vNode1.toFixed(1)}V`, C.vin)}
        ${nodeTag(352, 92, `${isBjt ? 'VC' : 'VD'}=${dc.vNode2.toFixed(1)}V (AC GND)`, C.vcc)}
        ${nodeTag(352, 198, `${isBjt ? 'VE' : 'VS'}=${dc.vNode3.toFixed(1)}V`, C.vout)}
        ${nodeTag(236, 260, `${isBjt ? 'IE' : 'ID'}=${fmtI(isBjt ? dc.iCommon : dc.iMain)}`, C.accent)}
      `;
      return wrapSvg(inner, `${analysis.topo.name} — 實際偏壓電路圖`, `${analysis.topo.family} ${code} Follower`);
    }

    // 3. CB / CG 共基極 / 共閘極 (零交叉清晰佈線)
    const inner = `
      <!-- 頂部電源匯流排 -->
      ${line(168, 46, 312, 46, C.vcc, 2.2)}
      ${vccRail(240, 46, supplyLabel)}
      ${dot(168, 46, C.vcc)}
      ${dot(312, 46, C.vcc)}

      <!-- 基極/閘極交流旁路電容 CB / CG -->
      ${line(96, 156, 274, 156)}
      ${dot(168, 156)}
      ${capV(96, 156, 222, isBjt ? 'CB' : 'CG', 'left', true)}
      ${ground(96, 222)}

      <!-- 偏壓電阻 R1, R2 -->
      ${resistorV(168, 46, 156, 'R1', fmtR(params.r1), 'left')}
      ${resistorV(168, 156, 222, 'R2', fmtR(params.r2), 'right')}
      ${ground(168, 222)}

      <!-- 電晶體本體 -->
      ${isBjt ? bjtNpn(298, 156, 'Q1') : nmosSym(298, 156, 'M1')}

      <!-- 集極/汲極電阻 RC / RD -->
      ${resistorV(312, 46, 114, rTopLabel, fmtR(rTopVal), 'left')}
      ${line(312, 114, 312, 126)}
      ${dot(312, 114)}

      <!-- 射極/源極電阻 RE / RS -->
      ${line(312, 186, 312, 222)}
      ${dot(312, 214)}
      ${resistorV(312, 222, 316, rBotLabel, fmtR(rBotVal), 'right')}

      <!-- 射極/源極訊號輸入路徑 (下方獨立走線，無任何交叉) -->
      ${terminal(46, 286, 'vin', C.vin, 'top')}
      ${capH(51, 182, 286, 'C1')}
      ${line(182, 286, 250, 286)}
      ${line(250, 286, 250, 214)}
      ${line(250, 214, 312, 214)}

      <!-- 集極/汲極輸出 C2 與負載 RL -->
      ${capH(312, 452, 114, 'C2', 'bottom')}
      ${dot(452, 114)}
      ${resistorV(452, 114, 316, 'RL', fmtR(params.rl), 'right')}
      ${line(452, 114, 510, 114, C.vout, 2)}
      ${terminal(514, 114, 'vout', C.vout, 'top')}

      <!-- 右側底部共地 -->
      ${line(312, 316, 452, 316)}
      ${dot(312, 316)}
      ${ground(382, 316, 'GND')}

      <!-- 即時直流節點電壓標註 -->
      ${nodeTag(232, 138, `${isBjt ? 'VB' : 'VG'}=${dc.vNode1.toFixed(1)}V`, C.muted)}
      ${nodeTag(374, 92, `${isBjt ? 'VC' : 'VD'}=${dc.vNode2.toFixed(1)}V`, C.vout)}
      ${nodeTag(256, 198, `${isBjt ? 'VE' : 'VS'}=${dc.vNode3.toFixed(1)}V`, C.vin)}
      ${nodeTag(374, 62, `${isBjt ? 'IC' : 'ID'}=${fmtI(dc.iMain)}`, C.vcc)}
    `;
    return wrapSvg(inner, `${analysis.topo.name} — 實際偏壓電路圖`, `${analysis.topo.family} ${code} Schematic`);
  }

  /**
   * 繪製 6 種小訊號等效電路圖 (Small-Signal Equivalent Circuit)
   */
  function drawSmallSignal(topoId, params, analysis) {
    const isBjt = topoId.startsWith('bjt-');
    const code = topoId.split('-')[1].toUpperCase();
    const ac = analysis.ac;
    const dc = analysis.dc;
    const roText = isFinite(ac.ro) ? fmtR(ac.ro) : '∞';
    const gmText = fmtGm(ac.gm);
    const rpiText = isFinite(ac.rpi) ? fmtR(ac.rpi) : '∞';
    const reSmallText = isFinite(ac.reSmall) ? fmtR(ac.reSmall) : '∞';
    const rinText = fmtR(ac.rin);
    const routText = fmtR(ac.rout);

    // 1. BJT CE 小訊號混合 π 模型
    if (topoId === 'bjt-ce') {
      if (params.bypassed) {
        const inner = `
          <!-- 上方訊號線 -->
          ${terminal(40, 122, 'vin', C.vin, 'top')}
          ${line(45, 122, 184, 122)}
          ${dot(108, 122)}
          ${dot(184, 122)}
          ${impedanceArrow(82, 114, 'Rin', rinText, 'right', C.vin)}

          <!-- 輸入端 RB 與 rπ -->
          ${resistorV(108, 122, 286, 'RB', fmtR(dc.rb), 'left')}
          ${resistorV(184, 122, 286, 'rπ', rpiText, 'right', C.accent)}
          <text x="160" y="160" text-anchor="middle" font-size="11" font-weight="800" fill="${C.vin}">+</text>
          <text x="160" y="206" text-anchor="middle" font-size="11" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${C.vin}">vπ</text>
          <text x="160" y="252" text-anchor="middle" font-size="11" font-weight="800" fill="${C.vin}">−</text>

          <!-- 節點標籤 B / C / E -->
          ${nodeTag(184, 96, 'Base (B)', C.vin)}
          ${nodeTag(322, 96, 'Collector (C)', C.vout)}

          <!-- 輸出相依電流源 gm·vπ 與 ro, RC, RL -->
          ${line(322, 122, 514, 122)}
          ${depCurrentSourceV(322, 122, 286, 'gm·vπ', `gm=${gmText}`, 'down', 'left')}
          ${dot(322, 122)}
          ${resistorV(374, 122, 286, 'ro', roText, 'right', C.muted)}
          ${dot(374, 122)}
          ${resistorV(432, 122, 286, 'RC', fmtR(params.rc), 'right')}
          ${dot(432, 122)}
          ${impedanceArrow(460, 114, 'Rout', routText, 'left', C.vout)}
          ${resistorV(488, 122, 286, 'RL', fmtR(params.rl), 'right')}
          ${dot(488, 122)}
          ${terminal(520, 122, 'vout', C.vout, 'top')}

          <!-- 共射極底部交流地線 -->
          ${line(108, 286, 488, 286)}
          ${dot(184, 286)}
          ${dot(322, 286)}
          ${dot(374, 286)}
          ${dot(432, 286)}
          ${ground(298, 286, 'Emitter E (AC GND)')}
        `;
        return wrapSvg(inner, 'CE 小訊號混合 π 模型 (CE 旁路)', `Av = ${ac.av.toFixed(1)}x`);
      } else {
        // 無 CE 射極退化模型
        const inner = `
          ${terminal(42, 114, 'vin', C.vin, 'top')}
          ${line(47, 114, 180, 114)}
          ${dot(108, 114)}
          ${impedanceArrow(82, 106, 'Rin', rinText, 'right', C.vin)}

          <!-- RB 接地 -->
          ${resistorV(108, 114, 294, 'RB', fmtR(dc.rb), 'left')}

          <!-- rπ 接至射極浮動節點 E -->
          ${nodeTag(180, 92, 'Base (B)', C.vin)}
          ${resistorV(180, 114, 210, 'rπ', rpiText, 'right', C.accent)}
          <text x="158" y="145" font-size="10" font-weight="800" fill="${C.vin}">+</text>
          <text x="155" y="165" font-size="10" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${C.vin}">vπ</text>
          <text x="158" y="188" font-size="10" font-weight="800" fill="${C.vin}">−</text>

          <!-- 射極節點 E 與退化電阻 RE -->
          ${line(180, 210, 314, 210)}
          ${dot(247, 210)}
          ${nodeTag(247, 196, 'Emitter (E)', C.accent)}
          ${resistorV(247, 210, 294, 'RE', fmtR(params.re), 'right', C.accent)}

          <!-- 相依電流源 gm·vπ 由 C 流入 E -->
          ${nodeTag(314, 92, 'Collector (C)', C.vout)}
          ${depCurrentSourceV(314, 114, 210, 'gm·vπ', `gm=${gmText}`, 'down', 'right')}

          <!-- 輸出 RC, RL -->
          ${line(314, 114, 514, 114)}
          ${dot(314, 114)}
          ${resistorV(410, 114, 294, 'RC', fmtR(params.rc), 'right')}
          ${dot(410, 114)}
          ${impedanceArrow(444, 106, 'Rout', routText, 'left', C.vout)}
          ${resistorV(480, 114, 294, 'RL', fmtR(params.rl), 'right')}
          ${dot(480, 114)}
          ${terminal(518, 114, 'vout', C.vout, 'top')}

          <!-- 底部交流地線 -->
          ${line(108, 294, 480, 294)}
          ${dot(247, 294)}
          ${dot(410, 294)}
          ${ground(294, 294, 'AC GND')}
        `;
        return wrapSvg(inner, 'CE 小訊號混合 π 模型 (含射極退化 RE)', `Av = ${ac.av.toFixed(2)}x`);
      }
    }

    // 2. BJT CC 小訊號模型 (射極隨耦器)
    if (topoId === 'bjt-cc') {
      const inner = `
        ${terminal(42, 122, 'vin', C.vin, 'top')}
        ${line(47, 122, 174, 122)}
        ${dot(112, 122)}
        ${impedanceArrow(84, 114, 'Rin', rinText, 'right', C.vin)}

        <!-- RB -->
        ${resistorV(112, 122, 286, 'RB', fmtR(dc.rb), 'left')}

        <!-- Base 與水平 rπ 連至 Emitter -->
        ${nodeTag(174, 96, 'Base (B)', C.vin)}
        ${resistorH(174, 290, 122, 'rπ', rpiText, 'bottom', C.accent)}
        <text x="195" y="110" font-size="10.5" font-weight="800" fill="${C.vin}">+</text>
        <text x="232" y="109" text-anchor="middle" font-size="10.5" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${C.vin}">vπ</text>
        <text x="268" y="110" font-size="10.5" font-weight="800" fill="${C.vin}">−</text>

        <!-- Emitter 輸出匯流排 -->
        ${line(290, 122, 514, 122)}
        ${dot(328, 122)}
        ${nodeTag(328, 96, 'Emitter (E)', C.vout)}

        <!-- gm·vπ 自 C (AC GND) 向上注入 Emitter -->
        ${depCurrentSourceV(328, 122, 286, 'gm·vπ', `gm=${gmText}`, 'up', 'left')}

        <!-- RE 與 RL -->
        ${resistorV(412, 122, 286, 'RE', fmtR(params.re), 'right')}
        ${dot(412, 122)}
        ${impedanceArrow(446, 114, 'Rout', routText, 'left', C.vout)}
        ${resistorV(482, 122, 286, 'RL', fmtR(params.rl), 'right')}
        ${dot(482, 122)}
        ${terminal(518, 122, 'vout', C.vout, 'top')}

        <!-- 共集極底部交流地線 -->
        ${line(112, 286, 482, 286)}
        ${dot(328, 286)}
        ${dot(412, 286)}
        ${ground(298, 286, 'Collector C (AC GND)')}
      `;
      return wrapSvg(inner, 'CC 小訊號混合 π 模型 (射極輸出)', `Av = +${ac.av.toFixed(3)}x`);
    }

    // 3. BJT CB 小訊號 T 型模型
    if (topoId === 'bjt-cb') {
      const inner = `
        ${terminal(40, 122, 'vin', C.vin, 'top')}
        ${line(45, 122, 184, 122)}
        ${dot(108, 122)}
        ${dot(184, 122)}
        ${impedanceArrow(82, 114, 'Rin', rinText, 'right', C.vin)}

        <!-- RE 與 T 型電阻 re -->
        ${resistorV(108, 122, 286, 'RE', fmtR(params.re), 'left')}
        ${nodeTag(184, 96, 'Emitter (E)', C.vin)}
        ${resistorV(184, 122, 286, 're', reSmallText, 'right', C.accent)}
        <text x="158" y="205" text-anchor="middle" font-size="10" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${C.vin}">ie ↓</text>

        <!-- 相依電流源 α·ie (= gm·ve) 向上注入 Collector (同相) -->
        ${nodeTag(322, 96, 'Collector (C)', C.vout)}
        ${depCurrentSourceV(322, 122, 286, 'α·ie', `gm=${gmText}`, 'up', 'left')}

        <!-- 輸出匯流排 ro, RC, RL -->
        ${line(322, 122, 514, 122)}
        ${dot(322, 122)}
        ${resistorV(374, 122, 286, 'ro', roText, 'right', C.muted)}
        ${dot(374, 122)}
        ${resistorV(432, 122, 286, 'RC', fmtR(params.rc), 'right')}
        ${dot(432, 122)}
        ${impedanceArrow(460, 114, 'Rout', routText, 'left', C.vout)}
        ${resistorV(488, 122, 286, 'RL', fmtR(params.rl), 'right')}
        ${dot(488, 122)}
        ${terminal(520, 122, 'vout', C.vout, 'top')}

        <!-- 共基極底部交流地線 -->
        ${line(108, 286, 488, 286)}
        ${dot(184, 286)}
        ${dot(322, 286)}
        ${dot(374, 286)}
        ${dot(432, 286)}
        ${ground(298, 286, 'Base B (AC GND via CB)')}
      `;
      return wrapSvg(inner, 'CB 小訊號 T 型等效模型 (基極接地)', `Av = +${ac.av.toFixed(1)}x`);
    }

    // 4. MOSFET CS 小訊號等效模型
    if (topoId === 'mos-cs') {
      if (params.bypassed) {
        const inner = `
          ${terminal(40, 122, 'vin', C.vin, 'top')}
          ${line(45, 122, 186, 122)}
          ${dot(110, 122)}
          ${impedanceArrow(82, 114, 'Rin', rinText, 'right', C.vin)}

          <!-- RG 與開路閘極 (絕緣氧化層) -->
          ${resistorV(110, 122, 286, 'RG', fmtR(dc.rg), 'left')}
          ${nodeTag(186, 96, 'Gate (G 開路)', C.vin)}
          <circle cx="186" cy="122" r="3.8" fill="#ffffff" stroke="${C.vin}" stroke-width="2" />
          <line x1="186" y1="130" x2="186" y2="278" stroke="${C.vin}" stroke-width="1.3" stroke-dasharray="4,4" opacity="0.65" />
          <text x="200" y="158" font-size="11" font-weight="800" fill="${C.vin}">+</text>
          <text x="202" y="206" font-size="11" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${C.vin}">vgs</text>
          <text x="200" y="252" font-size="11" font-weight="800" fill="${C.vin}">−</text>
          <text x="186" y="226" text-anchor="middle" font-size="8.8" font-weight="700" fill="${C.muted}">IG = 0</text>

          <!-- 汲極相依電流源 gm·vgs 與 ro, RD, RL -->
          ${nodeTag(322, 96, 'Drain (D)', C.vout)}
          ${line(322, 122, 514, 122)}
          ${depCurrentSourceV(322, 122, 286, 'gm·vgs', `gm=${gmText}`, 'down', 'left')}
          ${dot(322, 122)}
          ${resistorV(374, 122, 286, 'ro', roText, 'right', C.muted)}
          ${dot(374, 122)}
          ${resistorV(432, 122, 286, 'RD', fmtR(params.rd), 'right')}
          ${dot(432, 122)}
          ${impedanceArrow(460, 114, 'Rout', routText, 'left', C.vout)}
          ${resistorV(488, 122, 286, 'RL', fmtR(params.rl), 'right')}
          ${dot(488, 122)}
          ${terminal(520, 122, 'vout', C.vout, 'top')}

          <!-- 共源極底部交流地線 -->
          ${line(110, 286, 488, 286)}
          ${dot(322, 286)}
          ${dot(374, 286)}
          ${dot(432, 286)}
          ${ground(298, 286, 'Source S (AC GND)')}
        `;
        return wrapSvg(inner, 'CS 小訊號等效模型 (CS 旁路)', `Av = ${ac.av.toFixed(2)}x`);
      } else {
        // 無 CS 源極退化模型
        const inner = `
          ${terminal(42, 114, 'vin', C.vin, 'top')}
          ${line(47, 114, 184, 114)}
          ${dot(110, 114)}
          ${impedanceArrow(82, 106, 'Rin', rinText, 'right', C.vin)}

          ${resistorV(110, 114, 294, 'RG', fmtR(dc.rg), 'left')}
          ${nodeTag(184, 92, 'Gate (G 開路)', C.vin)}
          <circle cx="184" cy="114" r="3.8" fill="#ffffff" stroke="${C.vin}" stroke-width="2" />
          <line x1="184" y1="122" x2="184" y2="202" stroke="${C.vin}" stroke-width="1.3" stroke-dasharray="4,4" opacity="0.7" />
          <text x="198" y="142" font-size="10.5" font-weight="800" fill="${C.vin}">+</text>
          <text x="200" y="166" font-size="10.5" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${C.vin}">vgs</text>
          <text x="198" y="190" font-size="10.5" font-weight="800" fill="${C.vin}">−</text>

          <!-- 源極浮動節點 S 與退化電阻 RS -->
          ${line(184, 210, 314, 210)}
          ${dot(248, 210)}
          ${nodeTag(248, 196, 'Source (S)', C.accent)}
          ${resistorV(248, 210, 294, 'RS', fmtR(params.rs), 'right', C.accent)}

          <!-- gm·vgs 由 D 流入 S -->
          ${nodeTag(314, 92, 'Drain (D)', C.vout)}
          ${depCurrentSourceV(314, 114, 210, 'gm·vgs', `gm=${gmText}`, 'down', 'right')}

          <!-- 輸出 RD, RL -->
          ${line(314, 114, 514, 114)}
          ${dot(314, 114)}
          ${resistorV(410, 114, 294, 'RD', fmtR(params.rd), 'right')}
          ${dot(410, 114)}
          ${impedanceArrow(444, 106, 'Rout', routText, 'left', C.vout)}
          ${resistorV(480, 114, 294, 'RL', fmtR(params.rl), 'right')}
          ${dot(480, 114)}
          ${terminal(518, 114, 'vout', C.vout, 'top')}

          <!-- 底部交流地線 -->
          ${line(110, 294, 480, 294)}
          ${dot(248, 294)}
          ${dot(410, 294)}
          ${ground(294, 294, 'AC GND')}
        `;
        return wrapSvg(inner, 'CS 小訊號等效模型 (含源極退化 RS)', `Av = ${ac.av.toFixed(2)}x`);
      }
    }

    // 5. MOSFET CD 小訊號等效模型 (源極隨耦器)
    if (topoId === 'mos-cd') {
      const inner = `
        ${terminal(42, 122, 'vin', C.vin, 'top')}
        ${line(47, 122, 184, 122)}
        ${dot(114, 122)}
        ${impedanceArrow(84, 114, 'Rin', rinText, 'right', C.vin)}

        <!-- RG 與閘極開路端點 -->
        ${resistorV(114, 122, 286, 'RG', fmtR(dc.rg), 'left')}
        ${nodeTag(184, 96, 'Gate (G)', C.vin)}
        <circle cx="184" cy="122" r="3.8" fill="#ffffff" stroke="${C.vin}" stroke-width="2" />

        <!-- G 與 S 間之開路控制電壓 vgs -->
        <line x1="192" y1="122" x2="294" y2="122" stroke="${C.vin}" stroke-width="1.3" stroke-dasharray="4,4" opacity="0.7" />
        <text x="206" y="114" font-size="11" font-weight="800" fill="${C.vin}">+</text>
        <text x="242" y="113" text-anchor="middle" font-size="11" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${C.vin}">vgs</text>
        <text x="278" y="114" font-size="11" font-weight="800" fill="${C.vin}">−</text>
        <text x="242" y="138" text-anchor="middle" font-size="8.8" font-weight="700" fill="${C.muted}">(開路 IG=0)</text>

        <!-- Source 輸出匯流排與 gm·vgs 向上注入 -->
        ${line(304, 122, 514, 122)}
        ${dot(304, 122)}
        ${nodeTag(304, 96, 'Source (S)', C.vout)}
        ${depCurrentSourceV(304, 122, 286, 'gm·vgs', `gm=${gmText}`, 'up', 'left')}

        <!-- ro, RS, RL -->
        ${resistorV(366, 122, 286, 'ro', roText, 'right', C.muted)}
        ${dot(366, 122)}
        ${resistorV(426, 122, 286, 'RS', fmtR(params.rs), 'right')}
        ${dot(426, 122)}
        ${impedanceArrow(456, 114, 'Rout', routText, 'left', C.vout)}
        ${resistorV(484, 122, 286, 'RL', fmtR(params.rl), 'right')}
        ${dot(484, 122)}
        ${terminal(518, 122, 'vout', C.vout, 'top')}

        <!-- 共汲極底部交流地線 -->
        ${line(114, 286, 484, 286)}
        ${dot(304, 286)}
        ${dot(366, 286)}
        ${dot(426, 286)}
        ${ground(298, 286, 'Drain D (AC GND)')}
      `;
      return wrapSvg(inner, 'CD 小訊號等效模型 (源極隨耦器)', `Av = +${ac.av.toFixed(3)}x`);
    }

    // 6. MOSFET CG 小訊號 T 型等效模型
    const inner = `
      ${terminal(40, 122, 'vin', C.vin, 'top')}
      ${line(45, 122, 184, 122)}
      ${dot(108, 122)}
      ${dot(184, 122)}
      ${impedanceArrow(82, 114, 'Rin', rinText, 'right', C.vin)}

      <!-- RS 與等效跨導輸入電阻 1/gm -->
      ${resistorV(108, 122, 286, 'RS', fmtR(params.rs), 'left')}
      ${nodeTag(184, 96, 'Source (S)', C.vin)}
      ${resistorV(184, 122, 286, '1/gm', reSmallText, 'right', C.accent)}
      <text x="158" y="205" text-anchor="middle" font-size="10" font-weight="800" font-family="'JetBrains Mono', monospace" fill="${C.vin}">id ↓</text>

      <!-- 相依電流源 gm·vin 向上注入 Drain (同相) -->
      ${nodeTag(322, 96, 'Drain (D)', C.vout)}
      ${depCurrentSourceV(322, 122, 286, 'gm·vin', `gm=${gmText}`, 'up', 'left')}

      <!-- 輸出匯流排 ro, RD, RL -->
      ${line(322, 122, 514, 122)}
      ${dot(322, 122)}
      ${resistorV(374, 122, 286, 'ro', roText, 'right', C.muted)}
      ${dot(374, 122)}
      ${resistorV(432, 122, 286, 'RD', fmtR(params.rd), 'right')}
      ${dot(432, 122)}
      ${impedanceArrow(460, 114, 'Rout', routText, 'left', C.vout)}
      ${resistorV(488, 122, 286, 'RL', fmtR(params.rl), 'right')}
      ${dot(488, 122)}
      ${terminal(520, 122, 'vout', C.vout, 'top')}

      <!-- 共閘極底部交流地線 -->
      ${line(108, 286, 488, 286)}
      ${dot(184, 286)}
      ${dot(322, 286)}
      ${dot(374, 286)}
      ${dot(432, 286)}
      ${ground(298, 286, 'Gate G (AC GND via CG)')}
    `;
    return wrapSvg(inner, 'CG 小訊號 T 型等效模型 (閘極接地)', `Av = +${ac.av.toFixed(2)}x`);
  }

  /**
   * 繪製雙通道示波器波形 SVG (支援 CH1 Vin / CH2 Vout、削波上限虛線、AC/DC 模式)
   */
  function drawOscilloscope(analysis, waveData, opts = {}) {
    const W = 600, H = 260;
    const padL = 52, padR = 20, padT = 26, padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const midY = padT + plotH / 2;

    const coupling = opts.coupling || 'AC'; // 'AC' | 'DC'
    const vinArr = waveData.vin;
    const voutArr = coupling === 'DC' ? waveData.voutTotal : waveData.voutAc;
    const voutIdealArr = waveData.voutIdeal;

    const vinPeak = Math.max(analysis.sim.vinPeakV, 0.001);
    const maxPos = analysis.sim.maxPosSwing;
    const maxNeg = analysis.sim.maxNegSwing;

    // 決定 CH2 (Vout) 的垂直滿刻度範圍 (自動調整適合閱讀的示波器刻度)
    let yMin, yMax;
    if (coupling === 'DC') {
      yMin = 0;
      yMax = Math.max(analysis.dc.vSupply, 1);
    } else {
      const refPeak = Math.max(
        waveData.voutPeakActual * 1.25,
        Math.min(analysis.sim.voutIdealPeak, Math.max(maxPos, Math.abs(maxNeg), 0.5) * 1.35),
        Math.max(maxPos, Math.abs(maxNeg)) * 1.15,
        0.5
      );
      // 向上取整至漂亮刻度
      const niceSteps = [0.5, 1, 2, 3, 5, 8, 10, 15, 20];
      let bound = niceSteps.find(s => s >= refPeak) || Math.ceil(refPeak);
      yMin = -bound;
      yMax = bound;
    }

    const mapX = (idx) => padL + (idx / (vinArr.length - 1)) * plotW;
    const mapYOut = (v) => padT + ((yMax - v) / (yMax - yMin)) * plotH;
    // CH1 (Vin) 獨立正規化顯示，佔用中央 ±34% 高度，確保 mV 級小輸入訊號也能清楚對照相位！
    const mapYIn = (v) => midY - (v / vinPeak) * (plotH * 0.34);

    // 格線
    let gridSvg = '';
    const vDivs = 4;
    for (let i = 0; i <= vDivs; i++) {
      const gy = padT + (i / vDivs) * plotH;
      const val = yMax - (i / vDivs) * (yMax - yMin);
      gridSvg += `<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="${i === 2 && coupling === 'AC' ? '#475569' : '#263244'}" stroke-width="${i === 2 && coupling === 'AC' ? 1.4 : 1}" />`;
      gridSvg += `<text x="${padL - 7}" y="${gy + 3.5}" text-anchor="end" font-size="9.5" font-family="'JetBrains Mono', monospace" fill="#94a3b8">${val >= 0 && coupling === 'AC' ? '+' : ''}${val.toFixed(1)}V</text>`;
    }
    const hDivs = 8;
    for (let i = 0; i <= hDivs; i++) {
      const gx = padL + (i / hDivs) * plotW;
      gridSvg += `<line x1="${gx}" y1="${padT}" x2="${gx}" y2="${H - padB}" stroke="#263244" stroke-width="1" />`;
    }

    // 繪製削波上下邊界虛線 (僅在正常工作區顯示)
    let limitSvg = '';
    const isNormal = (analysis.family === 'BJT' && analysis.region === 'active') ||
                     (analysis.family === 'MOSFET' && analysis.region === 'saturation');
    if (isNormal) {
      const topLimitVal = coupling === 'DC' ? (analysis.dc.voutDc + maxPos) : maxPos;
      const botLimitVal = coupling === 'DC' ? (analysis.dc.voutDc + maxNeg) : maxNeg;
      const yTopLim = mapYOut(topLimitVal);
      const yBotLim = mapYOut(botLimitVal);

      if (yTopLim >= padT && yTopLim <= H - padB) {
        limitSvg += `<line x1="${padL}" y1="${yTopLim}" x2="${W - padR}" y2="${yTopLim}" stroke="#f59e0b" stroke-width="1" stroke-dasharray="5,4" opacity="0.65" />`;
        limitSvg += `<text x="${W - padR - 4}" y="${yTopLim - 4}" text-anchor="end" font-size="8.5" font-family="'JetBrains Mono', monospace" fill="#fbbf24">上限 ${topLimitVal.toFixed(2)}V</text>`;
      }
      if (yBotLim >= padT && yBotLim <= H - padB) {
        limitSvg += `<line x1="${padL}" y1="${yBotLim}" x2="${W - padR}" y2="${yBotLim}" stroke="#f59e0b" stroke-width="1" stroke-dasharray="5,4" opacity="0.65" />`;
        limitSvg += `<text x="${W - padR - 4}" y="${yBotLim + 11}" text-anchor="end" font-size="8.5" font-family="'JetBrains Mono', monospace" fill="#fbbf24">下限 ${botLimitVal.toFixed(2)}V</text>`;
      }
      if (coupling === 'DC') {
        const yDc = mapYOut(analysis.dc.voutDc);
        limitSvg += `<line x1="${padL}" y1="${yDc}" x2="${W - padR}" y2="${yDc}" stroke="#64748b" stroke-width="1" stroke-dasharray="3,3" />`;
        limitSvg += `<text x="${padL + 6}" y="${yDc - 4}" font-size="8.5" font-family="'JetBrains Mono', monospace" fill="#cbd5e1">DC Q-Point: ${analysis.dc.voutDc.toFixed(2)}V</text>`;
      }
    }

    // CH1 輸入波形路徑
    const inPts = vinArr.map((v, i) => `${mapX(i).toFixed(1)},${mapYIn(v).toFixed(1)}`).join(' ');

    // 理想未削波虛線 (若發生削波時顯示供對照)
    let idealSvg = '';
    if ((waveData.anyClipPos || waveData.anyClipNeg) && isNormal) {
      const idealPts = voutIdealArr.map((v, i) => {
        const val = coupling === 'DC' ? (analysis.dc.voutDc + v) : v;
        const clampedY = Math.max(padT, Math.min(H - padB, mapYOut(val)));
        return `${mapX(i).toFixed(1)},${clampedY.toFixed(1)}`;
      }).join(' ');
      idealSvg = `<polyline points="${idealPts}" fill="none" stroke="#f87171" stroke-width="1.3" stroke-dasharray="4,3" opacity="0.55" />`;
    }

    // CH2 實際輸出波形路徑
    const outColor = (waveData.anyClipPos || waveData.anyClipNeg || !isNormal) ? '#fb7185' : '#34d399';
    const outPts = voutArr.map((v, i) => {
      const clampedY = Math.max(padT, Math.min(H - padB, mapYOut(v)));
      return `${mapX(i).toFixed(1)},${clampedY.toFixed(1)}`;
    }).join(' ');

    const periodMs = 1000 / Math.max(1, opts.freqHz || 1000);
    const totalTimeMs = periodMs * 2;
    const timeLabel = totalTimeMs >= 1 ? `${totalTimeMs.toFixed(2)} ms` : `${(totalTimeMs * 1000).toFixed(0)} µs`;

    return `
      <svg viewBox="0 0 ${W} ${H}" class="amp-scope-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <clipPath id="scope-plot-clip">
            <rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" />
          </clipPath>
        </defs>
        <!-- 儀表深色示波器螢幕 -->
        <rect x="0" y="0" width="${W}" height="${H}" rx="10" fill="#0f172a" />
        <rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" fill="#131e31" stroke="#334155" stroke-width="1" />

        <!-- 格線與刻度 -->
        ${gridSvg}
        ${limitSvg}

        <!-- 波形繪製 -->
        <g clip-path="url(#scope-plot-clip)">
          <polyline points="${inPts}" fill="none" stroke="#38bdf8" stroke-width="2" opacity="0.9" />
          ${idealSvg}
          <polyline points="${outPts}" fill="none" stroke="${outColor}" stroke-width="2.6" />
        </g>

        <!-- 頂部示波器狀態資訊列 -->
        <text x="${padL}" y="16" font-size="10" font-weight="700" font-family="'JetBrains Mono', monospace" fill="#38bdf8">● CH1 Vin: ${(vinPeak * 1000).toFixed(0)}mVp (獨立縮放)</text>
        <text x="${padL + 215}" y="16" font-size="10" font-weight="700" font-family="'JetBrains Mono', monospace" fill="${outColor}">● CH2 Vout (${coupling}): ${waveData.voutPeakActual.toFixed(2)}Vp</text>
        <text x="${W - padR}" y="16" text-anchor="end" font-size="9.5" font-weight="600" font-family="'JetBrains Mono', monospace" fill="#94a3b8">2 週期 = ${timeLabel}</text>

        <!-- 底部時間軸標記 -->
        <text x="${padL}" y="${H - 10}" font-size="9" font-family="'JetBrains Mono', monospace" fill="#64748b">0</text>
        <text x="${padL + plotW / 2}" y="${H - 10}" text-anchor="middle" font-size="9" font-family="'JetBrains Mono', monospace" fill="#64748b">1T (${(periodMs >= 1 ? periodMs.toFixed(2) + 'ms' : (periodMs * 1000).toFixed(0) + 'µs')})</text>
        <text x="${W - padR}" y="${H - 10}" text-anchor="end" font-size="9" font-family="'JetBrains Mono', monospace" fill="#64748b">2T (${timeLabel})</text>
      </svg>
    `;
  }

  window.AmplifierSvg = {
    drawSchematic,
    drawSmallSignal,
    drawOscilloscope
  };
})();
