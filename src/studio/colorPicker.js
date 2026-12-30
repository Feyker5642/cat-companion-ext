// 管什麼：工作室專屬輕量互動調色盤（2D 飽和度/明度方塊＋色相滑條＋Hex 輸入＋12 顆自然貓毛色票＋最近 6 色）。
// 誰呼叫：studioApp.js 左側工具欄。
// 關鍵數值：NATURAL_CAT_SWATCHES（12 顆自然毛色與眼色）、RECENT_LIMIT（6 色）。

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const NATURAL_CAT_SWATCHES = [
  { hex: "#6E7E91", label: "藍灰傑利" },
  { hex: "#DFE4EA", label: "奶油淺灰" },
  { hex: "#FFFDF7", label: "牛奶純白" },
  { hex: "#F2E6D2", label: "暹羅象牙" },
  { hex: "#EB8B38", label: "暖橘虎斑" },
  { hex: "#B85314", label: "焦糖深橘" },
  { hex: "#4A3228", label: "焦糖深棕" },
  { hex: "#1B1E28", label: "曜石炭黑" },
  { hex: "#F29BA8", label: "蜜桃粉紅" },
  { hex: "#F5B841", label: "琥珀金黃" },
  { hex: "#46C46E", label: "翡翠亮綠" },
  { hex: "#64C8FF", label: "冰霜淡藍" },
];

const RECENT_LIMIT = 6;

function hsvToRgb(h, s, v) {
  const hh = (((h % 360) + 360) % 360) / 60;
  const c = v * s;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 1) [r, g, b] = [c, x, 0];
  else if (hh < 2) [r, g, b] = [x, c, 0];
  else if (hh < 3) [r, g, b] = [0, c, x];
  else if (hh < 4) [r, g, b] = [0, x, c];
  else if (hh < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

function rgbToHsv(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d > 0.0001) {
    if (max === rn) h = 60 * (((gn - bn) / d) % 6);
    else if (max === gn) h = 60 * ((bn - rn) / d + 2);
    else h = 60 * ((rn - gn) / d + 4);
  }
  if (h < 0) h += 360;
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

function hexToRgb(hex) {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(String(hex || "").trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const h = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0").toUpperCase();
  return `#${h(r)}${h(g)}${h(b)}`;
}

export function createColorPicker(container, { initialColor = "#EB8B38", onChange = null } = {}) {
  let hue = 28;
  let sat = 0.76;
  let val = 0.92;
  let currentHex = "#EB8B38";
  const recentColors = ["#6E7E91", "#EB8B38", "#1B1E28", "#FAF6F0", "#F29BA8", "#F5B841"];

  const wrap = document.createElement("div");
  wrap.className = "cp-root";

  // 2D 飽和度／明度方塊
  const svWrap = document.createElement("div");
  svWrap.className = "cp-sv-wrap";
  const svCanvas = document.createElement("canvas");
  svCanvas.className = "cp-sv-canvas";
  svCanvas.width = 216;
  svCanvas.height = 112;
  const svKnob = document.createElement("div");
  svKnob.className = "cp-sv-knob";
  svWrap.append(svCanvas, svKnob);

  // 色相滑條
  const hueWrap = document.createElement("div");
  hueWrap.className = "cp-hue-wrap";
  const hueInput = document.createElement("input");
  hueInput.type = "range";
  hueInput.min = "0";
  hueInput.max = "359";
  hueInput.step = "1";
  hueInput.className = "cp-hue-slider";
  hueInput.setAttribute("aria-label", "色相");
  hueWrap.appendChild(hueInput);

  // 當前預覽色點 ＋ Hex 輸入框
  const hexRow = document.createElement("div");
  hexRow.className = "cp-hex-row";
  const previewDot = document.createElement("span");
  previewDot.className = "cp-preview-dot";
  const hexInput = document.createElement("input");
  hexInput.type = "text";
  hexInput.maxLength = 7;
  hexInput.spellcheck = false;
  hexInput.className = "cp-hex-input";
  hexInput.setAttribute("aria-label", "十六進位色碼");
  hexRow.append(previewDot, hexInput);

  // 12 顆自然貓毛色票
  const swatchLabel = document.createElement("div");
  swatchLabel.className = "cp-sub-label";
  swatchLabel.textContent = "自然貓毛色票";
  const swatchGrid = document.createElement("div");
  swatchGrid.className = "cp-swatch-grid";

  const swatchButtons = [];
  for (const item of NATURAL_CAT_SWATCHES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cp-swatch";
    btn.style.backgroundColor = item.hex;
    btn.title = `${item.label} (${item.hex})`;
    btn.setAttribute("aria-label", item.label);
    btn.dataset.hex = item.hex;
    btn.addEventListener("click", () => {
      api.setColor(item.hex, false);
    });
    swatchGrid.appendChild(btn);
    swatchButtons.push(btn);
  }

  // 最近使用 6 色
  const recentLabel = document.createElement("div");
  recentLabel.className = "cp-sub-label";
  recentLabel.textContent = "最近使用";
  const recentRow = document.createElement("div");
  recentRow.className = "cp-recent-row";

  wrap.append(svWrap, hueWrap, hexRow, swatchLabel, swatchGrid, recentLabel, recentRow);
  container.appendChild(wrap);

  const svCtx = svCanvas.getContext("2d");

  const renderSvSquare = () => {
    if (!svCtx) return;
    const w = svCanvas.width;
    const h = svCanvas.height;
    const [hr, hg, hb] = hsvToRgb(hue, 1, 1);
    svCtx.fillStyle = `rgb(${hr},${hg},${hb})`;
    svCtx.fillRect(0, 0, w, h);

    const whiteGrad = svCtx.createLinearGradient(0, 0, w, 0);
    whiteGrad.addColorStop(0, "rgba(255,255,255,1)");
    whiteGrad.addColorStop(1, "rgba(255,255,255,0)");
    svCtx.fillStyle = whiteGrad;
    svCtx.fillRect(0, 0, w, h);

    const blackGrad = svCtx.createLinearGradient(0, 0, 0, h);
    blackGrad.addColorStop(0, "rgba(0,0,0,0)");
    blackGrad.addColorStop(1, "rgba(0,0,0,1)");
    svCtx.fillStyle = blackGrad;
    svCtx.fillRect(0, 0, w, h);
  };

  const renderRecent = () => {
    recentRow.replaceChildren();
    for (const hex of recentColors) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cp-swatch cp-swatch--recent";
      if (hex === currentHex) btn.classList.add("is-active");
      btn.style.backgroundColor = hex;
      btn.title = hex;
      btn.setAttribute("aria-label", `最近顏色 ${hex}`);
      btn.addEventListener("click", () => api.setColor(hex, false));
      recentRow.appendChild(btn);
    }
  };

  const syncUi = (silent = false) => {
    const [r, g, b] = hsvToRgb(hue, sat, val);
    currentHex = rgbToHex(r, g, b);
    previewDot.style.backgroundColor = currentHex;
    if (document.activeElement !== hexInput) {
      hexInput.value = currentHex;
    }
    hueInput.value = String(Math.round(hue));
    svKnob.style.left = `${(sat * 100).toFixed(2)}%`;
    svKnob.style.top = `${((1 - val) * 100).toFixed(2)}%`;
    svKnob.style.backgroundColor = currentHex;
    for (const btn of swatchButtons) {
      btn.classList.toggle("is-active", btn.dataset.hex === currentHex);
    }
    renderRecent();
    if (!silent && typeof onChange === "function") {
      onChange(currentHex);
    }
  };

  const updateSvFromPointer = (clientX, clientY) => {
    const rect = svWrap.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    sat = clamp((clientX - rect.left) / rect.width, 0, 1);
    val = clamp(1 - (clientY - rect.top) / rect.height, 0, 1);
    syncUi(false);
  };

  let draggingSv = false;
  svWrap.addEventListener("pointerdown", (e) => {
    draggingSv = true;
    svWrap.setPointerCapture(e.pointerId);
    updateSvFromPointer(e.clientX, e.clientY);
  });
  svWrap.addEventListener("pointermove", (e) => {
    if (!draggingSv) return;
    updateSvFromPointer(e.clientX, e.clientY);
  });
  const endSvDrag = (e) => {
    if (!draggingSv) return;
    draggingSv = false;
    try {
      svWrap.releasePointerCapture(e.pointerId);
    } catch {
      // 忽略
    }
  };
  svWrap.addEventListener("pointerup", endSvDrag);
  svWrap.addEventListener("pointercancel", endSvDrag);

  hueInput.addEventListener("input", () => {
    hue = Number(hueInput.value) || 0;
    renderSvSquare();
    syncUi(false);
  });

  hexInput.addEventListener("change", () => {
    const raw = hexInput.value.trim();
    const withHash = raw.startsWith("#") ? raw : `#${raw}`;
    if (hexToRgb(withHash)) {
      api.setColor(withHash, false);
    } else {
      hexInput.value = currentHex;
    }
  });

  const api = {
    setColor(hex, silent = true) {
      const rgb = hexToRgb(hex);
      if (!rgb) return currentHex;
      const [h, s, v] = rgbToHsv(rgb[0], rgb[1], rgb[2]);
      if (s > 0.01) hue = h;
      sat = s;
      val = v;
      renderSvSquare();
      syncUi(silent);
      return currentHex;
    },
    recordRecent(hex) {
      const rgb = hexToRgb(hex);
      if (!rgb) return;
      const norm = rgbToHex(rgb[0], rgb[1], rgb[2]);
      const idx = recentColors.indexOf(norm);
      if (idx >= 0) recentColors.splice(idx, 1);
      recentColors.unshift(norm);
      if (recentColors.length > RECENT_LIMIT) recentColors.length = RECENT_LIMIT;
      renderRecent();
    },
    getColor() {
      return currentHex;
    },
  };

  api.setColor(initialColor, true);
  return api;
}
