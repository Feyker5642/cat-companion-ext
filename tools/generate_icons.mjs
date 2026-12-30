// 管什麼：純 Node 零依賴 PNG 圖示產出器（4x 超採樣反鋸齒向量繪製藍灰曼赤肯傑利頭像，支援 16/32/48/128px）。
// 誰呼叫：tools/build.mjs 或直接執行 `node tools/generate_icons.mjs`。
// 關鍵數值：ICON_SIZES（16, 32, 48, 128）；使用標準 zlib.deflateSync 與 IEEE CRC32 產出合法 32-bit RGBA PNG。

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

export const ICON_SIZES = [16, 32, 48, 128];

// 標準 IEEE 802.3 CRC32 查表
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i += 1) {
  let c = i;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

export function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

export function encodeRgbaToPng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  // 每列前置 1 byte filter=0
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makePngChunk("IHDR", ihdr),
    makePngChunk("IDAT", compressed),
    makePngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// --- 2D 幾何距離函式（歸一化座標系 [-1, 1] × [-1, 1]，中心為 (0, 0)） ---

function sdRoundedBox(px, py, bx, by, r) {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function sdEllipse(px, py, cx, cy, rx, ry) {
  const dx = (px - cx) / rx;
  const dy = (py - cy) / ry;
  return (Math.hypot(dx, dy) - 1) * Math.min(rx, ry);
}

function sdTriangle(px, py, ax, ay, bx, by, cx, cy) {
  const edge = (x1, y1, x2, y2) => {
    const ex = x2 - x1;
    const ey = y2 - y1;
    const wx = px - x1;
    const wy = py - y1;
    const t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1)));
    const dx = wx - ex * t;
    const dy = wy - ey * t;
    return [dx * dx + dy * dy, ex * wy - ey * wx];
  };
  const [d1, s1] = edge(ax, ay, bx, by);
  const [d2, s2] = edge(bx, by, cx, cy);
  const [d3, s3] = edge(cx, cy, ax, ay);
  const d = Math.sqrt(Math.min(d1, d2, d3));
  const inside = (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0);
  return inside ? -d : d;
}

function sdSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
}

function compositeOver(dst, r, g, b, a) {
  if (a <= 0) return;
  const sa = Math.max(0, Math.min(1, a));
  const da = dst[3];
  const outA = sa + da * (1 - sa);
  if (outA <= 1e-6) return;
  dst[0] = (r * sa + dst[0] * da * (1 - sa)) / outA;
  dst[1] = (g * sa + dst[1] * da * (1 - sa)) / outA;
  dst[2] = (b * sa + dst[2] * da * (1 - sa)) / outA;
  dst[3] = outA;
}

// 繪製單一採樣點：溫潤奶油圓角底徽章＋白刀模邊框＋藍灰曼赤肯傑利大頭（雙耳／琥珀金眼／粉鼻／w 笑嘴／腮紅）
function sampleCatIcon(x, y, isTiny) {
  const col = [0, 0, 0, 0];

  // 1. 溫潤奶油紙圓角徽章底 (#FAF7F2) 與細邊框
  const badgeD = sdRoundedBox(x, y, 0.94, 0.94, 0.28);
  if (badgeD <= 0) {
    // 淡淡暖紙漸層
    const gT = (y + 1) * 0.5;
    const bgR = 252 - gT * 8;
    const bgG = 248 - gT * 10;
    const bgB = 240 - gT * 12;
    compositeOver(col, bgR, bgG, bgB, 1);
    if (badgeD > -0.055) {
      compositeOver(col, 212, 204, 192, 0.95);
    }
  }

  // 微調貓頭比例與垂直置中，讓耳尖四周保留均衡呼吸留白且臉頰更圓潤
  const cx = x / 0.93;
  const cy = (y - 0.05) / 0.93;

  // 2. 貓咪頭＋雙耳剪影 SDF（聯集）
  const headD = sdEllipse(cx, cy, 0, 0.14, 0.66, 0.54);
  const earLD = sdTriangle(cx, cy, -0.58, 0.04, -0.49, -0.71, -0.1, -0.26) - 0.05;
  const earRD = sdTriangle(cx, cy, 0.58, 0.04, 0.49, -0.71, 0.1, -0.26) - 0.05;
  const catD = Math.min(headD, earLD, earRD);

  // 3. 柔和投影 ＋ 純白刀模貼紙描邊
  const shadowD = Math.min(
    sdEllipse(cx, cy - 0.05, 0, 0.14, 0.68, 0.56),
    sdTriangle(cx, cy - 0.05, -0.58, 0.04, -0.49, -0.71, -0.1, -0.26) - 0.06,
    sdTriangle(cx, cy - 0.05, 0.58, 0.04, 0.49, -0.71, 0.1, -0.26) - 0.06,
  );
  if (shadowD <= 0.1 && badgeD <= 0) {
    compositeOver(col, 28, 34, 48, 0.12);
  }

  const stickerBorder = isTiny ? 0.12 : 0.088;
  if (catD <= stickerBorder) {
    compositeOver(col, 255, 255, 255, 1);
  }

  // 4. 深藍灰內描線 ＋ 傑利藍灰毛 (#6E7E91)
  if (catD <= 0.025) {
    compositeOver(col, 56, 67, 82, 1);
  }
  if (catD <= 0) {
    // 頭頂柔亮高光與下緣溫潤陰影
    const hi = Math.max(0, 1 - Math.hypot(cx + 0.14, cy + 0.22) * 1.15);
    const sh = Math.max(0, (cy - 0.25) * 0.7);
    const r = Math.min(255, Math.max(0, 110 + hi * 34 - sh * 26));
    const g = Math.min(255, Math.max(0, 126 + hi * 34 - sh * 28));
    const b = Math.min(255, Math.max(0, 145 + hi * 32 - sh * 26));
    compositeOver(col, r, g, b, 1);

    // 奶油淺灰嘴套 (#DFE4EA)
    const muzzleD = sdEllipse(cx, cy, 0, 0.42, 0.36, 0.22);
    if (muzzleD <= 0.04) {
      const a = Math.max(0, Math.min(1, (0.04 - muzzleD) / 0.12));
      compositeOver(col, 223, 228, 234, a * 0.95);
    }

    // 蜜桃粉內耳 (#E8B6C0)
    const inEarL = sdTriangle(cx, cy, -0.48, -0.1, -0.43, -0.54, -0.2, -0.26);
    const inEarR = sdTriangle(cx, cy, 0.48, -0.1, 0.43, -0.54, 0.2, -0.26);
    if (Math.min(inEarL, inEarR) <= 0) {
      compositeOver(col, 232, 182, 192, 0.96);
    }

    // 可愛淡粉腮紅
    const blushL = sdEllipse(cx, cy, -0.39, 0.34, 0.11, 0.065);
    const blushR = sdEllipse(cx, cy, 0.39, 0.34, 0.11, 0.065);
    if (Math.min(blushL, blushR) <= 0) {
      compositeOver(col, 248, 146, 168, 0.45);
    }
  }

  // 5. 招牌琥珀金寶石雙眼（小圖示略微放大確保 16px 一眼可愛）
  const eyeScale = isTiny ? 1.18 : 1;
  for (const side of [-1, 1]) {
    const ex = side * 0.245;
    const ey = 0.16;
    const eyeD = sdEllipse(cx, cy, ex, ey, 0.125 * eyeScale, 0.155 * eyeScale);
    if (eyeD <= 0.018) {
      compositeOver(col, 42, 27, 14, 0.85);
    }
    if (eyeD <= 0) {
      compositeOver(col, 242, 169, 59, 1);
      // 垂直微橢圓瞳孔
      const pupilD = sdEllipse(cx, cy, ex, ey, 0.055 * eyeScale, 0.098 * eyeScale);
      if (pupilD <= 0) {
        compositeOver(col, 38, 24, 12, 1);
      }
      // 雙白高光點
      const hl1 = Math.hypot(cx - (ex - 0.042 * eyeScale), cy - (ey - 0.055 * eyeScale));
      const hl2 = Math.hypot(cx - (ex + 0.036 * eyeScale), cy - (ey + 0.048 * eyeScale));
      if (hl1 <= 0.042 * eyeScale || (!isTiny && hl2 <= 0.02 * eyeScale)) {
        compositeOver(col, 255, 255, 255, 1);
      }
    }
  }

  // 6. 小粉鼻 (#F29BA8) 與貓咪 w 微笑
  const noseD = sdTriangle(cx, cy, -0.075, 0.29, 0.075, 0.29, 0, 0.375);
  if (noseD <= 0.008) {
    compositeOver(col, 242, 155, 168, 1);
  }
  if (!isTiny) {
    const w1 = sdSegment(cx, cy, -0.11, 0.43, -0.045, 0.465);
    const w2 = sdSegment(cx, cy, -0.045, 0.465, 0, 0.42);
    const w3 = sdSegment(cx, cy, 0, 0.42, 0.045, 0.465);
    const w4 = sdSegment(cx, cy, 0.045, 0.465, 0.11, 0.43);
    if (Math.min(w1, w2, w3, w4) <= 0.022) {
      compositeOver(col, 52, 40, 36, 0.92);
    }
  }

  return col;
}

export function renderCatIconPng(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const ss = size <= 32 ? 4 : 3;
  const isTiny = size <= 16;
  const invTotal = 1 / (ss * ss);

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let sa = 0;
      for (let sy = 0; sy < ss; sy += 1) {
        for (let sx = 0; sx < ss; sx += 1) {
          const u = ((px + (sx + 0.5) / ss) / size) * 2 - 1;
          const v = ((py + (sy + 0.5) / ss) / size) * 2 - 1;
          const c = sampleCatIcon(u, v, isTiny);
          sr += c[0] * c[3];
          sg += c[1] * c[3];
          sb += c[2] * c[3];
          sa += c[3];
        }
      }
      const outA = sa * invTotal;
      const idx = (py * size + px) * 4;
      if (outA > 1e-4) {
        rgba[idx] = Math.round(Math.max(0, Math.min(255, (sr * invTotal) / outA)));
        rgba[idx + 1] = Math.round(Math.max(0, Math.min(255, (sg * invTotal) / outA)));
        rgba[idx + 2] = Math.round(Math.max(0, Math.min(255, (sb * invTotal) / outA)));
        rgba[idx + 3] = Math.round(Math.max(0, Math.min(255, outA * 255)));
      }
    }
  }

  return encodeRgbaToPng(size, size, rgba);
}

export function generateAllIcons(outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const written = [];
  for (const size of ICON_SIZES) {
    const png = renderCatIconPng(size);
    const outPath = path.join(outDir, `icon-${size}.png`);
    fs.writeFileSync(outPath, png);
    written.push({ size, path: outPath, bytes: png.length });
  }
  return written;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"))) {
  const target = process.argv[2] || path.resolve("dist/extension/icons");
  const res = generateAllIcons(target);
  for (const item of res) {
    console.log(`Generated ${item.path} (${item.size}x${item.size}, ${item.bytes} bytes)`);
  }
}
