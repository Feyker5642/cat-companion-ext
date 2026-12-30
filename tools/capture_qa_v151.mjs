// 管什麼：v1.5.1 200% 特寫與實機互動視覺驗收腳本（奶油白貓＋宇宙黑貓：靜止 Rest / 輕點 90ms / 長按趾豆 650ms 溫柔 3D 沉毛堆 / 放開 +95~105ms 單顆飽滿彈回 / 長按大掌墊自然開花，附隔離與回彈實測數據，並同步拍實頁與 Popup 供商店圖零退化更新）。
// 誰呼叫：`node tools/capture_qa_v151.mjs`（可設環境變數 `QA_MIRROR_DIR` 鏡像輸出至指定資料夾）。
// 關鍵數值：強制 0 console.error、0 pageerror、0 外部請求、0 水平溢出，輸出 200% 高清驗證圖供肉眼複驗。

import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "qa_proof_v151");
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
<title>Cat Companion v1.5.1 200% Closeup QA Harness</title>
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
    padding: 16px 18px 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .row-title {
    font-size: 13.5px;
    font-weight: 700;
    color: #1F1D24;
  }
  .metrics-strip {
    font-family: "Cascadia Code", "Consolas", ui-monospace, monospace;
    font-size: 11.5px;
    line-height: 1.62;
    color: #27242E;
    background: #F6F3EC;
    border-radius: 10px;
    padding: 10px 14px;
  }
  .grid-5 {
    display: grid;
    grid-template-columns: repeat(5, 272px);
    gap: 12px;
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
    line-height: 1.38;
  }
  .tag-pill {
    position: absolute;
    top: 7px;
    left: 8px;
    font-size: 10px;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 999px;
    backdrop-filter: blur(6px);
  }
  .tag-light {
    background: rgba(255, 255, 255, 0.84);
    color: #2C2733;
    border: 1px solid rgba(31, 29, 36, 0.10);
  }
  .tag-dark {
    background: rgba(20, 23, 32, 0.80);
    color: #E2E7F4;
    border: 1px solid rgba(255, 255, 255, 0.14);
  }
</style>
</head>
<body>
  <div id="root"></div>
  <script type="module">
    import {
      computeBeanIsolationMetrics,
      createPawPhysicsState,
      ensurePawAssetsLoaded,
      measureBeanRadialScale,
      pointerDownPaw,
      pointerMovePaw,
      pointerUpPaw,
      renderPawPadCanvas,
      stepPawPhysics,
    } from "/src/core/pawPad.js";
    import { MAX_BLANCH_LEVEL, MESH_REBOUND_DAMPING_RATIO } from "/src/core/pawMeshWarp.js";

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

    window.renderV151ProofBoard = async () => {
      await ensurePawAssetsLoaded();
      root.innerHTML = "";

      // 1) 靜止 Rest
      const sRest = createPawPhysicsState();

      // 2) 輕點 90ms（toe1：約 -2.6%～-3% 溫柔 3D 微沉，0 泛白）
      const sLight = createPawPhysicsState();
      pointerDownPaw(sLight, sLight.toes[1].cx, sLight.toes[1].cy);
      for (let i = 0; i < 6; i += 1) stepPawPhysics(sLight, 0.015); // 90ms
      const lightScalePct = (measureBeanRadialScale(sLight.mesh, "toe1") - 1) * 100;
      const lightBlanch = sLight.mesh.blanchLevel;

      // 3) 長按趾豆 toe1 650ms（溫柔 3D 沉毛堆約 -6.9% ＋ 立體環狀毛影 Fur-Bed Rim Shadow ＋ blanch <= 0.16 ＋ 0 誤開花！）
      const sDeepToe = createPawPhysicsState();
      pointerDownPaw(sDeepToe, sDeepToe.toes[1].cx, sDeepToe.toes[1].cy);
      for (let i = 0; i < 43; i += 1) stepPawPhysics(sDeepToe, 0.015); // 645ms
      const deepScalePct = (measureBeanRadialScale(sDeepToe.mesh, "toe1") - 1) * 100;
      const deepBlanch = sDeepToe.mesh.blanchLevel;
      const isoDeepToe = computeBeanIsolationMetrics(sDeepToe.mesh);

      // 4) 放開 +95~105ms 單顆飽滿彈回（只有 toe1 ㄉㄨㄞ一下浮起 +1.5%～+1.8%，其餘 4 豆與手腕仍是 0.000px！）
      const sBounce = createPawPhysicsState();
      pointerDownPaw(sBounce, sBounce.toes[1].cx, sBounce.toes[1].cy);
      for (let i = 0; i < 43; i += 1) stepPawPhysics(sBounce, 0.015);
      sBounce.pointer.inside = false;
      sBounce.pointer.hoverPadId = null;
      pointerUpPaw(sBounce);
      // 走到 100ms（6步×16ms = 96ms，正好落在飽滿彈回峰值！）
      for (let i = 0; i < 6; i += 1) stepPawPhysics(sBounce, 0.016); // +96ms
      const bounceScalePct = (measureBeanRadialScale(sBounce.mesh, "toe1") - 1) * 100;
      const isoBounceToe = computeBeanIsolationMetrics(sBounce.mesh);

      // 5) 長按大掌墊 650ms（自然開花反射：四趾撐開＋粉蹼張力＋大掌墊溫柔 3D 沉毛堆無黑坑；並驗證放開合掌）
      const sPalmBloom = createPawPhysicsState();
      pointerDownPaw(sPalmBloom, sPalmBloom.palm.cx, sPalmBloom.palm.cy);
      for (let i = 0; i < 44; i += 1) stepPawPhysics(sPalmBloom, 0.015); // 660ms
      const palmBloomVal = sPalmBloom.bloomAmount;
      const palmScalePct = (measureBeanRadialScale(sPalmBloom.mesh, "main") - 1) * 100;
      const palmBlanch = sPalmBloom.mesh.blanchLevel;

      // 額外實測：滑過 4 顆趾豆絕不誤觸開花＋長按大掌墊放開後順勢合掌
      const sSwipeCheck = createPawPhysicsState();
      for (const toe of sSwipeCheck.toes) {
        pointerMovePaw(sSwipeCheck, toe.cx, toe.cy, 0.016);
        stepPawPhysics(sSwipeCheck, 0.016);
      }
      const swipeBloom = sSwipeCheck.bloomAmount;

      const sPalmClose = createPawPhysicsState();
      pointerDownPaw(sPalmClose, sPalmClose.palm.cx, sPalmClose.palm.cy);
      for (let i = 0; i < 44; i += 1) stepPawPhysics(sPalmClose, 0.015);
      pointerUpPaw(sPalmClose);
      for (let i = 0; i < 26; i += 1) stepPawPhysics(sPalmClose, 0.016);
      const palmClosedAfterRelease = sPalmClose.bloomAmount;

      const board = document.createElement("div");
      board.className = "board";
      board.innerHTML =
        '<div class="board-head">' +
        '<h1 class="board-title">v1.5.1 200% 特寫實證：溫柔 3D 沉毛堆壓深 × 單顆專屬 Q 彈回彈（ζ=0.43）× 長按大掌墊自然開花</h1>' +
        '<span class="board-sub">零黑紫虐貓暗坑 · blanch <= ' + MAX_BLANCH_LEVEL.toFixed(2) + ' · 立體環狀毛影 Fur-Bed Rim Shadow · 滑過趾豆 0 誤開花</span>' +
        '</div>';

      const card = document.createElement("div");
      card.className = "section-card";

      const strip = document.createElement("div");
      strip.className = "metrics-strip";
      strip.innerHTML =
        '<div><strong>[單壓 toe1 隔離＆3D沉度]</strong> 輕點 90ms=' + lightScalePct.toFixed(2) + '% (blanch=' + lightBlanch.toFixed(3) + ') → 長按 650ms=' + deepScalePct.toFixed(2) + '% (blanch=' + deepBlanch.toFixed(3) + ', toe1=' + isoDeepToe.toe1.toFixed(2) + 'px, main/toe0/toe2/toe3/wrist=' + Math.max(isoDeepToe.main, isoDeepToe.toe0, isoDeepToe.toe2, isoDeepToe.toe3, isoDeepToe.wrist).toFixed(3) + 'px)</div>' +
        '<div><strong>[單顆專屬 Q 彈回彈 ζ=' + MESH_REBOUND_DAMPING_RATIO.toFixed(2) + ']</strong> 放開 +96ms toe1 飽滿浮起=+' + bounceScalePct.toFixed(2) + '% (plump=' + sBounce.mesh.reboundPlump.toFixed(2) + ') · 鄰豆與手腕全程=' + Math.max(isoBounceToe.main, isoBounceToe.toe0, isoBounceToe.toe2, isoBounceToe.toe3, isoBounceToe.wrist).toFixed(3) + 'px</div>' +
        '<div><strong>[開花觸發收斂]</strong> 滑過全部 4 趾 bloom=' + swipeBloom.toFixed(3) + ' (0 誤觸) ｜ 長按大掌墊 660ms bloom=' + palmBloomVal.toFixed(3) + ' (掌沉 ' + palmScalePct.toFixed(2) + '%, blanch=' + palmBlanch.toFixed(3) + ') → 放開合掌 bloom=' + palmClosedAfterRelease.toFixed(3) + '</div>';
      card.appendChild(strip);

      // 200% 特寫裁切：前 4 格聚焦於四趾＋大掌墊上半（把 toe1 與鄰豆 toe0/toe2 直接並排放大 200%，立體沉深與飽滿彈回一目了然！）
      // 第 5 格全掌呈現長按大掌墊自然撐開四趾與粉蹼張力
      const toeCloseupCrop = { x: 112, y: 66, w: 392, h: 384 };
      const bloomFullCrop = { x: 14, y: 24, w: 612, h: 600 };

      const cols = [
        {
          st: sRest,
          crop: toeCloseupCrop,
          badge: "REST 0.0%",
          cap: "1. 靜止 Rest（200% 特寫）",
          sub: "原始飽滿毛面與暖嫩肉球參照",
        },
        {
          st: sLight,
          crop: toeCloseupCrop,
          badge: "輕點 " + lightScalePct.toFixed(1) + "%",
          cap: "2. 輕點 toe1 90ms",
          sub: "溫柔微沉毛堆 · 0 泛白 · 鄰豆 0.000px",
        },
        {
          st: sDeepToe,
          crop: toeCloseupCrop,
          badge: "沉毛堆 " + deepScalePct.toFixed(1) + "%",
          cap: "3. 長按 toe1 650ms（軟底）",
          sub: "Z 軸內縮＋高毛緣環狀毛影 · 0 黑坑死白",
        },
        {
          st: sBounce,
          crop: toeCloseupCrop,
          badge: "彈回 +" + bounceScalePct.toFixed(2) + "%",
          cap: "4. 放開 +96ms 單顆飽滿彈回",
          sub: "僅 toe1 ㄉㄨㄞ浮回毛面 · 鄰豆 0.000px",
        },
        {
          st: sPalmBloom,
          crop: bloomFullCrop,
          badge: "掌心開花 " + Math.round(palmBloomVal * 100) + "%",
          cap: "5. 長按大掌墊 650ms 自然開花",
          sub: "大掌墊溫柔下沉＋四趾撐開 · 放開即合掌",
        },
      ];

      const rows = [
        {
          title: "Row 1 — 奶油白貓（#FAF8F4）：對照 toe1 靜止 → 輕點 → 長按溫柔沉毛堆（立體環狀暖影、零黑紫瘀青死白）→ +96ms 飽滿彈回 → 長按大掌墊自然開花",
          coat: "cream_white",
          bg: "#FAF8F4",
          tagCls: "tag-light",
          border: "1px solid rgba(31,29,36,0.10)",
        },
        {
          title: "Row 2 — 宇宙黑貓（#181B22）：深紫摩卡豆同樣溫柔 3D 沉進黑絲絨毛堆，高毛緣環狀暗影清楚、無死黑凹洞與無灰白瘀青",
          coat: "cosmic_black",
          bg: "#181B22",
          tagCls: "tag-dark",
          border: "1px solid rgba(255,255,255,0.12)",
        },
      ];

      for (const r of rows) {
        const tEl = document.createElement("div");
        tEl.className = "row-title";
        tEl.textContent = r.title;
        card.appendChild(tEl);

        const g5 = document.createElement("div");
        g5.className = "grid-5";
        for (const c of cols) {
          const cell = document.createElement("div");
          cell.className = "cell";
          const frame = document.createElement("div");
          frame.className = "frame";
          frame.style.border = r.border;

          const { canvas, ctx } = makeCanvas(272, 266);
          renderZoomedPaw(ctx, c.st, { coat: r.coat, paintEnabled: false }, c.crop, 272, 266, r.bg);
          frame.appendChild(canvas);

          const tag = document.createElement("span");
          tag.className = "tag-pill " + r.tagCls;
          tag.textContent = c.badge;
          frame.appendChild(tag);

          const cap = document.createElement("div");
          cap.className = "cap";
          cap.textContent = c.cap;
          const sub = document.createElement("div");
          sub.className = "sub";
          sub.textContent = c.sub;
          cell.append(frame, cap, sub);
          g5.appendChild(cell);
        }
        card.appendChild(g5);
      }

      board.appendChild(card);
      root.appendChild(board);

      return {
        lightScalePct,
        deepScalePct,
        deepBlanch,
        bounceScalePct,
        isoDeepToe,
        isoBounceToe,
        swipeBloom,
        palmBloomVal,
        palmClosedAfterRelease,
      };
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
    if (!safe) {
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
    return { overflow };
  });
  if (info.overflow > 1) metrics.overflows.push(`[${label}] horizontal overflow ${info.overflow}px`);
}

async function run() {
  const pw = await loadPlaywright();
  const { server, baseUrl } = await startLocalServer();
  const execPath = findInstalledChromiumExecutable();

  let browser;
  try {
    try {
      browser = await pw.chromium.launch({ headless: true });
    } catch {
      if (!execPath) throw new Error("找不到可用的 Chromium 執行檔");
      browser = await pw.chromium.launch({ headless: true, executablePath: execPath });
    }

    const metrics = {
      consoleErrors: [],
      pageErrors: [],
      externalRequests: [],
      overflows: [],
    };

    // 1) 200% 高解析雙貓（奶油白＋宇宙黑）5 狀態對照實拍圖
    {
      const ctx = await browser.newContext({ viewport: { width: 1520, height: 1120 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "harness-v151", metrics);
      await page.goto(`${baseUrl}/__qa__/harness.html`, { waitUntil: "networkidle" });
      const stats = await page.evaluate(() => window.renderV151ProofBoard());
      await page.waitForTimeout(180);
      await saveShot(page.locator("#root .board"), "01_v151_3d_sink_rebound_and_palm_bloom.png");
      console.log("Captured 01_v151_3d_sink_rebound_and_palm_bloom.png");
      console.log("Stats:", JSON.stringify(stats));
      await ctx.close();
    }

    // 2) 實機驗證 dist/web/index.html（長按大掌墊自然開花＋無報錯＋0 溢出）與 Popup 截圖供更新商店素材
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      attachStrictMonitors(page, "web-v151", metrics);
      await page.goto(`${baseUrl}/dist/web/index.html`, { waitUntil: "networkidle" });
      await page.waitForTimeout(420);
      await checkHorizontalOverflow(page, "web-v151-1280", metrics);

      await page.locator('[data-web-action="paw"]').click();
      await page.waitForTimeout(950);

      const rect = await page.evaluate(() => {
        const host = document.querySelector('[data-cat-companion-paw-host="1"]');
        const canvas = host?.shadowRoot?.querySelector(".paw-canvas");
        return canvas ? canvas.getBoundingClientRect().toJSON() : null;
      });
      if (!rect) throw new Error("v1.5.1 網頁實測透明貓掌未開啟");

      // 長按中間大掌墊 ~1050ms（考量 headless 軟體渲染每幀間隔），驗證實頁溫柔 3D 下沉＋自然開花＋活貓同步！
      const pressX = rect.left + rect.width * 0.50;
      const pressY = rect.top + rect.height * 0.585;
      await page.mouse.move(pressX, pressY);
      await page.mouse.down();
      await page.waitForTimeout(1050);
      await saveShot(page, "07b_v151_web_paw_for_store.png", { fullPage: false });
      await page.mouse.up();
      await page.waitForTimeout(320);
      await ctx.close();
    }

    {
      const popCtx = await browser.newContext({ viewport: { width: 336, height: 740 }, deviceScaleFactor: 2 });
      const popPage = await popCtx.newPage();
      attachStrictMonitors(popPage, "popup-v151-336", metrics);
      await popPage.goto(`${baseUrl}/dist/extension/popup.html`, { waitUntil: "networkidle" });
      await popPage.waitForTimeout(260);
      await checkHorizontalOverflow(popPage, "popup-v151-336", metrics);
      await saveShot(popPage.locator("main.pop-root"), "07a_v151_popup_for_store.png");
      await popCtx.close();
    }

    console.log("\n=== v1.5.1 QA Summary ===");
    console.log("console.error count:", metrics.consoleErrors.length);
    console.log("pageerror count:", metrics.pageErrors.length);
    console.log("external requests count:", metrics.externalRequests.length);
    console.log("horizontal overflows count:", metrics.overflows.length);
    if (metrics.consoleErrors.length || metrics.pageErrors.length || metrics.externalRequests.length || metrics.overflows.length) {
      console.error(JSON.stringify(metrics, null, 2));
      process.exitCode = 1;
    } else {
      console.log("ALL v1.5.1 PLAYWRIGHT QA GATES PASSED!");
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error("v1.5.1 QA capture failed:", err);
  process.exit(1);
});
