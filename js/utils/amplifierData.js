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
      dropdownLabel: '[BJT - CE] 共射極放大器 — 經典高倍率放大（輸出反相）',
      shortDesc: '最常見的電晶體放大接法，能把微弱訊號放大幾十到上百倍，但輸出波形會上下顛倒。',
      plainSummary: '把微小的聲音或感測器訊號從基極（B）送進去，集極（C）就會吐出放大幾十倍的波形！就像槓桿一樣，往下壓一點點、另一端就大幅往上翹，所以輸出波形會跟輸入剛好「上下顛倒（反相 180°）」。',
      whiteboardPoints: [
        { title: '為什麼叫「共射極」？', text: '輸入跟輸出都共用「射極（E）」當作參考點（交流訊號走旁路電容直接接地）。' },
        { title: '旁路電容 CE 要不要接？', text: '接上 CE 放大倍率最高（上百倍），但容易失真；拔掉 CE 雖然倍率變小（約 RC/RE），卻穩如泰山、不易失真！' },
        { title: '什麼時候最常用？', text: '只要你需要「把很小的訊號變大」（像麥克風前級），首選幾乎都是共射極。' }
      ],
      terminals: { input: '基極 (B)', output: '集極 (C)', common: '射極 (E)' },
      hasBypassCap: true,
      bypassLabel: '射極旁路電容 CE',
      hasCollectorDrainR: true,
      modelName: '混合 π 模型 (Hybrid-π Model)',
      phase: '180° 反相（上下顛倒）',
      phaseType: 'inverting',
      ratings: {
        av: { level: '高', score: 90, note: '放大倍率最強，通常可達幾十到上百倍（波形上下顛倒）' },
        ai: { level: '高', score: 85, note: '同時放大電流，整體功率放大效果最好' },
        rin: { level: '中等', score: 50, note: '約數 kΩ（若拔掉 CE 旁路電容，輸入阻抗會變高更好推）' },
        rout: { level: '偏高', score: 65, note: '約等於 RC，直接接喇叭這類重負載會被拉低音量' },
        bandwidth: { level: '中低', score: 40, note: '高頻時受米勒效應拖累，不太適合超高頻射頻' }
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
          name: '標準音頻前級 (接 CE)',
          desc: '高增益平衡工作點',
          params: { vcc: 12, r1: 47000, r2: 10000, rc: 3300, re: 1000, rl: 10000, beta: 100, va: 100, bypassed: true, vinPeakMv: 20 }
        },
        {
          name: '穩定低失真 (拔掉 CE)',
          desc: '移除 CE 換取線性度與穩定增益 ≈ -RC/RE',
          params: { vcc: 12, r1: 47000, r2: 10000, rc: 3300, re: 1000, rl: 10000, beta: 100, va: 100, bypassed: false, vinPeakMv: 400 }
        },
        {
          name: '訊號過大削波示範',
          desc: '輸入過大導致波形上下被削平',
          params: { vcc: 12, r1: 47000, r2: 10000, rc: 3300, re: 1000, rl: 10000, beta: 100, va: 100, bypassed: true, vinPeakMv: 60 }
        }
      ],
      pros: [
        '電壓跟電流都能一起放大，單顆電晶體就能做出很強的放大效果',
        '電路零件簡單，是電子學實驗與音頻前級最實用的主力電路',
        '拔掉旁路電容 CE 後，放大倍率幾乎只由 RC/RE 決定，換不同電晶體也不會跑偏'
      ],
      cons: [
        '輸出阻抗較高，直接推動低阻負載（例如 8Ω 喇叭）時訊號會縮水很多',
        '高頻表現較弱（因為寄生電容的米勒效應會吃掉高頻）',
        '接上 CE 時放大太猛，輸入稍微大一點（超過幾十 mV）就容易撞頂削波'
      ],
      applications: [
        '麥克風／感測器前級放大',
        '多級放大器的核心放大級',
        '音頻訊號增益放大',
        '低頻類比訊號處理'
      ],
      pitfalls: [
        '【忘記串接隔直電容 C1 / C2】輸入或負載如果直接硬接進去，原本調好的直流偏壓會立刻跑掉，波形整個不見！',
        '【旁路電容 CE 選太小】如果 CE 容量太小，低音頻率過不去，會覺得低頻放大倍率變很差。',
        '【工作點沒擺在正中間】調 R1、R2 時盡量讓 VCE 落在電源電壓的一半左右，不然波形還沒放大多少，上方或下方就先被削平了。'
      ]
    },

    'bjt-cc': {
      id: 'bjt-cc',
      family: 'BJT',
      code: 'CC',
      name: '共集極放大器 (射極隨耦器)',
      enName: 'Common Collector / Emitter Follower (CC)',
      dropdownLabel: '[BJT - CC] 共集極 / 射極隨耦器 — 不放大電壓，專攻推動負載緩衝',
      shortDesc: '輸出電壓幾乎跟輸入一模一樣（約 1 倍且同相），專長是「好進又好推」的阻抗匹配緩衝器。',
      plainSummary: '它不負責把電壓變大（輸出大約等於輸入的 0.98 倍），而是當作「大力士緩衝器」！前面只要用很小的電流輕輕推它，它就能在後面輸出很大的電流去推動吃重的負載，保護前級電路不被拉垮。',
      whiteboardPoints: [
        { title: '為什麼叫「射極隨耦器」？', text: '因為輸出從射極（E）拉出來，電壓幾乎 1 比 1「跟著」輸入基極（B）上下跑，不會上下顛倒！' },
        { title: '不放大電壓那要它幹嘛？', text: '用來做「阻抗轉換」！把前級軟弱無力的高輸出阻抗，轉換成超強壯的低輸出阻抗，才能順利推動後面的負載。' },
        { title: '最經典的搭配法', text: '前面用「共射極 CE」把電壓放大，後面串一級「共集極 CC」負責把訊號有力地送出去。' }
      ],
      terminals: { input: '基極 (B)', output: '射極 (E)', common: '集極 (C → 接電源交流地)' },
      hasBypassCap: false,
      bypassLabel: '',
      hasCollectorDrainR: false,
      modelName: '混合 π 模型 (射極輸出組態)',
      phase: '0° 同相（方向一致）',
      phaseType: 'non-inverting',
      ratings: {
        av: { level: '≈ 1 倍', score: 25, note: '電壓幾乎不放大（約 0.95 ~ 0.99 倍），波形方向完全相同' },
        ai: { level: '高', score: 90, note: '電流放大能力超強，非常有力氣推動負載' },
        rin: { level: '高', score: 85, note: '接在別的電路後面幾乎不會搶電流、不拖累前級' },
        rout: { level: '極低', score: 95, note: '只有幾歐姆到幾十歐姆，推動重載輕鬆不掉壓' },
        bandwidth: { level: '高', score: 85, note: '沒有米勒效應拖累，高頻響應很漂亮' }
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
          name: '標準緩衝器 (1:1 跟隨)',
          desc: '高輸入阻抗、低輸出阻抗，電壓幾乎 1:1 跟隨',
          params: { vcc: 12, r1: 22000, r2: 22000, rc: 0, re: 1000, rl: 1000, beta: 100, va: 100, bypassed: false, vinPeakMv: 1000 }
        },
        {
          name: '重負載底部削波 (RL=100Ω)',
          desc: '負載太重時，負半週會提早被削平',
          params: { vcc: 12, r1: 22000, r2: 22000, rc: 0, re: 1000, rl: 100, beta: 100, va: 100, bypassed: false, vinPeakMv: 1000 }
        },
        {
          name: '大電流強推設定',
          desc: '降低 RE 提高靜態電流，改善負載驅動能力',
          params: { vcc: 12, r1: 15000, r2: 15000, rc: 0, re: 330, rl: 330, beta: 100, va: 100, bypassed: false, vinPeakMv: 2000 }
        }
      ],
      pros: [
        '輸出阻抗極低，推長訊號線或低阻抗負載時電壓不會嚴重縮水',
        '輸入阻抗高，接在微弱訊號源後面不會把原訊號拉低',
        '波形不反相、失真極低、高頻表現好，是完美的中繼緩衝級'
      ],
      cons: [
        '沒辦法放大電壓（輸出永遠略小於輸入）',
        '接上太重的負載時，波形下半部容易被削平（因為射極只能靠 RE 往下拉）',
        '直流電位會比輸入少掉約 0.7V（VBE 壓降）'
      ],
      applications: [
        '阻抗匹配緩衝級 (Buffer)',
        '多級放大器的最後一級輸出驅動',
        '線性穩壓電路的電流放大級',
        '感測器與 ADC 間的隔離驅動'
      ],
      pitfalls: [
        '【負載太重造成下半部削平】電晶體能主動把輸出往上推，但往下拉全靠電阻 RE；若 RL 遠小於 RE，波形底部就會直接平掉！',
        '【千萬別在射極接旁路電容】射極就是你的輸出端！若誤把電容從射極接地，等於把整個輸出訊號直接倒進地板變 0。',
        '【偏壓電阻 R1 / R2 別選太小】雖然電晶體本身輸入阻抗很高，但 R1、R2 如果選太小，整體輸入阻抗還是會被它們拖低。'
      ]
    },

    'bjt-cb': {
      id: 'bjt-cb',
      family: 'BJT',
      code: 'CB',
      name: '共基極放大器',
      enName: 'Common Base (CB)',
      dropdownLabel: '[BJT - CB] 共基極放大器 — 高頻射頻專用（同相高增益）',
      shortDesc: '基極接地當屏蔽牆，從射極進、集極出。放大倍率跟共射極一樣高，而且波形同相、高頻超強！',
      plainSummary: '把基極（B）用電容牢牢接地當成「隔音牆」，擋住輸出回傳干擾輸入的米勒效應，所以高頻訊號跑得飛快！從射極（E）送入、集極（C）取出，電壓放大倍率跟共射極一樣高，而且波形「不會上下顛倒」。',
      whiteboardPoints: [
        { title: '最大強項是什麼？', text: '超高頻寬！因為基極交流接地隔開了輸出與輸入，徹底消滅米勒效應，無線電／射頻電路超愛用它。' },
        { title: '輸入阻抗很低是缺點嗎？', text: '一般音頻不愛低阻抗，但在射頻天線與 50Ω 同軸電纜裡，低輸入阻抗反而剛好「完美阻抗匹配」！' },
        { title: '進階黃金組合 Cascode', text: '工程師常把「共射極 CE + 共基極 CB」疊在一起，既能保住高增益，又能把高頻速度拉滿。' }
      ],
      terminals: { input: '射極 (E)', output: '集極 (C)', common: '基極 (B → 經 CB 交流接地)' },
      hasBypassCap: false,
      bypassLabel: '',
      hasCollectorDrainR: true,
      modelName: 'T 型小訊號等效模型 (基極接地)',
      phase: '0° 同相（方向一致）',
      phaseType: 'non-inverting',
      ratings: {
        av: { level: '高', score: 90, note: '放大倍率跟共射極一樣高，但輸出方向與輸入相同（同相）' },
        ai: { level: '≈ 1 倍', score: 25, note: '輸入多少電流、輸出幾乎就多少電流（略小於 1）' },
        rin: { level: '極低', score: 15, note: '只有十幾到幾十歐姆，剛好適合 50Ω 高頻傳輸線匹配' },
        rout: { level: '高', score: 80, note: '輸出阻抗高（≈ RC），電流源特性佳' },
        bandwidth: { level: '極高', score: 95, note: '三種 BJT 接法中速度最快、高頻頻寬最寬！' }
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
          desc: '低輸入阻抗、同相高增益放大',
          params: { vcc: 12, r1: 47000, r2: 10000, rc: 3300, re: 1000, rl: 10000, beta: 100, va: 100, bypassed: false, vinPeakMv: 20 }
        },
        {
          name: '50Ω 射頻輸入匹配',
          desc: '調整電流使 Rin 接近 50Ω 同軸電纜標準',
          params: { vcc: 12, r1: 68000, r2: 10000, rc: 6800, re: 1500, rl: 10000, beta: 100, va: 100, bypassed: false, vinPeakMv: 25 }
        }
      ],
      pros: [
        '沒有米勒效應拖油瓶，三種 BJT 接法裡高頻響應最快、頻寬最寬',
        '跟共射極一樣有很高的電壓放大倍率，但波形不反相',
        '天生的低輸入阻抗（數十 Ω），非常容易跟 50Ω／75Ω 射頻電纜匹配'
      ],
      cons: [
        '輸入阻抗太低，如果前面的訊號源本身內阻很大，訊號還沒進去就被吃光了',
        '沒有電流放大能力（電流增益略小於 1）',
        '基極一定要接一顆足夠大的旁路電容 CB 才能真正做到交流接地'
      ],
      applications: [
        '射頻 (RF) 天線與 50Ω 高頻放大',
        'Cascode 疊接寬頻放大器上層管',
        '電流緩衝器（低阻進、高阻出）',
        '高速示波器與無線通訊前端'
      ],
      pitfalls: [
        '【忘記接基極旁路電容 CB】共基極的靈魂就是「基極交流接地」；少了 CB，偏壓電阻會干擾訊號，放大倍率直接掉光！',
        '【實驗室訊號產生器的 50Ω 內阻】函數波產生器自己有 50Ω 內阻，如果共基極輸入阻抗只有 20Ω，實際進到電晶體的訊號會被分壓吃掉一大半。'
      ]
    },

    'mos-cs': {
      id: 'mos-cs',
      family: 'MOSFET',
      code: 'CS',
      name: '共源極放大器',
      enName: 'Common Source (CS)',
      dropdownLabel: '[MOSFET - CS] 共源極放大器 — 超高輸入阻抗反相放大',
      shortDesc: 'MOSFET 最核心的反相放大接法，閘極絕緣幾乎不吃電流，適合極高阻抗訊號源與 IC 內部放大。',
      plainSummary: '就像用手輕轉水龍頭閥門：閘極（G）有絕緣層完全不吃直流電流，只要給一點電壓上下變化，就能控制汲極（D）流出放大且上下顛倒（反相 180°）的電壓波形！它是現代晶片裡最常用的放大器。',
      whiteboardPoints: [
        { title: '跟 BJT 共射極差在哪？', text: 'MOSFET 輸入阻抗超高（可達數百 kΩ ~ MΩ），完全不吸前級電流；但同樣電流下放大倍率通常比 BJT 溫和一些，也比較不容易失真。' },
        { title: '名詞陷阱！飽和區才是正常放大', text: '注意！MOSFET 要正常放大必須工作在「飽和區（VDS ≥ VOV）」；如果跌進「三極管區」反而會像電阻一樣失去放大能力！' },
        { title: '源極旁路電容 CS 的作用', text: '接上 CS 增益最大；拔掉 CS 會引入源極負回授，倍率變小但線性度大提升，能吃進更大的輸入訊號。' }
      ],
      terminals: { input: '閘極 (G)', output: '汲極 (D)', common: '源極 (S)' },
      hasBypassCap: true,
      bypassLabel: '源極旁路電容 CS',
      hasCollectorDrainR: true,
      modelName: 'MOSFET 小訊號模型 (閘極開路)',
      phase: '180° 反相（上下顛倒）',
      phaseType: 'inverting',
      ratings: {
        av: { level: '中高', score: 80, note: '反相電壓放大（同電流下倍率通常較 BJT 溫和，較不易削波）' },
        ai: { level: '極高', score: 95, note: '閘極完全絕緣幾乎不耗輸入電流，電流放大比極大' },
        rin: { level: '極高', score: 95, note: '可輕鬆做到數百 kΩ ~ MΩ，接高阻抗麥克風或拾音器超好用' },
        rout: { level: '偏高', score: 65, note: '約等於 RD ∥ ro，同樣不適合直接硬推超低阻負載' },
        bandwidth: { level: '中低', score: 45, note: '高頻同樣會受閘極-汲極電容 Cgd 米勒效應影響' }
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
          name: '標準高阻放大 (接 CS)',
          desc: '飽和區標準操作，無失真反相放大',
          params: { vdd: 12, r1: 1000000, r2: 500000, rd: 2200, rs: 1000, rl: 10000, vth: 1.5, kn: 4.0, lambda: 0.01, bypassed: true, vinPeakMv: 200 }
        },
        {
          name: '低失真退化模式 (拔掉 CS)',
          desc: '移除 CS 電容降低失真並容許更大輸入訊號',
          params: { vdd: 12, r1: 1000000, r2: 500000, rd: 2200, rs: 1000, rl: 10000, vth: 1.5, kn: 4.0, lambda: 0.01, bypassed: false, vinPeakMv: 600 }
        },
        {
          name: '跌入三極管區失真示範',
          desc: 'RD 過大導致 VDS < VOV，增益瞬間崩跌',
          params: { vdd: 12, r1: 1000000, r2: 500000, rd: 6800, rs: 1000, rl: 10000, vth: 1.5, kn: 4.0, lambda: 0.01, bypassed: true, vinPeakMv: 200 }
        }
      ],
      pros: [
        '閘極有絕緣氧化層，輸入阻抗高達 MΩ 級，完全不會拖累前級訊號源',
        '不會像 BJT 容易熱失控，且極易微縮整合進現代 CMOS 積體電路',
        '容許的輸入訊號範圍比 BJT 共射極大上許多，不容易稍微加大輸入就破音'
      ],
      cons: [
        '在相同耗電電流下，跨導 gm 比 BJT 小，單級電壓放大倍率較低',
        '高頻時同樣受閘極-汲極寄生電容的米勒效應限制',
        '非常怕靜電 (ESD)，實驗時閘極不能懸空不接偏壓電阻'
      ],
      applications: [
        'CMOS 運放與類比晶片的核心增益級',
        '電吉他／電容麥克風等極高阻抗前級',
        '微弱感測器電壓放大',
        '射頻前端低雜訊放大電路'
      ],
      pitfalls: [
        '【把 MOSFET 飽和區和 BJT 搞混】BJT 飽和是壞事（失真），但 MOSFET 的「飽和區」才是正常線性放大區！看到 VDS < VOV（三極管區）才代表出問題了。',
        '【閘極忘記接分壓電阻】閘極絕緣不能懸空！如果只透過電容送訊號卻沒接 R1/R2 決定直流電位，會亂飄雜訊甚至靜電擊穿。',
        '【別拿大功率 MOSFET 做小訊號放大】像 IRF540 這種功率開關管內部電容超大，高頻會全被吃掉；小訊號實驗建議選 2N7000 或 BS170。'
      ]
    },

    'mos-cd': {
      id: 'mos-cd',
      family: 'MOSFET',
      code: 'CD',
      name: '共汲極放大器 (源極隨耦器)',
      enName: 'Common Drain / Source Follower (CD)',
      dropdownLabel: '[MOSFET - CD] 共汲極 / 源極隨耦器 — 超高阻輸入緩衝與電位平移',
      shortDesc: 'MOSFET 版本的電壓跟隨緩衝器，輸入阻抗極高、輸出阻抗低且波形同相，常用來保護高阻感測器。',
      plainSummary: 'MOSFET 版的「貼身跟隨緩衝器」！從閘極（G）偷看電壓卻完全不吸電流，再由源極（S）同方向輸出較有力的訊號去推後級，就像高阻抗感測器的專屬傳聲筒。',
      whiteboardPoints: [
        { title: '跟 BJT 射極隨耦器有什麼不同？', text: '輸入阻抗比 BJT 更高（輕鬆破百 kΩ），完全不干擾超微弱訊號源；但因為 MOSFET 的 gm 較小，輸出電壓通常約為輸入的 0.7 ~ 0.9 倍。' },
        { title: '為什麼輸出會比輸入矮一截？', text: '因為源極要維持導通必須扣掉 VGS（約 2~3V），直流電位會自動往下移，所以 IC 設計也常拿它來做「直流電位平移（Level Shifter）」。' },
        { title: '最佳使用時機', text: '當你的訊號源超級怕被抽電流（例如壓電感測器、pH 探棒、吉他拾音器），先過一級共汲極就對了！' }
      ],
      terminals: { input: '閘極 (G)', output: '源極 (S)', common: '汲極 (D → 接電源交流地)' },
      hasBypassCap: false,
      bypassLabel: '',
      hasCollectorDrainR: false,
      modelName: 'MOSFET 小訊號模型 (源極輸出組態)',
      phase: '0° 同相（方向一致）',
      phaseType: 'non-inverting',
      ratings: {
        av: { level: '< 1 倍', score: 25, note: '同相輸出，通常落在 0.65 ~ 0.9 倍之間（略低於 BJT 隨耦器）' },
        ai: { level: '極高', score: 95, note: '輸入幾乎不耗電流，能將微弱電壓訊號轉換為有力輸出' },
        rin: { level: '極高', score: 95, note: '等於閘極偏壓電阻 RG，可達數百 kΩ ~ MΩ' },
        rout: { level: '低', score: 85, note: '約 RS ∥ (1/gm)，一般為數十至數百歐姆' },
        bandwidth: { level: '高', score: 85, note: '無反相高增益，高頻響應表現優異' }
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
          name: '高阻感測器緩衝器',
          desc: '極高輸入阻抗 (500kΩ) 轉換至低輸出阻抗',
          params: { vdd: 12, r1: 1000000, r2: 1000000, rd: 0, rs: 1000, rl: 1000, vth: 1.5, kn: 4.0, lambda: 0.01, bypassed: false, vinPeakMv: 1000 }
        },
        {
          name: '高跨導強化跟隨精度',
          desc: '提高 kn 讓輸出倍率更逼近 1 倍',
          params: { vdd: 12, r1: 1000000, r2: 1000000, rd: 0, rs: 1000, rl: 2200, vth: 1.5, kn: 15.0, lambda: 0.01, bypassed: false, vinPeakMv: 1000 }
        }
      ],
      pros: [
        '輸入阻抗極高，接在極微弱的高阻抗感測器上完全不會把訊號拉垮',
        '輸出阻抗較低，能有效驅動後續濾波器、長線或容性負載',
        '在類比 IC 中可順便實現「直流電位往下平移」功能'
      ],
      cons: [
        '沒有電壓放大能力，而且輸出常只有輸入的 0.7 ~ 0.9 倍',
        '若在 IC 內部基體（Body）接地，會受基體效應拖累讓增益再掉一點',
        '因 VGS 門檻較高（常需 2~3V），會吃掉較多電源電壓空間'
      ],
      applications: [
        '吉他拾音器／高阻感測器緩衝級',
        '示波器主動探棒 (Active Probe) 前端',
        'CMOS 運放內部輸出緩衝與電位平移',
        '取樣保持 (Sample & Hold) 隔離級'
      ],
      pitfalls: [
        '【覺得倍率只有 0.7 倍是不是接錯了？】完全正常！MOSFET 的跨導 gm 本來就比 BJT 小，當 gm×(RS∥RL) 不夠大時倍率就會落在 0.65~0.85，想逼近 1 需提高 kn 或加大負載電阻。',
        '【重載底部削波】跟 BJT 隨耦器一樣，如果後面接的 RL 太小，波形下半部會因為電流不夠下拉而先被削平。'
      ]
    },

    'mos-cg': {
      id: 'mos-cg',
      family: 'MOSFET',
      code: 'CG',
      name: '共閘極放大器',
      enName: 'Common Gate (CG)',
      dropdownLabel: '[MOSFET - CG] 共閘極放大器 — 寬頻高頻與 50Ω RF 匹配（同相）',
      shortDesc: '閘極交流接地當屏蔽，從源極進、汲極出。具備低輸入阻抗、同相電壓放大與絕佳高頻寬頻表現。',
      plainSummary: 'MOSFET 版的「高速寬頻放大器」！把閘極（G）透過電容接地當作屏蔽牆，從源極（S）吃進訊號、汲極（D）吐出「同方向」放大的電壓。少了米勒效應束縛，在無線通訊晶片與光纖接收機裡非常常見。',
      whiteboardPoints: [
        { title: '跟共源極 CS 最大的差別', text: 'CS 追求「高輸入阻抗」；CG 則是刻意用「低輸入阻抗（≈ 1/gm）」換取超高頻寬，並且輸出波形不反相！' },
        { title: '為什麼射頻晶片超愛它？', text: '只要調一下偏壓電流讓 1/gm 剛好等於 50Ω，就能直接接上天線或射頻線，完全不需額外昂貴的匹配電感！' },
        { title: '經典疊接組合 (CMOS Cascode)', text: '在 CMOS 晶片中幾乎都會把「CS + CG」上下疊在一起，同時享有超高增益與超寬頻帶。' }
      ],
      terminals: { input: '源極 (S)', output: '汲極 (D)', common: '閘極 (G → 經 CG 交流接地)' },
      hasBypassCap: false,
      bypassLabel: '',
      hasCollectorDrainR: true,
      modelName: 'MOSFET T 型小訊號模型 (閘極接地)',
      phase: '0° 同相（方向一致）',
      phaseType: 'non-inverting',
      ratings: {
        av: { level: '中高', score: 80, note: '同相電壓放大，倍率大小與共源極相同，但不上下顛倒' },
        ai: { level: '≈ 1 倍', score: 25, note: '幾乎 1:1 傳遞電流，無電流放大效果' },
        rin: { level: '低', score: 20, note: '約 RS ∥ (1/gm)，容易精準調整成 50Ω 射頻輸入阻抗' },
        rout: { level: '高', score: 80, note: '輸出阻抗高（≈ RD ∥ ro）' },
        bandwidth: { level: '極高', score: 95, note: '閘極交流接地徹底屏蔽米勒效應，高頻速度極快！' }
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
          desc: '低阻進、高阻出，同相電壓放大',
          params: { vdd: 12, r1: 1000000, r2: 500000, rd: 2200, rs: 1000, rl: 10000, vth: 1.5, kn: 4.0, lambda: 0.01, bypassed: false, vinPeakMv: 200 }
        },
        {
          name: '寬頻 50Ω RF 匹配設定',
          desc: '調整 kn 與偏壓使輸入阻抗趨近 50Ω',
          params: { vdd: 12, r1: 1000000, r2: 680000, rd: 1000, rs: 470, rl: 10000, vth: 1.5, kn: 25.0, lambda: 0.01, bypassed: false, vinPeakMv: 100 }
        }
      ],
      pros: [
        '徹底消滅米勒效應，在無線射頻（RF）與高速光通訊領域表現極佳',
        '輸入阻抗 1/gm 只要調整偏壓電流就能輕鬆對準 50Ω 標準傳輸線',
        '常與共源極組成 Cascode 疊接結構，讓增益跟頻寬一次兼得'
      ],
      cons: [
        '沒有 MOSFET 原本高輸入阻抗的優點（輸入阻抗只有數十至數百歐姆）',
        '沒有電流放大能力（電流增益 ≤ 1）',
        '閘極必須接上足夠大的旁路電容 CG 確保高頻穩定接地'
      ],
      applications: [
        '無線射頻寬頻低雜訊放大器 (CG-LNA)',
        'CMOS Cascode 疊接放大器上層屏蔽管',
        '光二極體接收機前端電流緩衝',
        '高速寬頻阻抗轉換級'
      ],
      pitfalls: [
        '【忘記把閘極用 CG 旁路接地】閘極如果沒有交流接地，偏壓網路就會影響放大路徑，失去同相放大與屏蔽高頻的效果。',
        '【短通道效應影響輸入阻抗】當 MOSFET 的 ro 不夠大時，負載電阻 RD 會透過 ro 反過來拉高輸入阻抗，不能只用簡化的 1/gm 估算。'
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
