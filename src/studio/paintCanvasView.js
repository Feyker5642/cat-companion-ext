// 管什麼：工作室中欄 512×512 2D 四視圖繪圖畫布元件（滑順連筆、即時筆刷圓環、對稱軸導線、部位懸停提示與節流同步）。
// 誰呼叫：studioApp.js。
// 關鍵數值：DISPLAY_SIZE（512）、底層 PAINT_SIZE（256）、LIVE_SYNC_INTERVAL_MS（40ms 節流同步右側 360° 貓）。

import { PAINT_SIZE, drawTemplateOverlay } from "../core/paintSystem.js";

const DISPLAY_SIZE = 512;
const LIVE_SYNC_INTERVAL_MS = 40;

export const REGION_LABELS_ZH = {
  outside: "輪廓外",
  head: "頭部",
  earL: "左耳",
  earR: "右耳",
  body: "身體",
  tail: "尾巴",
  frontLegs: "前腳",
  backLegs: "後腳",
};

function createCheckerPattern(ctx) {
  const tile = document.createElement("canvas");
  tile.width = 24;
  tile.height = 24;
  const tctx = tile.getContext("2d");
  if (!tctx) return null;
  tctx.fillStyle = "#F4EFE6";
  tctx.fillRect(0, 0, 24, 24);
  tctx.fillStyle = "#EAE2D6";
  tctx.fillRect(0, 0, 12, 12);
  tctx.fillRect(12, 12, 12, 12);
  return ctx.createPattern(tile, "repeat");
}

// 正面視圖疊加極淡眼鼻定位輔助記號，讓使用者畫臉頰、眼罩與賓士倒 V 口罩有精準參照
function drawFaceLandmarks(ctx, viewId, displaySize) {
  if (viewId !== "front") return;
  const k = displaySize / PAINT_SIZE;
  ctx.save();
  ctx.strokeStyle = "rgba(31, 29, 36, 0.22)";
  ctx.fillStyle = "rgba(31, 29, 36, 0.18)";
  ctx.lineWidth = 1.1;
  ctx.setLineDash([3, 3]);
  // 雙眼定位參考橢圓
  ctx.beginPath();
  ctx.ellipse(106 * k, 92 * k, 9.5 * k, 11.5 * k, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(150 * k, 92 * k, 9.5 * k, 11.5 * k, 0, 0, Math.PI * 2);
  ctx.stroke();
  // 鼻尖中心參考點
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(128 * k, 102 * k, 2.2 * k, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function createPaintCanvasView(canvas, {
  paintDoc,
  getToolState,
  onStrokeLive = null,
  onStrokeCommit = null,
  onColorPicked = null,
  onHoverRegion = null,
} = {}) {
  canvas.width = DISPLAY_SIZE;
  canvas.height = DISPLAY_SIZE;
  const ctx = canvas.getContext("2d");
  const checker = ctx ? createCheckerPattern(ctx) : null;

  let activeView = "front";
  let drawing = false;
  let lastDocPt = null;
  let hoverPt = null;
  let lastLiveSyncAt = 0;

  const toDocCoords = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    const nx = (clientX - rect.left) / (rect.width || 1);
    const ny = (clientY - rect.top) / (rect.height || 1);
    return {
      x: Math.max(0, Math.min(PAINT_SIZE - 1, nx * PAINT_SIZE)),
      y: Math.max(0, Math.min(PAINT_SIZE - 1, ny * PAINT_SIZE)),
    };
  };

  const render = () => {
    if (!ctx) return;
    const st = getToolState();
    ctx.clearRect(0, 0, DISPLAY_SIZE, DISPLAY_SIZE);

    // 1. 溫潤紙感棋盤格底（不刺眼，純白毛色也一清二楚）
    if (checker) {
      ctx.fillStyle = checker;
      ctx.fillRect(0, 0, DISPLAY_SIZE, DISPLAY_SIZE);
    }

    // 2. 繪製目前 2D 視圖的實際像素層
    const editCanvas = paintDoc.getViewCanvas(activeView, "edit");
    if (editCanvas) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(editCanvas, 0, 0, DISPLAY_SIZE, DISPLAY_SIZE);
      ctx.restore();
    }

    // 3. 貓咪線稿與部位分隔導引線
    if (st.showGuides) {
      drawTemplateOverlay(ctx, activeView, DISPLAY_SIZE, {
        showRegions: true,
        strokeColor: "rgba(31, 29, 36, 0.42)",
      });
      drawFaceLandmarks(ctx, activeView, DISPLAY_SIZE);
    }

    // 4. 開啟左右鏡像對稱時，顯示中軸細線
    if (st.mirror) {
      ctx.save();
      ctx.strokeStyle = "rgba(43, 92, 230, 0.48)";
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(DISPLAY_SIZE * 0.5, 14);
      ctx.lineTo(DISPLAY_SIZE * 0.5, DISPLAY_SIZE - 14);
      ctx.stroke();
      ctx.restore();
    }

    // 5. 滑鼠即時筆刷虛線圓環（黑白雙層描邊，黑貓白貓上皆清楚可見）
    if (hoverPt) {
      const scale = DISPLAY_SIZE / PAINT_SIZE;
      const hx = hoverPt.x * scale;
      const hy = hoverPt.y * scale;
      if (st.tool === "brush") {
        const radius = Math.max(3, st.size * 0.5 * scale);
        const drawRing = (cx, cy, alpha = 1) => {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = "rgba(31, 29, 36, 0.85)";
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        };
        drawRing(hx, hy, 1);
        if (st.mirror) {
          drawRing(DISPLAY_SIZE - hx, hy, 0.45);
        }
      } else {
        // 吸管／油漆桶精準十字準星
        ctx.save();
        ctx.strokeStyle = "rgba(31, 29, 36, 0.85)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(hx - 8, hy);
        ctx.lineTo(hx + 8, hy);
        ctx.moveTo(hx, hy - 8);
        ctx.lineTo(hx, hy + 8);
        ctx.stroke();
        ctx.restore();
      }
    }
  };

  const emitHoverRegion = (pt) => {
    if (!onHoverRegion) return;
    if (!pt) {
      onHoverRegion(null);
      return;
    }
    const sample = paintDoc.pickColor(activeView, pt.x, pt.y);
    onHoverRegion({
      region: sample.region,
      label: REGION_LABELS_ZH[sample.region] || "輪廓外",
      inside: sample.inside,
      hex: sample.hex,
    });
  };

  const syncLiveThrottled = () => {
    const now = performance.now();
    if (now - lastLiveSyncAt < LIVE_SYNC_INTERVAL_MS) return;
    lastLiveSyncAt = now;
    paintDoc.syncLivePreview(activeView);
    if (onStrokeLive) onStrokeLive(activeView);
  };

  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const pt = toDocCoords(e.clientX, e.clientY);
    hoverPt = pt;
    const st = getToolState();

    if (st.tool === "eyedropper") {
      const sample = paintDoc.pickColor(activeView, pt.x, pt.y);
      if (sample.inside && onColorPicked) {
        onColorPicked(sample.hex);
      }
      render();
      return;
    }

    if (st.tool === "bucket") {
      const filled = paintDoc.bucketFill(activeView, pt.x, pt.y, st.color, {
        mode: st.bucketMode,
        opacity: st.opacity,
        mirror: st.mirror,
        tolerance: 28,
      });
      if (filled) {
        render();
        if (onStrokeCommit) onStrokeCommit(activeView, st.color);
      }
      return;
    }

    // 開始連續筆觸
    drawing = true;
    lastDocPt = pt;
    canvas.setPointerCapture(e.pointerId);
    paintDoc.beginStroke(activeView);
    paintDoc.paintStroke(activeView, [pt], {
      brush: st.brush,
      stampId: st.stampId,
      color: st.color,
      size: st.size,
      opacity: st.opacity,
      mirror: st.mirror,
      lockSilhouette: st.lockSilhouette,
    });
    paintDoc.syncLivePreview(activeView);
    lastLiveSyncAt = performance.now();
    render();
    if (onStrokeLive) onStrokeLive(activeView);
  });

  canvas.addEventListener("pointermove", (e) => {
    const pt = toDocCoords(e.clientX, e.clientY);
    hoverPt = pt;
    emitHoverRegion(pt);

    if (!drawing) {
      render();
      return;
    }

    const st = getToolState();
    // 印章筆每點蓋一次，避免拖曳糊成一長條
    if (st.brush === "stamp") {
      const dist = lastDocPt ? Math.hypot(pt.x - lastDocPt.x, pt.y - lastDocPt.y) : 999;
      if (dist < Math.max(10, st.size * 0.85)) {
        render();
        return;
      }
      paintDoc.paintStroke(activeView, [pt], {
        brush: "stamp",
        stampId: st.stampId,
        color: st.color,
        size: st.size,
        opacity: st.opacity,
        mirror: st.mirror,
        lockSilhouette: st.lockSilhouette,
      });
      lastDocPt = pt;
    } else {
      const prev = lastDocPt || pt;
      paintDoc.paintStroke(activeView, [prev, pt], {
        brush: st.brush,
        color: st.color,
        size: st.size,
        opacity: st.opacity,
        mirror: st.mirror,
        lockSilhouette: st.lockSilhouette,
      });
      lastDocPt = pt;
    }

    render();
    syncLiveThrottled();
  });

  const finishStroke = (e) => {
    if (!drawing) return;
    drawing = false;
    lastDocPt = null;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // 忽略
    }
    paintDoc.commitStroke(activeView);
    render();
    const st = getToolState();
    if (onStrokeCommit) onStrokeCommit(activeView, st.brush === "eraser" ? null : st.color);
  };

  canvas.addEventListener("pointerup", finishStroke);
  canvas.addEventListener("pointercancel", finishStroke);
  canvas.addEventListener("pointerleave", () => {
    if (!drawing) {
      hoverPt = null;
      emitHoverRegion(null);
      render();
    }
  });

  return {
    setView(viewId) {
      activeView = viewId;
      render();
    },
    getView() {
      return activeView;
    },
    render,
  };
}
