// 管什麼：跨環境統一本機儲存層（擴充走 chrome.storage.local 跨分頁即時同步，網頁版走 localStorage＋同頁事件匯流排）。
// 誰呼叫：popup.js、content.js、studioApp.js、webApp.js 與自動化測試。
// 關鍵數值：MAX_SLOTS（6 個自訂貓咪槽位）、STORAGE_KEY / COMMAND_KEY（免 tabs 權限派送玩具指令）。

import { createDefaultAppearance, normalizeAppearance } from "../core/coats.js";
import {
  DEFAULT_CONTEXT_MENU_MODE,
  clampCompanionScale,
  extractHostname,
  normalizeContextMenuMode,
} from "../core/companionRuntime.js";

export const STORAGE_KEY = "cat_companion_state_v1";
export const COMMAND_KEY = "cat_companion_cmd_v1";
export const MAX_SLOTS = 6;
export const DEFAULT_CAT_NAME = "傑利";

const STATE_EVENT_NAME = "cat-companion:state-changed";
const CMD_EVENT_NAME = "cat-companion:toy-command";
let slotSeq = 0;

function hasChromeStorage() {
  return typeof chrome !== "undefined" && Boolean(chrome?.storage?.local);
}

function sanitizeName(raw, fallback = DEFAULT_CAT_NAME) {
  const s = String(raw ?? "").trim().slice(0, 20);
  return s || fallback;
}

function normalizeHiddenDomains(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    const host = extractHostname(item);
    if (host && !seen.has(host)) {
      seen.add(host);
      out.push(host);
    }
  }
  return out.slice(0, 40);
}

// 同時相容核心欄位名（coat / material）與別名（coatId / materialId），確保設定與匯入配方不漏欄位
export function normalizeStudioAppearance(raw = {}) {
  const src = raw && typeof raw === "object" ? raw : {};
  const mapped = {
    ...src,
    coat: src.coat ?? src.coatId ?? "jerry_blue",
    material: src.material ?? src.materialId ?? "short_fur",
    materialStrength: src.materialStrength ?? 0.55,
  };
  const core = normalizeAppearance(mapped);
  return {
    ...core,
    name: sanitizeName(src.name, DEFAULT_CAT_NAME),
  };
}

function normalizePaintData(raw) {
  if (!raw || typeof raw !== "object" || !raw.views || typeof raw.views !== "object") {
    return null;
  }
  return {
    version: Number(raw.version) || 1,
    size: Number(raw.size) || 256,
    format: raw.format === "rle" ? "rle" : "png",
    baseCoatId: typeof raw.baseCoatId === "string" ? raw.baseCoatId : "jerry_blue",
    hasCustomEdits: Boolean(raw.hasCustomEdits),
    views: {
      front: raw.views.front || null,
      back: raw.views.back || null,
      left: raw.views.left || null,
      right: raw.views.right || null,
    },
  };
}

function normalizeSlot(raw, fallbackIdx = 0) {
  if (!raw || typeof raw !== "object") return null;
  const appearance = normalizeStudioAppearance(raw.appearance || {});
  const name = sanitizeName(raw.name || appearance.name, `自訂貓 ${fallbackIdx + 1}`);
  appearance.name = name;
  return {
    id: String(raw.id || `slot_${Date.now()}_${fallbackIdx}`),
    name,
    updatedAt: Number(raw.updatedAt) || Date.now(),
    appearance,
    paintData: normalizePaintData(raw.paintData),
  };
}

export function createDefaultState() {
  const base = createDefaultAppearance();
  return {
    version: 1,
    enabled: true,
    autoHideOnMeeting: true,
    hiddenDomains: [],
    contextMenuMode: DEFAULT_CONTEXT_MENU_MODE,
    moodMode: "lively",
    scale: 1.0,
    appearance: {
      ...base,
      coat: "jerry_blue",
      bodyType: "munchkin",
      material: "short_fur",
      materialStrength: 0.55,
      earStyle: "classic",
      faceStyle: "star",
      accessory: "none",
      scale: 1.0,
      moodMode: "lively",
      paintEnabled: true,
      name: DEFAULT_CAT_NAME,
    },
    paintData: null,
    savedSlots: [],
    activeSlotId: null,
    updatedAt: 0,
  };
}

export function normalizeState(raw = {}) {
  const def = createDefaultState();
  const src = raw && typeof raw === "object" ? raw : {};
  const scale = clampCompanionScale(src.scale ?? src.appearance?.scale ?? def.scale);
  const moodMode = (src.moodMode ?? src.appearance?.moodMode) === "quiet" ? "quiet" : "lively";
  const appearance = normalizeStudioAppearance({
    ...(src.appearance || {}),
    scale,
    moodMode,
  });
  const savedSlots = Array.isArray(src.savedSlots)
    ? src.savedSlots.map((s, idx) => normalizeSlot(s, idx)).filter(Boolean).slice(0, MAX_SLOTS)
    : [];
  const activeSlotId =
    typeof src.activeSlotId === "string" && savedSlots.some((s) => s.id === src.activeSlotId)
      ? src.activeSlotId
      : null;

  return {
    version: 1,
    enabled: typeof src.enabled === "boolean" ? src.enabled : def.enabled,
    autoHideOnMeeting: typeof src.autoHideOnMeeting === "boolean" ? src.autoHideOnMeeting : def.autoHideOnMeeting,
    hiddenDomains: normalizeHiddenDomains(src.hiddenDomains),
    contextMenuMode: normalizeContextMenuMode(src.contextMenuMode),
    moodMode,
    scale,
    appearance,
    paintData: normalizePaintData(src.paintData),
    savedSlots,
    activeSlotId,
    updatedAt: Number(src.updatedAt) || 0,
  };
}

export function isExtensionContext() {
  return hasChromeStorage();
}

export async function loadState() {
  if (hasChromeStorage()) {
    return new Promise((resolve) => {
      chrome.storage.local.get([STORAGE_KEY], (res) => {
        if (chrome.runtime?.lastError) {
          resolve(createDefaultState());
          return;
        }
        resolve(normalizeState(res?.[STORAGE_KEY]));
      });
    });
  }
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) return normalizeState(JSON.parse(raw));
    } catch {
      // 忽略損毀資料，安全回退預設藍灰曼赤肯傑利
    }
  }
  return createDefaultState();
}

export async function saveState(patchOrState) {
  const current = await loadState();
  const mergedAppearance =
    patchOrState && typeof patchOrState.appearance === "object"
      ? { ...current.appearance, ...patchOrState.appearance }
      : { ...current.appearance };

  if (patchOrState && "scale" in patchOrState) {
    mergedAppearance.scale = patchOrState.scale;
  }
  if (patchOrState && "moodMode" in patchOrState) {
    mergedAppearance.moodMode = patchOrState.moodMode;
  }

  const next = normalizeState({
    ...current,
    ...patchOrState,
    appearance: mergedAppearance,
    updatedAt: Date.now(),
  });

  if (hasChromeStorage()) {
    await new Promise((resolve, reject) => {
      chrome.storage.local.set({ [STORAGE_KEY]: next }, () => {
        if (chrome.runtime?.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve();
      });
    });
  } else if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(STATE_EVENT_NAME, { detail: next }));
  }

  return next;
}

export async function saveSlot({ id = null, name, appearance, paintData = null }) {
  const current = await loadState();
  const slots = [...current.savedSlots];
  slotSeq += 1;
  const slotId = id || `slot_${Date.now().toString(36)}_${slotSeq.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const normalized = normalizeSlot({ id: slotId, name, appearance, paintData, updatedAt: Date.now() }, slots.length);
  const existingIdx = slots.findIndex((s) => s.id === slotId);
  if (existingIdx >= 0) {
    slots[existingIdx] = normalized;
  } else {
    if (slots.length >= MAX_SLOTS) {
      slots.pop();
    }
    slots.unshift(normalized);
  }
  const next = await saveState({
    savedSlots: slots,
    activeSlotId: normalized.id,
    appearance: normalized.appearance,
    paintData: normalized.paintData,
  });
  return { state: next, slot: normalized };
}

export async function deleteSlot(slotId) {
  const current = await loadState();
  const slots = current.savedSlots.filter((s) => s.id !== slotId);
  const activeSlotId = current.activeSlotId === slotId ? null : current.activeSlotId;
  return saveState({ savedSlots: slots, activeSlotId });
}

export async function applySlot(slotId) {
  const current = await loadState();
  const slot = current.savedSlots.find((s) => s.id === slotId);
  if (!slot) return current;
  return saveState({
    activeSlotId: slot.id,
    appearance: {
      ...slot.appearance,
      scale: current.scale,
      moodMode: current.moodMode,
    },
    paintData: slot.paintData,
  });
}

export function subscribeState(callback) {
  if (typeof callback !== "function") return () => {};

  if (hasChromeStorage()) {
    const handler = (changes, area) => {
      if (area !== "local" || !changes[STORAGE_KEY]) return;
      callback(normalizeState(changes[STORAGE_KEY].newValue));
    };
    chrome.storage.onChanged.addListener(handler);
    return () => chrome.storage.onChanged.removeListener(handler);
  }

  if (typeof window === "undefined") return () => {};
  const onLocal = (e) => {
    if (e.detail) callback(normalizeState(e.detail));
  };
  const onCrossTab = (e) => {
    if (e.key !== STORAGE_KEY || !e.newValue) return;
    try {
      callback(normalizeState(JSON.parse(e.newValue)));
    } catch {
      // 忽略無效 JSON
    }
  };
  window.addEventListener(STATE_EVENT_NAME, onLocal);
  window.addEventListener("storage", onCrossTab);
  return () => {
    window.removeEventListener(STATE_EVENT_NAME, onLocal);
    window.removeEventListener("storage", onCrossTab);
  };
}

// 免 tabs 權限派送即時互動道具指令（box / butterfly / yarn / pet）
export async function dispatchToyCommand(kind) {
  const cmd = {
    kind: String(kind || "box"),
    ts: Date.now(),
    nonce: Math.random().toString(36).slice(2, 8),
  };
  if (hasChromeStorage()) {
    await new Promise((resolve) => {
      chrome.storage.local.set({ [COMMAND_KEY]: cmd }, () => resolve());
    });
  } else if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(COMMAND_KEY, JSON.stringify(cmd));
    } catch {
      // 忽略寫入失敗
    }
    window.dispatchEvent(new CustomEvent(CMD_EVENT_NAME, { detail: cmd }));
  }
  return cmd;
}

export function subscribeToyCommands(callback) {
  if (typeof callback !== "function") return () => {};
  let lastNonce = "";

  const emitIfFresh = (cmd) => {
    if (!cmd || typeof cmd !== "object" || !cmd.kind) return;
    if (cmd.nonce && cmd.nonce === lastNonce) return;
    if (Date.now() - (Number(cmd.ts) || 0) > 6000) return;
    lastNonce = cmd.nonce || `${cmd.ts}`;
    callback(cmd);
  };

  if (hasChromeStorage()) {
    const handler = (changes, area) => {
      if (area !== "local" || !changes[COMMAND_KEY]) return;
      emitIfFresh(changes[COMMAND_KEY].newValue);
    };
    chrome.storage.onChanged.addListener(handler);
    return () => chrome.storage.onChanged.removeListener(handler);
  }

  if (typeof window === "undefined") return () => {};
  const onLocal = (e) => emitIfFresh(e.detail);
  const onStorage = (e) => {
    if (e.key !== COMMAND_KEY || !e.newValue) return;
    try {
      emitIfFresh(JSON.parse(e.newValue));
    } catch {
      // 忽略無效指令
    }
  };
  window.addEventListener(CMD_EVENT_NAME, onLocal);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CMD_EVENT_NAME, onLocal);
    window.removeEventListener("storage", onStorage);
  };
}

// 匯出／匯入完整貓咪配方（含外觀設定與四視圖塗裝資料）
export function exportRecipeBundle({ name, appearance, paintData = null }) {
  const normApp = normalizeStudioAppearance({ ...appearance, name });
  return JSON.stringify(
    {
      schema: "cat-companion-recipe",
      version: 1,
      exportedAt: new Date().toISOString(),
      name: normApp.name,
      appearance: normApp,
      paintData: normalizePaintData(paintData),
    },
    null,
    2,
  );
}

export function importRecipeBundle(rawInput) {
  try {
    const parsed = typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, error: "配方格式不正確，請選擇本工作室匯出的配方檔。" };
    }
    const rawApp = parsed.appearance && typeof parsed.appearance === "object" ? parsed.appearance : parsed;
    const appearance = normalizeStudioAppearance({ ...rawApp, name: parsed.name || rawApp.name });
    const paintData = normalizePaintData(parsed.paintData);
    return {
      ok: true,
      name: appearance.name,
      appearance,
      paintData,
    };
  } catch (err) {
    return { ok: false, error: `無法讀取配方：${err.message}` };
  }
}
