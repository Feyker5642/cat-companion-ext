// 管什麼：5 種高辨識度毛長與質感系統（柔順短毛／毛茸茸／蓬鬆長毛／星塵亮粉／手作毛線），包含柔和圓潤外輪廓毛簇剪影與內部絲滑紋理疊層。
// 誰呼叫：renderer.js、coats.js、塗裝工作室與 tests/core.test.mjs。
// 關鍵數值：MATERIAL_IDS 為 5 款主材質，normalizeMaterial 向後相容舊值 plush/sticker→short_fur、velvet→fluffy。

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
    description: "臉頰、頭頂、背脊與尾巴長出澎澎圓弧絨毛簇，像玩偶般軟綿",
    defaultStrength: 0.72,
    animated: false,
  },
  long_fur: {
    id: "long_fur",
    name: "蓬鬆長毛",
    shortName: "長毛",
    description: "布偶／波斯感大澎圍脖胸毛、耳尖聰明毛、柔長頰毛與 1.55× 羽毛大澎尾",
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
    description: "立體 V 字雙股針織毛衣羅紋與微柔毛線絨邊",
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

// 依毛長材質回傳尾巴寬度倍率（蓬鬆長毛 1.58× 羽毛大澎尾、毛茸茸 1.24× 雲朵尾）
export function getTailFurScale(materialId = DEFAULT_MATERIAL_ID, strength = null) {
  const { id, strength: amt } = normalizeMaterial(materialId, strength);
  const factor = 0.45 + 0.55 * amt;
  if (id === "long_fur") return 1 + 0.58 * factor;
  if (id === "fluffy") return 1 + 0.24 * factor;
  return 1;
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
    for (let i = 0; i < 80; i += 1) {
      const rx = hash2d(i, 11) * w;
      const ry = hash2d(i, 29) * h;
      const light = hash2d(i, 47) > 0.32;
      ctx.strokeStyle = light ? "rgba(255, 252, 246, 0.14)" : "rgba(38, 44, 62, 0.04)";
      ctx.lineWidth = 1.0;
      const dx = (hash2d(i, 61) - 0.5) * 1.6;
      const dy = 2.4 + hash2d(i, 73) * 2.0;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + dx, ry + dy);
      ctx.stroke();
    }
  });
  tileCache.set("short_fur", tile);
  return tile;
}

// 潔淨柔滑絨毛紋理（純柔暖微細毛絲，絕不發灰顯髒或像粉筆斑駁）
function getFluffyTile() {
  if (tileCache.has("fluffy")) return tileCache.get("fluffy");
  const tile = createTileCanvas(48, 48, (ctx, w, h) => {
    ctx.lineCap = "round";
    for (let i = 0; i < 52; i += 1) {
      const rx = hash2d(i, 7) * w;
      const ry = hash2d(i, 19) * h;
      const light = hash2d(i, 37) > 0.28;
      const r = 2.4 + hash2d(i, 53) * 2.0;
      const start = 0.28 * Math.PI + (hash2d(i, 71) - 0.5) * 0.4;
      ctx.strokeStyle = light ? "rgba(255, 253, 248, 0.26)" : "rgba(42, 48, 68, 0.055)";
      ctx.lineWidth = light ? 1.2 : 0.9;
      ctx.beginPath();
      ctx.arc(rx, ry, r, start, start + Math.PI * 0.65);
      ctx.stroke();
    }
  });
  tileCache.set("fluffy", tile);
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

// 柔潤圓尖毛瓣（像奶油花瓣般飽滿軟萌，絕不尖刺像刺蝟！）
function drawSoftLock(ctx, x, y, angle, length, width, color, tipRound = 0.26) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  const hw = width * 0.5;
  const tr = width * tipRound;
  ctx.beginPath();
  ctx.moveTo(0, -hw);
  ctx.quadraticCurveTo(length * 0.62, -hw * 0.92, length - tr * 0.4, -tr);
  ctx.quadraticCurveTo(length + tr * 0.55, 0, length - tr * 0.4, tr);
  ctx.quadraticCurveTo(length * 0.62, hw * 0.92, 0, hw);
  ctx.quadraticCurveTo(-hw * 0.45, 0, 0, -hw);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCloudBump(ctx, x, y, rx, ry, rot, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 外輪廓毛簇剪影附加器：在 Pass 1 融進剪影，讓純白刀模貼紙外框也長出柔萌澎雲與布偶長毛圍脖！
export function drawFurSilhouetteAttachments(
  ctx,
  { materialId = DEFAULT_MATERIAL_ID, strength = null, L, proj, coat, earStyle = "classic", headFrame, zone = "all" } = {},
) {
  if (!ctx || !L || !proj || !coat) return;
  const { id, strength: amt } = normalizeMaterial(materialId, strength);
  if (id !== "fluffy" && id !== "long_fur" && id !== "knit") return;
  if (amt <= 0.05) return;

  const s = proj.scale || 1;
  const k = 0.54 + 0.46 * amt;
  const color = coat.fur;
  const yaw = proj.yaw || 0;
  const facing = Math.cos(yaw);
  const frontAmt = Math.sin(yaw);
  const doTail = zone === "all" || zone === "tail";
  const doBody = zone === "all" || zone === "body";
  const doHead = zone === "all" || zone === "head";

  if (id === "knit") {
    if (doBody) {
      for (let i = 0; i < 6; i += 1) {
        const t = i / 5;
        const bx = L.pelvis.x + (L.chest.x - L.pelvis.x) * t;
        const by = L.pelvis.y + (L.chest.y - L.pelvis.y) * t - (10.5 + (i % 2) * 1.1) * s;
        drawCloudBump(ctx, bx, by, 3.1 * s * k, 2.4 * s * k, 0, color);
      }
    }
    return;
  }

  if (id === "fluffy") {
    // 1) 尾巴澎澎小雲朵簇
    if (doTail && L.tail?.length >= 5) {
      for (let i = 1; i < L.tail.length; i += 1) {
        const prev = L.tail[i - 1];
        const cur = L.tail[i];
        const ang = Math.atan2(cur.y - prev.y, cur.x - prev.x);
        const nx = -Math.sin(ang);
        const ny = Math.cos(ang);
        const puffR = (5.6 - i * 0.42) * s * k;
        drawCloudBump(ctx, cur.x + nx * puffR * 0.58, cur.y + ny * puffR * 0.58, puffR * 0.94, puffR * 0.84, ang, color);
        drawCloudBump(ctx, cur.x - nx * puffR * 0.52, cur.y - ny * puffR * 0.52, puffR * 0.88, puffR * 0.78, ang, color);
      }
      const tip = L.tail[L.tail.length - 1];
      drawCloudBump(ctx, tip.x, tip.y, 5.8 * s * k, 5.8 * s * k, 0, color);
    }

    // 2) 身體背部、屁股與胸口澎澎雲朵弧（像 Jellycat 軟絨布偶！）
    if (doBody) {
      const spineAnchors = [
        { x: L.pelvis.x - 4.2 * s * Math.sign(facing || 1), y: L.pelvis.y - 6.2 * s, r: 6.6 },
        { x: L.pelvis.x, y: L.pelvis.y - 10.6 * s, r: 6.3 },
        { x: (L.pelvis.x + L.spine.x) * 0.5, y: (L.pelvis.y + L.spine.y) * 0.5 - 11.2 * s, r: 6.1 },
        { x: L.spine.x, y: L.spine.y - 11.4 * s, r: 6.2 },
        { x: (L.spine.x + L.chest.x) * 0.5, y: (L.spine.y + L.chest.y) * 0.5 - 10.8 * s, r: 5.9 },
        { x: L.chest.x + facing * 8.6 * s, y: L.chest.y + 1.8 * s, r: 6.8 },
        { x: L.chest.x + facing * 6.8 * s, y: L.chest.y + 7.4 * s, r: 6.4 },
        { x: L.pelvis.x - facing * 9.8 * s, y: L.pelvis.y + 2.8 * s, r: 6.6 },
      ];
      for (const a of spineAnchors) {
        drawCloudBump(ctx, a.x, a.y, a.r * s * k, a.r * 0.9 * s * k, 0, color);
      }
    }

    // 3) 臉頰兩側圓弧澎絨頰毛 ＋ 頭頂圓潤小捲毛
    if (doHead && headFrame) {
      ctx.save();
      ctx.translate(L.head.x, L.head.y);
      ctx.rotate(headFrame.rollAngle);
      for (const dir of [-1, 1]) {
        drawCloudBump(ctx, dir * 18.4 * s, 2.8 * s, 5.8 * s * k, 4.9 * s * k, dir * 0.22, color);
        drawCloudBump(ctx, dir * 16.8 * s, 8.0 * s, 5.5 * s * k, 4.6 * s * k, dir * 0.36, color);
        drawSoftLock(ctx, dir * 15.8 * s, 5.4 * s, dir > 0 ? 0.2 : Math.PI - 0.2, 7.2 * s * k, 6.2 * s * k, color, 0.34);
      }
      drawCloudBump(ctx, -3.6 * s, -15.0 * s, 4.5 * s * k, 3.8 * s * k, -0.22, color);
      drawCloudBump(ctx, 1.8 * s, -15.8 * s, 5.0 * s * k, 4.3 * s * k, 0.14, color);
      drawCloudBump(ctx, 5.6 * s, -14.6 * s, 3.8 * s * k, 3.3 * s * k, 0.3, color);
      ctx.restore();
    }
    return;
  }

  if (id === "long_fur") {
    // 1) 1.58× 柔順羽毛掃把大澎尾（以流線厚雲瓣順尾軸微弧展開，華麗柔軟零尖刺感！）
    if (doTail && L.tail?.length >= 5) {
      for (let i = 1; i < L.tail.length; i += 1) {
        const prev = L.tail[i - 1];
        const cur = L.tail[i];
        const ang = Math.atan2(cur.y - prev.y, cur.x - prev.x);
        const nx = -Math.sin(ang);
        const ny = Math.cos(ang);
        const ratio = i / (L.tail.length - 1);
        const puffRx = (9.8 + ratio * 2.2) * s * k;
        const puffRy = (7.2 + ratio * 1.4) * s * k;
        // 順著尾巴曲線疊出厚實柔順羽毛雲瓣
        drawCloudBump(ctx, cur.x, cur.y, puffRx, puffRy, ang, color);
        drawSoftLock(
          ctx,
          cur.x + nx * 2.4 * s,
          cur.y + ny * 2.4 * s,
          ang + 0.26,
          (9.4 + ratio * 2.6) * s * k,
          (9.2 - ratio * 1.0) * s * k,
          color,
          0.32,
        );
        drawSoftLock(
          ctx,
          cur.x - nx * 2.2 * s,
          cur.y - ny * 2.2 * s,
          ang - 0.24,
          (8.8 + ratio * 2.2) * s * k,
          (8.6 - ratio * 1.0) * s * k,
          color,
          0.32,
        );
      }
      const prevTip = L.tail[L.tail.length - 2];
      const tip = L.tail[L.tail.length - 1];
      const tipAng = Math.atan2(tip.y - prevTip.y, tip.x - prevTip.x);
      drawCloudBump(ctx, tip.x, tip.y, 9.6 * s * k, 8.2 * s * k, tipAng, color);
      drawSoftLock(ctx, tip.x, tip.y, tipAng - 0.12, 10.6 * s * k, 9.8 * s * k, color, 0.34);
    }

    // 2) 布偶／波斯感大澎圍脖胸毛（飽滿圓潤雲朵花瓣領，溫柔包覆胸口不刺爪！）＋ 柔長背裙毛
    if (doBody) {
      const ruffX = L.chest.x + facing * 6.8 * s;
      const ruffY = L.chest.y + 1.2 * s;
      // 豐厚軟澎圍脖圓雲底座
      drawCloudBump(ctx, ruffX, ruffY + 2.2 * s, 15.2 * s * k, 11.4 * s * k, 0, color);
      // 5 瓣圓尖柔垂圍脖毛瓣（飽滿優雅、圓潤如雲，不變尖銳鋸齒）
      const fanCenter = Math.PI * 0.5 - facing * 0.34;
      const petals = [
        { sp: -0.78, len: 10.8, w: 9.2 },
        { sp: -0.38, len: 12.2, w: 10.0 },
        { sp: 0, len: 12.8, w: 10.8 },
        { sp: 0.38, len: 12.2, w: 10.0 },
        { sp: 0.78, len: 10.8, w: 9.2 },
      ];
      for (const pt of petals) {
        const ox = Math.cos(fanCenter + pt.sp) * 5.2 * s;
        const oy = Math.sin(fanCenter + pt.sp) * 3.4 * s;
        drawSoftLock(ctx, ruffX + ox, ruffY + oy, fanCenter + pt.sp * 0.72, pt.len * s * k, pt.w * s * k, color, 0.34);
      }

      // 背部與臀部柔順長垂裙毛（飽滿柔圓雲瓣，側面看線條超奢華柔美）
      const backDir = facing >= 0 ? -1 : 1;
      drawCloudBump(ctx, L.spine.x, L.spine.y - 8.6 * s, 11.5 * s * k, 6.2 * s * k, 0, color);
      drawCloudBump(ctx, L.pelvis.x + backDir * 6.5 * s, L.pelvis.y - 1.5 * s, 10.2 * s * k, 8.8 * s * k, backDir * 0.25, color);
      drawSoftLock(ctx, L.pelvis.x + backDir * 5.8 * s, L.pelvis.y + 3.2 * s, Math.PI * 0.5 + backDir * 0.42, 9.8 * s * k, 9.2 * s * k, color, 0.36);
      if (frontAmt < -0.2) {
        drawCloudBump(ctx, L.chest.x - 10 * s, L.chest.y + 2 * s, 9.5 * s * k, 7.6 * s * k, -0.3, color);
        drawCloudBump(ctx, L.chest.x + 10 * s, L.chest.y + 2 * s, 9.5 * s * k, 7.6 * s * k, 0.3, color);
      }
    }

    // 3) 精巧耳尖聰明毛（Ear Tufts）＋ 兩側飽滿垂順長頰毛 ＋ 柔雅頭頂蓬鬆毛峰
    if (doHead && headFrame) {
      const earLenScale = earStyle === "plump" ? 0.84 : earStyle === "tall" ? 1.18 : 1;
      for (const earPt of [L.earL, L.earR]) {
        const dx = earPt.x - L.head.x;
        const dy = earPt.y - L.head.y;
        const rawLen = Math.hypot(dx, dy) || 1;
        const ux = dx / rawLen;
        const uy = dy / rawLen;
        const tipX = L.head.x + ux * (rawLen * earLenScale - 1.4 * s);
        const tipY = L.head.y + uy * (rawLen * earLenScale - 1.4 * s);
        const earAng = Math.atan2(uy, ux);
        drawSoftLock(ctx, tipX, tipY, earAng, 5.8 * s * k, 4.2 * s * k, color, 0.28);
      }

      ctx.save();
      ctx.translate(L.head.x, L.head.y);
      ctx.rotate(headFrame.rollAngle);
      for (const dir of [-1, 1]) {
        const baseAng = dir > 0 ? 0.3 : Math.PI - 0.3;
        drawCloudBump(ctx, dir * 18.2 * s, 4.8 * s, 7.4 * s * k, 6.2 * s * k, dir * 0.25, color);
        drawSoftLock(ctx, dir * 14.4 * s, 4.6 * s, baseAng + dir * 0.14, 11.4 * s * k, 8.2 * s * k, color, 0.34);
        drawSoftLock(ctx, dir * 12.2 * s, 9.2 * s, baseAng + dir * 0.45, 9.8 * s * k, 7.6 * s * k, color, 0.36);
      }
      // 柔和頭頂蓬鬆小瀏海雲
      drawCloudBump(ctx, -2.5 * s, -14.8 * s, 5.2 * s * k, 4.4 * s * k, -0.2, color);
      drawCloudBump(ctx, 2.8 * s, -15.2 * s, 5.8 * s * k, 4.8 * s * k, 0.18, color);
      ctx.restore();
    }
  }
}

// 內部質感紋理疊層：在離屏剪影 `sctx` 內以 `source-atop` 繪製，絕不溢出剪影外
export function applyMaterialOverlay(sctx, { materialId = DEFAULT_MATERIAL_ID, strength = null, L, proj, coat = null, size = 320, time = 0 } = {}) {
  if (!sctx || !L || !proj) return;
  const { id, strength: amt } = normalizeMaterial(materialId, strength);
  if (amt <= 0.01) return;

  const s = proj.scale || 1;
  sctx.save();
  sctx.globalCompositeOperation = "source-atop";

  if (id === "short_fur") {
    const tile = getShortFurTile();
    if (tile) {
      const pat = sctx.createPattern(tile, "repeat");
      if (pat) {
        sctx.save();
        sctx.globalAlpha = 0.55 * amt;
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
    // 毛茸茸：超潔淨柔順天鵝絨微光＋輕盈毛絨小弧（大幅減淡舊噪點，不顯髒不斑駁）
    const tile = getFluffyTile();
    if (tile) {
      const pat = sctx.createPattern(tile, "repeat");
      if (pat) {
        sctx.save();
        sctx.globalAlpha = 0.48 * amt;
        sctx.translate(L.spine.x * 0.35, L.spine.y * 0.35);
        sctx.fillStyle = pat;
        sctx.fillRect(-L.spine.x * 0.35, -L.spine.y * 0.35, size, size);
        sctx.restore();
      }
    }
    // 臉頰、胸口與雲朵尾的高級軟絨反光小弧
    sctx.lineCap = "round";
    sctx.strokeStyle = `rgba(255, 253, 248, ${(0.42 * amt).toFixed(3)})`;
    sctx.lineWidth = 1.55 * s;
    const fluffMarks = [
      [L.head.x - 14 * s, L.head.y + 4 * s, 4.4 * s, 0.25, 1.45],
      [L.head.x + 14 * s, L.head.y + 4 * s, 4.4 * s, 1.65, 2.85],
      [L.chest.x + 2 * s, L.chest.y + 4 * s, 5.4 * s, 0.35, 1.75],
      [L.spine.x - 2 * s, L.spine.y - 5 * s, 5.2 * s, -2.4, -0.85],
      [L.tail[2].x, L.tail[2].y, 4.4 * s, -2.1, -0.55],
    ];
    for (const [fx, fy, fr, a0, a1] of fluffMarks) {
      sctx.beginPath();
      sctx.arc(fx, fy, fr, a0, a1);
      sctx.stroke();
    }

    const warmHalo = sctx.createRadialGradient(L.head.x, L.head.y - 8 * s, 5 * s, L.spine.x, L.spine.y, 58 * s);
    warmHalo.addColorStop(0, `rgba(255, 252, 245, ${(0.24 * amt).toFixed(3)})`);
    warmHalo.addColorStop(1, "rgba(255, 252, 245, 0)");
    sctx.fillStyle = warmHalo;
    sctx.fillRect(0, 0, size, size);
    sctx.restore();
    return;
  }

  if (id === "long_fur") {
    // 蓬鬆長毛：溫潤奶亮大圍脖漸層＋優雅順垂絲緞髮絲光澤（潔淨高質感布偶貓感）
    const facing = Math.cos(proj.yaw || 0);
    const ruffX = L.chest.x + facing * 6.8 * s;
    const ruffY = L.chest.y + 3.2 * s;

    const ruffGlow = sctx.createRadialGradient(ruffX, ruffY, 2 * s, ruffX, ruffY + 3 * s, 19 * s);
    ruffGlow.addColorStop(0, `rgba(255, 252, 246, ${(0.42 * amt).toFixed(3)})`);
    ruffGlow.addColorStop(0.58, `rgba(255, 250, 242, ${(0.2 * amt).toFixed(3)})`);
    ruffGlow.addColorStop(1, "rgba(255, 250, 242, 0)");
    sctx.fillStyle = ruffGlow;
    sctx.beginPath();
    sctx.arc(ruffX, ruffY + 2 * s, 19 * s, 0, Math.PI * 2);
    sctx.fill();

    // 柔和順垂圍脖毛絲光弧
    sctx.lineCap = "round";
    for (let i = -2; i <= 2; i += 1) {
      const sx = ruffX + i * 4.5 * s;
      const sy = ruffY - 2.0 * s;
      const ex = ruffX + i * 5.2 * s + facing * 1.8 * s;
      const ey = ruffY + (10.2 - Math.abs(i) * 1.4) * s;

      sctx.strokeStyle = `rgba(34, 40, 58, ${(0.085 * amt).toFixed(3)})`;
      sctx.lineWidth = 1.3 * s;
      sctx.beginPath();
      sctx.moveTo(sx + 0.9 * s, sy);
      sctx.quadraticCurveTo((sx + ex) * 0.5 + 1.4 * s, (sy + ey) * 0.5, ex + 0.6 * s, ey);
      sctx.stroke();

      sctx.strokeStyle = `rgba(255, 253, 248, ${(0.44 * amt).toFixed(3)})`;
      sctx.lineWidth = 1.35 * s;
      sctx.beginPath();
      sctx.moveTo(sx, sy);
      sctx.quadraticCurveTo((sx + ex) * 0.5 + 0.7 * s, (sy + ey) * 0.5, ex, ey);
      sctx.stroke();
    }

    // 羽毛大澎尾絲滑弧光
    if (L.tail?.length >= 5) {
      sctx.strokeStyle = `rgba(255, 253, 248, ${(0.44 * amt).toFixed(3)})`;
      sctx.lineWidth = 1.65 * s;
      sctx.beginPath();
      sctx.moveTo(L.tail[1].x, L.tail[1].y - 1.5 * s);
      sctx.quadraticCurveTo(L.tail[2].x, L.tail[2].y - 3 * s, L.tail[4].x, L.tail[4].y - 1 * s);
      sctx.stroke();

      sctx.strokeStyle = `rgba(34, 40, 58, ${(0.09 * amt).toFixed(3)})`;
      sctx.lineWidth = 1.2 * s;
      sctx.beginPath();
      sctx.moveTo(L.tail[1].x, L.tail[1].y + 3.5 * s);
      sctx.quadraticCurveTo(L.tail[2].x, L.tail[2].y + 4.0 * s, L.tail[3].x, L.tail[3].y + 2.5 * s);
      sctx.stroke();
    }

    // 臉頰柔長鬢毛絲光
    for (const dir of [-1, 1]) {
      sctx.strokeStyle = `rgba(255, 253, 248, ${(0.36 * amt).toFixed(3)})`;
      sctx.lineWidth = 1.3 * s;
      sctx.beginPath();
      sctx.moveTo(L.head.x + dir * 13.5 * s, L.head.y + 3 * s);
      sctx.quadraticCurveTo(L.head.x + dir * 19.5 * s, L.head.y + 6 * s, L.head.x + dir * 21 * s, L.head.y + 10.5 * s);
      sctx.stroke();
    }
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
