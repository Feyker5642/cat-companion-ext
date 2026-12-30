# 貓咪桌寵伴侶 — 曼赤肯與 2D 塗裝工坊（cat-companion-ext）

零外部依賴、純離線 Canvas 2D 的 18 骨瀏覽器活貓伴侶擴充功能（Chrome / Edge Manifest V3）與免安裝網頁塗裝工坊。預設主角為藍灰短腿曼赤肯「傑利」，可自由切換 8 款真實斑紋花色、標準腿／曼赤肯短腿體型、5 種毛質紋理，並在專業四視圖 2D 塗裝工作室親手畫出專屬貓咪。

- **線上免安裝試玩（GitHub Pages）**：https://feyker5642.github.io/cat-companion-ext/
- **下載最新版擴充包（v1.5.0 Release）**：https://github.com/Feyker5642/cat-companion-ext/releases/latest
- **公開隱私權聲明（零連網／零資料收集）**：https://feyker5642.github.io/cat-companion-ext/privacy.html

## 主要特色

- **單顆肉球肌肉隔離軟肉物理 × 逐像素 3D 法線凹陷重打光 × 真實雙圖張指開花（v1.5.0 重大體感升級）**：
  - **單顆肉球肌肉精準隔離＋去果凍高阻尼軟肉（`ζ ≈ 0.735`）**：升級 `24×24` 細密解剖肌肉權重網格，反彈與形變嚴格鎖定在被按壓的那一顆肉球與緊鄰 `10–14px` 毛邊（按單顆趾豆時其餘 4 豆與手腕干擾嚴格 `0.00px`），取消誇張放大鏡外鼓與瘋狂回踢，改為真實皮下脂肪墊的飽滿平穩復位。
  - **按壓時間→真實類比深度與等比例回彈＋微血管回血**：輕點（`0–130ms`）呈現極淺微凹與快速輕巧回彈（`~110ms`、無泛白、活貓輕動耳眨眼）；持續中壓（`130–480ms`）肉眼可見連續往下按陷與 3D 凹壁加深（`~190ms` 回彈）；深壓（`480–1130ms`）帶微黏滯緩沉、最深處呈現真實皮膚微血管泛白（capillary blanching）＋壓緣暖紅充血＋貼毛細縫 AO 暗縫，鬆手時以軟肉記憶彈性（`~280–310ms`）慢慢膨回並可見微血管緩退回紅；超時 `1.13s` 微顫、`>1.35s` 同步真張指微露半透明小貓爪。
  - **逐像素 3D 表面法線凹陷重打光**：嚴格於被按壓肉球遮罩內依左上主光向量解析計算 3D 凹坑法線，投射深暖玫／深可可凹坑左上暗壁＋右下內壁 Blinn-Phong 絲絨弧形高光，深淺花色皆立體如真實按壓軟肉。
  - **同源雙圖 19 點薄板樣條光學變形（Rest ⇄ Spready Toes）**：閉掌母圖與同源手指張開母圖皆經 900×900 Closed-Form Matting 去背解混與 8 花色＋自訂塗裝三層立體換色（含 8 花色同色系趾間拉扯粉蹼張力）；透過 19 點精確 Thin-Plate Spline 雙圖對位融合實現 0 重影、0 奶油邊暈、手腕穩如泰山的真實貓掌張指開花，支援輕掃趾豆、按住掌心往下微拉或一鍵圓鈕觸發。
  - 開啟時無白底卡片透明浮現，18 骨活貓直接緊貼手腕左側同步反應（輕點微動耳眨眼、中深壓瞇眼臉紅＋`♡` 呼嚕、開花快樂搖尾、亮爪壓耳微炸毛＋`!`）。
- **照片級貼玻璃壓扁擊掌 ＋ 淡霧掌印**：雙擊活貓或點選「擊掌」，貓咪跳起把同花色去背真實肉掌壓扁貼在螢幕玻璃上（0.55 秒），收回後留下 1.2 秒淡霧水氣掌印自然消散。
- **8 款真實斑紋花色與真環繞 3D 配件**：藍灰傑利、橘白虎斑、三花貓、賓士貓、美短銀虎斑、暹羅重點色、宇宙黑貓、奶油白貓；配件包含小領結、酷墨鏡、土星環與前後雙層真環繞 3D 圍巾（自然貼頸下垂、側面零橫凸）。
- **曼赤肯短腿即時切換**：四肢骨長精準縮至標準腿 `0.52×`、胸腹微圓潤、小碎跑步頻加速 `1.35×`，站／走／跑／坐／趴／伸懶腰四爪穩貼地線。
- **左 2D 四視圖 ＋ 右 360° 互動塗裝工作室**：
  - 支援 `front / left / right / back` 四個平面視圖繪製，右側 360° 轉盤舞台即時呈現。
  - 解剖分區對位貼圖（頭耳、軀幹四肢、尾巴獨立投影）搭配 `4px` 鄰色外擴補色與跨角度柔邊羽化，雙眼與五官永遠清晰置於塗層之上。
  - **6 種畫筆與輔助工具**：毛絨筆、噴槍、色塊、虎斑紋、5 款印章（愛心／星星／肉球／月亮／小魚）、底圖橡皮擦；內建分部位與容差油漆桶、吸管、左右鏡像對稱、輪廓鎖定與 30 步 Undo / Redo（`Ctrl+Z` / `Ctrl+Y`、`[` / `]` 調筆刷）。
  - **5 種毛長與質感系統**：柔順短毛（`short_fur`）、毛茸茸外輪廓絨毛簇＋側面 3 字手繪毛線條（`fluffy`）、布偶／波斯蓬鬆長毛圍脖＋耳尖聰明毛＋1.58× 羽毛大掃把尾（`long_fur`）、星塵亮粉（`stardust`）、手作毛線（`knit`），另支援 6 款球面平衡眼型（經典亮眼／呆萌豆豆／慵懶半瞇／笑彎月牙／星星水汪／微挑酷眼）、3 款耳型與 5 款與貓本體同源手繪風格配件（小領結／酷墨鏡／土星環／小圍巾）。
  - **右鍵伸爪互動選單（Shadow DOM 隔離）**：右鍵喚出浮動互動選單時貓咪主動跑來側邊伸爪戳選項並冒氣泡，支援複製選取文字、丟玩具、翻肚撒嬌、切換曼赤肯短腿、快速換花色、開啟工作室與暫時收起。擴充版預設「點貓／紙箱／毛線球或 `Alt+右鍵`」開啟（空白處 100% 保留原生工作右鍵），Popup 內可隨時切為全網頁右鍵模式（`Shift+右鍵` 保留原生）。
  - 支援 6 個本機自訂槽位、外觀配方 JSON 匯出／匯入與透明背景貼紙 PNG 下載。
- **6 套待機小劇場與互動道具**：自動輪播理毛、打哈欠、貓咪麵包、伸懶腰、盯空氣與翻肚睡姿；可隨時從工具列丟出紙箱、星塵蝴蝶或毛線球，也能直接嚕頭觸發呼嚕愛心，或切為「安靜模式」不干擾工作。
- **公司電腦與隱私友善設計**：
  - **零連網請求、零外部 CDN、零追蹤碼**，所有腳本與樣式全數離線自包含並符合嚴格 MV3 CSP（`script-src 'self'`）。
  - 擴充權限最小化，**僅申請 `storage`**，不讀取網頁內容、不存取瀏覽紀錄或分頁網址清單。
  - **視訊會議自動隱身**：預設於 Google Meet、Microsoft Teams、Zoom、Webex 網域自動隱藏浮層（支援自訂新增隱藏網域），任何頁面皆可按 `Alt+Shift+C` 一秒隱身或喚回。

## Chrome / Edge 安裝方式（3 步驟）

1. **下載並解壓擴充包**：前往 [GitHub Releases](https://github.com/Feyker5642/cat-companion-ext/releases/latest) 或[線上試玩頁底部下載按鈕](https://feyker5642.github.io/cat-companion-ext/)取得 `cat-companion-ext-v1.5.0.zip`，解壓縮到任意本機資料夾（根目錄即包含 `manifest.json`；本機開發亦可直接使用 `dist/extension/`）。
2. **開啟擴充功能管理頁**：在 Chrome 位址列輸入 `chrome://extensions`（Edge 輸入 `edge://extensions`），並開啟右上角「開發人員模式」。
3. **載入未封裝項目**：點擊「載入未封裝項目」，選擇第 1 步的資料夾即可完成安裝；點擊瀏覽器工具列的傑利圖示可開關活貓、換花色、丟玩具或開啟完整塗裝工作室。

> 若希望透過 **Edge Add-ons（免費 $0，支援不公開連結給家人 1 鍵安裝）** 或 **Chrome Web Store（Unlisted 不公開連結）** 發布，完整中英對照文案與圖檔皆已整理於 [`store_assets/STORE_SUBMIT_GUIDE.md`](store_assets/STORE_SUBMIT_GUIDE.md)。

## 免安裝網頁試玩版

直接打開線上試玩頁即可免安裝與藍灰傑利互動並使用完整內嵌 2D 塗裝工作室：
👉 **https://feyker5642.github.io/cat-companion-ext/**

本機離線測試時，亦可以任意靜態伺服器提供 `dist/web/` 目錄。

## 本機開發、建置與測試

需要 **Node.js >= 20**，專案**零第三方 npm 套件依賴**，無須執行 `npm install`：

```bash
# 重新打包 Chrome/Edge 擴充（dist/extension/）、網頁版（dist/web/）與商店包 ZIP
npm run build

# 執行核心 18 骨引擎、真環繞圍巾、單顆肉球肌肉隔離／類比深度／雙圖光學開花、塗裝、右鍵守衛與會議網域單元測試（27 項）
npm test

# 執行 MV3 合規、CSP／零外部請求掃描、ZIP 無損解壓與儲存層測試（6 項）
npm run test:ext
```

## 專案結構

```text
src/
  core/        # 18 骨動作 clips、曼赤肯投影 rig、8 花色 coats、5 材質 materials、四視圖塗裝 paintSystem、照片級去背貓肉掌 pawAssets / pawRecolor / pawMeshWarp / pawPad / pawAudio、著色器 renderer、網頁浮層 companionRuntime / runtimeConfig
  shared/      # Chrome storage.local 與網頁 localStorage 統一儲存層 storageAdapter
  studio/      # 2D 畫布、360° 互動舞台、2D 調色盤與共用塗裝工作室主控
  extension/   # Manifest V3 manifest.json、content.js、336px popup 與獨立工作室頁
  web/         # 免安裝網頁試玩版、雙語隱私權頁 privacy.html 與內嵌工作室入口
tools/
  build.mjs           # 零依賴 ESM→IIFE 打包與標準 PKZIP 產生器
  build_store_kit.mjs # Edge Add-ons / Chrome Web Store 審核圖檔產出腳本
  generate_icons.mjs  # 16/32/48/128px（及 300px）向量 PNG 圖示產生器
  capture_qa.mjs      # Playwright 真實 Chromium 視覺與互動驗收腳本
  capture_qa_v11.mjs  # v1.1.0 9 張高清視覺實拍驗收腳本
  capture_qa_v12.mjs  # v1.2.0 全配件×角度、耳型×3字毛線條、右鍵伸爪選單與回歸實拍驗收腳本
  build_paw_assets.py # 900×900 Closed-Form Matting 細毛去背解混與三層肉球素材生成器
  capture_qa_v13.mjs  # v1.3.0 真環繞圍巾、軟 Q 貓肉掌×活貓同步、貼玻璃擊掌與極簡選單實拍驗收腳本
  capture_qa_v14.mjs  # v1.4.0 照片級去背 8 花色深淺底、14×14 網格 5 狀態、無邊框透明浮現與回歸實拍驗收腳本
  capture_qa_v15.mjs  # v1.5.0 200% 3D 法線凹陷與類比深度、單顆肌肉隔離熱力、雙圖 TPS 開花序列、8 花色張指全矩陣與實頁回歸驗收腳本
tests/
  core.test.mjs          # 核心物理、真環繞圍巾、貓肉掌物理、眼型、毛長、塗裝與隱身邏輯單元測試
  build_and_ext.test.mjs # 建置產物、MV3 權限、CSP 與 ZIP 驗證測試
store_assets/
  STORE_SUBMIT_GUIDE.md  # Edge / Chrome 雙語上架照貼指南與 3 分鐘提審教學
  cat-companion-ext-v1.5.0.zip # 商店直接上傳用封裝包
  *.png                  # 4 張 1280×800 截圖、440×280 宣傳磚、300×300 Edge Logo、128×128 Icon
dist/
  extension/                 # 可直接載入 Chrome / Edge 的已建置擴充
  web/                       # 可直接部署 GitHub Pages 的靜態網頁試玩版（含 privacy.html 與 downloads/）
  cat-companion-ext-v1.5.0.zip # 商店／分享用標準封裝 ZIP
```

## 授權

本專案採用 [MIT License](LICENSE) 釋出。
