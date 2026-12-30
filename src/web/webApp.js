// 管什麼：免安裝網頁試玩版啟動腳本（載入即出現藍灰曼赤肯傑利追滑鼠、Hero 快切花色／體型／玩具、內嵌完整 2D 塗裝工作室即時連動）。
// 誰呼叫：dist/web/index.html（打包為零依賴 IIFE app.js）。
// 關鍵數值：同頁透過 storageAdapter 同步事件，工作室按「儲存並套用到本頁活貓」後 1 幀內變身。

import { COATS, COAT_LIST } from "../core/coats.js";
import { createCompanionOverlay } from "../core/companionRuntime.js";
import { PaintDocument } from "../core/paintSystem.js";
import { loadState, saveState, subscribeState } from "../shared/storageAdapter.js";
import { createIcon } from "../studio/icons.js";
import { mountStudio } from "../studio/studioApp.js";

const INTERACTIONS = [
  { id: "paw", label: "捏肉球", icon: "paw", highlight: true },
  { id: "highfive", label: "擊掌", icon: "highfive", highlight: true },
  { id: "box", label: "紙箱", icon: "box" },
  { id: "butterfly", label: "蝴蝶", icon: "butterfly" },
  { id: "yarn", label: "毛線球", icon: "yarn" },
];

async function initWebShowcase() {
  const ctaIco = document.getElementById("web-cta-ico");
  const jumpBtn = document.getElementById("web-jump-studio");
  const toggleCatBtn = document.getElementById("web-toggle-cat");
  const coatRow = document.getElementById("web-coat-row");
  const activeCoatEl = document.getElementById("web-active-coat");
  const bodyBtns = Array.from(document.querySelectorAll("[data-web-body]"));
  const toyRow = document.getElementById("web-toy-row");
  const studioSection = document.getElementById("studio-section");
  const studioRoot = document.getElementById("web-studio-root");

  if (ctaIco) ctaIco.appendChild(createIcon("palette", 16));

  let state = await loadState();
  const overlayPaintDoc = new PaintDocument({ coatId: state.appearance.coat });

  const hydrateOverlayPaint = async (st) => {
    if (!st.paintData || !st.paintData.hasCustomEdits) return null;
    try {
      await overlayPaintDoc.importSerializedAsync(st.paintData);
      return overlayPaintDoc;
    } catch {
      return null;
    }
  };

  let studio = null;

  const initialDoc = await hydrateOverlayPaint(state);
  const overlay = createCompanionOverlay({
    appearance: state.appearance,
    paintDoc: initialDoc,
    enabled: true,
    autoHideOnMeeting: false,
    contextMenuMode: "page",
    enableHotkeys: true,
    onToggleEnabled: (nextEnabled) => {
      syncToggleBtn(nextEnabled);
    },
    onAppearanceChange: async ({ appearance: nextApp, clearPaint }) => {
      const patch = { appearance: nextApp };
      if (clearPaint) {
        patch.activeSlotId = null;
        patch.paintData = null;
      }
      state = await saveState(patch);
      await applyStateToOverlay(state);
      if (studio) await studio.syncFromState(state);
      syncHeroControls();
    },
    onOpenStudio: () => {
      studioSection?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
  });
  overlay.mount();

  let catVisible = true;
  const syncToggleBtn = (visible) => {
    catVisible = visible;
    toggleCatBtn.textContent = visible ? "隱藏活貓" : "叫回活貓";
    toggleCatBtn.setAttribute("aria-pressed", String(visible));
  };

  toggleCatBtn.addEventListener("click", () => {
    catVisible = !catVisible;
    overlay.setEnabled(catVisible);
    syncToggleBtn(catVisible);
  });

  jumpBtn.addEventListener("click", () => {
    studioSection?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  // 內嵌完整 3 欄塗裝工作室
  studio = await mountStudio(studioRoot, {
    mode: "web",
    onApplied: async (nextState) => {
      state = nextState;
      await applyStateToOverlay(nextState);
      syncHeroControls();
    },
  });

  // 8 款花色快切列
  const coatBtnMap = new Map();
  for (const coat of COAT_LIST) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "web-coat-btn";
    btn.title = `${coat.name} — ${coat.tagline}`;
    btn.setAttribute("aria-label", coat.name);
    btn.style.background = `linear-gradient(135deg, ${coat.fur} 0%, ${coat.fur} 62%, ${coat.secondary} 63%, ${coat.secondary} 100%)`;
    btn.addEventListener("click", async () => {
      state = await saveState({
        activeSlotId: null,
        appearance: { ...state.appearance, coat: coat.id, name: coat.name },
        paintData: null,
      });
      await applyStateToOverlay(state);
      await studio.syncFromState(state);
      syncHeroControls();
    });
    coatBtnMap.set(coat.id, btn);
    coatRow.appendChild(btn);
  }

  // 體型即時對比
  for (const btn of bodyBtns) {
    btn.addEventListener("click", async () => {
      const bodyType = btn.dataset.webBody;
      state = await saveState({ appearance: { ...state.appearance, bodyType } });
      await applyStateToOverlay(state);
      await studio.syncFromState(state);
      syncHeroControls();
    });
  }

  // 互動按鈕（捏肉球／擊掌／紙箱／蝴蝶／毛線球）
  for (const act of INTERACTIONS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = act.highlight ? "web-toy-btn web-toy-btn--paw" : "web-toy-btn";
    btn.dataset.webAction = act.id;
    btn.append(createIcon(act.icon, 15), document.createTextNode(act.label));
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!catVisible) {
        overlay.setEnabled(true);
        syncToggleBtn(true);
      }
      if (act.id === "paw") {
        overlay.openPawPad();
      } else if (act.id === "highfive") {
        overlay.triggerHighFive();
      } else {
        overlay.summonToy(act.id);
      }
    });
    toyRow.appendChild(btn);
  }

  async function applyStateToOverlay(nextState) {
    overlay.updateAppearance(nextState.appearance);
    const doc = await hydrateOverlayPaint(nextState);
    overlay.setPaintDocument(doc);
  }

  function syncHeroControls() {
    const coatMeta = COATS[state.appearance.coat] || COATS.jerry_blue;
    activeCoatEl.textContent = state.paintData?.hasCustomEdits ? `${coatMeta.name}（自訂塗裝）` : coatMeta.name;
    for (const [id, btn] of coatBtnMap) {
      btn.classList.toggle("is-active", !state.paintData?.hasCustomEdits && state.appearance.coat === id);
    }
    for (const btn of bodyBtns) {
      btn.classList.toggle("is-active", btn.dataset.webBody === state.appearance.bodyType);
    }
  }

  subscribeState(async (nextState) => {
    state = nextState;
    await applyStateToOverlay(nextState);
    syncHeroControls();
  });

  syncHeroControls();
}

initWebShowcase();
