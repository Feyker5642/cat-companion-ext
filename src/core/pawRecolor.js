// 管什麼：照片級貓肉掌 8 花色＋自訂 2D 塗裝立體換色引擎（雙段高光保護曲線、順毛流斑紋與真花豆色素斑、毛壓肉球 furOverhang 回貼與離屏 Canvas LRU 快取）。
// 誰呼叫：pawPad.js（肉掌舞台與貼玻璃擊掌渲染）與 tools/capture_qa_v14.mjs（8 花色深淺底對照）。
// 關鍵數值：離屏畫布固定 512×512；快取上限 14 張（切花色 0ms）；黑貓與賓士毛尖保留高頻毛絲光澤絕不死黑。

import { resolveCoat } from "./coats.js";
import {
  PAW_ASSET_SIZE,
  PAW_BEAN_LAYERS,
  PAW_BEAN_ORDER,
  PAW_FUR_LAYER_URI,
  PAW_FUR_OVERHANG,
} from "./pawAssets.js";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const clampByte = (v) => (v <= 0 ? 0 : v >= 255 ? 255 : v | 0);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};

function hexToRgb(hex) {
  if (typeof hex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(hex)) return [120, 128, 142];
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const c = (v) => clampByte(Math.round(v)).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

function mixRgb(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function lumRgb([r, g, b]) {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

// --- 5 款照片級肉球 3 段立體光影色階（保留原始水蜜桃微顆粒＋暗色肉球天鵝絨高光） ---

const BEAN_RAMPS = {
  sakura: {
    shadow: [176, 86, 104],
    mid: [232, 148, 162],
    lit: [255, 206, 214],
    spec: [255, 246, 248],
    specGain: 0.42,
    flushRgba: "rgba(255, 86, 120, 0.28)",
    dimpleRgba: "rgba(138, 36, 62, 0.28)",
  },
  peach: {
    shadow: [184, 94, 100],
    mid: [238, 154, 160],
    lit: [255, 210, 210],
    spec: [255, 247, 244],
    specGain: 0.42,
    flushRgba: "rgba(255, 96, 114, 0.28)",
    dimpleRgba: "rgba(142, 42, 54, 0.26)",
  },
  mauve: {
    shadow: [104, 68, 84],
    mid: [166, 118, 138],
    lit: [214, 170, 186],
    spec: [246, 224, 234],
    specGain: 0.46,
    flushRgba: "rgba(232, 106, 142, 0.26)",
    dimpleRgba: "rgba(68, 30, 48, 0.30)",
  },
  rose: {
    shadow: [112, 62, 76],
    mid: [178, 108, 122],
    lit: [222, 164, 176],
    spec: [250, 230, 235],
    specGain: 0.44,
    flushRgba: "rgba(236, 102, 128, 0.26)",
    dimpleRgba: "rgba(74, 28, 42, 0.30)",
  },
  mochaPlum: {
    shadow: [30, 21, 35],
    mid: [68, 50, 72],
    lit: [116, 90, 122],
    spec: [206, 182, 216],
    specGain: 0.52,
    flushRgba: "rgba(196, 110, 172, 0.28)",
    dimpleRgba: "rgba(12, 6, 18, 0.38)",
  },
  sealMocha: {
    shadow: [34, 22, 18],
    mid: [78, 54, 46],
    lit: [126, 94, 84],
    spec: [214, 192, 182],
    specGain: 0.50,
    flushRgba: "rgba(202, 116, 98, 0.26)",
    dimpleRgba: "rgba(16, 8, 6, 0.38)",
  },
};

// --- 毛皮 3 段立體光影色階（針對深色毛額外提升毛尖絲光與高頻毛絲浮雕，嚴防死黑） ---

const FUR_RAMPS = {
  creamWhite: {
    shadow: [172, 162, 150],
    mid: [236, 231, 223],
    lit: [255, 253, 249],
    sheen: [255, 255, 252],
    sheenGain: 0.24,
    fiberGain: 52,
  },
  snowWhite: {
    shadow: [176, 180, 188],
    mid: [238, 241, 246],
    lit: [255, 255, 255],
    sheen: [255, 255, 255],
    sheenGain: 0.28,
    fiberGain: 56,
  },
  jerryBlue: {
    shadow: [56, 67, 82],
    mid: [112, 129, 149],
    lit: [176, 193, 212],
    sheen: [222, 234, 248],
    sheenGain: 0.38,
    fiberGain: 88,
  },
  ginger: {
    shadow: [152, 72, 22],
    mid: [228, 134, 52],
    lit: [255, 198, 132],
    sheen: [255, 236, 204],
    sheenGain: 0.32,
    fiberGain: 74,
  },
  gingerStripe: {
    shadow: [104, 42, 10],
    mid: [176, 82, 22],
    lit: [226, 136, 64],
    sheen: [248, 196, 138],
    sheenGain: 0.26,
    fiberGain: 76,
  },
  silverBase: {
    shadow: [88, 96, 108],
    mid: [180, 189, 200],
    lit: [236, 241, 248],
    sheen: [255, 255, 255],
    sheenGain: 0.36,
    fiberGain: 82,
  },
  silverStripe: {
    shadow: [32, 37, 46],
    mid: [68, 76, 90],
    lit: [122, 132, 148],
    sheen: [184, 196, 214],
    sheenGain: 0.38,
    fiberGain: 98,
  },
  charcoalVelvet: {
    shadow: [16, 19, 28],
    mid: [38, 43, 58],
    lit: [82, 91, 114],
    sheen: [156, 168, 196],
    sheenGain: 0.46,
    fiberGain: 122,
  },
  cosmicBlack: {
    shadow: [12, 15, 26],
    mid: [33, 41, 62],
    lit: [76, 89, 122],
    sheen: [154, 172, 214],
    sheenGain: 0.50,
    fiberGain: 136,
  },
  siameseCream: {
    shadow: [174, 156, 132],
    mid: [236, 222, 200],
    lit: [255, 248, 234],
    sheen: [255, 252, 244],
    sheenGain: 0.24,
    fiberGain: 58,
  },
  siameseSeal: {
    shadow: [28, 18, 14],
    mid: [66, 44, 35],
    lit: [118, 86, 72],
    sheen: [184, 152, 136],
    sheenGain: 0.44,
    fiberGain: 112,
  },
};

function deriveFurRampFromHex(hex) {
  const rgb = hexToRgb(hex);
  const lum = lumRgb(rgb);
  const dark = lum < 0.26;
  const shadow = dark
    ? mixRgb(rgb, [8, 10, 18], 0.58)
    : mixRgb(rgb, [24, 22, 30], 0.36);
  const mid = dark
    ? mixRgb(rgb, [54, 62, 84], 0.28)
    : rgb;
  const lit = dark
    ? mixRgb(rgb, [154, 166, 196], 0.46)
    : mixRgb(rgb, [255, 254, 250], lum > 0.75 ? 0.65 : 0.42);
  const sheen = dark
    ? mixRgb(rgb, [206, 218, 244], 0.64)
    : mixRgb(rgb, [255, 255, 255], 0.78);
  return {
    shadow,
    mid,
    lit,
    sheen,
    sheenGain: dark ? 0.48 : lum < 0.55 ? 0.38 : 0.26,
    fiberGain: dark ? 128 : lum < 0.55 ? 88 : 60,
  };
}

// --- 確定性平滑 2D 雜訊（用於自然毛流斑紋邊緣，杜絕生硬圓形貼片） ---

function hash2(ix, iy) {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

function fbm2D(x, y) {
  return valueNoise2D(x, y) * 0.62 + valueNoise2D(x * 2.13 + 7.1, y * 2.13 + 3.7) * 0.38;
}

// --- 2D 自訂塗裝多點採樣（取樣前視圖主色與副色，並產生精準快取簽章） ---

export function sampleCustomPaintColors(paintDoc) {
  if (!paintDoc || !paintDoc.hasCustomEdits || typeof paintDoc.pickColor !== "function") return null;
  const pts = [
    [128, 172],
    [104, 180],
    [152, 180],
    [128, 146],
    [128, 108],
    [98, 118],
    [158, 118],
  ];
  const samples = [];
  for (const [x, y] of pts) {
    const s = paintDoc.pickColor("front", x, y);
    if (s && s.inside && s.a > 200) samples.push([s.r, s.g, s.b]);
  }
  if (!samples.length) return null;

  let sr = 0;
  let sg = 0;
  let sb = 0;
  for (const [r, g, b] of samples) {
    sr += r;
    sg += g;
    sb += b;
  }
  const primary = [sr / samples.length, sg / samples.length, sb / samples.length];

  // 找出與主色色差最大的輔助斑色（若使用者畫了雙色塗裝，掌腕自然融入副色點綴！）
  let secondary = null;
  let bestDist = 42;
  for (const col of samples) {
    const d = Math.hypot(col[0] - primary[0], col[1] - primary[1], col[2] - primary[2]);
    if (d > bestDist) {
      bestDist = d;
      secondary = col;
    }
  }

  return {
    primaryHex: rgbToHex(primary[0], primary[1], primary[2]),
    secondaryHex: secondary ? rgbToHex(secondary[0], secondary[1], secondary[2]) : null,
  };
}

// 取得花色肉掌配方（純函式，Node 測試與瀏覽器渲染共用同一份真實花色定義）
export function resolvePawColorSpec(appearance = {}, paintDoc = null) {
  const coat = resolveCoat(appearance);
  const id = coat.id;
  const painted = appearance?.paintEnabled !== false ? sampleCustomPaintColors(paintDoc) : null;

  if (painted) {
    const lum = lumRgb(hexToRgb(painted.primaryHex));
    const beanKey = lum > 0.60 ? "sakura" : lum > 0.30 ? "mauve" : "mochaPlum";
    return {
      key: `paint:${painted.primaryHex}:${painted.secondaryHex || "none"}`,
      coatId: id,
      mode: "painted",
      primaryHex: painted.primaryHex,
      secondaryHex: painted.secondaryHex,
      beanKind: `painted_${beanKey}`,
      toes: [beanKey, beanKey, beanKey, beanKey],
      main: beanKey,
      mainBlotch: null,
      isDarkFur: lum < 0.28,
    };
  }

  if (id === "cream_white") {
    return {
      key: "coat:cream_white",
      coatId: id,
      mode: "cream_white",
      beanKind: "sakura_pink",
      toes: ["sakura", "sakura", "sakura", "sakura"],
      main: "sakura",
      mainBlotch: null,
      isDarkFur: false,
    };
  }
  if (id === "jerry_blue") {
    return {
      key: "coat:jerry_blue",
      coatId: id,
      mode: "jerry_blue",
      beanKind: "smoky_mauve",
      toes: ["mauve", "mauve", "mauve", "mauve"],
      main: "mauve",
      mainBlotch: null,
      isDarkFur: false,
    };
  }
  if (id === "ginger_tabby") {
    return {
      key: "coat:ginger_tabby",
      coatId: id,
      mode: "ginger_tabby",
      beanKind: "peach_sakura",
      toes: ["peach", "peach", "peach", "peach"],
      main: "peach",
      mainBlotch: null,
      isDarkFur: false,
    };
  }
  if (id === "calico") {
    return {
      key: "coat:calico",
      coatId: id,
      mode: "calico",
      beanKind: "calico_mixed",
      // 真實三花粉黑混色花豆＋大掌墊自然黑巧色素斑！
      toes: ["sakura", "mochaPlum", "sakura", "mochaPlum"],
      main: "sakura",
      mainBlotch: { ramp: "mochaPlum", side: 1 },
      isDarkFur: false,
    };
  }
  if (id === "tuxedo") {
    return {
      key: "coat:tuxedo",
      coatId: id,
      mode: "tuxedo",
      beanKind: "tuxedo_mixed",
      // 真實賓士深黑毛＋雪白指尖白襪＋粉黑混色花豆！
      toes: ["mochaPlum", "sakura", "sakura", "mochaPlum"],
      main: "sakura",
      mainBlotch: { ramp: "mochaPlum", side: -1 },
      isDarkFur: true,
    };
  }
  if (id === "silver_tabby") {
    return {
      key: "coat:silver_tabby",
      coatId: id,
      mode: "silver_tabby",
      beanKind: "dusty_rose",
      toes: ["rose", "rose", "rose", "rose"],
      main: "rose",
      mainBlotch: null,
      isDarkFur: false,
    };
  }
  if (id === "siamese") {
    return {
      key: "coat:siamese",
      coatId: id,
      mode: "siamese",
      beanKind: "mocha_seal",
      toes: ["sealMocha", "sealMocha", "sealMocha", "sealMocha"],
      main: "sealMocha",
      mainBlotch: null,
      isDarkFur: true,
    };
  }
  if (id === "cosmic_black") {
    return {
      key: "coat:cosmic_black",
      coatId: id,
      mode: "cosmic_black",
      beanKind: "mocha_plum",
      toes: ["mochaPlum", "mochaPlum", "mochaPlum", "mochaPlum"],
      main: "mochaPlum",
      mainBlotch: null,
      isDarkFur: true,
    };
  }

  // custom 花色
  const lum = lumRgb(hexToRgb(coat.fur));
  const beanKey = lum > 0.60 ? "sakura" : lum > 0.30 ? "mauve" : "mochaPlum";
  return {
    key: `custom:${coat.fur}:${coat.accent}`,
    coatId: "custom",
    mode: "custom",
    primaryHex: coat.fur,
    secondaryHex: coat.accent,
    beanKind: `custom_${beanKey}`,
    toes: [beanKey, beanKey, beanKey, beanKey],
    main: beanKey,
    mainBlotch: null,
    isDarkFur: lum < 0.28,
  };
}

export function getBeanFeedbackStyle(beanKey = "sakura") {
  return BEAN_RAMPS[beanKey] || BEAN_RAMPS.sakura;
}

// --- 離線 Data URI 解碼與高頻毛絲預抽取（瀏覽器端執行一次並永久快取） ---

let decodedAssets = null;
let loadingPromise = null;
const recolorCache = new Map();
const MAX_CACHE = 14;

function loadImageFromUri(uri) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = uri;
  });
}

function imageToPixelData(img, w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
}

export function arePawAssetsReady() {
  return Boolean(decodedAssets);
}

export function ensurePawAssetsLoaded() {
  if (decodedAssets) return Promise.resolve(decodedAssets);
  if (typeof document === "undefined" || typeof Image === "undefined") {
    return Promise.resolve(null);
  }
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    const [furImg, overhangImg, ...beanImgs] = await Promise.all([
      loadImageFromUri(PAW_FUR_LAYER_URI),
      loadImageFromUri(PAW_FUR_OVERHANG.dataUri),
      ...PAW_BEAN_ORDER.map((id) => loadImageFromUri(PAW_BEAN_LAYERS[id].dataUri)),
    ]);

    const S = PAW_ASSET_SIZE;
    const furImageData = imageToPixelData(furImg, S, S);
    const furPx = furImageData.data;
    const nPix = S * S;
    const furLum = new Float32Array(nPix);
    for (let i = 0; i < nPix; i += 1) {
      const o = i * 4;
      furLum[i] = (0.299 * furPx[o] + 0.587 * furPx[o + 1] + 0.114 * furPx[o + 2]) / 255;
    }

    // 預算 3×3 高頻毛絲浮雕細節（furLum - localMean）：讓黑貓、賓士、暹羅換色後依然根根毛絲分明！
    const furDetail = new Float32Array(nPix);
    for (let y = 1; y < S - 1; y += 1) {
      const row = y * S;
      for (let x = 1; x < S - 1; x += 1) {
        const idx = row + x;
        const avg =
          (furLum[idx - S - 1] + furLum[idx - S] + furLum[idx - S + 1] +
            furLum[idx - 1] + furLum[idx] + furLum[idx + 1] +
            furLum[idx + S - 1] + furLum[idx + S] + furLum[idx + S + 1]) / 9;
        furDetail[idx] = furLum[idx] - avg;
      }
    }

    // 預算一次平滑 2D 雜訊圖（512×512，換花色重覆取用省去每像素 sin() 成本）
    const noiseMap = new Float32Array(nPix);
    for (let y = 0; y < S; y += 1) {
      const ny = y / 64;
      const row = y * S;
      for (let x = 0; x < S; x += 1) {
        noiseMap[row + x] = fbm2D(x / 64, ny);
      }
    }

    const overhangData = imageToPixelData(overhangImg, PAW_FUR_OVERHANG.w, PAW_FUR_OVERHANG.h);
    const beans = {};
    PAW_BEAN_ORDER.forEach((id, i) => {
      const meta = PAW_BEAN_LAYERS[id];
      beans[id] = {
        meta,
        imgData: imageToPixelData(beanImgs[i], meta.w, meta.h),
      };
    });

    decodedAssets = {
      size: S,
      furPx,
      furLum,
      furDetail,
      noiseMap,
      overhangData,
      beans,
    };
    return decodedAssets;
  })().catch((err) => {
    loadingPromise = null;
    throw err;
  });

  return loadingPromise;
}

// --- 單像素雙段立體光影染色器 ---

function shadeFurRamp(ramp, lum, detail, out, offset) {
  // 將原始白毛亮度範圍 [0.34..1.00] 映射到立體 3 段色階，避免暗部死黑或亮部過曝
  const t = clamp((lum - 0.34) / 0.66, 0, 1);
  let r;
  let g;
  let b;
  if (t < 0.56) {
    const u = t / 0.56;
    r = lerp(ramp.shadow[0], ramp.mid[0], u);
    g = lerp(ramp.shadow[1], ramp.mid[1], u);
    b = lerp(ramp.shadow[2], ramp.mid[2], u);
  } else {
    const u = (t - 0.56) / 0.44;
    r = lerp(ramp.mid[0], ramp.lit[0], u);
    g = lerp(ramp.mid[1], ramp.lit[1], u);
    b = lerp(ramp.mid[2], ramp.lit[2], u);
  }

  // 毛尖柔絲反光保護曲線（黑貓／賓士／暹羅不變黑塊的關鍵！）
  const hi = clamp((lum - 0.62) / 0.38, 0, 1);
  const sheenW = hi * hi * ramp.sheenGain;
  r = lerp(r, ramp.sheen[0], sheenW);
  g = lerp(g, ramp.sheen[1], sheenW);
  b = lerp(b, ramp.sheen[2], sheenW);

  // 高頻毛絲微浮雕
  const relief = detail * ramp.fiberGain;
  out[offset] = clampByte(r + relief);
  out[offset + 1] = clampByte(g + relief);
  out[offset + 2] = clampByte(b + relief);
}

function blendTwoFurRamps(rampA, rampB, wB, lum, detail, out, offset) {
  if (wB <= 0.004) {
    shadeFurRamp(rampA, lum, detail, out, offset);
    return;
  }
  if (wB >= 0.996) {
    shadeFurRamp(rampB, lum, detail, out, offset);
    return;
  }
  const tmpA = [0, 0, 0];
  const tmpB = [0, 0, 0];
  shadeFurRamp(rampA, lum, detail, tmpA, 0);
  shadeFurRamp(rampB, lum, detail, tmpB, 0);
  out[offset] = clampByte(lerp(tmpA[0], tmpB[0], wB));
  out[offset + 1] = clampByte(lerp(tmpA[1], tmpB[1], wB));
  out[offset + 2] = clampByte(lerp(tmpA[2], tmpB[2], wB));
}

function evaluateBeanColor(ramp, shade, spec, dome) {
  // 3 段水蜜桃／天鵝絨立體明暗曲線：保留原圖微顆粒質感而非平色覆蓋
  let r;
  let g;
  let b;
  if (shade < 0.52) {
    const u = shade / 0.52;
    r = lerp(ramp.shadow[0], ramp.mid[0], u);
    g = lerp(ramp.shadow[1], ramp.mid[1], u);
    b = lerp(ramp.shadow[2], ramp.mid[2], u);
  } else {
    const u = (shade - 0.52) / 0.48;
    r = lerp(ramp.mid[0], ramp.lit[0], u);
    g = lerp(ramp.mid[1], ramp.lit[1], u);
    b = lerp(ramp.mid[2], ramp.lit[2], u);
  }
  // 中心穹頂飽滿微亮，深色肉球也圓潤立體
  const domeLift = dome * 0.09;
  r = lerp(r, ramp.lit[0], domeLift);
  g = lerp(g, ramp.lit[1], domeLift);
  b = lerp(b, ramp.lit[2], domeLift);

  // 柔和微顆粒表面天鵝絨光澤
  const sw = spec * ramp.specGain;
  r = lerp(r, ramp.spec[0], sw);
  g = lerp(g, ramp.spec[1], sw);
  b = lerp(b, ramp.spec[2], sw);

  return [r, g, b];
}

// 合成指定花色的 512×512 照片級透明去背貓掌離屏畫布（內建 LRU 快取，切花色零延遲）
export function getRecoloredPawCanvas(appearance = {}, paintDoc = null) {
  if (!decodedAssets || typeof document === "undefined") return null;
  const spec = resolvePawColorSpec(appearance, paintDoc);
  const cached = recolorCache.get(spec.key);
  if (cached) return cached;

  const { size: S, furPx, furLum, furDetail, noiseMap, overhangData, beans } = decodedAssets;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");
  const outImg = ctx.createImageData(S, S);
  const out = outImg.data;

  // 為 custom / painted 預建專屬毛皮色階
  const customPrimaryRamp = spec.primaryHex ? deriveFurRampFromHex(spec.primaryHex) : null;
  const customSecondaryRamp = spec.secondaryHex ? deriveFurRampFromHex(spec.secondaryHex) : null;

  // --- Layer 1：8 花色＋自訂塗裝順毛流立體換毛 ---
  const furSnapshot = new Uint8ClampedArray(S * S * 3);

  for (let y = 0; y < S; y += 1) {
    const ny = (y - 256) / 180; // -1.42 .. +1.42
    const row = y * S;
    for (let x = 0; x < S; x += 1) {
      const idx = row + x;
      const o = idx * 4;
      const a = furPx[o + 3];
      if (a === 0) {
        out[o + 3] = 0;
        continue;
      }

      const lum = furLum[idx];
      const detail = furDetail[idx];
      const nz = noiseMap[idx]; // 0..1
      // 以實際毛絲亮度微擾動斑紋邊界，讓花斑沿著真實毛簇羽化、絕無生硬切塊！
      const furJitter = (nz - 0.5) * 0.24 + (lum - 0.8) * 0.16 + detail * 0.55;
      const nx = (x - 256) / 180;

      if (spec.mode === "cream_white") {
        shadeFurRamp(FUR_RAMPS.creamWhite, lum, detail, out, o);
      } else if (spec.mode === "jerry_blue") {
        // 厚實英短藍灰毛＋趾間與手腕微淡銀藍柔光
        const toeMist = smoothstep(-0.35, -0.95, ny + furJitter * 0.45) * 0.14;
        blendTwoFurRamps(FUR_RAMPS.jerryBlue, FUR_RAMPS.silverBase, toeMist, lum, detail, out, o);
      } else if (spec.mode === "ginger_tabby") {
        // 暖橘白毛：趾周柔奶油白＋外側與掌腕暖橘毛＋柔和弧形橘虎斑條紋！
        const distCenter = Math.hypot(nx * 1.15, (ny + 0.12) * 0.95);
        const gingerArea = smoothstep(0.32, 0.78, distCenter + Math.max(0, ny - 0.18) * 0.72 + furJitter);
        // 沿手腕與側邊自然弧形虎斑條紋
        const stripePhase = Math.sin((ny * 8.6 + Math.abs(nx) * 2.8 + (nz - 0.5) * 1.4) * Math.PI * 0.5);
        const stripeW = smoothstep(0.36, 0.84, stripePhase) * smoothstep(0.18, 0.72, gingerArea) * 0.76;

        const baseTmp = [0, 0, 0];
        blendTwoFurRamps(FUR_RAMPS.creamWhite, FUR_RAMPS.ginger, gingerArea, lum, detail, baseTmp, 0);
        if (stripeW > 0.01) {
          const strTmp = [0, 0, 0];
          shadeFurRamp(FUR_RAMPS.gingerStripe, lum, detail, strTmp, 0);
          out[o] = clampByte(lerp(baseTmp[0], strTmp[0], stripeW));
          out[o + 1] = clampByte(lerp(baseTmp[1], strTmp[1], stripeW));
          out[o + 2] = clampByte(lerp(baseTmp[2], strTmp[2], stripeW));
        } else {
          out[o] = baseTmp[0];
          out[o + 1] = baseTmp[1];
          out[o + 2] = baseTmp[2];
        }
      } else if (spec.mode === "calico") {
        // 三花貓：溫潤白底＋左上／左掌自然毛流焦糖橘斑＋右掌側／右下腕絲絨炭黑斑！
        const dOrange1 = Math.hypot((nx + 0.62) * 1.15, (ny + 0.52) * 0.95) + furJitter * 0.85;
        const dOrange2 = Math.hypot((nx + 0.54) * 1.25, (ny - 0.74) * 1.15) + furJitter * 0.85;
        const orangeW = Math.max(smoothstep(0.68, 0.36, dOrange1), smoothstep(0.56, 0.28, dOrange2) * 0.92);

        const dBlack1 = Math.hypot((nx - 0.64) * 1.15, (ny + 0.22) * 0.92) + furJitter * 0.85;
        const dBlack2 = Math.hypot((nx - 0.38) * 1.1, (ny - 0.82) * 1.1) + furJitter * 0.85;
        const blackW = Math.max(smoothstep(0.68, 0.36, dBlack1), smoothstep(0.58, 0.28, dBlack2) * 0.95);

        const tmp = [0, 0, 0];
        blendTwoFurRamps(FUR_RAMPS.creamWhite, FUR_RAMPS.ginger, orangeW, lum, detail, tmp, 0);
        if (blackW > 0.01) {
          const blk = [0, 0, 0];
          shadeFurRamp(FUR_RAMPS.charcoalVelvet, lum, detail, blk, 0);
          const effBlk = clamp(blackW * (1 - orangeW * 0.55), 0, 1);
          out[o] = clampByte(lerp(tmp[0], blk[0], effBlk));
          out[o + 1] = clampByte(lerp(tmp[1], blk[1], effBlk));
          out[o + 2] = clampByte(lerp(tmp[2], blk[2], effBlk));
        } else {
          out[o] = tmp[0];
          out[o + 1] = tmp[1];
          out[o + 2] = tmp[2];
        }
      } else if (spec.mode === "tuxedo") {
        // 賓士貓：深炭黑柔絲毛手腕與掌心＋自然毛緣柔羽化雪白指尖白襪邊！
        const sockBoundary = -0.05 + Math.cos(nx * 2.2) * 0.13 + furJitter * 0.78;
        const whiteTipW = smoothstep(sockBoundary + 0.24, sockBoundary - 0.16, ny);
        blendTwoFurRamps(FUR_RAMPS.charcoalVelvet, FUR_RAMPS.snowWhite, whiteTipW, lum, detail, out, o);
      } else if (spec.mode === "silver_tabby") {
        // 美短銀虎斑：冷銀灰毛＋自然弧形銀黑虎斑紋
        const band = Math.sin((ny * 8.2 + Math.abs(nx) * 3.1 + (nz - 0.5) * 1.45) * Math.PI * 0.5);
        const sideWeight = smoothstep(0.18, 0.72, Math.abs(nx) + Math.max(0, ny - 0.25) * 0.65);
        const stripeW = smoothstep(0.28, 0.80, band) * (0.32 + 0.56 * sideWeight);
        blendTwoFurRamps(FUR_RAMPS.silverBase, FUR_RAMPS.silverStripe, stripeW, lum, detail, out, o);
      } else if (spec.mode === "siamese") {
        // 暹羅重點色：奶白下腕往上漸層暈染為可可焦糖重點色！
        const pointCurve = (0.72 - ny) * 0.82 + Math.abs(nx) * 0.14 + furJitter * 0.55;
        const sealW = smoothstep(0.14, 0.92, pointCurve);
        blendTwoFurRamps(FUR_RAMPS.siameseCream, FUR_RAMPS.siameseSeal, sealW, lum, detail, out, o);
      } else if (spec.mode === "cosmic_black") {
        // 宇宙黑貓：絲絨深夜黑藍毛，保留根根細毛絲銀藍光澤絕不變黑塊！
        shadeFurRamp(FUR_RAMPS.cosmicBlack, lum, detail, out, o);
      } else {
        // 自訂 2D 塗裝或 custom 花色
        if (customSecondaryRamp) {
          const accW = smoothstep(0.55, 0.22, Math.hypot(nx - 0.48, ny - 0.56) + furJitter * 0.8) * 0.72;
          blendTwoFurRamps(customPrimaryRamp, customSecondaryRamp, accW, lum, detail, out, o);
        } else {
          shadeFurRamp(customPrimaryRamp || FUR_RAMPS.jerryBlue, lum, detail, out, o);
        }
      }

      out[o + 3] = a;
      const f3 = idx * 3;
      furSnapshot[f3] = out[o];
      furSnapshot[f3 + 1] = out[o + 1];
      furSnapshot[f3 + 2] = out[o + 2];
    }
  }

  // --- Layer 2：5 顆獨立肉球立體微顆粒還原（含三花／賓士大掌墊自然雙色花豆！） ---
  for (const id of PAW_BEAN_ORDER) {
    const { meta, imgData } = beans[id];
    const bPx = imgData.data;
    const rampKey = id === "main" ? spec.main : spec.toes[meta.index];
    const baseRamp = BEAN_RAMPS[rampKey] || BEAN_RAMPS.sakura;
    const blotchCfg = id === "main" ? spec.mainBlotch : null;
    const blotchRamp = blotchCfg ? BEAN_RAMPS[blotchCfg.ramp] : null;

    for (let ly = 0; ly < meta.h; ly += 1) {
      const gy = meta.y + ly;
      const outRow = gy * S;
      const bRow = ly * meta.w;
      for (let lx = 0; lx < meta.w; lx += 1) {
        const bo = (bRow + lx) * 4;
        const bMask = bPx[bo + 3] / 255;
        if (bMask < 0.01) continue;

        const gx = meta.x + lx;
        const idx = outRow + gx;
        const o = idx * 4;
        if (out[o + 3] === 0) continue;

        const shade = bPx[bo] / 255;
        const specVal = bPx[bo + 1] / 255;
        const dome = bPx[bo + 2] / 255;

        let col = evaluateBeanColor(baseRamp, shade, specVal, dome);

        // 三花／賓士大掌墊真實有機黑色素花斑（自然柔邊、完整保留同一張肉球微顆粒！）
        if (blotchCfg && blotchRamp) {
          const rx = (gx - meta.cx) / Math.max(1, meta.rx);
          const ry = (gy - meta.cy) / Math.max(1, meta.ry);
          const nVal = noiseMap[idx];
          const spotDist = Math.hypot((rx - blotchCfg.side * 0.44) * 1.12, (ry - 0.16) * 1.05) + (nVal - 0.5) * 0.34;
          const bw = smoothstep(0.68, 0.34, spotDist);
          if (bw > 0.01) {
            const darkCol = evaluateBeanColor(blotchRamp, shade, specVal, dome);
            col = [
              lerp(col[0], darkCol[0], bw),
              lerp(col[1], darkCol[1], bw),
              lerp(col[2], darkCol[2], bw),
            ];
          }
        }

        // 肉球邊緣毛窩環境遮蔽（讓肉球自然深嵌在毛皮凹槽裡）
        const rimCrease = bMask * (1 - bMask) * 4; // 0..1 在交界處最高
        const bgDim = 1 - rimCrease * 0.16;
        const bgR = out[o] * bgDim;
        const bgG = out[o + 1] * bgDim;
        const bgB = out[o + 2] * bgDim;

        out[o] = clampByte(bgR * (1 - bMask) + col[0] * bMask);
        out[o + 1] = clampByte(bgG * (1 - bMask) + col[1] * bMask);
        out[o + 2] = clampByte(bgB * (1 - bMask) + col[2] * bMask);
      }
    }
  }

  // --- Layer 3：回貼換色後的細毛壓邊 furOverhang（讓每顆肉球依然被真實細毛絲微微蓋過！） ---
  const ohPx = overhangData.data;
  const { x: ohX, y: ohY, w: ohW, h: ohH } = PAW_FUR_OVERHANG;
  for (let ly = 0; ly < ohH; ly += 1) {
    const gy = ohY + ly;
    const outRow = gy * S;
    const ohRow = ly * ohW;
    for (let lx = 0; lx < ohW; lx += 1) {
      const oo = (ohRow + lx) * 4;
      const ohA = (ohPx[oo + 3] / 255) * 0.88;
      if (ohA < 0.015) continue;

      const gx = ohX + lx;
      const idx = outRow + gx;
      const o = idx * 4;
      if (out[o + 3] === 0) continue;

      const f3 = idx * 3;
      // 壓過肉球的毛尖微吃一點環境邊緣反光，確保深色細毛在深色或粉色豆緣都根根清晰
      const tipLift = spec.isDarkFur ? 1.12 : 1.03;
      const fr = Math.min(255, furSnapshot[f3] * tipLift);
      const fg = Math.min(255, furSnapshot[f3 + 1] * tipLift);
      const fb = Math.min(255, furSnapshot[f3 + 2] * tipLift);

      out[o] = clampByte(out[o] * (1 - ohA) + fr * ohA);
      out[o + 1] = clampByte(out[o + 1] * (1 - ohA) + fg * ohA);
      out[o + 2] = clampByte(out[o + 2] * (1 - ohA) + fb * ohA);
    }
  }

  ctx.putImageData(outImg, 0, 0);

  // 同步預算一份預乘 Alpha 像素緩衝（供 pawMeshWarp 逐像素無接縫雙線性變形使用，每幀 0 次 getImageData！）
  const premul = new Uint8ClampedArray(S * S * 4);
  for (let i = 0; i < S * S * 4; i += 4) {
    const a = out[i + 3];
    if (a === 0) continue;
    if (a === 255) {
      premul[i] = out[i];
      premul[i + 1] = out[i + 1];
      premul[i + 2] = out[i + 2];
      premul[i + 3] = 255;
    } else {
      const af = a / 255;
      premul[i] = (out[i] * af + 0.5) | 0;
      premul[i + 1] = (out[i + 1] * af + 0.5) | 0;
      premul[i + 2] = (out[i + 2] * af + 0.5) | 0;
      premul[i + 3] = a;
    }
  }

  // 把預乘緩衝直接掛在離屏 canvas 物件上，完全相容舊呼叫端又能讓網格變形 0 拷貝存取
  canvas._pawPremul = premul;
  canvas._pawSize = S;

  if (recolorCache.size >= MAX_CACHE) {
    const oldestKey = recolorCache.keys().next().value;
    recolorCache.delete(oldestKey);
  }
  recolorCache.set(spec.key, canvas);
  return canvas;
}

export function clearPawRecolorCache() {
  recolorCache.clear();
}
