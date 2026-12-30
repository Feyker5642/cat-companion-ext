/* Auto-bundled by tools/build.mjs (zero external deps, strict MV3 CSP compliant) */
(function () {
"use strict";
const __mods = {
"src/extension/background.js": function (__exp, __req) {
// 管什麼：Manifest V3 極輕量 Service Worker，僅回應 content script「開啟塗裝工作室」請求（免暴露 web_accessible_resources，0 連網）。
// 誰呼叫：manifest.json background.service_worker。
// 關鍵數值：chrome.tabs.create 無須額外 tabs 權限，manifest permissions 維持嚴格僅 ["storage"]。

if (typeof chrome !== "undefined" && chrome.runtime?.onMessage) {
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === "CAT_OPEN_STUDIO" && chrome.tabs?.create && chrome.runtime?.getURL) {
      chrome.tabs.create({ url: chrome.runtime.getURL("studio.html") });
    }
  });
}

},
};
const __cache = Object.create(null);
function __req(id) {
  if (__cache[id]) return __cache[id].exports;
  const fn = __mods[id];
  if (!fn) throw new Error("Missing bundled module: " + id);
  const m = { exports: {} };
  __cache[id] = m;
  fn(m.exports, __req);
  return m.exports;
}
__req("src/extension/background.js");
})();
