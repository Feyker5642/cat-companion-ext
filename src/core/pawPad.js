// 管什麼：高肉感軟 Q 貓肉掌互動引擎（12–16 控制點可變形曲線物理、體積守恆側邊鼓脹、拖曳揉捏與欠阻尼果凍回彈、8 花色真實肉球色、肉球開花與長按亮爪、貼玻璃壓扁擊掌渲染、Shadow DOM 極簡毛玻璃舞台）。
// 誰呼叫：companionRuntime.js、tests/core.test.mjs 與 tools/capture_qa_v13.mjs。
// 關鍵數值：大掌墊 16 控制點、4 趾豆各 12 控制點；長按警告 1.13s–1.35s（220ms 微顫）、>1.35s 亮圓頭小指甲；肉球開花外張 ±18°。

import { resolveCoat } from "./coats.js";
import { createPawAudioEngine } from "./pawAudio.js";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

export const PAW_STAGE_W = 304;
export const PAW_STAGE_H = 314;
export const CLAW_WARN_SEC = 1.13;
export const CLAW_OUT_SEC = 1.35;
export const SPREADY_DEG = 18;

// --- 色彩工具與 8 花色真實肉球色盤（含三花／賓士粉黑花豆、黑貓／暹羅黑巧摩卡暖紫光澤、自訂塗裝繼承） ---

function hexToRgb(hex) {
  if (typeof hex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(hex)) return [120, 128, 142];
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

function mixHex(a, b, t) {
  const ra = hexToRgb(a);
  const rb = hexToRgb(b);
  return rgbToHex(lerp(ra[0], rb[0], t), lerp(ra[1], rb[1], t), lerp(ra[2], rb[2], t));
}

function luminanceOf(hex) {
  const [r, g, b] = hexToRgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

const PINK_BEAN = {
  top: "#FFC4D4",
  mid: "#F492AE",
  deep: "#CF6888",
  flush: "rgba(255, 96, 136, 0.34)",
  dimple: "rgba(154, 48, 82, 0.30)",
  spec: "rgba(255, 248, 250, 0.76)",
  rim: "#B55A77",
};

const MAUVE_BEAN = {
  top: "#DDB0BE",
  mid: "#BC8295",
  deep: "#8B586B",
  flush: "rgba(232, 114, 148, 0.30)",
  dimple: "rgba(88, 42, 60, 0.32)",
  spec: "rgba(255, 240, 246, 0.66)",
  rim: "#744758",
};

const ROSE_BEAN = {
  top: "#D89BA6",
  mid: "#B66F7D",
  deep: "#844856",
  flush: "rgba(235, 110, 134, 0.30)",
  dimple: "rgba(92, 38, 52, 0.32)",
  spec: "rgba(255, 242, 245, 0.66)",
  rim: "#6E3A47",
};

const MOCHA_PLUM_BEAN = {
  top: "#6B546A",
  mid: "#4B384C",
  deep: "#2D2030",
  flush: "rgba(186, 112, 168, 0.32)",
  dimple: "rgba(18, 10, 24, 0.42)",
  spec: "rgba(232, 206, 240, 0.48)",
  rim: "#201524",
};

const SEAL_MOCHA_BEAN = {
  top: "#70534B",
  mid: "#503932",
  deep: "#32221D",
  flush: "rgba(196, 122, 108, 0.30)",
  dimple: "rgba(22, 12, 10, 0.42)",
  spec: "rgba(244, 224, 214, 0.46)",
  rim: "#251714",
};

// 從自訂 2D 塗裝畫布前視圖中央採樣毛色，確保使用者手繪塗裝貓咪的肉掌也與身上毛色一致
function samplePaintedFurColor(paintDoc) {
  if (!paintDoc || !paintDoc.hasCustomEdits || typeof paintDoc.pickColor !== "function") return null;
  const samples = [
    paintDoc.pickColor("front", 128, 168),
    paintDoc.pickColor("front", 108, 178),
    paintDoc.pickColor("front", 148, 178),
    paintDoc.pickColor("front", 128, 108),
  ].filter((s) => s && s.inside && s.a > 200);
  if (!samples.length) return null;
  const avg = [0, 0, 0];
  for (const s of samples) {
    avg[0] += s.r;
    avg[1] += s.g;
    avg[2] += s.b;
  }
  return rgbToHex(avg[0] / samples.length, avg[1] / samples.length, avg[2] / samples.length);
}

export function getPawPalette(appearance = {}, paintDoc = null) {
  const coat = resolveCoat(appearance);
  const id = coat.id;
  const paintedHex = appearance?.paintEnabled !== false ? samplePaintedFurColor(paintDoc) : null;

  // 預設毛皮底色（橘白／賓士採白手套；暹羅採重點深咖爪）
  let furBase = coat.fur;
  let furRim = coat.furRim;
  let furShade = mixHex(coat.fur, "#1F1D24", 0.18);
  let furStroke = coat.innerStroke || "#323D54";
  let furSpot = null;
  let furSpot2 = null;
  let toes = [PINK_BEAN, PINK_BEAN, PINK_BEAN, PINK_BEAN];
  let palm = PINK_BEAN;
  let palmBlotch = null;
  let webColor = "rgba(246, 152, 174, 0.42)";
  let kind = "pink";

  if (id === "cream_white") {
    furBase = "#FFFDF7";
    furRim = "#FFFFFF";
    furShade = "#ECE4D8";
    toes = [PINK_BEAN, PINK_BEAN, PINK_BEAN, PINK_BEAN];
    palm = PINK_BEAN;
    kind = "sakura_pink";
  } else if (id === "ginger_tabby") {
    // 橘白虎斑：奶油小白襪＋上方暖橘袖口＋櫻花粉肉球
    furBase = "#FFF7EB";
    furRim = "#FFFFFF";
    furShade = "#EADBC6";
    furSpot = "#EB8B38";
    toes = [PINK_BEAN, PINK_BEAN, PINK_BEAN, PINK_BEAN];
    palm = PINK_BEAN;
    kind = "sakura_pink";
  } else if (id === "jerry_blue") {
    furBase = "#738498";
    furRim = "#AEBDCF";
    furShade = "#546375";
    toes = [MAUVE_BEAN, MAUVE_BEAN, MAUVE_BEAN, MAUVE_BEAN];
    palm = MAUVE_BEAN;
    webColor = "rgba(202, 134, 154, 0.36)";
    kind = "smoky_mauve";
  } else if (id === "calico") {
    // 三花貓：奶油白掌毛＋橘黑花斑＋粉黑混色花豆！
    furBase = "#FAF6F0";
    furRim = "#FFFFFF";
    furShade = "#E4DCD0";
    furSpot = "#E68332";
    furSpot2 = "#2A2730";
    toes = [PINK_BEAN, MOCHA_PLUM_BEAN, PINK_BEAN, MOCHA_PLUM_BEAN];
    palm = PINK_BEAN;
    palmBlotch = { color: "#433444", deep: "#2B202E", ox: 14, oy: 6, rx: 22, ry: 17 };
    kind = "calico_mixed";
  } else if (id === "tuxedo") {
    // 賓士貓：雪白手套＋炭黑手腕＋粉黑混色花豆！
    furBase = "#F8F9FB";
    furRim = "#FFFFFF";
    furShade = "#DCE1EA";
    furSpot = "#1B1E28";
    toes = [MOCHA_PLUM_BEAN, PINK_BEAN, PINK_BEAN, MOCHA_PLUM_BEAN];
    palm = PINK_BEAN;
    palmBlotch = { color: "#3A2D3C", deep: "#231926", ox: -15, oy: 8, rx: 20, ry: 16 };
    kind = "tuxedo_mixed";
  } else if (id === "silver_tabby") {
    furBase = "#C1C8D1";
    furRim = "#EFF3F8";
    furShade = "#959FA9";
    furSpot = "#444C58";
    toes = [ROSE_BEAN, ROSE_BEAN, ROSE_BEAN, ROSE_BEAN];
    palm = ROSE_BEAN;
    webColor = "rgba(196, 128, 140, 0.36)";
    kind = "dusty_rose";
  } else if (id === "siamese") {
    // 暹羅重點色：焦糖深爪＋深烘焙摩卡肉球
    furBase = "#4A3329";
    furRim = "#735446";
    furShade = "#2E1E17";
    furSpot = "#EDE0CA";
    toes = [SEAL_MOCHA_BEAN, SEAL_MOCHA_BEAN, SEAL_MOCHA_BEAN, SEAL_MOCHA_BEAN];
    palm = SEAL_MOCHA_BEAN;
    webColor = "rgba(156, 108, 98, 0.34)";
    kind = "mocha_seal";
  } else if (id === "cosmic_black") {
    furBase = "#151A2B";
    furRim = "#384B82";
    furShade = "#0B0E18";
    toes = [MOCHA_PLUM_BEAN, MOCHA_PLUM_BEAN, MOCHA_PLUM_BEAN, MOCHA_PLUM_BEAN];
    palm = MOCHA_PLUM_BEAN;
    webColor = "rgba(136, 92, 134, 0.34)";
    kind = "mocha_plum";
  } else {
    // custom 花色依毛色明度自然派生真實肉球色
    const lum = luminanceOf(coat.fur);
    furBase = coat.fur;
    furRim = coat.furRim;
    furShade = mixHex(coat.fur, "#181B28", 0.22);
    const bean = lum > 0.62 ? PINK_BEAN : lum > 0.32 ? MAUVE_BEAN : MOCHA_PLUM_BEAN;
    toes = [bean, bean, bean, bean];
    palm = bean;
    kind = lum > 0.62 ? "custom_pink" : lum > 0.32 ? "custom_mauve" : "custom_mocha";
  }

  // 若使用者啟用自訂 2D 塗裝，繼承塗裝底毛色
  if (paintedHex) {
    furBase = paintedHex;
    furRim = mixHex(paintedHex, "#FFFFFF", 0.35);
    furShade = mixHex(paintedHex, "#1E2232", 0.22);
    furStroke = mixHex(paintedHex, "#1B2030", 0.64);
    furSpot = null;
    furSpot2 = null;
  }

  return {
    id,
    kind,
    furBase,
    furRim,
    furShade,
    furStroke,
    furSpot,
    furSpot2,
    toes,
    palm,
    palmBlotch,
    webColor,
    isDarkFur: luminanceOf(furBase) < 0.24,
  };
}

// --- 12–16 控制點軟 Q 肉球幾何生成（三葉愛心大掌墊 ＋ 4 顆飽滿橢圓趾豆） ---

function buildClosedContourPoints(sampleFn, count) {
  const pts = [];
  for (let i = 0; i < count; i += 1) {
    const theta = (TAU * i) / count;
    const { x, y } = sampleFn(theta);
    pts.push({
      theta,
      rx: x,
      ry: y,
      nx: 0,
      ny: 0,
      dx: 0,
      dy: 0,
      vx: 0,
      vy: 0,
    });
  }
  // 依相鄰弦切線計算精準單位外法線（順時針螢幕座標系下右手法線朝外）
  for (let i = 0; i < count; i += 1) {
    const prev = pts[(i - 1 + count) % count];
    const next = pts[(i + 1) % count];
    const tx = next.rx - prev.rx;
    const ty = next.ry - prev.ry;
    const len = Math.hypot(tx, ty) || 1;
    // 螢幕 Y 向下、theta 順時針增加：外法線為 (ty, -tx)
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

// 經典貓咪大掌墊輪廓：上中飽滿主圓峰＋下左右兩片豐潤肉瓣（16 個控制點）
function createPalmContour(rx = 48, ry = 37) {
  return buildClosedContourPoints((theta) => {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    // 上峰 (-π/2) 微收聚、下半左右兩葉 (+0.26π 與 +0.74π) 外擴、底心 (+π/2) 微凹成柔美三葉心形
    const upperPeak = Math.exp(-Math.pow((s + 1) * 1.35, 2)) * 0.14;
    const lowerLobes = Math.max(0, s) * Math.pow(Math.abs(c), 1.15) * 0.28;
    const bottomIndent = Math.exp(-Math.pow(c * 3.1, 2)) * Math.max(0, s) * 0.19;
    const shoulderTuck = Math.exp(-Math.pow((s + 0.35) * 2.2, 2)) * 0.06;
    const scaleX = 1 + lowerLobes - shoulderTuck;
    const scaleY = 1 + upperPeak - bottomIndent + lowerLobes * 0.25;
    return {
      x: c * rx * scaleX,
      y: s * ry * scaleY,
    };
  }, 16);
}

// 飽滿貓趾豆輪廓：微卵形上潤下圓（12 個控制點）
function createToeContour(rx = 18.5, ry = 23.5) {
  return buildClosedContourPoints((theta) => {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    // 下半略飽滿、頂端溫潤微收
    const plumpBot = 1 + 0.08 * s;
    return {
      x: c * rx * plumpBot,
      y: s * ry,
    };
  }, 12);
}

function createPadEntity({ id, kind, index, cx, cy, rx, ry, angle, spreadSign, spreadWeight, points }) {
  return {
    id,
    kind,
    index,
    baseCx: cx,
    baseCy: cy,
    cx,
    cy,
    rx,
    ry,
    baseAngle: angle,
    angle,
    spreadSign,
    spreadWeight,
    points,
    // 整體重心剪力位移與速度（拖曳揉捏＋果凍整體微晃）
    ox: 0,
    oy: 0,
    ovx: 0,
    ovy: 0,
    // 按壓／懸停／充血動態量
    hover: 0,
    pressure: 0,
    targetPressure: 0,
    pressLocalX: 0,
    pressLocalY: 0,
    coupledPushX: 0,
    coupledPushY: 0,
    coupledBulge: 0,
    bulgeScale: 1,
  };
}

// 建立 0 DOM 依賴的軟 Q 貓肉掌物理狀態（基準畫布 304×314）
export function createPawPhysicsState() {
  const palm = createPadEntity({
    id: "palm",
    kind: "palm",
    index: -1,
    cx: 152,
    cy: 204,
    rx: 49,
    ry: 37,
    angle: 0,
    spreadSign: 0,
    spreadWeight: 0,
    points: createPalmContour(49, 37),
  });

  // 4 顆飽滿貓趾豆弧形排列（外左、內左、內右、外右）
  const toeSpecs = [
    { id: "toe0", index: 0, cx: 74, cy: 146, rx: 18.2, ry: 23.2, angle: -0.44, spreadSign: -1, spreadWeight: 1.0 },
    { id: "toe1", index: 1, cx: 121, cy: 108, rx: 19.2, ry: 24.8, angle: -0.14, spreadSign: -1, spreadWeight: 0.45 },
    { id: "toe2", index: 2, cx: 183, cy: 108, rx: 19.2, ry: 24.8, angle: 0.14, spreadSign: 1, spreadWeight: 0.45 },
    { id: "toe3", index: 3, cx: 230, cy: 146, rx: 18.2, ry: 23.2, angle: 0.44, spreadSign: 1, spreadWeight: 1.0 },
  ];

  const toes = toeSpecs.map((sp) =>
    createPadEntity({
      ...sp,
      kind: "toe",
      points: createToeContour(sp.rx, sp.ry),
    }),
  );

  return {
    w: PAW_STAGE_W,
    h: PAW_STAGE_H,
    time: 0,
    palm,
    toes,
    pads: [palm, ...toes],
    pointer: {
      x: 152,
      y: 165,
      inside: false,
      down: false,
      activePadId: null,
      hoverPadId: null,
      downX: 0,
      downY: 0,
      lastX: 0,
      lastY: 0,
      velX: 0,
      velY: 0,
    },
    // 肉球開花（Spready Toes）狀態
    strokeTracker: {
      toes: new Set(),
      windowTimer: 0,
    },
    bloomTimer: 0,
    bloomAmount: 0,
    bloomVel: 0,
    // 長按微顫警告＋圓頭小指甲
    holdPadId: null,
    holdDuration: 0,
    clawWarn: false,
    clawActive: false,
    clawExtend: 0,
    clawVel: 0,
    recoilY: 0,
    recoilVel: 0,
    tremorAmp: 0,
    // 柔波紋（接觸波紋與開花呼嚕波）
    ripples: [],
  };
}

function worldToPadLocal(pad, wx, wy) {
  const dx = wx - (pad.cx + pad.ox);
  const dy = wy - (pad.cy + pad.oy);
  const c = Math.cos(-pad.angle);
  const s = Math.sin(-pad.angle);
  return {
    x: dx * c - dy * s,
    y: dx * s + dy * c,
  };
}

function findHitPad(state, wx, wy, padMargin = 6) {
  // 優先檢查 4 趾豆再檢查大掌墊，避免交界誤判
  for (let i = state.pads.length - 1; i >= 0; i -= 1) {
    const pad = state.pads[i];
    const loc = worldToPadLocal(pad, wx, wy);
    const nx = loc.x / (pad.rx + padMargin);
    const ny = loc.y / (pad.ry + padMargin);
    if (nx * nx + ny * ny <= 1.06) return pad;
  }
  return null;
}

function registerToeStroke(state, toeId) {
  if (!toeId || !toeId.startsWith("toe")) return false;
  state.strokeTracker.windowTimer = 1.55;
  state.strokeTracker.toes.add(toeId);
  // 連續輕掃 3–4 顆不同趾豆立刻觸發肉球開花！
  if (state.strokeTracker.toes.size >= 3) {
    state.strokeTracker.toes.clear();
    state.bloomTimer = Math.max(state.bloomTimer, 1.85);
    state.ripples.push({
      x: state.palm.cx,
      y: state.palm.cy - 22,
      r: 22,
      maxR: 138,
      life: 0.9,
      maxLife: 0.9,
      kind: "bloom",
    });
    return true;
  }
  return false;
}

export function triggerSpreadyToes(state, duration = 1.9) {
  state.bloomTimer = Math.max(state.bloomTimer, duration);
  state.ripples.push({
    x: state.palm.cx,
    y: state.palm.cy - 22,
    r: 24,
    maxR: 138,
    life: 0.9,
    maxLife: 0.9,
    kind: "bloom",
  });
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

  const hit = findHitPad(state, x, y, 7);
  p.activePadId = hit ? hit.id : null;
  p.hoverPadId = p.activePadId;
  state.holdPadId = p.activePadId;
  state.holdDuration = 0;
  state.clawWarn = false;
  state.clawActive = false;

  const events = [];
  if (hit) {
    const loc = worldToPadLocal(hit, x, y);
    hit.pressLocalX = clamp(loc.x, -hit.rx * 0.85, hit.rx * 0.85);
    hit.pressLocalY = clamp(loc.y, -hit.ry * 0.85, hit.ry * 0.85);
    hit.targetPressure = 1;

    // 瞬間按下軟 Q 衝量：接觸點局部內凹＋周圍外膨（體積守恆初始脈衝）
    for (const pt of hit.points) {
      const dist = Math.hypot(pt.rx - hit.pressLocalX, pt.ry - hit.pressLocalY);
      const nearContact = Math.exp(-Math.pow(dist / (Math.min(hit.rx, hit.ry) * 0.62), 2));
      const indent = nearContact * 28;
      const sideBulge = (1 - nearContact * 0.55) * 44;
      pt.vx += pt.nx * (sideBulge - indent);
      pt.vy += pt.ny * (sideBulge - indent);
    }

    // 接觸柔波紋
    state.ripples.push({
      x,
      y,
      r: 5,
      maxR: 36,
      life: 0.42,
      maxLife: 0.42,
      kind: "touch",
    });

    if (hit.kind === "toe" && registerToeStroke(state, hit.id)) {
      events.push("bloom");
    }
    events.push("squish");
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
  const hit = findHitPad(state, x, y, 7);
  const prevHover = p.hoverPadId;
  p.hoverPadId = hit ? hit.id : null;

  // 滑鼠輕掃過不同趾豆（即使未按下或輕按拖曳皆可累積掃描觸發開花！）
  if (hit && hit.kind === "toe" && hit.id !== prevHover) {
    if (registerToeStroke(state, hit.id)) {
      events.push("bloom");
    }
  }

  if (p.down) {
    // 若拖曳移動距離明顯，進入揉捏剪切而非原地死按
    const moveDist = Math.hypot(dx, dy);
    if (hit && hit.id !== p.activePadId && moveDist > 1.5) {
      // 滑入另一顆肉球：原肉球軟彈回震，新肉球順滑接手按壓
      const oldPad = state.pads.find((pd) => pd.id === p.activePadId);
      if (oldPad) {
        oldPad.targetPressure = 0;
        applyReleaseJellyImpulse(oldPad);
      }
      p.activePadId = hit.id;
      state.holdPadId = hit.id;
      state.holdDuration = 0;
      state.clawWarn = false;
      if (state.clawActive) {
        state.clawActive = false;
        events.push("claw_in");
      }
      events.push("squish");
    }

    const activePad = state.pads.find((pd) => pd.id === p.activePadId);
    if (activePad) {
      const loc = worldToPadLocal(activePad, x, y);
      activePad.pressLocalX = clamp(loc.x, -activePad.rx * 0.9, activePad.rx * 0.9);
      activePad.pressLocalY = clamp(loc.y, -activePad.ry * 0.9, activePad.ry * 0.9);
      activePad.targetPressure = 1;

      // 拖曳揉捏剪切力：肉球帶著微黏滯彈性跟著指腹方向偏移！
      const shearLim = activePad.kind === "palm" ? 13.5 : 10.5;
      activePad.ovx += clamp(dx * 16, -240, 240);
      activePad.ovy += clamp(dy * 16, -240, 240);
      activePad.ox = clamp(activePad.ox, -shearLim, shearLim);
      activePad.oy = clamp(activePad.oy, -shearLim, shearLim);

      // 揉捏時拖曳速度較快會把長按死壓計時減緩，讓溫柔畫圓揉捏享受呼嚕不誤觸亮爪
      if (moveDist > 2.2) {
        state.holdDuration = Math.max(0, state.holdDuration - safeDt * 1.45);
      }
    }
  }

  return events;
}

function applyReleaseJellyImpulse(pad) {
  // 鬆手瞬間卸載壓力並施放欠阻尼果凍 Q 彈反衝，產生 1.5–2 次明顯果凍回彈抖動！
  pad.pressure *= 0.28;
  for (const pt of pad.points) {
    pt.vx += -pt.nx * 78 + (Math.random() - 0.5) * 8;
    pt.vy += -pt.ny * 78 + (Math.random() - 0.5) * 8;
  }
  pad.ovx *= 1.24;
  pad.ovy *= 1.24;
}

export function pointerUpPaw(state) {
  const p = state.pointer;
  const events = [];
  const activePad = state.pads.find((pd) => pd.id === p.activePadId);
  if (activePad) {
    activePad.targetPressure = 0;
    applyReleaseJellyImpulse(activePad);
    events.push("release");
  }
  p.down = false;
  p.activePadId = null;
  state.holdPadId = null;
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

// 步進全部 64 個軟組織控制點彈簧、體積守恆鼓脹、跨豆連動、開花與長按亮爪狀態
export function stepPawPhysics(state, rawDt) {
  const dt = clamp(rawDt, 0.001, 0.033);
  state.time += dt;
  const events = [];

  // 1) 輕掃開花追蹤窗衰減
  if (state.strokeTracker.windowTimer > 0) {
    state.strokeTracker.windowTimer = Math.max(0, state.strokeTracker.windowTimer - dt);
    if (state.strokeTracker.windowTimer === 0) {
      state.strokeTracker.toes.clear();
    }
  }

  // 2) 肉球開花（Spready Toes）彈簧
  if (state.bloomTimer > 0) {
    state.bloomTimer = Math.max(0, state.bloomTimer - dt);
  }
  const targetBloom = state.bloomTimer > 0 ? 1 : 0;
  state.bloomVel += ((targetBloom - state.bloomAmount) * 145 - state.bloomVel * 13.5) * dt;
  state.bloomAmount = clamp(state.bloomAmount + state.bloomVel * dt, 0, 1.18);

  // 3) 長按同一顆肉球 > 1.13s 微顫警告 → > 1.35s 亮圓頭小指甲＋微縮抗議
  if (state.pointer.down && state.holdPadId) {
    state.holdDuration += dt;
    if (!state.clawWarn && state.holdDuration >= CLAW_WARN_SEC) {
      state.clawWarn = true;
      events.push("claw_warn");
    }
    if (!state.clawActive && state.holdDuration >= CLAW_OUT_SEC) {
      state.clawActive = true;
      state.recoilVel += 88;
      events.push("claw_out");
    }
  } else {
    state.holdDuration = 0;
    state.clawWarn = false;
    state.clawActive = false;
  }

  const targetClaw = state.clawActive ? 1 : 0;
  state.clawVel += ((targetClaw - state.clawExtend) * 320 - state.clawVel * 20) * dt;
  state.clawExtend = clamp(state.clawExtend + state.clawVel * dt, 0, 1.12);

  const targetRecoil = state.clawActive ? 9.5 : 0;
  state.recoilVel += ((targetRecoil - state.recoilY) * 190 - state.recoilVel * 16) * dt;
  state.recoilY = clamp(state.recoilY + state.recoilVel * dt, -3, 14);

  const targetTremor = state.clawActive ? 1.1 : state.clawWarn ? 1.65 : 0;
  state.tremorAmp = lerp(state.tremorAmp, targetTremor, clamp(dt * 18, 0, 1));

  // 4) 更新 4 顆趾豆因開花外展（±18°）與整體微縮之基礎定位
  const spreadRad = (SPREADY_DEG * Math.PI) / 180;
  const pivotX = state.palm.baseCx;
  const pivotY = state.palm.baseCy + 4;
  for (const toe of state.toes) {
    const dAng = toe.spreadSign * spreadRad * toe.spreadWeight * state.bloomAmount;
    const radialStretch = 1 + 0.105 * state.bloomAmount * (0.65 + 0.35 * toe.spreadWeight);
    const vx = (toe.baseCx - pivotX) * radialStretch;
    const vy = (toe.baseCy - pivotY) * radialStretch;
    const ca = Math.cos(dAng);
    const sa = Math.sin(dAng);
    toe.cx = pivotX + (vx * ca - vy * sa);
    toe.cy = pivotY + (vx * sa + vy * ca);
    toe.angle = toe.baseAngle + dAng * 1.08;
  }

  // 5) 跨肉球連動擠壓：壓大掌墊時周圍 4 趾向外微推微脹；壓趾豆時微推鄰近肉球
  for (const pad of state.pads) {
    pad.coupledPushX = 0;
    pad.coupledPushY = 0;
    pad.coupledBulge = 0;
  }
  const activePad = state.pads.find((pd) => pd.id === state.pointer.activePadId);
  if (activePad && activePad.pressure > 0.02) {
    for (const other of state.pads) {
      if (other === activePad) continue;
      const dx = other.cx - activePad.cx;
      const dy = other.cy - activePad.cy;
      const dist = Math.hypot(dx, dy) || 1;
      if (activePad.kind === "palm") {
        // 按大掌墊 → 4 顆趾豆同步向外推開 4.2px 並微微膨脹！
        const push = 4.4 * activePad.pressure;
        other.coupledPushX += (dx / dist) * push;
        other.coupledPushY += (dy / dist) * push;
        other.coupledBulge += 0.065 * activePad.pressure;
      } else if (dist < 105) {
        const falloff = clamp(1 - dist / 105, 0, 1);
        const push = 3.2 * falloff * activePad.pressure;
        other.coupledPushX += (dx / dist) * push;
        other.coupledPushY += (dy / dist) * push;
        other.coupledBulge += 0.04 * falloff * activePad.pressure;
      }
    }
  }

  // 6) 更新每顆肉球的懸停隆起、壓力漸變、重心揉捏彈簧與 12–16 控制點軟組織物理
  for (const pad of state.pads) {
    const isHover = state.pointer.inside && state.pointer.hoverPadId === pad.id;
    const isPressed = state.pointer.down && state.pointer.activePadId === pad.id;
    pad.targetPressure = isPressed ? 1 : 0;

    pad.hover = lerp(pad.hover, isHover ? 1 : 0, clamp(dt * 12, 0, 1));
    // 鬆手時接觸力瞬間釋放（dt * 36），讓軟組織慣性自由彈出真實果凍回震！
    pad.pressure = lerp(pad.pressure, pad.targetPressure, clamp(dt * (isPressed ? 20 : 36), 0, 1));

    // 重心揉捏位移欠阻尼彈簧（鬆手後 Q 彈回原位）
    const targetOx = pad.coupledPushX + (isHover && !isPressed ? clamp((state.pointer.x - pad.cx) * 0.04, -2.2, 2.2) : 0);
    const targetOy = pad.coupledPushY + (isHover && !isPressed ? -1.6 : 0);
    pad.ovx += ((targetOx - pad.ox) * 205 - pad.ovx * 9.2) * dt;
    pad.ovy += ((targetOy - pad.oy) * 205 - pad.ovy * 9.2) * dt;
    pad.ox = clamp(pad.ox + pad.ovx * dt, -15, 15);
    pad.oy = clamp(pad.oy + pad.ovy * dt, -15, 15);

    const pts = pad.points;
    const n = pts.length;
    const minR = Math.min(pad.rx, pad.ry);
    const hoverLift = pad.hover * (1 - pad.pressure) * 1.45;
    // 體積守恆基礎膨脹量：主壓高達 +16.5%，連動膨脹約 +6.5%
    const volumeExpansion = pad.pressure * (pad.kind === "palm" ? 7.6 : 4.2) + pad.coupledBulge * minR * 0.55;

    // 欠阻尼果凍係數（ζ ≈ 0.28，鬆手有 1.5–2 次明顯 Q 彈麻糬回震！）
    const springK = pad.kind === "palm" ? 235 : 260;
    const dampingC = pad.kind === "palm" ? 8.4 : 9.2;
    const neighborK = 68;

    for (let i = 0; i < n; i += 1) {
      const pt = pts[i];
      const prev = pts[(i - 1 + n) % n];
      const next = pts[(i + 1) % n];

      let targetDx = pt.nx * hoverLift;
      let targetDy = pt.ny * hoverLift;

      if (pad.pressure > 0.01) {
        // 離按壓點越近的邊緣產生「局部壓陷凹窩」，而其餘側邊產生「體積守恆向外鼓脹」！
        const distToPress = Math.hypot(pt.rx - pad.pressLocalX, pt.ry - pad.pressLocalY);
        const rimFocus = Math.exp(-Math.pow(distToPress / (minR * 0.68), 2));
        const pressRadiusNorm = clamp(Math.hypot(pad.pressLocalX / pad.rx, pad.pressLocalY / pad.ry), 0, 1);
        // 按壓在邊緣附近時局部凹陷最強；按壓在正中央時四周均勻飽滿鼓脹
        const localIndent = rimFocus * (0.28 + 0.72 * pressRadiusNorm) * (pad.kind === "palm" ? 8.2 : 4.6) * pad.pressure;
        const sideCompensate = (1 + 0.35 * (1 - rimFocus)) * volumeExpansion;
        const netNormal = sideCompensate - localIndent;
        targetDx += pt.nx * netNormal;
        targetDy += pt.ny * netNormal;
      } else if (pad.coupledBulge > 0.005) {
        targetDx += pt.nx * volumeExpansion;
        targetDy += pt.ny * volumeExpansion;
      }

      // 相鄰控制點表皮張力耦合，確保輪廓始終如Q彈麻糬般滑順不出現尖角
      const nbDx = (prev.dx + next.dx) * 0.5 - pt.dx;
      const nbDy = (prev.dy + next.dy) * 0.5 - pt.dy;

      const fx = (targetDx - pt.dx) * springK + nbDx * neighborK - pt.vx * dampingC;
      const fy = (targetDy - pt.dy) * springK + nbDy * neighborK - pt.vy * dampingC;
      pt.vx += fx * dt;
      pt.vy += fy * dt;
    }

    for (let i = 0; i < n; i += 1) {
      const pt = pts[i];
      pt.dx = clamp(pt.dx + pt.vx * dt, -18, 18);
      pt.dy = clamp(pt.dy + pt.vy * dt, -18, 18);
    }
  }

  // 7) 柔波紋更新
  for (let i = state.ripples.length - 1; i >= 0; i -= 1) {
    const rp = state.ripples[i];
    rp.life -= dt;
    const prog = 1 - Math.max(0, rp.life / rp.maxLife);
    rp.r = lerp(rp.kind === "bloom" ? 22 : 5, rp.maxR, 1 - Math.pow(1 - prog, 2.2));
    if (rp.life <= 0) state.ripples.splice(i, 1);
  }

  // 計算同步給旁邊 18 骨活貓的即時狀態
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
      clawWarn: state.clawWarn,
      clawActive: state.clawActive,
      clawExtend: state.clawExtend,
      localCursorX: state.pointer.x,
      localCursorY: state.pointer.y,
    },
  };
}

// 供單元測試量測單顆肉球之實時包圍寬高、面積與局部形變量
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

// --- Canvas 2D 高肉感繪製器 ---

function traceClosedSmoothPoints(ctx, pts) {
  const n = pts.length;
  if (n < 3) return;
  const firstMidX = (pts[n - 1].x + pts[0].x) * 0.5;
  const firstMidY = (pts[n - 1].y + pts[0].y) * 0.5;
  ctx.beginPath();
  ctx.moveTo(firstMidX, firstMidY);
  for (let i = 0; i < n; i += 1) {
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + next.x) * 0.5, (cur.y + next.y) * 0.5);
  }
  ctx.closePath();
}

// 繪製可愛圓潤半透明貓小爪（長按 >1.35s 從趾尖毛縫滑出，清晰探出毛緣上方、圓頭無銳刺！）
function drawCuteClaw(ctx, toe, extend, inkColor) {
  if (extend <= 0.02) return;
  const len = 22 * extend;
  const baseW = 7.4 * (0.72 + 0.28 * extend);
  // 精準對準各趾毛峰頂緣（毛緣約在 toe 中心上方 34px），讓小指甲半截自然探出毛縫！
  const sheathOffset = toe.ry + 11.5;

  ctx.save();
  ctx.translate(toe.cx + toe.ox * 0.55, toe.cy + toe.oy * 0.55);
  ctx.rotate(toe.angle);
  ctx.translate(0, -sheathOffset);

  // 可愛小毛縫口袋陰影（表現指甲從肉趾毛鞘滑出的立體感）
  ctx.fillStyle = "rgba(42, 34, 48, 0.30)";
  ctx.beginPath();
  ctx.ellipse(0, 2.2, baseW * 0.92, 2.8, 0, 0, TAU);
  ctx.fill();

  // 圓潤珠光象牙白半透明小彎爪（柔和圓頭、帶暖粉根部透光，可愛抗議毫不尖銳）
  const g = ctx.createLinearGradient(-baseW * 0.4, -len, baseW * 0.4, 3);
  g.addColorStop(0, "rgba(255, 255, 252, 0.98)");
  g.addColorStop(0.58, "rgba(249, 240, 232, 0.95)");
  g.addColorStop(1, "rgba(232, 206, 204, 0.92)");
  ctx.fillStyle = g;
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 1.45;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-baseW * 0.52, 2.0);
  ctx.bezierCurveTo(-baseW * 0.56, -len * 0.48, -baseW * 0.36, -len * 0.88, -1.3, -len);
  ctx.quadraticCurveTo(0.4, -len - 2.6, 2.1, -len + 0.4);
  ctx.bezierCurveTo(baseW * 0.46, -len * 0.72, baseW * 0.56, -len * 0.36, baseW * 0.52, 2.0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 珠光絲滑高光弧
  ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
  ctx.lineWidth = 1.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-1.3, -len * 0.22);
  ctx.quadraticCurveTo(-1.6, -len * 0.62, -0.3, -len * 0.84);
  ctx.stroke();
  ctx.restore();
}

function drawSquishyPad(ctx, pad, beanStyle, blotch, pointerLocal, inkStroke) {
  ctx.save();
  ctx.translate(pad.cx + pad.ox, pad.cy + pad.oy);
  ctx.rotate(pad.angle);

  const deformed = pad.points.map((pt) => ({
    x: pt.rx + pt.dx,
    y: pt.ry + pt.dy,
  }));

  // 1) 柔軟毛窩包覆陰影（讓肉球厚實地深嵌在鬆軟貓毛裡，呈現豐潤麻糬立體度）
  ctx.save();
  ctx.translate(0, 4.0 - pad.pressure * 1.6);
  traceClosedSmoothPoints(ctx, deformed);
  ctx.fillStyle = "rgba(38, 24, 42, 0.18)";
  ctx.fill();
  ctx.restore();

  // 2) 主脂肪墊立體多層漸層（上左奶油柔亮、中段飽滿彈潤、下緣厚實暖深）
  traceClosedSmoothPoints(ctx, deformed);
  const gX = -pad.rx * 0.24 + pad.hover * clamp(pointerLocal.x * 0.12, -5, 5);
  const gY = -pad.ry * 0.36 + pad.pressure * 4.5;
  const rad = Math.max(pad.rx, pad.ry) * 1.32;
  const baseGrad = ctx.createRadialGradient(gX, gY, rad * 0.06, 0, pad.ry * 0.18, rad);
  baseGrad.addColorStop(0, beanStyle.top);
  baseGrad.addColorStop(0.52, beanStyle.mid);
  baseGrad.addColorStop(0.88, beanStyle.deep);
  baseGrad.addColorStop(1, beanStyle.rim);
  ctx.fillStyle = baseGrad;
  ctx.fill();

  // 3) 裁切於變形肉球內部之細節層（三花／賓士花斑、次表面暖紅充血、深陷有機指腹凹窩、動態滑動絲絨高光）
  ctx.save();
  traceClosedSmoothPoints(ctx, deformed);
  ctx.clip();

  // 三花／賓士大掌墊不對稱雙色花斑
  if (blotch) {
    const bg = ctx.createRadialGradient(blotch.ox - 4, blotch.oy - 4, 2, blotch.ox, blotch.oy, blotch.rx * 1.25);
    bg.addColorStop(0, blotch.color);
    bg.addColorStop(1, blotch.deep);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(blotch.ox, blotch.oy, blotch.rx, blotch.ry, 0.25, 0, TAU);
    ctx.fill();
  }

  // 次表面暖紅充血光澤（按壓時整顆肉球邊緣脂肪透出溫潤暖粉紅光！）
  if (pad.pressure > 0.03) {
    const flushGrad = ctx.createRadialGradient(
      pad.pressLocalX,
      pad.pressLocalY,
      rad * 0.14,
      pad.pressLocalX,
      pad.pressLocalY,
      rad * 1.05,
    );
    flushGrad.addColorStop(0, "rgba(255, 118, 152, 0)");
    flushGrad.addColorStop(0.48, beanStyle.flush);
    flushGrad.addColorStop(0.82, beanStyle.flush);
    flushGrad.addColorStop(1, "rgba(255, 96, 136, 0)");
    ctx.globalAlpha = clamp(pad.pressure * 1.15, 0, 1);
    ctx.fillStyle = flushGrad;
    ctx.fillRect(-pad.rx * 1.8, -pad.ry * 1.8, pad.rx * 3.6, pad.ry * 3.6);
    ctx.globalAlpha = 1;
  }

  // 指腹按壓有機凹窩（Shape-from-Shading：柔和橢圓深陷暗暈＋下緣飽滿受光膨脹唇，完全無生硬標靶圈！）
  if (pad.pressure > 0.04) {
    const dimpleRx = (pad.kind === "palm" ? 26 : 14.5) * (0.82 + 0.18 * pad.pressure);
    const dimpleRy = dimpleRx * 0.82;
    const dx = pad.pressLocalX;
    const dy = pad.pressLocalY;

    ctx.save();
    ctx.translate(dx, dy);
    ctx.scale(1, dimpleRy / dimpleRx);
    // 深陷中心柔和暗影（上緣偏深模擬光線由上左照入凹坑）
    const dGrad = ctx.createRadialGradient(-dimpleRx * 0.18, -dimpleRx * 0.22, dimpleRx * 0.06, 0, 0, dimpleRx);
    dGrad.addColorStop(0, beanStyle.dimple);
    dGrad.addColorStop(0.55, "rgba(136, 44, 74, 0.16)");
    dGrad.addColorStop(1, "rgba(136, 44, 74, 0)");
    ctx.globalAlpha = clamp(pad.pressure * 1.15, 0, 1);
    ctx.fillStyle = dGrad;
    ctx.beginPath();
    ctx.arc(0, 0, dimpleRx, 0, TAU);
    ctx.fill();

    // 凹窩下方柔光膨脹受光唇（讓指腹凹痕立刻有 3D 深陷矽膠墊觸感）
    const rimGrad = ctx.createRadialGradient(dimpleRx * 0.22, dimpleRx * 0.34, 1, dimpleRx * 0.22, dimpleRx * 0.34, dimpleRx * 0.72);
    rimGrad.addColorStop(0, beanStyle.spec);
    rimGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.globalAlpha = pad.pressure * 0.42;
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(dimpleRx * 0.22, dimpleRx * 0.34, dimpleRx * 0.72, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // 絲絨緞面柔光高光（隨游標預接觸偏向、按壓時拉長變寬位移！）
  const hlShiftX = -pad.rx * 0.26 + pad.hover * clamp(pointerLocal.x * 0.14, -4, 4) - pad.pressure * clamp(pad.pressLocalX * 0.16, -6, 6);
  const hlShiftY = -pad.ry * 0.35 + pad.hover * clamp(pointerLocal.y * 0.08, -2.5, 2.5) + pad.pressure * 2.5;
  const hlRx = (pad.kind === "palm" ? 18.5 : 7.4) * (1 + pad.pressure * 0.28);
  const hlRy = (pad.kind === "palm" ? 8.2 : 4.0) * (1 - pad.pressure * 0.16);

  ctx.save();
  ctx.translate(hlShiftX, hlShiftY);
  ctx.rotate(-0.32);
  const hlGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, hlRx);
  hlGrad.addColorStop(0, beanStyle.spec);
  hlGrad.addColorStop(0.6, "rgba(255, 248, 250, 0.22)");
  hlGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = hlGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, hlRx, hlRy, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // 掌墊下緣柔和環境反光弧（呈現豐盈圓嘟嘟彈性厚度）
  ctx.strokeStyle = "rgba(255, 246, 248, 0.32)";
  ctx.lineWidth = pad.kind === "palm" ? 3.8 : 2.3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, pad.ry * 0.06, Math.min(pad.rx, pad.ry) * 0.85, 0.22 * Math.PI, 0.78 * Math.PI);
  ctx.stroke();

  ctx.restore(); // 結束 clip

  // 4) 柔和暖邊輪廓（與貓咪本體手繪貼紙畫風統一）
  traceClosedSmoothPoints(ctx, deformed);
  ctx.strokeStyle = beanStyle.rim;
  ctx.globalAlpha = 0.56;
  ctx.lineWidth = 1.45;
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.restore();
}

// 繪製外圈毛茸茸山竹貓掌手背＋花色斑塊＋長毛細柔絲狀趾間毛
function drawPlushPawFurBase(ctx, state, pal, materialId) {
  const bloom = state.bloomAmount;
  const cx = 152;
  const cy = 192;

  ctx.save();

  // 柔和舞台落地微陰影
  ctx.save();
  ctx.translate(cx, 254);
  ctx.fillStyle = "rgba(31, 29, 36, 0.08)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 108 + bloom * 8, 52, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // 建立飽滿圓潤「山竹手」毛茸茸貓掌外型（隨 4 趾開花同步外張，兩側圓潤毛感一體成形絕不切斑塊！）
  const traceFurSilhouette = () => {
    const t0 = state.toes[0];
    const t1 = state.toes[1];
    const t2 = state.toes[2];
    const t3 = state.toes[3];
    const fluff = materialId === "long_fur" ? 5.5 : materialId === "fluffy" ? 3.2 : 0;

    ctx.beginPath();
    ctx.moveTo(cx - 76 - fluff * 0.4, state.h + 18);
    ctx.bezierCurveTo(cx - 102 - fluff, 258, t0.cx - 38 - fluff, t0.cy + 44, t0.cx - 28 - fluff * 0.4, t0.cy + 2);
    // 左外趾 t0 圓潤毛頂
    ctx.bezierCurveTo(t0.cx - 29, t0.cy - 34, t0.cx + 12, t0.cy - 44, (t0.cx + t1.cx) * 0.5 - 3, (t0.cy + t1.cy) * 0.5 - 24);
    // 內左趾 t1 圓潤毛頂
    ctx.bezierCurveTo(t1.cx - 20, t1.cy - 44, t1.cx + 22, t1.cy - 46, (t1.cx + t2.cx) * 0.5, t1.cy - 28 + bloom * 8);
    // 內右趾 t2 圓潤毛頂
    ctx.bezierCurveTo(t2.cx - 22, t2.cy - 46, t2.cx + 20, t2.cy - 44, (t2.cx + t3.cx) * 0.5 + 3, (t2.cy + t3.cy) * 0.5 - 24);
    // 右外趾 t3 圓潤毛頂
    ctx.bezierCurveTo(t3.cx - 12, t3.cy - 44, t3.cx + 29, t3.cy - 34, t3.cx + 28 + fluff * 0.4, t3.cy + 2);
    // 右側蓬鬆飽滿掌緣收進手腕
    ctx.bezierCurveTo(t3.cx + 38 + fluff, t3.cy + 44, cx + 102 + fluff, 258, cx + 76 + fluff * 0.4, state.h + 18);
    ctx.closePath();
  };

  // 1) 純白貼紙微光外緣（呼應貓本體的純白刀模貼紙質感）
  traceFurSilhouette();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.94)";
  ctx.lineWidth = 10;
  ctx.lineJoin = "round";
  ctx.stroke();

  // 2) 毛皮底色與柔和 3D 球面蓬鬆體積光
  traceFurSilhouette();
  const furGrad = ctx.createRadialGradient(cx - 24, cy - 42, 18, cx, cy + 22, 154);
  furGrad.addColorStop(0, pal.furRim);
  furGrad.addColorStop(0.56, pal.furBase);
  furGrad.addColorStop(1, pal.furShade);
  ctx.fillStyle = furGrad;
  ctx.fill();

  // 3) 花色專屬毛斑（全部嚴格 clip 於毛掌剪影內，絕不被外部毛簇切出白三角！）
  ctx.save();
  traceFurSilhouette();
  ctx.clip();

  if (pal.id === "ginger_tabby" && pal.furSpot) {
    const g = ctx.createLinearGradient(0, 236, 0, state.h);
    g.addColorStop(0, "rgba(235, 139, 56, 0)");
    g.addColorStop(0.45, pal.furSpot);
    g.addColorStop(1, "#D87624");
    ctx.fillStyle = g;
    ctx.fillRect(0, 236, state.w, 90);
  } else if (pal.id === "tuxedo" && pal.furSpot) {
    const g = ctx.createLinearGradient(0, 248, 0, state.h);
    g.addColorStop(0, "rgba(27, 30, 40, 0)");
    g.addColorStop(0.35, pal.furSpot);
    g.addColorStop(1, "#12151E");
    ctx.fillStyle = g;
    ctx.fillRect(0, 248, state.w, 80);
  } else if (pal.id === "calico") {
    ctx.fillStyle = pal.furSpot;
    ctx.beginPath();
    ctx.ellipse(68, 236, 46, 36, -0.28, 0, TAU);
    ctx.fill();
    ctx.fillStyle = pal.furSpot2;
    ctx.beginPath();
    ctx.ellipse(236, 152, 36, 40, 0.25, 0, TAU);
    ctx.fill();
  } else if (pal.id === "silver_tabby" && pal.furSpot) {
    ctx.strokeStyle = "rgba(52, 59, 70, 0.36)";
    ctx.lineWidth = 6.5;
    ctx.lineCap = "round";
    for (const [x1, y1, x2, y2] of [
      [48, 224, 92, 240],
      [256, 224, 212, 240],
      [60, 268, 108, 280],
      [244, 268, 196, 280],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  } else if (pal.id === "siamese" && pal.furSpot) {
    const g = ctx.createLinearGradient(0, 234, 0, state.h);
    g.addColorStop(0, "rgba(237, 224, 202, 0)");
    g.addColorStop(0.55, "rgba(237, 224, 202, 0.72)");
    g.addColorStop(1, pal.furSpot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 234, state.w, 90);
  }

  // 趾縫微紅柔嫩肉色（肉球開花時從 4 趾之間溫暖透出！）
  if (bloom > 0.04) {
    ctx.globalAlpha = clamp(bloom * 1.15, 0, 1);
    const gaps = [
      [state.toes[0], state.toes[1]],
      [state.toes[1], state.toes[2]],
      [state.toes[2], state.toes[3]],
    ];
    for (const [a, b] of gaps) {
      const mx = (a.cx + b.cx) * 0.5;
      const my = (a.cy + b.cy) * 0.5 + 10;
      const wg = ctx.createRadialGradient(mx, my, 2, mx, my, 24);
      wg.addColorStop(0, pal.webColor);
      wg.addColorStop(1, "rgba(246, 152, 174, 0)");
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(mx, my, 24, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // 掌心極柔繪本風絨毛光澤弧（取代生硬短豎線，乾淨溫潤！）
  ctx.strokeStyle = pal.isDarkFur ? "rgba(210, 222, 250, 0.14)" : "rgba(255, 255, 255, 0.44)";
  ctx.lineWidth = 2.0;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(96, 266);
  ctx.quadraticCurveTo(152, 278, 208, 266);
  ctx.stroke();

  // 手腕底部柔和暖白霧化收邊，自然融入毛玻璃舞台底緣
  const wristFade = ctx.createLinearGradient(0, state.h - 40, 0, state.h + 4);
  wristFade.addColorStop(0, "rgba(252, 249, 244, 0)");
  wristFade.addColorStop(1, pal.isDarkFur ? "rgba(24, 28, 44, 0.28)" : "rgba(252, 249, 244, 0.42)");
  ctx.fillStyle = wristFade;
  ctx.fillRect(0, state.h - 40, state.w, 46);

  ctx.restore(); // 結束 fur clip

  // 4) 統一暖炭深框（乾淨細緻，與貓咪本體一致）
  traceFurSilhouette();
  ctx.strokeStyle = pal.furStroke;
  ctx.lineWidth = 1.9;
  ctx.lineJoin = "round";
  ctx.stroke();

  // 5) 毛茸茸／蓬鬆長毛專屬：極柔細絲狀趾間毛（無生硬黑框叉子感，如絲緞細毛自然滑出趾縫！）
  if (materialId === "fluffy" || materialId === "long_fur") {
    const isLong = materialId === "long_fur";
    const hairLight = pal.isDarkFur ? "rgba(182, 198, 236, 0.42)" : "rgba(255, 253, 248, 0.92)";
    const hairSoft = pal.isDarkFur ? "rgba(92, 112, 156, 0.34)" : "rgba(164, 152, 144, 0.28)";
    const gaps = [
      { a: state.toes[0], b: state.toes[1], ang: -Math.PI * 0.62 },
      { a: state.toes[1], b: state.toes[2], ang: -Math.PI * 0.5 },
      { a: state.toes[2], b: state.toes[3], ang: -Math.PI * 0.38 },
    ];
    ctx.save();
    ctx.lineCap = "round";
    for (const gp of gaps) {
      const gx = (gp.a.cx + gp.b.cx) * 0.5;
      const gy = (gp.a.cy + gp.b.cy) * 0.5 + 16;
      const len = isLong ? 22 : 13;
      const strands = isLong ? [-0.26, -0.09, 0.09, 0.26] : [-0.18, 0.02, 0.2];
      for (const off of strands) {
        const a = gp.ang + off;
        const ex = gx + Math.cos(a) * len;
        const ey = gy + Math.sin(a) * len;
        const ctrlX = gx + Math.cos(a - off * 0.4) * (len * 0.56);
        const ctrlY = gy + Math.sin(a - off * 0.4) * (len * 0.56);

        // 極淡底影毛絲＋明亮絲緞毛絲，零硬邊感
        ctx.strokeStyle = hairSoft;
        ctx.lineWidth = isLong ? 2.6 : 2.1;
        ctx.beginPath();
        ctx.moveTo(gx, gy + 1);
        ctx.quadraticCurveTo(ctrlX, ctrlY + 1, ex, ey + 0.8);
        ctx.stroke();

        ctx.strokeStyle = hairLight;
        ctx.lineWidth = isLong ? 1.65 : 1.35;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.quadraticCurveTo(ctrlX, ctrlY, ex, ey);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  ctx.restore();
}

// 完整繪製一幀高肉感軟 Q 貓肉掌畫布（無任何文字雜訊）
export function renderPawPadCanvas(ctx, state, width, height, appearance = {}, paintDoc = null) {
  const pal = getPawPalette(appearance, paintDoc);
  const materialId = appearance?.material || "short_fur";
  const sx = width / state.w;
  const sy = height / state.h;

  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.scale(sx, sy);

  // 長按警告微顫＋亮爪微縮抗議偏移
  const jitterX = state.tremorAmp > 0.05 ? Math.sin(state.time * 62) * state.tremorAmp : 0;
  const jitterY = state.tremorAmp > 0.05 ? Math.cos(state.time * 54) * state.tremorAmp * 0.65 : 0;
  const breathY = Math.sin(state.time * 2.1) * 1.1;
  const recoilScale = 1 - state.recoilY * 0.0045;

  ctx.translate(state.w * 0.5 + jitterX, state.h * 0.58 + state.recoilY + breathY + jitterY);
  ctx.scale(recoilScale, recoilScale);
  ctx.translate(-state.w * 0.5, -state.h * 0.58);

  // 1) 開花呼嚕底層暖光環
  if (state.bloomAmount > 0.04) {
    const glow = ctx.createRadialGradient(152, 178, 18, 152, 178, 146);
    glow.addColorStop(0, `rgba(255, 178, 200, ${(0.24 * state.bloomAmount).toFixed(3)})`);
    glow.addColorStop(0.65, `rgba(255, 224, 176, ${(0.12 * state.bloomAmount).toFixed(3)})`);
    glow.addColorStop(1, "rgba(255, 210, 220, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(152, 178, 146, 0, TAU);
    ctx.fill();
  }

  // 2) 鬆軟貓掌毛皮本體＋趾間毛
  drawPlushPawFurBase(ctx, state, pal, materialId);

  // 3) 可愛圓頭小指甲（畫於毛頂緣毛縫口袋探出，半截圓潤珠光小指甲清晰討喜！）
  if (state.clawExtend > 0.02) {
    for (const toe of state.toes) {
      drawCuteClaw(ctx, toe, state.clawExtend, pal.furStroke);
    }
  }

  // 4) 繪製 1 顆大掌墊＋4 顆飽滿可變形軟 Q 肉球
  const pWorld = state.pointer;
  drawSquishyPad(
    ctx,
    state.palm,
    pal.palm,
    pal.palmBlotch,
    worldToPadLocal(state.palm, pWorld.x, pWorld.y),
    pal.furStroke,
  );
  for (let i = 0; i < state.toes.length; i += 1) {
    const toe = state.toes[i];
    drawSquishyPad(
      ctx,
      toe,
      pal.toes[i] || pal.palm,
      null,
      worldToPadLocal(toe, pWorld.x, pWorld.y),
      pal.furStroke,
    );
  }

  // 5) 極淡柔光擴散波紋（開花呼嚕柔波與極淡接觸氣暈，絕無生硬標靶圈）
  for (const rp of state.ripples) {
    const a = clamp(rp.life / rp.maxLife, 0, 1);
    ctx.save();
    if (rp.kind === "bloom") {
      ctx.strokeStyle = `rgba(244, 134, 166, ${(a * 0.34).toFixed(3)})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, TAU);
      ctx.stroke();
    } else {
      const rg = ctx.createRadialGradient(rp.x, rp.y, rp.r * 0.5, rp.x, rp.y, rp.r);
      rg.addColorStop(0, "rgba(255, 255, 255, 0)");
      rg.addColorStop(0.75, `rgba(255, 246, 248, ${(a * 0.24).toFixed(3)})`);
      rg.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // 6) 極淡指尖溫潤光暈（hover 時溫柔迎合，按壓時融入凹窩不搶眼）
  if (pWorld.inside && pWorld.hoverPadId && !pWorld.down) {
    ctx.save();
    const fg = ctx.createRadialGradient(pWorld.x, pWorld.y, 1, pWorld.x, pWorld.y, 18);
    fg.addColorStop(0, "rgba(255, 244, 248, 0.22)");
    fg.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(pWorld.x, pWorld.y, 18, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// --- 貼玻璃壓扁擊掌（High-Five on Glass）＋ 淡霧掌印渲染器 ---

const GLASS_PAW_TOES = [
  { x: -46, y: -26, rx: 14.8, ry: 18.6, rot: -0.44 },
  { x: -17, y: -50, rx: 15.6, ry: 19.6, rot: -0.14 },
  { x: 17, y: -50, rx: 15.6, ry: 19.6, rot: 0.14 },
  { x: 46, y: -26, rx: 14.8, ry: 18.6, rot: 0.44 },
];

function traceGlassPalm(ctx, scaleX = 1, scaleY = 1) {
  ctx.beginPath();
  ctx.moveTo(0, -19 * scaleY);
  ctx.bezierCurveTo(22 * scaleX, -20 * scaleY, 44 * scaleX, 2 * scaleY, 37 * scaleX, 24 * scaleY);
  ctx.bezierCurveTo(32 * scaleX, 38 * scaleY, 12 * scaleX, 34 * scaleY, 0, 26 * scaleY);
  ctx.bezierCurveTo(-12 * scaleX, 34 * scaleY, -32 * scaleX, 38 * scaleY, -37 * scaleX, 24 * scaleY);
  ctx.bezierCurveTo(-44 * scaleX, 2 * scaleY, -22 * scaleX, -20 * scaleY, 0, -19 * scaleY);
  ctx.closePath();
}

// 狀態生命週期：0..0.16s 飛撲貼上 → 0.16..0.71s（0.55s）壓扁貼玻 → 0.71..1.91s（1.20s）收回＋淡霧掌印自然消散
export function drawGlassHighFive(ctx, hf, appearance = {}, paintDoc = null) {
  if (!hf || hf.t > hf.totalDur) return;
  const pal = getPawPalette(appearance, paintDoc);
  const t = hf.t;
  const pressStart = 0.14;
  const holdEnd = pressStart + 0.55; // 0.69s
  const retractEnd = holdEnd + 0.16; // 0.85s
  const fogEnd = holdEnd + 1.2; // 1.89s

  ctx.save();
  ctx.translate(hf.x, hf.y);
  ctx.rotate(hf.tilt || -0.08);
  const baseScale = hf.scale || 1;
  ctx.scale(baseScale, baseScale);

  // 1) 淡霧掌印層（從貼玻瞬間成形，掌收回後停留 1.2 秒自然蒸發消散）
  if (t >= pressStart && t <= fogEnd) {
    const fogAlpha =
      t < holdEnd
        ? clamp((t - pressStart) / 0.16, 0, 1) * 0.56
        : Math.pow(clamp(1 - (t - holdEnd) / 1.2, 0, 1), 1.35) * 0.68;

    if (fogAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = fogAlpha;

      // 整體柔霧微光暈（模擬溫熱貓掌貼在冰涼玻璃上的水氣霧圈）
      const mist = ctx.createRadialGradient(0, -10, 14, 0, -6, 92);
      mist.addColorStop(0, "rgba(255, 255, 255, 0.42)");
      mist.addColorStop(0.68, "rgba(232, 240, 252, 0.24)");
      mist.addColorStop(1, "rgba(232, 240, 252, 0)");
      ctx.fillStyle = mist;
      ctx.beginPath();
      ctx.arc(0, -8, 92, 0, TAU);
      ctx.fill();

      // 淡霧壓扁大掌印＋4 顆趾印（外帶極細水氣邊，白頁黑頁皆清晰可辨）
      const drawFogPrint = (traceFn) => {
        traceFn();
        ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
        ctx.fill();
        ctx.strokeStyle = "rgba(130, 148, 178, 0.34)";
        ctx.lineWidth = 2.0;
        ctx.stroke();
      };

      drawFogPrint(() => traceGlassPalm(ctx, 1.18, 1.12));
      for (const td of GLASS_PAW_TOES) {
        drawFogPrint(() => {
          ctx.save();
          ctx.translate(td.x * 1.06, td.y * 1.04);
          ctx.rotate(td.rot);
          ctx.beginPath();
          ctx.ellipse(0, 0, td.rx * 1.18, td.ry * 1.12, 0, 0, TAU);
          ctx.restore();
        });
      }
      ctx.restore();
    }
  }

  // 2) 壓扁貼玻實體大貓掌（0..0.85s，含貼玻面積膨脹＋玻璃接觸白亮邊＋毛茸茸扁平外緣）
  if (t <= retractEnd) {
    let pawAlpha = 1;
    let squishAmt = 0;
    let scaleAnim = 1;
    let slideY = 0;

    if (t < pressStart) {
      const k = clamp(t / pressStart, 0, 1);
      const ease = 1 - Math.pow(1 - k, 2.4);
      scaleAnim = lerp(0.56, 1.06, ease);
      slideY = lerp(52, 0, ease);
      squishAmt = ease * 0.65;
      pawAlpha = clamp(k * 1.6, 0, 1);
    } else if (t <= holdEnd) {
      const ht = t - pressStart;
      // 貼上瞬間微小 Q 彈震動後穩穩壓扁在玻璃上
      const impactBounce = Math.exp(-ht * 14) * Math.cos(ht * 28) * 0.08;
      scaleAnim = 1.0 + impactBounce;
      squishAmt = 1.0 + impactBounce * 0.5;
    } else {
      const k = clamp((t - holdEnd) / (retractEnd - holdEnd), 0, 1);
      const ease = k * k;
      scaleAnim = lerp(1.0, 0.72, ease);
      slideY = lerp(0, 46, ease);
      squishAmt = lerp(1.0, 0.2, ease);
      pawAlpha = 1 - ease;
    }

    ctx.save();
    ctx.globalAlpha = clamp(pawAlpha, 0, 1);
    ctx.translate(0, slideY);
    ctx.scale(scaleAnim, scaleAnim);

    const flatX = 1 + 0.22 * squishAmt;
    const flatY = 1 + 0.14 * squishAmt;

    // 貼玻璃四趾山竹毛掌外輪廓（取代生硬橢圓徽章，呈現真實毛茸茸貓掌貼在透明玻璃上壓平鋪開！）
    const traceGlassFurPaw = () => {
      const sp = 1 + 0.08 * squishAmt;
      ctx.beginPath();
      ctx.moveTo(-42 * sp, 58);
      ctx.bezierCurveTo(-68 * sp, 44, -76 * sp, 4, -68 * sp, -22 * sp);
      ctx.bezierCurveTo(-72 * sp, -52 * sp, -40 * sp, -60 * sp, -32 * sp, -46 * sp);
      ctx.bezierCurveTo(-36 * sp, -76 * sp, -4 * sp, -82 * sp, 0, -68 * sp);
      ctx.bezierCurveTo(4 * sp, -82 * sp, 36 * sp, -76 * sp, 32 * sp, -46 * sp);
      ctx.bezierCurveTo(40 * sp, -60 * sp, 72 * sp, -52 * sp, 68 * sp, -22 * sp);
      ctx.bezierCurveTo(76 * sp, 4, 68 * sp, 44, 42 * sp, 58);
      ctx.quadraticCurveTo(0, 68, -42 * sp, 58);
      ctx.closePath();
    };

    ctx.save();
    ctx.shadowColor = "rgba(24, 30, 48, 0.22)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    traceGlassFurPaw();
    const gFur = ctx.createRadialGradient(-16, -24, 12, 0, 8, 92);
    gFur.addColorStop(0, pal.furRim);
    gFur.addColorStop(0.58, pal.furBase);
    gFur.addColorStop(1, pal.furShade);
    ctx.fillStyle = gFur;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.94)";
    ctx.lineWidth = 7;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.fill();
    ctx.restore();

    traceGlassFurPaw();
    ctx.strokeStyle = pal.furStroke;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = "round";
    ctx.stroke();

    // 壓扁在玻璃上的大掌墊與 4 趾豆（中心偏平、緊貼玻璃處呈現明亮濕潤密合光圈！）
    const drawGlassSquishedBean = (traceFn, beanStyle, cx, cy, rx, ry) => {
      traceFn();
      const bg = ctx.createRadialGradient(cx, cy, 2, cx, cy, Math.max(rx, ry) * 1.25);
      // 貼玻中心微扁發亮、邊緣充血暖粉
      bg.addColorStop(0, beanStyle.top);
      bg.addColorStop(0.68, beanStyle.mid);
      bg.addColorStop(1, beanStyle.deep);
      ctx.fillStyle = bg;
      ctx.fill();

      // 玻璃密合白亮邊圈（經典貓掌貼玻璃壓扁視覺簽名！）
      ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
      ctx.lineWidth = 2.2 * squishAmt;
      ctx.stroke();

      ctx.strokeStyle = beanStyle.rim;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    drawGlassSquishedBean(() => traceGlassPalm(ctx, flatX, flatY), pal.palm, 0, 6, 40 * flatX, 32 * flatY);
    for (let i = 0; i < GLASS_PAW_TOES.length; i += 1) {
      const td = GLASS_PAW_TOES[i];
      const bStyle = pal.toes[i] || pal.palm;
      ctx.save();
      ctx.translate(td.x * (1 + 0.06 * squishAmt), td.y * (1 + 0.04 * squishAmt));
      ctx.rotate(td.rot);
      drawGlassSquishedBean(
        () => {
          ctx.beginPath();
          ctx.ellipse(0, 0, td.rx * flatX, td.ry * flatY, 0, 0, TAU);
        },
        bStyle,
        0,
        0,
        td.rx * flatX,
        td.ry * flatY,
      );
      ctx.restore();
    }

    // 斜向玻璃反光條（一眼看出肉掌正隔著透明螢幕玻璃壓扁！）
    ctx.save();
    traceGlassFurPaw();
    ctx.clip();
    const gl = ctx.createLinearGradient(-74, -76, 54, 50);
    gl.addColorStop(0, "rgba(255, 255, 255, 0)");
    gl.addColorStop(0.45, "rgba(255, 255, 255, 0.24)");
    gl.addColorStop(0.54, "rgba(255, 255, 255, 0.06)");
    gl.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = gl;
    ctx.fillRect(-98, -94, 196, 188);
    ctx.restore();

    // 貼上瞬間極簡 3 顆小閃光（無任何文字！）
    if (t >= pressStart && t < pressStart + 0.28) {
      const sa = 1 - (t - pressStart) / 0.28;
      ctx.fillStyle = `rgba(255, 232, 118, ${sa.toFixed(3)})`;
      ctx.font = "700 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("✦", -78, -56);
      ctx.fillText("✦", 80, -48);
      ctx.fillText("✦", 68, 42);
    }

    ctx.restore();
  }

  ctx.restore();
}

// --- Shadow DOM 極簡毛玻璃貓肉掌舞台（0 標題列廢話、0 教學長文、僅靜音與關閉兩顆圖示鈕） ---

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
  .paw-card {
    position: fixed;
    width: ${PAW_STAGE_W}px;
    height: ${PAW_STAGE_H}px;
    border-radius: 26px;
    border: 1px solid rgba(31, 29, 36, 0.12);
    background: rgba(252, 249, 244, 0.86);
    -webkit-backdrop-filter: blur(18px) saturate(1.15);
    backdrop-filter: blur(18px) saturate(1.15);
    box-shadow: 0 20px 48px rgba(24, 22, 34, 0.18), 0 2px 8px rgba(24, 22, 34, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.8);
    pointer-events: auto;
    overflow: hidden;
    user-select: none;
    touch-action: none;
    animation: pawStageIn 190ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  @keyframes pawStageIn {
    from { opacity: 0; transform: scale(0.92) translateY(10px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }
  .paw-canvas {
    width: 100%;
    height: 100%;
    display: block;
    cursor: grab;
  }
  .paw-canvas.is-down {
    cursor: grabbing;
  }
  .paw-tools {
    position: absolute;
    top: 10px;
    right: 10px;
    display: flex;
    gap: 6px;
    z-index: 2;
  }
  .paw-ico-btn {
    all: unset;
    width: 28px;
    height: 28px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.72);
    border: 1px solid rgba(31, 29, 36, 0.10);
    color: #5C5866;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background-color 120ms ease, color 120ms ease, transform 100ms ease;
  }
  .paw-ico-btn:hover {
    background: rgba(255, 255, 255, 0.96);
    color: #1F1D24;
  }
  .paw-ico-btn:active {
    transform: scale(0.94);
  }
  .paw-ico-btn:focus-visible {
    outline: 2px solid #2B5CE6;
    outline-offset: 2px;
  }
  .paw-ico-btn.is-sound-on {
    color: #2B5CE6;
    background: rgba(234, 240, 253, 0.92);
    border-color: rgba(43, 92, 230, 0.28);
  }
`;

function makeStageSvg(kind) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 20 20");
  svg.setAttribute("width", "14");
  svg.setAttribute("height", "14");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.75");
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
  let card = null;
  let canvas = null;
  let ctx = null;
  let soundBtn = null;
  let state = null;
  let open = false;
  let rafId = 0;
  let lastNow = 0;
  let rect = { left: 0, top: 0, width: PAW_STAGE_W, height: PAW_STAGE_H };
  const audio = createPawAudioEngine({ muted: true });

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
    if (!canvas) return { x: 152, y: 165 };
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

    // 揉捏或開花時開啟柔和 28Hz 低頻暖呼嚕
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
    if (card && card.parentNode) card.parentNode.removeChild(card);
    card = null;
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
      closeStage(false);

      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      const w = PAW_STAGE_W;
      const h = PAW_STAGE_H;

      // 預設優雅停靠中右側並於左側留足 150px+ 空間讓活貓坐定同步反應
      const prefLeft = anchorX != null ? anchorX - w * 0.5 : Math.max(176, vw - w - 54);
      const prefTop = anchorY != null ? anchorY - h * 0.5 : Math.max(48, vh - h - 42);
      const left = Math.round(clamp(prefLeft, 16, Math.max(16, vw - w - 16)));
      const top = Math.round(clamp(prefTop, 16, Math.max(16, vh - h - 16)));
      rect = { left, top, width: w, height: h };

      card = document.createElement("div");
      card.className = "paw-card";
      card.setAttribute("role", "dialog");
      card.setAttribute("aria-label", "貓肉掌互動");
      card.style.left = `${left}px`;
      card.style.top = `${top}px`;

      canvas = document.createElement("canvas");
      canvas.className = "paw-canvas";
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx = canvas.getContext("2d");

      const tools = document.createElement("div");
      tools.className = "paw-tools";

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

      tools.append(soundBtn, closeBtn);
      card.append(canvas, tools);
      shadow.appendChild(card);

      state = createPawPhysicsState();
      open = true;

      canvas.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || !state) return;
        e.stopPropagation();
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // 忽略不支援 capture 環境
        }
        canvas.classList.add("is-down");
        const pt = toCanvasLocal(e);
        handleEvents(pointerDownPaw(state, pt.x, pt.y));
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!state) return;
        const pt = toCanvasLocal(e);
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
      return path.includes(host) || (card ? path.includes(card) : false);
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
