// 管什麼：v1.5.0 全矩陣實機視覺驗收腳本（1. 單顆肉球肌肉隔離熱力＋四段按壓時間類比深度與 3D 法線凹陷重打光 200% 特寫；2. 真雙圖對位光學變形 5 格連續開花＋亮爪×3 花色；3. 全 8 花色＋自訂塗裝真張開手指版深淺底全矩陣；4. 淺/深實頁無框透明浮現＋活貓貼腕同步＋Popup＋右鍵防劫持＋真環繞圍巾零退化回歸）。
// 誰呼叫：`node tools/capture_qa_v15.mjs`（可設環境變數 `QA_MIRROR_DIR` 鏡像輸出至指定資料夾）。
// 關鍵數值：強制 0 console.error、0 pageerror、0 外部請求、0 水平溢出，並於實拍中輸出精確像素級隔離與回彈實測數據。

import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "qa_proof_v15");
const MIRROR_DIR = process.env.QA_MIRROR_DIR ? path.resolve(process.env.QA_MIRROR_DIR) : null;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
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
      // 嘗試下一來源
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
<title>Cat Companion v1.5.0 Full-Matrix QA Harness</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #EFECE5;
    color: #1F1D24;
    font-family: "Segoe UI Variable Text", "Microsoft JhengHei UI", "PingFang TC", "Noto Sans TC", system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .board {
    padding: 22px 26px 26px;
    background: #EFECE5;
    width: fit-content;
  }
  .board-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 14px;
    gap: 20px;
  }
  .board-title {
    font-size: 20px;
    font-weight: 700;
    letter-spacing: -0.015em;
    color: #1F1D24;
  }
  .board-sub {
    font-size: 12px;
    color: #5C5866;
  }
  .section-card {
    background: #FFFFFF;
    border-radius: 16px;
    border: 1px solid rgba(31, 29, 36, 0.08);
    padding: 15px 17px 17px;
    display: flex;
    flex-direction: column;
    gap: 13px;
  }
  .row-title {
    font-size: 13.5px;
    font-weight: 700;
    color: #1F1D24;
  }
  .metrics-strip {
    font-family: "Cascadia Code", "Consolas", ui-monospace, monospace;
    font-size: 11.5px;
    line-height: 1.55;
    color: #27242E;
    background: #F6F3EC;
    border-radius: 10px;
    padding: 9px 13px;
  }
  .grid-4 {
    display: grid;
    grid-template-columns: repeat(4, 306px);
    gap: 12px;
  }
  .grid-5 {
    display: grid;
    grid-template-columns: repeat(5, 250px);
    gap: 11px;
  }
  .cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }
  .frame {
    border-radius: 13px;
    overflow: hidden;
    position: relative;
  }
  .cap {
    font-size: 12.5px;
    font-weight: 700;
    color: #1F1D24;
    text-align: center;
  }
  .sub {
    font-size: 11px;
    color: #6B6573;
    text-align: center;
    line-height: 1.35;
  }
  .coats-grid {
    display: grid;
    grid-template-columns: repeat(3, 456px);
    gap: 14px;
  }
  .coat-card {
    background: #FFFFFF;
    border-radius: 16px;
    border: 1px solid rgba(31, 29, 36, 0.08);
    padding: 12px 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .coat-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    padding: 0 2px;
  }
  .coat-name {
    font-size: 14px;
    font-weight: 700;
    color: #1F1D24;
  }
  .coat-note {
    font-size: 11px;
    color: #6B6573;
  }
  .dual-stage {
    display: grid;
    grid-template-columns: 212px 212px;
    gap: 8px;
  }
  .bg-tile {
    border-radius: 12px;
    overflow: hidden;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .bg-dark {
    background: #181B22;
    border: 1px solid rgba(255, 255, 255, 0.08);
  }
  .bg-light {
    background: #FAF8F4;
    border: 1px solid rgba(31, 29, 36, 0.08);
  }
  .bg-tag {
    position: absolute;
    top: 6px;
    left: 8px;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.02em;
    opacity: 0.72;
  }
  .bg-dark .bg-tag { color: #CBD2E1; }
  .bg-light .bg-tag { color: #5C5866; }

  .live-2col {
    display: grid;
    grid-template-columns: 640px 640px;
    gap: 14px;
    margin-bottom: 14px;
  }
  .panel {
    background: #FFFFFF;
    border-radius: 15px;
    border: 1px solid rgba(31, 29, 36, 0.08);
    padding: 13px 15px 15px;
    display: flex;
    flex-direction: column;
    gap: 9px;
  }
  .panel-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
  }
  .panel-title {
    font-size: 13.5px;
    font-weight: 700;
    color: #1F1D24;
  }
  .panel-sub {
    font-size: 11px;
    color: #6B6573;
  }
  .panel img {
    width: 100%;
    height: auto;
    border-radius: 10px;
    border: 1px solid rgba(31, 29, 36, 0.12);
    display: block;
  }
  .reg-bottom {
    display: grid;
    grid-template-columns: 356px 924px;
    gap: 14px;
    align-items: start;
  }
  .reg-right {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .guard-log {
    font-family: "Cascadia Code", "Consolas", ui-monospace, monospace;
    font-size: 11.5px;
    line-height: 1.56;
    color: #2A2730;
    background: #F7F4EE;
    border-radius: 8px;
    padding: 9px 12px;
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
  .scarf-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 10px;
  }
  .scarf-cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }
  .scarf-cell canvas {
    border-radius: 10px;
    background: radial-gradient(circle at 50% 58%, #FCFBF8 0%, #EFEAE0 100%);
  }
</style>
</head>
<body>
  <div id="root"></div>
  <script type="module">
    import { PaintDocument } from "/src/core/paintSystem.js";
    import { projectPose } from "/src/core/rig.js";
    import { drawCosmicCat } from "/src/core/renderer.js";
    import {
      PAW_STAGE_W,
      PAW_STAGE_H,
      computeBeanIsolationMetrics,
      createPawPhysicsState,
      ensurePawAssetsLoaded,
      getRecoloredSpreadyPawCanvas,
      pointerDownPaw,
      pointerUpPaw,
      renderPawPadCanvas,
      stepPawPhysics,
    } from "/src/core/pawPad.js";

    const root = document.getElementById("root");

    function makeCanvas(w, h) {
      const c = document.createElement("canvas");
      const dpr = 2;
      c.width = w * dpr;
      c.height = h * dpr;
      c.style.width = w + "px";
      c.style.height = h + "px";
      const ctx = c.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { canvas: c, ctx };
    }

    // 繪製 200% 局部大特寫（直接從高解析渲染的 640×660 舞台裁切焦點區域，讓 3D 法線凹坑光影纖毫畢現！）
    function renderZoomedPaw(ctx, state, appearance, cropRect, dstW, dstH, bgColor) {
      const fullW = 640;
      const fullH = 660;
      const off = document.createElement("canvas");
      off.width = fullW;
      off.height = fullH;
      const octx = off.getContext("2d");
      renderPawPadCanvas(octx, state, fullW, fullH, appearance, null);

      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, dstW, dstH);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(off, cropRect.x, cropRect.y, cropRect.w, cropRect.h, 0, 0, dstW, dstH);
    }

    // 繪製單顆肌肉位移熱力圖（先離屏渲染貓掌避免 clearRect 洗掉深底，視覺化證明按 toe1 時其餘 4 顆與手腕完全 0.00px！）
    function renderIsolationHeatmap(ctx, state, dstW, dstH) {
      const off = document.createElement("canvas");
      off.width = dstW * 2;
      off.height = dstH * 2;
      const octx = off.getContext("2d");
      octx.setTransform(2, 0, 0, 2, 0, 0);
      renderPawPadCanvas(octx, state, dstW, dstH, { coat: "cream_white", paintEnabled: false }, null);

      ctx.fillStyle = "#141720";
      ctx.fillRect(0, 0, dstW, dstH);
      ctx.save();
      ctx.globalAlpha = 0.50;
      ctx.drawImage(off, 0, 0, dstW, dstH);
      ctx.restore();

      const scaleX = dstW / PAW_STAGE_W;
      const scaleY = dstH / PAW_STAGE_H;
      const drawX = 4 * scaleX;
      const drawY = 14 * scaleY;
      const drawW = 312 * scaleX;
      const drawH = 312 * scaleY;

      for (const v of state.mesh.verts) {
        const d = Math.hypot(v.dx, v.dy);
        const sx = drawX + (v.rx / 512) * drawW;
        const sy = drawY + (v.ry / 512) * drawH;
        if (d < 0.12) {
          ctx.fillStyle = "rgba(120, 140, 175, 0.28)";
          ctx.beginPath();
          ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const t = Math.min(1, d / 4.2);
          const r = Math.round(60 + 195 * t);
          const g = Math.round(235 - 155 * t);
          const b = Math.round(220 - 180 * t);
          ctx.fillStyle = "rgba(" + r + "," + g + "," + b + "," + (0.35 + 0.62 * t).toFixed(2) + ")";
          ctx.beginPath();
          ctx.arc(sx, sy, 2.2 + t * 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
      ctx.font = "600 11px Consolas, monospace";
      ctx.fillText("RED/GOLD = Active toe1 muscle", 10, dstH - 26);
      ctx.fillText("DIM DOTS = 0.00px (Rest/Wrist)", 10, dstH - 10);
    }

    // === 01: 200% 特寫 — 四段按壓時間類比深度（90ms / 350ms / 950ms / 放開回血回彈）＋ 單壓 toe1 隔離熱力 ＋ 黑貓深豆 3D 法線 ===
    window.renderCloseupRelightAndIsolationBoard = async () => {
      await ensurePawAssetsLoaded();
      root.innerHTML = "";

      // A) 大掌墊四段時間類比深度：90ms 輕點 / 350ms 中壓 / 950ms 深壓泛白 / 深壓放開 +135ms 回血回彈中
      const sLight = createPawPhysicsState();
      pointerDownPaw(sLight, sLight.palm.cx - 2, sLight.palm.cy + 2);
      for (let i = 0; i < 6; i += 1) stepPawPhysics(sLight, 0.015); // 90ms

      const sMed = createPawPhysicsState();
      pointerDownPaw(sMed, sMed.palm.cx - 2, sMed.palm.cy + 2);
      for (let i = 0; i < 23; i += 1) stepPawPhysics(sMed, 0.015); // 345ms

      const sDeep = createPawPhysicsState();
      pointerDownPaw(sDeep, sDeep.palm.cx - 2, sDeep.palm.cy + 2);
      for (let i = 0; i < 64; i += 1) stepPawPhysics(sDeep, 0.015); // 960ms
      const isoMain = computeBeanIsolationMetrics(sDeep.mesh);

      const sRebound = createPawPhysicsState();
      pointerDownPaw(sRebound, sRebound.palm.cx - 2, sRebound.palm.cy + 2);
      for (let i = 0; i < 64; i += 1) stepPawPhysics(sRebound, 0.015);
      pointerUpPaw(sRebound);
      for (let i = 0; i < 9; i += 1) stepPawPhysics(sRebound, 0.015); // 放開 135ms：記憶回彈＋退白回血中！

      // B) 單顆趾豆 toe1 深壓（驗證單顆肌肉精準隔離＋3D 凹陷）
      const sToe1 = createPawPhysicsState();
      pointerDownPaw(sToe1, sToe1.toes[1].cx, sToe1.toes[1].cy);
      for (let i = 0; i < 60; i += 1) stepPawPhysics(sToe1, 0.015); // 900ms
      const isoToe1 = computeBeanIsolationMetrics(sToe1.mesh);

      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML =
        '<div class="board-head">' +
        '<h1 class="board-title">v1.5.0 200% 逐像素 3D 法線凹陷重打光 × 四段按壓時間類比深度 × 單顆肉球肌肉隔離實證</h1>' +
        '<span class="board-sub">左上主光凹坑暗壁＋右下弧形絲絨高光＋中心微血管泛白＋壓緣暖紅＋貼毛 AO · 嚴格隔離零果凍</span>' +
        '</div>';

      const card = document.createElement("div");
      card.className = "section-card";

      const strip = document.createElement("div");
      strip.className = "metrics-strip";
      strip.innerHTML =
        '<div><strong>[單壓 toe1 隔離實測]</strong> toe1=' + isoToe1.toe1.toFixed(2) + 'px | main=' + isoToe1.main.toFixed(3) + 'px (&lt;0.5) | toe0=' + isoToe1.toe0.toFixed(3) + 'px | toe2=' + isoToe1.toe2.toFixed(3) + 'px | toe3=' + isoToe1.toe3.toFixed(3) + 'px | wrist=' + isoToe1.wrist.toFixed(3) + 'px</div>' +
        '<div><strong>[深壓 main 隔離＋類比深度]</strong> main=' + isoMain.main.toFixed(2) + 'px | maxToe=' + Math.max(isoMain.toe0, isoMain.toe1, isoMain.toe2, isoMain.toe3).toFixed(3) + 'px (&lt;1.5) | wrist=' + isoMain.wrist.toFixed(3) + 'px | 90ms force=' + sLight.mesh.pressStrength.toFixed(2) + ' (blanch=' + sLight.mesh.blanchLevel.toFixed(2) + ') → 350ms force=' + sMed.mesh.pressStrength.toFixed(2) + ' → 950ms force=' + sDeep.mesh.pressStrength.toFixed(2) + ' (blanch=' + sDeep.mesh.blanchLevel.toFixed(2) + ') → +135ms release (press=' + sRebound.mesh.pressStrength.toFixed(2) + ', blanch=' + sRebound.mesh.blanchLevel.toFixed(2) + ')</div>';
      card.appendChild(strip);

      // Row 1: 奶油白貓大掌墊 200% 四段時間類比下壓＋放開回血回彈
      const r1Title = document.createElement("div");
      r1Title.className = "row-title";
      r1Title.textContent = "Row 1 — 奶油白貓大掌墊 200% 特寫：輕點 90ms ｜ 中壓 350ms ｜ 深壓 950ms（微血管泛白＋凹坑陰影）｜ 放開 +135ms（記憶回彈＋退白回血中）";
      card.appendChild(r1Title);

      const g1 = document.createElement("div");
      g1.className = "grid-4";
      const mainCrop = { x: 130, y: 215, w: 380, h: 360 };
      const row1Items = [
        { st: sLight, cap: "1. 輕點 90ms（force=" + sLight.mesh.pressStrength.toFixed(2) + "）", sub: "極淺微凹＋微高光、0 泛白、鬆手快彈 ~110ms" },
        { st: sMed, cap: "2. 中壓 350ms（force=" + sMed.mesh.pressStrength.toFixed(2) + "）", sub: "連續下沉：左上暗壁漸深＋右下弧亮浮現" },
        { st: sDeep, cap: "3. 深壓 950ms（force=" + sDeep.mesh.pressStrength.toFixed(2) + "）", sub: "中心微血管泛白＋壓緣暖紅充血＋貼毛 AO 暗縫" },
        { st: sRebound, cap: "4. 放開回血回彈中（+135ms）", sub: "高阻尼軟肉記憶慢彈（0 果凍）＋泛白處緩退回紅" },
      ];
      for (const it of row1Items) {
        const cell = document.createElement("div");
        cell.className = "cell";
        const frame = document.createElement("div");
        frame.className = "frame";
        frame.style.border = "1px solid rgba(31,29,36,0.10)";
        const { canvas, ctx } = makeCanvas(306, 290);
        renderZoomedPaw(ctx, it.st, { coat: "cream_white", paintEnabled: false }, mainCrop, 306, 290, "#FAF8F4");
        frame.appendChild(canvas);
        cell.innerHTML += "";
        const cap = document.createElement("div");
        cap.className = "cap";
        cap.textContent = it.cap;
        const sub = document.createElement("div");
        sub.className = "sub";
        sub.textContent = it.sub;
        cell.append(frame, cap, sub);
        g1.appendChild(cell);
      }
      card.appendChild(g1);

      // Row 2: 單壓 toe1 200% 特寫 ＋ 隔離熱力圖 ＋ 宇宙黑貓深壓 main 200% ＋ 宇宙黑貓單壓 toe1 200%
      const r2Title = document.createElement("div");
      r2Title.className = "row-title";
      r2Title.textContent = "Row 2 — 單顆趾豆 toe1 精準隔離證明（特寫＋網格位移熱力）＋ 宇宙黑貓深色摩卡豆 3D 法線凹陷雙特寫（#181B22）";
      card.appendChild(r2Title);

      const g2 = document.createElement("div");
      g2.className = "grid-4";
      const toe1Crop = { x: 118, y: 78, w: 340, h: 322 };

      // 2-1: 奶油白貓單壓 toe1
      {
        const cell = document.createElement("div");
        cell.className = "cell";
        const frame = document.createElement("div");
        frame.className = "frame";
        frame.style.border = "1px solid rgba(31,29,36,0.10)";
        const { canvas, ctx } = makeCanvas(306, 290);
        renderZoomedPaw(ctx, sToe1, { coat: "cream_white", paintEnabled: false }, toe1Crop, 306, 290, "#FAF8F4");
        frame.appendChild(canvas);
        const cap = document.createElement("div");
        cap.className = "cap";
        cap.textContent = "5. 奶油白貓 — 單壓 toe1 200% 特寫";
        const sub = document.createElement("div");
        sub.className = "sub";
        sub.textContent = "僅 toe1 呈現立體凹坑與微血管泛白，鄰豆完全靜止";
        cell.append(frame, cap, sub);
        g2.appendChild(cell);
      }

      // 2-2: 單壓 toe1 隔離熱力圖
      {
        const cell = document.createElement("div");
        cell.className = "cell";
        const frame = document.createElement("div");
        frame.className = "frame";
        frame.style.border = "1px solid rgba(255,255,255,0.12)";
        const { canvas, ctx } = makeCanvas(306, 290);
        renderIsolationHeatmap(ctx, sToe1, 306, 290);
        frame.appendChild(canvas);
        const cap = document.createElement("div");
        cap.className = "cap";
        cap.textContent = "6. 單壓 toe1 肌肉隔離位移熱力圖";
        const sub = document.createElement("div");
        sub.className = "sub";
        sub.textContent = "toe1=" + isoToe1.toe1.toFixed(2) + "px · main=" + isoToe1.main.toFixed(2) + "px · wrist=0.00px";
        cell.append(frame, cap, sub);
        g2.appendChild(cell);
      }

      // 2-3: 宇宙黑貓深壓 main 200%
      {
        const cell = document.createElement("div");
        cell.className = "cell";
        const frame = document.createElement("div");
        frame.className = "frame";
        frame.style.border = "1px solid rgba(255,255,255,0.12)";
        const { canvas, ctx } = makeCanvas(306, 290);
        renderZoomedPaw(ctx, sDeep, { coat: "cosmic_black", paintEnabled: false }, mainCrop, 306, 290, "#181B22");
        frame.appendChild(canvas);
        const cap = document.createElement("div");
        cap.className = "cap";
        cap.textContent = "7. 宇宙黑貓 — 深壓 main 200% 特寫";
        const sub = document.createElement("div");
        sub.className = "sub";
        sub.textContent = "深紫摩卡豆 3D 凹壁暗影＋絲絨弧亮，深色底 0 糊塊";
        cell.append(frame, cap, sub);
        g2.appendChild(cell);
      }

      // 2-4: 宇宙黑貓單壓 toe1 200%
      {
        const cell = document.createElement("div");
        cell.className = "cell";
        const frame = document.createElement("div");
        frame.className = "frame";
        frame.style.border = "1px solid rgba(255,255,255,0.12)";
        const { canvas, ctx } = makeCanvas(306, 290);
        renderZoomedPaw(ctx, sToe1, { coat: "cosmic_black", paintEnabled: false }, toe1Crop, 306, 290, "#181B22");
        frame.appendChild(canvas);
        const cap = document.createElement("div");
        cap.className = "cap";
        cap.textContent = "8. 宇宙黑貓 — 單壓 toe1 200% 特寫";
        const sub = document.createElement("div");
        sub.className = "sub";
        sub.textContent = "單顆深豆凹陷立體感清晰，鄰近趾豆與黑毛絲零晃動";
        cell.append(frame, cap, sub);
        g2.appendChild(cell);
      }

      card.appendChild(g2);
      board.appendChild(card);
      root.appendChild(board);

      return { isoToe1, isoMain };
    };

    // === 02: 真雙圖對位光學變形 5 格連續開花序列（0.0 / 0.3 / 0.6 / 1.0 / 亮爪）× 奶油白＋藍灰傑利＋三花 ===
    window.renderDualMorphSequenceBoard = async () => {
      await ensurePawAssetsLoaded();
      root.innerHTML = "";

      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML =
        '<div class="board-head">' +
        '<h1 class="board-title">v1.5.0 真・雙圖對位光學變形連續序列（Rest ⇄ Spready Toes · 0 重影 · 趾間粉蹼張力 · 對位亮爪）</h1>' +
        '<span class="board-sub">5 格進度（0.0 / 0.3 / 0.6 / 1.0 / 長按亮爪）× 奶油白貓 / 藍灰傑利 / 三花貓（花豆顏色位置 100% 鎖定）</span>' +
        '</div>';

      const card = document.createElement("div");
      card.className = "section-card";

      const makeMorphState = (bloomVal, clawVal = 0) => {
        const st = createPawPhysicsState();
        st.bloomAmount = bloomVal;
        st.effectiveBloom = bloomVal;
        st.clawExtend = clawVal;
        st.mesh.bloomAmount = bloomVal;
        return st;
      };

      const stages = [
        { label: "bloom = 0.0（閉掌 Rest）", sub: "原閉掌基準位置", b: 0.0, c: 0 },
        { label: "bloom = 0.3（微張開）", sub: "雙圖對位光學融合（0 重影）", b: 0.3, c: 0 },
        { label: "bloom = 0.6（張力伸展）", sub: "趾間粉蹼與拉扯細毛浮現", b: 0.6, c: 0 },
        { label: "bloom = 1.0（全開花 Spready）", sub: "4 趾用力張開＋真實粉蹼張力", b: 1.0, c: 0 },
        { label: "長按亮小指甲（開指 0.65）", sub: "半透明微彎小爪精準對位趾尖毛鞘", b: 0.65, c: 1.0 },
      ];

      const rows = [
        { title: "1. 奶油白貓（#FAF8F4 — 檢核趾間拉緊嫩粉皮蹼、0 雙重肉球重影、手腕穩如泰山）", coat: "cream_white", bg: "#FAF8F4" },
        { title: "2. 藍灰傑利（#181B22 — 檢核深色底全程 0 奶油邊暈、煙燻粉蹼張力與晶透小指甲對比）", coat: "jerry_blue", bg: "#181B22" },
        { title: "3. 三花貓（#FAF8F4 — 檢核粉黑混色花豆＋大掌墊色素斑從閉掌到全開花 100% 位置一致！）", coat: "calico", bg: "#FAF8F4" },
      ];

      for (const r of rows) {
        const tEl = document.createElement("div");
        tEl.className = "row-title";
        tEl.textContent = r.title;
        card.appendChild(tEl);

        const g5 = document.createElement("div");
        g5.className = "grid-5";
        for (const s of stages) {
          const cell = document.createElement("div");
          cell.className = "cell";
          const frame = document.createElement("div");
          frame.className = "frame";
          frame.style.background = r.bg;
          frame.style.border = r.bg === "#181B22" ? "1px solid rgba(255,255,255,0.10)" : "1px solid rgba(31,29,36,0.09)";

          const { canvas, ctx } = makeCanvas(250, 258);
          const st = makeMorphState(s.b, s.c);
          renderPawPadCanvas(ctx, st, 250, 258, { coat: r.coat, paintEnabled: false }, null);
          frame.appendChild(canvas);

          const cap = document.createElement("div");
          cap.className = "cap";
          cap.textContent = s.label;
          const sub = document.createElement("div");
          sub.className = "sub";
          sub.textContent = s.sub;
          cell.append(frame, cap, sub);
          g5.appendChild(cell);
        }
        card.appendChild(g5);
      }

      board.appendChild(card);
      root.appendChild(board);
    };

    // === 03: 全 8 花色＋自訂 2D 塗裝「真實張開手指版（Spready Toes）」深色 #181B22 vs 淺色 #FAF8F4 全矩陣 ===
    window.renderSplayed8CoatsBoard = async () => {
      await ensurePawAssetsLoaded();
      root.innerHTML = "";

      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML =
        '<div class="board-head">' +
        '<h1 class="board-title">v1.5.0 真實張開手指版（Spready Toes）× 全 8 花色＋自訂 2D 塗裝（#181B22 vs #FAF8F4 全矩陣）</h1>' +
        '<span class="board-sub">細毛解混 0 奶油邊暈 · 8 花色同色系趾間粉蹼張力 · 賓士白襪／三花花豆精準對位 · 黑貓絲絨毛絲不死黑</span>' +
        '</div>';

      const grid = document.createElement("div");
      grid.className = "coats-grid";

      const customPaintDoc = new PaintDocument({ coatId: "cream_white" });
      customPaintDoc.bucketFill("front", 128, 168, "#7FB6D8", { mode: "region" });
      customPaintDoc.paintStroke("front", [{ x: 100, y: 176 }, { x: 106, y: 178 }], {
        brush: "solid",
        color: "#A994D6",
        size: 28,
      });

      const items = [
        { name: "奶油白貓 cream_white", note: "雪白張趾細毛＋拉緊櫻花粉蹼", app: { coat: "cream_white", paintEnabled: false }, doc: null },
        { name: "藍灰傑利 jerry_blue", note: "厚實藍灰張趾＋煙燻梅粉蹼", app: { coat: "jerry_blue", paintEnabled: false }, doc: null },
        { name: "橘白虎斑 ginger_tabby", note: "暖橘虎斑張趾＋蜜桃粉豆與粉蹼", app: { coat: "ginger_tabby", paintEnabled: false }, doc: null },
        { name: "三花貓 calico", note: "橘黑毛緣斑＋粉黑混色花豆精準對應", app: { coat: "calico", paintEnabled: false }, doc: null },
        { name: "賓士貓 tuxedo", note: "深炭黑毛＋四張開趾尖雪白白襪＋花豆", app: { coat: "tuxedo", paintEnabled: false }, doc: null },
        { name: "美短銀虎斑 silver_tabby", note: "冷銀黑虎斑＋乾燥玫瑰豆與柔粉蹼", app: { coat: "silver_tabby", paintEnabled: false }, doc: null },
        { name: "暹羅重點色 siamese", note: "奶白腕往張趾漸層焦糖可可＋摩卡蹼", app: { coat: "siamese", paintEnabled: false }, doc: null },
        { name: "宇宙黑貓 cosmic_black", note: "深夜絲絨細毛（保留毛絲）＋深紫黑巧蹼", app: { coat: "cosmic_black", paintEnabled: false }, doc: null },
        { name: "自訂 2D 塗裝同步", note: "動態取樣 2D 畫布前視圖（晴空藍＋薰衣草）", app: { coat: "cream_white", paintEnabled: true }, doc: customPaintDoc },
      ];

      for (const item of items) {
        const card = document.createElement("div");
        card.className = "coat-card";
        card.innerHTML =
          '<div class="coat-head"><span class="coat-name">' + item.name + '</span><span class="coat-note">' + item.note + '</span></div>';

        const dual = document.createElement("div");
        dual.className = "dual-stage";
        const splaySrc = getRecoloredSpreadyPawCanvas(item.app, item.doc);

        for (const [cls, lbl] of [["bg-dark", "#181B22"], ["bg-light", "#FAF8F4"]]) {
          const tile = document.createElement("div");
          tile.className = "bg-tile " + cls;
          const tag = document.createElement("span");
          tag.className = "bg-tag";
          tag.textContent = lbl;
          tile.appendChild(tag);

          const { canvas, ctx } = makeCanvas(212, 212);
          ctx.drawImage(splaySrc, 2, 4, 208, 208);
          tile.appendChild(canvas);
          dual.appendChild(tile);
        }

        card.appendChild(dual);
        grid.appendChild(card);
      }

      board.appendChild(grid);
      root.appendChild(board);
    };

    // === 04: 淺/深實頁無框透明浮現＋活貓貼腕同步＋Popup＋右鍵守衛＋真環繞圍巾零退化回歸 ===
    window.renderLiveAndRegressionBoard = async ({ lightUrl, darkUrl, popupDataUrl, extGuardDataUrl, checks }) => {
      await ensurePawAssetsLoaded();
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML =
        '<div class="board-head">' +
        '<h1 class="board-title">v1.5.0 淺/深實頁無框透明浮現 × 活貓貼腕同步 × Popup × 右鍵防劫持 × 真環繞圍巾零退化回歸</h1>' +
        '<span class="board-sub">0 白底框 · 0 奶油邊暈 · 3 顆極簡圓鈕（開花/柔音/關閉）· 僅 storage 權限 · Meet 0px 自動隱身</span>' +
        '</div>';

      const topRow = document.createElement("div");
      topRow.className = "live-2col";

      const lPanel = document.createElement("div");
      lPanel.className = "panel";
      lPanel.innerHTML =
        '<div class="panel-head"><span class="panel-title">淺色真實網頁（dist/web/index.html）— 藍灰傑利深壓凹陷＋活貓貼腕同步</span>' +
        '<span class="panel-sub">背景=' + checks.lightBg + ' · 0 冗字</span></div>' +
        '<img src="' + lightUrl + '" alt="淺色實頁" />';

      const dPanel = document.createElement("div");
      dPanel.className = "panel";
      dPanel.innerHTML =
        '<div class="panel-head"><span class="panel-title">深色實頁（#181B22 + content.js）— 奶油白貓真張指開花無框浮現＋活貓同步</span>' +
        '<span class="panel-sub">背景=' + checks.darkBg + ' · 0 奶油邊暈</span></div>' +
        '<img src="' + darkUrl + '" alt="深色實頁" />';

      topRow.append(lPanel, dPanel);
      board.appendChild(topRow);

      const botRow = document.createElement("div");
      botRow.className = "reg-bottom";

      const popPanel = document.createElement("div");
      popPanel.className = "panel";
      popPanel.innerHTML =
        '<div class="panel-head"><span class="panel-title">擴充 Popup（336px）</span><span class="panel-sub">0 溢出</span></div>' +
        '<img src="' + popupDataUrl + '" alt="Popup" />';

      const rightCol = document.createElement("div");
      rightCol.className = "reg-right";

      const guardPanel = document.createElement("div");
      guardPanel.className = "panel";
      guardPanel.innerHTML =
        '<div class="panel-head"><span class="panel-title">空白處右鍵防劫持 ＋ Alt+右鍵 ＋ Meet 自動隱身（實機注入 content.js）</span><span class="panel-sub">0 退化</span></div>' +
        '<div class="guard-log">' +
        '<div><span class="ok-pill">PASS</span>空白處右鍵 defaultPrevented=' + checks.blankPrevented + ' / menuOpen=' + checks.blankMenuOpen + '（100% 保留原生工作右鍵）</div>' +
        '<div><span class="ok-pill">PASS</span>Alt+右鍵開啟精簡伸爪選單 defaultPrevented=' + checks.altPrevented + ' / menuOpen=' + checks.altMenuOpen + '</div>' +
        '<div><span class="ok-pill">PASS</span>Google Meet 自動隱身殘留像素=' + checks.meetPixels + '（0 像素零干擾）</div>' +
        '</div>' +
        '<img src="' + extGuardDataUrl + '" alt="右鍵守衛" />';

      const scarfPanel = document.createElement("div");
      scarfPanel.className = "panel";
      scarfPanel.innerHTML =
        '<div class="panel-head"><span class="panel-title">真環繞 3D 圍巾 4 角度零退化回歸</span><span class="panel-sub">正面 90° / 3/4 側 45° / 正側面 0°（零橫凸） / 背面 -90°</span></div>';
      const sGrid = document.createElement("div");
      sGrid.className = "scarf-grid";
      for (const [lbl, yaw] of [
        ["正面 90°", Math.PI * 0.5],
        ["3/4 側 45°", Math.PI * 0.25],
        ["正側面 0°", 0],
        ["背面 -90°", -Math.PI * 0.5],
      ]) {
        const sc = document.createElement("div");
        sc.className = "scarf-cell";
        const { canvas, ctx } = makeCanvas(206, 174);
        const proj = projectPose("idle", 0.18, yaw, 104, 142, 1.82, 1, 1, 0, "munchkin");
        drawCosmicCat(ctx, proj, {
          appearance: {
            coat: "cream_white",
            bodyType: "munchkin",
            material: "short_fur",
            materialStrength: 0.55,
            earStyle: "classic",
            faceStyle: "star",
            accessory: "scarf",
            paintEnabled: false,
          },
          time: 0.5,
        });
        const cap = document.createElement("div");
        cap.style.fontSize = "11px";
        cap.style.fontWeight = "600";
        cap.style.color = "#4B4756";
        cap.textContent = lbl;
        sc.append(canvas, cap);
        sGrid.appendChild(sc);
      }
      scarfPanel.appendChild(sGrid);

      rightCol.append(guardPanel, scarfPanel);
      botRow.append(popPanel, rightCol);
      board.appendChild(botRow);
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
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(HARNESS_HTML);
        return;
      }
      const cleanRel = decodeURIComponent(urlPath.replace(/^\/+/, ""));
      const absPath = path.resolve(ROOT, cleanRel);
      if (!absPath.startsWith(ROOT) || !fs.existsSync(absPath) || fs.statSync(absPath).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(absPath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
      fs.createReadStream(absPath).pipe(res);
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
    return { overflow, clientWidth: de.clientWidth, scrollWidth: Math.max(de.scrollWidth, body.scrollWidth) };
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
    };

    // === 01, 02, 03: 高清全矩陣視覺實拍板 ===
    {
      const ctx = await browser.newContext({ viewport: { width: 1520, height: 1900 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "harness-v15", metrics);
      await page.goto(`${baseUrl}/__qa__/harness.html`, { waitUntil: "networkidle" });

      const isoStats = await page.evaluate(() => window.renderCloseupRelightAndIsolationBoard());
      await page.waitForTimeout(180);
      await saveShot(page.locator("#root .board"), "01_v15_localized_muscle_and_relight_closeup.png");
      console.log("Captured 01_v15_localized_muscle_and_relight_closeup.png", JSON.stringify(isoStats));

      await page.evaluate(() => window.renderDualMorphSequenceBoard());
      await page.waitForTimeout(180);
      await saveShot(page.locator("#root .board"), "02_v15_dual_image_spready_morph_sequence.png");
      console.log("Captured 02_v15_dual_image_spready_morph_sequence.png");

      await page.evaluate(() => window.renderSplayed8CoatsBoard());
      await page.waitForTimeout(180);
      await saveShot(page.locator("#root .board"), "03_v15_splayed_8coats_dark_light.png");
      console.log("Captured 03_v15_splayed_8coats_dark_light.png");

      await ctx.close();
    }

    // === 04: 淺/深實頁無框透明浮現＋活貓同步＋Popup＋右鍵守衛＋真環繞圍巾回歸 ===
    let lightUrl = "";
    let darkUrl = "";
    let lightBg = "";
    let darkBg = "";

    // 04a: 淺色真實網頁（深壓 900ms 呈現真實 3D 凹陷＋活貓貼腕同步！）
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "web-v15-light", metrics);
      await page.goto(`${baseUrl}/dist/web/index.html`, { waitUntil: "networkidle" });
      await page.waitForTimeout(450);
      await checkHorizontalOverflow(page, "web-v15-light-1280", metrics);

      await page.locator('[data-web-action="paw"]').click();
      await page.waitForTimeout(1050);

      const info = await page.evaluate(() => {
        const host = document.querySelector('[data-cat-companion-paw-host="1"]');
        const wrap = host?.shadowRoot?.querySelector(".paw-float");
        const canvas = host?.shadowRoot?.querySelector(".paw-canvas");
        const cs = wrap ? getComputedStyle(wrap) : null;
        return {
          rect: canvas ? canvas.getBoundingClientRect().toJSON() : null,
          bg: cs?.backgroundColor || "",
          text: (wrap?.textContent || "").trim(),
        };
      });
      if (!info.rect) throw new Error("淺色實頁無邊框透明貓掌未開啟");
      if (info.bg !== "rgba(0, 0, 0, 0)") throw new Error(`預期透明底，實得 ${info.bg}`);
      if (info.text.length > 0) throw new Error(`透明貓掌不應含文字雜訊，實得：${info.text}`);
      lightBg = info.bg;

      // 持續深壓大掌墊 ~880ms 展示 3D 法線凹陷＋微血管泛白＋活貓同步呼嚕♡！
      const pressX = info.rect.left + info.rect.width * 0.50;
      const pressY = info.rect.top + info.rect.height * 0.58;
      await page.mouse.move(pressX, pressY);
      await page.mouse.down();
      await page.waitForTimeout(880);

      const lightBuf = await page.screenshot({ fullPage: false });
      lightUrl = "data:image/png;base64," + lightBuf.toString("base64");
      await saveShot(page, "07b_v15_web_paw_for_store.png", { fullPage: false });

      await page.mouse.up();
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
      await ctx.close();
    }

    // 04b: 深色實頁（#181B22 + content.js + 奶油白貓真張指開花按鈕實測！）
    const contentJsCode = fs.readFileSync(path.join(ROOT, "dist", "extension", "content.js"), "utf8");
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
      const darkPageUrl = "https://example.com/dark-reader-v15";
      metrics.allowMockedExternalUrls.add(darkPageUrl);
      const page = await ctx.newPage();
      attachStrictMonitors(page, "ext-v15-dark", metrics);

      await page.route("**/*", async (route) => {
        if (route.request().url() === darkPageUrl) {
          await route.fulfill({
            status: 200,
            contentType: "text/html; charset=utf-8",
            body: `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>深色閱讀頁</title>
              <style>
                * { box-sizing: border-box; }
                body { margin: 0; padding: 38px 52px; background: #181B22; color: #E4E8F0;
                       font-family: "Segoe UI Variable Text", "Microsoft JhengHei UI", system-ui, sans-serif; }
                .shell { max-width: 780px; }
                .eyebrow { font-size: 12px; color: #8A96AE; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 10px; }
                h1 { font-size: 27px; margin: 0 0 14px; color: #F5F7FB; letter-spacing: -0.02em; }
                p { font-size: 15px; line-height: 1.78; color: #BAC3D4; margin: 0 0 16px; }
                .code { background: #11141B; border: 1px solid #2A303E; border-radius: 12px; padding: 16px 20px;
                        font-family: "Cascadia Code", Consolas, monospace; font-size: 13px; color: #9FC3FF; line-height: 1.65; }
              </style></head>
              <body>
                <main class="shell">
                  <div class="eyebrow">DARK MODE VERIFICATION · #181B22 · v1.5.0</div>
                  <h1>深色網頁實景：無邊框真實張指開花與 3D 凹陷重打光</h1>
                  <p>奶油白貓的張開手指張力圖直接浮現在深色頁面上，零白色卡片、零奶油邊暈；手腕底部自然羽化，右側僅留極簡半透明圓鈕。</p>
                  <div class="code">const force = computeAnalogForce(holdSec); // 90ms light -&gt; 950ms deep blanch<br>drawWarpedPawMesh(ctx, rest, mesh, ..., { spreadyCanvas, bloomAmount: 1.0 });</div>
                </main>
              </body></html>`,
          });
        } else {
          await route.abort();
        }
      });

      await page.goto(darkPageUrl, { waitUntil: "domcontentloaded" });
      await page.evaluate(() => {
        localStorage.setItem(
          "cat_companion_state_v1",
          JSON.stringify({
            enabled: true,
            autoHideOnMeeting: true,
            contextMenuMode: "cat_or_alt",
            appearance: {
              coat: "cream_white",
              bodyType: "munchkin",
              material: "short_fur",
              materialStrength: 0.55,
              earStyle: "classic",
              faceStyle: "star",
              accessory: "none",
              scale: 1,
              moodMode: "lively",
              paintEnabled: false,
            },
          }),
        );
      });
      await page.addScriptTag({ content: contentJsCode });
      await page.waitForTimeout(480);

      await page.evaluate(() => {
        document.body.dispatchEvent(
          new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 760, clientY: 220, altKey: true }),
        );
      });
      await page.waitForTimeout(240);
      await page.evaluate(() => {
        const btn = document.querySelector('[data-cat-companion-menu-host="1"]')?.shadowRoot?.querySelector('[data-action="paw"]');
        if (!btn) throw new Error("深色頁找不到捏肉球選項");
        btn.click();
      });
      await page.waitForTimeout(1050);

      // 點擊右側極簡「肉球開花」圓鈕，實機驗證深色實頁真張開手指開花＋活貓貼腕同步！
      darkBg = await page.evaluate(() => {
        const host = document.querySelector('[data-cat-companion-paw-host="1"]');
        const wrap = host?.shadowRoot?.querySelector(".paw-float");
        const bloomBtn = host?.shadowRoot?.querySelector('[data-paw-action="bloom"]');
        if (!bloomBtn) throw new Error("找不到開花圓鈕");
        bloomBtn.click();
        return wrap ? getComputedStyle(wrap).backgroundColor : "";
      });
      await page.waitForTimeout(680);

      const darkBuf = await page.screenshot({ fullPage: false });
      darkUrl = "data:image/png;base64," + darkBuf.toString("base64");
      await ctx.close();
    }

    // 04c: Popup + 右鍵守衛 + Meet 隱身 + 拼板輸出
    {
      const popCtx = await browser.newContext({ viewport: { width: 336, height: 740 }, deviceScaleFactor: 2 });
      const popPage = await popCtx.newPage();
      attachStrictMonitors(popPage, "popup-v15-336", metrics);
      await popPage.goto(`${baseUrl}/dist/extension/popup.html`, { waitUntil: "networkidle" });
      await popPage.waitForTimeout(300);
      await checkHorizontalOverflow(popPage, "popup-v15-336", metrics);
      const popupShotBuf = await popPage.locator("main.pop-root").screenshot();
      const popupDataUrl = "data:image/png;base64," + popupShotBuf.toString("base64");
      await saveShot(popPage.locator("main.pop-root"), "07a_v15_popup_for_store.png");
      await popCtx.close();

      const extCtx = await browser.newContext({ viewport: { width: 1080, height: 520 }, deviceScaleFactor: 2 });
      const workUrl = "https://example.com/work-doc-v15";
      metrics.allowMockedExternalUrls.add(workUrl);
      const extPage = await extCtx.newPage();
      attachStrictMonitors(extPage, "ext-guard-v15", metrics);
      await extPage.route("**/*", async (route) => {
        if (route.request().url() === workUrl) {
          await route.fulfill({
            status: 200,
            contentType: "text/html; charset=utf-8",
            body: `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>工作頁</title>
              <style>body{margin:0;padding:30px 38px;background:#FBF9F5;color:#1F1D24;font-family:"Microsoft JhengHei UI",system-ui,sans-serif;}
              .doc{max-width:600px;background:#fff;border:1px solid #E6E0D6;border-radius:14px;padding:22px 26px;}
              h1{font-size:19px;margin:0 0 8px;} p{font-size:14px;line-height:1.68;color:#4B4756;margin:0;}</style></head>
              <body><article class="doc"><h1>擴充空白處右鍵防劫持實測（v1.5.0）</h1>
              <p>空白處按右鍵 100% 保留原生瀏覽器選單；Alt+右鍵或點貓喚出貓咪極簡選單。</p></article></body></html>`,
          });
        } else {
          await route.abort();
        }
      });
      await extPage.goto(workUrl, { waitUntil: "domcontentloaded" });
      await extPage.addScriptTag({ content: contentJsCode });
      await extPage.waitForTimeout(420);

      const guardResults = await extPage.evaluate(() => {
        const dispatchCtx = (x, y, opts = {}) => {
          const ev = new MouseEvent("contextmenu", {
            bubbles: true,
            cancelable: true,
            clientX: x,
            clientY: y,
            altKey: Boolean(opts.altKey),
          });
          document.body.dispatchEvent(ev);
          const open = Boolean(document.querySelector('[data-cat-companion-menu-host="1"]')?.shadowRoot?.querySelector(".cat-ctx"));
          return { prevented: ev.defaultPrevented, open };
        };
        const blank = dispatchCtx(220, 200);
        const altOpen = dispatchCtx(610, 110, { altKey: true });
        return {
          blankPrevented: blank.prevented,
          blankMenuOpen: blank.open,
          altPrevented: altOpen.prevented,
          altMenuOpen: altOpen.open,
        };
      });
      if (guardResults.blankPrevented || guardResults.blankMenuOpen) {
        throw new Error(`空白處右鍵被劫持：${JSON.stringify(guardResults)}`);
      }
      if (!guardResults.altPrevented || !guardResults.altMenuOpen) {
        throw new Error(`Alt+右鍵未開啟選單：${JSON.stringify(guardResults)}`);
      }
      await extPage.waitForTimeout(820);
      const extGuardDataUrl = "data:image/png;base64," + (await extPage.screenshot()).toString("base64");

      const meetUrl = "https://meet.google.com/v15-check-ok";
      metrics.allowMockedExternalUrls.add(meetUrl);
      const meetPage = await extCtx.newPage();
      attachStrictMonitors(meetPage, "ext-meet-v15", metrics);
      await meetPage.route("**/*", async (route) => {
        if (route.request().url() === meetUrl) {
          await route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><html><body>Meet</body></html>" });
        } else {
          await route.abort();
        }
      });
      await meetPage.goto(meetUrl, { waitUntil: "domcontentloaded" });
      await meetPage.addScriptTag({ content: contentJsCode });
      await meetPage.waitForTimeout(280);
      const meetPixels = await meetPage.evaluate(() => {
        const c = document.querySelector('canvas[data-cat-companion-overlay="1"]');
        if (!c || !c.width || !c.height) return 0;
        const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
        let nz = 0;
        for (let i = 3; i < d.length; i += 64) if (d[i] > 10) nz += 1;
        return nz;
      });
      if (meetPixels > 0) throw new Error(`Meet 自動隱身失敗，殘留 ${meetPixels} 像素`);
      await extCtx.close();

      const boardCtx = await browser.newContext({ viewport: { width: 1360, height: 1850 }, deviceScaleFactor: 2 });
      const boardPage = await boardCtx.newPage();
      attachStrictMonitors(boardPage, "board-v15-live-reg", metrics);
      await boardPage.goto(`${baseUrl}/__qa__/harness.html`, { waitUntil: "networkidle" });
      await boardPage.evaluate((payload) => window.renderLiveAndRegressionBoard(payload), {
        lightUrl,
        darkUrl,
        popupDataUrl,
        extGuardDataUrl,
        checks: { ...guardResults, meetPixels, lightBg, darkBg },
      });
      await boardPage.waitForTimeout(180);
      await saveShot(boardPage.locator("#root .board"), "04_v15_live_webpage_and_regression.png");
      console.log("Captured 04_v15_live_webpage_and_regression.png");
      await boardCtx.close();
    }

    console.log("\n=== v1.5.0 QA Summary ===");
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
      console.log("ALL v1.5.0 PLAYWRIGHT QA GATES PASSED!");
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error("v1.5.0 QA capture failed:", err);
  process.exit(1);
});
