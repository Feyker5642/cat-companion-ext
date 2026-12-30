# 貓咪桌寵伴侶（cat-companion-ext v1.5.1）商店上架與提審指南

本指南整理 **Microsoft Edge Add-ons（免費 $0，支援不公開連結給家人一鍵安裝）** 與 **Chrome Web Store（支援 Unlisted 不公開連結）** 提審所需全部照貼欄位、隱私權核對答案與素材對照表，照貼即可 3 分鐘送審。

---

## 一、素材檔案對照表

| 商店欄位 | 本專案對應檔案 | 像素規格 | 備註 |
| --- | --- | --- | --- |
| 擴充套件封裝包（Package） | `store_assets/cat-companion-ext-v1.5.1.zip`（同 `dist/`） | ZIP（根目錄含 `manifest.json`） | Manifest V3，權限僅 `storage` |
| Edge Add-ons Logo | `store_assets/edge_logo_300x300.png` | `300 × 300` PNG | Edge 後台「商店標誌」必填 |
| Chrome Web Store 圖示 | `store_assets/chrome_icon_128x128.png` | `128 × 128` PNG | 與擴充內建圖示一致 |
| 小型宣傳磚（Small Promo Tile） | `store_assets/promo_small_440x280.png` | `440 × 280` PNG | Chrome 必填／Edge 選填宣傳磚 |
| 截圖 1（造型搭配分頁） | `store_assets/screenshot_1_style_1280x800.png` | `1280 × 800` PNG | 8 花色、6 眼型、5 毛長與 360° 舞台 |
| 截圖 2（2D 自由塗色工坊） | `store_assets/screenshot_2_paint_1280x800.png` | `1280 × 800` PNG | 四視圖 2D 畫布與調色盤即時同步 |
| 截圖 3（毛長質感四角度特寫） | `store_assets/screenshot_3_fur_and_eyes_1280x800.png` | `1280 × 800` PNG | 短毛／毛茸茸／蓬鬆長毛 4 角度對照 |
| 截圖 4（3D 凹陷重打光貓肉掌＋工具列彈窗） | `store_assets/screenshot_4_popup_and_web_1280x800.png` | `1280 × 800` PNG | 單顆肉球 3D 凹陷重打光＋活貓同步＋Popup |

---

## 二、固定網址與基本資訊（直接照貼）

- **分類（Category）**：`Fun` / `Entertainment`（娛樂）
- **隱私權政策網址（Privacy Policy URL）**：
  `https://feyker5642.github.io/cat-companion-ext/privacy.html`
- **官方首頁 / 線上試玩網址（Homepage URL）**：
  `https://feyker5642.github.io/cat-companion-ext/`
- **支援與原始碼網址（Support / Source URL）**：
  `https://github.com/Feyker5642/cat-companion-ext`

---

## 三、中英雙語商店文案（直接複製貼上）

### 1. 擴充名稱（Name）
- **繁體中文（`zh-TW`）**：
  `貓咪桌寵伴侶 — 曼赤肯與塗裝工坊`
- **English（`en`）**：
  `Cat Companion — Munchkin Pet & 2D Paint Studio`

### 2. 精簡描述（Short Description，嚴格 ≤ 132 字元）
- **繁體中文（72 字元）**：
  `18 骨短腿曼赤肯活貓桌寵！軟 Q 貓肉掌互動、貼玻璃擊掌、8 花色、6 眼型、真環繞圍巾與四視圖 2D 塗裝工坊；100% 離線零連網。`
- **English（129 characters）**：
  `Offline 2.5D Munchkin cat companion: squishy paw pad with live cat reaction, glass high-five, 8 coats & 2D-to-360 paint studio.`

### 3. 詳細說明（Detailed Description）

#### 繁體中文版
```text
讓一隻會散步、打哈欠、玩紙箱的短腿曼赤肯活貓陪你上網！

「貓咪桌寵伴侶」是一款 100% 離線運行、零外部依賴的 18 骨 2.5D 瀏覽器桌寵與塗裝工坊。預設主角是藍灰短腿曼赤肯「傑利」，你可以隨時替牠更換花色、眼型與毛長，或親手在四視圖 2D 塗裝工作室畫出專屬自己的貓咪。

【主要特色】
• 8 款真實斑紋花色：藍灰傑利、橘白虎斑、三花貓、賓士貓、美短銀虎斑、暹羅重點色、宇宙黑貓、奶油白貓。
• 體型與毛長自由配：一鍵切換「標準腿／短腿曼赤肯」，搭配 5 款毛長與質感（柔順短毛、毛茸茸、蓬鬆長毛、星塵亮粉、手作毛線）、6 款球面平衡眼型、3 款耳型與 5 款可愛配件。
• 左 2D 四視圖 ＋ 右 360° 塗裝工作室：支援正面／左面／右面／背面 2D 畫布繪製，毛絨筆、噴槍、色塊、虎斑紋、印章、油漆桶與對稱鏡像齊全，畫完即時 360° 旋轉預覽並套用到全部網頁。
• 軟 Q 貓肉掌互動與活貓同步反應：支援單顆肉球肌肉隔離與溫柔 3D 沉毛堆壓深、單顆專屬 Q 彈回彈、8 花色真實肉球色（含三花／賓士花豆）、長按中間大掌墊自然張指開花與超時微探可愛小指甲（可選靜音純 Web Audio 柔音），旁邊活貓即時同步看游標、瞇眼臉紅與呼嚕。
• 貼玻璃壓扁擊掌與極簡互動選單：雙擊活貓或右鍵點「擊掌」可觸發貼玻壓扁擊掌與淡霧掌印；右鍵點貓／Alt+右鍵喚出精簡伸爪選單，空白處預設保留原生工作右鍵。
• 工作與隱私友善：完全零連網請求、零追蹤器，僅申請最小化 storage 本機儲存權限；預設於 Google Meet、Microsoft Teams、Zoom、Webex 視訊會議自動隱身，任何頁面可按 Alt+Shift+C 一秒切換顯示。
```

#### English Version
```text
Bring a lively 18-bone 2.5D Munchkin cat right onto your browser pages—100% offline, zero tracking, and endlessly customizable!

Cat Companion features "Jerry," an adorable blue-gray short-legged Munchkin cat, paired with a built-in 2D-to-360 Paint Studio so you can dress up or hand-paint your own unique browser buddy.

Key Features:
• 8 Built-in Realistic Coats: Jerry Blue, Ginger Tabby, Calico, Tuxedo, Silver Tabby, Siamese, Cosmic Black, and Cream White.
• Munchkin & Fur Styles: Toggle between Standard and short-legged Munchkin proportions, 5 fur/material styles (Short Fur, Fluffy, Long Fur, Stardust, Hand-Knit), 6 angle-balanced eye styles, 3 ear shapes, and 5 accessories.
• 4-View 2D-to-360 Paint Studio: Paint directly on front, left, right, and back 2D views with plush brush, airbrush, solid, tabby stripes, stamps, fill bucket, symmetry mirror, and 30-step undo/redo—synced live to a 360° turntable preview.
• Squishy Cat Paw Pad & Live Cat Sync: Deformable multi-point spring toe beans with volume-conserving squish, kneading rebound, 8 authentic bean palettes (including calico/tuxedo mixed beans), Spready Toes bloom, hold-to-pop cute rounded claws, optional muted-by-default Web Audio purr, and real-time live cat expressions beside the stage.
• Glass High-Five & Minimal Context Menu: Double-click the cat or pick High-Five for a glass-squished paw slap with fading condensation print; right-click the cat (or Alt+Right-click, preserving native page right-click) for toys, coats, and studio.
• Privacy-First & Work-Friendly: Zero network requests, zero external CDNs, zero trackers, and minimal "storage" permission only. Automatically hides on Google Meet, Microsoft Teams, Zoom, and Webex, with an instant Alt+Shift+C hotkey anytime.
```

---

## 四、審查必填說明與隱私勾選答案（Chrome / Edge 通用）

### 1. 單一用途說明（Single Purpose Description）
- **English（建議直接貼英文供審核團隊快速過審）**：
  `Displays an interactive 2.5D animated cat companion overlay on web pages and provides an offline 2D-to-360 paint studio for users to customize the cat's appearance locally.`
- **繁中對照**：
  `在網頁邊緣顯示可互動的 2.5D 動畫貓咪桌寵，並提供離線四視圖 2D 塗裝工坊讓使用者於本機自訂貓咪外觀。`

### 2. 權限理由（Permission Justification）
- **`storage`**：
  `Used exclusively with chrome.storage.local to persist the user's cat appearance preferences (coat, body type, eye style, fur material, accessories), custom 2D paint slots, and meeting auto-hide domain list locally in the browser. No data is synced to or transmitted to any external server.`
- **Host / Content Script（`<all_urls>`）說明（若後台詢問為何 `content_scripts` 匹配 `<all_urls>`）**：
  `Required only so the user's cat companion overlay can appear consistently across any webpage the user visits. The content script runs inside an isolated Shadow DOM canvas, never reads or alters webpage content, makes zero network requests, and automatically hides on video-conferencing domains.`
- **Remote Code（是否使用遠端程式碼）**：選 **No, I am not using remote code**（所有 JS/CSS/PNG 皆已離線打包於 ZIP 內，符合嚴格 MV3 CSP `script-src 'self'`）。

### 3. 隱私權實務核對清單（Privacy Practices / Data Usage）
- **是否蒐集或使用任何使用者資料？** → **全部不勾選**（不蒐集個資、健康、金融、身分驗證、通訊、位置、瀏覽紀錄、使用者活動、網頁內容）。
- **三個合規認證勾選框（Certify data use disclosures）** → **全部打勾確認**（不出售資料、不作與單一用途無關之用途、不用於信用評估或放款）。

---

## 五、3 分鐘提審逐步操作表

### 方案 A：Microsoft Edge Add-ons（免費 $0，推薦傳不公開連結給家人 1 鍵安裝）

1. **登入開發者中心**：前往 [Microsoft Partner Center — Edge Add-ons](https://partner.microsoft.com/dashboard/microsoftedge/)，以個人 Microsoft 帳號免費註冊開發者（$0 免註冊費）。
2. **建立新擴充套件**：點 **Create new extension**，上傳 `store_assets/cat-companion-ext-v1.5.1.zip`（系統會自動讀取 `manifest.json` 的 `v1.5.1` 與權限 `storage`）。
3. **設定可見度（Availability）**：
   - 若只想傳給家人與朋友 1 鍵安裝：可見度選 **Hidden（隱藏／不公開連結）**，不會出現在公開搜尋，但拿到網址的人都能直接按「取得」1 鍵安裝並自動接收後續更新！
   - 若想公開上架給所有人：選 **Public**。
4. **填寫商店資料（Store listings）**：
   - 新增語言 `zh-TW`（繁體中文）與/或 `en`（English），照貼上方名稱、精簡描述、詳細說明。
   - 上傳 `store_assets/edge_logo_300x300.png`（`300×300`）為商店標誌、上傳 4 張 `store_assets/screenshot_*_1280x800.png`、選填上傳 `store_assets/promo_small_440x280.png`。
   - 類別選 `Entertainment`（娛樂），填入隱私權政策網址 `https://feyker5642.github.io/cat-companion-ext/privacy.html` 與首頁 `https://feyker5642.github.io/cat-companion-ext/`。
5. **填寫審查備註（Notes for certification）**：簡述「100% offline extension, zero network calls, press `Alt+Shift+C` to toggle visibility, open toolbar popup to test toys & paint studio」，按下 **Publish** 送審（通常 1～5 個工作天通過，審過即可複製不公開連結分享給家人）。

### 方案 B：Chrome Web Store（一次性開發者費 $5，支援 Unlisted 不公開連結）

1. **登入開發者後台**：前往 [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)（首次註冊需繳一次性的 US$5 開發者費用）。
2. **上傳封裝包**：點 **New Item**，上傳 `store_assets/cat-companion-ext-v1.5.1.zip`。
3. **Store Listing 分頁**：
   - 照貼繁中或英文詳細說明、分類選 **Entertainment / Fun**。
   - 上傳 `store_assets/chrome_icon_128x128.png`（`128×128`）、`store_assets/promo_small_440x280.png`（`440×280`）與 4 張 `store_assets/screenshot_*_1280x800.png`（`1280×800`）。
   - 填入 Homepage URL `https://feyker5642.github.io/cat-companion-ext/` 與 Support URL `https://github.com/Feyker5642/cat-companion-ext`。
4. **Privacy 分頁**：
   - 照貼上方 **Single Purpose Description** 與 **`storage` / `<all_urls>` 權限說明**。
   - Remote Code 選 **No**；Data Usage 全部不勾並勾選下方 3 個合規聲明；Privacy Policy URL 貼 `https://feyker5642.github.io/cat-companion-ext/privacy.html`。
5. **Distribution 分頁**：
   - 可見度（Visibility）選 **Unlisted（不公開，僅持有連結者可安裝）** 或 **Public**，點 **Submit for review** 送審即可。
