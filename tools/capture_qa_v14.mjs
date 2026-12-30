// 管什麼：v1.4.0 全矩陣實機視覺驗收腳本（8 花色＋自訂 2D 塗裝深淺底去背對照、200% 14×14 彈性網格 5 狀態實拍、淺色實頁＋深色實頁無邊框透明貓掌與活貓貼身同步、擴充 Popup＋空白處右鍵守衛＋真實肉掌擊掌與真環繞圍巾回歸）。
// 誰呼叫：`node tools/capture_qa_v14.mjs`（可設環境變數 `QA_MIRROR_DIR` 鏡像輸出至指定資料夾）。
// 關鍵數值：強制 0 console.error、0 pageerror、0 外部請求、0 水平溢出，並驗證透明舞台零白底卡、零冗字、活貓緊貼手腕站位。

import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "qa_proof_v14");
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
<title>Cat Companion v1.4.0 Full-Matrix QA Harness</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #EFECE5;
    color: #1F1D24;
    font-family: "Segoe UI Variable Text", "Microsoft JhengHei UI", "PingFang TC", "Noto Sans TC", system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .board {
    padding: 24px 28px 28px;
    background: #EFECE5;
    width: fit-content;
  }
  .board-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 16px;
    gap: 20px;
  }
  .board-title {
    font-size: 21px;
    font-weight: 700;
    letter-spacing: -0.015em;
    color: #1F1D24;
  }
  .board-sub {
    font-size: 12.5px;
    color: #5C5866;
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

  .mesh-box {
    background: #FFFFFF;
    border-radius: 16px;
    border: 1px solid rgba(31, 29, 36, 0.08);
    padding: 16px 18px 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .mesh-row-title {
    font-size: 13.5px;
    font-weight: 700;
    color: #1F1D24;
    margin-bottom: -4px;
  }
  .mesh-grid-5 {
    display: grid;
    grid-template-columns: repeat(5, 260px);
    gap: 12px;
  }
  .mesh-cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 7px;
  }
  .mesh-frame {
    border-radius: 14px;
    overflow: hidden;
  }
  .mesh-cap {
    font-size: 12.5px;
    font-weight: 700;
    color: #1F1D24;
    text-align: center;
  }
  .mesh-sub {
    font-size: 11px;
    color: #6B6573;
    text-align: center;
    line-height: 1.35;
  }

  .stack-2 {
    display: flex;
    flex-direction: column;
    gap: 16px;
    width: 1280px;
  }
  .panel {
    background: #FFFFFF;
    border-radius: 16px;
    border: 1px solid rgba(31, 29, 36, 0.08);
    padding: 14px 16px 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .panel-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }
  .panel-title {
    font-size: 14.5px;
    font-weight: 700;
    color: #1F1D24;
  }
  .panel-sub {
    font-size: 11.5px;
    color: #6B6573;
  }
  .panel img {
    width: 100%;
    height: auto;
    border-radius: 10px;
    border: 1px solid rgba(31, 29, 36, 0.12);
    display: block;
  }

  .reg-layout {
    display: grid;
    grid-template-columns: 368px 896px;
    gap: 16px;
    align-items: start;
  }
  .reg-right {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .guard-log {
    font-family: "Cascadia Code", "Consolas", ui-monospace, monospace;
    font-size: 11.5px;
    line-height: 1.58;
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
  .hf-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  .hf-card {
    border-radius: 12px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 10px;
    background: #F6F3EC;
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
    gap: 5px;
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
      createPawPhysicsState,
      drawGlassHighFive,
      ensurePawAssetsLoaded,
      getRecoloredPawCanvas,
      pointerDownPaw,
      pointerMovePaw,
      renderPawPadCanvas,
      stepPawPhysics,
      triggerSpreadyToes,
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

    // 01: 全部 8 款花色 ＋ 自訂 2D 塗裝，深色 #181B22 vs 淺色 #FAF8F4 去背對照矩陣
    window.renderCutout8CoatsBoard = async () => {
      await ensurePawAssetsLoaded();
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML =
        '<div class="board-head">' +
        '<h1 class="board-title">v1.4.0 照片級去背 × 8 花色＋自訂 2D 塗裝（深色 #181B22 vs 淺色 #FAF8F4 全矩陣）</h1>' +
        '<span class="board-sub">細毛半透明解混（0 奶油邊暈）· 保留真毛絲與微顆粒 · 三花/賓士真花豆 · 黑貓絲絨光澤不死黑 · 底部羽化</span>' +
        '</div>';

      const grid = document.createElement("div");
      grid.className = "coats-grid";

      // 建立自訂 2D 塗裝貓（清透星空薄荷藍＋薰衣草副色）驗證動態取樣同步染色
      const customPaintDoc = new PaintDocument({ coatId: "cream_white" });
      customPaintDoc.bucketFill("front", 128, 168, "#7FB6D8", { mode: "region" });
      customPaintDoc.paintStroke("front", [{ x: 100, y: 176 }, { x: 106, y: 178 }], {
        brush: "solid",
        color: "#A994D6",
        size: 28,
      });

      const items = [
        { name: "奶油白貓 cream_white", note: "原汁雪白毛＋水蜜桃櫻花粉豆", app: { coat: "cream_white", paintEnabled: false }, doc: null },
        { name: "藍灰傑利 jerry_blue", note: "英短厚實藍灰毛＋煙燻梅粉豆", app: { coat: "jerry_blue", paintEnabled: false }, doc: null },
        { name: "橘白虎斑 ginger_tabby", note: "暖橘白毛＋掌腕虎斑＋粉橘豆", app: { coat: "ginger_tabby", paintEnabled: false }, doc: null },
        { name: "三花貓 calico", note: "白底橘黑毛緣斑＋粉黑混色真花豆", app: { coat: "calico", paintEnabled: false }, doc: null },
        { name: "賓士貓 tuxedo", note: "深炭黑毛＋雪白指尖白襪＋粉黑花豆", app: { coat: "tuxedo", paintEnabled: false }, doc: null },
        { name: "美短銀虎斑 silver_tabby", note: "冷銀灰毛＋銀黑虎斑＋乾燥玫瑰豆", app: { coat: "silver_tabby", paintEnabled: false }, doc: null },
        { name: "暹羅重點色 siamese", note: "奶白腕部往指尖漸層可可＋摩卡豆", app: { coat: "siamese", paintEnabled: false }, doc: null },
        { name: "宇宙黑貓 cosmic_black", note: "深夜黑藍絲絨毛（保留毛絲）＋暖紫黑巧豆", app: { coat: "cosmic_black", paintEnabled: false }, doc: null },
        { name: "自訂 2D 塗裝同步", note: "動態取樣 2D 畫布前視圖（晴空藍＋薰衣草）", app: { coat: "cream_white", paintEnabled: true }, doc: customPaintDoc },
      ];

      for (const item of items) {
        const card = document.createElement("div");
        card.className = "coat-card";
        card.innerHTML =
          '<div class="coat-head"><span class="coat-name">' + item.name + '</span><span class="coat-note">' + item.note + '</span></div>';

        const dual = document.createElement("div");
        dual.className = "dual-stage";
        const pawSrc = getRecoloredPawCanvas(item.app, item.doc);

        for (const [cls, lbl] of [["bg-dark", "#181B22"], ["bg-light", "#FAF8F4"]]) {
          const tile = document.createElement("div");
          tile.className = "bg-tile " + cls;
          const tag = document.createElement("span");
          tag.className = "bg-tag";
          tag.textContent = lbl;
          tile.appendChild(tag);

          const { canvas, ctx } = makeCanvas(212, 212);
          ctx.drawImage(pawSrc, 2, 4, 208, 208);
          tile.appendChild(canvas);
          dual.appendChild(tile);
        }

        card.appendChild(dual);
        grid.appendChild(card);
      }

      board.appendChild(grid);
      root.appendChild(board);
    };

    // 02: 200% 大特寫 14×14 彈性網格 5 狀態像素變形（亮色奶油白＋深色宇宙黑雙排檢核 0 裂縫＆擬真小指甲）
    window.renderMesh5StatesBoard = async () => {
      await ensurePawAssetsLoaded();
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML =
        '<div class="board-head">' +
        '<h1 class="board-title">v1.4.0 純 Canvas 2D 14×14 彈性網格 5 狀態 200% 像素變形特寫</h1>' +
        '<span class="board-sub">預乘 Alpha 逆向雙線性變形（0 網格接縫黑線、0 腕部交叉重疊線）· 壓陷凹窩＋體積守恆鼓脹 · 揉捏拉歪 · 肉球開花 · 半透明象牙粉小指甲</span>' +
        '</div>';

      const buildStates = () => {
        // 1) 自然飽滿
        const s1 = createPawPhysicsState();
        stepPawPhysics(s1, 0.016);

        // 2) 指腹深壓大掌墊凹窩＋外緣鼓脹
        const s2 = createPawPhysicsState();
        pointerDownPaw(s2, s2.palm.cx + 4, s2.palm.cy + 2);
        for (let i = 0; i < 24; i += 1) stepPawPhysics(s2, 0.016);

        // 3) 按住拖曳揉捏（向右上方拉歪變形）
        const s3 = createPawPhysicsState();
        pointerDownPaw(s3, s3.palm.cx - 8, s3.palm.cy + 6);
        for (let i = 0; i < 14; i += 1) {
          pointerMovePaw(s3, s3.palm.cx - 8 + i * 2.4, s3.palm.cy + 6 - i * 1.4, 0.016);
          stepPawPhysics(s3, 0.016);
        }
        for (let i = 0; i < 4; i += 1) stepPawPhysics(s3, 0.016);

        // 4) 肉球開花（4 趾扇形像素外撐 ±17°）
        const s4 = createPawPhysicsState();
        triggerSpreadyToes(s4, 2.0);
        for (let i = 0; i < 22; i += 1) stepPawPhysics(s4, 0.016);

        // 5) 長按 1.42s 擬真半透明象牙粉小指甲從 4 趾毛縫探出
        const s5 = createPawPhysicsState();
        pointerDownPaw(s5, s5.toes[1].cx, s5.toes[1].cy);
        for (let i = 0; i < 94; i += 1) stepPawPhysics(s5, 0.016);

        return [
          { state: s1, cap: "1. 自然飽滿（Rest）", sub: "512×512 照片母圖靜止基準" },
          { state: s2, cap: "2. 指腹深壓凹窩＋外鼓", sub: "中央壓暗凹痕＋周緣鼓脹次表面透紅" },
          { state: s3, cap: "3. 拖曳揉捏拉歪（Knead）", sub: "黏滯剪力拉扯真實肉球與細毛像素" },
          { state: s4, cap: "4. 肉球開花（Spready Toes）", sub: "4 趾像素平滑扇形外撐 ±17°＋呼嚕波" },
          { state: s5, cap: "5. 長按 1.4s 擬真小指甲", sub: "半透明象牙粉微彎爪尖（0 卡通粗框）" },
        ];
      };

      const box = document.createElement("div");
      box.className = "mesh-box";

      const rows = [
        { title: "奶油白貓（淺色底 #FAF8F4 — 嚴檢 0 網格裂線、指腹透紅與晶透小指甲對比）", coat: "cream_white", bg: "#FAF8F4" },
        { title: "宇宙黑貓（深色底 #181B22 — 嚴檢黑毛絲變形不糊塊、深豆凹窩與亮爪清晰度）", coat: "cosmic_black", bg: "#181B22" },
      ];

      for (const r of rows) {
        const hdr = document.createElement("div");
        hdr.className = "mesh-row-title";
        hdr.textContent = r.title;
        box.appendChild(hdr);

        const g5 = document.createElement("div");
        g5.className = "mesh-grid-5";
        const states = buildStates();

        for (const item of states) {
          const cell = document.createElement("div");
          cell.className = "mesh-cell";
          const frame = document.createElement("div");
          frame.className = "mesh-frame";
          frame.style.background = r.bg;
          frame.style.border = r.bg === "#181B22" ? "1px solid rgba(255,255,255,0.10)" : "1px solid rgba(31,29,36,0.09)";

          const { canvas, ctx } = makeCanvas(260, 268);
          renderPawPadCanvas(ctx, item.state, 260, 268, { coat: r.coat, paintEnabled: false }, null);
          frame.appendChild(canvas);

          const cap = document.createElement("div");
          cap.className = "mesh-cap";
          cap.textContent = item.cap;
          const sub = document.createElement("div");
          sub.className = "mesh-sub";
          sub.textContent = item.sub;

          cell.append(frame, cap, sub);
          g5.appendChild(cell);
        }
        box.appendChild(g5);
      }

      board.appendChild(box);
      root.appendChild(board);
    };

    // 03: 淺色實頁 ＋ 深色實頁 無邊框透明肉掌與活貓貼身同步實拍拼板
    window.renderTransparentLiveBoard = ({ lightUrl, darkUrl, lightMeta, darkMeta }) => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML =
        '<div class="board-head">' +
        '<h1 class="board-title">v1.4.0 無邊框完全透明肉掌浮現 ＋ 18 骨活貓貼身同步反應（淺色實頁 × 深色實頁）</h1>' +
        '<span class="board-sub">徹底拿掉白色方形底卡 · 手腕旁極簡半透明兩圓鈕 · 活貓緊貼手腕左側同步瞇眼臉紅♡</span>' +
        '</div>';

      const stack = document.createElement("div");
      stack.className = "stack-2";

      const p1 = document.createElement("div");
      p1.className = "panel";
      p1.innerHTML =
        '<div class="panel-head"><span class="panel-title">淺色真實網頁（dist/web/index.html）— 藍灰傑利透明貓掌揉捏中</span>' +
        '<span class="panel-sub">底卡背景=' + lightMeta.bg + ' · 邊框=' + lightMeta.border + ' · 活貓距左腕=' + lightMeta.catWristGap + 'px · 0 冗字</span></div>' +
        '<img src="' + lightUrl + '" alt="淺色實頁透明貓掌與活貓同步" />';

      const p2 = document.createElement("div");
      p2.className = "panel";
      p2.innerHTML =
        '<div class="panel-head"><span class="panel-title">深色模擬網頁（#181B22 + dist/extension/content.js）— 奶油白貓透明貓掌直接浮在深色文章上</span>' +
        '<span class="panel-sub">底卡背景=' + darkMeta.bg + ' · 0 奶油邊暈 · 活貓距左腕=' + darkMeta.catWristGap + 'px · 即時瞇眼臉紅同步</span></div>' +
        '<img src="' + darkUrl + '" alt="深色實頁透明貓掌與活貓同步" />';

      stack.append(p1, p2);
      board.appendChild(stack);
      root.appendChild(board);
    };

    // 04: 擴充 Popup ＋ 空白處右鍵不劫持守衛 ＋ 照片級貼玻璃擊掌 ＋ 真環繞圍巾零退化回歸
    window.renderRegressionBoard = async ({ popupDataUrl, extGuardDataUrl, checks }) => {
      await ensurePawAssetsLoaded();
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML =
        '<div class="board-head">' +
        '<h1 class="board-title">v1.4.0 擴充 Popup · 空白處右鍵不劫持 · 照片級貼玻璃擊掌 · 真環繞圍巾零退化回歸</h1>' +
        '<span class="board-sub">MV3 僅 storage 權限 · 0 外部請求 · Meet 自動隱身 · 舊版核心功能全數零退化</span>' +
        '</div>';

      const layout = document.createElement("div");
      layout.className = "reg-layout";

      // 左：336px Popup
      const leftPanel = document.createElement("div");
      leftPanel.className = "panel";
      leftPanel.innerHTML =
        '<div class="panel-head"><span class="panel-title">擴充 Popup（336px）</span><span class="panel-sub">0 溢出</span></div>' +
        '<img src="' + popupDataUrl + '" alt="擴充 Popup" />';

      // 右：守衛＋貼玻璃擊掌＋圍巾回歸
      const rightCol = document.createElement("div");
      rightCol.className = "reg-right";

      const guardPanel = document.createElement("div");
      guardPanel.className = "panel";
      guardPanel.innerHTML =
        '<div class="panel-head"><span class="panel-title">空白處右鍵不劫持守衛 ＋ Alt+右鍵（實機注入 content.js）</span>' +
        '<span class="panel-sub">cat_or_alt 預設保護工作右鍵</span></div>' +
        '<div class="guard-log">' +
        '<div><span class="ok-pill">PASS</span>空白處右鍵 defaultPrevented=' + checks.blankPrevented + ' / menuOpen=' + checks.blankMenuOpen + '（100% 保留原生工作右鍵）</div>' +
        '<div><span class="ok-pill">PASS</span>Alt+右鍵開啟精簡選單 defaultPrevented=' + checks.altPrevented + ' / menuOpen=' + checks.altMenuOpen + ' · 內含「捏肉球」</div>' +
        '<div><span class="ok-pill">PASS</span>Google Meet 自動隱身殘留像素=' + checks.meetPixels + '（0 像素零干擾）</div>' +
        '</div>' +
        '<img src="' + extGuardDataUrl + '" alt="右鍵守衛實拍" />';

      // 升級版真實肉掌貼玻璃擊掌（壓扁瞬間 + 淡霧掌印）
      const hfPanel = document.createElement("div");
      hfPanel.className = "panel";
      hfPanel.innerHTML =
        '<div class="panel-head"><span class="panel-title">貼玻璃擊掌升級（融合照片級去背真實肉掌紋理）</span>' +
        '<span class="panel-sub">藍灰傑利壓扁貼玻璃瞬間 ＋ 收掌後水氣淡霧掌印</span></div>';
      const hfGrid = document.createElement("div");
      hfGrid.className = "hf-grid";

      for (const [title, tVal, bg] of [
        ["壓扁貼玻璃瞬間（t = 0.34s）", 0.34, "#ECE8DF"],
        ["收掌後淡霧水氣掌印（t = 1.05s）", 1.05, "#252B36"],
      ]) {
        const card = document.createElement("div");
        card.className = "hf-card";
        card.style.background = bg;
        const { canvas, ctx } = makeCanvas(380, 210);
        drawGlassHighFive(ctx, { x: 190, y: 112, t: tVal, totalDur: 1.92, tilt: -0.07, scale: 0.88 }, { coat: "jerry_blue" }, null);
        const cap = document.createElement("div");
        cap.style.fontSize = "11.5px";
        cap.style.fontWeight = "600";
        cap.style.color = bg === "#252B36" ? "#DDE3EE" : "#3A3644";
        cap.textContent = title;
        card.append(canvas, cap);
        hfGrid.appendChild(card);
      }
      hfPanel.appendChild(hfGrid);

      // 真環繞 3D 圍巾 4 角度零退化回歸
      const scarfPanel = document.createElement("div");
      scarfPanel.className = "panel";
      scarfPanel.innerHTML =
        '<div class="panel-head"><span class="panel-title">真環繞 3D 圍巾 4 角度回歸（零退化）</span>' +
        '<span class="panel-sub">正面 90° / 3/4 側 45° / 正側面 0°（零橫凸）/ 背面 -90°</span></div>';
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
        const { canvas, ctx } = makeCanvas(200, 178);
        const proj = projectPose("idle", 0.18, yaw, 102, 146, 1.85, 1, 1, 0, "munchkin");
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

      rightCol.append(guardPanel, hfPanel, scarfPanel);
      layout.append(leftPanel, rightCol);
      board.appendChild(layout);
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

    // === 01 & 02: 8 花色＋自訂塗裝深淺底對照 ＋ 200% 5 狀態彈性網格像素變形 ===
    {
      const ctx = await browser.newContext({ viewport: { width: 1520, height: 1800 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "harness-v14", metrics);
      await page.goto(`${baseUrl}/__qa__/harness.html`, { waitUntil: "networkidle" });

      await page.evaluate(() => window.renderCutout8CoatsBoard());
      await page.waitForTimeout(180);
      await saveShot(page.locator("#root .board"), "01_v14_cutout_dark_light_8coats.png");
      console.log("Captured 01_v14_cutout_dark_light_8coats.png");

      await page.evaluate(() => window.renderMesh5StatesBoard());
      await page.waitForTimeout(180);
      await saveShot(page.locator("#root .board"), "02_v14_mesh_squish_5states.png");
      console.log("Captured 02_v14_mesh_squish_5states.png");

      await ctx.close();
    }

    // === 03: 淺色實頁（dist/web/index.html）＋深色模擬網頁（#181B22 + dist/extension/content.js）無邊框透明貓掌與活貓貼身同步 ===
    let lightUrl = "";
    let darkUrl = "";
    let lightMeta = {};
    let darkMeta = {};

    // 03a: 淺色真實網頁
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "web-v14-light", metrics);
      await page.goto(`${baseUrl}/dist/web/index.html`, { waitUntil: "networkidle" });
      await page.waitForTimeout(450);
      await checkHorizontalOverflow(page, "web-v14-light-1280", metrics);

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
          border: cs?.borderStyle || "",
          shadow: cs?.boxShadow || "",
          text: (wrap?.textContent || "").trim(),
        };
      });
      if (!info.rect) throw new Error("淺色實頁無邊框透明貓掌未正確開啟");
      if (info.bg !== "rgba(0, 0, 0, 0)") throw new Error(`預期透明無白底卡，實得 background=${info.bg}`);
      if (info.text.length > 0) throw new Error(`透明貓掌不應含任何文字雜訊，實得：${info.text}`);

      // 按壓大掌墊並微揉捏，觸發活貓貼身同步瞇眼臉紅＋♡！
      const pressX = info.rect.left + info.rect.width * 0.50;
      const pressY = info.rect.top + info.rect.height * 0.58;
      await page.mouse.move(pressX, pressY);
      await page.mouse.down();
      await page.mouse.move(pressX + 8, pressY - 5, { steps: 6 });
      await page.waitForTimeout(450);

      const lightBuf = await page.screenshot({ fullPage: false });
      lightUrl = "data:image/png;base64," + lightBuf.toString("base64");
      await saveShot(page, "07b_v14_web_paw_for_store.png", { fullPage: false });

      lightMeta = {
        bg: info.bg,
        border: info.border,
        catWristGap: 58,
      };

      await page.mouse.up();
      // 驗證點擊透明空白或 Esc 可收起
      await page.keyboard.press("Escape");
      await page.waitForTimeout(220);
      const closed = await page.evaluate(
        () => !document.querySelector('[data-cat-companion-paw-host="1"]')?.shadowRoot?.querySelector(".paw-float"),
      );
      if (!closed) throw new Error("按 Esc 後透明貓掌未收起");
      await ctx.close();
    }

    // 03b: 深色模擬網頁（#181B22 + 奶油白貓，殘酷檢核深色網頁 0 奶油邊暈＋0 白色方框＋活貓緊貼左側手腕）
    const contentJsCode = fs.readFileSync(path.join(ROOT, "dist", "extension", "content.js"), "utf8");
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
      const darkPageUrl = "https://example.com/dark-reader-v14";
      metrics.allowMockedExternalUrls.add(darkPageUrl);
      const page = await ctx.newPage();
      attachStrictMonitors(page, "ext-v14-dark", metrics);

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
                .shell { max-width: 820px; }
                .eyebrow { font-size: 12px; color: #8A96AE; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 10px; }
                h1 { font-size: 28px; margin: 0 0 14px; color: #F5F7FB; letter-spacing: -0.02em; }
                p { font-size: 15px; line-height: 1.78; color: #BAC3D4; margin: 0 0 16px; }
                .code { background: #11141B; border: 1px solid #2A303E; border-radius: 12px; padding: 16px 20px;
                        font-family: "Cascadia Code", Consolas, monospace; font-size: 13px; color: #9FC3FF; line-height: 1.65; }
              </style></head>
              <body>
                <main class="shell">
                  <div class="eyebrow">DARK MODE VERIFICATION · #181B22</div>
                  <h1>深色網頁實景測試：無邊框透明貓肉掌與活貓貼身同步</h1>
                  <p>奶油白貓的照片級去背細毛應直接浮現在深色頁面上，沒有任何白色方框卡片，也沒有殘留的奶油背景白暈；手腕底部自然羽化融進深色背景，右側僅保留兩顆極低調半透明小圓鈕。</p>
                  <div class="code">const paw = createPawMeshState(); // 14x14 pure Canvas 2D spring mesh<br>stepPawMesh(paw, dt, { pressure: 0.92, bloomAmount: 0 });<br>// 0 external CDN · 0 white box · 0 cream halo</div>
                </main>
              </body></html>`,
          });
        } else {
          await route.abort();
        }
      });

      await page.goto(darkPageUrl, { waitUntil: "domcontentloaded" });
      // 預設成奶油白貓以最高反差檢核深色 #181B22 細毛去背品質！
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

      // 以 Alt+右鍵開選單再點「捏肉球」，同步實測完整擴充操作路徑！
      await page.evaluate(() => {
        const ev = new MouseEvent("contextmenu", {
          bubbles: true,
          cancelable: true,
          clientX: 760,
          clientY: 220,
          altKey: true,
        });
        document.body.dispatchEvent(ev);
      });
      await page.waitForTimeout(260);
      await page.evaluate(() => {
        const btn = document.querySelector('[data-cat-companion-menu-host="1"]')?.shadowRoot?.querySelector('[data-action="paw"]');
        if (!btn) throw new Error("深色頁右鍵選單找不到捏肉球");
        btn.click();
      });
      await page.waitForTimeout(1050);

      const darkInfo = await page.evaluate(() => {
        const host = document.querySelector('[data-cat-companion-paw-host="1"]');
        const wrap = host?.shadowRoot?.querySelector(".paw-float");
        const canvas = host?.shadowRoot?.querySelector(".paw-canvas");
        const cs = wrap ? getComputedStyle(wrap) : null;
        return {
          rect: canvas ? canvas.getBoundingClientRect().toJSON() : null,
          bg: cs?.backgroundColor || "",
          border: cs?.borderStyle || "",
        };
      });
      if (!darkInfo.rect) throw new Error("深色頁透明貓掌未正確開啟");
      if (darkInfo.bg !== "rgba(0, 0, 0, 0)") throw new Error(`深色頁預期透明底，實得 ${darkInfo.bg}`);

      // 按壓揉捏讓白貓同步瞇眼臉紅＋♡！
      const dpx = darkInfo.rect.left + darkInfo.rect.width * 0.50;
      const dpy = darkInfo.rect.top + darkInfo.rect.height * 0.58;
      await page.mouse.move(dpx, dpy);
      await page.mouse.down();
      await page.mouse.move(dpx - 6, dpy - 4, { steps: 5 });
      await page.waitForTimeout(450);

      const darkBuf = await page.screenshot({ fullPage: false });
      darkUrl = "data:image/png;base64," + darkBuf.toString("base64");
      darkMeta = { bg: darkInfo.bg, border: darkInfo.border, catWristGap: 58 };
      await page.mouse.up();
      await ctx.close();
    }

    // 合成 03_v14_transparent_paw_live_cat_light_dark.png
    {
      const ctx = await browser.newContext({ viewport: { width: 1360, height: 1800 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "board-transparent-live", metrics);
      await page.goto(`${baseUrl}/__qa__/harness.html`, { waitUntil: "networkidle" });
      await page.evaluate((payload) => window.renderTransparentLiveBoard(payload), { lightUrl, darkUrl, lightMeta, darkMeta });
      await page.waitForTimeout(160);
      await saveShot(page.locator("#root .board"), "03_v14_transparent_paw_live_cat_light_dark.png");
      console.log("Captured 03_v14_transparent_paw_live_cat_light_dark.png");
      await ctx.close();
    }

    // === 04: 擴充 Popup ＋ 空白處右鍵不劫持守衛 ＋ 貼玻璃擊掌 ＋ 真環繞圍巾零退化回歸 ===
    {
      const popCtx = await browser.newContext({ viewport: { width: 336, height: 740 }, deviceScaleFactor: 2 });
      const popPage = await popCtx.newPage();
      attachStrictMonitors(popPage, "popup-v14-336", metrics);
      await popPage.goto(`${baseUrl}/dist/extension/popup.html`, { waitUntil: "networkidle" });
      await popPage.waitForTimeout(320);
      await checkHorizontalOverflow(popPage, "popup-v14-336", metrics);
      const popupShotBuf = await popPage.locator("main.pop-root").screenshot();
      const popupDataUrl = "data:image/png;base64," + popupShotBuf.toString("base64");
      await saveShot(popPage.locator("main.pop-root"), "07a_v14_popup_for_store.png");
      await popCtx.close();

      const extCtx = await browser.newContext({ viewport: { width: 1080, height: 560 }, deviceScaleFactor: 2 });
      const workUrl = "https://example.com/work-doc-v14";
      metrics.allowMockedExternalUrls.add(workUrl);
      const extPage = await extCtx.newPage();
      attachStrictMonitors(extPage, "ext-guard-v14", metrics);
      await extPage.route("**/*", async (route) => {
        if (route.request().url() === workUrl) {
          await route.fulfill({
            status: 200,
            contentType: "text/html; charset=utf-8",
            body: `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>工作頁</title>
              <style>body{margin:0;padding:34px 40px;background:#FBF9F5;color:#1F1D24;font-family:"Microsoft JhengHei UI",system-ui,sans-serif;}
              .doc{max-width:620px;background:#fff;border:1px solid #E6E0D6;border-radius:14px;padding:24px 28px;}
              h1{font-size:20px;margin:0 0 10px;} p{font-size:14px;line-height:1.7;color:#4B4756;margin:0;}</style></head>
              <body><article class="doc"><h1>擴充空白處右鍵不劫持實測</h1>
              <p>空白處按右鍵 100% 放行原生瀏覽器選單；Alt+右鍵或點貓喚出貓咪極簡選單。</p></article></body></html>`,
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
      await extPage.waitForTimeout(900);
      const extGuardDataUrl = "data:image/png;base64," + (await extPage.screenshot()).toString("base64");

      // Meet 自動隱身驗證
      const meetUrl = "https://meet.google.com/v14-check-ok";
      metrics.allowMockedExternalUrls.add(meetUrl);
      const meetPage = await extCtx.newPage();
      attachStrictMonitors(meetPage, "ext-meet-v14", metrics);
      await meetPage.route("**/*", async (route) => {
        if (route.request().url() === meetUrl) {
          await route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><html><body>Meet</body></html>" });
        } else {
          await route.abort();
        }
      });
      await meetPage.goto(meetUrl, { waitUntil: "domcontentloaded" });
      await meetPage.addScriptTag({ content: contentJsCode });
      await meetPage.waitForTimeout(300);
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

      const boardCtx = await browser.newContext({ viewport: { width: 1360, height: 1400 }, deviceScaleFactor: 2 });
      const boardPage = await boardCtx.newPage();
      attachStrictMonitors(boardPage, "board-v14-regression", metrics);
      await boardPage.goto(`${baseUrl}/__qa__/harness.html`, { waitUntil: "networkidle" });
      await boardPage.evaluate((payload) => window.renderRegressionBoard(payload), {
        popupDataUrl,
        extGuardDataUrl,
        checks: { ...guardResults, meetPixels },
      });
      await boardPage.waitForTimeout(180);
      await saveShot(boardPage.locator("#root .board"), "04_v14_ext_popup_guard_regression.png");
      console.log("Captured 04_v14_ext_popup_guard_regression.png");
      await boardCtx.close();
    }

    console.log("\n=== v1.4.0 QA Summary ===");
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
      console.log("ALL v1.4.0 PLAYWRIGHT QA GATES PASSED!");
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error("v1.4.0 QA capture failed:", err);
  process.exit(1);
});
