// 管什麼：工作室與彈窗共用之精簡線條 SVG 圖示工廠（0 外部字型、0 裝飾 Emoji、符合 MV3 嚴格 CSP）。
// 誰呼叫：studioApp.js、popup.js、webApp.js、colorPicker.js。
// 關鍵數值：VIEWBOX 固定 20×20，筆畫寬度 1.65，圓頭圓角一致對齊 20px 圖示槽。

const SVG_NS = "http://www.w3.org/2000/svg";

const ICON_PATHS = {
  // 6 種畫筆
  fur: [
    ["path", { d: "M4 15.5c2.2-1 4.2-3 5.8-5.6 1.5-2.4 3.4-4.2 5.7-5.4-0.6 2.8-2 5.2-4 7.2-1.8 1.8-4.2 3.2-7.5 3.8z" }],
    ["path", { d: "M7.5 16.5c1.6-0.3 3.2-1 4.5-2" }],
    ["path", { d: "M12.5 5.2l2.3 2.3" }],
  ],
  airbrush: [
    ["path", { d: "M11.5 8.5l4.5-4.5 1.5 1.5-4.5 4.5z" }],
    ["path", { d: "M9 11l2.5-2.5" }],
    ["circle", { cx: "6.5", cy: "13.5", r: "0.9", fill: "currentColor", stroke: "none" }],
    ["circle", { cx: "4.5", cy: "15.5", r: "0.75", fill: "currentColor", stroke: "none" }],
    ["circle", { cx: "8.2", cy: "16", r: "0.75", fill: "currentColor", stroke: "none" }],
    ["circle", { cx: "4.5", cy: "12.2", r: "0.75", fill: "currentColor", stroke: "none" }],
  ],
  solid: [
    ["path", { d: "M14.5 3.5l2 2-7.8 7.8-2.8.8.8-2.8z" }],
    ["path", { d: "M4 16.5h12" }],
  ],
  tabby: [
    ["path", { d: "M4 6.5c3-1.5 9-1.5 12 0" }],
    ["path", { d: "M3.5 10.5c3.5-1.5 9.5-1.5 13 0" }],
    ["path", { d: "M4.5 14.5c2.8-1.3 8.2-1.3 11 0" }],
  ],
  stamp: [
    ["path", { d: "M8 10V6.5a2 2 0 1 1 4 0V10" }],
    ["rect", { x: "4.5", y: "10", width: "11", height: "4", rx: "1.4" }],
    ["path", { d: "M4 16.5h12" }],
  ],
  eraser: [
    ["path", { d: "M7.2 15.5l-3.7-3.7a1.5 1.5 0 0 1 0-2.1l6.1-6.1a1.5 1.5 0 0 1 2.1 0l4.8 4.8a1.5 1.5 0 0 1 0 2.1l-5 5H7.2z" }],
    ["path", { d: "M9.5 15.5h7" }],
  ],

  // 繪圖輔助工具
  bucket: [
    ["path", { d: "M4.5 10.5L10 5l5.5 5.5-5.5 5.5z" }],
    ["path", { d: "M8 3.5l4.5 4.5" }],
    ["path", { d: "M16 12.5c1.1 1.4 1.5 2.2 1.5 3a1.5 1.5 0 0 1-3 0c0-.8.4-1.6 1.5-3z" }],
  ],
  eyedropper: [
    ["path", { d: "M13.5 3.5l3 3-2 2-3-3z" }],
    ["path", { d: "M11.5 5.5l3 3-6.5 6.5-3.2.8.8-3.2z" }],
  ],
  mirror: [
    ["path", { d: "M10 3v14", "stroke-dasharray": "2 2" }],
    ["path", { d: "M7.5 6.5L3.5 13.5h4z" }],
    ["path", { d: "M12.5 6.5l4 7h-4z" }],
  ],
  lock: [
    ["rect", { x: "4.5", y: "9", width: "11", height: "8", rx: "2" }],
    ["path", { d: "M7 9V6.8a3 3 0 0 1 6 0V9" }],
  ],
  guides: [
    ["circle", { cx: "10", cy: "11.2", r: "5.2", "stroke-dasharray": "2.4 2" }],
    ["path", { d: "M6.4 7.5L5.8 3.8l3.2 2.4" }],
    ["path", { d: "M13.6 7.5l.6-3.7-3.2 2.4" }],
  ],
  undo: [
    ["path", { d: "M7.5 6.5L4 10l3.5 3.5" }],
    ["path", { d: "M4.5 10h7.2a4.3 4.3 0 1 1 0 8.6H9.5" }],
  ],
  redo: [
    ["path", { d: "M12.5 6.5L16 10l-3.5 3.5" }],
    ["path", { d: "M15.5 10H8.3a4.3 4.3 0 1 0 0 8.6h2.2" }],
  ],
  clear: [
    ["path", { d: "M4.5 6h11" }],
    ["path", { d: "M8 6V4.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1V6" }],
    ["path", { d: "M6 6l.7 9.5a1.5 1.5 0 0 0 1.5 1.4h3.6a1.5 1.5 0 0 0 1.5-1.4L14 6" }],
  ],

  // 印章造型
  heart: [
    ["path", { d: "M10 16.2s-5.8-3.7-5.8-7.6A3.4 3.4 0 0 1 10 6.2a3.4 3.4 0 0 1 5.8 2.4c0 3.9-5.8 7.6-5.8 7.6z" }],
  ],
  star: [
    ["path", { d: "M10 3.5l2 4.2 4.6.6-3.3 3.2.8 4.6L10 13.9l-4.1 2.2.8-4.6-3.3-3.2 4.6-.6z" }],
  ],
  paw: [
    ["ellipse", { cx: "10", cy: "13", rx: "3.4", ry: "2.6" }],
    ["circle", { cx: "6.2", cy: "8.8", r: "1.2" }],
    ["circle", { cx: "8.8", cy: "7", r: "1.2" }],
    ["circle", { cx: "11.2", cy: "7", r: "1.2" }],
    ["circle", { cx: "13.8", cy: "8.8", r: "1.2" }],
  ],
  moon: [
    ["path", { d: "M13.8 13.4A5.8 5.8 0 0 1 7.6 4.5a5.8 5.8 0 1 0 7.9 8.1c-.5.4-1.1.7-1.7.8z" }],
  ],
  fish: [
    ["path", { d: "M3.5 10c2.2-3.2 6.8-3.2 9.8 0-3 3.2-7.6 3.2-9.8 0z" }],
    ["path", { d: "M13.3 10l3.2-2.8v5.6z" }],
  ],

  // 玩具道具
  box: [
    ["path", { d: "M3.5 7.5L10 4.5l6.5 3v7.5L10 17.5l-6.5-2.5z" }],
    ["path", { d: "M3.5 7.5L10 10.5l6.5-3" }],
    ["path", { d: "M10 10.5v7" }],
  ],
  butterfly: [
    ["path", { d: "M10 10C7.5 5 3.5 5.2 3.8 8.8c.2 2 2.4 2.4 4.2 1.8-1.6 1-2.8 3.2-1 4.4 1.6 1 3-1.4 3-3.2" }],
    ["path", { d: "M10 10c2.5-5 6.5-4.8 6.2-1.2-.2 2-2.4 2.4-4.2 1.8 1.6 1 2.8 3.2 1 4.4-1.6 1-3-1.4-3-3.2" }],
    ["path", { d: "M10 6.5v8" }],
  ],
  yarn: [
    ["circle", { cx: "9.5", cy: "10", r: "5.8" }],
    ["path", { d: "M5 8.5c2.5-1.5 6.5-1.5 9 0" }],
    ["path", { d: "M6 12.8c2.4 1.2 5.4.8 7.8-.8" }],
    ["path", { d: "M14.8 12.8c1.4.8 2.4 1.8 2.2 3.2" }],
  ],

  // 工作室與一般動作
  palette: [
    ["path", { d: "M10 3.5a6.5 6.5 0 1 0 0 13h1.2a1.8 1.8 0 0 0 0-3.6h-.5a1.5 1.5 0 0 1 0-3h3.2A2.6 2.6 0 0 0 16.5 7.3 6.5 6.5 0 0 0 10 3.5z" }],
    ["circle", { cx: "7.2", cy: "8.2", r: "0.9", fill: "currentColor", stroke: "none" }],
    ["circle", { cx: "10.2", cy: "6.8", r: "0.9", fill: "currentColor", stroke: "none" }],
    ["circle", { cx: "6.6", cy: "11.6", r: "0.9", fill: "currentColor", stroke: "none" }],
  ],
  rotate: [
    ["path", { d: "M15.8 8.2A6 6 0 0 0 5.3 6.5" }],
    ["path", { d: "M16 4.8v3.6h-3.6" }],
    ["path", { d: "M4.2 11.8a6 6 0 0 0 10.5 1.7" }],
    ["path", { d: "M4 15.2v-3.6h3.6" }],
  ],
  download: [
    ["path", { d: "M10 4v8.5" }],
    ["path", { d: "M6.5 9.2L10 12.8l3.5-3.6" }],
    ["path", { d: "M4 15.8h12" }],
  ],
  upload: [
    ["path", { d: "M10 12.5V4" }],
    ["path", { d: "M6.5 7.3L10 3.8l3.5 3.5" }],
    ["path", { d: "M4 15.8h12" }],
  ],
  image: [
    ["rect", { x: "3.5", y: "4.5", width: "13", height: "11", rx: "2" }],
    ["circle", { cx: "7.5", cy: "8.3", r: "1.1" }],
    ["path", { d: "M4.2 14l3.6-3.4 2.6 2.3 2.1-2 3.3 3.1" }],
  ],
  save: [
    ["path", { d: "M5 3.8h8.5l2.7 2.7v9.7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4.8a1 1 0 0 1 1-1z" }],
    ["path", { d: "M7 3.8v4.2h5.5V3.8" }],
    ["rect", { x: "6.8", y: "11.5", width: "6.4", height: "5.7" }],
  ],
  chevron: [
    ["path", { d: "M6 8l4 4 4-4" }],
  ],
  plus: [
    ["path", { d: "M10 4.5v11" }],
    ["path", { d: "M4.5 10h11" }],
  ],
  close: [
    ["path", { d: "M6 6l8 8" }],
    ["path", { d: "M14 6l-8 8" }],
  ],
  check: [
    ["path", { d: "M4.5 10.5l3.6 3.6 7.4-7.8" }],
  ],
};

export function createIcon(name, size = 16, className = "ico") {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 20 20");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.65");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  if (className) svg.setAttribute("class", className);

  const shapes = ICON_PATHS[name] || ICON_PATHS.solid;
  for (const [tag, attrs] of shapes) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    svg.appendChild(el);
  }
  return svg;
}
