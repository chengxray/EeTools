# 電子零件計算機 (Electronic Component Calculator)

[![Pure HTML/CSS/JS](https://img.shields.io/badge/Stack-Vanilla%20JS%20%7C%20HTML5%20%7C%20CSS3-f7df1e.svg)](https://developer.mozilla.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-amber.svg)](LICENSE)
[![Zero Dependency](https://img.shields.io/badge/Dependencies-Zero-success.svg)]()
[![GitHub Pages Ready](https://img.shields.io/badge/Deployment-GitHub%20Pages-blue.svg)]()

一個專為電子工程師、創客與學生設計的**純前端、高擴充微模組化電子零件計算機**（單頁應用程式 SPA）。

具備溫潤米黃色工程儀表風格（Warm Beige & Ivory Instrument Theme），無需後端伺服器、無任何第三方框架依賴，本地直接雙擊 `index.html` 或發布至 **GitHub Pages** 即可秒開使用。

---

## 視覺與特色一覽

* **純前端零依賴 (Zero Dependency)**：不需 Node.js 伺服器、無 React/Vue 框架依賴、無資料庫。
* **零儲存記憶 (Privacy-First & Stateless)**：無 `localStorage`、無 Cookies，每次重新整理（F5）皆乾淨還原為初始狀態。
* **微模組註冊表架構 (Micro-Module Registry Pattern)**：新增任何零件計算模組（如電感、LED限流電阻、分壓電路等）**只需新增單一檔案並註冊，完全不需改動核心邏輯**。
* **溫潤米黃色科技風格 (Warm Beige & Ivory Instrument UI)**：雅緻的米黃色工作台底調（`#f7f4ec`）、象牙白卡片與焦糖琥珀重點色，長時間使用眼睛舒適不疲勞。
* **自適應響應式佈局 (Responsive Design)**：桌面版固定側邊欄；手機與平板自動折疊為滑入式抽屜選單（Drawer）。

---

## 模組功能介紹

### 1. 電阻色碼計算機 (Resistor Color Code Calculator)
* **雙向推算模式**：
  * **色碼 → 阻值**：支援 **4 環、5 環、6 環** 電阻。下拉選單即時呈現對應色塊徽章，即時計算最佳工程單位阻值（如 $4.7\text{ k}\Omega$）、完整歐姆數、容許公差範圍（Min ~ Max），6 環時顯示溫度漂移係數（ppm/°C）。
  * **阻值 → 色碼**：輸入任意數值與單位（$\Omega / \text{k}\Omega / \text{M}\Omega / \text{G}\Omega$）與公差，自動對數分解反推對應標準色碼組，並附帶詳細算式拆解步驟。
* **即時 SVG 電阻器擬真繪圖**：經典碳膜電阻米黃色本體、立體金屬引腳、動態色環光澤與標註線，依選取即時變換。
* **常用阻值快速鍵**：一鍵帶入 $100\Omega, 220\Omega, 330\Omega, 1\text{k}\Omega, 4.7\text{k}\Omega, 10\text{k}\Omega, 47\text{k}\Omega, 100\text{k}\Omega, 1\text{M}\Omega$ 等熱門數值。

### 2. 陶瓷電容計算機 (Ceramic Capacitor Calculator)
* **雙向推算模式**：
  * **代碼 → 容值**：支援 3 碼 EIA 標示（如 `104`）、帶公差字母（如 `104K`、`223J`）、小容量直接數值（如 `47`）與 R 小數點標記（如 `4R7`）。支援 B、C、D、F、G、J (±5%)、K (±10%)、M (±20%)、Z (+80%/-20%) 等容差代碼。
  * **五大單位同步對照表**：同屏即時列出 **$\text{pF}$、$\text{nF}$、$\mu\text{F}$、$\text{mF}$、$\text{F}$**，並自動以高亮卡片標示最佳閱讀推薦單位。
  * **容值 → 代碼**：輸入電容量與單位，反推 3 碼印刷代碼與公差代碼。
* **即時 SVG 圓盤陶瓷電容**：經典橘褐色圓盤電容本體與彎折引腳，表面動態印製仿網版印刷代碼（如 `104K 50V`）。
### 3. 電感色碼計算機 (Inductor Color Code Calculator)
* **雙向推算模式**：
  * **色碼 → 電感值**：支援標準 **4 環** 色碼電感（EIA-RS-279 / MIL-C-15305）。基準微亨 ($\mu\text{H}$) 即時計算、自動換算最佳工程單位（$\mu\text{H} / \text{mH} / \text{H}$）、容許公差與數值範圍。
  * **電感值 → 色碼**：輸入任意數值與單位（$\text{nH} / \mu\text{H} / \text{mH} / \text{H}$）及公差，自動反推對應色環組合。
* **即時 SVG 水綠色模壓電感器**：具有典型色碼電感水藍綠色（Teal）本體與腰身刻劃，與電阻模組共用底層 `svgDrawer.js` 繪圖引擎。

### 4. LED 限流電阻計算機 (LED Resistor Calculator)
* **智慧四參數求解 (歐姆定律)**：在「電源電壓 Vin、LED 壓降 Vf、工作電流 If、限流電阻 R」中**任選求解項目**，自動驗證並即時推算。
* **多顆 LED 串聯計算**：支援輸入串聯 LED 顆數 $N$，自動累加總壓降與扣除壓差。
* **E24 標準標稱電阻推薦**：算出理論電阻後，自動比對推薦最相近之市售標準 E24 阻值（同時提示安全向上取值）。
* **電阻發熱功率與建議瓦數**：即時計算 $P = I^2 \times R$ 耗損，並依工程 1.5~2 倍安全餘裕推薦適合之電阻耐瓦數（如 $1/8\text{ W}$, $1/4\text{ W}$, $1/2\text{ W}$, $1\text{ W}$ 等）。
* **常見 LED 規格快捷**：紅光 ($2.0\text{V}$)、綠光 ($2.2\text{V}$)、黃光 ($2.1\text{V}$)、藍/白光 ($3.2\text{V}$)、紫外光 ($3.4\text{V}$)、紅外光 ($1.4\text{V}$) 一鍵帶入。

### 5. BJT / MOSFET 放大器互動分析與模擬 (Transistor Amplifier Analyzer & Simulator)
* **完整收錄六大經典放大器接法組態**：
  * **BJT 雙極性電晶體**：共射極（CE）、共集極／射極隨耦器（CC）、共基極（CB）
  * **MOSFET 場效電晶體**：共源極（CS）、共汲極／源極隨耦器（CD）、共閘極（CG）
  * **旁路電容 $C_E / C_S$ 即時開關**：CE 與 CS 組態可一鍵切換接上或移除旁路電容，即時對照高增益與射極／源極退化負回授之增益、阻抗與線性度差異。
* **工程級即時 SVG 實際電路圖與小訊號等效模型**：
  * 支援 **「雙圖並排對照」**、**「實際偏壓電路圖」** 與 **「小訊號等效模型」** 三種檢視模式。
  * 實際偏壓電路圖動態標註元件阻值與即時直流工作點節點電壓／電流（$V_B/V_G, V_C/V_D, V_E/V_S, I_C/I_D$）。
  * 小訊號電路圖依組態自動繪製 **混合 $\pi$ 模型** 或 **T 型等效模型**，即時標示 $g_m, r_\pi, r_e, 1/g_m, r_o$ 以及 $R_{in} / R_{out}$ 看入方向。
* **互動式放大模擬與雙通道示波器 (Oscilloscope)**：
  * 可即時拖曳調整電源電壓 ($V_{CC}/V_{DD}$)、偏壓分壓電阻 ($R_1, R_2$)、集極／汲極與射極／源極電阻、負載電阻 $R_L$、電晶體參數 ($\beta, k_n, V_{th}$) 與輸入訊號振幅。
  * 內建雙通道示波器（CH1 輸入 $v_{in}$、CH2 輸出 $v_{out}$），支援 **正弦波／三角波** 與 **AC 交流／DC+AC 耦合** 切換。
  * **物理工作區與削波失真偵測**：即時判定主動區／飽和區／三極管區／截止區，當輸入過大或 Q 點偏離時於示波器上繪出真實削波波形與上下限虛線並提供修正建議。
  * 內建多組一鍵實驗範例（如標準音頻前級、射極／源極退化、過大訊號削波示範、重載截止削波、50Ω RF 匹配、MOSFET 三極管區失真示範）。
* **特性評級、動態公式推導與六大組態橫向總表**：
  * 五大指標視覺化評級（電壓增益 $A_v$、電流增益 $A_i$、輸入阻抗 $R_{in}$、輸出阻抗 $R_{out}$、高頻頻寬）。
  * 即時代入當前參數數值的 DC／小訊號／AC 公式步驟拆解、優缺點、典型應用與實驗除錯避坑指南。
  * 底部提供 **六大組態橫向特性速查總表**，點擊任一列即可直接切換模擬。

### 6. 常見 IC 腳位速查與實驗課避坑指南 (Common IC Pinout & Lab Pitfalls)
* **收錄 22 款經典實驗課與實務常用晶片**：
  * **定時與振盪**：`NE555 / LM555`（單穩態/無穩態定時霸主）
  * **電子學經典運放與比較器**：`µA741 / LM741`（老牌運放）、`LM358`（雙運放單電源）、`LM324`（四運放）、`LM386`（低壓音訊功放）、`LM393`（雙電壓比較器，開集極輸出）
  * **數位邏輯 74LS / 74HC 與 CMOS 4000 系列**：`74LS00`（四 2 輸入 NAND）、`74LS04`（六反相器 NOT）、`74LS08`（四 2 輸入 AND）、`74LS32`（四 2 輸入 OR）、`74LS86`（四 2 輸入 XOR）、`74LS47`（BCD-七段解碼驅動）、`74LS90`（二-五-十進制計數器）、`74LS74`（雙 D 型正反器）、`74LS138`（3-8 線解碼器）、`CD4017`（十進制計數分頻器）
  * **正負線性穩壓器 (TO-220)**：`LM7805`（+5V 穩壓）、`LM7905`（-5V 負壓穩壓）、`LM317`（可調正壓穩壓）
  * **驅動、隔離與轉換**：`ULN2003A`（達靈頓電晶體陣列）、`PC817`（光耦合隔離器）、`ADC0804`（8位元類比數位轉換器）
* **即時擬真向量 SVG 晶片圖 (DIP-4 ~ DIP-20, TO-220)**：
  * 支援缺口防呆標記 (Notch)、第 1 腳指示圓點 (Pin 1 Dot)、引腳金屬光澤漸層與絲印型號。
  * **雙向即時連動**：滑鼠懸停/點選任意接腳，SVG 與右側腳位說明表格**同步高亮**，接腳類型（電源紅/地黑/輸入藍/輸出綠/控制橘）色彩清晰明瞭。
* **搜尋與多維分類過濾**：
  * 即時關鍵字搜尋（支援型號如 `555`、`7400`、`7805` 或中文如「運放」、「七段」、「計數器」）。
  * 快速下拉選單（依類別 `<optgroup>` 分組）。
  * 分類標籤快捷鍵（全部、數位邏輯、類比運放、定時振盪、電源穩壓、驅動隔離）。
* **極高實用價值「實驗課避坑/防翻車指南」**：
  * 詳細列舉學生實驗課最常踩雷翻車的痛點（如：7805 與 7905 腳位相反造成的炸電容雷點、LM393 必須外接上拉電阻、74LS47 必須搭配共陽極七段顯示器、74LS90 需外跳線 12 腳到 1 腳才能數 0~9、NE555 必須加去耦電容否則自激、TTL 懸空腳為高電位等），避免燒毀晶片或除錯數小時。
* **典型實習專案與應用場景**：每顆晶片皆標註常見實驗電路與專題用途。

---

## 檔案目錄結構

```text
.
├── index.html                  # 應用程式入口與主視窗結構 (GitHub Pages 根檔案)
├── LICENSE                     # MIT 開源授權協議
├── README.md                   # 專案說明文件
├── .gitignore                  # Git 忽略檔案設定
├── css/
│   └── style.css               # 溫潤米黃色工程儀器樣式表、IC腳位與放大器模擬 RWD 佈局
└── js/
    ├── main.js                 # 核心控制器 (模組註冊表、SPA 路由、選單管理)
    ├── utils/
    │   ├── colorCodeData.js    # IEC 60062 色碼常數與電感公差表
    │   ├── unitConverter.js    # 通用工程單位轉換器 (電阻/電容/電感, E24標準系列)
    │   ├── svgDrawer.js        # 共用軸向元件 (電阻/電感) SVG 色帶繪製工具
    │   ├── icDatabase.js       # 22款經典實驗課IC資料庫 (腳位、規格、避坑指南、應用)
    │   ├── amplifierData.js    # BJT/MOSFET 六大組態資料庫與直流/小訊號/波形模擬引擎
    │   └── amplifierSvg.js     # 六大放大器實際電路圖、小訊號等效模型與示波器 SVG 繪圖
    └── modules/
        ├── resistor.js         # 電阻色碼雙向計算模組
        ├── capacitor.js        # 陶瓷電容雙向計算模組
        ├── inductor.js         # 電感色碼雙向計算模組
        ├── ledResistor.js      # LED 限流電阻與功率計算模組
        ├── amplifier.js        # BJT / MOSFET 放大器互動分析與模擬模組
        └── icPinout.js         # 常見 IC 腳位圖與避坑指南互動模組
```

---

## 擴充開發指南 (Developer Guide)

本專案採用 **微模組註冊表模式 (Micro-Module Registry Pattern)**，未來新增任何零件計算模組（例如：電感、LED限流電阻、分壓電路、555定時器等）**只需 2 步**：

### 步驟 1：建立新模組檔案
在 `js/modules/` 下建立新檔案（例如 `js/modules/inductor.js`）：

```javascript
// js/modules/inductor.js
(function() {
  'use strict';

  const InductorModule = {
    id: 'inductor',                    // 唯一識別碼
    name: '電感色碼計算機',              // 顯示名稱
    subtitle: '微亨 (µH) 色環雙向換算',  // 輔助副標題
    category: '被動元件',               // 所屬分類標籤
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" ...>...</svg>`, // 側邊欄圖示

    mount(container) {
      // 1. 動態渲染 HTML 到 container
      container.innerHTML = `<div class="calculator-card">...</div>`;
      // 2. 綁定事件與呼叫計算邏輯
    },

    unmount() {
      // 離開此模組時清理事件監聽或資源釋放
    }
  };

  // 註冊至全域應用控制器
  window.App.register(InductorModule);
})();
```

### 步驟 2：在 `index.html` 引入
打開 `index.html`，在模組引入區塊加入一行：

```html
<script src="js/modules/inductor.js"></script>
```

> **完成！** 左側側邊欄將自動偵測並生成新按鈕，點擊即平滑切換，完全不需改動 `main.js` 或主架構！

---

## 上傳至 GitHub 與部署 GitHub Pages

本專案為標準純靜態網站結構，上傳至 GitHub 後可免費一鍵啟用 **GitHub Pages** 線上使用：

### 1. 初始化並推送至 GitHub
在專案根目錄開啟終端機（PowerShell / Git Bash）：

```bash
# 1. 建立 Git 本地儲存庫
git init -b main

# 2. 加入所有檔案並提交
git add .
git commit -m "feat: initial commit for electronic component calculator"

# 3. 關聯到您的 GitHub 儲存庫
git remote add origin https://github.com/chengxray/EeTools.git

# 4. 推送到 GitHub
git push -u origin main
```

### 2. 開啟 GitHub Pages 免費線上網頁
1. 進入您在 GitHub 的專案頁面：[https://github.com/chengxray/EeTools](https://github.com/chengxray/EeTools)
2. 點擊頂部 **Settings**。
3. 在左側選單點選 **Pages**。
4. 在 **Build and deployment** 下的 **Branch** 選擇 `main`，資料夾選擇 `/ (root)`，點擊 **Save**。
5. 稍等約 1 分鐘，GitHub 會生成公開專屬網址（例如：`https://chengxray.github.io/EeTools/`），任何人即可在手機或電腦直接開啟使用！

---

## 授權條款 (License)

本專案採用 [MIT License](LICENSE) 授權協議，歡迎自由學習、修改、擴充或商業應用。
