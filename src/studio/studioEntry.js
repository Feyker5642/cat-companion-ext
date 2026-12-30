// 管什麼：Chrome／Edge 擴充獨立分頁 studio.html 的啟動入口。
// 誰呼叫：dist/extension/studio.html（打包後為獨立 IIFE studio.js）。
// 關鍵數值：mode 鎖定 "extension"，儲存即透過 chrome.storage.local 跨分頁即時生效。

import { mountStudio } from "./studioApp.js";

const root = document.getElementById("studio-root");
if (root) {
  mountStudio(root, { mode: "extension" });
}
