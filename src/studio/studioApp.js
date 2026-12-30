// 管什麼：貓咪塗裝工作室 v1.1 主控制器（頂部 3 模式漸進揭露：造型搭配／自由塗色／收藏與分享 ＋ 右側大 360° 活貓舞台，零資訊爆炸）。
// 誰呼叫：studioEntry.js（擴充獨立頁）與 webApp.js（免安裝網頁試玩頁）。
// 關鍵數值：預設開啟「造型搭配」清爽首頁；「自由塗色」採 64px 細長左工具條＋浮動色輪彈層＋動態 1 行筆刷列；「收藏與分享」具真實貓咪縮圖。

import { ACCESSORIES, COATS, COAT_LIST, EAR_STYLES, FACE_STYLES, FACE_STYLE_LIST, FACE_STYLE_META } from "../core/coats.js";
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
import { createEyeStyleIcon, createIcon } from "./icons.js";
import { createPaintCanvasView } from "./paintCanvasView.js";
import { createPreviewStage360, renderCatThumbnailDataUrl, renderStickerPngDataUrl } from "./previewStage360.js";

const MODE_TABS = [
  { id: "style", label: "造型搭配", icon: "style" },
  { id: "paint", label: "自由塗色", icon: "paint" },
  { id: "collection", label: "收藏與分享", icon: "collection" },
];

const VIEW_TABS = [
  { id: "front", label: "正面" },
  { id: "left", label: "左面" },
  { id: "right", label: "右面" },
  { id: "back", label: "背面" },
];

const RAIL_TOOLS = [
  { id: "fur", kind: "brush", label: "毛絨", icon: "fur", title: "蓬鬆毛絨筆 (B)" },
  { id: "airbrush", kind: "brush", label: "噴槍", icon: "airbrush", title: "柔霧噴槍" },
  { id: "solid", kind: "brush", label: "色塊", icon: "solid", title: "俐落色塊筆" },
  { id: "tabby", kind: "brush", label: "虎斑", icon: "tabby", title: "三線虎斑紋筆" },
  { id: "stamp", kind: "brush", label: "印章", icon: "stamp", title: "可愛圖案印章" },
  { id: "bucket", kind: "bucket", label: "填色", icon: "bucket", title: "油漆桶填色 (G)" },
  { id: "eyedropper", kind: "eyedropper", label: "吸管", icon: "eyedropper", title: "吸取畫布顏色 (I)" },
  { id: "eraser", kind: "brush", label: "橡皮", icon: "eraser", title: "還原底色橡皮擦 (E)" },
];

const STAMPS = [
  { id: "heart", label: "愛心", icon: "heart" },
  { id: "star", label: "星星", icon: "star" },
  { id: "paw", label: "肉球", icon: "paw" },
  { id: "moon", label: "月亮", icon: "moon" },
  { id: "fish", label: "小魚", icon: "fish" },
];

const QUICK_COLORS = [
  { hex: "#6E7E91", label: "藍灰" },
  { hex: "#EB8B38", label: "暖橘" },
  { hex: "#F279A8", label: "蜜桃粉" },
  { hex: "#FACC15", label: "亮金黃" },
  { hex: "#1B1E28", label: "曜石黑" },
  { hex: "#FFFDF7", label: "奶油白" },
];

const PREVIEW_ACTIONS = [
  { id: "idle", label: "待機" },
  { id: "run", label: "小跑" },
  { id: "sit", label: "坐下" },
  { id: "box", label: "紙箱" },
  { id: "butterfly", label: "蝴蝶" },
];

const EAR_LABELS = { classic: "經典", plump: "圓潤", tall: "尖長" };
const ACC_LABELS = { none: "無", bow: "小領結", glasses: "墨鏡", halo: "土星環", scarf: "小圍巾" };

function el(tag, className = "", text = null) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== null) node.textContent = text;
  return node;
}

function makeIconBtn({ icon, label, title = "", className = "st-btn", iconSize = 15, pressed = false, onClick }) {
  const btn = el("button", className);
  btn.type = "button";
  if (title) btn.title = title;
  if (pressed) btn.setAttribute("aria-pressed", "true");
  if (icon) btn.appendChild(createIcon(icon, iconSize, "st-ico"));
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
  };

  let activeTab = "style"; // "style" | "paint" | "collection"
  let activeView = "front";
  let activePreviewAction = "idle";
  let colorPopoverOpen = false;
  let statusResetTimer = null;

  container.replaceChildren();
  const root = el("div", `studio-shell studio-shell--${mode}`);

  // ===== 頂部極簡導覽列：品牌標題 ＋ 3 模式藥丸切換 ＋ 狀態回報 =====
  const topbar = el("header", "st-topbar");
  const topLeft = el("div", "st-topbar-left");
  topLeft.appendChild(el("h1", "st-brand-title", "貓咪塗裝工作室"));

  const modeTabsWrap = el("nav", "st-mode-tabs");
  modeTabsWrap.setAttribute("role", "tablist");
  modeTabsWrap.setAttribute("aria-label", "工作室模式");
  const modeTabBtns = new Map();
  for (const tab of MODE_TABS) {
    const btn = makeIconBtn({
      icon: tab.icon,
      label: tab.label,
      className: "st-mode-tab",
      iconSize: 15,
      onClick: () => setActiveTab(tab.id),
    });
    btn.setAttribute("role", "tab");
    btn.dataset.tab = tab.id;
    modeTabBtns.set(tab.id, btn);
    modeTabsWrap.appendChild(btn);
  }

  const topRight = el("div", "st-topbar-right");
  const statusHint = el("span", "st-status-pill");
  statusHint.setAttribute("role", "status");
  statusHint.setAttribute("aria-live", "polite");
  const shortcutHint = el("span", "st-kbd-hint is-hidden", "Ctrl+Z 復原  [ / ] 調刷");
  topRight.append(statusHint, shortcutHint);
  topbar.append(topLeft, modeTabsWrap, topRight);

  const showStatus = (msg, tone = "ok") => {
    statusHint.textContent = msg;
    statusHint.className = `st-status-pill is-visible is-${tone}`;
    if (statusResetTimer) clearTimeout(statusResetTimer);
    statusResetTimer = setTimeout(() => {
      statusHint.classList.remove("is-visible");
    }, 2600);
  };

  // ===== 主兩大平衡工作區：左／中焦點工作區 ＋ 右側大活貓舞台 =====
  const workspace = el("div", "st-workspace");

  // ---------- 左／中焦點工作區（每次只露當前分頁焦點） ----------
  const focusPanel = el("main", "st-panel st-focus-panel");

  // === 分頁 1：造型搭配（預設首頁，超乾淨零壓力，10 秒調出命定貓！） ===
  const stylePane = el("div", "st-pane st-pane--style");
  stylePane.dataset.pane = "style";

  // 1-1. 8 款精選花色卡（附即時縮圖預覽）
  const coatSec = el("section", "st-sec");
  const coatHead = el("div", "st-sec-head");
  coatHead.appendChild(el("span", "st-sec-title", "精選花色"));
  const activeCoatLabel = el("span", "st-sec-value", COATS[appearance.coat]?.name || "藍灰傑利");
  coatHead.appendChild(activeCoatLabel);

  const coatGrid = el("div", "st-coat-grid");
  const coatCardMap = new Map();
  for (const coat of COAT_LIST) {
    const card = el("button", "st-coat-card");
    card.type = "button";
    card.dataset.coat = coat.id;
    card.title = `${coat.name} — ${coat.tagline}`;

    const thumbBox = el("span", "st-coat-thumb");
    const img = document.createElement("img");
    img.alt = "";
    img.className = "st-coat-img";
    img.src = renderCatThumbnailDataUrl(
      {
        coat: coat.id,
        bodyType: "munchkin",
        material: "short_fur",
        materialStrength: 0.5,
        earStyle: "classic",
        faceStyle: "star",
        accessory: "none",
        paintEnabled: false,
      },
      null,
      { size: 112, yaw: Math.PI * 0.36 },
    );
    thumbBox.appendChild(img);

    const nameSpan = el("span", "st-coat-name", coat.name);
    card.append(thumbBox, nameSpan);
    card.addEventListener("click", () => {
      appearance.coat = coat.id;
      appearance.name = coat.name;
      nameInput.value = coat.name;
      activeSlotId = null;
      paintDoc.bakePresetToViews(coat.id, { recordHistory: true, markEdited: false });
      paintView.render();
      syncHistoryButtons();
      syncAppearanceControls();
      renderSlots();
    });
    coatCardMap.set(coat.id, card);
    coatGrid.appendChild(card);
  }
  coatSec.append(coatHead, coatGrid);

  // 1-2. 6 款眼型圖示鈕
  const eyeSec = el("section", "st-sec");
  const eyeHead = el("div", "st-sec-head");
  eyeHead.appendChild(el("span", "st-sec-title", "眼型表情"));
  const activeEyeLabel = el("span", "st-sec-value", FACE_STYLE_META[appearance.faceStyle]?.name || "經典亮眼");
  eyeHead.appendChild(activeEyeLabel);

  const eyeGrid = el("div", "st-eye-grid");
  const faceBtnMap = new Map();
  for (const item of FACE_STYLE_LIST) {
    const btn = el("button", "st-eye-card");
    btn.type = "button";
    btn.dataset.face = item.id;
    btn.title = `${item.name} — ${item.hint}`;
    btn.append(createEyeStyleIcon(item.id, 34, "st-eye-svg"), el("span", "st-eye-name", item.name));
    btn.addEventListener("click", () => {
      appearance.faceStyle = item.id;
      syncAppearanceControls();
    });
    faceBtnMap.set(item.id, btn);
    eyeGrid.appendChild(btn);
  }
  eyeSec.append(eyeHead, eyeGrid);

  // 1-3. 5 款毛長與手感 ＋ 單一強度滑桿
  const matSec = el("section", "st-sec");
  const matHead = el("div", "st-sec-head");
  matHead.appendChild(el("span", "st-sec-title", "毛長與質感"));
  const matStrengthReadout = el("span", "st-num-readout", `${Math.round(appearance.materialStrength * 100)}%`);
  matHead.appendChild(matStrengthReadout);

  const matGrid = el("div", "st-mat-row");
  const matBtnMap = new Map();
  for (const m of MATERIAL_LIST) {
    const btn = el("button", "st-pill-btn", m.name);
    btn.type = "button";
    btn.dataset.material = m.id;
    btn.title = m.description;
    btn.addEventListener("click", () => {
      appearance.material = m.id;
      appearance.materialStrength = m.defaultStrength;
      syncAppearanceControls();
    });
    matBtnMap.set(m.id, btn);
    matGrid.appendChild(btn);
  }

  const matSliderRow = el("div", "st-slider-inline");
  matSliderRow.appendChild(el("span", "st-field-muted", "質感強度"));
  const matRange = el("input", "st-range");
  matRange.type = "range";
  matRange.min = "15";
  matRange.max = "100";
  matRange.step = "1";
  matRange.value = String(Math.round(appearance.materialStrength * 100));
  matRange.setAttribute("aria-label", "毛質紋理強度");
  matRange.addEventListener("input", () => {
    appearance.materialStrength = Number(((Number(matRange.value) || 0) / 100).toFixed(2));
    matStrengthReadout.textContent = `${Math.round(appearance.materialStrength * 100)}%`;
  });
  matSliderRow.appendChild(matRange);
  matSec.append(matHead, matGrid, matSliderRow);

  // 1-4. 體型、耳型與配件（兩行極簡整齊對齊）
  const detailSec = el("section", "st-sec");
  const pairRow = el("div", "st-detail-pair");

  const bodyCol = el("div", "st-detail-col");
  bodyCol.appendChild(el("span", "st-sec-title", "體型"));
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
  bodyCol.appendChild(bodySeg);

  const earCol = el("div", "st-detail-col");
  earCol.appendChild(el("span", "st-sec-title", "耳型"));
  const earSeg = el("div", "st-seg");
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
  earCol.appendChild(earSeg);
  pairRow.append(bodyCol, earCol);

  const accCol = el("div", "st-detail-col st-detail-col--acc");
  accCol.appendChild(el("span", "st-sec-title", "配件"));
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
  accCol.appendChild(accRow);
  detailSec.append(pairRow, accCol);

  stylePane.append(coatSec, eyeSec, matSec, detailSec);

  // === 分頁 2：自由塗色（極簡細長左工具條 64px ＋ 奶油紙萌貓塗色本主角 ＋ 底部 1 行色球與動態筆刷列） ===
  const paintPane = el("div", "st-pane st-pane--paint is-hidden");
  paintPane.dataset.pane = "paint";

  const paintShell = el("div", "st-paint-shell");

  // 2-1. 極簡 64px 左側細長工具條（俐落圖示＋2 字短名）
  const toolRail = el("div", "st-tool-rail");
  toolRail.setAttribute("role", "toolbar");
  toolRail.setAttribute("aria-label", "繪圖工具");
  const railBtnMap = new Map();
  for (const t of RAIL_TOOLS) {
    const btn = el("button", "st-rail-btn");
    btn.type = "button";
    btn.title = t.title;
    btn.dataset.toolId = t.id;
    btn.append(createIcon(t.icon, 16, "st-ico"), el("span", "st-rail-label", t.label));
    btn.addEventListener("click", () => {
      if (t.kind === "brush") {
        toolState.tool = "brush";
        toolState.brush = t.id;
      } else {
        toolState.tool = t.kind;
      }
      syncToolButtons();
      syncBrushSliders();
    });
    railBtnMap.set(t.id, btn);
    toolRail.appendChild(btn);
  }

  // 2-2. 主塗色畫布區
  const paintMain = el("div", "st-paint-main");

  // 畫布頂部極簡 1 行：正面｜左面｜右面｜背面 ＋ 底稿▾ ＋ ↩/↪ ＋ 清空
  const canvasBar = el("div", "st-canvas-bar");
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
      previewStage.focusView(vt.id);
    });
    viewTabBtns.set(vt.id, btn);
    viewTabsWrap.appendChild(btn);
  }

  const canvasActions = el("div", "st-canvas-actions");
  const presetSelect = el("select", "st-select");
  presetSelect.setAttribute("aria-label", "切換花色底稿");
  const placeholderOpt = el("option", "", "底稿");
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
    syncAppearanceControls();
    presetSelect.value = "";
    showStatus(`已套用「${COATS[coatId].name}」為四視圖底稿`);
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
    label: "清空",
    title: "還原目前視圖為底稿（可 Ctrl+Z 復原）",
    className: "st-ghost-btn",
    onClick: () => {
      paintDoc.resetView(activeView);
      paintView.render();
      syncHistoryButtons();
      showStatus("已清空目前畫布回底稿");
    },
  });

  canvasActions.append(presetSelect, undoBtn, historyReadout, redoBtn, clearViewBtn);
  canvasBar.append(viewTabsWrap, canvasActions);

  // 奶油繪圖紙萌貓 2D 畫布主角
  const canvasFrame = el("div", "st-canvas-frame");
  const paintCanvas = el("canvas", "st-paint-canvas");
  paintCanvas.setAttribute("aria-label", "貓咪 2D 塗色本畫布");
  canvasFrame.appendChild(paintCanvas);

  // 底部 1 行浮動整合列：大圓色球＋6 快速色點 ＋ 動態筆刷／印章／油漆桶選項
  const paintDock = el("div", "st-paint-dock");

  // 色球與浮動專業色輪彈出層
  const colorTriggerWrap = el("div", "st-dock-color");
  const colorOrbBtn = el("button", "st-color-orb");
  colorOrbBtn.type = "button";
  colorOrbBtn.title = "展開專業色輪與色票";
  colorOrbBtn.setAttribute("aria-label", "展開色輪調色盤");
  colorOrbBtn.setAttribute("aria-expanded", "false");
  const colorOrbFill = el("span", "st-color-orb-fill");
  colorOrbFill.style.backgroundColor = toolState.color;
  colorOrbBtn.appendChild(colorOrbFill);

  const colorPopover = el("div", "st-color-popover is-hidden");
  colorPopover.setAttribute("role", "dialog");
  colorPopover.setAttribute("aria-label", "專業調色盤");
  const popHead = el("div", "st-popover-head");
  popHead.appendChild(el("span", "st-popover-title", "調色盤"));
  const popCloseBtn = makeIconBtn({
    icon: "close",
    title: "收起調色盤",
    className: "st-popover-close",
    iconSize: 13,
    onClick: () => setColorPopover(false),
  });
  popHead.appendChild(popCloseBtn);
  const colorPickerMount = el("div");
  colorPopover.append(popHead, colorPickerMount);

  const setColorPopover = (open) => {
    colorPopoverOpen = Boolean(open);
    colorPopover.classList.toggle("is-hidden", !colorPopoverOpen);
    colorOrbBtn.setAttribute("aria-expanded", String(colorPopoverOpen));
    colorOrbBtn.classList.toggle("is-open", colorPopoverOpen);
  };

  colorOrbBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    setColorPopover(!colorPopoverOpen);
  });

  // 6 顆快速常用色點
  const quickDotRow = el("div", "st-quick-dots");
  const quickDotBtns = [];
  for (const qc of QUICK_COLORS) {
    const dot = el("button", "st-quick-dot");
    dot.type = "button";
    dot.style.backgroundColor = qc.hex;
    dot.title = `${qc.label} (${qc.hex})`;
    dot.setAttribute("aria-label", qc.label);
    dot.dataset.hex = qc.hex;
    dot.addEventListener("click", () => {
      colorPicker.setColor(qc.hex, false);
    });
    quickDotRow.appendChild(dot);
    quickDotBtns.push(dot);
  }
  colorTriggerWrap.append(colorOrbBtn, quickDotRow, colorPopover);

  const colorPicker = createColorPicker(colorPickerMount, {
    initialColor: toolState.color,
    onChange: (hex) => {
      toolState.color = hex;
      colorOrbFill.style.backgroundColor = hex;
      for (const dot of quickDotBtns) {
        dot.classList.toggle("is-active", dot.dataset.hex === hex);
      }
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

  // 右半部動態筆刷／輔助條（依當前選中工具精準切換，絕不堆疊無關控件）
  const dockContext = el("div", "st-dock-context");

  // 大小滑桿（畫筆與印章共用）
  const sizeWrap = el("label", "st-dock-slider");
  sizeWrap.appendChild(el("span", "st-dock-lbl", "大小"));
  const sizeRange = el("input", "st-range st-range--compact");
  sizeRange.type = "range";
  sizeRange.min = "4";
  sizeRange.max = "64";
  sizeRange.step = "1";
  sizeRange.value = String(toolState.size);
  sizeRange.setAttribute("aria-label", "筆刷大小");
  const sizeVal = el("span", "st-dock-num", `${toolState.size}`);
  sizeWrap.append(sizeRange, sizeVal);

  // 不透明度滑桿（畫筆與油漆桶共用）
  const opWrap = el("label", "st-dock-slider");
  opWrap.appendChild(el("span", "st-dock-lbl", "不透"));
  const opRange = el("input", "st-range st-range--compact");
  opRange.type = "range";
  opRange.min = "10";
  opRange.max = "100";
  opRange.step = "1";
  opRange.value = String(Math.round(toolState.opacity * 100));
  opRange.setAttribute("aria-label", "不透明度");
  const opVal = el("span", "st-dock-num", `${Math.round(toolState.opacity * 100)}%`);
  opWrap.append(opRange, opVal);

  // 印章 5 圖案切換組（只在選中「印章」時出現）
  const stampGroup = el("div", "st-dock-stamps is-hidden");
  const stampBtnMap = new Map();
  for (const st of STAMPS) {
    const btn = makeIconBtn({
      icon: st.icon,
      label: st.label,
      className: "st-chip-btn",
      iconSize: 13,
      onClick: () => {
        toolState.stampId = st.id;
        syncToolButtons();
      },
    });
    stampBtnMap.set(st.id, btn);
    stampGroup.appendChild(btn);
  }

  // 油漆桶模式切換組（只在選中「填色」時出現）
  const bucketGroup = el("div", "st-seg st-seg--dock is-hidden");
  const bucketRegionBtn = el("button", "st-seg-btn", "填部位");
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
  bucketGroup.append(bucketRegionBtn, bucketFloodBtn);

  // 吸管提示字（只在選中「吸管」時出現）
  const dropperReadout = el("span", "st-dock-hint is-hidden", "點擊畫布任意處吸取毛色");

  // 2 顆精簡輔助小開關（對稱 / 鎖框）＋ 低調線稿切換鈕
  const auxToggles = el("div", "st-dock-toggles");
  const mirrorBtn = makeIconBtn({
    icon: "mirror",
    label: "對稱",
    title: "左右對稱鏡像繪製",
    className: "st-mini-chip",
    iconSize: 13,
    onClick: () => {
      toolState.mirror = !toolState.mirror;
      syncToolButtons();
      paintView.render();
    },
  });
  const lockBtn = makeIconBtn({
    icon: "lock",
    label: "鎖框",
    title: "鎖定輪廓不出界",
    className: "st-mini-chip",
    iconSize: 13,
    onClick: () => {
      toolState.lockSilhouette = !toolState.lockSilhouette;
      syncToolButtons();
    },
  });
  const guideBtn = makeIconBtn({
    icon: "guides",
    title: "顯示或隱藏暖褐線稿",
    className: "st-mini-chip st-mini-chip--icon",
    iconSize: 13,
    onClick: () => {
      toolState.showGuides = !toolState.showGuides;
      syncToolButtons();
      paintView.render();
    },
  });
  auxToggles.append(mirrorBtn, lockBtn, guideBtn);

  const syncBrushSliders = () => {
    sizeRange.value = String(toolState.size);
    sizeVal.textContent = `${toolState.size}`;
    opRange.value = String(Math.round(toolState.opacity * 100));
    opVal.textContent = `${Math.round(toolState.opacity * 100)}%`;
    colorOrbFill.style.backgroundColor = toolState.color;
    for (const dot of quickDotBtns) {
      dot.classList.toggle("is-active", dot.dataset.hex === toolState.color);
    }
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

  dockContext.append(stampGroup, bucketGroup, dropperReadout, sizeWrap, opWrap, auxToggles);
  paintDock.append(colorTriggerWrap, dockContext);

  paintMain.append(canvasBar, canvasFrame, paintDock);
  paintShell.append(toolRail, paintMain);
  paintPane.appendChild(paintShell);

  // === 分頁 3：收藏與分享（取名、6 真實縮圖槽位、匯出入配方、下載 512×512 透明貼紙） ===
  const collectionPane = el("div", "st-pane st-pane--collection is-hidden");
  collectionPane.dataset.pane = "collection";

  const nameSec = el("section", "st-sec");
  nameSec.appendChild(el("div", "st-sec-title", "幫貓咪取名並收藏"));
  const nameRow = el("div", "st-name-row");
  const nameInput = el("input", "st-text-input");
  nameInput.type = "text";
  nameInput.maxLength = 20;
  nameInput.placeholder = "輸入貓咪暱稱（例：布丁、小傑利）";
  nameInput.value = appearance.name || "傑利";
  nameInput.setAttribute("aria-label", "貓咪暱稱");
  nameInput.addEventListener("input", () => {
    appearance.name = nameInput.value.trim() || "傑利";
  });

  const saveSlotBtn = makeIconBtn({
    icon: "plus",
    label: "存進槽位",
    title: `將目前造型與塗裝存進自訂槽位（最多 ${MAX_SLOTS} 隻）`,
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
      await renderSlots();
      showStatus(`已收藏「${res.slot.name}」`);
      if (onApplied) onApplied(res.state);
    },
  });
  nameRow.append(nameInput, saveSlotBtn);
  nameSec.appendChild(nameRow);

  const slotsSec = el("section", "st-sec");
  const slotHead = el("div", "st-sec-head");
  slotHead.appendChild(el("span", "st-sec-title", "我的貓咪槽位"));
  const slotCounter = el("span", "st-num-readout", `0/${MAX_SLOTS}`);
  slotHead.appendChild(slotCounter);
  const slotGrid = el("div", "st-slot-grid");
  slotsSec.append(slotHead, slotGrid);

  const shareSec = el("section", "st-sec");
  shareSec.appendChild(el("div", "st-sec-title", "配方分享與貼紙下載"));
  const ioRow = el("div", "st-io-grid");

  const exportBtn = makeIconBtn({
    icon: "download",
    label: "匯出配方卡",
    title: "下載 .json 外觀與塗裝配方檔",
    className: "st-share-btn",
    onClick: () => {
      const paintData = paintDoc.hasCustomEdits ? paintDoc.exportSerialized("auto") : null;
      const text = exportRecipeBundle({ name: appearance.name, appearance, paintData });
      const safeName = (appearance.name || "cat").replace(/[^\w\u4e00-\u9fff-]+/g, "_");
      downloadBlob(`${safeName}-recipe.json`, new Blob([text], { type: "application/json;charset=utf-8" }));
      showStatus("已匯出貓咪配方卡");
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
      await renderSlots();
      showStatus(`已載入「${appearance.name}」配方`);
    } catch {
      showStatus("讀取配方檔案失敗", "err");
    }
  });

  const importBtn = makeIconBtn({
    icon: "upload",
    label: "匯入配方卡",
    title: "從 .json 檔案載入好友分享的貓咪",
    className: "st-share-btn",
    onClick: () => fileInput.click(),
  });

  const stickerBtn = makeIconBtn({
    icon: "image",
    label: "下載透明貼紙",
    title: "下載 512×512 透明底純白刀模 PNG 貼紙",
    className: "st-share-btn",
    onClick: () => {
      const dataUrl = renderStickerPngDataUrl(appearance, paintDoc);
      if (!dataUrl) return;
      const safeName = (appearance.name || "cat").replace(/[^\w\u4e00-\u9fff-]+/g, "_");
      downloadBlob(`${safeName}-sticker.png`, dataUrl);
      showStatus("已下載透明白邊貼紙圖檔");
    },
  });

  ioRow.append(exportBtn, importBtn, stickerBtn, fileInput);
  shareSec.appendChild(ioRow);
  collectionPane.append(nameSec, slotsSec, shareSec);

  focusPanel.append(stylePane, paintPane, collectionPane);

  // ---------- 右側大 360° 活貓舞台（極致減法：無 8 方向小字按鈕，只留角落慢轉鈕＋1 排 5 動作＋1 主 CTA） ----------
  const stagePanel = el("aside", "st-panel st-stage-panel");
  stagePanel.setAttribute("aria-label", "360 度活貓預覽舞台");

  const stageWrap = el("div", "st-stage-wrap");
  const previewCanvas = el("canvas", "st-preview-canvas");
  previewCanvas.setAttribute("aria-label", "360 度活貓預覽舞台，左右拖曳可旋轉角度");

  const yawBadge = el("span", "st-stage-angle", "76° 正面");
  const autoSpinBtn = makeIconBtn({
    icon: "rotate",
    label: "慢轉",
    title: "開啟或暫停 360° 自動慢轉",
    className: "st-stage-spin",
    iconSize: 13,
    onClick: () => {
      const next = previewStage.setAutoRotate(!previewStage.isAutoRotating());
      autoSpinBtn.classList.toggle("is-active", next);
      autoSpinBtn.setAttribute("aria-pressed", String(next));
    },
  });
  const dragTip = el("span", "st-stage-tip", "左右拖曳旋轉 360°");
  stageWrap.append(previewCanvas, yawBadge, autoSpinBtn, dragTip);

  // 清爽 1 排 5 顆動作膠囊
  const actionRow = el("div", "st-action-row");
  const actionBtnMap = new Map();
  for (const act of PREVIEW_ACTIONS) {
    const btn = el("button", "st-action-pill", act.label);
    btn.type = "button";
    btn.dataset.action = act.id;
    btn.addEventListener("click", () => {
      activePreviewAction = act.id;
      previewStage.setAction(act.id);
      for (const [k, b] of actionBtnMap) {
        b.classList.toggle("is-active", k === activePreviewAction);
      }
    });
    actionBtnMap.set(act.id, btn);
    actionRow.appendChild(btn);
  }
  actionBtnMap.get("idle").classList.add("is-active");

  // 底部唯一實心主 CTA 按鈕
  const applyPrimaryBtn = makeIconBtn({
    icon: "check",
    label: mode === "extension" ? "套用到全部網頁" : "套用到本頁活貓",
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

  stagePanel.append(stageWrap, actionRow, applyPrimaryBtn);

  workspace.append(focusPanel, stagePanel);
  root.append(topbar, workspace);
  container.appendChild(root);

  // ===== 掛載 360° 舞台與 2D 塗色畫布 =====
  const previewStage = createPreviewStage360(previewCanvas, {
    getAppearance: () => appearance,
    paintDoc,
    onYawChange: (_yaw, label) => {
      yawBadge.textContent = label;
    },
  });

  const paintView = createPaintCanvasView(paintCanvas, {
    paintDoc,
    getToolState: () => toolState,
    onBeforeDraw: () => {
      if (colorPopoverOpen) setColorPopover(false);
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
        dropperReadout.textContent = "點擊畫布任意處吸取毛色";
        return;
      }
      dropperReadout.textContent = info.inside ? `${info.label} · ${info.hex}` : "移至貓咪輪廓內吸色";
    },
  });

  // 點擊空白處自動收起色輪浮層
  const onDocPointerDown = (e) => {
    if (!colorPopoverOpen) return;
    if (!colorTriggerWrap.contains(e.target)) {
      setColorPopover(false);
    }
  };
  document.addEventListener("pointerdown", onDocPointerDown);

  // ===== 狀態同步函式 =====
  function setActiveTab(tabId) {
    activeTab = MODE_TABS.some((t) => t.id === tabId) ? tabId : "style";
    for (const [id, btn] of modeTabBtns) {
      const sel = id === activeTab;
      btn.classList.toggle("is-active", sel);
      btn.setAttribute("aria-selected", String(sel));
    }
    stylePane.classList.toggle("is-hidden", activeTab !== "style");
    paintPane.classList.toggle("is-hidden", activeTab !== "paint");
    collectionPane.classList.toggle("is-hidden", activeTab !== "collection");
    shortcutHint.classList.toggle("is-hidden", activeTab !== "paint");
    if (activeTab !== "paint" && colorPopoverOpen) {
      setColorPopover(false);
    }
    if (activeTab === "paint") {
      paintView.render();
    } else if (activeTab === "collection") {
      renderSlots();
    }
  }

  function syncToolButtons() {
    for (const t of RAIL_TOOLS) {
      const btn = railBtnMap.get(t.id);
      const active =
        t.kind === "brush"
          ? toolState.tool === "brush" && toolState.brush === t.id
          : toolState.tool === t.kind;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    }

    const isStamp = toolState.tool === "brush" && toolState.brush === "stamp";
    const isBucket = toolState.tool === "bucket";
    const isDropper = toolState.tool === "eyedropper";

    stampGroup.classList.toggle("is-hidden", !isStamp);
    bucketGroup.classList.toggle("is-hidden", !isBucket);
    dropperReadout.classList.toggle("is-hidden", !isDropper);
    sizeWrap.classList.toggle("is-hidden", isBucket || isDropper);
    opWrap.classList.toggle("is-hidden", isStamp || isDropper);
    lockBtn.classList.toggle("is-hidden", isBucket || isDropper);
    mirrorBtn.classList.toggle("is-hidden", isDropper);

    for (const [id, btn] of stampBtnMap) {
      btn.classList.toggle("is-active", toolState.stampId === id);
    }
    bucketRegionBtn.classList.toggle("is-active", toolState.bucketMode === "region");
    bucketFloodBtn.classList.toggle("is-active", toolState.bucketMode === "flood");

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
    const coatMeta = COATS[appearance.coat] || COATS.jerry_blue;
    activeCoatLabel.textContent = paintDoc.hasCustomEdits ? `${coatMeta.name}（自訂塗裝）` : coatMeta.name;
    for (const [id, card] of coatCardMap) {
      card.classList.toggle("is-active", appearance.coat === id);
    }

    const faceMeta = FACE_STYLE_META[appearance.faceStyle] || FACE_STYLE_META.star;
    activeEyeLabel.textContent = faceMeta.name;
    for (const [id, btn] of faceBtnMap) {
      btn.classList.toggle("is-active", appearance.faceStyle === id);
    }

    for (const [id, btn] of matBtnMap) {
      btn.classList.toggle("is-active", appearance.material === id);
    }
    matRange.value = String(Math.round(appearance.materialStrength * 100));
    matStrengthReadout.textContent = `${Math.round(appearance.materialStrength * 100)}%`;

    stdLegBtn.classList.toggle("is-active", appearance.bodyType === "standard");
    munLegBtn.classList.toggle("is-active", appearance.bodyType === "munchkin");
    for (const [id, btn] of earBtnMap) btn.classList.toggle("is-active", appearance.earStyle === id);
    for (const [id, btn] of accBtnMap) btn.classList.toggle("is-active", appearance.accessory === id);
  }

  async function renderSlots() {
    slotCounter.textContent = `${savedSlots.length}/${MAX_SLOTS}`;
    slotGrid.replaceChildren();
    for (let i = 0; i < MAX_SLOTS; i += 1) {
      const slot = savedSlots[i];
      if (!slot) {
        const emptyBtn = el("button", "st-slot-card st-slot-card--empty");
        emptyBtn.type = "button";
        emptyBtn.append(createIcon("plus", 16, "st-ico"), el("span", "st-slot-empty-txt", `空槽位 ${i + 1}`));
        emptyBtn.addEventListener("click", async () => {
          const paintData = paintDoc.hasCustomEdits ? paintDoc.exportSerialized("auto") : null;
          const cleanName = nameInput.value.trim() || `自訂貓 ${i + 1}`;
          appearance.name = cleanName;
          const res = await saveSlot({ id: null, name: cleanName, appearance, paintData });
          savedSlots = res.state.savedSlots;
          activeSlotId = res.slot.id;
          await renderSlots();
          showStatus(`已存入「${res.slot.name}」`);
          if (onApplied) onApplied(res.state);
        });
        slotGrid.appendChild(emptyBtn);
        continue;
      }

      const card = el("div", `st-slot-card ${slot.id === activeSlotId ? "is-active" : ""}`);
      const loadBtn = el("button", "st-slot-load");
      loadBtn.type = "button";

      const thumbWrap = el("span", "st-slot-thumb");
      const thumbImg = document.createElement("img");
      thumbImg.alt = "";
      thumbImg.className = "st-slot-img";

      let slotPaintDoc = null;
      if (slot.paintData && slot.paintData.hasCustomEdits) {
        const tmpDoc = new PaintDocument({ coatId: slot.appearance?.coat || "jerry_blue" });
        try {
          await tmpDoc.importSerializedAsync(slot.paintData);
          slotPaintDoc = tmpDoc;
        } catch {
          slotPaintDoc = null;
        }
      }
      thumbImg.src = renderCatThumbnailDataUrl(slot.appearance, slotPaintDoc, { size: 116, yaw: Math.PI * 0.36 });
      thumbWrap.appendChild(thumbImg);

      loadBtn.append(thumbWrap, el("span", "st-slot-name", slot.name));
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
        await renderSlots();
        showStatus(`已載入「${slot.name}」`);
      });

      const delBtn = makeIconBtn({
        icon: "close",
        title: `移除槽位 ${slot.name}`,
        className: "st-slot-del",
        iconSize: 13,
        onClick: async (e) => {
          e.stopPropagation();
          const next = await deleteSlot(slot.id);
          savedSlots = next.savedSlots;
          activeSlotId = next.activeSlotId;
          await renderSlots();
          showStatus(`已移除「${slot.name}」`);
        },
      });

      card.append(loadBtn, delBtn);
      slotGrid.appendChild(card);
    }
  }

  function runUndo() {
    if (!paintDoc.undo()) return;
    paintDoc.hasCustomEdits = paintDoc.getHistoryInfo().undoCount > 0;
    paintView.render();
    syncHistoryButtons();
    syncAppearanceControls();
  }

  function runRedo() {
    if (!paintDoc.redo()) return;
    paintDoc.hasCustomEdits = true;
    paintView.render();
    syncHistoryButtons();
    syncAppearanceControls();
  }

  const onKeyDown = (e) => {
    const tag = (e.target?.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    const key = String(e.key || "").toLowerCase();
    if (key === "escape" && colorPopoverOpen) {
      setColorPopover(false);
      return;
    }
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
    if (activeTab !== "paint" || e.ctrlKey || e.metaKey || e.altKey) return;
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
  paintView.setView(activeView);
  setActiveTab("style");

  return {
    setActiveTab,
    previewStage,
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
      if (activeTab === "collection") await renderSlots();
    },
    destroy() {
      document.removeEventListener("pointerdown", onDocPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      previewStage.destroy();
    },
  };
}
