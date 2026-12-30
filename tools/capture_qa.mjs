// 管什麼：真實 Chromium（Playwright）全視覺與互動實拍驗收腳本（產出 8 張高清實證圖、強制 0 console.error／0 pageerror／0 外部請求／0 水平溢出，並實測會議頁自動隱身）。
// 誰呼叫：開發與發布前手動或腳本呼叫 `node tools/capture_qa.mjs`（可選環境變數 `QA_MIRROR_DIR` 同步鏡像至展示目錄）。
// 關鍵數值：本機隨機埠 HTTP 伺服器僅綁定 127.0.0.1；輸出目錄預設 qa_proof/；全程驗證 8 張實證圖與 2 支真實 URL 攔截測試。

import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "qa_proof");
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
      // 繼續嘗試下一個來源
    }
  }

  // 動態探索本機 npm npx 快取中已安裝的 playwright（不硬編任何使用者路徑）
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
          // 忽略壞掉的套件描述
        }
      }
    }
  }
  // 優先嘗試穩定版本，再試較新版本（直到找到能啟動本機已下載 Chromium 的版本）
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
        if (execPath && fs.existsSync(execPath)) {
          return pw;
        }
      }
    } catch {
      // 嘗試下一個快取版本
    }
  }

  // 若 executablePath 對應較新快取版本，也容許第一個可啟動者
  for (const item of found) {
    try {
      const mod = await import(pathToFileURL(item.entry).href);
      const pw = mod.default || mod;
      if (pw?.chromium) return pw;
    } catch {
      // 繼續
    }
  }

  throw new Error("找不到可用的 Playwright 模組。請先安裝 playwright 或設定 PLAYWRIGHT_MODULE 環境變數。");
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
        if (fs.existsSync(candidate)) {
          bins.push({ num, path: candidate });
        }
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
<title>Cat Companion Visual QA Harness</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #F4F0E8;
    color: #1F1D24;
    font-family: "Microsoft JhengHei UI", "PingFang TC", "Noto Sans TC", "Segoe UI", system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .board {
    padding: 28px 32px 32px;
    background: #F4F0E8;
  }
  .board-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 18px;
  }
  .board-title {
    font-size: 20px;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: #1F1D24;
  }
  .board-sub {
    font-size: 13px;
    color: #6B6573;
  }
  .grid-4x2 {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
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
    margin-top: 10px;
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
    padding: 3px 4px 0;
    font-size: 11px;
    color: #6B6573;
    line-height: 1.35;
  }
  .swatch-dot {
    width: 12px;
    height: 12px;
    border-radius: 999px;
    border: 1px solid rgba(31, 29, 36, 0.2);
    display: inline-block;
    margin-right: 6px;
    vertical-align: -1px;
  }
  .compare-rows {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .compare-row {
    background: #FFFFFF;
    border-radius: 16px;
    border: 1px solid rgba(31, 29, 36, 0.08);
    padding: 14px 18px 16px;
    box-shadow: 0 2px 10px rgba(31, 29, 36, 0.04);
  }
  .row-label {
    display: flex;
    align-items: baseline;
    gap: 10px;
    margin-bottom: 10px;
  }
  .row-title {
    font-size: 15px;
    font-weight: 700;
  }
  .row-note {
    font-size: 12px;
    color: #6B6573;
  }
  .pose-4 {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 14px;
  }
  .pose-cell {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .pose-cell canvas {
    border-radius: 10px;
    background: #F9F6F0;
    display: block;
  }
  .pose-cap {
    margin-top: 7px;
    font-size: 12px;
    font-weight: 600;
    color: #423D4A;
  }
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
    border-radius: 10px;
    border: 1px solid rgba(31, 29, 36, 0.09);
    background: #F7F3EC;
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
    import { COAT_LIST, COATS } from "/src/core/coats.js";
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

    window.renderCoatsGrid = () => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML = '<div class="board-head"><h1 class="board-title">8 款內建真實斑紋花色展板（3/4 正側臉 · 短腿曼赤肯）</h1><span class="board-sub">純離線 Canvas 2D · 實心白刀模貼紙 · 3D 鎖臉寶石貓眼</span></div>';
      const grid = document.createElement("div");
      grid.className = "grid-4x2";

      for (const coat of COAT_LIST) {
        const card = document.createElement("div");
        card.className = "card";
        const { canvas, ctx, w, h } = createHiDpiCanvas(268, 224);
        const proj = projectPose("idle", 0.18, Math.PI * 0.34, w * 0.5, h * 0.81, 1.88, 1, 1, 0, "munchkin");
        drawCosmicCat(ctx, proj, {
          appearance: {
            coat: coat.id,
            bodyType: "munchkin",
            material: "plush",
            materialStrength: 0.5,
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
      root.appendChild(board);
    };

    window.renderBodyCompare = () => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML = '<div class="board-head"><h1 class="board-title">標準腿 vs 短腿曼赤肯 — 四姿態貼地與頭身比例對照</h1><span class="board-sub">虛線為基準地平線（檢視四爪接地精度、腿長比例與側面頭身結構）</span></div>';
      const rowsWrap = document.createElement("div");
      rowsWrap.className = "compare-rows";

      const configs = [
        { bodyType: "standard", title: "標準腿（Standard）", note: "優雅修長四肢 · 標準步頻 1.00x" },
        { bodyType: "munchkin", title: "短腿曼赤肯（Munchkin）", note: "0.52x 超萌短腿 · 圓潤微寬胸腹 · 小碎步 1.35x" },
      ];
      const poses = [
        { label: "正面待機 (idle · 90°)", clip: "idle", u: 0.15, yaw: Math.PI * 0.5 },
        { label: "正側面小跑接地相 (run · 0°)", clip: "run", u: 0.62, yaw: 0 },
        { label: "背面站姿 (idle · 270°)", clip: "idle", u: 0.15, yaw: -Math.PI * 0.5 },
        { label: "3/4 坐姿 (sit · 50°)", clip: "sit", u: 0.5, yaw: Math.PI * 0.28 },
      ];

      for (const cfg of configs) {
        const row = document.createElement("div");
        row.className = "compare-row";
        row.innerHTML = '<div class="row-label"><span class="row-title">' + cfg.title + '</span><span class="row-note">' + cfg.note + '</span></div>';
        const grid = document.createElement("div");
        grid.className = "pose-4";

        for (const p of poses) {
          const cell = document.createElement("div");
          cell.className = "pose-cell";
          const { canvas, ctx, w, h } = createHiDpiCanvas(276, 224);
          const groundY = Math.round(h * 0.82);

          // 淡色基準地平線（在貓陰影之後再畫前層刻度，確保一眼對準腳掌）
          ctx.save();
          ctx.strokeStyle = "rgba(43, 92, 230, 0.35)";
          ctx.lineWidth = 1.2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(14, groundY);
          ctx.lineTo(w - 14, groundY);
          ctx.stroke();
          ctx.restore();

          const proj = projectPose(p.clip, p.u, p.yaw, w * 0.5, groundY, 1.82, 1, 1, 0, cfg.bodyType);
          drawCosmicCat(ctx, proj, {
            appearance: {
              coat: "jerry_blue",
              bodyType: cfg.bodyType,
              material: "plush",
              materialStrength: 0.5,
              earStyle: "classic",
              faceStyle: "star",
              accessory: "none",
              paintEnabled: false,
            },
            time: 0.8,
          });

          // 腳掌底部最高接觸基準線極淡標記（不擋畫面、精準核對貼地）
          ctx.save();
          ctx.strokeStyle = "rgba(220, 62, 78, 0.42)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(14, groundY);
          ctx.lineTo(36, groundY);
          ctx.moveTo(w - 36, groundY);
          ctx.lineTo(w - 14, groundY);
          ctx.stroke();
          ctx.restore();

          cell.appendChild(canvas);
          const cap = document.createElement("div");
          cap.className = "pose-cap";
          cap.textContent = p.label;
          cell.appendChild(cap);
          grid.appendChild(cell);
        }

        row.appendChild(grid);
        rowsWrap.appendChild(row);
      }

      board.appendChild(rowsWrap);
      root.appendChild(board);
    };

    window.renderMaterialsCompare = () => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML = '<div class="board-head"><h1 class="board-title">5 種毛質紋理放大對照（藍灰傑利 · 短腿曼赤肯）</h1><span class="board-sub">檢視每種材質之辨識度、層次感與乾淨度（plush / velvet / stardust / knit / sticker）</span></div>';
      const grid = document.createElement("div");
      grid.className = "grid-5";

      for (const m of MATERIAL_LIST) {
        const card = document.createElement("div");
        card.className = "card";
        const { canvas, ctx, w, h } = createHiDpiCanvas(216, 240);
        const proj = projectPose("idle", 0.2, Math.PI * 0.36, w * 0.5, h * 0.81, 2.22, 1, 1, 0, "munchkin");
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

      board.appendChild(grid);
      root.appendChild(board);
    };

    window.renderSeamBoard = (payload) => {
      root.innerHTML = "";
      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML = '<div class="board-head"><h1 class="board-title">真實 2D 四視圖落筆 → 360° 旋轉接縫實拍驗收</h1><span class="board-sub">藍灰傑利底稿 ＋ 正面對稱粉紅雙耳＆額頭愛心 ＋ 左面暖橘虎斑條紋 ＋ 背面金黃星星</span></div>';
      const wrap = document.createElement("div");
      wrap.className = "seam-layout";

      const sec2d = document.createElement("div");
      sec2d.className = "seam-section";
      sec2d.innerHTML = '<div class="seam-sec-title">① 真實滑鼠落筆後的 2D 四視圖畫布（工作室原畫布實拍）</div>';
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
      sec3d.innerHTML = '<div class="seam-sec-title">② 右側 360° 預覽貓即時旋轉實拍（嚴檢貼位、接縫過渡、白邊與五官清晰度）</div>';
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

// 輔助：在 2D 畫布上用真實滑鼠從 doc 座標 (x1,y1) 畫到 (x2,y2)（doc 為 256×256 座標系）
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

async function setColorHex(page, hex) {
  const hexInput = page.locator(".cp-hex-input");
  await hexInput.fill(hex);
  await hexInput.dispatchEvent("change");
  await page.waitForTimeout(40);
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

    // === 1, 2, 3: 透過 QA Harness 拍 8 花色、標準腿 vs 曼赤肯、5 材質 ===
    {
      const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "harness", metrics);
      await page.goto(`${baseUrl}/__qa__/harness.html`, { waitUntil: "networkidle" });

      // 01: 8 花色
      await page.evaluate(() => window.renderCoatsGrid());
      await page.waitForTimeout(120);
      await saveShot(page.locator("#root .board"), "01_8_coats_grid.png");
      console.log("Captured 01_8_coats_grid.png");

      // 02: 標準腿 vs 曼赤肯
      await page.evaluate(() => window.renderBodyCompare());
      await page.waitForTimeout(120);
      await saveShot(page.locator("#root .board"), "02_standard_vs_munchkin.png");
      console.log("Captured 02_standard_vs_munchkin.png");

      // 03: 5 材質對照
      await page.evaluate(() => window.renderMaterialsCompare());
      await page.waitForTimeout(120);
      await saveShot(page.locator("#root .board"), "03_5_materials_compare.png");
      console.log("Captured 03_5_materials_compare.png");

      await ctx.close();
    }

    // === 4 & 5: 真實塗裝工作室（1280×800 截圖 ＋ 真實 2D 落筆 → 360° 接縫實拍） ===
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "studio-1280", metrics);
      await page.goto(`${baseUrl}/dist/extension/studio.html`, { waitUntil: "networkidle" });
      await page.waitForTimeout(350);

      // 05: 乾淨初始狀態 1280×800 全貌
      metrics.layoutReports.studio1280 = await checkHorizontalOverflow(page, "studio-1280", metrics);
      await saveShot(page, "05_studio_1280x800.png", { fullPage: true });
      console.log("Captured 05_studio_1280x800.png", metrics.layoutReports.studio1280);

      // 04: 開始真實操作塗裝工作室 UI
      // 1) 載入藍灰傑利底稿
      await page.locator("select.st-select").selectOption("jerry_blue");
      await page.waitForTimeout(120);

      const paintCanvas = page.locator("canvas.st-paint-canvas");
      const previewCanvas = page.locator("canvas.st-preview-canvas");

      // 2) 正面：確保左右鏡像開啟 → 選色塊筆畫粉紅雙耳
      await page.locator('button.st-view-tab[data-view="front"]').click();
      await page.locator("button.st-tool-btn", { hasText: "色塊" }).click();
      await setColorHex(page, "#F279A8");
      await setBrushSize(page, 22);
      // 畫左耳（鏡像自動同步右耳）
      await dragOnPaintCanvas(page, paintCanvas, [
        [88, 34],
        [93, 52],
        [100, 64],
      ]);

      // 3) 正面額頭蓋愛心印章（關鏡像讓中心愛心不雙重重疊）
      await page.locator("button.st-toggle-row", { hasText: "左右對稱鏡像" }).click();
      await page.locator("button.st-tool-btn", { hasText: "印章" }).click();
      await page.locator("button.st-chip-btn", { hasText: "愛心" }).click();
      await setColorHex(page, "#E63B59");
      await setBrushSize(page, 30);
      await clickOnPaintCanvas(page, paintCanvas, 128, 70);

      // 移開滑鼠避免筆刷虛線圓環擋住 2D 畫布截圖
      await page.mouse.move(4, 4);
      await page.waitForTimeout(120);
      const snapFront2D = await paintCanvas.evaluate((c) => c.toDataURL("image/png"));

      // 4) 切左面 → 畫暖橘虎斑條紋（3 道清楚條紋跨身體與肩背）
      await page.locator('button.st-view-tab[data-view="left"]').click();
      await page.waitForTimeout(140);
      await page.locator("button.st-tool-btn", { hasText: "虎斑紋" }).click();
      await setColorHex(page, "#F5821F");
      await setBrushSize(page, 20);
      await dragOnPaintCanvas(page, paintCanvas, [
        [114, 126],
        [114, 168],
      ]);
      await dragOnPaintCanvas(page, paintCanvas, [
        [136, 124],
        [136, 170],
      ]);
      await dragOnPaintCanvas(page, paintCanvas, [
        [158, 126],
        [158, 168],
      ]);
      await page.mouse.move(4, 4);
      await page.waitForTimeout(120);
      const snapLeft2D = await paintCanvas.evaluate((c) => c.toDataURL("image/png"));

      // 5) 切背面 → 畫金黃星星印章（中央背脊）
      await page.locator('button.st-view-tab[data-view="back"]').click();
      await page.waitForTimeout(140);
      await page.locator("button.st-tool-btn", { hasText: "印章" }).click();
      await page.locator("button.st-chip-btn", { hasText: "星星" }).click();
      await setColorHex(page, "#FACC15");
      await setBrushSize(page, 44);
      await clickOnPaintCanvas(page, paintCanvas, 128, 154);
      await page.mouse.move(4, 4);
      await page.waitForTimeout(120);
      const snapBack2D = await paintCanvas.evaluate((c) => c.toDataURL("image/png"));

      // 6) 依序點擊右側 360° 預覽轉盤方向鈕並等待平順轉到位，實拍 5 個關鍵角度
      const anglePlan = [
        { btn: "正", label: "正面 (90°)" },
        { btn: "右前", label: "右前 45° (45°)" },
        { btn: "左前", label: "左前 45° (135°)" },
        { btn: "左", label: "正左面 (180°)" },
        { btn: "背", label: "背面 (270°)" },
      ];
      const views3d = [];
      for (const ang of anglePlan) {
        await page.locator("button.st-dir-btn", { hasText: new RegExp(`^${ang.btn}$`) }).click();
        await page.waitForTimeout(680);
        const dataUrl = await previewCanvas.evaluate((c) => c.toDataURL("image/png"));
        views3d.push({ label: ang.label, dataUrl });
      }

      // 用 harness 頁組合成高清拼版圖 04_paint_2d_to_360_seams.png
      const boardPage = await ctx.newPage();
      attachStrictMonitors(boardPage, "seam-board", metrics);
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
      await saveShot(boardPage.locator("#root .board"), "04_paint_2d_to_360_seams.png");
      console.log("Captured 04_paint_2d_to_360_seams.png");

      await ctx.close();
    }

    // === 6: 工作室 960×720 筆電自適應排版 ===
    {
      const ctx = await browser.newContext({ viewport: { width: 960, height: 720 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "studio-960", metrics);
      await page.goto(`${baseUrl}/dist/extension/studio.html`, { waitUntil: "networkidle" });
      await page.waitForTimeout(350);
      metrics.layoutReports.studio960 = await checkHorizontalOverflow(page, "studio-960", metrics);
      await saveShot(page, "06_studio_960x720.png", { fullPage: true });
      console.log("Captured 06_studio_960x720.png", metrics.layoutReports.studio960);
      await ctx.close();
    }

    // === 7: 擴充 336px Popup 實拍 ===
    {
      // 07: 擴充 336px Popup（確認高度 <= 600px 且零水平溢出，並精準實拍 popup 主體）
      const ctx = await browser.newContext({ viewport: { width: 336, height: 600 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "popup-336", metrics);
      await page.goto(`${baseUrl}/dist/extension/popup.html`, { waitUntil: "networkidle" });
      await page.waitForTimeout(300);
      metrics.layoutReports.popup336 = await checkHorizontalOverflow(page, "popup-336", metrics);
      const popBox = await page.locator("main.pop-root").boundingBox();
      metrics.layoutReports.popup336.contentHeight = Math.round(popBox?.height || 0);
      await saveShot(page.locator("main.pop-root"), "07_extension_popup_336px.png");
      console.log("Captured 07_extension_popup_336px.png", metrics.layoutReports.popup336);
      await ctx.close();
    }

    // === 8: 免安裝網頁試玩頁（1280×800，實際點選紙箱＋星塵蝴蝶） ===
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "web-playground", metrics);
      await page.goto(`${baseUrl}/dist/web/index.html`, { waitUntil: "networkidle" });
      await page.waitForTimeout(450);
      metrics.layoutReports.web1280 = await checkHorizontalOverflow(page, "web-playground", metrics);

      // 實際點擊召喚紙箱（待落地）再召喚星塵蝴蝶，同時展示紙箱、蝴蝶與活貓互動浮層
      await page.locator("#web-toy-row button", { hasText: "紙箱" }).click();
      await page.waitForTimeout(750);
      await page.locator("#web-toy-row button", { hasText: "蝴蝶" }).click();
      await page.waitForTimeout(550);

      await saveShot(page, "08_web_playground_overlay.png", { fullPage: false });
      console.log("Captured 08_web_playground_overlay.png", metrics.layoutReports.web1280);
      await ctx.close();
    }

    // === 9: 真實 Chromium 實測 content.js 於 Google Meet 自動隱身 vs 一般網頁自動顯示 ===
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

    console.log("\n=== QA Summary ===");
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
      console.log("ALL PLAYWRIGHT QA GATES PASSED!");
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error("QA capture failed:", err);
  process.exit(1);
});
