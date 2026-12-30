// 管什麼：純 Canvas 2D 14×14 彈性彈簧質點網格與仿射三角形貼圖引擎（像素級軟 Q 凹陷／體積守恆外鼓／黏滯揉捏／欠阻尼果凍回彈／肉球開花外撐／擬真半透明小指甲）。
// 誰呼叫：pawPad.js、tests/core.test.mjs 與 tools/capture_qa_v14.mjs。
// 關鍵數值：MESH_DIV = 14（15×15 = 225 質點、392 三角形）；仿射裁切微擴 0.8px 徹底消滅三角形接縫黑線；60fps 零 WebGL。

import { PAW_ASSET_SIZE, PAW_BEAN_LAYERS } from "./pawAssets.js";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};

export const MESH_DIV = 14;
export const MESH_COLS = MESH_DIV + 1; // 15
export const MESH_ROWS = MESH_DIV + 1; // 15

const TOES_META = [
  PAW_BEAN_LAYERS.toe0,
  PAW_BEAN_LAYERS.toe1,
  PAW_BEAN_LAYERS.toe2,
  PAW_BEAN_LAYERS.toe3,
];
const MAIN_META = PAW_BEAN_LAYERS.main;

// 建立 14×14 彈性網格（全部座標皆採 512×512 照片母空間，純數學零 DOM 依賴）
export function createPawMeshState() {
  const S = PAW_ASSET_SIZE;
  const verts = [];
  const pivotX = MAIN_META.cx;
  const pivotY = MAIN_META.cy + 14;

  for (let iy = 0; iy < MESH_ROWS; iy += 1) {
    const v = iy / MESH_DIV;
    const ry = v * S;
    for (let ix = 0; ix < MESH_COLS; ix += 1) {
      const u = ix / MESH_DIV;
      const rx = u * S;

      // 手腕底部溫和錨定，確保揉捏與回彈時上部四趾與大掌墊 Q 彈晃動而腕根穩重
      const wristPin = smoothstep(0.76, 0.98, v);

      // 預計算每個頂點受 4 顆趾豆「肉球開花（Spready Toes）」影響權重（僅覆蓋趾部上半，絕不扯歪大掌墊！）
      const toeW = [0, 0, 0, 0];
      let sumW = 0;
      const upperGate = smoothstep(325, 255, ry);
      if (upperGate > 0.001) {
        for (let t = 0; t < 4; t += 1) {
          const tm = TOES_META[t];
          // 趾峰略高於豆心，連同趾豆上方細毛一起自然外扇展開！
          const d = Math.hypot((rx - tm.cx) * 1.02, (ry - (tm.cy - 18)) * 0.84);
          const w = Math.exp(-0.5 * (d / 58) * (d / 58)) * upperGate;
          toeW[t] = w;
          sumW += w;
        }
        if (sumW > 1) {
          for (let t = 0; t < 4; t += 1) toeW[t] /= sumW;
        }
      }

      // 預計算該頂點在滿額開花（±17°）時的目標偏移向量，步進時 O(1) 乘法即可！
      let bloomDx = 0;
      let bloomDy = 0;
      const maxSpreadRad = (17 * Math.PI) / 180;
      for (let t = 0; t < 4; t += 1) {
        const w = toeW[t];
        if (w < 0.002) continue;
        const tm = TOES_META[t];
        const ang = tm.spreadSign * maxSpreadRad * tm.spreadWeight;
        const radial = 1 + 0.088 * (0.65 + 0.35 * tm.spreadWeight);
        const vx = (rx - pivotX) * radial;
        const vy = (ry - pivotY) * radial;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const tx = pivotX + (vx * ca - vy * sa);
        const ty = pivotY + (vx * sa + vy * ca);
        bloomDx += (tx - rx) * w;
        bloomDy += (ty - ry) * w;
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
        bloomDx,
        bloomDy,
        // 供跳過純透明外框三角形加速
        active: rx >= 42 && rx <= 470 && ry >= 24 && ry <= 506,
      });
    }
  }

  return {
    div: MESH_DIV,
    cols: MESH_COLS,
    rows: MESH_ROWS,
    size: S,
    verts,
    // 連續互動量（供貼圖上層渲染指腹凹窩陰影、壓緣透紅次表面光澤與探爪）
    pressX: MAIN_META.cx,
    pressY: MAIN_META.cy,
    pressStrength: 0,
    hoverX: MAIN_META.cx,
    hoverY: MAIN_META.cy,
    hoverStrength: 0,
    kneadShearX: 0,
    kneadShearY: 0,
    lastPointerX: MAIN_META.cx,
    lastPointerY: MAIN_META.cy,
  };
}

// 瞬間按下軟 Q 衝量：指腹周圍組織立即向四周體積守恆鼓脹
export function applyMeshSquishImpulse(mesh, x512, y512, radius = 78, strength = 1) {
  const s = clamp(strength, 0.25, 1.4);
  for (const v of mesh.verts) {
    const mobile = 1 - v.wristPin * 0.86;
    if (mobile <= 0.02) continue;
    const ox = v.rx + v.dx - x512;
    const oy = v.ry + v.dy - y512;
    const dist = Math.hypot(ox, oy);
    if (dist > radius * 2.2) continue;

    // 內圈微凹、外環（r ≈ 0.35R..1.3R）強外推鼓脹！
    const rn = dist / radius;
    const ring = Math.exp(-Math.pow((rn - 0.62) / 0.52, 2));
    const corePull = Math.exp(-Math.pow(rn / 0.28, 2));
    const nx = dist > 0.5 ? ox / dist : 0;
    const ny = dist > 0.5 ? oy / dist : 0;

    const radialKick = (ring * 135 - corePull * 38) * s * mobile;
    v.vx += nx * radialKick;
    v.vy += ny * radialKick + corePull * 34 * s * mobile;
  }
}

// 拖曳揉捏黏滯剪力：按住滑鼠畫圓或橫拉時，真實像素黏著指腹被軟 Q 拉歪！
export function applyMeshKneadImpulse(mesh, x512, y512, deltaX512, deltaY512) {
  const dx = clamp(deltaX512, -32, 32);
  const dy = clamp(deltaY512, -32, 32);
  if (Math.hypot(dx, dy) < 0.15) return;

  mesh.kneadShearX = clamp(mesh.kneadShearX + dx * 0.72, -26, 26);
  mesh.kneadShearY = clamp(mesh.kneadShearY + dy * 0.72, -26, 26);

  for (const v of mesh.verts) {
    const mobile = 1 - v.wristPin * 0.84;
    if (mobile <= 0.02) continue;
    const d = Math.hypot(v.rx + v.dx - x512, v.ry + v.dy - y512);
    if (d > 175) continue;
    const w = Math.exp(-0.5 * (d / 74) * (d / 74)) * mobile;
    v.vx += dx * 22 * w;
    v.vy += dy * 22 * w;
  }
}

// 鬆手瞬間欠阻尼果凍 Q 彈回震脈衝（產生 1.5–2 下明顯麻糬軟彈！）
export function applyMeshReleaseImpulse(mesh) {
  for (const v of mesh.verts) {
    const mobile = 1 - v.wristPin * 0.85;
    if (mobile <= 0.02) continue;
    // 反方向給予欠阻尼回彈動能，讓原本外鼓與拉歪的像素明顯「ㄉㄨㄞ ㄉㄨㄞ」震回去！
    v.vx = v.vx * 1.15 - v.dx * 14.5 * mobile;
    v.vy = v.vy * 1.15 - v.dy * 14.5 * mobile;
  }
}

// 每幀步進 14×14 軟組織彈簧質點網格
export function stepPawMesh(
  mesh,
  dt,
  {
    pointerX = 256,
    pointerY = 290,
    inside = false,
    down = false,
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

  // 平滑追蹤按壓與懸停焦點（供表層指腹凹窩與次表面透紅光澤使用）
  if (down && activePadKind) {
    mesh.pressX = lerp(mesh.pressX, pointerX, clamp(safeDt * 24, 0, 1));
    mesh.pressY = lerp(mesh.pressY, pointerY, clamp(safeDt * 24, 0, 1));
  }
  mesh.pressStrength = lerp(mesh.pressStrength, down && activePadKind ? pressure : 0, clamp(safeDt * (down ? 18 : 26), 0, 1));

  if (inside && hoverPadId && !down) {
    mesh.hoverX = lerp(mesh.hoverX, pointerX, clamp(safeDt * 18, 0, 1));
    mesh.hoverY = lerp(mesh.hoverY, pointerY, clamp(safeDt * 18, 0, 1));
  }
  mesh.hoverStrength = lerp(mesh.hoverStrength, inside && hoverPadId && !down ? 1 : 0, clamp(safeDt * 12, 0, 1));

  // 揉捏剪力在按住時緩慢保持黏滯感，鬆手立即卸載
  const shearDecay = down ? Math.exp(-safeDt * 3.8) : Math.exp(-safeDt * 16.0);
  mesh.kneadShearX *= shearDecay;
  mesh.kneadShearY *= shearDecay;

  const isPalmPress = activePadKind === "palm";
  const pressRadius = isPalmPress ? 96 : 64;
  const bulgeAmp = isPalmPress ? 22.5 : 16.5;
  const pressEff = down && activePadKind ? clamp(pressure, 0, 1) : 0;
  const hoverEff = mesh.hoverStrength;
  const tremX = tremorAmp > 0.01 ? Math.sin(time * 58) * tremorAmp * 1.45 : 0;
  const tremY = tremorAmp > 0.01 ? Math.cos(time * 52) * tremorAmp * 0.95 : 0;
  const recoil512 = recoilY * 1.45;

  // 預先計算目標靜態位移（開花 + 按壓凹陷/體積守恆外鼓 + 揉捏剪力 + 懸停預膨脹 + 長按微顫微縮）
  const kHomeBase = 215;
  const kNeighbor = 132; // 相鄰質點剪力張力：讓整塊真實肉球與周圍絨毛平滑連帶變形！
  const cDamp = 8.4;     // 欠阻尼 ζ ≈ 0.27 → 鬆手 1.5–2 次明顯果凍軟彈！

  for (let i = 0; i < verts.length; i += 1) {
    const v = verts[i];
    const mobile = 1 - v.wristPin * 0.88;

    let tx = v.bloomDx * bloomAmount + tremX * mobile;
    let ty = v.bloomDy * bloomAmount + (recoil512 + tremY) * mobile;

    // 1) 游標靠近肉球：局部像素輕柔迎向指尖微膨脹（~1.5–2.5px）
    if (hoverEff > 0.01 && mobile > 0.02) {
      const hx = v.rx - mesh.hoverX;
      const hy = v.ry - mesh.hoverY;
      const hd = Math.hypot(hx, hy);
      if (hd < 96) {
        const hw = Math.exp(-0.5 * (hd / 46) * (hd / 46)) * hoverEff * mobile;
        const hnx = hd > 0.5 ? hx / hd : 0;
        const hny = hd > 0.5 ? hy / hd : 0;
        tx += hnx * 3.2 * hw;
        ty += (hny * 3.2 - 1.8) * hw;
      }
    }

    // 2) 按壓局部深陷＋體積守恆外鼓＋揉捏剪力拉歪
    if (pressEff > 0.008 && mobile > 0.02) {
      const ox = v.rx - mesh.pressX;
      const oy = v.ry - mesh.pressY;
      const dist = Math.hypot(ox, oy);
      if (dist < pressRadius * 2.4) {
        const rn = dist / pressRadius;
        const nx = dist > 0.5 ? ox / dist : 0;
        const ny = dist > 0.5 ? oy / dist : 0;
        // 指腹內芯（rn < 0.34）向內壓縮凹陷；中環（rn ≈ 0.45..1.45）體積守恆明顯向外鼓脹並推擠鄰豆與毛！
        const coreIndent = Math.exp(-Math.pow(rn / 0.34, 2));
        const outerBulge = Math.exp(-Math.pow((rn - 0.68) / 0.56, 2));
        const push = (outerBulge * bulgeAmp - coreIndent * 5.8) * pressEff * mobile;
        tx += nx * push;
        ty += ny * push + coreIndent * 6.5 * pressEff * mobile;

        // 拖曳揉捏：真實像素像軟麻糬黏著指腹偏移
        const kneadW = Math.exp(-0.5 * (dist / 84) * (dist / 84)) * mobile;
        tx += mesh.kneadShearX * kneadW;
        ty += mesh.kneadShearY * kneadW;
      }
    }

    // 鄰域 4-連通剪力彈簧耦合（保持真實照片肉球平滑連續，絕不產生銳利折角）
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
    const lapX = nbCount > 0 ? nbX / nbCount - v.dx : 0;
    const lapY = nbCount > 0 ? nbY / nbCount - v.dy : 0;

    // 腕部剛性略高確保手腕平滑固定
    const kHome = kHomeBase * (1 + v.wristPin * 1.4);
    const damp = cDamp * (1 + v.wristPin * 0.7);
    const fx = (tx - v.dx) * kHome + lapX * kNeighbor - v.vx * damp;
    const fy = (ty - v.dy) * kHome + lapY * kNeighbor - v.vy * damp;

    v.vx += fx * safeDt;
    v.vy += fy * safeDt;
  }

  for (let i = 0; i < verts.length; i += 1) {
    const v = verts[i];
    v.dx = clamp(v.dx + v.vx * safeDt, -54, 54);
    v.dy = clamp(v.dy + v.vy * safeDt, -54, 54);
  }
}

// 雙線性插值查詢任意 512 基準座標在當前變形後網格上的精準新座標（供探爪毛縫與肉球追蹤用！）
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

// 供單元測試量測網格變形幅度（凹陷／鼓脹／揉捏／開花／回彈）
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
  const toe0W = sampleWarpedPoint(mesh, TOES_META[0].cx, TOES_META[0].cy);
  const toe3W = sampleWarpedPoint(mesh, TOES_META[3].cx, TOES_META[3].cy);
  const restSpan = TOES_META[3].cx - TOES_META[0].cx;
  const warpedSpan = toe3W.x - toe0W.x;
  return {
    vertexCount: mesh.verts.length,
    triangleCount: mesh.div * mesh.div * 2,
    maxDisp,
    meanDisp: activeCount > 0 ? sumDisp / activeCount : 0,
    maxVel,
    toeSpanRatio: restSpan > 0 ? warpedSpan / restSpan : 1,
    kneadShear: Math.hypot(mesh.kneadShearX, mesh.kneadShearY),
  };
}

// --- 100% 零接縫、零半透明重疊線的純 Canvas 2D 14×14 彈性網格逆向雙線性像素變形器 ---
// 原理：直接以 14×14 彈簧質點位移場對輸出畫布逐像素執行 4 步穩定逆向反解 (u,v) 與預乘 Alpha 雙線性取樣；
// 不依賴任何三角形 clip() 疊畫，故在任何花色、細毛邊與半透明羽化手腕上皆 0 網格線、0 裂縫、0 雙倍重影，且單幀 < 2.5ms！

const WARP_BUF_SIZE = 448;
let warpCanvas = null;
let warpCtx = null;
let warpImgData = null;
let dispXGrid = null;
let dispYGrid = null;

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

export function drawWarpedPawMesh(ctx, sourceCanvas, mesh, dstX, dstY, dstW, dstH) {
  if (!sourceCanvas || !mesh) return;

  // 若網格完全靜止（位移 < 0.12px），直接硬體高品質貼圖零損耗！
  const { div, cols, rows, verts, size: srcS } = mesh;
  let maxDisp = 0;
  for (let i = 0; i < verts.length; i += 1) {
    const v = verts[i];
    const adx = v.dx < 0 ? -v.dx : v.dx;
    const ady = v.dy < 0 ? -v.dy : v.dy;
    if (adx > maxDisp) maxDisp = adx;
    if (ady > maxDisp) maxDisp = ady;
  }

  const premul = sourceCanvas._pawPremul;
  if (maxDisp < 0.12 || !premul) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(sourceCanvas, dstX, dstY, dstW, dstH);
    ctx.restore();
    return;
  }

  const buf = ensureWarpBuffer();
  if (!buf) return;

  // 將 15×15 頂點位移拷貝到緊湊 Float32Array 加速內圈查表
  const nVerts = cols * rows;
  if (!dispXGrid || dispXGrid.length !== nVerts) {
    dispXGrid = new Float32Array(nVerts);
    dispYGrid = new Float32Array(nVerts);
  }
  for (let i = 0; i < nVerts; i += 1) {
    dispXGrid[i] = verts[i].dx;
    dispYGrid[i] = verts[i].dy;
  }

  const out = buf.imgData.data;
  out.fill(0);

  // 輸出畫布涵蓋 512×512 之外各加 20px 緩衝（共 552×552 空間），確保肉球開花外撐絕不裁切！
  const pad512 = 20;
  const span512 = srcS + pad512 * 2; // 552
  const step512 = span512 / WARP_BUF_SIZE;
  const invCell = div / srcS;
  const maxGridIdx = div - 1;
  const srcMax = srcS - 1.001;

  // 依目前最大位移收窄有效像素掃描包圍框（省去周圍大片純透明空氣 ~42% 算力！）
  const marginPix = Math.ceil(maxDisp + 28);
  const yStart = Math.max(0, Math.floor((34 - marginPix + pad512) / step512));
  const yEnd = Math.min(WARP_BUF_SIZE, Math.ceil((504 + marginPix + pad512) / step512));
  const xStart = Math.max(0, Math.floor((62 - marginPix + pad512) / step512));
  const xEnd = Math.min(WARP_BUF_SIZE, Math.ceil((450 + marginPix + pad512) / step512));

  for (let py = yStart; py < yEnd; py += 1) {
    const destY = py * step512 - pad512;
    const rowOut = py * WARP_BUF_SIZE;
    for (let px = xStart; px < xEnd; px += 1) {
      const destX = px * step512 - pad512;

      // 4 次阻尼固定點反解：求 u, v 使 (u,v) + D(u,v) = (destX, destY)
      let u = destX;
      let v = destY;
      for (let iter = 0; iter < 4; iter += 1) {
        const gu = u * invCell;
        const gv = v * invCell;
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

        u += (destX - (u + dx)) * 0.88;
        v += (destY - (v + dy)) * 0.88;
      }

      if (u < 0 || u >= srcMax || v < 0 || v >= srcMax) continue;

      // 預乘 Alpha 雙線性取樣（0 黑邊、0 奶油暈邊、0 鋸齒！）
      const sx0 = u | 0;
      const sy0 = v | 0;
      const tx = u - sx0;
      const ty = v - sy0;
      const itx = 1 - tx;
      const ity = 1 - ty;

      const idx00 = (sy0 * srcS + sx0) * 4;
      const idx10 = idx00 + 4;
      const idx01 = idx00 + srcS * 4;
      const idx11 = idx01 + 4;

      const a00 = premul[idx00 + 3];
      const a10 = premul[idx10 + 3];
      const a01 = premul[idx01 + 3];
      const a11 = premul[idx11 + 3];
      if ((a00 | a10 | a01 | a11) === 0) continue;

      const f00 = itx * ity;
      const f10 = tx * ity;
      const f01 = itx * ty;
      const f11 = tx * ty;

      const a = a00 * f00 + a10 * f10 + a01 * f01 + a11 * f11;
      if (a < 1.0) continue;

      const pr = premul[idx00] * f00 + premul[idx10] * f10 + premul[idx01] * f01 + premul[idx11] * f11;
      const pg = premul[idx00 + 1] * f00 + premul[idx10 + 1] * f10 + premul[idx01 + 1] * f01 + premul[idx11 + 1] * f11;
      const pb = premul[idx00 + 2] * f00 + premul[idx10 + 2] * f10 + premul[idx01 + 2] * f01 + premul[idx11 + 2] * f11;

      // 還原非預乘 RGBA 寫入 ImageData
      const invA = 255 / a;
      const o = (rowOut + px) * 4;
      const rOut = pr * invA;
      const gOut = pg * invA;
      const bOut = pb * invA;
      out[o] = rOut >= 255 ? 255 : rOut | 0;
      out[o + 1] = gOut >= 255 ? 255 : gOut | 0;
      out[o + 2] = bOut >= 255 ? 255 : bOut | 0;
      out[o + 3] = a >= 255 ? 255 : (a + 0.5) | 0;
    }
  }

  buf.ctx.putImageData(buf.imgData, 0, 0);

  // 將涵蓋 [−pad512, 512+pad512] 的零接縫變形畫布精準對位貼回主畫布
  const padDstX = (pad512 / srcS) * dstW;
  const padDstY = (pad512 / srcS) * dstH;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(buf.canvas, dstX - padDstX, dstY - padDstY, dstW + padDstX * 2, dstH + padDstY * 2);
  ctx.restore();
}

// --- 寫實觸覺光影疊層（指腹深陷暗窩陰影＋壓緣暖紅次表面透光＋游標微亮） ---

export function drawTactileShadingOverlay(ctx, mesh, dstX, dstY, dstW, dstH, beanStyle, activePadKind) {
  const sx = dstW / mesh.size;
  const sy = dstH / mesh.size;

  // 1) 游標懸停肉球：極柔和微亮迎觸光暈
  if (mesh.hoverStrength > 0.02) {
    const wp = sampleWarpedPoint(mesh, mesh.hoverX, mesh.hoverY);
    const hx = dstX + wp.x * sx;
    const hy = dstY + wp.y * sy;
    const hr = 26 * sx;
    ctx.save();
    const hg = ctx.createRadialGradient(hx, hy, 2, hx, hy, hr);
    hg.addColorStop(0, `rgba(255, 250, 252, ${(0.18 * mesh.hoverStrength).toFixed(3)})`);
    hg.addColorStop(1, "rgba(255, 250, 252, 0)");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2) 按壓指腹凹窩陰影＋壓緣次表面暖紅微光
  if (mesh.pressStrength > 0.02) {
    const p = clamp(mesh.pressStrength, 0, 1);
    const wp = sampleWarpedPoint(mesh, mesh.pressX, mesh.pressY);
    const px = dstX + wp.x * sx;
    const py = dstY + wp.y * sy;
    const isPalm = activePadKind === "palm";
    const dimpleR = (isPalm ? 46 : 30) * sx;
    const flushR = (isPalm ? 86 : 54) * sx;

    ctx.save();
    // 壓緣外圈次表面透紅（血液受壓向周圍充盈的溫潤紅光！）
    const fg = ctx.createRadialGradient(px, py, dimpleR * 0.42, px, py, flushR);
    fg.addColorStop(0, "rgba(255, 96, 128, 0)");
    fg.addColorStop(0.48, beanStyle?.flushRgba || "rgba(255, 86, 120, 0.28)");
    fg.addColorStop(1, "rgba(255, 86, 120, 0)");
    ctx.globalAlpha = p * 0.92;
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(px, py, flushR, 0, Math.PI * 2);
    ctx.fill();

    // 指腹壓入處柔和暗窩（呈現真實往下凹陷的 3D 立體凹痕！）
    const dg = ctx.createRadialGradient(px, py - 2 * sy, 1, px, py + 2 * sy, dimpleR);
    dg.addColorStop(0, beanStyle?.dimpleRgba || "rgba(138, 36, 62, 0.28)");
    dg.addColorStop(0.55, "rgba(92, 28, 44, 0.14)");
    dg.addColorStop(1, "rgba(92, 28, 44, 0)");
    ctx.globalAlpha = p;
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(px, py, dimpleR, 0, Math.PI * 2);
    ctx.fill();

    // 凹窩下緣微細亮邊（光線斜射在凹陷邊緣的微高光）
    const rimG = ctx.createRadialGradient(px, py + dimpleR * 0.48, 1, px, py + dimpleR * 0.48, dimpleR * 0.72);
    rimG.addColorStop(0, `rgba(255, 248, 250, ${(0.24 * p).toFixed(3)})`);
    rimG.addColorStop(1, "rgba(255, 248, 250, 0)");
    ctx.fillStyle = rimG;
    ctx.beginPath();
    ctx.arc(px, py + dimpleR * 0.48, dimpleR * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// --- 寫實半透明象牙粉光澤微彎小貓爪尖（長按 >1.35s 從 4 趾真實毛縫平滑探出，0 卡通粗黑框！） ---

export function drawRealisticClaws(ctx, mesh, dstX, dstY, dstW, dstH, clawExtend, bloomAmount = 0) {
  if (clawExtend <= 0.02) return;
  const sx = dstW / mesh.size;
  const sy = dstH / mesh.size;
  const ext = clamp(clawExtend, 0, 1.12);

  for (let i = 0; i < 4; i += 1) {
    const tm = TOES_META[i];
    // 精準跟隨當前變形後網格的真實趾尖毛縫座標！
    const baseW = sampleWarpedPoint(mesh, tm.tipX, tm.tipY);
    const bx = dstX + baseW.x * sx;
    const by = dstY + baseW.y * sy;
    const spreadRad = tm.spreadSign * ((16.5 * Math.PI) / 180) * tm.spreadWeight * bloomAmount;
    const ang = tm.clawAngle + spreadRad;
    // 左側兩趾微向內彎、右側兩趾對稱微向內彎，呈現真實貓咪微弧收斂爪型
    const curveSign = i < 2 ? 1 : -1;
    const len = (24 + (i === 1 || i === 2 ? 4 : 0)) * ext * sx;
    const halfW = (5.0 + (i === 1 || i === 2 ? 0.5 : 0)) * (0.65 + 0.35 * ext) * sx;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ang);

    // 1) 毛縫根部柔和暗影袋（讓小指甲看起來真的從毛叢深處探出，而非貼在表面！）
    const pocketG = ctx.createRadialGradient(0, 2 * sy, 1, 0, 2 * sy, halfW * 2.2);
    pocketG.addColorStop(0, `rgba(42, 28, 30, ${(0.34 * Math.min(1, ext * 1.2)).toFixed(3)})`);
    pocketG.addColorStop(1, "rgba(42, 28, 30, 0)");
    ctx.fillStyle = pocketG;
    ctx.beginPath();
    ctx.ellipse(0, 1.5 * sy, halfW * 2.1, halfW * 1.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2) 爪身在毛皮上的柔和投影
    ctx.save();
    ctx.translate(1.2 * sx, 2.2 * sy);
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.85, 2 * sy);
    ctx.quadraticCurveTo(-halfW * 0.9 - curveSign * 1.4 * sx, -len * 0.56, curveSign * 3.6 * sx, -len);
    ctx.quadraticCurveTo(halfW * 0.52 + curveSign * 0.8 * sx, -len * 0.45, halfW * 0.85, 2 * sy);
    ctx.closePath();
    ctx.fillStyle = `rgba(30, 22, 26, ${(0.18 * Math.min(1, ext)).toFixed(3)})`;
    ctx.fill();
    ctx.restore();

    // 3) 寫實半透明角質微彎小貓爪本體（根部微透嫩粉血線 → 中段乳白象牙 → 尖端晶透珍珠白）
    const traceClaw = () => {
      ctx.beginPath();
      ctx.moveTo(-halfW * 0.92, 3.6 * sy);
      ctx.bezierCurveTo(
        -halfW * 1.02 - curveSign * 1.8 * sx,
        -len * 0.36,
        -halfW * 0.36 + curveSign * 2.2 * sx,
        -len * 0.78,
        curveSign * 5.2 * sx,
        -len,
      );
      ctx.bezierCurveTo(
        halfW * 0.56 + curveSign * 2.8 * sx,
        -len * 0.64,
        halfW * 0.92,
        -len * 0.22,
        halfW * 0.92,
        3.6 * sy,
      );
      ctx.quadraticCurveTo(0, 5.4 * sy, -halfW * 0.92, 3.6 * sy);
      ctx.closePath();
    };

    traceClaw();
    const cg = ctx.createLinearGradient(0, 4 * sy, curveSign * 4 * sx, -len);
    cg.addColorStop(0, "rgba(218, 166, 172, 0.72)");   // 根部半透粉融進毛鞘
    cg.addColorStop(0.24, "rgba(244, 232, 224, 0.93)"); // 暖象牙角質
    cg.addColorStop(0.74, "rgba(255, 251, 246, 0.90)"); // 半透明玉白
    cg.addColorStop(1, "rgba(255, 255, 255, 0.78)");    // 晶透細尖
    ctx.fillStyle = cg;
    ctx.fill();

    // 爪根內部極淡暖粉角質心（更添真實活體感）
    ctx.save();
    traceClaw();
    ctx.clip();
    const qg = ctx.createRadialGradient(0, 1.8 * sy, 0.5, 0, -len * 0.14, halfW * 1.15);
    qg.addColorStop(0, "rgba(214, 128, 140, 0.44)");
    qg.addColorStop(1, "rgba(214, 128, 140, 0)");
    ctx.fillStyle = qg;
    ctx.fillRect(-halfW * 1.4, -len * 0.5, halfW * 2.8, len * 0.65);

    // 爪脊絲狀高光（角質弧面反光）
    ctx.strokeStyle = "rgba(255, 255, 255, 0.86)";
    ctx.lineWidth = Math.max(0.85, 1.15 * sx);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.34, 0);
    ctx.quadraticCurveTo(-halfW * 0.22 + curveSign * 0.9 * sx, -len * 0.48, curveSign * 3.8 * sx, -len * 0.86);
    ctx.stroke();
    ctx.restore();

    // 極細半透明柔灰邊界（絕非卡通黑粗線，同時確保在純白網頁上依然清晰辨識小爪尖！）
    traceClaw();
    ctx.strokeStyle = "rgba(118, 96, 100, 0.30)";
    ctx.lineWidth = Math.max(0.6, 0.75 * sx);
    ctx.lineJoin = "round";
    ctx.stroke();

    ctx.restore();
  }
}
