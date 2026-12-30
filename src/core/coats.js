// 管什麼：8 款人氣真實斑紋貓咪花色、3D 跟隨程序化斑紋生成器、配件／耳眼規則與配方序列化（零 DOM 依賴）。
// 誰呼叫：renderer.js、paintSystem.js、companionRuntime.js、塗裝工作室與 tests/core.test.mjs。
// 關鍵數值：COATS 定義 8 款花色色票與斑紋類型；ACCESSORIES 支援 none / bow / glasses / halo / scarf。

import { BODY_TYPES, MOOD_MODES } from "./rig.js";
import { MATERIAL_IDS, normalizeMaterial } from "./materials.js";

export const APPEARANCE_VERSION = 2;
export const DEFAULT_COAT_ID = "jerry_blue";
export const EAR_STYLES = ["classic", "plump", "tall"];
export const FACE_STYLES = ["star", "ditto"];
export const ACCESSORIES = ["none", "bow", "glasses", "halo", "scarf"];

export const COAT_IDS = [
  "jerry_blue",
  "ginger_tabby",
  "calico",
  "tuxedo",
  "silver_tabby",
  "siamese",
  "cosmic_black",
  "cream_white",
];

export const COATS = {
  jerry_blue: {
    id: "jerry_blue",
    name: "藍灰傑利",
    tagline: "藍灰毛＋奶油淺灰肚肚＋琥珀金眼＋粉鼻（向傑利致敬）",
    pattern: "jerry_blue",
    swatch: "#6E7E91",
    fur: "#6E7E91",
    secondary: "#DFE4EA",
    accent: "#556476",
    furRim: "#A8B7C9",
    furRimEnd: "rgba(168, 183, 201, 0)",
    furShade: "rgba(46, 56, 70, 0.28)",
    innerStroke: "#384352",
    earInner: "#E8B6C0",
    nose: "#F29BA8",
    blush: "rgba(248, 146, 168, 0.42)",
    starMain: "#F5B841",
    starAlt: "#FFFFFF",
    eyeStroke: "#D98A1C",
    eyeFill: "#F2A93B",
    eyeGlow: "rgba(242, 169, 59, 0.36)",
    eyeSolid: "#F2A93B",
    pupil: "#2A1B0E",
    mouthFill: "#FF859D",
    mouthDark: "#702438",
    halo: "#F5B841",
    haloBack: "rgba(245, 184, 65, 0.42)",
    haloStar: "#FFF7CC",
  },
  ginger_tabby: {
    id: "ginger_tabby",
    name: "橘白虎斑",
    tagline: "暖橘毛＋額頭 M 虎斑＋條紋尾＋奶油白肚白襪",
    pattern: "ginger_tabby",
    swatch: "#EB8B38",
    fur: "#EB8B38",
    secondary: "#FFF5E6",
    accent: "#B85314",
    furRim: "#FFD296",
    furRimEnd: "rgba(255, 210, 150, 0)",
    furShade: "rgba(148, 64, 14, 0.26)",
    innerStroke: "#5E2B0D",
    earInner: "#FFC9B8",
    nose: "#F08C94",
    blush: "rgba(244, 118, 118, 0.38)",
    starMain: "#FFF6E5",
    starAlt: "#FFE26A",
    eyeStroke: "#2F1B0C",
    eyeFill: "#7FB64B",
    eyeGlow: "rgba(164, 214, 96, 0.32)",
    eyeSolid: "#7FB64B",
    pupil: "#23140A",
    mouthFill: "#FF8196",
    mouthDark: "#6E1F28",
    halo: "#FFF038",
    haloBack: "rgba(255, 240, 56, 0.42)",
    haloStar: "#5E2B0D",
  },
  calico: {
    id: "calico",
    name: "三花貓",
    tagline: "溫潤白底＋焦糖橘與炭黑不對稱花斑＋粉耳粉肉球",
    pattern: "calico",
    swatch: "#E68332",
    fur: "#FAF6F0",
    secondary: "#E68332",
    accent: "#26242C",
    furRim: "#FFFFFF",
    furRimEnd: "rgba(255, 255, 255, 0)",
    furShade: "rgba(164, 148, 134, 0.24)",
    innerStroke: "#2D2832",
    earInner: "#F8B8C8",
    nose: "#F499AC",
    blush: "rgba(255, 136, 164, 0.44)",
    starMain: "#E68332",
    starAlt: "#FFD54F",
    eyeStroke: "#262028",
    eyeFill: "#D9922B",
    eyeGlow: "rgba(232, 166, 66, 0.3)",
    eyeSolid: "#D9922B",
    pupil: "#1D1820",
    mouthFill: "#FF879E",
    mouthDark: "#6E2334",
    halo: "#E68332",
    haloBack: "rgba(230, 131, 50, 0.38)",
    haloStar: "#FFF038",
  },
  tuxedo: {
    id: "tuxedo",
    name: "賓士貓",
    tagline: "漆黑背毛＋經典倒 V 白色口罩＋白領胸＋四隻小白襪",
    pattern: "tuxedo",
    swatch: "#1B1E28",
    fur: "#1B1E28",
    secondary: "#F8F9FB",
    accent: "#2F3545",
    furRim: "#49546E",
    furRimEnd: "rgba(73, 84, 110, 0)",
    furShade: "rgba(8, 10, 18, 0.14)",
    innerStroke: "#0C0E15",
    earInner: "#534B61",
    nose: "#F09CA8",
    blush: "rgba(255, 134, 164, 0.42)",
    starMain: "#FFE055",
    starAlt: "#FFFFFF",
    eyeStroke: "#F5C43D",
    eyeFill: "#F2C641",
    eyeGlow: "rgba(242, 198, 65, 0.38)",
    eyeSolid: "#F2C641",
    pupil: "#14161F",
    mouthFill: "#FF829A",
    mouthDark: "#6E1D34",
    halo: "#FFFFFF",
    haloBack: "rgba(255, 255, 255, 0.42)",
    haloStar: "#FFF038",
  },
  silver_tabby: {
    id: "silver_tabby",
    name: "美短銀虎斑",
    tagline: "銀灰毛＋深炭虎斑旋渦與背條＋翠綠亮眼",
    pattern: "silver_tabby",
    swatch: "#B9C0C9",
    fur: "#BCC3CC",
    secondary: "#E6E9EE",
    accent: "#343B46",
    furRim: "#EEF2F7",
    furRimEnd: "rgba(238, 242, 247, 0)",
    furShade: "rgba(62, 70, 84, 0.25)",
    innerStroke: "#2D333E",
    earInner: "#E4B8C4",
    nose: "#C77D84",
    blush: "rgba(246, 138, 158, 0.38)",
    starMain: "#4AC270",
    starAlt: "#FFFFFF",
    eyeStroke: "#21362A",
    eyeFill: "#46C46E",
    eyeGlow: "rgba(70, 196, 110, 0.38)",
    eyeSolid: "#46C46E",
    pupil: "#142219",
    mouthFill: "#F4869A",
    mouthDark: "#662432",
    halo: "#46C46E",
    haloBack: "rgba(70, 196, 110, 0.38)",
    haloStar: "#FFFFFF",
  },
  siamese: {
    id: "siamese",
    name: "暹羅重點色",
    tagline: "奶油象牙身＋焦糖黑臉罩／雙耳／尾尖／四爪＋冰藍眼",
    pattern: "siamese",
    swatch: "#F2E6D2",
    fur: "#F2E6D2",
    secondary: "#4A3228",
    accent: "#36231B",
    furRim: "#FFFBF2",
    furRimEnd: "rgba(255, 251, 242, 0)",
    furShade: "rgba(128, 96, 72, 0.22)",
    innerStroke: "#36231B",
    earInner: "#593F33",
    nose: "#36231B",
    blush: "rgba(242, 138, 154, 0.35)",
    starMain: "#64C8FF",
    starAlt: "#FFFFFF",
    eyeStroke: "#24577A",
    eyeFill: "#64C8FF",
    eyeGlow: "rgba(100, 200, 255, 0.45)",
    eyeSolid: "#64C8FF",
    pupil: "#162A3D",
    mouthFill: "#E88296",
    mouthDark: "#542228",
    halo: "#64C8FF",
    haloBack: "rgba(100, 200, 255, 0.4)",
    haloStar: "#FFF8D6",
  },
  cosmic_black: {
    id: "cosmic_black",
    name: "宇宙黑貓",
    tagline: "原版招牌曜石黑＋金星瞳＋微星塵高光",
    pattern: "cosmic_black",
    swatch: "#0E121F",
    fur: "#0E121F",
    secondary: "#2D427A",
    accent: "#FFD84D",
    furRim: "#2D427A",
    furRimEnd: "rgba(45, 66, 122, 0)",
    furShade: "rgba(4, 6, 14, 0.42)",
    innerStroke: "#090D18",
    earInner: "#3E3356",
    nose: "#3A314F",
    blush: "rgba(255, 126, 160, 0.46)",
    starMain: "#FFD84D",
    starAlt: "#8CB9FF",
    eyeStroke: "#FFD84D",
    eyeFill: "#0E121F",
    eyeGlow: "rgba(255, 216, 77, 0.45)",
    eyeSolid: "#FFD84D",
    pupil: "#0E121F",
    mouthFill: "#FF7892",
    mouthDark: "#7A1C38",
    halo: "#0B4DFF",
    haloBack: "rgba(11, 77, 255, 0.42)",
    haloStar: "#FFF038",
  },
  cream_white: {
    id: "cream_white",
    name: "奶油白貓",
    tagline: "牛奶白毛＋蜜桃粉內耳腮紅＋柔藍墨眼",
    pattern: "cream_white",
    swatch: "#FFFDF7",
    fur: "#FFFDF7",
    secondary: "#FFF3E4",
    accent: "#FFC6D4",
    furRim: "#FFFFFF",
    furRimEnd: "rgba(255, 255, 255, 0)",
    furShade: "rgba(196, 184, 172, 0.28)",
    innerStroke: "#323D54",
    earInner: "#FFC6D4",
    nose: "#F7A1B4",
    blush: "rgba(255, 146, 174, 0.46)",
    starMain: "#6AA4F8",
    starAlt: "#FFD666",
    eyeStroke: "#233B6B",
    eyeFill: "#4A7EC7",
    eyeGlow: "rgba(106, 164, 248, 0.34)",
    eyeSolid: "#4A7EC7",
    pupil: "#142240",
    mouthFill: "#FF8DA6",
    mouthDark: "#6E2338",
    halo: "#6AA4F8",
    haloBack: "rgba(106, 164, 248, 0.38)",
    haloStar: "#FFF038",
  },
};

export const COAT_LIST = COAT_IDS.map((id) => COATS[id]);

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const EAR_SET = new Set(EAR_STYLES);
const FACE_SET = new Set(FACE_STYLES);
const ACC_SET = new Set(ACCESSORIES);
const BODY_SET = new Set(BODY_TYPES);
const MOOD_SET = new Set(MOOD_MODES);

function hexToRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

function mixRgb(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function relativeLuminance([r, g, b]) {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export function isValidHex(val) {
  return typeof val === "string" && HEX_RE.test(val);
}

export function isValidCoatId(id) {
  return id === "custom" || (typeof id === "string" && Object.prototype.hasOwnProperty.call(COATS, id));
}

export function deriveCustomCoat(furHex = "#6E7E91", accentHex = "#F5B841") {
  const fur = HEX_RE.test(furHex) ? furHex.toUpperCase() : "#6E7E91";
  const accent = HEX_RE.test(accentHex) ? accentHex.toUpperCase() : "#F5B841";
  const rgb = hexToRgb(fur);
  const dark = relativeLuminance(rgb) < 0.42;
  const rimRgb = mixRgb(rgb, [255, 255, 255], dark ? 0.3 : 0.45);
  const shadeRgb = mixRgb(rgb, [14, 20, 38], dark ? 0.42 : 0.25);
  const strokeRgb = mixRgb(rgb, [14, 20, 40], dark ? 0.52 : 0.72);
  const earRgb = mixRgb(rgb, [255, 198, 212], dark ? 0.35 : 0.58);

  return {
    id: "custom",
    name: "自訂花色",
    tagline: "自由調色基礎毛色",
    pattern: "solid",
    swatch: fur,
    fur,
    secondary: rgbToHex(...rimRgb),
    accent,
    furRim: rgbToHex(...rimRgb),
    furRimEnd: `rgba(${Math.round(rimRgb[0])}, ${Math.round(rimRgb[1])}, ${Math.round(rimRgb[2])}, 0)`,
    furShade: `rgba(${Math.round(shadeRgb[0])}, ${Math.round(shadeRgb[1])}, ${Math.round(shadeRgb[2])}, ${dark ? 0.38 : 0.26})`,
    innerStroke: rgbToHex(...strokeRgb),
    earInner: rgbToHex(...earRgb),
    nose: dark ? "#F09CA8" : "#E88B9A",
    blush: "rgba(255, 134, 162, 0.42)",
    starMain: accent,
    starAlt: dark ? "#FFFFFF" : "#0B4DFF",
    eyeStroke: dark ? accent : "#1D263B",
    eyeFill: dark ? accent : "#2B3A5C",
    eyeGlow: dark ? "rgba(255, 240, 56, 0.4)" : "rgba(11, 77, 255, 0.2)",
    eyeSolid: dark ? accent : "#2B3A5C",
    pupil: dark ? "#121622" : "#FFFFFF",
    mouthFill: "#FF7E96",
    mouthDark: "#6E1D34",
    halo: accent,
    haloBack: "rgba(11, 77, 255, 0.36)",
    haloStar: dark ? "#FFFFFF" : "#0F1B38",
  };
}

export function resolveCoat(appearanceOrId) {
  if (typeof appearanceOrId === "string") {
    if (appearanceOrId === "cosmic") return COATS.cosmic_black;
    return COATS[appearanceOrId] ?? COATS[DEFAULT_COAT_ID];
  }
  const coatId = appearanceOrId?.coat || DEFAULT_COAT_ID;
  if (coatId === "custom") {
    return deriveCustomCoat(appearanceOrId.customFur, appearanceOrId.customAccent);
  }
  if (coatId === "cosmic") return COATS.cosmic_black;
  return COATS[coatId] ?? COATS[DEFAULT_COAT_ID];
}

export function createDefaultAppearance() {
  return {
    version: APPEARANCE_VERSION,
    coat: DEFAULT_COAT_ID,
    customFur: "#6E7E91",
    customAccent: "#F5B841",
    bodyType: "munchkin",
    material: "plush",
    materialStrength: 0.55,
    earStyle: "classic",
    faceStyle: "star",
    accessory: "none",
    scale: 1,
    moodMode: "lively",
    paintEnabled: true,
  };
}

export function normalizeAppearance(raw = {}) {
  const def = createDefaultAppearance();
  const coat = isValidCoatId(raw?.coat) ? raw.coat : raw?.coat === "cosmic" ? "cosmic_black" : def.coat;
  const mat = normalizeMaterial(raw?.material ?? def.material, raw?.materialStrength ?? null);
  const scaleNum = Number(raw?.scale);

  return {
    version: APPEARANCE_VERSION,
    coat,
    customFur: HEX_RE.test(raw?.customFur) ? raw.customFur.toUpperCase() : def.customFur,
    customAccent: HEX_RE.test(raw?.customAccent) ? raw.customAccent.toUpperCase() : def.customAccent,
    bodyType: BODY_SET.has(raw?.bodyType) ? raw.bodyType : def.bodyType,
    material: MATERIAL_IDS.includes(mat.id) ? mat.id : def.material,
    materialStrength: mat.strength,
    earStyle: EAR_SET.has(raw?.earStyle) ? raw.earStyle : def.earStyle,
    faceStyle: FACE_SET.has(raw?.faceStyle) ? raw.faceStyle : def.faceStyle,
    accessory: ACC_SET.has(raw?.accessory) ? raw.accessory : def.accessory,
    scale: Number.isFinite(scaleNum) ? Math.max(0.65, Math.min(1.35, Number(scaleNum.toFixed(2)))) : def.scale,
    moodMode: MOOD_SET.has(raw?.moodMode) ? raw.moodMode : def.moodMode,
    paintEnabled: typeof raw?.paintEnabled === "boolean" ? raw.paintEnabled : def.paintEnabled,
  };
}

export function serializeAppearance(appearance) {
  return JSON.stringify(normalizeAppearance(appearance));
}

export function deserializeAppearance(input) {
  try {
    const obj = typeof input === "string" ? JSON.parse(input) : input;
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
      return { ok: false, error: "外觀配方必須為物件結構。" };
    }
    return { ok: true, appearance: normalizeAppearance(obj) };
  } catch (err) {
    return { ok: false, error: `外觀配方解析失敗：${err.message}` };
  }
}

// --- 3D 骨骼跟隨程序化斑紋生成器（須於 sctx `source-atop` 內繪製，確保 360° 轉向立體跟隨不穿幫） ---

function fillSoftOval(ctx, pt, rx, ry, color, rot = 0, soft = false) {
  ctx.save();
  ctx.translate(pt.x, pt.y);
  ctx.rotate(rot);
  if (soft) {
    ctx.scale(1, ry / (rx || 1));
    const g = ctx.createRadialGradient(0, 0, rx * 0.25, 0, 0, rx);
    g.addColorStop(0, color);
    g.addColorStop(0.72, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSock(ctx, root, paw, scale, color, ratio = 0.56) {
  const sx = root.x + (paw.x - root.x) * ratio;
  const sy = root.y + (paw.y - root.y) * ratio;
  ctx.strokeStyle = color;
  ctx.lineWidth = 10.2 * scale;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(paw.x, paw.y);
  ctx.stroke();
}

function drawTailRings(ctx, tailPts, scale, color, startIdx = 1) {
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  for (let i = startIdx; i < tailPts.length; i += 1) {
    const a = tailPts[Math.max(0, i - 1)];
    const b = tailPts[i];
    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5;
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    const half = (5.4 - i * 0.45) * scale;
    ctx.lineWidth = (3.1 - i * 0.2) * scale;
    ctx.beginPath();
    ctx.moveTo(mx - nx * half, my - ny * half);
    ctx.lineTo(mx + nx * half, my + ny * half);
    ctx.stroke();
  }
}

function drawForeheadM(ctx, p3, head3, headDepth, scale, color) {
  const center = p3({ x: head3.x + 14.5, y: head3.y - 6.8, z: 0 });
  if (center.depth < headDepth + 1) return;
  const vis = Math.min(1, Math.max(0.25, (center.depth - headDepth) / 14));
  const lOut = p3({ x: head3.x + 12.2, y: head3.y - 9.8, z: -5.4 });
  const lIn = p3({ x: head3.x + 13.8, y: head3.y - 5.2, z: -2.7 });
  const mid = p3({ x: head3.x + 14.6, y: head3.y - 8.6, z: 0 });
  const rIn = p3({ x: head3.x + 13.8, y: head3.y - 5.2, z: 2.7 });
  const rOut = p3({ x: head3.x + 12.2, y: head3.y - 9.8, z: 5.4 });

  ctx.save();
  ctx.globalAlpha = 0.94 * vis;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.45 * scale;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(lOut.x, lOut.y);
  ctx.lineTo(lIn.x, lIn.y);
  ctx.lineTo(mid.x, mid.y);
  ctx.lineTo(rIn.x, rIn.y);
  ctx.lineTo(rOut.x, rOut.y);
  ctx.stroke();
  ctx.restore();
}

function drawDorsalStripes(ctx, p3, pose, scale, color) {
  const stations = [
    { x: pose.chest.x - 1, y: pose.chest.y },
    { x: pose.spine.x + 2, y: pose.spine.y },
    { x: pose.spine.x - 4, y: pose.spine.y },
    { x: pose.pelvis.x + 2, y: pose.pelvis.y },
  ];
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  for (let i = 0; i < stations.length; i += 1) {
    const st = stations[i];
    const top = p3({ x: st.x, y: st.y - 10.5, z: 0 });
    const left = p3({ x: st.x - 1.5, y: st.y - 1.5, z: -10.5 });
    const right = p3({ x: st.x - 1.5, y: st.y - 1.5, z: 10.5 });
    ctx.lineWidth = (3.0 - i * 0.2) * scale;
    ctx.beginPath();
    ctx.moveTo(left.x, left.y);
    ctx.quadraticCurveTo(top.x, top.y, right.x, right.y);
    ctx.stroke();
  }
}

function drawTinyStar(ctx, x, y, r, color) {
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

export function drawCoatMarkings(sctx, L, proj, coat, scale, time, projectLocal) {
  const p3 = projectLocal;
  const pose = proj.pose;
  const pat = coat.pattern || coat.id;

  sctx.save();
  sctx.globalCompositeOperation = "source-atop";

  if (pat === "jerry_blue") {
    // 藍灰傑利：奶油淺灰下巴嘴套、胸前圍兜與肚肚，腳尖微奶油白
    const muzzle = p3({ x: pose.head.x + 12.5, y: pose.head.y + 7.2, z: 0 });
    if (muzzle.depth >= L.head.depth - 3) {
      fillSoftOval(sctx, muzzle, 11.5 * scale, 7.6 * scale, coat.secondary, 0, true);
    }
    const bib = p3({ x: pose.chest.x + 6.5, y: pose.chest.y + 5.2, z: 0 });
    const belly = p3({ x: pose.spine.x, y: pose.spine.y + 8.5, z: 0 });
    fillSoftOval(sctx, bib, 11.2 * scale, 10.5 * scale, coat.secondary, 0, true);
    fillSoftOval(sctx, belly, 12.8 * scale, 7.6 * scale, coat.secondary, 0, true);
    // 頭頂極淡銀藍絨毛自然高光（柔和漸層不生硬邊）
    const crown = p3({ x: pose.head.x, y: pose.head.y - 9.5, z: 0 });
    sctx.save();
    const cg = sctx.createRadialGradient(crown.x, crown.y, 1, crown.x, crown.y, 14 * scale);
    cg.addColorStop(0, "rgba(222, 232, 244, 0.18)");
    cg.addColorStop(1, "rgba(222, 232, 244, 0)");
    sctx.fillStyle = cg;
    sctx.beginPath();
    sctx.arc(crown.x, crown.y, 14 * scale, 0, Math.PI * 2);
    sctx.fill();
    sctx.restore();
    drawSock(sctx, L.shoulderFL, L.pawFL, scale, coat.secondary, 0.72);
    drawSock(sctx, L.shoulderFR, L.pawFR, scale, coat.secondary, 0.72);
    drawSock(sctx, L.hipBL, L.pawBL, scale, coat.secondary, 0.74);
    drawSock(sctx, L.hipBR, L.pawBR, scale, coat.secondary, 0.74);
  } else if (pat === "ginger_tabby") {
    // 橘白虎斑：奶油白肚肚＋下巴＋四隻小白襪＋額頭 M 紋＋背脊與尾巴條紋
    drawDorsalStripes(sctx, p3, pose, scale, coat.accent);
    drawTailRings(sctx, L.tail, scale, coat.accent, 1);
    drawForeheadM(sctx, p3, pose.head, L.head.depth, scale, coat.accent);

    const muzzle = p3({ x: pose.head.x + 12.5, y: pose.head.y + 7.4, z: 0 });
    if (muzzle.depth >= L.head.depth - 3) {
      fillSoftOval(sctx, muzzle, 11.8 * scale, 7.5 * scale, coat.secondary, 0, true);
    }
    const bib = p3({ x: pose.chest.x + 6, y: pose.chest.y + 5.5, z: 0 });
    const belly = p3({ x: pose.spine.x, y: pose.spine.y + 8.5, z: 0 });
    fillSoftOval(sctx, bib, 11.8 * scale, 10.6 * scale, coat.secondary, 0, true);
    fillSoftOval(sctx, belly, 13.5 * scale, 7.8 * scale, coat.secondary, 0, true);
    drawSock(sctx, L.shoulderFL, L.pawFL, scale, coat.secondary, 0.56);
    drawSock(sctx, L.shoulderFR, L.pawFR, scale, coat.secondary, 0.56);
    drawSock(sctx, L.hipBL, L.pawBL, scale, coat.secondary, 0.58);
    drawSock(sctx, L.hipBR, L.pawBR, scale, coat.secondary, 0.58);
  } else if (pat === "calico") {
    // 三花貓：3D 左右不對稱焦糖橘斑與炭黑斑，隨 360° 轉向自然立體旋轉
    const orangePatches = [
      { pt: { x: pose.head.x + 2, y: pose.head.y - 10, z: -9.5 }, rx: 14, ry: 12 },
      { pt: { x: pose.earL.x, y: pose.earL.y + 6, z: pose.earL.z }, rx: 11, ry: 13 },
      { pt: { x: pose.spine.x + 1, y: pose.spine.y - 3, z: 8.5 }, rx: 13.5, ry: 10.5 },
      { pt: { x: pose.pelvis.x - 1, y: pose.pelvis.y - 5, z: -6 }, rx: 11, ry: 9.5 },
    ];
    const blackPatches = [
      { pt: { x: pose.head.x + 2, y: pose.head.y - 9, z: 9.8 }, rx: 13.5, ry: 11.5 },
      { pt: { x: pose.earR.x, y: pose.earR.y + 6, z: pose.earR.z }, rx: 11, ry: 13 },
      { pt: { x: pose.chest.x - 2, y: pose.chest.y - 4, z: -8.5 }, rx: 12.5, ry: 10 },
      { pt: { x: pose.pelvis.x - 2, y: pose.pelvis.y - 2, z: 7.5 }, rx: 11.5, ry: 9.5 },
    ];
    for (const patch of orangePatches) {
      const q = p3(patch.pt);
      if (q.depth >= L.spine.depth - 14) {
        fillSoftOval(sctx, q, patch.rx * scale, patch.ry * scale, coat.secondary);
      }
    }
    for (const patch of blackPatches) {
      const q = p3(patch.pt);
      if (q.depth >= L.spine.depth - 14) {
        fillSoftOval(sctx, q, patch.rx * scale, patch.ry * scale, coat.accent);
      }
    }
    // 三花尾巴：橘黑雙色分段斑
    fillSoftOval(sctx, L.tail[2], 7.5 * scale, 7.5 * scale, coat.secondary);
    fillSoftOval(sctx, L.tail[3], 6.5 * scale, 6.5 * scale, coat.accent);
    fillSoftOval(sctx, L.tail[4], 5.5 * scale, 5.5 * scale, coat.accent);
  } else if (pat === "tuxedo") {
    // 賓士貓：經典倒 V 雪白口罩＋亮白領胸圍兜＋四隻小白襪（高對比不發灰）
    const noseTop = p3({ x: pose.head.x + 16.2, y: pose.head.y - 1.2, z: 0 });
    const cheekL = p3({ x: pose.head.x + 8.5, y: pose.head.y + 13.8, z: -13.5 });
    const cheekR = p3({ x: pose.head.x + 8.5, y: pose.head.y + 13.8, z: 13.5 });
    const chin = p3({ x: pose.head.x + 14.8, y: pose.head.y + 17.0, z: 0 });
    if (noseTop.depth >= L.head.depth - 2.5) {
      sctx.fillStyle = coat.secondary;
      sctx.beginPath();
      sctx.moveTo(noseTop.x, noseTop.y);
      sctx.quadraticCurveTo((noseTop.x + cheekR.x) * 0.48, (noseTop.y + cheekR.y) * 0.52, cheekR.x, cheekR.y);
      sctx.quadraticCurveTo(chin.x, chin.y + 2.5 * scale, cheekL.x, cheekL.y);
      sctx.quadraticCurveTo((noseTop.x + cheekL.x) * 0.48, (noseTop.y + cheekL.y) * 0.52, noseTop.x, noseTop.y);
      sctx.closePath();
      sctx.fill();
    }
    const bib = p3({ x: pose.chest.x + 7.2, y: pose.chest.y + 4.8, z: 0 });
    if (bib.depth >= L.chest.depth - 8) {
      fillSoftOval(sctx, bib, 12.6 * scale, 13.4 * scale, coat.secondary);
    }
    const belly = p3({ x: pose.spine.x + 1, y: pose.spine.y + 9.2, z: 0 });
    fillSoftOval(sctx, belly, 11.2 * scale, 7.2 * scale, coat.secondary);
    drawSock(sctx, L.shoulderFL, L.pawFL, scale, coat.secondary, 0.52);
    drawSock(sctx, L.shoulderFR, L.pawFR, scale, coat.secondary, 0.52);
    drawSock(sctx, L.hipBL, L.pawBL, scale, coat.secondary, 0.54);
    drawSock(sctx, L.hipBR, L.pawBR, scale, coat.secondary, 0.54);
  } else if (pat === "silver_tabby") {
    // 美短銀虎斑：額頭 M 紋＋背脊條紋＋經典兩側牛眼旋渦＋環紋尾巴
    drawDorsalStripes(sctx, p3, pose, scale, coat.accent);
    drawForeheadM(sctx, p3, pose.head, L.head.depth, scale, coat.accent);
    drawTailRings(sctx, L.tail, scale, coat.accent, 1);
    for (const side of [-1, 1]) {
      const swirl = p3({ x: pose.spine.x - 1, y: pose.spine.y + 1, z: side * 10.5 });
      if (swirl.depth >= L.spine.depth - 2) {
        sctx.save();
        sctx.strokeStyle = coat.accent;
        sctx.lineWidth = 2.4 * scale;
        sctx.beginPath();
        sctx.ellipse(swirl.x, swirl.y, 7.2 * scale, 5.4 * scale, side * 0.2, 0, Math.PI * 1.75);
        sctx.stroke();
        sctx.beginPath();
        sctx.ellipse(swirl.x, swirl.y, 3.2 * scale, 2.3 * scale, 0, 0, Math.PI * 2);
        sctx.stroke();
        sctx.restore();
      }
    }
    const chin = p3({ x: pose.head.x + 13, y: pose.head.y + 7.5, z: 0 });
    if (chin.depth >= L.head.depth - 2) {
      fillSoftOval(sctx, chin, 9.5 * scale, 5.8 * scale, coat.secondary, 0, true);
    }
  } else if (pat === "siamese") {
    // 暹羅重點色：焦糖黑雙耳、經典菱形臉罩（精準鎖在眼鼻周圍）、精巧四黑爪與漸層深尾尖，保留乾淨奶油象牙軀幹
    const earLSpot = p3({ x: pose.earL.x, y: pose.earL.y + 4.5, z: pose.earL.z });
    const earRSpot = p3({ x: pose.earR.x, y: pose.earR.y + 4.5, z: pose.earR.z });
    fillSoftOval(sctx, earLSpot, 10.5 * scale, 13.5 * scale, coat.accent, 0, true);
    fillSoftOval(sctx, earRSpot, 10.5 * scale, 13.5 * scale, coat.accent, 0, true);

    const mask = p3({ x: pose.head.x + 15.2, y: pose.head.y + 1.5, z: 0 });
    if (mask.depth >= L.head.depth - 2.5) {
      fillSoftOval(sctx, mask, 14.2 * scale, 10.8 * scale, coat.accent, 0, true);
    }
    const drawPointPaw = (root, paw) => {
      const mx = root.x + (paw.x - root.x) * 0.72;
      const my = root.y + (paw.y - root.y) * 0.72;
      fillSoftOval(sctx, { x: mx, y: my }, 5.6 * scale, 5.2 * scale, coat.secondary, 0, true);
      fillSoftOval(sctx, paw, 5.4 * scale, 4.8 * scale, coat.accent, 0, true);
    };
    drawPointPaw(L.shoulderFL, L.pawFL);
    drawPointPaw(L.shoulderFR, L.pawFR);
    drawPointPaw(L.hipBL, L.pawBL);
    drawPointPaw(L.hipBR, L.pawBR);
    for (let i = 1; i < L.tail.length; i += 1) {
      const ratio = i / (L.tail.length - 1);
      sctx.globalAlpha = 0.48 + ratio * 0.52;
      fillSoftOval(sctx, L.tail[i], (7.4 - i * 0.5) * scale, (7.4 - i * 0.5) * scale, coat.accent, 0, true);
    }
    sctx.globalAlpha = 1;
  } else if (pat === "cosmic_black") {
    // 宇宙黑貓：保留原版招牌銀河星塵微光點綴
    const stars = [
      [L.pelvis.x - 3 * scale, L.pelvis.y - 2 * scale, 2.8, 0.4, coat.starMain],
      [L.spine.x + 2 * scale, L.spine.y - 3 * scale, 2.0, 2.1, coat.starAlt],
      [L.tail[2].x, L.tail[2].y, 2.2, 3.8, coat.starMain],
    ];
    for (const [sx, sy, sr, ph, col] of stars) {
      sctx.globalAlpha = 0.45 + 0.5 * Math.abs(Math.sin(time * 2.2 + ph));
      drawTinyStar(sctx, sx, sy, sr * scale, col);
    }
    sctx.globalAlpha = 1;
  } else if (pat === "cream_white") {
    // 奶油白貓：極柔暖杏奶暈染，讓純白毛色仍有溫潤奶泡層次
    const warmSpine = p3({ x: pose.spine.x, y: pose.spine.y - 5, z: 0 });
    fillSoftOval(sctx, warmSpine, 18 * scale, 10 * scale, "rgba(255, 236, 212, 0.42)", 0, true);
    const cheekGlow = p3({ x: pose.head.x + 12, y: pose.head.y + 5, z: 0 });
    if (cheekGlow.depth >= L.head.depth - 2) {
      fillSoftOval(sctx, cheekGlow, 12 * scale, 7 * scale, "rgba(255, 224, 232, 0.25)", 0, true);
    }
  }

  sctx.restore();
}
