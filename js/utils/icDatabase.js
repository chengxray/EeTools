/**
 * icDatabase.js
 * 常用與實驗課經典 IC 資料庫
 * 涵蓋數位邏輯 (74LS/CD4000)、電子學經典運算放大器、定時器、正負線性穩壓器、驅動與隔離元件
 * 包含腳位定義、I/O屬性、電氣規格以及極具價值的「實驗課避坑/防翻車指南」
 */

const IcDatabase = {
  // 類別定義
  categories: [
    { id: 'all', name: '全部晶片' },
    { id: 'logic', name: '數位邏輯 (74 / 4000系列)' },
    { id: 'analog', name: '類比運放與音訊 (Op-Amp)' },
    { id: 'timer', name: '定時與振盪 (Timer)' },
    { id: 'power', name: '電源穩壓 (78 / 79 / 317)' },
    { id: 'driver', name: '驅動、介面與隔離' }
  ],

  // 晶片清單
  chips: [
    /* ==========================================================================
       1. 定時器與振盪器
       ========================================================================== */
    {
      id: 'ne555',
      partNumber: 'NE555 / LM555',
      name: '萬用精密定時器 (Precision Timer)',
      category: 'timer',
      package: 'DIP-8',
      pinCount: 8,
      packageType: 'dip',
      voltageRange: '4.5V ~ 16V (雙極性) / 2V~15V (CMOS 7555)',
      maxCurrent: '200 mA (Sink / Source)',
      summary: '電子學與數位邏輯實驗課絕對霸主！可架構單穩態定時電路（延時脈衝）或無穩態多諧振盪器（方波產生器）。',
      pins: [
        { num: 1, name: 'GND', type: 'power-ground', desc: '接地端 (0V)' },
        { num: 2, name: 'TRIG', type: 'input', desc: '觸發端 (Trigger)：低於 1/3 VCC 時啟動，使輸出變為高電位' },
        { num: 3, name: 'OUT', type: 'output', desc: '輸出端 (Output)：推挽輸出，具備高達 200mA 驅動能力' },
        { num: 4, name: 'RESET', type: 'control', desc: '重設端 (Reset)：Active Low 低電位重設，強制使輸出拉低' },
        { num: 5, name: 'CTRL', type: 'passive', desc: '控制電壓端 (Control Voltage)：預設為 2/3 VCC，常接 0.01µF 濾波' },
        { num: 6, name: 'THRES', type: 'input', desc: '閾值端 (Threshold)：高於 2/3 VCC 時終止計時，使輸出變為低電位' },
        { num: 7, name: 'DISCH', type: 'output', desc: '放電端 (Discharge)：內部接開集極 NPN 電晶體，輸出低時對地導通' },
        { num: 8, name: 'VCC', type: 'power-vcc', desc: '正電源端 (+4.5V ~ +16V)' }
      ],
      applications: [
        '單穩態延時電路（防彈跳開關、延時關燈）',
        '無穩態多諧振盪器（LED 閃爍、方波/PWM 訊號產生）',
        '音頻蜂鳴器驅動電路',
        '脈波寬度調變 (PWM) 馬達調速'
      ],
      pitfalls: [
        '【電源去耦電容必備】：內部輸出級切換瞬間會產生高達 300~400mA 的瞬態浪湧電流，VCC (Pin 8) 與 GND (Pin 1) 必須「緊貼接腳」跨接一顆 0.1µF 陶瓷去耦電容，否則電源軌劇烈噪聲會造成電路自己觸發自己（自激假信號）！',
        '【RESET 腳不可懸空】：若電路不需外部重設功能，Pin 4 (RESET) 必須「直接接到 VCC」！懸空極易感應周圍雜訊導致計時無故中斷。',
        '【CTRL 腳抗干擾處理】：Pin 5 (CTRL) 內部為三顆 5kΩ 串聯的分壓中點，實驗課強烈建議外接一顆 0.01µF (代碼 103) 電容到地，能大幅提升定時精準度與抗噪能力。'
      ]
    },

    /* ==========================================================================
       2. 電子學經典運算放大器
       ========================================================================== */
    {
      id: 'lm741',
      partNumber: 'µA741 / LM741',
      name: '經典單運算放大器 (General Purpose Op-Amp)',
      category: 'analog',
      package: 'DIP-8',
      pinCount: 8,
      packageType: 'dip',
      voltageRange: '±5V ~ ±18V (雙電源) 或 10V~36V (單電源)',
      maxCurrent: '25 mA 輸出短路保護',
      summary: '電子學實驗課第一堂必做！全固態運算放大器始祖，經典反相放大、同相放大、加法器、微分與積分器實習。',
      pins: [
        { num: 1, name: 'OFFSET1', type: 'passive', desc: '偏置電壓歸零端 1 (Offset Null 1)' },
        { num: 2, name: 'IN-', type: 'input', desc: '反相輸入端 (Inverting Input)' },
        { num: 3, name: 'IN+', type: 'input', desc: '同相輸入端 (Non-Inverting Input)' },
        { num: 4, name: 'V-', type: 'power-ground', desc: '負電源端 (雙電源時接 -V，單電源時接 GND)' },
        { num: 5, name: 'OFFSET2', type: 'passive', desc: '偏置電壓歸零端 2 (Offset Null 2)' },
        { num: 6, name: 'OUT', type: 'output', desc: '放大輸出端 (Output)' },
        { num: 7, name: 'V+', type: 'power-vcc', desc: '正電源端 (雙電源時接 +V)' },
        { num: 8, name: 'NC', type: 'passive', desc: '無內部連接 (Not Connected)' }
      ],
      applications: [
        '反相放大器與同相放大器 (Inverting / Non-inverting)',
        '類比加法器與減法差動放大器',
        '積分器與微分器 (Integrator / Differentiator)',
        '主動低通/高通濾波器實習'
      ],
      pitfalls: [
        '【正負電源極性切勿接反】：Pin 7 是正電源 (+V)，Pin 4 是負電源 (-V)！接反整顆 IC 會在幾秒內急劇發燙燒毀。',
        '【非軌到軌 (Non-Rail-to-Rail)】：LM741 是早期設計，輸出電壓擺幅極限約為 (V- + 2V) 到 (V+ - 2V)，若用 ±12V 供電，輸出最大僅約 ±10V，無法到達供電軌。',
        '【Offset Null 腳位懸空處理】：實驗課若未要求調整輸入失調電壓，Pin 1 與 Pin 5 請「保持懸空」，千萬不可直接接到電源或地上！'
      ]
    },
    {
      id: 'lm358',
      partNumber: 'LM358',
      name: '雙運算放大器 (Low Power Dual Op-Amp)',
      category: 'analog',
      package: 'DIP-8',
      pinCount: 8,
      packageType: 'dip',
      voltageRange: '3V ~ 32V (單電源) 或 ±1.5V ~ ±16V (雙電源)',
      maxCurrent: '20 mA',
      summary: '極其普及的單電源雙運放！單電源 5V 即可工作，共模輸入包含地 (0V)，感測器訊號放大與電壓比較器實驗首選。',
      pins: [
        { num: 1, name: '1OUT', type: 'output', desc: '第 1 組運放輸出端' },
        { num: 2, name: '1IN-', type: 'input', desc: '第 1 組反相輸入端' },
        { num: 3, name: '1IN+', type: 'input', desc: '第 1 組同相輸入端' },
        { num: 4, name: 'GND/V-', type: 'power-ground', desc: '接地端 (單電源) / 負電源 (雙電源)' },
        { num: 5, name: '2IN+', type: 'input', desc: '第 2 組同相輸入端' },
        { num: 6, name: '2IN-', type: 'input', desc: '第 2 組反相輸入端' },
        { num: 7, name: '2OUT', type: 'output', desc: '第 2 組運放輸出端' },
        { num: 8, name: 'VCC/V+', type: 'power-vcc', desc: '正電源端 (+3V ~ +32V)' }
      ],
      applications: [
        '感測器訊號前置放大 (如光敏、麥克風、熱敏)',
        '單電源同相/反相放大電路',
        '簡易電壓比較器 (電位高低判斷)',
        '電壓隨耦器 (Buffer / 高阻抗輸入緩衝)'
      ],
      pitfalls: [
        '【輸出高端無法到軌】：單電源 5V 供電時，LM358 輸出最高只能到達約 3.5V ~ 3.7V（約 VCC - 1.5V），低端可接近 0V (約 5mV~20mV)。如果需 5V 滿擺幅輸出，需選用 Rail-to-Rail 運放。',
        '【交叉失真 (Crossover Distortion)】：AB 類輸出級在小訊號交流音訊放大時會有微小的交越失真，通常可在輸出端接一顆 1kΩ 下拉電阻強制偏置為 A 類改善。',
        '【未使用的一組運放處理】：若只用其中一組，未使用的另一組應接成「電壓隨耦器」且同相端接分壓點（如 IN+ 接 VCC/2，IN- 接 OUT），不可讓輸入端懸空，以防振盪與發熱。'
      ]
    },
    {
      id: 'lm324',
      partNumber: 'LM324',
      name: '四運算放大器 (Quad Operational Amplifier)',
      category: 'analog',
      package: 'DIP-14',
      pinCount: 14,
      packageType: 'dip',
      voltageRange: '3V ~ 32V (單電源) 或 ±1.5V ~ ±16V (雙電源)',
      maxCurrent: '20 mA (每通道)',
      summary: '一顆抵四顆！內部封裝四組獨立運放，儀表放大器實驗、多通道主動帶通濾波器與波形產生器常客。',
      pins: [
        { num: 1, name: '1OUT', type: 'output', desc: '第 1 組運放輸出' },
        { num: 2, name: '1IN-', type: 'input', desc: '第 1 組反相輸入' },
        { num: 3, name: '1IN+', type: 'input', desc: '第 1 組同相輸入' },
        { num: 4, name: 'VCC', type: 'power-vcc', desc: '正電源端 (+3V ~ +32V)' },
        { num: 5, name: '2IN+', type: 'input', desc: '第 2 組同相輸入' },
        { num: 6, name: '2IN-', type: 'input', desc: '第 2 組反相輸入' },
        { num: 7, name: '2OUT', type: 'output', desc: '第 2 組運放輸出' },
        { num: 8, name: '3OUT', type: 'output', desc: '第 3 組運放輸出' },
        { num: 9, name: '3IN-', type: 'input', desc: '第 3 組反相輸入' },
        { num: 10, name: '3IN+', type: 'input', desc: '第 3 組同相輸入' },
        { num: 11, name: 'GND', type: 'power-ground', desc: '接地端 / 負電源' },
        { num: 12, name: '4IN+', type: 'input', desc: '第 4 組同相輸入' },
        { num: 13, name: '4IN-', type: 'input', desc: '第 4 組反相輸入' },
        { num: 14, name: '4OUT', type: 'output', desc: '第 4 組運放輸出' }
      ],
      applications: [
        '三運放高精度儀表放大器 (Instrumentation Amp)',
        '狀態變數主動濾波器 (State-Variable Filter)',
        '方波/三角波/正弦波綜合函數產生器',
        '多級串聯放大電路'
      ],
      pitfalls: [
        '【電源腳位與一般 14 腳邏輯 IC 不同】：注意！LM324 的電源在 Pin 4 (VCC) 與 Pin 11 (GND)，千萬別搞混成 74 系列常規的 Pin 14 (VCC) 和 Pin 7 (GND)！這是在麵包板上最常見的插錯接腳事故。',
        '【頻寬與迴轉率限制】：LM324 單位增益頻寬約 1MHz，迴轉率僅約 0.5V/µs，若輸入高於數十 kHz 的大信號方波，波形會嚴重失真變成三角波。'
      ]
    },
    {
      id: 'lm386',
      partNumber: 'LM386',
      name: '低電壓音訊功率放大器 (Audio Power Amplifier)',
      category: 'analog',
      package: 'DIP-8',
      pinCount: 8,
      packageType: 'dip',
      voltageRange: '4V ~ 12V (LM386N-1) / 5V ~ 18V (LM386N-4)',
      maxCurrent: '輸出功率約 250mW ~ 1W (8Ω 負載)',
      summary: '動手做喇叭擴大機與收音機實習必修！超少外圍元件即可驅動 8Ω 動圈喇叭，內建偏置讓輸出自動維持在 VCC/2。',
      pins: [
        { num: 1, name: 'GAIN1', type: 'passive', desc: '增益控制端 1 (Gain Control)' },
        { num: 2, name: 'IN-', type: 'input', desc: '反相音訊輸入端 (常用 10k 電位器接地調整音量)' },
        { num: 3, name: 'IN+', type: 'input', desc: '同相音訊輸入端' },
        { num: 4, name: 'GND', type: 'power-ground', desc: '電源接地端 (0V)' },
        { num: 5, name: 'VOUT', type: 'output', desc: '音訊放大輸出端 (需串接 220µF~470µF 隔直電容至喇叭)' },
        { num: 6, name: 'VS', type: 'power-vcc', desc: '正電源端 (+4V ~ +12V)' },
        { num: 7, name: 'BYPASS', type: 'passive', desc: '電源旁路端 (接 10µF 電容到地可消除電源紋波嗡嗡聲)' },
        { num: 8, name: 'GAIN2', type: 'passive', desc: '增益控制端 2 (與 Pin 1 搭配)' }
      ],
      applications: [
        '自製迷你隨身音箱與對講機擴音',
        'AM / FM 收音機後級功率放大',
        '微控制器 / 蜂鳴器語音驅動輸出'
      ],
      pitfalls: [
        '【Pin 1 與 Pin 8 增益設定】：兩腳懸空時內部增益為 20 倍；若在兩腳間「跨接一顆 10µF 電解電容」，增益會暴增至 200 倍！注意電解電容正極必須接 Pin 1，負極接 Pin 8，接反電容會受損且喇叭會發出強烈尖叫自激音。',
        '【輸出端必須接隔直電容】：Pin 5 輸出直流電位固定在 VCC/2，若直接連喇叭會持續有直流大電流流過音圈導致喇叭過熱損壞！務必串聯一顆 220µF 或 470µF 電容阻隔直流。',
        '【Pin 7 濾波電容防雜音】：實驗課接好喇叭常聽到「嗡嗡」的 60Hz 交流聲或高頻底噪，只要在 Pin 7 接一顆 10µF 旁路電容接地即可大幅消除。'
      ]
    },
    {
      id: 'lm393',
      partNumber: 'LM393 / LM311',
      name: '雙電壓比較器 (Dual Voltage Comparator)',
      category: 'analog',
      package: 'DIP-8',
      pinCount: 8,
      packageType: 'dip',
      voltageRange: '2V ~ 36V (單電源) 或 ±1V ~ ±18V',
      maxCurrent: '20 mA 灌電流 (Sink)',
      summary: '專門為了高速數位電平切換而生的比較器！具備超快反應速度與開集極輸出架構，遲滯比較器實驗核心。',
      pins: [
        { num: 1, name: '1OUT', type: 'output', desc: '第 1 組輸出端 (開集極 Open-Collector，需外接上拉電阻)' },
        { num: 2, name: '1IN-', type: 'input', desc: '第 1 組反相輸入端' },
        { num: 3, name: '1IN+', type: 'input', desc: '第 1 組同相輸入端' },
        { num: 4, name: 'GND', type: 'power-ground', desc: '接地端 / 負電源' },
        { num: 5, name: '2IN+', type: 'input', desc: '第 2 組同相輸入端' },
        { num: 6, name: '2IN-', type: 'input', desc: '第 2 組反相輸入端' },
        { num: 7, name: '2OUT', type: 'output', desc: '第 2 組輸出端 (開集極，需外接上拉電阻)' },
        { num: 8, name: 'VCC', type: 'power-vcc', desc: '正電源端 (+2V ~ +36V)' }
      ],
      applications: [
        '光敏 / 溫度閾值觸發器 (過溫警報、天黑自動開燈)',
        '施密特觸發器 (Schmitt Trigger / 消除雜訊抖動)',
        '零交越檢測器 (Zero-Crossing Detector)'
      ],
      pitfalls: [
        '【輸出端必須接上拉電阻 (Pull-Up)】：這是 90% 學生在實驗課量不到高電位的原因！LM393 輸出端內部是一顆開集極 NPN 電晶體，它只能主動把輸出「拉低到 0V」，無法自己輸出高電位！必須在 Pin 1 或 Pin 7 與 VCC 之間外接一顆 4.7kΩ ~ 10kΩ 的上拉電阻。',
        '【切勿拿運放當比較器而不加正回授】：一般運放開迴路增益太大且沒有內建遲滯，在比較電壓邊界會劇烈振盪；比較器實驗應外接正回授電阻構成「遲滯比較器」避免臨界抖動。'
      ]
    },

    /* ==========================================================================
       3. 數位邏輯實驗室 74 系列 (TTL) 與 4000 系列
       ========================================================================== */
    {
      id: '74ls00',
      partNumber: '74LS00 / 74HC00',
      name: '四組 2 輸入 NAND 閘 (Quad 2-Input NAND)',
      category: 'logic',
      package: 'DIP-14',
      pinCount: 14,
      packageType: 'dip',
      voltageRange: '4.75V ~ 5.25V (TTL 74LS) / 2V ~ 6V (CMOS 74HC)',
      maxCurrent: '400 µA (High) / 8 mA (Low)',
      summary: '數位邏輯實驗第 1 堂必備！反及閘（NAND）為泛用萬能閘，可單獨組合出 NOT、AND、OR、NOR 與 XOR 等所有邏輯閘。',
      pins: [
        { num: 1, name: '1A', type: 'input', desc: 'Gate 1 輸入 A' },
        { num: 2, name: '1B', type: 'input', desc: 'Gate 1 輸入 B' },
        { num: 3, name: '1Y', type: 'output', desc: 'Gate 1 輸出 Y = ~(A & B)' },
        { num: 4, name: '2A', type: 'input', desc: 'Gate 2 輸入 A' },
        { num: 5, name: '2B', type: 'input', desc: 'Gate 2 輸入 B' },
        { num: 6, name: '2Y', type: 'output', desc: 'Gate 2 輸出 Y' },
        { num: 7, name: 'GND', type: 'power-ground', desc: '接地端 (0V)' },
        { num: 8, name: '3Y', type: 'output', desc: 'Gate 3 輸出 Y' },
        { num: 9, name: '3A', type: 'input', desc: 'Gate 3 輸入 A' },
        { num: 10, name: '3B', type: 'input', desc: 'Gate 3 輸入 B' },
        { num: 11, name: '4Y', type: 'output', desc: 'Gate 4 輸出 Y' },
        { num: 12, name: '4A', type: 'input', desc: 'Gate 4 輸入 A' },
        { num: 13, name: '4B', type: 'input', desc: 'Gate 4 輸入 B' },
        { num: 14, name: 'VCC', type: 'power-vcc', desc: '電源正極 (+5V 嚴格限制)' }
      ],
      applications: [
        '布林代數化簡電路實習驗證',
        'NAND 閘組合各種基本邏輯閘',
        '基本 SR 正反器 (SR Latch) 實作'
      ],
      pitfalls: [
        '【74LS 與 74HC 電源特性差異】：74LS00 為雙極性 TTL，電源必須精確在 5V±5% (4.75V~5.25V)，超壓容易損壞；若是 74HC00 (CMOS) 則耐壓寬容度較高 (2V~6V)。',
        '【輸入端懸空特性】：74LS 晶片輸入端懸空時，內部發射極會漂移成「邏輯 1 (High)」，但容易感應雜訊；若為 74HC 則「嚴禁輸入端懸空」，必須接高或接地，否則會高頻振盪耗電！'
      ]
    },
    {
      id: '74ls04',
      partNumber: '74LS04 / 74HC04',
      name: '六組反相器 NOT 閘 (Hex Inverter)',
      category: 'logic',
      package: 'DIP-14',
      pinCount: 14,
      packageType: 'dip',
      voltageRange: '4.75V ~ 5.25V (74LS) / 2V ~ 6V (74HC)',
      maxCurrent: '8 mA',
      summary: '最基本的反相邏輯單元！輸入 0 輸出 1，輸入 1 輸出 0。常與 RC 電路搭配構成環形震盪器產生時鐘脈波。',
      pins: [
        { num: 1, name: '1A', type: 'input', desc: 'Inverter 1 輸入' },
        { num: 2, name: '1Y', type: 'output', desc: 'Inverter 1 輸出 Y = ~A' },
        { num: 3, name: '2A', type: 'input', desc: 'Inverter 2 輸入' },
        { num: 4, name: '2Y', type: 'output', desc: 'Inverter 2 輸出 Y' },
        { num: 5, name: '3A', type: 'input', desc: 'Inverter 3 輸入' },
        { num: 6, name: '3Y', type: 'output', desc: 'Inverter 3 輸出 Y' },
        { num: 7, name: 'GND', type: 'power-ground', desc: '接地端 (0V)' },
        { num: 8, name: '4Y', type: 'output', desc: 'Inverter 4 輸出 Y' },
        { num: 9, name: '4A', type: 'input', desc: 'Inverter 4 輸入' },
        { num: 10, name: '5Y', type: 'output', desc: 'Inverter 5 輸出 Y' },
        { num: 11, name: '5A', type: 'input', desc: 'Inverter 5 輸入' },
        { num: 12, name: '6Y', type: 'output', desc: 'Inverter 6 輸出 Y' },
        { num: 13, name: '6A', type: 'input', desc: 'Inverter 6 輸入' },
        { num: 14, name: 'VCC', type: 'power-vcc', desc: '電源正極 (+5V)' }
      ],
      applications: [
        '數位邏輯信號反相',
        '奇數級串聯構成環形振盪器 (Ring Oscillator)',
        '按鍵開關防彈跳整形電路'
      ],
      pitfalls: [
        '【不要拿邏輯輸出直接推大電流 LED】：74LS 輸出拉高 (High) 時驅動能力很弱 (約 0.4mA)，只有在輸出拉低 (Low) 時吸電流能力較強 (約 8mA)。因此實習課 LED 接法通常是「LED 正極接 VCC，負極串限流電阻接 74LS 輸出端（灌電流驅動）」。'
      ]
    },
    {
      id: '74ls08',
      partNumber: '74LS08',
      name: '四組 2 輸入 AND 閘 (Quad 2-Input AND)',
      category: 'logic',
      package: 'DIP-14',
      pinCount: 14,
      packageType: 'dip',
      voltageRange: '4.75V ~ 5.25V',
      maxCurrent: '8 mA',
      summary: '及閘（AND Gate），當兩輸入皆為高電位時輸出才為高電位，條件判斷與致能控制最常用單元。',
      pins: [
        { num: 1, name: '1A', type: 'input', desc: 'Gate 1 輸入 A' },
        { num: 2, name: '1B', type: 'input', desc: 'Gate 1 輸入 B' },
        { num: 3, name: '1Y', type: 'output', desc: 'Gate 1 輸出 Y = A & B' },
        { num: 4, name: '2A', type: 'input', desc: 'Gate 2 輸入 A' },
        { num: 5, name: '2B', type: 'input', desc: 'Gate 2 輸入 B' },
        { num: 6, name: '2Y', type: 'output', desc: 'Gate 2 輸出 Y' },
        { num: 7, name: 'GND', type: 'power-ground', desc: '接地端 (0V)' },
        { num: 8, name: '3Y', type: 'output', desc: 'Gate 3 輸出 Y' },
        { num: 9, name: '3A', type: 'input', desc: 'Gate 3 輸入 A' },
        { num: 10, name: '3B', type: 'input', desc: 'Gate 3 輸入 B' },
        { num: 11, name: '4Y', type: 'output', desc: 'Gate 4 輸出 Y' },
        { num: 12, name: '4A', type: 'input', desc: 'Gate 4 輸入 A' },
        { num: 13, name: '4B', type: 'input', desc: 'Gate 4 輸入 B' },
        { num: 14, name: 'VCC', type: 'power-vcc', desc: '電源正極 (+5V)' }
      ],
      applications: ['組合邏輯電路設計', '資料致能遮罩 (Data Gating)'],
      pitfalls: ['【與 7400 腳位完全相同，切勿插混】：74LS08 與 74LS00、74LS32、74LS86 腳位完全一模一樣，插錯晶片型號容易讓人除錯一整個下午！']
    },
    {
      id: '74ls32',
      partNumber: '74LS32',
      name: '四組 2 輸入 OR 閘 (Quad 2-Input OR)',
      category: 'logic',
      package: 'DIP-14',
      pinCount: 14,
      packageType: 'dip',
      voltageRange: '4.75V ~ 5.25V',
      maxCurrent: '8 mA',
      summary: '或閘（OR Gate），只要任一輸入為高電位，輸出即為高電位。',
      pins: [
        { num: 1, name: '1A', type: 'input', desc: 'Gate 1 輸入 A' },
        { num: 2, name: '1B', type: 'input', desc: 'Gate 1 輸入 B' },
        { num: 3, name: '1Y', type: 'output', desc: 'Gate 1 輸出 Y = A | B' },
        { num: 4, name: '2A', type: 'input', desc: 'Gate 2 輸入 A' },
        { num: 5, name: '2B', type: 'input', desc: 'Gate 2 輸入 B' },
        { num: 6, name: '2Y', type: 'output', desc: 'Gate 2 輸出 Y' },
        { num: 7, name: 'GND', type: 'power-ground', desc: '接地端 (0V)' },
        { num: 8, name: '3Y', type: 'output', desc: 'Gate 3 輸出 Y' },
        { num: 9, name: '3A', type: 'input', desc: 'Gate 3 輸入 A' },
        { num: 10, name: '3B', type: 'input', desc: 'Gate 3 輸入 B' },
        { num: 11, name: '4Y', type: 'output', desc: 'Gate 4 輸出 Y' },
        { num: 12, name: '4A', type: 'input', desc: 'Gate 4 輸入 A' },
        { num: 13, name: '4B', type: 'input', desc: 'Gate 4 輸入 B' },
        { num: 14, name: 'VCC', type: 'power-vcc', desc: '電源正極 (+5V)' }
      ],
      applications: ['警報觸發匯流判斷', '邏輯乘積項加總'],
      pitfalls: ['【未使用的閘輸入不可任由浮接】：未使用的邏輯單元輸入端應接固定電平（如接地），避免電磁雜訊感應。']
    },
    {
      id: '74ls86',
      partNumber: '74LS86',
      name: '四組 2 輸入 XOR 互斥或閘 (Quad 2-Input XOR)',
      category: 'logic',
      package: 'DIP-14',
      pinCount: 14,
      packageType: 'dip',
      voltageRange: '4.75V ~ 5.25V',
      maxCurrent: '8 mA',
      summary: '互斥或閘（Exclusive-OR），輸入不同時輸出 1，輸入相同時輸出 0。半加器與全加器算術邏輯實習必用！',
      pins: [
        { num: 1, name: '1A', type: 'input', desc: 'Gate 1 輸入 A' },
        { num: 2, name: '1B', type: 'input', desc: 'Gate 1 輸入 B' },
        { num: 3, name: '1Y', type: 'output', desc: 'Gate 1 輸出 Y = A ^ B' },
        { num: 4, name: '2A', type: 'input', desc: 'Gate 2 輸入 A' },
        { num: 5, name: '2B', type: 'input', desc: 'Gate 2 輸入 B' },
        { num: 6, name: '2Y', type: 'output', desc: 'Gate 2 輸出 Y' },
        { num: 7, name: 'GND', type: 'power-ground', desc: '接地端 (0V)' },
        { num: 8, name: '3Y', type: 'output', desc: 'Gate 3 輸出 Y' },
        { num: 9, name: '3A', type: 'input', desc: 'Gate 3 輸入 A' },
        { num: 10, name: '3B', type: 'input', desc: 'Gate 3 輸入 B' },
        { num: 11, name: '4Y', type: 'output', desc: 'Gate 4 輸出 Y' },
        { num: 12, name: '4A', type: 'input', desc: 'Gate 4 輸入 A' },
        { num: 13, name: '4B', type: 'input', desc: 'Gate 4 輸入 B' },
        { num: 14, name: 'VCC', type: 'power-vcc', desc: '電源正極 (+5V)' }
      ],
      applications: [
        '半加器 (Half Adder) 與全加器 (Full Adder) 實習',
        '同位檢查碼產生器 (Parity Checker / Generator)',
        '可控反相器 (Controlled Inverter)'
      ],
      pitfalls: ['【可控反相器特性】：若將其中一個輸入端固定接 1 (High)，另一個輸入端進來的訊號就會被反相；若固定接 0 (Low)，訊號則原樣輸出。實習課常利用此特性做加法器與減法器切換。']
    },
    {
      id: '74ls47',
      partNumber: '74LS47',
      name: 'BCD 轉七段顯示解碼器 (BCD to 7-Segment Decoder)',
      category: 'logic',
      package: 'DIP-16',
      pinCount: 16,
      packageType: 'dip',
      voltageRange: '4.75V ~ 5.25V',
      maxCurrent: '輸出耐壓達 15V，每段灌電流 24mA (開集極)',
      summary: '數位鐘、電子計數器實習課大明星！將 4 位元 BCD 碼 (0~9) 解碼轉換成 a~g 七段信號直接驅動七段顯示器。',
      pins: [
        { num: 1, name: 'B', type: 'input', desc: 'BCD 輸入第 1 位元 (權重 2)' },
        { num: 2, name: 'C', type: 'input', desc: 'BCD 輸入第 2 位元 (權重 4)' },
        { num: 3, name: 'LT', type: 'control', desc: '測試燈 (Lamp Test，低電平所有七段全亮檢測)' },
        { num: 4, name: 'BI/RBO', type: 'control', desc: '消隱輸入 / 連鎖消隱輸出 (Blanking Input)' },
        { num: 5, name: 'RBI', type: 'control', desc: '連鎖消隱輸入 (Ripple Blanking Input，消最高位無效 0)' },
        { num: 6, name: 'D', type: 'input', desc: 'BCD 輸入最高位元 (權重 8)' },
        { num: 7, name: 'A', type: 'input', desc: 'BCD 輸入最低位元 (權重 1)' },
        { num: 8, name: 'GND', type: 'power-ground', desc: '接地端 (0V)' },
        { num: 9, name: 'e', type: 'output', desc: '七段顯示輸出段 e (開集極，低電平導通)' },
        { num: 10, name: 'd', type: 'output', desc: '七段顯示輸出段 d' },
        { num: 11, name: 'c', type: 'output', desc: '七段顯示輸出段 c' },
        { num: 12, name: 'b', type: 'output', desc: '七段顯示輸出段 b' },
        { num: 13, name: 'a', type: 'output', desc: '七段顯示輸出段 a' },
        { num: 14, name: 'g', type: 'output', desc: '七段顯示輸出段 g' },
        { num: 15, name: 'f', type: 'output', desc: '七段顯示輸出段 f' },
        { num: 16, name: 'VCC', type: 'power-vcc', desc: '正電源端 (+5V)' }
      ],
      applications: [
        '數位電子鐘時分秒顯示',
        '0~99 計數器七段顯示電路',
        '數位電表電壓數值顯示'
      ],
      pitfalls: [
        '【⚠️ 必須搭配共陽極七段顯示器 (Common Anode)】：74LS47 的輸出是低電平有效（Active Low 開集極），七段顯示器的共同接腳必須接 +5V (共陽)！若誤買到「共陰極 (Common Cathode)」顯示器，字型會完全反過來或根本不亮！若是共陰極請改用 74LS48。',
        '【限流電阻不可省】：a~g 每根引腳與七段顯示器之間務必串聯一顆 220Ω ~ 330Ω 限流電阻，不可直接短接，否則會燒毀七段顯示器發光二極體。',
        '【控制腳正常接法】：正常顯示時，Pin 3 (LT)、Pin 4 (BI)、Pin 5 (RBI) 都應該接 +5V 或維持高電位，否則可能會造成字形隱藏不亮。'
      ]
    },
    {
      id: '74ls90',
      partNumber: '74LS90',
      name: '十進制計數器 (Decade / BCD Counter)',
      category: 'logic',
      package: 'DIP-14',
      pinCount: 14,
      packageType: 'dip',
      voltageRange: '4.75V ~ 5.25V',
      maxCurrent: '8 mA',
      summary: '經典非同步二-五-十進制計數器！內部由除 2 與除 5 兩部分構成，與 74LS47 搭配是數位計數器實驗的永恆黃金拍檔。',
      pins: [
        { num: 1, name: 'CKB', type: 'input', desc: '時鐘輸入 B (除 5 計數器時鐘輸入)' },
        { num: 2, name: 'R0(1)', type: 'control', desc: '歸零重設輸入 1 (Reset 0)' },
        { num: 3, name: 'R0(2)', type: 'control', desc: '歸零重設輸入 2 (兩腳皆為高電平時強制歸 0)' },
        { num: 4, name: 'NC', type: 'passive', desc: '空腳 (No Connection)' },
        { num: 5, name: 'VCC', type: 'power-vcc', desc: '正電源 (+5V)' },
        { num: 6, name: 'R9(1)', type: 'control', desc: '置 9 重設輸入 1 (Reset 9)' },
        { num: 7, name: 'R9(2)', type: 'control', desc: '置 9 重設輸入 2 (兩腳皆為高電平時強制置 9)' },
        { num: 8, name: 'QC', type: 'output', desc: '計數器輸出 bit 2 (權重 4)' },
        { num: 9, name: 'QB', type: 'output', desc: '計數器輸出 bit 1 (權重 2)' },
        { num: 10, name: 'GND', type: 'power-ground', desc: '接地端 (0V)' },
        { num: 11, name: 'QD', type: 'output', desc: '計數器輸出最高位 bit 3 (權重 8)' },
        { num: 12, name: 'QA', type: 'output', desc: '除 2 計數器輸出 bit 0 (權重 1)' },
        { num: 13, name: 'NC', type: 'passive', desc: '空腳' },
        { num: 14, name: 'CKA', type: 'input', desc: '時鐘輸入 A (主時鐘輸入，負緣觸發)' }
      ],
      applications: [
        '0~9 模數 10 (Mod-10) BCD 計數器',
        '數位除頻電路 (除 2、除 5、除 10 頻率除法)',
        '串聯構成 00~99 雙位數計數器'
      ],
      pitfalls: [
        '【⚠️ 必須跳線 Pin 12 連接到 Pin 1 才能達成十進制】：74LS90 內部包含「除 2 (CKA -> QA)」與「除 5 (CKB -> QB,QC,QD)」。要達成 0~9 十進制計數，時鐘輸入給 Pin 14 (CKA)，並且「必須外接一根跳線把 Pin 12 (QA) 連到 Pin 1 (CKB)」！如果忘了這根跳線，計數器永遠只會在 0 和 1 之間來回！',
        '【重設腳必須接地】：正常計數狀態下，Pin 2, 3 (R0) 與 Pin 6, 7 (R9) 必須「全部接到 GND」，懸空或誤碰高電平會導致計數器死鎖在 0 或 9。'
      ]
    },
    {
      id: '74ls74',
      partNumber: '74LS74',
      name: '雙 D 型正緣觸發正反器 (Dual D-Type Flip-Flop)',
      category: 'logic',
      package: 'DIP-14',
      pinCount: 14,
      packageType: 'dip',
      voltageRange: '4.75V ~ 5.25V',
      maxCurrent: '8 mA',
      summary: '時序邏輯電路（Sequential Logic）核心！含預設 (PRE) 與清除 (CLR) 非同步控制腳，常做除 2 電路與單鍵開關狀態翻轉。',
      pins: [
        { num: 1, name: '1CLR', type: 'control', desc: 'FF 1 非同步清除 (Active Low，低電平強制 Q=0)' },
        { num: 2, name: '1D', type: 'input', desc: 'FF 1 資料輸入 (Data)' },
        { num: 3, name: '1CLK', type: 'control', desc: 'FF 1 時鐘輸入 (正緣觸發 Rising Edge)' },
        { num: 4, name: '1PRE', type: 'control', desc: 'FF 1 非同步預設 (Active Low，低電平強制 Q=1)' },
        { num: 5, name: '1Q', type: 'output', desc: 'FF 1 原相輸出 (Q)' },
        { num: 6, name: '1Q~', type: 'output', desc: 'FF 1 反相輸出 (~Q)' },
        { num: 7, name: 'GND', type: 'power-ground', desc: '接地端 (0V)' },
        { num: 8, name: '2Q~', type: 'output', desc: 'FF 2 反相輸出' },
        { num: 9, name: '2Q', type: 'output', desc: 'FF 2 原相輸出' },
        { num: 10, name: '2PRE', type: 'control', desc: 'FF 2 非同步預設' },
        { num: 11, name: '2CLK', type: 'control', desc: 'FF 2 時鐘輸入' },
        { num: 12, name: '2D', type: 'input', desc: 'FF 2 資料輸入' },
        { num: 13, name: '2CLR', type: 'control', desc: 'FF 2 非同步清除' },
        { num: 14, name: 'VCC', type: 'power-vcc', desc: '正電源端 (+5V)' }
      ],
      applications: [
        '除 2 頻率除法電路 (將 ~Q 接回 D 輸入)',
        '按鍵單鍵開關切換 (Toggle Switch / T Flip-Flop)',
        '數位暫存器與資料鎖存'
      ],
      pitfalls: [
        '【PRE 與 CLR 不用時必須接高電位】：Pin 1 (CLR) 與 Pin 4 (PRE) 是低電平有效，正常工作時「必須接 +5V (VCC)」！若隨意懸空，雜訊很容易讓正反器無端鎖死在 0 或 1。'
      ]
    },
    {
      id: '74ls138',
      partNumber: '74LS138',
      name: '3 對 8 解碼器 / 多工器 (3-to-8 Line Decoder)',
      category: 'logic',
      package: 'DIP-16',
      pinCount: 16,
      packageType: 'dip',
      voltageRange: '4.75V ~ 5.25V',
      maxCurrent: '8 mA',
      summary: '微處理機實習必學晶片！將 3 條位址線解碼成 8 條獨立的晶片選擇線 (CS/CE)，實現外部 RAM、ROM 與 I/O 記憶體位址解碼。',
      pins: [
        { num: 1, name: 'A', type: 'input', desc: '位址輸入最低位 A0' },
        { num: 2, name: 'B', type: 'input', desc: '位址輸入中間位 A1' },
        { num: 3, name: 'C', type: 'input', desc: '位址輸入最高位 A2' },
        { num: 4, name: 'G2A~', type: 'control', desc: '致能端 2A (Active Low，需接低)' },
        { num: 5, name: 'G2B~', type: 'control', desc: '致能端 2B (Active Low，需接低)' },
        { num: 6, name: 'G1', type: 'control', desc: '致能端 1 (Active High，需接高)' },
        { num: 7, name: 'Y7~', type: 'output', desc: '解碼輸出 7 (Active Low，低電平有效)' },
        { num: 8, name: 'GND', type: 'power-ground', desc: '接地端 (0V)' },
        { num: 9, name: 'Y6~', type: 'output', desc: '解碼輸出 6' },
        { num: 10, name: 'Y5~', type: 'output', desc: '解碼輸出 5' },
        { num: 11, name: 'Y4~', type: 'output', desc: '解碼輸出 4' },
        { num: 12, name: 'Y3~', type: 'output', desc: '解碼輸出 3' },
        { num: 13, name: 'Y2~', type: 'output', desc: '解碼輸出 2' },
        { num: 14, name: 'Y1~', type: 'output', desc: '解碼輸出 1' },
        { num: 15, name: 'Y0~', type: 'output', desc: '解碼輸出 0' },
        { num: 16, name: 'VCC', type: 'power-vcc', desc: '正電源端 (+5V)' }
      ],
      applications: [
        '單晶片微電腦系統之記憶體位址解碼 (Address Decoding)',
        'I/O 裝置多通道選通控制',
        '多工資料分派分配器 (Demultiplexer)'
      ],
      pitfalls: [
        '【三根致能腳必須同時滿足條件才能運作】：74LS138 有三根致能腳（G1、G2A、G2B），必須「G1 接高電平，且 G2A 和 G2B 都要接低電平」，晶片才會開始解碼！只要有一根沒接對，Y0~Y7 全輸出全部恆為 1。'
      ]
    },
    {
      id: 'cd4017',
      partNumber: 'CD4017',
      name: '十進制計數/脈衝分配器 (Decade Counter with 10 Outputs)',
      category: 'logic',
      package: 'DIP-16',
      pinCount: 16,
      packageType: 'dip',
      voltageRange: '3V ~ 18V (CMOS 寬電壓)',
      maxCurrent: '約 10 mA',
      summary: '經典 CMOS 跑馬燈/十路流水燈神器！輸入時鐘脈波每來一下，Q0~Q9 十個接腳依序輸出高電平。',
      pins: [
        { num: 1, name: 'Q5', type: 'output', desc: '解碼輸出第 5 腳' },
        { num: 2, name: 'Q1', type: 'output', desc: '解碼輸出第 1 腳' },
        { num: 3, name: 'Q0', type: 'output', desc: '解碼輸出第 0 腳 (開機初始為 High)' },
        { num: 4, name: 'Q2', type: 'output', desc: '解碼輸出第 2 腳' },
        { num: 5, name: 'Q6', type: 'output', desc: '解碼輸出第 6 腳' },
        { num: 6, name: 'Q7', type: 'output', desc: '解碼輸出第 7 腳' },
        { num: 7, name: 'Q3', type: 'output', desc: '解碼輸出第 3 腳' },
        { num: 8, name: 'GND', type: 'power-ground', desc: '接地端 (0V)' },
        { num: 9, name: 'Q8', type: 'output', desc: '解碼輸出第 8 腳' },
        { num: 10, name: 'Q4', type: 'output', desc: '解碼輸出第 4 腳' },
        { num: 11, name: 'Q9', type: 'output', desc: '解碼輸出第 9 腳' },
        { num: 12, name: 'CO', type: 'output', desc: '進位輸出 (Carry Out，每 10 個時鐘輸出一次方波，可串接下一級)' },
        { num: 13, name: 'EN', type: 'control', desc: '時鐘禁止端 (Clock Enable，低電平允許計數，接高則凍結)' },
        { num: 14, name: 'CLK', type: 'control', desc: '時鐘輸入端 (Clock，正緣觸發)' },
        { num: 15, name: 'RESET', type: 'control', desc: '重設端 (高電平有效，接高電平立即重設回 Q0=1)' },
        { num: 16, name: 'VDD', type: 'power-vcc', desc: '正電源端 (+3V ~ +18V)' }
      ],
      applications: [
        '10 顆 LED 循序流水跑馬燈（與 NE555 振盪器搭配）',
        '多檔位電子按鍵循序循環開關',
        '步進馬達時序脈波分配'
      ],
      pitfalls: [
        '【輸出腳位並非照順序排列】：注意！Q0~Q9 在晶片外側完全不是照數字大小排的（Pin 3 是 Q0、Pin 2 是 Q1、Pin 4 是 Q2、Pin 7 是 Q3...），麵包板配線時必須仔細核對腳位圖，否則燈泡跳著亮！',
        '【EN 與 RESET 接腳處理】：正常運轉時 Pin 13 (EN) 與 Pin 15 (RESET) 都「必須接地」！'
      ]
    },

    /* ==========================================================================
       4. 電源供應器實驗室：經典線性正負穩壓
       ========================================================================== */
    {
      id: 'lm7805',
      partNumber: 'LM7805 / 78xx 系列',
      name: '三端正電壓穩壓器 (Positive Voltage Regulator)',
      category: 'power',
      package: 'TO-220',
      pinCount: 3,
      packageType: 'to220',
      voltageRange: '輸入電壓: 7V ~ 35V ｜ 輸出固定 +5.0V',
      maxCurrent: '1.5 A (需加散熱片)',
      summary: '電子實習課製作電源供應器絕對必備！只需外接兩顆濾波電容即可提供超穩定的 +5V 直流電壓。',
      pins: [
        { num: 1, name: 'IN', type: 'power-vcc', desc: '未穩壓直流輸入端 (+7V ~ +25V，至少需比輸出高 2V)' },
        { num: 2, name: 'GND', type: 'power-ground', desc: '接地端 (0V / 與金屬散熱片 Tab 導通)' },
        { num: 3, name: 'OUT', type: 'output', desc: '穩定直流 +5.0V 輸出端' }
      ],
      applications: [
        '5V 數位電路、TTL、Arduino、單晶片系統穩壓供電',
        '自製可調/固定直流電源供應器專題'
      ],
      pitfalls: [
        '【壓差 (Dropout) 至少需 2V】：欲輸出穩定 5V，輸入端電壓至少需達到 7V 以上，低於 7V 輸出會跌落且無穩壓能力。',
        '【輸入/輸出濾波電容防自激震盪】：輸入端必須並聯 0.33µF 陶瓷電容，輸出端並聯 0.1µF 陶瓷電容，且必須靠接腳越近越好，否則容易產生高頻自激震盪發熱！',
        '【功耗發熱計算】：線性穩壓耗能為 P = (Vin - Vout) × Iout。例如 12V 降到 5V、電流 500mA，7805 自身要吃掉 (12-5)×0.5 = 3.5W 的純熱量！不加散熱片會觸發內部過熱保護關機。'
      ]
    },
    {
      id: 'lm7905',
      partNumber: 'LM7905 / 79xx 系列',
      name: '三端負電壓穩壓器 (Negative Voltage Regulator)',
      category: 'power',
      package: 'TO-220',
      pinCount: 3,
      packageType: 'to220',
      voltageRange: '輸入負電壓: -7V ~ -35V ｜ 輸出固定 -5.0V',
      maxCurrent: '1.5 A (需加散熱片)',
      summary: '正負雙電源供應器（±5V 或 ±12V）實習課必做！與 7805 搭配提供運算放大器所需的對稱負電壓電源。',
      pins: [
        { num: 1, name: 'GND', type: 'power-ground', desc: '接地端 (0V) ⚠️ 注意！此處為接地，非輸入！' },
        { num: 2, name: 'IN', type: 'power-vcc', desc: '負電壓輸入端 (-7V ~ -25V) ⚠️ 注意！此處為輸入！' },
        { num: 3, name: 'OUT', type: 'output', desc: '穩定 -5.0V 負電壓輸出端' }
      ],
      applications: [
        '音響放大器、運算放大器正負雙電源電路 (±5V / ±12V)',
        '儀表測量負基準電壓'
      ],
      pitfalls: [
        '【💥 實習課最大血淚雷點：腳位與 7805 完全相反！】：每年實習課必有學生被當在此！請務必用紅筆寫在手心：\n• 正壓 7805：Pin 1: IN, Pin 2: GND, Pin 3: OUT\n• 負壓 7905：Pin 1: GND, Pin 2: IN, Pin 3: OUT！\n很多同學把 7905 當成 7805 接，一上電負電壓直接灌進地線，負極濾波電解電容直接逆向極性擊穿爆炸冒濃煙！',
        '【散熱金屬片 (Tab) 電位不同】：7805 金屬片接 GND；但 7905 的散熱金屬片是連在「Pin 2 輸入端 (IN)」，如果把 7805 和 7905 鎖在同一片沒有絕緣粒與絕緣墊片的金屬散熱器上，會瞬間短路！'
      ]
    },
    {
      id: 'lm317',
      partNumber: 'LM317',
      name: '三端可調正電壓穩壓器 (Adjustable Voltage Regulator)',
      category: 'power',
      package: 'TO-220',
      pinCount: 3,
      packageType: 'to220',
      voltageRange: '輸出 1.25V ~ 37V ｜ 輸入輸出壓差最高 40V',
      maxCurrent: '1.5 A',
      summary: '可調直流電源供應器必備晶片！只需外接兩顆電阻（或一顆可變電阻），公式 Vout = 1.25V × (1 + R2/R1)。',
      pins: [
        { num: 1, name: 'ADJ', type: 'control', desc: '調節端 (Adjust)：接電阻分壓回路，內部基準電壓固定在 1.25V' },
        { num: 2, name: 'OUT', type: 'output', desc: '輸出端 (Output)：與金屬散熱片導通' },
        { num: 3, name: 'IN', type: 'power-vcc', desc: '直流輸入端 (Input)' }
      ],
      applications: [
        '0~30V 實驗室旋鈕可調電源供應器',
        '恆定電流源 (Constant Current Source 驅動高功率 LED)',
        '可調電池充電器'
      ],
      pitfalls: [
        '【腳位順序與 7805 不同】：LM317 腳位由左至右依序是：1: ADJ, 2: OUT, 3: IN！千萬別當成 7805 (1:IN, 2:GND, 3:OUT) 接。',
        '【最低負載電流】：LM317 輸出端至少需流過約 3.5mA ~ 10mA 的電流才能維持基準穩壓，因此 R1（ADJ 與 OUT 之間的電阻）通常標準選用 240Ω (1.25V / 240Ω ≈ 5.2mA)。',
        '【保護二極體】：若輸出端有並聯較大電容 (大於 25µF)，輸入關電瞬間電容電壓可能倒灌燒壞晶片，強烈建議在 OUT 與 IN 之間反向並聯一顆 1N4007 保護二極體。'
      ]
    },

    /* ==========================================================================
       5. 驅動、介面與隔離
       ========================================================================== */
    {
      id: 'uln2003',
      partNumber: 'ULN2003A',
      name: '7路達靈頓電晶體驅動陣列 (Darlington Transistor Array)',
      category: 'driver',
      package: 'DIP-16',
      pinCount: 16,
      packageType: 'dip',
      voltageRange: '輸出耐壓高達 50V ｜ 輸入相容 5V TTL/CMOS',
      maxCurrent: '單通道 500 mA (可多路並聯提高電流)',
      summary: '單晶片/Arduino 驅動繼電器、步進馬達 (如 28BYJ-48)、電磁閥、大功率負載的黃金驅動排晶。',
      pins: [
        { num: 1, name: '1B', type: 'input', desc: '第 1 路邏輯輸入' },
        { num: 2, name: '2B', type: 'input', desc: '第 2 路邏輯輸入' },
        { num: 3, name: '3B', type: 'input', desc: '第 3 路邏輯輸入' },
        { num: 4, name: '4B', type: 'input', desc: '第 4 路邏輯輸入' },
        { num: 5, name: '5B', type: 'input', desc: '第 5 路邏輯輸入' },
        { num: 6, name: '6B', type: 'input', desc: '第 6 路邏輯輸入' },
        { num: 7, name: '7B', type: 'input', desc: '第 7 路邏輯輸入' },
        { num: 8, name: 'GND', type: 'power-ground', desc: '共用接地端 (Emitter Ground)' },
        { num: 9, name: 'COM', type: 'passive', desc: '反電動勢抑制共用端 (續流二極體陰極，接負載電源正極)' },
        { num: 10, name: '7C', type: 'output', desc: '第 7 路開集極輸出 (反相導通對地)' },
        { num: 11, name: '6C', type: 'output', desc: '第 6 路開集極輸出' },
        { num: 12, name: '5C', type: 'output', desc: '第 5 路開集極輸出' },
        { num: 13, name: '4C', type: 'output', desc: '第 4 路開集極輸出' },
        { num: 14, name: '3C', type: 'output', desc: '第 3 路開集極輸出' },
        { num: 15, name: '2C', type: 'output', desc: '第 2 路開集極輸出' },
        { num: 16, name: '1C', type: 'output', desc: '第 1 路開集極輸出' }
      ],
      applications: [
        '單晶片推動繼電器線圈 (Relay Driver)',
        '四相五線步進馬達驅動 (28BYJ-48)',
        '大電流 LED 燈條、電磁閥、直流小馬達開關'
      ],
      pitfalls: [
        '【Pin 9 (COM) 必須接負載正電源】：驅動繼電器或馬達等感性負載時，斷電瞬間線圈會產生巨大的負反向高壓擊穿電晶體。ULN2003 內部已經內建了 7 顆續流保護二極體，Pin 9 就是它們的公共正極，必須「直接連到馬達/繼電器的供電正極 VCC」！',
        '【輸出為開集極反相下拉 (Low-Side)】：輸入 1 (High) 時，輸出端內部對地導通 (拉到 0V)；輸入 0 (Low) 時，輸出端截止斷開。'
      ]
    },
    {
      id: 'pc817',
      partNumber: 'PC817 / EL817',
      name: '四腳光耦合器 (Photocoupler / Optoisolator)',
      category: 'driver',
      package: 'DIP-4',
      pinCount: 4,
      packageType: 'dip',
      voltageRange: '隔離電壓高達 5000Vrms ｜ 輸出耐壓 35V~80V',
      maxCurrent: '輸入端 LED 額定 20mA ｜ 輸出端 50mA',
      summary: '電氣隔離之王！用光線傳遞訊號，徹底隔絕高壓端與微控制器弱電端，防止地迴路雜訊與反衝高壓損壞單晶片。',
      pins: [
        { num: 1, name: 'ANODE', type: 'input', desc: '內部紅外線 LED 陽極 (正極，需串聯限流電阻)' },
        { num: 2, name: 'CATHODE', type: 'power-ground', desc: '內部紅外線 LED 陰極 (負極)' },
        { num: 3, name: 'EMITTER', type: 'power-ground', desc: '內部光敏電晶體射極 (Emitter，通常接地)' },
        { num: 4, name: 'COLLECTOR', type: 'output', desc: '內部光敏電晶體集極 (Collector，需加上拉電阻)' }
      ],
      applications: [
        '市電 110V/220V 繼電器與弱電微處理機電氣安全隔離',
        '開關電源 (SMPS) 光耦回授控制環路',
        '工控 PLC 數位輸入/輸出隔離'
      ],
      pitfalls: [
        '【輸入端一定要加限流電阻】：Pin 1 和 Pin 2 內部就是一顆紅外線發光二極體 (壓降約 1.2V)，絕對不能直接接 5V，必須串聯一顆 220Ω ~ 470Ω 限流電阻，否則瞬間燒黑！',
        '【輸出端必須接上拉電阻】：Pin 3、Pin 4 內部是光敏三極管，受光時導通，輸出端 Pin 4 通常需外接一顆 4.7kΩ~10kΩ 上拉電阻到微控制器的 VCC。'
      ]
    },
    {
      id: 'adc0804',
      partNumber: 'ADC0804',
      name: '8位元類比數位轉換器 (8-Bit A/D Converter)',
      category: 'driver',
      package: 'DIP-20',
      pinCount: 20,
      packageType: 'dip',
      voltageRange: '4.5V ~ 6.0V (典型 5V)',
      maxCurrent: '轉換時間約 100 µs',
      summary: '經典單晶片 (8051) 與微處理機實驗課必接！老式並列 8 位元 ADC，自帶晶體振盪電路與差動輸入。',
      pins: [
        { num: 1, name: 'CS~', type: 'control', desc: '晶片致能 (Chip Select，低電平有效)' },
        { num: 2, name: 'RD~', type: 'control', desc: '讀取控制 (Read，低電平將轉換結果放到資料線)' },
        { num: 3, name: 'WR~', type: 'control', desc: '啟動轉換控制 (Write，負脈衝啟動一次轉換)' },
        { num: 4, name: 'CLK IN', type: 'control', desc: '外部時鐘輸入 / 與 CLK R 跨接 RC' },
        { num: 5, name: 'INTR~', type: 'output', desc: '轉換完成中斷訊號 (Interrupt，低電平代表轉換完畢)' },
        { num: 6, name: 'VIN+', type: 'input', desc: '類比輸入正端 (Analog Input +)' },
        { num: 7, name: 'VIN-', type: 'input', desc: '類比輸入負端 (通常接地)' },
        { num: 8, name: 'A GND', type: 'power-ground', desc: '類比接地端 (Analog Ground)' },
        { num: 9, name: 'VREF/2', type: 'passive', desc: '基準電壓半值端 (若懸空則基準為 VCC)' },
        { num: 10, name: 'D GND', type: 'power-ground', desc: '數位接地端 (Digital Ground)' },
        { num: 11, name: 'DB7', type: 'output', desc: '資料位元最高位 (MSB)' },
        { num: 12, name: 'DB6', type: 'output', desc: '資料位元 6' },
        { num: 13, name: 'DB5', type: 'output', desc: '資料位元 5' },
        { num: 14, name: 'DB4', type: 'output', desc: '資料位元 4' },
        { num: 15, name: 'DB3', type: 'output', desc: '資料位元 3' },
        { num: 16, name: 'DB2', type: 'output', desc: '資料位元 2' },
        { num: 17, name: 'DB1', type: 'output', desc: '資料位元 1' },
        { num: 18, name: 'DB0', type: 'output', desc: '資料位元最低位 (LSB)' },
        { num: 19, name: 'CLK R', type: 'passive', desc: '內部時鐘振盪電阻端 (與 Pin 4 接 RC)' },
        { num: 20, name: 'VCC', type: 'power-vcc', desc: '電源正端 (+5V)' }
      ],
      applications: [
        '8051 單晶片實習課類比電壓、溫度、旋鈕電位器取樣',
        '並列介面數位電表專題實作'
      ],
      pitfalls: [
        '【類比地與數位地】：Pin 8 (A GND) 與 Pin 10 (D GND) 在麵包板上務必連在一起接地，不要留空。',
        '【時鐘 RC 震盪接法】：若不使用外部時鐘產生器，通常在 Pin 4 (CLK IN) 與 Pin 19 (CLK R) 之間接一顆 10kΩ 電阻，Pin 4 再接一顆 150pF 陶瓷電容到地，形成約 640kHz 的工作時脈。'
      ]
    }
  ],

  // 輔助查詢函式
  getAll() {
    return this.chips;
  },

  getById(id) {
    return this.chips.find(c => c.id.toLowerCase() === id.toLowerCase()) || null;
  },

  search(query, category = 'all') {
    const q = (query || '').trim().toLowerCase();
    return this.chips.filter(c => {
      // 類別比對
      if (category !== 'all' && c.category !== category) {
        return false;
      }
      if (!q) return true;

      // 關鍵字搜尋 (支援型號、名稱、敘述、腳位名稱、應用關鍵字)
      const inPartNum = c.partNumber.toLowerCase().includes(q);
      const inName = c.name.toLowerCase().includes(q);
      const inDesc = c.summary.toLowerCase().includes(q);
      const inPins = c.pins.some(p => p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q));
      const inApps = c.applications.some(a => a.toLowerCase().includes(q));

      return inPartNum || inName || inDesc || inPins || inApps;
    });
  }
};

// 掛載至全域
window.IcDatabase = IcDatabase;
