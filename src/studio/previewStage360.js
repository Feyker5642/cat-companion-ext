// 管什麼：工作室右欄 360° 互動活貓轉盤舞台（滑鼠拖曳水平旋轉 0°–360°、自動慢轉、8 方向快切、6 動作試演、貼紙 PNG 匯出）。
// 誰呼叫：studioApp.js。
// 關鍵數值：VIEW_YAWS（四視圖預設正對角度）、BASE_STAGE_SCALE（1.62，聚焦展示毛紋與材質）。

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
  // 對應視覺方位（90°=正面、0°=右面、180°=左面、270°=背面）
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
  const cat = createCatState(360, 240, {
    bodyType: getAppearance().bodyType || "munchkin",
    moodMode: "lively",
    withYarn: false,
    autoIdle: false,
  });

  let stageW = 360;
  let stageH = 240;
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
    const w = Math.max(240, Math.round(rect.width || 340));
    const h = Math.max(210, Math.round(rect.height || 236));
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
      targetYaw = normalizeAngle(targetYaw + dt * 0.9);
    }

    ctx.clearRect(0, 0, stageW, stageH);

    // 柔和地面底座聚光（不搶色、幫淺色貓咪建立真實站地感）
    ctx.save();
    ctx.translate(stageW * 0.5, stageH * 0.8);
    ctx.scale(1, 0.28);
    const spot = ctx.createRadialGradient(0, 0, 12, 0, 0, 108);
    spot.addColorStop(0, "rgba(31, 29, 36, 0.08)");
    spot.addColorStop(0.7, "rgba(31, 29, 36, 0.03)");
    spot.addColorStop(1, "rgba(31, 29, 36, 0)");
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.arc(0, 0, 108, 0, TAU);
    ctx.fill();
    ctx.restore();

    const baseScale = 1.62;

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
        baseScale * 0.84,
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
      // 定點原地 360° 轉盤：以接地底座中心 (w*0.5, h*0.78) 穩定旋轉
      currentYaw = dragging ? targetYaw : lerpAngle(currentYaw, targetYaw, Math.min(1, dt * 11));
      cat.time += dt;
      cat.clipTime += dt * getClipCadence(activeAction, appearance.bodyType);
      cat.x = stageW * 0.5;
      cat.y = stageH * 0.78;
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

  // 水平滑鼠／觸控拖曳旋轉 0°–360°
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
    // 往右拖往順時針翻轉貓身，符合直覺 3D 轉盤手感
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
    setYaw(rad) {
      if (mode === "prop") api.setAction("idle");
      targetYaw = normalizeAngle(rad);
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
            boxScale: 0.78,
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
