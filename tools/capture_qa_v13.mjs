// 管什麼：v1.3.0 全矩陣視覺與實機互動驗收腳本（真環繞 3D 圍巾 4 角度、4 花色肉球×4 物理觸感階段、實頁肉掌揉捏＋活貓同步反應、貼玻璃壓扁擊掌與淡霧掌印＋極簡右鍵選單、Popup＋右鍵守衛＋4 配件回歸）。
// 誰呼叫：`node tools/capture_qa_v13.mjs`（可設環境變數 `QA_MIRROR_DIR` 鏡像至指定輸出目錄）。
// 關鍵數值：強制 0 console.error、0 pageerror、0 外部請求、0 水平溢出，輸出 5 張高解析驗證圖至 qa_proof_v13/。

import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "qa_proof_v13");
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
<title>Cat Companion v1.3 Full-Matrix QA Harness</title>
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
  }
  .m-head-4,
  .m-row-4 {
    display: grid;
    grid-template-columns: 162px repeat(4, 240px);
    gap: 12px;
    align-items: center;
  }
  .grid-4 {
    display: grid;
    grid-template-columns: repeat(4, 276px);
    gap: 14px;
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
    font-size: 14.5px;
    font-weight: 700;
    color: #1F1D24;
  }
  .row-note {
    font-size: 11px;
    color: #6B6573;
    line-height: 1.42;
  }
  .cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }
  .cell canvas {
    border-radius: 14px;
    background: radial-gradient(circle at 50% 56%, #FCFBF8 0%, #EFEAE0 100%);
    display: block;
  }
  .cell-paw canvas {
    border-radius: 20px;
    background: radial-gradient(circle at 50% 42%, #FFFFFF 0%, #F4EFE7 100%);
    border: 1px solid rgba(31, 29, 36, 0.08);
  }
  .cell-cap {
    font-size: 12px;
    font-weight: 700;
    color: #1F1D24;
  }
  .cell-sub {
    font-size: 11px;
    color: #6B6573;
    text-align: center;
  }
  .split-2 {
    display: grid;
    grid-template-columns: 600px 600px;
    gap: 18px;
    align-items: start;
  }
  .split-ext {
    display: grid;
    grid-template-columns: 368px 832px;
    gap: 18px;
    align-items: start;
  }
  .panel {
    background: #FFFFFF;
    border-radius: 16px;
    border: 1px solid rgba(31, 29, 36, 0.08);
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .panel img {
    width: 100%;
    height: auto;
    border-radius: 10px;
    border: 1px solid rgba(31, 29, 36, 0.10);
    display: block;
  }
  .glass-pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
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
    import { projectPose } from "/src/core/rig.js";
    import { drawCosmicCat } from "/src/core/renderer.js";
    import {
      createPawPhysicsState,
      drawGlassHighFive,
      pointerDownPaw,
      pointerMovePaw,
      renderPawPadCanvas,
      stepPawPhysics,
      triggerSpreadyToes,
    } from "/src/core/pawPad.js";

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

    // 01: 真環繞 3D 圍巾 4 角度 200% 大特寫（純白 / 藍灰 / 長毛 ＋ 朝左 180° 與標準腿壓力檢核）
    window.renderScarfWrapBoard = () => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML =
        '<div class="board-head">' +
        '<h1 class="board-title">v1.3.0 真環繞 3D 圍巾 × 4 角度 200% 特寫驗收</h1>' +
        '<span class="board-sub">後頸繞層（主體前）＋前頸貼合環繞層（主體後）＋自然向下垂墜巾尾 · 0° 側面零橫凸</span>' +
        '</div>';

      const box = document.createElement("div");
      box.className = "matrix-box";
      const cols = [
        { title: "正面 90°（偏左胸自然微垂）", yaw: Math.PI * 0.5, cx: 0.5 },
        { title: "3/4 側 45°（順肩貼胸下垂）", yaw: Math.PI * 0.25, cx: 0.52 },
        { title: "正側面 0°（後頸繞到前頸下垂）", yaw: 0, cx: 0.53 },
        { title: "背面 -90°（完整後頸環繞＋微露尾）", yaw: -Math.PI * 0.5, cx: 0.5 },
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

      const rows = [
        { name: "奶油白貓 · 短毛", note: "白毛對比度最高：檢驗 0° 側面貼頸、無紅舌橫凸、貼紙白邊完整", coat: "cream_white", mat: "short_fur", str: 0.55 },
        { name: "藍灰傑利 · 短毛", note: "預設主角：檢驗前後雙層立體陰影、3D 旋轉金條紋與下巴淨空", coat: "jerry_blue", mat: "short_fur", str: 0.55 },
        { name: "藍灰傑利 · 蓬鬆長毛", note: "高風險疊加：長毛圍脖＋真環繞圍巾自然融合不破圖", coat: "jerry_blue", mat: "long_fur", str: 0.78 },
      ];

      for (const r of rows) {
        const row = document.createElement("div");
        row.className = "m-row-4";
        const lbl = document.createElement("div");
        lbl.className = "row-lbl";
        lbl.innerHTML = '<span class="row-name">' + r.name + '</span><span class="row-note">' + r.note + '</span>';
        row.appendChild(lbl);

        for (const c of cols) {
          const cell = document.createElement("div");
          cell.className = "cell";
          const { canvas, ctx, w, h } = createHiDpiCanvas(240, 232);
          const proj = projectPose("idle", 0.18, c.yaw, w * c.cx, h * 0.82, 2.34, 1, 1, 0, "munchkin");
          drawCosmicCat(ctx, proj, {
            appearance: {
              coat: r.coat,
              bodyType: "munchkin",
              material: r.mat,
              materialStrength: r.str,
              earStyle: "classic",
              faceStyle: "star",
              accessory: "scarf",
              paintEnabled: false,
            },
            time: 0.5,
          });
          cell.appendChild(canvas);
          row.appendChild(cell);
        }
        box.appendChild(row);
      }
      board.appendChild(box);

      // 額外檢核列：180° 朝左正側面 / 3/4 背側 -135° / 標準腿 0° 漫步 / 黑貓 45°
      const extraBox = document.createElement("div");
      extraBox.className = "matrix-box";
      extraBox.innerHTML = '<div class="sec-title">360° 補角與體型壓力複檢（朝左 180° / 背側 -135° / 標準腿漫步 0° / 宇宙黑貓 45°）</div>';
      const eRow = document.createElement("div");
      eRow.className = "m-row-4";
      const eLbl = document.createElement("div");
      eLbl.className = "row-lbl";
      eLbl.innerHTML = '<span class="row-name">進階補角</span><span class="row-note">確保 360° 任意角度與漫步骨架移動時圍巾零穿幫</span>';
      eRow.appendChild(eLbl);

      const extras = [
        { cap: "白貓 · 朝左正側面 180°", coat: "cream_white", body: "munchkin", clip: "idle", yaw: Math.PI, cx: 0.47 },
        { cap: "白貓 · 3/4 背側 -135°", coat: "cream_white", body: "munchkin", clip: "idle", yaw: -Math.PI * 0.75, cx: 0.48 },
        { cap: "藍灰 · 標準腿漫步 0°", coat: "jerry_blue", body: "standard", clip: "walk", yaw: 0, cx: 0.52 },
        { cap: "宇宙黑貓 · 45° 側視", coat: "cosmic_black", body: "munchkin", clip: "idle", yaw: Math.PI * 0.25, cx: 0.52 },
      ];
      for (const ex of extras) {
        const cell = document.createElement("div");
        cell.className = "cell";
        const { canvas, ctx, w, h } = createHiDpiCanvas(240, 218);
        const proj = projectPose(ex.clip, 0.2, ex.yaw, w * ex.cx, h * 0.84, 2.18, 1, 1, 0, ex.body);
        drawCosmicCat(ctx, proj, {
          appearance: {
            coat: ex.coat,
            bodyType: ex.body,
            material: "short_fur",
            materialStrength: 0.55,
            earStyle: "classic",
            faceStyle: "star",
            accessory: "scarf",
            paintEnabled: false,
          },
          time: 0.5,
        });
        cell.appendChild(canvas);
        const cap = document.createElement("span");
        cap.className = "cell-cap";
        cap.textContent = ex.cap;
        cell.appendChild(cap);
        eRow.appendChild(cell);
      }
      extraBox.appendChild(eRow);
      board.appendChild(extraBox);
      root.appendChild(board);
    };

    // 02: 4 花色真實肉球色盤 ＋ 4 階段高肉感軟 Q 物理特寫（自然 / 局部凹陷＋側邊鼓脹 / 肉球開花 / 長按亮出小指甲）
    window.renderSquishyPawBoard = () => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML =
        '<div class="board-head">' +
        '<h1 class="board-title">v1.3.0 高肉感軟 Q 貓肉掌 · 4 代表花色色盤 × 4 階段物理變形特寫</h1>' +
        '<span class="board-sub">16+4×12 控制點彈簧曲線 · 體積守恆鼓脹 · 指腹凹窩與次表面暖紅 · 肉球開花 ±18° · 圓頭小指甲</span>' +
        '</div>';

      // 上區：4 代表花色
      const palBox = document.createElement("div");
      palBox.className = "matrix-box";
      palBox.innerHTML = '<div class="sec-title">① 4 種代表花色真實肉球與毛皮包裹感（含三花混色花豆與長毛細柔趾間毛）</div>';
      const pGrid = document.createElement("div");
      pGrid.className = "grid-4";
      const palCases = [
        { cap: "奶油白貓 · 櫻花粉豆", sub: "cream_white · 溫潤櫻花粉＋絲絨高光", app: { coat: "cream_white", material: "short_fur" } },
        { cap: "藍灰傑利 · 煙燻梅粉", sub: "jerry_blue · 經典英短煙燻梅粉肉球", app: { coat: "jerry_blue", material: "fluffy" } },
        { cap: "三花貓 · 粉黑混色花豆", sub: "calico · 不對稱橘黑毛斑＋粉黑花豆", app: { coat: "calico", material: "short_fur" } },
        { cap: "宇宙黑貓 · 摩卡＋長毛趾間毛", sub: "cosmic_black + long_fur · 暖紫光澤＋細柔趾間毛", app: { coat: "cosmic_black", material: "long_fur" } },
      ];
      for (const pc of palCases) {
        const cell = document.createElement("div");
        cell.className = "cell cell-paw";
        const { canvas, ctx, w, h } = createHiDpiCanvas(276, 286);
        const st = createPawPhysicsState();
        stepPawPhysics(st, 0.016);
        renderPawPadCanvas(ctx, st, w, h, pc.app, null);
        cell.appendChild(canvas);
        const c1 = document.createElement("span");
        c1.className = "cell-cap";
        c1.textContent = pc.cap;
        const c2 = document.createElement("span");
        c2.className = "cell-sub";
        c2.textContent = pc.sub;
        cell.append(c1, c2);
        pGrid.appendChild(cell);
      }
      palBox.appendChild(pGrid);
      board.appendChild(palBox);

      // 下區：4 階段真實觸感物理（以奶油白貓櫻花粉豆呈現最高肉感對比！）
      const phyBox = document.createElement("div");
      phyBox.className = "matrix-box";
      phyBox.innerHTML = '<div class="sec-title">② 4 階段真實軟 Q 觸感物理實拍（自然飽滿 → 局部凹陷＋側邊鼓脹 → 肉球開花 → 長按亮出圓頭小指甲）</div>';
      const fGrid = document.createElement("div");
      fGrid.className = "grid-4";

      // Stage 1: Rest
      const stRest = createPawPhysicsState();
      stepPawPhysics(stRest, 0.016);

      // Stage 2: Deep Press + Drag Knead (凹陷＋體積守恆側邊鼓脹＋連動推擠 4 趾)
      const stSquish = createPawPhysicsState();
      pointerDownPaw(stSquish, stSquish.palm.cx + 12, stSquish.palm.cy - 4);
      for (let i = 0; i < 22; i += 1) {
        if (i >= 5 && i <= 14) {
          pointerMovePaw(stSquish, stSquish.palm.cx + 12 + (i - 5) * 1.4, stSquish.palm.cy - 4 + (i - 5) * 0.7, 0.016);
        }
        stepPawPhysics(stSquish, 0.016);
      }

      // Stage 3: Spready Toes（肉球開花 ±18° + 微紅趾縫 + 呼嚕柔光環）
      const stBloom = createPawPhysicsState();
      triggerSpreadyToes(stBloom, 2.2);
      for (let i = 0; i < 26; i += 1) stepPawPhysics(stBloom, 0.016);

      // Stage 4: Long Press > 1.35s（亮出可愛圓頭半透明小指甲＋整掌微縮抗議）
      const stClaw = createPawPhysicsState();
      pointerDownPaw(stClaw, stClaw.toes[1].cx, stClaw.toes[1].cy);
      for (let i = 0; i < 102; i += 1) stepPawPhysics(stClaw, 0.016);

      const phyCases = [
        { cap: "1. 自然飽滿", sub: "3D 圓潤脂肪墊與絲絨柔光", state: stRest },
        { cap: "2. 按壓凹陷＋側邊鼓脹", sub: "指腹深陷凹窩＋充血暖紅＋四趾連動外推", state: stSquish },
        { cap: "3. 肉球開花 Spready Toes", sub: "四趾扇形外撐 ±18°＋微紅趾縫＋呼嚕柔波", state: stBloom },
        { cap: "4. 長按 >1.35s 亮小指甲", sub: "220ms 微顫後彈出圓頭小指甲＋微縮抗議", state: stClaw },
      ];
      const demoApp = { coat: "cream_white", material: "fluffy" };
      for (const pc of phyCases) {
        const cell = document.createElement("div");
        cell.className = "cell cell-paw";
        const { canvas, ctx, w, h } = createHiDpiCanvas(276, 286);
        renderPawPadCanvas(ctx, pc.state, w, h, demoApp, null);
        cell.appendChild(canvas);
        const c1 = document.createElement("span");
        c1.className = "cell-cap";
        c1.textContent = pc.cap;
        const c2 = document.createElement("span");
        c2.className = "cell-sub";
        c2.textContent = pc.sub;
        cell.append(c1, c2);
        fGrid.appendChild(cell);
      }
      phyBox.appendChild(fGrid);
      board.appendChild(phyBox);
      root.appendChild(board);
    };

    // 04: 貼玻璃壓扁擊掌（壓扁瞬間＋淡霧掌印）＋ 瘦身後極簡右鍵選單實拍
    window.renderHighFiveAndMenuBoard = (payload) => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML =
        '<div class="board-head">' +
        '<h1 class="board-title">v1.3.0 貼玻璃壓扁擊掌（含淡霧掌印）＋ 瘦身後極簡右鍵選單實拍</h1>' +
        '<span class="board-sub">雙擊貓咪或右鍵「擊掌」貼玻壓扁 0.55s 後留 1.2s 淡霧掌印 · 全介面去冗字改用微符號</span>' +
        '</div>';

      const split = document.createElement("div");
      split.className = "split-2";

      // 左卡：貼玻璃擊掌 2 階段（0.32s 貼玻壓扁特寫 ＋ 0.98s 收回淡霧掌印特寫）
      const pLeft = document.createElement("div");
      pLeft.className = "panel";
      pLeft.innerHTML = '<div class="sec-title">① 貼玻璃壓扁擊掌 2 階段實拍（壓扁貼玻面積膨脹 → 收回後 1.2s 淡霧掌印）</div>';
      const pair = document.createElement("div");
      pair.className = "glass-pair";

      const renderGlassPhase = (tVal, capText, subText, coatId) => {
        const box = document.createElement("div");
        box.className = "cell";
        const { canvas, ctx, w, h } = createHiDpiCanvas(280, 290);
        // 模擬半透明網頁內容隔著螢幕玻璃的清透背景
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, "#E8EEF7");
        bg.addColorStop(1, "#DFE5EF");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        // 淡淡網頁卡片線條讓「貼在玻璃上」的透明視角一目了然
        ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
        ctx.beginPath();
        ctx.roundRect(18, 22, w - 36, 94, 12);
        ctx.roundRect(18, 132, w - 36, 136, 12);
        ctx.fill();
        ctx.fillStyle = "rgba(92, 104, 128, 0.18)";
        ctx.fillRect(34, 42, 120, 12);
        ctx.fillRect(34, 64, 192, 8);
        ctx.fillRect(34, 80, 165, 8);
        ctx.fillRect(34, 154, 148, 10);
        ctx.fillRect(34, 176, 200, 8);
        ctx.fillRect(34, 192, 180, 8);

        drawGlassHighFive(ctx, { x: w * 0.5, y: h * 0.54, t: tVal, totalDur: 1.92, tilt: -0.08, scale: 1.06 }, { coat: coatId }, null);
        box.appendChild(canvas);
        const c1 = document.createElement("span");
        c1.className = "cell-cap";
        c1.textContent = capText;
        const c2 = document.createElement("span");
        c2.className = "cell-sub";
        c2.textContent = subText;
        box.append(c1, c2);
        return box;
      };

      pair.append(
        renderGlassPhase(0.32, "貼玻壓扁瞬間 (t=0.32s)", "肉球膨脹密合光圈＋玻璃反光", "jerry_blue"),
        renderGlassPhase(1.02, "收回後淡霧掌印 (t=1.02s)", "溫熱水氣淡霧掌印自然消散", "jerry_blue"),
      );
      pLeft.appendChild(pair);

      // 下方附上真實網頁擊掌截圖實證
      const imgLiveHf = document.createElement("img");
      imgLiveHf.src = payload.liveHighFiveDataUrl;
      pLeft.appendChild(imgLiveHf);

      // 右卡：瘦身後極簡右鍵選單實拍
      const pRight = document.createElement("div");
      pRight.className = "panel";
      pRight.innerHTML = '<div class="sec-title">② 瘦身後極簡右鍵伸爪選單（含「捏肉球」「擊掌」與極簡微符號 ♡/✦）</div>';
      const imgMenu = document.createElement("img");
      imgMenu.src = payload.menuDataUrl;
      pRight.appendChild(imgMenu);

      split.append(pLeft, pRight);
      board.appendChild(split);
      root.appendChild(board);
    };

    // 05: 擴充 Popup ＋ 空白處右鍵防劫持守衛 ＋ 4 配件回歸
    window.renderExtGuardAndRegressionBoard = (payload) => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML =
        '<div class="board-head">' +
        '<h1 class="board-title">v1.3.0 擴充 Popup ＋ 右鍵守衛實測 ＋ 4 款配件零退化回歸</h1>' +
        '<span class="board-sub">Popup 新增捏肉球／擊掌快觸發並瘦身文案 · 空白處不劫持工作右鍵 · Meet 0px 隱身</span>' +
        '</div>';

      const split = document.createElement("div");
      split.className = "split-ext";

      const pLeft = document.createElement("div");
      pLeft.className = "panel";
      pLeft.innerHTML = '<div class="sec-title">① 擴充 Popup 336px（含捏肉球／擊掌）</div>';
      const imgPop = document.createElement("img");
      imgPop.src = payload.popupDataUrl;
      pLeft.appendChild(imgPop);

      const pRight = document.createElement("div");
      pRight.className = "panel";
      pRight.innerHTML = '<div class="sec-title">② 真實 content.js 注入網頁實測：空白處原生放行 ＋ Alt+右鍵開極簡選單</div>';
      const imgExt = document.createElement("img");
      imgExt.src = payload.extGuardDataUrl;
      const logDiv = document.createElement("div");
      logDiv.className = "guard-log";
      logDiv.innerHTML =
        '<div><span class="ok-pill">PASS</span>空白處右鍵（cat_or_alt）：defaultPrevented = ' + payload.checks.blankPrevented + '，選單開啟 = ' + payload.checks.blankMenuOpen + '</div>' +
        '<div><span class="ok-pill">PASS</span>點貓右鍵：defaultPrevented = ' + payload.checks.catPrevented + '，選單開啟 = ' + payload.checks.catMenuOpen + '</div>' +
        '<div><span class="ok-pill">PASS</span>Alt+右鍵：defaultPrevented = ' + payload.checks.altPrevented + '，選單開啟 = ' + payload.checks.altMenuOpen + '</div>' +
        '<div><span class="ok-pill">PASS</span>Google Meet 自動隱身：nonZeroPixels = ' + payload.checks.meetPixels + '</div>';
      pRight.append(imgExt, logDiv);

      split.append(pLeft, pRight);
      board.appendChild(split);

      // 下區：4 配件 45° 回歸複檢（bow / scarf / glasses / halo）
      const regBox = document.createElement("div");
      regBox.className = "matrix-box";
      regBox.innerHTML = '<div class="sec-title">③ 4 款配件回歸總檢（領結 / 真環繞圍巾 / 酷墨鏡 / 土星環 · 45° 側視）</div>';
      const rGrid = document.createElement("div");
      rGrid.className = "grid-4";
      const accs = [
        { id: "bow", name: "小領結 (bow)", coat: "cream_white" },
        { id: "scarf", name: "真環繞圍巾 (scarf)", coat: "cream_white" },
        { id: "glasses", name: "酷墨鏡 (glasses)", coat: "jerry_blue" },
        { id: "halo", name: "土星環 (halo)", coat: "jerry_blue" },
      ];
      for (const a of accs) {
        const cell = document.createElement("div");
        cell.className = "cell";
        const { canvas, ctx, w, h } = createHiDpiCanvas(266, 200);
        const proj = projectPose("idle", 0.18, Math.PI * 0.25, w * 0.52, h * 0.84, 2.02, 1, 1, 0, "munchkin");
        drawCosmicCat(ctx, proj, {
          appearance: {
            coat: a.coat,
            bodyType: "munchkin",
            material: "short_fur",
            materialStrength: 0.55,
            earStyle: "classic",
            faceStyle: "star",
            accessory: a.id,
            paintEnabled: false,
          },
          time: 0.8,
        });
        cell.appendChild(canvas);
        const cap = document.createElement("span");
        cap.className = "cell-cap";
        cap.textContent = a.name;
        cell.appendChild(cap);
        rGrid.appendChild(cell);
      }
      regBox.appendChild(rGrid);
      board.appendChild(regBox);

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

    // === 01 & 02: Harness 高清特寫矩陣（真環繞圍巾 4 角度 ＋ 軟 Q 貓肉掌 4 花色×4 物理） ===
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 1800 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "harness-v13", metrics);
      await page.goto(`${baseUrl}/__qa__/harness.html`, { waitUntil: "networkidle" });

      await page.evaluate(() => window.renderScarfWrapBoard());
      await page.waitForTimeout(160);
      await saveShot(page.locator("#root .board"), "01_v13_scarf_true_wrap_4angles.png");
      console.log("Captured 01_v13_scarf_true_wrap_4angles.png");

      await page.evaluate(() => window.renderSquishyPawBoard());
      await page.waitForTimeout(160);
      await saveShot(page.locator("#root .board"), "02_v13_squishy_paw_palettes_and_physics.png");
      console.log("Captured 02_v13_squishy_paw_palettes_and_physics.png");

      await ctx.close();
    }

    // === 03: 真實網頁互動實拍（肉掌打開＋按壓揉捏中＋旁邊活貓同步瞇眼臉紅反應，零冗字無遮擋） ===
    let menuDataUrl = "";
    let liveHighFiveDataUrl = "";
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "web-v13-live-paw", metrics);
      await page.goto(`${baseUrl}/dist/web/index.html`, { waitUntil: "networkidle" });
      await page.waitForTimeout(420);
      await checkHorizontalOverflow(page, "web-v13-1280", metrics);

      // 點擊 Hero「捏肉球」按鈕喚出毛玻璃肉掌舞台並讓活貓跑來旁邊坐定
      await page.locator('[data-web-action="paw"]').click();
      await page.waitForTimeout(900);

      const pawBox = await page.evaluate(() => {
        const host = document.querySelector('[data-cat-companion-paw-host="1"]');
        const canvas = host?.shadowRoot?.querySelector(".paw-canvas");
        const btns = host?.shadowRoot?.querySelectorAll(".paw-ico-btn")?.length || 0;
        const text = (host?.shadowRoot?.querySelector(".paw-card")?.textContent || "").trim();
        return {
          rect: canvas ? canvas.getBoundingClientRect().toJSON() : null,
          btnCount: btns,
          text,
        };
      });
      if (!pawBox.rect) throw new Error("肉掌互動舞台未正確開啟");
      if (pawBox.text.length > 0) throw new Error(`肉掌舞台不應含冗餘文字，實得：${pawBox.text}`);

      // 真實按下滑鼠在大掌墊並小幅拖曳揉捏，捕捉活貓同步瞇眼臉紅＋♡＋軟 Q 肉掌凹陷鼓脹瞬間！
      const pressX = pawBox.rect.left + pawBox.rect.width * 0.54;
      const pressY = pawBox.rect.top + pawBox.rect.height * 0.65;
      await page.mouse.move(pressX, pressY);
      await page.mouse.down();
      await page.mouse.move(pressX + 10, pressY + 4, { steps: 6 });
      await page.waitForTimeout(420);

      await saveShot(page, "03_v13_paw_pad_live_cat_sync.png", { fullPage: false });
      await saveShot(page, "07b_v13_web_paw_for_store.png", { fullPage: false });
      console.log("Captured 03_v13_paw_pad_live_cat_sync.png");

      await page.mouse.up();
      await page.keyboard.press("Escape");
      await page.waitForTimeout(220);

      // 驗證 Esc 確實關閉肉掌舞台
      const pawClosed = await page.evaluate(
        () => !document.querySelector('[data-cat-companion-paw-host="1"]')?.shadowRoot?.querySelector(".paw-card"),
      );
      if (!pawClosed) throw new Error("按 Esc 後肉掌舞台未關閉");

      // 捕捉真實網頁「擊掌」貼玻璃壓扁瞬間
      await page.locator('[data-web-action="highfive"]').click();
      await page.waitForTimeout(300);
      const hfBuf = await page.screenshot({ fullPage: false });
      liveHighFiveDataUrl = "data:image/png;base64," + hfBuf.toString("base64");
      await page.waitForTimeout(1750);

      // 捕捉瘦身後極簡右鍵選單（於清透留白處觸發右鍵＋hover「捏肉球」看極簡 ♡ 微符號）
      await page.mouse.click(480, 265, { button: "right" });
      await page.waitForTimeout(1100);
      const pawItemRect = await page.evaluate(() => {
        const root = document.querySelector('[data-cat-companion-menu-host="1"]')?.shadowRoot;
        const btn = root?.querySelector('[data-action="paw"]');
        return btn ? btn.getBoundingClientRect().toJSON() : null;
      });
      if (!pawItemRect) throw new Error("右鍵選單缺少「捏肉球」選項");
      await page.mouse.move(pawItemRect.left + pawItemRect.width * 0.5, pawItemRect.top + pawItemRect.height * 0.5);
      await page.waitForTimeout(320);

      const menuBuf = await page.screenshot({ fullPage: false });
      menuDataUrl = "data:image/png;base64," + menuBuf.toString("base64");
      await page.keyboard.press("Escape");
      await ctx.close();
    }

    // === 04: 合成貼玻璃壓扁擊掌＋極簡右鍵選單 ===
    {
      const ctx = await browser.newContext({ viewport: { width: 1360, height: 960 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "board-highfive-menu", metrics);
      await page.goto(`${baseUrl}/__qa__/harness.html`, { waitUntil: "networkidle" });
      await page.evaluate((payload) => window.renderHighFiveAndMenuBoard(payload), { liveHighFiveDataUrl, menuDataUrl });
      await page.waitForTimeout(160);
      await saveShot(page.locator("#root .board"), "04_v13_glass_highfive_and_menu.png");
      console.log("Captured 04_v13_glass_highfive_and_menu.png");
      await ctx.close();
    }

    // === 05: 擴充 Popup ＋ 空白處右鍵防劫持守衛 ＋ 4 配件回歸 ===
    {
      const popCtx = await browser.newContext({ viewport: { width: 336, height: 740 }, deviceScaleFactor: 2 });
      const popPage = await popCtx.newPage();
      attachStrictMonitors(popPage, "popup-v13-336", metrics);
      await popPage.goto(`${baseUrl}/dist/extension/popup.html`, { waitUntil: "networkidle" });
      await popPage.waitForTimeout(320);
      await checkHorizontalOverflow(popPage, "popup-v13-336", metrics);

      const hasPawBtn = await popPage.locator('[data-action="paw"]').count();
      const hasHfBtn = await popPage.locator('[data-action="highfive"]').count();
      if (!hasPawBtn || !hasHfBtn) throw new Error("Popup 缺少捏肉球或擊掌按鈕");

      const popupShotBuf = await popPage.locator("main.pop-root").screenshot();
      const popupDataUrl = "data:image/png;base64," + popupShotBuf.toString("base64");
      await saveShot(popPage.locator("main.pop-root"), "07a_v13_popup_for_store.png");
      await popCtx.close();

      // 真實注入 dist/extension/content.js 驗證右鍵守衛與 Meet 自動隱身
      const contentJsCode = fs.readFileSync(path.join(ROOT, "dist", "extension", "content.js"), "utf8");
      const extCtx = await browser.newContext({ viewport: { width: 1120, height: 680 }, deviceScaleFactor: 2 });
      const workUrl = "https://example.com/work-doc-v13";
      metrics.allowMockedExternalUrls.add(workUrl);
      const extPage = await extCtx.newPage();
      attachStrictMonitors(extPage, "ext-content-guard-v13", metrics);
      await extPage.route("**/*", async (route) => {
        if (route.request().url() === workUrl) {
          await route.fulfill({
            status: 200,
            contentType: "text/html; charset=utf-8",
            body: `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>工作頁</title>
              <style>body{margin:0;padding:38px 44px;background:#FBF9F5;color:#1F1D24;font-family:"Microsoft JhengHei UI",system-ui,sans-serif;}
              .doc{max-width:660px;background:#fff;border:1px solid #E6E0D6;border-radius:14px;padding:26px 30px;}
              h1{font-size:21px;margin:0 0 10px;} p{font-size:14px;line-height:1.7;color:#4B4756;margin:0 0 10px;}</style></head>
              <body><article class="doc"><h1>擴充右鍵保護守衛實測</h1>
              <p>空白處按右鍵保留瀏覽器原生選單；右鍵點貓或 Alt+右鍵喚出精簡貓咪選單。</p></article></body></html>`,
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
            shiftKey: Boolean(opts.shiftKey),
          });
          document.body.dispatchEvent(ev);
          const open = Boolean(document.querySelector('[data-cat-companion-menu-host="1"]')?.shadowRoot?.querySelector(".cat-ctx"));
          return { prevented: ev.defaultPrevented, open };
        };

        const blank = dispatchCtx(240, 220);
        const onCat = dispatchCtx(window.innerWidth - 88, window.innerHeight - 66);
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        const altOpen = dispatchCtx(620, 155, { altKey: true });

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
      if (!guardResults.catPrevented || !guardResults.catMenuOpen || !guardResults.altPrevented || !guardResults.altMenuOpen) {
        throw new Error(`點貓或 Alt+右鍵未正確開啟選單：${JSON.stringify(guardResults)}`);
      }

      await extPage.waitForTimeout(950);
      const extShotBuf = await extPage.screenshot();
      const extGuardDataUrl = "data:image/png;base64," + extShotBuf.toString("base64");

      // Meet 自動隱身驗證
      const meetUrl = "https://meet.google.com/v13-check-ok";
      metrics.allowMockedExternalUrls.add(meetUrl);
      const meetPage = await extCtx.newPage();
      attachStrictMonitors(meetPage, "ext-meet-hide-v13", metrics);
      await meetPage.route("**/*", async (route) => {
        if (route.request().url() === meetUrl) {
          await route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><html><body>Meet</body></html>" });
        } else {
          await route.abort();
        }
      });
      await meetPage.goto(meetUrl, { waitUntil: "domcontentloaded" });
      await meetPage.addScriptTag({ content: contentJsCode });
      await meetPage.waitForTimeout(320);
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

      // 合成 05_v13_ext_guard_and_regression.png
      const boardCtx = await browser.newContext({ viewport: { width: 1360, height: 1120 }, deviceScaleFactor: 2 });
      const boardPage = await boardCtx.newPage();
      attachStrictMonitors(boardPage, "board-ext-regression", metrics);
      await boardPage.goto(`${baseUrl}/__qa__/harness.html`, { waitUntil: "networkidle" });
      await boardPage.evaluate((payload) => window.renderExtGuardAndRegressionBoard(payload), {
        popupDataUrl,
        extGuardDataUrl,
        checks: { ...guardResults, meetPixels },
      });
      await boardPage.waitForTimeout(160);
      await saveShot(boardPage.locator("#root .board"), "05_v13_ext_guard_and_regression.png");
      console.log("Captured 05_v13_ext_guard_and_regression.png");
      await boardCtx.close();
    }

    console.log("\n=== v1.3.0 QA Summary ===");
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
      console.log("ALL v1.3.0 PLAYWRIGHT QA GATES PASSED!");
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error("v1.3.0 QA capture failed:", err);
  process.exit(1);
});
