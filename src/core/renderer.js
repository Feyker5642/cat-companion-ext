// 管什麼：18 骨純白刀模貼紙 Canvas 2D 著色器，整合 8 款真實斑紋、四視圖智能接縫混合塗色、5 種材質疊層、配件與紙箱／蝴蝶／毛線球。
// 誰呼叫：companionRuntime.js、塗裝工作室 360° 預覽與展示頁。
// 關鍵數值：離屏畫布預設 320×320；白貼紙邊寬 3.4–4.1*s；支援 accessories（none/bow/glasses/halo/scarf）。

import { CLIP_MAP } from "./clips.js";
import { COATS, drawCoatMarkings, resolveCoat } from "./coats.js";
import { applyMaterialOverlay } from "./materials.js";
import { computeViewBlendWeights } from "./paintSystem.js";
import { projectPose } from "./rig.js";

export { COATS };

let silCanvas = null;
let silCtx = null;
let maskCanvas = null;
let maskCtx = null;
let stickerCanvas = null;
let stickerCtx = null;
let blendCanvas = null;
let blendCtx = null;
let bodyCanvas = null;
let bodyCtx = null;
let headCanvas = null;
let headCtx = null;
let tailCanvas = null;
let tailCtx = null;

function ensureOffscreen(size = 320) {
  if (typeof document === "undefined") return null;
  if (!silCanvas || silCanvas.width !== size) {
    const mk = () => {
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      return [c, c.getContext("2d")];
    };
    [silCanvas, silCtx] = mk();
    [maskCanvas, maskCtx] = mk();
    [stickerCanvas, stickerCtx] = mk();
    [blendCanvas, blendCtx] = mk();
    [bodyCanvas, bodyCtx] = mk();
    [headCanvas, headCtx] = mk();
    [tailCanvas, tailCtx] = mk();
  }
  return {
    silCanvas,
    silCtx,
    maskCanvas,
    maskCtx,
    stickerCanvas,
    stickerCtx,
    blendCanvas,
    blendCtx,
    bodyCanvas,
    bodyCtx,
    headCanvas,
    headCtx,
    tailCanvas,
    tailCtx,
    size,
  };
}

function capsule(ctx, a, b, rA, rB, color) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  ctx.fillStyle = color;
  if (d < 0.5) {
    ctx.beginPath();
    ctx.arc(a.x, a.y, Math.max(rA, rB), 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const ang = Math.atan2(dy, dx);
  const nx = -Math.sin(ang);
  const ny = Math.cos(ang);
  ctx.beginPath();
  ctx.moveTo(a.x + nx * rA, a.y + ny * rA);
  ctx.lineTo(b.x + nx * rB, b.y + ny * rB);
  ctx.arc(b.x, b.y, rB, ang + Math.PI * 0.5, ang - Math.PI * 0.5, true);
  ctx.lineTo(a.x - nx * rA, a.y - ny * rA);
  ctx.arc(a.x, a.y, rA, ang - Math.PI * 0.5, ang + Math.PI * 0.5, true);
  ctx.closePath();
  ctx.fill();
}

function drawPlushCatEar(ctx, head, earTip, scale, color, earStyle = "classic", innerColor = null) {
  const dx = earTip.x - head.x;
  const dy = earTip.y - head.y;
  const rawLen = Math.hypot(dx, dy) || 1;
  const lenScale = earStyle === "plump" ? 0.84 : earStyle === "tall" ? 1.18 : 1;
  const len = rawLen * lenScale;
  const ux = dx / rawLen;
  const uy = dy / rawLen;
  const px = -uy;
  const py = ux;
  const tipX = head.x + ux * len;
  const tipY = head.y + uy * len;
  const baseDist = 5.5 * scale;
  const halfW = (earStyle === "plump" ? 11.8 : earStyle === "tall" ? 9.6 : 10.8) * scale;
  const tipR = (earStyle === "plump" ? 4.4 : earStyle === "tall" ? 1.8 : 2.5) * scale;
  const bx = head.x + ux * baseDist;
  const by = head.y + uy * baseDist;

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(bx + px * halfW, by + py * halfW);
  ctx.quadraticCurveTo(
    bx + ux * len * 0.58 + px * (earStyle === "plump" ? 7.6 : 6.0) * scale,
    by + uy * len * 0.58 + py * (earStyle === "plump" ? 7.6 : 6.0) * scale,
    tipX + px * tipR,
    tipY + py * tipR,
  );
  ctx.quadraticCurveTo(tipX + ux * 1.9 * scale, tipY + uy * 1.9 * scale, tipX - px * tipR, tipY - py * tipR);
  ctx.quadraticCurveTo(
    bx + ux * len * 0.58 - px * (earStyle === "plump" ? 7.6 : 6.0) * scale,
    by + uy * len * 0.58 - py * (earStyle === "plump" ? 7.6 : 6.0) * scale,
    bx - px * halfW,
    by - py * halfW,
  );
  ctx.closePath();
  ctx.fill();

  if (innerColor) {
    const iStart = baseDist + len * 0.2;
    const iTip = baseDist + len * 0.68;
    const iW = halfW * 0.44;
    ctx.fillStyle = innerColor;
    ctx.beginPath();
    ctx.moveTo(head.x + ux * iStart + px * iW, head.y + uy * iStart + py * iW);
    ctx.quadraticCurveTo(head.x + ux * iTip, head.y + uy * iTip, head.x + ux * iStart - px * iW, head.y + uy * iStart - py * iW);
    ctx.closePath();
    ctx.fill();
  }
}

function drawTailRibbon(ctx, pts, scale, puff, color) {
  const baseR = (5.0 + puff * 3.8) * scale;
  const tipR = (2.5 + puff * 2.6) * scale;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const t0 = i / (pts.length - 1);
    const t1 = (i + 1) / (pts.length - 1);
    capsule(ctx, pts[i], pts[i + 1], baseR * (1 - t0) + tipR * t0, baseR * (1 - t1) + tipR * t1, color);
  }
}

function drawFourPointStar(ctx, x, y, r, color) {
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

function drawHaloArc(ctx, hx, hy, rollAngle, s, time, coat, isFront) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(rollAngle - 0.12 + Math.sin(time * 2.1) * 0.045);
  ctx.strokeStyle = isFront ? coat.halo : coat.haloBack;
  ctx.lineWidth = (isFront ? 1.8 : 1.45) * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (isFront) {
    ctx.ellipse(0, 0, 14 * s, 3.3 * s, 0, 0.08 * Math.PI, 0.92 * Math.PI);
  } else {
    ctx.ellipse(0, 0, 14 * s, 3.3 * s, 0, 1.05 * Math.PI, 1.95 * Math.PI);
  }
  ctx.stroke();

  const satAngle = time * 2.2;
  const sinA = Math.sin(satAngle);
  if ((isFront && sinA >= 0) || (!isFront && sinA < 0)) {
    drawFourPointStar(ctx, Math.cos(satAngle) * 14 * s, sinA * 3.3 * s, 3.8 * s, coat.haloStar);
  }
  ctx.restore();
}

function computeHeadFrame(proj) {
  const earMidX = (proj.earL.x + proj.earR.x) * 0.5;
  const earMidY = (proj.earL.y + proj.earR.y) * 0.5;
  const dx = earMidX - proj.head.x;
  const dy = earMidY - proj.head.y;
  const len = Math.hypot(dx, dy) || 1;
  const upX = dx / len;
  const upY = dy / len;
  const rollAngle = Math.atan2(upX, -upY);
  return { upX, upY, earDist: len, rollAngle };
}

function carveSideMouth(sctx, headPt, rollAngle, facingDir, openAmt, s) {
  const op = Math.max(0.15, Math.min(1, openAmt));
  sctx.save();
  sctx.translate(headPt.x, headPt.y);
  sctx.rotate(rollAngle);
  sctx.scale(facingDir, 1);
  sctx.globalCompositeOperation = "destination-out";

  const ux = 19.6 * s;
  const uy = (6.8 - op * 0.4) * s;
  const cornerInX = 12.2 * s;
  const cornerMidY = (8.6 + op * 0.6) * s;
  const lx = 18.4 * s;
  const ly = (9.6 + op * 3.5) * s;

  sctx.fillStyle = "#000";
  sctx.beginPath();
  sctx.moveTo(ux + 4 * s, uy - 0.3 * s);
  sctx.lineTo(ux, uy);
  sctx.quadraticCurveTo(15.6 * s, 7.0 * s, 13.4 * s, 7.5 * s);
  sctx.quadraticCurveTo(cornerInX, cornerMidY, 13.4 * s, (9.8 + op * 1.4) * s);
  sctx.quadraticCurveTo(15.6 * s, (10.2 + op * 2.4) * s, lx, ly);
  sctx.lineTo(lx + 4 * s, ly + 2.0 * s);
  sctx.closePath();
  sctx.fill();
  sctx.restore();
}

function drawCatW(ctx, width, height, strokeColor, lineW) {
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineW;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-width, -height * 0.25);
  ctx.quadraticCurveTo(-width * 0.5, height, 0, -height * 0.2);
  ctx.quadraticCurveTo(width * 0.5, height, width, -height * 0.25);
  ctx.stroke();
}

function drawGroundShadow(ctx, proj, ox, oy) {
  const s = proj.scale;
  const groundY = oy + proj.lift * s;
  const xs = [proj.pelvis.x, proj.chest.x, proj.pawFL.x, proj.pawFR.x, proj.pawBL.x, proj.pawBR.x];
  const spanX = Math.max(...xs) - Math.min(...xs);
  const footCenterX = (Math.min(...xs) + Math.max(...xs)) * 0.5;
  const liftNorm = Math.min(1, Math.max(0, proj.lift / 68));
  const airFactor = Math.max(0.32, 1 - liftNorm * 0.62);
  const contactFactor = Math.max(0, 1 - proj.lift / 22);
  const baseRx = Math.max(25 * s, spanX * 0.58 + 14 * s);
  const rx = baseRx * (0.94 + liftNorm * 0.22);
  const ry = (7.6 + (proj.pose.sitPlump || 0) * 1.5) * s * (0.95 + liftNorm * 0.14);
  const sx = footCenterX + 2.4 * s;
  const sy = groundY + 1.4 * s;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(1, ry / rx);
  const penumbra = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx * 1.18);
  penumbra.addColorStop(0, `rgba(12, 24, 56, ${(0.22 * airFactor).toFixed(3)})`);
  penumbra.addColorStop(0.55, `rgba(15, 27, 56, ${(0.1 * airFactor).toFixed(3)})`);
  penumbra.addColorStop(1, "rgba(15, 27, 56, 0)");
  ctx.fillStyle = penumbra;
  ctx.beginPath();
  ctx.arc(0, 0, rx * 1.18, 0, Math.PI * 2);
  ctx.fill();

  if (contactFactor > 0.04) {
    const umbra = ctx.createRadialGradient(-1.5 * s, 0, 0, -1.5 * s, 0, rx * 0.66);
    umbra.addColorStop(0, `rgba(10, 20, 48, ${(0.26 * contactFactor).toFixed(3)})`);
    umbra.addColorStop(1, "rgba(10, 20, 48, 0)");
    ctx.fillStyle = umbra;
    ctx.beginPath();
    ctx.arc(-1.5 * s, 0, rx * 0.66, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBowTie(ctx, proj, coat) {
  const s = proj.scale;
  const frontAmt = Math.sin(proj.yaw);
  if (frontAmt < 0.05) return;
  const bx = proj.chest.x * 0.55 + proj.neck.x * 0.45;
  const by = proj.chest.y * 0.52 + proj.neck.y * 0.48 + 4.5 * s;
  const w = 8.8 * s * Math.min(1, frontAmt * 1.15 + 0.35);
  const h = 4.8 * s;
  ctx.save();
  ctx.translate(bx, by);
  ctx.fillStyle = "#E84A5F";
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 1.45 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-w, -h);
  ctx.lineTo(-w, h);
  ctx.closePath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, -h);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = coat.halo === "#FFF038" ? "#FFF038" : "#FFCF56";
  ctx.beginPath();
  ctx.arc(0, 0, 2.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawScarf(ctx, proj, time) {
  const s = proj.scale;
  const nx = proj.chest.x * 0.48 + proj.neck.x * 0.52;
  const ny = proj.chest.y * 0.46 + proj.neck.y * 0.54 + 2.5 * s;
  const facing = Math.cos(proj.yaw);
  const sway = Math.sin(time * 4.2) * 2.4 * s;

  ctx.save();
  // 飄逸小圍巾尾端（偏向胸前或背側自然垂落）
  const tailDir = facing >= 0 ? -1 : 1;
  ctx.fillStyle = "#D63A4D";
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 1.3 * s;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(nx + tailDir * 3 * s, ny + 1 * s);
  ctx.quadraticCurveTo(nx + tailDir * 10 * s + sway * 0.5, ny + 9 * s, nx + tailDir * 12 * s + sway, ny + 16 * s);
  ctx.lineTo(nx + tailDir * 5 * s + sway, ny + 17.5 * s);
  ctx.quadraticCurveTo(nx + tailDir * 3 * s, ny + 9 * s, nx - tailDir * 1 * s, ny + 3 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 圍巾主圈＋暖金條紋裝飾
  ctx.fillStyle = "#E8485C";
  ctx.beginPath();
  ctx.ellipse(nx, ny, 12.8 * s, 5.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "#FFD166";
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.moveTo(nx - 6 * s, ny - 3.6 * s);
  ctx.lineTo(nx - 4.2 * s, ny + 3.6 * s);
  ctx.moveTo(nx + 4.2 * s, ny - 3.6 * s);
  ctx.lineTo(nx + 6 * s, ny + 3.6 * s);
  ctx.stroke();
  ctx.restore();
}

// 四視圖解剖分區來源座標（與 paintSystem.js 256×256 模板完全一致，將頭耳／軀幹四肢／尾巴獨立精準對位）
const VIEW_ZONE_RECTS = {
  front: {
    head: { sx: 68, sy: 18, sw: 120, sh: 124 },
    body: { sx: 64, sy: 120, sw: 128, sh: 106 },
    tail: { sx: 162, sy: 108, sw: 52, sh: 80 },
  },
  back: {
    head: { sx: 68, sy: 18, sw: 120, sh: 124 },
    body: { sx: 64, sy: 120, sw: 128, sh: 106 },
    // 避開背脊中線 (x=128)，只取右側捲尾區，避免背面中央圖案重覆投影到尾巴
    tail: { sx: 148, sy: 66, sw: 54, sh: 102 },
  },
  right: {
    head: { sx: 116, sy: 18, sw: 104, sh: 122 },
    body: { sx: 56, sy: 114, sw: 132, sh: 104 },
    tail: { sx: 26, sy: 54, sw: 60, sh: 104 },
  },
  left: {
    head: { sx: 36, sy: 18, sw: 104, sh: 122 },
    body: { sx: 68, sy: 114, sw: 132, sh: 104 },
    tail: { sx: 170, sy: 54, sw: 60, sh: 104 },
  },
};

function resolveFeatherRightHeavy(secId, blend, yaw) {
  if (secId === "front") return blend.horizontalBias >= 0;
  if (secId === "back") return blend.horizontalBias < 0;
  if (secId === "right") return Math.sin(yaw) < 0;
  return Math.sin(yaw) >= 0;
}

// 單一解剖分區之 360° 雙視圖羽化混合貼圖（支援全域座標或頭耳旋轉局部座標）
function drawZonePainted(targetCtx, paintDoc, blend, zoneKey, dst, size, proj, blendCanvasLocal, blendCtxLocal, transformFn = null) {
  const drawOne = (ctx, viewId) => {
    const viewCanvas = paintDoc.getViewCanvas(viewId, "render");
    if (!viewCanvas) return;
    const z = VIEW_ZONE_RECTS[viewId]?.[zoneKey];
    if (!z) return;
    ctx.drawImage(viewCanvas, z.sx, z.sy, z.sw, z.sh, dst.x, dst.y, dst.w, dst.h);
  };

  targetCtx.save();
  targetCtx.globalCompositeOperation = "source-atop";
  if (transformFn) transformFn(targetCtx);
  drawOne(targetCtx, blend.primary.id);
  targetCtx.restore();

  if (blend.secondary && blend.secondary.weight > 0.02 && blendCtxLocal) {
    const w2 = blend.secondary.weight;
    blendCtxLocal.clearRect(0, 0, size, size);
    blendCtxLocal.save();
    if (transformFn) transformFn(blendCtxLocal);
    drawOne(blendCtxLocal, blend.secondary.id);

    // 依相鄰視角左右幾何方位施加柔和水平漸層羽化，確保跨 45° 交換主次視圖時方向連續零跳變
    blendCtxLocal.globalCompositeOperation = "destination-in";
    const rightHeavy = resolveFeatherRightHeavy(blend.secondary.id, blend, proj.yaw);
    const grad = rightHeavy
      ? blendCtxLocal.createLinearGradient(dst.x, 0, dst.x + dst.w, 0)
      : blendCtxLocal.createLinearGradient(dst.x + dst.w, 0, dst.x, 0);
    const minAlpha = Math.max(0, w2 * 0.52);
    const maxAlpha = Math.min(1, w2 * 1.44);
    grad.addColorStop(0, `rgba(0,0,0,${minAlpha.toFixed(3)})`);
    grad.addColorStop(0.5, `rgba(0,0,0,${w2.toFixed(3)})`);
    grad.addColorStop(1, `rgba(0,0,0,${maxAlpha.toFixed(3)})`);
    blendCtxLocal.fillStyle = grad;
    blendCtxLocal.fillRect(dst.x - 4, dst.y - 4, dst.w + 8, dst.h + 8);
    blendCtxLocal.restore();

    targetCtx.save();
    targetCtx.globalCompositeOperation = "source-atop";
    targetCtx.drawImage(blendCanvasLocal, 0, 0);
    targetCtx.restore();
  }
}

// 2D 四視圖解剖錨定混合貼圖：將頭耳、軀幹四肢與尾巴分別精準貼合至 18 骨部位，徹底消除尾巴擺動偏移與跨角鬼影
function composePaintedSilhouette(off, paintDoc, L, proj, coat, earStyle, headFrame, facingDir, jawOpen, useSideCarvedMouth) {
  const {
    silCtx: sctx,
    blendCanvas: bc,
    blendCtx: bctx,
    bodyCanvas: bodyC,
    bodyCtx: bodyX,
    headCanvas: headC,
    headCtx: headX,
    tailCanvas: tailC,
    tailCtx: tailX,
    size,
  } = off;
  const s = proj.scale;
  const plump = proj.pose.sitPlump || 0;
  const roundness = proj.bodyRoundness || 1;
  const pawRadScale = proj.bodyType === "munchkin" ? 0.94 : 1;
  const blend = computeViewBlendWeights(proj.yaw);

  // 1. 尾巴分區
  tailX.clearRect(0, 0, size, size);
  drawTailRibbon(tailX, L.tail, s, proj.pose.tailPuff, coat.fur);
  let tMinX = size;
  let tMinY = size;
  let tMaxX = 0;
  let tMaxY = 0;
  for (const pt of L.tail) {
    if (pt.x < tMinX) tMinX = pt.x;
    if (pt.y < tMinY) tMinY = pt.y;
    if (pt.x > tMaxX) tMaxX = pt.x;
    if (pt.y > tMaxY) tMaxY = pt.y;
  }
  const tPad = 10 * s;
  drawZonePainted(
    tailX,
    paintDoc,
    blend,
    "tail",
    {
      x: tMinX - tPad,
      y: tMinY - tPad,
      w: Math.max(20, tMaxX - tMinX + tPad * 2),
      h: Math.max(20, tMaxY - tMinY + tPad * 2),
    },
    size,
    proj,
    bc,
    bctx,
  );

  // 2. 軀幹與四肢分區（完全排除尾巴水平偏移，精準對齊左右側體與背脊中心）
  bodyX.clearRect(0, 0, size, size);
  const bodyParts = [
    { z: L.pawBL.depth, draw: () => capsule(bodyX, L.hipBL, L.pawBL, (5.8 + plump * 1.4) * s * pawRadScale, 4.3 * s * pawRadScale, coat.fur) },
    { z: L.pawBR.depth, draw: () => capsule(bodyX, L.hipBR, L.pawBR, (5.8 + plump * 1.4) * s * pawRadScale, 4.3 * s * pawRadScale, coat.fur) },
    { z: L.pelvis.depth, draw: () => capsule(bodyX, L.pelvis, L.spine, (12.2 + plump * 3.0) * s * roundness, (11.5 + plump * 1.4) * s * roundness, coat.fur) },
    { z: L.chest.depth, draw: () => capsule(bodyX, L.spine, L.chest, (11.5 + plump * 1.2) * s * roundness, (11.8 + plump * 0.6) * s * roundness, coat.fur) },
    { z: L.neck.depth, draw: () => capsule(bodyX, L.chest, L.head, 9.8 * s * roundness, 9.6 * s, coat.fur) },
    { z: L.pawFL.depth, draw: () => capsule(bodyX, L.shoulderFL, L.pawFL, 5.2 * s * pawRadScale, 4.1 * s * pawRadScale, coat.fur) },
    { z: L.pawFR.depth, draw: () => capsule(bodyX, L.shoulderFR, L.pawFR, 5.2 * s * pawRadScale, 4.1 * s * pawRadScale, coat.fur) },
  ];
  bodyParts.sort((a, b) => a.z - b.z);
  for (const part of bodyParts) part.draw();

  const torsoPts = [
    { pt: L.pelvis, r: (12.2 + plump * 3.0) * s * roundness },
    { pt: L.spine, r: (11.5 + plump * 1.4) * s * roundness },
    { pt: L.chest, r: (11.8 + plump * 0.6) * s * roundness },
    { pt: L.pawFL, r: 4.6 * s * pawRadScale },
    { pt: L.pawFR, r: 4.6 * s * pawRadScale },
    { pt: L.pawBL, r: 4.6 * s * pawRadScale },
    { pt: L.pawBR, r: 4.6 * s * pawRadScale },
  ];
  let bMinX = size;
  let bMinY = size;
  let bMaxX = 0;
  let bMaxY = 0;
  for (const { pt, r } of torsoPts) {
    if (pt.x - r < bMinX) bMinX = pt.x - r;
    if (pt.y - r < bMinY) bMinY = pt.y - r;
    if (pt.x + r > bMaxX) bMaxX = pt.x + r;
    if (pt.y + r > bMaxY) bMaxY = pt.y + r;
  }
  drawZonePainted(
    bodyX,
    paintDoc,
    blend,
    "body",
    {
      x: bMinX - 2 * s,
      y: bMinY - 2 * s,
      w: Math.max(24, bMaxX - bMinX + 4 * s),
      h: Math.max(24, bMaxY - bMinY + 4 * s),
    },
    size,
    proj,
    bc,
    bctx,
  );

  // 3. 頭部與雙耳分區（鎖定 L.head 旋轉局部座標，確保粉紅雙耳與額頭愛心 100% 精準對位）
  headX.clearRect(0, 0, size, size);
  drawPlushCatEar(headX, L.head, L.earL, s, coat.fur, earStyle, null);
  drawPlushCatEar(headX, L.head, L.earR, s, coat.fur, earStyle, null);
  headX.fillStyle = coat.fur;
  headX.save();
  headX.translate(L.head.x, L.head.y);
  headX.rotate(headFrame.rollAngle);
  headX.beginPath();
  headX.ellipse(0, 0, 18.8 * s, 15.6 * s, 0, 0, Math.PI * 2);
  headX.fill();
  headX.restore();
  if (useSideCarvedMouth) {
    carveSideMouth(headX, L.head, headFrame.rollAngle, facingDir, jawOpen, s);
  }

  const toHeadLocal = (pt) => {
    const dx = pt.x - L.head.x;
    const dy = pt.y - L.head.y;
    const c = Math.cos(-headFrame.rollAngle);
    const sn = Math.sin(-headFrame.rollAngle);
    return { x: dx * c - dy * sn, y: dx * sn + dy * c };
  };
  const earLL = toHeadLocal(L.earL);
  const earRL = toHeadLocal(L.earR);
  const earLenScale = earStyle === "plump" ? 0.84 : earStyle === "tall" ? 1.18 : 1;
  const earTopY = Math.min(earLL.y, earRL.y) * earLenScale - 4.4 * s;
  const chinBotY = 16.2 * s;
  const halfHeadW = Math.max(20.6 * s, Math.abs(earLL.x) + 7.2 * s, Math.abs(earRL.x) + 7.2 * s);
  const headTransform = (ctx) => {
    ctx.translate(L.head.x, L.head.y);
    ctx.rotate(headFrame.rollAngle);
  };
  drawZonePainted(
    headX,
    paintDoc,
    blend,
    "head",
    {
      x: -halfHeadW,
      y: earTopY,
      w: halfHeadW * 2,
      h: Math.max(24, chinBotY - earTopY),
    },
    size,
    proj,
    bc,
    bctx,
    headTransform,
  );

  // 4. 依 3D 深度組裝三分區至 sctx（正面頭在前、背面尾巴與背脊在前，零遮擋穿幫）
  sctx.clearRect(0, 0, size, size);
  const layers = [
    { z: L.tail[2].depth - 2, canvas: tailC },
    { z: (L.pelvis.depth + L.chest.depth) * 0.5, canvas: bodyC },
    { z: L.head.depth + 2, canvas: headC },
  ];
  layers.sort((a, b) => a.z - b.z);
  for (const layer of layers) {
    sctx.drawImage(layer.canvas, 0, 0);
  }
}

export function drawCosmicCat(
  ctx,
  proj,
  { coatName = "jerry_blue", appearance = null, paintDoc = null, showBones = false, hideShadow = false, time = 0, lookAngle = null } = {},
) {
  const coat = appearance ? resolveCoat(appearance) : resolveCoat(coatName);
  const effectiveCoatId = appearance?.coat ?? coatName;
  const faceStyle = appearance?.faceStyle ?? "star";
  const accessory = appearance?.accessory ?? "none";
  const earStyle = appearance?.earStyle ?? "classic";
  const materialId = appearance?.material ?? "plush";
  const materialStrength = appearance?.materialStrength ?? null;
  const usePaint = Boolean(paintDoc && paintDoc.hasCustomEdits && appearance?.paintEnabled !== false);
  const s = proj.scale;
  const roundness = proj.bodyRoundness || 1;
  const pawRadScale = proj.bodyType === "munchkin" ? 0.94 : 1;

  const off = ensureOffscreen(320);
  if (!off) return;

  const { silCanvas: sc, silCtx: sctx, maskCanvas: mc, maskCtx: mctx, stickerCanvas: stc, stickerCtx: stctx, size } = off;
  const cx = size * 0.5;
  const cy = size * 0.78;
  const ox = proj.pelvis.x * 0.35 + proj.chest.x * 0.65;
  const oy = Math.max(proj.pelvis.y + 12 * s, proj.pawFL.y, proj.pawFR.y, proj.pawBL.y, proj.pawBR.y) + 4 * s;
  const shift = (pt) => ({ x: cx + (pt.x - ox), y: cy + (pt.y - oy), depth: pt.depth });
  const projectLocal = (pt3) => shift(proj.projectPoint(pt3));

  const L = {
    pelvis: shift(proj.pelvis),
    spine: shift(proj.spine),
    chest: shift(proj.chest),
    neck: shift(proj.neck),
    head: shift(proj.head),
    earL: shift(proj.earL),
    earR: shift(proj.earR),
    shoulderFL: shift(proj.shoulderFL),
    shoulderFR: shift(proj.shoulderFR),
    pawFL: shift(proj.pawFL),
    pawFR: shift(proj.pawFR),
    hipBL: shift(proj.hipBL),
    hipBR: shift(proj.hipBR),
    pawBL: shift(proj.pawBL),
    pawBR: shift(proj.pawBR),
    tail: proj.tail.map(shift),
  };

  const plump = proj.pose.sitPlump || 0;
  const headFrame = computeHeadFrame(proj);
  const sideAmt = Math.abs(Math.cos(proj.yaw));
  const facingDir = Math.cos(proj.yaw) >= 0 ? 1 : -1;
  const jawOpen = proj.pose.jawOpen || 0;
  const useSideCarvedMouth = sideAmt > 0.55 && jawOpen > 0.14;

  // --- Pass 1：離屏融合成 18 骨無縫有機剪影（自訂塗裝走解剖分區精準貼圖，預設走 8 款程序化斑紋） ---
  if (usePaint) {
    composePaintedSilhouette(off, paintDoc, L, proj, coat, earStyle, headFrame, facingDir, jawOpen, useSideCarvedMouth);
  } else {
    sctx.clearRect(0, 0, size, size);
    const parts = [
      { z: L.tail[2].depth - 2, draw: () => drawTailRibbon(sctx, L.tail, s, proj.pose.tailPuff, coat.fur) },
      { z: L.pawBL.depth, draw: () => capsule(sctx, L.hipBL, L.pawBL, (5.8 + plump * 1.4) * s * pawRadScale, 4.3 * s * pawRadScale, coat.fur) },
      { z: L.pawBR.depth, draw: () => capsule(sctx, L.hipBR, L.pawBR, (5.8 + plump * 1.4) * s * pawRadScale, 4.3 * s * pawRadScale, coat.fur) },
      { z: L.pelvis.depth, draw: () => capsule(sctx, L.pelvis, L.spine, (12.2 + plump * 3.0) * s * roundness, (11.5 + plump * 1.4) * s * roundness, coat.fur) },
      { z: L.chest.depth, draw: () => capsule(sctx, L.spine, L.chest, (11.5 + plump * 1.2) * s * roundness, (11.8 + plump * 0.6) * s * roundness, coat.fur) },
      { z: L.neck.depth, draw: () => capsule(sctx, L.chest, L.head, 9.8 * s * roundness, 9.6 * s, coat.fur) },
      { z: L.pawFL.depth, draw: () => capsule(sctx, L.shoulderFL, L.pawFL, 5.2 * s * pawRadScale, 4.1 * s * pawRadScale, coat.fur) },
      { z: L.pawFR.depth, draw: () => capsule(sctx, L.shoulderFR, L.pawFR, 5.2 * s * pawRadScale, 4.1 * s * pawRadScale, coat.fur) },
      {
        z: L.head.depth + 2,
        draw: () => {
          const showInnerEar = Math.sin(proj.yaw) > -0.1;
          drawPlushCatEar(sctx, L.head, L.earL, s, coat.fur, earStyle, showInnerEar ? coat.earInner : null);
          drawPlushCatEar(sctx, L.head, L.earR, s, coat.fur, earStyle, showInnerEar ? coat.earInner : null);
          sctx.fillStyle = coat.fur;
          sctx.save();
          sctx.translate(L.head.x, L.head.y);
          sctx.rotate(headFrame.rollAngle);
          sctx.beginPath();
          sctx.ellipse(0, 0, 18.8 * s, 15.6 * s, 0, 0, Math.PI * 2);
          sctx.fill();
          sctx.restore();
        },
      },
    ];
    parts.sort((a, b) => a.z - b.z);
    for (const part of parts) part.draw();

    if (useSideCarvedMouth) {
      carveSideMouth(sctx, L.head, headFrame.rollAngle, facingDir, jawOpen, s);
    }

    // 先為基礎毛色上色調體積高光（避免深色貓的 furRim 把賓士雪白口罩／白胸蓋灰），再疊 8 款斑紋
    sctx.save();
    sctx.globalCompositeOperation = "source-atop";
    sctx.globalAlpha = 0.85;
    const baseRimGrad = sctx.createRadialGradient(L.head.x - 5 * s, L.head.y - 13 * s, 3, L.chest.x, L.chest.y, 58 * s);
    baseRimGrad.addColorStop(0, coat.furRim);
    baseRimGrad.addColorStop(1, coat.furRimEnd);
    sctx.fillStyle = baseRimGrad;
    sctx.fillRect(0, 0, size, size);
    sctx.restore();

    drawCoatMarkings(sctx, L, proj, coat, s, time, projectLocal);
  }

  // 2 階賽璐珞柔光與底部體積陰影（改用純白微光，保護雪白斑紋與自訂亮色不發灰）
  sctx.save();
  sctx.globalCompositeOperation = "source-atop";
  sctx.globalAlpha = usePaint ? 0.35 : 0.22;
  const topSheen = sctx.createRadialGradient(L.head.x - 6 * s, L.head.y - 14 * s, 3, L.chest.x, L.chest.y, 56 * s);
  topSheen.addColorStop(0, "rgba(255, 255, 255, 0.85)");
  topSheen.addColorStop(1, "rgba(255, 255, 255, 0)");
  sctx.fillStyle = topSheen;
  sctx.fillRect(0, 0, size, size);

  if (coat.furShade) {
    sctx.globalAlpha = usePaint ? 0.55 : 0.85;
    const shadeGrad = sctx.createLinearGradient(0, L.spine.y - 2 * s, 0, cy + 8 * s);
    shadeGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
    shadeGrad.addColorStop(0.62, "rgba(0, 0, 0, 0)");
    shadeGrad.addColorStop(1, coat.furShade);
    sctx.fillStyle = shadeGrad;
    sctx.fillRect(0, 0, size, size);
  }
  sctx.restore();

  // ③ 5 種材質質感疊層（plush / velvet / stardust / knit / sticker）
  applyMaterialOverlay(sctx, { materialId, strength: materialStrength, L, proj, size, time });

  // --- Pass 2：零陰影合成 100% 銳利實心純白刀模貼紙圖層 ---
  mctx.clearRect(0, 0, size, size);
  mctx.drawImage(sc, 0, 0);
  mctx.globalCompositeOperation = "source-in";
  mctx.fillStyle = "#FFFFFF";
  mctx.fillRect(0, 0, size, size);
  mctx.globalCompositeOperation = "source-over";

  const stickerBorder = Math.max(3.4, 4.1 * s);
  stctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 16; i += 1) {
    const ang = (Math.PI * 2 * i) / 16;
    stctx.drawImage(mc, Math.cos(ang) * stickerBorder, Math.sin(ang) * stickerBorder);
  }
  stctx.drawImage(mc, 0, 0);

  const drawX = ox - cx;
  const drawY = oy - cy;

  ctx.save();
  if (!hideShadow) drawGroundShadow(ctx, proj, ox, oy);

  const haloOffset = headFrame.earDist + 8.5 * s + Math.sin(time * 3.1) * 1.3 * s;
  const haloX = proj.head.x + headFrame.upX * haloOffset;
  const haloY = proj.head.y + headFrame.upY * haloOffset;
  if (accessory === "halo") {
    drawHaloArc(ctx, haloX, haloY, headFrame.rollAngle, s, time, coat, false);
  }

  // --- Pass 3：單次繪製純白刀模貼紙＋乾淨薄外陰影 ---
  ctx.save();
  ctx.shadowColor = "rgba(15, 27, 56, 0.18)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.drawImage(stc, drawX, drawY);
  ctx.restore();

  if (coat.innerStroke) {
    mctx.clearRect(0, 0, size, size);
    mctx.drawImage(sc, 0, 0);
    mctx.globalCompositeOperation = "source-in";
    mctx.fillStyle = coat.innerStroke;
    mctx.fillRect(0, 0, size, size);
    mctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 8; i += 1) {
      const ang = (Math.PI * 2 * i) / 8;
      ctx.drawImage(mc, drawX + Math.cos(ang) * 1.3, drawY + Math.sin(ang) * 1.3);
    }
  }

  ctx.globalAlpha = showBones ? 0.84 : 1;
  ctx.drawImage(sc, drawX, drawY);
  ctx.globalAlpha = 1;

  if (effectiveCoatId === "cosmic_black" || effectiveCoatId === "cosmic" || materialId === "stardust") {
    const tip = proj.tail[proj.tail.length - 1];
    drawFourPointStar(ctx, tip.x, tip.y, 3.8 * s, coat.haloStar);
  }

  // --- 3D 鎖臉五官（雙眼、小粉鼻、腮紅、小嘴） ---
  const head3 = proj.pose.head;
  const eyeXOff = useSideCarvedMouth ? 11.8 : 14.2;
  const eyeLift = useSideCarvedMouth ? -3.8 : 0.2;
  const eyeL3 = { x: head3.x + eyeXOff, y: head3.y + eyeLift, z: -6.2 };
  const eyeR3 = { x: head3.x + eyeXOff, y: head3.y + eyeLift, z: 6.2 };
  const mouth3 = { x: head3.x + 12.2, y: head3.y + 5.0, z: 0 };
  const eyeLP = proj.projectPoint(eyeL3);
  const eyeRP = proj.projectPoint(eyeR3);
  const mouthP = proj.projectPoint(mouth3);

  const eyeLVis = eyeLP.depth >= proj.head.depth - 0.5;
  const eyeRVis = eyeRP.depth >= proj.head.depth - 0.5;
  let faceRoll = headFrame.rollAngle;
  if (eyeLVis && eyeRVis && Math.hypot(eyeLP.x - eyeRP.x, eyeLP.y - eyeRP.y) > 4 * s) {
    faceRoll = Math.atan2(eyeLP.y - eyeRP.y, eyeLP.x - eyeRP.x);
  }

  const isCosmicRingEye = coat.id === "cosmic_black";
  const drawEye = (ep, visible) => {
    if (!visible) return;
    const vis = Math.min(1, Math.max(0.38, (ep.depth - proj.head.depth + 2.5) / 14));
    const em = proj.pose.eyeMode;
    const wearsVisor = em === "glasses";
    const wearsShades = accessory === "glasses" && !wearsVisor;
    const isSurprised = em === "wide" || em === "fierce";
    const rx = (isSurprised ? 4.6 : 3.9) * s * vis;
    const ry = (isSurprised ? 5.5 : 5.0) * s;

    ctx.save();
    ctx.translate(ep.x, ep.y);
    ctx.rotate(faceRoll);

    if (faceStyle === "ditto") {
      if (em === "sleep" || em === "blink") {
        ctx.strokeStyle = coat.eyeStroke;
        ctx.lineWidth = 1.65 * s;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-2.4 * s * vis, 0);
        ctx.lineTo(2.4 * s * vis, 0);
        ctx.stroke();
      } else {
        ctx.fillStyle = isCosmicRingEye ? coat.eyeSolid : coat.pupil;
        ctx.beginPath();
        ctx.arc(0, 0, 2.05 * s * Math.max(0.65, vis), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (em === "blink" || em === "sleep") {
      ctx.strokeStyle = isCosmicRingEye ? coat.eyeStroke : coat.pupil;
      ctx.lineWidth = 1.85 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-3.4 * s * vis, 0.2 * s);
      ctx.quadraticCurveTo(0, 3.2 * s, 3.4 * s * vis, 0.2 * s);
      ctx.stroke();
    } else if (em === "happy") {
      ctx.strokeStyle = isCosmicRingEye ? coat.eyeStroke : coat.pupil;
      ctx.lineWidth = 1.85 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-3.5 * s * vis, 1.4 * s);
      ctx.quadraticCurveTo(0, -2.5 * s, 3.5 * s * vis, 1.4 * s);
      ctx.stroke();
    } else if (em === "dizzy") {
      ctx.strokeStyle = isCosmicRingEye ? coat.eyeStroke : coat.pupil;
      ctx.lineWidth = 1.7 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 3.8 * s * vis, time * 8, time * 8 + Math.PI * 1.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 1.7 * s * vis, -time * 8, -time * 8 + Math.PI * 1.5);
      ctx.stroke();
    } else {
      const lx = lookAngle !== null ? Math.cos(lookAngle - faceRoll) * 1.1 * s : 0;
      const ly = lookAngle !== null ? Math.sin(lookAngle - faceRoll) * 1.0 * s : 0;

      if (isCosmicRingEye && !isSurprised) {
        ctx.save();
        ctx.shadowColor = coat.eyeGlow;
        ctx.shadowBlur = 4.5 * s;
        ctx.fillStyle = coat.eyeFill;
        ctx.strokeStyle = coat.eyeStroke;
        ctx.lineWidth = 1.95 * s;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = coat.eyeStroke;
        ctx.beginPath();
        ctx.arc(lx * 0.8 + 0.4 * s * vis, ly * 0.8 - 1.3 * s, 1.05 * s, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 擬真寶石貓眼（琥珀金／翠綠／冰藍／柔藍）：實心虹膜＋垂直微橢圓瞳孔＋雙高光點
        ctx.save();
        ctx.shadowColor = coat.eyeGlow;
        ctx.shadowBlur = 3.5 * s;
        ctx.fillStyle = coat.eyeSolid;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = "rgba(18, 22, 34, 0.45)";
        ctx.lineWidth = 0.85 * s;
        ctx.stroke();

        ctx.fillStyle = coat.pupil;
        ctx.beginPath();
        ctx.ellipse(lx * 0.55, ly * 0.5, (isSurprised ? 1.85 : 1.55) * s * vis, (isSurprised ? 2.8 : 2.55) * s, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(lx * 0.35 - 0.9 * s * vis, ly * 0.35 - 1.75 * s, 1.25 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(lx * 0.35 + 0.85 * s * vis, ly * 0.35 + 1.45 * s, 0.55 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (wearsVisor) {
      ctx.strokeStyle = "#38BDF8";
      ctx.lineWidth = 1.9 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx + 2.4 * s * vis, ry + 1.8 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (wearsShades) {
      // 酷墨鏡鏡片（深墨灰漸層＋斜切反光高光＋精緻白框邊）
      const sw = (rx + 2.2 * s) * Math.max(0.75, vis);
      const sh = ry + 1.2 * s;
      ctx.fillStyle = "rgba(15, 20, 32, 0.92)";
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.15 * s;
      ctx.beginPath();
      ctx.roundRect(-sw, -sh * 0.82, sw * 2, sh * 1.68, 2.8 * s);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 1.1 * s;
      ctx.beginPath();
      ctx.moveTo(-sw * 0.52, -sh * 0.52);
      ctx.lineTo(-sw * 0.1, sh * 0.42);
      ctx.stroke();
    }
    ctx.restore();
  };

  drawEye(eyeLP, eyeLVis);
  drawEye(eyeRP, eyeRVis);

  // 眼鏡／酷墨鏡鼻樑橫桿
  if ((proj.pose.eyeMode === "glasses" || accessory === "glasses") && eyeLVis && eyeRVis) {
    ctx.strokeStyle = proj.pose.eyeMode === "glasses" ? "#38BDF8" : "#1B2233";
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.moveTo((eyeLP.x + eyeRP.x) * 0.5 - 2.4 * s, (eyeLP.y + eyeRP.y) * 0.5);
    ctx.lineTo((eyeLP.x + eyeRP.x) * 0.5 + 2.4 * s, (eyeLP.y + eyeRP.y) * 0.5);
    ctx.stroke();
  }

  // 可愛小粉鼻／立體貓鼻頭（非豆豆眼且正面朝向時顯示）
  if (faceStyle !== "ditto" && !isCosmicRingEye && !useSideCarvedMouth && coat.nose && eyeLVis && eyeRVis) {
    const downX = -Math.sin(faceRoll);
    const downY = Math.cos(faceRoll);
    const nx = (eyeLP.x + eyeRP.x) * 0.5 + downX * 2.5 * s;
    const ny = (eyeLP.y + eyeRP.y) * 0.5 + downY * 2.5 * s;
    ctx.save();
    ctx.translate(nx, ny);
    ctx.rotate(faceRoll);
    ctx.fillStyle = coat.nose;
    ctx.beginPath();
    ctx.moveTo(-1.8 * s, -0.7 * s);
    ctx.lineTo(1.8 * s, -0.7 * s);
    ctx.quadraticCurveTo(0, 1.8 * s, -1.8 * s, -0.7 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (proj.pose.blush && coat.blush && eyeLVis && eyeRVis) {
    const downX = -Math.sin(faceRoll);
    const downY = Math.cos(faceRoll);
    const rightX = Math.cos(faceRoll);
    const rightY = Math.sin(faceRoll);
    ctx.save();
    ctx.fillStyle = coat.blush;
    for (const [ep, dir] of [[eyeLP, -1], [eyeRP, 1]]) {
      ctx.save();
      ctx.translate(ep.x + rightX * dir * 3.8 * s + downX * 3.6 * s, ep.y + rightY * dir * 3.8 * s + downY * 3.6 * s);
      ctx.rotate(faceRoll);
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.0 * s, 1.65 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  if (useSideCarvedMouth && proj.pose.mouthMode === "chomp" && jawOpen > 0.35) {
    ctx.save();
    ctx.translate(proj.head.x, proj.head.y);
    ctx.rotate(headFrame.rollAngle);
    ctx.scale(facingDir, 1);
    const fx = 16.4 * s;
    const fy = (6.6 - jawOpen * 0.3) * s;
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(fx - 1.0 * s, fy);
    ctx.lineTo(fx + 1.0 * s, fy);
    ctx.lineTo(fx, fy + (1.7 + jawOpen * 0.4) * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const showDittoMouth = faceStyle === "ditto" && !useSideCarvedMouth && mouthP.depth >= proj.head.depth + 0.5;
  if (showDittoMouth || (!useSideCarvedMouth && mouthP.depth >= proj.head.depth + 0.8 && proj.pose.mouthMode !== "closed")) {
    const mm = proj.pose.mouthMode;
    const mVis = Math.min(1, Math.max(0.38, (mouthP.depth - proj.head.depth + 1.5) / 14));
    let mx = mouthP.x;
    let my = mouthP.y;
    if (eyeLVis && eyeRVis) {
      const downX = -Math.sin(faceRoll);
      const downY = Math.cos(faceRoll);
      mx = (eyeLP.x + eyeRP.x) * 0.5 + downX * 4.7 * s;
      my = (eyeLP.y + eyeRP.y) * 0.5 + downY * 4.7 * s;
    } else {
      mx = proj.head.x + (mouthP.x - proj.head.x) * 0.78;
      my = mouthP.y + 0.8 * s;
    }

    const mouthStroke = isCosmicRingEye ? coat.eyeStroke : coat.pupil;
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(faceRoll);

    if (showDittoMouth) {
      ctx.strokeStyle = mouthStroke;
      ctx.lineWidth = 1.55 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4.6 * s * mVis, -0.5 * s);
      ctx.quadraticCurveTo(0, 2.7 * s, 4.6 * s * mVis, -0.5 * s);
      ctx.stroke();
    } else if (mm === "yawn") {
      ctx.fillStyle = coat.mouthDark;
      ctx.beginPath();
      ctx.ellipse(0, 1.8 * s, 3.2 * s * mVis, 4.0 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = coat.mouthFill;
      ctx.beginPath();
      ctx.ellipse(0, 3.1 * s, 1.9 * s * mVis, 1.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mm === "meow") {
      ctx.fillStyle = coat.mouthDark;
      ctx.beginPath();
      ctx.ellipse(0, 1.8 * s, 1.9 * s * mVis, 1.55 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = coat.mouthFill;
      ctx.beginPath();
      ctx.ellipse(0, 2.25 * s, 1.2 * s * mVis, 0.8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      drawCatW(ctx, 3.6 * s * mVis, 1.8 * s, mouthStroke, 1.35 * s);
    } else if (mm === "chomp") {
      ctx.fillStyle = coat.mouthDark;
      ctx.beginPath();
      ctx.ellipse(0, 1.6 * s, 2.9 * s * mVis, 2.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      for (const side of [-1, 1]) {
        const fx = side * 1.4 * s * mVis;
        ctx.beginPath();
        ctx.moveTo(fx - 0.7 * s * mVis, 0.1 * s);
        ctx.lineTo(fx + 0.7 * s * mVis, 0.1 * s);
        ctx.lineTo(fx, 1.8 * s);
        ctx.closePath();
        ctx.fill();
      }
      drawCatW(ctx, 3.7 * s * mVis, 1.5 * s, mouthStroke, 1.35 * s);
    } else if (mm === "gasp") {
      ctx.strokeStyle = mouthStroke;
      ctx.fillStyle = coat.mouthDark;
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0.8 * s, 1.35 * s * mVis, 1.65 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mm === "smile") {
      drawCatW(ctx, 3.6 * s * mVis, 1.85 * s, mouthStroke, 1.4 * s);
    }
    ctx.restore();
  }

  if (accessory === "halo") {
    drawHaloArc(ctx, haloX, haloY, headFrame.rollAngle, s, time, coat, true);
  } else if (accessory === "bow") {
    drawBowTie(ctx, proj, coat);
  } else if (accessory === "scarf") {
    drawScarf(ctx, proj, time);
  }

  if (showBones) {
    const segs = [
      [proj.pelvis, proj.spine, "#FBBF24"], [proj.spine, proj.chest, "#FBBF24"], [proj.chest, proj.neck, "#FBBF24"],
      [proj.neck, proj.head, "#34D399"], [proj.head, proj.earL, "#34D399"], [proj.head, proj.earR, "#34D399"],
      [proj.chest, proj.shoulderFL, "#FB7185"], [proj.shoulderFL, proj.pawFL, "#FB7185"],
      [proj.chest, proj.shoulderFR, "#38BDF8"], [proj.shoulderFR, proj.pawFR, "#38BDF8"],
      [proj.pelvis, proj.hipBL, "#F472B6"], [proj.hipBL, proj.pawBL, "#F472B6"],
      [proj.pelvis, proj.hipBR, "#22D3EE"], [proj.hipBR, proj.pawBR, "#22D3EE"],
      [proj.pelvis, proj.tail[0], "#C084FC"], [proj.tail[0], proj.tail[1], "#C084FC"],
      [proj.tail[1], proj.tail[2], "#C084FC"], [proj.tail[2], proj.tail[3], "#C084FC"], [proj.tail[3], proj.tail[4], "#C084FC"],
    ];
    ctx.lineCap = "round";
    for (const [a, b, col] of segs) {
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.3, 1.7 * s);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    const joints = [
      [proj.pelvis, "#FBBF24"], [proj.spine, "#FBBF24"], [proj.chest, "#FBBF24"],
      [proj.neck, "#34D399"], [proj.head, "#34D399"], [proj.earL, "#34D399"], [proj.earR, "#34D399"],
      [proj.shoulderFL, "#FB7185"], [proj.pawFL, "#FB7185"], [proj.shoulderFR, "#38BDF8"], [proj.pawFR, "#38BDF8"],
      [proj.hipBL, "#F472B6"], [proj.pawBL, "#F472B6"], [proj.hipBR, "#22D3EE"], [proj.pawBR, "#22D3EE"],
      ...proj.tail.map((pt) => [pt, "#C084FC"]),
    ];
    for (const [j, col] of joints) {
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(j.x, j.y, Math.max(1.7, 2.2 * s), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

// --- 互動道具與前後分層紙箱渲染 ---

export function drawYarn(ctx, yarn) {
  if (!yarn) return;
  ctx.save();
  ctx.translate(yarn.x, yarn.y);
  ctx.rotate(yarn.angle);
  ctx.fillStyle = "rgba(15, 27, 56, 0.14)";
  ctx.beginPath();
  ctx.ellipse(0, yarn.r + 3, yarn.r * 0.9, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#FFF038";
  ctx.strokeStyle = "#0B4DFF";
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(0, 0, yarn.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(-2, -1, yarn.r * 0.72, -0.6, 2.2);
  ctx.moveTo(-yarn.r * 0.65, 3);
  ctx.quadraticCurveTo(0, -5, yarn.r * 0.7, 2);
  ctx.moveTo(-4, -yarn.r * 0.75);
  ctx.quadraticCurveTo(4, 0, -2, yarn.r * 0.75);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(yarn.r - 1, 2);
  ctx.quadraticCurveTo(yarn.r + 9, 9, yarn.r + 14, 3);
  ctx.stroke();
  ctx.restore();
}

export function drawTokenChip(ctx, chip) {
  if (!chip) return;
  ctx.save();
  ctx.translate(chip.x, chip.y);
  const text = chip.label.slice(0, 14);
  ctx.font = "700 11.5px ui-monospace, Consolas, monospace";
  const w = Math.max(82, ctx.measureText(text).width + 22);
  ctx.fillStyle = "#FFF038";
  ctx.strokeStyle = "#D92D20";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -13, w, 26, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#131722";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 0, 0.5);
  ctx.restore();
}

export function drawButterfly(ctx, bfly, time) {
  if (!bfly) return;
  const height = Math.max(8, bfly.groundY - bfly.y);
  const shadowScale = Math.max(0.38, 1 - height / 190);

  ctx.save();
  ctx.translate(bfly.x, bfly.groundY + 2);
  ctx.scale(1, 0.36);
  const sh = ctx.createRadialGradient(0, 0, 1, 0, 0, 15 * shadowScale);
  sh.addColorStop(0, `rgba(11, 77, 255, ${(0.22 * shadowScale).toFixed(3)})`);
  sh.addColorStop(1, "rgba(11, 77, 255, 0)");
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(0, 0, 15 * shadowScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const flap = Math.abs(Math.sin(time * 16));
  const wingW = 7 + flap * 8;
  ctx.save();
  ctx.translate(bfly.x, bfly.y);
  ctx.rotate(Math.sin(time * 4.2) * 0.2);

  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.fillStyle = "rgba(11, 77, 255, 0.82)";
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(wingW * 0.58, -3.5, wingW * 0.62, 6.4, -0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#FFF038";
    ctx.beginPath();
    ctx.ellipse(wingW * 0.45, 3.2, wingW * 0.42, 4.2, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = "#0F1B38";
  ctx.beginPath();
  ctx.ellipse(0, 0, 2.2, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function isCatInsideBoxLayer(cat) {
  const b = cat?.box;
  if (!b) return false;
  return Boolean(cat.inBox || b.phase === "inside" || (b.phase === "jumping" && b.jumpT >= 0.56));
}

export function applyBoxInteriorClip(ctx, box) {
  if (!box) return;
  const sx = box.sx || 1;
  const sy = box.sy || 1;
  const w = box.w * sx;
  const h = box.h * sy;
  const rimY = box.y - h * 0.68;
  const floorSafeY = box.y - Math.max(8, h * 0.14);
  const halfTop = w * 0.48;
  const halfBot = w * 0.42;

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(ctx.canvas.width, 0);
  ctx.lineTo(ctx.canvas.width, rimY);
  ctx.lineTo(box.x + halfTop, rimY);
  ctx.lineTo(box.x + halfBot, floorSafeY);
  ctx.lineTo(box.x - halfBot, floorSafeY);
  ctx.lineTo(box.x - halfTop, rimY);
  ctx.lineTo(0, rimY);
  ctx.closePath();
  ctx.clip();
}

export function drawBoxBack(ctx, box) {
  if (!box) return;
  const s = box.scale || 1;
  const sx = box.sx || 1;
  const sy = box.sy || 1;
  const w = box.w;
  const h = box.h;
  const lift = Math.max(0, (box.targetY ?? box.y) - box.y);
  const airFactor = Math.max(0.28, 1 - lift / 220);

  ctx.save();
  ctx.translate(box.x + 3 * s, (box.targetY ?? box.y) + 3 * s);
  ctx.scale(1, 0.23);
  const shR = w * 0.68 * (0.94 + (1 - airFactor) * 0.25);
  const sh = ctx.createRadialGradient(0, 0, shR * 0.14, 0, 0, shR);
  sh.addColorStop(0, `rgba(12, 24, 56, ${(0.28 * airFactor).toFixed(3)})`);
  sh.addColorStop(0.6, `rgba(15, 27, 56, ${(0.11 * airFactor).toFixed(3)})`);
  sh.addColorStop(1, "rgba(15, 27, 56, 0)");
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(0, 0, shR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(box.x, box.y);
  ctx.scale(sx, sy);

  const halfTop = w * 0.5;
  const halfBot = w * 0.44;
  const topY = -h;
  const rimY = -h * 0.66;
  const backFlapH = h * 0.24;

  ctx.save();
  ctx.shadowColor = "rgba(15, 27, 56, 0.18)";
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = Math.max(6, 7.5 * s);
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-halfTop - 13 * s, rimY + 6 * s);
  ctx.lineTo(-halfTop, rimY - 2 * s);
  ctx.lineTo(-halfTop + 4 * s, topY - backFlapH);
  ctx.lineTo(halfTop - 4 * s, topY - backFlapH);
  ctx.lineTo(halfTop, rimY - 2 * s);
  ctx.lineTo(halfTop + 13 * s, rimY + 6 * s);
  ctx.lineTo(halfTop + 8 * s, rimY + 17 * s);
  ctx.lineTo(halfBot, 0);
  ctx.lineTo(-halfBot, 0);
  ctx.lineTo(-halfTop - 8 * s, rimY + 17 * s);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();

  const flapGrad = ctx.createLinearGradient(0, topY - backFlapH, 0, topY);
  flapGrad.addColorStop(0, "#F0CE9D");
  flapGrad.addColorStop(1, "#D8AA72");
  ctx.fillStyle = flapGrad;
  ctx.strokeStyle = "#5B3B1A";
  ctx.lineWidth = 1.5 * s;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-halfTop + 2 * s, topY);
  ctx.lineTo(-halfTop + 6 * s, topY - backFlapH);
  ctx.lineTo(halfTop - 6 * s, topY - backFlapH);
  ctx.lineTo(halfTop - 2 * s, topY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const innerGrad = ctx.createLinearGradient(0, topY, 0, 0);
  innerGrad.addColorStop(0, "#9A6C3C");
  innerGrad.addColorStop(0.55, "#6E4924");
  innerGrad.addColorStop(1, "#4E3217");
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.moveTo(-halfTop + 1 * s, topY);
  ctx.lineTo(halfTop - 1 * s, topY);
  ctx.lineTo(halfBot, 0);
  ctx.lineTo(-halfBot, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "rgba(42, 24, 9, 0.35)";
  ctx.lineWidth = 1.1 * s;
  ctx.beginPath();
  ctx.moveTo(-halfTop + 11 * s, topY);
  ctx.lineTo(-halfBot + 9 * s, rimY + 10 * s);
  ctx.moveTo(halfTop - 11 * s, topY);
  ctx.lineTo(halfBot - 9 * s, rimY + 10 * s);
  ctx.stroke();

  ctx.restore();
}

export function drawBoxFront(ctx, box, coatOrAppearance = null, showRimPaws = false) {
  if (!box) return;
  const s = box.scale || 1;
  const sx = box.sx || 1;
  const sy = box.sy || 1;
  const w = box.w;
  const h = box.h;

  ctx.save();
  ctx.translate(box.x, box.y);
  ctx.scale(sx, sy);

  const halfTop = w * 0.5;
  const halfBot = w * 0.44;
  const rimY = -h * 0.66;
  const frontH = -rimY;

  ctx.strokeStyle = "#5B3B1A";
  ctx.lineWidth = 1.5 * s;
  ctx.lineJoin = "round";
  for (const dir of [-1, 1]) {
    ctx.fillStyle = dir < 0 ? "#EBC694" : "#DCAD73";
    ctx.beginPath();
    ctx.moveTo(dir * halfTop, rimY + 1 * s);
    ctx.lineTo(dir * (halfTop + 13 * s), rimY + 7 * s);
    ctx.lineTo(dir * (halfTop + 8 * s), rimY + 18 * s);
    ctx.lineTo(dir * (halfTop - 2 * s), rimY + 12 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const frontGrad = ctx.createLinearGradient(-halfTop, rimY, halfBot, 0);
  frontGrad.addColorStop(0, "#EFC893");
  frontGrad.addColorStop(0.55, "#DFAF75");
  frontGrad.addColorStop(1, "#C79256");
  ctx.fillStyle = frontGrad;
  ctx.beginPath();
  ctx.moveTo(-halfTop, rimY);
  ctx.lineTo(halfTop, rimY);
  ctx.lineTo(halfBot, 0);
  ctx.lineTo(-halfBot, 0);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.strokeStyle = "rgba(105, 65, 25, 0.065)";
  ctx.lineWidth = 1;
  for (let gx = -halfTop + 6; gx < halfTop; gx += 6.5 * s) {
    ctx.beginPath();
    ctx.moveTo(gx, rimY);
    ctx.lineTo(gx * 0.88, 0);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255, 250, 236, 0.55)";
  ctx.fillRect(-halfTop, rimY, w, 2.4 * s);
  ctx.restore();

  ctx.strokeStyle = "#5B3B1A";
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.moveTo(-halfTop, rimY);
  ctx.lineTo(halfTop, rimY);
  ctx.lineTo(halfBot, 0);
  ctx.lineTo(-halfBot, 0);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 240, 56, 0.88)";
  ctx.strokeStyle = "rgba(180, 148, 12, 0.45)";
  ctx.lineWidth = 0.9 * s;
  ctx.beginPath();
  ctx.roundRect(-17 * s, rimY - 1 * s, 34 * s, 9.5 * s, 2 * s);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#5B3B1A";
  ctx.font = `800 ${Math.max(8, Math.round(9.5 * s))}px ui-monospace, Consolas, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("MEOW BOX", 0, -frontH * 0.44);

  if (showRimPaws) {
    const coat = coatOrAppearance ? resolveCoat(coatOrAppearance) : resolveCoat("jerry_blue");
    const pawFill = coat.pattern === "tuxedo" || coat.pattern === "ginger_tabby" ? coat.secondary : coat.fur;
    for (const px of [-24 * s, 24 * s]) {
      ctx.save();
      ctx.translate(px, rimY + 1.5 * s);
      ctx.fillStyle = "rgba(91, 59, 26, 0.24)";
      ctx.beginPath();
      ctx.ellipse(0, 4.4 * s, 6.2 * s, 2.3 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pawFill;
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0.5 * s, 6.2 * s, 4.6 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fill();
      if (coat.innerStroke) {
        ctx.strokeStyle = coat.innerStroke;
        ctx.lineWidth = 1.15 * s;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

export function drawCatBubbleAndParticles(ctx, cat, proj) {
  if (cat.meowTimer > 0 && cat.meowBubble) {
    ctx.save();
    ctx.font = "700 11.5px system-ui, sans-serif";
    const tw = ctx.measureText(cat.meowBubble).width + 18;
    const hf = computeHeadFrame(proj);
    const bubbleOffset = hf.earDist + 30 * proj.scale;
    const topX = proj.head.x + hf.upX * bubbleOffset;
    const topY = proj.head.y + hf.upY * bubbleOffset;
    const bx = Math.max(tw * 0.5 + 8, Math.min(cat.w - tw * 0.5 - 8, topX));
    const by = Math.max(24, Math.min(topY, proj.head.y - 48 * proj.scale));
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#0F1B38";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(bx - tw / 2, by - 12, tw, 24, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#0F1B38";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(cat.meowBubble, bx, by);
    ctx.restore();
  } else if (cat.clip === "sleep") {
    const fy = (cat.time * 13) % 18;
    ctx.fillStyle = "rgba(11, 77, 255, 0.72)";
    ctx.font = "700 12px ui-monospace, monospace";
    ctx.fillText("z", proj.head.x + 12, proj.head.y - 14 - fy * 0.5);
    ctx.font = "700 15px ui-monospace, monospace";
    ctx.fillText("Z", proj.head.x + 21, proj.head.y - 25 - fy);
  }

  for (const pt of cat.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.translate(pt.x, pt.y);
    if (pt.kind === "crumb") {
      ctx.rotate(pt.life * 9);
      ctx.fillRect(-pt.size * 0.5, -pt.size * 0.5, pt.size, pt.size * 0.7);
    } else if (pt.kind === "star") {
      ctx.font = "700 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("✦", 0, 0);
    } else if (pt.kind === "heart") {
      ctx.font = "700 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("♥", 0, 0);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function renderStage(
  ctx,
  cat,
  { coatName = "jerry_blue", appearance = null, paintDoc = null, showBones = false, showSpotlight = true, baseScale = 1.54 } = {},
) {
  const clipMeta = CLIP_MAP[cat.clip] || CLIP_MAP.idle;
  const u = (cat.clipTime / clipMeta.duration) % 1;
  const userScale = appearance?.scale ?? 1;
  const bodyType = appearance?.bodyType ?? cat.bodyType ?? "standard";
  const proj = projectPose(cat.clip, u, cat.yaw, cat.x, cat.y, baseScale * userScale, cat.sx, cat.sy, cat.extraAirY, bodyType);

  ctx.clearRect(0, 0, cat.w, cat.h);
  ctx.save();
  if (cat.stageShake > 0.01) {
    const amp = cat.stageShake * 4.5;
    ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
  }

  if (showSpotlight) {
    ctx.save();
    ctx.translate(cat.w * 0.5, cat.h * 0.66);
    const spotRx = Math.min(220, cat.w * 0.34);
    ctx.scale(1, 60 / spotRx);
    const spotGrad = ctx.createRadialGradient(0, 0, spotRx * 0.15, 0, 0, spotRx);
    spotGrad.addColorStop(0, "rgba(255, 240, 56, 0.3)");
    spotGrad.addColorStop(0.7, "rgba(255, 240, 56, 0.14)");
    spotGrad.addColorStop(1, "rgba(255, 240, 56, 0)");
    ctx.fillStyle = spotGrad;
    ctx.beginPath();
    ctx.arc(0, 0, spotRx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawYarn(ctx, cat.yarn);

  const behindFront = isCatInsideBoxLayer(cat);
  if (cat.box) drawBoxBack(ctx, cat.box);
  if (cat.box && !behindFront) drawBoxFront(ctx, cat.box, appearance ?? coatName, false);

  const lookTarget = cat.butterfly
    ? { x: cat.butterfly.x, y: cat.butterfly.y }
    : cat.pointer.active
      ? { x: cat.pointer.x, y: cat.pointer.y }
      : null;
  const lookAngle = lookTarget ? Math.atan2(lookTarget.y - proj.head.y, lookTarget.x - proj.head.x) : null;

  ctx.save();
  if (cat.box && behindFront) applyBoxInteriorClip(ctx, cat.box);
  drawCosmicCat(ctx, proj, {
    coatName,
    appearance,
    paintDoc,
    showBones,
    hideShadow: Boolean(cat.inBox),
    time: cat.time,
    lookAngle,
  });
  ctx.restore();

  if (cat.box && behindFront) drawBoxFront(ctx, cat.box, appearance ?? coatName, Boolean(cat.inBox));
  drawButterfly(ctx, cat.butterfly, cat.time);
  drawTokenChip(ctx, cat.tokenChip);
  drawCatBubbleAndParticles(ctx, cat, proj);

  ctx.restore();
  return proj;
}
