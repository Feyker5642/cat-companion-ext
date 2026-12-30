// 管什麼：5 種高辨識度毛長與質感系統（柔順短毛／毛茸茸／蓬鬆長毛／星塵亮粉／手作毛線），以順毛方向尖瓣毛撇（Tapered Directional Fur Wisps）＋羊毛氈微毛邊＋內部柔絲毛流呈現軟萌毛髮質感。
// 誰呼叫：renderer.js、coats.js、塗裝工作室與 tests/core.test.mjs。
// 關鍵數值：MATERIAL_IDS 為 5 款主材質；臉部前緣 ±50° 絕對禁區（cos 54°≈0.58 漸淡至 0）徹底杜絕側面嘴前長腫瘤感。

export const MATERIAL_IDS = ["short_fur", "fluffy", "long_fur", "stardust", "knit"];
export const DEFAULT_MATERIAL_ID = "short_fur";

const LEGACY_MATERIAL_MAP = {
  plush: "short_fur",
  sticker: "short_fur",
  velvet: "fluffy",
};

export const MATERIALS = {
  short_fur: {
    id: "short_fur",
    name: "柔順短毛",
    shortName: "短毛",
    description: "俐落圓潤的經典英短／美短光滑輪廓，搭配細膩暖霧光澤",
    defaultStrength: 0.55,
    animated: false,
  },
  fluffy: {
    id: "fluffy",
    name: "毛茸茸",
    shortName: "毛茸茸",
    description: "順毛尖瓣腮毛、可愛小呆毛、羊毛氈微毛邊與蓬鬆毛球羽尾，軟萌不顯腫",
    defaultStrength: 0.72,
    animated: false,
  },
  long_fur: {
    id: "long_fur",
    name: "蓬鬆長毛",
    shortName: "長毛",
    description: "布偶／波斯感多層垂墜胸圍脖、耳尖聰明毛、柔長頰毛與 1.58× 羽毛大掃把尾",
    defaultStrength: 0.78,
    animated: false,
  },
  stardust: {
    id: "stardust",
    name: "星塵亮粉",
    shortName: "星塵粉",
    description: "柔和銀河幻彩微光與呼吸閃爍的四芒星微鑽亮粉",
    defaultStrength: 0.74,
    animated: true,
  },
  knit: {
    id: "knit",
    name: "手作毛線",
    shortName: "毛線織",
    description: "立體 V 字雙股針織毛衣羅紋與柔暖毛線質感",
    defaultStrength: 0.65,
    animated: false,
  },
};

export const MATERIAL_LIST = MATERIAL_IDS.map((id) => MATERIALS[id]);

export function isValidMaterial(id) {
  return typeof id === "string" && Object.prototype.hasOwnProperty.call(MATERIALS, id);
}

export function resolveMaterialId(id) {
  if (typeof id !== "string") return DEFAULT_MATERIAL_ID;
  if (Object.prototype.hasOwnProperty.call(MATERIALS, id)) return id;
  if (Object.prototype.hasOwnProperty.call(LEGACY_MATERIAL_MAP, id)) return LEGACY_MATERIAL_MAP[id];
  return DEFAULT_MATERIAL_ID;
}

export function normalizeMaterial(id = DEFAULT_MATERIAL_ID, strength = null) {
  const safeId = resolveMaterialId(id);
  const def = MATERIALS[safeId].defaultStrength;
  const num = Number(strength);
  const safeStrength = Number.isFinite(num) ? Math.max(0, Math.min(1, Number(num.toFixed(2)))) : def;
  return { id: safeId, strength: safeStrength, meta: MATERIALS[safeId] };
}

// 依毛長材質回傳尾巴寬度倍率（蓬鬆長毛 1.58× 羽毛大掃把尾、毛茸茸 1.24× 蓬鬆毛球尾）
export function getTailFurScale(materialId = DEFAULT_MATERIAL_ID, strength = null) {
  const { id, strength: amt } = normalizeMaterial(materialId, strength);
  const factor = 0.45 + 0.55 * amt;
  if (id === "long_fur") return 1 + 0.58 * factor;
  if (id === "fluffy") return 1 + 0.24 * factor;
  return 1;
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// 臉部前緣 ±50° 絕對禁區計算：回傳該側輪廓（screenSide = -1 左 / +1 右）允許長腮毛的權重（0 = 嘴吻前側禁區，1 = 後臉頰／正面雙頰）
function computeCheekVisibility(screenSide, facing) {
  const sideAlign = screenSide * facing;
  // cos(54°) ≈ 0.588：比 ±50° 更嚴謹，確保 0° 與 45° 的嘴吻前側權重完全為 0
  return smoothstep(0.58, 0.06, sideAlign);
}

function hash2d(x, y) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

const tileCache = new Map();

function createTileCanvas(w, h, drawFn) {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  drawFn(ctx, w, h);
  return c;
}

function getShortFurTile() {
  if (tileCache.has("short_fur")) return tileCache.get("short_fur");
  const tile = createTileCanvas(64, 64, (ctx, w, h) => {
    ctx.lineCap = "round";
    for (let i = 0; i < 72; i += 1) {
      const rx = hash2d(i, 11) * w;
      const ry = hash2d(i, 29) * h;
      const light = hash2d(i, 47) > 0.34;
      ctx.strokeStyle = light ? "rgba(255, 252, 246, 0.14)" : "rgba(38, 44, 62, 0.035)";
      ctx.lineWidth = 0.95;
      const dx = (hash2d(i, 61) - 0.5) * 1.4;
      const dy = 2.2 + hash2d(i, 73) * 1.8;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + dx, ry + dy);
      ctx.stroke();
    }
  });
  tileCache.set("short_fur", tile);
  return tile;
}

// 2× 解析度細膩均勻「羊毛氈順毛短柔絲」平鋪紋理（細密柔和微弧短細絲，不顯雜亂也不顯髒）
function getSoftFurStrandTile() {
  if (tileCache.has("fluffy_strands_v2")) return tileCache.get("fluffy_strands_v2");
  const tile = createTileCanvas(128, 128, (ctx, w, h) => {
    ctx.lineCap = "round";
    for (let i = 0; i < 58; i += 1) {
      const bx = hash2d(i, 7) * w;
      const by = hash2d(i, 19) * h;
      const lean = (hash2d(i, 31) - 0.5) * 2.6;
      const len = 4.6 + hash2d(i, 43) * 3.6;
      const light = hash2d(i, 59) > 0.34;

      for (let j = 0; j < 2; j += 1) {
        const sx = bx + j * 2.8;
        const sy = by + j * 1.1;
        const ex = sx + lean;
        const ey = sy + len;
        const cx = (sx + ex) * 0.5 + lean * 0.45;
        const cy = (sy + ey) * 0.5;

        for (const wx of [0, -w, w]) {
          for (const wy of [0, -h, h]) {
            const px = sx + wx;
            const py = sy + wy;
            if (px < -14 || px > w + 14 || py < -14 || py > h + 14) continue;
            ctx.strokeStyle = light ? "rgba(255, 253, 248, 0.25)" : "rgba(32, 38, 56, 0.048)";
            ctx.lineWidth = light ? 1.35 : 1.05;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.quadraticCurveTo(cx + wx, cy + wy, ex + wx, ey + wy);
            ctx.stroke();
          }
        }
      }
    }
  });
  tileCache.set("fluffy_strands_v2", tile);
  return tile;
}

// 2× 解析度「布偶長毛絲緞柔絲」平鋪紋理（均勻修長微弧絲髮，一眼呈現柔滑長毛質感）
function getLongSilkFurTile() {
  if (tileCache.has("long_fur_strands_v2")) return tileCache.get("long_fur_strands_v2");
  const tile = createTileCanvas(128, 128, (ctx, w, h) => {
    ctx.lineCap = "round";
    for (let i = 0; i < 46; i += 1) {
      const bx = hash2d(i, 13) * w;
      const by = hash2d(i, 29) * h;
      const sway = (hash2d(i, 41) - 0.5) * 3.8;
      const len = 10.0 + hash2d(i, 53) * 6.5;
      const light = hash2d(i, 67) > 0.3;

      for (let j = 0; j < 2; j += 1) {
        const sx = bx + j * 3.0;
        const sy = by + j * 1.2;
        const ex = sx + sway;
        const ey = sy + len;
        const cx = sx + sway * 0.72;
        const cy = sy + len * 0.52;

        for (const wx of [0, -w, w]) {
          for (const wy of [0, -h, h]) {
            const px = sx + wx;
            const py = sy + wy;
            if (px < -20 || px > w + 20 || py < -20 || py > h + 20) continue;
            ctx.strokeStyle = light ? "rgba(255, 253, 248, 0.28)" : "rgba(30, 36, 54, 0.055)";
            ctx.lineWidth = light ? 1.3 : 1.0;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.quadraticCurveTo(cx + wx, cy + wy, ex + wx, ey + wy);
            ctx.stroke();
          }
        }
      }
    }
  });
  tileCache.set("long_fur_strands_v2", tile);
  return tile;
}

function getKnitTile() {
  if (tileCache.has("knit")) return tileCache.get("knit");
  const tile = createTileCanvas(16, 12, (ctx, w, h) => {
    const stepX = 8;
    const stepY = 6;
    ctx.lineCap = "round";
    for (let y = -stepY; y <= h + stepY; y += stepY) {
      for (let x = -stepX; x <= w + stepX; x += stepX) {
        ctx.strokeStyle = "rgba(20, 24, 40, 0.18)";
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(x - stepX * 0.5, y - stepY * 0.5);
        ctx.lineTo(x - stepX * 0.5, y + stepY * 0.5);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 252, 245, 0.44)";
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(x - 2.7, y - 2.5);
        ctx.quadraticCurveTo(x - 1.4, y + 0.5, x - 0.2, y + 2.5);
        ctx.stroke();

        ctx.strokeStyle = "rgba(18, 22, 38, 0.26)";
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.moveTo(x + 2.7, y - 2.5);
        ctx.quadraticCurveTo(x + 1.4, y + 0.5, x + 0.2, y + 2.5);
        ctx.stroke();
      }
    }
  });
  tileCache.set("knit", tile);
  return tile;
}

function drawTinySparkle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
  ctx.fill();
}

// 專用正統插畫「尖尾水滴／柳葉順毛撇」：底部飽滿自然融入身體輪廓、中段柔彎、尾端俐落收成柔和微圓尖點（繪本／三麗鷗／動森手繪毛尖）
export function drawTaperedFurTuft(ctx, bx, by, angle, length, baseWidth, curve, color) {
  if (!ctx || length <= 0.4 || baseWidth <= 0.4) return;
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(angle);
  ctx.fillStyle = color;

  const hw = baseWidth * 0.5;
  // 柔和微圓尖點：保持軟萌繪本毛尖感（絕不圓腫成泡泡，也絕不尖銳刺手）
  const tipR = clamp(hw * 0.24, 0.6, 1.55);
  const cMid = curve * 0.46;

  ctx.beginPath();
  ctx.moveTo(0, -hw);
  ctx.quadraticCurveTo(length * 0.48, -hw * 0.72 + cMid, length - tipR * 0.52, curve - tipR * 0.74);
  ctx.quadraticCurveTo(length + tipR * 0.78, curve, length - tipR * 0.52, curve + tipR * 0.74);
  ctx.quadraticCurveTo(length * 0.48, hw * 0.72 + cMid, 0, hw);
  ctx.quadraticCurveTo(-hw * 0.46, 0, 0, -hw);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// 沿折線依比例 t ∈ [0, 1] 均勻採樣位置與切線角
function samplePolyline(pts, t) {
  const n = pts.length;
  if (n < 2) return { x: pts[0]?.x || 0, y: pts[0]?.y || 0, ang: 0 };
  const clamped = clamp(t, 0, 1);
  const scaled = clamped * (n - 1);
  const idx = Math.min(n - 2, Math.floor(scaled));
  const localT = scaled - idx;
  const a = pts[idx];
  const b = pts[idx + 1];
  return {
    x: a.x + (b.x - a.x) * localT,
    y: a.y + (b.y - a.y) * localT,
    ang: Math.atan2(b.y - a.y, b.x - a.x),
  };
}

// 繪製柔和雙層微弧毛絲筆觸（低飽和暖亮絲＋極淡影絲，不搶眼卻立體有毛流觸感）
function drawSilkHairStroke(ctx, x0, y0, cx, cy, x1, y1, { lightColor, shadowColor, width, shadowShiftX = 0.65, shadowShiftY = 0.5 }) {
  ctx.lineCap = "round";
  if (shadowColor) {
    ctx.strokeStyle = shadowColor;
    ctx.lineWidth = width * 0.92;
    ctx.beginPath();
    ctx.moveTo(x0 + shadowShiftX, y0 + shadowShiftY);
    ctx.quadraticCurveTo(cx + shadowShiftX, cy + shadowShiftY, x1 + shadowShiftX, y1 + shadowShiftY);
    ctx.stroke();
  }
  ctx.strokeStyle = lightColor;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
}

// 繪製頭頂可愛小呆毛：正面／背面精巧從雙耳中央 V 谷微翹；側面順著耳後微彎，絕不侵佔額頭
function drawCrownAhoge(ctx, s, k, facing, color, isLong) {
  const absF = Math.abs(facing);
  const frontBackVis = smoothstep(0.58, 0.12, absF);
  if (frontBackVis > 0.04) {
    const baseX = -facing * 1.4 * s;
    const baseY = -16.4 * s;
    const mainLen = (isLong ? 9.0 : 7.4) * s * k * frontBackVis;
    const mainW = (isLong ? 5.2 : 4.5) * s * k * frontBackVis;
    const subLen = (isLong ? 6.4 : 5.0) * s * k * frontBackVis;
    const subW = (isLong ? 4.0 : 3.4) * s * k * frontBackVis;
    drawTaperedFurTuft(ctx, baseX, baseY, -Math.PI * 0.5 - 0.18, mainLen, mainW, 2.2 * s * k * frontBackVis, color);
    drawTaperedFurTuft(ctx, baseX + 1.4 * s, baseY + 0.6 * s, -Math.PI * 0.5 + 0.34, subLen, subW, 1.1 * s * k * frontBackVis, color);
  }

  // 3/4 與正側面：於耳後順著後腦勺弧度往後下方自然微貼，絕不翹起雜刺也不侵佔額頭
  const sideVis = smoothstep(0.32, 0.78, absF);
  if (sideVis > 0.04) {
    const backSign = facing >= 0 ? -1 : 1;
    const bx = backSign * 10.6 * s;
    const by = -9.8 * s;
    // 順著後腦弧線朝後下方柔垂（完全貼合後頸輪廓流向）
    const baseAng = backSign > 0 ? 0.62 : Math.PI - 0.62;
    drawTaperedFurTuft(
      ctx,
      bx,
      by,
      baseAng,
      (isLong ? 7.2 : 5.4) * s * k * sideVis,
      (isLong ? 6.0 : 4.8) * s * k * sideVis,
      backSign * (isLong ? 1.4 : 0.85) * s * k * sideVis,
      color,
    );
  }
}

// 繪製臉頰腮毛（嚴格遵守 ±50° 嘴吻禁區：正側面只長在耳根後方與後頰往後下斜撇，絕不跑到眼睛與嘴巴前面！）
function drawCheekFluff(ctx, s, k, facing, color, isLong) {
  for (const screenSide of [-1, 1]) {
    const w = computeCheekVisibility(screenSide, facing);
    if (w <= 0.04) continue;

    const rearFactor = smoothstep(0.0, -0.82, screenSide * facing);
    const outBase = screenSide > 0 ? 0 : Math.PI;
    const downAngle = (rad) => outBase + screenSide * rad;
    const curveDown = (amt) => screenSide * amt;

    if (!isLong) {
      // 毛茸茸：2 層緊密柔和軟萌微尖腮毛（順耳下往後下輕撇，零鋸齒零蟹腳感）
      drawTaperedFurTuft(
        ctx,
        screenSide * 14.0 * s,
        3.2 * s,
        downAngle(0.28 + rearFactor * 0.22),
        8.2 * s * k * w,
        7.4 * s * k * w,
        curveDown(1.0 * s * k * w),
        color,
      );
      drawTaperedFurTuft(
        ctx,
        screenSide * 12.6 * s,
        6.5 * s,
        downAngle(0.58 + rearFactor * 0.16),
        7.6 * s * k * w,
        6.8 * s * k * w,
        curveDown(0.95 * s * k * w),
        color,
      );

      // 正側與 3/4 側面：耳後下緣順毛流（順著後腦往下貼合肩背，不朝水平亂翹）
      if (rearFactor > 0.25) {
        drawTaperedFurTuft(
          ctx,
          screenSide * 13.8 * s,
          -3.6 * s,
          downAngle(0.62),
          6.8 * s * k * rearFactor,
          6.2 * s * k * rearFactor,
          curveDown(1.25 * s * k * rearFactor),
          color,
        );
        drawTaperedFurTuft(
          ctx,
          screenSide * 14.6 * s,
          1.2 * s,
          downAngle(0.76),
          7.2 * s * k * rearFactor,
          6.4 * s * k * rearFactor,
          curveDown(1.25 * s * k * rearFactor),
          color,
        );
      }
    } else {
      // 蓬鬆長毛：3 層寬底緊密疊合之布偶垂順長頰毛（柔垂優雅、零尖刺缺口）
      drawTaperedFurTuft(
        ctx,
        screenSide * 13.6 * s,
        2.2 * s,
        downAngle(0.36 + rearFactor * 0.2),
        10.2 * s * k * w,
        8.4 * s * k * w,
        curveDown(1.75 * s * k * w),
        color,
      );
      drawTaperedFurTuft(
        ctx,
        screenSide * 12.4 * s,
        5.5 * s,
        downAngle(0.64 + rearFactor * 0.16),
        11.6 * s * k * w,
        9.0 * s * k * w,
        curveDown(1.95 * s * k * w),
        color,
      );
      drawTaperedFurTuft(
        ctx,
        screenSide * 10.4 * s,
        8.8 * s,
        downAngle(0.92 + rearFactor * 0.1),
        9.2 * s * k * w,
        7.8 * s * k * w,
        curveDown(1.3 * s * k * w),
        color,
      );

      // 側面耳後絲滑瀑布落毛，流暢滑入後頸與背毛
      if (rearFactor > 0.22) {
        drawTaperedFurTuft(
          ctx,
          screenSide * 13.4 * s,
          -4.0 * s,
          downAngle(0.66),
          8.8 * s * k * rearFactor,
          7.4 * s * k * rearFactor,
          curveDown(1.7 * s * k * rearFactor),
          color,
        );
        drawTaperedFurTuft(
          ctx,
          screenSide * 14.2 * s,
          0.8 * s,
          downAngle(0.8),
          9.8 * s * k * rearFactor,
          8.0 * s * k * rearFactor,
          curveDown(1.85 * s * k * rearFactor),
          color,
        );
      }
    }
  }
}

// 繪製胸前圍脖（使用真實胸腔半徑 rChest，確保正面豐潤、側面自然垂墜在下巴下方絕不凸出鼻前）
function drawChestRuff(ctx, L, s, k, facing, frontAmt, rChest, color, isLong) {
  const frontVis = smoothstep(-0.35, 0.25, frontAmt);

  // 1) 正面與 3/4 側面可見之圍脖扇領
  if (frontVis > 0.04) {
    const ruffX = L.chest.x + facing * (rChest * 0.56) * s;
    const ruffY = L.chest.y + 0.6 * s;
    const spread = 0.45 + 0.55 * Math.abs(frontAmt);

    if (!isLong) {
      // 毛茸茸：輕巧 3 瓣小胸圍脖 ＋ 兩側肩領微蓬羽毛（正面也能一眼看出胸前毛茸茸！）
      const fanCenter = Math.PI * 0.5 - facing * 0.24;
      const petals = [
        { ox: -6.4, oy: 0.2, sp: -0.4, len: 7.4, w: 6.0, c: 0.85 },
        { ox: 0, oy: 1.0, sp: 0, len: 8.6, w: 6.6, c: -facing * 0.5 },
        { ox: 6.4, oy: 0.2, sp: 0.4, len: 7.4, w: 6.0, c: -0.85 },
      ];
      for (const pt of petals) {
        drawTaperedFurTuft(
          ctx,
          ruffX + pt.ox * spread * s,
          ruffY + pt.oy * s,
          fanCenter + pt.sp * spread,
          pt.len * s * k * frontVis,
          pt.w * s * k * frontVis,
          pt.c * s * k * frontVis,
          color,
        );
      }
      // 正面肩領微蓬外緣
      const frontSquare = smoothstep(0.25, 0.8, frontAmt);
      if (frontSquare > 0.04) {
        for (const side of [-1, 1]) {
          drawTaperedFurTuft(
            ctx,
            L.chest.x + side * (rChest - 2.2) * s,
            L.chest.y - 0.8 * s,
            side > 0 ? 0.88 : Math.PI - 0.88,
            7.4 * s * k * frontSquare,
            6.0 * s * k * frontSquare,
            side * 0.9 * s * k * frontSquare,
            color,
          );
        }
      }
    } else {
      // 蓬鬆長毛：5 片豐厚優雅垂墜布偶大圍脖 ＋ 正面雙側華麗肩領羽毛
      const fanCenter = Math.PI * 0.5 - facing * 0.28;
      const petals = [
        { ox: -10.8, oy: -0.8, sp: -0.62, len: 10.6, w: 7.2, c: 1.4 },
        { ox: -5.6, oy: 0.3, sp: -0.3, len: 12.2, w: 7.8, c: 0.95 },
        { ox: 0, oy: 1.0, sp: 0, len: 13.4, w: 8.2, c: -facing * 0.6 },
        { ox: 5.6, oy: 0.3, sp: 0.3, len: 12.2, w: 7.8, c: -0.95 },
        { ox: 10.8, oy: -0.8, sp: 0.62, len: 10.6, w: 7.2, c: -1.4 },
      ];
      for (const pt of petals) {
        drawTaperedFurTuft(
          ctx,
          ruffX + pt.ox * spread * s,
          ruffY + pt.oy * s,
          fanCenter + pt.sp * spread,
          pt.len * s * k * frontVis,
          pt.w * s * k * frontVis,
          pt.c * s * k * frontVis,
          color,
        );
      }
      const frontSquare = smoothstep(0.2, 0.78, frontAmt);
      if (frontSquare > 0.04) {
        for (const side of [-1, 1]) {
          drawTaperedFurTuft(
            ctx,
            L.chest.x + side * (rChest - 1.6) * s,
            L.chest.y - 1.4 * s,
            side > 0 ? 0.74 : Math.PI - 0.74,
            10.6 * s * k * frontSquare,
            7.8 * s * k * frontSquare,
            side * 1.6 * s * k * frontSquare,
            color,
          );
        }
      }
    }
  }

  // 2) 3/4 與正側面：貼合真實胸腔前表（rChest - 2.4）自然向下垂墜的胸前羽領（絕不凸過鼻尖！）
  const sideVis = smoothstep(0.2, 0.68, Math.abs(facing));
  if (sideVis > 0.04) {
    const dir = facing >= 0 ? 1 : -1;
    const chestEdgeX = L.chest.x + dir * (rChest - 2.4) * s;
    if (!isLong) {
      drawTaperedFurTuft(
        ctx,
        chestEdgeX,
        L.chest.y - 1.6 * s,
        Math.PI * 0.5 - dir * 0.48,
        7.6 * s * k * sideVis,
        5.8 * s * k * sideVis,
        dir * 1.3 * s * k * sideVis,
        color,
      );
      drawTaperedFurTuft(
        ctx,
        chestEdgeX - dir * 0.8 * s,
        L.chest.y + 3.2 * s,
        Math.PI * 0.5 - dir * 0.3,
        7.2 * s * k * sideVis,
        5.6 * s * k * sideVis,
        dir * 1.1 * s * k * sideVis,
        color,
      );
    } else {
      drawTaperedFurTuft(
        ctx,
        chestEdgeX + dir * 0.2 * s,
        L.chest.y - 3.2 * s,
        Math.PI * 0.5 - dir * 0.56,
        11.2 * s * k * sideVis,
        7.4 * s * k * sideVis,
        dir * 2.1 * s * k * sideVis,
        color,
      );
      drawTaperedFurTuft(
        ctx,
        chestEdgeX + dir * 0.4 * s,
        L.chest.y + 1.4 * s,
        Math.PI * 0.5 - dir * 0.4,
        12.0 * s * k * sideVis,
        7.8 * s * k * sideVis,
        dir * 2.2 * s * k * sideVis,
        color,
      );
      drawTaperedFurTuft(
        ctx,
        chestEdgeX - dir * 1.2 * s,
        L.chest.y + 5.8 * s,
        Math.PI * 0.5 - dir * 0.2,
        9.8 * s * k * sideVis,
        6.8 * s * k * sideVis,
        dir * 1.45 * s * k * sideVis,
        color,
      );
    }
  }

  // 3) 背面可見的兩側圍脖肩領外緣
  const backCollarVis = smoothstep(0.15, -0.55, frontAmt);
  if (backCollarVis > 0.04) {
    const len = (isLong ? 10.0 : 6.6) * s * k * backCollarVis;
    const w = (isLong ? 7.2 : 5.4) * s * k * backCollarVis;
    for (const side of [-1, 1]) {
      drawTaperedFurTuft(
        ctx,
        L.chest.x + side * (rChest - 2.2) * s,
        L.chest.y - 1.2 * s,
        side > 0 ? 0.62 : Math.PI - 0.62,
        len,
        w,
        side * 1.4 * s * k * backCollarVis,
        color,
      );
    }
  }
}

// 繪製背脊、側腹與臀部順毛流（依真實動態軀幹半徑貼表生長，順著 脖子→背脊→尾根 貼身往後斜撇！）
function drawBackAndRumpFur(ctx, L, s, k, facing, frontAmt, rChest, rSpine, rPelvis, color, isLong) {
  const sideVis = smoothstep(0.18, 0.65, Math.abs(facing));

  // 1) 側面／3/4 視角：沿真實背線表面往後斜撇出柔和毛尖（絕不埋進身體、也絕不垂直長圓泡）
  if (sideVis > 0.04) {
    const backDir = facing >= 0 ? -1 : 1;
    const dx = L.pelvis.x - L.chest.x;
    const dy = L.pelvis.y - L.chest.y;
    const segLen = Math.hypot(dx, dy) || 1;
    const tx = dx / segLen;
    const ty = dy / segLen;
    let nx = -ty;
    let ny = tx;
    if (ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    const spineAng = Math.atan2(ty, tx);
    // 計算從背脊切線朝上方外法線旋轉的正負號（確保毛尖永遠微微朝背外抬起、再彎回順貼體表）
    const cross = tx * ny - ty * nx;
    const liftSign = cross >= 0 ? 1 : -1;

    const rAt = (t) => (t < 0.5 ? lerp(rChest, rSpine, t * 2) : lerp(rSpine, rPelvis, (t - 0.5) * 2));
    const spineSamples = isLong
      ? [
          { t: 0.12, lift: 0.44, len: 9.4, w: 6.8 },
          { t: 0.42, lift: 0.4, len: 10.6, w: 7.4 },
          { t: 0.72, lift: 0.36, len: 11.0, w: 7.6 },
        ]
      : [
          { t: 0.14, lift: 0.42, len: 6.8, w: 5.6 },
          { t: 0.45, lift: 0.38, len: 7.4, w: 6.0 },
          { t: 0.76, lift: 0.34, len: 7.2, w: 5.8 },
        ];

    for (const sp of spineSamples) {
      const surfOff = (rAt(sp.t) - 2.6) * s;
      const bx = L.chest.x + dx * sp.t + nx * surfOff;
      const by = L.chest.y + dy * sp.t + ny * surfOff;
      drawTaperedFurTuft(
        ctx,
        bx,
        by,
        spineAng + liftSign * sp.lift,
        sp.len * s * k * sideVis,
        sp.w * s * k * sideVis,
        -liftSign * (isLong ? 1.9 : 1.05) * s * k * sideVis,
        color,
      );
    }

    // 臀部後緣真實表面（rPelvis - 2.8）柔順垂毛（長毛優雅垂裙、毛茸茸蓬鬆小臀毛）
    const rumpAng1 = Math.PI * 0.5 - backDir * 0.66;
    const rumpAng2 = Math.PI * 0.5 - backDir * 0.34;
    drawTaperedFurTuft(
      ctx,
      L.pelvis.x + backDir * (rPelvis - 2.8) * s,
      L.pelvis.y - 1.2 * s,
      rumpAng1,
      (isLong ? 10.8 : 7.0) * s * k * sideVis,
      (isLong ? 7.4 : 5.8) * s * k * sideVis,
      -backDir * (isLong ? 2.0 : 1.1) * s * k * sideVis,
      color,
    );
    drawTaperedFurTuft(
      ctx,
      L.pelvis.x + backDir * (rPelvis - 3.6) * s,
      L.pelvis.y + 3.8 * s,
      rumpAng2,
      (isLong ? 9.6 : 6.4) * s * k * sideVis,
      (isLong ? 6.8 : 5.4) * s * k * sideVis,
      -backDir * (isLong ? 1.55 : 0.85) * s * k * sideVis,
      color,
    );
  }

  // 2) 正面／背面視角：左右側腹與圓潤臀部兩側之對稱柔垂毛撇（嚴守真實半徑＋貼合垂墜，避免背面與尾巴重疊成鋸齒）
  const flankGlobal = smoothstep(0.24, 0.76, Math.abs(frontAmt));
  if (flankGlobal > 0.04) {
    const backDamp = frontAmt < -0.25 ? 0.82 : 1.0;
    for (const screenSide of [-1, 1]) {
      const safeSide = smoothstep(0.55, 0.05, screenSide * facing);
      const w = flankGlobal * safeSide * backDamp;
      if (w <= 0.04) continue;
      const angUpper = screenSide > 0 ? 1.12 : Math.PI - 1.12;
      const angLower = screenSide > 0 ? 1.24 : Math.PI - 1.24;
      drawTaperedFurTuft(
        ctx,
        L.spine.x + screenSide * (rSpine - 3.0) * s,
        L.spine.y + 0.8 * s,
        angUpper,
        (isLong ? 8.8 : 6.0) * s * k * w,
        (isLong ? 7.2 : 5.6) * s * k * w,
        screenSide * (isLong ? 1.2 : 0.7) * s * k * w,
        color,
      );
      drawTaperedFurTuft(
        ctx,
        L.pelvis.x + screenSide * (rPelvis - 3.4) * s,
        L.pelvis.y + 1.8 * s,
        angLower,
        (isLong ? 9.4 : 6.2) * s * k * w,
        (isLong ? 7.6 : 5.8) * s * k * w,
        screenSide * (isLong ? 1.3 : 0.75) * s * k * w,
        color,
      );
    }
  }
}

// 繪製順尾切線羽毛狀柔順毛流尾巴（單一優雅微彎筆刷羽尖＋雙側貼合柔羽，零分叉鋸齒、零圓珠串感！）
function drawFeatheredTailFur(ctx, tailPts, s, k, color, isLong) {
  if (!tailPts || tailPts.length < 5) return;

  const samples = isLong
    ? [0.22, 0.42, 0.62]
    : [0.26, 0.52];

  for (let idx = 0; idx < samples.length; idx += 1) {
    const t = samples[idx];
    const pt = samplePolyline(tailPts, t);
    const nx = -Math.sin(pt.ang);
    const ny = Math.cos(pt.ang);
    const bell = 0.82 + 0.28 * Math.sin(t * Math.PI);
    const coreOff = (isLong ? 3.2 : 2.1) * s * bell;
    const wispLen = (isLong ? 11.2 : 6.8) * s * k * bell;
    const wispW = (isLong ? 8.0 : 5.8) * s * k * bell;
    // 柔順貼尾斜角（0.24 rad ≈ 14°），讓雙側羽毛如鬆軟松鼠尾般自然包覆收攏，絕不張刺
    const flare = isLong ? 0.24 : 0.22;

    drawTaperedFurTuft(
      ctx,
      pt.x + nx * coreOff,
      pt.y + ny * coreOff,
      pt.ang + flare,
      wispLen,
      wispW,
      -(isLong ? 2.2 : 1.15) * s * k * bell,
      color,
    );
    drawTaperedFurTuft(
      ctx,
      pt.x - nx * coreOff,
      pt.y - ny * coreOff,
      pt.ang - flare,
      wispLen * 0.94,
      wispW * 0.94,
      (isLong ? 2.0 : 1.05) * s * k * bell,
      color,
    );
  }

  // 尾端：單一飽滿流暢的「微彎大毛筆羽尖」，順著尾巴自身曲率收斂（徹底根絕三叉戟與分叉鋸齒！）
  const p2 = tailPts[tailPts.length - 3];
  const p3 = tailPts[tailPts.length - 2];
  const tip = tailPts[tailPts.length - 1];
  const tipAng = Math.atan2(tip.y - p3.y, tip.x - p3.x);
  const v1x = p3.x - p2.x;
  const v1y = p3.y - p2.y;
  const v2x = tip.x - p3.x;
  const v2y = tip.y - p3.y;
  const bendSign = v1x * v2y - v1y * v2x >= 0 ? 1 : -1;
  const backX = tip.x - Math.cos(tipAng) * (isLong ? 4.4 : 3.0) * s;
  const backY = tip.y - Math.sin(tipAng) * (isLong ? 4.4 : 3.0) * s;

  if (!isLong) {
    // 毛茸茸：單一軟萌飽滿微尖毛球羽尖
    drawTaperedFurTuft(ctx, backX, backY, tipAng + bendSign * 0.04, 9.4 * s * k, 8.4 * s * k, bendSign * 1.65 * s * k, color);
  } else {
    // 蓬鬆長毛：單一華麗大掃把彎羽筆刷尖（渾厚豐盈又俐落收尖）
    drawTaperedFurTuft(ctx, backX, backY, tipAng + bendSign * 0.05, 14.4 * s * k, 11.8 * s * k, bendSign * 3.1 * s * k, color);
  }
}

// 外輪廓毛流剪影附加器：在 Pass 1 融入剪影，讓純白刀模貼紙精準包住尖瓣毛流外緣！
export function drawFurSilhouetteAttachments(
  ctx,
  { materialId = DEFAULT_MATERIAL_ID, strength = null, L, proj, coat, earStyle = "classic", headFrame, zone = "all" } = {},
) {
  if (!ctx || !L || !proj || !coat) return;
  const { id, strength: amt } = normalizeMaterial(materialId, strength);
  if (id !== "fluffy" && id !== "long_fur") return;
  if (amt <= 0.05) return;

  const s = proj.scale || 1;
  const k = 0.56 + 0.44 * amt;
  const color = coat.fur;
  const yaw = proj.yaw || 0;
  const facing = Math.cos(yaw);
  const frontAmt = Math.sin(yaw);
  const roundness = proj.bodyRoundness || 1;
  const plump = proj.pose?.sitPlump || 0;
  const rPelvis = (12.2 + plump * 3.0) * roundness;
  const rSpine = (11.5 + plump * 1.4) * roundness;
  const rChest = (11.8 + plump * 0.6) * roundness;
  const isLong = id === "long_fur";
  const doTail = zone === "all" || zone === "tail";
  const doBody = zone === "all" || zone === "body";
  const doHead = zone === "all" || zone === "head";

  // 1) 羽毛狀順毛流尾巴
  if (doTail) {
    drawFeatheredTailFur(ctx, L.tail, s, k, color, isLong);
  }

  // 2) 胸前圍脖 ＋ 背脊與臀部順毛流
  if (doBody) {
    drawChestRuff(ctx, L, s, k, facing, frontAmt, rChest, color, isLong);
    drawBackAndRumpFur(ctx, L, s, k, facing, frontAmt, rChest, rSpine, rPelvis, color, isLong);
  }

  // 3) 頭部：耳尖聰明毛（long_fur）＋ 頭頂小呆毛 ＋ 嘴吻禁區保護之臉頰腮毛
  if (doHead && headFrame) {
    if (isLong) {
      const earLenScale = earStyle === "plump" ? 0.84 : earStyle === "tall" ? 1.18 : 1;
      for (const earPt of [L.earL, L.earR]) {
        const dx = earPt.x - L.head.x;
        const dy = earPt.y - L.head.y;
        const rawLen = Math.hypot(dx, dy) || 1;
        const ux = dx / rawLen;
        const uy = dy / rawLen;
        // 深入耳尖內側 3.6*s 起筆，確保耳廓到耳尖聰明毛過渡絲滑零斷差
        const tipX = L.head.x + ux * (rawLen * earLenScale - 3.6 * s);
        const tipY = L.head.y + uy * (rawLen * earLenScale - 3.6 * s);
        const earAng = Math.atan2(uy, ux);
        const outSign = Math.abs(ux) > 0.14 ? Math.sign(ux) : -(Math.sign(facing) || 1);

        drawTaperedFurTuft(ctx, tipX, tipY, earAng + outSign * 0.04, 7.6 * s * k, 4.4 * s * k, outSign * 1.15 * s * k, color);
        drawTaperedFurTuft(ctx, tipX, tipY + 0.6 * s, earAng + outSign * 0.28, 5.2 * s * k, 3.2 * s * k, outSign * 0.75 * s * k, color);
      }
    }

    ctx.save();
    ctx.translate(L.head.x, L.head.y);
    ctx.rotate(headFrame.rollAngle);
    drawCrownAhoge(ctx, s, k, facing, color, isLong);
    drawCheekFluff(ctx, s, k, facing, color, isLong);
    ctx.restore();
  }
}

// 計算 Hex 色票相對亮度（用於決定深毛時改以淺柔毛流高光勾勒側面 3 字毛線條）
function hexLuminance(hex) {
  if (typeof hex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(hex)) return 0.5;
  const n = Number.parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

// 側面與 3/4 側面臉頰「比例協調 3 字毛絨線條」：以繪本舒展雙瓣順毛弧呼應正面外緣 3 字腮毛，遠離嘴吻與眼眶、絕不像生硬印刷字體
function drawSideCheekThreeLine(sctx, { L, proj, coat, headFrame, s, amt, isLong }) {
  if (!headFrame) return;
  const yaw = proj.yaw || 0;
  const facing = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const absF = Math.abs(facing);

  // 僅於 3/4 側與正側面優雅浮現；正面（外緣已是 3 字輪廓）與背面平滑淡出歸零
  const sideVis = smoothstep(0.34, 0.78, absF);
  const notBack = smoothstep(-0.4, -0.02, sinY);
  const vis = sideVis * notBack;
  if (vis <= 0.04) return;

  const dir = facing >= 0 ? 1 : -1;
  const frontness = Math.max(0, sinY); // 正側 0° = 0，3/4 側 45° ≈ 0.707

  // 坐落於耳下至下腮頸側黃金位置：正側面位於側臉頰後下方、3/4 側退至近眼後方耳下，絕不撞眼亦絕不浮在臉正中
  const anchorX = dir * (-3.4 - frontness * 5.0) * s;
  const anchorY = (6.5 - frontness * 0.65) * s;
  const sizeMul = (isLong ? 1.2 : 1.06) * (0.86 + 0.14 * amt) * (1 - frontness * 0.15);
  const hSpan = 4.65 * s * sizeMul;
  const wTop = 3.15 * s * sizeMul;
  const wBot = 2.75 * s * sizeMul;
  const tilt = dir * (isLong ? 0.38 : 0.28);

  const furLum = hexLuminance(coat?.fur);
  const isDarkFur = furLum < 0.2;
  const isVeryLightFur = furLum > 0.88;
  const mainStroke = isDarkFur ? (coat?.furRim || "#7B8CA8") : (coat?.innerStroke || "#323D54");
  const baseAlpha = isDarkFur ? 0.52 : isVeryLightFur ? 0.38 : 0.54;
  const mainAlpha = baseAlpha * vis * (0.6 + 0.4 * amt);
  const glowAlpha = (isDarkFur ? 0.14 : isVeryLightFur ? 0.2 : 0.34) * vis * (0.55 + 0.45 * amt);

  // 局部座標：+X 朝後腦（順毛方向）、+Y 朝下巴；舒展微斜的雙瓣手繪腮毛弧（外展舒展波浪瓣、順腮滑落不收成封閉印刷 3）
  const traceCheekFluffArc = (ctx, ox = 0, oy = 0) => {
    ctx.beginPath();
    ctx.moveTo(ox - 0.55 * s * sizeMul, oy - hSpan * 0.98);
    ctx.quadraticCurveTo(ox + wTop * 0.92, oy - hSpan * 0.62, ox + wTop * 0.96, oy - hSpan * 0.22);
    ctx.quadraticCurveTo(ox + wTop * 0.42, oy - hSpan * 0.02, ox + 0.05 * s * sizeMul, oy + hSpan * 0.04);
    ctx.quadraticCurveTo(ox + wBot * 0.92, oy + hSpan * 0.28, ox + wBot * 0.64, oy + hSpan * 0.68);
    ctx.quadraticCurveTo(ox + wBot * 0.22, oy + hSpan * 0.96, ox - 0.72 * s * sizeMul, oy + hSpan * 1.06);
  };

  sctx.save();
  sctx.translate(L.head.x, L.head.y);
  sctx.rotate(headFrame.rollAngle);
  sctx.translate(anchorX, anchorY);
  sctx.rotate(tilt);
  // 局部 +X 永遠指向後腦順毛流向（朝左看呈開闊「3」瓣弧，朝右看鏡像對稱）
  sctx.scale(-dir, 1);
  sctx.lineCap = "round";
  sctx.lineJoin = "round";

  // 1) 內側柔和絨毛光暈面，賦予軟綿毛簇厚度感
  sctx.globalAlpha = glowAlpha;
  sctx.strokeStyle = "#FFFDF8";
  sctx.lineWidth = 2.2 * s;
  traceCheekFluffArc(sctx, -0.9 * s, -0.2 * s);
  sctx.stroke();

  // 2) 克制耐看的手繪 3 字雙瓣毛絨線（線寬 1.08*s 略細於主輪廓，融為一體不搶五官）
  sctx.globalAlpha = mainAlpha;
  sctx.strokeStyle = mainStroke;
  sctx.lineWidth = 1.08 * s;
  traceCheekFluffArc(sctx, 0, 0);
  sctx.stroke();

  // 3) 蓬鬆長毛額外補一撇輕柔垂墜細絲，強調布偶長頰毛層次
  if (isLong) {
    sctx.globalAlpha = mainAlpha * 0.52;
    sctx.lineWidth = 0.88 * s;
    sctx.beginPath();
    sctx.moveTo(wBot * 0.42, hSpan * 0.72);
    sctx.quadraticCurveTo(wBot * 0.65, hSpan * 1.24, -0.45 * s * sizeMul, hSpan * 1.56);
    sctx.stroke();
  }

  sctx.restore();
}

// 內部質感紋理疊層：在離屏剪影 `sctx` 內以 `source-atop` 繪製高雅清透順毛柔絲（絕不溢出剪影外）
export function applyMaterialOverlay(sctx, { materialId = DEFAULT_MATERIAL_ID, strength = null, L, proj, coat = null, headFrame = null, size = 320, time = 0 } = {}) {
  if (!sctx || !L || !proj) return;
  const { id, strength: amt } = normalizeMaterial(materialId, strength);
  if (amt <= 0.01) return;

  const s = proj.scale || 1;
  const yaw = proj.yaw || 0;
  const facing = Math.cos(yaw);
  const frontAmt = Math.sin(yaw);

  sctx.save();
  sctx.globalCompositeOperation = "source-atop";

  if (id === "short_fur") {
    const tile = getShortFurTile();
    if (tile) {
      const pat = sctx.createPattern(tile, "repeat");
      if (pat) {
        sctx.save();
        sctx.globalAlpha = 0.52 * amt;
        sctx.translate(L.spine.x * 0.3, L.spine.y * 0.3);
        sctx.fillStyle = pat;
        sctx.fillRect(-L.spine.x * 0.3, -L.spine.y * 0.3, size, size);
        sctx.restore();
      }
    }
    const silkyGlow = sctx.createRadialGradient(L.head.x - 5 * s, L.head.y - 11 * s, 3 * s, L.spine.x, L.spine.y, 50 * s);
    silkyGlow.addColorStop(0, `rgba(255, 252, 246, ${(0.18 * amt).toFixed(3)})`);
    silkyGlow.addColorStop(1, "rgba(255, 252, 246, 0)");
    sctx.fillStyle = silkyGlow;
    sctx.fillRect(0, 0, size, size);
    sctx.restore();
    return;
  }

  if (id === "fluffy") {
    // 1) 2× 解析度細密均勻羊毛氈順毛短絲平鋪
    const tile = getSoftFurStrandTile();
    if (tile) {
      const pat = sctx.createPattern(tile, "repeat");
      if (pat) {
        sctx.save();
        sctx.globalAlpha = 0.68 * amt;
        const tx = L.spine.x * 0.35;
        const ty = L.spine.y * 0.35;
        sctx.translate(tx, ty);
        sctx.scale(0.5, 0.5);
        sctx.fillStyle = pat;
        sctx.fillRect(-tx * 2, -ty * 2, size * 2, size * 2);
        sctx.restore();
      }
    }

    const lightHair = `rgba(255, 253, 248, ${(0.28 * amt).toFixed(3)})`;
    const shadowHair = `rgba(34, 40, 58, ${(0.055 * amt).toFixed(3)})`;
    const hairW = 0.9 * s;

    // 2) 臉頰柔順微短絲（僅於非嘴吻側呈現）
    for (const screenSide of [-1, 1]) {
      const cw = computeCheekVisibility(screenSide, facing);
      if (cw <= 0.25) continue;
      const sx = L.head.x + screenSide * 12.2 * s;
      const sy = L.head.y + 3.4 * s;
      drawSilkHairStroke(
        sctx,
        sx,
        sy,
        sx + screenSide * 3.0 * s,
        sy + 1.4 * s,
        sx + screenSide * 5.2 * s,
        sy + 3.6 * s,
        { lightColor: lightHair, shadowColor: shadowHair, width: hairW, shadowShiftX: 0, shadowShiftY: 0.55 * s },
      );
    }

    // 3) 胸前小圍脖輕柔層次弧線（U 型柔和收尖陰影與頂光，絕非亮白直線條）
    const frontVis = smoothstep(-0.2, 0.35, frontAmt);
    if (frontVis > 0.1) {
      const rx = L.chest.x + facing * 6.4 * s;
      const ry = L.chest.y + 1.6 * s;
      const spread = 0.48 + 0.52 * Math.abs(frontAmt);
      const bibGlow = sctx.createRadialGradient(rx, ry + 1.5 * s, 1 * s, rx, ry + 2.5 * s, 12 * s);
      bibGlow.addColorStop(0, `rgba(255, 252, 246, ${(0.2 * amt * frontVis).toFixed(3)})`);
      bibGlow.addColorStop(1, "rgba(255, 252, 246, 0)");
      sctx.fillStyle = bibGlow;
      sctx.beginPath();
      sctx.arc(rx, ry + 2 * s, 12 * s, 0, Math.PI * 2);
      sctx.fill();

      for (const idx of [-1, 0, 1]) {
        const bx = rx + idx * 4.6 * spread * s;
        const by = ry + (idx === 0 ? 1.2 : 0.4) * s;
        drawSilkHairStroke(
          sctx,
          bx - 1.6 * s,
          by + 2.2 * s,
          bx,
          by + 5.0 * s,
          bx + 1.8 * s,
          by + 2.4 * s,
          { lightColor: lightHair, shadowColor: shadowHair, width: hairW * 0.95, shadowShiftX: 0, shadowShiftY: 0.7 * s },
        );
      }
    }

    // 4) 側面背脊柔毛微弧光（背面不亂畫雜線）
    const sideVis = smoothstep(0.25, 0.7, Math.abs(facing));
    if (sideVis > 0.1) {
      const backDir = facing >= 0 ? -1 : 1;
      drawSilkHairStroke(
        sctx,
        L.chest.x + backDir * 1.5 * s,
        L.chest.y - 4.2 * s,
        L.spine.x,
        L.spine.y - 4.8 * s,
        L.pelvis.x + backDir * 1.5 * s,
        L.pelvis.y - 3.0 * s,
        { lightColor: lightHair, shadowColor: shadowHair, width: hairW, shadowShiftX: 0, shadowShiftY: 0.65 * s },
      );
    }

    // 5) 蓬鬆毛球尾順毛弧光（單道柔和流光，不雜亂）
    if (L.tail?.length >= 5) {
      drawSilkHairStroke(
        sctx,
        L.tail[1].x,
        L.tail[1].y - 1.0 * s,
        L.tail[2].x,
        L.tail[2].y - 2.0 * s,
        L.tail[4].x,
        L.tail[4].y - 0.5 * s,
        { lightColor: lightHair, shadowColor: shadowHair, width: hairW * 1.05, shadowShiftX: 0.35 * s, shadowShiftY: 0.55 * s },
      );
    }

    // 6) 側面與 3/4 側面臉頰「3 字毛絨線條」（比例克制、順毛手繪感）
    drawSideCheekThreeLine(sctx, { L, proj, coat, headFrame, s, amt, isLong: false });

    // 7) 羊毛氈柔暖天鵝絨頂光暈
    const warmHalo = sctx.createRadialGradient(L.head.x - 2 * s, L.head.y - 8 * s, 4 * s, L.spine.x, L.spine.y, 56 * s);
    warmHalo.addColorStop(0, `rgba(255, 252, 245, ${(0.2 * amt).toFixed(3)})`);
    warmHalo.addColorStop(1, "rgba(255, 252, 245, 0)");
    sctx.fillStyle = warmHalo;
    sctx.fillRect(0, 0, size, size);
    sctx.restore();
    return;
  }

  if (id === "long_fur") {
    // 1) 2× 解析度布偶長毛絲緞微絲平鋪
    const tile = getLongSilkFurTile();
    if (tile) {
      const pat = sctx.createPattern(tile, "repeat");
      if (pat) {
        sctx.save();
        sctx.globalAlpha = 0.72 * amt;
        const tx = L.spine.x * 0.35;
        const ty = L.spine.y * 0.35;
        sctx.translate(tx, ty);
        sctx.scale(0.5, 0.5);
        sctx.fillStyle = pat;
        sctx.fillRect(-tx * 2, -ty * 2, size * 2, size * 2);
        sctx.restore();
      }
    }

    const ruffX = L.chest.x + facing * 6.8 * s;
    const ruffY = L.chest.y + 2.0 * s;
    const lightSilk = `rgba(255, 253, 248, ${(0.32 * amt).toFixed(3)})`;
    const shadowSilk = `rgba(30, 36, 54, ${(0.068 * amt).toFixed(3)})`;
    const silkW = 0.95 * s;

    // 2) 胸前大圍脖絲緞柔亮漸層＋雙層柔羽微笑弧瓣（軟綿蓬鬆圍巾層次，徹底告別垂直柵欄感！）
    const frontVis = smoothstep(-0.32, 0.25, frontAmt);
    if (frontVis > 0.08) {
      const ruffGlow = sctx.createRadialGradient(ruffX, ruffY + 1 * s, 2 * s, ruffX, ruffY + 3 * s, 17 * s);
      ruffGlow.addColorStop(0, `rgba(255, 252, 246, ${(0.28 * amt * frontVis).toFixed(3)})`);
      ruffGlow.addColorStop(0.6, `rgba(255, 250, 242, ${(0.11 * amt * frontVis).toFixed(3)})`);
      ruffGlow.addColorStop(1, "rgba(255, 250, 242, 0)");
      sctx.fillStyle = ruffGlow;
      sctx.beginPath();
      sctx.arc(ruffX, ruffY + 2 * s, 17 * s, 0, Math.PI * 2);
      sctx.fill();

      const spread = 0.46 + 0.54 * Math.abs(frontAmt);
      const bibLight = `rgba(255, 253, 248, ${(0.26 * amt * frontVis).toFixed(3)})`;
      const bibShadow = `rgba(30, 36, 54, ${(0.062 * amt * frontVis).toFixed(3)})`;
      // 上層 3 瓣微弧柔羽（貼近下巴圍領）
      for (const idx of [-1, 0, 1]) {
        const bx = ruffX + idx * 5.2 * spread * s;
        const by = ruffY + (idx === 0 ? 1.4 : 0.4) * s;
        drawSilkHairStroke(
          sctx,
          bx - 2.3 * s,
          by + 1.0 * s,
          bx + idx * 0.4 * s,
          by + 4.8 * s,
          bx + 2.3 * s,
          by + 1.2 * s,
          { lightColor: bibLight, shadowColor: bibShadow, width: silkW * 0.95, shadowShiftX: 0, shadowShiftY: 0.8 * s },
        );
      }
      // 下層 2 瓣錯落柔羽（營造層層垂墜的布偶圍脖蓬鬆感）
      for (const idx of [-0.55, 0.55]) {
        const bx = ruffX + idx * 6.4 * spread * s;
        const by = ruffY + 4.4 * s;
        drawSilkHairStroke(
          sctx,
          bx - 2.2 * s,
          by + 1.2 * s,
          bx + idx * 0.5 * s,
          by + 5.2 * s,
          bx + 2.2 * s,
          by + 1.4 * s,
          { lightColor: bibLight, shadowColor: bibShadow, width: silkW * 0.9, shadowShiftX: 0, shadowShiftY: 0.75 * s },
        );
      }
    }

    // 3) 柔長頰毛細緻絲光（收斂在臉頰腮毛區域內，絕不橫穿頸部或嘴吻）
    for (const screenSide of [-1, 1]) {
      const cw = computeCheekVisibility(screenSide, facing);
      if (cw <= 0.22) continue;
      const sx = L.head.x + screenSide * 11.4 * s;
      const sy = L.head.y + 3.0 * s;
      drawSilkHairStroke(
        sctx,
        sx,
        sy,
        sx + screenSide * 4.4 * s,
        sy + 2.2 * s,
        sx + screenSide * 6.8 * s,
        sy + 5.6 * s,
        { lightColor: lightSilk, shadowColor: shadowSilk, width: silkW * 0.95, shadowShiftX: 0, shadowShiftY: 0.6 * s },
      );
    }

    // 4) 背脊與臀部絲滑長流毛絲
    const backDir = facing >= 0 ? -1 : 1;
    const sideVis = smoothstep(0.22, 0.68, Math.abs(facing));
    if (sideVis > 0.1) {
      drawSilkHairStroke(
        sctx,
        L.chest.x + backDir * 1.2 * s,
        L.chest.y - 4.4 * s,
        L.spine.x,
        L.spine.y - 5.2 * s,
        L.pelvis.x + backDir * 2.5 * s,
        L.pelvis.y - 2.6 * s,
        { lightColor: lightSilk, shadowColor: shadowSilk, width: silkW, shadowShiftX: 0, shadowShiftY: 0.75 * s },
      );
      drawSilkHairStroke(
        sctx,
        L.pelvis.x + backDir * 3.0 * s,
        L.pelvis.y - 0.8 * s,
        L.pelvis.x + backDir * 6.8 * s,
        L.pelvis.y + 2.2 * s,
        L.pelvis.x + backDir * 8.6 * s,
        L.pelvis.y + 6.4 * s,
        { lightColor: lightSilk, shadowColor: shadowSilk, width: silkW * 0.95, shadowShiftX: 0, shadowShiftY: 0.65 * s },
      );
    } else if (frontAmt < -0.3) {
      // 正背面：左右對稱垂順長背毛光澤
      for (const side of [-1, 1]) {
        drawSilkHairStroke(
          sctx,
          L.spine.x + side * 6.2 * s,
          L.spine.y - 3.0 * s,
          L.spine.x + side * 8.0 * s,
          L.spine.y + 1.8 * s,
          L.pelvis.x + side * 8.8 * s,
          L.pelvis.y + 6.4 * s,
          { lightColor: lightSilk, shadowColor: shadowSilk, width: silkW * 0.9, shadowShiftX: 0.45 * s, shadowShiftY: 0.55 * s },
        );
      }
    }

    // 5) 1.58× 羽毛大掃把尾絲滑流光
    if (L.tail?.length >= 5) {
      drawSilkHairStroke(
        sctx,
        L.tail[1].x,
        L.tail[1].y - 1.4 * s,
        L.tail[2].x - 0.8 * s,
        L.tail[2].y - 2.6 * s,
        L.tail[4].x,
        L.tail[4].y - 0.8 * s,
        { lightColor: lightSilk, shadowColor: shadowSilk, width: silkW * 1.15, shadowShiftX: 0.5 * s, shadowShiftY: 0.8 * s },
      );
      drawSilkHairStroke(
        sctx,
        L.tail[1].x + 1.0 * s,
        L.tail[1].y + 2.4 * s,
        L.tail[2].x + 1.4 * s,
        L.tail[2].y + 2.8 * s,
        L.tail[3].x + 0.8 * s,
        L.tail[3].y + 2.0 * s,
        { lightColor: `rgba(255, 253, 248, ${(0.22 * amt).toFixed(3)})`, shadowColor: shadowSilk, width: silkW * 0.9, shadowShiftX: 0.35 * s, shadowShiftY: 0.7 * s },
      );
    }

    // 6) 側面與 3/4 側面臉頰「3 字垂墜長毛線條」
    drawSideCheekThreeLine(sctx, { L, proj, coat, headFrame, s, amt, isLong: true });

    sctx.restore();
    return;
  }

  if (id === "knit") {
    const tile = getKnitTile();
    if (tile) {
      const pat = sctx.createPattern(tile, "repeat");
      if (pat) {
        sctx.save();
        sctx.globalAlpha = 0.96 * amt;
        sctx.translate(Math.round(L.spine.x * 0.5), Math.round(L.spine.y * 0.5));
        sctx.fillStyle = pat;
        sctx.fillRect(-L.spine.x * 0.5, -L.spine.y * 0.5, size, size);
        sctx.restore();
      }
    }
    sctx.restore();
    return;
  }

  if (id === "stardust") {
    const nebula = sctx.createLinearGradient(L.head.x - 20 * s, L.head.y - 22 * s, L.pelvis.x + 22 * s, L.pelvis.y + 20 * s);
    nebula.addColorStop(0, `rgba(186, 158, 255, ${(0.28 * amt).toFixed(3)})`);
    nebula.addColorStop(0.5, `rgba(130, 206, 255, ${(0.18 * amt).toFixed(3)})`);
    nebula.addColorStop(1, `rgba(255, 224, 140, ${(0.24 * amt).toFixed(3)})`);
    sctx.fillStyle = nebula;
    sctx.fillRect(0, 0, size, size);

    const anchors = [
      [L.head.x - 8 * s, L.head.y - 9 * s, 3.6, 0.3, "#FFF7B8"],
      [L.head.x + 9 * s, L.head.y - 7 * s, 2.7, 1.7, "#D6ECFF"],
      [L.chest.x + 4 * s, L.chest.y - 1 * s, 3.8, 2.4, "#FFFFFF"],
      [L.spine.x - 3 * s, L.spine.y - 4 * s, 3.0, 0.9, "#FFE57A"],
      [L.pelvis.x - 5 * s, L.pelvis.y - 1 * s, 3.6, 3.5, "#E8D6FF"],
      [L.tail[1].x, L.tail[1].y, 2.6, 1.2, "#C2E6FF"],
      [L.tail[3].x, L.tail[3].y, 3.4, 2.9, "#FFFFFF"],
      [L.pawFL.x, L.pawFL.y - 3 * s, 2.4, 5.2, "#FFE88A"],
    ];
    for (const [gx, gy, gr, ph, col] of anchors) {
      const pulse = 0.52 + 0.48 * Math.pow(0.5 + 0.5 * Math.sin(time * 2.8 + ph), 1.3);
      sctx.globalAlpha = Math.min(1, pulse * amt * 1.2);
      drawTinySparkle(sctx, gx, gy, gr * s, col);
    }
    for (let i = 0; i < 16; i += 1) {
      const ox = (hash2d(i, 3) - 0.5) * 46 * s;
      const oy = (hash2d(i, 7) - 0.5) * 44 * s;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 3.2 + i * 1.4));
      sctx.globalAlpha = tw * 0.85 * amt;
      sctx.fillStyle = i % 2 === 0 ? "#FFFCE0" : "#E5F4FF";
      sctx.beginPath();
      sctx.arc(L.spine.x + ox, L.spine.y - 6 * s + oy, (0.85 + hash2d(i, 19) * 0.7) * s, 0, Math.PI * 2);
      sctx.fill();
    }
    sctx.restore();
  }
}
