// 管什麼：18 骨純白刀模貼紙 Canvas 2D 著色器，整合 8 款柔和斑紋、5 種外輪廓毛長／質感、6 款球面平衡眼型、四視圖精準貼圖與紙箱／蝴蝶／毛線球。
// 誰呼叫：companionRuntime.js、塗裝工作室 360° 預覽與展示頁。
// 關鍵數值：離屏畫布預設 320×320；白貼紙邊寬 3.4–4.1*s；球面眼位夾角 22° 確保 0°/30°/45°/90° 雙眼完全平衡不凸出臉頰。

import { CLIP_MAP } from "./clips.js";
import { COATS, drawCoatMarkings, resolveCoat } from "./coats.js";
import { applyMaterialOverlay, drawFurSilhouetteAttachments, getTailFurScale } from "./materials.js";
import { computeViewBlendWeights } from "./paintSystem.js";
import { projectPose } from "./rig.js";

export { COATS };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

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

function ensureOffscreen(size = 320, pixelRatio = 1) {
  if (typeof document === "undefined") return null;
  const pr = pixelRatio >= 1.5 ? 2 : 1;
  const phys = size * pr;
  if (!silCanvas || silCanvas.width !== phys) {
    const mk = () => {
      const c = document.createElement("canvas");
      c.width = phys;
      c.height = phys;
      const c2d = c.getContext("2d");
      if (c2d && pr !== 1) c2d.setTransform(pr, 0, 0, pr, 0, 0);
      return [c, c2d];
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

function drawTailRibbon(ctx, pts, scale, puff, color, tailFurScale = 1) {
  if (tailFurScale <= 1.02) {
    const baseR = (5.0 + puff * 3.8) * scale * tailFurScale;
    const tipR = (2.5 + puff * 2.6) * scale * tailFurScale;
    for (let i = 0; i < pts.length - 1; i += 1) {
      const t0 = i / (pts.length - 1);
      const t1 = (i + 1) / (pts.length - 1);
      capsule(ctx, pts[i], pts[i + 1], baseR * (1 - t0) + tipR * t0, baseR * (1 - t1) + tipR * t1, color);
    }
    return;
  }
  // 毛茸茸／蓬鬆長毛羽尾核心骨架：尾根收斂、中段自然澎潤、尾尖柔順聚攏
  const radiusAt = (t) => {
    const baseCore = (5.0 * (1 - t) + 2.6 * t) + puff * (3.8 * (1 - t) + 2.6 * t);
    const swell = (tailFurScale - 1) * (3.4 + 5.8 * Math.sin(Math.pow(t, 0.78) * Math.PI));
    return (baseCore + swell) * scale;
  };
  const subSteps = 2;
  const totalSegs = (pts.length - 1) * subSteps;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    for (let j = 0; j < subSteps; j += 1) {
      const f0 = j / subSteps;
      const f1 = (j + 1) / subSteps;
      const t0 = (i * subSteps + j) / totalSegs;
      const t1 = (i * subSteps + j + 1) / totalSegs;
      const p0 = { x: a.x + (b.x - a.x) * f0, y: a.y + (b.y - a.y) * f0 };
      const p1 = { x: a.x + (b.x - a.x) * f1, y: a.y + (b.y - a.y) * f1 };
      capsule(ctx, p0, p1, radiusAt(t0), radiusAt(t1), color);
    }
  }
}

function getAccessoryInk(coat) {
  return coat?.innerStroke || "#323D54";
}

function isDarkCoatFur(coat) {
  const hex = coat?.fur;
  if (typeof hex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(hex)) return false;
  const n = Number.parseInt(hex.slice(1), 16);
  const lum = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  return lum < 0.24;
}

function computeHaloAnchor(proj, headFrame, { earStyle = "classic", materialId = "short_fur", time = 0 } = {}) {
  const s = proj.scale;
  const earLenScale = earStyle === "plump" ? 0.84 : earStyle === "tall" ? 1.18 : 1.0;
  const furTipExtra = materialId === "long_fur" ? 5.6 * s : materialId === "fluffy" ? 2.4 * s : 0;
  const earTopDist = headFrame.earDist * earLenScale + (materialId === "long_fur" ? 4.2 * s : 0);
  const haloOffset = headFrame.earDist * earLenScale + 9.2 * s + furTipExtra + Math.sin(time * 3.1) * 1.15 * s;
  return {
    x: proj.head.x + headFrame.upX * haloOffset,
    y: proj.head.y + headFrame.upY * haloOffset,
    offset: haloOffset,
    earTopDist,
    clearance: haloOffset - earTopDist,
  };
}

function drawFourPointStar(ctx, x, y, r, color, strokeColor = null, strokeWidth = 0) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
  if (strokeColor && strokeWidth > 0) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.fill();
}

function drawHaloArc(ctx, hx, hy, rollAngle, s, time, coat, isFront) {
  const ink = getAccessoryInk(coat);
  const rx = 14.4 * s;
  const ry = 3.55 * s;
  const startA = isFront ? 0.06 * Math.PI : 1.04 * Math.PI;
  const endA = isFront ? 0.94 * Math.PI : 1.96 * Math.PI;

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(rollAngle - 0.1 + Math.sin(time * 2.1) * 0.042);
  ctx.lineCap = "round";

  // 1) 與貓咪一致的手繪深色細外框，讓純白貓／淺紙底上土星環依然立體清透不發虛
  ctx.save();
  ctx.globalAlpha = isFront ? 0.82 : 0.44;
  ctx.strokeStyle = ink;
  ctx.lineWidth = (isFront ? 3.5 : 2.7) * s;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, startA, endA);
  ctx.stroke();
  ctx.restore();

  // 2) 主色星環帶
  ctx.strokeStyle = isFront ? coat.halo : coat.haloBack;
  ctx.lineWidth = (isFront ? 1.95 : 1.45) * s;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, startA, endA);
  ctx.stroke();

  // 3) 前弧頂部絲滑柔白高光
  if (isFront) {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.68)";
    ctx.lineWidth = 0.72 * s;
    ctx.beginPath();
    ctx.ellipse(0, -0.35 * s, rx * 0.92, ry * 0.85, 0, 0.24 * Math.PI, 0.76 * Math.PI);
    ctx.stroke();
  }

  // 4) 環繞四芒星（帶細緻外框，白底黑底皆清晰閃亮）
  const satAngle = time * 2.2;
  const sinA = Math.sin(satAngle);
  if ((isFront && sinA >= 0) || (!isFront && sinA < 0)) {
    const sx = Math.cos(satAngle) * rx;
    const sy = sinA * ry;
    const starFill = coat.haloStar === "#FFFFFF" || coat.haloStar === "#FFF7CC" ? "#FFF275" : coat.haloStar;
    drawFourPointStar(ctx, sx, sy, 4.1 * s, starFill, ink, 1.05 * s);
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

// 球面透視雙眼平衡幾何計算（純函式，同時供渲染器與單元測試驗證 0°/30°/45°/90° 雙眼對稱與臉頰邊界防溢出）
const EYE_SURFACE_ALPHA = (22 * Math.PI) / 180;
const COS_EYE_ALPHA = Math.cos(EYE_SURFACE_ALPHA);
const SIN_EYE_ALPHA = Math.sin(EYE_SURFACE_ALPHA);

export function computeBalancedEyeGeometry(proj, headFrame, useSideCarvedMouth = false) {
  const s = proj.scale;
  const head3 = proj.pose.head;
  const yaw = proj.yaw;
  const eyeXOff = useSideCarvedMouth ? 10.2 : 11.4;
  const eyeLift = useSideCarvedMouth ? -3.4 : 0.4;
  const eyeZSpan = 6.2;

  const em = proj.pose.eyeMode;
  const isSurprised = em === "wide" || em === "fierce";
  const baseRx = (isSurprised ? 4.35 : 3.8) * s;
  const baseRy = (isSurprised ? 5.15 : 4.6) * s;

  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);

  const cosR = Math.cos(-headFrame.rollAngle);
  const sinR = Math.sin(-headFrame.rollAngle);
  const toHeadLocal = (pt) => {
    const dx = pt.x - proj.head.x;
    const dy = pt.y - proj.head.y;
    return { lx: dx * cosR - dy * sinR, ly: dx * sinR + dy * cosR };
  };
  const fromHeadLocal = (lx, ly) => {
    const c = Math.cos(headFrame.rollAngle);
    const sn = Math.sin(headFrame.rollAngle);
    return {
      x: proj.head.x + lx * c - ly * sn,
      y: proj.head.y + lx * sn + ly * c,
    };
  };

  const makeEye = (side) => {
    // side = -1 (貓左眼 z < 0), side = +1 (貓右眼 z > 0)
    const pt3 = { x: head3.x + eyeXOff, y: head3.y + eyeLift, z: side * eyeZSpan };
    const raw = proj.projectPoint(pt3);
    // 球面法線與相機深度軸點積（保證 90° 完全相等、45° 溫和自然縮窄、0° 近側眼飽滿遠側眼隱藏）
    const nDotV = COS_EYE_ALPHA * sinY + side * SIN_EYE_ALPHA * cosY;
    const visible = nDotV > 0.05 && raw.depth >= proj.head.depth - 1.4;
    const facingNorm = clamp((nDotV - 0.05) / 0.88, 0, 1);
    const wScale = 0.78 + 0.22 * Math.sqrt(facingNorm);
    const rx = baseRx * wScale;
    const ry = baseRy;
    const loc = toHeadLocal(raw);
    return {
      side,
      outerDir: -side, // 永遠指向該眼的眼尾／太陽穴側（90°、45°、0°、180° 幾何皆一致）
      raw,
      lx: loc.lx,
      ly: loc.ly,
      depth: raw.depth,
      nDotV,
      wScale,
      rx,
      ry,
      visible,
    };
  };

  const left = makeEye(-1);
  const right = makeEye(1);

  // 雙眼同時可見時，略微緩和俯角產生的左右眼高度斜差，避免 3/4 側面五官顯得歪斜
  if (left.visible && right.visible) {
    const avgLy = (left.ly + right.ly) * 0.5;
    left.ly = avgLy + (left.ly - avgLy) * 0.42;
    right.ly = avgLy + (right.ly - avgLy) * 0.42;
  }

  // 硬性臉頰內縮約束：確保任何角度的眼眶外緣永遠距頭輪廓內側保留 >= 2.5*s 絨毛餘裕，絕不凸出臉頰
  const clampEyeInsideCheek = (eye) => {
    const yNorm = clamp(eye.ly / (15.6 * s), -0.82, 0.82);
    const maxHeadX = 18.8 * s * Math.sqrt(Math.max(0.28, 1 - yNorm * yNorm));
    const safeLimit = Math.max(0, maxHeadX - eye.rx - 2.5 * s);
    let delta = 0;
    if (Math.abs(eye.lx) > safeLimit) {
      const clampedX = Math.sign(eye.lx) * safeLimit;
      delta = clampedX - eye.lx;
      eye.lx = clampedX;
    }
    return { delta, maxHeadX };
  };

  const cL = clampEyeInsideCheek(left);
  const cR = clampEyeInsideCheek(right);
  // 若遠側眼略向內收，將近側眼同方向微調 0.25 倍，維持自然眼距比例
  if (left.visible && right.visible) {
    if (cL.delta !== 0 && cR.delta === 0) right.lx += cL.delta * 0.25;
    else if (cR.delta !== 0 && cL.delta === 0) left.lx += cR.delta * 0.25;
  }

  const posL = fromHeadLocal(left.lx, left.ly);
  const posR = fromHeadLocal(right.lx, right.ly);
  left.x = posL.x;
  left.y = posL.y;
  right.x = posR.x;
  right.y = posR.y;
  left.headEdgeMargin = cL.maxHeadX - (Math.abs(left.lx) + left.rx);
  right.headEdgeMargin = cR.maxHeadX - (Math.abs(right.lx) + right.rx);

  let faceRoll = headFrame.rollAngle;
  if (left.visible && right.visible && Math.hypot(left.x - right.x, left.y - right.y) > 4 * s) {
    const rawRoll = Math.atan2(left.y - right.y, left.x - right.x);
    let diff = rawRoll - headFrame.rollAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    faceRoll = headFrame.rollAngle + clamp(diff, -0.09, 0.09);
  }

  return { left, right, faceRoll, baseRx, baseRy };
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

// 計算領結 3D 頸前掛點與透視參數（嚴守下巴下方安全間距，絕不碰嘴鼻）
function computeBowGeometry(proj, headFrame) {
  const s = proj.scale;
  const yaw = proj.yaw;
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const pose = proj.pose;

  // 正面／45°／正側面可見前胸蝴蝶結；背面顯示優雅貼頸後緞帶
  const isBack = sinY < -0.18;
  const frontPt = proj.projectPoint({ x: pose.chest.x + 8.8, y: pose.chest.y + 3.0, z: 0 });
  const backPt = proj.projectPoint({ x: pose.chest.x - 6.8, y: pose.chest.y - 1.2, z: 0 });

  // 下巴正下方硬性安全線：正面與側面穩掛於前胸頸窩處，與鼻嘴下巴皆留自然餘裕
  const frontBlend = clamp((sinY + 0.05) / 0.85, 0, 1);
  const chinSafeY = proj.head.y + (17.2 + frontBlend * 0.6) * s;
  const pawFloorLimit = Math.max(proj.pawFL.y, proj.pawFR.y) - 6.0 * s;
  const safeFrontY = clamp(Math.max(frontPt.y, chinSafeY), proj.head.y + 16.0 * s, Math.max(proj.head.y + 16.6 * s, pawFloorLimit));

  const frontScale = clamp(0.42 + Math.max(0, sinY) * 0.58, 0.42, 1);
  const sideRatio = Math.abs(cosY);
  const facingDir = cosY >= 0 ? 1 : -1;
  // 面對右（cosY>0）時，螢幕左側為近側胸內、右側為遠側胸外，透視自然縮放
  const nearW = 8.4 * s * (0.72 + 0.28 * frontScale);
  const farW = 8.4 * s * clamp(0.28 + Math.max(0, sinY) * 0.72, 0.28, 1);
  const leftWingW = facingDir > 0 ? nearW : farW;
  const rightWingW = facingDir > 0 ? farW : nearW;
  const wingH = 4.65 * s;

  return {
    isBack,
    x: isBack ? backPt.x : frontPt.x,
    y: isBack ? Math.max(backPt.y, proj.head.y + 13.8 * s) : safeFrontY,
    topEdgeY: (isBack ? Math.max(backPt.y, proj.head.y + 13.8 * s) : safeFrontY) - wingH,
    roll: headFrame.rollAngle * 0.55 - cosY * 0.1 * (1 - frontBlend * 0.6),
    leftWingW,
    rightWingW,
    wingH,
    knotRx: (2.75 - sideRatio * 0.35) * s,
    knotRy: 3.15 * s,
    frontScale,
    sideRatio,
    facingDir,
  };
}

function tracePlushBowWing(ctx, dir, w, h) {
  // 圓潤飽滿手繪布料蝴蝶結翼（絕非銳角三角形！）
  const xTip = dir * w;
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.24);
  ctx.bezierCurveTo(
    dir * w * 0.36,
    -h * 0.96,
    dir * w * 0.96,
    -h * 1.12,
    xTip,
    -h * 0.34,
  );
  ctx.bezierCurveTo(
    dir * w * 1.08,
    0,
    dir * w * 1.08,
    h * 0.08,
    xTip,
    h * 0.36,
  );
  ctx.bezierCurveTo(
    dir * w * 0.96,
    h * 1.12,
    dir * w * 0.36,
    h * 0.96,
    0,
    h * 0.24,
  );
  ctx.closePath();
}

function drawBowTie(ctx, proj, headFrame, coat, { stickerMaskOnly = false, stickerPad = 0 } = {}) {
  const s = proj.scale;
  const g = computeBowGeometry(proj, headFrame);
  const ink = getAccessoryInk(coat);
  const lineW = 1.42 * s;

  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(g.roll);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (g.isBack) {
    // 背面：優雅貼合後頸的細柔緞帶，乾淨收妥不穿幫
    const bandW = 11.4 * s;
    const bandH = 2.15 * s;
    const traceBand = () => {
      ctx.beginPath();
      ctx.moveTo(-bandW, -bandH * 0.6);
      ctx.quadraticCurveTo(0, bandH * 1.45, bandW, -bandH * 0.6);
      ctx.quadraticCurveTo(bandW + 0.6 * s, bandH * 0.85, bandW * 0.94, bandH * 1.15);
      ctx.quadraticCurveTo(0, bandH * 2.65, -bandW * 0.94, bandH * 1.15);
      ctx.quadraticCurveTo(-bandW - 0.6 * s, bandH * 0.85, -bandW, -bandH * 0.6);
      ctx.closePath();
    };
    if (stickerMaskOnly) {
      traceBand();
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = stickerPad * 2;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }
    traceBand();
    const bgGrad = ctx.createLinearGradient(0, -bandH, 0, bandH * 2.5);
    bgGrad.addColorStop(0, "#EE5A6C");
    bgGrad.addColorStop(1, "#C53045");
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineW * 0.92;
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (stickerMaskOnly) {
    // Pass 2 貼紙底層純白融合：只對超出貓體的邊緣補上一致白邊，前景絕不切白痕進毛皮！
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = stickerPad * 2 + lineW;
    tracePlushBowWing(ctx, -1, g.leftWingW, g.wingH);
    ctx.fill();
    ctx.stroke();
    tracePlushBowWing(ctx, 1, g.rightWingW, g.wingH);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-g.knotRx, -g.knotRy, g.knotRx * 2, g.knotRy * 2, g.knotRx * 0.85);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 1) 貼合毛皮的柔和接觸陰影（立體貼身感）
  ctx.save();
  ctx.fillStyle = "rgba(24, 28, 46, 0.16)";
  ctx.beginPath();
  ctx.ellipse(0, g.wingH * 0.56, (g.leftWingW + g.rightWingW) * 0.44, g.wingH * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2) 繪製遠側翼先、近側翼後（3/4 與側面立體前後遮擋精準）
  const wings = g.facingDir > 0
    ? [{ dir: 1, w: g.rightWingW, shade: 0.92 }, { dir: -1, w: g.leftWingW, shade: 1.0 }]
    : [{ dir: -1, w: g.leftWingW, shade: 0.92 }, { dir: 1, w: g.rightWingW, shade: 1.0 }];

  for (const wing of wings) {
    tracePlushBowWing(ctx, wing.dir, wing.w, g.wingH);
    const wGrad = ctx.createLinearGradient(0, -g.wingH, 0, g.wingH);
    wGrad.addColorStop(0, wing.shade < 1 ? "#E95365" : "#F66779");
    wGrad.addColorStop(0.56, wing.shade < 1 ? "#D3384D" : "#E24258");
    wGrad.addColorStop(1, "#B82A3F");
    ctx.fillStyle = wGrad;
    ctx.fill();

    // 柔暖緞面頂高光
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "rgba(255, 236, 238, 0.34)";
    ctx.beginPath();
    ctx.ellipse(wing.dir * wing.w * 0.5, -g.wingH * 0.42, wing.w * 0.38, g.wingH * 0.28, wing.dir * -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 布料收褶皺摺線（立體布質感）
    ctx.strokeStyle = "rgba(102, 22, 36, 0.52)";
    ctx.lineWidth = 0.92 * s;
    ctx.beginPath();
    ctx.moveTo(wing.dir * 1.4 * s, -0.55 * s);
    ctx.quadraticCurveTo(wing.dir * wing.w * 0.42, -1.35 * s, wing.dir * wing.w * 0.64, -0.8 * s);
    ctx.moveTo(wing.dir * 1.4 * s, 0.55 * s);
    ctx.quadraticCurveTo(wing.dir * wing.w * 0.42, 1.35 * s, wing.dir * wing.w * 0.64, 0.85 * s);
    ctx.stroke();

    // 與貓咪本體一致的手繪深色外框
    tracePlushBowWing(ctx, wing.dir, wing.w, g.wingH);
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineW;
    ctx.stroke();
  }

  // 3) 圓潤布料結心（搭配小暖金高光點與一致深色描邊）
  const kGrad = ctx.createRadialGradient(-0.7 * s, -1.1 * s, 0.4 * s, 0, 0, g.knotRy * 1.35);
  kGrad.addColorStop(0, "#FFE48A");
  kGrad.addColorStop(0.55, "#F9C449");
  kGrad.addColorStop(1, "#D89624");
  ctx.fillStyle = kGrad;
  ctx.beginPath();
  ctx.roundRect(-g.knotRx, -g.knotRy, g.knotRx * 2, g.knotRy * 2, g.knotRx * 0.82);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = lineW;
  ctx.stroke();

  // 小亮點
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.beginPath();
  ctx.arc(-g.knotRx * 0.28, -g.knotRy * 0.34, 0.78 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// 計算真 3D 環繞頸部圍巾幾何：依 3D 頸環座標投影切分為「後頸繞層（主體前繪製）」與「前頸貼合環繞層（主體後繪製）」＋側前頸結點自然下垂巾尾
function computeScarfGeometry(proj, headFrame, time) {
  const s = proj.scale;
  const pose = proj.pose;
  const yaw = proj.yaw;
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const absCos = Math.abs(cosY);
  const roundness = proj.bodyRoundness || 1;

  // 3D 頸環中心與傾斜軌道：前喉微低貼胸（嚴守下巴下方淨空 >=3*s）、後頸緊貼後腦勺輪廓至背頸外緣，360° 旋轉皆完全環繞絕不橫凸也不提前截斷
  const cx3 = pose.chest.x * 0.9 + pose.head.x * 0.1;
  const rx3 = 11.4 * roundness;
  const rz3 = 11.5 * roundness;
  const yFront = pose.head.y + 17.1;
  const yBack = pose.head.y + 14.0;
  const yMid = (yFront + yBack) * 0.5;
  const yTilt = (yFront - yBack) * 0.5;

  const centerPt = proj.projectPoint({ x: cx3, y: yMid, z: 0 });
  const centerDepth = centerPt.depth;

  // 取 32 個 3D 環點，依深度精準分出後頸繞層與前頸貼合層（交界微重疊確保 0 縫隙）
  const sampleRingPt = (theta) => {
    const c = Math.cos(theta);
    const sn = Math.sin(theta);
    const pt = proj.projectPoint({
      x: cx3 + c * rx3,
      y: yMid + c * yTilt,
      z: sn * rz3,
    });
    return { theta, x: pt.x, y: pt.y, depth: pt.depth, relDepth: pt.depth - centerDepth };
  };

  // 以相對深度找出環上最靠近鏡頭的角度 thetaFront，將環連續切為前弧 [-π/2, +π/2] 與後弧 [+π/2, +3π/2]
  const thetaFront = Math.atan2(rz3 * cosY, rx3 * sinY);
  const steps = 18;
  const overlap = 0.08;
  const buildArc = (startA, endA) => {
    const pts = [];
    for (let i = 0; i <= steps; i += 1) {
      const u = i / steps;
      const th = startA + (endA - startA) * u;
      pts.push(sampleRingPt(th));
    }
    return pts;
  };

  const frontArc = buildArc(thetaFront - Math.PI * 0.5 - overlap, thetaFront + Math.PI * 0.5 + overlap);
  const backArc = buildArc(thetaFront + Math.PI * 0.5 - overlap, thetaFront + Math.PI * 1.5 + overlap);

  const upX = headFrame.upX;
  const upY = headFrame.upY;
  const halfH = 3.05 * s;

  // 計算前弧上緣最高點（供防遮鼻嘴單元測試檢核，正面／45°／正側面皆留足呼吸淨空）
  const frontTopEdgeY = frontArc.reduce((best, pt) => Math.min(best, pt.y - halfH), Infinity);
  // 計算前弧 X 範圍（供 0° 正側面檢核絕無橫凸紅舌頭）
  let frontMinX = Infinity;
  let frontMaxX = -Infinity;
  for (const pt of frontArc) {
    if (pt.x < frontMinX) frontMinX = pt.x;
    if (pt.x > frontMaxX) frontMaxX = pt.x;
  }

  // 側前頸結點（固定在貓體右前胸 θ=+0.22π）：正面偏左胸微垂、45° 順肩垂、0° 貼胸自然下垂、背面 -90° 收在身後微露尾端！
  const knotTheta = 0.22 * Math.PI;
  const knot3 = {
    x: cx3 + Math.cos(knotTheta) * rx3,
    y: yMid + Math.cos(knotTheta) * yTilt + 1.1,
    z: Math.sin(knotTheta) * rz3,
  };
  const knotPt = proj.projectPoint(knot3);
  const knotRelDepth = knotPt.depth - centerDepth;
  const knotInFront = knotRelDepth >= -1.2;

  // 巾尾受重力順胸口自然向下垂墜，底部不超過腳掌地線
  const pawFloorY = Math.max(proj.pawFL.y, proj.pawFR.y, proj.pawBL.y, proj.pawBR.y);
  const sway = Math.sin(time * 2.8) * 1.1 * s;
  const rawLen = 9.2 * s;
  const maxDrop = Math.max(6.2 * s, pawFloorY - knotPt.y + 0.6 * s);
  const tailLen = Math.min(rawLen, maxDrop);
  // 側面微順胸口曲線略向身內貼合，背面略外探微露可愛條紋尾端
  const isBack = sinY < -0.25;
  const tailDriftX = isBack ? 5.6 * s : -cosY * 1.5 * s - sinY * 1.1 * s;

  return {
    frontArc,
    backArc,
    centerPt,
    centerDepth,
    upX,
    upY,
    halfH,
    topEdgeY: frontTopEdgeY,
    frontMinX,
    frontMaxX,
    knotPt,
    knotInFront,
    knotRelDepth,
    tailLen,
    tailDriftX,
    sway,
    isBack,
    sinY,
    cosY,
    absCos,
  };
}

function traceRibbonArc(ctx, arcPts, upX, upY, halfH, taperEnds = 0.72) {
  const n = arcPts.length;
  if (n < 2) return;
  const topPts = [];
  const botPts = [];
  for (let i = 0; i < n; i += 1) {
    const u = i / (n - 1);
    // 兩端貼進頸側輪廓時柔和微收（taperEnds），像真布料繞進貓頸兩側，絕不方塊橫截！
    const endBell = Math.sin(u * Math.PI);
    const h = halfH * (taperEnds + (1 - taperEnds) * Math.pow(endBell, 0.55));
    const p = arcPts[i];
    topPts.push({ x: p.x + upX * h, y: p.y + upY * h });
    botPts.push({ x: p.x - upX * h, y: p.y - upY * h });
  }

  ctx.beginPath();
  ctx.moveTo(topPts[0].x, topPts[0].y);
  for (let i = 1; i < n; i += 1) {
    const prev = topPts[i - 1];
    const cur = topPts[i];
    ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
  }
  ctx.lineTo(topPts[n - 1].x, topPts[n - 1].y);

  // 右端圓弧繞進頸邊
  const lastTop = topPts[n - 1];
  const lastBot = botPts[n - 1];
  const rMidX = (lastTop.x + lastBot.x) * 0.5;
  const rMidY = (lastTop.y + lastBot.y) * 0.5;
  const rTanX = arcPts[n - 1].x - arcPts[n - 2].x;
  const rTanY = arcPts[n - 1].y - arcPts[n - 2].y;
  const rLen = Math.hypot(rTanX, rTanY) || 1;
  ctx.quadraticCurveTo(rMidX + (rTanX / rLen) * halfH * 0.52, rMidY + (rTanY / rLen) * halfH * 0.52, lastBot.x, lastBot.y);

  for (let i = n - 2; i >= 0; i -= 1) {
    const prev = botPts[i + 1];
    const cur = botPts[i];
    ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
  }
  ctx.lineTo(botPts[0].x, botPts[0].y);

  // 左端圓弧繞進頸邊
  const firstTop = topPts[0];
  const firstBot = botPts[0];
  const lMidX = (firstTop.x + firstBot.x) * 0.5;
  const lMidY = (firstTop.y + firstBot.y) * 0.5;
  const lTanX = arcPts[0].x - arcPts[1].x;
  const lTanY = arcPts[0].y - arcPts[1].y;
  const lLen = Math.hypot(lTanX, lTanY) || 1;
  ctx.quadraticCurveTo(lMidX + (lTanX / lLen) * halfH * 0.52, lMidY + (lTanY / lLen) * halfH * 0.52, firstTop.x, firstTop.y);
  ctx.closePath();
}

function traceDrapingScarfTail(ctx, g, s) {
  const ax = g.knotPt.x;
  const ay = g.knotPt.y + g.halfH * 0.22;
  const len = g.tailLen;
  const wTop = 2.85 * s;
  const wBot = 3.55 * s;
  const bx = ax + g.tailDriftX + g.sway * 0.45;
  const by = ay + len;
  const midX = (ax + bx) * 0.5 + g.sway * 0.18;
  const midY = ay + len * 0.52;

  ctx.beginPath();
  ctx.moveTo(ax - wTop, ay - 0.5 * s);
  ctx.quadraticCurveTo(midX - wTop * 0.96, midY, bx - wBot, by - 0.4 * s);
  ctx.quadraticCurveTo(bx, by + 1.35 * s, bx + wBot, by - 0.4 * s);
  ctx.quadraticCurveTo(midX + wTop * 0.98, midY, ax + wTop, ay - 0.5 * s);
  ctx.closePath();

  return {
    stripe: {
      x1: bx - wBot * 0.92,
      y1: by - 2.3 * s,
      x2: bx + wBot * 0.92,
      y2: by - 2.3 * s,
    },
  };
}

function drawScarfTailPiece(ctx, g, s, ink, lineW, darker = false) {
  const tailMeta = traceDrapingScarfTail(ctx, g, s);
  const grad = ctx.createLinearGradient(g.knotPt.x, g.knotPt.y, g.knotPt.x, g.knotPt.y + g.tailLen + 2 * s);
  grad.addColorStop(0, darker ? "#C43045" : "#E4455A");
  grad.addColorStop(1, darker ? "#9A1F31" : "#BA293E");
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.strokeStyle = darker ? "#E6BC58" : "#FFD670";
  ctx.lineWidth = 1.65 * s;
  ctx.beginPath();
  ctx.moveTo(tailMeta.stripe.x1, tailMeta.stripe.y1);
  ctx.lineTo(tailMeta.stripe.x2, tailMeta.stripe.y2);
  ctx.stroke();

  // 垂墜柔光高光
  ctx.fillStyle = "rgba(255, 238, 240, 0.22)";
  ctx.beginPath();
  ctx.ellipse(g.knotPt.x + g.tailDriftX * 0.35 - 0.6 * s, g.knotPt.y + g.tailLen * 0.42, 1.3 * s, g.tailLen * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  traceDrapingScarfTail(ctx, g, s);
  ctx.strokeStyle = ink;
  ctx.lineWidth = lineW;
  ctx.stroke();
}

// 繪製真環繞 3D 圍巾：layer = "back"（頭胸主體前繪製後頸環與身後尾端）| "front"（主體後繪製前頸環、垂墜巾尾與摺結）| "both"（僅 Pass 2 白貼紙底層用）
function drawScarfLayer(ctx, proj, headFrame, coat, time, { layer = "front", stickerMaskOnly = false, stickerPad = 0 } = {}) {
  const s = proj.scale;
  const g = computeScarfGeometry(proj, headFrame, time);
  const ink = getAccessoryInk(coat);
  const lineW = 1.42 * s;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (stickerMaskOnly) {
    // Pass 2 貼紙外白底層融合：同時包覆後頸弧、前頸弧與自然下垂巾尾，0 割痕零缺角
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = stickerPad * 2 + lineW;
    traceRibbonArc(ctx, g.backArc, g.upX, g.upY, g.halfH, 0.72);
    ctx.fill();
    ctx.stroke();
    traceRibbonArc(ctx, g.frontArc, g.upX, g.upY, g.halfH, 0.74);
    ctx.fill();
    ctx.stroke();
    traceDrapingScarfTail(ctx, g, s);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (layer === "back") {
    // 1) 若巾尾位於貓體背面（如背面 -90° 或朝左 180°），先在後層繪製微露於身側的垂墜巾尾
    if (!g.knotInFront) {
      drawScarfTailPiece(ctx, g, s, ink, lineW, true);
    }

    // 2) 後頸繞層（略深暖紅以表現遠側遮陰立體感，自然繞入貓頸輪廓背後）
    traceRibbonArc(ctx, g.backArc, g.upX, g.upY, g.halfH * 0.96, 0.74);
    const backGrad = ctx.createLinearGradient(
      g.centerPt.x,
      g.centerPt.y - g.halfH * 2,
      g.centerPt.x,
      g.centerPt.y + g.halfH * 2,
    );
    backGrad.addColorStop(0, "#CF354A");
    backGrad.addColorStop(1, "#9B1F32");
    ctx.fillStyle = backGrad;
    ctx.fill();

    ctx.strokeStyle = ink;
    ctx.lineWidth = lineW * 0.94;
    ctx.stroke();
    ctx.restore();
    return;
  }

  // --- Front Layer（前頸貼合環繞層 ＋ 自然向下垂墜巾尾 ＋ 側前頸摺結） ---

  // 1) 貼合毛皮的柔和接觸陰影
  ctx.save();
  ctx.translate(0, 1.5 * s);
  traceRibbonArc(ctx, g.frontArc, g.upX, g.upY, g.halfH * 0.95, 0.7);
  ctx.fillStyle = "rgba(24, 28, 46, 0.16)";
  ctx.fill();
  ctx.restore();

  // 2) 巾尾位於前側時，先於主環下方繪製自然下垂胸口的針織巾尾
  if (g.knotInFront) {
    drawScarfTailPiece(ctx, g, s, ink, lineW, false);
  }

  // 3) 3D 貼合頸部針織主環（沿真實 3D 頸環平滑彎曲，兩端柔順收進貓體輪廓！）
  traceRibbonArc(ctx, g.frontArc, g.upX, g.upY, g.halfH, 0.74);
  const minY = g.topEdgeY;
  const maxY = g.topEdgeY + g.halfH * 3.2;
  const ringGrad = ctx.createLinearGradient(0, minY, 0, maxY);
  ringGrad.addColorStop(0, "#F56476");
  ringGrad.addColorStop(0.54, "#DF3F54");
  ringGrad.addColorStop(1, "#B5283D");
  ctx.fillStyle = ringGrad;
  ctx.fill();

  // 針織金條紋與柔亮高光（隨 3D 角度 θ 真正跟著圍巾旋轉！）
  ctx.save();
  ctx.clip();
  const stripeThetas = [-0.55 * Math.PI, -0.15 * Math.PI, 0.28 * Math.PI, 0.75 * Math.PI];
  ctx.strokeStyle = "#FFD670";
  ctx.lineWidth = 1.68 * s;
  for (const st of stripeThetas) {
    // 找離該條紋角最近的前弧點（僅在位於前弧內時繪製）
    let bestPt = null;
    let bestDiff = Infinity;
    for (const pt of g.frontArc) {
      const diff = Math.abs(Math.atan2(Math.sin(pt.theta - st), Math.cos(pt.theta - st)));
      if (diff < bestDiff) {
        bestDiff = diff;
        bestPt = pt;
      }
    }
    if (bestPt && bestDiff < 0.24) {
      ctx.beginPath();
      ctx.moveTo(bestPt.x + g.upX * (g.halfH * 1.25) - 0.5 * s, bestPt.y + g.upY * (g.halfH * 1.25));
      ctx.quadraticCurveTo(bestPt.x + 0.5 * s, bestPt.y, bestPt.x - g.upX * (g.halfH * 1.25) + 0.5 * s, bestPt.y - g.upY * (g.halfH * 1.25));
      ctx.stroke();
    }
  }

  // 沿前弧中段繪製溫潤針織頂高光與底摺紋
  ctx.strokeStyle = "rgba(255, 240, 242, 0.34)";
  ctx.lineWidth = 1.35 * s;
  ctx.beginPath();
  for (let i = 2; i < g.frontArc.length - 2; i += 1) {
    const pt = g.frontArc[i];
    const hx = pt.x + g.upX * (g.halfH * 0.42);
    const hy = pt.y + g.upY * (g.halfH * 0.42);
    if (i === 2) ctx.moveTo(hx, hy);
    else ctx.lineTo(hx, hy);
  }
  ctx.stroke();

  ctx.strokeStyle = "rgba(104, 20, 34, 0.26)";
  ctx.lineWidth = 0.85 * s;
  ctx.beginPath();
  for (let i = 2; i < g.frontArc.length - 2; i += 1) {
    const pt = g.frontArc[i];
    const lx = pt.x - g.upX * (g.halfH * 0.36);
    const ly = pt.y - g.upY * (g.halfH * 0.36);
    if (i === 2) ctx.moveTo(lx, ly);
    else ctx.lineTo(lx, ly);
  }
  ctx.stroke();
  ctx.restore();

  // 一致手繪深色圓潤描邊
  traceRibbonArc(ctx, g.frontArc, g.upX, g.upY, g.halfH, 0.74);
  ctx.strokeStyle = ink;
  ctx.lineWidth = lineW;
  ctx.stroke();

  // 4) 前側結點澎潤針織小摺結（銜接環體與自然垂墜巾尾）
  if (g.knotInFront) {
    ctx.fillStyle = "#EC5165";
    ctx.beginPath();
    ctx.ellipse(g.knotPt.x, g.knotPt.y + 0.5 * s, 3.15 * s, 2.45 * s, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineW * 0.92;
    ctx.stroke();
  }

  ctx.restore();
}

// 繪製與球面雙眼精準對齊的手繪酷墨鏡（圓潤波士頓框、一致深色描邊、鼻橋、鏡片反光與側面鏡腳，背面自動隱藏）
function drawSunglasses(ctx, eyeL, eyeR, faceRoll, proj, headFrame, coat) {
  const eyeLVis = eyeL.visible;
  const eyeRVis = eyeR.visible;
  if (!eyeLVis && !eyeRVis) return;

  const s = proj.scale;
  const ink = getAccessoryInk(coat);
  const darkFur = isDarkCoatFur(coat);
  const frameStroke = darkFur ? "#2A3248" : ink;
  const cosY = Math.cos(proj.yaw);
  const absCos = Math.abs(cosY);
  const facingDir = cosY >= 0 ? 1 : -1;

  const lensSpec = (eye) => {
    const rx = (eye.rx + 1.95 * s) * Math.max(0.86, eye.wScale);
    const ry = eye.ry + 1.15 * s;
    return { x: eye.x, y: eye.y, rx, ry, wScale: eye.wScale };
  };

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1) 45° 與正側面鏡腳（從近側鏡框外側上緣貼合太陽穴收至耳根前側，絕不飄浮出頭外！）
  if (absCos > 0.35) {
    const nearEye = facingDir > 0 ? (eyeRVis ? eyeR : eyeL) : (eyeLVis ? eyeL : eyeR);
    if (nearEye && nearEye.visible) {
      const sp = lensSpec(nearEye);
      const backDir = -facingDir;
      const cosR = Math.cos(faceRoll);
      const sinR = Math.sin(faceRoll);
      const startX = sp.x + (backDir * sp.rx * 0.88) * cosR - (-sp.ry * 0.28) * sinR;
      const startY = sp.y + (backDir * sp.rx * 0.88) * sinR + (-sp.ry * 0.28) * cosR;
      // 終點精準收於頭心偏後耳根前側（距頭心不超過 13.5*s，保證完全貼合臉側絕不穿出頭廓）
      const endX = proj.head.x + (backDir * (5.5 + absCos * 6.8) * s) * Math.cos(headFrame.rollAngle);
      const endY = proj.head.y - 3.6 * s;
      const ctrlX = (startX + endX) * 0.5;
      const ctrlY = Math.min(startY, endY) - 1.1 * s;

      ctx.strokeStyle = frameStroke;
      ctx.lineWidth = 2.0 * s;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
      ctx.stroke();

      if (darkFur) {
        ctx.strokeStyle = "rgba(244, 214, 134, 0.65)";
        ctx.lineWidth = 0.75 * s;
        ctx.stroke();
      }
    }
  }

  // 2) 鼻橋（雙眼皆可見時畫出微拱鼻橋，位置偏上讓開小粉鼻）
  if (eyeLVis && eyeRVis) {
    const spL = lensSpec(eyeL);
    const spR = lensSpec(eyeR);
    const midX = (spL.x + spR.x) * 0.5;
    const midY = (spL.y + spR.y) * 0.5;
    const dx = spR.x - spL.x;
    const dy = spR.y - spL.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;
    const upX = Math.sin(faceRoll);
    const upY = -Math.cos(faceRoll);
    const bridgeHalf = Math.max(1.2 * s, dist * 0.5 - Math.min(spL.rx, spR.rx) * 0.85);
    const p1x = midX - ux * bridgeHalf + upX * 1.2 * s;
    const p1y = midY - uy * bridgeHalf + upY * 1.2 * s;
    const p2x = midX + ux * bridgeHalf + upX * 1.2 * s;
    const p2y = midY + uy * bridgeHalf + upY * 1.2 * s;

    ctx.strokeStyle = frameStroke;
    ctx.lineWidth = 1.95 * s;
    ctx.beginPath();
    ctx.moveTo(p1x, p1y);
    ctx.quadraticCurveTo(midX + upX * 2.4 * s, midY + upY * 2.4 * s, p2x, p2y);
    ctx.stroke();

    if (darkFur) {
      ctx.strokeStyle = "rgba(244, 214, 134, 0.72)";
      ctx.lineWidth = 0.78 * s;
      ctx.stroke();
    }
  }

  // 3) 圓潤波士頓／微貓眼墨鏡片（依 3D 深度遠先近後繪製）
  const visibleEyes = [eyeL, eyeR].filter((e) => e.visible).sort((a, b) => a.depth - b.depth);
  for (const eye of visibleEyes) {
    const sp = lensSpec(eye);
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(faceRoll);

    const w = sp.rx;
    const h = sp.ry;
    const traceLens = () => {
      // 上緣俐落微弧、下緣圓潤飽滿的繪本風波士頓墨鏡框
      ctx.beginPath();
      ctx.moveTo(-w * 0.94, -h * 0.58);
      ctx.quadraticCurveTo(0, -h * 0.92, w * 0.94, -h * 0.58);
      ctx.bezierCurveTo(w * 1.08, -h * 0.25, w * 1.04, h * 0.84, 0, h * 0.96);
      ctx.bezierCurveTo(-w * 1.04, h * 0.84, -w * 1.08, -h * 0.25, -w * 0.94, -h * 0.58);
      ctx.closePath();
    };

    // 貼臉微柔陰影
    ctx.save();
    ctx.translate(0, 0.9 * s);
    traceLens();
    ctx.fillStyle = "rgba(15, 20, 36, 0.16)";
    ctx.fill();
    ctx.restore();

    // 煙藍深邃鏡片漸層
    traceLens();
    const lensGrad = ctx.createLinearGradient(-w * 0.5, -h, w * 0.5, h);
    lensGrad.addColorStop(0, "rgba(38, 50, 78, 0.92)");
    lensGrad.addColorStop(0.55, "rgba(21, 28, 46, 0.94)");
    lensGrad.addColorStop(1, "rgba(14, 19, 32, 0.96)");
    ctx.fillStyle = lensGrad;
    ctx.fill();

    // 鏡片斜向柔白反光條（clip 內零溢出）
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.44)";
    ctx.lineWidth = 1.55 * s;
    ctx.beginPath();
    ctx.moveTo(-w * 0.54, -h * 0.72);
    ctx.lineTo(-w * 0.05, h * 0.52);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 0.85 * s;
    ctx.beginPath();
    ctx.moveTo(-w * 0.08, -h * 0.76);
    ctx.lineTo(w * 0.34, h * 0.38);
    ctx.stroke();
    ctx.restore();

    // 一致深色圓潤鏡框外描邊（黑貓額外加極細暖金鑲邊確保立體清晰）
    traceLens();
    ctx.strokeStyle = frameStroke;
    ctx.lineWidth = 1.62 * s;
    ctx.stroke();

    if (darkFur) {
      ctx.strokeStyle = "rgba(244, 214, 134, 0.74)";
      ctx.lineWidth = 0.75 * s;
      ctx.stroke();
    }

    ctx.restore();
  }

  ctx.restore();
}

// 匯出純數學配件幾何檢核指標（供單元測試驗證圍巾／領結絕不蓋臉、光環絕不撞耳尖與長毛）
export function computeAccessoryMetrics(proj, appearance = {}) {
  const headFrame = computeHeadFrame(proj);
  const eyeGeom = computeBalancedEyeGeometry(proj, headFrame, false);
  const earStyle = appearance.earStyle || "classic";
  const materialId = appearance.material || "short_fur";
  const s = proj.scale;
  const downY = Math.cos(eyeGeom.faceRoll);
  const noseY = eyeGeom.left.visible && eyeGeom.right.visible
    ? (eyeGeom.left.y + eyeGeom.right.y) * 0.5 + downY * 2.5 * s
    : proj.head.y + 3.0 * s;
  const mouthY = noseY + 2.1 * s;
  const bow = computeBowGeometry(proj, headFrame);
  const scarf = computeScarfGeometry(proj, headFrame, 0);
  const halo = computeHaloAnchor(proj, headFrame, { earStyle, materialId, time: 0 });
  // 側面檢核：前頸環最前緣與胸膛外緣之差（<= 2.5*s 確保貼胸絕無紅條橫凸）
  const chestFrontEdgeX = proj.chest.x + (11.8 * (proj.bodyRoundness || 1)) * s;
  return {
    noseY,
    mouthY,
    bowTopY: bow.topEdgeY,
    bowClearanceFromMouth: bow.topEdgeY - mouthY,
    scarfTopY: scarf.topEdgeY,
    scarfClearanceFromMouth: scarf.topEdgeY - mouthY,
    scarfBackPointCount: scarf.backArc.length,
    scarfFrontPointCount: scarf.frontArc.length,
    scarfFrontProtrusionFromChest: scarf.frontMaxX - chestFrontEdgeX,
    scarfWrapsBehindNeck: scarf.backArc.some((pt) => pt.relDepth < -1.0) && scarf.frontArc.some((pt) => pt.relDepth > 1.0),
    haloClearanceFromEarTip: halo.clearance,
    haloY: halo.y,
  };
}

// 四視圖解剖分區來源座標（精準對齊新版圓滾滾萌貓 256×256 塗色本模板）
const VIEW_ZONE_RECTS = {
  front: {
    head: { sx: 68, sy: 16, sw: 120, sh: 124 },
    body: { sx: 66, sy: 124, sw: 124, sh: 104 },
    tail: { sx: 162, sy: 100, sw: 54, sh: 92 },
  },
  back: {
    head: { sx: 68, sy: 16, sw: 120, sh: 124 },
    body: { sx: 66, sy: 124, sw: 124, sh: 104 },
    // 避開背脊中線 (x=128)，只取右側捲尾區，避免背面中央圖案重覆投影到尾巴
    tail: { sx: 148, sy: 72, sw: 54, sh: 112 },
  },
  right: {
    head: { sx: 114, sy: 16, sw: 108, sh: 122 },
    body: { sx: 48, sy: 118, sw: 132, sh: 108 },
    tail: { sx: 24, sy: 58, sw: 58, sh: 108 },
  },
  left: {
    head: { sx: 34, sy: 16, sw: 108, sh: 122 },
    body: { sx: 76, sy: 118, sw: 132, sh: 108 },
    tail: { sx: 174, sy: 58, sw: 58, sh: 108 },
  },
};

function resolveFeatherRightHeavy(secId, blend, yaw) {
  if (secId === "front") return blend.horizontalBias >= 0;
  if (secId === "back") return blend.horizontalBias < 0;
  if (secId === "right") return Math.sin(yaw) < 0;
  return Math.sin(yaw) >= 0;
}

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
    targetCtx.drawImage(blendCanvasLocal, 0, 0, size, size);
    targetCtx.restore();
  }
}

function composePaintedSilhouette(
  off,
  paintDoc,
  L,
  proj,
  coat,
  earStyle,
  headFrame,
  facingDir,
  jawOpen,
  useSideCarvedMouth,
  materialId,
  materialStrength,
) {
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
  const tailFurScale = getTailFurScale(materialId, materialStrength);
  const blend = computeViewBlendWeights(proj.yaw);

  // 1. 尾巴分區（含長毛／毛茸茸尾巴輪廓）
  tailX.clearRect(0, 0, size, size);
  drawTailRibbon(tailX, L.tail, s, proj.pose.tailPuff, coat.fur, tailFurScale);
  drawFurSilhouetteAttachments(tailX, { materialId, strength: materialStrength, L, proj, coat, earStyle, headFrame, zone: "tail" });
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
  const tPad = 14 * s * tailFurScale;
  drawZonePainted(
    tailX,
    paintDoc,
    blend,
    "tail",
    {
      x: tMinX - tPad,
      y: tMinY - tPad,
      w: Math.max(24, tMaxX - tMinX + tPad * 2),
      h: Math.max(24, tMaxY - tMinY + tPad * 2),
    },
    size,
    proj,
    bc,
    bctx,
  );

  // 2. 軀幹與四肢分區（含圍脖／背毛輪廓）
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
  drawFurSilhouetteAttachments(bodyX, { materialId, strength: materialStrength, L, proj, coat, earStyle, headFrame, zone: "body" });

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
      x: bMinX - 3 * s,
      y: bMinY - 3 * s,
      w: Math.max(24, bMaxX - bMinX + 6 * s),
      h: Math.max(24, bMaxY - bMinY + 6 * s),
    },
    size,
    proj,
    bc,
    bctx,
  );

  // 3. 頭部與雙耳分區（含頰毛與耳尖聰明毛）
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
  drawFurSilhouetteAttachments(headX, { materialId, strength: materialStrength, L, proj, coat, earStyle, headFrame, zone: "head" });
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

  // 4. 依 3D 深度組裝三分區至 sctx
  sctx.clearRect(0, 0, size, size);
  const layers = [
    { z: L.tail[2].depth - 2, canvas: tailC },
    { z: (L.pelvis.depth + L.chest.depth) * 0.5, canvas: bodyC },
    { z: L.head.depth + 2, canvas: headC },
  ];
  layers.sort((a, b) => a.z - b.z);
  for (const layer of layers) {
    sctx.drawImage(layer.canvas, 0, 0, size, size);
  }
}

// 繪製單一隻眼睛（支援 6 款眼型 ＋ 全動態表情覆寫，等寬筆畫＋等高垂直比例＋零疊加衝突）
function renderSingleEye(ctx, eye, { faceStyle, faceRoll, em, s, coat, isCosmicRingEye, accessory, time, lookAngle }) {
  if (!eye.visible) return;
  const { rx, ry, wScale, outerDir } = eye;
  const wearsVisor = em === "glasses";
  const wearsShades = accessory === "glasses" && !wearsVisor;
  const isSurprised = em === "wide" || em === "fierce";
  const inkStroke = isCosmicRingEye ? coat.eyeStroke : coat.pupil;

  ctx.save();
  ctx.translate(eye.x, eye.y);
  ctx.rotate(faceRoll);

  const lx = lookAngle !== null ? Math.cos(lookAngle - faceRoll) * 0.95 * s * wScale : 0;
  const ly = lookAngle !== null ? Math.sin(lookAngle - faceRoll) * 0.85 * s : 0;

  // --- 動態表情覆寫層（blink / sleep / happy / dizzy 優先，確保任何眼型進入待機表情都自然無雙重眼疊加） ---
  if (em === "blink" || em === "sleep") {
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = (faceStyle === "ditto" ? 1.75 : 1.95) * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (faceStyle === "ditto") {
      ctx.moveTo(-2.5 * s * wScale, 0.2 * s);
      ctx.quadraticCurveTo(0, 1.3 * s, 2.5 * s * wScale, 0.2 * s);
    } else {
      ctx.moveTo(-3.3 * s * wScale, 0.1 * s);
      ctx.quadraticCurveTo(0, 3.0 * s, 3.3 * s * wScale, 0.1 * s);
    }
    ctx.stroke();
  } else if (em === "happy") {
    // 飽滿溫柔笑彎月牙（嚕頭呼嚕／吐司趴／洗臉／打哈欠皆自然融合）
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = 2.05 * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-3.4 * s * wScale, 1.35 * s);
    ctx.quadraticCurveTo(0, -2.65 * s, 3.4 * s * wScale, 1.35 * s);
    ctx.stroke();
  } else if (em === "dizzy") {
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = 1.65 * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, 3.5 * s * wScale, time * 8, time * 8 + Math.PI * 1.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 1.6 * s * wScale, -time * 8, -time * 8 + Math.PI * 1.5);
    ctx.stroke();
  } else if (faceStyle === "ditto") {
    // 2) 呆萌豆豆眼（遇嚇一跳放大為超萌驚訝豆豆）
    const rScale = isSurprised ? 1.24 : 1.0;
    ctx.fillStyle = isCosmicRingEye ? coat.eyeSolid : coat.pupil;
    ctx.beginPath();
    ctx.ellipse(0, 0, 2.15 * s * wScale * rScale, 2.25 * s * rScale, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (faceStyle === "crescent" && !isSurprised) {
    // 4) 笑彎月牙（飽滿豐潤開心彎月弧，一眼傳遞治癒微笑感）
    const hw = 4.15 * s * wScale;
    ctx.fillStyle = inkStroke;
    ctx.beginPath();
    ctx.moveTo(-hw, 1.85 * s);
    ctx.quadraticCurveTo(0, -4.15 * s, hw, 1.85 * s);
    ctx.quadraticCurveTo(hw * 0.74, 2.55 * s, hw * 0.54, 1.55 * s);
    ctx.quadraticCurveTo(0, -1.65 * s, -hw * 0.54, 1.55 * s);
    ctx.quadraticCurveTo(-hw * 0.74, 2.55 * s, -hw, 1.85 * s);
    ctx.closePath();
    ctx.fill();
  } else if (faceStyle === "sleepy" && !isSurprised) {
    // 3) 慵懶半瞇（溫柔微垂上眼皮裁切半圓寶石眼＋柔光，通用全部花色與自訂塗色不穿幫）
    const lidY = -0.95 * s;
    const lidDropOuter = 0.35 * s;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-rx * 1.25, lidY - outerDir * lidDropOuter * 0.25);
    ctx.quadraticCurveTo(0, lidY + 0.5 * s, rx * 1.25, lidY + outerDir * lidDropOuter * 0.5);
    ctx.lineTo(rx * 1.35, ry * 1.4);
    ctx.lineTo(-rx * 1.35, ry * 1.4);
    ctx.closePath();
    ctx.clip();

    if (isCosmicRingEye) {
      ctx.fillStyle = coat.eyeFill;
      ctx.strokeStyle = coat.eyeStroke;
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0.2 * s, rx, ry * 0.94, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = coat.eyeSolid;
      ctx.beginPath();
      ctx.ellipse(0, 0.2 * s, rx, ry * 0.94, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(18, 22, 34, 0.42)";
      ctx.lineWidth = 0.85 * s;
      ctx.stroke();

      ctx.fillStyle = coat.pupil;
      ctx.beginPath();
      ctx.ellipse(lx * 0.4, ly * 0.3 + 0.45 * s, 1.55 * s * wScale, 2.25 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.beginPath();
      ctx.arc(-0.9 * s * wScale, 0.4 * s, 0.92 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 絲滑溫柔上眼瞼弧線（等粗不隨側面變細）
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = 1.75 * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-rx * 1.05, lidY - outerDir * 0.12 * s);
    ctx.quadraticCurveTo(0, lidY + 0.65 * s, rx * 1.05, lidY + outerDir * 0.36 * s);
    ctx.stroke();
  } else if (faceStyle === "sparkle") {
    // 5) 星星水汪（水潤深邃大圓瞳＋亮澄下緣月牙反光＋高辨識度純白四芒星高光）
    const srx = rx * 1.08;
    const sry = ry * 1.07;
    ctx.save();
    ctx.shadowColor = coat.eyeGlow;
    ctx.shadowBlur = 4.2 * s;
    ctx.fillStyle = isCosmicRingEye ? coat.eyeFill : coat.eyeSolid;
    ctx.beginPath();
    ctx.ellipse(0, 0, srx, sry, 0, 0, Math.PI * 2);
    ctx.fill();
    if (isCosmicRingEye) {
      ctx.strokeStyle = coat.eyeStroke;
      ctx.lineWidth = 1.8 * s;
      ctx.stroke();
    }
    ctx.restore();

    if (!isCosmicRingEye) {
      ctx.strokeStyle = "rgba(18, 22, 34, 0.45)";
      ctx.lineWidth = 0.85 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, srx, sry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 深邃大水汪汪圓瞳（襯托純白四芒星清晰閃耀）
      ctx.fillStyle = coat.pupil;
      ctx.beginPath();
      ctx.ellipse(lx * 0.4, ly * 0.35 - 0.15 * s, (isSurprised ? 2.4 : 2.65) * s * wScale, (isSurprised ? 2.95 : 3.25) * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // 下緣水光柔亮新月反光弧
      ctx.strokeStyle = "rgba(255, 250, 225, 0.82)";
      ctx.lineWidth = 1.3 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, 0.45 * s, Math.min(srx, sry) * 0.66, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }

    // 清晰亮眼四芒星主高光＋右下微星點
    drawFourPointStar(ctx, lx * 0.25 - 0.65 * s * wScale, ly * 0.25 - 1.35 * s, 2.45 * s, "#FFFFFF");
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(lx * 0.25 + 1.25 * s * wScale, ly * 0.25 + 1.4 * s, 0.72 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (faceStyle === "cool") {
    // 6) 微挑酷眼（飽滿清透微傾貓眼虹膜＋眼尾優雅俐落上挑眼線＋貓咪豎瞳，酷又可愛不瞇成細縫）
    const tilt = outerDir * -0.14;
    ctx.save();
    ctx.rotate(tilt);

    const crx = rx * 1.04;
    const cry = ry * (isSurprised ? 1.02 : 0.94);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-crx * 1.04, 0.15 * s);
    ctx.quadraticCurveTo(0, -cry * 1.02, crx * 1.04, -0.35 * s);
    ctx.quadraticCurveTo(crx * 0.18, cry * 1.28, -crx * 1.04, 0.15 * s);
    ctx.closePath();
    ctx.fillStyle = isCosmicRingEye ? coat.eyeFill : coat.eyeSolid;
    ctx.fill();
    ctx.clip();

    if (!isCosmicRingEye) {
      ctx.fillStyle = coat.pupil;
      ctx.beginPath();
      ctx.ellipse(lx * 0.4, ly * 0.3 + 0.1 * s, (isSurprised ? 1.55 : 1.28) * s * wScale, cry * 0.76, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(lx * 0.25 - outerDir * 0.85 * s * wScale, ly * 0.25 - 1.15 * s, 1.08 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 下眼緣微細勾勒，襯出清透虹膜
    ctx.strokeStyle = isCosmicRingEye ? coat.eyeStroke : "rgba(18, 22, 34, 0.44)";
    ctx.lineWidth = (isCosmicRingEye ? 1.3 : 0.9) * s;
    ctx.beginPath();
    ctx.moveTo(-crx * 0.98, 0.2 * s);
    ctx.quadraticCurveTo(crx * 0.16, cry * 1.24, crx * 0.96, -0.25 * s);
    ctx.stroke();

    // 俐落微挑貓眼上眼線＋眼尾小鉤（等寬精緻）
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = 1.85 * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-crx * 1.04, 0.12 * s);
    ctx.quadraticCurveTo(0, -cry * 1.02, crx * 1.02, -0.35 * s);
    ctx.lineTo(crx * 1.02 + outerDir * 1.6 * s * wScale, -1.15 * s);
    ctx.stroke();
    ctx.restore();
  } else {
    // 1) 經典亮眼（star — 圓潤大寶石眼＋大小雙高光，最討喜招牌款）
    if (isCosmicRingEye && !isSurprised) {
      ctx.save();
      ctx.shadowColor = coat.eyeGlow;
      ctx.shadowBlur = 4.5 * s;
      ctx.fillStyle = coat.eyeFill;
      ctx.strokeStyle = coat.eyeStroke;
      ctx.lineWidth = 1.9 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = coat.eyeStroke;
      ctx.beginPath();
      ctx.arc(lx * 0.75 + 0.4 * s * wScale, ly * 0.75 - 1.25 * s, 1.05 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.shadowColor = coat.eyeGlow;
      ctx.shadowBlur = 3.2 * s;
      ctx.fillStyle = coat.eyeSolid;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = "rgba(18, 22, 34, 0.46)";
      ctx.lineWidth = 0.85 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = coat.pupil;
      ctx.beginPath();
      ctx.ellipse(lx * 0.5, ly * 0.45, (isSurprised ? 1.7 : 1.65) * s * wScale, (isSurprised ? 2.55 : 2.55) * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // 大小雙純白高光（保持圓形不壓扁，閃亮透徹）
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(lx * 0.32 - 0.9 * s * wScale, ly * 0.32 - 1.6 * s, 1.22 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(lx * 0.32 + 0.85 * s * wScale, ly * 0.32 + 1.35 * s, 0.55 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 眼鏡查庫青藍掃描框覆蓋（酷墨鏡配件已升級由 drawSunglasses 統一繪製）
  if (wearsVisor) {
    ctx.strokeStyle = "#38BDF8";
    ctx.lineWidth = 1.9 * s;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx + 2.2 * s * wScale, ry + 1.6 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCosmicCat(
  ctx,
  proj,
  { coatName = "jerry_blue", appearance = null, paintDoc = null, showBones = false, hideShadow = false, time = 0, lookAngle = null, pawSync = null } = {},
) {
  const coat = appearance ? resolveCoat(appearance) : resolveCoat(coatName);
  const effectiveCoatId = appearance?.coat ?? coatName;
  const syncMood = pawSync?.active ? pawSync.mood : null;
  const faceStyle = syncMood === "claw" ? "cool" : (appearance?.faceStyle ?? "star");
  const accessory = appearance?.accessory ?? "none";
  const earStyle = appearance?.earStyle ?? "classic";
  const materialId = appearance?.material ?? "short_fur";
  const materialStrength = appearance?.materialStrength ?? null;
  const usePaint = Boolean(paintDoc && paintDoc.hasCustomEdits && appearance?.paintEnabled !== false);
  const s = proj.scale;
  const roundness = proj.bodyRoundness || 1;
  const pawRadScale = proj.bodyType === "munchkin" ? 0.94 : 1;
  const tailFurScale = getTailFurScale(materialId, materialStrength);

  let offPixelRatio = 1;
  if (typeof ctx.getTransform === "function") {
    const tr = ctx.getTransform();
    offPixelRatio = Math.hypot(tr.a, tr.b) >= 1.5 ? 2 : 1;
  }
  const off = ensureOffscreen(320, offPixelRatio);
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

  // --- Pass 1：離屏融合成 18 骨有機剪影（含毛茸茸／蓬鬆長毛外輪廓毛簇！） ---
  if (usePaint) {
    composePaintedSilhouette(
      off,
      paintDoc,
      L,
      proj,
      coat,
      earStyle,
      headFrame,
      facingDir,
      jawOpen,
      useSideCarvedMouth,
      materialId,
      materialStrength,
    );
  } else {
    sctx.clearRect(0, 0, size, size);
    const parts = [
      {
        z: L.tail[2].depth - 2,
        draw: () => {
          drawTailRibbon(sctx, L.tail, s, proj.pose.tailPuff, coat.fur, tailFurScale);
          drawFurSilhouetteAttachments(sctx, { materialId, strength: materialStrength, L, proj, coat, earStyle, headFrame, zone: "tail" });
        },
      },
      { z: L.pawBL.depth, draw: () => capsule(sctx, L.hipBL, L.pawBL, (5.8 + plump * 1.4) * s * pawRadScale, 4.3 * s * pawRadScale, coat.fur) },
      { z: L.pawBR.depth, draw: () => capsule(sctx, L.hipBR, L.pawBR, (5.8 + plump * 1.4) * s * pawRadScale, 4.3 * s * pawRadScale, coat.fur) },
      { z: L.pelvis.depth, draw: () => capsule(sctx, L.pelvis, L.spine, (12.2 + plump * 3.0) * s * roundness, (11.5 + plump * 1.4) * s * roundness, coat.fur) },
      { z: L.chest.depth, draw: () => capsule(sctx, L.spine, L.chest, (11.5 + plump * 1.2) * s * roundness, (11.8 + plump * 0.6) * s * roundness, coat.fur) },
      {
        z: L.neck.depth,
        draw: () => {
          capsule(sctx, L.chest, L.head, 9.8 * s * roundness, 9.6 * s, coat.fur);
          drawFurSilhouetteAttachments(sctx, { materialId, strength: materialStrength, L, proj, coat, earStyle, headFrame, zone: "body" });
        },
      },
      { z: L.pawFL.depth, draw: () => capsule(sctx, L.shoulderFL, L.pawFL, 5.2 * s * pawRadScale, 4.1 * s * pawRadScale, coat.fur) },
      { z: L.pawFR.depth, draw: () => capsule(sctx, L.shoulderFR, L.pawFR, 5.2 * s * pawRadScale, 4.1 * s * pawRadScale, coat.fur) },
      {
        z: L.head.depth + 2,
        draw: () => {
          const sinY = Math.sin(proj.yaw);
          const cosY = Math.cos(proj.yaw);
          // 正面與 3/4 側面雙耳露柔粉內耳；正側面僅讓面向鏡頭的近側耳露內耳，避免遠側耳內粉穿幫
          const showInnerL = sinY > 0.14 || (sinY > -0.06 && cosY < -0.2);
          const showInnerR = sinY > 0.14 || (sinY > -0.06 && cosY > 0.2);
          drawPlushCatEar(sctx, L.head, L.earL, s, coat.fur, earStyle, showInnerL ? coat.earInner : null);
          drawPlushCatEar(sctx, L.head, L.earR, s, coat.fur, earStyle, showInnerR ? coat.earInner : null);
          sctx.fillStyle = coat.fur;
          sctx.save();
          sctx.translate(L.head.x, L.head.y);
          sctx.rotate(headFrame.rollAngle);
          sctx.beginPath();
          sctx.ellipse(0, 0, 18.8 * s, 15.6 * s, 0, 0, Math.PI * 2);
          sctx.fill();
          sctx.restore();
          drawFurSilhouetteAttachments(sctx, { materialId, strength: materialStrength, L, proj, coat, earStyle, headFrame, zone: "head" });
        },
      },
    ];
    parts.sort((a, b) => a.z - b.z);
    for (const part of parts) part.draw();

    if (useSideCarvedMouth) {
      carveSideMouth(sctx, L.head, headFrame.rollAngle, facingDir, jawOpen, s);
    }

    sctx.save();
    sctx.globalCompositeOperation = "source-atop";
    sctx.globalAlpha = 0.82;
    const baseRimGrad = sctx.createRadialGradient(L.head.x - 5 * s, L.head.y - 13 * s, 3, L.chest.x, L.chest.y, 58 * s);
    baseRimGrad.addColorStop(0, coat.furRim);
    baseRimGrad.addColorStop(1, coat.furRimEnd);
    sctx.fillStyle = baseRimGrad;
    sctx.fillRect(0, 0, size, size);
    sctx.restore();

    drawCoatMarkings(sctx, L, proj, coat, s, time, projectLocal);
  }

  // 柔和頂光與輕盈落地體積陰影（淡化底線陰影，杜絕肚底暗環鏡像感）
  sctx.save();
  sctx.globalCompositeOperation = "source-atop";
  sctx.globalAlpha = usePaint ? 0.34 : 0.22;
  const topSheen = sctx.createRadialGradient(L.head.x - 6 * s, L.head.y - 14 * s, 3, L.chest.x, L.chest.y, 56 * s);
  topSheen.addColorStop(0, "rgba(255, 255, 255, 0.85)");
  topSheen.addColorStop(1, "rgba(255, 255, 255, 0)");
  sctx.fillStyle = topSheen;
  sctx.fillRect(0, 0, size, size);

  if (coat.furShade) {
    sctx.globalAlpha = usePaint ? 0.42 : 0.62;
    const shadeGrad = sctx.createLinearGradient(0, L.spine.y - 2 * s, 0, cy + 8 * s);
    shadeGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
    shadeGrad.addColorStop(0.68, "rgba(0, 0, 0, 0)");
    shadeGrad.addColorStop(1, coat.furShade);
    sctx.fillStyle = shadeGrad;
    sctx.fillRect(0, 0, size, size);
  }
  sctx.restore();

  // ③ 5 種毛質內部紋理疊層（short_fur / fluffy / long_fur / stardust / knit，含側面 3 字毛絨線條）
  applyMaterialOverlay(sctx, { materialId, strength: materialStrength, L, proj, coat, headFrame, size, time });

  // --- Pass 2：零陰影合成 100% 銳利實心純白刀模貼紙圖層（24 向細密包邊，完美貼合尖瓣毛流與延伸配件零鋸齒） ---
  mctx.clearRect(0, 0, size, size);
  mctx.drawImage(sc, 0, 0, size, size);
  mctx.globalCompositeOperation = "source-in";
  mctx.fillStyle = "#FFFFFF";
  mctx.fillRect(0, 0, size, size);
  mctx.globalCompositeOperation = "source-over";

  const stickerBorder = Math.max(3.4, 4.1 * s);
  const drawX = ox - cx;
  const drawY = oy - cy;

  stctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 24; i += 1) {
    const ang = (Math.PI * 2 * i) / 24;
    stctx.drawImage(mc, Math.cos(ang) * stickerBorder, Math.sin(ang) * stickerBorder, size, size);
  }
  stctx.drawImage(mc, 0, 0, size, size);

  // 將超出貓咪輪廓的配件（領結／真環繞 3D 圍巾與巾尾）一併融合進純白刀模貼紙底層，消除毛皮白割痕同時維持完整白邊貼紙感！
  if (accessory === "bow" || accessory === "scarf") {
    stctx.save();
    stctx.translate(-drawX, -drawY);
    if (accessory === "bow") {
      drawBowTie(stctx, proj, headFrame, coat, { stickerMaskOnly: true, stickerPad: stickerBorder });
    } else if (accessory === "scarf") {
      drawScarfLayer(stctx, proj, headFrame, coat, time, { layer: "both", stickerMaskOnly: true, stickerPad: stickerBorder });
    }
    stctx.restore();
  }

  ctx.save();
  if (!hideShadow) drawGroundShadow(ctx, proj, ox, oy);

  // 肉球揉捏／開花同步呼嚕暖光環（畫於活貓背後，溫潤強化同步連結感）
  if (syncMood === "bloom" || (syncMood === "squish" && (pawSync?.pressure || 0) > 0.25)) {
    const auraAlpha = syncMood === "bloom" ? 0.36 : 0.24 * Math.max(0.5, pawSync?.pressure || 0);
    const auraR = (syncMood === "bloom" ? 48 : 42) * s;
    const aura = ctx.createRadialGradient(proj.chest.x, proj.chest.y - 8 * s, 6 * s, proj.chest.x, proj.chest.y - 8 * s, auraR);
    aura.addColorStop(0, `rgba(255, 162, 194, ${auraAlpha.toFixed(3)})`);
    aura.addColorStop(0.65, `rgba(255, 220, 174, ${(auraAlpha * 0.45).toFixed(3)})`);
    aura.addColorStop(1, "rgba(255, 210, 220, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(proj.chest.x, proj.chest.y - 8 * s, auraR, 0, Math.PI * 2);
    ctx.fill();
  }

  const haloPos = computeHaloAnchor(proj, headFrame, { earStyle, materialId, time });
  const haloX = haloPos.x;
  const haloY = haloPos.y;
  if (accessory === "halo") {
    drawHaloArc(ctx, haloX, haloY, headFrame.rollAngle, s, time, coat, false);
  }

  // --- Pass 3：單次繪製純白刀模貼紙＋乾淨薄外陰影 ---
  ctx.save();
  ctx.shadowColor = "rgba(15, 27, 56, 0.18)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.drawImage(stc, drawX, drawY, size, size);
  ctx.restore();

  // 真環繞 3D 圍巾「後頸繞層」：畫在頭／胸主體之前，讓貓身與頭部自然遮擋後段環帶，徹底呈現前後立體環繞感！
  if (accessory === "scarf") {
    drawScarfLayer(ctx, proj, headFrame, coat, time, { layer: "back" });
  }

  if (coat.innerStroke) {
    mctx.clearRect(0, 0, size, size);
    mctx.drawImage(sc, 0, 0, size, size);
    mctx.globalCompositeOperation = "source-in";
    mctx.fillStyle = coat.innerStroke;
    mctx.fillRect(0, 0, size, size);
    mctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 12; i += 1) {
      const ang = (Math.PI * 2 * i) / 12;
      ctx.drawImage(mc, drawX + Math.cos(ang) * 1.25, drawY + Math.sin(ang) * 1.25, size, size);
    }
  }

  ctx.globalAlpha = showBones ? 0.84 : 1;
  ctx.drawImage(sc, drawX, drawY, size, size);
  ctx.globalAlpha = 1;

  if (effectiveCoatId === "cosmic_black" || effectiveCoatId === "cosmic" || materialId === "stardust") {
    const tip = proj.tail[proj.tail.length - 1];
    drawFourPointStar(ctx, tip.x, tip.y, 3.8 * s, coat.haloStar);
  }

  // --- 3D 球面平衡五官（6 款眼型、小粉鼻、腮紅、小嘴） ---
  const eyeGeom = computeBalancedEyeGeometry(proj, headFrame, useSideCarvedMouth);
  const { left: eyeL, right: eyeR, faceRoll } = eyeGeom;
  const eyeLVis = eyeL.visible;
  const eyeRVis = eyeR.visible;
  const isCosmicRingEye = coat.id === "cosmic_black";
  const em = syncMood === "squish" || syncMood === "bloom" ? "happy" : syncMood === "claw" ? "normal" : proj.pose.eyeMode;

  renderSingleEye(ctx, eyeL, { faceStyle, faceRoll, em, s, coat, isCosmicRingEye, accessory, time, lookAngle });
  renderSingleEye(ctx, eyeR, { faceStyle, faceRoll, em, s, coat, isCosmicRingEye, accessory, time, lookAngle });

  // 眼鏡查庫鼻樑橫桿（酷墨鏡配件則交由下方 drawSunglasses 完整繪製）
  if (em === "glasses" && eyeLVis && eyeRVis) {
    ctx.strokeStyle = "#38BDF8";
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.moveTo((eyeL.x + eyeR.x) * 0.5 - 2.3 * s, (eyeL.y + eyeR.y) * 0.5);
    ctx.lineTo((eyeL.x + eyeR.x) * 0.5 + 2.3 * s, (eyeL.y + eyeR.y) * 0.5);
    ctx.stroke();
  }

  const downX = -Math.sin(faceRoll);
  const downY = Math.cos(faceRoll);
  const rightX = Math.cos(faceRoll);
  const rightY = Math.sin(faceRoll);

  // 可愛小粉鼻／立體貓鼻頭
  if (faceStyle !== "ditto" && !isCosmicRingEye && !useSideCarvedMouth && coat.nose && eyeLVis && eyeRVis) {
    const nx = (eyeL.x + eyeR.x) * 0.5 + downX * 2.5 * s;
    const ny = (eyeL.y + eyeR.y) * 0.5 + downY * 2.5 * s;
    ctx.save();
    ctx.translate(nx, ny);
    ctx.rotate(faceRoll);
    ctx.fillStyle = coat.nose;
    ctx.beginPath();
    ctx.moveTo(-1.75 * s, -0.65 * s);
    ctx.lineTo(1.75 * s, -0.65 * s);
    ctx.quadraticCurveTo(0, 1.75 * s, -1.75 * s, -0.65 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const showBlush = Boolean(proj.pose.blush || syncMood === "squish" || syncMood === "bloom");
  if (showBlush && coat.blush && eyeLVis && eyeRVis) {
    ctx.save();
    ctx.fillStyle = coat.blush;
    for (const [ep, dir] of [[eyeL, -1], [eyeR, 1]]) {
      ctx.save();
      ctx.translate(ep.x + rightX * dir * 3.5 * s + downX * 3.5 * s, ep.y + rightY * dir * 3.5 * s + downY * 3.5 * s);
      ctx.rotate(faceRoll);
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.8 * s * ep.wScale, 1.55 * s, 0, 0, Math.PI * 2);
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

  const head3 = proj.pose.head;
  const mouth3 = { x: head3.x + 11.4, y: head3.y + 5.2, z: 0 };
  const mouthP = proj.projectPoint(mouth3);
  const mm = syncMood === "squish" || syncMood === "bloom" ? "smile" : syncMood === "claw" ? "closed" : proj.pose.mouthMode;
  const mouthVisible = !useSideCarvedMouth && mouthP.depth >= proj.head.depth + 0.5;
  const useDittoDefaultMouth = faceStyle === "ditto" && (mm === "closed" || mm === "smile");

  if (mouthVisible && (useDittoDefaultMouth || mm !== "closed")) {
    const mVis = Math.min(1, Math.max(0.55, (mouthP.depth - proj.head.depth + 2.5) / 13));
    let mx = mouthP.x;
    let my = mouthP.y;
    if (eyeLVis && eyeRVis) {
      mx = (eyeL.x + eyeR.x) * 0.5 + downX * 4.6 * s;
      my = (eyeL.y + eyeR.y) * 0.5 + downY * 4.6 * s;
    } else {
      mx = proj.head.x + (mouthP.x - proj.head.x) * 0.78;
      my = mouthP.y + 0.6 * s;
    }

    const mouthStroke = isCosmicRingEye ? coat.eyeStroke : coat.pupil;
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(faceRoll);

    if (useDittoDefaultMouth) {
      ctx.strokeStyle = mouthStroke;
      ctx.lineWidth = 1.6 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4.3 * s * mVis, -0.4 * s);
      ctx.quadraticCurveTo(0, 2.5 * s, 4.3 * s * mVis, -0.4 * s);
      ctx.stroke();
    } else if (mm === "yawn") {
      ctx.fillStyle = coat.mouthDark;
      ctx.beginPath();
      ctx.ellipse(0, 1.8 * s, 3.1 * s * mVis, 3.9 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = coat.mouthFill;
      ctx.beginPath();
      ctx.ellipse(0, 3.0 * s, 1.85 * s * mVis, 1.45 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mm === "meow") {
      ctx.fillStyle = coat.mouthDark;
      ctx.beginPath();
      ctx.ellipse(0, 1.75 * s, 1.85 * s * mVis, 1.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = coat.mouthFill;
      ctx.beginPath();
      ctx.ellipse(0, 2.2 * s, 1.15 * s * mVis, 0.78 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      drawCatW(ctx, 3.5 * s * mVis, 1.75 * s, mouthStroke, 1.35 * s);
    } else if (mm === "chomp") {
      ctx.fillStyle = coat.mouthDark;
      ctx.beginPath();
      ctx.ellipse(0, 1.6 * s, 2.8 * s * mVis, 2.15 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      for (const side of [-1, 1]) {
        const fx = side * 1.35 * s * mVis;
        ctx.beginPath();
        ctx.moveTo(fx - 0.68 * s * mVis, 0.1 * s);
        ctx.lineTo(fx + 0.68 * s * mVis, 0.1 * s);
        ctx.lineTo(fx, 1.75 * s);
        ctx.closePath();
        ctx.fill();
      }
      drawCatW(ctx, 3.6 * s * mVis, 1.5 * s, mouthStroke, 1.35 * s);
    } else if (mm === "gasp") {
      ctx.strokeStyle = mouthStroke;
      ctx.fillStyle = coat.mouthDark;
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0.8 * s, 1.35 * s * mVis, 1.65 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mm === "smile") {
      drawCatW(ctx, 3.5 * s * mVis, 1.8 * s, mouthStroke, 1.4 * s);
    }
    ctx.restore();
  }

  // 酷墨鏡配件（統一繪製於五官後、鼻橋自然跨越小粉鼻上方，背面自動隱藏）
  if (accessory === "glasses" && em !== "glasses") {
    drawSunglasses(ctx, eyeL, eyeR, faceRoll, proj, headFrame, coat);
  }

  if (accessory === "halo") {
    drawHaloArc(ctx, haloX, haloY, headFrame.rollAngle, s, time, coat, true);
  } else if (accessory === "bow") {
    drawBowTie(ctx, proj, headFrame, coat);
  } else if (accessory === "scarf") {
    drawScarfLayer(ctx, proj, headFrame, coat, time, { layer: "front" });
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

export function drawCatBubbleAndParticles(ctx, cat, proj, appearance = null) {
  if (cat.meowTimer > 0 && cat.meowBubble) {
    const label = String(cat.meowBubble).trim();
    const isMicroSymbol = label.length <= 2;
    ctx.save();
    ctx.font = isMicroSymbol ? "700 13px system-ui, sans-serif" : "700 11px system-ui, sans-serif";
    const hf = computeHeadFrame(proj);
    const earExtra = appearance?.earStyle === "tall" ? 5 * proj.scale : 0;
    const haloExtra = appearance?.accessory === "halo" ? 13 * proj.scale : 0;
    const bubbleOffset = hf.earDist + 28 * proj.scale + earExtra + haloExtra;
    const topX = proj.head.x + hf.upX * bubbleOffset;
    const topY = proj.head.y + hf.upY * bubbleOffset;

    if (isMicroSymbol) {
      // 極簡無雜訊微符號徽章（♡ / ✦ / ♪ / ! / ?）取代囉嗦長句氣泡
      const r = 11.5;
      const bx = Math.max(r + 8, Math.min(cat.w - r - 8, topX));
      const by = Math.max(r + 8, Math.min(topY, proj.head.y - 44 * proj.scale));
      const isHeart = label.includes("♡") || label.includes("♥");
      const isAlert = label.includes("!");
      const isStar = label.includes("✦");
      ctx.fillStyle = isHeart ? "rgba(255, 242, 246, 0.94)" : isAlert ? "rgba(255, 242, 240, 0.96)" : "rgba(255, 253, 248, 0.94)";
      ctx.strokeStyle = isHeart ? "rgba(232, 92, 130, 0.48)" : isAlert ? "rgba(217, 45, 32, 0.56)" : "rgba(31, 29, 36, 0.24)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isHeart ? "#E04F76" : isAlert ? "#D92D20" : isStar ? "#D98A1C" : "#1F1D24";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, bx, by + 0.5);
    } else {
      const tw = ctx.measureText(label).width + 16;
      const bx = Math.max(tw * 0.5 + 8, Math.min(cat.w - tw * 0.5 - 8, topX));
      const by = Math.max(24, Math.min(topY, proj.head.y - 46 * proj.scale));
      ctx.fillStyle = "rgba(255, 253, 248, 0.95)";
      ctx.strokeStyle = "rgba(31, 29, 36, 0.26)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(bx - tw / 2, by - 11, tw, 22, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#1F1D24";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, bx, by + 0.5);
    }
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
  drawCatBubbleAndParticles(ctx, cat, proj, appearance);

  ctx.restore();
  return proj;
}
