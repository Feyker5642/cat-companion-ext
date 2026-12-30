// 管什麼：浮層共通純設定常數與網域／縮放／右鍵守衛純函式（零 DOM、零圖層素材依賴，供 popup／studio／storageAdapter 輕量共用）。
// 誰呼叫：companionRuntime.js、storageAdapter.js、popup.js 與 tests/core.test.mjs。
// 關鍵數值：SCALE_MIN/MAX（0.65–1.35）、DEFAULT_CONTEXT_MENU_MODE（cat_or_alt）、DEFAULT_HIDDEN_DOMAINS（Meet/Teams/Zoom/Webex）。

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
