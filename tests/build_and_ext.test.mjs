// 管什麼：驗證建置產物（Manifest V3 擴充、0 CDN／嚴格 CSP 合規、4 尺寸 PNG 圖示、ZIP 解壓完整性、網頁試玩版與 storageAdapter）。
// 誰呼叫：`node tests/build_and_ext.test.mjs` 或 `npm run test:ext`。
// 驗證項目：1. MV3 manifest 與最小權限 2. 4 尺寸真實 PNG 3. 嚴格 CSP 與 0 連網／0 CDN 4. ZIP 解壓位元比對 5. storageAdapter 跨分頁同步與 6 槽位。

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { crc32 } from "../tools/generate_icons.mjs";
import {
  MAX_SLOTS,
  applySlot,
  createDefaultState,
  deleteSlot,
  dispatchToyCommand,
  exportRecipeBundle,
  importRecipeBundle,
  loadState,
  normalizeState,
  saveSlot,
  saveState,
  subscribeState,
  subscribeToyCommands,
} from "../src/shared/storageAdapter.js";
import { PaintDocument } from "../src/core/paintSystem.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const DIST_EXT = path.join(ROOT, "dist", "extension");
const DIST_WEB = path.join(ROOT, "dist", "web");
const ZIP_PATH = path.join(ROOT, "dist", "cat-companion-ext-v1.5.0.zip");

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err.stack || err.message}`);
  }
}

function listAllFiles(dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...listAllFiles(full));
    else if (ent.isFile()) out.push(full);
  }
  return out;
}

// 解析並實際解壓 ZIP 檔案內每一個 entry，驗證標準 PKZIP 結構與 CRC32
function parseAndExtractZip(zipBuf) {
  assert.ok(zipBuf.length >= 22, "ZIP 檔案過短");
  // 從檔尾找 EOCD 簽名 0x06054b50
  let eocdPos = -1;
  for (let p = zipBuf.length - 22; p >= Math.max(0, zipBuf.length - 65557); p -= 1) {
    if (zipBuf.readUInt32LE(p) === 0x06054b50) {
      eocdPos = p;
      break;
    }
  }
  assert.ok(eocdPos >= 0, "找不到 ZIP EOCD 標頭");
  const totalEntries = zipBuf.readUInt16LE(eocdPos + 10);
  const cdOffset = zipBuf.readUInt32LE(eocdPos + 16);

  const entries = new Map();
  let pos = cdOffset;
  for (let i = 0; i < totalEntries; i += 1) {
    assert.equal(zipBuf.readUInt32LE(pos), 0x02014b50, `Central Dir #${i} 簽名錯誤`);
    const method = zipBuf.readUInt16LE(pos + 10);
    const expectedCrc = zipBuf.readUInt32LE(pos + 16);
    const compSize = zipBuf.readUInt32LE(pos + 20);
    const uncompSize = zipBuf.readUInt32LE(pos + 24);
    const nameLen = zipBuf.readUInt16LE(pos + 28);
    const extraLen = zipBuf.readUInt16LE(pos + 30);
    const commentLen = zipBuf.readUInt16LE(pos + 32);
    const localOffset = zipBuf.readUInt32LE(pos + 42);
    const name = zipBuf.subarray(pos + 46, pos + 46 + nameLen).toString("utf8");
    pos += 46 + nameLen + extraLen + commentLen;

    // 驗證 Local File Header 與實際解壓內容
    assert.equal(zipBuf.readUInt32LE(localOffset), 0x04034b50, `${name} Local Header 簽名錯誤`);
    const lNameLen = zipBuf.readUInt16LE(localOffset + 26);
    const lExtraLen = zipBuf.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    const compData = zipBuf.subarray(dataStart, dataStart + compSize);
    const raw = method === 8 ? zlib.inflateRawSync(compData) : Buffer.from(compData);
    assert.equal(raw.length, uncompSize, `${name} 解壓大小不符`);
    assert.equal(crc32(raw), expectedCrc, `${name} CRC32 校驗失敗`);
    entries.set(name, raw);
  }
  return entries;
}

console.log("\n=== [1] Manifest V3 擴充合規與最小權限檢核 ===");

await test("dist/extension/manifest.json 合法 MV3、權限嚴格僅含 ['storage'] 且所有宣告檔存在", () => {
  const manifestPath = path.join(DIST_EXT, "manifest.json");
  assert.ok(fs.existsSync(manifestPath), "缺少 dist/extension/manifest.json");
  const m = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

  assert.equal(m.manifest_version, 3);
  assert.equal(m.version, "1.5.0", "manifest version 須為 1.5.0");
  assert.deepEqual(m.permissions, ["storage"], "permissions 必須嚴格只含 ['storage']");
  assert.equal(m.host_permissions, undefined, "禁止申請 host_permissions");
  assert.equal(m.optional_permissions, undefined, "禁止申請多餘 optional_permissions");
  assert.equal(m.background?.service_worker, "background.js", "須含輕量 background.js 以免暴露 web_accessible_resources");
  assert.ok(m.action?.default_popup === "popup.html");
  assert.ok(Array.isArray(m.content_scripts) && m.content_scripts.length === 1);
  assert.deepEqual(m.content_scripts[0].js, ["content.js"]);
  assert.equal(m.content_scripts[0].run_at, "document_idle");

  // 確認所有宣告檔與 studio 檔案皆存在
  const required = [
    "background.js",
    "popup.html",
    "popup.css",
    "popup.js",
    "content.js",
    "studio.html",
    "studio.css",
    "studio.js",
    ...Object.values(m.icons || {}),
    ...Object.values(m.action?.default_icon || {}),
  ];
  for (const rel of required) {
    assert.ok(fs.existsSync(path.join(DIST_EXT, rel)), `缺少宣告檔案：dist/extension/${rel}`);
  }
});

await test("4 尺寸 PNG 圖示（16/32/48/128px）具合法 PNG 標頭、正確尺寸且非單色方塊", () => {
  const pngSig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  for (const size of [16, 32, 48, 128]) {
    const p = path.join(DIST_EXT, "icons", `icon-${size}.png`);
    const buf = fs.readFileSync(p);
    assert.ok(buf.subarray(0, 8).equals(pngSig), `icon-${size}.png PNG 簽名錯誤`);
    assert.equal(buf.subarray(12, 16).toString("ascii"), "IHDR");
    assert.equal(buf.readUInt32BE(16), size, `icon-${size}.png 寬度不符`);
    assert.equal(buf.readUInt32BE(20), size, `icon-${size}.png 高度不符`);
    // 解壓 IDAT 驗證畫素色彩豐富度（至少 > 20 種獨特 RGBA 像素，確認非單色塊）
    let offset = 8;
    const idatChunks = [];
    while (offset < buf.length) {
      const len = buf.readUInt32BE(offset);
      const type = buf.subarray(offset + 4, offset + 8).toString("ascii");
      const data = buf.subarray(offset + 8, offset + 8 + len);
      if (type === "IDAT") idatChunks.push(data);
      offset += 12 + len;
    }
    const raw = zlib.inflateSync(Buffer.concat(idatChunks));
    const uniqueColors = new Set();
    const stride = size * 4 + 1;
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const i = y * stride + 1 + x * 4;
        uniqueColors.add(`${raw[i]},${raw[i + 1]},${raw[i + 2]},${raw[i + 3]}`);
      }
    }
    assert.ok(uniqueColors.size > 20, `icon-${size}.png 色彩過於單調（僅 ${uniqueColors.size} 色）`);
  }
});

console.log("\n=== [2] 嚴格 MV3 CSP、零連網請求與零外部 CDN 掃描 ===");

await test("dist/extension 與 dist/web 全部 HTML/CSS/JS 零 inline script、零 inline 事件、零 eval、零外部 CDN 與零網路請求", () => {
  const forbiddenCdn = /(fonts\.googleapis\.com|fonts\.gstatic\.com|unpkg\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|esm\.sh|cdn\.tailwindcss)/i;
  const externalTagAttr = /<(?:script|link|img)[^>]*(?:src|href)\s*=\s*["']https?:\/\//i;
  const inlineHandler = /\son(?:click|change|input|submit|load|error|keydown|keyup|mouseover|mousedown)\s*=/i;
  const inlineScriptRe = /<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/i;
  const netCallRe = /\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon|EventSource)\b/;
  const evalCallRe = /\b(?:eval\s*\(|new\s+Function\s*\()/;

  for (const dir of [DIST_EXT, DIST_WEB]) {
    const files = listAllFiles(dir);
    assert.ok(files.length > 0, `${dir} 不得為空`);
    for (const file of files) {
      const ext = path.extname(file).toLowerCase();
      if (![".html", ".css", ".js", ".json"].includes(ext)) continue;
      const text = fs.readFileSync(file, "utf8");
      const rel = path.relative(ROOT, file);

      assert.equal(forbiddenCdn.test(text), false, `${rel} 含禁用外部 CDN`);
      if (ext === ".html") {
        assert.equal(externalTagAttr.test(text), false, `${rel} 含外部 HTTP 資源`);
        assert.equal(inlineHandler.test(text), false, `${rel} 含違規 inline 事件屬性`);
        assert.equal(inlineScriptRe.test(text), false, `${rel} 含違規 inline <script>`);
        // 擴充套件目錄嚴守 0 外部網域連結（連 <a href="http..."> 皆禁止）
        if (dir === DIST_EXT) {
          assert.equal(/https?:\/\//i.test(text), false, `${rel} 擴充目錄禁止任何外部 URL`);
        }
      }
      if (ext === ".css") {
        assert.equal(/url\(\s*["']?https?:\/\//i.test(text), false, `${rel} CSS 含外部 HTTP URL`);
      }
      if (ext === ".js") {
        assert.equal(evalCallRe.test(text), false, `${rel} 含違規 eval / new Function`);
        assert.equal(netCallRe.test(text), false, `${rel} 含禁止的網路請求 API`);
        // 實測語法完全合法且無殘留 ESM import/export
        new vm.Script(text, { filename: rel });
        assert.equal(/^\s*(?:import|export)\s/m.test(text), false, `${rel} 不應殘留未打包的 ESM import/export`);
      }
    }
  }
});

console.log("\n=== [3] 免安裝網頁試玩版與 ZIP 商店包實測解壓 ===");

await test("dist/web/index.html、privacy.html 與下載 ZIP 資源完整存在且零外部資源載入", () => {
  for (const pageName of ["index.html", "privacy.html"]) {
    const pagePath = path.join(DIST_WEB, pageName);
    assert.ok(fs.existsSync(pagePath), `缺少 dist/web/${pageName}`);
    const html = fs.readFileSync(pagePath, "utf8");
    // 1) 資源載入標籤（link / script / img）嚴禁外部 HTTP(S) 並須對應本機存在檔案
    const assetRefs = [...html.matchAll(/<(?:link|script|img)\b[^>]*(?:href|src)="([^"]+)"/gi)].map((m) => m[1]);
    assert.ok(assetRefs.length >= 2, `${pageName} 應引用 favicon 與 CSS/JS`);
    for (const ref of assetRefs) {
      assert.equal(/^https?:\/\//i.test(ref), false, `dist/web/${pageName} 禁止外部資源：${ref}`);
      assert.ok(fs.existsSync(path.join(DIST_WEB, ref)), `dist/web/${pageName} 缺少引用檔：${ref}`);
    }
    // 2) 本機相對超連結（如 ./privacy.html、./downloads/*.zip）皆須存在於 dist/web/
    const linkRefs = [...html.matchAll(/<a\b[^>]*href="([^"]+)"/gi)].map((m) => m[1]);
    for (const ref of linkRefs) {
      if (/^https?:\/\//i.test(ref) || ref.startsWith("#")) continue;
      assert.ok(fs.existsSync(path.join(DIST_WEB, ref)), `dist/web/${pageName} 缺少站內連結目標：${ref}`);
    }
  }
  const webZip = path.join(DIST_WEB, "downloads", "cat-companion-ext-v1.5.0.zip");
  assert.ok(fs.existsSync(webZip), "缺少 dist/web/downloads/cat-companion-ext-v1.5.0.zip");
  assert.ok(fs.readFileSync(webZip).equals(fs.readFileSync(ZIP_PATH)), "網頁下載 ZIP 與 dist 主 ZIP 位元不一致");
});

await test("dist/cat-companion-ext-v1.5.0.zip 可無損解壓、總容量 < 950 KB、根目錄即 manifest.json 且與 dist/extension 100% 位元一致", () => {
  assert.ok(fs.existsSync(ZIP_PATH), "缺少 dist/cat-companion-ext-v1.5.0.zip");
  const zipBuf = fs.readFileSync(ZIP_PATH);
  assert.ok(zipBuf.length < 950 * 1024, `ZIP 封裝包應小於 950 KB，實得 ${(zipBuf.length / 1024).toFixed(1)} KB`);
  const extracted = parseAndExtractZip(zipBuf);
  assert.ok(extracted.has("manifest.json"), "ZIP 根目錄必須直接為 manifest.json");

  const diskFiles = listAllFiles(DIST_EXT);
  assert.equal(extracted.size, diskFiles.length, "ZIP 檔案數須與 dist/extension 一致");
  for (const full of diskFiles) {
    const rel = path.relative(DIST_EXT, full).split(path.sep).join("/");
    assert.equal(rel.includes("\\"), false, "ZIP 路徑必須使用正斜線 /");
    assert.ok(extracted.has(rel), `ZIP 缺少 ${rel}`);
    const expectedBytes = fs.readFileSync(full);
    assert.ok(extracted.get(rel).equals(expectedBytes), `ZIP 內 ${rel} 解壓內容與原檔不符`);
  }
});

console.log("\n=== [4] 統一儲存層 storageAdapter 預設值、6 槽位與跨分頁同步 ===");

await test("預設值為藍灰曼赤肯傑利、支援別名正規化、6 槽位上限、配方往返與 chrome.storage.onChanged 即時同步", async () => {
  const def = createDefaultState();
  assert.equal(def.enabled, true);
  assert.equal(def.autoHideOnMeeting, true);
  assert.equal(def.contextMenuMode, "cat_or_alt");
  assert.equal(def.moodMode, "lively");
  assert.equal(def.scale, 1.0);
  assert.equal(def.appearance.coat, "jerry_blue");
  assert.equal(def.appearance.bodyType, "munchkin");
  assert.equal(def.appearance.material, "short_fur");
  assert.equal(def.appearance.materialStrength, 0.55);
  assert.equal(def.appearance.name, "傑利");

  // 別名正規化：coatId / materialId
  const aliased = normalizeState({
    appearance: { coatId: "calico", materialId: "knit", materialStrength: 0.85, name: "小花" },
  });
  assert.equal(aliased.appearance.coat, "calico");
  assert.equal(aliased.appearance.material, "knit");
  assert.equal(aliased.appearance.name, "小花");

  // 模擬 chrome.storage.local 測試跨分頁同步、6 槽位與玩具指令派發
  const store = {};
  const listeners = new Set();
  globalThis.chrome = {
    runtime: {},
    storage: {
      local: {
        get(keys, cb) {
          const res = {};
          for (const k of keys) if (k in store) res[k] = store[k];
          cb(res);
        },
        set(obj, cb) {
          const changes = {};
          for (const [k, v] of Object.entries(obj)) {
            changes[k] = { oldValue: store[k], newValue: v };
            store[k] = v;
          }
          for (const fn of listeners) fn(changes, "local");
          if (cb) cb();
        },
      },
      onChanged: {
        addListener(fn) { listeners.add(fn); },
        removeListener(fn) { listeners.delete(fn); },
      },
    },
  };

  try {
    let syncedCount = 0;
    let lastSyncedCoat = "";
    const unsubState = subscribeState((st) => {
      syncedCount += 1;
      lastSyncedCoat = st.appearance.coat;
    });

    let lastToy = "";
    const unsubCmd = subscribeToyCommands((cmd) => {
      lastToy = cmd.kind;
    });

    await saveState({ appearance: { coat: "tuxedo", name: "小賓士" }, contextMenuMode: "page" });
    assert.ok(syncedCount >= 1);
    assert.equal(lastSyncedCoat, "tuxedo");
    const afterCtx = await loadState();
    assert.equal(afterCtx.contextMenuMode, "page");

    await dispatchToyCommand("box");
    assert.equal(lastToy, "box");

    // 測試最多 6 個自訂槽位
    const doc = new PaintDocument({ coatId: "calico" });
    doc.paintStroke("front", [{ x: 128, y: 92 }], { brush: "solid", color: "#3388FF", size: 16 });
    const paintRle = doc.exportSerialized("rle");

    for (let i = 1; i <= 8; i += 1) {
      await saveSlot({
        id: null,
        name: `貓咪${i}`,
        appearance: { coat: "calico", bodyType: "munchkin", material: "long_fur", faceStyle: "sparkle" },
        paintData: paintRle,
      });
    }
    const loaded = await loadState();
    assert.equal(loaded.savedSlots.length, MAX_SLOTS, "槽位數必須精準封頂於 6");

    const firstSlotId = loaded.savedSlots[0].id;
    const afterApply = await applySlot(firstSlotId);
    assert.equal(afterApply.activeSlotId, firstSlotId);
    assert.equal(afterApply.paintData?.format, "rle");

    const afterDel = await deleteSlot(firstSlotId);
    assert.equal(afterDel.savedSlots.length, MAX_SLOTS - 1);

    // 配方匯出／匯入往返（含新版 6 眼型與長毛質感）
    const bundleText = exportRecipeBundle({
      name: "藍灰傑利特調",
      appearance: afterApply.appearance,
      paintData: paintRle,
    });
    const imported = importRecipeBundle(bundleText);
    assert.equal(imported.ok, true);
    assert.equal(imported.name, "藍灰傑利特調");
    assert.equal(imported.appearance.material, "long_fur");
    assert.equal(imported.appearance.faceStyle, "sparkle");
    assert.equal(imported.paintData?.format, "rle");

    unsubState();
    unsubCmd();
  } finally {
    delete globalThis.chrome;
  }
});

console.log(`\n結果：${passed} 通過，${failed} 失敗\n`);
if (failed > 0) {
  process.exit(1);
}
