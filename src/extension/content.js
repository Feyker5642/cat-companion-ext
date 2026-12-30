// 管什麼：Chrome／Edge 擴充全網頁浮層注入腳本（讀取設定與四視圖塗裝、監聽跨分頁即時同步、Alt+Shift+C 快切與會議自動隱身）。
// 誰呼叫：manifest.json content_scripts 於所有一般網頁 document_idle 自動載入（單檔自包含 IIFE）。
// 關鍵數值：只掛載於頂層視窗 window.top、避開擴充自頁、僅主動回應可見分頁之玩具指令。

import { createCompanionOverlay } from "../core/companionRuntime.js";
import { PaintDocument } from "../core/paintSystem.js";
import {
  loadState,
  saveState,
  subscribeState,
  subscribeToyCommands,
} from "../shared/storageAdapter.js";

function shouldSkipPage() {
  if (typeof window === "undefined" || typeof document === "undefined") return true;
  if (window.top !== window) return true;
  if (window.__CAT_COMPANION_EXT_MOUNTED__) return true;
  const proto = String(window.location?.protocol || "");
  if (proto === "chrome-extension:" || proto === "extension:" || proto === "moz-extension:") {
    return true;
  }
  return false;
}

async function initContentOverlay() {
  if (shouldSkipPage()) return;
  window.__CAT_COMPANION_EXT_MOUNTED__ = true;

  const state = await loadState();
  const paintDoc = new PaintDocument({ coatId: state.appearance.coat });
  let lastPaintStamp = "";

  const hydratePaint = async (nextState) => {
    if (!nextState.paintData || !nextState.paintData.hasCustomEdits) {
      lastPaintStamp = "";
      return null;
    }
    const stamp = `${nextState.updatedAt}|${nextState.paintData.baseCoatId}|${(nextState.paintData.views?.front || "").length}`;
    if (stamp === lastPaintStamp) return paintDoc;
    try {
      await paintDoc.importSerializedAsync(nextState.paintData);
      lastPaintStamp = stamp;
      return paintDoc;
    } catch {
      return null;
    }
  };

  const activePaintDoc = await hydratePaint(state);
  const overlay = createCompanionOverlay({
    appearance: state.appearance,
    paintDoc: activePaintDoc,
    enabled: state.enabled,
    autoHideOnMeeting: state.autoHideOnMeeting,
    hiddenDomains: state.hiddenDomains,
    contextMenuMode: state.contextMenuMode,
    enableHotkeys: true,
    onToggleEnabled: (nextEnabled) => {
      saveState({ enabled: nextEnabled }).catch(() => {});
    },
    onAppearanceChange: ({ appearance: nextApp, clearPaint }) => {
      const patch = { appearance: nextApp };
      if (clearPaint) {
        patch.activeSlotId = null;
        patch.paintData = null;
      }
      saveState(patch).catch(() => {});
    },
    onOpenStudio: () => {
      if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
        try {
          chrome.runtime.sendMessage({ type: "CAT_OPEN_STUDIO" });
        } catch {
          // 忽略背景頁未就緒狀況
        }
      }
    },
  });

  overlay.mount();

  subscribeState(async (nextState) => {
    overlay.setEnabled(nextState.enabled);
    overlay.setAutoHideOnMeeting(nextState.autoHideOnMeeting);
    overlay.setHiddenDomains(nextState.hiddenDomains);
    overlay.setContextMenuMode(nextState.contextMenuMode);
    overlay.updateAppearance(nextState.appearance);
    const nextDoc = await hydratePaint(nextState);
    overlay.setPaintDocument(nextDoc);
  });

  subscribeToyCommands((cmd) => {
    if (document.hidden) return;
    if (!overlay.getStatus().active) return;
    if (cmd.kind === "pet") {
      overlay.pet();
    } else if (cmd.kind === "paw") {
      overlay.openPawPad();
    } else if (cmd.kind === "highfive") {
      overlay.triggerHighFive();
    } else if (cmd.kind === "box" || cmd.kind === "butterfly" || cmd.kind === "yarn") {
      overlay.summonToy(cmd.kind);
    }
  });
}

initContentOverlay();
