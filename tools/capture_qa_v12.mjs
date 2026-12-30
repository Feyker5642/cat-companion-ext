// 管什麼：v1.2.0 全矩陣視覺與互動實拍驗收腳本（全配件×4角度×純白/藍灰/黑貓、3耳型×側面3字毛線條、真實右鍵伸爪選單、擴充右鍵防劫持守衛＋Popup、8花色6眼型短腿回歸）。
// 誰呼叫：`node tools/capture_qa_v12.mjs`（可設環境變數 `QA_MIRROR_DIR` 同步鏡像至指定輸出目錄）。
// 關鍵數值：強制 0 console.error、0 pageerror、0 外部請求、0 水平溢出，並實測擴充空白處右鍵不劫持與點貓／Alt+右鍵開啟伸爪選單。

import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "qa_proof_v12");
const MIRROR_DIR = process.env.QA_MIRROR_DIR ? path.resolve(process.env.QA_MIRROR_DIR) : null;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

async function loadPlaywright() {
  const candidates = [];
  if (process.env.PLAYWRIGHT_MODULE) candidates.push(process.env.PLAYWRIGHT_MODULE);
  candidates.push("playwright", "playwright-core");

  for (const spec of candidates) {
    try {
      const mod = await import(spec.includes(path.sep) ? pathToFileURL(spec).href : spec);
      if (mod?.chromium || mod?.default?.chromium) return mod.default || mod;
    } catch {
      // 嘗試下一個來源
    }
  }

  const npxDirs = [
    path.join(os.homedir(), "AppData", "Local", "npm-cache", "_npx"),
    path.join(os.homedir(), ".npm", "_npx"),
  ];
  const found = [];
  for (const base of npxDirs) {
    if (!fs.existsSync(base)) continue;
    for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const pkg = path.join(base, entry.name, "node_modules", "playwright", "index.mjs");
      const pkgCjs = path.join(base, entry.name, "node_modules", "playwright", "index.js");
      const pkgJson = path.join(base, entry.name, "node_modules", "playwright", "package.json");
      if (fs.existsSync(pkgJson) && (fs.existsSync(pkg) || fs.existsSync(pkgCjs))) {
        try {
          const meta = JSON.parse(fs.readFileSync(pkgJson, "utf8"));
          found.push({ version: String(meta.version || "0.0.0"), entry: fs.existsSync(pkg) ? pkg : pkgCjs });
        } catch {
          // 忽略
        }
      }
    }
  }
  found.sort((a, b) => {
    const aAlpha = a.version.includes("alpha") ? 1 : 0;
    const bAlpha = b.version.includes("alpha") ? 1 : 0;
    if (aAlpha !== bAlpha) return aAlpha - bAlpha;
    return b.version.localeCompare(a.version);
  });

  for (const item of found) {
    try {
      const mod = await import(pathToFileURL(item.entry).href);
      const pw = mod.default || mod;
      if (pw?.chromium) {
        const execPath = pw.chromium.executablePath();
        if (execPath && fs.existsSync(execPath)) return pw;
      }
    } catch {
      // 繼續
    }
  }
  for (const item of found) {
    try {
      const mod = await import(pathToFileURL(item.entry).href);
      const pw = mod.default || mod;
      if (pw?.chromium) return pw;
    } catch {
      // 繼續
    }
  }
  throw new Error("找不到可用的 Playwright 模組。");
}

function findInstalledChromiumExecutable() {
  const roots = [
    path.join(os.homedir(), "AppData", "Local", "ms-playwright"),
    path.join(os.homedir(), ".cache", "ms-playwright"),
  ];
  const bins = [];
  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
      if (!entry.isDirectory() || !entry.name.startsWith("chromium-")) continue;
      const num = Number(entry.name.replace("chromium-", "")) || 0;
      const winBin = path.join(root, entry.name, "chrome-win64", "chrome.exe");
      const winBinAlt = path.join(root, entry.name, "chrome-win", "chrome.exe");
      const linuxBin = path.join(root, entry.name, "chrome-linux", "chrome");
      for (const candidate of [winBin, winBinAlt, linuxBin]) {
        if (fs.existsSync(candidate)) bins.push({ num, path: candidate });
      }
    }
  }
  bins.sort((a, b) => b.num - a.num);
  return bins[0]?.path || null;
}

const HARNESS_HTML = `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8" />
<title>Cat Companion v1.2 Full-Matrix QA Harness</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #F4F0E8;
    color: #1F1D24;
    font-family: "Segoe UI Variable Text", "Microsoft JhengHei UI", "PingFang TC", "Noto Sans TC", system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .board {
    padding: 24px 28px 28px;
    background: #F4F0E8;
    width: fit-content;
  }
  .board-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 14px;
    gap: 18px;
  }
  .board-title {
    font-size: 20px;
    font-weight: 700;
    letter-spacing: -0.015em;
    color: #1F1D24;
  }
  .board-sub {
    font-size: 12.5px;
    color: #6B6573;
  }
  .matrix-box {
    background: #FFFFFF;
    border-radius: 16px;
    border: 1px solid rgba(31, 29, 36, 0.08);
    padding: 16px 18px 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .matrix-box + .matrix-box {
    margin-top: 16px;
  }
  .sec-title {
    font-size: 14.5px;
    font-weight: 700;
    color: #1F1D24;
    margin-bottom: 2px;
  }
  .m-head-4,
  .m-row-4 {
    display: grid;
    grid-template-columns: 152px repeat(4, 232px);
    gap: 12px;
    align-items: center;
  }
  .m-head-5,
  .m-row-5 {
    display: grid;
    grid-template-columns: 152px repeat(5, 212px);
    gap: 12px;
    align-items: center;
  }
  .col-hdr {
    text-align: center;
    font-size: 12.5px;
    font-weight: 700;
    color: #494454;
  }
  .row-lbl {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-right: 6px;
  }
  .row-name {
    font-size: 15px;
    font-weight: 700;
    color: #1F1D24;
  }
  .row-note {
    font-size: 11px;
    color: #6B6573;
    line-height: 1.4;
  }
  .cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }
  .cell canvas {
    border-radius: 12px;
    background: radial-gradient(circle at 50% 58%, #FCFBF8 0%, #EFEAE0 100%);
    display: block;
  }
  .cell-cap {
    font-size: 11px;
    font-weight: 600;
    color: #5C5866;
  }
  .grid-4x2 {
    display: grid;
    grid-template-columns: repeat(4, 250px);
    gap: 12px;
  }
  .grid-6 {
    display: grid;
    grid-template-columns: repeat(6, 162px);
    gap: 12px;
  }
  .grid-2 {
    display: grid;
    grid-template-columns: repeat(2, 506px);
    gap: 16px;
  }
  .card {
    background: #FFFFFF;
    border-radius: 14px;
    border: 1px solid rgba(31, 29, 36, 0.08);
    padding: 10px 10px 12px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }
  .card canvas {
    border-radius: 10px;
    background: radial-gradient(circle at 50% 60%, #FCFBF8 0%, #EFEAE0 100%);
    display: block;
  }
  .card-name {
    font-size: 13px;
    font-weight: 700;
    color: #1F1D24;
  }
  .card-sub {
    font-size: 11px;
    color: #6B6573;
  }
  .proof-split {
    display: grid;
    grid-template-columns: 368px 860px;
    gap: 18px;
    align-items: start;
  }
  .proof-panel {
    background: #FFFFFF;
    border-radius: 16px;
    border: 1px solid rgba(31, 29, 36, 0.08);
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .proof-panel img {
    width: 100%;
    height: auto;
    border-radius: 10px;
    border: 1px solid rgba(31, 29, 36, 0.12);
    display: block;
  }
  .guard-log {
    font-family: "Cascadia Code", "Consolas", ui-monospace, monospace;
    font-size: 11.5px;
    line-height: 1.55;
    color: #2A2730;
    background: #F7F4EE;
    border-radius: 8px;
    padding: 10px 12px;
  }
  .ok-pill {
    display: inline-block;
    padding: 1px 6px;
    border-radius: 5px;
    background: #E6F4EA;
    color: #137333;
    font-weight: 700;
    margin-right: 6px;
  }
</style>
</head>
<body>
  <div id="root"></div>
  <script type="module">
    import { COAT_LIST, FACE_STYLE_LIST } from "/src/core/coats.js";
    import { MATERIAL_LIST } from "/src/core/materials.js";
    import { projectPose } from "/src/core/rig.js";
    import { drawCosmicCat } from "/src/core/renderer.js";

    const root = document.getElementById("root");

    function createHiDpiCanvas(w, h) {
      const c = document.createElement("canvas");
      const dpr = 2;
      c.width = w * dpr;
      c.height = h * dpr;
      c.style.width = w + "px";
      c.style.height = h + "px";
      const ctx = c.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { canvas: c, ctx, w, h };
    }

    // 01a / 01b: 5 配件 × 4 角度 = 20 格 200% 全矩陣接觸表（並附深色宇宙黑貓驗收列）
    window.renderAccessoriesMatrix = (coatId, coatTitle) => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML =
        '<div class="board-head">' +
        '<h1 class="board-title">v1.2.0 全配件 × 4 角度 200% 品質一致性接觸表（' + coatTitle + '）</h1>' +
        '<span class="board-sub">5 配件（none/bow/scarf/glasses/halo）× 4 角度（90°/45°/0°/-90°）· 一致深色描邊 · 0 白割痕 · 絕不遮鼻嘴</span>' +
        '</div>';

      const box = document.createElement("div");
      box.className = "matrix-box";

      const cols = [
        { title: "正面 90°", yaw: Math.PI * 0.5, cx: 0.5 },
        { title: "3/4 側 45°", yaw: Math.PI * 0.25, cx: 0.52 },
        { title: "正側面 0°", yaw: 0, cx: 0.54 },
        { title: "背面 -90°", yaw: -Math.PI * 0.5, cx: 0.5 },
      ];

      const accRows = [
        { id: "none", name: "無配件 (none)", note: "本體基準組：檢查描邊粗細、貼紙白邊與五官基準" },
        { id: "bow", name: "小領結 (bow)", note: "圓潤布料雙翼＋皺摺線＋一致深框，穩掛下巴下方" },
        { id: "scarf", name: "小圍巾 (scarf)", note: "微笑弧針織圍巾＋垂墜巾尾，鼻嘴下方留清楚呼吸空間" },
        { id: "glasses", name: "酷墨鏡 (glasses)", note: "波士頓圓框＋鼻橋＋反光＋側面鏡腳，背面自動隱藏" },
        { id: "halo", name: "土星環 (halo)", note: "雙層描邊光環＋軌道星，搭配 tall 耳／長毛絕不打架" },
      ];

      const head = document.createElement("div");
      head.className = "m-head-4";
      head.appendChild(document.createElement("div"));
      for (const c of cols) {
        const h = document.createElement("div");
        h.className = "col-hdr";
        h.textContent = c.title;
        head.appendChild(h);
      }
      box.appendChild(head);

      for (const r of accRows) {
        const row = document.createElement("div");
        row.className = "m-row-4";
        const lbl = document.createElement("div");
        lbl.className = "row-lbl";
        lbl.innerHTML = '<span class="row-name">' + r.name + '</span><span class="row-note">' + r.note + '</span>';
        row.appendChild(lbl);

        for (const c of cols) {
          const cell = document.createElement("div");
          cell.className = "cell";
          const { canvas, ctx, w, h } = createHiDpiCanvas(232, 224);
          const proj = projectPose("idle", 0.18, c.yaw, w * c.cx, h * 0.82, 2.24, 1, 1, 0, "munchkin");
          drawCosmicCat(ctx, proj, {
            appearance: {
              coat: coatId,
              bodyType: "munchkin",
              material: "short_fur",
              materialStrength: 0.55,
              earStyle: "classic",
              faceStyle: "star",
              accessory: r.id,
              paintEnabled: false,
            },
            time: 0.8,
          });
          cell.appendChild(canvas);
          row.appendChild(cell);
        }
        box.appendChild(row);
      }
      board.appendChild(box);

      // 額外一排高風險壓力組合檢核：黑貓墨鏡／長耳+長毛+光環／純白毛茸茸+圍巾／藍灰長毛+領結
      const stressBox = document.createElement("div");
      stressBox.className = "matrix-box";
      stressBox.innerHTML = '<div class="sec-title">高風險極端組合壓力複檢（深色毛／長耳＋長毛＋光環／毛茸茸疊配件）</div>';
      const sRow = document.createElement("div");
      sRow.className = "m-row-4";
      const sLbl = document.createElement("div");
      sLbl.className = "row-lbl";
      sLbl.innerHTML = '<span class="row-name">極端組合</span><span class="row-note">確保黑貓金邊框、長耳長毛不撞光環、長毛圍脖不與圍巾領結破圖</span>';
      sRow.appendChild(sLbl);

      const stressCases = [
        { label: "宇宙黑貓 · 墨鏡 45°", coat: "cosmic_black", mat: "short_fur", ear: "classic", acc: "glasses", yaw: Math.PI * 0.25 },
        { label: "長耳＋長毛＋土星環 正面", coat: coatId, mat: "long_fur", ear: "tall", acc: "halo", yaw: Math.PI * 0.5 },
        { label: "毛茸茸＋小圍巾 45°", coat: coatId, mat: "fluffy", ear: "plump", acc: "scarf", yaw: Math.PI * 0.25 },
        { label: "蓬鬆長毛＋小領結 正面", coat: coatId, mat: "long_fur", ear: "classic", acc: "bow", yaw: Math.PI * 0.5 },
      ];
      for (const sc of stressCases) {
        const cell = document.createElement("div");
        cell.className = "cell";
        const { canvas, ctx, w, h } = createHiDpiCanvas(232, 224);
        const proj = projectPose("idle", 0.18, sc.yaw, w * 0.51, h * 0.84, 2.08, 1, 1, 0, "munchkin");
        drawCosmicCat(ctx, proj, {
          appearance: {
            coat: sc.coat,
            bodyType: "munchkin",
            material: sc.mat,
            materialStrength: 0.78,
            earStyle: sc.ear,
            faceStyle: "star",
            accessory: sc.acc,
            paintEnabled: false,
          },
          time: 0.8,
        });
        cell.appendChild(canvas);
        const cap = document.createElement("span");
        cap.className = "cell-cap";
        cap.textContent = sc.label;
        cell.appendChild(cap);
        sRow.appendChild(cell);
      }
      stressBox.appendChild(sRow);
      board.appendChild(stressBox);
      root.appendChild(board);
    };

    // 02: 3 款耳型 × 3 角度 ＋ 毛茸茸／長毛 200% 側面 3 字毛絨線條特寫（含右向 0° 與左向 180° 鏡像對稱檢核）
    window.renderEarsAndThreeFurMatrix = () => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML =
        '<div class="board-head">' +
        '<h1 class="board-title">v1.2.0 3 款耳型全檢 ＋ 毛茸茸／長毛側面「3 字毛絨線條」200% 四角度大特寫</h1>' +
        '<span class="board-sub">檢查 classic/plump/tall 三耳型無破圖，並於 200% 放大鏡檢視側面與 3/4 側臉頰 3 字手繪毛絨線條比例</span>' +
        '</div>';

      // 上區：3 耳型 × 4 測試（正 / 45° / 正側 / tall+long_fur+halo）
      const earBox = document.createElement("div");
      earBox.className = "matrix-box";
      earBox.innerHTML = '<div class="sec-title">① 3 款耳型（classic / plump / tall）× 3 角度 ＋ 長毛耳尖聰明毛無破圖複檢</div>';
      const eHead = document.createElement("div");
      eHead.className = "m-head-4";
      eHead.appendChild(document.createElement("div"));
      for (const t of ["正面 90°（短毛）", "3/4 側 45°（短毛）", "正側面 0°（短毛）", "3/4 側 45°（蓬鬆長毛＋土星環）"]) {
        const h = document.createElement("div");
        h.className = "col-hdr";
        h.textContent = t;
        eHead.appendChild(h);
      }
      earBox.appendChild(eHead);

      const earDefs = [
        { id: "classic", name: "經典耳 (classic)", note: "標準貓耳長寬比例" },
        { id: "plump", name: "圓潤耳 (plump)", note: "軟萌短圓小耳朵" },
        { id: "tall", name: "尖長耳 (tall)", note: "高挑豎耳＋檢查與光環安全間距" },
      ];
      for (const ed of earDefs) {
        const row = document.createElement("div");
        row.className = "m-row-4";
        const lbl = document.createElement("div");
        lbl.className = "row-lbl";
        lbl.innerHTML = '<span class="row-name">' + ed.name + '</span><span class="row-note">' + ed.note + '</span>';
        row.appendChild(lbl);

        const tests = [
          { yaw: Math.PI * 0.5, mat: "short_fur", acc: "none", sc: 2.15 },
          { yaw: Math.PI * 0.25, mat: "short_fur", acc: "none", sc: 2.15 },
          { yaw: 0, mat: "short_fur", acc: "none", sc: 2.15 },
          { yaw: Math.PI * 0.25, mat: "long_fur", acc: "halo", sc: 1.98 },
        ];
        for (const tt of tests) {
          const cell = document.createElement("div");
          cell.className = "cell";
          const { canvas, ctx, w, h } = createHiDpiCanvas(232, 204);
          const proj = projectPose("idle", 0.18, tt.yaw, w * 0.52, h * 0.85, tt.sc, 1, 1, 0, "munchkin");
          drawCosmicCat(ctx, proj, {
            appearance: {
              coat: "jerry_blue",
              bodyType: "munchkin",
              material: tt.mat,
              materialStrength: 0.78,
              earStyle: ed.id,
              faceStyle: "star",
              accessory: tt.acc,
              paintEnabled: false,
            },
            time: 0.9,
          });
          cell.appendChild(canvas);
          row.appendChild(cell);
        }
        earBox.appendChild(row);
      }
      board.appendChild(earBox);

      // 下區：毛茸茸 / 蓬鬆長毛（藍灰＋純白）5 角度 200% 側面 3 字毛線條特寫
      const furBox = document.createElement("div");
      furBox.className = "matrix-box";
      furBox.innerHTML = '<div class="sec-title">② 毛茸茸／長毛 200% 側面「3 字毛絨線條」全角度驗收（正面 90°｜3/4 側 45°｜朝右正側 0°｜朝左正側 180°｜背面 -90°）</div>';

      const fCols = [
        { title: "正面 90°（外緣 3 字）", yaw: Math.PI * 0.5, cx: 0.5 },
        { title: "3/4 側 45°", yaw: Math.PI * 0.25, cx: 0.52 },
        { title: "正側面 0°（朝右）", yaw: 0, cx: 0.54 },
        { title: "正側面 180°（朝左）", yaw: Math.PI, cx: 0.46 },
        { title: "背面 -90°（無臉線）", yaw: -Math.PI * 0.5, cx: 0.5 },
      ];
      const fHead = document.createElement("div");
      fHead.className = "m-head-5";
      fHead.appendChild(document.createElement("div"));
      for (const c of fCols) {
        const h = document.createElement("div");
        h.className = "col-hdr";
        h.textContent = c.title;
        fHead.appendChild(h);
      }
      furBox.appendChild(fHead);

      const furRows = [
        { id: "fluffy", coat: "jerry_blue", name: "毛茸茸 · 藍灰", note: "側面耳下比例協調 3 字毛絨線條，遠離嘴吻與眼眶" },
        { id: "fluffy", coat: "cream_white", name: "毛茸茸 · 純白", note: "純白毛色下 3 字線條柔和克制不顯髒" },
        { id: "long_fur", coat: "jerry_blue", name: "蓬鬆長毛 · 藍灰", note: "略修長垂墜 3 字線條呼應布偶長頰毛" },
      ];

      for (const fr of furRows) {
        const mat = MATERIAL_LIST.find((m) => m.id === fr.id);
        const row = document.createElement("div");
        row.className = "m-row-5";
        const lbl = document.createElement("div");
        lbl.className = "row-lbl";
        lbl.innerHTML = '<span class="row-name">' + fr.name + '</span><span class="row-note">' + fr.note + '</span>';
        row.appendChild(lbl);

        for (const c of fCols) {
          const cell = document.createElement("div");
          cell.className = "cell";
          const { canvas, ctx, w, h } = createHiDpiCanvas(212, 212);
          const proj = projectPose("idle", 0.2, c.yaw, w * c.cx, h * 0.82, 2.24, 1, 1, 0, "munchkin");
          drawCosmicCat(ctx, proj, {
            appearance: {
              coat: fr.coat,
              bodyType: "munchkin",
              material: fr.id,
              materialStrength: mat.defaultStrength,
              earStyle: "classic",
              faceStyle: "star",
              accessory: "none",
              paintEnabled: false,
            },
            time: 1.2,
          });
          cell.appendChild(canvas);
          row.appendChild(cell);
        }
        furBox.appendChild(row);
      }
      board.appendChild(furBox);
      root.appendChild(board);
    };

    // 供 store_assets 升級使用之 3 排毛長 4 角度白卡特寫
    window.renderStoreFurCloseup = () => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML =
        '<div class="board-head">' +
        '<h1 class="board-title">v1.2.0 三款毛長 200% 四角度特寫（含側面 3 字手繪毛絨線條）</h1>' +
        '<span class="board-sub">柔順短毛 ／ 毛茸茸 ／ 蓬鬆長毛 × 正面／3/4 側／正側面／背面</span>' +
        '</div>';
      const box = document.createElement("div");
      box.className = "matrix-box";
      const cols = [
        { title: "正面 90°", yaw: Math.PI * 0.5, cx: 0.5 },
        { title: "3/4 側 45°", yaw: Math.PI * 0.25, cx: 0.52 },
        { title: "正側面 0°", yaw: 0, cx: 0.54 },
        { title: "背面 -90°", yaw: -Math.PI * 0.5, cx: 0.5 },
      ];
      const rows = [
        { id: "short_fur", label: "柔順短毛", note: "基準對照組：俐落圓潤光滑外輪廓" },
        { id: "fluffy", label: "毛茸茸", note: "順毛尖瓣腮毛＋側面 3 字毛線條＋毛球羽尾" },
        { id: "long_fur", label: "蓬鬆長毛", note: "布偶垂墜圍脖＋耳尖聰明毛＋1.58× 羽毛大掃把尾" },
      ];
      const head = document.createElement("div");
      head.className = "m-head-4";
      head.appendChild(document.createElement("div"));
      for (const c of cols) {
        const h = document.createElement("div");
        h.className = "col-hdr";
        h.textContent = c.title;
        head.appendChild(h);
      }
      box.appendChild(head);
      for (const r of rows) {
        const mat = MATERIAL_LIST.find((m) => m.id === r.id);
        const row = document.createElement("div");
        row.className = "m-row-4";
        const lbl = document.createElement("div");
        lbl.className = "row-lbl";
        lbl.innerHTML = '<span class="row-name">' + r.label + '</span><span class="row-note">' + mat.id + ' · ' + Math.round(mat.defaultStrength * 100) + '%<br>' + r.note + '</span>';
        row.appendChild(lbl);
        for (const c of cols) {
          const cell = document.createElement("div");
          cell.className = "cell";
          const { canvas, ctx, w, h } = createHiDpiCanvas(232, 232);
          const proj = projectPose("idle", 0.2, c.yaw, w * c.cx, h * 0.81, 2.3, 1, 1, 0, "munchkin");
          drawCosmicCat(ctx, proj, {
            appearance: {
              coat: "jerry_blue",
              bodyType: "munchkin",
              material: r.id,
              materialStrength: mat.defaultStrength,
              earStyle: "classic",
              faceStyle: "star",
              accessory: "none",
              paintEnabled: false,
            },
            time: 1.4,
          });
          cell.appendChild(canvas);
          row.appendChild(cell);
        }
        box.appendChild(row);
      }
      board.appendChild(box);
      root.appendChild(board);
    };

    // 04 合成圖：左 Popup 336px ＋ 右擴充注入實測右鍵防劫持守衛與 Alt+右鍵選單開啟實拍
    window.renderPopupAndGuardBoard = (payload) => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML =
        '<div class="board-head">' +
        '<h1 class="board-title">v1.2.0 擴充 Popup 右鍵切換 ＋ 空白處不劫持／點貓與 Alt+右鍵實測證據</h1>' +
        '<span class="board-sub">Chrome / Edge 擴充預設保護上班族原生工作右鍵，Popup 可一鍵切換全網頁右鍵模式</span>' +
        '</div>';

      const split = document.createElement("div");
      split.className = "proof-split";

      const pLeft = document.createElement("div");
      pLeft.className = "proof-panel";
      pLeft.innerHTML = '<div class="sec-title">① 擴充 Popup 336px（含右鍵模式切換）</div>';
      const imgPop = document.createElement("img");
      imgPop.src = payload.popupDataUrl;
      pLeft.appendChild(imgPop);

      const pRight = document.createElement("div");
      pRight.className = "proof-panel";
      pRight.innerHTML = '<div class="sec-title">② 真實 content.js 注入網頁實測：空白處原生放行 ＋ Alt+右鍵喚出貓咪伸爪選單</div>';
      const imgExt = document.createElement("img");
      imgExt.src = payload.extGuardDataUrl;
      const logDiv = document.createElement("div");
      logDiv.className = "guard-log";
      logDiv.innerHTML =
        '<div><span class="ok-pill">PASS</span>空白處右鍵（預設 cat_or_alt）：defaultPrevented = ' + payload.checks.blankPrevented + '，選單開啟 = ' + payload.checks.blankMenuOpen + '（100% 保留原生工作右鍵）</div>' +
        '<div><span class="ok-pill">PASS</span>右鍵點擊貓咪：defaultPrevented = ' + payload.checks.catPrevented + '，選單開啟 = ' + payload.checks.catMenuOpen + '</div>' +
        '<div><span class="ok-pill">PASS</span>空白處 Alt+右鍵：defaultPrevented = ' + payload.checks.altPrevented + '，選單開啟 = ' + payload.checks.altMenuOpen + '，貓咪伸爪互動正常</div>' +
        '<div><span class="ok-pill">PASS</span>Google Meet 會議自動隱身：nonZeroPixels = ' + payload.checks.meetPixels + '（0 像素干擾）</div>';
      pRight.append(imgExt, logDiv);

      split.append(pLeft, pRight);
      board.appendChild(split);
      root.appendChild(board);
    };

    // 05: 回歸圖（8 花色 ＋ 6 眼型 ＋ 標準腿 vs 曼赤肯短腿）
    window.renderRegressionBoard = () => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML =
        '<div class="board-head">' +
        '<h1 class="board-title">v1.2.0 8 款花色 ＋ 6 款眼型 ＋ 曼赤肯短腿零退化回歸總檢表</h1>' +
        '<span class="board-sub">確認所有既有核心花色、球面平衡眼型與 0.52× 短腿貼地比例維持 100% 一致</span>' +
        '</div>';

      // 8 花色
      const coatBox = document.createElement("div");
      coatBox.className = "matrix-box";
      coatBox.innerHTML = '<div class="sec-title">① 8 款真實斑紋花色（3/4 側面 45° · 曼赤肯短腿）</div>';
      const cGrid = document.createElement("div");
      cGrid.className = "grid-4x2";
      for (const coat of COAT_LIST) {
        const card = document.createElement("div");
        card.className = "card";
        const { canvas, ctx, w, h } = createHiDpiCanvas(226, 178);
        const proj = projectPose("idle", 0.18, Math.PI * 0.3, w * 0.5, h * 0.82, 1.72, 1, 1, 0, "munchkin");
        drawCosmicCat(ctx, proj, {
          appearance: { coat: coat.id, bodyType: "munchkin", material: "short_fur", materialStrength: 0.55, earStyle: "classic", faceStyle: "star", accessory: "none", paintEnabled: false },
          time: 1.0,
        });
        card.appendChild(canvas);
        const nm = document.createElement("span");
        nm.className = "card-name";
        nm.textContent = coat.name + " (" + coat.id + ")";
        card.appendChild(nm);
        cGrid.appendChild(card);
      }
      coatBox.appendChild(cGrid);
      board.appendChild(coatBox);

      // 6 眼型
      const eyeBox = document.createElement("div");
      eyeBox.className = "matrix-box";
      eyeBox.innerHTML = '<div class="sec-title">② 6 款球面平衡眼型（3/4 側面 45°）</div>';
      const eGrid = document.createElement("div");
      eGrid.className = "grid-6";
      for (const f of FACE_STYLE_LIST) {
        const card = document.createElement("div");
        card.className = "card";
        const { canvas, ctx, w, h } = createHiDpiCanvas(142, 132);
        const proj = projectPose("idle", 0.18, Math.PI * 0.28, w * 0.5, h * 0.84, 1.44, 1, 1, 0, "munchkin");
        drawCosmicCat(ctx, proj, {
          appearance: { coat: "jerry_blue", bodyType: "munchkin", material: "short_fur", materialStrength: 0.5, earStyle: "classic", faceStyle: f.id, accessory: "none", paintEnabled: false },
          time: 0.9,
        });
        card.appendChild(canvas);
        const nm = document.createElement("span");
        nm.className = "card-name";
        nm.textContent = f.name;
        card.appendChild(nm);
        eGrid.appendChild(card);
      }
      eyeBox.appendChild(eGrid);
      board.appendChild(eyeBox);

      // 標準腿 vs 曼赤肯短腿對比
      const bodyBox = document.createElement("div");
      bodyBox.className = "matrix-box";
      bodyBox.innerHTML = '<div class="sec-title">③ 標準腿 vs 曼赤肯短腿（正側面 0° · 檢視 0.52× 腿長與四爪貼地線）</div>';
      const bGrid = document.createElement("div");
      bGrid.className = "grid-2";
      for (const bt of [{ id: "standard", label: "標準腿 (standard)" }, { id: "munchkin", label: "短腿曼赤肯 (munchkin · 0.52×)" }]) {
        const card = document.createElement("div");
        card.className = "card";
        const { canvas, ctx, w, h } = createHiDpiCanvas(476, 168);
        // 畫出參考地線
        ctx.strokeStyle = "rgba(31, 29, 36, 0.14)";
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(24, h * 0.83);
        ctx.lineTo(w - 24, h * 0.83);
        ctx.stroke();
        ctx.setLineDash([]);
        for (const [idx, clip] of [["walk", 0.25], ["idle", 0.18]].entries()) {
          const proj = projectPose(clip[0], clip[1], 0, w * (idx === 0 ? 0.3 : 0.72), h * 0.83, 1.56, 1, 1, 0, bt.id);
          drawCosmicCat(ctx, proj, {
            appearance: { coat: "jerry_blue", bodyType: bt.id, material: "short_fur", materialStrength: 0.55, earStyle: "classic", faceStyle: "star", accessory: "none", paintEnabled: false },
            time: 1.0,
          });
        }
        card.appendChild(canvas);
        const nm = document.createElement("span");
        nm.className = "card-name";
        nm.textContent = bt.label + "（左：漫步 / 右：端坐）";
        card.appendChild(nm);
        bGrid.appendChild(card);
      }
      bodyBox.appendChild(bGrid);
      board.appendChild(bodyBox);
      root.appendChild(board);
    };
  </script>
</body>
</html>`;

function startLocalServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || "/").split("?")[0];
      if (urlPath === "/__qa__/harness.html") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
        res.end(HARNESS_HTML);
        return;
      }

      const rel = urlPath === "/" ? "/dist/web/index.html" : urlPath;
      const safeAbs = path.resolve(ROOT, "." + rel);
      if (!safeAbs.startsWith(ROOT) || !fs.existsSync(safeAbs) || fs.statSync(safeAbs).isDirectory()) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not found: " + rel);
        return;
      }

      const ext = path.extname(safeAbs).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
        "Cache-Control": "no-store",
      });
      fs.createReadStream(safeAbs).pipe(res);
    });

    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function attachStrictMonitors(page, label, metrics) {
  page.on("console", (msg) => {
    if (msg.type() === "error") metrics.consoleErrors.push(`[${label}] console.error: ${msg.text()}`);
  });
  page.on("pageerror", (err) => {
    metrics.pageErrors.push(`[${label}] pageerror: ${err.message || String(err)}`);
  });
  page.on("request", (req) => {
    const url = req.url();
    const safe =
      url.startsWith("http://127.0.0.1:") ||
      url.startsWith("http://localhost:") ||
      url.startsWith("data:") ||
      url.startsWith("blob:") ||
      url.startsWith("about:");
    if (!safe && !metrics.allowMockedExternalUrls.has(url)) {
      metrics.externalRequests.push(`[${label}] external request: ${url}`);
    }
  });
}

async function saveShot(target, filename, options = {}) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outPath = path.join(OUT_DIR, filename);
  await target.screenshot({ path: outPath, ...options });
  if (MIRROR_DIR) {
    fs.mkdirSync(MIRROR_DIR, { recursive: true });
    fs.copyFileSync(outPath, path.join(MIRROR_DIR, filename));
  }
  return outPath;
}

async function checkHorizontalOverflow(page, label, metrics) {
  const info = await page.evaluate(() => {
    const de = document.documentElement;
    const body = document.body;
    const overflow = Math.max(de.scrollWidth - de.clientWidth, body.scrollWidth - body.clientWidth);
    return {
      clientWidth: de.clientWidth,
      scrollWidth: Math.max(de.scrollWidth, body.scrollWidth),
      scrollHeight: Math.max(de.scrollHeight, body.scrollHeight),
      overflow,
    };
  });
  if (info.overflow > 1) {
    metrics.overflows.push(`[${label}] horizontal overflow ${info.overflow}px`);
  }
  return info;
}

async function run() {
  const pw = await loadPlaywright();
  const { server, baseUrl } = await startLocalServer();
  const execPath = findInstalledChromiumExecutable();

  let browser;
  try {
    const launchOpts = { headless: true };
    try {
      browser = await pw.chromium.launch(launchOpts);
    } catch {
      if (!execPath) throw new Error("找不到可用的 Chromium 執行檔");
      browser = await pw.chromium.launch({ ...launchOpts, executablePath: execPath });
    }

    const metrics = {
      consoleErrors: [],
      pageErrors: [],
      externalRequests: [],
      overflows: [],
      allowMockedExternalUrls: new Set(),
      checks: {},
    };

    const onlyMatrix = process.env.QA_ONLY_MATRIX === "1";

    // === 01a / 01b / 02 / 05 (+ store 用 4 角度毛長卡): Harness 高清矩陣接觸表 ===
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 1800 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "harness-v12", metrics);
      await page.goto(`${baseUrl}/__qa__/harness.html`, { waitUntil: "networkidle" });

      await page.evaluate(() => window.renderAccessoriesMatrix("cream_white", "奶油白貓 cream_white"));
      await page.waitForTimeout(160);
      await saveShot(page.locator("#root .board"), "01a_v12_accessories_white.png");
      console.log("Captured 01a_v12_accessories_white.png");

      await page.evaluate(() => window.renderAccessoriesMatrix("jerry_blue", "藍灰傑利 jerry_blue"));
      await page.waitForTimeout(160);
      await saveShot(page.locator("#root .board"), "01b_v12_accessories_bluegray.png");
      console.log("Captured 01b_v12_accessories_bluegray.png");

      await page.evaluate(() => window.renderEarsAndThreeFurMatrix());
      await page.waitForTimeout(180);
      await saveShot(page.locator("#root .board"), "02_v12_ears_and_3fur_matrix.png");
      console.log("Captured 02_v12_ears_and_3fur_matrix.png");

      if (!onlyMatrix) {
        await page.evaluate(() => window.renderRegressionBoard());
        await page.waitForTimeout(160);
        await saveShot(page.locator("#root .board"), "05_v12_regression_coats_eyes.png");
        console.log("Captured 05_v12_regression_coats_eyes.png");

        await page.evaluate(() => window.renderStoreFurCloseup());
        await page.waitForTimeout(140);
        await saveShot(page.locator("#root .board"), "08_v12_fur_4angles_store.png");
        console.log("Captured 08_v12_fur_4angles_store.png");
      }
      await ctx.close();
    }

    if (onlyMatrix) {
      console.log("QA_ONLY_MATRIX=1 finished 01a / 01b / 02.");
      return;
    }

    // === 03: 真實網頁試玩版右鍵伸爪互動選單（含選字複製＋滑鼠 hover 觸發伸爪拍與氣泡實拍） ===
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "web-v12-rightclick", metrics);
      await page.goto(`${baseUrl}/dist/web/index.html`, { waitUntil: "networkidle" });
      await page.waitForTimeout(450);
      await checkHorizontalOverflow(page, "web-v12-1280", metrics);

      // 選取頁面說明文字並在反白文字上直接按右鍵，真實模擬使用者選字複製情境（確保「複製選取文字」動態出現）
      const selBox = await page.evaluate(() => {
        const el = document.querySelector(".web-lead") || document.querySelector(".web-title");
        if (!el) return null;
        const range = document.createRange();
        range.selectNodeContents(el);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        const r = range.getBoundingClientRect();
        return { x: r.left + Math.min(260, r.width * 0.65), y: r.top + r.height * 0.5 };
      });

      // 在反白選取文字處觸發真實右鍵喚出選單，等待貓咪飛奔到選單側邊站定位
      await page.mouse.click(selBox ? selBox.x : 420, selBox ? selBox.y : 160, { button: "right" });
      await page.waitForTimeout(1600);

      // 確認 Shadow DOM 選單存在且含「複製選取文字」與全部互動選項
      const menuInfo = await page.evaluate(() => {
        const host = document.querySelector('[data-cat-companion-menu-host="1"]');
        const root = host?.shadowRoot;
        const menu = root?.querySelector(".cat-ctx");
        const items = Array.from(root?.querySelectorAll(".cat-ctx-item") || []).map((b) => ({
          action: b.dataset.action,
          label: b.textContent?.trim(),
          rect: b.getBoundingClientRect().toJSON(),
        }));
        return { hasMenu: Boolean(menu), count: items.length, items };
      });
      if (!menuInfo.hasMenu || menuInfo.count < 9) {
        throw new Error(`網頁右鍵選單未正確開啟：${JSON.stringify(menuInfo)}`);
      }
      metrics.checks.webMenuItems = menuInfo.count;

      // 滑鼠真實 hover 到「丟小紙箱」列，觸發貓咪對準該列伸爪拍＋星光粒子＋氣泡
      const boxItem = menuInfo.items.find((it) => it.action === "box");
      if (!boxItem) throw new Error("選單缺少丟小紙箱項目");
      await page.mouse.move(boxItem.rect.left + boxItem.rect.width * 0.5, boxItem.rect.top + boxItem.rect.height * 0.5);
      await page.waitForTimeout(600);

      // 再次 hover「翻肚撒嬌」捕捉剛伸爪拍＋星光＋氣泡的完美瞬間
      const rollItem = menuInfo.items.find((it) => it.action === "roll");
      await page.mouse.move(rollItem.rect.left + rollItem.rect.width * 0.5, rollItem.rect.top + rollItem.rect.height * 0.5);
      await page.waitForTimeout(260);

      await saveShot(page, "03_v12_rightclick_paw_menu.png", { fullPage: false });
      console.log("Captured 03_v12_rightclick_paw_menu.png (items=" + menuInfo.count + ")");

      // 也存一份供 store_assets 用的乾淨 1280×800 截圖
      await saveShot(page, "07b_v12_web_for_store.png", { fullPage: false });

      // 驗證 Esc 關閉選單
      await page.keyboard.press("Escape");
      await page.waitForTimeout(120);
      const afterEsc = await page.evaluate(() => Boolean(document.querySelector('[data-cat-companion-menu-host="1"]')?.shadowRoot?.querySelector(".cat-ctx")));
      if (afterEsc) throw new Error("按 Esc 後右鍵選單未關閉");

      // 驗證 Shift+右鍵保留原生（不開啟自訂選單）
      await page.keyboard.down("Shift");
      await page.mouse.click(780, 220, { button: "right" });
      await page.keyboard.up("Shift");
      await page.waitForTimeout(120);
      const afterShift = await page.evaluate(() => Boolean(document.querySelector('[data-cat-companion-menu-host="1"]')?.shadowRoot?.querySelector(".cat-ctx")));
      if (afterShift) throw new Error("Shift+右鍵應保留原生選單，不應開啟貓咪選單");

      await ctx.close();
    }

    // === 04: 擴充 Popup 336px（含右鍵模式切換）＋ 真實 content.js 防劫持守衛與點貓／Alt+右鍵開啟實測 ===
    {
      // 4a. 拍攝 Popup 336px
      const popCtx = await browser.newContext({ viewport: { width: 336, height: 700 }, deviceScaleFactor: 2 });
      const popPage = await popCtx.newPage();
      attachStrictMonitors(popPage, "popup-v12-336", metrics);
      await popPage.goto(`${baseUrl}/dist/extension/popup.html`, { waitUntil: "networkidle" });
      await popPage.waitForTimeout(320);
      await checkHorizontalOverflow(popPage, "popup-v12-336", metrics);

      // 驗證預設選中 cat_or_alt
      const defaultCtxActive = await popPage.locator('[data-ctx-mode="cat_or_alt"]').evaluate((el) => el.classList.contains("is-active"));
      if (!defaultCtxActive) throw new Error("Popup 預設應選中點貓 / Alt+右鍵模式");

      const popupShotBuf = await popPage.locator("main.pop-root").screenshot();
      const popupDataUrl = "data:image/png;base64," + popupShotBuf.toString("base64");
      await saveShot(popPage.locator("main.pop-root"), "07a_v12_popup_for_store.png");
      await popCtx.close();

      // 4b. 注入 dist/extension/content.js 到模擬真實工作網頁，實測空白處右鍵不劫持、點貓與 Alt+右鍵開啟
      const contentJsCode = fs.readFileSync(path.join(ROOT, "dist", "extension", "content.js"), "utf8");
      const extCtx = await browser.newContext({ viewport: { width: 1120, height: 680 }, deviceScaleFactor: 2 });
      const workUrl = "https://example.com/work-doc";
      metrics.allowMockedExternalUrls.add(workUrl);
      const extPage = await extCtx.newPage();
      attachStrictMonitors(extPage, "ext-content-guard", metrics);
      await extPage.route("**/*", async (route) => {
        if (route.request().url() === workUrl) {
          await route.fulfill({
            status: 200,
            contentType: "text/html; charset=utf-8",
            body: `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>工作文件頁</title>
              <style>body{margin:0;padding:38px 44px;background:#FBF9F5;color:#1F1D24;font-family:"Microsoft JhengHei UI",system-ui,sans-serif;}
              .doc{max-width:680px;background:#fff;border:1px solid #E6E0D6;border-radius:14px;padding:28px 32px;box-shadow:0 2px 10px rgba(0,0,0,.04);}
              h1{font-size:22px;margin:0 0 12px;} p{font-size:14.5px;line-height:1.75;color:#4B4756;margin:0 0 12px;}
              .badge{display:inline-block;background:#EAF0FD;color:#2B5CE6;font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;margin-bottom:14px;}</style></head>
              <body><article class="doc"><span class="badge">Chrome / Edge 擴充實際注入測試頁</span>
              <h1>一般工作網頁 · 右鍵保護守衛驗證</h1>
              <p>在擴充預設模式（點貓 / Alt+右鍵）下，於此處任意文章或空白處點擊右鍵，瀏覽器原生複製／貼上／檢查選單 100% 不會被劫持。</p>
              <p>當你對著右下角活貓、紙箱、毛線球按右鍵，或是按下 Alt+右鍵時，藍灰傑利才會立刻衝過來在選單旁伸爪互動！</p></article></body></html>`,
          });
        } else {
          await route.abort();
        }
      });
      await extPage.goto(workUrl, { waitUntil: "domcontentloaded" });
      await extPage.addScriptTag({ content: contentJsCode });
      await extPage.waitForTimeout(450);

      const guardResults = await extPage.evaluate(() => {
        const dispatchCtx = (x, y, opts = {}) => {
          const ev = new MouseEvent("contextmenu", {
            bubbles: true,
            cancelable: true,
            clientX: x,
            clientY: y,
            altKey: Boolean(opts.altKey),
            shiftKey: Boolean(opts.shiftKey),
          });
          document.body.dispatchEvent(ev);
          const open = Boolean(document.querySelector('[data-cat-companion-menu-host="1"]')?.shadowRoot?.querySelector(".cat-ctx"));
          return { prevented: ev.defaultPrevented, open };
        };

        // 1) 空白處右鍵 → 必須不 preventDefault、不開選單
        const blank = dispatchCtx(240, 220);

        // 2) 右鍵點貓咪（貓咪初始待機在右下 w-88, h-46）
        const catX = window.innerWidth - 88;
        const catY = window.innerHeight - 66;
        const onCat = dispatchCtx(catX, catY);

        // 關閉選單後再測 Alt+右鍵
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));

        // 3) 空白處 Alt+右鍵 → 必須開啟伸爪選單！
        const altOpen = dispatchCtx(620, 175, { altKey: true });

        return {
          blankPrevented: blank.prevented,
          blankMenuOpen: blank.open,
          catPrevented: onCat.prevented,
          catMenuOpen: onCat.open,
          altPrevented: altOpen.prevented,
          altMenuOpen: altOpen.open,
        };
      });

      if (guardResults.blankPrevented || guardResults.blankMenuOpen) {
        throw new Error(`擴充空白處右鍵被意外劫持：${JSON.stringify(guardResults)}`);
      }
      if (!guardResults.catPrevented || !guardResults.catMenuOpen) {
        throw new Error(`擴充右鍵點貓咪未開啟選單：${JSON.stringify(guardResults)}`);
      }
      if (!guardResults.altPrevented || !guardResults.altMenuOpen) {
        throw new Error(`擴充 Alt+右鍵未開啟選單：${JSON.stringify(guardResults)}`);
      }

      // 等貓咪從右側飛奔到 Alt+右鍵選單右側邊站定並 hover 選項伸爪拍（不橫穿選單文字！）
      await extPage.waitForTimeout(1150);
      const extBtnRect = await extPage.evaluate(() => {
        const btn = document.querySelector('[data-cat-companion-menu-host="1"]')?.shadowRoot?.querySelector('[data-action="butterfly"]');
        return btn ? btn.getBoundingClientRect().toJSON() : null;
      });
      if (extBtnRect) {
        await extPage.mouse.move(extBtnRect.left + extBtnRect.width * 0.5, extBtnRect.top + extBtnRect.height * 0.5);
        await extPage.waitForTimeout(320);
      }
      const extShotBuf = await extPage.screenshot();
      const extGuardDataUrl = "data:image/png;base64," + extShotBuf.toString("base64");

      // 4c. 同步複檢 Google Meet 會議自動隱身
      const meetUrl = "https://meet.google.com/v12-check-ok";
      metrics.allowMockedExternalUrls.add(meetUrl);
      const meetPage = await extCtx.newPage();
      attachStrictMonitors(meetPage, "ext-meet-hide", metrics);
      await meetPage.route("**/*", async (route) => {
        if (route.request().url() === meetUrl) {
          await route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><html><body>Meet</body></html>" });
        } else {
          await route.abort();
        }
      });
      await meetPage.goto(meetUrl, { waitUntil: "domcontentloaded" });
      await meetPage.addScriptTag({ content: contentJsCode });
      await meetPage.waitForTimeout(350);
      const meetPixels = await meetPage.evaluate(() => {
        const c = document.querySelector('canvas[data-cat-companion-overlay="1"]');
        if (!c || !c.width || !c.height) return 0;
        const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
        let nz = 0;
        for (let i = 3; i < d.length; i += 64) if (d[i] > 10) nz += 1;
        return nz;
      });
      if (meetPixels > 0) throw new Error(`Google Meet 自動隱身失敗，殘留 ${meetPixels} 像素`);
      await extCtx.close();

      // 4d. 拼成 04_v12_ext_popup_and_guard.png 實證板
      const boardCtx = await browser.newContext({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2 });
      const boardPage = await boardCtx.newPage();
      attachStrictMonitors(boardPage, "popup-guard-board", metrics);
      await boardPage.goto(`${baseUrl}/__qa__/harness.html`, { waitUntil: "networkidle" });
      await boardPage.evaluate(
        (payload) => window.renderPopupAndGuardBoard(payload),
        {
          popupDataUrl,
          extGuardDataUrl,
          checks: { ...guardResults, meetPixels },
        },
      );
      await boardPage.waitForTimeout(160);
      await saveShot(boardPage.locator("#root .board"), "04_v12_ext_popup_and_guard.png");
      console.log("Captured 04_v12_ext_popup_and_guard.png", JSON.stringify({ ...guardResults, meetPixels }));
      await boardCtx.close();
    }

    // === 額外拍一張最新 studio 造型分頁（讓 store_assets 截圖 1 也能反映最新繪製） ===
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "studio-v12-1280", metrics);
      await page.goto(`${baseUrl}/dist/extension/studio.html`, { waitUntil: "networkidle" });
      await page.waitForTimeout(360);
      await checkHorizontalOverflow(page, "studio-v12-1280", metrics);
      await saveShot(page, "06_v12_studio_style_1280x800.png", { fullPage: true });
      await ctx.close();
    }

    console.log("\n=== v1.2.0 QA Summary ===");
    console.log("console.error count:", metrics.consoleErrors.length);
    console.log("pageerror count:", metrics.pageErrors.length);
    console.log("external requests count:", metrics.externalRequests.length);
    console.log("horizontal overflows count:", metrics.overflows.length);
    if (metrics.consoleErrors.length) console.error(metrics.consoleErrors.join("\n"));
    if (metrics.pageErrors.length) console.error(metrics.pageErrors.join("\n"));
    if (metrics.externalRequests.length) console.error(metrics.externalRequests.join("\n"));
    if (metrics.overflows.length) console.error(metrics.overflows.join("\n"));

    if (metrics.consoleErrors.length || metrics.pageErrors.length || metrics.externalRequests.length || metrics.overflows.length) {
      process.exitCode = 1;
    } else {
      console.log("ALL v1.2.0 PLAYWRIGHT QA GATES PASSED!");
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error("v1.2.0 QA capture failed:", err);
  process.exit(1);
});
