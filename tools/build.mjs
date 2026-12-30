// 管什麼：零外部依賴一鍵建置與打包腳本（ESM→自包含 IIFE 打包、4 尺寸 PNG 圖示生成、產出 dist/extension、dist/web 與標準 ZIP 商店包）。
// 誰呼叫：`npm run build` 或 `node tools/build.mjs`。
// 關鍵數值：ZIP 檔名為 dist/cat-companion-ext-v1.2.0.zip（根目錄即 manifest.json），每支打包 JS 均經 vm.Script 語法實檢。

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { crc32, generateAllIcons } from "./generate_icons.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const DIST_EXT = path.join(ROOT, "dist", "extension");
const DIST_WEB = path.join(ROOT, "dist", "web");
const ZIP_OUT = path.join(ROOT, "dist", "cat-companion-ext-v1.2.0.zip");

function toPosixRel(absPath) {
  return path.relative(ROOT, absPath).split(path.sep).join("/");
}

// --- 詞法安全頂層 ESM→IIFE 模組轉換器（自動跳過註解、字串、樣板字面量與非頂層區塊） ---

function scanTopLevelStatements(src) {
  const len = src.length;
  let i = 0;
  let braceDepth = 0;
  const spans = [];

  const skipCommentOrString = () => {
    const ch = src[i];
    const next = src[i + 1];
    if (ch === "/" && next === "/") {
      i += 2;
      while (i < len && src[i] !== "\n") i += 1;
      return true;
    }
    if (ch === "/" && next === "*") {
      i += 2;
      while (i < len && !(src[i] === "*" && src[i + 1] === "/")) i += 1;
      i = Math.min(len, i + 2);
      return true;
    }
    if (ch === "'" || ch === '"') {
      const q = ch;
      i += 1;
      while (i < len) {
        if (src[i] === "\\") {
          i += 2;
          continue;
        }
        if (src[i] === q) {
          i += 1;
          break;
        }
        i += 1;
      }
      return true;
    }
    if (ch === "`") {
      i += 1;
      while (i < len) {
        if (src[i] === "\\") {
          i += 2;
          continue;
        }
        if (src[i] === "`") {
          i += 1;
          break;
        }
        if (src[i] === "$" && src[i + 1] === "{") {
          i += 2;
          let exprDepth = 1;
          while (i < len && exprDepth > 0) {
            if (skipCommentOrString()) continue;
            if (src[i] === "{") exprDepth += 1;
            else if (src[i] === "}") exprDepth -= 1;
            i += 1;
          }
          continue;
        }
        i += 1;
      }
      return true;
    }
    return false;
  };

  while (i < len) {
    if (skipCommentOrString()) continue;
    const ch = src[i];
    if (ch === "{") {
      braceDepth += 1;
      i += 1;
      continue;
    }
    if (ch === "}") {
      braceDepth = Math.max(0, braceDepth - 1);
      i += 1;
      continue;
    }

    if (braceDepth === 0) {
      const prevCh = i > 0 ? src[i - 1] : "\n";
      const atBoundary = /[\s;\n\r]/.test(prevCh);
      if (atBoundary && src.startsWith("import", i) && /[\s{*'"]/.test(src[i + 6] || "")) {
        const start = i;
        while (i < len && src[i] !== ";") {
          if (skipCommentOrString()) continue;
          i += 1;
        }
        if (src[i] === ";") i += 1;
        spans.push({ kind: "import", start, end: i, text: src.slice(start, i) });
        continue;
      }
      if (atBoundary && src.startsWith("export", i) && /[\s{*]/.test(src[i + 6] || "")) {
        const start = i;
        // 偵測 `export { ... };` 或 `export async function` / `export function` / `export class` / `export const|let|var`
        const rest = src.slice(i);
        const reExportList = /^export\s*\{([^}]+)\}\s*(?:from\s*["']([^"']+)["'])?\s*;?/.exec(rest);
        if (reExportList) {
          const end = start + reExportList[0].length;
          spans.push({ kind: "export-list", start, end, text: reExportList[0], body: reExportList[1], from: reExportList[2] || null });
          i = end;
          continue;
        }
        const reDecl = /^export\s+(async\s+function|function|class|const|let|var)\s+([A-Za-z_$][\w$]*)/.exec(rest);
        if (reDecl) {
          const keywordEnd = start + rest.indexOf(reDecl[1]);
          spans.push({ kind: "export-decl", start, end: keywordEnd, name: reDecl[2] });
          i = keywordEnd;
          continue;
        }
      }
    }
    i += 1;
  }
  return spans;
}

function parseImportClause(stmt, fromFileAbs) {
  const fromMatch = /from\s*["']([^"']+)["']\s*;?$/.exec(stmt);
  if (!fromMatch) {
    const sideEffect = /^import\s*["']([^"']+)["']\s*;?$/.exec(stmt);
    if (!sideEffect) throw new Error(`無法解析 import 語法 (${fromFileAbs}): ${stmt}`);
    const depAbs = path.resolve(path.dirname(fromFileAbs), sideEffect[1]);
    return { depAbs, code: `__req(${JSON.stringify(toPosixRel(depAbs))});` };
  }
  const spec = fromMatch[1];
  const depAbs = path.resolve(path.dirname(fromFileAbs), spec);
  const depId = toPosixRel(depAbs);
  const clause = stmt.slice("import".length, fromMatch.index).trim();

  // 支援具名 import { a, b as c }
  if (clause.startsWith("{")) {
    const inner = clause.replace(/^\{/, "").replace(/\}$/, "").trim();
    const props = inner
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((part) => {
        const asMatch = /^([A-Za-z_$][\w$]*)\s+as\s+([A-Za-z_$][\w$]*)$/.exec(part);
        return asMatch ? `${asMatch[1]}: ${asMatch[2]}` : part;
      });
    return { depAbs, code: `const { ${props.join(", ")} } = __req(${JSON.stringify(depId)});` };
  }

  // 支援 import * as ns
  const nsMatch = /^\*\s+as\s+([A-Za-z_$][\w$]*)$/.exec(clause);
  if (nsMatch) {
    return { depAbs, code: `const ${nsMatch[1]} = __req(${JSON.stringify(depId)});` };
  }

  // 支援預設 import foo
  return { depAbs, code: `const ${clause} = __req(${JSON.stringify(depId)}).default;` };
}

function transformModule(fileAbs) {
  const src = fs.readFileSync(fileAbs, "utf8");
  const spans = scanTopLevelStatements(src);
  const deps = [];
  const exportedBindings = [];

  let out = "";
  let cursor = 0;

  for (const sp of spans) {
    out += src.slice(cursor, sp.start);
    if (sp.kind === "import") {
      const parsed = parseImportClause(sp.text, fileAbs);
      deps.push(parsed.depAbs);
      out += parsed.code;
    } else if (sp.kind === "export-decl") {
      exportedBindings.push([sp.name, sp.name]);
      // 移除 `export ` 保留原宣告
    } else if (sp.kind === "export-list") {
      const items = sp.body
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (sp.from) {
        const depAbs = path.resolve(path.dirname(fileAbs), sp.from);
        deps.push(depAbs);
        const depId = toPosixRel(depAbs);
        const tmpName = `__reexp_${deps.length}`;
        out += `const ${tmpName} = __req(${JSON.stringify(depId)});\n`;
        for (const item of items) {
          const asMatch = /^([A-Za-z_$][\w$]*)\s+as\s+([A-Za-z_$][\w$]*)$/.exec(item);
          const srcName = asMatch ? asMatch[1] : item;
          const outName = asMatch ? asMatch[2] : item;
          out += `__exp[${JSON.stringify(outName)}] = ${tmpName}[${JSON.stringify(srcName)}];\n`;
        }
      } else {
        for (const item of items) {
          const asMatch = /^([A-Za-z_$][\w$]*)\s+as\s+([A-Za-z_$][\w$]*)$/.exec(item);
          exportedBindings.push(asMatch ? [asMatch[2], asMatch[1]] : [item, item]);
        }
      }
    }
    cursor = sp.end;
  }
  out += src.slice(cursor);

  if (exportedBindings.length > 0) {
    out += "\n";
    for (const [expName, localName] of exportedBindings) {
      out += `__exp[${JSON.stringify(expName)}] = ${localName};\n`;
    }
  }

  return { id: toPosixRel(fileAbs), code: out, deps };
}

function bundleEntryToIife(entryRel, outAbs) {
  const entryAbs = path.resolve(ROOT, entryRel);
  const visited = new Map();
  const order = [];

  const walk = (absPath) => {
    const norm = path.resolve(absPath);
    if (visited.has(norm)) return;
    visited.set(norm, null);
    const mod = transformModule(norm);
    for (const dep of mod.deps) walk(dep);
    visited.set(norm, mod);
    order.push(mod);
  };

  walk(entryAbs);
  const entryId = toPosixRel(entryAbs);

  const chunks = [];
  chunks.push(`/* Auto-bundled by tools/build.mjs (zero external deps, strict MV3 CSP compliant) */`);
  chunks.push(`(function () {`);
  chunks.push(`"use strict";`);
  chunks.push(`const __mods = {`);
  for (const mod of order) {
    chunks.push(`${JSON.stringify(mod.id)}: function (__exp, __req) {`);
    chunks.push(mod.code);
    chunks.push(`},`);
  }
  chunks.push(`};`);
  chunks.push(`const __cache = Object.create(null);`);
  chunks.push(`function __req(id) {`);
  chunks.push(`  if (__cache[id]) return __cache[id].exports;`);
  chunks.push(`  const fn = __mods[id];`);
  chunks.push(`  if (!fn) throw new Error("Missing bundled module: " + id);`);
  chunks.push(`  const m = { exports: {} };`);
  chunks.push(`  __cache[id] = m;`);
  chunks.push(`  fn(m.exports, __req);`);
  chunks.push(`  return m.exports;`);
  chunks.push(`}`);
  chunks.push(`__req(${JSON.stringify(entryId)});`);
  chunks.push(`})();\n`);

  const finalCode = chunks.join("\n");
  // 以 Node 原生 vm.Script 即時驗證語法 100% 合法，絕不輸出壞掉的 bundle
  new vm.Script(finalCode, { filename: path.basename(outAbs) });

  fs.mkdirSync(path.dirname(outAbs), { recursive: true });
  fs.writeFileSync(outAbs, finalCode, "utf8");
  return { outAbs, modules: order.length, bytes: Buffer.byteLength(finalCode, "utf8") };
}

// --- 純 Node 標準 PKZIP 打包器（強制 POSIX 斜線路徑，確保 Chrome Web Store / Edge Add-ons 零報錯） ---

function collectFilesRecursively(dir, baseDir = dir) {
  const out = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFilesRecursively(full, baseDir));
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, full).split(path.sep).join("/");
      out.push({ abs: full, rel });
    }
  }
  return out;
}

function writeStandardZip(sourceDir, outZipPath) {
  const files = collectFilesRecursively(sourceDir);
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  // 固定 DOS 時間（2026-12-30 12:00:00）讓打包具備可重現性
  const dosTime = (12 << 11) | (0 << 5) | 0;
  const dosDate = ((2026 - 1980) << 9) | (12 << 5) | 30;

  for (const file of files) {
    const raw = fs.readFileSync(file.abs);
    const deflated = zlib.deflateRawSync(raw, { level: 9 });
    const useDeflate = deflated.length < raw.length;
    const payload = useDeflate ? deflated : raw;
    const method = useDeflate ? 8 : 0;
    const crc = crc32(raw);
    const nameBuf = Buffer.from(file.rel, "utf8");

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // local header signature
    localHeader.writeUInt16LE(20, 4); // version needed 2.0
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, payload);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // central dir signature
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  const zipBuf = Buffer.concat([...localParts, centralBuf, eocd]);
  fs.mkdirSync(path.dirname(outZipPath), { recursive: true });
  fs.writeFileSync(outZipPath, zipBuf);

  const sha256 = crypto.createHash("sha256").update(zipBuf).digest("hex");
  return { fileCount: files.length, bytes: zipBuf.length, sha256 };
}

function copyStatic(srcRel, dstAbs) {
  const srcAbs = path.resolve(ROOT, srcRel);
  fs.mkdirSync(path.dirname(dstAbs), { recursive: true });
  fs.copyFileSync(srcAbs, dstAbs);
}

function cleanDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function main() {
  console.log("=== Building cat-companion-ext (MV3 Extension + Web Showcase) ===");
  cleanDir(DIST_EXT);
  cleanDir(DIST_WEB);

  // 1. 生成 4 尺寸藍灰曼赤肯傑利 PNG 圖示
  const icons = generateAllIcons(path.join(DIST_EXT, "icons"));
  console.log(`Icons: ${icons.map((i) => `${i.size}px (${i.bytes}B)`).join(", ")}`);

  // 2. 打包 Chrome / Edge Manifest V3 擴充
  copyStatic("src/extension/manifest.json", path.join(DIST_EXT, "manifest.json"));
  copyStatic("src/extension/popup.html", path.join(DIST_EXT, "popup.html"));
  copyStatic("src/extension/popup.css", path.join(DIST_EXT, "popup.css"));
  copyStatic("src/studio/studio.html", path.join(DIST_EXT, "studio.html"));
  copyStatic("src/studio/studio.css", path.join(DIST_EXT, "studio.css"));

  const extBundles = [
    bundleEntryToIife("src/extension/background.js", path.join(DIST_EXT, "background.js")),
    bundleEntryToIife("src/extension/content.js", path.join(DIST_EXT, "content.js")),
    bundleEntryToIife("src/extension/popup.js", path.join(DIST_EXT, "popup.js")),
    bundleEntryToIife("src/studio/studioEntry.js", path.join(DIST_EXT, "studio.js")),
  ];
  for (const b of extBundles) {
    console.log(`Ext bundle: ${toPosixRel(b.outAbs)} (${b.modules} modules, ${(b.bytes / 1024).toFixed(1)} KB)`);
  }

  // 3. 打包免安裝網頁試玩版（可直接部署 GitHub Pages）
  copyStatic("src/web/index.html", path.join(DIST_WEB, "index.html"));
  copyStatic("src/web/privacy.html", path.join(DIST_WEB, "privacy.html"));
  copyStatic("src/web/web.css", path.join(DIST_WEB, "web.css"));
  copyStatic("src/studio/studio.css", path.join(DIST_WEB, "studio.css"));
  fs.copyFileSync(path.join(DIST_EXT, "icons", "icon-128.png"), path.join(DIST_WEB, "favicon.png"));

  const webBundle = bundleEntryToIife("src/web/webApp.js", path.join(DIST_WEB, "app.js"));
  console.log(`Web bundle: ${toPosixRel(webBundle.outAbs)} (${webBundle.modules} modules, ${(webBundle.bytes / 1024).toFixed(1)} KB)`);

  // 4. 封裝商店上架標準 ZIP，同步複製進網頁下載區並輸出 SHA-256
  const zipInfo = writeStandardZip(DIST_EXT, ZIP_OUT);
  const webZipOut = path.join(DIST_WEB, "downloads", path.basename(ZIP_OUT));
  fs.mkdirSync(path.dirname(webZipOut), { recursive: true });
  fs.copyFileSync(ZIP_OUT, webZipOut);
  console.log(`ZIP package: ${toPosixRel(ZIP_OUT)} (${zipInfo.fileCount} files, ${(zipInfo.bytes / 1024).toFixed(1)} KB)`);
  console.log(`Web download: ${toPosixRel(webZipOut)} (${(zipInfo.bytes / 1024).toFixed(1)} KB)`);
  console.log(`SHA-256: ${zipInfo.sha256}`);
  console.log("=== Build complete ===");
}

main();
