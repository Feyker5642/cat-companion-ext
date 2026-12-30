// 管什麼：專業 2D 四視圖＋360° 活貓塗裝工作室主控制器（擴充 studio.html 與獨立網頁版 100% 共用同一份元件）。
// 誰呼叫：studioEntry.js（擴充獨立頁）與 webApp.js（免安裝網頁試玩頁）。
// 關鍵數值：三欄佈局（左畫筆調色／中 2D 四視圖畫布／右 360° 活貓與材質槽位）、支援 Ctrl+Z/Y 與 [ / ] 快捷鍵。

import { ACCESSORIES, COATS, COAT_LIST, EAR_STYLES, FACE_STYLES } from "../core/coats.js";
import { MATERIAL_LIST } from "../core/materials.js";
import { MAX_HISTORY, PaintDocument } from "../core/paintSystem.js";
import {
  MAX_SLOTS,
  deleteSlot,
  exportRecipeBundle,
  importRecipeBundle,
  loadState,
  saveSlot,
  saveState,
} from "../shared/storageAdapter.js";
import { createColorPicker } from "./colorPicker.js";
import { createIcon } from "./icons.js";
import { createPaintCanvasView } from "./paintCanvasView.js";
import { PREVIEW_DIRS, createPreviewStage360, renderStickerPngDataUrl } from "./previewStage360.js";

const VIEW_TABS = [
  { id: "front", label: "正面" },
  { id: "left", label: "左面" },
  { id: "right", label: "右面" },
  { id: "back", label: "背面" },
];

const BRUSHES = [
  { id: "fur", label: "毛絨筆", icon: "fur" },
  { id: "airbrush", label: "噴槍", icon: "airbrush" },
  { id: "solid", label: "色塊", icon: "solid" },
  { id: "tabby", label: "虎斑紋", icon: "tabby" },
  { id: "stamp", label: "印章", icon: "stamp" },
  { id: "eraser", label: "橡皮擦", icon: "eraser" },
];

const STAMPS = [
  { id: "heart", label: "愛心", icon: "heart" },
  { id: "star", label: "星星", icon: "star" },
  { id: "paw", label: "肉球", icon: "paw" },
  { id: "moon", label: "月亮", icon: "moon" },
  { id: "fish", label: "小魚", icon: "fish" },
];

const PREVIEW_ACTIONS = [
  { id: "idle", label: "待機" },
  { id: "run", label: "小跑" },
  { id: "sit", label: "坐下" },
  { id: "loaf", label: "貓咪麵包" },
  { id: "box", label: "鑽紙箱" },
  { id: "butterfly", label: "撲蝴蝶" },
];

const EAR_LABELS = { classic: "經典", plump: "圓潤", tall: "尖長" };
const FACE_LABELS = { star: "亮眼", ditto: "豆豆眼" };
const ACC_LABELS = { none: "無", bow: "小領結", glasses: "墨鏡", halo: "土星環", scarf: "小圍巾" };
const MAT_SHORT_LABELS = {
  plush: "短毛絨",
  velvet: "絲絨光",
  stardust: "星塵粉",
  knit: "毛線織",
  sticker: "純貼紙",
};

function el(tag, className = "", text = null) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== null) node.textContent = text;
  return node;
}

function makeIconBtn({ icon, label, title = "", className = "st-btn", pressed = false, onClick }) {
  const btn = el("button", className);
  btn.type = "button";
  if (title) btn.title = title;
  if (pressed) btn.setAttribute("aria-pressed", "true");
  if (icon) btn.appendChild(createIcon(icon, 15, "st-ico"));
  if (label) btn.appendChild(el("span", "st-btn-label", label));
  if (onClick) btn.addEventListener("click", onClick);
  return btn;
}

function downloadBlob(filename, blobOrDataUrl) {
  const a = document.createElement("a");
  a.download = filename;
  if (typeof blobOrDataUrl === "string") {
    a.href = blobOrDataUrl;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return;
  }
  const url = URL.createObjectURL(blobOrDataUrl);
  a.href = url;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function mountStudio(container, { mode = "extension", onApplied = null } = {}) {
  const initialState = await loadState();
  let appearance = { ...initialState.appearance };
  let savedSlots = [...initialState.savedSlots];
  let activeSlotId = initialState.activeSlotId;

  const paintDoc = new PaintDocument({ coatId: appearance.coat });
  if (initialState.paintData) {
    try {
      await paintDoc.importSerializedAsync(initialState.paintData);
    } catch {
      paintDoc.bakePresetToViews(appearance.coat, { recordHistory: false, markEdited: false });
    }
  }

  const toolState = {
    tool: "brush", // "brush" | "bucket" | "eyedropper"
    brush: "fur",
    stampId: "heart",
    bucketMode: "region", // "region" | "flood"
    color: "#EB8B38",
    size: 20,
    opacity: 0.92,
    mirror: true,
    lockSilhouette: true,
    showGuides: true,
    syncPreviewAngle: true,
  };

  let activeView = "front";
  let activePreviewAction = "idle";
  let statusResetTimer = null;

  container.replaceChildren();
  const root = el("div", `studio-shell studio-shell--${mode}`);

  // ===== 頂部極簡工作列（只在獨立擴充頁顯示完整標題列，網頁內嵌時保持輕量） =====
  const topbar = el("header", "st-topbar");
  const topLeft = el("div", "st-topbar-left");
  const brandTitle = el("h1", "st-brand-title", "貓咪塗裝工作室");
  const brandBadge = el("span", "st-brand-meta", mode === "extension" ? "四視圖 2D 畫板 · 360° 即時預覽" : "畫完即套用到本頁活貓");
  topLeft.append(brandTitle, brandBadge);

  const topRight = el("div", "st-topbar-right");
  const statusHint = el("span", "st-status-pill");
  statusHint.setAttribute("role", "status");
  statusHint.setAttribute("aria-live", "polite");
  const shortcutHint = el("span", "st-kbd-hint", "Ctrl+Z 復原  [ / ] 調筆刷");
  topRight.append(statusHint, shortcutHint);
  topbar.append(topLeft, topRight);

  const showStatus = (msg, tone = "ok") => {
    statusHint.textContent = msg;
    statusHint.className = `st-status-pill is-visible is-${tone}`;
    if (statusResetTimer) clearTimeout(statusResetTimer);
    statusResetTimer = setTimeout(() => {
      statusHint.classList.remove("is-visible");
    }, 2800);
  };

  // ===== 主三欄網格 =====
  const grid = el("div", "st-grid");

  // ---------- 左欄：畫筆、繪圖輔助、筆刷參數、調色盤 ----------
  const leftCol = el("aside", "st-panel st-col-left");
  leftCol.setAttribute("aria-label", "繪圖工具與調色盤");

  // 1. 6 種畫筆
  const brushSec = el("section", "st-group");
  brushSec.appendChild(el("div", "st-group-title", "畫筆工具"));
  const brushGrid = el("div", "st-brush-grid");
  const brushBtnMap = new Map();
  for (const b of BRUSHES) {
    const btn = makeIconBtn({
      icon: b.icon,
      label: b.label,
      className: "st-tool-btn",
      onClick: () => {
        toolState.tool = "brush";
        toolState.brush = b.id;
        syncToolButtons();
      },
    });
    brushBtnMap.set(b.id, btn);
    brushGrid.appendChild(btn);
  }
  brushSec.appendChild(brushGrid);

  // 印章子列（選中印章筆時原地展開）
  const stampRow = el("div", "st-sub-bar is-hidden");
  const stampBtnMap = new Map();
  for (const st of STAMPS) {
    const btn = makeIconBtn({
      icon: st.icon,
      label: st.label,
      className: "st-chip-btn",
      onClick: () => {
        toolState.stampId = st.id;
        syncToolButtons();
      },
    });
    stampBtnMap.set(st.id, btn);
    stampRow.appendChild(btn);
  }
  brushSec.appendChild(stampRow);

  // 2. 輔助工具（油漆桶 / 吸管 / 鏡像 / 鎖輪廓 / 線稿）
  const auxSec = el("section", "st-group");
  auxSec.appendChild(el("div", "st-group-title", "繪圖輔助"));
  const auxGrid = el("div", "st-aux-grid");
  const bucketBtn = makeIconBtn({
    icon: "bucket",
    label: "油漆桶",
    title: "油漆桶填色 (G)",
    className: "st-tool-btn",
    onClick: () => {
      toolState.tool = toolState.tool === "bucket" ? "brush" : "bucket";
      syncToolButtons();
    },
  });
  const eyedropperBtn = makeIconBtn({
    icon: "eyedropper",
    label: "吸管",
    title: "吸取畫布顏色 (I)",
    className: "st-tool-btn",
    onClick: () => {
      toolState.tool = toolState.tool === "eyedropper" ? "brush" : "eyedropper";
      syncToolButtons();
    },
  });
  auxGrid.append(bucketBtn, eyedropperBtn);
  auxSec.appendChild(auxGrid);

  // 油漆桶模式子切（填部位 / 填相鄰色）
  const bucketSub = el("div", "st-seg st-seg--compact is-hidden");
  const bucketRegionBtn = el("button", "st-seg-btn", "整填部位");
  bucketRegionBtn.type = "button";
  const bucketFloodBtn = el("button", "st-seg-btn", "填相鄰色");
  bucketFloodBtn.type = "button";
  bucketRegionBtn.addEventListener("click", () => {
    toolState.bucketMode = "region";
    syncToolButtons();
  });
  bucketFloodBtn.addEventListener("click", () => {
    toolState.bucketMode = "flood";
    syncToolButtons();
  });
  bucketSub.append(bucketRegionBtn, bucketFloodBtn);
  auxSec.appendChild(bucketSub);

  // 三顆輔助開關膠囊
  const toggleGrid = el("div", "st-toggle-list");
  const mirrorBtn = makeIconBtn({
    icon: "mirror",
    label: "左右對稱鏡像",
    className: "st-toggle-row",
    onClick: () => {
      toolState.mirror = !toolState.mirror;
      syncToolButtons();
      paintView.render();
    },
  });
  const lockBtn = makeIconBtn({
    icon: "lock",
    label: "鎖定輪廓不出界",
    className: "st-toggle-row",
    onClick: () => {
      toolState.lockSilhouette = !toolState.lockSilhouette;
      syncToolButtons();
    },
  });
  const guideBtn = makeIconBtn({
    icon: "guides",
    label: "顯示部位線稿",
    className: "st-toggle-row",
    onClick: () => {
      toolState.showGuides = !toolState.showGuides;
      syncToolButtons();
      paintView.render();
    },
  });
  for (const row of [mirrorBtn, lockBtn, guideBtn]) {
    row.appendChild(el("span", "st-toggle-dot"));
    toggleGrid.appendChild(row);
  }
  auxSec.appendChild(toggleGrid);

  // 3. 筆刷大小與不透明度
  const sliderSec = el("section", "st-group");
  const sizeHead = el("div", "st-slider-head");
  sizeHead.appendChild(el("span", "st-field-label", "筆刷大小"));
  const sizeMeta = el("div", "st-size-meta");
  const sizePreviewDot = el("span", "st-size-preview");
  const sizeVal = el("span", "st-num-readout", `${toolState.size} px`);
  sizeMeta.append(sizePreviewDot, sizeVal);
  sizeHead.appendChild(sizeMeta);

  const sizeRange = el("input", "st-range");
  sizeRange.type = "range";
  sizeRange.min = "4";
  sizeRange.max = "64";
  sizeRange.step = "1";
  sizeRange.value = String(toolState.size);
  sizeRange.setAttribute("aria-label", "筆刷大小");

  const opHead = el("div", "st-slider-head st-slider-head--spaced");
  opHead.appendChild(el("span", "st-field-label", "不透明度"));
  const opVal = el("span", "st-num-readout", `${Math.round(toolState.opacity * 100)}%`);
  opHead.appendChild(opVal);

  const opRange = el("input", "st-range");
  opRange.type = "range";
  opRange.min = "10";
  opRange.max = "100";
  opRange.step = "1";
  opRange.value = String(Math.round(toolState.opacity * 100));
  opRange.setAttribute("aria-label", "不透明度");

  const syncBrushSliders = () => {
    sizeRange.value = String(toolState.size);
    sizeVal.textContent = `${toolState.size} px`;
    const dotD = Math.max(5, Math.min(20, Math.round(toolState.size * 0.34)));
    sizePreviewDot.style.width = `${dotD}px`;
    sizePreviewDot.style.height = `${dotD}px`;
    sizePreviewDot.style.backgroundColor = toolState.brush === "eraser" ? "#86818F" : toolState.color;
    opRange.value = String(Math.round(toolState.opacity * 100));
    opVal.textContent = `${Math.round(toolState.opacity * 100)}%`;
  };

  sizeRange.addEventListener("input", () => {
    toolState.size = Number(sizeRange.value) || 18;
    syncBrushSliders();
    paintView.render();
  });
  opRange.addEventListener("input", () => {
    toolState.opacity = (Number(opRange.value) || 100) / 100;
    syncBrushSliders();
  });
  sliderSec.append(sizeHead, sizeRange, opHead, opRange);

  // 4. 調色盤
  const colorSec = el("section", "st-group");
  colorSec.appendChild(el("div", "st-group-title", "調色盤"));
  const colorMount = el("div");
  colorSec.appendChild(colorMount);
  const colorPicker = createColorPicker(colorMount, {
    initialColor: toolState.color,
    onChange: (hex) => {
      toolState.color = hex;
      if (toolState.tool === "eyedropper") {
        toolState.tool = "brush";
        syncToolButtons();
      }
      if (toolState.brush === "eraser") {
        toolState.brush = "fur";
        syncToolButtons();
      }
      syncBrushSliders();
    },
  });

  leftCol.append(brushSec, auxSec, sliderSec, colorSec);

  // ---------- 中欄：2D 四視圖平面畫布工作台 ----------
  const centerCol = el("main", "st-panel st-col-center");
  centerCol.setAttribute("aria-label", "2D 四視圖畫布");

  const canvasToolbar = el("div", "st-canvas-toolbar");

  // 四視圖分頁
  const viewTabsWrap = el("div", "st-view-tabs");
  viewTabsWrap.setAttribute("role", "tablist");
  const viewTabBtns = new Map();
  for (const vt of VIEW_TABS) {
    const btn = el("button", "st-view-tab", vt.label);
    btn.type = "button";
    btn.setAttribute("role", "tab");
    btn.dataset.view = vt.id;
    btn.addEventListener("click", () => {
      activeView = vt.id;
      paintView.setView(vt.id);
      syncViewTabs();
      if (toolState.syncPreviewAngle) {
        previewStage.focusView(vt.id);
      }
    });
    viewTabBtns.set(vt.id, btn);
    viewTabsWrap.appendChild(btn);
  }

  // 載入 8 花色底稿 ＋ Undo/Redo ＋ 清空本面
  const canvasActions = el("div", "st-canvas-actions");
  const presetSelect = el("select", "st-select");
  presetSelect.setAttribute("aria-label", "載入內建花色當底稿");
  const placeholderOpt = el("option", "", "套用花色底稿");
  placeholderOpt.value = "";
  presetSelect.appendChild(placeholderOpt);
  for (const c of COAT_LIST) {
    const opt = el("option", "", c.name);
    opt.value = c.id;
    presetSelect.appendChild(opt);
  }
  presetSelect.addEventListener("change", () => {
    const coatId = presetSelect.value;
    if (!coatId || !COATS[coatId]) return;
    appearance.coat = coatId;
    paintDoc.bakePresetToViews(coatId, { recordHistory: true, markEdited: false });
    paintView.render();
    syncHistoryButtons();
    presetSelect.value = "";
    showStatus(`已載入「${COATS[coatId].name}」為四視圖底稿`);
  });

  const undoBtn = makeIconBtn({
    icon: "undo",
    title: "復原 (Ctrl+Z)",
    className: "st-icon-btn",
    onClick: () => runUndo(),
  });
  const historyReadout = el("span", "st-history-count", `0/${MAX_HISTORY}`);
  const redoBtn = makeIconBtn({
    icon: "redo",
    title: "重做 (Ctrl+Y)",
    className: "st-icon-btn",
    onClick: () => runRedo(),
  });
  const clearViewBtn = makeIconBtn({
    icon: "clear",
    label: "清空本面",
    title: "還原目前視圖為底稿（可 Ctrl+Z 復原）",
    className: "st-ghost-btn",
    onClick: () => {
      paintDoc.resetView(activeView);
      paintView.render();
      syncHistoryButtons();
      showStatus("已還原目前視圖底稿");
    },
  });

  canvasActions.append(presetSelect, undoBtn, historyReadout, redoBtn, clearViewBtn);
  canvasToolbar.append(viewTabsWrap, canvasActions);

  // 2D 512×512 畫布容器
  const canvasFrame = el("div", "st-canvas-frame");
  const paintCanvas = el("canvas", "st-paint-canvas");
  paintCanvas.setAttribute("aria-label", "貓咪 2D 塗裝畫布");
  canvasFrame.appendChild(paintCanvas);

  // 畫布底部資訊列（懸停部位名稱 ＋ 視圖聯動預覽開關）
  const canvasFooter = el("div", "st-canvas-footer");
  const regionTag = el("span", "st-region-readout", "部位：移動至貓咪輪廓檢視");
  const linkAngleLabel = el("label", "st-inline-check");
  const linkAngleInput = el("input");
  linkAngleInput.type = "checkbox";
  linkAngleInput.checked = toolState.syncPreviewAngle;
  linkAngleInput.addEventListener("change", () => {
    toolState.syncPreviewAngle = linkAngleInput.checked;
  });
  linkAngleLabel.append(linkAngleInput, el("span", "", "切換視圖自動轉動右側貓咪"));
  canvasFooter.append(regionTag, linkAngleLabel);

  centerCol.append(canvasToolbar, canvasFrame, canvasFooter);

  // ---------- 右欄：360° 活貓預覽、材質、體型造型、槽位與儲存 ----------
  const rightCol = el("aside", "st-panel st-col-right");
  rightCol.setAttribute("aria-label", "360 度即時預覽與造型設定");

  // 1. 360° 互動舞台
  const stageSec = el("section", "st-group st-stage-sec");
  const stageHead = el("div", "st-stage-head");
  stageHead.appendChild(el("span", "st-group-title", "360° 活貓即時預覽"));
  const stageMeta = el("div", "st-stage-meta");
  const yawReadout = el("span", "st-num-readout", "76° 正面");
  const autoSpinBtn = makeIconBtn({
    icon: "rotate",
    label: "慢轉",
    title: "開啟或暫停 360° 自動慢轉",
    className: "st-mini-toggle",
    onClick: () => {
      const next = previewStage.setAutoRotate(!previewStage.isAutoRotating());
      autoSpinBtn.classList.toggle("is-active", next);
      autoSpinBtn.setAttribute("aria-pressed", String(next));
    },
  });
  stageMeta.append(yawReadout, autoSpinBtn);
  stageHead.appendChild(stageMeta);

  const stageWrap = el("div", "st-stage-wrap");
  const previewCanvas = el("canvas", "st-preview-canvas");
  previewCanvas.setAttribute("aria-label", "360 度活貓預覽舞台，左右拖曳可旋轉角度");
  const dragTip = el("span", "st-stage-tip", "左右拖曳旋轉 360°");
  stageWrap.append(previewCanvas, dragTip);

  // 8 方向快切列
  const dirBar = el("div", "st-dir-bar");
  for (const d of PREVIEW_DIRS) {
    const btn = el("button", "st-dir-btn", d.label);
    btn.type = "button";
    btn.addEventListener("click", () => {
      previewStage.setAutoRotate(false);
      autoSpinBtn.classList.remove("is-active");
      autoSpinBtn.setAttribute("aria-pressed", "false");
      previewStage.setYaw(d.yaw);
    });
    dirBar.appendChild(btn);
  }

  // 6 組即時試演動作鈕
  const actionBar = el("div", "st-action-grid");
  const actionBtnMap = new Map();
  for (const act of PREVIEW_ACTIONS) {
    const btn = el("button", "st-action-btn", act.label);
    btn.type = "button";
    btn.addEventListener("click", () => {
      activePreviewAction = act.id;
      previewStage.setAction(act.id);
      for (const [k, b] of actionBtnMap) {
        b.classList.toggle("is-active", k === activePreviewAction);
      }
    });
    actionBtnMap.set(act.id, btn);
    actionBar.appendChild(btn);
  }
  actionBtnMap.get("idle").classList.add("is-active");

  // 2. 5 種材質質感 ＋ 強度滑桿
  const matSec = el("section", "st-group");
  const matHead = el("div", "st-slider-head");
  matHead.appendChild(el("span", "st-group-title", "毛質紋理"));
  const matStrengthReadout = el("span", "st-num-readout", `${Math.round(appearance.materialStrength * 100)}%`);
  matHead.appendChild(matStrengthReadout);

  const matGrid = el("div", "st-mat-grid");
  const matBtnMap = new Map();
  for (const m of MATERIAL_LIST) {
    const btn = el("button", "st-pill-btn", MAT_SHORT_LABELS[m.id] || m.name);
    btn.type = "button";
    btn.title = m.description;
    btn.addEventListener("click", () => {
      appearance.material = m.id;
      syncAppearanceControls();
    });
    matBtnMap.set(m.id, btn);
    matGrid.appendChild(btn);
  }

  const matRange = el("input", "st-range");
  matRange.type = "range";
  matRange.min = "0";
  matRange.max = "100";
  matRange.step = "1";
  matRange.value = String(Math.round(appearance.materialStrength * 100));
  matRange.setAttribute("aria-label", "材質紋理強度");
  matRange.addEventListener("input", () => {
    appearance.materialStrength = Number(((Number(matRange.value) || 0) / 100).toFixed(2));
    matStrengthReadout.textContent = `${Math.round(appearance.materialStrength * 100)}%`;
  });
  matSec.append(matHead, matGrid, matRange);

  // 3. 體型、耳型、眼型、配件
  const styleSec = el("section", "st-group");
  styleSec.appendChild(el("div", "st-group-title", "體型與造型細節"));

  // 標準腿 / 短腿曼赤肯雙段鈕
  const bodySeg = el("div", "st-seg");
  const stdLegBtn = el("button", "st-seg-btn", "標準腿");
  stdLegBtn.type = "button";
  const munLegBtn = el("button", "st-seg-btn", "短腿曼赤肯");
  munLegBtn.type = "button";
  stdLegBtn.addEventListener("click", () => {
    appearance.bodyType = "standard";
    syncAppearanceControls();
  });
  munLegBtn.addEventListener("click", () => {
    appearance.bodyType = "munchkin";
    syncAppearanceControls();
  });
  bodySeg.append(stdLegBtn, munLegBtn);

  // 耳型 ＋ 眼型並排
  const earFaceRow = el("div", "st-pair-row");
  const earBox = el("div", "st-mini-group");
  earBox.appendChild(el("span", "st-field-label", "耳型"));
  const earSeg = el("div", "st-seg st-seg--compact");
  const earBtnMap = new Map();
  for (const id of EAR_STYLES) {
    const b = el("button", "st-seg-btn", EAR_LABELS[id]);
    b.type = "button";
    b.addEventListener("click", () => {
      appearance.earStyle = id;
      syncAppearanceControls();
    });
    earBtnMap.set(id, b);
    earSeg.appendChild(b);
  }
  earBox.appendChild(earSeg);

  const faceBox = el("div", "st-mini-group");
  faceBox.appendChild(el("span", "st-field-label", "眼型"));
  const faceSeg = el("div", "st-seg st-seg--compact");
  const faceBtnMap = new Map();
  for (const id of FACE_STYLES) {
    const b = el("button", "st-seg-btn", FACE_LABELS[id]);
    b.type = "button";
    b.addEventListener("click", () => {
      appearance.faceStyle = id;
      syncAppearanceControls();
    });
    faceBtnMap.set(id, b);
    faceSeg.appendChild(b);
  }
  faceBox.appendChild(faceSeg);
  earFaceRow.append(earBox, faceBox);

  // 配件
  const accBox = el("div", "st-mini-group");
  accBox.appendChild(el("span", "st-field-label", "配件"));
  const accRow = el("div", "st-acc-row");
  const accBtnMap = new Map();
  for (const id of ACCESSORIES) {
    const b = el("button", "st-pill-btn", ACC_LABELS[id]);
    b.type = "button";
    b.addEventListener("click", () => {
      appearance.accessory = id;
      syncAppearanceControls();
    });
    accBtnMap.set(id, b);
    accRow.appendChild(b);
  }
  accBox.appendChild(accRow);
  styleSec.append(bodySeg, earFaceRow, accBox);

  // 4. 暱稱、6 個自訂槽位與主要套用鈕
  const saveSec = el("section", "st-group st-save-sec");
  const nameRow = el("div", "st-name-row");
  const nameInput = el("input", "st-text-input");
  nameInput.type = "text";
  nameInput.maxLength = 20;
  nameInput.placeholder = "幫這隻貓取個名字";
  nameInput.value = appearance.name || "傑利";
  nameInput.setAttribute("aria-label", "貓咪暱稱");
  nameInput.addEventListener("input", () => {
    appearance.name = nameInput.value.trim() || "傑利";
  });

  const saveSlotBtn = makeIconBtn({
    icon: "plus",
    label: "存進槽位",
    title: `將目前外觀與塗裝存進自訂槽位（最多 ${MAX_SLOTS} 隻）`,
    className: "st-outline-btn",
    onClick: async () => {
      const paintData = paintDoc.hasCustomEdits ? paintDoc.exportSerialized("auto") : null;
      const cleanName = nameInput.value.trim() || "傑利";
      appearance.name = cleanName;
      const res = await saveSlot({
        id: activeSlotId,
        name: cleanName,
        appearance,
        paintData,
      });
      savedSlots = res.state.savedSlots;
      activeSlotId = res.slot.id;
      renderSlots();
      showStatus(`已存入槽位「${res.slot.name}」`);
      if (onApplied) onApplied(res.state);
    },
  });
  nameRow.append(nameInput, saveSlotBtn);

  const slotHeader = el("div", "st-slider-head");
  slotHeader.appendChild(el("span", "st-field-label", "自訂槽位"));
  const slotCounter = el("span", "st-num-readout", `0/${MAX_SLOTS}`);
  slotHeader.appendChild(slotCounter);
  const slotGrid = el("div", "st-slot-grid");

  // 唯一實心主 CTA 按鈕
  const applyPrimaryBtn = makeIconBtn({
    icon: "check",
    label: mode === "extension" ? "儲存並套用到全部網頁" : "儲存並套用到本頁活貓",
    className: "st-primary-btn",
    onClick: async () => {
      const paintData = paintDoc.hasCustomEdits ? paintDoc.exportSerialized("auto") : null;
      appearance.name = nameInput.value.trim() || "傑利";
      const next = await saveState({
        appearance,
        paintData,
        activeSlotId,
      });
      showStatus(mode === "extension" ? "已套用到全部瀏覽器分頁" : "已套用到本頁活貓");
      if (onApplied) onApplied(next);
    },
  });

  // 次要匯出／匯入／貼紙 PNG 列（純靜音幽靈按鈕，無技術術語堆砌）
  const ioRow = el("div", "st-io-row");
  const exportBtn = makeIconBtn({
    icon: "download",
    label: "匯出配方",
    className: "st-ghost-btn",
    onClick: () => {
      const paintData = paintDoc.hasCustomEdits ? paintDoc.exportSerialized("auto") : null;
      const text = exportRecipeBundle({ name: appearance.name, appearance, paintData });
      const safeName = (appearance.name || "cat").replace(/[^\w\u4e00-\u9fff-]+/g, "_");
      downloadBlob(`${safeName}-recipe.json`, new Blob([text], { type: "application/json;charset=utf-8" }));
      showStatus("已匯出貓咪配方檔");
    },
  });

  const fileInput = el("input");
  fileInput.type = "file";
  fileInput.accept = "application/json,.json";
  fileInput.className = "st-sr-input";
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const res = importRecipeBundle(text);
      if (!res.ok) {
        showStatus(res.error, "err");
        return;
      }
      appearance = { ...appearance, ...res.appearance };
      nameInput.value = appearance.name;
      activeSlotId = null;
      if (res.paintData) {
        await paintDoc.importSerializedAsync(res.paintData);
      } else {
        paintDoc.bakePresetToViews(appearance.coat, { recordHistory: false, markEdited: false });
      }
      syncAppearanceControls();
      paintView.render();
      syncHistoryButtons();
      renderSlots();
      showStatus(`已匯入「${appearance.name}」配方`);
    } catch {
      showStatus("讀取配方檔案失敗", "err");
    }
  });

  const importBtn = makeIconBtn({
    icon: "upload",
    label: "匯入配方",
    className: "st-ghost-btn",
    onClick: () => fileInput.click(),
  });

  const stickerBtn = makeIconBtn({
    icon: "image",
    label: "下載貼紙",
    className: "st-ghost-btn",
    onClick: () => {
      const dataUrl = renderStickerPngDataUrl(appearance, paintDoc);
      if (!dataUrl) return;
      const safeName = (appearance.name || "cat").replace(/[^\w\u4e00-\u9fff-]+/g, "_");
      downloadBlob(`${safeName}-sticker.png`, dataUrl);
      showStatus("已下載透明白邊貼紙圖檔");
    },
  });

  ioRow.append(exportBtn, importBtn, stickerBtn, fileInput);
  saveSec.append(nameRow, slotHeader, slotGrid, applyPrimaryBtn, ioRow);

  stageSec.append(stageHead, stageWrap, dirBar, actionBar);
  rightCol.append(stageSec, matSec, styleSec, saveSec);

  grid.append(leftCol, centerCol, rightCol);
  root.append(topbar, grid);
  container.appendChild(root);

  // ===== 掛載 2D 畫布與 360° 預覽舞台 =====
  const previewStage = createPreviewStage360(previewCanvas, {
    getAppearance: () => appearance,
    paintDoc,
    onYawChange: (_yaw, label) => {
      yawReadout.textContent = label;
    },
  });

  const paintView = createPaintCanvasView(paintCanvas, {
    paintDoc,
    getToolState: () => toolState,
    onStrokeLive: () => {
      // 360° 預覽每幀直接讀取 paintDoc.getViewCanvas(id, "render")，無需額外重建
    },
    onStrokeCommit: (_viewId, usedColor) => {
      if (usedColor) colorPicker.recordRecent(usedColor);
      syncHistoryButtons();
    },
    onColorPicked: (hex) => {
      toolState.color = hex;
      colorPicker.setColor(hex, true);
      colorPicker.recordRecent(hex);
      toolState.tool = "brush";
      if (toolState.brush === "eraser") toolState.brush = "fur";
      syncToolButtons();
      syncBrushSliders();
      showStatus(`已吸取顏色 ${hex}`);
    },
    onHoverRegion: (info) => {
      if (!info) {
        regionTag.textContent = "部位：移動至貓咪輪廓檢視";
        return;
      }
      regionTag.textContent = info.inside ? `部位：${info.label} · ${info.hex}` : "部位：輪廓外";
    },
  });

  // ===== 狀態同步輔助函式 =====
  function syncToolButtons() {
    for (const [id, btn] of brushBtnMap) {
      const active = toolState.tool === "brush" && toolState.brush === id;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    }
    stampRow.classList.toggle("is-hidden", !(toolState.tool === "brush" && toolState.brush === "stamp"));
    for (const [id, btn] of stampBtnMap) {
      btn.classList.toggle("is-active", toolState.stampId === id);
    }

    const isBucket = toolState.tool === "bucket";
    bucketBtn.classList.toggle("is-active", isBucket);
    bucketBtn.setAttribute("aria-pressed", String(isBucket));
    bucketSub.classList.toggle("is-hidden", !isBucket);
    bucketRegionBtn.classList.toggle("is-active", toolState.bucketMode === "region");
    bucketFloodBtn.classList.toggle("is-active", toolState.bucketMode === "flood");

    const isDropper = toolState.tool === "eyedropper";
    eyedropperBtn.classList.toggle("is-active", isDropper);
    eyedropperBtn.setAttribute("aria-pressed", String(isDropper));

    mirrorBtn.classList.toggle("is-active", toolState.mirror);
    mirrorBtn.setAttribute("aria-pressed", String(toolState.mirror));
    lockBtn.classList.toggle("is-active", toolState.lockSilhouette);
    lockBtn.setAttribute("aria-pressed", String(toolState.lockSilhouette));
    guideBtn.classList.toggle("is-active", toolState.showGuides);
    guideBtn.setAttribute("aria-pressed", String(toolState.showGuides));

    paintCanvas.style.cursor = toolState.tool === "brush" ? "none" : "crosshair";
  }

  function syncViewTabs() {
    for (const [id, btn] of viewTabBtns) {
      const sel = id === activeView;
      btn.classList.toggle("is-active", sel);
      btn.setAttribute("aria-selected", String(sel));
    }
  }

  function syncHistoryButtons() {
    const info = paintDoc.getHistoryInfo();
    undoBtn.disabled = info.undoCount === 0;
    redoBtn.disabled = info.redoCount === 0;
    historyReadout.textContent = `${info.undoCount}/${info.max}`;
  }

  function syncAppearanceControls() {
    for (const [id, btn] of matBtnMap) {
      btn.classList.toggle("is-active", appearance.material === id);
    }
    matRange.value = String(Math.round(appearance.materialStrength * 100));
    matStrengthReadout.textContent = `${Math.round(appearance.materialStrength * 100)}%`;

    stdLegBtn.classList.toggle("is-active", appearance.bodyType === "standard");
    munLegBtn.classList.toggle("is-active", appearance.bodyType === "munchkin");
    for (const [id, btn] of earBtnMap) btn.classList.toggle("is-active", appearance.earStyle === id);
    for (const [id, btn] of faceBtnMap) btn.classList.toggle("is-active", appearance.faceStyle === id);
    for (const [id, btn] of accBtnMap) btn.classList.toggle("is-active", appearance.accessory === id);
  }

  function renderSlots() {
    slotCounter.textContent = `${savedSlots.length}/${MAX_SLOTS}`;
    slotGrid.replaceChildren();
    for (let i = 0; i < MAX_SLOTS; i += 1) {
      const slot = savedSlots[i];
      if (!slot) {
        const emptyBtn = el("button", "st-slot st-slot--empty", `空槽位 ${i + 1}`);
        emptyBtn.type = "button";
        emptyBtn.addEventListener("click", async () => {
          const paintData = paintDoc.hasCustomEdits ? paintDoc.exportSerialized("auto") : null;
          const cleanName = nameInput.value.trim() || `自訂貓 ${i + 1}`;
          appearance.name = cleanName;
          const res = await saveSlot({ id: null, name: cleanName, appearance, paintData });
          savedSlots = res.state.savedSlots;
          activeSlotId = res.slot.id;
          renderSlots();
          showStatus(`已存入新槽位「${res.slot.name}」`);
          if (onApplied) onApplied(res.state);
        });
        slotGrid.appendChild(emptyBtn);
        continue;
      }

      const item = el("div", `st-slot ${slot.id === activeSlotId ? "is-active" : ""}`);
      const loadBtn = el("button", "st-slot-load");
      loadBtn.type = "button";
      const coat = COATS[slot.appearance?.coat] || COATS.jerry_blue;
      const dot = el("span", "st-slot-dot");
      dot.style.backgroundColor = coat.swatch;
      loadBtn.append(dot, el("span", "st-slot-name", slot.name));
      loadBtn.addEventListener("click", async () => {
        appearance = { ...appearance, ...slot.appearance };
        activeSlotId = slot.id;
        nameInput.value = slot.name;
        if (slot.paintData) {
          await paintDoc.importSerializedAsync(slot.paintData);
        } else {
          paintDoc.bakePresetToViews(appearance.coat, { recordHistory: false, markEdited: false });
        }
        syncAppearanceControls();
        paintView.render();
        syncHistoryButtons();
        renderSlots();
        showStatus(`已載入槽位「${slot.name}」`);
      });

      const delBtn = makeIconBtn({
        icon: "close",
        title: `刪除槽位 ${slot.name}`,
        className: "st-slot-del",
        onClick: async (e) => {
          e.stopPropagation();
          const next = await deleteSlot(slot.id);
          savedSlots = next.savedSlots;
          activeSlotId = next.activeSlotId;
          renderSlots();
          showStatus(`已移除槽位「${slot.name}」`);
        },
      });

      item.append(loadBtn, delBtn);
      slotGrid.appendChild(item);
    }
  }

  function runUndo() {
    if (!paintDoc.undo()) return;
    paintDoc.hasCustomEdits = paintDoc.getHistoryInfo().undoCount > 0;
    paintView.render();
    syncHistoryButtons();
  }

  function runRedo() {
    if (!paintDoc.redo()) return;
    paintDoc.hasCustomEdits = true;
    paintView.render();
    syncHistoryButtons();
  }

  // 全域工作室快捷鍵（輸入框內自動略過，絕不干擾打字）
  const onKeyDown = (e) => {
    const tag = (e.target?.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    const key = String(e.key || "").toLowerCase();
    if ((e.ctrlKey || e.metaKey) && key === "z") {
      e.preventDefault();
      if (e.shiftKey) runRedo();
      else runUndo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && key === "y") {
      e.preventDefault();
      runRedo();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (key === "[") {
      toolState.size = Math.max(4, toolState.size - 4);
      syncBrushSliders();
      paintView.render();
    } else if (key === "]") {
      toolState.size = Math.min(64, toolState.size + 4);
      syncBrushSliders();
      paintView.render();
    } else if (key === "i") {
      toolState.tool = "eyedropper";
      syncToolButtons();
    } else if (key === "g") {
      toolState.tool = "bucket";
      syncToolButtons();
    } else if (key === "e") {
      toolState.tool = "brush";
      toolState.brush = "eraser";
      syncToolButtons();
    } else if (key === "b") {
      toolState.tool = "brush";
      if (toolState.brush === "eraser") toolState.brush = "fur";
      syncToolButtons();
    }
  };
  window.addEventListener("keydown", onKeyDown);

  // 初始化 UI 狀態
  syncToolButtons();
  syncBrushSliders();
  syncViewTabs();
  syncHistoryButtons();
  syncAppearanceControls();
  renderSlots();
  paintView.setView(activeView);

  return {
    async syncFromState(nextState) {
      if (!nextState) return;
      appearance = { ...nextState.appearance };
      savedSlots = [...nextState.savedSlots];
      activeSlotId = nextState.activeSlotId;
      nameInput.value = appearance.name || "傑利";
      if (nextState.paintData) {
        await paintDoc.importSerializedAsync(nextState.paintData);
      } else {
        paintDoc.bakePresetToViews(appearance.coat, { recordHistory: false, markEdited: false });
      }
      syncAppearanceControls();
      paintView.render();
      syncHistoryButtons();
      renderSlots();
    },
    destroy() {
      window.removeEventListener("keydown", onKeyDown);
      previewStage.destroy();
    },
  };
}
