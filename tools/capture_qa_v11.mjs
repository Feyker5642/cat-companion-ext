// 管什麼：v1.1.0 全視覺與互動實拍驗收腳本（產出 9 張高清實證圖、強制 0 console.error／0 pageerror／0 外部請求／0 水平溢出，並實測會議自動隱身）。
// 誰呼叫：`node tools/capture_qa_v11.mjs`（可設環境變數 `QA_MIRROR_DIR` 同步鏡像至 Artifact 目錄）。
// 關鍵數值：輸出目錄預設 qa_proof_v11/；涵蓋 8 花色肚毛檢核、6 眼型×3角度+2表情魔鬼矩陣、新版 2D 塗色本→360°、3 分頁工作室、960×720、Popup/Web 與 5 毛長橫排對照。

import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "qa_proof_v11");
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
  if (process.env.PLAYWRIGHT_MODULE) {
    candidates.push(process.env.PLAYWRIGHT_MODULE);
  }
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
<title>Cat Companion v1.1 Visual QA Harness</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #F4F0E8;
    color: #1F1D24;
    font-family: "Segoe UI Variable Text", "Microsoft JhengHei UI", "PingFang TC", "Noto Sans TC", system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .board {
    padding: 26px 30px 30px;
    background: #F4F0E8;
  }
  .board-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 16px;
    gap: 16px;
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
  .grid-4x2 {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 15px;
  }
  .grid-5 {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 14px;
  }
  .card {
    background: #FFFFFF;
    border-radius: 16px;
    border: 1px solid rgba(31, 29, 36, 0.08);
    padding: 12px 12px 14px;
    display: flex;
    flex-direction: column;
    align-items: center;
    box-shadow: 0 2px 10px rgba(31, 29, 36, 0.04);
  }
  .card canvas {
    display: block;
    border-radius: 10px;
    background: radial-gradient(circle at 50% 62%, #FCFBF8 0%, #EFEAE0 100%);
  }
  .card-meta {
    width: 100%;
    margin-top: 9px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 4px;
  }
  .card-name {
    font-size: 14px;
    font-weight: 700;
    color: #1F1D24;
  }
  .card-tag {
    font-size: 11px;
    color: #6B6573;
    font-variant-numeric: tabular-nums;
  }
  .card-desc {
    width: 100%;
    padding: 4px 4px 0;
    font-size: 11px;
    color: #6B6573;
    line-height: 1.4;
  }
  .swatch-dot {
    width: 11px;
    height: 11px;
    border-radius: 999px;
    border: 1px solid rgba(31, 29, 36, 0.2);
    display: inline-block;
    margin-right: 6px;
    vertical-align: -1px;
  }
  .sub-band {
    margin-top: 16px;
    background: #FFFFFF;
    border-radius: 16px;
    border: 1px solid rgba(31, 29, 36, 0.08);
    padding: 14px 16px 16px;
  }
  .sub-band-title {
    font-size: 13.5px;
    font-weight: 700;
    color: #1F1D24;
    margin-bottom: 10px;
  }
  .profile-row {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 14px;
  }
  .profile-cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }
  .profile-cell canvas {
    border-radius: 10px;
    background: radial-gradient(circle at 50% 62%, #FCFBF8 0%, #EFEAE0 100%);
    display: block;
  }
  .profile-cell span {
    font-size: 12px;
    font-weight: 600;
    color: #423D4A;
  }

  /* 6 眼型魔鬼對照矩陣 */
  .eye-matrix {
    background: #FFFFFF;
    border-radius: 16px;
    border: 1px solid rgba(31, 29, 36, 0.08);
    padding: 14px 18px 18px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .eye-matrix-head,
  .eye-matrix-row {
    display: grid;
    grid-template-columns: 150px repeat(5, 1fr);
    gap: 10px;
    align-items: center;
  }
  .eye-matrix-head {
    padding-bottom: 4px;
  }
  .eye-col-hdr {
    text-align: center;
    font-size: 12px;
    font-weight: 700;
    color: #5C5866;
  }
  .eye-row-label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding-right: 6px;
  }
  .eye-row-name {
    font-size: 14px;
    font-weight: 700;
    color: #1F1D24;
  }
  .eye-row-id {
    font-size: 11px;
    color: #7A7585;
  }
  .eye-cell {
    display: flex;
    justify-content: center;
  }
  .eye-cell canvas {
    border-radius: 10px;
    background: radial-gradient(circle at 50% 60%, #FCFBF8 0%, #EFEAE0 100%);
    display: block;
  }

  /* 5 毛長雙排對照 */
  .fur-band + .fur-band {
    margin-top: 16px;
  }
  .fur-band-head {
    font-size: 14px;
    font-weight: 700;
    color: #1F1D24;
    margin-bottom: 10px;
  }

  /* 09: 200% 四角度大特寫毛流對照矩陣 */
  .fur-closeup-matrix {
    background: #FFFFFF;
    border-radius: 16px;
    border: 1px solid rgba(31, 29, 36, 0.08);
    padding: 18px 20px 22px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .fur-closeup-head,
  .fur-closeup-row {
    display: grid;
    grid-template-columns: 164px repeat(4, 240px);
    gap: 14px;
    align-items: center;
  }
  .fur-closeup-col-hdr {
    text-align: center;
    font-size: 13px;
    font-weight: 700;
    color: #494454;
  }
  .fur-closeup-row-label {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding-right: 8px;
  }
  .fur-closeup-row-name {
    font-size: 16px;
    font-weight: 700;
    color: #1F1D24;
  }
  .fur-closeup-row-id {
    font-size: 11.5px;
    color: #6B6573;
    line-height: 1.45;
  }
  .fur-closeup-cell {
    display: flex;
    justify-content: center;
  }
  .fur-closeup-cell canvas {
    border-radius: 14px;
    background: radial-gradient(circle at 50% 58%, #FCFBF8 0%, #EFEAE0 100%);
    display: block;
  }

  /* 2D → 360° 拼版 */
  .seam-layout {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .seam-section {
    background: #FFFFFF;
    border-radius: 16px;
    border: 1px solid rgba(31, 29, 36, 0.08);
    padding: 14px 18px 16px;
  }
  .seam-sec-title {
    font-size: 14px;
    font-weight: 700;
    margin-bottom: 10px;
    color: #1F1D24;
  }
  .seam-2d-row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 14px;
  }
  .seam-3d-row {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 12px;
  }
  .seam-tile {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .seam-tile img {
    width: 100%;
    height: auto;
    border-radius: 12px;
    border: 1px solid rgba(122, 114, 104, 0.2);
    background: #FBF8F1;
    display: block;
  }
  .seam-tile span {
    margin-top: 6px;
    font-size: 12px;
    font-weight: 600;
    color: #3E3A47;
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

    // 01: 8 花色展板 ＋ 4 關鍵花色正側面腹毛複檢
    window.renderCoatsCleanBelly = () => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML = '<div class="board-head"><h1 class="board-title">v1.1 8 款花色柔和胸腹毛展板（徹底消除肚底鏡像倒影錯覺）</h1><span class="board-sub">柔和羽化暖淺胸毛 · 球面平衡雙眼 · 實心白刀模貼紙</span></div>';
      const grid = document.createElement("div");
      grid.className = "grid-4x2";

      for (const coat of COAT_LIST) {
        const card = document.createElement("div");
        card.className = "card";
        const { canvas, ctx, w, h } = createHiDpiCanvas(268, 214);
        const proj = projectPose("idle", 0.18, Math.PI * 0.32, w * 0.5, h * 0.81, 1.9, 1, 1, 0, "munchkin");
        drawCosmicCat(ctx, proj, {
          appearance: {
            coat: coat.id,
            bodyType: "munchkin",
            material: "short_fur",
            materialStrength: 0.55,
            earStyle: "classic",
            faceStyle: "star",
            accessory: "none",
            paintEnabled: false,
          },
          time: 1.2,
        });
        card.appendChild(canvas);

        const meta = document.createElement("div");
        meta.className = "card-meta";
        const nameEl = document.createElement("span");
        nameEl.className = "card-name";
        nameEl.innerHTML = '<span class="swatch-dot" style="background:' + coat.fur + '"></span>' + coat.name;
        const tagEl = document.createElement("span");
        tagEl.className = "card-tag";
        tagEl.textContent = coat.id;
        meta.append(nameEl, tagEl);
        card.appendChild(meta);
        grid.appendChild(card);
      }
      board.appendChild(grid);

      // 補充一排關鍵花色正側面 (0°) 腹毛檢核
      const subBand = document.createElement("div");
      subBand.className = "sub-band";
      subBand.innerHTML = '<div class="sub-band-title">正側面（0°）胸腹線條複檢 — 藍灰傑利／橘白虎斑／賓士貓／暹羅重點色</div>';
      const pRow = document.createElement("div");
      pRow.className = "profile-row";
      for (const coatId of ["jerry_blue", "ginger_tabby", "tuxedo", "siamese"]) {
        const coat = COAT_LIST.find((c) => c.id === coatId);
        const cell = document.createElement("div");
        cell.className = "profile-cell";
        const { canvas, ctx, w, h } = createHiDpiCanvas(268, 178);
        const proj = projectPose("idle", 0.18, 0, w * 0.5, h * 0.82, 1.72, 1, 1, 0, "munchkin");
        drawCosmicCat(ctx, proj, {
          appearance: {
            coat: coat.id,
            bodyType: "munchkin",
            material: "short_fur",
            materialStrength: 0.55,
            earStyle: "classic",
            faceStyle: "star",
            accessory: "none",
            paintEnabled: false,
          },
          time: 1.2,
        });
        cell.appendChild(canvas);
        const cap = document.createElement("span");
        cap.textContent = coat.name + "（正側面 0°）";
        cell.appendChild(cap);
        pRow.appendChild(cell);
      }
      subBand.appendChild(pRow);
      board.appendChild(subBand);
      root.appendChild(board);
    };

    // 02: 專屬魔鬼對照表 — 6 款眼型 × 3 角度（90°/45°/0°）＋ 2 待機表情（打哈欠／嚕頭幸福瞇眼）
    window.renderSixEyesMatrix = () => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML = '<div class="board-head"><h1 class="board-title">v1.1 6 款眼型 × 3 角度（正／45°／正側）＋ 2 動態表情魔鬼平衡對照表</h1><span class="board-sub">球面透視雙眼等高、遠側眼絕不凸臉頰、待機表情零雙重眼疊加</span></div>';

      const matrix = document.createElement("div");
      matrix.className = "eye-matrix";

      const cols = [
        { title: "正面 90°", clip: "idle", u: 0.18, yaw: Math.PI * 0.5 },
        { title: "3/4 側面 45°", clip: "idle", u: 0.18, yaw: Math.PI * 0.25 },
        { title: "正側面 0°", clip: "idle", u: 0.18, yaw: 0 },
        { title: "打哈欠（yawn）", clip: "yawn", u: 0.48, yaw: Math.PI * 0.36 },
        { title: "嚕頭幸福瞇眼（purr）", clip: "purrTurn", u: 0.12, yaw: Math.PI * 0.42 },
      ];

      const headRow = document.createElement("div");
      headRow.className = "eye-matrix-head";
      headRow.appendChild(document.createElement("div"));
      for (const col of cols) {
        const hEl = document.createElement("div");
        hEl.className = "eye-col-hdr";
        hEl.textContent = col.title;
        headRow.appendChild(hEl);
      }
      matrix.appendChild(headRow);

      for (const face of FACE_STYLE_LIST) {
        const row = document.createElement("div");
        row.className = "eye-matrix-row";
        const lbl = document.createElement("div");
        lbl.className = "eye-row-label";
        lbl.innerHTML = '<span class="eye-row-name">' + face.name + '</span><span class="eye-row-id">' + face.id + ' · ' + face.hint + '</span>';
        row.appendChild(lbl);

        for (const col of cols) {
          const cell = document.createElement("div");
          cell.className = "eye-cell";
          const { canvas, ctx, w, h } = createHiDpiCanvas(196, 152);
          const proj = projectPose(col.clip, col.u, col.yaw, w * 0.5, h * 0.84, 1.56, 1, 1, 0, "munchkin");
          drawCosmicCat(ctx, proj, {
            appearance: {
              coat: "jerry_blue",
              bodyType: "munchkin",
              material: "short_fur",
              materialStrength: 0.5,
              earStyle: "classic",
              faceStyle: face.id,
              accessory: "none",
              paintEnabled: false,
            },
            time: 0.9,
          });
          cell.appendChild(canvas);
          row.appendChild(cell);
        }
        matrix.appendChild(row);
      }

      board.appendChild(matrix);
      root.appendChild(board);
    };

    // 08: 5 種毛長／質感雙排橫排對照（第 1 排 3/4 正側臉，第 2 排 0° 正側面確認大澎尾與圍脖）
    window.renderFurLengthsCompare = () => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML = '<div class="board-head"><h1 class="board-title">v1.1.1 5 款毛長與質感對照（短毛 vs 新毛茸茸 vs 新蓬鬆長毛 vs 星塵粉 vs 毛線織）</h1><span class="board-sub">順毛方向尖瓣毛撇＋羊毛氈柔絲＋嘴吻前緣零腫瘤：一眼分明光滑短毛、軟萌毛茸茸與優雅布偶大長毛</span></div>';

      const rows = [
        { title: "① 3/4 正側臉（45°）— 檢視臉頰絨毛、耳尖聰明毛、胸口圍脖與整體蓬鬆輪廓", yaw: Math.PI * 0.32 },
        { title: "② 正側面（0°）— 檢視 1.55× 大澎掃把尾、側面垂墜圍脖與背部蓬鬆線條", yaw: 0 },
      ];

      for (const r of rows) {
        const band = document.createElement("div");
        band.className = "fur-band";
        const h = document.createElement("div");
        h.className = "fur-band-head";
        h.textContent = r.title;
        band.appendChild(h);

        const grid = document.createElement("div");
        grid.className = "grid-5";

        for (const m of MATERIAL_LIST) {
          const card = document.createElement("div");
          card.className = "card";
          const { canvas, ctx, w, h: ch } = createHiDpiCanvas(224, 218);
          const proj = projectPose("idle", 0.2, r.yaw, w * 0.5, ch * 0.81, 1.98, 1, 1, 0, "munchkin");
          drawCosmicCat(ctx, proj, {
            appearance: {
              coat: "jerry_blue",
              bodyType: "munchkin",
              material: m.id,
              materialStrength: m.defaultStrength,
              earStyle: "classic",
              faceStyle: "star",
              accessory: "none",
              paintEnabled: false,
            },
            time: 1.4,
          });
          card.appendChild(canvas);

          const meta = document.createElement("div");
          meta.className = "card-meta";
          const nameEl = document.createElement("span");
          nameEl.className = "card-name";
          nameEl.textContent = m.name;
          const tagEl = document.createElement("span");
          tagEl.className = "card-tag";
          tagEl.textContent = m.id + " · " + Math.round(m.defaultStrength * 100) + "%";
          meta.append(nameEl, tagEl);

          const desc = document.createElement("div");
          desc.className = "card-desc";
          desc.textContent = m.description;
          card.append(meta, desc);
          grid.appendChild(card);
        }

        band.appendChild(grid);
        board.appendChild(band);
      }

      root.appendChild(board);
    };

    // 09: 200% 四角度大特寫毛流驗收矩陣（柔順短毛｜新毛茸茸｜新蓬鬆長毛 × 正面 90°｜3/4 側 45°｜正側面 0°｜背面 -90°）
    window.renderFurCloseup4Angles = () => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML = '<div class="board-head"><h1 class="board-title">v1.1.1 毛流美學 200% 四角度大特寫驗收（0 圓腫瘤 · 嘴吻乾淨 · 順毛尖瓣毛撇）</h1><span class="board-sub">3 排（柔順短毛／新毛茸茸／新蓬鬆長毛）× 4 角度（正面 90°／3/4 側 45°／正側面 0°／背面 -90°），每格 240×240 高清放大檢視</span></div>';

      const matrix = document.createElement("div");
      matrix.className = "fur-closeup-matrix";

      const cols = [
        { title: "正面 90°", yaw: Math.PI * 0.5, cxRatio: 0.5 },
        { title: "3/4 側 45°", yaw: Math.PI * 0.25, cxRatio: 0.52 },
        { title: "正側面 0°", yaw: 0, cxRatio: 0.54 },
        { title: "背面 -90°", yaw: -Math.PI * 0.5, cxRatio: 0.5 },
      ];

      const rows = [
        { id: "short_fur", label: "柔順短毛", note: "基準對照組：俐落圓潤光滑外輪廓" },
        { id: "fluffy", label: "新毛茸茸", note: "順毛尖瓣腮毛＋可愛小呆毛＋羊毛氈微毛邊＋毛球羽尾" },
        { id: "long_fur", label: "新蓬鬆長毛", note: "布偶垂墜圍脖＋耳尖聰明毛＋長頰毛＋1.58× 羽毛大掃把尾" },
      ];

      const headRow = document.createElement("div");
      headRow.className = "fur-closeup-head";
      headRow.appendChild(document.createElement("div"));
      for (const col of cols) {
        const hEl = document.createElement("div");
        hEl.className = "fur-closeup-col-hdr";
        hEl.textContent = col.title;
        headRow.appendChild(hEl);
      }
      matrix.appendChild(headRow);

      for (const rowDef of rows) {
        const mat = MATERIAL_LIST.find((m) => m.id === rowDef.id);
        const row = document.createElement("div");
        row.className = "fur-closeup-row";

        const lbl = document.createElement("div");
        lbl.className = "fur-closeup-row-label";
        lbl.innerHTML =
          '<span class="fur-closeup-row-name">' + rowDef.label + '</span>' +
          '<span class="fur-closeup-row-id">' + mat.id + " · " + Math.round(mat.defaultStrength * 100) + "%<br>" + rowDef.note + "</span>";
        row.appendChild(lbl);

        for (const col of cols) {
          const cell = document.createElement("div");
          cell.className = "fur-closeup-cell";
          const { canvas, ctx, w, h } = createHiDpiCanvas(240, 240);
          const proj = projectPose("idle", 0.2, col.yaw, w * col.cxRatio, h * 0.81, 2.34, 1, 1, 0, "munchkin");
          drawCosmicCat(ctx, proj, {
            appearance: {
              coat: "jerry_blue",
              bodyType: "munchkin",
              material: mat.id,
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
        matrix.appendChild(row);
      }

      board.appendChild(matrix);
      root.appendChild(board);
    };

    // 03: 新版 2D 奶油紙圓潤萌貓塗色本落筆 → 360° 旋轉實拍拼版
    window.renderSeamBoard = (payload) => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML = '<div class="board-head"><h1 class="board-title">v1.1 奶油繪圖紙萌貓塗色本 2D 落筆 → 360° 活貓精準貼合驗收</h1><span class="board-sub">拔除刺眼棋盤格 · 圓滾滾頭身比與右貓零割裂 · 粉紅雙耳＋額頭愛心＋側面虎斑＋背面星星</span></div>';
      const wrap = document.createElement("div");
      wrap.className = "seam-layout";

      const sec2d = document.createElement("div");
      sec2d.className = "seam-section";
      sec2d.innerHTML = '<div class="seam-sec-title">① 奶油繪圖紙萌貓 2D 四視圖實際滑鼠落筆（暖褐插畫線稿 #7A7268）</div>';
      const row2d = document.createElement("div");
      row2d.className = "seam-2d-row";
      for (const item of payload.views2d) {
        const tile = document.createElement("div");
        tile.className = "seam-tile";
        const img = document.createElement("img");
        img.src = item.dataUrl;
        const cap = document.createElement("span");
        cap.textContent = item.label;
        tile.append(img, cap);
        row2d.appendChild(tile);
      }
      sec2d.appendChild(row2d);

      const sec3d = document.createElement("div");
      sec3d.className = "seam-section";
      sec3d.innerHTML = '<div class="seam-sec-title">② 右側 360° 活貓實際拖曳旋轉多角度實拍（嚴檢貼位、接縫、白邊與五官清晰度）</div>';
      const row3d = document.createElement("div");
      row3d.className = "seam-3d-row";
      for (const item of payload.views3d) {
        const tile = document.createElement("div");
        tile.className = "seam-tile";
        const img = document.createElement("img");
        img.src = item.dataUrl;
        const cap = document.createElement("span");
        cap.textContent = item.label;
        tile.append(img, cap);
        row3d.appendChild(tile);
      }
      sec3d.appendChild(row3d);

      wrap.append(sec2d, sec3d);
      board.appendChild(wrap);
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
    if (msg.type() === "error") {
      metrics.consoleErrors.push(`[${label}] console.error: ${msg.text()}`);
    }
  });
  page.on("pageerror", (err) => {
    metrics.pageErrors.push(`[${label}] pageerror: ${err.message || String(err)}`);
  });
  page.on("request", (req) => {
    const url = req.url();
    const isSafeLocal =
      url.startsWith("http://127.0.0.1:") ||
      url.startsWith("http://localhost:") ||
      url.startsWith("data:") ||
      url.startsWith("blob:") ||
      url.startsWith("about:");
    if (!isSafeLocal && !metrics.allowMockedExternalUrls.has(url)) {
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
    metrics.overflows.push(`[${label}] horizontal overflow ${info.overflow}px (scroll=${info.scrollWidth}, client=${info.clientWidth})`);
  }
  return info;
}

async function dragOnPaintCanvas(page, canvasLoc, pts, stepsPerSeg = 10) {
  const box = await canvasLoc.boundingBox();
  if (!box) throw new Error("找不到 2D 繪圖畫布 boundingBox");
  const toScreen = (x, y) => ({
    sx: box.x + (x / 256) * box.width,
    sy: box.y + (y / 256) * box.height,
  });
  const first = toScreen(pts[0][0], pts[0][1]);
  await page.mouse.move(first.sx, first.sy);
  await page.mouse.down();
  for (let i = 1; i < pts.length; i += 1) {
    const next = toScreen(pts[i][0], pts[i][1]);
    await page.mouse.move(next.sx, next.sy, { steps: stepsPerSeg });
  }
  await page.mouse.up();
  await page.waitForTimeout(80);
}

async function clickOnPaintCanvas(page, canvasLoc, docX, docY) {
  const box = await canvasLoc.boundingBox();
  if (!box) throw new Error("找不到 2D 繪圖畫布 boundingBox");
  const sx = box.x + (docX / 256) * box.width;
  const sy = box.y + (docY / 256) * box.height;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.waitForTimeout(30);
  await page.mouse.up();
  await page.waitForTimeout(90);
}

async function dragStageYawBy(page, stageCanvas, deltaDx) {
  const box = await stageCanvas.boundingBox();
  if (!box) throw new Error("找不到 360° 預覽畫布");
  const cx = box.x + box.width * 0.5;
  const cy = box.y + box.height * 0.5;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + deltaDx, cy, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(260);
}

async function setColorHexViaPopover(page, hex) {
  const popover = page.locator(".st-color-popover");
  const hidden = await popover.evaluate((el) => el.classList.contains("is-hidden"));
  if (hidden) {
    await page.locator(".st-color-orb").click();
    await page.waitForTimeout(60);
  }
  const hexInput = page.locator(".cp-hex-input");
  await hexInput.fill(hex);
  await hexInput.dispatchEvent("change");
  await page.waitForTimeout(50);
  // 點收起按鈕
  await page.locator(".st-popover-close").click();
  await page.waitForTimeout(50);
}

async function setBrushSize(page, size) {
  const sizeInput = page.locator('input[aria-label="筆刷大小"]');
  await sizeInput.evaluate((el, val) => {
    el.value = String(val);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, size);
  await page.waitForTimeout(30);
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
      layoutReports: {},
      meetingTest: {},
    };

    // === 01, 02, 08, 09: Harness 高清展板 ===
    const onlyFur = process.env.QA_ONLY_FUR === "1";
    {
      const ctx = await browser.newContext({ viewport: { width: 1360, height: 1120 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "harness-v11", metrics);
      await page.goto(`${baseUrl}/__qa__/harness.html`, { waitUntil: "networkidle" });

      if (!onlyFur) {
        // 01: 8 花色柔和胸腹毛展板
        await page.evaluate(() => window.renderCoatsCleanBelly());
        await page.waitForTimeout(120);
        await saveShot(page.locator("#root .board"), "01_v11_8_coats_clean_belly.png");
        console.log("Captured 01_v11_8_coats_clean_belly.png");

        // 02: 6 眼型 × 3 角度 + 2 表情魔鬼對照表
        await page.evaluate(() => window.renderSixEyesMatrix());
        await page.waitForTimeout(140);
        await saveShot(page.locator("#root .board"), "02_v11_6_eyes_angle_balance.png");
        console.log("Captured 02_v11_6_eyes_angle_balance.png");
      }

      // 08: 5 種毛長／質感雙排對照
      await page.evaluate(() => window.renderFurLengthsCompare());
      await page.waitForTimeout(140);
      await saveShot(page.locator("#root .board"), "08_v11_fur_lengths_compare.png");
      console.log("Captured 08_v11_fur_lengths_compare.png");

      // 09: 200% 四角度大特寫毛流驗收矩陣
      await page.evaluate(() => window.renderFurCloseup4Angles());
      await page.waitForTimeout(150);
      await saveShot(page.locator("#root .board"), "09_v11_fur_closeup_4angles.png");
      console.log("Captured 09_v11_fur_closeup_4angles.png");

      await ctx.close();
    }

    if (onlyFur) {
      console.log("QA_ONLY_FUR=1 completed 08 + 09 captures!");
      return;
    }

    // === 04, 05, 03: 新版塗裝工作室（1280×800 造型搭配／自由塗色含色輪浮層／2D 塗色本→360° 實拍） ===
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "studio-v11-1280", metrics);
      await page.goto(`${baseUrl}/dist/extension/studio.html`, { waitUntil: "networkidle" });
      await page.waitForTimeout(380);

      // 04: 預設首頁「造型搭配」分頁（1280×800）
      metrics.layoutReports.studioStyle1280 = await checkHorizontalOverflow(page, "studio-style-1280", metrics);
      await saveShot(page, "04_v11_studio_tab_style_1280x800.png", { fullPage: true });
      console.log("Captured 04_v11_studio_tab_style_1280x800.png", metrics.layoutReports.studioStyle1280);

      // 切換到「自由塗色」分頁
      await page.locator('button.st-mode-tab[data-tab="paint"]').click();
      await page.waitForTimeout(260);
      metrics.layoutReports.studioPaint1280 = await checkHorizontalOverflow(page, "studio-paint-1280", metrics);

      // 展開浮動專業色輪拍一張 05_v11_studio_tab_paint_1280x800.png（讓畫布主角＋極簡工具列＋浮動色輪一次驗收）
      await page.locator(".st-color-orb").click();
      await page.waitForTimeout(160);
      await saveShot(page, "05_v11_studio_tab_paint_1280x800.png", { fullPage: true });
      console.log("Captured 05_v11_studio_tab_paint_1280x800.png", metrics.layoutReports.studioPaint1280);
      await page.locator(".st-popover-close").click();
      await page.waitForTimeout(80);

      // 03: 在奶油紙萌貓 2D 畫板上真實滑鼠落筆（粉紅雙耳＋額頭愛心＋左面虎斑＋背面星星）→ 右側 360° 旋轉實拍
      await page.locator("select.st-select").selectOption("jerry_blue");
      await page.waitForTimeout(120);

      const paintCanvas = page.locator("canvas.st-paint-canvas");
      const previewCanvas = page.locator("canvas.st-preview-canvas");

      // 正面：色塊筆畫粉紅雙耳（對稱開啟）
      await page.locator('button.st-view-tab[data-view="front"]').click();
      await page.waitForTimeout(100);
      await page.locator('button.st-rail-btn[data-tool-id="solid"]').click();
      await setColorHexViaPopover(page, "#F279A8");
      await setBrushSize(page, 22);
      await dragOnPaintCanvas(page, paintCanvas, [
        [86, 34],
        [91, 50],
        [97, 62],
      ]);

      // 正面：關對稱 → 額頭蓋愛心印章
      await page.locator("button.st-mini-chip", { hasText: "對稱" }).click();
      await page.locator('button.st-rail-btn[data-tool-id="stamp"]').click();
      await page.locator(".st-dock-stamps button.st-chip-btn", { hasText: "愛心" }).click();
      await setColorHexViaPopover(page, "#E63B59");
      await setBrushSize(page, 30);
      await clickOnPaintCanvas(page, paintCanvas, 128, 68);
      await page.mouse.move(4, 4);
      await page.waitForTimeout(120);
      const snapFront2D = await paintCanvas.evaluate((c) => c.toDataURL("image/png"));

      // 左面：暖橘虎斑條紋
      await page.locator('button.st-view-tab[data-view="left"]').click();
      await page.waitForTimeout(140);
      await page.locator('button.st-rail-btn[data-tool-id="tabby"]').click();
      await setColorHexViaPopover(page, "#F5821F");
      await setBrushSize(page, 20);
      await dragOnPaintCanvas(page, paintCanvas, [
        [114, 134],
        [114, 174],
      ]);
      await dragOnPaintCanvas(page, paintCanvas, [
        [136, 132],
        [136, 176],
      ]);
      await dragOnPaintCanvas(page, paintCanvas, [
        [158, 134],
        [158, 174],
      ]);
      await page.mouse.move(4, 4);
      await page.waitForTimeout(120);
      const snapLeft2D = await paintCanvas.evaluate((c) => c.toDataURL("image/png"));

      // 背面：金黃星星印章
      await page.locator('button.st-view-tab[data-view="back"]').click();
      await page.waitForTimeout(140);
      await page.locator('button.st-rail-btn[data-tool-id="stamp"]').click();
      await page.locator(".st-dock-stamps button.st-chip-btn", { hasText: "星星" }).click();
      await setColorHexViaPopover(page, "#FACC15");
      await setBrushSize(page, 44);
      await clickOnPaintCanvas(page, paintCanvas, 128, 158);
      await page.mouse.move(4, 4);
      await page.waitForTimeout(120);
      const snapBack2D = await paintCanvas.evaluate((c) => c.toDataURL("image/png"));

      // 透過切換視圖與真實拖曳右側 360° 舞台，實拍 5 個關鍵角度
      const views3d = [];
      // 1) 正面 90°
      await page.locator('button.st-view-tab[data-view="front"]').click();
      await page.waitForTimeout(680);
      views3d.push({ label: "正面 (90°)", dataUrl: await previewCanvas.evaluate((c) => c.toDataURL("image/png")) });

      // 2) 右前 45°（從 90° 往右拖約 +56px => yaw 減 0.785 rad）
      await dragStageYawBy(page, previewCanvas, 56);
      views3d.push({ label: "右前 45°", dataUrl: await previewCanvas.evaluate((c) => c.toDataURL("image/png")) });

      // 3) 左前 135°（先回正面再往左拖 -56px）
      await page.locator('button.st-view-tab[data-view="front"]').click();
      await page.waitForTimeout(640);
      await dragStageYawBy(page, previewCanvas, -56);
      views3d.push({ label: "左前 135°", dataUrl: await previewCanvas.evaluate((c) => c.toDataURL("image/png")) });

      // 4) 正左面 180°
      await page.locator('button.st-view-tab[data-view="left"]').click();
      await page.waitForTimeout(680);
      views3d.push({ label: "正左面 (180°)", dataUrl: await previewCanvas.evaluate((c) => c.toDataURL("image/png")) });

      // 5) 背面 270°
      await page.locator('button.st-view-tab[data-view="back"]').click();
      await page.waitForTimeout(680);
      views3d.push({ label: "背面 (270°)", dataUrl: await previewCanvas.evaluate((c) => c.toDataURL("image/png")) });

      // 同時順手測「收藏與分享」分頁零溢出與真實縮圖存槽
      await page.locator('button.st-mode-tab[data-tab="collection"]').click();
      await page.waitForTimeout(200);
      await page.locator("button.st-outline-btn", { hasText: "存進槽位" }).click();
      await page.waitForTimeout(220);
      metrics.layoutReports.studioCollection1280 = await checkHorizontalOverflow(page, "studio-collection-1280", metrics);

      const boardPage = await ctx.newPage();
      attachStrictMonitors(boardPage, "seam-board-v11", metrics);
      await boardPage.setViewportSize({ width: 1360, height: 920 });
      await boardPage.goto(`${baseUrl}/__qa__/harness.html`, { waitUntil: "networkidle" });
      await boardPage.evaluate(
        (payload) => window.renderSeamBoard(payload),
        {
          views2d: [
            { label: "front 正面（粉紅雙耳＋額頭愛心）", dataUrl: snapFront2D },
            { label: "left 左面（暖橘虎斑條紋）", dataUrl: snapLeft2D },
            { label: "back 背面（金黃星星）", dataUrl: snapBack2D },
          ],
          views3d,
        },
      );
      await boardPage.waitForTimeout(180);
      await saveShot(boardPage.locator("#root .board"), "03_v11_cute_2d_template_and_360.png");
      console.log("Captured 03_v11_cute_2d_template_and_360.png");

      await ctx.close();
    }

    // === 06: 工作室 960×720 筆電視窗自適應（0 溢出、0 截字） ===
    {
      const ctx = await browser.newContext({ viewport: { width: 960, height: 720 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "studio-v11-960", metrics);
      await page.goto(`${baseUrl}/dist/extension/studio.html`, { waitUntil: "networkidle" });
      await page.waitForTimeout(350);
      metrics.layoutReports.studio960 = await checkHorizontalOverflow(page, "studio-960", metrics);
      await saveShot(page, "06_v11_studio_960x720.png", { fullPage: true });
      console.log("Captured 06_v11_studio_960x720.png", metrics.layoutReports.studio960);

      // 同時確認 960px 下「自由塗色」也零水平溢出
      await page.locator('button.st-mode-tab[data-tab="paint"]').click();
      await page.waitForTimeout(200);
      metrics.layoutReports.studioPaint960 = await checkHorizontalOverflow(page, "studio-paint-960", metrics);
      await ctx.close();
    }

    // === 07a: 更新後 336px Popup（含 6 款眼型精巧視覺鈕） ===
    {
      const ctx = await browser.newContext({ viewport: { width: 336, height: 640 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "popup-v11-336", metrics);
      await page.goto(`${baseUrl}/dist/extension/popup.html`, { waitUntil: "networkidle" });
      await page.waitForTimeout(300);
      metrics.layoutReports.popup336 = await checkHorizontalOverflow(page, "popup-336", metrics);
      const popBox = await page.locator("main.pop-root").boundingBox();
      metrics.layoutReports.popup336.contentHeight = Math.round(popBox?.height || 0);
      await saveShot(page.locator("main.pop-root"), "07a_v11_popup.png");
      console.log("Captured 07a_v11_popup.png", metrics.layoutReports.popup336);
      await ctx.close();
    }

    // === 07b: 更新後網頁版（1280×800，內嵌新版漸進工作室＋活貓互動） ===
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "web-v11-1280", metrics);
      await page.goto(`${baseUrl}/dist/web/index.html`, { waitUntil: "networkidle" });
      await page.waitForTimeout(420);
      metrics.layoutReports.web1280 = await checkHorizontalOverflow(page, "web-1280", metrics);
      await page.locator("#web-toy-row button", { hasText: "紙箱" }).click();
      await page.waitForTimeout(650);
      await page.locator("#web-toy-row button", { hasText: "蝴蝶" }).click();
      await page.waitForTimeout(450);
      await saveShot(page, "07b_v11_web.png", { fullPage: false });
      console.log("Captured 07b_v11_web.png", metrics.layoutReports.web1280);
      await ctx.close();
    }

    // === 會議自動隱身 vs 一般網頁實測 ===
    {
      const contentJsCode = fs.readFileSync(path.join(ROOT, "dist", "extension", "content.js"), "utf8");
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });

      const testUrl = async (url, label) => {
        metrics.allowMockedExternalUrls.add(url);
        const page = await ctx.newPage();
        attachStrictMonitors(page, label, metrics);
        await page.route("**/*", async (route) => {
          const reqUrl = route.request().url();
          if (reqUrl === url) {
            await route.fulfill({
              status: 200,
              contentType: "text/html; charset=utf-8",
              body: `<!doctype html><html><head><title>${label}</title></head><body style="height:100vh;margin:0;background:#fff;"><h1>${label}</h1></body></html>`,
            });
          } else {
            await route.abort();
          }
        });
        await page.goto(url, { waitUntil: "domcontentloaded" });
        await page.addScriptTag({ content: contentJsCode });
        await page.waitForTimeout(420);

        const state = await page.evaluate(() => {
          const canvas = document.querySelector('canvas[data-cat-companion-overlay="1"]');
          if (!canvas) {
            return { mounted: Boolean(window.__CAT_COMPANION_EXT_MOUNTED__), hasCanvas: false, visible: false, nonZeroPixels: 0 };
          }
          const cStyle = getComputedStyle(canvas);
          let nonZeroPixels = 0;
          if (canvas.width > 0 && canvas.height > 0) {
            const c2d = canvas.getContext("2d");
            if (c2d) {
              const data = c2d.getImageData(0, 0, canvas.width, canvas.height).data;
              for (let i = 3; i < data.length; i += 64) {
                if (data[i] > 10) nonZeroPixels += 1;
              }
            }
          }
          const visible = cStyle.display !== "none" && cStyle.visibility !== "hidden" && Number(cStyle.opacity) > 0;
          return {
            mounted: Boolean(window.__CAT_COMPANION_EXT_MOUNTED__),
            hasCanvas: true,
            visible,
            nonZeroPixels,
          };
        });
        await page.close();
        return state;
      };

      const meetState = await testUrl("https://meet.google.com/abc-defg-hij", "content-meet");
      const normalState = await testUrl("https://example.com/demo-article", "content-normal");
      metrics.meetingTest = { meetState, normalState };
      console.log("content.js Google Meet check:", JSON.stringify(meetState));
      console.log("content.js Normal site check:", JSON.stringify(normalState));

      if (!meetState.mounted || !meetState.hasCanvas || meetState.nonZeroPixels > 0) {
        throw new Error(`會議自動隱身驗證失敗：${JSON.stringify(meetState)}`);
      }
      if (!normalState.mounted || !normalState.hasCanvas || !normalState.visible || normalState.nonZeroPixels < 20) {
        throw new Error(`一般網頁自動顯示驗證失敗：${JSON.stringify(normalState)}`);
      }
      await ctx.close();
    }

    console.log("\n=== v1.1 QA Summary ===");
    console.log("console.error count:", metrics.consoleErrors.length);
    console.log("pageerror count:", metrics.pageErrors.length);
    console.log("external requests count:", metrics.externalRequests.length);
    console.log("horizontal overflows count:", metrics.overflows.length);
    if (metrics.consoleErrors.length) console.error(metrics.consoleErrors.join("\n"));
    if (metrics.pageErrors.length) console.error(metrics.pageErrors.join("\n"));
    if (metrics.externalRequests.length) console.error(metrics.externalRequests.join("\n"));
    if (metrics.overflows.length) console.error(metrics.overflows.join("\n"));

    if (
      metrics.consoleErrors.length ||
      metrics.pageErrors.length ||
      metrics.externalRequests.length ||
      metrics.overflows.length
    ) {
      process.exitCode = 1;
    } else {
      console.log("ALL v1.1 PLAYWRIGHT QA GATES PASSED!");
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error("v1.1 QA capture failed:", err);
  process.exit(1);
});
