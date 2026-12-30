// 管什麼：全網頁極輕浮層運行大腦（單層 pointer-events:none Canvas、Shadow DOM 隔離右鍵伸爪互動選單、追滑鼠／嚕頭／道具召喚／安靜與活潑模式／視訊會議自動隱身）。
// 誰呼叫：Chrome 擴充 content script、網頁體驗頁與 tests/core.test.mjs。
// 關鍵數值：OVERLAY_Z_INDEX（2147483640）、CONTEXT_MENU_MODES（cat_or_alt / page）、DEFAULT_HIDDEN_DOMAINS（Meet/Teams/Zoom/Webex）、SCALE_RANGE（0.65–1.35）。

import { CLIP_MAP } from "./clips.js";
import { COATS, COAT_IDS, createDefaultAppearance, normalizeAppearance } from "./coats.js";
import {
  createCatState,
  interactBoxAt,
  projectPose,
  resizeStage,
  setPointer,
  stepCat,
  triggerAction,
} from "./rig.js";
import {
  applyBoxInteriorClip,
  drawBoxBack,
  drawBoxFront,
  drawButterfly,
  drawCatBubbleAndParticles,
  drawCosmicCat,
  drawYarn,
  isCatInsideBoxLayer,
} from "./renderer.js";
import { createPawPadStage, drawGlassHighFive } from "./pawPad.js";

export const OVERLAY_Z_INDEX = 2147483640;
export const SCALE_MIN = 0.65;
export const SCALE_MAX = 1.35;

export const CONTEXT_MENU_MODES = ["cat_or_alt", "page"];
export const DEFAULT_CONTEXT_MENU_MODE = "cat_or_alt";

export const DEFAULT_HIDDEN_DOMAINS = [
  "meet.google.com",
  "teams.microsoft.com",
  "teams.live.com",
  "zoom.us",
  "app.zoom.us",
  "webex.com",
];

// 從任意 URL 或主機字串正規化出小寫 hostname（純函式，Node 單元測試零 DOM 可直接測）
export function extractHostname(hostOrUrl) {
  const raw = String(hostOrUrl ?? "").trim().toLowerCase();
  if (!raw) return "";
  try {
    const withScheme = raw.includes("://") ? raw : `https://${raw}`;
    return new URL(withScheme).hostname.toLowerCase();
  } catch {
    return raw.split("/")[0].split(":")[0];
  }
}

// 視訊會議與敏感網域自動隱身偵測：精準比對主網域或子網域（避免誤傷 google.com 或 myzoom.us）
export function shouldAutoHideForHost(hostOrUrl, extraDomains = [], hiddenDomains = DEFAULT_HIDDEN_DOMAINS) {
  const host = extractHostname(hostOrUrl);
  if (!host) return false;
  const list = [...hiddenDomains, ...(Array.isArray(extraDomains) ? extraDomains : [])]
    .map((d) => extractHostname(d))
    .filter(Boolean);
  for (const domain of list) {
    if (host === domain || host.endsWith(`.${domain}`)) {
      return true;
    }
  }
  return false;
}

export function clampCompanionScale(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 1;
  return Math.max(SCALE_MIN, Math.min(SCALE_MAX, Number(n.toFixed(2))));
}

export function normalizeContextMenuMode(mode) {
  return mode === "page" ? "page" : DEFAULT_CONTEXT_MENU_MODE;
}

// 右鍵伸爪互動選單觸發判定（純函式）：確保擴充版預設不搶工作右鍵、網頁版與 Shift+右鍵皆可保留原生選單
export function shouldTriggerContextMenu({
  mode = DEFAULT_CONTEXT_MENU_MODE,
  shiftKey = false,
  altKey = false,
  hitTarget = false,
  isEditable = false,
} = {}) {
  if (isEditable || shiftKey) return false;
  const safeMode = normalizeContextMenuMode(mode);
  if (safeMode === "page") return true;
  return Boolean(hitTarget || altKey);
}

// Shadow DOM 內建極簡線條圖示（零外部依賴、100% 離線）
const MENU_ICON_PATHS = {
  copy: "M8 5h8v10H8zM5 8v10h8",
  paw: "M6.8 13.4c0-2 1.4-3.3 3.2-3.3s3.2 1.3 3.2 3.3c0 1.4-1.1 2.2-2.2 2c-.6-.1-1.4-.1-2 0c-1.1.2-2.2-.6-2.2-2zM5.6 9.5a1.1 1.1 0 1 0 0-.1M8.4 7.3a1.1 1.1 0 1 0 0-.1M11.6 7.3a1.1 1.1 0 1 0 0-.1M14.4 9.5a1.1 1.1 0 1 0 0-.1",
  highfive: "M6.5 14.5v-5a1.1 1.1 0 0 1 2.2 0v2M8.7 11.5V6.2a1.1 1.1 0 0 1 2.2 0v5.3M10.9 11.5V7a1.1 1.1 0 0 1 2.2 0v4.8M13.1 11.8V9.2a1.1 1.1 0 0 1 2.2 0v4.2c0 2.3-1.8 3.8-4.4 3.8c-2.5 0-4.4-1.3-4.4-2.7M3.8 5.2l1.6 1.2M16.2 5.2l-1.6 1.2",
  yarn: "M10 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14M5.5 7.5c3 1.5 6 1.5 9 0M5.8 12.2c2.8-1.4 5.6-1.4 8.4 0",
  butterfly: "M10 7v6M10 9C7.5 5 3 5.5 4.2 9.5C5.2 12.2 8 11.8 10 10.6M10 9c2.5-4 7-3.5 5.8.5c-1 2.7-3.8 2.3-5.8 1.1",
  box: "M3.5 7.5L10 4.5l6.5 3v7L10 17.5l-6.5-3zM3.5 7.5L10 10.5l6.5-3M10 10.5v7",
  roll: "M5 12.5c0-3 2.2-5.5 5-5.5s5 2.5 5 5.5M7.2 8.2L6.2 5.4l2.4 1.3M12.8 8.2l1-2.8l-2.4 1.3M8.2 12.8c.9.9 2.7.9 3.6 0",
  munchkin: "M4 11.5c1.5-2.8 4-4 6.8-4c2.8 0 4.5 1.3 5.2 3.8M6.5 12v3.2M13.5 12v3.2M4 15.5h12",
  coat: "M10 3.5a6.5 6.5 0 1 0 6.5 6.5c0-1.4-.9-2.2-2.2-2.2h-1.2a1.3 1.3 0 0 1-1.3-1.3c0-1.7-.7-3-1.8-3z",
  studio: "M4.5 15.5l2.2-.6L15 6.6l-1.6-1.6l-8.3 8.3zM12.2 6.2l1.6 1.6",
  hide: "M3.5 10c1.8-2.8 4.1-4.2 6.5-4.2s4.7 1.4 6.5 4.2M4 4l12 12",
};

const MENU_SHADOW_CSS = `
  :host {
    all: initial;
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: ${OVERLAY_Z_INDEX - 1};
    font-family: "Segoe UI Variable Text", "Microsoft JhengHei UI", "PingFang TC", "Noto Sans TC", system-ui, -apple-system, sans-serif;
  }
  * {
    box-sizing: border-box;
  }
  .cat-ctx {
    position: fixed;
    width: 210px;
    padding: 5px;
    border-radius: 12px;
    border: 1px solid rgba(31, 29, 36, 0.14);
    background: rgba(250, 247, 242, 0.96);
    -webkit-backdrop-filter: blur(14px);
    backdrop-filter: blur(14px);
    box-shadow: 0 14px 34px rgba(31, 29, 36, 0.18), 0 2px 6px rgba(31, 29, 36, 0.08);
    display: grid;
    gap: 1px;
    pointer-events: auto;
    color: #1F1D24;
    user-select: none;
    animation: catCtxIn 115ms cubic-bezier(0.2, 0.85, 0.3, 1);
  }
  @keyframes catCtxIn {
    from { opacity: 0; transform: scale(0.96) translateY(-3px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }
  .cat-ctx-head {
    margin: 0 0 2px;
    padding: 4px 8px 4px;
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: #86818F;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .cat-ctx-item {
    all: unset;
    box-sizing: border-box;
    width: 100%;
    display: grid;
    grid-template-columns: 18px 1fr auto;
    align-items: center;
    gap: 8px;
    padding: 6.5px 8px;
    border-radius: 8px;
    font-size: 12.5px;
    font-weight: 600;
    line-height: 1.28;
    color: #1F1D24;
    cursor: pointer;
    transition: background-color 110ms ease, color 110ms ease;
  }
  .cat-ctx-item:hover,
  .cat-ctx-item:focus-visible {
    background: rgba(43, 92, 230, 0.11);
    color: #1E4BD0;
  }
  .cat-ctx-item:focus-visible {
    outline: 2px solid #2B5CE6;
    outline-offset: -1px;
  }
  .cat-ctx-ico {
    width: 16px;
    height: 16px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: #5C5866;
  }
  .cat-ctx-item:hover .cat-ctx-ico,
  .cat-ctx-item:focus-visible .cat-ctx-ico {
    color: #2B5CE6;
  }
  .cat-ctx-meta {
    font-size: 11px;
    font-weight: 500;
    color: #7E7989;
    font-variant-numeric: tabular-nums;
  }
  .cat-ctx-item:hover .cat-ctx-meta {
    color: #2B5CE6;
  }
  .cat-ctx-item.is-muted {
    margin-top: 4px;
    color: #6B6575;
  }
  .cat-ctx-item.is-muted:hover,
  .cat-ctx-item.is-muted:focus-visible {
    background: rgba(197, 56, 56, 0.09);
    color: #B42318;
  }
  .cat-ctx-item.is-muted:hover .cat-ctx-ico,
  .cat-ctx-item.is-muted:focus-visible .cat-ctx-ico {
    color: #B42318;
  }
`;

function createMenuSvgIcon(key) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 20 20");
  svg.setAttribute("width", "15");
  svg.setAttribute("height", "15");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.7");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", MENU_ICON_PATHS[key] || MENU_ICON_PATHS.yarn);
  svg.appendChild(path);
  return svg;
}

function isEditableDomTarget(target) {
  if (!target || typeof target.closest !== "function") return false;
  if (target.closest("input, textarea, select, [contenteditable='true'], [contenteditable=''], [data-no-cat-menu]")) {
    return true;
  }
  if (target.tagName === "CANVAS" && target.dataset?.catCompanionOverlay !== "1") {
    return true;
  }
  return Boolean(target.closest(".st-paint-canvas, .st-paint-stage, .st-stage-wrap"));
}

// 建立可掛載於任意網頁的極輕量單層 Canvas 浮層控制器（含 Shadow DOM 隔離右鍵伸爪互動選單）
export function createCompanionOverlay(options = {}) {
  const initialAppearance = normalizeAppearance(options.appearance ?? createDefaultAppearance());
  let appearance = { ...initialAppearance };
  let paintDoc = options.paintDoc ?? null;
  let enabled = options.enabled !== false;
  let showBones = Boolean(options.showBones);
  let extraHiddenDomains = Array.isArray(options.hiddenDomains) ? [...options.hiddenDomains] : [];
  let autoHideOnMeeting = options.autoHideOnMeeting !== false;
  let contextMenuMode = normalizeContextMenuMode(options.contextMenuMode);
  const enableContextMenu = options.enableContextMenu !== false;
  const baseScale = Number(options.baseScale) || 0.94;
  const enableHotkeys = options.enableHotkeys !== false;
  const onToggleEnabled = typeof options.onToggleEnabled === "function" ? options.onToggleEnabled : null;
  const onAppearanceChange = typeof options.onAppearanceChange === "function" ? options.onAppearanceChange : null;
  const onOpenStudio = typeof options.onOpenStudio === "function" ? options.onOpenStudio : null;

  const isAutoHiddenNow = () => {
    if (!autoHideOnMeeting || typeof window === "undefined") return false;
    return shouldAutoHideForHost(window.location?.hostname || window.location?.href, extraHiddenDomains);
  };

  let mounted = false;
  let canvas = null;
  let ctx = null;
  let menuHost = null;
  let menuShadow = null;
  let menuEl = null;
  let menuOpen = false;
  let menuState = null;
  let pawStage = null;
  let glassHighFive = null;
  let cat = null;
  let rafId = 0;
  let lastNow = 0;
  let lastCatClickAt = 0;
  let yarnCleanupTimer = null;

  const ensurePawStage = () => {
    if (pawStage) return pawStage;
    pawStage = createPawPadStage({
      zIndex: OVERLAY_Z_INDEX - 1,
      getAppearance: () => appearance,
      getPaintDoc: () => paintDoc,
      onSync: (syncState) => {
        if (cat) triggerAction(cat, "pawSyncUpdate", syncState);
      },
      onClose: () => {
        if (cat) triggerAction(cat, "pawSyncEnd");
      },
    });
    return pawStage;
  };

  const openPawPad = (anchorX = null, anchorY = null) => {
    if (!cat || !shouldRender() || typeof window === "undefined") return false;
    closeMenu(false);
    glassHighFive = null;
    const stage = ensurePawStage();
    const r = stage.openAt(anchorX, anchorY);
    if (!r) return false;
    // 計算零遮擋活貓站位：優先站於毛玻璃肉掌舞台左側面向舞台；左側空間不足改站右側
    const padGap = Math.round(74 * appearance.scale);
    const canLeft = r.left >= padGap + 56;
    const standX = canLeft
      ? r.left - padGap
      : Math.min(window.innerWidth - 62, r.left + r.width + padGap);
    const standY = Math.min(window.innerHeight - 24, Math.max(118, r.top + r.height - 26));
    cat.pointer.active = false;
    triggerAction(cat, "pawSyncStart", {
      standX,
      standY,
      stageX: r.left + r.width * 0.5,
      stageY: r.top + r.height * 0.5,
    });
    return true;
  };

  const closePawPad = (notifyCat = true) => {
    if (pawStage && pawStage.isOpen()) {
      pawStage.close(notifyCat);
    }
  };

  const triggerHighFive = (targetX = null, targetY = null) => {
    if (!cat || !shouldRender() || typeof window === "undefined") return false;
    closeMenu(false);
    closePawPad(false);
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const hx = Math.round(Math.max(116, Math.min(vw - 116, targetX ?? cat.x)));
    const hy = Math.round(Math.max(116, Math.min(vh - 126, targetY ?? (cat.y - 92 * appearance.scale))));
    glassHighFive = {
      x: hx,
      y: hy,
      t: 0,
      totalDur: 1.92,
      tilt: hx > vw * 0.5 ? -0.09 : 0.09,
      scale: Math.max(0.84, Math.min(1.16, 0.86 + appearance.scale * 0.16)),
    };
    triggerAction(cat, "highFive");
    if (pawStage) pawStage.playHighFiveSound();
    return true;
  };

  const applyCanvasStyle = (el) => {
    el.style.position = "fixed";
    el.style.inset = "0";
    el.style.width = "100vw";
    el.style.height = "100vh";
    el.style.pointerEvents = "none";
    // Canvas 置於 Shadow DOM 選單正上方一層，讓伸爪與星光粒子可輕探選單邊緣，同時 pointer-events:none 零阻擋選單點擊
    el.style.zIndex = String(OVERLAY_Z_INDEX + 1);
    el.style.display = "block";
    el.setAttribute("aria-hidden", "true");
    el.dataset.catCompanionOverlay = "1";
  };

  const syncSize = () => {
    if (!canvas || !ctx || !cat || typeof window === "undefined") return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    resizeStage(cat, w, h);
    if (menuOpen) closeMenu(true);
    if (pawStage?.isOpen()) closePawPad(true);
  };

  const shouldRender = () => mounted && enabled && !isAutoHiddenNow() && (typeof document === "undefined" || !document.hidden);

  const renderFrame = (now) => {
    rafId = 0;
    if (!shouldRender() || !ctx || !cat) {
      if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    ctx.clearRect(0, 0, cat.w, cat.h);
    stepCat(cat, dt);

    const clipMeta = CLIP_MAP[cat.clip] || CLIP_MAP.idle;
    const u = (cat.clipTime / clipMeta.duration) % 1;
    const pawBoost = cat.pawSync?.active ? 1.14 : 1;
    const proj = projectPose(
      cat.clip,
      u,
      cat.yaw,
      cat.x,
      cat.y,
      baseScale * appearance.scale * pawBoost,
      cat.sx,
      cat.sy,
      cat.extraAirY,
      appearance.bodyType,
      cat.pawSync,
    );

    drawYarn(ctx, cat.yarn);
    const behindFront = isCatInsideBoxLayer(cat);
    if (cat.box) drawBoxBack(ctx, cat.box);
    if (cat.box && !behindFront) drawBoxFront(ctx, cat.box, appearance, false);

    const lookTarget = cat.pawSync?.active
      ? { x: cat.pawSync.cursorX, y: cat.pawSync.cursorY }
      : cat.butterfly
        ? { x: cat.butterfly.x, y: cat.butterfly.y }
        : cat.pointer.active
          ? { x: cat.pointer.x, y: cat.pointer.y }
          : null;
    const lookAngle = lookTarget ? Math.atan2(lookTarget.y - proj.head.y, lookTarget.x - proj.head.x) : null;

    ctx.save();
    if (cat.box && behindFront) applyBoxInteriorClip(ctx, cat.box);
    drawCosmicCat(ctx, proj, {
      appearance,
      paintDoc,
      showBones,
      hideShadow: Boolean(cat.inBox),
      time: cat.time,
      lookAngle,
      pawSync: cat.pawSync,
    });
    ctx.restore();

    if (cat.box && behindFront) drawBoxFront(ctx, cat.box, appearance, Boolean(cat.inBox));
    drawButterfly(ctx, cat.butterfly, cat.time);
    drawCatBubbleAndParticles(ctx, cat, proj, appearance);

    // 貼玻璃壓扁擊掌＋淡霧掌印（置於活貓圖層最上層，呈現貼近螢幕玻璃之透視感）
    if (glassHighFive) {
      glassHighFive.t += dt;
      drawGlassHighFive(ctx, glassHighFive, appearance, paintDoc);
      if (glassHighFive.t >= glassHighFive.totalDur) {
        glassHighFive = null;
      }
    }

    rafId = window.requestAnimationFrame(renderFrame);
  };

  const ensureLoop = () => {
    if (typeof window === "undefined") return;
    if (shouldRender() && !rafId) {
      lastNow = performance.now();
      rafId = window.requestAnimationFrame(renderFrame);
    } else if (!shouldRender() && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
      if (menuOpen) closeMenu(true);
      if (pawStage?.isOpen()) closePawPad(true);
      glassHighFive = null;
      if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const isPointNearCat = (x, y) => {
    if (!cat) return false;
    const hitR = 50 * appearance.scale;
    return Math.hypot(x - cat.x, y - (cat.y - 30 * appearance.scale)) <= hitR;
  };

  const isPointOnInteractiveTarget = (x, y) => {
    if (!cat) return false;
    if (isPointNearCat(x, y)) return true;
    if (cat.box) {
      const b = cat.box;
      if (Math.abs(x - b.x) <= b.w * 0.68 && Math.abs(y - (b.y - b.h * 0.45)) <= b.h * 0.82) return true;
    }
    if (cat.yarn) {
      if (Math.hypot(x - cat.yarn.x, y - cat.yarn.y) <= cat.yarn.r + 18) return true;
    }
    if (cat.butterfly) {
      if (Math.hypot(x - cat.butterfly.x, y - cat.butterfly.y) <= 28) return true;
    }
    return false;
  };

  const summonToy = (toyKind) => {
    if (!cat) return;
    if (toyKind === "box") {
      triggerAction(cat, "box", {
        boxScale: 0.74 * appearance.scale,
        floorY: Math.min(cat.h - 28, Math.max(160, cat.y + 8)),
      });
    } else if (toyKind === "butterfly") {
      triggerAction(cat, "butterfly");
    } else if (toyKind === "yarn") {
      triggerAction(cat, "yarn");
      if (yarnCleanupTimer) clearTimeout(yarnCleanupTimer);
      yarnCleanupTimer = setTimeout(() => {
        if (cat?.yarn && Math.hypot(cat.yarn.vx, cat.yarn.vy) < 20) {
          cat.yarn = null;
        }
      }, 14000);
    }
  };

  const ensureMenuShadow = () => {
    if (menuShadow || typeof document === "undefined") return;
    menuHost = document.createElement("div");
    menuHost.dataset.catCompanionMenuHost = "1";
    menuHost.style.position = "fixed";
    menuHost.style.inset = "0";
    menuHost.style.pointerEvents = "none";
    menuHost.style.zIndex = String(OVERLAY_Z_INDEX - 1);
    menuShadow = menuHost.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = MENU_SHADOW_CSS;
    menuShadow.appendChild(style);
    const parent = document.documentElement || document.body;
    if (parent) parent.appendChild(menuHost);
  };

  const closeMenu = (notifyCat = true) => {
    if (menuEl && menuEl.parentNode) {
      menuEl.parentNode.removeChild(menuEl);
    }
    menuEl = null;
    menuOpen = false;
    menuState = null;
    if (notifyCat && cat) {
      triggerAction(cat, "menuClose");
    }
  };

  // 依貓咪目前位置智慧挑選最近且有足夠空間的選單側邊，避免貓奔跑時橫穿選單文字
  const pickMenuStandSide = (menuLeft, menuWidth) => {
    const minSpace = Math.round(112 * appearance.scale);
    const canLeft = menuLeft >= minSpace;
    const canRight = window.innerWidth - (menuLeft + menuWidth) >= minSpace;
    if (canLeft && canRight && cat) {
      const menuMidX = menuLeft + menuWidth * 0.5;
      return cat.x < menuMidX ? "left" : "right";
    }
    if (canRight) return "right";
    if (canLeft) return "left";
    return menuLeft > window.innerWidth - (menuLeft + menuWidth) ? "left" : "right";
  };

  const pokeMenuRow = (rowBtn, label) => {
    if (!cat || !menuEl || !menuOpen) return;
    const mr = menuEl.getBoundingClientRect();
    const br = rowBtn.getBoundingClientRect();
    const rowMidY = br.top + br.height * 0.5;
    const side = menuState?.standSide || pickMenuStandSide(mr.left, mr.width);
    const standLeft = side === "left";
    const standOffset = Math.round(52 * appearance.scale);
    const standX = standLeft ? mr.left - standOffset : mr.right + standOffset;
    const standY = Math.min(window.innerHeight - 24, Math.max(106, rowMidY + 24));
    cat.pointer.active = false;
    triggerAction(cat, "menuPeek", {
      x: standX,
      y: standY,
      menuX: standLeft ? mr.left : mr.right,
      menuY: rowMidY,
      label,
    });
  };

  const runMenuAction = (actionId) => {
    const sel = menuState?.selectedText || "";
    const mx = menuState?.x ?? null;
    const my = menuState?.y ?? null;
    closeMenu(true);
    if (!cat) return;

    if (actionId === "copy" && sel) {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(sel).catch(() => {});
      }
      triggerAction(cat, "purrTurn");
      cat.meowBubble = "✦";
      cat.meowTimer = 0.85;
    } else if (actionId === "paw") {
      openPawPad(mx != null ? mx + 120 : null, my != null ? my + 120 : null);
    } else if (actionId === "highfive") {
      triggerHighFive();
    } else if (actionId === "yarn") {
      summonToy("yarn");
    } else if (actionId === "butterfly") {
      summonToy("butterfly");
    } else if (actionId === "box") {
      summonToy("box");
    } else if (actionId === "roll") {
      triggerAction(cat, "roll");
    } else if (actionId === "toggle_munchkin") {
      const nextBody = appearance.bodyType === "munchkin" ? "standard" : "munchkin";
      const nextApp = api.updateAppearance({ bodyType: nextBody });
      triggerAction(cat, "purrTurn");
      cat.meowBubble = "✦";
      cat.meowTimer = 0.85;
      if (onAppearanceChange) onAppearanceChange({ appearance: nextApp, clearPaint: false });
    } else if (actionId === "cycle_coat") {
      const curIdx = COAT_IDS.indexOf(appearance.coat);
      const nextCoatId = COAT_IDS[(curIdx + 1 + COAT_IDS.length) % COAT_IDS.length];
      const nextCoat = COATS[nextCoatId] || COATS.jerry_blue;
      paintDoc = null;
      const nextApp = api.updateAppearance({ coat: nextCoatId });
      triggerAction(cat, "purrTurn");
      cat.meowBubble = "✦";
      cat.meowTimer = 0.85;
      if (onAppearanceChange) {
        onAppearanceChange({ appearance: { ...nextApp, name: nextCoat.name }, clearPaint: true });
      }
    } else if (actionId === "studio") {
      if (onOpenStudio) {
        onOpenStudio();
      } else if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
        try {
          chrome.runtime.sendMessage({ type: "CAT_OPEN_STUDIO" });
        } catch {
          // 忽略非擴充背景環境
        }
      }
    } else if (actionId === "hide") {
      api.setEnabled(false);
      if (onToggleEnabled) onToggleEnabled(false);
    }
  };

  const openMenuAt = (clientX, clientY, { selectedText = "" } = {}) => {
    if (!cat || !shouldRender() || typeof document === "undefined" || typeof window === "undefined") return false;
    ensureMenuShadow();
    if (!menuShadow) return false;
    closePawPad(true);
    closeMenu(false);

    const sel = String(selectedText || "").trim();
    const menuW = 210;
    const estH = sel ? 386 : 356;
    const left = Math.round(Math.max(12, Math.min(window.innerWidth - menuW - 12, clientX)));
    const top = Math.round(Math.max(16, Math.min(window.innerHeight - estH - 14, clientY)));

    const panel = document.createElement("div");
    panel.className = "cat-ctx";
    panel.setAttribute("role", "menu");
    panel.setAttribute("aria-label", "貓咪互動選單");
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;

    const head = document.createElement("p");
    head.className = "cat-ctx-head";
    head.textContent = contextMenuMode === "page" ? "Shift+右鍵 原生" : "Alt+右鍵";
    panel.appendChild(head);

    const coatMeta = COATS[appearance.coat] || COATS.jerry_blue;
    const isMunchkin = appearance.bodyType === "munchkin";
    const items = [];
    if (sel) {
      items.push({ id: "copy", icon: "copy", label: "複製", meta: `${sel.length}字`, bubble: "✦" });
    }
    items.push(
      { id: "paw", icon: "paw", label: "捏肉球", meta: "", bubble: "♡" },
      { id: "highfive", icon: "highfive", label: "擊掌", meta: "", bubble: "✦" },
      { id: "yarn", icon: "yarn", label: "毛線球", meta: "", bubble: "✦" },
      { id: "butterfly", icon: "butterfly", label: "蝴蝶", meta: "", bubble: "✦" },
      { id: "box", icon: "box", label: "紙箱", meta: "", bubble: "✦" },
      { id: "roll", icon: "roll", label: "翻肚", meta: "", bubble: "♡" },
      {
        id: "toggle_munchkin",
        icon: "munchkin",
        label: "短腿",
        meta: isMunchkin ? "曼赤肯" : "標準",
        bubble: "✦",
      },
      { id: "cycle_coat", icon: "coat", label: "換花色", meta: coatMeta.name, bubble: "✦" },
      { id: "studio", icon: "studio", label: "塗裝工坊", meta: "", bubble: "✦" },
      { id: "hide", icon: "hide", label: "收起", meta: "", bubble: "~", muted: true },
    );

    for (const item of items) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = item.muted ? "cat-ctx-item is-muted" : "cat-ctx-item";
      btn.setAttribute("role", "menuitem");
      btn.dataset.action = item.id;

      const icoSpan = document.createElement("span");
      icoSpan.className = "cat-ctx-ico";
      icoSpan.appendChild(createMenuSvgIcon(item.icon));

      const lblSpan = document.createElement("span");
      lblSpan.textContent = item.label;

      const metaSpan = document.createElement("span");
      metaSpan.className = "cat-ctx-meta";
      metaSpan.textContent = item.meta;

      btn.append(icoSpan, lblSpan, metaSpan);
      btn.addEventListener("pointerenter", () => pokeMenuRow(btn, item.bubble));
      btn.addEventListener("focus", () => pokeMenuRow(btn, item.bubble));
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        runMenuAction(item.id);
      });
      panel.appendChild(btn);
    }

    menuShadow.appendChild(panel);
    menuEl = panel;
    menuOpen = true;
    const standSide = pickMenuStandSide(left, menuW);
    menuState = { x: left, y: top, selectedText: sel, standSide };

    // 讓貓咪從最近一側快速奔到選單旁蹲守準備伸爪戳選項，不橫穿選單擋字！
    const standLeft = standSide === "left";
    const standOffset = Math.round(52 * appearance.scale);
    const standX = standLeft ? left - standOffset : left + menuW + standOffset;
    const standY = Math.min(window.innerHeight - 24, Math.max(106, top + 68));
    cat.pointer.active = false;
    triggerAction(cat, "menuPeek", {
      x: standX,
      y: standY,
      menuX: standLeft ? left : left + menuW,
      menuY: top + 34,
      label: "✦",
    });
    return true;
  };

  const isEventInsideMenu = (e) => {
    if (!menuHost) return false;
    const path = typeof e.composedPath === "function" ? e.composedPath() : [];
    return path.includes(menuHost) || (menuEl ? path.includes(menuEl) : false);
  };

  const onPointerMove = (e) => {
    if (!cat || !shouldRender()) return;
    if (menuOpen || pawStage?.isOpen()) {
      // 選單或肉掌舞台開啟期間，活貓專心守在旁側同步反應，不中途追游標跑開
      cat.pointer.active = false;
      return;
    }
    const offsetX = appearance.moodMode === "quiet" ? 0 : 24;
    const offsetY = appearance.moodMode === "quiet" ? 0 : 30;
    setPointer(cat, e.clientX + offsetX, Math.min(window.innerHeight - 24, e.clientY + offsetY), true);
  };

  const onPointerLeave = () => {
    if (!cat) return;
    setPointer(cat, cat.pointer.x, cat.pointer.y, false);
  };

  // 被動監聽點擊：不呼叫 preventDefault，確保 0 干擾網頁任何按鈕、連結或表單點擊
  const onPointerDown = (e) => {
    if (!cat || !shouldRender()) return;
    if (pawStage?.isOpen()) {
      if (pawStage.isEventInside(e)) return;
      closePawPad(true);
      return;
    }
    if (menuOpen) {
      if (isEventInsideMenu(e)) return;
      closeMenu(true);
      return;
    }
    if (e.button !== 0) return;
    if (interactBoxAt(cat, e.clientX, e.clientY)) return;
    if (isPointNearCat(e.clientX, e.clientY)) {
      const now = Date.now();
      if (now - lastCatClickAt < 450) {
        // 雙擊活貓 → 跳起貼玻璃壓扁擊掌＋淡霧掌印！
        triggerHighFive();
      } else {
        triggerAction(cat, "purrTurn");
      }
      lastCatClickAt = now;
    }
  };

  const onContextMenu = (e) => {
    if (!enableContextMenu || !cat || !shouldRender()) return;
    if (pawStage?.isOpen() && pawStage.isEventInside(e)) {
      e.preventDefault();
      return;
    }
    if (isEventInsideMenu(e)) {
      e.preventDefault();
      return;
    }
    const hitTarget = isPointOnInteractiveTarget(e.clientX, e.clientY);
    const isEditable = isEditableDomTarget(e.target);
    const allow = shouldTriggerContextMenu({
      mode: contextMenuMode,
      shiftKey: Boolean(e.shiftKey),
      altKey: Boolean(e.altKey),
      hitTarget,
      isEditable,
    });
    if (!allow) {
      if (menuOpen) closeMenu(true);
      return;
    }
    e.preventDefault();
    const sel = typeof window !== "undefined" ? window.getSelection?.()?.toString().trim() || "" : "";
    openMenuAt(e.clientX, e.clientY, { selectedText: sel });
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      if (pawStage?.isOpen()) {
        closePawPad(true);
        return;
      }
      if (menuOpen) {
        closeMenu(true);
        return;
      }
    }
    if (!enableHotkeys || !e.altKey || !e.shiftKey) return;
    const key = String(e.key || "").toUpperCase();
    if (key === "C") {
      api.setEnabled(!enabled);
      if (onToggleEnabled) onToggleEnabled(enabled);
    } else if (key === "B" && shouldRender()) {
      summonToy("box");
    } else if (key === "F" && shouldRender()) {
      summonToy("butterfly");
    } else if (key === "Y" && shouldRender()) {
      summonToy("yarn");
    }
  };

  const onVisibilityChange = () => ensureLoop();

  const api = {
    mount(container = null) {
      if (mounted || typeof document === "undefined" || typeof window === "undefined") return api;
      const target = container || document.documentElement || document.body;
      if (!target) return api;

      canvas = document.createElement("canvas");
      applyCanvasStyle(canvas);
      target.appendChild(canvas);
      ctx = canvas.getContext("2d");

      const w0 = window.innerWidth || 1280;
      const h0 = window.innerHeight || 720;
      cat = createCatState(w0, h0, {
        bodyType: appearance.bodyType,
        moodMode: appearance.moodMode,
        withYarn: false,
      });
      cat.time = 0.1;
      cat.x = Math.max(96, w0 - 88);
      cat.y = Math.max(130, h0 - 46);
      cat.yaw = Math.PI * 0.68;
      cat.targetYaw = Math.PI * 0.68;

      mounted = true;
      syncSize();

      window.addEventListener("resize", syncSize, { passive: true });
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("pointerleave", onPointerLeave, { passive: true });
      window.addEventListener("pointerdown", onPointerDown, { passive: true });
      window.addEventListener("contextmenu", onContextMenu);
      window.addEventListener("keydown", onKeyDown);
      document.addEventListener("visibilitychange", onVisibilityChange);

      ensureLoop();
      return api;
    },

    destroy() {
      if (!mounted) return;
      mounted = false;
      closeMenu(false);
      if (pawStage) {
        pawStage.destroy();
        pawStage = null;
      }
      glassHighFive = null;
      if (rafId && typeof window !== "undefined") {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (yarnCleanupTimer) {
        clearTimeout(yarnCleanupTimer);
        yarnCleanupTimer = null;
      }
      if (typeof window !== "undefined") {
        window.removeEventListener("resize", syncSize);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerleave", onPointerLeave);
        window.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("contextmenu", onContextMenu);
        window.removeEventListener("keydown", onKeyDown);
      }
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
      if (canvas && canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
      if (menuHost && menuHost.parentNode) {
        menuHost.parentNode.removeChild(menuHost);
      }
      canvas = null;
      ctx = null;
      menuHost = null;
      menuShadow = null;
      menuEl = null;
      cat = null;
    },

    updateAppearance(patch = {}) {
      appearance = normalizeAppearance({ ...appearance, ...patch });
      if (cat) {
        cat.bodyType = appearance.bodyType;
        cat.moodMode = appearance.moodMode;
      }
      return { ...appearance };
    },

    setPaintDocument(doc) {
      paintDoc = doc ?? null;
    },

    setEnabled(next) {
      enabled = Boolean(next);
      ensureLoop();
    },

    setShowBones(next) {
      showBones = Boolean(next);
    },

    setMoodMode(mode) {
      return api.updateAppearance({ moodMode: mode });
    },

    setScale(scale) {
      return api.updateAppearance({ scale: clampCompanionScale(scale) });
    },

    setContextMenuMode(mode) {
      contextMenuMode = normalizeContextMenuMode(mode);
      return contextMenuMode;
    },

    setHiddenDomains(domains = []) {
      extraHiddenDomains = Array.isArray(domains) ? [...domains] : [];
      ensureLoop();
    },

    setAutoHideOnMeeting(next) {
      autoHideOnMeeting = Boolean(next);
      ensureLoop();
    },

    openContextMenuAt: (x, y, opts) => openMenuAt(x, y, opts),
    closeContextMenu: () => closeMenu(true),
    openPawPad: (x, y) => openPawPad(x, y),
    closePawPad: () => closePawPad(true),
    triggerHighFive: (x, y) => triggerHighFive(x, y),

    summonBox: () => summonToy("box"),
    summonButterfly: () => summonToy("butterfly"),
    tossYarn: () => summonToy("yarn"),
    summonToy,

    triggerAction(action, payload = null) {
      if (cat) triggerAction(cat, action, payload);
    },

    pet() {
      if (cat) triggerAction(cat, "purrTurn");
    },

    getStatus() {
      return {
        mounted,
        enabled,
        autoHidden: isAutoHiddenNow(),
        active: shouldRender(),
        contextMenuMode,
        menuOpen,
        pawPadOpen: Boolean(pawStage?.isOpen()),
        highFiveActive: Boolean(glassHighFive),
        appearance: { ...appearance },
        clip: cat?.clip ?? "idle",
        catPos: cat ? { x: Math.round(cat.x), y: Math.round(cat.y) } : null,
      };
    },
  };

  return api;
}
