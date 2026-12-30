// 管什麼：純 Canvas 2D 精準單顆肉球肌肉隔離彈簧網格（去果凍高阻尼軟肉 ζ≈0.73）、雙圖對位光學變形（Rest ⇄ Spready Toes 0 重影開花）、逐像素 3D 凹陷曲面法線重打光（左上主光暗壁＋右下內壁弧亮＋中心微血管泛白＋壓緣暖紅充血＋貼毛 AO 暗縫）與對位張指小指甲引擎。
// 誰呼叫：pawPad.js、tests/core.test.mjs 與 tools/capture_qa_v15.mjs。
// 關鍵數值：MESH_DIV = 24（25×25 = 625 質點，格距 21.3px 精準鎖定單顆肉球＋10–14px 鄰接毛邊）；kHome = 260, cDamp = 23.5（ζ ≈ 0.729 無果凍震盪）；60fps 零 WebGL。

import { PAW_ASSET_SIZE, PAW_BEAN_LAYERS, PAW_BEAN_ORDER, PAW_SPREADY_ASSETS } from "./pawAssets.js";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};

export const MESH_DIV = 24;
export const MESH_COLS = MESH_DIV + 1; // 25
export const MESH_ROWS = MESH_DIV + 1; // 25

// 物理阻尼常數匯出供單元測試檢核（基準阻尼比 ζ ≈ 0.735，徹底去果凍震盪）
export const MESH_K_HOME = 260;
export const MESH_C_DAMP = 23.8;
export const MESH_K_NEIGHBOR = 24;
export const MESH_DAMPING_RATIO = MESH_C_DAMP / (2 * Math.sqrt(MESH_K_HOME));

// 按壓時間 → 類比深度力度曲線（force ∈ [0, 1]，絕不按下瞬間就爆頂！）
// - 0–130ms（輕點）：0.12 → 0.35（90ms 約 0.30，極淺微凹、無泛白、快彈 ~110ms）
// - 130–480ms（中壓）：0.35 → 0.72（350ms 約 0.61，連續下沉、3D 凹壁漸深、中速回彈 ~190ms）
// - 480–1130ms（深壓）：0.72 → 1.00（950ms 約 0.98，帶黏滯緩沉、微血管泛白＋充血、記憶慢彈 ~290ms 併退白回血）
export function computeAnalogForce(holdSec) {
  const t = Math.max(0, Number(holdSec) || 0);
  if (t <= 0.13) {
    const u = t / 0.13;
    return 0.12 + 0.23 * (1 - Math.pow(1 - u, 1.4));
  }
  if (t <= 0.48) {
    const u = (t - 0.13) / 0.35;
    return 0.35 + 0.37 * (1 - Math.pow(1 - u, 1.25));
  }
  const u = clamp((t - 0.48) / 0.65, 0, 1);
  return 0.72 + 0.28 * (1 - Math.pow(1 - u, 2.2));
}

const REST_BEANS = PAW_BEAN_ORDER.map((id) => PAW_BEAN_LAYERS[id]); // [main, toe0, toe1, toe2, toe3]
const SPREADY_BEANS = PAW_BEAN_ORDER.map((id) => PAW_SPREADY_ASSETS.beans[id]);
const TOES_REST = REST_BEANS.slice(1);
const TOES_SPREADY = SPREADY_BEANS.slice(1);
const MAIN_META = PAW_BEAN_LAYERS.main;

const PAD_ID_TO_BEAN_IDX = {
  palm: 0,
  main: 0,
  toe0: 1,
  toe1: 2,
  toe2: 3,
  toe3: 4,
};

export function padIdToBeanIndex(padId) {
  if (!padId) return -1;
  return padId in PAD_ID_TO_BEAN_IDX ? PAD_ID_TO_BEAN_IDX[padId] : -1;
}

// 計算某點在 512 母圖空間距離指定肉球真實橢圓外緣之有號像素距離（<=0 在肉球內，>0 在肉球外）
function beanEllipseSignedDist(x, y, meta) {
  const dx = x - meta.cx;
  const dy = y - meta.cy;
  const ang = -(meta.angle || 0);
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  const lx = dx * ca - dy * sa;
  const ly = dx * sa + dy * ca;
  const en = Math.hypot(lx / Math.max(1, meta.rx), ly / Math.max(1, meta.ry));
  if (en < 1e-4) return -Math.min(meta.rx, meta.ry);
  const rDir = Math.hypot(lx, ly) / en;
  return (en - 1) * rDir;
}

// --- 19 點精確薄板樣條（Exact 2D Thin-Plate Spline）解剖＋外輪廓對位表（5 肉球中心＋4 趾尖毛冠＋3 趾間凹谷＋2 左右外緣＋5 手腕錨點）---
// 徹底消除雙圖融合中段（t=0.3/0.6）的肉球重影與外緣細毛殘影！

function buildMorphControlPoints() {
  const pts = [];
  // 1) 5 顆肉球真實中心
  for (let i = 0; i < 5; i += 1) {
    const r = REST_BEANS[i];
    const s = SPREADY_BEANS[i];
    pts.push({ rX: r.cx, rY: r.cy, sX: s.cx, sY: s.cy, dx: s.cx - r.cx, dy: s.cy - r.cy });
  }
  // 2) 4 根腳趾頂部外毛冠（實測 512 閉掌與張開輪廓精準對應）
  const extraPairs = [
    // toe0 左外毛冠與最左外緣
    [98, 198, 52, 206],
    [86, 240, 40, 240],
    // toe1 頂毛冠
    [206, 74, 178, 60],
    // toe2 頂毛冠
    [306, 70, 336, 59],
    // toe3 右外毛冠與最右外緣
    [416, 196, 464, 202],
    [429, 240, 474, 240],
    // 3 個趾間深凹谷（特別是中央 V 縫 256: y=73→103 與兩側外趾縫，讓外毛輪廓在每個 t 都 100% 重合！）
    [138, 152, 128, 168],
    [256, 73, 256, 103],
    [376, 150, 388, 166],
    // 5 個掌下側與手腕剛性錨點（鎖死手腕與下側毛邊 0 漂移）
    [94, 342, 92, 342],
    [426, 342, 428, 342],
    [122, 412, 122, 412],
    [256, 424, 256, 424],
    [392, 412, 392, 412],
  ];
  for (const [rX, rY, sX, sY] of extraPairs) {
    pts.push({ rX, rY, sX, sY, dx: sX - rX, dy: sY - rY });
  }
  return pts;
}

const MORPH_CONTROLS = buildMorphControlPoints();
let cachedTpsKey = -1;
let cachedTpsModel = null;

function tpsKernel(r2) {
  return r2 < 1e-6 ? 0 : r2 * Math.log(r2 + 1e-6);
}

// 小型 (N+3)×(N+3) 帶選主元高斯消去法（N=19 → 22×22，< 0.04ms！）
function solveLinearSystem(A, b) {
  const n = b.length;
  const M = new Array(n);
  for (let i = 0; i < n; i += 1) {
    M[i] = new Float64Array(n + 1);
    for (let j = 0; j < n; j += 1) M[i][j] = A[i][j];
    M[i][n] = b[i];
  }
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let row = col + 1; row < n; row += 1) {
      const av = Math.abs(M[row][col]);
      if (av > maxAbs) {
        maxAbs = av;
        pivot = row;
      }
    }
    if (pivot !== col) {
      const tmp = M[col];
      M[col] = M[pivot];
      M[pivot] = tmp;
    }
    const diag = M[col][col] || 1e-12;
    for (let row = col + 1; row < n; row += 1) {
      const factor = M[row][col] / diag;
      if (Math.abs(factor) < 1e-14) continue;
      for (let k = col; k <= n; k += 1) M[row][k] -= factor * M[col][k];
    }
  }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i -= 1) {
    let sum = M[i][n];
    for (let j = i + 1; j < n; j += 1) sum -= M[i][j] * x[j];
    x[i] = sum / (M[i][i] || 1e-12);
  }
  return x;
}

function getTpsModelForT(t) {
  const q = Math.round(clamp(t, 0, 1) * 1000);
  if (cachedTpsModel && cachedTpsKey === q) return cachedTpsModel;

  const tt = q / 1000;
  const N = MORPH_CONTROLS.length;
  const dim = N + 3;
  const px = new Float64Array(N);
  const py = new Float64Array(N);
  const bx = new Float64Array(dim);
  const by = new Float64Array(dim);
  const A = Array.from({ length: dim }, () => new Float64Array(dim));

  for (let i = 0; i < N; i += 1) {
    const c = MORPH_CONTROLS[i];
    px[i] = c.rX + c.dx * tt;
    py[i] = c.rY + c.dy * tt;
    bx[i] = c.dx;
    by[i] = c.dy;
  }

  // 薄板正則項 λ=120 確保平滑極小彎曲能量、零摺疊且全 19 點對位誤差 < 0.8px！
  const reg = 120;
  for (let i = 0; i < N; i += 1) {
    A[i][i] = reg;
    for (let j = i + 1; j < N; j += 1) {
      const dx = px[i] - px[j];
      const dy = py[i] - py[j];
      const kv = tpsKernel(dx * dx + dy * dy);
      A[i][j] = kv;
      A[j][i] = kv;
    }
    A[i][N] = 1;
    A[i][N + 1] = px[i];
    A[i][N + 2] = py[i];
    A[N][i] = 1;
    A[N + 1][i] = px[i];
    A[N + 2][i] = py[i];
  }

  const wx = solveLinearSystem(A, bx);
  const wy = solveLinearSystem(A, by);
  cachedTpsKey = q;
  cachedTpsModel = { N, px, py, wx, wy };
  return cachedTpsModel;
}

// 在任意目標座標 (x, y) 與開花比例 t ∈ [0, 1] 以精確薄板樣條求光學位移向量 V(x, y; t)
export function evaluateMorphVectorAt(x, y, t) {
  const m = getTpsModelForT(t);
  const { N, px, py, wx, wy } = m;
  let vx = wx[N] + wx[N + 1] * x + wx[N + 2] * y;
  let vy = wy[N] + wy[N + 1] * x + wy[N + 2] * y;
  for (let j = 0; j < N; j += 1) {
    const dx = x - px[j];
    const dy = y - py[j];
    const kv = tpsKernel(dx * dx + dy * dy);
    vx += wx[j] * kv;
    vy += wy[j] * kv;
  }
  const wristLock = 1 - smoothstep(374, 422, y);
  return {
    vx: clamp(vx, -74, 74) * wristLock,
    vy: clamp(vy, -58, 58) * wristLock,
  };
}

// 取得任意肉球在當前開花進度 bloomT 下的真實對位中心（供單顆按壓與觸控命中同步對齊！）
export function getInterpolatedBeanGeometry(beanId, bloomT = 0) {
  const t = clamp(bloomT, 0, 1);
  const r = PAW_BEAN_LAYERS[beanId];
  const s = PAW_SPREADY_ASSETS.beans[beanId];
  if (!r || !s) return r || s;
  const out = {
    id: r.id,
    kind: r.kind,
    index: r.index,
    cx: lerp(r.cx, s.cx, t),
    cy: lerp(r.cy, s.cy, t),
    rx: lerp(r.rx, s.rx, t),
    ry: lerp(r.ry, s.ry, t),
    angle: lerp(r.angle || 0, s.angle || 0, t),
  };
  if (r.tipX != null && s.tipX != null) {
    out.tipX = lerp(r.tipX, s.tipX, t);
    out.tipY = lerp(r.tipY, s.tipY, t);
    out.clawAngle = lerp(r.clawAngle, s.clawAngle, t);
  }
  return out;
}

// 建立 24×24 精準單顆肉球肌肉隔離彈簧網格（全部座標為 512×512 母圖空間，零 DOM 依賴）
export function createPawMeshState() {
  const S = PAW_ASSET_SIZE;
  const verts = [];

  for (let iy = 0; iy < MESH_ROWS; iy += 1) {
    const v = iy / MESH_DIV;
    const ry = v * S;
    for (let ix = 0; ix < MESH_COLS; ix += 1) {
      const u = ix / MESH_DIV;
      const rx = u * S;

      // 手腕嚴格鎖定（y >= 386 處 100% 剛性錨定，按壓任何肉球時手腕位移 0.00px！）
      const wristPin = smoothstep(356, 386, ry);
      const wristFree = 1 - wristPin;

      // 預計算該質點對 5 顆肉球各自的真實橢圓外距
      const dists = [
        beanEllipseSignedDist(rx, ry, REST_BEANS[0]),
        beanEllipseSignedDist(rx, ry, REST_BEANS[1]),
        beanEllipseSignedDist(rx, ry, REST_BEANS[2]),
        beanEllipseSignedDist(rx, ry, REST_BEANS[3]),
        beanEllipseSignedDist(rx, ry, REST_BEANS[4]),
      ];

      // 預計算精確「解剖肌肉區域權重 muscleW[0..4]」：
      // - 肉球本體內（dist <= 0）：權重 1.0（整塊肉球肌肉紮實回應，不會太小！）
      // - 緊鄰毛邊僅外擴 10–14px 柔化歸零至 0.0，且嚴格排除其餘 4 顆無關肉球！
      const muscleW = [0, 0, 0, 0, 0];
      for (let b = 0; b < 5; b += 1) {
        const collarPx = b === 0 ? 13.5 : 10.5;
        let w = (1 - smoothstep(-1.5, collarPx, dists[b])) * wristFree;
        if (w > 0.0001) {
          for (let o = 0; o < 5; o += 1) {
            if (o === b) continue;
            // 壓單顆小趾豆時嚴格歸零其他所有肉球（<0.5px）；壓大掌墊時僅留極微弱毛縫緩衝、四趾 <1.5px！
            const guard = b === 0
              ? smoothstep(-4, 6, dists[o])
              : smoothstep(0, 10, dists[o]);
            w *= guard;
          }
        }
        muscleW[b] = w < 0.002 ? 0 : w;
      }

      // 標記該質點主屬哪一顆肉球區域（供單元測試檢核隔離精度）
      let ownerBean = -1;
      for (let b = 0; b < 5; b += 1) {
        if (dists[b] <= 0) {
          ownerBean = b;
          break;
        }
      }

      verts.push({
        ix,
        iy,
        rx,
        ry,
        dx: 0,
        dy: 0,
        vx: 0,
        vy: 0,
        wristPin,
        muscleW,
        ownerBean,
        active: rx >= 36 && rx <= 476 && ry >= 24 && ry <= 504,
      });
    }
  }

  return {
    div: MESH_DIV,
    cols: MESH_COLS,
    rows: MESH_ROWS,
    size: S,
    verts,
    // 連續互動與 3D 法線重打光追蹤狀態（含類比深度 peakForce 與獨立微血管回血 blanchLevel）
    pressX: MAIN_META.cx,
    pressY: MAIN_META.cy,
    pressStrength: 0,
    peakForce: 0,
    blanchLevel: 0,
    isPressing: false,
    activeBeanIdx: -1,
    lastBeanIdx: 0,
    hoverX: MAIN_META.cx,
    hoverY: MAIN_META.cy,
    hoverStrength: 0,
    kneadShearX: 0,
    kneadShearY: 0,
    bloomAmount: 0,
  };
}

// 瞬間按下軟肉微衝量：嚴格乘上被按那一顆肉球的解剖肌肉遮罩 muscleW[beanIdx]，零全掌震波！
export function applyMeshSquishImpulse(mesh, x512, y512, padIdOrRadius = "palm", strength = 1) {
  const beanIdx = typeof padIdOrRadius === "string" ? padIdToBeanIndex(padIdOrRadius) : -1;
  // 輕觸瞬間僅給極細微皮表初接觸感（避免輕點一下就過衝，把真正下壓留給按住時間漸進深化！）
  const s = clamp(strength, 0.12, 0.85);
  const isPalm = beanIdx === 0;
  const radius = beanIdx >= 0 ? (isPalm ? 46 : 27) : clamp(Number(padIdOrRadius) || 32, 22, 48);

  if (beanIdx >= 0) {
    mesh.activeBeanIdx = beanIdx;
    mesh.lastBeanIdx = beanIdx;
  }

  for (const v of mesh.verts) {
    const zoneW = beanIdx >= 0 ? v.muscleW[beanIdx] : (1 - v.wristPin) * Math.exp(-Math.pow(Math.hypot(v.rx - x512, v.ry - y512) / radius, 2));
    if (zoneW <= 0.002) continue;

    const ox = v.rx + v.dx - x512;
    const oy = v.ry + v.dy - y512;
    const dist = Math.hypot(ox, oy);
    const rn = dist / radius;
    const ring = Math.exp(-Math.pow((rn - 0.68) / 0.48, 2));
    const corePull = Math.exp(-Math.pow(rn / 0.36, 2));
    const nx = dist > 0.5 ? ox / dist : 0;
    const ny = dist > 0.5 ? oy / dist : 0;

    const radialKick = (ring * (isPalm ? 22 : 15) - corePull * 10) * s * zoneW;
    v.vx += nx * radialKick;
    v.vy += ny * radialKick + corePull * 11 * s * zoneW;
  }
}

// 拖曳揉捏黏滯剪力：嚴格限制在 <= 8.5px（大掌墊）／<= 6.5px（單顆趾豆）並乘上該顆肉球遮罩！
export function applyMeshKneadImpulse(mesh, x512, y512, deltaX512, deltaY512, activePadId = null) {
  const dx = clamp(deltaX512, -16, 16);
  const dy = clamp(deltaY512, -16, 16);
  if (Math.hypot(dx, dy) < 0.15) return;

  const beanIdx = activePadId != null ? padIdToBeanIndex(activePadId) : mesh.activeBeanIdx;
  if (beanIdx < 0) return;

  const maxShear = beanIdx === 0 ? 8.5 : 6.5;
  mesh.kneadShearX = clamp(mesh.kneadShearX + dx * 0.42, -maxShear, maxShear);
  mesh.kneadShearY = clamp(mesh.kneadShearY + dy * 0.42, -maxShear, maxShear);

  const radius = beanIdx === 0 ? 58 : 34;
  for (const v of mesh.verts) {
    const zoneW = v.muscleW[beanIdx];
    if (zoneW <= 0.002) continue;
    const d = Math.hypot(v.rx + v.dx - x512, v.ry + v.dy - y512);
    const w = Math.exp(-0.5 * (d / radius) * (d / radius)) * zoneW;
    v.vx += dx * 7.5 * w;
    v.vy += dy * 7.5 * w;
  }
}

// 鬆手平穩復位：徹底取消 v1.4.0 瘋狂反向果凍回踢（-14.5*dx），交由高阻尼 ζ≈0.73 軟肉彈簧飽滿平穩回彈！
export function applyMeshReleaseImpulse(mesh) {
  for (const v of mesh.verts) {
    v.vx *= 0.32;
    v.vy *= 0.32;
  }
}

// 每幀步進 24×24 單顆肌肉隔離軟肉網格
export function stepPawMesh(
  mesh,
  dt,
  {
    pointerX = 256,
    pointerY = 290,
    inside = false,
    down = false,
    activePadId = null,
    activePadKind = null,
    hoverPadId = null,
    pressure = 0,
    bloomAmount = 0,
    recoilY = 0,
    tremorAmp = 0,
    time = 0,
  } = {},
) {
  const safeDt = clamp(dt, 0.001, 0.033);
  const { cols, rows, verts } = mesh;

  // 解析目前被按到的確切肉球索引（0=main, 1..4=toe0..toe3）
  const resolvedBeanIdx = activePadId != null
    ? padIdToBeanIndex(activePadId)
    : (activePadKind === "palm" ? 0 : -1);
  if (down && resolvedBeanIdx >= 0) {
    mesh.activeBeanIdx = resolvedBeanIdx;
    mesh.lastBeanIdx = resolvedBeanIdx;
  } else if (!down) {
    mesh.activeBeanIdx = -1;
  }

  mesh.bloomAmount = clamp(bloomAmount, 0, 1.12);

  // 將按壓與懸停點位（以當前閉掌基準座標追蹤，若有開花時反算回閉掌對應位置供 3D 法線中心與遮罩一致）
  const activeMeta = resolvedBeanIdx >= 0 ? REST_BEANS[resolvedBeanIdx] : null;
  const isHoldingBean = Boolean(down && activeMeta);
  mesh.isPressing = isHoldingBean;

  const targetPress = isHoldingBean ? clamp(pressure, 0, 1) : 0;
  if (isHoldingBean) {
    const curGeom = getInterpolatedBeanGeometry(activeMeta.id, mesh.bloomAmount);
    const relX = clamp(pointerX - curGeom.cx, -curGeom.rx * 0.85, curGeom.rx * 0.85);
    const relY = clamp(pointerY - curGeom.cy, -curGeom.ry * 0.85, curGeom.ry * 0.85);
    const restTargetX = activeMeta.cx + relX;
    const restTargetY = activeMeta.cy + relY;
    mesh.pressX = lerp(mesh.pressX, restTargetX, clamp(safeDt * 28, 0, 1));
    mesh.pressY = lerp(mesh.pressY, restTargetY, clamp(safeDt * 28, 0, 1));
    // 按壓時緊跟類比深度曲線，讓使用者肉眼看見肉球持續往下按陷！
    mesh.pressStrength = lerp(mesh.pressStrength, targetPress, clamp(safeDt * 26, 0, 1));
    mesh.peakForce = Math.max(mesh.peakForce, mesh.pressStrength, targetPress);
    // 微血管泛白只在深壓階段（force > 0.50）才緩緩浮現，輕點完全不泛白！
    const targetBlanch = smoothstep(0.50, 0.95, mesh.pressStrength);
    mesh.blanchLevel = lerp(mesh.blanchLevel, targetBlanch, clamp(safeDt * 11, 0, 1));
  } else {
    // 放開時依剛剛達到的最大壓深 peakForce 等比例決定回彈速度與微血管回血速度：
    // 輕點（peak≈0.30）→ 快速輕巧回彈（~110ms）；中壓（~0.61）→ ~190ms；深壓（~0.98）→ 軟肉記憶慢彈（~290ms）併微血管緩慢退白回血！
    const depthFrac = clamp((mesh.peakForce - 0.22) / 0.78, 0, 1);
    const opticalDecayRate = lerp(22.5, 7.6, depthFrac);
    const blanchRefillRate = lerp(18.0, 5.0, depthFrac);
    mesh.pressStrength *= Math.exp(-safeDt * opticalDecayRate);
    mesh.blanchLevel *= Math.exp(-safeDt * blanchRefillRate);
    if (mesh.pressStrength < 0.003) mesh.pressStrength = 0;
    if (mesh.blanchLevel < 0.003) mesh.blanchLevel = 0;
    if (mesh.pressStrength === 0 && mesh.blanchLevel === 0) {
      mesh.peakForce = 0;
    }
  }

  if (inside && hoverPadId && !down) {
    mesh.hoverX = lerp(mesh.hoverX, pointerX, clamp(safeDt * 18, 0, 1));
    mesh.hoverY = lerp(mesh.hoverY, pointerY, clamp(safeDt * 18, 0, 1));
  }
  mesh.hoverStrength = lerp(mesh.hoverStrength, inside && hoverPadId && !down ? 1 : 0, clamp(safeDt * 12, 0, 1));

  // 揉捏剪力在按住時保持真實皮表黏滯牽引（緩慢鬆弛），鬆手立刻回零！
  const shearDecay = down ? Math.exp(-safeDt * 1.65) : Math.exp(-safeDt * 18.0);
  mesh.kneadShearX *= shearDecay;
  mesh.kneadShearY *= shearDecay;

  const isPalmPress = resolvedBeanIdx === 0;
  // 去放大鏡化解剖真實數值：大掌墊最大側鼓 6.4px、單顆趾豆 4.2px、核心微內凹＋Z 軸下沉感 2.6–3.4px！
  const pressRadius = isPalmPress ? 54 : 31;
  const bulgeAmp = isPalmPress ? 6.4 : 4.2;
  const indentAmp = isPalmPress ? 3.4 : 2.7;
  const pressEff = isHoldingBean ? mesh.pressStrength : 0;
  const hoverBeanIdx = !down && hoverPadId ? padIdToBeanIndex(hoverPadId) : -1;
  const hoverEff = mesh.hoverStrength;

  // 長按警告微顫僅作用於掌上四趾區，手腕仍鎖死
  const tremX = tremorAmp > 0.01 ? Math.sin(time * 58) * tremorAmp * 1.15 : 0;
  const tremY = tremorAmp > 0.01 ? Math.cos(time * 52) * tremorAmp * 0.78 : 0;
  const recoil512 = recoilY * 1.15;

  const activeZoneIdx = resolvedBeanIdx >= 0 ? resolvedBeanIdx : mesh.lastBeanIdx;

  // 動態彈簧剛性：按住往下壓時跟手紮實；放開時依 peakForce 等比例調軟（輕點快彈 110ms ⇄ 深壓記憶慢彈 290ms），全程鎖定高阻尼 ζ≈0.735 零果凍！
  const depthFracSpring = clamp((mesh.peakForce - 0.22) / 0.78, 0, 1);
  const dynamicKHome = isHoldingBean ? MESH_K_HOME : lerp(455, 178, depthFracSpring);
  const dynamicCDamp = 2 * 0.735 * Math.sqrt(dynamicKHome);

  for (let i = 0; i < verts.length; i += 1) {
    const v = verts[i];
    const wristFree = 1 - v.wristPin;
    if (wristFree <= 0.001) {
      v.dx = 0;
      v.dy = 0;
      v.vx = 0;
      v.vy = 0;
      continue;
    }

    let tx = tremX * wristFree;
    let ty = (recoil512 + tremY) * wristFree;

    // 1) 游標懸停某顆肉球：僅該顆肉球極細微迎觸（<= 1.1px），不驚動鄰豆！
    if (hoverEff > 0.01 && hoverBeanIdx >= 0) {
      const hw = v.muscleW[hoverBeanIdx] * hoverEff;
      if (hw > 0.002) {
        const hx = v.rx - mesh.hoverX;
        const hy = v.ry - mesh.hoverY;
        const hd = Math.hypot(hx, hy);
        const hnx = hd > 0.5 ? hx / hd : 0;
        const hny = hd > 0.5 ? hy / hd : 0;
        tx += hnx * 0.9 * hw;
        ty += (hny * 0.9 - 0.65) * hw;
      }
    }

    // 2) 精準單顆肉球壓縮＋解剖比例側鼓＋克制揉捏剪力（嚴格乘以 v.muscleW[resolvedBeanIdx]！）
    if (pressEff > 0.005 && resolvedBeanIdx >= 0) {
      const zoneW = v.muscleW[resolvedBeanIdx];
      if (zoneW > 0.002) {
        const ox = v.rx - mesh.pressX;
        const oy = v.ry - mesh.pressY;
        const dist = Math.hypot(ox, oy);
        const rn = dist / pressRadius;
        const nx = dist > 0.5 ? ox / dist : 0;
        const ny = dist > 0.5 ? oy / dist : 0;

        // 指腹內芯微內縮＋向下 Z 沉陷感；貼近豆緣的軟肉環僅做真實比例側鼓（絕無誇張放大鏡外撐！）
        const coreIndent = Math.exp(-Math.pow(rn / 0.44, 2));
        const outerBulge = Math.exp(-Math.pow((rn - 0.84) / 0.48, 2));
        const radialPush = (outerBulge * bulgeAmp - coreIndent * indentAmp) * pressEff * zoneW;
        tx += nx * radialPush;
        ty += ny * radialPush + coreIndent * (isPalmPress ? 3.4 : 2.5) * pressEff * zoneW;

        // 拖曳揉捏：僅黏滯拉動該顆肉球與 10px 鄰接毛邊
        tx += mesh.kneadShearX * zoneW;
        ty += mesh.kneadShearY * zoneW;
      }
    }

    // 3) 嚴格區域閘控鄰域耦合：只允許活躍肉球區內部平滑柔順，徹底阻止震波洩漏到其他肉球！
    const zoneGate = activeZoneIdx >= 0 ? v.muscleW[activeZoneIdx] : 0;
    let lapX = 0;
    let lapY = 0;
    if (zoneGate > 0.01) {
      let nbX = 0;
      let nbY = 0;
      let nbCount = 0;
      if (v.ix > 0) {
        const n = verts[i - 1];
        nbX += n.dx;
        nbY += n.dy;
        nbCount += 1;
      }
      if (v.ix < cols - 1) {
        const n = verts[i + 1];
        nbX += n.dx;
        nbY += n.dy;
        nbCount += 1;
      }
      if (v.iy > 0) {
        const n = verts[i - cols];
        nbX += n.dx;
        nbY += n.dy;
        nbCount += 1;
      }
      if (v.iy < rows - 1) {
        const n = verts[i + cols];
        nbX += n.dx;
        nbY += n.dy;
        nbCount += 1;
      }
      if (nbCount > 0) {
        lapX = (nbX / nbCount - v.dx) * zoneGate;
        lapY = (nbY / nbCount - v.dy) * zoneGate;
      }
    }

    // 真實皮下軟肉高阻尼等比例回彈（全程 ζ ≈ 0.735，絕無果凍亂晃！）
    const kHome = dynamicKHome * (1 + v.wristPin * 1.2);
    const cDamp = dynamicCDamp * (1 + v.wristPin * 0.5);
    const fx = (tx - v.dx) * kHome + lapX * MESH_K_NEIGHBOR - v.vx * cDamp;
    const fy = (ty - v.dy) * kHome + lapY * MESH_K_NEIGHBOR - v.vy * cDamp;

    v.vx += fx * safeDt;
    v.vy += fy * safeDt;
  }

  for (let i = 0; i < verts.length; i += 1) {
    const v = verts[i];
    if (v.wristPin >= 0.999) continue;
    v.dx = clamp(v.dx + v.vx * safeDt, -22, 22);
    v.dy = clamp(v.dy + v.vy * safeDt, -22, 22);
  }
}

// 雙線性插值查詢任意 512 基準座標在當前單顆肌肉變形網格上的精準偏移
export function sampleWarpedPoint(mesh, x512, y512) {
  const S = mesh.size;
  const gx = clamp((x512 / S) * mesh.div, 0, mesh.div - 0.0001);
  const gy = clamp((y512 / S) * mesh.div, 0, mesh.div - 0.0001);
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const fx = gx - ix;
  const fy = gy - iy;

  const cols = mesh.cols;
  const v00 = mesh.verts[iy * cols + ix];
  const v10 = mesh.verts[iy * cols + ix + 1];
  const v01 = mesh.verts[(iy + 1) * cols + ix];
  const v11 = mesh.verts[(iy + 1) * cols + ix + 1];

  const dx = lerp(lerp(v00.dx, v10.dx, fx), lerp(v01.dx, v11.dx, fx), fy);
  const dy = lerp(lerp(v00.dy, v10.dy, fx), lerp(v01.dy, v11.dy, fx), fy);
  return { x: x512 + dx, y: y512 + dy, dx, dy };
}

// 供單元測試與 QA 接觸表精準量測 5 顆肉球與手腕的位移隔離度（證明 0 果凍全掌串擾！）
export function computeBeanIsolationMetrics(mesh) {
  const maxByBean = { main: 0, toe0: 0, toe1: 0, toe2: 0, toe3: 0, wrist: 0 };
  const beanKeys = ["main", "toe0", "toe1", "toe2", "toe3"];

  for (const v of mesh.verts) {
    const d = Math.hypot(v.dx, v.dy);
    if (v.ry >= 386) {
      if (d > maxByBean.wrist) maxByBean.wrist = d;
    }
    if (v.ownerBean >= 0) {
      const key = beanKeys[v.ownerBean];
      if (d > maxByBean[key]) maxByBean[key] = d;
    }
  }
  return maxByBean;
}

// 供單元測試量測網格變形幅度、開花跨距（結合真實雙圖張開座標）與阻尼表現
export function computeMeshMetrics(mesh) {
  let maxDisp = 0;
  let sumDisp = 0;
  let activeCount = 0;
  let maxVel = 0;
  for (const v of mesh.verts) {
    if (!v.active) continue;
    const d = Math.hypot(v.dx, v.dy);
    const vel = Math.hypot(v.vx, v.vy);
    if (d > maxDisp) maxDisp = d;
    if (vel > maxVel) maxVel = vel;
    sumDisp += d;
    activeCount += 1;
  }
  const t = clamp(mesh.bloomAmount || 0, 0, 1);
  const toe0Geom = getInterpolatedBeanGeometry("toe0", t);
  const toe3Geom = getInterpolatedBeanGeometry("toe3", t);
  const toe0W = sampleWarpedPoint(mesh, TOES_REST[0].cx, TOES_REST[0].cy);
  const toe3W = sampleWarpedPoint(mesh, TOES_REST[3].cx, TOES_REST[3].cy);
  const restSpan = TOES_REST[3].cx - TOES_REST[0].cx;
  const warpedSpan = (toe3Geom.cx + toe3W.dx) - (toe0Geom.cx + toe0W.dx);
  return {
    vertexCount: mesh.verts.length,
    triangleCount: mesh.div * mesh.div * 2,
    maxDisp,
    meanDisp: activeCount > 0 ? sumDisp / activeCount : 0,
    maxVel,
    toeSpanRatio: restSpan > 0 ? warpedSpan / restSpan : 1,
    kneadShear: Math.hypot(mesh.kneadShearX, mesh.kneadShearY),
    isolation: computeBeanIsolationMetrics(mesh),
  };
}

// --- 零接縫純 Canvas 2D 逐像素渲染核心：雙圖對位光學變形（Rest ⇄ Spready）＋ 單顆肌肉變形 ＋ 逐像素 3D 表面法線凹陷重打光 ---

const WARP_BUF_SIZE = 448;
let warpCanvas = null;
let warpCtx = null;
let warpImgData = null;
let dispXGrid = null;
let dispYGrid = null;
let morphVxGrid = null;
let morphVyGrid = null;
let cachedMorphT = -1;

// 候選 B 原圖左上方主光向量與 Blinn-Phong 絲絨半角向量（單位向量）
const LIGHT_X = -0.6143;
const LIGHT_Y = -0.7134;
const LIGHT_Z = 0.3369;
const HALF_X = -0.3712;
const HALF_Y = -0.4311;
const HALF_Z = 0.8224;

function ensureWarpBuffer() {
  if (typeof document === "undefined") return null;
  if (!warpCanvas) {
    warpCanvas = document.createElement("canvas");
    warpCanvas.width = WARP_BUF_SIZE;
    warpCanvas.height = WARP_BUF_SIZE;
    warpCtx = warpCanvas.getContext("2d");
    warpImgData = warpCtx.createImageData(WARP_BUF_SIZE, WARP_BUF_SIZE);
  }
  return { canvas: warpCanvas, ctx: warpCtx, imgData: warpImgData };
}

// 雙線性預乘取樣小工具（inline 展開於下方熱迴圈確保 60fps）
function ensureMorphFieldGrid(cols, rows, div, srcS, morphT) {
  const nVerts = cols * rows;
  if (!morphVxGrid || morphVxGrid.length !== nVerts) {
    morphVxGrid = new Float32Array(nVerts);
    morphVyGrid = new Float32Array(nVerts);
    cachedMorphT = -1;
  }
  if (Math.abs(morphT - cachedMorphT) < 0.0005) return;
  cachedMorphT = morphT;

  for (let iy = 0; iy < rows; iy += 1) {
    const ry = (iy / div) * srcS;
    const rowOff = iy * cols;
    for (let ix = 0; ix < cols; ix += 1) {
      const rx = (ix / div) * srcS;
      const mv = evaluateMorphVectorAt(rx, ry, morphT);
      morphVxGrid[rowOff + ix] = mv.vx;
      morphVyGrid[rowOff + ix] = mv.vy;
    }
  }
}

export function drawWarpedPawMesh(
  ctx,
  restCanvas,
  mesh,
  dstX,
  dstY,
  dstW,
  dstH,
  {
    spreadyCanvas = null,
    bloomAmount = 0,
    beanStyle = null,
  } = {},
) {
  if (!restCanvas || !mesh) return;

  const { div, cols, rows, verts, size: srcS } = mesh;
  let maxDisp = 0;
  for (let i = 0; i < verts.length; i += 1) {
    const v = verts[i];
    const adx = v.dx < 0 ? -v.dx : v.dx;
    const ady = v.dy < 0 ? -v.dy : v.dy;
    if (adx > maxDisp) maxDisp = adx;
    if (ady > maxDisp) maxDisp = ady;
  }

  const morphT = spreadyCanvas && spreadyCanvas._pawPremul ? clamp(bloomAmount, 0, 1) : 0;
  const pressP = clamp(mesh.pressStrength || 0, 0, 1);
  const blanchP = clamp(mesh.blanchLevel || 0, 0, 1);
  const flushP = smoothstep(0.28, 0.92, Math.max(pressP, blanchP * 0.85));
  const aoP = smoothstep(0.30, 0.95, pressP);
  const needsPixelRelight = (pressP > 0.01 || blanchP > 0.01) && (mesh.activeBeanIdx >= 0 || mesh.lastBeanIdx >= 0);

  const restPremul = restCanvas._pawPremul;
  const spreadyPremul = spreadyCanvas?._pawPremul || null;

  // 完全靜止、未開花且無按壓凹陷打光：零開銷硬體直貼！
  if (maxDisp < 0.08 && morphT < 0.004 && !needsPixelRelight) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(restCanvas, dstX, dstY, dstW, dstH);
    ctx.restore();
    return;
  }
  // 完全滿額開花靜止、無網格位移且無按壓：直接硬體直貼高清張開母圖！
  if (maxDisp < 0.08 && morphT > 0.996 && spreadyCanvas && !needsPixelRelight) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(spreadyCanvas, dstX, dstY, dstW, dstH);
    ctx.restore();
    return;
  }
  if (!restPremul) {
    ctx.drawImage(restCanvas, dstX, dstY, dstW, dstH);
    return;
  }

  const buf = ensureWarpBuffer();
  if (!buf) return;

  const nVerts = cols * rows;
  if (!dispXGrid || dispXGrid.length !== nVerts) {
    dispXGrid = new Float32Array(nVerts);
    dispYGrid = new Float32Array(nVerts);
  }
  const hasMeshDisp = maxDisp >= 0.08;
  if (hasMeshDisp) {
    for (let i = 0; i < nVerts; i += 1) {
      dispXGrid[i] = verts[i].dx;
      dispYGrid[i] = verts[i].dy;
    }
  }

  const useDualMorph = Boolean(spreadyPremul && morphT > 0.004 && morphT < 0.996);
  const usePureSpready = Boolean(spreadyPremul && morphT >= 0.996);
  const fadeSplay = useDualMorph ? smoothstep(0.05, 0.95, morphT) : (usePureSpready ? 1 : 0);
  const fadeRest = 1 - fadeSplay;
  if (useDualMorph) {
    ensureMorphFieldGrid(cols, rows, div, srcS, morphT);
  }

  // 準備逐像素 3D 法線凹陷重打光參數（嚴格只在被按到的那一顆肉球遮罩範圍與貼毛細縫計算！）
  const activeBeanIdx = mesh.activeBeanIdx >= 0 ? mesh.activeBeanIdx : mesh.lastBeanIdx;
  const activeBeanCode = activeBeanIdx + 1; // 1=main, 2=toe0, 3=toe1, 4=toe2, 5=toe3
  const activeBeanId = PAW_BEAN_ORDER[activeBeanIdx] || "main";
  const isPalmActive = activeBeanIdx === 0;
  const rIndent = isPalmActive ? 34.0 : 21.5;
  const invRIndent = 1 / rIndent;

  // 計算當前按壓點在畫面空間（512）的真實接觸中心（疊加開花位移＋單顆肌肉網格位移）
  const restBeanMeta = REST_BEANS[activeBeanIdx] || MAIN_META;
  const curBeanGeom = getInterpolatedBeanGeometry(activeBeanId, morphT);
  const pressRelX = mesh.pressX - restBeanMeta.cx;
  const pressRelY = mesh.pressY - restBeanMeta.cy;
  const pressMeshW = hasMeshDisp ? sampleWarpedPoint(mesh, mesh.pressX, mesh.pressY) : { dx: 0, dy: 0 };
  const pressCenterX = curBeanGeom.cx + pressRelX + pressMeshW.dx * 0.55;
  const pressCenterY = curBeanGeom.cy + pressRelY + pressMeshW.dy * 0.55;

  // 緊湊重打光包圍框（超出此框完全不跑任何 exp/sqrt，單幀開銷 < 0.35ms！）
  const relightRad = rIndent * 2.55;
  const relightMinX = pressCenterX - relightRad;
  const relightMaxX = pressCenterX + relightRad;
  const relightMinY = pressCenterY - relightRad;
  const relightMaxY = pressCenterY + relightRad;

  const isDarkBean = Boolean(beanStyle?.isDarkBean);
  const shCol = beanStyle?.indentShadow || (isDarkBean ? [10, 5, 16] : [112, 34, 56]);
  const blCol = beanStyle?.blanchCol || (isDarkBean ? [134, 114, 140] : [246, 224, 224]);
  const flCol = beanStyle?.flushCol || (isDarkBean ? [128, 66, 104] : [226, 78, 106]);
  const spCol = beanStyle?.velvetSpec || (isDarkBean ? [218, 198, 228] : [255, 244, 246]);

  const restBeanIdMap = restCanvas._pawBeanId;
  const restBeanAlphaMap = restCanvas._pawBeanAlpha;
  const restRimAoMap = restCanvas._pawBeanRimAo;
  const restRimOwnerMap = restCanvas._pawRimOwner;

  const splayBeanIdMap = spreadyCanvas?._pawBeanId || null;
  const splayBeanAlphaMap = spreadyCanvas?._pawBeanAlpha || null;
  const splayRimAoMap = spreadyCanvas?._pawRimAo || null;
  const splayRimOwnerMap = spreadyCanvas?._pawRimOwner || null;

  const out = buf.imgData.data;
  out.fill(0);

  // 輸出畫布涵蓋 [−16, 528] 共 544×544 空間（確保最寬張開外趾也 0 裁切！）
  const pad512 = 16;
  const span512 = srcS + pad512 * 2;
  const step512 = span512 / WARP_BUF_SIZE;
  const invCell = div / srcS;
  const maxGridIdx = div - 1;
  const srcMax = srcS - 1.001;

  // 動態收窄有效像素掃描包圍框（開花時涵蓋較寬外趾 x∈[24..492]）
  const marginPix = Math.ceil(maxDisp + 14);
  const minBoundX = morphT > 0.01 ? 26 : 66;
  const maxBoundX = morphT > 0.01 ? 490 : 448;
  const yStart = Math.max(0, Math.floor((30 - marginPix + pad512) / step512));
  const yEnd = Math.min(WARP_BUF_SIZE, Math.ceil((502 + marginPix + pad512) / step512));
  const xStart = Math.max(0, Math.floor((minBoundX - marginPix + pad512) / step512));
  const xEnd = Math.min(WARP_BUF_SIZE, Math.ceil((maxBoundX + marginPix + pad512) / step512));

  for (let py = yStart; py < yEnd; py += 1) {
    const destY = py * step512 - pad512;
    const rowOut = py * WARP_BUF_SIZE;
    const inRelightY = needsPixelRelight && destY >= relightMinY && destY <= relightMaxY;

    for (let px = xStart; px < xEnd; px += 1) {
      const destX = px * step512 - pad512;

      // 步驟 1：若有單顆肌肉位移，以 3 步阻尼固定點反解得無肌肉變形座標 (uBase, vBase)
      let uBase = destX;
      let vBase = destY;
      if (hasMeshDisp) {
        for (let iter = 0; iter < 3; iter += 1) {
          const gu = uBase * invCell;
          const gv = vBase * invCell;
          const ix = gu <= 0 ? 0 : gu >= maxGridIdx ? maxGridIdx : gu | 0;
          const iy = gv <= 0 ? 0 : gv >= maxGridIdx ? maxGridIdx : gv | 0;
          const fx = gu <= 0 ? 0 : gu >= div ? 1 : gu - ix;
          const fy = gv <= 0 ? 0 : gv >= div ? 1 : gv - iy;

          const r0 = iy * cols + ix;
          const r1 = r0 + cols;
          const w00 = (1 - fx) * (1 - fy);
          const w10 = fx * (1 - fy);
          const w01 = (1 - fx) * fy;
          const w11 = fx * fy;

          const dx = dispXGrid[r0] * w00 + dispXGrid[r0 + 1] * w10 + dispXGrid[r1] * w01 + dispXGrid[r1 + 1] * w11;
          const dy = dispYGrid[r0] * w00 + dispYGrid[r0 + 1] * w10 + dispYGrid[r1] * w01 + dispYGrid[r1 + 1] * w11;

          uBase += (destX - (uBase + dx)) * 0.90;
          vBase += (destY - (vBase + dy)) * 0.90;
        }
      }

      // 步驟 2：依開花進度取樣 Rest／Splayed 雙圖對位光學融合（預乘 Alpha 雙線性，0 黑邊、0 奶油邊、0 重影！）
      let pr = 0;
      let pg = 0;
      let pb = 0;
      let a = 0;
      let maskU = uBase;
      let maskV = vBase;
      let useSplayMask = usePureSpready;

      if (useDualMorph) {
        // 從 25×25 光學位移場雙線性查表 V(uBase, vBase; morphT)
        const gu = uBase * invCell;
        const gv = vBase * invCell;
        const ix = gu <= 0 ? 0 : gu >= maxGridIdx ? maxGridIdx : gu | 0;
        const iy = gv <= 0 ? 0 : gv >= maxGridIdx ? maxGridIdx : gv | 0;
        const fx = gu <= 0 ? 0 : gu >= div ? 1 : gu - ix;
        const fy = gv <= 0 ? 0 : gv >= div ? 1 : gv - iy;

        const r0 = iy * cols + ix;
        const r1 = r0 + cols;
        const w00 = (1 - fx) * (1 - fy);
        const w10 = fx * (1 - fy);
        const w01 = (1 - fx) * fy;
        const w11 = fx * fy;

        const mvx = morphVxGrid[r0] * w00 + morphVxGrid[r0 + 1] * w10 + morphVxGrid[r1] * w01 + morphVxGrid[r1 + 1] * w11;
        const mvy = morphVyGrid[r0] * w00 + morphVyGrid[r0 + 1] * w10 + morphVyGrid[r1] * w01 + morphVyGrid[r1 + 1] * w11;

        // Rest 往前變形取樣 U0、Spready 逆向對位取樣 U1
        const u0 = uBase - morphT * mvx;
        const v0 = vBase - morphT * mvy;
        const u1 = uBase + (1 - morphT) * mvx;
        const v1 = vBase + (1 - morphT) * mvy;

        if (u0 >= 0 && u0 < srcMax && v0 >= 0 && v0 < srcMax) {
          const sx0 = u0 | 0;
          const sy0 = v0 | 0;
          const tx = u0 - sx0;
          const ty = v0 - sy0;
          const itx = 1 - tx;
          const ity = 1 - ty;
          const idx00 = (sy0 * srcS + sx0) * 4;
          const idx10 = idx00 + 4;
          const idx01 = idx00 + srcS * 4;
          const idx11 = idx01 + 4;
          const a00 = restPremul[idx00 + 3];
          const a10 = restPremul[idx10 + 3];
          const a01 = restPremul[idx01 + 3];
          const a11 = restPremul[idx11 + 3];
          if ((a00 | a10 | a01 | a11) !== 0) {
            const f00 = itx * ity;
            const f10 = tx * ity;
            const f01 = itx * ty;
            const f11 = tx * ty;
            pr += (restPremul[idx00] * f00 + restPremul[idx10] * f10 + restPremul[idx01] * f01 + restPremul[idx11] * f11) * fadeRest;
            pg += (restPremul[idx00 + 1] * f00 + restPremul[idx10 + 1] * f10 + restPremul[idx01 + 1] * f01 + restPremul[idx11 + 1] * f11) * fadeRest;
            pb += (restPremul[idx00 + 2] * f00 + restPremul[idx10 + 2] * f10 + restPremul[idx01 + 2] * f01 + restPremul[idx11 + 2] * f11) * fadeRest;
            a += (a00 * f00 + a10 * f10 + a01 * f01 + a11 * f11) * fadeRest;
          }
        }

        if (u1 >= 0 && u1 < srcMax && v1 >= 0 && v1 < srcMax) {
          const sx0 = u1 | 0;
          const sy0 = v1 | 0;
          const tx = u1 - sx0;
          const ty = v1 - sy0;
          const itx = 1 - tx;
          const ity = 1 - ty;
          const idx00 = (sy0 * srcS + sx0) * 4;
          const idx10 = idx00 + 4;
          const idx01 = idx00 + srcS * 4;
          const idx11 = idx01 + 4;
          const a00 = spreadyPremul[idx00 + 3];
          const a10 = spreadyPremul[idx10 + 3];
          const a01 = spreadyPremul[idx01 + 3];
          const a11 = spreadyPremul[idx11 + 3];
          if ((a00 | a10 | a01 | a11) !== 0) {
            const f00 = itx * ity;
            const f10 = tx * ity;
            const f01 = itx * ty;
            const f11 = tx * ty;
            pr += (spreadyPremul[idx00] * f00 + spreadyPremul[idx10] * f10 + spreadyPremul[idx01] * f01 + spreadyPremul[idx11] * f11) * fadeSplay;
            pg += (spreadyPremul[idx00 + 1] * f00 + spreadyPremul[idx10 + 1] * f10 + spreadyPremul[idx01 + 1] * f01 + spreadyPremul[idx11 + 1] * f11) * fadeSplay;
            pb += (spreadyPremul[idx00 + 2] * f00 + spreadyPremul[idx10 + 2] * f10 + spreadyPremul[idx01 + 2] * f01 + spreadyPremul[idx11 + 2] * f11) * fadeSplay;
            a += (a00 * f00 + a10 * f10 + a01 * f01 + a11 * f11) * fadeSplay;
          }
        }

        if (fadeSplay >= 0.5) {
          maskU = u1;
          maskV = v1;
          useSplayMask = true;
        } else {
          maskU = u0;
          maskV = v0;
          useSplayMask = false;
        }
      } else {
        if (uBase < 0 || uBase >= srcMax || vBase < 0 || vBase >= srcMax) continue;
        const srcBuf = usePureSpready ? spreadyPremul : restPremul;
        const sx0 = uBase | 0;
        const sy0 = vBase | 0;
        const tx = uBase - sx0;
        const ty = vBase - sy0;
        const itx = 1 - tx;
        const ity = 1 - ty;
        const idx00 = (sy0 * srcS + sx0) * 4;
        const idx10 = idx00 + 4;
        const idx01 = idx00 + srcS * 4;
        const idx11 = idx01 + 4;
        const a00 = srcBuf[idx00 + 3];
        const a10 = srcBuf[idx10 + 3];
        const a01 = srcBuf[idx01 + 3];
        const a11 = srcBuf[idx11 + 3];
        if ((a00 | a10 | a01 | a11) === 0) continue;
        const f00 = itx * ity;
        const f10 = tx * ity;
        const f01 = itx * ty;
        const f11 = tx * ty;
        a = a00 * f00 + a10 * f10 + a01 * f01 + a11 * f11;
        if (a < 1.0) continue;
        pr = srcBuf[idx00] * f00 + srcBuf[idx10] * f10 + srcBuf[idx01] * f01 + srcBuf[idx11] * f11;
        pg = srcBuf[idx00 + 1] * f00 + srcBuf[idx10 + 1] * f10 + srcBuf[idx01 + 1] * f01 + srcBuf[idx11 + 1] * f11;
        pb = srcBuf[idx00 + 2] * f00 + srcBuf[idx10 + 2] * f10 + srcBuf[idx01 + 2] * f01 + srcBuf[idx11 + 2] * f11;
      }

      if (a < 1.0) continue;

      const invA = 255 / a;
      let rOut = pr * invA;
      let gOut = pg * invA;
      let bOut = pb * invA;

      // 步驟 3：逐像素 3D 表面法線凹陷重打光（嚴格只在被按到的那一顆肉球遮罩與緊鄰毛縫內計算！）
      if (inRelightY && destX >= relightMinX && destX <= relightMaxX && maskU >= 0 && maskU < srcMax && maskV >= 0 && maskV < srcMax) {
        const mIdx = (maskV | 0) * srcS + (maskU | 0);
        const bIdArr = useSplayMask && splayBeanIdMap ? splayBeanIdMap : restBeanIdMap;
        const bAlphaArr = useSplayMask && splayBeanAlphaMap ? splayBeanAlphaMap : restBeanAlphaMap;
        const rimAoArr = useSplayMask && splayRimAoMap ? splayRimAoMap : restRimAoMap;
        const rimOwnArr = useSplayMask && splayRimOwnerMap ? splayRimOwnerMap : restRimOwnerMap;

        const beanMask = bIdArr && bIdArr[mIdx] === activeBeanCode ? bAlphaArr[mIdx] / 255 : 0;
        const rimAoMask = rimOwnArr && rimOwnArr[mIdx] === activeBeanCode ? rimAoArr[mIdx] / 255 : 0;

        if (beanMask > 0.02) {
          const rx = destX - pressCenterX;
          // 略呈自然指腹微橢圓比例（y 方向微長 1.07），避免過於生硬的機械正圓坑！
          const ry = (destY - pressCenterY) * 0.94;
          const dist = Math.hypot(rx, ry);
          const u = dist * invRIndent;

          if (u < 2.40) {
            // 柔順擬真皮下脂肪凹坑高度場 H(u) 與周圍擠起軟唇環（比幾何球面更柔和肉感！）
            const ePit = Math.exp(-(u * u) / 0.64);
            const lipD = u - 1.08;
            const eLip = Math.exp(-(lipD * lipD) / 0.36);
            const dHdu = (2 * u / 0.64) * ePit - 0.34 * (2 * lipD / 0.36) * eLip;

            // 由解析斜率建立逐像素 3D 單位表面法線 N = normalize(-dH/dx, -dH/dy, 1)
            const slope = dHdu * pressP * (isDarkBean ? 0.86 : 0.80);
            const nxDir = dist > 0.25 ? rx / dist : 0;
            const nyDir = dist > 0.25 ? ry / dist : 0;
            const nxRaw = -nxDir * slope;
            const nyRaw = -nyDir * slope;
            const invN = 1 / Math.sqrt(nxRaw * nxRaw + nyRaw * nyRaw + 1);
            const Nx = nxRaw * invN;
            const Ny = nyRaw * invN;
            const Nz = invN;

            // 左上主光 L 投影（deltaL < 0 → 凹坑左上內壁背光成影；deltaL > 0 → 凹坑右下內壁＆左上軟唇迎光弧亮！）
            const ndotl = Nx * LIGHT_X + Ny * LIGHT_Y + Nz * LIGHT_Z;
            const deltaL = ndotl - LIGHT_Z;

            // 3a) 受壓最深中心處微血管泛白降飽和（Capillary Blanching：僅深壓浮現、放開後比幾何稍慢退白回血！）
            const blanchW = Math.exp(-(u * u) / 0.25) * blanchP * beanMask * (isDarkBean ? 0.20 : 0.30);
            if (blanchW > 0.004) {
              rOut = rOut + (blCol[0] - rOut) * blanchW;
              gOut = gOut + (blCol[1] - gOut) * blanchW;
              bOut = bOut + (blCol[2] - bOut) * blanchW;
            }

            // 3b) 緊鄰凹坑外緣擠起軟唇圈溫潤充血暖紅（Rosy Rim Flush：中壓起漸現、深壓與回血期更溫潤！）
            const flushRing = Math.exp(-Math.pow((u - 0.96) / 0.38, 2)) * flushP * beanMask * (isDarkBean ? 0.26 : 0.30);
            if (flushRing > 0.004) {
              rOut = rOut + (flCol[0] - rOut) * flushRing;
              gOut = gOut + (flCol[1] - gOut) * flushRing;
              bOut = bOut + (flCol[2] - bOut) * flushRing;
            }

            // 3c) 3D 凹坑左上暗壁（深暖玫／深可可立體陰影，絕非髒灰黑！）＋ 碗底環境遮蔽
            const wallDark = deltaL < 0 ? -deltaL : 0;
            const pitDepthAO = ePit * 0.22 * pressP;
            const shadeW = clamp((wallDark * (isDarkBean ? 1.15 : 0.98) + pitDepthAO) * beanMask, 0, isDarkBean ? 0.74 : 0.64);
            if (shadeW > 0.004) {
              rOut = rOut + (shCol[0] - rOut) * shadeW;
              gOut = gOut + (shCol[1] - gOut) * shadeW;
              bOut = bOut + (shCol[2] - bOut) * shadeW;
            }

            // 3d) 凹坑右下迎光內壁與左上鼓起軟唇肩線：Blinn-Phong 絲絨弧形高光
            if (deltaL > 0) {
              const ndoth = Math.max(0, Nx * HALF_X + Ny * HALF_Y + Nz * HALF_Z);
              const velvetPow = Math.pow(ndoth, isDarkBean ? 11 : 15);
              const rimMask = smoothstep(0.16, 0.56, u);
              const specW = clamp(
                (deltaL * (isDarkBean ? 0.62 : 0.46) + velvetPow * (0.48 + 0.52 * deltaL) * rimMask * pressP * (isDarkBean ? 0.66 : 0.48)) * beanMask,
                0,
                isDarkBean ? 0.62 : 0.50,
              );
              if (specW > 0.004) {
                rOut = rOut + (spCol[0] - rOut) * specW;
                gOut = gOut + (spCol[1] - gOut) * specW;
                bOut = bOut + (spCol[2] - bOut) * specW;
              }
            }
          }
        }

        // 3e) 受壓肉球貼毛處細縫環境遮蔽 AO（輕點保持清透，中深壓時讓肉球真實「陷進周圍毛叢裡」！）
        if (rimAoMask > 0.02 && aoP > 0.01) {
          const aoW = rimAoMask * aoP * (isDarkBean ? 0.36 : 0.26);
          rOut = rOut * (1 - aoW * 0.88) + shCol[0] * (aoW * 0.14);
          gOut = gOut * (1 - aoW * 0.94) + shCol[1] * (aoW * 0.10);
          bOut = bOut * (1 - aoW * 0.96) + shCol[2] * (aoW * 0.10);
        }
      }

      const o = (rowOut + px) * 4;
      out[o] = rOut <= 0 ? 0 : rOut >= 255 ? 255 : rOut | 0;
      out[o + 1] = gOut <= 0 ? 0 : gOut >= 255 ? 255 : gOut | 0;
      out[o + 2] = bOut <= 0 ? 0 : bOut >= 255 ? 255 : bOut | 0;
      out[o + 3] = a >= 255 ? 255 : (a + 0.5) | 0;
    }
  }

  buf.ctx.putImageData(buf.imgData, 0, 0);

  const padDstX = (pad512 / srcS) * dstW;
  const padDstY = (pad512 / srcS) * dstH;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(buf.canvas, dstX - padDstX, dstY - padDstY, dstW + padDstX * 2, dstH + padDstY * 2);
  ctx.restore();
}

// --- 極克制觸覺輔助光暈（無進度條、無文字、無粗糙紅圓：僅懸停微光＋按住往下壓時極淡向內微縮深度柔圈） ---

export function drawTactileShadingOverlay(ctx, mesh, dstX, dstY, dstW, dstH) {
  if (!mesh) return;
  const sx = dstW / mesh.size;
  const sy = dstH / mesh.size;

  // 1) 懸停微亮迎觸柔光
  if (mesh.hoverStrength > 0.02 && mesh.pressStrength < 0.08) {
    const wp = sampleWarpedPoint(mesh, mesh.hoverX, mesh.hoverY);
    const hx = dstX + wp.x * sx;
    const hy = dstY + wp.y * sy;
    const hr = 22 * sx;
    ctx.save();
    const hg = ctx.createRadialGradient(hx, hy, 2, hx, hy, hr);
    hg.addColorStop(0, `rgba(255, 252, 253, ${(0.14 * mesh.hoverStrength).toFixed(3)})`);
    hg.addColorStop(1, "rgba(255, 252, 253, 0)");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // 2) 按住持續下壓時：純柔霧無硬線的向內微縮深度光暈（完全不用 stroke 圓線，100% 維持照片真實質感！）
  if (mesh.isPressing && mesh.pressStrength > 0.16) {
    const p = clamp(mesh.pressStrength, 0, 1);
    const activeBeanIdx = mesh.activeBeanIdx >= 0 ? mesh.activeBeanIdx : mesh.lastBeanIdx;
    const activeBeanId = PAW_BEAN_ORDER[activeBeanIdx] || "main";
    const restMeta = REST_BEANS[activeBeanIdx] || MAIN_META;
    const curGeom = getInterpolatedBeanGeometry(activeBeanId, mesh.bloomAmount || 0);
    const wp = sampleWarpedPoint(mesh, mesh.pressX, mesh.pressY);
    const cx = dstX + (curGeom.cx + (mesh.pressX - restMeta.cx) + wp.dx * 0.55) * sx;
    const cy = dstY + (curGeom.cy + (mesh.pressY - restMeta.cy) + wp.dy * 0.55) * sy;

    const baseR = (activeBeanIdx === 0 ? 34 : 21) * sx;
    const ringR = baseR * lerp(1.06, 0.68, p);
    const alpha = lerp(0.03, 0.08, p);
    ctx.save();
    const softG = ctx.createRadialGradient(cx, cy, ringR * 0.68, cx, cy, ringR * 1.18);
    softG.addColorStop(0, "rgba(255, 248, 250, 0)");
    softG.addColorStop(0.55, `rgba(255, 248, 250, ${alpha.toFixed(3)})`);
    softG.addColorStop(1, "rgba(255, 248, 250, 0)");
    ctx.fillStyle = softG;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR * 1.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// --- 寫實半透明象牙粉光澤微彎小貓爪尖（精準對位真實張開手指母圖 4 趾毛鞘座標，根部深嵌毛鞘 0 縫隙！） ---

export function drawRealisticClaws(ctx, mesh, dstX, dstY, dstW, dstH, clawExtend, effectiveBloom = 0) {
  if (clawExtend <= 0.02) return;
  const sx = dstW / mesh.size;
  const sy = dstH / mesh.size;
  const ext = clamp(clawExtend, 0, 1.12);
  const morphT = clamp(effectiveBloom, 0, 1);

  for (let i = 0; i < 4; i += 1) {
    const restTm = TOES_REST[i];
    const geom = getInterpolatedBeanGeometry(restTm.id, morphT);
    const localW = sampleWarpedPoint(mesh, restTm.tipX, restTm.tipY);
    const ang = geom.clawAngle;
    // 爪根向內縮入趾尖毛鞘 5px，讓半透明小爪尖自然從蓬鬆毛叢深處探出無懸空！
    const inset = 5.0;
    const bx = dstX + (geom.tipX - Math.sin(ang) * inset + localW.dx) * sx;
    const by = dstY + (geom.tipY + Math.cos(ang) * inset + localW.dy) * sy;
    const curveSign = i < 2 ? 1 : -1;
    const len = (24 + (i === 1 || i === 2 ? 4.5 : 0)) * ext * sx;
    const halfW = (4.8 + (i === 1 || i === 2 ? 0.5 : 0)) * (0.65 + 0.35 * ext) * sx;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ang);

    // 1) 毛鞘根部柔和暗影袋
    const pocketG = ctx.createRadialGradient(0, 2 * sy, 1, 0, 2 * sy, halfW * 2.1);
    pocketG.addColorStop(0, `rgba(42, 28, 30, ${(0.32 * Math.min(1, ext * 1.2)).toFixed(3)})`);
    pocketG.addColorStop(1, "rgba(42, 28, 30, 0)");
    ctx.fillStyle = pocketG;
    ctx.beginPath();
    ctx.ellipse(0, 1.5 * sy, halfW * 2.0, halfW * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2) 爪身在毛皮上的柔和投影
    ctx.save();
    ctx.translate(1.2 * sx, 2.2 * sy);
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.85, 2 * sy);
    ctx.quadraticCurveTo(-halfW * 0.9 - curveSign * 1.4 * sx, -len * 0.56, curveSign * 3.4 * sx, -len);
    ctx.quadraticCurveTo(halfW * 0.52 + curveSign * 0.8 * sx, -len * 0.45, halfW * 0.85, 2 * sy);
    ctx.closePath();
    ctx.fillStyle = `rgba(30, 22, 26, ${(0.18 * Math.min(1, ext)).toFixed(3)})`;
    ctx.fill();
    ctx.restore();

    // 3) 寫實半透明角質微彎小貓爪本體
    const traceClaw = () => {
      ctx.beginPath();
      ctx.moveTo(-halfW * 0.90, 3.4 * sy);
      ctx.bezierCurveTo(
        -halfW * 1.0 - curveSign * 1.7 * sx,
        -len * 0.36,
        -halfW * 0.36 + curveSign * 2.1 * sx,
        -len * 0.78,
        curveSign * 4.8 * sx,
        -len,
      );
      ctx.bezierCurveTo(
        halfW * 0.54 + curveSign * 2.6 * sx,
        -len * 0.64,
        halfW * 0.90,
        -len * 0.22,
        halfW * 0.90,
        3.4 * sy,
      );
      ctx.quadraticCurveTo(0, 5.2 * sy, -halfW * 0.90, 3.4 * sy);
      ctx.closePath();
    };

    traceClaw();
    const cg = ctx.createLinearGradient(0, 4 * sy, curveSign * 3.8 * sx, -len);
    cg.addColorStop(0, "rgba(218, 166, 172, 0.72)");
    cg.addColorStop(0.24, "rgba(244, 232, 224, 0.94)");
    cg.addColorStop(0.74, "rgba(255, 251, 246, 0.91)");
    cg.addColorStop(1, "rgba(255, 255, 255, 0.80)");
    ctx.fillStyle = cg;
    ctx.fill();

    // 爪根粉嫩角質心＋角質脊絲狀高光
    ctx.save();
    traceClaw();
    ctx.clip();
    const qg = ctx.createRadialGradient(0, 1.8 * sy, 0.5, 0, -len * 0.14, halfW * 1.12);
    qg.addColorStop(0, "rgba(214, 128, 140, 0.42)");
    qg.addColorStop(1, "rgba(214, 128, 140, 0)");
    ctx.fillStyle = qg;
    ctx.fillRect(-halfW * 1.4, -len * 0.5, halfW * 2.8, len * 0.65);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
    ctx.lineWidth = Math.max(0.85, 1.15 * sx);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.34, 0);
    ctx.quadraticCurveTo(-halfW * 0.22 + curveSign * 0.9 * sx, -len * 0.48, curveSign * 3.5 * sx, -len * 0.86);
    ctx.stroke();
    ctx.restore();

    traceClaw();
    ctx.strokeStyle = "rgba(118, 96, 100, 0.28)";
    ctx.lineWidth = Math.max(0.6, 0.75 * sx);
    ctx.lineJoin = "round";
    ctx.stroke();

    ctx.restore();
  }
}
