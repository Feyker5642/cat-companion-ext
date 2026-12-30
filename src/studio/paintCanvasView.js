// 管什麼：工作室 512×512「奶油繪圖紙圓滾滾萌貓塗色本」2D 四視圖畫布元件（滑順連筆、暖褐插畫線稿、即時筆刷圓環與對稱軸導線）。
// 誰呼叫：studioApp.js。
// 關鍵數值：DISPLAY_SIZE（512）、底層 PAINT_SIZE（256）、奶油紙底色 #FBF8F1、暖褐插畫線稿 #7A7268。

import { PAINT_SIZE, drawTemplateOverlay } from "../core/paintSystem.js";

const DISPLAY_SIZE = 512;
const LIVE_SYNC_INTERVAL_MS = 40;
const PAPER_BG = "#FBF8F1";

export const REGION_LABELS_ZH = {
  outside: "畫紙外圍",
  head: "頭部",
  earL: "左耳",
  earR: "右耳",
  body: "身體",
  tail: "尾巴",
  frontLegs: "前爪",
  backLegs: "後爪",
};

// 在奶油紙上疊繪極輕柔的雙層暖褐插畫定位線（深毛／淺毛上皆能清楚柔和看見眼位、小鼻與微笑 w）
function drawColoringBookFaceGuides(ctx, viewId, displaySize) {
  const k = displaySize / PAINT_SIZE;
  const strokePass = (strokeColor, lineW, fillColor) => {
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = fillColor;
    ctx.lineWidth = lineW;
    ctx.lineCap = "round";

    if (viewId === "front") {
      ctx.setLineDash([4, 3.5]);
      ctx.beginPath();
      ctx.ellipse(104 * k, 90 * k, 9.2 * k, 11.2 * k, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(152 * k, 90 * k, 9.2 * k, 11.2 * k, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(124.6 * k, 100.5 * k);
      ctx.lineTo(131.4 * k, 100.5 * k);
      ctx.quadraticCurveTo(128 * k, 105.0 * k, 124.6 * k, 100.5 * k);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(120.5 * k, 108.5 * k);
      ctx.quadraticCurveTo(124.2 * k, 112.5 * k, 128 * k, 108.5 * k);
      ctx.quadraticCurveTo(131.8 * k, 112.5 * k, 135.5 * k, 108.5 * k);
      ctx.stroke();

      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(87 * k, 56 * k);
      ctx.quadraticCurveTo(85 * k, 37 * k, 99 * k, 50 * k);
      ctx.moveTo(169 * k, 56 * k);
      ctx.quadraticCurveTo(171 * k, 37 * k, 157 * k, 50 * k);
      ctx.stroke();
    } else if (viewId === "left" || viewId === "right") {
      const flip = (x) => (viewId === "left" ? PAINT_SIZE - 1 - x : x);
      ctx.setLineDash([4, 3.5]);
      ctx.beginPath();
      ctx.ellipse(flip(188) * k, 90 * k, 8.2 * k, 10.6 * k, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(flip(209) * k, 100 * k, 2.3 * k, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  strokePass("rgba(255, 252, 245, 0.32)", 2.2, "rgba(255, 252, 245, 0.25)");
  strokePass("rgba(82, 74, 68, 0.42)", 1.25, "rgba(82, 74, 68, 0.34)");
}

export function createPaintCanvasView(canvas, {
  paintDoc,
  getToolState,
  onStrokeLive = null,
  onStrokeCommit = null,
  onColorPicked = null,
  onHoverRegion = null,
  onBeforeDraw = null,
} = {}) {
  canvas.width = DISPLAY_SIZE;
  canvas.height = DISPLAY_SIZE;
  const ctx = canvas.getContext("2d");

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

    // 1. 溫潤奶油繪圖紙底色 #FBF8F1（徹底告別刺眼棋盤格，搭配極輕柔邊緣紙暈）
    ctx.fillStyle = PAPER_BG;
    ctx.fillRect(0, 0, DISPLAY_SIZE, DISPLAY_SIZE);

    const paperGlow = ctx.createRadialGradient(
      DISPLAY_SIZE * 0.5,
      DISPLAY_SIZE * 0.46,
      DISPLAY_SIZE * 0.14,
      DISPLAY_SIZE * 0.5,
      DISPLAY_SIZE * 0.5,
      DISPLAY_SIZE * 0.68,
    );
    paperGlow.addColorStop(0, "rgba(255, 254, 250, 0.7)");
    paperGlow.addColorStop(1, "rgba(236, 228, 212, 0.24)");
    ctx.fillStyle = paperGlow;
    ctx.fillRect(0, 0, DISPLAY_SIZE, DISPLAY_SIZE);

    // 2. 繪製目前 2D 視圖的實際像素層（帶柔和紙面浮影讓奶油白貓也清晰立體）
    const editCanvas = paintDoc.getViewCanvas(activeView, "edit");
    if (editCanvas) {
      ctx.save();
      ctx.shadowColor = "rgba(122, 114, 104, 0.14)";
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(editCanvas, 0, 0, DISPLAY_SIZE, DISPLAY_SIZE);
      ctx.restore();
    }

    // 3. 暖褐插畫塗色本線稿與五官定位虛線
    if (st.showGuides) {
      drawTemplateOverlay(ctx, activeView, DISPLAY_SIZE, {
        showRegions: true,
        strokeColor: "rgba(122, 114, 104, 0.56)",
      });
      drawColoringBookFaceGuides(ctx, activeView, DISPLAY_SIZE);
    }

    // 4. 開啟左右對稱鏡像時顯示溫柔中軸虛線
    if (st.mirror && (activeView === "front" || activeView === "back")) {
      ctx.save();
      ctx.strokeStyle = "rgba(43, 92, 230, 0.36)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(DISPLAY_SIZE * 0.5, 16);
      ctx.lineTo(DISPLAY_SIZE * 0.5, DISPLAY_SIZE - 16);
      ctx.stroke();
      ctx.restore();
    }

    // 5. 滑鼠即時筆刷虛線圓環（黑白雙描邊，深毛白毛上皆清楚可見）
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
          ctx.strokeStyle = "rgba(62, 56, 52, 0.82)";
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        };
        drawRing(hx, hy, 1);
        if (st.mirror) {
          drawRing(DISPLAY_SIZE - hx, hy, 0.42);
        }
      } else {
        ctx.save();
        ctx.strokeStyle = "rgba(62, 56, 52, 0.85)";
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
      label: REGION_LABELS_ZH[sample.region] || "畫紙外圍",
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
    if (onBeforeDraw) onBeforeDraw();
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
