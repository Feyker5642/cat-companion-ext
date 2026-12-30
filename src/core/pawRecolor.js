// 管什麼：照片級貓肉掌雙套素材（閉掌 Rest ＋ 手指張開張力 Spready Toes）8 花色＋自訂 2D 塗裝立體換色引擎（雙段高光保護曲線、順毛流斑紋與真花豆色素斑、張開趾間同色系粉蹼張力、毛壓肉球 furOverhang 回貼、每像素肉球遮罩／毛縫 AO 索引表與離屏 Canvas LRU 快取）。
// 誰呼叫：pawPad.js（肉掌舞台與貼玻璃擊掌渲染）、pawMeshWarp.js（逐像素 3D 凹陷法線重打光與雙圖光學變形）與 QA 腳本。
// 關鍵數值：離屏畫布固定 512×512；快取上限 24 張（雙圖切花色 0ms）；黑貓與賓士毛尖保留高頻毛絲光澤絕不死黑。

import { resolveCoat } from "./coats.js";
import {
  PAW_ASSET_SIZE,
  PAW_BEAN_LAYERS,
  PAW_BEAN_ORDER,
  PAW_FUR_LAYER_URI,
  PAW_FUR_OVERHANG,
  PAW_SPREADY_ASSETS,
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

// --- 6 款照片級肉球 3 段立體光影色階＋3D 凹陷法線重打光光學參數（深暖陰影／微血管泛白／壓緣暖紅充血／絲絨高光／張指粉蹼膚色） ---

const BEAN_RAMPS = {
  sakura: {
    shadow: [176, 86, 104],
    mid: [232, 148, 162],
    lit: [255, 206, 214],
    spec: [255, 246, 248],
    specGain: 0.42,
    webbing: [228, 134, 152],
    indentShadow: [172, 82, 106],
    furBedShadow: [126, 62, 80],
    blanchCol: [255, 232, 238],
    flushCol: [244, 120, 148],
    velvetSpec: [255, 246, 248],
    isDarkBean: false,
    flushRgba: "rgba(255, 118, 146, 0.22)",
    dimpleRgba: "rgba(166, 76, 100, 0.20)",
  },
  peach: {
    shadow: [184, 94, 100],
    mid: [238, 154, 160],
    lit: [255, 210, 210],
    spec: [255, 247, 244],
    specGain: 0.42,
    webbing: [232, 140, 148],
    indentShadow: [180, 90, 96],
    furBedShadow: [134, 68, 74],
    blanchCol: [255, 236, 232],
    flushCol: [248, 126, 134],
    velvetSpec: [255, 247, 244],
    isDarkBean: false,
    flushRgba: "rgba(255, 126, 136, 0.22)",
    dimpleRgba: "rgba(172, 84, 90, 0.20)",
  },
  mauve: {
    shadow: [104, 68, 84],
    mid: [166, 118, 138],
    lit: [214, 170, 186],
    spec: [246, 224, 234],
    specGain: 0.46,
    webbing: [166, 112, 132],
    indentShadow: [98, 60, 78],
    furBedShadow: [70, 44, 58],
    blanchCol: [230, 208, 216],
    flushCol: [204, 114, 144],
    velvetSpec: [246, 228, 238],
    isDarkBean: false,
    flushRgba: "rgba(224, 120, 150, 0.22)",
    dimpleRgba: "rgba(92, 54, 72, 0.22)",
  },
  rose: {
    shadow: [112, 62, 76],
    mid: [178, 108, 122],
    lit: [222, 164, 176],
    spec: [250, 230, 235],
    specGain: 0.44,
    webbing: [176, 108, 124],
    indentShadow: [108, 60, 76],
    furBedShadow: [78, 44, 56],
    blanchCol: [238, 212, 216],
    flushCol: [214, 106, 130],
    velvetSpec: [250, 232, 238],
    isDarkBean: false,
    flushRgba: "rgba(230, 114, 138, 0.22)",
    dimpleRgba: "rgba(100, 54, 70, 0.22)",
  },
  mochaPlum: {
    shadow: [30, 21, 35],
    mid: [68, 50, 72],
    lit: [116, 90, 122],
    spec: [206, 182, 216],
    specGain: 0.52,
    webbing: [96, 66, 86],
    indentShadow: [28, 18, 36],
    furBedShadow: [12, 8, 18],
    blanchCol: [148, 128, 154],
    flushCol: [146, 88, 124],
    velvetSpec: [220, 200, 230],
    isDarkBean: true,
    flushRgba: "rgba(196, 120, 174, 0.22)",
    dimpleRgba: "rgba(22, 14, 28, 0.26)",
  },
  sealMocha: {
    shadow: [34, 22, 18],
    mid: [78, 54, 46],
    lit: [126, 94, 84],
    spec: [214, 192, 182],
    specGain: 0.50,
    webbing: [108, 72, 64],
    indentShadow: [32, 20, 16],
    furBedShadow: [16, 10, 8],
    blanchCol: [160, 136, 126],
    flushCol: [160, 96, 78],
    velvetSpec: [226, 206, 198],
    isDarkBean: true,
    flushRgba: "rgba(202, 124, 104, 0.22)",
    dimpleRgba: "rgba(24, 14, 10, 0.26)",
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

// --- 離線 Data URI 解碼與高頻毛絲／肉球像素遮罩預抽取（瀏覽器端執行一次並永久快取） ---

let decodedAssets = null;
let loadingPromise = null;
const recolorCache = new Map();
const MAX_CACHE = 24;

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

// 依單套素材（閉掌或張開）預算每像素肉球 ID（1..5）、精確豆面遮罩 beanAlpha、貼毛細縫 rimAo 與肉球內緣環狀毛影深度 beanEdgeDepth
function buildBeanRelightMaps(S, beans) {
  const nPix = S * S;
  const beanIdMap = new Uint8Array(nPix);
  const beanAlphaMap = new Uint8Array(nPix);
  const beanRimAoMap = new Uint8Array(nPix);
  const beanEdgeDepthMap = new Uint8Array(nPix);

  // 1) 填入 5 顆肉球的精準像素遮罩（id: 1=main, 2=toe0, 3=toe1, 4=toe2, 5=toe3）
  PAW_BEAN_ORDER.forEach((id, bIdx) => {
    const code = bIdx + 1;
    const { meta, imgData } = beans[id];
    const px = imgData.data;
    for (let ly = 0; ly < meta.h; ly += 1) {
      const gy = meta.y + ly;
      const gRow = gy * S;
      const lRow = ly * meta.w;
      for (let lx = 0; lx < meta.w; lx += 1) {
        const a = px[(lRow + lx) * 4 + 3];
        if (a < 4) continue;
        const gIdx = gRow + meta.x + lx;
        if (a > beanAlphaMap[gIdx]) {
          beanAlphaMap[gIdx] = a;
          beanIdMap[gIdx] = code;
        }
      }
    }
  });

  // 2) 建立每顆肉球緊鄰 0..9px 貼毛外細縫 AO 帶（肉球沉入毛堆時周圍毛根立體暗縫）
  const rimOwner = new Uint8Array(beanIdMap);
  const rimR = 9;
  PAW_BEAN_ORDER.forEach((id, bIdx) => {
    const code = bIdx + 1;
    const { meta } = beans[id];
    const y0 = Math.max(0, meta.y - rimR);
    const y1 = Math.min(S - 1, meta.y + meta.h + rimR);
    const x0 = Math.max(0, meta.x - rimR);
    const x1 = Math.min(S - 1, meta.x + meta.w + rimR);

    for (let y = y0; y <= y1; y += 1) {
      const row = y * S;
      for (let x = x0; x <= x1; x += 1) {
        const idx = row + x;
        const a = beanAlphaMap[idx];
        // 肉球外緣半透明交界帶（直接得最強毛縫權重）
        if (beanIdMap[idx] === code && a > 6 && a < 240) {
          const edgeStrength = Math.round(Math.sin((a / 255) * Math.PI) * 255);
          if (edgeStrength > beanRimAoMap[idx]) {
            beanRimAoMap[idx] = edgeStrength;
            rimOwner[idx] = code;
          }
          continue;
        }
        if (a >= 16) continue;
        // 在肉球外緊鄰 9px 內找最近肉球像素距離
        let minD2 = 999;
        const ky0 = Math.max(0, y - rimR);
        const ky1 = Math.min(S - 1, y + rimR);
        const kx0 = Math.max(0, x - rimR);
        const kx1 = Math.min(S - 1, x + rimR);
        for (let ky = ky0; ky <= ky1; ky += 2) {
          const kRow = ky * S;
          const dy = ky - y;
          const dy2 = dy * dy;
          for (let kx = kx0; kx <= kx1; kx += 2) {
            if (beanIdMap[kRow + kx] !== code || beanAlphaMap[kRow + kx] < 96) continue;
            const dx = kx - x;
            const d2 = dx * dx + dy2;
            if (d2 < minD2) minD2 = d2;
          }
        }
        if (minD2 <= rimR * rimR) {
          const d = Math.sqrt(minD2);
          const w = clamp(1 - d / rimR, 0, 1);
          const aoVal = Math.round(Math.pow(w, 1.55) * 235);
          if (aoVal > beanRimAoMap[idx]) {
            beanRimAoMap[idx] = aoVal;
            rimOwner[idx] = code;
          }
        }
      }
    }

    // 3) 2-pass Chamfer 距離場計算肉球內側到高毛緣的像素距離（0..12px → 環狀毛影權重 255..0）
    //    下壓時周圍高起的毛堆會在肉球外緣內側投下立體柔和環狀毛影（Fur-Bed Rim Shadow）！
    const pad = 2;
    const bx0 = Math.max(1, meta.x - pad);
    const by0 = Math.max(1, meta.y - pad);
    const bx1 = Math.min(S - 2, meta.x + meta.w + pad);
    const by1 = Math.min(S - 2, meta.y + meta.h + pad);
    const bw = bx1 - bx0 + 1;
    const bh = by1 - by0 + 1;
    const distGrid = new Float32Array(bw * bh);
    const innerShadowSpan = id === "main" ? 13.5 : 10.5;

    for (let ly = 0; ly < bh; ly += 1) {
      const gy = by0 + ly;
      const gRow = gy * S;
      const lRow = ly * bw;
      for (let lx = 0; lx < bw; lx += 1) {
        const gIdx = gRow + bx0 + lx;
        const inside = beanIdMap[gIdx] === code && beanAlphaMap[gIdx] >= 120;
        distGrid[lRow + lx] = inside ? 99 : 0;
      }
    }
    // Pass 1: top-left → bottom-right
    for (let ly = 1; ly < bh; ly += 1) {
      const r = ly * bw;
      const rp = r - bw;
      for (let lx = 1; lx < bw - 1; lx += 1) {
        let d = distGrid[r + lx];
        if (d === 0) continue;
        const dL = distGrid[r + lx - 1] + 1;
        const dU = distGrid[rp + lx] + 1;
        const dUL = distGrid[rp + lx - 1] + 1.414;
        const dUR = distGrid[rp + lx + 1] + 1.414;
        if (dL < d) d = dL;
        if (dU < d) d = dU;
        if (dUL < d) d = dUL;
        if (dUR < d) d = dUR;
        distGrid[r + lx] = d;
      }
    }
    // Pass 2: bottom-right → top-left
    for (let ly = bh - 2; ly >= 0; ly -= 1) {
      const r = ly * bw;
      const rn = r + bw;
      for (let lx = bw - 2; lx >= 1; lx -= 1) {
        let d = distGrid[r + lx];
        if (d === 0) continue;
        const dR = distGrid[r + lx + 1] + 1;
        const dD = distGrid[rn + lx] + 1;
        const dDR = distGrid[rn + lx + 1] + 1.414;
        const dDL = distGrid[rn + lx - 1] + 1.414;
        if (dR < d) d = dR;
        if (dD < d) d = dD;
        if (dDR < d) d = dDR;
        if (dDL < d) d = dDL;
        distGrid[r + lx] = d;
      }
    }
    for (let ly = 0; ly < bh; ly += 1) {
      const gy = by0 + ly;
      const gRow = gy * S;
      const lRow = ly * bw;
      for (let lx = 0; lx < bw; lx += 1) {
        const gIdx = gRow + bx0 + lx;
        if (beanIdMap[gIdx] !== code || beanAlphaMap[gIdx] < 8) continue;
        const d = distGrid[lRow + lx];
        const t = clamp(1 - d / innerShadowSpan, 0, 1);
        const val = Math.round(t * t * (3 - 2 * t) * 255);
        if (val > beanEdgeDepthMap[gIdx]) beanEdgeDepthMap[gIdx] = val;
      }
    }
  });

  return { beanIdMap, beanAlphaMap, beanRimAoMap, rimOwner, beanEdgeDepthMap };
}

async function decodeVariantBundle({ furUri, overhangMeta, beansMeta, webbingMeta = null, isSpready = false }, S) {
  const jobs = [
    loadImageFromUri(furUri),
    loadImageFromUri(overhangMeta.dataUri),
    ...PAW_BEAN_ORDER.map((id) => loadImageFromUri(beansMeta[id].dataUri)),
  ];
  if (webbingMeta?.dataUri) jobs.push(loadImageFromUri(webbingMeta.dataUri));

  const imgs = await Promise.all(jobs);
  const furImg = imgs[0];
  const overhangImg = imgs[1];
  const beanImgs = imgs.slice(2, 2 + PAW_BEAN_ORDER.length);
  const webbingImg = webbingMeta?.dataUri ? imgs[2 + PAW_BEAN_ORDER.length] : null;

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

  const overhangData = imageToPixelData(overhangImg, overhangMeta.w, overhangMeta.h);
  const webbingData = webbingImg && webbingMeta ? imageToPixelData(webbingImg, webbingMeta.w, webbingMeta.h) : null;
  const beans = {};
  PAW_BEAN_ORDER.forEach((id, i) => {
    const meta = beansMeta[id];
    beans[id] = {
      meta,
      imgData: imageToPixelData(beanImgs[i], meta.w, meta.h),
    };
  });

  const relightMaps = buildBeanRelightMaps(S, beans);

  return {
    isSpready,
    size: S,
    furPx,
    furLum,
    furDetail,
    overhangMeta,
    overhangData,
    webbingMeta,
    webbingData,
    beans,
    ...relightMaps,
  };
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
    const S = PAW_ASSET_SIZE;
    const nPix = S * S;

    const [rest, spready] = await Promise.all([
      decodeVariantBundle(
        {
          furUri: PAW_FUR_LAYER_URI,
          overhangMeta: PAW_FUR_OVERHANG,
          beansMeta: PAW_BEAN_LAYERS,
          webbingMeta: null,
          isSpready: false,
        },
        S,
      ),
      decodeVariantBundle(
        {
          furUri: PAW_SPREADY_ASSETS.furLayerUri,
          overhangMeta: PAW_SPREADY_ASSETS.furOverhang,
          beansMeta: PAW_SPREADY_ASSETS.beans,
          webbingMeta: PAW_SPREADY_ASSETS.webbing || null,
          isSpready: true,
        },
        S,
      ),
    ]);

    // 預算一次共用平滑 2D 雜訊圖（512×512，雙圖換花色共用零重複運算）
    const noiseMap = new Float32Array(nPix);
    for (let y = 0; y < S; y += 1) {
      const ny = y / 64;
      const row = y * S;
      for (let x = 0; x < S; x += 1) {
        noiseMap[row + x] = fbm2D(x / 64, ny);
      }
    }

    decodedAssets = {
      size: S,
      noiseMap,
      rest,
      spready,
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

// 合成指定花色與姿態（rest 閉掌 / spready 張開手指）的 512×512 照片級透明去背貓掌離屏畫布（內建 LRU 快取，切花色零延遲）
function renderPawVariantCanvas(variantKey, appearance = {}, paintDoc = null) {
  if (!decodedAssets || typeof document === "undefined") return null;
  const variant = variantKey === "spready" ? decodedAssets.spready : decodedAssets.rest;
  if (!variant) return null;

  const spec = resolvePawColorSpec(appearance, paintDoc);
  const cacheKey = `${variantKey}:${spec.key}`;
  const cached = recolorCache.get(cacheKey);
  if (cached) return cached;

  const { size: S, noiseMap } = decodedAssets;
  const {
    isSpready,
    furPx,
    furLum,
    furDetail,
    overhangMeta,
    overhangData,
    webbingMeta,
    webbingData,
    beans,
    beanIdMap,
    beanAlphaMap,
    beanRimAoMap,
    rimOwner,
    beanEdgeDepthMap,
  } = variant;

  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");
  const outImg = ctx.createImageData(S, S);
  const out = outImg.data;

  // 為 custom / painted 預建專屬毛皮色階
  const customPrimaryRamp = spec.primaryHex ? deriveFurRampFromHex(spec.primaryHex) : null;
  const customSecondaryRamp = spec.secondaryHex ? deriveFurRampFromHex(spec.secondaryHex) : null;

  // --- Layer 1：8 花色＋自訂塗裝順毛流立體換毛（張開圖與閉掌圖保持完全一致的花斑拓撲） ---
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
      const nz = noiseMap[idx];
      const furJitter = (nz - 0.5) * 0.24 + (lum - 0.8) * 0.16 + detail * 0.55;
      const nx = (x - 256) / 180;
      // 張開圖四趾外擴較寬，將上半趾區的橫向花斑座標微收斂至與閉掌同一解剖方位，確保雙圖變形 0 跳斑！
      const toeSpreadComp = isSpready ? smoothstep(0.18, -0.55, ny) : 0;
      const nxPat = nx * (1 - 0.18 * toeSpreadComp);

      if (spec.mode === "cream_white") {
        shadeFurRamp(FUR_RAMPS.creamWhite, lum, detail, out, o);
      } else if (spec.mode === "jerry_blue") {
        const toeMist = smoothstep(-0.35, -0.95, ny + furJitter * 0.45) * 0.14;
        blendTwoFurRamps(FUR_RAMPS.jerryBlue, FUR_RAMPS.silverBase, toeMist, lum, detail, out, o);
      } else if (spec.mode === "ginger_tabby") {
        const distCenter = Math.hypot(nxPat * 1.15, (ny + 0.12) * 0.95);
        const gingerArea = smoothstep(0.32, 0.78, distCenter + Math.max(0, ny - 0.18) * 0.72 + furJitter);
        const stripePhase = Math.sin((ny * 8.6 + Math.abs(nxPat) * 2.8 + (nz - 0.5) * 1.4) * Math.PI * 0.5);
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
        const dOrange1 = Math.hypot((nxPat + 0.62) * 1.15, (ny + 0.52) * 0.95) + furJitter * 0.85;
        const dOrange2 = Math.hypot((nx + 0.54) * 1.25, (ny - 0.74) * 1.15) + furJitter * 0.85;
        const orangeW = Math.max(smoothstep(0.68, 0.36, dOrange1), smoothstep(0.56, 0.28, dOrange2) * 0.92);

        const dBlack1 = Math.hypot((nxPat - 0.64) * 1.15, (ny + 0.22) * 0.92) + furJitter * 0.85;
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
        // 賓士貓：張開時外二趾微向下張開，白襪線順應趾扇弧度微下彎，四趾穩穿雪白白襪！
        const splayArch = isSpready ? Math.min(0.24, nx * nx * 0.20) : 0;
        const sockBoundary = -0.05 + Math.cos(nxPat * 2.2) * 0.13 + splayArch + furJitter * 0.78;
        const whiteTipW = smoothstep(sockBoundary + 0.24, sockBoundary - 0.16, ny);
        blendTwoFurRamps(FUR_RAMPS.charcoalVelvet, FUR_RAMPS.snowWhite, whiteTipW, lum, detail, out, o);
      } else if (spec.mode === "silver_tabby") {
        const band = Math.sin((ny * 8.2 + Math.abs(nxPat) * 3.1 + (nz - 0.5) * 1.45) * Math.PI * 0.5);
        const sideWeight = smoothstep(0.18, 0.72, Math.abs(nxPat) + Math.max(0, ny - 0.25) * 0.65);
        const stripeW = smoothstep(0.28, 0.80, band) * (0.32 + 0.56 * sideWeight);
        blendTwoFurRamps(FUR_RAMPS.silverBase, FUR_RAMPS.silverStripe, stripeW, lum, detail, out, o);
      } else if (spec.mode === "siamese") {
        const pointCurve = (0.72 - ny) * 0.82 + Math.abs(nxPat) * 0.14 + furJitter * 0.55;
        const sealW = smoothstep(0.14, 0.92, pointCurve);
        blendTwoFurRamps(FUR_RAMPS.siameseCream, FUR_RAMPS.siameseSeal, sealW, lum, detail, out, o);
      } else if (spec.mode === "cosmic_black") {
        shadeFurRamp(FUR_RAMPS.cosmicBlack, lum, detail, out, o);
      } else {
        if (customSecondaryRamp) {
          const accW = smoothstep(0.55, 0.22, Math.hypot(nxPat - 0.48, ny - 0.56) + furJitter * 0.8) * 0.72;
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

  // --- Layer 1.5（張開手指專屬）：趾間拉扯透膚粉蹼張力（隨花色自動匹配粉嫩／煙燻／深可可皮蹼！） ---
  if (webbingData && webbingMeta) {
    const wPx = webbingData.data;
    const { x: wx0, y: wy0, w: wW, h: wH } = webbingMeta;
    const mainRamp = BEAN_RAMPS[spec.main] || BEAN_RAMPS.sakura;
    const webCol = mainRamp.webbing || [228, 134, 152];
    const webStrength = spec.isDarkFur ? 0.58 : 0.76;

    for (let ly = 0; ly < wH; ly += 1) {
      const gy = wy0 + ly;
      const outRow = gy * S;
      const wRow = ly * wW;
      for (let lx = 0; lx < wW; lx += 1) {
        const wo = (wRow + lx) * 4;
        const wA = (wPx[wo + 3] / 255) * webStrength;
        if (wA < 0.015) continue;

        const gx = wx0 + lx;
        const idx = outRow + gx;
        const o = idx * 4;
        if (out[o + 3] === 0) continue;

        // 以原圖趾縫光影（wPx[wo]）調變皮蹼深淺，毛稀疏凹谷處呈現真實拉緊微透紅皮蹼！
        const shadeFactor = clamp(wPx[wo] / 210, 0.52, 1.12);
        const wr = clampByte(webCol[0] * shadeFactor);
        const wg = clampByte(webCol[1] * shadeFactor);
        const wb = clampByte(webCol[2] * shadeFactor);

        out[o] = clampByte(out[o] * (1 - wA) + wr * wA);
        out[o + 1] = clampByte(out[o + 1] * (1 - wA) + wg * wA);
        out[o + 2] = clampByte(out[o + 2] * (1 - wA) + wb * wA);

        // 同步微溫潤 furSnapshot，使壓邊毛絲自然與張力皮蹼銜接
        const f3 = idx * 3;
        furSnapshot[f3] = clampByte(furSnapshot[f3] * (1 - wA * 0.45) + wr * (wA * 0.45));
        furSnapshot[f3 + 1] = clampByte(furSnapshot[f3 + 1] * (1 - wA * 0.45) + wg * (wA * 0.45));
        furSnapshot[f3 + 2] = clampByte(furSnapshot[f3 + 2] * (1 - wA * 0.45) + wb * (wA * 0.45));
      }
    }
  }

  // --- Layer 2：5 顆獨立肉球立體微顆粒還原（含三花／賓士大掌墊自然雙色花豆，與閉掌 100% 顏色位置一致！） ---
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

        const rimCrease = bMask * (1 - bMask) * 4;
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
  const { x: ohX, y: ohY, w: ohW, h: ohH } = overhangMeta;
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

  // 同步預算預乘 Alpha 像素緩衝（供 pawMeshWarp 逐像素無接縫變形與雙圖光學融合使用，每幀 0 次 getImageData！）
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

  // 把預乘緩衝與每像素肉球／毛縫 AO／內緣毛影索引表掛在離屏畫布上，零拷貝供 3D 沉毛堆重打光讀取！
  canvas._pawPremul = premul;
  canvas._pawSize = S;
  canvas._pawBeanId = beanIdMap;
  canvas._pawBeanAlpha = beanAlphaMap;
  canvas._pawBeanRimAo = beanRimAoMap;
  canvas._pawRimOwner = rimOwner;
  canvas._pawBeanEdgeDepth = beanEdgeDepthMap;

  if (recolorCache.size >= MAX_CACHE) {
    const oldestKey = recolorCache.keys().next().value;
    recolorCache.delete(oldestKey);
  }
  recolorCache.set(cacheKey, canvas);
  return canvas;
}

export function getRecoloredPawCanvas(appearance = {}, paintDoc = null) {
  return renderPawVariantCanvas("rest", appearance, paintDoc);
}

export function getRecoloredSpreadyPawCanvas(appearance = {}, paintDoc = null) {
  return renderPawVariantCanvas("spready", appearance, paintDoc);
}

export function clearPawRecolorCache() {
  recolorCache.clear();
}
