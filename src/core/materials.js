// 管什麼：5 種輕量離屏材質質感疊層（plush / velvet / stardust / knit / sticker），零執行期依賴。
// 誰呼叫：renderer.js、coats.js 與塗裝工作室材質選擇器。
// 關鍵數值：MATERIALS 定義各材質預設強度與動畫標記；tile 尺寸固定 64×64 / 32×32 並快取重用。

export const MATERIAL_IDS = ["plush", "velvet", "stardust", "knit", "sticker"];

export const MATERIALS = {
  plush: {
    id: "plush",
    name: "蓬鬆短毛絨",
    description: "細膩暖噪點與微短毛絨流向，柔和耐看",
    defaultStrength: 0.55,
    animated: false,
  },
  velvet: {
    id: "velvet",
    name: "絲絨柔光",
    description: "天鵝絨邊緣微霧反光與深層立體體積感",
    defaultStrength: 0.62,
    animated: false,
  },
  stardust: {
    id: "stardust",
    name: "星塵亮粉",
    description: "隨時間柔和呼吸閃爍的微星芒與銀河亮片",
    defaultStrength: 0.72,
    animated: true,
  },
  knit: {
    id: "knit",
    name: "毛線編織",
    description: "可愛手作 V 字針織交叉毛線紋理",
    defaultStrength: 0.58,
    animated: false,
  },
  sticker: {
    id: "sticker",
    name: "純平貼紙",
    description: "乾淨俐落的賽璐珞純白刀模原味",
    defaultStrength: 0.35,
    animated: false,
  },
};

export const MATERIAL_LIST = MATERIAL_IDS.map((id) => MATERIALS[id]);

export function isValidMaterial(id) {
  return typeof id === "string" && Object.prototype.hasOwnProperty.call(MATERIALS, id);
}

export function normalizeMaterial(id = "plush", strength = null) {
  const safeId = isValidMaterial(id) ? id : "plush";
  const def = MATERIALS[safeId].defaultStrength;
  const num = Number(strength);
  const safeStrength = Number.isFinite(num) ? Math.max(0, Math.min(1, Number(num.toFixed(2)))) : def;
  return { id: safeId, strength: safeStrength, meta: MATERIALS[safeId] };
}

// 可預測的微雜訊產生器，確保每次產生的毛絨 tile 細膩且無閃爍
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

function getPlushTile() {
  if (tileCache.has("plush")) return tileCache.get("plush");
  const tile = createTileCanvas(64, 64, (ctx, w, h) => {
    // 絲滑乾淨短絨毛流：以暖光細毛絲為主、極微淡柔影為輔，避免淺毛色發灰顯髒
    ctx.lineCap = "round";
    for (let i = 0; i < 140; i += 1) {
      const rx = hash2d(i, 11) * w;
      const ry = hash2d(i, 29) * h;
      const light = hash2d(i, 47) > 0.36;
      ctx.strokeStyle = light ? "rgba(255, 252, 246, 0.22)" : "rgba(38, 44, 62, 0.075)";
      ctx.lineWidth = light ? 1.15 : 0.9;
      const dx = (hash2d(i, 61) - 0.5) * 2.2;
      const dy = 2.8 + hash2d(i, 73) * 2.6;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + dx, ry + dy);
      ctx.stroke();
    }
  });
  tileCache.set("plush", tile);
  return tile;
}

function getKnitTile() {
  if (tileCache.has("knit")) return tileCache.get("knit");
  const tile = createTileCanvas(16, 12, (ctx, w, h) => {
    // 手作毛衣 V 字雙股針織羅紋（左股暖受光、右股微陰影、中槽立體感）
    const stepX = 8;
    const stepY = 6;
    ctx.lineCap = "round";
    for (let y = -stepY; y <= h + stepY; y += stepY) {
      for (let x = -stepX; x <= w + stepX; x += stepX) {
        // 針織縱向微暗縫
        ctx.strokeStyle = "rgba(20, 24, 40, 0.14)";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(x - stepX * 0.5, y - stepY * 0.5);
        ctx.lineTo(x - stepX * 0.5, y + stepY * 0.5);
        ctx.stroke();

        // 左股受光毛線弧
        ctx.strokeStyle = "rgba(255, 252, 245, 0.36)";
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.moveTo(x - 2.6, y - 2.4);
        ctx.quadraticCurveTo(x - 1.4, y + 0.5, x - 0.25, y + 2.4);
        ctx.stroke();

        // 右股陰影毛線弧
        ctx.strokeStyle = "rgba(18, 22, 38, 0.22)";
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(x + 2.6, y - 2.4);
        ctx.quadraticCurveTo(x + 1.4, y + 0.5, x + 0.25, y + 2.4);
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

// 必須在離屏剪影畫布 `sctx` 呼叫（函式內部會鎖定 `source-atop`，絕不溢出剪影外）
export function applyMaterialOverlay(sctx, { materialId = "plush", strength = null, L, proj, size = 320, time = 0 } = {}) {
  if (!sctx || !L || !proj) return;
  const { id, strength: amt } = normalizeMaterial(materialId, strength);
  if (amt <= 0.01) return;

  const s = proj.scale || 1;
  sctx.save();
  sctx.globalCompositeOperation = "source-atop";

  if (id === "sticker") {
    // 純平貼紙：乾淨俐落賽璐珞原味＋左上角一道精緻斜切亮面覆膜反光帶
    const band = sctx.createLinearGradient(L.head.x - 24 * s, L.head.y - 26 * s, L.pelvis.x + 22 * s, L.pelvis.y + 18 * s);
    band.addColorStop(0, "rgba(255, 255, 255, 0)");
    band.addColorStop(0.24, `rgba(255, 255, 255, ${(0.26 * amt).toFixed(3)})`);
    band.addColorStop(0.32, `rgba(255, 255, 255, ${(0.34 * amt).toFixed(3)})`);
    band.addColorStop(0.41, "rgba(255, 255, 255, 0)");
    band.addColorStop(1, "rgba(255, 255, 255, 0)");
    sctx.fillStyle = band;
    sctx.fillRect(0, 0, size, size);
    sctx.restore();
    return;
  }

  if (id === "plush") {
    const tile = getPlushTile();
    if (tile) {
      const pat = sctx.createPattern(tile, "repeat");
      if (pat) {
        sctx.save();
        sctx.globalAlpha = 0.92 * amt;
        sctx.translate(L.spine.x * 0.4, L.spine.y * 0.4);
        sctx.fillStyle = pat;
        sctx.fillRect(-L.spine.x * 0.4, -L.spine.y * 0.4, size, size);
        sctx.restore();
      }
    }
    // 柔暖毛絨外緣蓬鬆反光
    const softGlow = sctx.createRadialGradient(L.head.x - 4 * s, L.head.y - 10 * s, 4 * s, L.spine.x, L.spine.y, 54 * s);
    softGlow.addColorStop(0, `rgba(255, 250, 240, ${(0.18 * amt).toFixed(3)})`);
    softGlow.addColorStop(1, "rgba(255, 250, 240, 0)");
    sctx.fillStyle = softGlow;
    sctx.fillRect(0, 0, size, size);
    sctx.restore();
    return;
  }

  if (id === "velvet") {
    // 絲絨柔光：深邃絲絨核心＋高辨識度斜向銀紫絲緞漫射光帶＋柔和頭頂 Fresnel 霧光
    const depthCore = sctx.createRadialGradient(L.chest.x + 2 * s, L.chest.y + 4 * s, 4 * s, L.spine.x, L.spine.y, 38 * s);
    depthCore.addColorStop(0, `rgba(18, 16, 42, ${(0.34 * amt).toFixed(3)})`);
    depthCore.addColorStop(0.62, `rgba(28, 22, 54, ${(0.14 * amt).toFixed(3)})`);
    depthCore.addColorStop(1, "rgba(255, 250, 255, 0)");
    sctx.fillStyle = depthCore;
    sctx.fillRect(0, 0, size, size);

    // 絲緞斜向光澤帶（一眼與純平貼紙拉開高級質感差距）
    const satin = sctx.createLinearGradient(L.head.x - 26 * s, L.head.y - 24 * s, L.pelvis.x + 28 * s, L.pelvis.y + 24 * s);
    satin.addColorStop(0, `rgba(248, 240, 255, ${(0.52 * amt).toFixed(3)})`);
    satin.addColorStop(0.28, `rgba(235, 228, 255, ${(0.14 * amt).toFixed(3)})`);
    satin.addColorStop(0.55, `rgba(18, 16, 38, ${(0.22 * amt).toFixed(3)})`);
    satin.addColorStop(0.84, `rgba(244, 236, 255, ${(0.32 * amt).toFixed(3)})`);
    satin.addColorStop(1, `rgba(255, 248, 255, ${(0.44 * amt).toFixed(3)})`);
    sctx.fillStyle = satin;
    sctx.fillRect(0, 0, size, size);

    // 頭頂與雙耳柔霧天鵝絨包邊光
    const headRim = sctx.createRadialGradient(L.head.x, L.head.y + 4 * s, 9 * s, L.head.x, L.head.y - 2 * s, 25 * s);
    headRim.addColorStop(0, "rgba(255, 255, 255, 0)");
    headRim.addColorStop(0.65, `rgba(255, 245, 255, ${(0.2 * amt).toFixed(3)})`);
    headRim.addColorStop(1, `rgba(255, 250, 255, ${(0.45 * amt).toFixed(3)})`);
    sctx.fillStyle = headRim;
    sctx.fillRect(0, 0, size, size);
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
    // 銀河星塵亮粉：淡幻彩星雲暈染＋清透不發髒的四芒星與微鑽亮片
    const nebula = sctx.createLinearGradient(L.head.x - 20 * s, L.head.y - 22 * s, L.pelvis.x + 22 * s, L.pelvis.y + 20 * s);
    nebula.addColorStop(0, `rgba(196, 176, 255, ${(0.2 * amt).toFixed(3)})`);
    nebula.addColorStop(0.5, `rgba(148, 212, 255, ${(0.12 * amt).toFixed(3)})`);
    nebula.addColorStop(1, `rgba(255, 232, 162, ${(0.18 * amt).toFixed(3)})`);
    sctx.fillStyle = nebula;
    sctx.fillRect(0, 0, size, size);

    const anchors = [
      [L.head.x - 8 * s, L.head.y - 9 * s, 3.2, 0.3, "#FFF7B8"],
      [L.head.x + 9 * s, L.head.y - 6 * s, 2.3, 1.7, "#D6ECFF"],
      [L.chest.x + 4 * s, L.chest.y - 1 * s, 3.4, 2.4, "#FFFFFF"],
      [L.spine.x - 3 * s, L.spine.y - 4 * s, 2.6, 0.9, "#FFE57A"],
      [L.pelvis.x - 5 * s, L.pelvis.y - 1 * s, 3.3, 3.5, "#E0D1FF"],
      [L.tail[1].x, L.tail[1].y, 2.3, 1.2, "#C2E6FF"],
      [L.tail[3].x, L.tail[3].y, 3.0, 2.9, "#FFFFFF"],
      [L.pawFL.x, L.pawFL.y - 3 * s, 2.1, 5.2, "#FFE88A"],
    ];
    for (const [gx, gy, gr, ph, col] of anchors) {
      const pulse = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(time * 2.8 + ph), 1.4);
      sctx.globalAlpha = Math.min(1, pulse * amt * 1.15);
      drawTinySparkle(sctx, gx, gy, gr * s, col);
    }
    for (let i = 0; i < 12; i += 1) {
      const ox = (hash2d(i, 3) - 0.5) * 44 * s;
      const oy = (hash2d(i, 7) - 0.5) * 42 * s;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 3.2 + i * 1.4));
      sctx.globalAlpha = tw * 0.78 * amt;
      sctx.fillStyle = i % 2 === 0 ? "#FFFCE0" : "#E5F4FF";
      sctx.beginPath();
      sctx.arc(L.spine.x + ox, L.spine.y - 6 * s + oy, (0.75 + hash2d(i, 19) * 0.65) * s, 0, Math.PI * 2);
      sctx.fill();
    }
    sctx.restore();
  }
}
