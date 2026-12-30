// 管什麼：2D 四視圖（front/back/left/right）256×256 塗色系統、圓滾滾萌貓塗色本輪廓、6 種專業畫筆、對稱／油漆桶／吸管／30 步 Undo-Redo、4px 智能接縫外擴補色與 8 款花色底圖烘培。
// 誰呼叫：renderer.js、塗裝工作室 UI 與 tests/core.test.mjs（純 RGBA 像素緩衝實作，Node 與瀏覽器皆可 100% 實跑）。
// 關鍵數值：PAINT_SIZE（256）、MAX_HISTORY（30）、SEAM_BLEED_RADIUS（4px）、BRUSH_IDS（6 筆刷）、STAMP_IDS（5 印章）。

import { COATS, DEFAULT_COAT_ID, resolveCoat } from "./coats.js";

export const PAINT_SIZE = 256;
export const MAX_HISTORY = 30;
export const SEAM_BLEED_RADIUS = 4;

export const VIEW_IDS = ["front", "back", "left", "right"];
export const BRUSH_IDS = ["fur", "airbrush", "solid", "tabby", "stamp", "eraser"];
export const STAMP_IDS = ["heart", "star", "paw", "moon", "fish"];

export const REGION_IDS = {
  outside: 0,
  head: 1,
  earL: 2,
  earR: 3,
  body: 4,
  tail: 5,
  frontLegs: 6,
  backLegs: 7,
};

export const REGION_NAMES = {
  0: "outside",
  1: "head",
  2: "earL",
  3: "earR",
  4: "body",
  5: "tail",
  6: "frontLegs",
  7: "backLegs",
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// --- 色彩工具（支援 Hex #RGB / #RRGGBB、hsl(...) 與 {h, s, l}） ---

export function hslToRgb(h, s, l) {
  const hue = (((h % 360) + 360) % 360) / 360;
  const sat = clamp(s > 1 ? s / 100 : s, 0, 1);
  const lig = clamp(l > 1 ? l / 100 : l, 0, 1);
  if (sat === 0) {
    const v = Math.round(lig * 255);
    return [v, v, v];
  }
  const q = lig < 0.5 ? lig * (1 + sat) : lig + sat - lig * sat;
  const p = 2 * lig - q;
  const hue2rgb = (t) => {
    let u = t;
    if (u < 0) u += 1;
    if (u > 1) u -= 1;
    if (u < 1 / 6) return p + (q - p) * 6 * u;
    if (u < 1 / 2) return q;
    if (u < 2 / 3) return p + (q - p) * (2 / 3 - u) * 6;
    return p;
  };
  return [Math.round(hue2rgb(hue + 1 / 3) * 255), Math.round(hue2rgb(hue) * 255), Math.round(hue2rgb(hue - 1 / 3) * 255)];
}

export function parseColorToRgba(input, alpha = 1) {
  const a = Math.round(clamp(alpha, 0, 1) * 255);
  if (Array.isArray(input) && input.length >= 3) {
    return [clamp(Math.round(input[0]), 0, 255), clamp(Math.round(input[1]), 0, 255), clamp(Math.round(input[2]), 0, 255), a];
  }
  if (input && typeof input === "object" && "h" in input) {
    const [r, g, b] = hslToRgb(input.h, input.s ?? 70, input.l ?? 55);
    return [r, g, b, a];
  }
  const str = String(input ?? "#6E7E91").trim();
  const shortHex = /^#([0-9a-fA-F]{3})$/.exec(str);
  if (shortHex) {
    const s = shortHex[1];
    return [parseInt(s[0] + s[0], 16), parseInt(s[1] + s[1], 16), parseInt(s[2] + s[2], 16), a];
  }
  const fullHex = /^#([0-9a-fA-F]{6})$/.exec(str);
  if (fullHex) {
    const n = parseInt(fullHex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
  }
  const hslMatch = /^hsl\(\s*([\d.]+)\s*,\s*([\d.]+)%?\s*,\s*([\d.]+)%?\s*\)$/i.exec(str);
  if (hslMatch) {
    const [r, g, b] = hslToRgb(Number(hslMatch[1]), Number(hslMatch[2]), Number(hslMatch[3]));
    return [r, g, b, a];
  }
  return [110, 126, 145, a];
}

export function rgbaToHex(r, g, b) {
  const h = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0").toUpperCase();
  return `#${h(r)}${h(g)}${h(b)}`;
}

// --- 2D 四視圖「圓滾滾萌貓塗色本」平面線稿輪廓與部位遮罩（與右側 2.5D 活貓頭身比例 1:1 統一） ---

function distToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const len2 = vx * vx + vy * vy || 1;
  const t = clamp(((px - ax) * vx + (py - ay) * vy) / len2, 0, 1);
  return { d: Math.hypot(px - (ax + vx * t), py - (ay + vy * t)), t };
}

function insideCapsule(px, py, ax, ay, bx, by, rA, rB) {
  const { d, t } = distToSegment(px, py, ax, ay, bx, by);
  return d <= rA * (1 - t) + rB * t;
}

function insideEllipse(px, py, cx, cy, rx, ry) {
  const dx = (px - cx) / rx;
  const dy = (py - cy) / ry;
  return dx * dx + dy * dy <= 1;
}

function insideTriangle(px, py, ax, ay, bx, by, cx, cy) {
  const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
  const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
  const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

// 飽滿柔和圓尖三角形萌貓耳（平滑二次曲線外擴，與 renderer.js drawPlushCatEar 同款輪廓）
function insidePlushEar(px, py, bx, by, tx, ty, baseHalfW, midHalfW, tipR) {
  const vx = tx - bx;
  const vy = ty - by;
  const len = Math.hypot(vx, vy) || 1;
  const ux = vx / len;
  const uy = vy / len;
  const dx = px - bx;
  const dy = py - by;
  const proj = dx * ux + dy * uy;
  const perp = Math.abs(-dx * uy + dy * ux);

  if (proj < -6) return false;
  if (proj >= len) {
    return Math.hypot(px - tx, py - ty) <= tipR;
  }
  const t = clamp(proj / len, 0, 1);
  // 圓潤微鼓的毛絨貓耳寬度曲線（底部寬實、中段微飽滿、尖端圓鈍）
  const halfW = baseHalfW * Math.pow(1 - t, 1.15) + midHalfW * 2 * t * (1 - t) * 0.55 + tipR * Math.pow(t, 0.85);
  return perp <= halfW;
}

// 計算四視圖對應 256×256 萌貓塗色本區域編號（大圓頭＋飽滿萌耳＋圓軟身體＋短圓小爪＋自然彎曲小尾）
function classifyTemplatePixel(viewId, x, y) {
  if (viewId === "front" || viewId === "back") {
    const isBack = viewId === "back";
    // 1. 大圓頭（上額圓潤＋下臉頰微澎，重現活貓超萌頭臉輪廓）
    if (insideEllipse(x, y, 128, 90, 55, 45) || insideEllipse(x, y, 128, 102, 58, 35)) {
      return REGION_IDS.head;
    }
    // 2. 飽滿微傾三角形萌耳
    const leftEarId = isBack ? REGION_IDS.earR : REGION_IDS.earL;
    const rightEarId = isBack ? REGION_IDS.earL : REGION_IDS.earR;
    if (insidePlushEar(x, y, 96, 66, 82, 24, 24, 18, 6.2)) {
      return leftEarId;
    }
    if (insidePlushEar(x, y, 160, 66, 174, 24, 24, 18, 6.2)) {
      return rightEarId;
    }
    // 3. 自然柔和 S 彎曲小尾
    if (isBack) {
      if (
        insideCapsule(x, y, 134, 186, 166, 170, 12, 10.5) ||
        insideCapsule(x, y, 166, 170, 190, 138, 10.5, 9.2) ||
        insideCapsule(x, y, 190, 138, 192, 102, 9.2, 8.2) ||
        insideCapsule(x, y, 192, 102, 178, 80, 8.2, 7.2)
      ) {
        return REGION_IDS.tail;
      }
    } else if (
      insideCapsule(x, y, 168, 184, 195, 166, 11, 9.5) ||
      insideCapsule(x, y, 195, 166, 208, 134, 9.5, 8.4) ||
      insideCapsule(x, y, 208, 134, 198, 108, 8.4, 7.4)
    ) {
      return REGION_IDS.tail;
    }
    // 4. 短圓可愛小爪（貼緊圓軟下身，告別生硬長方形積木腿！）
    if (insideCapsule(x, y, 109, 194, 108, 212, 13.8, 13.2) || insideCapsule(x, y, 147, 194, 148, 212, 13.8, 13.2)) {
      return isBack ? REGION_IDS.backLegs : REGION_IDS.frontLegs;
    }
    if (insideCapsule(x, y, 84, 195, 82, 210, 12.2, 11.4) || insideCapsule(x, y, 172, 195, 174, 210, 12.2, 11.4)) {
      return isBack ? REGION_IDS.frontLegs : REGION_IDS.backLegs;
    }
    // 5. 圓軟西洋梨狀萌貓身體
    if (insideEllipse(x, y, 128, 152, 44, 34) || insideEllipse(x, y, 128, 177, 53, 36)) {
      return REGION_IDS.body;
    }
    return REGION_IDS.outside;
  }

  // 側視圖：right（面向右 +X）與 left（面向左 -X，左右鏡像）
  const sx = viewId === "left" ? PAINT_SIZE - 1 - x : x;
  // 1. 圓潤側面萌大頭（含飽滿臉頰與柔順鼻額弧線）
  if (insideEllipse(sx, y, 166, 90, 48, 41) || insideEllipse(sx, y, 173, 100, 43, 31)) {
    return REGION_IDS.head;
  }
  // 2. 近側與遠側飽滿萌耳
  if (insidePlushEar(sx, y, 157, 62, 153, 24, 20, 15, 5.8)) {
    return viewId === "right" ? REGION_IDS.earR : REGION_IDS.earL;
  }
  if (insidePlushEar(sx, y, 175, 62, 180, 29, 15, 11, 4.8)) {
    return viewId === "right" ? REGION_IDS.earL : REGION_IDS.earR;
  }
  // 3. 優雅上揚 S 彎曲蓬鬆小尾
  if (
    insideCapsule(sx, y, 66, 154, 44, 134, 12.2, 10.5) ||
    insideCapsule(sx, y, 44, 134, 35, 98, 10.5, 9.2) ||
    insideCapsule(sx, y, 35, 98, 48, 70, 9.2, 7.8)
  ) {
    return REGION_IDS.tail;
  }
  // 4. 短圓曼赤肯感小前爪與圓潤後腿小爪
  if (insideCapsule(sx, y, 152, 184, 156, 210, 13.8, 12.2) || insideCapsule(sx, y, 136, 186, 139, 208, 11.4, 10.2)) {
    return REGION_IDS.frontLegs;
  }
  if (insideCapsule(sx, y, 86, 182, 84, 210, 15.2, 12.2) || insideCapsule(sx, y, 103, 184, 101, 208, 11.8, 10.2)) {
    return REGION_IDS.backLegs;
  }
  // 5. 圓滾滾軟豆身體與平滑頸胸過渡
  if (
    insideCapsule(sx, y, 90, 164, 150, 152, 38, 36) ||
    insideCapsule(sx, y, 148, 146, 163, 114, 27, 24) ||
    insideEllipse(sx, y, 88, 166, 37, 35)
  ) {
    return REGION_IDS.body;
  }
  return REGION_IDS.outside;
}

const templateCache = new Map();

export function getViewTemplate(viewId) {
  const safeView = VIEW_IDS.includes(viewId) ? viewId : "front";
  if (templateCache.has(safeView)) return templateCache.get(safeView);

  const regionMask = new Uint8Array(PAINT_SIZE * PAINT_SIZE);
  const silhouetteMask = new Uint8Array(PAINT_SIZE * PAINT_SIZE);
  let minX = PAINT_SIZE;
  let minY = PAINT_SIZE;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < PAINT_SIZE; y += 1) {
    for (let x = 0; x < PAINT_SIZE; x += 1) {
      const idx = y * PAINT_SIZE + x;
      const r = classifyTemplatePixel(safeView, x, y);
      regionMask[idx] = r;
      if (r > 0) {
        silhouetteMask[idx] = 1;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  // 標記剪影輪廓線像素（供塗裝工作室疊加柔和插畫線稿與部位分隔）
  const outlineMask = new Uint8Array(PAINT_SIZE * PAINT_SIZE);
  for (let y = 1; y < PAINT_SIZE - 1; y += 1) {
    for (let x = 1; x < PAINT_SIZE - 1; x += 1) {
      const idx = y * PAINT_SIZE + x;
      const r = regionMask[idx];
      if (r === 0) continue;
      const s = silhouetteMask[idx];
      const outerEdge =
        silhouetteMask[idx - 1] !== s ||
        silhouetteMask[idx + 1] !== s ||
        silhouetteMask[idx - PAINT_SIZE] !== s ||
        silhouetteMask[idx + PAINT_SIZE] !== s;
      if (outerEdge) {
        outlineMask[idx] = 2;
      } else if (
        regionMask[idx - 1] !== r ||
        regionMask[idx + 1] !== r ||
        regionMask[idx - PAINT_SIZE] !== r ||
        regionMask[idx + PAINT_SIZE] !== r
      ) {
        outlineMask[idx] = 1;
      }
    }
  }

  const tpl = {
    viewId: safeView,
    width: PAINT_SIZE,
    height: PAINT_SIZE,
    regionMask,
    silhouetteMask,
    outlineMask,
    bounds: { minX, minY, maxX, maxY, width: maxX - minX + 1, height: maxY - minY + 1 },
  };
  templateCache.set(safeView, tpl);
  return tpl;
}

// --- 360° 視角權重計算（保證 4 視圖權重恆非負、平滑連續、總和精準等於 1.0） ---

export function computeViewBlendWeights(yawRad) {
  const c = Math.cos(yawRad);
  const s = Math.sin(yawRad);
  const right = c > 0 ? c * c : 0;
  const left = c < 0 ? c * c : 0;
  const front = s > 0 ? s * s : 0;
  const back = s < 0 ? s * s : 0;

  const weights = { front, back, left, right };
  const active = VIEW_IDS
    .map((id) => ({ id, weight: weights[id] }))
    .filter((item) => item.weight > 0.0005)
    .sort((a, b) => b.weight - a.weight);

  return {
    weights,
    primary: active[0] || { id: "front", weight: 1 },
    secondary: active[1] || null,
    horizontalBias: c,
  };
}

// --- 4px 智能接縫外擴補色（避免 2.5D 貼圖邊緣因雙線性採樣或微形變露白縫） ---

export function applySeamBleed(srcPixels, silhouetteMask, width = PAINT_SIZE, height = PAINT_SIZE, radius = SEAM_BLEED_RADIUS) {
  const out = new Uint8ClampedArray(srcPixels);
  let filled = new Uint8Array(silhouetteMask);
  let nextFilled = new Uint8Array(filled);
  const temp = new Uint8ClampedArray(out);

  for (let pass = 0; pass < radius; pass += 1) {
    temp.set(out);
    nextFilled.set(filled);
    for (let y = 0; y < height; y += 1) {
      const yMin = Math.max(0, y - 1);
      const yMax = Math.min(height - 1, y + 1);
      for (let x = 0; x < width; x += 1) {
        const idx = y * width + x;
        if (filled[idx]) continue;

        let sr = 0;
        let sg = 0;
        let sb = 0;
        let sa = 0;
        let count = 0;
        const xMin = Math.max(0, x - 1);
        const xMax = Math.min(width - 1, x + 1);
        for (let ny = yMin; ny <= yMax; ny += 1) {
          for (let nx = xMin; nx <= xMax; nx += 1) {
            const nIdx = ny * width + nx;
            if (!filled[nIdx]) continue;
            const p = nIdx * 4;
            if (out[p + 3] === 0) continue;
            sr += out[p];
            sg += out[p + 1];
            sb += out[p + 2];
            sa += out[p + 3];
            count += 1;
          }
        }
        if (count > 0) {
          const p = idx * 4;
          temp[p] = Math.round(sr / count);
          temp[p + 1] = Math.round(sg / count);
          temp[p + 2] = Math.round(sb / count);
          temp[p + 3] = Math.round(sa / count);
          nextFilled[idx] = 1;
        }
      }
    }
    out.set(temp);
    const swap = filled;
    filled = nextFilled;
    nextFilled = swap;
  }

  return out;
}

// --- 像素混合與 6 種專業畫筆核心 ---

function blendPixel(buf, idx4, r, g, b, alpha) {
  const a = clamp(alpha, 0, 1);
  if (a <= 0.001) return;
  const inv = 1 - a;
  const dstA = buf[idx4 + 3] / 255;
  if (dstA < 0.01) {
    buf[idx4] = r;
    buf[idx4 + 1] = g;
    buf[idx4 + 2] = b;
    buf[idx4 + 3] = Math.round(a * 255);
    return;
  }
  buf[idx4] = Math.round(buf[idx4] * inv + r * a);
  buf[idx4 + 1] = Math.round(buf[idx4 + 1] * inv + g * a);
  buf[idx4 + 2] = Math.round(buf[idx4 + 2] * inv + b * a);
  buf[idx4 + 3] = Math.min(255, Math.round((a + dstA * inv) * 255));
}

function hashSeed(a, b, c = 0) {
  let n = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647);
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function insideStamp(stampId, u, v) {
  if (stampId === "heart") {
    const x = u * 1.15;
    const y = -v * 1.15 + 0.16;
    const eq = Math.pow(x * x + y * y - 0.55, 3) - x * x * y * y * y * 1.35;
    return eq <= 0;
  }
  if (stampId === "star") {
    const r = Math.hypot(u, v);
    if (r > 0.96) return false;
    let inside = false;
    for (let i = 0, j = 9; i < 10; j = i, i += 1) {
      const ai = -Math.PI * 0.5 + (i * Math.PI) / 5;
      const aj = -Math.PI * 0.5 + (j * Math.PI) / 5;
      const ri = i % 2 === 0 ? 0.94 : 0.44;
      const rj = j % 2 === 0 ? 0.94 : 0.44;
      const xi = Math.cos(ai) * ri;
      const yi = Math.sin(ai) * ri;
      const xj = Math.cos(aj) * rj;
      const yj = Math.sin(aj) * rj;
      const intersect = (yi > v) !== (yj > v) && u < ((xj - xi) * (v - yi)) / ((yj - yi) || 1e-6) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }
  if (stampId === "paw") {
    if (insideEllipse(u, v, 0, 0.25, 0.46, 0.36)) return true;
    if (insideEllipse(u, v, -0.52, -0.22, 0.18, 0.22)) return true;
    if (insideEllipse(u, v, -0.18, -0.44, 0.18, 0.22)) return true;
    if (insideEllipse(u, v, 0.18, -0.44, 0.18, 0.22)) return true;
    if (insideEllipse(u, v, 0.52, -0.22, 0.18, 0.22)) return true;
    return false;
  }
  if (stampId === "moon") {
    const inOuter = u * u + v * v <= 0.85 * 0.85;
    const inCut = (u - 0.34) * (u - 0.34) + (v + 0.12) * (v + 0.12) <= 0.68 * 0.68;
    return inOuter && !inCut;
  }
  if (stampId === "fish") {
    const inBody = insideEllipse(u, v, -0.12, 0, 0.58, 0.34);
    const inTail = insideTriangle(u, v, 0.34, 0, 0.86, -0.38, 0.86, 0.38);
    return inBody || inTail;
  }
  return u * u + v * v <= 1;
}

// --- 8 款內建花色烘培到 4 視圖塗色本底稿（同步對齊柔和羽化胸毛與圓潤萌貓比例） ---

function paintBakedPresetOnView(viewId, pixels, template, coat) {
  const { regionMask, silhouetteMask } = template;
  const fur = parseColorToRgba(coat.fur, 1);
  const sec = parseColorToRgba(coat.secondary || coat.fur, 1);
  const acc = parseColorToRgba(coat.accent || coat.innerStroke, 1);
  const earPink = parseColorToRgba(coat.earInner || "#F8B8C8", 1);
  const pat = coat.pattern || coat.id;

  for (let i = 0; i < PAINT_SIZE * PAINT_SIZE; i += 1) {
    const p = i * 4;
    if (!silhouetteMask[i]) {
      pixels[p] = 0;
      pixels[p + 1] = 0;
      pixels[p + 2] = 0;
      pixels[p + 3] = 0;
      continue;
    }
    pixels[p] = fur[0];
    pixels[p + 1] = fur[1];
    pixels[p + 2] = fur[2];
    pixels[p + 3] = 255;
  }

  const blendIfIn = (x, y, rgba, alpha = 1) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= PAINT_SIZE || iy < 0 || iy >= PAINT_SIZE) return;
    const idx = iy * PAINT_SIZE + ix;
    if (!silhouetteMask[idx]) return;
    blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], alpha);
  };

  const paintOval = (cx, cy, rx, ry, rgba, soft = false, onlyRegions = null, maxAlpha = 1) => {
    const x0 = Math.max(0, Math.floor(cx - rx - 1));
    const x1 = Math.min(PAINT_SIZE - 1, Math.ceil(cx + rx + 1));
    const y0 = Math.max(0, Math.floor(cy - ry - 1));
    const y1 = Math.min(PAINT_SIZE - 1, Math.ceil(cy + ry + 1));
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const idx = y * PAINT_SIZE + x;
        if (!silhouetteMask[idx]) continue;
        if (onlyRegions && !onlyRegions.has(regionMask[idx])) continue;
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
        if (d > 1) continue;
        const falloff = soft ? Math.pow(1 - d * d, 1.45) : d > 0.9 ? (1 - d) * 10 : 1;
        blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], falloff * maxAlpha);
      }
    }
  };

  const paintSocks = (rgba, yThreshold = 204, alpha = 0.92) => {
    for (let y = yThreshold; y < PAINT_SIZE; y += 1) {
      for (let x = 0; x < PAINT_SIZE; x += 1) {
        const idx = y * PAINT_SIZE + x;
        const r = regionMask[idx];
        if (r === REGION_IDS.frontLegs || r === REGION_IDS.backLegs) {
          const fade = clamp((y - yThreshold + 4) / 10, 0.2, 1);
          blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], alpha * fade);
        }
      }
    }
  };

  const paintTailStripes = (rgba) => {
    for (let y = 60; y < 194; y += 1) {
      for (let x = 20; x < 224; x += 1) {
        const idx = y * PAINT_SIZE + x;
        if (regionMask[idx] !== REGION_IDS.tail) continue;
        const band = Math.sin((x + y) * 0.28);
        if (band > 0.35) blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], 0.88);
      }
    }
  };

  const isSide = viewId === "left" || viewId === "right";
  const flipX = (x) => (viewId === "left" ? PAINT_SIZE - 1 - x : x);

  if (pat === "jerry_blue") {
    // 藍灰傑利：柔和羽化暖淺下巴＋胸口柔霧微光（不佔滿整個肚底），配淡柔小爪尖
    if (viewId === "front") {
      paintOval(128, 118, 22, 11, sec, true, new Set([REGION_IDS.head]), 0.36);
      paintOval(128, 152, 26, 28, sec, true, new Set([REGION_IDS.body]), 0.46);
    } else if (isSide) {
      paintOval(flipX(194), 114, 17, 10, sec, true, new Set([REGION_IDS.head]), 0.36);
      paintOval(flipX(158), 156, 22, 20, sec, true, new Set([REGION_IDS.body]), 0.42);
    }
    paintSocks(sec, 208, 0.56);
  } else if (pat === "ginger_tabby") {
    if (viewId === "front") {
      paintOval(128, 120, 26, 14, sec, true, new Set([REGION_IDS.head]), 0.78);
      paintOval(128, 156, 30, 28, sec, true, new Set([REGION_IDS.body]), 0.84);
      for (let t = 0; t <= 40; t += 1) {
        const u = t / 40;
        for (const [mx, my] of [
          [104 + u * 12, 60 + u * 14],
          [116 + u * 12, 74 - u * 12],
          [128 + u * 12, 62 + u * 12],
          [140 + u * 12, 74 - u * 14],
        ]) {
          paintOval(mx, my, 3.2, 3.2, acc, false);
        }
      }
    } else if (viewId === "back") {
      for (const sy of [140, 158, 176, 192]) {
        paintOval(128, sy, 42, 4.5, acc, true, new Set([REGION_IDS.body]), 0.9);
      }
    } else if (isSide) {
      paintOval(flipX(194), 114, 18, 12, sec, true, new Set([REGION_IDS.head]), 0.74);
      paintOval(flipX(156), 158, 24, 20, sec, true, new Set([REGION_IDS.body]), 0.76);
      for (const bx of [96, 114, 132, 148]) {
        paintOval(flipX(bx), 144, 5.5, 22, acc, true, new Set([REGION_IDS.body]), 0.92);
      }
    }
    paintTailStripes(acc);
    paintSocks(sec, 202, 0.92);
  } else if (pat === "calico") {
    if (viewId === "front") {
      paintOval(94, 62, 34, 34, sec, false);
      paintOval(164, 64, 34, 32, acc, false);
      paintOval(94, 160, 22, 24, acc, false, new Set([REGION_IDS.body]));
      paintOval(160, 168, 22, 22, sec, false, new Set([REGION_IDS.body]));
    } else if (viewId === "back") {
      paintOval(162, 62, 34, 34, sec, false);
      paintOval(94, 64, 34, 32, acc, false);
      paintOval(102, 154, 28, 28, sec, false, new Set([REGION_IDS.body]));
      paintOval(154, 170, 26, 24, acc, false, new Set([REGION_IDS.body]));
    } else if (viewId === "right") {
      paintOval(160, 62, 32, 28, acc, false);
      paintOval(124, 148, 30, 24, sec, false, new Set([REGION_IDS.body]));
      paintOval(86, 156, 22, 22, acc, false, new Set([REGION_IDS.body]));
    } else {
      paintOval(96, 62, 32, 28, sec, false);
      paintOval(128, 148, 28, 24, sec, false, new Set([REGION_IDS.body]));
      paintOval(168, 156, 22, 22, acc, false, new Set([REGION_IDS.body]));
    }
    paintTailStripes(acc);
  } else if (pat === "tuxedo") {
    if (viewId === "front") {
      for (let y = 94; y <= 136; y += 1) {
        const span = ((y - 94) / 42) * 34;
        for (let x = Math.floor(128 - span); x <= Math.ceil(128 + span); x += 1) {
          blendIfIn(x, y, sec, 1);
        }
      }
      paintOval(128, 156, 24, 28, sec, true, new Set([REGION_IDS.body]), 0.96);
    } else if (isSide) {
      paintOval(flipX(196), 115, 18, 14, sec, false, new Set([REGION_IDS.head]));
      paintOval(flipX(160), 162, 18, 22, sec, true, new Set([REGION_IDS.body]), 0.94);
    }
    paintSocks(sec, 202, 0.95);
  } else if (pat === "silver_tabby") {
    if (viewId === "front") {
      paintOval(128, 118, 22, 12, sec, true, new Set([REGION_IDS.head]), 0.68);
      for (let t = 0; t <= 40; t += 1) {
        const u = t / 40;
        for (const [mx, my] of [
          [104 + u * 12, 60 + u * 14],
          [116 + u * 12, 74 - u * 12],
          [128 + u * 12, 62 + u * 12],
          [140 + u * 12, 74 - u * 14],
        ]) {
          paintOval(mx, my, 3.0, 3.0, acc, false);
        }
      }
    } else if (viewId === "back") {
      paintOval(128, 164, 8, 44, acc, true, new Set([REGION_IDS.body]), 0.9);
      for (const sy of [140, 160, 180]) {
        paintOval(128, sy, 42, 4.2, acc, true, new Set([REGION_IDS.body]), 0.9);
      }
    } else if (isSide) {
      const cx = flipX(120);
      const cy = 158;
      for (let y = 124; y <= 192; y += 1) {
        for (let x = cx - 34; x <= cx + 34; x += 1) {
          const ix = Math.round(x);
          if (ix < 0 || ix >= PAINT_SIZE) continue;
          const idx = y * PAINT_SIZE + ix;
          if (regionMask[idx] !== REGION_IDS.body) continue;
          const d = Math.hypot((ix - cx) / 1.15, y - cy);
          if ((d > 17 && d < 24) || d < 8) {
            blendPixel(pixels, idx * 4, acc[0], acc[1], acc[2], 0.88);
          }
        }
      }
    }
    paintTailStripes(acc);
  } else if (pat === "siamese") {
    for (let i = 0; i < PAINT_SIZE * PAINT_SIZE; i += 1) {
      const r = regionMask[i];
      if (r === REGION_IDS.earL || r === REGION_IDS.earR) {
        blendPixel(pixels, i * 4, acc[0], acc[1], acc[2], 0.92);
      } else if (r === REGION_IDS.tail) {
        blendPixel(pixels, i * 4, acc[0], acc[1], acc[2], 0.82);
      }
    }
    if (viewId === "front") {
      paintOval(128, 100, 32, 24, acc, true, new Set([REGION_IDS.head]), 0.94);
    } else if (isSide) {
      paintOval(flipX(194), 100, 22, 20, acc, true, new Set([REGION_IDS.head]), 0.94);
    }
    paintSocks(sec, 198, 0.88);
  } else if (pat === "cream_white") {
    if (viewId === "front") {
      paintOval(96, 54, 8, 13, earPink, true, new Set([REGION_IDS.earL]), 0.72);
      paintOval(160, 54, 8, 13, earPink, true, new Set([REGION_IDS.earR]), 0.72);
    }
  }
}

// --- 輕量無損 RGBA RLE 編解碼（支援無 DOM 的 Node 測試與精簡 JSON 儲存） ---

function encodeRgbaRle(pixels) {
  const bytes = [];
  let i = 0;
  const total = pixels.length;
  while (i < total) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const a = pixels[i + 3];
    let run = 1;
    while (
      run < 255 &&
      i + run * 4 < total &&
      pixels[i + run * 4] === r &&
      pixels[i + run * 4 + 1] === g &&
      pixels[i + run * 4 + 2] === b &&
      pixels[i + run * 4 + 3] === a
    ) {
      run += 1;
    }
    bytes.push(run, r, g, b, a);
    i += run * 4;
  }
  const u8 = new Uint8Array(bytes);
  let bin = "";
  const chunk = 8192;
  for (let p = 0; p < u8.length; p += chunk) {
    bin += String.fromCharCode(...u8.subarray(p, p + chunk));
  }
  return btoa(bin);
}

function decodeRgbaRle(b64, expectedLen = PAINT_SIZE * PAINT_SIZE * 4) {
  const bin = atob(b64);
  const out = new Uint8ClampedArray(expectedLen);
  let outPos = 0;
  for (let i = 0; i + 4 < bin.length && outPos < expectedLen; i += 5) {
    const run = bin.charCodeAt(i);
    const r = bin.charCodeAt(i + 1);
    const g = bin.charCodeAt(i + 2);
    const b = bin.charCodeAt(i + 3);
    const a = bin.charCodeAt(i + 4);
    for (let k = 0; k < run && outPos < expectedLen; k += 1) {
      out[outPos] = r;
      out[outPos + 1] = g;
      out[outPos + 2] = b;
      out[outPos + 3] = a;
      outPos += 4;
    }
  }
  return out;
}

// --- 核心四視圖塗裝文件類別 ---

export class PaintDocument {
  constructor(options = {}) {
    this.width = PAINT_SIZE;
    this.height = PAINT_SIZE;
    this.baseCoatId = COATS[options.coatId] ? options.coatId : DEFAULT_COAT_ID;
    this.views = {};
    this.undoStack = [];
    this.redoStack = [];
    this._activeStroke = null;
    this.hasCustomEdits = false;

    for (const viewId of VIEW_IDS) {
      const template = getViewTemplate(viewId);
      const len = PAINT_SIZE * PAINT_SIZE * 4;
      this.views[viewId] = {
        id: viewId,
        template,
        basePixels: new Uint8ClampedArray(len),
        pixels: new Uint8ClampedArray(len),
        renderPixels: new Uint8ClampedArray(len),
        dirty: true,
        editCanvas: null,
        renderCanvas: null,
      };
    }

    this.bakePresetToViews(this.baseCoatId, { recordHistory: false, markEdited: false });
  }

  getView(viewId) {
    return this.views[VIEW_IDS.includes(viewId) ? viewId : "front"];
  }

  _pushHistory(entry) {
    this.undoStack.push(entry);
    if (this.undoStack.length > MAX_HISTORY) {
      this.undoStack.shift();
    }
    this.redoStack.length = 0;
  }

  _refreshBleed(viewId) {
    const view = this.getView(viewId);
    view.renderPixels = applySeamBleed(view.pixels, view.template.silhouetteMask, this.width, this.height, SEAM_BLEED_RADIUS);
    view.dirty = true;
  }

  syncLivePreview(viewId) {
    const view = this.getView(viewId);
    view.renderPixels.set(view.pixels);
    view.dirty = true;
  }

  resetView(viewId) {
    const view = this.getView(viewId);
    const before = new Uint8ClampedArray(view.pixels);
    view.pixels.set(view.basePixels);
    this._refreshBleed(view.id);
    this._pushHistory({
      kind: "view",
      viewId: view.id,
      before,
      after: new Uint8ClampedArray(view.pixels),
    });
    return true;
  }

  bakePresetToViews(coatId = DEFAULT_COAT_ID, { recordHistory = true, markEdited = false } = {}) {
    const coat = resolveCoat(coatId);
    const before = recordHistory
      ? Object.fromEntries(VIEW_IDS.map((id) => [id, new Uint8ClampedArray(this.views[id].pixels)]))
      : null;

    this.baseCoatId = coat.id === "custom" ? this.baseCoatId : coat.id;
    for (const viewId of VIEW_IDS) {
      const view = this.views[viewId];
      paintBakedPresetOnView(viewId, view.basePixels, view.template, coat);
      view.pixels.set(view.basePixels);
      this._refreshBleed(viewId);
    }

    if (recordHistory && before) {
      const after = Object.fromEntries(VIEW_IDS.map((id) => [id, new Uint8ClampedArray(this.views[id].pixels)]));
      this._pushHistory({ kind: "all", before, after });
    }
    this.hasCustomEdits = markEdited;
    return this;
  }

  beginStroke(viewId) {
    const view = this.getView(viewId);
    this._activeStroke = {
      viewId: view.id,
      before: new Uint8ClampedArray(view.pixels),
    };
  }

  commitStroke(viewId) {
    const targetId = viewId || this._activeStroke?.viewId;
    if (!targetId) return false;
    const view = this.getView(targetId);
    this._refreshBleed(view.id);
    if (this._activeStroke && this._activeStroke.viewId === view.id) {
      this._pushHistory({
        kind: "view",
        viewId: view.id,
        before: this._activeStroke.before,
        after: new Uint8ClampedArray(view.pixels),
      });
      this._activeStroke = null;
      this.hasCustomEdits = true;
      return true;
    }
    return false;
  }

  paintStroke(viewId, points, options = {}) {
    if (!Array.isArray(points) || points.length === 0) return false;
    const view = this.getView(viewId);
    const autoHistory = !this._activeStroke;
    if (autoHistory) this.beginStroke(view.id);

    const brush = BRUSH_IDS.includes(options.brush) ? options.brush : "solid";
    const size = clamp(Number(options.size) || 18, 4, 64);
    const opacity = clamp(Number(options.opacity ?? 1), 0.1, 1);
    const rgba = parseColorToRgba(options.color || "#E68332", 1);
    const mirror = Boolean(options.mirror);
    const lockSilhouette = options.lockSilhouette !== false;
    const lockRegion = options.lockRegion ?? null;
    const stampId = STAMP_IDS.includes(options.stampId) ? options.stampId : "heart";

    const drawSegment = (pts) => {
      if (brush === "stamp") {
        for (const pt of pts) {
          this._applyDab(view, pt.x, pt.y, 0, { brush, size, opacity, rgba, lockSilhouette, lockRegion, stampId });
        }
        return;
      }
      const step = Math.max(1.2, size * (brush === "tabby" ? 0.14 : brush === "fur" ? 0.18 : 0.22));
      for (let i = 0; i < pts.length; i += 1) {
        const a = pts[i];
        const b = pts[Math.min(pts.length - 1, i + 1)];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const angle = dist > 0.01 ? Math.atan2(dy, dx) : 0;
        const steps = Math.max(1, Math.ceil(dist / step));
        for (let s = 0; s <= steps; s += 1) {
          const t = steps === 0 ? 0 : s / steps;
          this._applyDab(view, a.x + dx * t, a.y + dy * t, angle, {
            brush,
            size,
            opacity,
            rgba,
            lockSilhouette,
            lockRegion,
            stampId,
            progress: pts.length > 1 ? (i + t) / (pts.length - 1) : 0.5,
          });
        }
      }
    };

    drawSegment(points);
    if (mirror) {
      const mirrored = points.map((pt) => ({ x: this.width - 1 - pt.x, y: pt.y }));
      drawSegment(mirrored);
    }

    if (autoHistory) {
      this.commitStroke(view.id);
    } else {
      view.dirty = true;
      this.hasCustomEdits = true;
    }
    return true;
  }

  _applyDab(view, cx, cy, angle, cfg) {
    const { brush, size, opacity, rgba, lockSilhouette, lockRegion, stampId, progress = 0.5 } = cfg;
    const { pixels, basePixels, template } = view;
    const { silhouetteMask, regionMask } = template;
    const r = size * 0.5;

    const canPaint = (idx) => {
      if (lockSilhouette && !silhouetteMask[idx]) return false;
      if (lockRegion !== null && regionMask[idx] !== lockRegion) return false;
      return true;
    };

    if (brush === "tabby") {
      const taper = Math.sin(clamp(progress, 0.08, 0.92) * Math.PI);
      const stripeR = Math.max(1.4, r * 0.22 * (0.45 + taper * 0.55));
      const nx = -Math.sin(angle);
      const ny = Math.cos(angle);
      const spacing = r * 0.62;
      for (const band of [-1, 0, 1]) {
        const bx = cx + nx * band * spacing;
        const by = cy + ny * band * spacing;
        const x0 = Math.max(0, Math.floor(bx - stripeR - 1));
        const x1 = Math.min(this.width - 1, Math.ceil(bx + stripeR + 1));
        const y0 = Math.max(0, Math.floor(by - stripeR - 1));
        const y1 = Math.min(this.height - 1, Math.ceil(by + stripeR + 1));
        for (let y = y0; y <= y1; y += 1) {
          for (let x = x0; x <= x1; x += 1) {
            const d = Math.hypot(x - bx, y - by);
            if (d > stripeR) continue;
            const idx = y * this.width + x;
            if (!canPaint(idx)) continue;
            const edge = 1 - d / stripeR;
            blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], opacity * Math.min(1, edge * 1.8));
          }
        }
      }
      return;
    }

    const pad = brush === "fur" ? r * 1.35 : r + 1;
    const x0 = Math.max(0, Math.floor(cx - pad));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + pad));
    const y0 = Math.max(0, Math.floor(cy - pad));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + pad));
    const cosA = Math.cos(-angle);
    const sinA = Math.sin(-angle);

    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const idx = y * this.width + x;
        if (!canPaint(idx)) continue;
        const dx = x - cx;
        const dy = y - cy;

        if (brush === "stamp") {
          const u = dx / r;
          const v = dy / r;
          if (Math.abs(u) > 1.05 || Math.abs(v) > 1.05) continue;
          if (insideStamp(stampId, u, v)) {
            blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], opacity);
          }
          continue;
        }

        const dist = Math.hypot(dx, dy);
        if (brush === "solid") {
          if (dist > r) continue;
          const edge = r - dist < 1.5 ? clamp((r - dist) / 1.5, 0, 1) : 1;
          blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], opacity * edge);
        } else if (brush === "airbrush") {
          if (dist > r) continue;
          const falloff = Math.pow(1 - dist / r, 2.1);
          blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], opacity * falloff * 0.45);
        } else if (brush === "fur") {
          const lx = dx * cosA - dy * sinA;
          const ly = dx * sinA + dy * cosA;
          const normD = Math.hypot(lx / (r * 1.24), ly / (r * 0.94));
          if (normD > 1) continue;
          const strand = hashSeed(Math.round(lx * 0.42), Math.round(ly * 1.95), Math.round(cx * 0.5 + cy * 0.5));
          const speckle = hashSeed(x, y, 17);
          const tuft = strand * 0.65 + speckle * 0.35;
          const threshold = normD < 0.48 ? 0.14 : 0.24 + (normD - 0.48) * 0.92;
          if (tuft < threshold) continue;
          const a = opacity * (1 - normD * 0.72) * clamp((tuft - threshold + 0.35) * 1.2, 0.24, 1);
          blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], a);
        } else if (brush === "eraser") {
          if (dist > r) continue;
          const edge = r - dist < 2 ? clamp((r - dist) / 2, 0, 1) : 1;
          const p = idx * 4;
          blendPixel(pixels, p, basePixels[p], basePixels[p + 1], basePixels[p + 2], opacity * edge);
        }
      }
    }
  }

  bucketFill(viewId, x, y, color, options = {}) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.width || iy < 0 || iy >= this.height) return false;

    const view = this.getView(viewId);
    const { pixels, template } = view;
    const { silhouetteMask, regionMask } = template;
    const startIdx = iy * this.width + ix;
    if (!silhouetteMask[startIdx]) return false;

    const rgba = parseColorToRgba(color, 1);
    const opacity = clamp(Number(options.opacity ?? 1), 0.1, 1);
    const mode = options.mode === "flood" ? "flood" : "region";
    const mirror = Boolean(options.mirror);
    const before = new Uint8ClampedArray(pixels);

    if (mode === "region") {
      const targetRegion = regionMask[startIdx];
      const targetRegions = new Set([targetRegion]);
      if (mirror && (targetRegion === REGION_IDS.earL || targetRegion === REGION_IDS.earR)) {
        targetRegions.add(REGION_IDS.earL);
        targetRegions.add(REGION_IDS.earR);
      }
      for (let i = 0; i < this.width * this.height; i += 1) {
        if (targetRegions.has(regionMask[i])) {
          blendPixel(pixels, i * 4, rgba[0], rgba[1], rgba[2], opacity);
        }
      }
    } else {
      const tol = clamp(Number(options.tolerance ?? 28), 0, 255);
      const floodFrom = (sx, sy) => {
        const sIdx = sy * this.width + sx;
        if (!silhouetteMask[sIdx]) return;
        const sp = sIdx * 4;
        const tr = pixels[sp];
        const tg = pixels[sp + 1];
        const tb = pixels[sp + 2];
        const visited = new Uint8Array(this.width * this.height);
        const queue = [sIdx];
        visited[sIdx] = 1;
        let head = 0;
        while (head < queue.length) {
          const cur = queue[head++];
          const p = cur * 4;
          if (Math.abs(pixels[p] - tr) + Math.abs(pixels[p + 1] - tg) + Math.abs(pixels[p + 2] - tb) > tol * 3) {
            continue;
          }
          blendPixel(pixels, p, rgba[0], rgba[1], rgba[2], opacity);
          const cx = cur % this.width;
          const cy = (cur - cx) / this.width;
          const neighbors = [
            cx > 0 ? cur - 1 : -1,
            cx < this.width - 1 ? cur + 1 : -1,
            cy > 0 ? cur - this.width : -1,
            cy < this.height - 1 ? cur + this.width : -1,
          ];
          for (const n of neighbors) {
            if (n >= 0 && !visited[n] && silhouetteMask[n]) {
              visited[n] = 1;
              queue.push(n);
            }
          }
        }
      };
      floodFrom(ix, iy);
      if (mirror) floodFrom(this.width - 1 - ix, iy);
    }

    this._refreshBleed(view.id);
    this._pushHistory({ kind: "view", viewId: view.id, before, after: new Uint8ClampedArray(pixels) });
    this.hasCustomEdits = true;
    return true;
  }

  pickColor(viewId, x, y) {
    const ix = clamp(Math.round(x), 0, this.width - 1);
    const iy = clamp(Math.round(y), 0, this.height - 1);
    const view = this.getView(viewId);
    const idx = iy * this.width + ix;
    const p = idx * 4;
    const r = view.pixels[p];
    const g = view.pixels[p + 1];
    const b = view.pixels[p + 2];
    const a = view.pixels[p + 3];
    return {
      r,
      g,
      b,
      a,
      hex: rgbaToHex(r, g, b),
      region: REGION_NAMES[view.template.regionMask[idx]] || "outside",
      inside: view.template.silhouetteMask[idx] === 1,
    };
  }

  canUndo() {
    return this.undoStack.length > 0;
  }

  canRedo() {
    return this.redoStack.length > 0;
  }

  getHistoryInfo() {
    return { undoCount: this.undoStack.length, redoCount: this.redoStack.length, max: MAX_HISTORY };
  }

  undo() {
    if (this.undoStack.length === 0) return false;
    const entry = this.undoStack.pop();
    if (entry.kind === "view") {
      const view = this.getView(entry.viewId);
      view.pixels.set(entry.before);
      this._refreshBleed(view.id);
    } else if (entry.kind === "all") {
      for (const id of VIEW_IDS) {
        this.views[id].pixels.set(entry.before[id]);
        this._refreshBleed(id);
      }
    }
    this.redoStack.push(entry);
    return true;
  }

  redo() {
    if (this.redoStack.length === 0) return false;
    const entry = this.redoStack.pop();
    if (entry.kind === "view") {
      const view = this.getView(entry.viewId);
      view.pixels.set(entry.after);
      this._refreshBleed(view.id);
    } else if (entry.kind === "all") {
      for (const id of VIEW_IDS) {
        this.views[id].pixels.set(entry.after[id]);
        this._refreshBleed(id);
      }
    }
    this.undoStack.push(entry);
    return true;
  }

  getViewCanvas(viewId, mode = "render") {
    if (typeof document === "undefined") return null;
    const view = this.getView(viewId);
    if (!view.editCanvas) {
      view.editCanvas = document.createElement("canvas");
      view.editCanvas.width = this.width;
      view.editCanvas.height = this.height;
      view.renderCanvas = document.createElement("canvas");
      view.renderCanvas.width = this.width;
      view.renderCanvas.height = this.height;
      view.dirty = true;
    }
    if (view.dirty) {
      const ectx = view.editCanvas.getContext("2d");
      const rctx = view.renderCanvas.getContext("2d");
      if (ectx && rctx) {
        const eImg = ectx.createImageData(this.width, this.height);
        eImg.data.set(view.pixels);
        ectx.putImageData(eImg, 0, 0);

        const rImg = rctx.createImageData(this.width, this.height);
        rImg.data.set(view.renderPixels);
        rctx.putImageData(rImg, 0, 0);
      }
      view.dirty = false;
    }
    return mode === "edit" ? view.editCanvas : view.renderCanvas;
  }

  exportSerialized(format = "auto") {
    const usePng = format === "png" || (format === "auto" && typeof document !== "undefined");
    const views = {};
    for (const id of VIEW_IDS) {
      if (usePng) {
        const c = this.getViewCanvas(id, "edit");
        views[id] = c ? c.toDataURL("image/png") : null;
      } else {
        views[id] = encodeRgbaRle(this.views[id].pixels);
      }
    }
    return {
      version: 1,
      size: this.width,
      format: usePng ? "png" : "rle",
      baseCoatId: this.baseCoatId,
      hasCustomEdits: this.hasCustomEdits,
      views,
    };
  }

  importSerialized(payload) {
    if (!payload || typeof payload !== "object" || !payload.views) return false;
    if (payload.baseCoatId && COATS[payload.baseCoatId]) {
      this.bakePresetToViews(payload.baseCoatId, { recordHistory: false, markEdited: false });
    }
    if (payload.format === "rle") {
      for (const id of VIEW_IDS) {
        if (typeof payload.views[id] === "string") {
          const decoded = decodeRgbaRle(payload.views[id], this.width * this.height * 4);
          this.views[id].pixels.set(decoded);
          this._refreshBleed(id);
        }
      }
      this.hasCustomEdits = Boolean(payload.hasCustomEdits);
      this.undoStack.length = 0;
      this.redoStack.length = 0;
      return true;
    }
    return false;
  }

  async importSerializedAsync(payload) {
    if (!payload || typeof payload !== "object" || !payload.views) return false;
    if (payload.format === "rle") return this.importSerialized(payload);
    if (typeof document === "undefined" || typeof Image === "undefined") return false;
    if (payload.baseCoatId && COATS[payload.baseCoatId]) {
      this.bakePresetToViews(payload.baseCoatId, { recordHistory: false, markEdited: false });
    }
    const loadOne = (url) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = url;
      });

    const tmp = document.createElement("canvas");
    tmp.width = this.width;
    tmp.height = this.height;
    const tctx = tmp.getContext("2d");
    for (const id of VIEW_IDS) {
      const url = payload.views[id];
      if (!url) continue;
      const img = await loadOne(url);
      tctx.clearRect(0, 0, this.width, this.height);
      tctx.drawImage(img, 0, 0, this.width, this.height);
      const data = tctx.getImageData(0, 0, this.width, this.height).data;
      this.views[id].pixels.set(data);
      this._refreshBleed(id);
    }
    this.hasCustomEdits = Boolean(payload.hasCustomEdits);
    this.undoStack.length = 0;
    this.redoStack.length = 0;
    return true;
  }
}

// 塗裝工作室輔助：在 2D 塗色本畫布上疊繪極輕柔暖褐插畫線稿（#7A7268）與柔和部位參考線
export function drawTemplateOverlay(ctx, viewId, displaySize = PAINT_SIZE, { showRegions = true, strokeColor = "rgba(122, 114, 104, 0.56)" } = {}) {
  if (!ctx) return;
  const tpl = getViewTemplate(viewId);
  const cacheSize = Math.max(PAINT_SIZE, Math.round(displaySize));
  const cacheKey = `${cacheSize}|${showRegions ? "1" : "0"}|${strokeColor}`;
  if (typeof document !== "undefined") {
    if (!tpl._overlayCache) tpl._overlayCache = new Map();
    let cached = tpl._overlayCache.get(cacheKey);
    if (!cached) {
      cached = document.createElement("canvas");
      cached.width = cacheSize;
      cached.height = cacheSize;
      const octx = cached.getContext("2d");
      if (octx) {
        const silC = document.createElement("canvas");
        silC.width = PAINT_SIZE;
        silC.height = PAINT_SIZE;
        const sctx = silC.getContext("2d");
        const img = sctx.createImageData(PAINT_SIZE, PAINT_SIZE);
        for (let i = 0; i < PAINT_SIZE * PAINT_SIZE; i += 1) {
          img.data[i * 4 + 3] = tpl.silhouetteMask[i] ? 255 : 0;
        }
        sctx.putImageData(img, 0, 0);

        const k = cacheSize / PAINT_SIZE;
        const outerC = document.createElement("canvas");
        outerC.width = cacheSize;
        outerC.height = cacheSize;
        const outCtx = outerC.getContext("2d");
        outCtx.imageSmoothingEnabled = true;
        outCtx.imageSmoothingQuality = "high";
        const r = Math.max(1.0, 1.05 * k);
        for (let a = 0; a < 16; a += 1) {
          const ang = (Math.PI * 2 * a) / 16;
          outCtx.drawImage(silC, Math.cos(ang) * r, Math.sin(ang) * r, cacheSize, cacheSize);
        }
        outCtx.globalCompositeOperation = "destination-out";
        outCtx.drawImage(silC, 0, 0, cacheSize, cacheSize);
        outCtx.globalCompositeOperation = "source-in";
        outCtx.fillStyle = strokeColor;
        outCtx.fillRect(0, 0, cacheSize, cacheSize);
        octx.drawImage(outerC, 0, 0);

        if (showRegions) {
          octx.save();
          octx.scale(k, k);
          octx.fillStyle = "rgba(122, 114, 104, 0.2)";
          for (let y = 0; y < PAINT_SIZE; y += 1) {
            for (let x = 0; x < PAINT_SIZE; x += 1) {
              if (tpl.outlineMask[y * PAINT_SIZE + x] === 1 && (x + y) % 5 === 0) {
                octx.fillRect(x, y, 0.85, 0.85);
              }
            }
          }
          octx.restore();
        }
      }
      tpl._overlayCache.set(cacheKey, cached);
    }
    ctx.drawImage(cached, 0, 0, displaySize, displaySize);
    return;
  }

  const scale = displaySize / PAINT_SIZE;
  ctx.save();
  ctx.scale(scale, scale);
  for (let y = 0; y < PAINT_SIZE; y += 1) {
    for (let x = 0; x < PAINT_SIZE; x += 1) {
      const kind = tpl.outlineMask[y * PAINT_SIZE + x];
      if (kind === 2) {
        ctx.fillStyle = strokeColor;
        ctx.fillRect(x, y, 1.4, 1.4);
      } else if (kind === 1 && showRegions && (x + y) % 4 === 0) {
        ctx.fillStyle = "rgba(122, 114, 104, 0.22)";
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  ctx.restore();
}
