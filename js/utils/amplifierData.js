/**
 * amplifierData.js
 * BJT / MOSFET 六大基本放大器組態資料庫與電路分析模擬核心引擎
 * 支援：
 *  - BJT: 共射極 (CE)、共集極 (CC / 射極隨耦器)、共基極 (CB)
 *  - MOSFET: 共源極 (CS)、共汲極 (CD / 源極隨耦器)、共閘極 (CG)
 * 提供精準直流工作點 (Q-Point)、工作區診斷、小訊號參數 (gm, rπ, re, ro)、
 * 交流指標 (Av, Ai, Rin, Rout)、擺幅上限與削波失真時域波形模擬。
 */

(function() {
  'use strict';

  const VT = 0.026; // 室溫熱電壓 (26 mV @ 300K)

  /**
   * 計算電阻並聯 (支援 Infinity)
   */
  function parallel(...resistors) {
    let invSum = 0;
    for (let i = 0; i < resistors.length; i++) {
      const r = resistors[i];
      if (r === undefined || r === null || isNaN(r)) continue;
      if (r <= 0) return 0;
      if (!isFinite(r)) continue;
      invSum += 1 / r;
    }
    return invSum === 0 ? Infinity : 1 / invSum;
  }

  /**
   * 格式化電阻數值字串
   */
  function fmtR(ohms) {
    if (!isFinite(ohms)) return '∞ (開路)';
    if (ohms < 0) return '--';
    if (window.UnitConverter) {
      return window.UnitConverter.formatResistance(ohms).formatted;
    }
    if (ohms >= 1e6) return `${(ohms / 1e6).toFixed(2)} MΩ`;
    if (ohms >= 1e3) return `${(ohms / 1e3).toFixed(2)} kΩ`;
    return `${ohms.toFixed(1)} Ω`;
  }

  /**
   * 格式化電流數值字串 (輸入為安培 A)
   */
  function fmtI(amps) {
    if (isNaN(amps)) return '--';
    const absA = Math.abs(amps);
    if (absA === 0) return '0 mA';
    if (absA >= 1) return `${amps.toFixed(3)} A`;
    if (absA >= 1e-3) return `${(amps * 1e3).toFixed(2)} mA`;
    return `${(amps * 1e6).toFixed(1)} µA`;
  }

  /**
   * 格式化轉導 gm (輸入為西門子 S)
   */
  function fmtGm(siemens) {
    if (isNaN(siemens) || siemens <= 0) return '0 mS';
    if (siemens >= 1) return `${siemens.toFixed(3)} S`;
    return `${(siemens * 1e3).toFixed(2)} mS`;
  }

  /**
   * 六大組態資料庫
   */
  const TOPOLOGIES = {
    'bjt-ce': {
      id: 'bjt-ce',
      family: 'BJT',
      code: 'CE',
      name: '共射極放大器',
      enName: 'Common Emitter (CE)',
      shortDesc: '最經典的 BJT 電壓與電流雙放大組態，具備高電壓增益與 180° 反相特性。',
      terminals: { input: '基極 (B)', output: '集極 (C)', common: '射極 (E)' },
      hasBypassCap: true,
      bypassLabel: '射極旁路電容 CE',
      hasCollectorDrainR: true,
      modelName: '混合 π 模型 (Hybrid-π Model)',
      phase: '180° 反相',
      phaseType: 'inverting',
      ratings: {
        av: { level: '高', score: 90, note: '負值 (反相)，可達數十至上百倍' },
        ai: { level: '高', score: 85, note: '受 β 與偏壓電阻分流影響' },
        rin: { level: '中', score: 50, note: '通常數 kΩ (未旁路 RE 時提高)' },
        rout: { level: '中高', score: 65, note: '約等於 RC ∥ ro' },
        bandwidth: { level: '中低', score: 40, note: '受基極-集極電容 Cμ 米勒效應限制' }
      },
      defaults: {
        vcc: 12,
        r1: 47000,
        r2: 10000,
        rc: 3300,
        re: 1000,
        rl: 10000,
        beta: 100,
        va: 100,
        bypassed: true,
        vinPeakMv: 20,
        freqHz: 1000
      },
      presets: [
        {
          name: '標準音頻前級 (CE 旁路)',
          desc: '高增益平衡工作點',
          params: { vcc: 12, r1: 47000, r2: 10000, rc: 3300, re: 1000, rl: 10000, beta: 100, va: 100, bypassed: true, vinPeakMv: 20 }
        },
        {
          name: '射極退化穩定增益 (無 CE)',
          desc: '移除 CE 換取線性度與穩定增益 ≈ -RC/RE',
          params: { vcc: 12, r1: 47000, r2: 10000, rc: 3300, re: 1000, rl: 10000, beta: 100, va: 100, bypassed: false, vinPeakMv: 400 }
        },
        {
          name: '過大訊號削波示範',
          desc: '輸入過大導致波形上下削波失真',
          params: { vcc: 12, r1: 47000, r2: 10000, rc: 3300, re: 1000, rl: 10000, beta: 100, va: 100, bypassed: true, vinPeakMv: 60 }
        }
      ],
      pros: [
        '同時具備高電壓增益與高電流增益，功率放大能力最強',
        '單級即可實現數十至上百倍電壓放大，元件結構精簡',
        '移除射極旁路電容 CE 後，增益近似 -RC / RE，大幅降低對 β 與溫度的敏感度'
      ],
      cons: [
        '高頻響應受限於 Cμ 產生的米勒效應 (Miller Effect)，高頻頻寬較窄',
        '輸出阻抗較高 (≈ RC)，直接驅動低阻抗負載 (如喇叭) 時增益會大幅衰減',
        '無退化電阻時輸入信號容許範圍極小 (通常需 < 10~20mV 避免非線性失真)'
      ],
      applications: [
        '音頻麥克風前級放大器',
        '多級放大器的核心電壓增益級',
        '感測器微弱訊號放大電路',
        '低頻類比訊號處理'
      ],
      pitfalls: [
        '【忘記串接耦合電容 C1/C2】若訊號源或負載直接接到基極/集極，直流偏壓點會瞬間被拉偏甚至進入飽和/截止。',
        '【CE 旁路電容容值過小】在低頻訊號下若 XC = 1/(2πfCE) 未遠小於 re，低頻增益會嚴重衰減。',
        '【工作點過高或過低】設計 Q 點時應盡量讓 VCE 接近 VCC/2 (扣掉 VE)，否則輸出正半週或負半週會提早削波。'
      ]
    },

    'bjt-cc': {
      id: 'bjt-cc',
      family: 'BJT',
      code: 'CC',
      name: '共集極放大器 (射極隨耦器)',
      enName: 'Common Collector / Emitter Follower (CC)',
      shortDesc: '電壓增益略小於 1 且同相，擁有高輸入阻抗與極低輸出阻抗，專為阻抗匹配與緩衝而生。',
      terminals: { input: '基極 (B)', output: '射極 (E)', common: '集極 (C → AC GND)' },
      hasBypassCap: false,
      bypassLabel: '',
      hasCollectorDrainR: false,
      modelName: '混合 π 模型 (射極輸出組態)',
      phase: '0° 同相',
      phaseType: 'non-inverting',
      ratings: {
        av: { level: '≈ 1', score: 25, note: '略小於 1 (通常 0.95 ~ 0.99)，同相' },
        ai: { level: '高', score: 90, note: '電流放大能力強，約為 β+1 倍 (受 RB 分流)' },
        rin: { level: '高', score: 85, note: '基極看入約 rπ + (β+1)(RE ∥ RL)' },
        rout: { level: '極低', score: 95, note: '約 RE ∥ re (僅數歐姆至數十歐姆)' },
        bandwidth: { level: '高', score: 85, note: '無反相高增益，幾乎無米勒效應' }
      },
      defaults: {
        vcc: 12,
        r1: 22000,
        r2: 22000,
        rc: 0,
        re: 1000,
        rl: 1000,
        beta: 100,
        va: 100,
        bypassed: false,
        vinPeakMv: 1000,
        freqHz: 1000
      },
      presets: [
        {
          name: '標準阻抗緩衝器',
          desc: '高輸入阻抗、低輸出阻抗，電壓幾乎 1:1 跟隨',
          params: { vcc: 12, r1: 22000, r2: 22000, rc: 0, re: 1000, rl: 1000, beta: 100, va: 100, bypassed: false, vinPeakMv: 1000 }
        },
        {
          name: '驅動低阻負載 (RL=100Ω)',
          desc: '觀察負載過重時負半週提早截止削波',
          params: { vcc: 12, r1: 22000, r2: 22000, rc: 0, re: 1000, rl: 100, beta: 100, va: 100, bypassed: false, vinPeakMv: 1000 }
        },
        {
          name: '高偏壓大電流輸出',
          desc: '降低 RE 提升負載驅動擺幅',
          params: { vcc: 12, r1: 15000, r2: 15000, rc: 0, re: 330, rl: 330, beta: 100, va: 100, bypassed: false, vinPeakMv: 2000 }
        }
      ],
      pros: [
        '輸出阻抗極低，可有效驅動低阻抗負載或長電纜而不造成嚴重壓降',
        '輸入阻抗高，接在高輸出阻抗前級 (如 CE) 後方不會產生負載效應',
        '高頻寬、高線性度、零反相，極適合作為多級放大器的輸出緩衝級'
      ],
      cons: [
        '沒有電壓放大能力 (Av 永遠小於 1)',
        '負半週輸出擺幅受限於靜態電流 IE × (RE ∥ RL)，重載時容易發生底部截止削波',
        '基極與射極間存在約 0.7V 直流壓降偏移 (DC Level Shift)'
      ],
      applications: [
        '阻抗匹配緩衝級 (Buffer Stage)',
        '多級放大器的末級驅動 (如 CE + CC 組合)',
        '線性穩壓電路的射極輸出控制',
        'ADC 輸入前級隔離驅動'
      ],
      pitfalls: [
        '【重載底部削波】當 RL 遠小於 RE 時，射極電晶體無法主動「拉低」電流，只能靠 RE 放電，負半週極易提早削平。',
        '【誤加射極旁路電容】CC 的輸出就在射極！若誤接旁路電容到地，會直接把整個輸出訊號短路成零。',
        '【輸入阻抗受 R1∥R2 拖累】即使電晶體基極輸入阻抗高達數十 kΩ，若 R1、R2 阻值選太小，整體 Rin 仍會被偏壓電阻拉低。'
      ]
    },

    'bjt-cb': {
      id: 'bjt-cb',
      family: 'BJT',
      code: 'CB',
      name: '共基極放大器',
      enName: 'Common Base (CB)',
      shortDesc: '基極交流接地、射極輸入、集極輸出。具備極低輸入阻抗、同相高電壓增益與絕佳高頻頻寬。',
      terminals: { input: '射極 (E)', output: '集極 (C)', common: '基極 (B → AC GND)' },
      hasBypassCap: false,
      bypassLabel: '',
      hasCollectorDrainR: true,
      modelName: 'T 型 / 混合 π 小訊號模型 (基極接地)',
      phase: '0° 同相',
      phaseType: 'non-inverting',
      ratings: {
        av: { level: '高', score: 90, note: '正值 (同相)，量值與 CE 相同 ≈ +gm(RC∥RL)' },
        ai: { level: '≈ 1', score: 25, note: '略小於 1 (α = β/(β+1) ≈ 0.99)' },
        rin: { level: '極低', score: 15, note: '約 RE ∥ re (僅數十歐姆)' },
        rout: { level: '高', score: 80, note: '約 RC ∥ ro，電流源特性極佳' },
        bandwidth: { level: '極高', score: 95, note: '基極接地隔離輸出輸入，無米勒效應！' }
      },
      defaults: {
        vcc: 12,
        r1: 47000,
        r2: 10000,
        rc: 3300,
        re: 1000,
        rl: 10000,
        beta: 100,
        va: 100,
        bypassed: false,
        vinPeakMv: 20,
        freqHz: 1000
      },
      presets: [
        {
          name: '標準高頻電壓放大',
          desc: '低輸入阻抗匹配、同相高增益',
          params: { vcc: 12, r1: 47000, r2: 10000, rc: 3300, re: 1000, rl: 10000, beta: 100, va: 100, bypassed: false, vinPeakMv: 20 }
        },
        {
          name: '50Ω 射頻輸入匹配',
          desc: '調整 IC ≈ 0.5mA 使 Rin ≈ re ≈ 50Ω',
          params: { vcc: 12, r1: 68000, r2: 10000, rc: 6800, re: 1500, rl: 10000, beta: 100, va: 100, bypassed: false, vinPeakMv: 25 }
        }
      ],
      pros: [
        '無米勒效應 (基極電容接交流地形成屏蔽)，擁有三種 BJT 組態中最高的高頻截止頻率',
        '電壓增益與共射極一樣高，但輸出與輸入為同相 (0°)',
        '極低的輸入阻抗可自然匹配 50Ω / 75Ω 同軸電纜或動圈式麥克風'
      ],
      cons: [
        '輸入阻抗極低 (re ≈ 26mV/IE)，若訊號源內阻較高會造成嚴重分壓衰減',
        '無電流增益 (Ai < 1)，無法單獨作為高功率輸入緩衝器',
        '需額外在基極並聯大容量旁路電容 CB 確保基極處於良好交流接地'
      ],
      applications: [
        '射頻 (RF) 高頻低雜訊放大器 (LNA) 與 50Ω 匹配級',
        'Cascode (疊接放大器) 的上層電晶體 (CE + CB 消除米勒效應)',
        '電流緩衝器 (低阻進、高阻出)',
        '寬頻示波器與通訊接收機前級'
      ],
      pitfalls: [
        '【遺漏基極旁路電容 CB】CB 組態的核心是基極必須「交流接地」，若未加 CB，分壓電阻 R1∥R2 會殘留進訊號路徑導致增益崩潰。',
        '【訊號源內阻忽略】實驗室函數波產生器內阻通常為 50Ω，若 re 僅 20Ω，實際進入射極的訊號會被內阻吃掉超過 70%！'
      ]
    },

    'mos-cs': {
      id: 'mos-cs',
      family: 'MOSFET',
      code: 'CS',
      name: '共源極放大器',
      enName: 'Common Source (CS)',
      shortDesc: 'MOSFET 最核心的反相電壓放大組態，兼具極高輸入阻抗 (絕緣閘極) 與優異整合度。',
      terminals: { input: '閘極 (G)', output: '汲極 (D)', common: '源極 (S)' },
      hasBypassCap: true,
      bypassLabel: '源極旁路電容 CS',
      hasCollectorDrainR: true,
      modelName: 'MOSFET 小訊號等效模型 (閘極開路)',
      phase: '180° 反相',
      phaseType: 'inverting',
      ratings: {
        av: { level: '中高', score: 80, note: '負值 (反相)，≈ -gm(RD∥RL∥ro)' },
        ai: { level: '極高', score: 95, note: '閘極直流電流為 0，僅受 RG 分流' },
        rin: { level: '極高', score: 95, note: '完全取決於偏壓電阻 RG = R1 ∥ R2 (可達 MΩ 級)' },
        rout: { level: '中高', score: 65, note: '約等於 RD ∥ ro' },
        bandwidth: { level: '中低', score: 45, note: '受 Cgd 米勒效應影響' }
      },
      defaults: {
        vdd: 12,
        r1: 1000000,
        r2: 500000,
        rd: 2200,
        rs: 1000,
        rl: 10000,
        vth: 1.5,
        kn: 4.0,
        lambda: 0.01,
        bypassed: true,
        vinPeakMv: 200,
        freqHz: 1000
      },
      presets: [
        {
          name: '標準高阻輸入放大 (CS 旁路)',
          desc: '飽和區標準操作，無失真反相放大',
          params: { vdd: 12, r1: 1000000, r2: 500000, rd: 2200, rs: 1000, rl: 10000, vth: 1.5, kn: 4.0, lambda: 0.01, bypassed: true, vinPeakMv: 200 }
        },
        {
          name: '源極退化線性放大 (無 CS)',
          desc: '移除 CS 電容降低失真並穩定增益',
          params: { vdd: 12, r1: 1000000, r2: 500000, rd: 2200, rs: 1000, rl: 10000, vth: 1.5, kn: 4.0, lambda: 0.01, bypassed: false, vinPeakMv: 600 }
        },
        {
          name: '三極管區 (Triode) 失真示範',
          desc: 'RD 過大導致 VDS < VOV 跌出飽和區',
          params: { vdd: 12, r1: 1000000, r2: 500000, rd: 6800, rs: 1000, rl: 10000, vth: 1.5, kn: 4.0, lambda: 0.01, bypassed: true, vinPeakMv: 200 }
        }
      ],
      pros: [
        '閘極具絕緣氧化層，輸入阻抗可輕鬆設計至數百 kΩ ~ 數十 MΩ，不消耗前級電流',
        '無熱失控問題 (高溫時遷移率下降具負溫度係數)，積體電路整合密度極高',
        '相比 BJT 容許更大的小訊號輸入振幅 (因跨導線性範圍由 VOV 決定而非固定 26mV)'
      ],
      cons: [
        '相同靜態電流下，MOSFET 的跨導 gm 通常遠小於 BJT，單級電壓增益較 CE 低',
        '高頻時同樣受閘極-汲極寄生電容 Cgd 的米勒效應限制',
        '靜電放電 (ESD) 敏感，閘極不可懸空'
      ],
      applications: [
        'CMOS 運算放大器與類比 IC 核心增益級',
        '電吉他/電容式麥克風等極高阻抗感測器前級',
        '射頻前端低雜訊放大與混頻器',
        '音頻緩衝與類比訊號切換放大'
      ],
      pitfalls: [
        '【誤把 MOSFET 飽和區當 BJT 飽和區】切記！MOSFET 正常線性放大必須工作在「飽和區 (VDS ≥ VGS - Vth)」，而 BJT 是在「主動區」。',
        '【閘極忘記接直流偏壓迴路】閘極絕緣，若輸入端只接電容沒接 R1/R2 下拉參考電位，閘極會浮接感應雜訊甚至擊穿氧化層。',
        '【選用功率 MOS 做小訊號實驗】如 IRF540 等功率管輸入電容 Ciss 達數千 pF，高頻極易衰減，小訊號實驗建議選用 2N7000 或 BS170。'
      ]
    },

    'mos-cd': {
      id: 'mos-cd',
      family: 'MOSFET',
      code: 'CD',
      name: '共汲極放大器 (源極隨耦器)',
      enName: 'Common Drain / Source Follower (CD)',
      shortDesc: 'MOSFET 版本的電壓隨耦緩衝器，具備超高輸入阻抗、低輸出阻抗與 0° 同相輸出。',
      terminals: { input: '閘極 (G)', output: '源極 (S)', common: '汲極 (D → AC GND)' },
      hasBypassCap: false,
      bypassLabel: '',
      hasCollectorDrainR: false,
      modelName: 'MOSFET 小訊號模型 (源極輸出組態)',
      phase: '0° 同相',
      phaseType: 'non-inverting',
      ratings: {
        av: { level: '< 1', score: 25, note: '同相且小於 1，≈ gm(RS∥RL)/(1 + gm(RS∥RL))' },
        ai: { level: '極高', score: 95, note: '輸入幾乎不耗電流，驅動能力取決於 RS 與 ID' },
        rin: { level: '極高', score: 95, note: '等於閘極偏壓電阻 RG = R1 ∥ R2' },
        rout: { level: '低', score: 85, note: '約 RS ∥ (1/gm)，通常數十至數百歐姆' },
        bandwidth: { level: '高', score: 85, note: '無反相高增益，頻寬表現優異' }
      },
      defaults: {
        vdd: 12,
        r1: 1000000,
        r2: 1000000,
        rd: 0,
        rs: 1000,
        rl: 1000,
        vth: 1.5,
        kn: 4.0,
        lambda: 0.01,
        bypassed: false,
        vinPeakMv: 1000,
        freqHz: 1000
      },
      presets: [
        {
          name: '高阻輸入緩衝器',
          desc: '極高輸入阻抗 (500kΩ) 轉換至低輸出阻抗',
          params: { vdd: 12, r1: 1000000, r2: 1000000, rd: 0, rs: 1000, rl: 1000, vth: 1.5, kn: 4.0, lambda: 0.01, bypassed: false, vinPeakMv: 1000 }
        },
        {
          name: '高 gm 強化跟隨精度',
          desc: '使用較高 kn 元件使增益更逼近 1',
          params: { vdd: 12, r1: 1000000, r2: 1000000, rd: 0, rs: 1000, rl: 2200, vth: 1.5, kn: 15.0, lambda: 0.01, bypassed: false, vinPeakMv: 1000 }
        }
      ],
      pros: [
        '輸入阻抗極高，不會對微弱或高阻訊號源造成任何分壓損失',
        '輸出阻抗較低 (≈ 1/gm)，適合驅動電容性負載或下一級低阻輸入',
        '同時可作為類比積體電路中的直流電位平移器 (Level Shifter)'
      ],
      cons: [
        '電壓增益小於 1，且因 MOSFET 的 gm 較 BJT 小，增益通常落在 0.6 ~ 0.9 (不如 BJT 射極隨耦器貼近 1)',
        '在 IC 製程中若源極未接基體 (Body)，會產生基體效應 (Body Effect, gmb) 進一步降低增益',
        '受限於 VGS 較大 (1.5V ~ 3V)，可用輸出動態擺幅會被吃掉較多電壓裕度'
      ],
      applications: [
        '高阻抗感測器/拾音器阻抗轉換緩衝級',
        'CMOS 運放內部輸出緩衝與電位平移 (Level Shifter)',
        '類比多工與取樣保持 (Sample & Hold) 緩衝器',
        '主動探棒 (Active Probe) 前端輸入級'
      ],
      pitfalls: [
        '【增益不如預期接近 1】若 gm × (RS∥RL) 不夠大 (例如只有 2)，增益僅 2/(1+2) = 0.67，這是 MOSFET 跨導較小的正常現象，並非電路接錯。',
        '【基體效應忽略】在四端點 IC MOSFET 中，若源極電位浮動而 Body 接地，Vth 會隨 VS 上升而增加，使 Av 進一步下降。'
      ]
    },

    'mos-cg': {
      id: 'mos-cg',
      family: 'MOSFET',
      code: 'CG',
      name: '共閘極放大器',
      enName: 'Common Gate (CG)',
      shortDesc: '閘極交流接地、源極輸入、汲極輸出。具低輸入阻抗、同相電壓放大與優異高頻響應。',
      terminals: { input: '源極 (S)', output: '汲極 (D)', common: '閘極 (G → AC GND)' },
      hasBypassCap: false,
      bypassLabel: '',
      hasCollectorDrainR: true,
      modelName: 'MOSFET 小訊號模型 (閘極接地)',
      phase: '0° 同相',
      phaseType: 'non-inverting',
      ratings: {
        av: { level: '中高', score: 80, note: '正值 (同相)，≈ +gm(RD∥RL∥ro)' },
        ai: { level: '≈ 1', score: 25, note: '電流傳輸接近 1 (受 RS 分流)' },
        rin: { level: '低', score: 20, note: '約 RS ∥ (1/gm)，易於高頻阻抗匹配' },
        rout: { level: '高', score: 80, note: '約 RD ∥ ro' },
        bandwidth: { level: '極高', score: 95, note: '閘極交流接地屏蔽輸出入，無米勒效應' }
      },
      defaults: {
        vdd: 12,
        r1: 1000000,
        r2: 500000,
        rd: 2200,
        rs: 1000,
        rl: 10000,
        vth: 1.5,
        kn: 4.0,
        lambda: 0.01,
        bypassed: false,
        vinPeakMv: 200,
        freqHz: 1000
      },
      presets: [
        {
          name: '標準寬頻同相放大',
          desc: '低阻進、高阻出，同相電壓增益',
          params: { vdd: 12, r1: 1000000, r2: 500000, rd: 2200, rs: 1000, rl: 10000, vth: 1.5, kn: 4.0, lambda: 0.01, bypassed: false, vinPeakMv: 200 }
        },
        {
          name: '寬頻 50Ω RF 匹配設定',
          desc: '提高 kn 與電流使 1/gm 趨近 50Ω',
          params: { vdd: 12, r1: 1000000, r2: 680000, rd: 1000, rs: 470, rl: 10000, vth: 1.5, kn: 25.0, lambda: 0.01, bypassed: false, vinPeakMv: 100 }
        }
      ],
      pros: [
        '徹底消除米勒效應，在高頻射頻 (RF) 與光通訊跨阻放大領域表現卓越',
        '輸入阻抗 1/gm 容易透過調整偏壓電流精確匹配 50Ω 傳輸線',
        '常與 CS 串接構成 CMOS Cascode 結構，同時獲得超高增益、高輸出阻抗與寬頻帶'
      ],
      cons: [
        '失去了 MOSFET 原本高輸入阻抗的優勢 (Rin ≈ 1/gm 僅數十至數百歐姆)',
        '與 CB 一樣無電流增益 (Ai ≤ 1)',
        '需要穩定的閘極偏壓與低感抗的閘極旁路電容 CG'
      ],
      applications: [
        'RF CMOS 寬頻低雜訊放大器 (CG-LNA)',
        'CMOS Cascode 疊接放大器上層屏蔽管',
        '光二極體接收機前端電流緩衝級',
        '高頻阻抗轉換器'
      ],
      pitfalls: [
        '【忘記將閘極透過 CG 接地】閘極未做交流接地會導致訊號耦合進偏壓網路，破壞同相放大與高頻屏蔽效果。',
        '【忽略通道長度調變 ro 的耦合】在短通道 MOSFET 中，由於 ro 較小，輸入阻抗會受到負載 RD 影響：Rin ≈ (ro + RD)/(1 + gm·ro)。'
      ]
    }
  };

  /**
   * 直流 + 小訊號 + 時域波形分析引擎
   */
  const AmplifierEngine = {
    /**
     * 主分析函式
     * @param {string} topoId 組態 ID ('bjt-ce', 'bjt-cc', 'bjt-cb', 'mos-cs', 'mos-cd', 'mos-cg')
     * @param {Object} params 電路參數物件
     */
    analyze(topoId, params) {
      const topo = TOPOLOGIES[topoId];
      if (!topo) return null;

      if (topo.family === 'BJT') {
        return this.analyzeBjt(topo, params);
      } else {
        return this.analyzeMosfet(topo, params);
      }
    },

    /**
     * BJT 放大器完整分析
     */
    analyzeBjt(topo, p) {
      const vcc = Math.max(1, Number(p.vcc) || 12);
      const r1 = Math.max(100, Number(p.r1) || 47000);
      const r2 = Math.max(100, Number(p.r2) || 10000);
      const rc = topo.hasCollectorDrainR ? Math.max(10, Number(p.rc) || 3300) : 0;
      const re = Math.max(10, Number(p.re) || 1000);
      const rl = Math.max(10, Number(p.rl) || 10000);
      const beta = Math.max(10, Number(p.beta) || 100);
      const va = Math.max(0, Number(p.va) || 100);
      const bypassed = topo.hasBypassCap ? Boolean(p.bypassed) : false;
      const vinPeakV = (Math.max(0, Number(p.vinPeakMv) || 20)) / 1000;
      const vbeOn = 0.7;
      const vceSat = 0.2;

      // 1. 直流戴維寧等效 (DC Thevenin at Base)
      const rb = parallel(r1, r2);
      const vth = vcc * (r2 / (r1 + r2));

      let region = 'active';
      let regionLabel = '主動區 (正常放大)';
      let regionStatus = 'ok'; // 'ok' | 'warn' | 'error'
      let regionHint = '電晶體工作於線性主動區，可正常進行小訊號放大。';

      let ib = 0, ic = 0, ie = 0;
      let vb = vth, ve = 0, vc = vcc, vce = vcc;

      if (vth <= vbeOn) {
        // 截止區
        region = 'cutoff';
        regionLabel = '截止區 (Cutoff - 無導通)';
        regionStatus = 'error';
        regionHint = `基極偏壓 VTH (${vth.toFixed(2)}V) 低於 VBE (0.7V)，電晶體未導通！請調大 R2 或調小 R1。`;
      } else {
        // 先假設主動區計算
        ib = (vth - vbeOn) / (rb + (beta + 1) * re);
        ic = beta * ib;
        ie = (beta + 1) * ib;
        ve = ie * re;
        vb = ve + vbeOn;
        vc = vcc - ic * rc;
        vce = vc - ve;

        // 檢查是否進入飽和區
        if (vce < vceSat) {
          region = 'saturation';
          regionLabel = '飽和區 (Saturation - 嚴重失真)';
          regionStatus = 'error';
          regionHint = '集極-射極壓降 VCE 降至飽和電壓 (0.2V)，電晶體已飽和失去線性放大能力！請減小 RC 或調低基極偏壓 (增大 R1 / 減小 R2)。';

          // 精確計算飽和區直流點 (VBE=0.7V, VCE=0.2V)
          if (rc > 0) {
            const gSum = (1 / re) + (1 / rb) + (1 / rc);
            const iSum = ((vth - vbeOn) / rb) + ((vcc - vceSat) / rc);
            ve = Math.max(0, iSum / gSum);
            vb = ve + vbeOn;
            vc = ve + vceSat;
            ib = Math.max(0, (vth - vb) / rb);
            ic = Math.max(0, (vcc - vc) / rc);
            ie = ib + ic;
            vce = vceSat;
          } else {
            // CC 極端情況
            ve = Math.max(0, vcc - vceSat);
            vc = vcc;
            vb = ve + vbeOn;
            vce = vceSat;
            ie = ve / re;
            ib = Math.max(0, (vth - vb) / rb);
            ic = Math.max(0, ie - ib);
          }
        }
      }

      // 2. 小訊號參數 (Small-Signal Parameters)
      let gm = 0, rpi = Infinity, reSmall = Infinity, ro = Infinity;
      let rin = rb, rout = rc || re, av = 0, ai = 0;
      let maxPosSwing = 0, maxNegSwing = 0;
      let voutDc = (topo.code === 'CC') ? ve : vc;

      if (region === 'active' && ic > 0) {
        gm = ic / VT;
        rpi = beta / gm;
        reSmall = VT / ie;
        ro = va > 0 ? (va / ic) : Infinity;

        if (topo.code === 'CE') {
          const rAcLoad = parallel(rc, rl);
          const rAcTotal = parallel(rc, rl, ro);

          if (bypassed) {
            rin = parallel(rb, rpi);
            rout = parallel(rc, ro);
            av = -gm * rAcTotal;
            maxPosSwing = ic * rAcLoad;
            maxNegSwing = -(vce - vceSat);
          } else {
            const rinBase = rpi + (beta + 1) * re;
            rin = parallel(rb, rinBase);
            // 含射極退化之輸出阻抗近似
            const roEff = isFinite(ro) ? (ro * (1 + gm * parallel(re, rpi)) + parallel(re, rpi)) : Infinity;
            rout = parallel(rc, roEff);
            av = -(beta * rAcLoad) / rinBase;
            maxPosSwing = ic * rAcLoad;
            maxNegSwing = -(vce - vceSat) * (rAcLoad / (rAcLoad + re));
          }
          ai = av * (rin / rl);
        } else if (topo.code === 'CC') {
          const reAc = parallel(re, rl, ro);
          const rinBase = rpi + (beta + 1) * reAc;
          rin = parallel(rb, rinBase);
          rout = parallel(re, reSmall, ro);
          av = ((beta + 1) * reAc) / rinBase;
          ai = av * (rin / rl);
          maxPosSwing = Math.max(0, vce - vceSat);
          maxNegSwing = -ie * parallel(re, rl);
        } else if (topo.code === 'CB') {
          const rAcLoad = parallel(rc, rl);
          const rAcTotal = parallel(rc, rl, ro);
          rin = parallel(re, reSmall);
          rout = parallel(rc, ro);
          av = gm * rAcTotal;
          ai = av * (rin / rl);
          maxPosSwing = ic * rAcLoad;
          maxNegSwing = -(vce - vceSat);
        }

        // 若 Q 點非常接近邊界給予提醒
        if (Math.min(maxPosSwing, Math.abs(maxNegSwing)) < 0.5) {
          regionStatus = 'warn';
          regionLabel = '主動區 (擺幅餘裕偏小)';
          regionHint = '電晶體位於主動區，但靜態工作點靠近飽和或截止邊界，大訊號時容易發生單邊削波。';
        }
      }

      const avDb = Math.abs(av) > 1e-6 ? 20 * Math.log10(Math.abs(av)) : -Infinity;
      const voutIdealPeak = Math.abs(av) * vinPeakV;

      // 削波檢查
      const clipTop = region === 'active' && voutIdealPeak > maxPosSwing;
      const clipBottom = region === 'active' && voutIdealPeak > Math.abs(maxNegSwing);

      // 建構動態公式步驟
      const formulas = this.buildBjtFormulas(topo, {
        vcc, r1, r2, rc, re, rl, beta, va, bypassed,
        rb, vth, ib, ic, ie, vb, ve, vc, vce,
        gm, rpi, reSmall, ro, rin, rout, av, ai, region
      });

      return {
        topo,
        family: 'BJT',
        region,
        regionLabel,
        regionStatus,
        regionHint,
        dc: {
          vSupply: vcc,
          vNode1: vb, // VB
          vNode2: vc, // VC
          vNode3: ve, // VE
          vDiff: vce, // VCE
          iMain: ic,  // IC
          iCtrl: ib,  // IB
          iCommon: ie,// IE
          vth, rb,
          voutDc
        },
        ac: {
          gm, rpi, reSmall, ro,
          rin, rout, av, avDb, ai,
          bypassed
        },
        sim: {
          vinPeakV,
          voutIdealPeak,
          maxPosSwing: Math.max(0, maxPosSwing),
          maxNegSwing: Math.min(0, maxNegSwing),
          clipTop,
          clipBottom,
          isClipped: clipTop || clipBottom || region !== 'active'
        },
        formulas
      };
    },

    /**
     * MOSFET 放大器完整分析
     */
    analyzeMosfet(topo, p) {
      const vdd = Math.max(1, Number(p.vdd) || 12);
      const r1 = Math.max(1000, Number(p.r1) || 1000000);
      const r2 = Math.max(1000, Number(p.r2) || 500000);
      const rd = topo.hasCollectorDrainR ? Math.max(10, Number(p.rd) || 2200) : 0;
      const rs = Math.max(10, Number(p.rs) || 1000);
      const rl = Math.max(10, Number(p.rl) || 10000);
      const vth = Math.max(0.2, Number(p.vth) || 1.5);
      const knMa = Math.max(0.1, Number(p.kn) || 4.0); // mA/V^2
      const kn = knMa * 1e-3; // A/V^2
      const lambda = Math.max(0, Number(p.lambda) || 0.01);
      const bypassed = topo.hasBypassCap ? Boolean(p.bypassed) : false;
      const vinPeakV = (Math.max(0, Number(p.vinPeakMv) || 200)) / 1000;

      // 1. 直流偏壓分析 (IG = 0)
      const rg = parallel(r1, r2);
      const vg = vdd * (r2 / (r1 + r2));

      let region = 'saturation';
      let regionLabel = '飽和區 (正常放大)';
      let regionStatus = 'ok';
      let regionHint = 'MOSFET 工作於飽和區 (VDS ≥ VOV)，具備穩定跨導與線性放大特性。';

      let id = 0, vs = 0, vd = vdd, vgs = vg, vds = vdd, vov = 0;

      if (vg <= vth) {
        region = 'cutoff';
        regionLabel = '截止區 (Cutoff - 通道關閉)';
        regionStatus = 'error';
        regionHint = `閘極電壓 VG (${vg.toFixed(2)}V) 未達臨界電壓 Vth (${vth.toFixed(2)}V)，通道未導通！請調大 R2 或調小 R1。`;
      } else {
        // 先假設飽和區求解二次方程式：ID = 0.5 * kn * (VG - ID*RS - Vth)^2
        const vEff = vg - vth;
        const K = 0.5 * kn;
        const term = 2 * K * rs * vEff;
        const disc = Math.sqrt(2 * term + 1);
        id = (2 * K * vEff * vEff) / (term + 1 + disc);

        vs = id * rs;
        vgs = vg - vs;
        vov = vgs - vth;
        vd = vdd - id * rd;
        vds = vd - vs;

        // 檢查是否跌入三極管區 (VDS < VOV)
        if (vds < vov) {
          region = 'triode';
          regionLabel = '三極管/線性區 (Triode - 增益驟降)';
          regionStatus = 'error';
          regionHint = `VDS (${vds.toFixed(2)}V) < VOV (${vov.toFixed(2)}V)，MOSFET 跌入三極管區如同可變電阻，增益大幅下降且嚴重失真！請減小 RD 或提高 VDD。`;

          // 以二分法精確求解三極管區電流 ID (範圍保證 0 <= VDS <= VOV，函數單調遞減)
          const idPinch = rd > 0 ? Math.max(0, (vdd - vEff) / rd) : 0;
          const idMax = Math.min(vEff / rs, vdd / (rd + rs));
          let lo = idPinch, hi = Math.max(idPinch, idMax);
          for (let iter = 0; iter < 50; iter++) {
            const mid = 0.5 * (lo + hi);
            const midVov = vg - mid * rs - vth;
            const midVds = vdd - mid * (rd + rs);
            const fVal = kn * (midVov * midVds - 0.5 * midVds * midVds) - mid;
            if (fVal > 0) lo = mid;
            else hi = mid;
          }
          id = 0.5 * (lo + hi);
          vs = id * rs;
          vgs = vg - vs;
          vov = Math.max(0, vgs - vth);
          vd = vdd - id * rd;
          vds = Math.max(0, vd - vs);
        }
      }

      // 2. 小訊號參數分析
      let gm = 0, ro = Infinity;
      let rin = rg, rout = rd || rs, av = 0, ai = 0;
      let maxPosSwing = 0, maxNegSwing = 0;
      let voutDc = (topo.code === 'CD') ? vs : vd;

      if (region === 'saturation' && id > 0) {
        gm = kn * vov;
        ro = lambda > 0 ? (1 / (lambda * id)) : Infinity;

        if (topo.code === 'CS') {
          const rAcLoad = parallel(rd, rl);
          const rAcTotal = parallel(rd, rl, ro);
          rin = rg;

          if (bypassed) {
            rout = parallel(rd, ro);
            av = -gm * rAcTotal;
            maxPosSwing = id * rAcLoad;
            maxNegSwing = -((vds - vov) / (1 + (Math.abs(av) > 0.01 ? 1 / Math.abs(av) : 0)));
          } else {
            const roEff = isFinite(ro) ? (ro * (1 + gm * rs) + rs) : Infinity;
            rout = parallel(rd, roEff);
            av = -(gm * rAcLoad) / (1 + gm * rs);
            maxPosSwing = id * rAcLoad;
            maxNegSwing = -(vds - vov) * (rAcLoad / (rAcLoad + rs));
          }
          ai = av * (rin / rl);
        } else if (topo.code === 'CD') {
          const rsAc = parallel(rs, rl, ro);
          rin = rg;
          rout = parallel(rs, 1 / gm, ro);
          av = (gm * rsAc) / (1 + gm * rsAc);
          ai = av * (rin / rl);
          maxPosSwing = Math.max(0, vds - vov);
          maxNegSwing = -id * parallel(rs, rl);
        } else if (topo.code === 'CG') {
          const rAcLoad = parallel(rd, rl);
          const rAcTotal = parallel(rd, rl, ro);
          const rinMos = isFinite(ro) ? ((ro + rAcLoad) / (1 + gm * ro)) : (1 / gm);
          rin = parallel(rs, rinMos);
          rout = parallel(rd, ro);
          av = gm * rAcTotal;
          ai = av * (rin / rl);
          maxPosSwing = id * rAcLoad;
          maxNegSwing = -(vds - vov);
        }

        if (Math.min(maxPosSwing, Math.abs(maxNegSwing)) < 0.5) {
          regionStatus = 'warn';
          regionLabel = '飽和區 (擺幅餘裕偏小)';
          regionHint = 'MOSFET 位於飽和區，但 VDS 靠近過驅動電壓 VOV 或靜態電流偏小，容易提早發生削波。';
        }
      } else if (region === 'triode' && id > 0) {
        // 三極管區局部小訊號估算 (供教學觀察增益驟降)
        gm = kn * vds;
        const gds = Math.max(1e-6, kn * Math.max(0.01, vov - vds));
        ro = 1 / gds;
        const rAcTotal = parallel(rd, rl, ro);
        if (topo.code === 'CS') {
          rin = rg;
          rout = parallel(rd, ro);
          av = bypassed ? -gm * rAcTotal : -(gm * rAcTotal) / (1 + gm * rs);
        } else if (topo.code === 'CG') {
          rin = parallel(rs, 1 / Math.max(1e-6, gm));
          rout = parallel(rd, ro);
          av = gm * rAcTotal;
        }
        ai = av * (rin / rl);
      }

      const avDb = Math.abs(av) > 1e-6 ? 20 * Math.log10(Math.abs(av)) : -Infinity;
      const voutIdealPeak = Math.abs(av) * vinPeakV;

      const clipTop = region === 'saturation' && voutIdealPeak > maxPosSwing;
      const clipBottom = region === 'saturation' && voutIdealPeak > Math.abs(maxNegSwing);

      const formulas = this.buildMosFormulas(topo, {
        vdd, r1, r2, rd, rs, rl, vth, knMa, lambda, bypassed,
        rg, vg, vs, vd, vgs, vds, vov, id,
        gm, ro, rin, rout, av, ai, region
      });

      return {
        topo,
        family: 'MOSFET',
        region,
        regionLabel,
        regionStatus,
        regionHint,
        dc: {
          vSupply: vdd,
          vNode1: vg,  // VG
          vNode2: vd,  // VD
          vNode3: vs,  // VS
          vDiff: vds,  // VDS
          vgs, vov,
          iMain: id,   // ID
          iCtrl: 0,    // IG = 0
          rg,
          voutDc
        },
        ac: {
          gm, rpi: Infinity, reSmall: gm > 0 ? 1 / gm : Infinity, ro,
          rin, rout, av, avDb, ai,
          bypassed
        },
        sim: {
          vinPeakV,
          voutIdealPeak,
          maxPosSwing: Math.max(0, maxPosSwing),
          maxNegSwing: Math.min(0, maxNegSwing),
          clipTop,
          clipBottom,
          isClipped: clipTop || clipBottom || region !== 'saturation'
        },
        formulas
      };
    },

    /**
     * 產生時域模擬波形取樣點 (含物理削波失真模擬)
     * @param {Object} analysis analyze() 回傳的結果
     * @param {Object} opts { waveform: 'sine'|'triangle', cycles: 2, samples: 240 }
     */
    simulateWaveforms(analysis, opts = {}) {
      const waveform = opts.waveform || 'sine';
      const cycles = opts.cycles || 2;
      const samples = opts.samples || 240;

      const vinPeak = analysis.sim.vinPeakV;
      const av = analysis.ac.av;
      const maxPos = analysis.sim.maxPosSwing;
      const maxNeg = analysis.sim.maxNegSwing; // 負數
      const voutDc = analysis.dc.voutDc;
      const isNormal = (analysis.family === 'BJT' && analysis.region === 'active') ||
                       (analysis.family === 'MOSFET' && analysis.region === 'saturation');

      const vinArr = [];
      const voutAcArr = [];
      const voutIdealArr = [];
      const voutDcPlusAcArr = [];
      let anyClipPos = false;
      let anyClipNeg = false;

      for (let i = 0; i <= samples; i++) {
        const phase = (i / samples) * cycles * 2 * Math.PI;
        let normVal = 0;
        if (waveform === 'triangle') {
          // 歸一化三角波 [-1, 1]
          const t = ((i / samples) * cycles) % 1;
          if (t < 0.25) normVal = t * 4;
          else if (t < 0.75) normVal = 2 - t * 4;
          else normVal = t * 4 - 4;
        } else {
          normVal = Math.sin(phase);
        }

        const vin = vinPeak * normVal;
        const voutIdeal = vin * av;
        let voutAc = voutIdeal;

        if (!isNormal) {
          if (analysis.region === 'cutoff' || analysis.region === 'saturation') {
            // BJT 飽和或截止 -> 幾乎無有效線性輸出
            voutAc = 0;
          } else if (analysis.region === 'triode') {
            // MOSFET 三極管區 -> 嚴重壓縮與微小失真輸出
            voutAc = Math.max(-0.3, Math.min(0.3, voutIdeal));
          }
        } else {
          // 物理軟削波 / 硬削波模擬 (貼近實際電晶體進入飽和或截止邊界)
          if (voutAc > maxPos) {
            voutAc = maxPos;
            anyClipPos = true;
          } else if (voutAc < maxNeg) {
            voutAc = maxNeg;
            anyClipNeg = true;
          }
        }

        vinArr.push(vin);
        voutIdealArr.push(voutIdeal);
        voutAcArr.push(voutAc);
        voutDcPlusAcArr.push(voutDc + voutAc);
      }

      return {
        vin: vinArr,
        voutAc: voutAcArr,
        voutIdeal: voutIdealArr,
        voutTotal: voutDcPlusAcArr,
        anyClipPos,
        anyClipNeg,
        voutPeakActual: Math.max(...voutAcArr.map(Math.abs), 0)
      };
    },

    buildBjtFormulas(topo, d) {
      const list = [
        {
          category: 'DC 偏壓工作點',
          title: '基極戴維寧電壓與電阻',
          formula: 'VTH = VCC × R2 / (R1 + R2) ， RB = R1 ∥ R2',
          result: `VTH = ${d.vth.toFixed(2)} V ， RB = ${fmtR(d.rb)}`
        },
        {
          category: 'DC 偏壓工作點',
          title: '靜態集極電流與集射電壓',
          formula: topo.code === 'CC'
            ? 'IB = (VTH - 0.7) / [RB + (β+1)RE] ， VCE = VCC - IE·RE'
            : 'IB = (VTH - 0.7) / [RB + (β+1)RE] ， VCE = VCC - IC·RC - IE·RE',
          result: `IC = ${fmtI(d.ic)} ， VCE = ${d.vce.toFixed(2)} V`
        },
        {
          category: '小訊號核心參數',
          title: '轉導 gm、輸入電阻 rπ 與 re',
          formula: 'gm = IC / VT (26mV) ， rπ = β / gm ， re = VT / IE ， ro = VA / IC',
          result: d.region === 'active'
            ? `gm = ${fmtGm(d.gm)} ， rπ = ${fmtR(d.rpi)} ， re = ${fmtR(d.reSmall)} ， ro = ${fmtR(d.ro)}`
            : '電晶體未處於主動區，線性小訊號模型不適用'
        }
      ];

      if (topo.code === 'CE') {
        if (d.bypassed) {
          list.push(
            {
              category: 'AC 放大特性 (含 CE 旁路)',
              title: '電壓增益 Av',
              formula: 'Av = -gm × (RC ∥ RL ∥ ro)',
              result: `Av = ${d.av.toFixed(2)} 倍 (${Math.abs(d.av) > 0 ? (20 * Math.log10(Math.abs(d.av))).toFixed(1) : '-∞'} dB，反相)`
            },
            {
              category: 'AC 放大特性 (含 CE 旁路)',
              title: '輸入與輸出阻抗',
              formula: 'Rin = RB ∥ rπ ， Rout = RC ∥ ro',
              result: `Rin = ${fmtR(d.rin)} ， Rout = ${fmtR(d.rout)}`
            }
          );
        } else {
          list.push(
            {
              category: 'AC 放大特性 (無 CE 射極退化)',
              title: '電壓增益 Av',
              formula: 'Av = -[β × (RC ∥ RL)] / [rπ + (β+1)RE] ≈ -(RC ∥ RL) / RE',
              result: `Av = ${d.av.toFixed(2)} 倍 (近似 -RC∥RL/RE = ${(-parallel(d.rc, d.rl) / d.re).toFixed(2)})`
            },
            {
              category: 'AC 放大特性 (無 CE 射極退化)',
              title: '輸入與輸出阻抗',
              formula: 'Rin = RB ∥ [rπ + (β+1)RE] ， Rout ≈ RC',
              result: `Rin = ${fmtR(d.rin)} ， Rout = ${fmtR(d.rout)}`
            }
          );
        }
      } else if (topo.code === 'CC') {
        list.push(
          {
            category: 'AC 放大特性 (射極隨耦器)',
            title: '電壓增益 Av',
            formula: 'Av = [(β+1)(RE ∥ RL ∥ ro)] / [rπ + (β+1)(RE ∥ RL ∥ ro)] ≈ 1',
            result: `Av = +${d.av.toFixed(3)} 倍 (同相緩衝)`
          },
          {
            category: 'AC 放大特性 (射極隨耦器)',
            title: '輸入與輸出阻抗',
            formula: 'Rin = RB ∥ [rπ + (β+1)(RE ∥ RL)] ， Rout ≈ RE ∥ re',
            result: `Rin = ${fmtR(d.rin)} ， Rout = ${fmtR(d.rout)}`
          }
        );
      } else if (topo.code === 'CB') {
        list.push(
          {
            category: 'AC 放大特性 (共基極)',
            title: '電壓增益 Av',
            formula: 'Av = +gm × (RC ∥ RL ∥ ro)',
            result: `Av = +${d.av.toFixed(2)} 倍 (${Math.abs(d.av) > 0 ? (20 * Math.log10(Math.abs(d.av))).toFixed(1) : '-∞'} dB，同相)`
          },
          {
            category: 'AC 放大特性 (共基極)',
            title: '輸入與輸出阻抗',
            formula: 'Rin = RE ∥ re ， Rout = RC ∥ ro',
            result: `Rin = ${fmtR(d.rin)} ， Rout = ${fmtR(d.rout)}`
          }
        );
      }

      return list;
    },

    buildMosFormulas(topo, d) {
      const list = [
        {
          category: 'DC 偏壓工作點',
          title: '閘極分壓電壓與等效電阻',
          formula: 'VG = VDD × R2 / (R1 + R2) ， RG = R1 ∥ R2 (IG = 0)',
          result: `VG = ${d.vg.toFixed(2)} V ， RG = ${fmtR(d.rg)}`
        },
        {
          category: 'DC 偏壓工作點',
          title: '飽和區平方律電流與過驅動電壓',
          formula: 'ID = ½·kn·(VGS - Vth)² ， VOV = VGS - Vth ， VDS ≥ VOV',
          result: `ID = ${fmtI(d.id)} ， VOV = ${d.vov.toFixed(2)} V ， VDS = ${d.vds.toFixed(2)} V`
        },
        {
          category: '小訊號核心參數',
          title: '跨導 gm 與輸出電阻 ro',
          formula: 'gm = kn·(VGS - Vth) = √(2·kn·ID) ， ro = 1 / (λ·ID)',
          result: d.region === 'saturation'
            ? `gm = ${fmtGm(d.gm)} ， 1/gm = ${fmtR(1 / d.gm)} ， ro = ${fmtR(d.ro)}`
            : `目前處於 ${d.region === 'triode' ? '三極管區' : '截止區'}，未達標準飽和放大條件`
        }
      ];

      if (topo.code === 'CS') {
        if (d.bypassed) {
          list.push(
            {
              category: 'AC 放大特性 (含 CS 旁路)',
              title: '電壓增益 Av',
              formula: 'Av = -gm × (RD ∥ RL ∥ ro)',
              result: `Av = ${d.av.toFixed(2)} 倍 (${Math.abs(d.av) > 0 ? (20 * Math.log10(Math.abs(d.av))).toFixed(1) : '-∞'} dB，反相)`
            },
            {
              category: 'AC 放大特性 (含 CS 旁路)',
              title: '輸入與輸出阻抗',
              formula: 'Rin = RG = R1 ∥ R2 ， Rout = RD ∥ ro',
              result: `Rin = ${fmtR(d.rin)} ， Rout = ${fmtR(d.rout)}`
            }
          );
        } else {
          list.push(
            {
              category: 'AC 放大特性 (無 CS 源極退化)',
              title: '電壓增益 Av',
              formula: 'Av = -[gm × (RD ∥ RL)] / (1 + gm·RS)',
              result: `Av = ${d.av.toFixed(2)} 倍 (源極負回授穩定增益)`
            },
            {
              category: 'AC 放大特性 (無 CS 源極退化)',
              title: '輸入與輸出阻抗',
              formula: 'Rin = RG = R1 ∥ R2 ， Rout = RD ∥ [ro(1 + gm·RS) + RS]',
              result: `Rin = ${fmtR(d.rin)} ， Rout = ${fmtR(d.rout)}`
            }
          );
        }
      } else if (topo.code === 'CD') {
        list.push(
          {
            category: 'AC 放大特性 (源極隨耦器)',
            title: '電壓增益 Av',
            formula: 'Av = [gm × (RS ∥ RL ∥ ro)] / [1 + gm × (RS ∥ RL ∥ ro)]',
            result: `Av = +${d.av.toFixed(3)} 倍 (同相緩衝)`
          },
          {
            category: 'AC 放大特性 (源極隨耦器)',
            title: '輸入與輸出阻抗',
            formula: 'Rin = RG = R1 ∥ R2 ， Rout = RS ∥ (1/gm) ∥ ro',
            result: `Rin = ${fmtR(d.rin)} ， Rout = ${fmtR(d.rout)}`
          }
        );
      } else if (topo.code === 'CG') {
        list.push(
          {
            category: 'AC 放大特性 (共閘極)',
            title: '電壓增益 Av',
            formula: 'Av = +gm × (RD ∥ RL ∥ ro)',
            result: `Av = +${d.av.toFixed(2)} 倍 (${Math.abs(d.av) > 0 ? (20 * Math.log10(Math.abs(d.av))).toFixed(1) : '-∞'} dB，同相)`
          },
          {
            category: 'AC 放大特性 (共閘極)',
            title: '輸入與輸出阻抗',
            formula: 'Rin ≈ RS ∥ (1/gm) ， Rout = RD ∥ ro',
            result: `Rin = ${fmtR(d.rin)} ， Rout = ${fmtR(d.rout)}`
          }
        );
      }

      return list;
    }
  };

  /**
   * 六大組態橫向對照表資料
   */
  const COMPARISON_MATRIX = [
    { id: 'bjt-ce', family: 'BJT', name: '共射極 (CE)', io: 'B進 / C出', av: '高 (反相)', ai: '高', rin: '中 (數 kΩ)', rout: '中高 (≈RC)', bw: '中低 (米勒)', use: '通用電壓/音頻放大' },
    { id: 'bjt-cc', family: 'BJT', name: '共集極 (CC)', io: 'B進 / E出', av: '≈ 1 (同相)', ai: '高', rin: '高', rout: '極低 (≈re)', bw: '高', use: '阻抗匹配、輸出緩衝' },
    { id: 'bjt-cb', family: 'BJT', name: '共基極 (CB)', io: 'E進 / C出', av: '高 (同相)', ai: '≈ 1', rin: '極低 (≈re)', rout: '高 (≈RC)', bw: '極高', use: 'RF 高頻、Cascode' },
    { id: 'mos-cs', family: 'MOSFET', name: '共源極 (CS)', io: 'G進 / D出', av: '中高 (反相)', ai: '極高', rin: '極高 (MΩ)', rout: '中高 (≈RD)', bw: '中低 (米勒)', use: '高阻前級、IC 增益級' },
    { id: 'mos-cd', family: 'MOSFET', name: '共汲極 (CD)', io: 'G進 / S出', av: '< 1 (同相)', ai: '極高', rin: '極高 (MΩ)', rout: '低 (≈1/gm)', bw: '高', use: '高阻緩衝、電位平移' },
    { id: 'mos-cg', family: 'MOSFET', name: '共閘極 (CG)', io: 'S進 / D出', av: '中高 (同相)', ai: '≈ 1', rin: '低 (≈1/gm)', rout: '高 (≈RD)', bw: '極高', use: 'RF 寬頻、Cascode' }
  ];

  // 掛載至全域
  window.AmplifierData = {
    TOPOLOGIES,
    COMPARISON_MATRIX,
    formatters: { fmtR, fmtI, fmtGm, parallel }
  };
  window.AmplifierEngine = AmplifierEngine;
})();
