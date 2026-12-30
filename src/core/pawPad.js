// 管什麼：照片級去背雙圖透明貓肉掌軟 Q 互動引擎（24×24 單顆肉球肌肉隔離高阻尼物理 ζ≈0.735、按壓時間→真實類比下壓深度與等比例回彈／微血管回血、逐像素 3D 表面法線凹陷重打光、雙圖對位光學變形 Spready Toes 與對位小指甲、無邊框透明浮現舞台與真實肉掌貼玻璃擊掌）。
// 誰呼叫：companionRuntime.js、tests/core.test.mjs 與 tools/capture_qa_v15.mjs。
// 關鍵數值：PAW_STAGE_W = 320, PAW_STAGE_H = 330；四段類比力度 0–130ms（輕點）/130–480ms（中壓）/480–1130ms（深壓泛白）/1.13s 微顫與 >1.35s 張指亮爪。

import { resolveCoat } from "./coats.js";
import { PAW_ASSET_SIZE, PAW_BEAN_LAYERS, PAW_BOUNDS, PAW_SPREADY_ASSETS } from "./pawAssets.js";
import { createPawAudioEngine } from "./pawAudio.js";
import {
  applyMeshKneadImpulse,
  applyMeshReleaseImpulse,
  applyMeshSquishImpulse,
  computeAnalogForce,
  computeBeanIsolationMetrics,
  computeMeshMetrics,
  createPawMeshState,
  drawRealisticClaws,
  drawTactileShadingOverlay,
  drawWarpedPawMesh,
  getInterpolatedBeanGeometry,
  sampleWarpedPoint,
  stepPawMesh,
} from "./pawMeshWarp.js";
import {
  arePawAssetsReady,
  ensurePawAssetsLoaded,
  getBeanFeedbackStyle,
  getRecoloredPawCanvas,
  getRecoloredSpreadyPawCanvas,
  resolvePawColorSpec,
  sampleCustomPaintColors,
} from "./pawRecolor.js";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

export const PAW_STAGE_W = 320;
export const PAW_STAGE_H = 330;
export const PAW_DRAW_X = 4;
export const PAW_DRAW_Y = 14;
export const PAW_DRAW_W = 312;
export const PAW_DRAW_H = 312;
export const CLAW_WARN_SEC = 1.13;
export const CLAW_OUT_SEC = 1.35;
export const SPREADY_DEG = 17;

export {
  arePawAssetsReady,
  computeAnalogForce,
  computeBeanIsolationMetrics,
  computeMeshMetrics,
  ensurePawAssetsLoaded,
  getRecoloredPawCanvas,
  getRecoloredSpreadyPawCanvas,
  resolvePawColorSpec,
};

// 舞台座標 (320×330) ⇄ 照片母圖座標 (512×512) 雙向對位轉換
export function stageToPhoto(x, y, drawX = PAW_DRAW_X, drawY = PAW_DRAW_Y, drawW = PAW_DRAW_W, drawH = PAW_DRAW_H) {
  return {
    x: ((x - drawX) / drawW) * PAW_ASSET_SIZE,
    y: ((y - drawY) / drawH) * PAW_ASSET_SIZE,
  };
}

export function photoToStage(x512, y512, drawX = PAW_DRAW_X, drawY = PAW_DRAW_Y, drawW = PAW_DRAW_W, drawH = PAW_DRAW_H) {
  return {
    x: drawX + (x512 / PAW_ASSET_SIZE) * drawW,
    y: drawY + (y512 / PAW_ASSET_SIZE) * drawH,
  };
}

// --- 向下相容色盤介面（供單元測試與淡霧擊掌印共讀，與 pawRecolor.js 完全同源） ---

const BEAN_UI_STYLES = {
  sakura: { top: "#FFC4D4", mid: "#F492AE", deep: "#CF6888", rim: "#B55A77" },
  peach: { top: "#FFCEC8", mid: "#F299A0", deep: "#CA6A72", rim: "#AE5860" },
  mauve: { top: "#DDB0BE", mid: "#BC8295", deep: "#8B586B", rim: "#744758" },
  rose: { top: "#D89BA6", mid: "#B66F7D", deep: "#844856", rim: "#6E3A47" },
  mochaPlum: { top: "#6B546A", mid: "#4B384C", deep: "#2D2030", rim: "#201524" },
  sealMocha: { top: "#70534B", mid: "#503932", deep: "#32221D", rim: "#251714" },
};

export function getPawPalette(appearance = {}, paintDoc = null) {
  const coat = resolveCoat(appearance);
  const spec = resolvePawColorSpec(appearance, paintDoc);
  const painted = appearance?.paintEnabled !== false ? sampleCustomPaintColors(paintDoc) : null;

  return {
    id: coat.id,
    kind: spec.beanKind,
    furBase: painted ? painted.primaryHex : coat.fur,
    furRim: coat.furRim,
    furStroke: coat.innerStroke || "#323D54",
    toes: spec.toes.map((k) => BEAN_UI_STYLES[k] || BEAN_UI_STYLES.sakura),
    palm: BEAN_UI_STYLES[spec.main] || BEAN_UI_STYLES.sakura,
    palmBlotch: spec.mainBlotch ? { color: "#433444", deep: "#2B202E", side: spec.mainBlotch.side } : null,
    isDarkFur: spec.isDarkFur,
    spec,
  };
}

// --- 物理控制點與 14×14 彈性網格雙軌同步狀態（精準對齊真實候選 B 5 顆肉球解剖座標） ---

function buildClosedContourPoints(sampleFn, count) {
  const pts = [];
  for (let i = 0; i < count; i += 1) {
    const theta = (TAU * i) / count;
    const { x, y } = sampleFn(theta);
    pts.push({ theta, rx: x, ry: y, nx: 0, ny: 0, dx: 0, dy: 0, vx: 0, vy: 0 });
  }
  for (let i = 0; i < count; i += 1) {
    const prev = pts[(i - 1 + count) % count];
    const next = pts[(i + 1) % count];
    const tx = next.rx - prev.rx;
    const ty = next.ry - prev.ry;
    const len = Math.hypot(tx, ty) || 1;
    let nx = ty / len;
    let ny = -tx / len;
    if (nx * pts[i].rx + ny * pts[i].ry < 0) {
      nx = -nx;
      ny = -ny;
    }
    pts[i].nx = nx;
    pts[i].ny = ny;
  }
  return pts;
}

function createPalmContour(rx, ry) {
  return buildClosedContourPoints((theta) => {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const upperPeak = Math.exp(-Math.pow((s + 1) * 1.35, 2)) * 0.14;
    const lowerLobes = Math.max(0, s) * Math.pow(Math.abs(c), 1.15) * 0.28;
    const bottomIndent = Math.exp(-Math.pow(c * 3.1, 2)) * Math.max(0, s) * 0.19;
    return {
      x: c * rx * (1 + lowerLobes),
      y: s * ry * (1 + upperPeak - bottomIndent + lowerLobes * 0.22),
    };
  }, 16);
}

function createToeContour(rx, ry) {
  return buildClosedContourPoints((theta) => {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    return { x: c * rx * (1 + 0.08 * s), y: s * ry };
  }, 12);
}

function createPadEntityFromMeta(meta) {
  const sRatio = PAW_DRAW_W / PAW_ASSET_SIZE;
  const center = photoToStage(meta.cx, meta.cy);
  const rx = meta.rx * sRatio;
  const ry = meta.ry * sRatio;
  const isPalm = meta.kind === "palm";
  return {
    id: isPalm ? "palm" : meta.id,
    assetId: meta.id,
    kind: meta.kind,
    index: meta.index,
    baseCx: center.x,
    baseCy: center.y,
    cx: center.x,
    cy: center.y,
    rx,
    ry,
    baseAngle: meta.angle || 0,
    angle: meta.angle || 0,
    spreadSign: meta.spreadSign || 0,
    spreadWeight: meta.spreadWeight || 0,
    points: isPalm ? createPalmContour(rx, ry) : createToeContour(rx, ry),
    ox: 0,
    oy: 0,
    ovx: 0,
    ovy: 0,
    hover: 0,
    pressure: 0,
    targetPressure: 0,
    peakForce: 0,
    pressLocalX: 0,
    pressLocalY: 0,
    coupledPushX: 0,
    coupledPushY: 0,
    coupledBulge: 0,
  };
}

// 建立 0 DOM 依賴的貓肉掌軟 Q 物理＋24×24 單顆肌肉隔離網格狀態
export function createPawPhysicsState() {
  const palm = createPadEntityFromMeta(PAW_BEAN_LAYERS.main);
  const toes = [
    createPadEntityFromMeta(PAW_BEAN_LAYERS.toe0),
    createPadEntityFromMeta(PAW_BEAN_LAYERS.toe1),
    createPadEntityFromMeta(PAW_BEAN_LAYERS.toe2),
    createPadEntityFromMeta(PAW_BEAN_LAYERS.toe3),
  ];

  return {
    w: PAW_STAGE_W,
    h: PAW_STAGE_H,
    time: 0,
    palm,
    toes,
    pads: [palm, ...toes],
    mesh: createPawMeshState(),
    pointer: {
      x: palm.cx,
      y: palm.cy,
      inside: false,
      down: false,
      activePadId: null,
      lastPadId: "palm",
      hoverPadId: null,
      downX: 0,
      downY: 0,
      lastX: palm.cx,
      lastY: palm.cy,
      velX: 0,
      velY: 0,
    },
    strokeTracker: {
      toes: new Set(),
      windowTimer: 0,
    },
    pressHoldSec: 0,
    currentForce: 0,
    lastPeakForce: 0,
    palmPullBloomed: false,
    bloomTimer: 0,
    bloomAmount: 0,
    bloomVel: 0,
    effectiveBloom: 0,
    holdPadId: null,
    holdDuration: 0,
    clawWarn: false,
    clawActive: false,
    clawExtend: 0,
    clawVel: 0,
    recoilY: 0,
    recoilVel: 0,
    tremorAmp: 0,
    ripples: [],
  };
}

function worldToPadLocal(pad, wx, wy) {
  const dx = wx - (pad.cx + pad.ox);
  const dy = wy - (pad.cy + pad.oy);
  const c = Math.cos(-pad.angle);
  const s = Math.sin(-pad.angle);
  return { x: dx * c - dy * s, y: dx * s + dy * c };
}

function findHitPad(state, wx, wy, padMargin = 8) {
  for (let i = state.pads.length - 1; i >= 0; i -= 1) {
    const pad = state.pads[i];
    const loc = worldToPadLocal(pad, wx, wy);
    const nx = loc.x / (pad.rx + padMargin);
    const ny = loc.y / (pad.ry + padMargin);
    if (nx * nx + ny * ny <= 1.08) return pad;
  }
  return null;
}

// 判斷點位是否落在去背透明貓掌的有效實體毛區內（開花張指時同步涵蓋較寬外趾，點透明空氣自動收起！）
export function isPointOnPawSilhouette(x, y, bloomAmount = 0) {
  const p = stageToPhoto(x, y);
  const b = clamp(bloomAmount, 0, 1);
  const sb = PAW_SPREADY_ASSETS.bounds;
  const minX = lerp(PAW_BOUNDS.minX, sb.minX, b) - 18;
  const maxX = lerp(PAW_BOUNDS.maxX, sb.maxX, b) + 18;
  const minY = lerp(PAW_BOUNDS.minY, sb.minY, b) - 18;
  const maxY = lerp(PAW_BOUNDS.maxY, sb.maxY, b) + 8;
  if (p.x < minX || p.x > maxX) return false;
  if (p.y < minY || p.y > maxY) return false;
  const upperRx = lerp(192, 238, b);
  const upperDx = (p.x - 256) / upperRx;
  const upperDy = (p.y - 242) / 196;
  if (upperDx * upperDx + upperDy * upperDy <= 1.0) return true;
  const wristHalfW = 148;
  return p.y >= 244 && p.y <= 496 && Math.abs(p.x - 256) <= wristHalfW;
}

function registerToeStroke(state, toeId, isPressing = false) {
  if (!toeId || !toeId.startsWith("toe")) return false;
  state.strokeTracker.windowTimer = 1.65;
  state.strokeTracker.toes.add(toeId);
  // 輕壓滑過 2 顆趾豆（或懸停輕掃 3 顆趾豆）即可順手觸發真實張開手指！
  const threshold = isPressing ? 2 : 3;
  if (state.strokeTracker.toes.size >= threshold) {
    state.strokeTracker.toes.clear();
    state.bloomTimer = Math.max(state.bloomTimer, 2.15);
    state.ripples.push({
      x: state.palm.cx,
      y: state.palm.cy - 20,
      r: 22,
      maxR: 146,
      life: 0.92,
      maxLife: 0.92,
      kind: "bloom",
    });
    return true;
  }
  return false;
}

export function triggerSpreadyToes(state, duration = 2.15) {
  state.bloomTimer = Math.max(state.bloomTimer, duration);
  state.ripples.push({
    x: state.palm.cx,
    y: state.palm.cy - 20,
    r: 22,
    maxR: 146,
    life: 0.92,
    maxLife: 0.92,
    kind: "bloom",
  });
}

// 鬆手平穩記憶回彈（徹底移除 v1.4.0 瘋狂果凍反踢！）
function applyReleaseSoftRebound(pad) {
  for (const pt of pad.points) {
    pt.vx *= 0.30;
    pt.vy *= 0.30;
  }
  pad.ovx *= 0.35;
  pad.ovy *= 0.35;
}

export function pointerDownPaw(state, x, y) {
  const p = state.pointer;
  p.x = x;
  p.y = y;
  p.inside = true;
  p.down = true;
  p.downX = x;
  p.downY = y;
  p.lastX = x;
  p.lastY = y;
  p.velX = 0;
  p.velY = 0;

  const hit = findHitPad(state, x, y, 8);
  p.activePadId = hit ? hit.id : null;
  if (hit) p.lastPadId = hit.id;
  p.hoverPadId = p.activePadId;
  state.holdPadId = p.activePadId;
  state.pressHoldSec = 0;
  state.currentForce = hit ? computeAnalogForce(0) : 0;
  state.palmPullBloomed = false;
  state.holdDuration = 0;
  state.clawWarn = false;
  state.clawActive = false;

  const events = [];
  const pt512 = stageToPhoto(x, y);
  if (hit) {
    const loc = worldToPadLocal(hit, x, y);
    hit.pressLocalX = clamp(loc.x, -hit.rx * 0.85, hit.rx * 0.85);
    hit.pressLocalY = clamp(loc.y, -hit.ry * 0.85, hit.ry * 0.85);
    const initForce = computeAnalogForce(0);
    hit.targetPressure = initForce;
    hit.peakForce = initForce;

    // 輕觸瞬間僅給微弱軟肉初接觸感，真正壓深隨按住時間漸進下沉！
    for (const pt of hit.points) {
      const dist = Math.hypot(pt.rx - hit.pressLocalX, pt.ry - hit.pressLocalY);
      const nearContact = Math.exp(-Math.pow(dist / (Math.min(hit.rx, hit.ry) * 0.62), 2));
      const indent = nearContact * 6;
      const sideBulge = (1 - nearContact * 0.55) * 9;
      pt.vx += pt.nx * (sideBulge - indent);
      pt.vy += pt.ny * (sideBulge - indent);
    }

    // 同步注入嚴格隔離於該顆肉球肌肉的微初觸衝量（0 全掌果凍擴散！）
    const curGeom = getInterpolatedBeanGeometry(hit.assetId, state.effectiveBloom || 0);
    const restMeta = PAW_BEAN_LAYERS[hit.assetId] || PAW_BEAN_LAYERS.main;
    const restPtX = restMeta.cx + clamp(pt512.x - curGeom.cx, -curGeom.rx * 0.85, curGeom.rx * 0.85);
    const restPtY = restMeta.cy + clamp(pt512.y - curGeom.cy, -curGeom.ry * 0.85, curGeom.ry * 0.85);
    state.mesh.pressX = restPtX;
    state.mesh.pressY = restPtY;
    applyMeshSquishImpulse(state.mesh, restPtX, restPtY, hit.id, 0.28);

    state.ripples.push({ x, y, r: 5, maxR: 28, life: 0.34, maxLife: 0.34, kind: "touch" });
    if (hit.kind === "toe" && registerToeStroke(state, hit.id, true)) {
      events.push("bloom");
    }
    events.push("squish");
  } else if (isPointOnPawSilhouette(x, y, state.effectiveBloom || 0)) {
    // 輕按毛皮區僅極小局部柔感，絕不震動肉球與手腕
    applyMeshSquishImpulse(state.mesh, pt512.x, pt512.y, 28, 0.22);
  }
  return events;
}

export function pointerMovePaw(state, x, y, dtHint = 0.016) {
  const p = state.pointer;
  const safeDt = Math.max(0.004, Math.min(0.05, dtHint));
  const dx = x - p.lastX;
  const dy = y - p.lastY;
  p.velX = lerp(p.velX, dx / safeDt, 0.45);
  p.velY = lerp(p.velY, dy / safeDt, 0.45);
  p.lastX = x;
  p.lastY = y;
  p.x = x;
  p.y = y;
  p.inside = true;

  const events = [];
  const hit = findHitPad(state, x, y, 8);
  const prevHover = p.hoverPadId;
  p.hoverPadId = hit ? hit.id : null;

  if (hit && hit.kind === "toe" && hit.id !== prevHover) {
    if (registerToeStroke(state, hit.id, p.down)) {
      events.push("bloom");
    }
  }

  if (p.down) {
    const moveDist = Math.hypot(dx, dy);
    if (hit && hit.id !== p.activePadId && moveDist > 1.5) {
      const oldPad = state.pads.find((pd) => pd.id === p.activePadId);
      if (oldPad) {
        oldPad.targetPressure = 0;
        applyReleaseSoftRebound(oldPad);
      }
      p.activePadId = hit.id;
      p.lastPadId = hit.id;
      state.holdPadId = hit.id;
      state.pressHoldSec = 0;
      state.holdDuration = 0;
      state.clawWarn = false;
      if (state.clawActive) {
        state.clawActive = false;
        events.push("claw_in");
      }
      events.push("squish");
    }

    // 順手開花手勢 2：按住大掌墊輕輕往下微拉（dy >= 16px）就像幫貓咪撐開掌心，立刻開出真實張指開花！
    if (p.activePadId === "palm" && !state.palmPullBloomed && y - p.downY >= 16) {
      state.palmPullBloomed = true;
      state.holdDuration = 0;
      triggerSpreadyToes(state, 2.25);
      events.push("bloom");
    }

    const pt512 = stageToPhoto(x, y);
    const scale512 = PAW_ASSET_SIZE / PAW_DRAW_W;
    if (p.activePadId) {
      applyMeshKneadImpulse(state.mesh, pt512.x, pt512.y, dx * scale512, dy * scale512, p.activePadId);
    }

    const activePad = state.pads.find((pd) => pd.id === p.activePadId);
    if (activePad) {
      const loc = worldToPadLocal(activePad, x, y);
      activePad.pressLocalX = clamp(loc.x, -activePad.rx * 0.9, activePad.rx * 0.9);
      activePad.pressLocalY = clamp(loc.y, -activePad.ry * 0.9, activePad.ry * 0.9);

      const shearLim = activePad.kind === "palm" ? 6.5 : 4.8;
      activePad.ovx += clamp(dx * 8.5, -110, 110);
      activePad.ovy += clamp(dy * 8.5, -110, 110);
      activePad.ox = clamp(activePad.ox, -shearLim, shearLim);
      activePad.oy = clamp(activePad.oy, -shearLim, shearLim);

      // 溫柔揉捏畫圓時放緩長按亮爪計時，不誤觸亮爪
      if (moveDist > 2.2) {
        state.holdDuration = Math.max(0, state.holdDuration - safeDt * 1.45);
      }
    }
  }
  return events;
}

export function pointerUpPaw(state) {
  const p = state.pointer;
  const events = [];
  const activePad = state.pads.find((pd) => pd.id === p.activePadId);
  if (activePad) {
    state.lastPeakForce = Math.max(activePad.peakForce, state.currentForce);
    activePad.targetPressure = 0;
    applyReleaseSoftRebound(activePad);
    events.push("release");
  }
  applyMeshReleaseImpulse(state.mesh);

  p.down = false;
  p.activePadId = null;
  state.holdPadId = null;
  state.pressHoldSec = 0;
  state.currentForce = 0;
  state.palmPullBloomed = false;
  state.holdDuration = 0;
  state.clawWarn = false;
  if (state.clawActive) {
    state.clawActive = false;
    events.push("claw_in");
  }
  return events;
}

export function pointerLeavePaw(state) {
  const events = state.pointer.down ? pointerUpPaw(state) : [];
  state.pointer.inside = false;
  state.pointer.hoverPadId = null;
  return events;
}

// 步進全部肉球控制點與 24×24 單顆肌肉隔離網格物理（按壓時間→類比深度＋等比例記憶回彈）
export function stepPawPhysics(state, rawDt) {
  const dt = clamp(rawDt, 0.001, 0.033);
  state.time += dt;
  const events = [];

  if (state.strokeTracker.windowTimer > 0) {
    state.strokeTracker.windowTimer = Math.max(0, state.strokeTracker.windowTimer - dt);
    if (state.strokeTracker.windowTimer === 0) state.strokeTracker.toes.clear();
  }

  if (state.bloomTimer > 0) {
    state.bloomTimer = Math.max(0, state.bloomTimer - dt);
  }
  const targetBloom = state.bloomTimer > 0 ? 1 : 0;
  // 平滑高阻尼開花節奏（張開有肌腱拉扯張力、收合溫和回原位不抖動）
  state.bloomVel += ((targetBloom - state.bloomAmount) * 115 - state.bloomVel * 17.5) * dt;
  state.bloomAmount = clamp(state.bloomAmount + state.bloomVel * dt, 0, 1.06);

  if (state.pointer.down && state.holdPadId) {
    state.pressHoldSec += dt;
    state.currentForce = computeAnalogForce(state.pressHoldSec);
    state.holdDuration += dt;
    if (!state.clawWarn && state.holdDuration >= CLAW_WARN_SEC) {
      state.clawWarn = true;
      events.push("claw_warn");
    }
    if (!state.clawActive && state.holdDuration >= CLAW_OUT_SEC) {
      state.clawActive = true;
      state.recoilVel += 64;
      events.push("claw_out");
    }
  } else {
    state.pressHoldSec = 0;
    state.currentForce = 0;
    state.holdDuration = 0;
    state.clawWarn = false;
    state.clawActive = false;
  }

  const targetClaw = state.clawActive ? 1 : 0;
  state.clawVel += ((targetClaw - state.clawExtend) * 280 - state.clawVel * 24) * dt;
  state.clawExtend = clamp(state.clawExtend + state.clawVel * dt, 0, 1.08);

  const targetRecoil = state.clawActive ? 7.2 : 0;
  state.recoilVel += ((targetRecoil - state.recoilY) * 185 - state.recoilVel * 20) * dt;
  state.recoilY = clamp(state.recoilY + state.recoilVel * dt, -2, 11);

  const targetTremor = state.clawActive ? 0.95 : state.clawWarn ? 1.45 : 0;
  state.tremorAmp = lerp(state.tremorAmp, targetTremor, clamp(dt * 18, 0, 1));

  // 長按亮小指甲時同步微帶真實張指張力（約 0.65 開指），讓小指甲穩穩落在張開趾尖毛鞘上！
  const effectiveBloom = clamp(Math.max(state.bloomAmount, state.clawExtend * 0.65), 0, 1.04);
  state.effectiveBloom = effectiveBloom;

  // 依真實 Rest ⇄ Spready 對位幾何同步更新 5 顆肉球命中中心與角度
  const sRatio = PAW_DRAW_W / PAW_ASSET_SIZE;
  for (const pad of state.pads) {
    const geom = getInterpolatedBeanGeometry(pad.assetId, effectiveBloom);
    const stagePt = photoToStage(geom.cx, geom.cy);
    pad.cx = stagePt.x;
    pad.cy = stagePt.y;
    pad.rx = geom.rx * sRatio;
    pad.ry = geom.ry * sRatio;
    pad.angle = geom.angle || 0;
    pad.coupledPushX = 0;
    pad.coupledPushY = 0;
    pad.coupledBulge = 0;
  }

  // 精準隔離：按單顆趾豆不推擠鄰近肉球；按大掌墊僅給予 < 1.2px 極微弱自然皮面連動
  const activePad = state.pads.find((pd) => pd.id === state.pointer.activePadId);
  if (activePad && activePad.kind === "palm" && activePad.pressure > 0.05) {
    for (const other of state.pads) {
      if (other === activePad) continue;
      const dx = other.cx - activePad.cx;
      const dy = other.cy - activePad.cy;
      const dist = Math.hypot(dx, dy) || 1;
      const push = 1.05 * activePad.pressure;
      other.coupledPushX += (dx / dist) * push;
      other.coupledPushY += (dy / dist) * push;
      other.coupledBulge += 0.014 * activePad.pressure;
    }
  }

  for (const pad of state.pads) {
    const isHover = state.pointer.inside && state.pointer.hoverPadId === pad.id;
    const isPressed = state.pointer.down && state.pointer.activePadId === pad.id;
    const analogTarget = isPressed ? state.currentForce : 0;
    pad.targetPressure = analogTarget;
    pad.hover = lerp(pad.hover, isHover ? 1 : 0, clamp(dt * 12, 0, 1));

    if (isPressed) {
      pad.pressure = lerp(pad.pressure, analogTarget, clamp(dt * 26, 0, 1));
      pad.peakForce = Math.max(pad.peakForce, pad.pressure, analogTarget);
    } else {
      const depthFrac = clamp((pad.peakForce - 0.22) / 0.78, 0, 1);
      const decayRate = lerp(22.5, 7.6, depthFrac);
      pad.pressure *= Math.exp(-dt * decayRate);
      if (pad.pressure < 0.003) {
        pad.pressure = 0;
        pad.peakForce = 0;
      }
    }

    const depthFrac = clamp((pad.peakForce - 0.22) / 0.78, 0, 1);
    const springK = isPressed ? 260 : lerp(455, 178, depthFrac);
    const dampingC = 2 * 0.735 * Math.sqrt(springK);
    const neighborK = 24;

    const heldDragX = isPressed ? clamp((state.pointer.x - state.pointer.downX) * 0.24, -4.8, 4.8) : 0;
    const heldDragY = isPressed ? clamp((state.pointer.y - state.pointer.downY) * 0.24, -4.8, 4.8) : 0;
    const targetOx = pad.coupledPushX + heldDragX + (isHover && !isPressed ? clamp((state.pointer.x - pad.cx) * 0.025, -1.1, 1.1) : 0);
    const targetOy = pad.coupledPushY + heldDragY + (isHover && !isPressed ? -0.8 : 0);
    pad.ovx += ((targetOx - pad.ox) * springK - pad.ovx * dampingC) * dt;
    pad.ovy += ((targetOy - pad.oy) * springK - pad.ovy * dampingC) * dt;
    pad.ox = clamp(pad.ox + pad.ovx * dt, -8.5, 8.5);
    pad.oy = clamp(pad.oy + pad.ovy * dt, -8.5, 8.5);

    const pts = pad.points;
    const n = pts.length;
    const minR = Math.min(pad.rx, pad.ry);
    const hoverLift = pad.hover * (1 - pad.pressure) * 0.75;
    const volumeExpansion = pad.pressure * (pad.kind === "palm" ? 3.8 : 2.5) + pad.coupledBulge * minR * 0.35;

    for (let i = 0; i < n; i += 1) {
      const pt = pts[i];
      const prev = pts[(i - 1 + n) % n];
      const next = pts[(i + 1) % n];
      let targetDx = pt.nx * hoverLift;
      let targetDy = pt.ny * hoverLift;

      if (pad.pressure > 0.01) {
        const distToPress = Math.hypot(pt.rx - pad.pressLocalX, pt.ry - pad.pressLocalY);
        const rimFocus = Math.exp(-Math.pow(distToPress / (minR * 0.65), 2));
        const pressRadiusNorm = clamp(Math.hypot(pad.pressLocalX / pad.rx, pad.pressLocalY / pad.ry), 0, 1);
        const localIndent = rimFocus * (0.28 + 0.72 * pressRadiusNorm) * (pad.kind === "palm" ? 4.4 : 2.8) * pad.pressure;
        const sideCompensate = (1 + 0.28 * (1 - rimFocus)) * volumeExpansion;
        const netNormal = sideCompensate - localIndent;
        targetDx += pt.nx * netNormal;
        targetDy += pt.ny * netNormal;
      } else if (pad.coupledBulge > 0.005) {
        targetDx += pt.nx * volumeExpansion;
        targetDy += pt.ny * volumeExpansion;
      }

      const nbDx = (prev.dx + next.dx) * 0.5 - pt.dx;
      const nbDy = (prev.dy + next.dy) * 0.5 - pt.dy;
      pt.vx += ((targetDx - pt.dx) * springK + nbDx * neighborK - pt.vx * dampingC) * dt;
      pt.vy += ((targetDy - pt.dy) * springK + nbDy * neighborK - pt.vy * dampingC) * dt;
    }

    for (let i = 0; i < n; i += 1) {
      const pt = pts[i];
      pt.dx = clamp(pt.dx + pt.vx * dt, -10, 10);
      pt.dy = clamp(pt.dy + pt.vy * dt, -10, 10);
    }
  }

  // 同步步進 24×24 單顆肌肉隔離網格（傳入精確 activePadId 與類比力度！）
  const ptr512 = stageToPhoto(state.pointer.x, state.pointer.y);
  stepPawMesh(state.mesh, dt, {
    pointerX: ptr512.x,
    pointerY: ptr512.y,
    inside: state.pointer.inside,
    down: state.pointer.down,
    activePadId: activePad ? activePad.id : null,
    activePadKind: activePad ? activePad.kind : null,
    hoverPadId: state.pointer.hoverPadId,
    pressure: activePad ? state.currentForce : 0,
    bloomAmount: effectiveBloom,
    recoilY: state.recoilY,
    tremorAmp: state.tremorAmp,
    time: state.time,
  });

  // 更新柔波紋
  for (let i = state.ripples.length - 1; i >= 0; i -= 1) {
    const rp = state.ripples[i];
    rp.life -= dt;
    const prog = 1 - Math.max(0, rp.life / rp.maxLife);
    rp.r = lerp(rp.kind === "bloom" ? 22 : 5, rp.maxR, 1 - Math.pow(1 - prog, 2.2));
    if (rp.life <= 0) state.ripples.splice(i, 1);
  }

  let mood = "idle";
  let pressure = 0;
  if (state.clawActive) {
    mood = "claw";
    pressure = 1;
  } else if (state.bloomAmount > 0.25) {
    mood = "bloom";
    pressure = Math.max(0.65, activePad ? activePad.pressure : 0);
  } else if (state.pointer.down && activePad) {
    mood = "squish";
    pressure = activePad.pressure;
  } else if (state.pointer.inside && state.pointer.hoverPadId) {
    mood = "hover";
    pressure = 0.15;
  }

  return {
    events,
    sync: {
      mood,
      pressure,
      hoverPadId: state.pointer.hoverPadId,
      activePadId: state.pointer.activePadId,
      bloomAmount: state.bloomAmount,
      effectiveBloom,
      clawWarn: state.clawWarn,
      clawActive: state.clawActive,
      clawExtend: state.clawExtend,
      localCursorX: state.pointer.x,
      localCursorY: state.pointer.y,
    },
  };
}

export function computePadMetrics(pad) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let restMinX = Infinity;
  let restMaxX = -Infinity;
  let maxOutwardDisp = 0;
  let maxInwardDisp = 0;

  for (const pt of pad.points) {
    const x = pt.rx + pt.dx;
    const y = pt.ry + pt.dy;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (pt.rx < restMinX) restMinX = pt.rx;
    if (pt.rx > restMaxX) restMaxX = pt.rx;
    const projN = pt.dx * pt.nx + pt.dy * pt.ny;
    if (projN > maxOutwardDisp) maxOutwardDisp = projN;
    if (projN < maxInwardDisp) maxInwardDisp = projN;
  }
  const width = maxX - minX;
  const restWidth = restMaxX - restMinX;
  return {
    width,
    restWidth,
    widthRatio: restWidth > 0 ? width / restWidth : 1,
    height: maxY - minY,
    maxOutwardDisp,
    maxInwardDisp,
    offsetX: pad.ox,
    offsetY: pad.oy,
    pressure: pad.pressure,
  };
}

// --- 照片級去背透明貓掌主繪製器（零白底卡、純 Canvas 2D 14×14 仿射網格＋凹窩次表面光＋寫實小指甲） ---

export function renderPawPadCanvas(ctx, state, width = PAW_STAGE_W, height = PAW_STAGE_H, appearance = {}, paintDoc = null) {
  ctx.clearRect(0, 0, width, height);

  const scaleX = width / PAW_STAGE_W;
  const scaleY = height / PAW_STAGE_H;
  const drawX = PAW_DRAW_X * scaleX;
  const drawY = PAW_DRAW_Y * scaleY;
  const drawW = PAW_DRAW_W * scaleX;
  const drawH = PAW_DRAW_H * scaleY;

  // 1) 開花呼嚕柔光暖粉波紋（畫在透明貓掌背後，無方框不搶戲）
  if (state.bloomAmount > 0.04) {
    const cx = drawX + drawW * 0.5;
    const cy = drawY + drawH * 0.46;
    const glowR = drawW * 0.48;
    const bgGlow = ctx.createRadialGradient(cx, cy, glowR * 0.14, cx, cy, glowR);
    bgGlow.addColorStop(0, `rgba(255, 166, 194, ${(0.24 * state.bloomAmount).toFixed(3)})`);
    bgGlow.addColorStop(0.55, `rgba(255, 206, 220, ${(0.12 * state.bloomAmount).toFixed(3)})`);
    bgGlow.addColorStop(1, "rgba(255, 206, 220, 0)");
    ctx.fillStyle = bgGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, glowR, 0, TAU);
    ctx.fill();
  }

  for (const rp of state.ripples) {
    if (rp.kind !== "bloom") continue;
    const alpha = clamp(rp.life / rp.maxLife, 0, 1) * 0.42;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 146, 182, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(rp.x * scaleX, rp.y * scaleY, rp.r * scaleX, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // 2) 取得指定花色的雙套 512×512 照片級去背離屏貓掌（閉掌 Rest ＋ 真實張開 Spready）並以逐像素雙圖光學變形＋3D 法線重打光即時渲染！
  const restCanvas = getRecoloredPawCanvas(appearance, paintDoc);
  const spreadyCanvas = getRecoloredSpreadyPawCanvas(appearance, paintDoc);
  if (restCanvas) {
    const spec = resolvePawColorSpec(appearance, paintDoc);
    const activePad = state.pads.find((pd) => pd.id === (state.pointer.activePadId || state.pointer.lastPadId));
    const beanKey = activePad
      ? (activePad.kind === "palm" ? spec.main : spec.toes[activePad.index] || spec.main)
      : spec.main;
    const beanStyle = getBeanFeedbackStyle(beanKey);
    const effectiveBloom = state.effectiveBloom != null
      ? state.effectiveBloom
      : clamp(Math.max(state.bloomAmount || 0, (state.clawExtend || 0) * 0.65), 0, 1);

    drawWarpedPawMesh(ctx, restCanvas, state.mesh, drawX, drawY, drawW, drawH, {
      spreadyCanvas,
      bloomAmount: effectiveBloom,
      beanStyle,
    });

    // 極克制懸停微光＋按住往下壓時幾乎無形的向內微縮深度焦點（嚴禁進度條或文字！）
    drawTactileShadingOverlay(ctx, state.mesh, drawX, drawY, drawW, drawH);

    // 長按 >1.35s 從真實張開的 4 趾毛鞘精準平滑探出半透明象牙粉微彎小貓爪尖！
    if (state.clawExtend > 0.02) {
      drawRealisticClaws(ctx, state.mesh, drawX, drawY, drawW, drawH, state.clawExtend, effectiveBloom);
    }
  } else {
    ensurePawAssetsLoaded().catch(() => {});
  }

  // 3) 保持照片純淨質感：僅保留開花時的背後呼嚕柔光波，不於真實肉球表面畫生硬細線圓圈
}

// --- 貼玻璃壓扁擊掌 ＋ 淡霧水氣掌印（v1.4.0 同步融合照片級去背真實肉掌紋理！） ---

export function drawGlassHighFive(ctx, hf, appearance = {}, paintDoc = null) {
  if (!hf || hf.t >= hf.totalDur) return;
  const pal = getPawPalette(appearance, paintDoc);
  const recolored = getRecoloredPawCanvas(appearance, paintDoc);
  const t = hf.t;
  const pressStart = 0.14;
  const holdEnd = 0.69;
  const retractEnd = 0.88;
  const mistEnd = hf.totalDur;

  ctx.save();
  ctx.translate(hf.x, hf.y);
  ctx.rotate(hf.tilt || 0);
  ctx.scale(hf.scale || 1, hf.scale || 1);

  // 1) 收掌後留在螢幕玻璃上的淡霧水氣掌印（0.55s–1.92s 自然消散）
  if (t >= holdEnd - 0.14) {
    const mistFadeIn = clamp((t - (holdEnd - 0.14)) / 0.14, 0, 1);
    const mistFadeOut = 1 - clamp((t - retractEnd) / Math.max(0.2, mistEnd - retractEnd), 0, 1);
    const mistAlpha = mistFadeIn * mistFadeOut * 0.44;
    if (mistAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = mistAlpha;
      const halo = ctx.createRadialGradient(0, -6, 12, 0, -6, 98);
      halo.addColorStop(0, "rgba(255, 255, 255, 0.48)");
      halo.addColorStop(0.62, "rgba(232, 238, 248, 0.22)");
      halo.addColorStop(1, "rgba(232, 238, 248, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -6, 98, 0, TAU);
      ctx.fill();

      // 依真實 5 顆肉球相對座標繪製水氣壓痕
      const s = 210 / PAW_ASSET_SIZE;
      const ox = -256 * s;
      const oy = -270 * s;
      ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
      ctx.strokeStyle = "rgba(182, 194, 212, 0.42)";
      ctx.lineWidth = 1.4;
      for (const id of ["main", "toe0", "toe1", "toe2", "toe3"]) {
        const b = PAW_BEAN_LAYERS[id];
        ctx.save();
        ctx.translate(ox + b.cx * s * 1.06, oy + b.cy * s * 1.03);
        ctx.rotate(b.angle || 0);
        ctx.beginPath();
        ctx.ellipse(0, 0, b.rx * s * 1.08, b.ry * s * 1.02, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  // 2) 真實照片級透明貓掌貼玻璃壓扁瞬間
  if (t < retractEnd) {
    let scaleAnim = 1;
    let slideY = 0;
    let squishAmt = 1;
    let pawAlpha = 1;

    if (t < pressStart) {
      const k = t / pressStart;
      const ease = 1 - Math.pow(1 - k, 3);
      scaleAnim = lerp(0.58, 1.04, ease);
      slideY = lerp(56, 0, ease);
      squishAmt = ease * 0.65;
      pawAlpha = clamp(k * 1.6, 0, 1);
    } else if (t <= holdEnd) {
      const ht = t - pressStart;
      const bounce = Math.exp(-ht * 14) * Math.cos(ht * 28) * 0.07;
      scaleAnim = 1.0 + bounce;
      squishAmt = 1.0 + bounce * 0.5;
    } else {
      const k = clamp((t - holdEnd) / (retractEnd - holdEnd), 0, 1);
      const ease = k * k;
      scaleAnim = lerp(1.0, 0.72, ease);
      slideY = lerp(0, 48, ease);
      squishAmt = lerp(1.0, 0.2, ease);
      pawAlpha = 1 - ease;
    }

    ctx.save();
    ctx.globalAlpha = clamp(pawAlpha, 0, 1);
    ctx.translate(0, slideY);
    const flatX = scaleAnim * (1 + 0.14 * squishAmt);
    const flatY = scaleAnim * (1 + 0.07 * squishAmt);
    ctx.scale(flatX, flatY);

    if (recolored) {
      const drawSize = 228;
      ctx.save();
      ctx.shadowColor = "rgba(18, 22, 34, 0.28)";
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 5;
      ctx.drawImage(recolored, -drawSize * 0.5, -drawSize * 0.54, drawSize, drawSize);
      ctx.restore();

      // 肉球緊貼玻璃面產生的壓扁透亮光暈與斜向玻璃反光條
      const s = drawSize / PAW_ASSET_SIZE;
      const ox = -drawSize * 0.5;
      const oy = -drawSize * 0.54;
      for (const id of ["main", "toe0", "toe1", "toe2", "toe3"]) {
        const b = PAW_BEAN_LAYERS[id];
        const bx = ox + b.cx * s;
        const by = oy + b.cy * s;
        const br = Math.max(b.rx, b.ry) * s * 0.82;
        const bg = ctx.createRadialGradient(bx, by, 1, bx, by, br);
        bg.addColorStop(0, `rgba(255, 252, 254, ${(0.26 * squishAmt).toFixed(3)})`);
        bg.addColorStop(0.7, `rgba(255, 240, 245, ${(0.12 * squishAmt).toFixed(3)})`);
        bg.addColorStop(1, "rgba(255, 240, 245, 0)");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, TAU);
        ctx.fill();
      }

      // 斜向玻璃微反光
      const gl = ctx.createLinearGradient(-84, -84, 62, 58);
      gl.addColorStop(0, "rgba(255, 255, 255, 0)");
      gl.addColorStop(0.47, "rgba(255, 255, 255, 0.20)");
      gl.addColorStop(0.55, "rgba(255, 255, 255, 0.04)");
      gl.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.ellipse(0, -10, 74, 86, 0, 0, TAU);
      ctx.fill();
    } else {
      // 極早期離線未解碼回退
      ctx.fillStyle = pal.furBase;
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, TAU);
      ctx.fill();
    }

    if (t >= pressStart && t < pressStart + 0.28) {
      const sa = 1 - (t - pressStart) / 0.28;
      ctx.fillStyle = `rgba(255, 232, 118, ${sa.toFixed(3)})`;
      ctx.font = "700 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("✦", -82, -56);
      ctx.fillText("✦", 82, -48);
      ctx.fillText("✦", 68, 42);
    }

    ctx.restore();
  }

  ctx.restore();
}

// --- Shadow DOM 無邊框完全透明浮現貓掌舞台（徹底移除白底卡片，僅手腕旁 2 顆低調半透明小圓鈕） ---

const PAW_STAGE_CSS = `
  :host {
    all: initial;
    position: fixed;
    inset: 0;
    pointer-events: none;
    font-family: system-ui, -apple-system, sans-serif;
  }
  * {
    box-sizing: border-box;
  }
  .paw-float {
    position: fixed;
    width: ${PAW_STAGE_W}px;
    height: ${PAW_STAGE_H}px;
    background: transparent;
    border: none;
    box-shadow: none;
    pointer-events: none;
    overflow: visible;
    user-select: none;
    touch-action: none;
    animation: pawRiseIn 230ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  @keyframes pawRiseIn {
    from { opacity: 0; transform: translateY(28px) scale(0.92); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  .paw-canvas {
    width: 100%;
    height: 100%;
    display: block;
    background: transparent;
    pointer-events: auto;
    cursor: default;
    filter: drop-shadow(0 10px 18px rgba(16, 18, 28, 0.22));
  }
  .paw-canvas.is-over-paw {
    cursor: grab;
  }
  .paw-canvas.is-down {
    cursor: grabbing;
  }
  .paw-tools {
    position: absolute;
    right: 6px;
    bottom: 22px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    z-index: 2;
    pointer-events: auto;
  }
  .paw-ico-btn {
    all: unset;
    width: 26px;
    height: 26px;
    border-radius: 999px;
    background: rgba(24, 27, 36, 0.48);
    border: 1px solid rgba(255, 255, 255, 0.24);
    -webkit-backdrop-filter: blur(10px);
    backdrop-filter: blur(10px);
    box-shadow: 0 3px 10px rgba(0, 0, 0, 0.16);
    color: rgba(255, 255, 255, 0.90);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    opacity: 0.74;
    transition: opacity 120ms ease, background-color 120ms ease, transform 100ms ease;
  }
  .paw-ico-btn:hover {
    opacity: 1;
    background: rgba(24, 27, 36, 0.76);
  }
  .paw-ico-btn:active {
    transform: scale(0.92);
  }
  .paw-ico-btn:focus-visible {
    opacity: 1;
    outline: 2px solid #6EA0FF;
    outline-offset: 2px;
  }
  .paw-ico-btn.is-sound-on {
    opacity: 0.94;
    background: rgba(43, 92, 230, 0.82);
    border-color: rgba(255, 255, 255, 0.36);
    color: #FFFFFF;
  }
`;

function makeStageSvg(kind) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 20 20");
  svg.setAttribute("width", "13");
  svg.setAttribute("height", "13");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  const add = (d) => {
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", d);
    svg.appendChild(p);
  };
  if (kind === "close") {
    add("M6 6l8 8");
    add("M14 6l-8 8");
  } else if (kind === "bloom") {
    // 極簡肉球張指開花線條圖示（零文字）
    add("M7.3 13.6c0-1.6 1.2-2.7 2.7-2.7s2.7 1.1 2.7 2.7c0 1.2-.9 1.9-1.9 1.7c-.5-.1-1.1-.1-1.6 0c-1 .2-1.9-.5-1.9-1.7z");
    add("M4.2 8.8L5.8 10.2");
    add("M7.6 5.2L8.4 7.5");
    add("M12.4 5.2L11.6 7.5");
    add("M15.8 8.8L14.2 10.2");
  } else if (kind === "sound_on") {
    add("M4.2 8.2h2.8l3.5-3v9.6l-3.5-3H4.2z");
    add("M13.3 7.5a3.5 3.5 0 0 1 0 5");
    add("M15.4 5.6a6 6 0 0 1 0 8.8");
  } else {
    add("M4.2 8.2h2.8l3.5-3v9.6l-3.5-3H4.2z");
    add("M13.2 8l3.2 4");
    add("M16.4 8l-3.2 4");
  }
  return svg;
}

export function createPawPadStage({
  zIndex = 2147483639,
  getAppearance,
  getPaintDoc,
  onSync = null,
  onClose = null,
} = {}) {
  let host = null;
  let shadow = null;
  let wrap = null;
  let canvas = null;
  let ctx = null;
  let soundBtn = null;
  let state = null;
  let open = false;
  let rafId = 0;
  let lastNow = 0;
  let rect = { left: 0, top: 0, width: PAW_STAGE_W, height: PAW_STAGE_H };
  const audio = createPawAudioEngine({ muted: true });

  // 提早暖機解碼三層透明肉掌素材，首次點開零等待！
  ensurePawAssetsLoaded().catch(() => {});

  const ensureHost = () => {
    if (shadow || typeof document === "undefined") return;
    host = document.createElement("div");
    host.dataset.catCompanionPawHost = "1";
    host.style.position = "fixed";
    host.style.inset = "0";
    host.style.pointerEvents = "none";
    host.style.zIndex = String(zIndex);
    shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = PAW_STAGE_CSS;
    shadow.appendChild(style);
    const parent = document.documentElement || document.body;
    if (parent) parent.appendChild(host);
  };

  const updateSoundBtn = () => {
    if (!soundBtn) return;
    const muted = audio.isMuted();
    soundBtn.classList.toggle("is-sound-on", !muted);
    soundBtn.setAttribute("aria-pressed", String(!muted));
    soundBtn.setAttribute("aria-label", muted ? "開啟柔音" : "靜音");
    soundBtn.title = muted ? "開啟柔音" : "靜音";
    soundBtn.replaceChildren(makeStageSvg(muted ? "sound_off" : "sound_on"));
  };

  const handleEvents = (events) => {
    for (const ev of events) {
      if (ev === "squish") audio.playSquish(0.8);
      else if (ev === "release") audio.playRelease(0.65);
      else if (ev === "bloom") audio.playBloom();
      else if (ev === "claw_out") audio.playClawOut();
    }
  };

  const toCanvasLocal = (e) => {
    if (!canvas) return { x: PAW_STAGE_W * 0.5, y: PAW_STAGE_H * 0.55 };
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / (r.width || PAW_STAGE_W)) * PAW_STAGE_W,
      y: ((e.clientY - r.top) / (r.height || PAW_STAGE_H)) * PAW_STAGE_H,
    };
  };

  const tick = (now) => {
    rafId = 0;
    if (!open || !state || !ctx || !canvas) return;
    const dt = clamp((now - lastNow) / 1000, 0.001, 0.033);
    lastNow = now;

    const { events, sync } = stepPawPhysics(state, dt);
    handleEvents(events);

    const purrAmt = sync.mood === "bloom" ? 0.95 : sync.mood === "squish" ? 0.72 * sync.pressure : 0;
    audio.setPurrLevel(purrAmt);

    const app = typeof getAppearance === "function" ? getAppearance() : {};
    const pdoc = typeof getPaintDoc === "function" ? getPaintDoc() : null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderPawPadCanvas(ctx, state, PAW_STAGE_W, PAW_STAGE_H, app, pdoc);

    if (typeof onSync === "function") {
      onSync({
        ...sync,
        screenCursorX: rect.left + sync.localCursorX,
        screenCursorY: rect.top + sync.localCursorY,
      });
    }

    rafId = window.requestAnimationFrame(tick);
  };

  const closeStage = (notify = true) => {
    if (!open) return;
    open = false;
    audio.setPurrLevel(0);
    if (rafId && typeof window !== "undefined") {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap);
    wrap = null;
    canvas = null;
    ctx = null;
    soundBtn = null;
    state = null;
    if (notify && typeof onClose === "function") onClose();
  };

  const api = {
    openAt(anchorX = null, anchorY = null) {
      if (typeof document === "undefined" || typeof window === "undefined") return null;
      ensureHost();
      if (!shadow) return null;
      ensurePawAssetsLoaded().catch(() => {});
      closeStage(false);

      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      const w = PAW_STAGE_W;
      const h = PAW_STAGE_H;

      // 預設直接從視窗右下側自然升起（手腕羽化浮於視窗下緣留足呼吸空間，左側留給活貓貼身坐定）
      const prefLeft = anchorX != null ? anchorX - w * 0.5 : Math.max(148, vw - w - 34);
      const prefTop = anchorY != null ? anchorY - h * 0.5 : Math.max(20, vh - h - 18);
      const left = Math.round(clamp(prefLeft, 12, Math.max(12, vw - w - 12)));
      const top = Math.round(clamp(prefTop, 12, Math.max(12, vh - h - 4)));
      rect = { left, top, width: w, height: h };

      wrap = document.createElement("div");
      wrap.className = "paw-float";
      wrap.setAttribute("role", "dialog");
      wrap.setAttribute("aria-label", "貓肉掌互動");
      wrap.style.left = `${left}px`;
      wrap.style.top = `${top}px`;

      canvas = document.createElement("canvas");
      canvas.className = "paw-canvas";
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx = canvas.getContext("2d");

      const tools = document.createElement("div");
      tools.className = "paw-tools";

      const bloomBtn = document.createElement("button");
      bloomBtn.type = "button";
      bloomBtn.className = "paw-ico-btn";
      bloomBtn.dataset.pawAction = "bloom";
      bloomBtn.setAttribute("aria-label", "肉球開花");
      bloomBtn.title = "肉球開花";
      bloomBtn.appendChild(makeStageSvg("bloom"));
      bloomBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!state) return;
        if (state.bloomTimer > 0.25) {
          state.bloomTimer = 0;
        } else {
          triggerSpreadyToes(state, 2.4);
          audio.playBloom();
        }
      });

      soundBtn = document.createElement("button");
      soundBtn.type = "button";
      soundBtn.className = "paw-ico-btn";
      soundBtn.dataset.pawAction = "sound";
      updateSoundBtn();
      soundBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        audio.toggleMute();
        updateSoundBtn();
        if (!audio.isMuted()) audio.playRelease(0.5);
      });

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "paw-ico-btn";
      closeBtn.dataset.pawAction = "close";
      closeBtn.setAttribute("aria-label", "關閉");
      closeBtn.title = "關閉";
      closeBtn.appendChild(makeStageSvg("close"));
      closeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        closeStage(true);
      });

      tools.append(bloomBtn, soundBtn, closeBtn);
      wrap.append(canvas, tools);
      shadow.appendChild(wrap);

      state = createPawPhysicsState();
      open = true;

      canvas.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || !state) return;
        const pt = toCanvasLocal(e);
        // 點到畫布外圍純透明空白處立即優雅收起，真正零方框感！
        if (!isPointOnPawSilhouette(pt.x, pt.y, state.effectiveBloom || 0) && !findHitPad(state, pt.x, pt.y, 10)) {
          closeStage(true);
          return;
        }
        e.stopPropagation();
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // 忽略不支援 capture 環境
        }
        canvas.classList.add("is-down");
        handleEvents(pointerDownPaw(state, pt.x, pt.y));
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!state) return;
        const pt = toCanvasLocal(e);
        const over = isPointOnPawSilhouette(pt.x, pt.y, state.effectiveBloom || 0) || Boolean(findHitPad(state, pt.x, pt.y, 10));
        canvas.classList.toggle("is-over-paw", over);
        handleEvents(pointerMovePaw(state, pt.x, pt.y, 0.016));
      });
      canvas.addEventListener("pointerup", (e) => {
        if (!state) return;
        canvas.classList.remove("is-down");
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          // 忽略
        }
        handleEvents(pointerUpPaw(state));
      });
      canvas.addEventListener("pointercancel", () => {
        if (!state) return;
        canvas.classList.remove("is-down");
        handleEvents(pointerUpPaw(state));
      });
      canvas.addEventListener("pointerleave", () => {
        if (!state || state.pointer.down) return;
        canvas.classList.remove("is-over-paw");
        handleEvents(pointerLeavePaw(state));
      });

      lastNow = performance.now();
      rafId = window.requestAnimationFrame(tick);
      return { ...rect };
    },

    close: (notify = true) => closeStage(notify),
    isOpen: () => open,
    getRect: () => ({ ...rect }),

    isEventInside(e) {
      if (!host) return false;
      const path = typeof e.composedPath === "function" ? e.composedPath() : [];
      return path.includes(host) || (wrap ? path.includes(wrap) : false);
    },

    playHighFiveSound() {
      audio.playHighFive();
    },

    destroy() {
      closeStage(false);
      audio.destroy();
      if (host && host.parentNode) host.parentNode.removeChild(host);
      host = null;
      shadow = null;
    },
  };

  return api;
}
