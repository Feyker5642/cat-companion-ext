// 管什麼：Chrome／Edge 擴充 336px 彈窗互動邏輯（即時動起來的小貓頭像、體型／活潑／花色／槽位快切、丟玩具與會議隱身管理）。
// 誰呼叫：popup.html（打包為無外部依賴 IIFE popup.js）。
// 關鍵數值：免 tabs 權限，以 chrome.storage.local 同步設定與派送玩具指令。

import { COATS, COAT_LIST, FACE_STYLE_LIST, FACE_STYLE_META } from "../core/coats.js";
import { DEFAULT_HIDDEN_DOMAINS, extractHostname } from "../core/companionRuntime.js";
import { PaintDocument } from "../core/paintSystem.js";
import { projectPose } from "../core/rig.js";
import { drawCosmicCat } from "../core/renderer.js";
import {
  applySlot,
  dispatchToyCommand,
  loadState,
  saveState,
  subscribeState,
} from "../shared/storageAdapter.js";
import { createEyeStyleIcon, createIcon } from "../studio/icons.js";

const TACTILE_ACTIONS = [
  { id: "paw", label: "捏肉球", icon: "paw" },
  { id: "highfive", label: "擊掌", icon: "highfive" },
];

const TOYS = [
  { id: "box", label: "紙箱", icon: "box" },
  { id: "butterfly", label: "蝴蝶", icon: "butterfly" },
  { id: "yarn", label: "毛線球", icon: "yarn" },
];

async function initPopup() {
  const avatarCanvas = document.getElementById("pop-cat-canvas");
  const nameEl = document.getElementById("pop-cat-name");
  const statusEl = document.getElementById("pop-status-text");
  const enabledToggle = document.getElementById("pop-enabled-toggle");
  const bodyBtns = Array.from(document.querySelectorAll("[data-body]"));
  const moodBtns = Array.from(document.querySelectorAll("[data-mood]"));
  const scaleRange = document.getElementById("pop-scale");
  const scaleVal = document.getElementById("pop-scale-val");
  const coatNameEl = document.getElementById("pop-coat-name");
  const coatListEl = document.getElementById("pop-coat-list");
  const faceNameEl = document.getElementById("pop-face-name");
  const faceListEl = document.getElementById("pop-face-list");
  const slotsWrap = document.getElementById("pop-slots-wrap");
  const slotsListEl = document.getElementById("pop-slots-list");
  const tactileRow = document.getElementById("pop-tactile-row");
  const toyRow = document.getElementById("pop-toy-row");
  const toyFeedback = document.getElementById("pop-toy-feedback");
  const ctxBtns = Array.from(document.querySelectorAll("[data-ctx-mode]"));
  const ctxHintEl = document.getElementById("pop-ctx-hint");
  const openStudioBtn = document.getElementById("pop-open-studio");
  const studioIcoSlot = document.getElementById("pop-studio-ico");
  const meetingStateEl = document.getElementById("pop-meeting-state");
  const autoHideCheck = document.getElementById("pop-autohide-check");
  const defaultDomainsEl = document.getElementById("pop-default-domains");
  const customDomainsEl = document.getElementById("pop-custom-domains");
  const domainForm = document.getElementById("pop-domain-form");
  const domainInput = document.getElementById("pop-domain-input");

  if (studioIcoSlot) studioIcoSlot.appendChild(createIcon("palette", 16));

  let state = await loadState();
  const paintDoc = new PaintDocument({ coatId: state.appearance.coat });
  let activePaintDoc = null;

  const hydratePaint = async (st) => {
    if (!st.paintData || !st.paintData.hasCustomEdits) {
      activePaintDoc = null;
      return;
    }
    try {
      await paintDoc.importSerializedAsync(st.paintData);
      activePaintDoc = paintDoc;
    } catch {
      activePaintDoc = null;
    }
  };
  await hydratePaint(state);

  // 建立 8 款花色雙層色票（外圈毛色＋內弧副色，讓賓士／三花／藍灰一眼辨識）
  const coatBtnMap = new Map();
  for (const coat of COAT_LIST) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pop-coat-btn";
    btn.title = `${coat.name} — ${coat.tagline}`;
    btn.setAttribute("aria-label", coat.name);
    btn.style.background = `linear-gradient(135deg, ${coat.fur} 0%, ${coat.fur} 62%, ${coat.secondary} 63%, ${coat.secondary} 100%)`;
    btn.addEventListener("click", async () => {
      state = await saveState({
        activeSlotId: null,
        appearance: { ...state.appearance, coat: coat.id, name: coat.name },
        paintData: null,
      });
      await hydratePaint(state);
      renderUi();
    });
    coatBtnMap.set(coat.id, btn);
    coatListEl.appendChild(btn);
  }

  // 建立 6 款眼型精巧視覺鈕
  const faceBtnMap = new Map();
  if (faceListEl) {
    for (const item of FACE_STYLE_LIST) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pop-face-btn";
      btn.title = `${item.name} — ${item.hint}`;
      btn.setAttribute("aria-label", item.name);
      btn.appendChild(createEyeStyleIcon(item.id, 28));
      btn.addEventListener("click", async () => {
        state = await saveState({
          appearance: { ...state.appearance, faceStyle: item.id },
        });
        renderUi();
      });
      faceBtnMap.set(item.id, btn);
      faceListEl.appendChild(btn);
    }
  }

  // 建立 2 顆觸感互動鈕（捏肉球／擊掌）與 3 顆玩具按鈕
  let toyTimer = null;
  const triggerCmd = async (item) => {
    await dispatchToyCommand(item.id);
    toyFeedback.textContent = item.label;
    if (toyTimer) clearTimeout(toyTimer);
    toyTimer = setTimeout(() => {
      toyFeedback.textContent = "";
    }, 1400);
  };

  if (tactileRow) {
    for (const act of TACTILE_ACTIONS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pop-toy-btn pop-tactile-btn";
      btn.dataset.action = act.id;
      btn.append(createIcon(act.icon, 15), document.createTextNode(act.label));
      btn.addEventListener("click", () => triggerCmd(act));
      tactileRow.appendChild(btn);
    }
  }

  for (const toy of TOYS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pop-toy-btn";
    btn.append(createIcon(toy.icon, 15), document.createTextNode(toy.label));
    btn.addEventListener("click", () => triggerCmd(toy));
    toyRow.appendChild(btn);
  }

  // 內建視訊會議網域唯讀標籤
  for (const d of DEFAULT_HIDDEN_DOMAINS) {
    const chip = document.createElement("span");
    chip.className = "pop-domain-chip";
    chip.textContent = d;
    defaultDomainsEl.appendChild(chip);
  }

  // 綁定開關與控制事件
  enabledToggle.addEventListener("click", async () => {
    state = await saveState({ enabled: !state.enabled });
    renderUi();
  });

  for (const btn of bodyBtns) {
    btn.addEventListener("click", async () => {
      state = await saveState({ appearance: { ...state.appearance, bodyType: btn.dataset.body } });
      renderUi();
    });
  }

  for (const btn of moodBtns) {
    btn.addEventListener("click", async () => {
      const mood = btn.dataset.mood;
      state = await saveState({ moodMode: mood, appearance: { ...state.appearance, moodMode: mood } });
      renderUi();
    });
  }

  for (const btn of ctxBtns) {
    btn.addEventListener("click", async () => {
      state = await saveState({ contextMenuMode: btn.dataset.ctxMode });
      renderUi();
    });
  }

  scaleRange.addEventListener("input", () => {
    scaleVal.textContent = `${scaleRange.value}%`;
  });
  scaleRange.addEventListener("change", async () => {
    const nextScale = Number(scaleRange.value) / 100;
    state = await saveState({ scale: nextScale, appearance: { ...state.appearance, scale: nextScale } });
    renderUi();
  });

  openStudioBtn.addEventListener("click", () => {
    const url =
      typeof chrome !== "undefined" && chrome.runtime?.getURL
        ? chrome.runtime.getURL("studio.html")
        : "studio.html";
    if (typeof chrome !== "undefined" && chrome.tabs?.create) {
      chrome.tabs.create({ url });
    } else {
      window.open(url, "_blank", "noopener");
    }
  });

  autoHideCheck.addEventListener("change", async () => {
    state = await saveState({ autoHideOnMeeting: autoHideCheck.checked });
    renderUi();
  });

  domainForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const host = extractHostname(domainInput.value);
    if (!host) return;
    if (!state.hiddenDomains.includes(host)) {
      state = await saveState({ hiddenDomains: [...state.hiddenDomains, host] });
    }
    domainInput.value = "";
    renderUi();
  });

  function renderUi() {
    nameEl.textContent = state.appearance.name || "傑利";
    enabledToggle.setAttribute("aria-checked", String(state.enabled));
    statusEl.textContent = state.enabled ? "陪伴中 · Alt+Shift+C" : "已隱身 · Alt+Shift+C";

    for (const btn of bodyBtns) {
      btn.classList.toggle("is-active", btn.dataset.body === state.appearance.bodyType);
    }
    for (const btn of moodBtns) {
      btn.classList.toggle("is-active", btn.dataset.mood === state.moodMode);
    }
    for (const btn of ctxBtns) {
      btn.classList.toggle("is-active", btn.dataset.ctxMode === state.contextMenuMode);
    }
    if (ctxHintEl) {
      ctxHintEl.textContent = state.contextMenuMode === "page" ? "Shift+右鍵原生" : "保留原生";
    }

    const pct = Math.round(state.scale * 100);
    scaleRange.value = String(pct);
    scaleVal.textContent = `${pct}%`;

    const coatMeta = COATS[state.appearance.coat] || COATS.jerry_blue;
    coatNameEl.textContent = activePaintDoc ? `${coatMeta.name}（自訂塗裝）` : coatMeta.name;
    for (const [id, btn] of coatBtnMap) {
      btn.classList.toggle("is-active", !state.activeSlotId && state.appearance.coat === id);
    }

    const faceMeta = FACE_STYLE_META[state.appearance.faceStyle] || FACE_STYLE_META.star;
    if (faceNameEl) faceNameEl.textContent = faceMeta.name;
    for (const [id, btn] of faceBtnMap) {
      btn.classList.toggle("is-active", state.appearance.faceStyle === id);
    }

    // 自訂槽位快選（僅有存檔時顯示，平常保持畫面極簡）
    slotsWrap.classList.toggle("is-hidden", state.savedSlots.length === 0);
    slotsListEl.replaceChildren();
    for (const slot of state.savedSlots) {
      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = `pop-slot-pill ${state.activeSlotId === slot.id ? "is-active" : ""}`;
      const c = COATS[slot.appearance?.coat] || COATS.jerry_blue;
      const dot = document.createElement("span");
      dot.className = "pop-slot-dot";
      dot.style.backgroundColor = c.swatch;
      pill.append(dot, document.createTextNode(slot.name));
      pill.addEventListener("click", async () => {
        state = await applySlot(slot.id);
        await hydratePaint(state);
        renderUi();
      });
      slotsListEl.appendChild(pill);
    }

    autoHideCheck.checked = state.autoHideOnMeeting;
    meetingStateEl.textContent = state.autoHideOnMeeting ? "已開啟" : "已關閉";

    customDomainsEl.replaceChildren();
    for (const host of state.hiddenDomains) {
      const chip = document.createElement("span");
      chip.className = "pop-domain-chip";
      chip.appendChild(document.createTextNode(host));
      const del = document.createElement("button");
      del.type = "button";
      del.className = "pop-domain-del";
      del.textContent = "×";
      del.setAttribute("aria-label", `移除 ${host}`);
      del.addEventListener("click", async () => {
        state = await saveState({ hiddenDomains: state.hiddenDomains.filter((d) => d !== host) });
        renderUi();
      });
      chip.appendChild(del);
      customDomainsEl.appendChild(chip);
    }
  }

  subscribeState(async (nextState) => {
    state = nextState;
    await hydratePaint(state);
    renderUi();
  });

  renderUi();

  // 即時動起來的小貓頭像 Canvas 動畫（對齊視平線，自然眨眼微晃）
  const actx = avatarCanvas?.getContext("2d");
  if (actx) {
    let t = 0;
    let last = performance.now();
    const tick = (now) => {
      window.requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      t += dt;
      actx.clearRect(0, 0, 112, 112);
      const u = (t / 3.2) % 1;
      const yaw = Math.PI * 0.44 + Math.sin(t * 0.9) * 0.14;
      const proj = projectPose("idle", u, yaw, 56, 92, 1.34, 1, 1, 0, state.appearance.bodyType);
      drawCosmicCat(actx, proj, {
        appearance: state.appearance,
        paintDoc: activePaintDoc,
        hideShadow: true,
        time: t,
      });
    };
    window.requestAnimationFrame(tick);
  }
}

initPopup();
