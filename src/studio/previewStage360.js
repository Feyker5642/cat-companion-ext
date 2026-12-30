// 管什麼：工作室右側大 360° 互動活貓轉盤舞台（滑鼠拖曳旋轉 0°–360°、角落慢轉鈕、5 動作試演、花色／槽位縮圖與 512×512 貼紙 PNG 匯出）。
// 誰呼叫：studioApp.js。
// 關鍵數值：VIEW_YAWS（四視圖預設正對角度）、自適應舞台縮放倍率（隨舞台高度自動放大聚焦毛絨與眼型細節）。

import { CLIP_MAP, getClipCadence } from "../core/clips.js";
import { createCatState, projectPose, resizeStage, stepCat, triggerAction } from "../core/rig.js";
import {
  applyBoxInteriorClip,
  drawBoxBack,
  drawBoxFront,
  drawButterfly,
  drawCatBubbleAndParticles,
  drawCosmicCat,
  isCatInsideBoxLayer,
} from "../core/renderer.js";

const TAU = Math.PI * 2;

export const VIEW_YAWS = {
  front: Math.PI * 0.5,
  right: 0,
  left: Math.PI,
  back: -Math.PI * 0.5,
};

export const PREVIEW_DIRS = [
  { id: "front", label: "正", yaw: Math.PI * 0.5 },
  { id: "frontRight", label: "右前", yaw: Math.PI * 0.25 },
  { id: "right", label: "右", yaw: 0 },
  { id: "backRight", label: "右背", yaw: -Math.PI * 0.25 },
  { id: "back", label: "背", yaw: -Math.PI * 0.5 },
  { id: "backLeft", label: "左背", yaw: -Math.PI * 0.75 },
  { id: "left", label: "左", yaw: Math.PI },
  { id: "frontLeft", label: "左前", yaw: Math.PI * 0.75 },
];

function normalizeAngle(rad) {
  let a = rad % TAU;
  if (a > Math.PI) a -= TAU;
  if (a < -Math.PI) a += TAU;
  return a;
}

function lerpAngle(a, b, t) {
  const diff = ((b - a + Math.PI * 3) % TAU) - Math.PI;
  return a + diff * t;
}

export function formatYawLabel(yawRad) {
  const deg = Math.round((((yawRad * 180) / Math.PI) % 360 + 360) % 360);
  let dir = "斜角";
  if (deg >= 68 && deg <= 112) dir = "正面";
  else if (deg >= 248 && deg <= 292) dir = "背面";
  else if (deg <= 22 || deg >= 338) dir = "右面";
  else if (deg >= 158 && deg <= 202) dir = "左面";
  else if (deg > 22 && deg < 68) dir = "右前";
  else if (deg > 112 && deg < 158) dir = "左前";
  else if (deg > 202 && deg < 248) dir = "左背";
  else dir = "右背";
  return `${deg}° ${dir}`;
}

export function createPreviewStage360(canvas, {
  getAppearance,
  paintDoc,
  onYawChange = null,
} = {}) {
  const ctx = canvas.getContext("2d");
  const cat = createCatState(360, 340, {
    bodyType: getAppearance().bodyType || "munchkin",
    moodMode: "lively",
    withYarn: false,
    autoIdle: false,
  });

  let stageW = 360;
  let stageH = 340;
  let mode = "clip"; // "clip"（定點原地轉盤）或 "prop"（紙箱／蝴蝶互動演出）
  let activeAction = "idle";
  let targetYaw = Math.PI * 0.42;
  let currentYaw = Math.PI * 0.42;
  let autoRotate = false;
  let dragging = false;
  let dragStartX = 0;
  let dragStartYaw = 0;
  let rafId = 0;
  let lastNow = performance.now();
  let lastReportedDeg = -1;

  const syncSize = () => {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || 360));
    const h = Math.max(220, Math.round(rect.height || 340));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    stageW = w;
    stageH = h;
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    resizeStage(cat, w, h);
    if (mode === "clip") {
      cat.x = w * 0.5;
      cat.y = h * 0.78;
    }
  };

  const renderFrame = (now) => {
    rafId = window.requestAnimationFrame(renderFrame);
    if (!ctx) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    const appearance = getAppearance();
    cat.bodyType = appearance.bodyType;

    if (autoRotate && !dragging && mode === "clip") {
      targetYaw = normalizeAngle(targetYaw + dt * 0.85);
    }

    ctx.clearRect(0, 0, stageW, stageH);

    // 溫潤地面底座聚光（幫淺色與長毛貓建立穩固站地感）
    const baseY = stageH * 0.77;
    ctx.save();
    ctx.translate(stageW * 0.5, baseY + 6);
    ctx.scale(1, 0.28);
    const spotR = Math.min(136, stageW * 0.36);
    const spot = ctx.createRadialGradient(0, 0, 14, 0, 0, spotR);
    spot.addColorStop(0, "rgba(31, 29, 36, 0.085)");
    spot.addColorStop(0.68, "rgba(31, 29, 36, 0.03)");
    spot.addColorStop(1, "rgba(31, 29, 36, 0)");
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.arc(0, 0, spotR, 0, TAU);
    ctx.fill();
    ctx.restore();

    const baseScale = Math.min(2.26, Math.max(1.62, Math.min(stageW, stageH) / 158));

    if (mode === "prop") {
      stepCat(cat, dt);
      const clipMeta = CLIP_MAP[cat.clip] || CLIP_MAP.idle;
      const u = (cat.clipTime / clipMeta.duration) % 1;
      const proj = projectPose(
        cat.clip,
        u,
        cat.yaw,
        cat.x,
        cat.y,
        baseScale * 0.76,
        cat.sx,
        cat.sy,
        cat.extraAirY,
        appearance.bodyType,
      );
      const behindFront = isCatInsideBoxLayer(cat);
      if (cat.box) drawBoxBack(ctx, cat.box);
      if (cat.box && !behindFront) drawBoxFront(ctx, cat.box, appearance, false);
      ctx.save();
      if (cat.box && behindFront) applyBoxInteriorClip(ctx, cat.box);
      drawCosmicCat(ctx, proj, {
        appearance,
        paintDoc,
        hideShadow: Boolean(cat.inBox),
        time: cat.time,
      });
      ctx.restore();
      if (cat.box && behindFront) drawBoxFront(ctx, cat.box, appearance, Boolean(cat.inBox));
      drawButterfly(ctx, cat.butterfly, cat.time);
      drawCatBubbleAndParticles(ctx, cat, proj);
      currentYaw = cat.yaw;
    } else {
      currentYaw = dragging ? targetYaw : lerpAngle(currentYaw, targetYaw, Math.min(1, dt * 11));
      cat.time += dt;
      cat.clipTime += dt * getClipCadence(activeAction, appearance.bodyType);
      cat.x = stageW * 0.5;
      cat.y = baseY;
      cat.yaw = currentYaw;

      const clipMeta = CLIP_MAP[activeAction] || CLIP_MAP.idle;
      const u = (cat.clipTime / clipMeta.duration) % 1;
      const proj = projectPose(
        activeAction,
        u,
        currentYaw,
        cat.x,
        cat.y,
        baseScale,
        1,
        1,
        0,
        appearance.bodyType,
      );
      drawCosmicCat(ctx, proj, {
        appearance,
        paintDoc,
        time: cat.time,
      });
    }

    const deg = Math.round((((currentYaw * 180) / Math.PI) % 360 + 360) % 360);
    if (deg !== lastReportedDeg) {
      lastReportedDeg = deg;
      if (onYawChange) onYawChange(currentYaw, formatYawLabel(currentYaw));
    }
  };

  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    if (mode === "prop") {
      api.setAction("idle");
    }
    dragging = true;
    autoRotate = false;
    dragStartX = e.clientX;
    dragStartYaw = currentYaw;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add("is-dragging");
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartX;
    targetYaw = normalizeAngle(dragStartYaw - dx * 0.014);
  });

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    canvas.classList.remove("is-dragging");
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // 忽略
    }
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncSize) : null;
  if (resizeObserver) resizeObserver.observe(canvas);
  syncSize();
  rafId = window.requestAnimationFrame(renderFrame);

  const api = {
    setYaw(rad, immediate = false) {
      if (mode === "prop") api.setAction("idle");
      targetYaw = normalizeAngle(rad);
      if (immediate) currentYaw = targetYaw;
    },
    getYaw() {
      return currentYaw;
    },
    focusView(viewId) {
      if (viewId in VIEW_YAWS) {
        api.setYaw(VIEW_YAWS[viewId]);
      }
    },
    setAutoRotate(next) {
      autoRotate = Boolean(next);
      if (autoRotate && mode === "prop") api.setAction("idle");
      return autoRotate;
    },
    isAutoRotating() {
      return autoRotate;
    },
    setAction(actionId) {
      if (actionId === "box" || actionId === "butterfly") {
        mode = "prop";
        autoRotate = false;
        cat.box = null;
        cat.butterfly = null;
        cat.inBox = false;
        cat.x = stageW * (actionId === "box" ? 0.28 : 0.42);
        cat.y = stageH * 0.82;
        if (actionId === "box") {
          triggerAction(cat, "box", {
            x: stageW * 0.62,
            floorY: stageH * 0.86,
            boxScale: 0.86,
          });
        } else {
          triggerAction(cat, "butterfly", {
            x: stageW * 0.56,
            y: stageH * 0.34,
          });
        }
        return;
      }

      mode = "clip";
      cat.box = null;
      cat.butterfly = null;
      cat.inBox = false;
      activeAction = CLIP_MAP[actionId] ? actionId : "idle";
      cat.clipTime = 0;
    },
    destroy() {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
    },
  };

  return api;
}

// 渲染精巧高清縮圖（供 8 款花色卡與 6 個自訂槽位卡使用，統一對齊視平線）
export function renderCatThumbnailDataUrl(appearance, paintDoc = null, { size = 128, yaw = Math.PI * 0.36 } = {}) {
  if (typeof document === "undefined") return "";
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  const scale = (size / 128) * 1.38;
  const proj = projectPose("idle", 0.18, yaw, size * 0.5, size * 0.85, scale, 1, 1, 0, appearance?.bodyType || "munchkin");
  drawCosmicCat(ctx, proj, {
    appearance,
    paintDoc,
    hideShadow: false,
    time: 0.8,
  });
  return c.toDataURL("image/png");
}

// 匯出高解析 512×512 透明底白邊貼紙 PNG
export function renderStickerPngDataUrl(appearance, paintDoc, yaw = Math.PI * 0.36) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  const proj = projectPose("idle", 0.2, yaw, 256, 396, 3.3, 1, 1, 0, appearance.bodyType || "munchkin");
  drawCosmicCat(ctx, proj, {
    appearance,
    paintDoc,
    hideShadow: false,
    time: 0.4,
  });
  return c.toDataURL("image/png");
}
