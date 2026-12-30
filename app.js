/* Auto-bundled by tools/build.mjs (zero external deps, strict MV3 CSP compliant) */
(function () {
"use strict";
const __mods = {
"src/core/clips.js": function (__exp, __req) {
// 管什麼：23 組 60fps 3D 骨骼動作片段定義與曼赤肯短腿步頻節奏計算（零 DOM 依賴）。
// 誰呼叫：rig.js、renderer.js、companionRuntime.js 與 tests/core.test.mjs。
// 關鍵數值：CLIPS 動作時長、MUNCHKIN_CADENCE（1.35x 短腿小碎步）、IDLE_THEATER_CLIPS（6 套待機小劇場）。

const TAU = Math.PI * 2;
const sin = Math.sin;
const cos = Math.cos;

// 曼赤肯短腿走路／奔跑／追尾巴時加快步頻，呈現可愛小碎步節奏
const MUNCHKIN_CADENCE = 1.35;
const FAST_CADENCE_CLIPS = new Set(["walk", "run", "chaseTail"]);

// 6 套生活感待機小劇場：貓咪麵包、打哈欠、舔手洗臉、追尾巴、嚇一跳、盯空氣
const IDLE_THEATER_CLIPS = ["loaf", "yawn", "wash", "chaseTail", "startled", "stare"];
const QUIET_THEATER_CLIPS = ["loaf", "yawn", "wash", "stare", "sleep"];

const CLIPS = [
  { id: "idle", label: "待機", duration: 3.2, frames: 32 },
  { id: "walk", label: "漫步", duration: 0.72, frames: 16 },
  { id: "run", label: "奔跑", duration: 0.44, frames: 12 },
  { id: "sit", label: "端坐", duration: 2.6, frames: 24 },
  { id: "loaf", label: "吐司趴", duration: 3.4, frames: 32 },
  { id: "wash", label: "舔爪洗臉", duration: 1.9, frames: 28 },
  { id: "yawn", label: "打大哈欠", duration: 2.2, frames: 28 },
  { id: "stretch", label: "伸懶腰", duration: 1.8, frames: 24 },
  { id: "leftPaw", label: "左爪拍", duration: 0.65, frames: 14 },
  { id: "rightPaw", label: "右爪拍", duration: 0.65, frames: 14 },
  { id: "bothPaws", label: "雙爪拍", duration: 0.75, frames: 16 },
  { id: "purrTurn", label: "呼嚕轉圈", duration: 1.9, frames: 32 },
  { id: "chaseTail", label: "追尾巴", duration: 1.35, frames: 24 },
  { id: "stare", label: "盯空氣", duration: 2.6, frames: 24 },
  { id: "spinFall", label: "暈眩翻倒", duration: 2.4, frames: 36 },
  { id: "roll", label: "翻肚打滾", duration: 1.7, frames: 28 },
  { id: "sleep", label: "捲尾小睡", duration: 3.0, frames: 24 },
  { id: "meow", label: "喵叫互動", duration: 0.9, frames: 16 },
  { id: "startled", label: "嚇一跳", duration: 0.95, frames: 18 },
  { id: "alarm", label: "炸毛警戒", duration: 0.7, frames: 14 },
  { id: "pounce", label: "飛撲攔截", duration: 0.55, frames: 12 },
  { id: "chomp", label: "咬碎金鑰", duration: 0.62, frames: 14 },
  { id: "inspect", label: "眼鏡查庫", duration: 2.2, frames: 24 },
];

const CLIP_MAP = Object.fromEntries(CLIPS.map((c) => [c.id, c]));

function getClipCadence(clipId, bodyType = "standard") {
  if (bodyType === "munchkin" && FAST_CADENCE_CLIPS.has(clipId)) {
    return MUNCHKIN_CADENCE;
  }
  return 1;
}

function getClipDuration(clipId, bodyType = "standard") {
  const base = (CLIP_MAP[clipId] || CLIP_MAP.idle).duration;
  return base / getClipCadence(clipId, bodyType);
}

// 座標系：+X 朝貓前方、+Y 朝下、+Z 朝貓右側；原點 (0,0,0) 為地面接觸中心
function baseStand(t) {
  const breath = sin(t * TAU) * 0.75;
  return {
    pelvis: { x: -13, y: -17.5 + breath * 0.35, z: 0 },
    spine: { x: -1, y: -18.5 + breath * 0.45, z: 0 },
    chest: { x: 10, y: -18.5 + breath * 0.55, z: 0 },
    neck: { x: 12.5, y: -25 + breath * 0.5, z: 0 },
    head: { x: 14.5, y: -32 + breath * 0.55, z: 0 },
    earL: { x: 14, y: -56 + breath * 0.55, z: -12 },
    earR: { x: 14, y: -56 + breath * 0.55, z: 12 },
    shoulderFL: { x: 10, y: -14.5, z: -6.2 },
    shoulderFR: { x: 10, y: -14.5, z: 6.2 },
    pawFL: { x: 11.5, y: -2.6, z: -6.2 },
    pawFR: { x: 11.5, y: -2.6, z: 6.2 },
    hipBL: { x: -13, y: -14, z: -6.4 },
    hipBR: { x: -13, y: -14, z: 6.4 },
    pawBL: { x: -14, y: -2.6, z: -6.4 },
    pawBR: { x: -14, y: -2.6, z: 6.4 },
    tail: [
      { x: -17, y: -18, z: 1.5 },
      { x: -24.5, y: -23, z: 5.5 + sin(t * TAU) * 3.2 },
      { x: -28.5, y: -34, z: 9.5 + sin(t * TAU - 0.7) * 5 },
      { x: -27.5, y: -45, z: 10.5 + sin(t * TAU - 1.4) * 6 },
      { x: -22.5, y: -52, z: 8.5 + sin(t * TAU - 2.1) * 6.5 },
    ],
    eyeMode: "normal",
    mouthMode: "closed",
    jawOpen: 0,
    tailPuff: 0,
    yawSpin: 0,
    bodyRoll: 0,
    airLift: 0,
    sitPlump: 0,
    blush: false,
  };
}

function evaluateClip(clipId, u) {
  const t = ((u % 1) + 1) % 1;
  const p = baseStand(t);

  if (clipId === "idle") {
    const br = sin(t * TAU) * 0.8;
    p.sitPlump = 1;
    p.pelvis = { x: -8, y: -11.5, z: 0 };
    p.spine = { x: -2, y: -17.5, z: 0 };
    p.chest = { x: 4.5, y: -22.5 + br, z: 0 };
    p.neck = { x: 7, y: -28.5 + br, z: 0 };
    p.head = { x: 8.5, y: -35 + br, z: sin(t * TAU * 0.5) * 1.0 };
    p.earL = { x: 8, y: -59 + br, z: -12 };
    p.earR = { x: 8, y: -59 + br, z: 12 };
    p.shoulderFL = { x: 6.5, y: -19, z: -5.8 };
    p.shoulderFR = { x: 6.5, y: -19, z: 5.8 };
    p.pawFL = { x: 11.5, y: -2.6, z: -4.8 };
    p.pawFR = { x: 11.5, y: -2.6, z: 4.8 };
    p.hipBL = { x: -8, y: -9.5, z: -8.2 };
    p.hipBR = { x: -8, y: -9.5, z: 8.2 };
    p.pawBL = { x: -1, y: -2.6, z: -9.2 };
    p.pawBR = { x: -1, y: -2.6, z: 9.2 };
    p.tail = [
      { x: -13, y: -10.5, z: 2 },
      { x: -22, y: -14, z: 8 + sin(t * TAU) * 3 },
      { x: -26, y: -24, z: 12.5 + sin(t * TAU - 0.6) * 4.2 },
      { x: -24, y: -35, z: 13.5 + sin(t * TAU - 1.2) * 5 },
      { x: -19.5, y: -43, z: 11 + sin(t * TAU - 1.8) * 5 },
    ];
    if (t > 0.86 && t < 0.93) p.eyeMode = "blink";
    return p;
  }

  if (clipId === "sit") {
    const s = evaluateClip("idle", t);
    s.tail = [
      { x: -13, y: -9.5, z: 2 },
      { x: -18, y: -6, z: 11 },
      { x: -10, y: -4, z: 17 },
      { x: 1, y: -3.5, z: 16 },
      { x: 10.5, y: -3.5, z: 10 + sin(t * TAU) * 2 },
    ];
    return s;
  }

  if (clipId === "stare") {
    // 盯空氣：端坐歪頭、雙耳警覺前傾並偶爾微抖，大眼專注盯著空氣裡看不見的小精靈
    const s = evaluateClip("idle", t);
    const tilt = sin(t * Math.PI) * 2.8;
    const earTwitch = t > 0.56 && t < 0.68 ? sin(((t - 0.56) / 0.12) * Math.PI) * 4.2 : 0;
    s.head = { x: 10.5, y: -37.2, z: tilt };
    s.earL = { x: 11.2, y: -61.5 + earTwitch * 0.5, z: -10.5 + tilt - earTwitch };
    s.earR = { x: 11.2, y: -61.5, z: 13.5 + tilt };
    s.tail[3].z = 11 + sin(t * TAU * 2) * 3.5;
    s.tail[4].z = 7 + sin(t * TAU * 2 - 0.6) * 5.2;
    s.eyeMode = "wide";
    s.mouthMode = "closed";
    return s;
  }

  if (clipId === "walk") {
    const a = t * TAU;
    const bounce = Math.abs(sin(a)) * 2.0;
    const fl = sin(a);
    const fr = sin(a + Math.PI);
    const bl = sin(a + Math.PI * 0.55);
    const br = sin(a + Math.PI * 1.55);

    p.pelvis.y -= bounce * 0.65;
    p.spine.y -= bounce * 0.9;
    p.chest.y -= bounce * 0.75;
    p.head.y -= bounce * 0.55;
    p.head.x += cos(a) * 1.1;
    p.earL.y -= bounce * 0.55;
    p.earR.y -= bounce * 0.55;

    p.pawFL = { x: 11.5 + fl * 9.2, y: -2.6 - Math.max(0, cos(a)) * 5.8, z: -6.2 };
    p.pawFR = { x: 11.5 + fr * 9.2, y: -2.6 - Math.max(0, cos(a + Math.PI)) * 5.8, z: 6.2 };
    p.pawBL = { x: -14 + bl * 9.2, y: -2.6 - Math.max(0, cos(a + Math.PI * 0.55)) * 5.8, z: -6.4 };
    p.pawBR = { x: -14 + br * 9.2, y: -2.6 - Math.max(0, cos(a + Math.PI * 1.55)) * 5.8, z: 6.4 };
    p.tail = [
      { x: -17, y: -18 - bounce * 0.6, z: 1.5 },
      { x: -24.5, y: -24, z: 7 + sin(a) * 4 },
      { x: -28.5, y: -36, z: 11 + sin(a - 0.7) * 6.5 },
      { x: -26.5, y: -46, z: 12 + sin(a - 1.4) * 7.5 },
      { x: -21.5, y: -53, z: 10 + sin(a - 2.0) * 8 },
    ];
    return p;
  }

  if (clipId === "run") {
    const a = t * TAU;
    const stretch = sin(a);
    p.airLift = Math.max(0, sin(a + 0.5)) * 8.5;
    p.pelvis = { x: -14.5 - stretch * 3.5, y: -17 + stretch * 1.8, z: 0 };
    p.spine = { x: -1, y: -18 - stretch * 2.2, z: 0 };
    p.chest = { x: 11.5 + stretch * 3.5, y: -18.5 - stretch * 1.8, z: 0 };
    p.neck = { x: 15.5 + stretch * 3.5, y: -24 - stretch * 1.4, z: 0 };
    p.head = { x: 18.5 + stretch * 3.5, y: -30.5 - stretch * 1.1, z: 0 };
    p.earL = { x: 16 + stretch * 3, y: -53.5, z: -12 };
    p.earR = { x: 16 + stretch * 3, y: -53.5, z: 12 };

    const fSwing = sin(a);
    const bSwing = sin(a + Math.PI * 0.85);
    p.pawFL = { x: 13.5 + fSwing * 13.5, y: -4 - Math.max(0, fSwing) * 7.5, z: -6 };
    p.pawFR = { x: 11.5 + sin(a - 0.35) * 13.5, y: -4 - Math.max(0, sin(a - 0.35)) * 7.5, z: 6 };
    p.pawBL = { x: -14.5 + bSwing * 13.5, y: -4 - Math.max(0, -bSwing) * 7.5, z: -6 };
    p.pawBR = { x: -12.5 + sin(a + Math.PI * 0.85 - 0.35) * 13.5, y: -4 - Math.max(0, -sin(a + Math.PI * 0.85 - 0.35)) * 7.5, z: 6 };
    p.tail = [
      { x: -18 - stretch * 2.5, y: -17.5, z: 1 },
      { x: -28, y: -20.5 + sin(a) * 2.5, z: 5 + sin(a) * 3.5 },
      { x: -37.5, y: -23.5 + sin(a - 0.6) * 4.5, z: 8 + sin(a - 0.6) * 5.5 },
      { x: -44.5, y: -27 + sin(a - 1.2) * 5.5, z: 9 + sin(a - 1.2) * 6.5 },
      { x: -49.5, y: -31.5 + sin(a - 1.8) * 5.5, z: 8 + sin(a - 1.8) * 6.5 },
    ];
    return p;
  }

  if (clipId === "stretch") {
    const s = sin(t * Math.PI);
    p.pelvis = { x: -14.5, y: -17.5 - s * 10, z: 0 };
    p.spine = { x: -2, y: -17 - s * 1.5, z: 0 };
    p.chest = { x: 10.5 + s * 5, y: -17.5 + s * 8.5, z: 0 };
    p.neck = { x: 14.5 + s * 6, y: -22.5 + s * 10, z: 0 };
    p.head = { x: 17.5 + s * 6, y: -29 + s * 10.5, z: 0 };
    p.earL = { x: 15.5 + s * 5, y: -52 + s * 10.5, z: -12 };
    p.earR = { x: 15.5 + s * 5, y: -52 + s * 10.5, z: 12 };
    p.pawFL = { x: 13.5 + s * 16, y: -2.6, z: -6 };
    p.pawFR = { x: 13.5 + s * 16, y: -2.6, z: 6 };
    p.pawBL = { x: -14.5, y: -2.6, z: -6.4 };
    p.pawBR = { x: -14.5, y: -2.6, z: 6.4 };
    p.tail = [
      { x: -18.5, y: -18.5 - s * 10, z: 1 },
      { x: -22.5, y: -28.5 - s * 10, z: 5 + sin(t * TAU * 4) * s * 2.2 },
      { x: -23.5, y: -40 - s * 10, z: 8 + sin(t * TAU * 4 - 0.5) * s * 3.2 },
      { x: -21.5, y: -50 - s * 10, z: 9 + sin(t * TAU * 4 - 1.0) * s * 4 },
      { x: -17.5, y: -56 - s * 10, z: 7 + sin(t * TAU * 4 - 1.5) * s * 4.5 },
    ];
    p.eyeMode = s > 0.35 ? "happy" : "normal";
    return p;
  }

  if (clipId === "leftPaw" || clipId === "rightPaw" || clipId === "bothPaws") {
    const s = evaluateClip("idle", t);
    const swat = sin(t * Math.PI);
    const swipeOut = sin(t * TAU) * 3.5;
    if (clipId === "leftPaw" || clipId === "bothPaws") {
      s.pawFL = { x: 13 + swat * 19, y: -4 - swat * 24 + swipeOut, z: -7 - swat * 4 };
    }
    if (clipId === "rightPaw" || clipId === "bothPaws") {
      s.pawFR = { x: 13 + swat * 19, y: -4 - swat * 24 - swipeOut, z: 7 + swat * 4 };
    }
    s.chest.x += swat * 2.2;
    s.head.x += swat * 2.2;
    s.mouthMode = swat > 0.4 ? "smile" : "closed";
    return s;
  }

  if (clipId === "purrTurn") {
    const s = evaluateClip("idle", t);
    s.yawSpin = t * TAU;
    s.eyeMode = "happy";
    s.mouthMode = "smile";
    s.blush = true;
    s.airLift = Math.abs(sin(t * TAU * 2)) * 3.0;
    return s;
  }

  if (clipId === "loaf") {
    const br = sin(t * TAU) * 0.9;
    p.sitPlump = 1.35;
    p.pelvis = { x: -11, y: -11.5 + br * 0.35, z: 0 };
    p.spine = { x: -1, y: -14 + br * 0.5, z: 0 };
    p.chest = { x: 9, y: -13.5 + br * 0.5, z: 0 };
    p.neck = { x: 11.5, y: -19.5 + br * 0.45, z: 0 };
    p.head = { x: 13.5, y: -25 + br * 0.5, z: sin(t * TAU * 0.5) * 0.8 };
    p.earL = { x: 12.5, y: -48.5 + br * 0.5, z: -12 };
    p.earR = { x: 12.5, y: -48.5 + br * 0.5, z: 12 };
    p.shoulderFL = { x: 8, y: -9.5, z: -5 };
    p.shoulderFR = { x: 8, y: -9.5, z: 5 };
    p.pawFL = { x: 6.5, y: -2.4, z: -4.2 };
    p.pawFR = { x: 6.5, y: -2.4, z: 4.2 };
    p.hipBL = { x: -10, y: -9, z: -6.5 };
    p.hipBR = { x: -10, y: -9, z: 6.5 };
    p.pawBL = { x: -7, y: -2.4, z: -5.5 };
    p.pawBR = { x: -7, y: -2.4, z: 5.5 };
    p.tail = [
      { x: -15, y: -9.5, z: 2 },
      { x: -19, y: -6.5, z: 10.5 },
      { x: -10, y: -4.5, z: 16.5 },
      { x: 1, y: -4, z: 16 },
      { x: 9.5, y: -4, z: 10.5 + sin(t * TAU) * 1.4 },
    ];
    p.eyeMode = t > 0.18 && t < 0.82 ? "happy" : "blink";
    p.mouthMode = "smile";
    p.blush = true;
    return p;
  }

  if (clipId === "wash") {
    const s = evaluateClip("idle", t);
    const rub = sin(t * TAU * 2);
    const lift = 0.5 - 0.5 * cos(t * TAU);
    s.head.y += 2.2 * lift;
    s.head.z += 2.8 * lift + rub * 1.2;
    s.earL.y += 2.2 * lift;
    s.earR.y += 2.2 * lift;
    s.pawFR = {
      x: 13 + lift * 6.5 + rub * 2.2,
      y: -14 - lift * 16.5 + cos(t * TAU * 2) * 3.2,
      z: 6.5 - lift * 2.5,
    };
    s.eyeMode = "happy";
    s.mouthMode = "smile";
    s.blush = true;
    return s;
  }

  if (clipId === "yawn") {
    const s = evaluateClip("idle", t);
    const curve = t > 0.15 && t < 0.8 ? sin(((t - 0.15) / 0.65) * Math.PI) : 0;
    s.chest.y -= curve * 2.5;
    s.head.y -= curve * 4.2;
    s.head.x -= curve * 1.6;
    s.earL = { x: 6.5 - curve * 2, y: -57 + curve * 5.5, z: -12 - curve * 5 };
    s.earR = { x: 6.5 - curve * 2, y: -57 + curve * 5.5, z: 12 + curve * 5 };
    s.pawFL.x += curve * 4.5;
    s.pawFR.x += curve * 4.5;
    s.eyeMode = curve > 0.25 ? "happy" : t > 0.86 ? "blink" : "normal";
    s.mouthMode = curve > 0.2 ? "yawn" : "closed";
    s.jawOpen = curve * 0.82;
    return s;
  }

  if (clipId === "chaseTail") {
    const a = t * TAU * 2;
    p.yawSpin = t * TAU * 2;
    p.airLift = Math.abs(sin(a * 2)) * 4.8;
    p.head = { x: 13.5, y: -30.5, z: 6.5 };
    p.earL = { x: 12, y: -53.5, z: -5 };
    p.earR = { x: 13, y: -53.5, z: 18 };
    p.pawFL = { x: 12 + sin(a) * 8, y: -3.5 - Math.max(0, cos(a)) * 6, z: -5.5 };
    p.pawFR = { x: 12 - sin(a) * 8, y: -3.5 - Math.max(0, -cos(a)) * 6, z: 6.5 };
    p.pawBL = { x: -13 - sin(a) * 7, y: -3.5, z: -6 };
    p.pawBR = { x: -13 + sin(a) * 7, y: -3.5, z: 6 };
    p.tail = [
      { x: -16, y: -17, z: 4 },
      { x: -19, y: -20, z: 15 },
      { x: -12, y: -26, z: 24 + sin(a) * 3 },
      { x: -2, y: -32, z: 25 + cos(a) * 3 },
      { x: 6, y: -34, z: 20 + sin(a) * 4 },
    ];
    p.eyeMode = "wide";
    p.mouthMode = "smile";
    return p;
  }

  if (clipId === "startled") {
    const hop = sin(t * Math.PI);
    p.airLift = hop * 34;
    p.pelvis = { x: -11, y: -19.5, z: 0 };
    p.spine = { x: -1, y: -29 - hop * 3, z: 0 };
    p.chest = { x: 9.5, y: -20.5, z: 0 };
    p.head = { x: 14.5, y: -32.5 - hop * 2, z: 0 };
    p.earL = { x: 12.5, y: -49, z: -21 };
    p.earR = { x: 12.5, y: -49, z: 21 };
    p.pawFL = { x: 13, y: -6 + hop * 5, z: -9.5 };
    p.pawFR = { x: 13, y: -6 + hop * 5, z: 9.5 };
    p.pawBL = { x: -14, y: -5 + hop * 5, z: -9.5 };
    p.pawBR = { x: -14, y: -5 + hop * 5, z: 9.5 };
    p.tail = [
      { x: -15, y: -21, z: 1 },
      { x: -21, y: -32, z: 4 },
      { x: -24, y: -45, z: 6 },
      { x: -23, y: -56, z: 5 },
      { x: -20, y: -64, z: 4 },
    ];
    p.tailPuff = 1;
    p.eyeMode = "wide";
    p.mouthMode = "gasp";
    return p;
  }

  if (clipId === "spinFall") {
    if (t < 0.55) {
      const k = t / 0.55;
      p.yawSpin = k * TAU * 2;
      p.airLift = sin(k * Math.PI) * 12;
      p.eyeMode = "dizzy";
      p.mouthMode = "gasp";
    } else {
      const k = (t - 0.55) / 0.45;
      p.bodyRoll = sin(Math.min(1, k * 1.5) * Math.PI * 0.5) * 1.08;
      p.eyeMode = "dizzy";
      p.mouthMode = "gasp";
      p.pawFL = { x: 15, y: -11, z: -10 };
      p.pawFR = { x: 15, y: -13, z: 8 };
      p.pawBL = { x: -13, y: -10, z: -10 };
      p.pawBR = { x: -13, y: -12, z: 8 };
    }
    return p;
  }

  if (clipId === "roll") {
    const rock = sin(t * TAU);
    const kick = sin(t * TAU * 2);
    p.sitPlump = 0.6;
    p.bodyRoll = rock * 0.52;
    p.pelvis = { x: -12, y: -11, z: rock * 2.5 };
    p.spine = { x: -1, y: -11.5, z: rock * 2 };
    p.chest = { x: 9.5, y: -13, z: rock * 1.5 };
    p.neck = { x: 12, y: -18, z: rock };
    p.head = { x: 14, y: -23.5, z: rock * 1.5 };
    p.earL = { x: 13, y: -46, z: -12.5 + rock * 2 };
    p.earR = { x: 13, y: -46, z: 12.5 + rock * 2 };
    p.pawFL = { x: 14 + kick * 3, y: -18 - Math.max(0, kick) * 5, z: -12 };
    p.pawFR = { x: 14 - kick * 3, y: -18 - Math.max(0, -kick) * 5, z: 12 };
    p.pawBL = { x: -13 - kick * 3, y: -16 - Math.max(0, -kick) * 4.5, z: -12 };
    p.pawBR = { x: -13 + kick * 3, y: -16 - Math.max(0, kick) * 4.5, z: 12 };
    p.tail = [
      { x: -16, y: -11, z: 3 },
      { x: -24, y: -14, z: 10 + rock * 5 },
      { x: -27, y: -22, z: 14 + rock * 6 },
      { x: -24, y: -30, z: 13 + rock * 7 },
      { x: -18, y: -35, z: 10 + rock * 6 },
    ];
    p.eyeMode = "happy";
    p.mouthMode = "smile";
    p.blush = true;
    return p;
  }

  if (clipId === "sleep") {
    const br = sin(t * TAU) * 1.05;
    p.sitPlump = 0.8;
    p.pelvis = { x: -9, y: -10.5 + br * 0.4, z: -3.5 };
    p.spine = { x: 0, y: -12 + br * 0.55, z: -5.5 };
    p.chest = { x: 9, y: -11 + br * 0.55, z: -1.5 };
    p.neck = { x: 11, y: -12.5 + br * 0.45, z: 3.5 };
    p.head = { x: 9.5, y: -15 + br * 0.45, z: 7.5 };
    p.earL = { x: 8.5, y: -37.5 + br * 0.45, z: -2 };
    p.earR = { x: 10.5, y: -37.5 + br * 0.45, z: 17 };
    p.pawFL = { x: 13, y: -2.6, z: 4 };
    p.pawFR = { x: 7, y: -2.6, z: 12 };
    p.pawBL = { x: -8, y: -2.6, z: 4 };
    p.pawBR = { x: -3, y: -2.6, z: 9.5 };
    p.tail = [
      { x: -13, y: -9.5, z: -1 },
      { x: -16, y: -6, z: 8.5 },
      { x: -7, y: -4, z: 15 },
      { x: 4, y: -4, z: 15 },
      { x: 12, y: -4, z: 11 },
    ];
    p.eyeMode = "sleep";
    return p;
  }

  if (clipId === "meow") {
    const s = evaluateClip("idle", t);
    const m = sin(t * Math.PI);
    s.head.y -= m * 2.8;
    s.earL.y -= m * 2.8;
    s.earR.y -= m * 2.8;
    s.mouthMode = m > 0.18 ? "meow" : "closed";
    s.jawOpen = m > 0.15 ? m * 0.52 : 0;
    s.eyeMode = m > 0.45 ? "happy" : "normal";
    return s;
  }

  if (clipId === "alarm") {
    const jit = sin(t * TAU * 3) * 1.3;
    p.pelvis = { x: -12, y: -20, z: 0 };
    p.spine = { x: -1, y: -29, z: 0 };
    p.chest = { x: 10, y: -20.5, z: 0 };
    p.neck = { x: 13, y: -25.5, z: 0 };
    p.head = { x: 15.5 + jit, y: -31, z: 0 };
    p.earL = { x: 13 + jit, y: -47, z: -22 };
    p.earR = { x: 13 + jit, y: -47, z: 22 };
    p.tail = [
      { x: -15, y: -21, z: 2 },
      { x: -20, y: -32, z: 6 + jit },
      { x: -22, y: -43, z: 8 - jit },
      { x: -21, y: -54, z: 9 + jit },
      { x: -18, y: -62, z: 7 - jit },
    ];
    p.tailPuff = 1;
    p.eyeMode = "wide";
    p.mouthMode = "gasp";
    p.airLift = Math.abs(sin(t * TAU * 2)) * 3.8;
    return p;
  }

  if (clipId === "pounce") {
    const arc = sin(t * Math.PI);
    p.airLift = 10 + arc * 14;
    p.pelvis = { x: -17.5, y: -17.5 + arc * 2.5, z: 0 };
    p.spine = { x: -1, y: -19, z: 0 };
    p.chest = { x: 14.5, y: -18 - arc * 1.8, z: 0 };
    p.neck = { x: 19, y: -23.5, z: 0 };
    p.head = { x: 22, y: -29, z: 0 };
    p.earL = { x: 18, y: -50.5, z: -13.5 };
    p.earR = { x: 18, y: -50.5, z: 13.5 };
    p.pawFL = { x: 30, y: -12, z: -8 };
    p.pawFR = { x: 30, y: -12, z: 8 };
    p.pawBL = { x: -28, y: -8, z: -7 };
    p.pawBR = { x: -28, y: -8, z: 7 };
    p.tail = [
      { x: -21.5, y: -18, z: 1 },
      { x: -30.5, y: -22, z: 4 },
      { x: -39.5, y: -25, z: 6 },
      { x: -46.5, y: -27, z: 5 },
      { x: -51.5, y: -28, z: 4 },
    ];
    p.tailPuff = 0.65;
    p.eyeMode = "fierce";
    p.mouthMode = "chomp";
    p.jawOpen = 0.72 + arc * 0.28;
    return p;
  }

  if (clipId === "chomp") {
    const bite = Math.abs(sin(t * TAU * 2));
    p.chest.x = 12.5;
    p.head = { x: 18 + bite * 2.2, y: -31 + bite * 2.0, z: 0 };
    p.earL = { x: 15.5, y: -53.5, z: -12.5 };
    p.earR = { x: 15.5, y: -53.5, z: 12.5 };
    p.pawFL = { x: 17.5, y: -3.2, z: -7.5 };
    p.pawFR = { x: 17.5, y: -3.2, z: 7.5 };
    p.eyeMode = "fierce";
    p.mouthMode = "chomp";
    p.jawOpen = 0.35 + bite * 0.65;
    p.tailPuff = 0.45;
    return p;
  }

  if (clipId === "inspect") {
    const s = evaluateClip("idle", t);
    s.pawFL = { x: 14, y: -20.5 + sin(t * TAU) * 1.4, z: -4 };
    s.eyeMode = "glasses";
    s.showVisor = true;
    return s;
  }

  return p;
}

__exp["MUNCHKIN_CADENCE"] = MUNCHKIN_CADENCE;
__exp["IDLE_THEATER_CLIPS"] = IDLE_THEATER_CLIPS;
__exp["QUIET_THEATER_CLIPS"] = QUIET_THEATER_CLIPS;
__exp["CLIPS"] = CLIPS;
__exp["CLIP_MAP"] = CLIP_MAP;
__exp["getClipCadence"] = getClipCadence;
__exp["getClipDuration"] = getClipDuration;
__exp["evaluateClip"] = evaluateClip;

},
"src/core/rig.js": function (__exp, __req) {
// 管什麼：18 骨 3D→2D 八方向投影（含標準體型與曼赤肯短腿數學縮放）＋互動行為狀態機（零 DOM 依賴）。
// 誰呼叫：renderer.js、companionRuntime.js、塗裝工作室與 tests/core.test.mjs。
// 關鍵數值：MUNCHKIN_LEG_SCALE（0.52x 腿長）、MUNCHKIN_ROUNDNESS（1.045x 胸腹圓潤）、GROUND_PAW_Y（-2.6）。

const { CLIP_MAP, IDLE_THEATER_CLIPS, QUIET_THEATER_CLIPS, evaluateClip, getClipCadence, getClipDuration } = __req("src/core/clips.js");

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

const BODY_TYPES = ["standard", "munchkin"];
const MOOD_MODES = ["lively", "quiet"];
const MUNCHKIN_LEG_SCALE = 0.52;
const MUNCHKIN_ROUNDNESS = 1.045;
const GROUND_PAW_Y = -2.6;

function lerpAngle(a, b, t) {
  const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * t;
}

// 8 方向方位角常數（0 = 東/右，π/2 = 南/正面看你，π = 西/左，-π/2 = 北/背對你）
const DIRECTIONS_8 = [
  { id: "E", label: "→", yaw: 0 },
  { id: "SE", label: "↘", yaw: Math.PI * 0.25 },
  { id: "S", label: "↓", yaw: Math.PI * 0.5 },
  { id: "SW", label: "↙", yaw: Math.PI * 0.75 },
  { id: "W", label: "←", yaw: Math.PI },
  { id: "NW", label: "↖", yaw: -Math.PI * 0.75 },
  { id: "N", label: "↑", yaw: -Math.PI * 0.5 },
  { id: "NE", label: "↗", yaw: -Math.PI * 0.25 },
];

function createCatState(width = 720, height = 430, options = {}) {
  const cx = width * 0.5;
  const cy = height * 0.62;
  const bodyType = BODY_TYPES.includes(options.bodyType) ? options.bodyType : "standard";
  const moodMode = MOOD_MODES.includes(options.moodMode) ? options.moodMode : "lively";
  return {
    w: width,
    h: height,
    x: cx,
    y: cy,
    vx: 0,
    vy: 0,
    yaw: 0.42,
    targetYaw: 0.42,
    time: 0,
    clipTime: 0,
    idleSec: 0,
    clip: "idle",
    lockTimer: 0,
    bodyType,
    moodMode,
    homeX: Math.max(96, width - 92),
    homeY: Math.max(120, height - 48),
    pounceStart: null,
    pounceProgress: 0,
    extraAirY: 0,
    stageShake: 0,
    sx: 1,
    sy: 1,
    svx: 0,
    svy: 0,
    pointer: { x: cx + 70, y: cy - 30, active: false, petScore: 0, shakeEnergy: 0, lastX: cx, lastDir: 0 },
    yarn: options.withYarn === false ? null : { x: cx + 165, y: height - 24, vx: 0, vy: 0, r: 15, angle: 0, dragging: false },
    butterfly: null,
    box: null,
    inBox: false,
    autoIdle: options.autoIdle !== false,
    idleStage: 0,
    nextIdleAt: 2.6,
    tokenChip: null,
    pendingGuardTarget: null,
    menuTarget: null,
    pawSync: null,
    particles: [],
    dustTimer: 0,
    meowBubble: "",
    meowTimer: 0,
  };
}

function resizeStage(cat, width, height) {
  cat.w = Math.max(260, width);
  cat.h = Math.max(230, height);
  cat.homeX = clamp(cat.w - 92, 76, cat.w - 64);
  cat.homeY = clamp(cat.h - 42, 110, cat.h - 24);
  if (cat.time < 0.05) {
    cat.x = cat.w * 0.5;
    cat.y = cat.h * 0.63;
    if (cat.yarn) {
      cat.yarn.x = clamp(cat.x + 165, 28, cat.w - 28);
      cat.yarn.y = cat.h - 24;
      cat.yarn.vx = 0;
      cat.yarn.vy = 0;
    }
    return;
  }
  cat.x = clamp(cat.x, 60, cat.w - 60);
  cat.y = clamp(cat.y, 92, cat.h - 24);
  if (cat.yarn) {
    cat.yarn.x = clamp(cat.yarn.x, 28, cat.w - 28);
    if (!cat.yarn.dragging && Math.abs(cat.yarn.vx) < 1 && Math.abs(cat.yarn.vy) < 1) {
      cat.yarn.y = cat.h - 24;
    } else {
      cat.yarn.y = clamp(cat.yarn.y, 28, cat.h - 24);
    }
  }
}

function impulseSquash(cat, dx, dy) {
  cat.svx += dx;
  cat.svy += dy;
}

function spawnParticles(cat, x, y, color, count = 8, kind = "spark") {
  for (let i = 0; i < count; i += 1) {
    const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
    const spd = kind === "dust" ? 18 + Math.random() * 28 : 48 + Math.random() * 120;
    cat.particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: kind === "heart" || kind === "star" ? -42 - Math.random() * 44 : Math.sin(a) * spd - (kind === "dust" ? 10 : 40),
      life: kind === "dust" ? 0.34 + Math.random() * 0.18 : 0.52 + Math.random() * 0.35,
      maxLife: 0.88,
      size: kind === "crumb" ? 5 + Math.random() * 4 : kind === "star" || kind === "heart" ? 9 : 4 + Math.random() * 2.5,
      color,
      kind,
    });
  }
}

function setPointer(cat, x, y, active = true) {
  const p = cat.pointer;
  if (cat.yarn?.dragging && active) {
    cat.yarn.vx = (x - cat.yarn.x) * 14;
    cat.yarn.vy = (y - cat.yarn.y) * 14;
    cat.yarn.x = clamp(x, 22, cat.w - 22);
    cat.yarn.y = clamp(y, 22, cat.h - 22);
  }
  if (active && p.active && !cat.yarn?.dragging) {
    const dx = x - p.lastX;
    const dir = Math.sign(dx);
    if (Math.abs(dx) > 15 && dir !== 0 && p.lastDir !== 0 && dir !== p.lastDir) {
      p.shakeEnergy = Math.min(8, p.shakeEnergy + 1.35);
    }
    if (Math.abs(dx) > 4) p.lastDir = dir;
    const dist = Math.hypot(x - cat.x, y - (cat.y - 36));
    if (dist < 52 && Math.abs(dx) > 1.2 && Math.abs(dx) < 20) {
      p.petScore = Math.min(3, p.petScore + 0.18);
    }
  }
  p.lastX = x;
  p.x = x;
  p.y = y;
  p.active = active;
  if (active && cat.moodMode !== "quiet") cat.idleSec = 0;
}

function startDragYarn(cat, x, y) {
  if (!cat.yarn) return false;
  if (Math.hypot(x - cat.yarn.x, y - cat.yarn.y) <= cat.yarn.r + 16) {
    cat.yarn.dragging = true;
    if (cat.clip === "sleep" || cat.clip === "sit" || cat.clip === "loaf") cat.clip = "idle";
    return true;
  }
  return false;
}

function endDragYarn(cat) {
  if (cat.yarn) cat.yarn.dragging = false;
}

function interactBoxAt(cat, x, y) {
  const b = cat.box;
  if (!b) return false;
  if (Math.abs(x - b.x) <= b.w * 0.62 && Math.abs(y - (b.y - b.h * 0.45)) <= b.h * 0.78) {
    if (cat.inBox || b.phase === "inside") {
      cat.inBox = false;
      cat.box = null;
      triggerAction(cat, "startled");
      cat.meowBubble = "!";
      cat.meowTimer = 0.85;
      spawnParticles(cat, b.x, b.y - b.h, "#FFF038", 8, "star");
      return true;
    }
  }
  return false;
}

function triggerAction(cat, action, payload = null) {
  cat.idleSec = 0;
  cat.clipTime = 0;
  cat.nextIdleAt = cat.moodMode === "quiet" ? 3.8 : 2.6;

  if (action !== "intercept") {
    cat.tokenChip = null;
    cat.pendingGuardTarget = null;
    cat.pounceStart = null;
  }
  if (action !== "menuPeek") {
    cat.menuTarget = null;
  }
  if (cat.inBox && action !== "box" && action !== "volume" && action !== "loaf" && action !== "pet") {
    cat.inBox = false;
    cat.box = null;
  }

  if (action === "pawSyncStart" && payload) {
    cat.menuTarget = null;
    cat.butterfly = null;
    cat.box = null;
    cat.inBox = false;
    cat.lockTimer = 0;
    const standX = clamp(payload.standX ?? cat.x, 58, cat.w - 58);
    const standY = clamp(payload.standY ?? cat.y, 108, cat.h - 24);
    cat.pawSync = {
      active: true,
      standX,
      standY,
      stageX: payload.stageX ?? standX + 120,
      stageY: payload.stageY ?? standY - 40,
      cursorX: payload.stageX ?? standX + 120,
      cursorY: payload.stageY ?? standY - 40,
      mood: "idle",
      pressure: 0,
      bloomAmount: 0,
      clawActive: false,
      heartTimer: 0.25,
      prevMood: "idle",
    };
    cat.clip = Math.hypot(standX - cat.x, standY - cat.y) > 22 ? "run" : "sit";
    cat.meowBubble = "";
    cat.meowTimer = 0;
    return;
  }

  if (action === "pawSyncUpdate" && payload && cat.pawSync?.active) {
    const ps = cat.pawSync;
    const prevMood = ps.mood;
    ps.mood = payload.mood || "idle";
    ps.pressure = clamp(Number(payload.pressure) || 0, 0, 1);
    ps.bloomAmount = clamp(Number(payload.bloomAmount) || 0, 0, 1.2);
    ps.clawActive = Boolean(payload.clawActive);
    if (Number.isFinite(payload.screenCursorX)) ps.cursorX = payload.screenCursorX;
    if (Number.isFinite(payload.screenCursorY)) ps.cursorY = payload.screenCursorY;

    if (ps.mood === "claw" && prevMood !== "claw") {
      // 亮爪抗議瞬間：輕甩頭微抖＋極小 ! 符號，零囉嗦長句！
      impulseSquash(cat, -2.6, 3.0);
      cat.meowBubble = "!";
      cat.meowTimer = 0.9;
    } else if (ps.mood === "bloom" && prevMood !== "bloom") {
      impulseSquash(cat, 2.2, -2.0);
      spawnParticles(cat, cat.x, cat.y - 68, "#FF7096", 5, "heart");
      cat.meowBubble = "♡";
      cat.meowTimer = 1.0;
    } else if (ps.mood === "squish" && prevMood !== "squish") {
      impulseSquash(cat, 1.5, -1.4);
      cat.meowBubble = "♡";
      cat.meowTimer = 1.05;
      spawnParticles(cat, cat.x, cat.y - 68, "#FF7EA4", 3, "heart");
    } else if (ps.mood !== "claw" && prevMood === "claw") {
      cat.meowTimer = 0;
    }
    return;
  }

  if (action === "pawSyncEnd") {
    cat.pawSync = null;
    cat.lockTimer = 0;
    cat.clip = "idle";
    cat.meowTimer = 0;
    return;
  }

  if (action === "highFive") {
    cat.pawSync = null;
    cat.menuTarget = null;
    cat.clip = "bothPaws";
    cat.clipTime = 0;
    cat.lockTimer = 0.68;
    cat.extraAirY = 26;
    cat.targetYaw = Math.PI * 0.5;
    impulseSquash(cat, -2.6, 3.8);
    cat.meowBubble = "✦";
    cat.meowTimer = 0.8;
    spawnParticles(cat, cat.x, cat.y - 54, "#FFF038", 6, "star");
    return;
  }

  if (action === "menuPeek" && payload) {
    const tx = clamp(payload.x, 58, cat.w - 58);
    const ty = clamp(payload.y, 96, cat.h - 24);
    const dist = Math.hypot(tx - cat.x, ty - cat.y);
    cat.menuTarget = { x: tx, y: ty, menuX: payload.menuX ?? tx, menuY: payload.menuY ?? ty, label: payload.label || "✦" };
    if (dist <= 28) {
      cat.targetYaw = Math.atan2(cat.menuTarget.menuY - (cat.y - 26), cat.menuTarget.menuX - cat.x);
      cat.clip = cat.menuTarget.menuX >= cat.x ? "rightPaw" : "leftPaw";
      cat.lockTimer = 0.58;
      cat.meowBubble = cat.menuTarget.label;
      cat.meowTimer = 0.95;
      spawnParticles(cat, (cat.x + cat.menuTarget.menuX) * 0.5, cat.y - 34, "#FFF038", 5, "star");
    } else {
      cat.lockTimer = 0;
      cat.clip = "run";
      cat.meowBubble = cat.menuTarget.label;
      cat.meowTimer = 0.95;
    }
    return;
  }

  if (action === "menuClose") {
    cat.menuTarget = null;
    return;
  }

  if (action === "yarn") {
    const sx = clamp(cat.x + (cat.x > cat.w * 0.5 ? -210 : 210), 46, cat.w - 46);
    cat.butterfly = null;
    cat.box = null;
    cat.inBox = false;
    cat.yarn = { x: sx, y: 58, vx: cat.x > sx ? 165 : -165, vy: -50, r: 15, angle: 0, dragging: false };
    cat.lockTimer = 0;
    cat.clip = "run";
    return;
  }

  if (action === "butterfly") {
    const cx = clamp(payload?.x ?? cat.w * 0.52, 120, cat.w - 120);
    const cy = clamp(payload?.y ?? cat.h * 0.44, 90, cat.h - 125);
    if (cat.box) {
      cat.inBox = false;
      cat.box.phase = cat.box.landed ? "idle" : "drop";
    }
    cat.butterfly = {
      anchorX: cx,
      anchorY: cy,
      x: cx + 70,
      y: cy - 18,
      groundY: Math.min(cat.h - 26, cy + 125),
      t: 0,
      life: 14,
      hopCooldown: 0.7,
    };
    cat.lockTimer = 0;
    cat.clip = "run";
    cat.meowBubble = "✦";
    cat.meowTimer = 0.85;
    spawnParticles(cat, cx + 70, cy - 18, "#FFF038", 6, "star");
    return;
  }

  if (action === "box") {
    if (cat.box && (cat.inBox || cat.box.phase === "inside")) {
      cat.inBox = false;
      cat.box = null;
      triggerAction(cat, "startled");
      cat.meowBubble = "!";
      cat.meowTimer = 0.85;
      return;
    }
    cat.butterfly = null;
    const boxScale = payload?.boxScale ?? 1;
    const bx = clamp(payload?.x ?? (cat.x > cat.w * 0.5 ? cat.w * 0.34 : cat.w * 0.66), 118, cat.w - 118);
    const floorY = clamp(payload?.floorY ?? cat.h - 24, 130, cat.h - 24);
    cat.box = {
      x: bx,
      y: Math.max(46, floorY - 220),
      targetY: floorY,
      vy: 0,
      w: Math.round(112 * boxScale),
      h: Math.round(70 * boxScale),
      scale: boxScale,
      sx: 1,
      sy: 1,
      svx: 0,
      svy: 0,
      landed: false,
      phase: "drop",
      phaseT: 0,
      jumpStartX: cat.x,
      jumpStartY: cat.y,
      jumpT: 0,
    };
    cat.inBox = false;
    cat.lockTimer = 0;
    cat.clip = "walk";
    cat.meowBubble = "✦";
    cat.meowTimer = 0.85;
    return;
  }

  if (action === "reset") {
    cat.tokenChip = null;
    cat.pendingGuardTarget = null;
    cat.pounceStart = null;
    cat.butterfly = null;
    cat.box = null;
    cat.inBox = false;
    cat.extraAirY = 0;
    cat.lockTimer = 0;
    cat.clip = "idle";
    cat.x = cat.w * 0.5;
    cat.y = cat.h * 0.62;
    cat.vx = 0;
    cat.vy = 0;
    cat.targetYaw = 0.28;
    return;
  }

  if (action === "volume") {
    cat.clip = "meow";
    cat.lockTimer = 0.85;
    cat.meowBubble = payload?.text || "♪";
    cat.meowTimer = 0.9;
    cat.targetYaw = Math.PI * 0.42;
    impulseSquash(cat, -2.2, 2.8);
    spawnParticles(cat, cat.x, cat.y - 76, "#FFF038", 5, "star");
    return;
  }

  if (action === "intercept") {
    const tx = clamp(payload?.x ?? cat.w - 116, 86, cat.w - 94);
    const ty = clamp(payload?.y ?? cat.h * 0.6, 100, cat.h - 28);
    cat.pendingGuardTarget = { x: tx, y: ty, label: payload?.label || "SECRET_KEY" };
    const chipX = clamp(cat.w - 74, 84, cat.w - 66);
    cat.tokenChip = { x: chipX, y: ty - 34, startX: chipX, startY: ty - 34, t: 0, label: payload?.label || "sk-proj-••••", chomped: false };
    cat.clip = "alarm";
    cat.lockTimer = 0.44;
    cat.extraAirY = 0;
    cat.targetYaw = Math.atan2(ty - cat.y, tx - cat.x);
    cat.meowBubble = "!";
    cat.meowTimer = 1.0;
    impulseSquash(cat, -4.6, 5.2);
    spawnParticles(cat, cat.x, cat.y - 76, "#D92D20", 10);
    return;
  }

  const mapped = {
    swipe: "leftPaw",
    pet: "purrTurn",
    dizzy: "spinFall",
    nap: "sleep",
    approve: "purrTurn",
  }[action] || action;

  if (CLIP_MAP[mapped]) {
    cat.clip = mapped;
    const dur = getClipDuration(mapped, cat.bodyType);
    cat.lockTimer = mapped === "sleep" || mapped === "loaf" ? 999 : dur * (mapped === "inspect" ? 2.2 : 1.05);
    if (!["inspect", "purrTurn", "spinFall", "meow", "startled"].includes(mapped)) {
      cat.meowTimer = 0;
    }
    if (mapped === "inspect") {
      cat.targetYaw = 0.68;
      cat.meowBubble = "?";
      cat.meowTimer = 1.0;
      spawnParticles(cat, cat.x + 12, cat.y - 76, "#0B4DFF", 6, "star");
    } else if (mapped === "purrTurn") {
      cat.meowBubble = "♡";
      cat.meowTimer = 1.0;
      spawnParticles(cat, cat.x, cat.y - 68, "#FF7096", 6, "heart");
    } else if (mapped === "loaf") {
      cat.targetYaw = 0.48;
      cat.meowBubble = "";
      cat.meowTimer = 0;
    } else if (mapped === "wash") {
      cat.targetYaw = 0.6;
    } else if (mapped === "yawn") {
      cat.targetYaw = 0.52;
    } else if (mapped === "stare") {
      cat.targetYaw = 0.72;
      cat.meowBubble = "?";
      cat.meowTimer = 0.9;
    } else if (mapped === "startled") {
      impulseSquash(cat, -3.2, 4.4);
      spawnParticles(cat, cat.x, cat.y - 68, "#FFF038", 7, "star");
    } else if (mapped === "leftPaw" || mapped === "rightPaw" || mapped === "bothPaws") {
      impulseSquash(cat, 2.8, -2.4);
      spawnParticles(cat, cat.x + Math.cos(cat.yaw) * 34, cat.y - 30, "#FFF038", 6);
    } else if (mapped === "spinFall") {
      cat.meowBubble = "~";
      cat.meowTimer = 1.0;
      impulseSquash(cat, -3.5, 3.2);
    }
  }
}

function stepButterfly(cat, dt) {
  const b = cat.butterfly;
  if (!b) return;
  b.t += dt;
  b.life -= dt;
  if (b.life <= 0) {
    cat.butterfly = null;
    return;
  }
  b.hopCooldown = Math.max(0, b.hopCooldown - dt);
  const spanX = Math.min(185, cat.w * 0.31);
  const spanY = Math.min(48, cat.h * 0.13);
  b.x = clamp(b.anchorX + Math.sin(b.t * 1.45) * spanX, 64, cat.w - 64);
  b.y = clamp(b.anchorY + Math.sin(b.t * 2.9) * spanY - Math.abs(Math.cos(b.t * 1.1)) * 18, 52, cat.h - 110);
  b.groundY = clamp(cat.h - 26 - Math.cos(b.t * 1.1) * 18, 120, cat.h - 24);
  if (Math.random() < dt * 7) {
    spawnParticles(cat, b.x, b.y + 4, "#FFF038", 1, "star");
  }
}

function stepBox(cat, dt) {
  const b = cat.box;
  if (!b) return;
  b.svx += ((1 - b.sx) * 190 - b.svx * 14) * dt;
  b.svy += ((1 - b.sy) * 190 - b.svy * 14) * dt;
  b.sx = clamp(b.sx + b.svx * dt, 0.84, 1.18);
  b.sy = clamp(b.sy + b.svy * dt, 0.82, 1.16);

  if (b.landed) return;
  b.vy += 1950 * dt;
  b.y += b.vy * dt;
  if (b.y >= b.targetY) {
    b.y = b.targetY;
    if (Math.abs(b.vy) > 210) {
      b.vy *= -0.24;
      b.svx += 3.8;
      b.svy -= 4.4;
    } else {
      b.vy = 0;
      b.landed = true;
      b.svx += 2.2;
      b.svy -= 2.6;
      if (b.phase === "drop") b.phase = "approach";
    }
  }
}

function stepYarn(cat, dt) {
  const y = cat.yarn;
  if (!y || y.dragging) return;
  y.vy += 520 * dt;
  y.x += y.vx * dt;
  y.y += y.vy * dt;
  y.angle += (y.vx * dt) / y.r;

  const floor = cat.h - 24;
  if (y.y > floor) {
    y.y = floor;
    y.vy *= -0.62;
    y.vx *= 0.93;
    if (Math.abs(y.vy) < 16) y.vy = 0;
  }
  if (y.x < 22) { y.x = 22; y.vx = Math.abs(y.vx) * 0.78; }
  if (y.x > cat.w - 22) { y.x = cat.w - 22; y.vx = -Math.abs(y.vx) * 0.78; }
}

function stepIdleTheater(cat, dt) {
  cat.idleSec += dt;
  const list = cat.moodMode === "quiet" ? QUIET_THEATER_CLIPS : IDLE_THEATER_CLIPS;
  if (cat.autoIdle && cat.idleSec > cat.nextIdleAt) {
    const nextClip = list[cat.idleStage % list.length];
    cat.idleStage += 1;
    cat.nextIdleAt = cat.idleSec + (cat.moodMode === "quiet" ? 6.2 : 4.4);
    cat.clip = nextClip;
    cat.clipTime = 0;
    const dur = getClipDuration(nextClip, cat.bodyType);
    cat.lockTimer = nextClip === "sleep" || nextClip === "loaf" ? 5.6 : dur;
    return;
  }
  if (cat.moodMode === "quiet") {
    cat.clip = cat.idleSec > 4.0 ? "loaf" : "sit";
  } else {
    cat.clip = cat.idleSec > 6.5 ? "sleep" : cat.idleSec > 2.2 ? "sit" : "idle";
  }
}

function stepCat(cat, rawDt) {
  const dt = clamp(rawDt, 0.001, 0.05);
  cat.time += dt;
  cat.clipTime += dt * getClipCadence(cat.clip, cat.bodyType);
  cat.stageShake = Math.max(0, cat.stageShake - dt * 5.5);
  if (cat.meowTimer > 0) cat.meowTimer = Math.max(0, cat.meowTimer - dt);
  const events = [];

  cat.pointer.shakeEnergy = Math.max(0, cat.pointer.shakeEnergy - dt * 2.2);
  cat.pointer.petScore = Math.max(0, cat.pointer.petScore - dt * 0.7);
  if (cat.moodMode !== "quiet" && cat.pointer.shakeEnergy >= 5.2 && !cat.pawSync?.active && !["alarm", "pounce", "chomp", "spinFall"].includes(cat.clip)) {
    cat.pointer.shakeEnergy = 0;
    triggerAction(cat, "spinFall");
    events.push("dizzy");
  } else if (cat.pointer.petScore >= 1.5 && !cat.pawSync?.active && ["idle", "sit", "walk", "loaf", "sleep", "stare"].includes(cat.clip)) {
    cat.pointer.petScore = 0;
    if (cat.inBox) {
      cat.meowBubble = "♡";
      cat.meowTimer = 1.0;
      spawnParticles(cat, cat.x, cat.y - 60, "#FF7096", 6, "heart");
    } else {
      triggerAction(cat, "purrTurn");
    }
    events.push("purr");
  }

  const K = 170;
  const D = 15;
  cat.svx += ((1 - cat.sx) * K - cat.svx * D) * dt;
  cat.svy += ((1 - cat.sy) * K - cat.svy * D) * dt;
  cat.sx = clamp(cat.sx + cat.svx * dt, 0.78, 1.28);
  cat.sy = clamp(cat.sy + cat.svy * dt, 0.78, 1.28);

  stepYarn(cat, dt);
  stepButterfly(cat, dt);
  stepBox(cat, dt);

  if (cat.clip === "alarm") {
    cat.vx *= 0.8;
    cat.vy *= 0.8;
    cat.lockTimer -= dt;
    if (cat.lockTimer <= 0 && cat.pendingGuardTarget) {
      cat.clip = "pounce";
      cat.clipTime = 0;
      cat.pounceStart = { x: cat.x, y: cat.y };
      cat.pounceProgress = 0;
      impulseSquash(cat, -3.4, 4.2);
      events.push("pounce");
    }
  } else if (cat.clip === "pounce" && cat.pendingGuardTarget && cat.pounceStart) {
    cat.pounceProgress = Math.min(1, cat.pounceProgress + dt / 0.4);
    const ease = 1 - Math.pow(1 - cat.pounceProgress, 2.2);
    const gt = cat.pendingGuardTarget;
    const prevX = cat.x;
    const prevY = cat.y;
    cat.x = lerp(cat.pounceStart.x, gt.x, ease);
    cat.y = lerp(cat.pounceStart.y, gt.y, ease);
    cat.vx = (cat.x - prevX) / dt;
    cat.vy = (cat.y - prevY) / dt;
    cat.extraAirY = Math.sin(cat.pounceProgress * Math.PI) * 52;
    const rawAng = Math.atan2(gt.y - cat.pounceStart.y, gt.x - cat.pounceStart.x);
    cat.targetYaw = Math.abs(rawAng) < Math.PI * 0.5 ? Math.max(0.08, rawAng) : rawAng;

    if (cat.pounceProgress >= 1) {
      cat.x = gt.x;
      cat.y = gt.y;
      cat.vx = 0;
      cat.vy = 0;
      cat.extraAirY = 0;
      cat.stageShake = 1;
      cat.clip = "chomp";
      cat.clipTime = 0;
      cat.lockTimer = 0.74;
      impulseSquash(cat, 4.6, -3.8);
      cat.tokenChip = null;
      spawnParticles(cat, cat.x + Math.cos(cat.yaw) * 52, cat.y - 34, "#FFF038", 12, "crumb");
      spawnParticles(cat, cat.x + Math.cos(cat.yaw) * 52, cat.y - 34, "#D92D20", 6, "crumb");
      events.push("chomp");
    }
  } else if (cat.clip === "chomp") {
    cat.lockTimer -= dt;
    if (cat.lockTimer <= 0) {
      cat.tokenChip = null;
      cat.pendingGuardTarget = null;
      cat.clip = "idle";
      cat.targetYaw = Math.PI * 0.35;
      events.push("present");
    }
  } else if (cat.box && (cat.box.phase === "crouch" || cat.box.phase === "jumping")) {
    const b = cat.box;
    if (b.phase === "crouch") {
      cat.vx *= 0.7;
      cat.vy *= 0.7;
      b.phaseT += dt;
      cat.targetYaw = Math.atan2(b.targetY - cat.y - 16, b.x - cat.x);
      cat.clip = "sit";
      if (b.phaseT >= 0.2) {
        b.phase = "jumping";
        b.jumpT = 0;
        b.jumpStartX = cat.x;
        b.jumpStartY = cat.y;
        cat.clip = "pounce";
        cat.clipTime = 0;
        impulseSquash(cat, -3.2, 4.4);
        events.push("box-jump");
      }
    } else {
      b.jumpT = Math.min(1, b.jumpT + dt / 0.48);
      const t = b.jumpT;
      const smooth = t * t * (3 - 2 * t);
      const munchkinLift = cat.bodyType === "munchkin" ? 5 * (b.scale || 1) : 0;
      const endY = b.targetY - b.h * 0.26 - munchkinLift;
      const prevX = cat.x;
      const prevY = cat.y;
      cat.x = lerp(b.jumpStartX, b.x, smooth);
      cat.y = lerp(b.jumpStartY, endY, smooth);
      cat.vx = (cat.x - prevX) / dt;
      cat.vy = (cat.y - prevY) / dt;
      cat.extraAirY = Math.sin(t * Math.PI) * (b.h * 0.78 + 18);
      cat.targetYaw = t < 0.62 ? Math.atan2(endY - b.jumpStartY, b.x - b.jumpStartX) : Math.PI * 0.5;
      if (t >= 0.68 && cat.clip !== "idle") {
        cat.clip = "idle";
        cat.clipTime = 0;
      }
      if (t >= 1) {
        cat.x = b.x;
        cat.y = endY;
        cat.vx = 0;
        cat.vy = 0;
        cat.extraAirY = 0;
        cat.inBox = true;
        b.phase = "inside";
        cat.clip = "idle";
        cat.clipTime = 0;
        cat.lockTimer = 999;
        cat.targetYaw = Math.PI * 0.5;
        b.svx += 4.2;
        b.svy -= 4.8;
        impulseSquash(cat, 2.6, -2.2);
        cat.meowBubble = "✦";
        cat.meowTimer = 0.9;
        spawnParticles(cat, b.x, b.targetY - b.h * 0.95, "#FFF038", 6, "star");
        events.push("box-enter");
      }
    }
  } else if (cat.pawSync?.active) {
    // 肉掌舞台開啟時：活貓飛奔到舞台旁側坐定面向肉掌，即時同步 5 階段表情與呼嚕微震！
    const ps = cat.pawSync;
    const dx = ps.standX - cat.x;
    const dy = ps.standY - cat.y;
    const dist = Math.hypot(dx, dy);
    cat.extraAirY = lerp(cat.extraAirY, 0, clamp(dt * 14, 0, 1));
    if (dist > 14) {
      const spd = 560;
      cat.vx = lerp(cat.vx, (dx / dist) * spd, clamp(dt * 16, 0, 1));
      cat.vy = lerp(cat.vy, (dy / dist) * spd, clamp(dt * 16, 0, 1));
      cat.x = clamp(cat.x + cat.vx * dt, 56, cat.w - 56);
      cat.y = clamp(cat.y + cat.vy * dt, 102, cat.h - 24);
      cat.targetYaw = Math.atan2(dy, dx);
      cat.clip = "run";
    } else {
      cat.vx *= Math.pow(0.02, dt);
      cat.vy *= Math.pow(0.02, dt);
      // 朝向肉掌舞台並維持清楚 3/4 正側臉（讓臉紅、瞇眼與抗議斜眼清晰可見）
      const sideSign = ps.stageX >= cat.x ? 1 : -1;
      const baseFaceYaw = sideSign > 0 ? Math.PI * 0.34 : Math.PI * 0.66;
      if (ps.mood === "claw") {
        // 亮爪時快速小幅度甩頭微抖＋斜眼抗議
        cat.targetYaw = baseFaceYaw + Math.sin(cat.time * 42) * 0.14;
        cat.clip = "sit";
      } else if (ps.mood === "bloom") {
        cat.targetYaw = baseFaceYaw + Math.sin(cat.time * 6.5) * 0.1;
        cat.clip = "sit";
        cat.extraAirY = Math.abs(Math.sin(cat.time * 5.2)) * 2.4;
        ps.heartTimer -= dt;
        if (ps.heartTimer <= 0) {
          ps.heartTimer = 0.42;
          spawnParticles(cat, cat.x + sideSign * 8, cat.y - 64, "#FF7EA4", 1, "heart");
        }
      } else if (ps.mood === "squish") {
        cat.targetYaw = baseFaceYaw + Math.sin(cat.time * 24) * 0.025 * ps.pressure;
        cat.clip = "sit";
        // 輕微呼嚕呼吸微震＋持續淡粉愛心與極簡 ♡
        cat.sx = 1 + Math.sin(cat.time * 28) * 0.02 * ps.pressure;
        cat.sy = 1 - Math.sin(cat.time * 28) * 0.018 * ps.pressure;
        if (cat.meowTimer < 0.2) {
          cat.meowBubble = "♡";
          cat.meowTimer = 0.9;
        }
        ps.heartTimer -= dt;
        if (ps.heartTimer <= 0) {
          ps.heartTimer = 0.45;
          spawnParticles(cat, cat.x + sideSign * 6, cat.y - 66, "#FF7CA4", 2, "heart");
        }
      } else {
        // hover / idle：專注看著肉掌與游標方向
        const lookBias = clamp((ps.cursorX - ps.stageX) / 220, -0.14, 0.14);
        cat.targetYaw = baseFaceYaw - lookBias * 0.4;
        cat.clip = "idle";
      }
    }
  } else if (cat.inBox && cat.box && cat.box.phase === "inside") {
    cat.vx = 0;
    cat.vy = 0;
    cat.extraAirY = 0;
    cat.clip = "idle";
    if (cat.pointer.active) {
      const dx = cat.pointer.x - cat.box.x;
      const turn = clamp(dx / 280, -0.34, 0.34);
      cat.targetYaw = Math.PI * 0.5 - turn;
    } else {
      cat.targetYaw = Math.PI * 0.5;
    }
    const munchkinLift = cat.bodyType === "munchkin" ? 5 * (cat.box.scale || 1) : 0;
    cat.x = cat.box.x - Math.cos(cat.yaw) * 10 * (cat.box.scale || 1);
    cat.y = cat.box.targetY - cat.box.h * 0.26 - munchkinLift;
  } else if (cat.lockTimer > 0) {
    cat.extraAirY = lerp(cat.extraAirY, 0, clamp(dt * 14, 0, 1));
    cat.vx *= Math.pow(0.05, dt);
    cat.vy *= Math.pow(0.05, dt);
    if (cat.clip === "sleep" || cat.clip === "loaf") {
      const movedFar = cat.moodMode !== "quiet" && cat.pointer.active && Math.hypot(cat.pointer.x - cat.x, cat.pointer.y - (cat.y - 30)) > 125;
      if (cat.yarn?.dragging || cat.butterfly || movedFar) {
        cat.lockTimer = 0;
        cat.clip = cat.clip === "sleep" ? "stretch" : "idle";
        cat.clipTime = 0;
        if (cat.clip === "stretch") cat.lockTimer = 1.1;
      } else {
        cat.lockTimer -= dt;
        if (cat.lockTimer <= 0) cat.clip = "idle";
      }
    } else {
      cat.lockTimer -= dt;
      if (cat.lockTimer <= 0) cat.clip = "idle";
    }
  } else {
    cat.extraAirY = lerp(cat.extraAirY, 0, clamp(dt * 14, 0, 1));
    const yarnActive = cat.yarn && (cat.yarn.dragging || Math.hypot(cat.yarn.vx, cat.yarn.vy) > 15);
    const launchSide = cat.box ? (cat.x >= cat.box.x ? 1 : -1) : 1;
    const launchX = cat.box ? clamp(cat.box.x + launchSide * (cat.box.w * 0.86), 56, cat.w - 56) : 0;
    const followPointer = cat.moodMode !== "quiet" && cat.pointer.active;
    const goal = cat.menuTarget
      ? { x: cat.menuTarget.x, y: cat.menuTarget.y, kind: "menu" }
      : yarnActive
        ? { x: cat.yarn.x, y: cat.yarn.y + 4, kind: "yarn" }
        : cat.butterfly
          ? { x: cat.butterfly.x, y: cat.butterfly.groundY, kind: "butterfly" }
          : cat.box && !cat.inBox
            ? { x: launchX, y: clamp(cat.box.targetY + 4, 96, cat.h - 20), kind: "box" }
            : followPointer
              ? { x: cat.pointer.x, y: clamp(cat.pointer.y + 24, 92, cat.h - 24), kind: "pointer" }
              : cat.moodMode === "quiet" && Math.hypot(cat.homeX - cat.x, cat.homeY - cat.y) > 48
                ? { x: cat.homeX, y: cat.homeY, kind: "home" }
                : null;

    if (goal) {
      const dx = goal.x - cat.x;
      const dy = goal.y - cat.y;
      const dist = Math.hypot(dx, dy);
      const stopRadius = goal.kind === "menu" ? 14 : goal.kind === "box" ? 22 : goal.kind === "yarn" ? 36 : goal.kind === "butterfly" ? 42 : goal.kind === "home" ? 24 : 58;
      if (dist > stopRadius) {
        const fast = goal.kind !== "home" && (dist > 140 || goal.kind === "yarn" || goal.kind === "menu" || goal.kind === "butterfly" || goal.kind === "box");
        const speedMul = cat.bodyType === "munchkin" ? 0.92 : 1;
        const baseMax = goal.kind === "menu" ? 640 : fast ? 290 : 118;
        const maxSpd = baseMax * speedMul;
        cat.vx = lerp(cat.vx, (dx / dist) * maxSpd, clamp(dt * (goal.kind === "menu" ? 16 : 9.5), 0, 1));
        cat.vy = lerp(cat.vy, (dy / dist) * maxSpd, clamp(dt * (goal.kind === "menu" ? 16 : 9.5), 0, 1));
        cat.x = clamp(cat.x + cat.vx * dt, 56, cat.w - 56);
        cat.y = clamp(cat.y + cat.vy * dt, 92, cat.h - 24);
        cat.targetYaw = Math.atan2(dy, dx);
        const speed = Math.hypot(cat.vx, cat.vy);
        cat.clip = speed > 155 ? "run" : "walk";
        cat.idleSec = 0;

        cat.dustTimer -= dt;
        if (speed > 165 && cat.dustTimer <= 0) {
          cat.dustTimer = 0.13;
          spawnParticles(cat, cat.x - Math.cos(cat.yaw) * 24, cat.y - 4, "rgba(11,77,255,0.34)", 2, "dust");
        }
      } else {
        cat.vx *= Math.pow(0.02, dt);
        cat.vy *= Math.pow(0.02, dt);
        if (goal.kind === "menu" && cat.menuTarget) {
          const mt = cat.menuTarget;
          cat.targetYaw = Math.atan2(mt.menuY - (cat.y - 26), mt.menuX - cat.x);
          cat.clip = mt.menuX >= cat.x ? "rightPaw" : "leftPaw";
          cat.clipTime = 0;
          cat.lockTimer = 0.62;
          cat.meowBubble = mt.label;
          cat.meowTimer = 0.9;
          spawnParticles(cat, (cat.x + mt.menuX) * 0.5, cat.y - 34, "#FFF038", 5, "star");
          cat.menuTarget = null;
          events.push("menu-poke");
        } else if (goal.kind === "yarn" && cat.yarn && !cat.yarn.dragging) {
          cat.yarn.vx = Math.cos(cat.yaw) * (190 + Math.random() * 110);
          cat.yarn.vy = -180 - Math.random() * 65;
          triggerAction(cat, Math.random() > 0.5 ? "leftPaw" : "rightPaw");
          events.push("yarn-bat");
        } else if (goal.kind === "butterfly" && cat.butterfly) {
          cat.targetYaw = Math.atan2(cat.butterfly.y - (cat.y - 30), cat.butterfly.x - cat.x);
          if (cat.butterfly.hopCooldown <= 0) {
            cat.butterfly.hopCooldown = 1.05;
            cat.extraAirY = 30;
            cat.clip = "bothPaws";
            cat.clipTime = 0;
            cat.lockTimer = 0.55;
            impulseSquash(cat, -2.5, 3.8);
            spawnParticles(cat, cat.butterfly.x, cat.butterfly.y, "#FFF038", 7, "star");
            events.push("butterfly-bat");
          } else {
            cat.clip = "sit";
          }
        } else if (goal.kind === "box" && cat.box) {
          cat.targetYaw = Math.atan2(cat.box.targetY - cat.y - 16, cat.box.x - cat.x);
          if (!cat.box.landed) {
            cat.clip = "sit";
          } else {
            cat.box.phase = "crouch";
            cat.box.phaseT = 0;
            cat.clip = "sit";
            cat.clipTime = 0;
            impulseSquash(cat, 3.4, -4.0);
          }
        } else {
          stepIdleTheater(cat, dt);
          if (cat.pointer.active) cat.targetYaw = Math.atan2(cat.pointer.y - (cat.y - 24), cat.pointer.x - cat.x);
        }
      }
    } else {
      cat.vx *= Math.pow(0.04, dt);
      cat.vy *= Math.pow(0.04, dt);
      stepIdleTheater(cat, dt);
      if (cat.pointer.active) {
        cat.targetYaw = Math.atan2(cat.pointer.y - (cat.y - 24), cat.pointer.x - cat.x);
      }
    }
  }

  cat.yaw = lerpAngle(cat.yaw, cat.targetYaw, clamp(dt * 10, 0, 1));

  for (let i = cat.particles.length - 1; i >= 0; i -= 1) {
    const pt = cat.particles[i];
    pt.life -= dt;
    pt.vy += (pt.kind === "star" || pt.kind === "heart" ? -20 : pt.kind === "dust" ? 28 : 280) * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.life <= 0) cat.particles.splice(i, 1);
  }

  return events;
}

// 曼赤肯短腿變形：將四肢骨長精準縮至 MUNCHKIN_LEG_SCALE（0.52x），
// 並依前後肩／髖距地高度同步下沉軀幹與頭耳，使四爪於站、走、坐、趴、伸懶腰時皆穩貼地線不懸空不穿地。
function applyBodyTypeToPose(rawPose, bodyType = "standard") {
  if (bodyType !== "munchkin") return rawPose;

  const legScale = MUNCHKIN_LEG_SCALE;
  const clonePt = (pt) => ({ x: pt.x, y: pt.y, z: pt.z });
  const p = {
    ...rawPose,
    pelvis: clonePt(rawPose.pelvis),
    spine: clonePt(rawPose.spine),
    chest: clonePt(rawPose.chest),
    neck: clonePt(rawPose.neck),
    head: clonePt(rawPose.head),
    earL: clonePt(rawPose.earL),
    earR: clonePt(rawPose.earR),
    shoulderFL: clonePt(rawPose.shoulderFL),
    shoulderFR: clonePt(rawPose.shoulderFR),
    pawFL: clonePt(rawPose.pawFL),
    pawFR: clonePt(rawPose.pawFR),
    hipBL: clonePt(rawPose.hipBL),
    hipBR: clonePt(rawPose.hipBR),
    pawBL: clonePt(rawPose.pawBL),
    pawBR: clonePt(rawPose.pawBR),
    tail: rawPose.tail.map(clonePt),
  };

  // 翻肚打滾或側倒時身體已貼地，僅縮短四肢不額外下壓軀幹
  const isRolled = Math.abs(p.bodyRoll || 0) > 0.22;
  const rawFrontDrop = Math.max(0, (GROUND_PAW_Y - Math.min(p.shoulderFL.y, p.shoulderFR.y)) * (1 - legScale));
  const rawBackDrop = Math.max(0, (GROUND_PAW_Y - Math.min(p.hipBL.y, p.hipBR.y)) * (1 - legScale));

  // 捲尾小睡時肩髖參考點在軀幹上方，限制下沉深度避免肚皮沉入地面下
  const frontMaxSink = Math.max(0, -7.8 - p.chest.y);
  const backMaxSink = Math.max(0, -7.8 - p.pelvis.y);
  const frontDrop = isRolled ? 0 : Math.min(rawFrontDrop, frontMaxSink);
  const backDrop = isRolled ? 0 : Math.min(rawBackDrop, backMaxSink);
  const midDrop = (frontDrop + backDrop) * 0.5;

  const shrinkLimb = (root, paw, dropY) => {
    const dx = (paw.x - root.x) * legScale;
    const dy = (paw.y - root.y) * legScale;
    const dz = (paw.z - root.z) * legScale;
    root.y += dropY;
    paw.x = root.x + dx;
    paw.y = root.y + dy;
    paw.z = root.z + dz;
  };

  shrinkLimb(p.shoulderFL, p.pawFL, frontDrop);
  shrinkLimb(p.shoulderFR, p.pawFR, frontDrop);
  shrinkLimb(p.hipBL, p.pawBL, backDrop);
  shrinkLimb(p.hipBR, p.pawBR, backDrop);

  p.pelvis.y += backDrop;
  p.spine.y += midDrop;
  p.chest.y += frontDrop;
  p.neck.y += frontDrop;
  p.head.y += frontDrop;
  p.earL.y += frontDrop;
  p.earR.y += frontDrop;
  for (const tp of p.tail) {
    tp.y += backDrop;
  }

  return p;
}

// 將 3D 骨骼依方位角 yaw、俯角與體型（standard / munchkin）投影為 2D 螢幕像素座標，保留深度值 depth。
function projectPose(
  clipId,
  u,
  yawRad,
  originX,
  originY,
  scale = 1.25,
  squashX = 1,
  squashY = 1,
  extraAirY = 0,
  bodyType = "standard",
  pawSync = null,
) {
  const safeBodyType = bodyType === "munchkin" ? "munchkin" : "standard";
  // 肉掌互動同步微表情：長按亮爪時雙耳微向後壓平＋微炸毛；懸停時雙耳微豎；呼嚕開花時尾尖輕擺
  const poseRaw = evaluateClip(clipId, u);
  const pose = applyBodyTypeToPose(poseRaw, safeBodyType);
  if (pawSync?.active) {
    if (pawSync.mood === "claw") {
      pose.earL = { x: pose.earL.x - 1.6, y: pose.earL.y + 5.8, z: pose.earL.z - 5.2 };
      pose.earR = { x: pose.earR.x - 1.6, y: pose.earR.y + 5.8, z: pose.earR.z + 5.2 };
      pose.tailPuff = Math.max(pose.tailPuff || 0, 0.58);
    } else if (pawSync.mood === "hover") {
      pose.earL = { x: pose.earL.x + 0.8, y: pose.earL.y - 1.2, z: pose.earL.z };
      pose.earR = { x: pose.earR.x + 0.8, y: pose.earR.y - 1.2, z: pose.earR.z };
    } else if (pawSync.mood === "squish" || pawSync.mood === "bloom") {
      const wag = Math.sin(u * Math.PI * 4) * (pawSync.mood === "bloom" ? 5.2 : 2.6);
      pose.tail[3] = { ...pose.tail[3], z: pose.tail[3].z + wag * 0.6 };
      pose.tail[4] = { ...pose.tail[4], z: pose.tail[4].z + wag };
    }
  }
  const yaw = yawRad + (pose.yawSpin || 0);
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const tiltY = 0.24;
  const lift = (pose.airLift || 0) + extraAirY;

  const proj = (pt) => {
    let lx = pt.x;
    let ly = pt.y;
    let lz = pt.z;
    if (pose.bodyRoll) {
      const cr = Math.cos(pose.bodyRoll);
      const sr = Math.sin(pose.bodyRoll);
      const ry = (ly + 14) * cr - lz * sr - 14;
      const rz = (ly + 14) * sr + lz * cr;
      ly = ry;
      lz = rz;
    }
    const rx = lx * cy - lz * sy;
    const rz = lx * sy + lz * cy;
    return {
      x: originX + rx * scale * squashX,
      y: originY + (ly - lift + rz * tiltY) * scale * squashY,
      depth: rz,
    };
  };

  return {
    pose,
    yaw,
    scale,
    lift,
    bodyType: safeBodyType,
    legScale: safeBodyType === "munchkin" ? MUNCHKIN_LEG_SCALE : 1,
    bodyRoundness: safeBodyType === "munchkin" ? MUNCHKIN_ROUNDNESS : 1,
    pelvis: proj(pose.pelvis),
    spine: proj(pose.spine),
    chest: proj(pose.chest),
    neck: proj(pose.neck),
    head: proj(pose.head),
    earL: proj(pose.earL),
    earR: proj(pose.earR),
    shoulderFL: proj(pose.shoulderFL),
    shoulderFR: proj(pose.shoulderFR),
    pawFL: proj(pose.pawFL),
    pawFR: proj(pose.pawFR),
    hipBL: proj(pose.hipBL),
    hipBR: proj(pose.hipBR),
    pawBL: proj(pose.pawBL),
    pawBR: proj(pose.pawBR),
    tail: pose.tail.map(proj),
    projectPoint: proj,
    boneCount: 18,
  };
}

__exp["BODY_TYPES"] = BODY_TYPES;
__exp["MOOD_MODES"] = MOOD_MODES;
__exp["MUNCHKIN_LEG_SCALE"] = MUNCHKIN_LEG_SCALE;
__exp["MUNCHKIN_ROUNDNESS"] = MUNCHKIN_ROUNDNESS;
__exp["DIRECTIONS_8"] = DIRECTIONS_8;
__exp["createCatState"] = createCatState;
__exp["resizeStage"] = resizeStage;
__exp["impulseSquash"] = impulseSquash;
__exp["spawnParticles"] = spawnParticles;
__exp["setPointer"] = setPointer;
__exp["startDragYarn"] = startDragYarn;
__exp["endDragYarn"] = endDragYarn;
__exp["interactBoxAt"] = interactBoxAt;
__exp["triggerAction"] = triggerAction;
__exp["stepCat"] = stepCat;
__exp["applyBodyTypeToPose"] = applyBodyTypeToPose;
__exp["projectPose"] = projectPose;

},
"src/core/materials.js": function (__exp, __req) {
// 管什麼：5 種高辨識度毛長與質感系統（柔順短毛／毛茸茸／蓬鬆長毛／星塵亮粉／手作毛線），以順毛方向尖瓣毛撇（Tapered Directional Fur Wisps）＋羊毛氈微毛邊＋內部柔絲毛流呈現軟萌毛髮質感。
// 誰呼叫：renderer.js、coats.js、塗裝工作室與 tests/core.test.mjs。
// 關鍵數值：MATERIAL_IDS 為 5 款主材質；臉部前緣 ±50° 絕對禁區（cos 54°≈0.58 漸淡至 0）徹底杜絕側面嘴前長腫瘤感。

const MATERIAL_IDS = ["short_fur", "fluffy", "long_fur", "stardust", "knit"];
const DEFAULT_MATERIAL_ID = "short_fur";

const LEGACY_MATERIAL_MAP = {
  plush: "short_fur",
  sticker: "short_fur",
  velvet: "fluffy",
};

const MATERIALS = {
  short_fur: {
    id: "short_fur",
    name: "柔順短毛",
    shortName: "短毛",
    description: "俐落圓潤的經典英短／美短光滑輪廓，搭配細膩暖霧光澤",
    defaultStrength: 0.55,
    animated: false,
  },
  fluffy: {
    id: "fluffy",
    name: "毛茸茸",
    shortName: "毛茸茸",
    description: "順毛尖瓣腮毛、可愛小呆毛、羊毛氈微毛邊與蓬鬆毛球羽尾，軟萌不顯腫",
    defaultStrength: 0.72,
    animated: false,
  },
  long_fur: {
    id: "long_fur",
    name: "蓬鬆長毛",
    shortName: "長毛",
    description: "布偶／波斯感多層垂墜胸圍脖、耳尖聰明毛、柔長頰毛與 1.58× 羽毛大掃把尾",
    defaultStrength: 0.78,
    animated: false,
  },
  stardust: {
    id: "stardust",
    name: "星塵亮粉",
    shortName: "星塵粉",
    description: "柔和銀河幻彩微光與呼吸閃爍的四芒星微鑽亮粉",
    defaultStrength: 0.74,
    animated: true,
  },
  knit: {
    id: "knit",
    name: "手作毛線",
    shortName: "毛線織",
    description: "立體 V 字雙股針織毛衣羅紋與柔暖毛線質感",
    defaultStrength: 0.65,
    animated: false,
  },
};

const MATERIAL_LIST = MATERIAL_IDS.map((id) => MATERIALS[id]);

function isValidMaterial(id) {
  return typeof id === "string" && Object.prototype.hasOwnProperty.call(MATERIALS, id);
}

function resolveMaterialId(id) {
  if (typeof id !== "string") return DEFAULT_MATERIAL_ID;
  if (Object.prototype.hasOwnProperty.call(MATERIALS, id)) return id;
  if (Object.prototype.hasOwnProperty.call(LEGACY_MATERIAL_MAP, id)) return LEGACY_MATERIAL_MAP[id];
  return DEFAULT_MATERIAL_ID;
}

function normalizeMaterial(id = DEFAULT_MATERIAL_ID, strength = null) {
  const safeId = resolveMaterialId(id);
  const def = MATERIALS[safeId].defaultStrength;
  const num = Number(strength);
  const safeStrength = Number.isFinite(num) ? Math.max(0, Math.min(1, Number(num.toFixed(2)))) : def;
  return { id: safeId, strength: safeStrength, meta: MATERIALS[safeId] };
}

// 依毛長材質回傳尾巴寬度倍率（蓬鬆長毛 1.58× 羽毛大掃把尾、毛茸茸 1.24× 蓬鬆毛球尾）
function getTailFurScale(materialId = DEFAULT_MATERIAL_ID, strength = null) {
  const { id, strength: amt } = normalizeMaterial(materialId, strength);
  const factor = 0.45 + 0.55 * amt;
  if (id === "long_fur") return 1 + 0.58 * factor;
  if (id === "fluffy") return 1 + 0.24 * factor;
  return 1;
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// 臉部前緣 ±50° 絕對禁區計算：回傳該側輪廓（screenSide = -1 左 / +1 右）允許長腮毛的權重（0 = 嘴吻前側禁區，1 = 後臉頰／正面雙頰）
function computeCheekVisibility(screenSide, facing) {
  const sideAlign = screenSide * facing;
  // cos(54°) ≈ 0.588：比 ±50° 更嚴謹，確保 0° 與 45° 的嘴吻前側權重完全為 0
  return smoothstep(0.58, 0.06, sideAlign);
}

function hash2d(x, y) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

const tileCache = new Map();

function createTileCanvas(w, h, drawFn) {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  drawFn(ctx, w, h);
  return c;
}

function getShortFurTile() {
  if (tileCache.has("short_fur")) return tileCache.get("short_fur");
  const tile = createTileCanvas(64, 64, (ctx, w, h) => {
    ctx.lineCap = "round";
    for (let i = 0; i < 72; i += 1) {
      const rx = hash2d(i, 11) * w;
      const ry = hash2d(i, 29) * h;
      const light = hash2d(i, 47) > 0.34;
      ctx.strokeStyle = light ? "rgba(255, 252, 246, 0.14)" : "rgba(38, 44, 62, 0.035)";
      ctx.lineWidth = 0.95;
      const dx = (hash2d(i, 61) - 0.5) * 1.4;
      const dy = 2.2 + hash2d(i, 73) * 1.8;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + dx, ry + dy);
      ctx.stroke();
    }
  });
  tileCache.set("short_fur", tile);
  return tile;
}

// 2× 解析度細膩均勻「羊毛氈順毛短柔絲」平鋪紋理（細密柔和微弧短細絲，不顯雜亂也不顯髒）
function getSoftFurStrandTile() {
  if (tileCache.has("fluffy_strands_v2")) return tileCache.get("fluffy_strands_v2");
  const tile = createTileCanvas(128, 128, (ctx, w, h) => {
    ctx.lineCap = "round";
    for (let i = 0; i < 58; i += 1) {
      const bx = hash2d(i, 7) * w;
      const by = hash2d(i, 19) * h;
      const lean = (hash2d(i, 31) - 0.5) * 2.6;
      const len = 4.6 + hash2d(i, 43) * 3.6;
      const light = hash2d(i, 59) > 0.34;

      for (let j = 0; j < 2; j += 1) {
        const sx = bx + j * 2.8;
        const sy = by + j * 1.1;
        const ex = sx + lean;
        const ey = sy + len;
        const cx = (sx + ex) * 0.5 + lean * 0.45;
        const cy = (sy + ey) * 0.5;

        for (const wx of [0, -w, w]) {
          for (const wy of [0, -h, h]) {
            const px = sx + wx;
            const py = sy + wy;
            if (px < -14 || px > w + 14 || py < -14 || py > h + 14) continue;
            ctx.strokeStyle = light ? "rgba(255, 253, 248, 0.25)" : "rgba(32, 38, 56, 0.048)";
            ctx.lineWidth = light ? 1.35 : 1.05;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.quadraticCurveTo(cx + wx, cy + wy, ex + wx, ey + wy);
            ctx.stroke();
          }
        }
      }
    }
  });
  tileCache.set("fluffy_strands_v2", tile);
  return tile;
}

// 2× 解析度「布偶長毛絲緞柔絲」平鋪紋理（均勻修長微弧絲髮，一眼呈現柔滑長毛質感）
function getLongSilkFurTile() {
  if (tileCache.has("long_fur_strands_v2")) return tileCache.get("long_fur_strands_v2");
  const tile = createTileCanvas(128, 128, (ctx, w, h) => {
    ctx.lineCap = "round";
    for (let i = 0; i < 46; i += 1) {
      const bx = hash2d(i, 13) * w;
      const by = hash2d(i, 29) * h;
      const sway = (hash2d(i, 41) - 0.5) * 3.8;
      const len = 10.0 + hash2d(i, 53) * 6.5;
      const light = hash2d(i, 67) > 0.3;

      for (let j = 0; j < 2; j += 1) {
        const sx = bx + j * 3.0;
        const sy = by + j * 1.2;
        const ex = sx + sway;
        const ey = sy + len;
        const cx = sx + sway * 0.72;
        const cy = sy + len * 0.52;

        for (const wx of [0, -w, w]) {
          for (const wy of [0, -h, h]) {
            const px = sx + wx;
            const py = sy + wy;
            if (px < -20 || px > w + 20 || py < -20 || py > h + 20) continue;
            ctx.strokeStyle = light ? "rgba(255, 253, 248, 0.28)" : "rgba(30, 36, 54, 0.055)";
            ctx.lineWidth = light ? 1.3 : 1.0;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.quadraticCurveTo(cx + wx, cy + wy, ex + wx, ey + wy);
            ctx.stroke();
          }
        }
      }
    }
  });
  tileCache.set("long_fur_strands_v2", tile);
  return tile;
}

function getKnitTile() {
  if (tileCache.has("knit")) return tileCache.get("knit");
  const tile = createTileCanvas(16, 12, (ctx, w, h) => {
    const stepX = 8;
    const stepY = 6;
    ctx.lineCap = "round";
    for (let y = -stepY; y <= h + stepY; y += stepY) {
      for (let x = -stepX; x <= w + stepX; x += stepX) {
        ctx.strokeStyle = "rgba(20, 24, 40, 0.18)";
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(x - stepX * 0.5, y - stepY * 0.5);
        ctx.lineTo(x - stepX * 0.5, y + stepY * 0.5);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 252, 245, 0.44)";
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(x - 2.7, y - 2.5);
        ctx.quadraticCurveTo(x - 1.4, y + 0.5, x - 0.2, y + 2.5);
        ctx.stroke();

        ctx.strokeStyle = "rgba(18, 22, 38, 0.26)";
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.moveTo(x + 2.7, y - 2.5);
        ctx.quadraticCurveTo(x + 1.4, y + 0.5, x + 0.2, y + 2.5);
        ctx.stroke();
      }
    }
  });
  tileCache.set("knit", tile);
  return tile;
}

function drawTinySparkle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
  ctx.fill();
}

// 專用正統插畫「尖尾水滴／柳葉順毛撇」：底部飽滿自然融入身體輪廓、中段柔彎、尾端俐落收成柔和微圓尖點（繪本／三麗鷗／動森手繪毛尖）
function drawTaperedFurTuft(ctx, bx, by, angle, length, baseWidth, curve, color) {
  if (!ctx || length <= 0.4 || baseWidth <= 0.4) return;
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(angle);
  ctx.fillStyle = color;

  const hw = baseWidth * 0.5;
  // 柔和微圓尖點：保持軟萌繪本毛尖感（絕不圓腫成泡泡，也絕不尖銳刺手）
  const tipR = clamp(hw * 0.24, 0.6, 1.55);
  const cMid = curve * 0.46;

  ctx.beginPath();
  ctx.moveTo(0, -hw);
  ctx.quadraticCurveTo(length * 0.48, -hw * 0.72 + cMid, length - tipR * 0.52, curve - tipR * 0.74);
  ctx.quadraticCurveTo(length + tipR * 0.78, curve, length - tipR * 0.52, curve + tipR * 0.74);
  ctx.quadraticCurveTo(length * 0.48, hw * 0.72 + cMid, 0, hw);
  ctx.quadraticCurveTo(-hw * 0.46, 0, 0, -hw);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// 沿折線依比例 t ∈ [0, 1] 均勻採樣位置與切線角
function samplePolyline(pts, t) {
  const n = pts.length;
  if (n < 2) return { x: pts[0]?.x || 0, y: pts[0]?.y || 0, ang: 0 };
  const clamped = clamp(t, 0, 1);
  const scaled = clamped * (n - 1);
  const idx = Math.min(n - 2, Math.floor(scaled));
  const localT = scaled - idx;
  const a = pts[idx];
  const b = pts[idx + 1];
  return {
    x: a.x + (b.x - a.x) * localT,
    y: a.y + (b.y - a.y) * localT,
    ang: Math.atan2(b.y - a.y, b.x - a.x),
  };
}

// 繪製柔和雙層微弧毛絲筆觸（低飽和暖亮絲＋極淡影絲，不搶眼卻立體有毛流觸感）
function drawSilkHairStroke(ctx, x0, y0, cx, cy, x1, y1, { lightColor, shadowColor, width, shadowShiftX = 0.65, shadowShiftY = 0.5 }) {
  ctx.lineCap = "round";
  if (shadowColor) {
    ctx.strokeStyle = shadowColor;
    ctx.lineWidth = width * 0.92;
    ctx.beginPath();
    ctx.moveTo(x0 + shadowShiftX, y0 + shadowShiftY);
    ctx.quadraticCurveTo(cx + shadowShiftX, cy + shadowShiftY, x1 + shadowShiftX, y1 + shadowShiftY);
    ctx.stroke();
  }
  ctx.strokeStyle = lightColor;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
}

// 繪製頭頂可愛小呆毛：正面／背面精巧從雙耳中央 V 谷微翹；側面順著耳後微彎，絕不侵佔額頭
function drawCrownAhoge(ctx, s, k, facing, color, isLong) {
  const absF = Math.abs(facing);
  const frontBackVis = smoothstep(0.58, 0.12, absF);
  if (frontBackVis > 0.04) {
    const baseX = -facing * 1.4 * s;
    const baseY = -16.4 * s;
    const mainLen = (isLong ? 9.0 : 7.4) * s * k * frontBackVis;
    const mainW = (isLong ? 5.2 : 4.5) * s * k * frontBackVis;
    const subLen = (isLong ? 6.4 : 5.0) * s * k * frontBackVis;
    const subW = (isLong ? 4.0 : 3.4) * s * k * frontBackVis;
    drawTaperedFurTuft(ctx, baseX, baseY, -Math.PI * 0.5 - 0.18, mainLen, mainW, 2.2 * s * k * frontBackVis, color);
    drawTaperedFurTuft(ctx, baseX + 1.4 * s, baseY + 0.6 * s, -Math.PI * 0.5 + 0.34, subLen, subW, 1.1 * s * k * frontBackVis, color);
  }

  // 3/4 與正側面：於耳後順著後腦勺弧度往後下方自然微貼，絕不翹起雜刺也不侵佔額頭
  const sideVis = smoothstep(0.32, 0.78, absF);
  if (sideVis > 0.04) {
    const backSign = facing >= 0 ? -1 : 1;
    const bx = backSign * 10.6 * s;
    const by = -9.8 * s;
    // 順著後腦弧線朝後下方柔垂（完全貼合後頸輪廓流向）
    const baseAng = backSign > 0 ? 0.62 : Math.PI - 0.62;
    drawTaperedFurTuft(
      ctx,
      bx,
      by,
      baseAng,
      (isLong ? 7.2 : 5.4) * s * k * sideVis,
      (isLong ? 6.0 : 4.8) * s * k * sideVis,
      backSign * (isLong ? 1.4 : 0.85) * s * k * sideVis,
      color,
    );
  }
}

// 繪製臉頰腮毛（嚴格遵守 ±50° 嘴吻禁區：正側面只長在耳根後方與後頰往後下斜撇，絕不跑到眼睛與嘴巴前面！）
function drawCheekFluff(ctx, s, k, facing, color, isLong) {
  for (const screenSide of [-1, 1]) {
    const w = computeCheekVisibility(screenSide, facing);
    if (w <= 0.04) continue;

    const rearFactor = smoothstep(0.0, -0.82, screenSide * facing);
    const outBase = screenSide > 0 ? 0 : Math.PI;
    const downAngle = (rad) => outBase + screenSide * rad;
    const curveDown = (amt) => screenSide * amt;

    if (!isLong) {
      // 毛茸茸：2 層緊密柔和軟萌微尖腮毛（順耳下往後下輕撇，零鋸齒零蟹腳感）
      drawTaperedFurTuft(
        ctx,
        screenSide * 14.0 * s,
        3.2 * s,
        downAngle(0.28 + rearFactor * 0.22),
        8.2 * s * k * w,
        7.4 * s * k * w,
        curveDown(1.0 * s * k * w),
        color,
      );
      drawTaperedFurTuft(
        ctx,
        screenSide * 12.6 * s,
        6.5 * s,
        downAngle(0.58 + rearFactor * 0.16),
        7.6 * s * k * w,
        6.8 * s * k * w,
        curveDown(0.95 * s * k * w),
        color,
      );

      // 正側與 3/4 側面：耳後下緣順毛流（順著後腦往下貼合肩背，不朝水平亂翹）
      if (rearFactor > 0.25) {
        drawTaperedFurTuft(
          ctx,
          screenSide * 13.8 * s,
          -3.6 * s,
          downAngle(0.62),
          6.8 * s * k * rearFactor,
          6.2 * s * k * rearFactor,
          curveDown(1.25 * s * k * rearFactor),
          color,
        );
        drawTaperedFurTuft(
          ctx,
          screenSide * 14.6 * s,
          1.2 * s,
          downAngle(0.76),
          7.2 * s * k * rearFactor,
          6.4 * s * k * rearFactor,
          curveDown(1.25 * s * k * rearFactor),
          color,
        );
      }
    } else {
      // 蓬鬆長毛：3 層寬底緊密疊合之布偶垂順長頰毛（柔垂優雅、零尖刺缺口）
      drawTaperedFurTuft(
        ctx,
        screenSide * 13.6 * s,
        2.2 * s,
        downAngle(0.36 + rearFactor * 0.2),
        10.2 * s * k * w,
        8.4 * s * k * w,
        curveDown(1.75 * s * k * w),
        color,
      );
      drawTaperedFurTuft(
        ctx,
        screenSide * 12.4 * s,
        5.5 * s,
        downAngle(0.64 + rearFactor * 0.16),
        11.6 * s * k * w,
        9.0 * s * k * w,
        curveDown(1.95 * s * k * w),
        color,
      );
      drawTaperedFurTuft(
        ctx,
        screenSide * 10.4 * s,
        8.8 * s,
        downAngle(0.92 + rearFactor * 0.1),
        9.2 * s * k * w,
        7.8 * s * k * w,
        curveDown(1.3 * s * k * w),
        color,
      );

      // 側面耳後絲滑瀑布落毛，流暢滑入後頸與背毛
      if (rearFactor > 0.22) {
        drawTaperedFurTuft(
          ctx,
          screenSide * 13.4 * s,
          -4.0 * s,
          downAngle(0.66),
          8.8 * s * k * rearFactor,
          7.4 * s * k * rearFactor,
          curveDown(1.7 * s * k * rearFactor),
          color,
        );
        drawTaperedFurTuft(
          ctx,
          screenSide * 14.2 * s,
          0.8 * s,
          downAngle(0.8),
          9.8 * s * k * rearFactor,
          8.0 * s * k * rearFactor,
          curveDown(1.85 * s * k * rearFactor),
          color,
        );
      }
    }
  }
}

// 繪製胸前圍脖（使用真實胸腔半徑 rChest，確保正面豐潤、側面自然垂墜在下巴下方絕不凸出鼻前）
function drawChestRuff(ctx, L, s, k, facing, frontAmt, rChest, color, isLong) {
  const frontVis = smoothstep(-0.35, 0.25, frontAmt);

  // 1) 正面與 3/4 側面可見之圍脖扇領
  if (frontVis > 0.04) {
    const ruffX = L.chest.x + facing * (rChest * 0.56) * s;
    const ruffY = L.chest.y + 0.6 * s;
    const spread = 0.45 + 0.55 * Math.abs(frontAmt);

    if (!isLong) {
      // 毛茸茸：輕巧 3 瓣小胸圍脖 ＋ 兩側肩領微蓬羽毛（正面也能一眼看出胸前毛茸茸！）
      const fanCenter = Math.PI * 0.5 - facing * 0.24;
      const petals = [
        { ox: -6.4, oy: 0.2, sp: -0.4, len: 7.4, w: 6.0, c: 0.85 },
        { ox: 0, oy: 1.0, sp: 0, len: 8.6, w: 6.6, c: -facing * 0.5 },
        { ox: 6.4, oy: 0.2, sp: 0.4, len: 7.4, w: 6.0, c: -0.85 },
      ];
      for (const pt of petals) {
        drawTaperedFurTuft(
          ctx,
          ruffX + pt.ox * spread * s,
          ruffY + pt.oy * s,
          fanCenter + pt.sp * spread,
          pt.len * s * k * frontVis,
          pt.w * s * k * frontVis,
          pt.c * s * k * frontVis,
          color,
        );
      }
      // 正面肩領微蓬外緣
      const frontSquare = smoothstep(0.25, 0.8, frontAmt);
      if (frontSquare > 0.04) {
        for (const side of [-1, 1]) {
          drawTaperedFurTuft(
            ctx,
            L.chest.x + side * (rChest - 2.2) * s,
            L.chest.y - 0.8 * s,
            side > 0 ? 0.88 : Math.PI - 0.88,
            7.4 * s * k * frontSquare,
            6.0 * s * k * frontSquare,
            side * 0.9 * s * k * frontSquare,
            color,
          );
        }
      }
    } else {
      // 蓬鬆長毛：5 片豐厚優雅垂墜布偶大圍脖 ＋ 正面雙側華麗肩領羽毛
      const fanCenter = Math.PI * 0.5 - facing * 0.28;
      const petals = [
        { ox: -10.8, oy: -0.8, sp: -0.62, len: 10.6, w: 7.2, c: 1.4 },
        { ox: -5.6, oy: 0.3, sp: -0.3, len: 12.2, w: 7.8, c: 0.95 },
        { ox: 0, oy: 1.0, sp: 0, len: 13.4, w: 8.2, c: -facing * 0.6 },
        { ox: 5.6, oy: 0.3, sp: 0.3, len: 12.2, w: 7.8, c: -0.95 },
        { ox: 10.8, oy: -0.8, sp: 0.62, len: 10.6, w: 7.2, c: -1.4 },
      ];
      for (const pt of petals) {
        drawTaperedFurTuft(
          ctx,
          ruffX + pt.ox * spread * s,
          ruffY + pt.oy * s,
          fanCenter + pt.sp * spread,
          pt.len * s * k * frontVis,
          pt.w * s * k * frontVis,
          pt.c * s * k * frontVis,
          color,
        );
      }
      const frontSquare = smoothstep(0.2, 0.78, frontAmt);
      if (frontSquare > 0.04) {
        for (const side of [-1, 1]) {
          drawTaperedFurTuft(
            ctx,
            L.chest.x + side * (rChest - 1.6) * s,
            L.chest.y - 1.4 * s,
            side > 0 ? 0.74 : Math.PI - 0.74,
            10.6 * s * k * frontSquare,
            7.8 * s * k * frontSquare,
            side * 1.6 * s * k * frontSquare,
            color,
          );
        }
      }
    }
  }

  // 2) 3/4 與正側面：貼合真實胸腔前表（rChest - 2.4）自然向下垂墜的胸前羽領（絕不凸過鼻尖！）
  const sideVis = smoothstep(0.2, 0.68, Math.abs(facing));
  if (sideVis > 0.04) {
    const dir = facing >= 0 ? 1 : -1;
    const chestEdgeX = L.chest.x + dir * (rChest - 2.4) * s;
    if (!isLong) {
      drawTaperedFurTuft(
        ctx,
        chestEdgeX,
        L.chest.y - 1.6 * s,
        Math.PI * 0.5 - dir * 0.48,
        7.6 * s * k * sideVis,
        5.8 * s * k * sideVis,
        dir * 1.3 * s * k * sideVis,
        color,
      );
      drawTaperedFurTuft(
        ctx,
        chestEdgeX - dir * 0.8 * s,
        L.chest.y + 3.2 * s,
        Math.PI * 0.5 - dir * 0.3,
        7.2 * s * k * sideVis,
        5.6 * s * k * sideVis,
        dir * 1.1 * s * k * sideVis,
        color,
      );
    } else {
      drawTaperedFurTuft(
        ctx,
        chestEdgeX + dir * 0.2 * s,
        L.chest.y - 3.2 * s,
        Math.PI * 0.5 - dir * 0.56,
        11.2 * s * k * sideVis,
        7.4 * s * k * sideVis,
        dir * 2.1 * s * k * sideVis,
        color,
      );
      drawTaperedFurTuft(
        ctx,
        chestEdgeX + dir * 0.4 * s,
        L.chest.y + 1.4 * s,
        Math.PI * 0.5 - dir * 0.4,
        12.0 * s * k * sideVis,
        7.8 * s * k * sideVis,
        dir * 2.2 * s * k * sideVis,
        color,
      );
      drawTaperedFurTuft(
        ctx,
        chestEdgeX - dir * 1.2 * s,
        L.chest.y + 5.8 * s,
        Math.PI * 0.5 - dir * 0.2,
        9.8 * s * k * sideVis,
        6.8 * s * k * sideVis,
        dir * 1.45 * s * k * sideVis,
        color,
      );
    }
  }

  // 3) 背面可見的兩側圍脖肩領外緣
  const backCollarVis = smoothstep(0.15, -0.55, frontAmt);
  if (backCollarVis > 0.04) {
    const len = (isLong ? 10.0 : 6.6) * s * k * backCollarVis;
    const w = (isLong ? 7.2 : 5.4) * s * k * backCollarVis;
    for (const side of [-1, 1]) {
      drawTaperedFurTuft(
        ctx,
        L.chest.x + side * (rChest - 2.2) * s,
        L.chest.y - 1.2 * s,
        side > 0 ? 0.62 : Math.PI - 0.62,
        len,
        w,
        side * 1.4 * s * k * backCollarVis,
        color,
      );
    }
  }
}

// 繪製背脊、側腹與臀部順毛流（依真實動態軀幹半徑貼表生長，順著 脖子→背脊→尾根 貼身往後斜撇！）
function drawBackAndRumpFur(ctx, L, s, k, facing, frontAmt, rChest, rSpine, rPelvis, color, isLong) {
  const sideVis = smoothstep(0.18, 0.65, Math.abs(facing));

  // 1) 側面／3/4 視角：沿真實背線表面往後斜撇出柔和毛尖（絕不埋進身體、也絕不垂直長圓泡）
  if (sideVis > 0.04) {
    const backDir = facing >= 0 ? -1 : 1;
    const dx = L.pelvis.x - L.chest.x;
    const dy = L.pelvis.y - L.chest.y;
    const segLen = Math.hypot(dx, dy) || 1;
    const tx = dx / segLen;
    const ty = dy / segLen;
    let nx = -ty;
    let ny = tx;
    if (ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    const spineAng = Math.atan2(ty, tx);
    // 計算從背脊切線朝上方外法線旋轉的正負號（確保毛尖永遠微微朝背外抬起、再彎回順貼體表）
    const cross = tx * ny - ty * nx;
    const liftSign = cross >= 0 ? 1 : -1;

    const rAt = (t) => (t < 0.5 ? lerp(rChest, rSpine, t * 2) : lerp(rSpine, rPelvis, (t - 0.5) * 2));
    const spineSamples = isLong
      ? [
          { t: 0.12, lift: 0.44, len: 9.4, w: 6.8 },
          { t: 0.42, lift: 0.4, len: 10.6, w: 7.4 },
          { t: 0.72, lift: 0.36, len: 11.0, w: 7.6 },
        ]
      : [
          { t: 0.14, lift: 0.42, len: 6.8, w: 5.6 },
          { t: 0.45, lift: 0.38, len: 7.4, w: 6.0 },
          { t: 0.76, lift: 0.34, len: 7.2, w: 5.8 },
        ];

    for (const sp of spineSamples) {
      const surfOff = (rAt(sp.t) - 2.6) * s;
      const bx = L.chest.x + dx * sp.t + nx * surfOff;
      const by = L.chest.y + dy * sp.t + ny * surfOff;
      drawTaperedFurTuft(
        ctx,
        bx,
        by,
        spineAng + liftSign * sp.lift,
        sp.len * s * k * sideVis,
        sp.w * s * k * sideVis,
        -liftSign * (isLong ? 1.9 : 1.05) * s * k * sideVis,
        color,
      );
    }

    // 臀部後緣真實表面（rPelvis - 2.8）柔順垂毛（長毛優雅垂裙、毛茸茸蓬鬆小臀毛）
    const rumpAng1 = Math.PI * 0.5 - backDir * 0.66;
    const rumpAng2 = Math.PI * 0.5 - backDir * 0.34;
    drawTaperedFurTuft(
      ctx,
      L.pelvis.x + backDir * (rPelvis - 2.8) * s,
      L.pelvis.y - 1.2 * s,
      rumpAng1,
      (isLong ? 10.8 : 7.0) * s * k * sideVis,
      (isLong ? 7.4 : 5.8) * s * k * sideVis,
      -backDir * (isLong ? 2.0 : 1.1) * s * k * sideVis,
      color,
    );
    drawTaperedFurTuft(
      ctx,
      L.pelvis.x + backDir * (rPelvis - 3.6) * s,
      L.pelvis.y + 3.8 * s,
      rumpAng2,
      (isLong ? 9.6 : 6.4) * s * k * sideVis,
      (isLong ? 6.8 : 5.4) * s * k * sideVis,
      -backDir * (isLong ? 1.55 : 0.85) * s * k * sideVis,
      color,
    );
  }

  // 2) 正面／背面視角：左右側腹與圓潤臀部兩側之對稱柔垂毛撇（嚴守真實半徑＋貼合垂墜，避免背面與尾巴重疊成鋸齒）
  const flankGlobal = smoothstep(0.24, 0.76, Math.abs(frontAmt));
  if (flankGlobal > 0.04) {
    const backDamp = frontAmt < -0.25 ? 0.82 : 1.0;
    for (const screenSide of [-1, 1]) {
      const safeSide = smoothstep(0.55, 0.05, screenSide * facing);
      const w = flankGlobal * safeSide * backDamp;
      if (w <= 0.04) continue;
      const angUpper = screenSide > 0 ? 1.12 : Math.PI - 1.12;
      const angLower = screenSide > 0 ? 1.24 : Math.PI - 1.24;
      drawTaperedFurTuft(
        ctx,
        L.spine.x + screenSide * (rSpine - 3.0) * s,
        L.spine.y + 0.8 * s,
        angUpper,
        (isLong ? 8.8 : 6.0) * s * k * w,
        (isLong ? 7.2 : 5.6) * s * k * w,
        screenSide * (isLong ? 1.2 : 0.7) * s * k * w,
        color,
      );
      drawTaperedFurTuft(
        ctx,
        L.pelvis.x + screenSide * (rPelvis - 3.4) * s,
        L.pelvis.y + 1.8 * s,
        angLower,
        (isLong ? 9.4 : 6.2) * s * k * w,
        (isLong ? 7.6 : 5.8) * s * k * w,
        screenSide * (isLong ? 1.3 : 0.75) * s * k * w,
        color,
      );
    }
  }
}

// 繪製順尾切線羽毛狀柔順毛流尾巴（單一優雅微彎筆刷羽尖＋雙側貼合柔羽，零分叉鋸齒、零圓珠串感！）
function drawFeatheredTailFur(ctx, tailPts, s, k, color, isLong) {
  if (!tailPts || tailPts.length < 5) return;

  const samples = isLong
    ? [0.22, 0.42, 0.62]
    : [0.26, 0.52];

  for (let idx = 0; idx < samples.length; idx += 1) {
    const t = samples[idx];
    const pt = samplePolyline(tailPts, t);
    const nx = -Math.sin(pt.ang);
    const ny = Math.cos(pt.ang);
    const bell = 0.82 + 0.28 * Math.sin(t * Math.PI);
    const coreOff = (isLong ? 3.2 : 2.1) * s * bell;
    const wispLen = (isLong ? 11.2 : 6.8) * s * k * bell;
    const wispW = (isLong ? 8.0 : 5.8) * s * k * bell;
    // 柔順貼尾斜角（0.24 rad ≈ 14°），讓雙側羽毛如鬆軟松鼠尾般自然包覆收攏，絕不張刺
    const flare = isLong ? 0.24 : 0.22;

    drawTaperedFurTuft(
      ctx,
      pt.x + nx * coreOff,
      pt.y + ny * coreOff,
      pt.ang + flare,
      wispLen,
      wispW,
      -(isLong ? 2.2 : 1.15) * s * k * bell,
      color,
    );
    drawTaperedFurTuft(
      ctx,
      pt.x - nx * coreOff,
      pt.y - ny * coreOff,
      pt.ang - flare,
      wispLen * 0.94,
      wispW * 0.94,
      (isLong ? 2.0 : 1.05) * s * k * bell,
      color,
    );
  }

  // 尾端：單一飽滿流暢的「微彎大毛筆羽尖」，順著尾巴自身曲率收斂（徹底根絕三叉戟與分叉鋸齒！）
  const p2 = tailPts[tailPts.length - 3];
  const p3 = tailPts[tailPts.length - 2];
  const tip = tailPts[tailPts.length - 1];
  const tipAng = Math.atan2(tip.y - p3.y, tip.x - p3.x);
  const v1x = p3.x - p2.x;
  const v1y = p3.y - p2.y;
  const v2x = tip.x - p3.x;
  const v2y = tip.y - p3.y;
  const bendSign = v1x * v2y - v1y * v2x >= 0 ? 1 : -1;
  const backX = tip.x - Math.cos(tipAng) * (isLong ? 4.4 : 3.0) * s;
  const backY = tip.y - Math.sin(tipAng) * (isLong ? 4.4 : 3.0) * s;

  if (!isLong) {
    // 毛茸茸：單一軟萌飽滿微尖毛球羽尖
    drawTaperedFurTuft(ctx, backX, backY, tipAng + bendSign * 0.04, 9.4 * s * k, 8.4 * s * k, bendSign * 1.65 * s * k, color);
  } else {
    // 蓬鬆長毛：單一華麗大掃把彎羽筆刷尖（渾厚豐盈又俐落收尖）
    drawTaperedFurTuft(ctx, backX, backY, tipAng + bendSign * 0.05, 14.4 * s * k, 11.8 * s * k, bendSign * 3.1 * s * k, color);
  }
}

// 外輪廓毛流剪影附加器：在 Pass 1 融入剪影，讓純白刀模貼紙精準包住尖瓣毛流外緣！
function drawFurSilhouetteAttachments(
  ctx,
  { materialId = DEFAULT_MATERIAL_ID, strength = null, L, proj, coat, earStyle = "classic", headFrame, zone = "all" } = {},
) {
  if (!ctx || !L || !proj || !coat) return;
  const { id, strength: amt } = normalizeMaterial(materialId, strength);
  if (id !== "fluffy" && id !== "long_fur") return;
  if (amt <= 0.05) return;

  const s = proj.scale || 1;
  const k = 0.56 + 0.44 * amt;
  const color = coat.fur;
  const yaw = proj.yaw || 0;
  const facing = Math.cos(yaw);
  const frontAmt = Math.sin(yaw);
  const roundness = proj.bodyRoundness || 1;
  const plump = proj.pose?.sitPlump || 0;
  const rPelvis = (12.2 + plump * 3.0) * roundness;
  const rSpine = (11.5 + plump * 1.4) * roundness;
  const rChest = (11.8 + plump * 0.6) * roundness;
  const isLong = id === "long_fur";
  const doTail = zone === "all" || zone === "tail";
  const doBody = zone === "all" || zone === "body";
  const doHead = zone === "all" || zone === "head";

  // 1) 羽毛狀順毛流尾巴
  if (doTail) {
    drawFeatheredTailFur(ctx, L.tail, s, k, color, isLong);
  }

  // 2) 胸前圍脖 ＋ 背脊與臀部順毛流
  if (doBody) {
    drawChestRuff(ctx, L, s, k, facing, frontAmt, rChest, color, isLong);
    drawBackAndRumpFur(ctx, L, s, k, facing, frontAmt, rChest, rSpine, rPelvis, color, isLong);
  }

  // 3) 頭部：耳尖聰明毛（long_fur）＋ 頭頂小呆毛 ＋ 嘴吻禁區保護之臉頰腮毛
  if (doHead && headFrame) {
    if (isLong) {
      const earLenScale = earStyle === "plump" ? 0.84 : earStyle === "tall" ? 1.18 : 1;
      for (const earPt of [L.earL, L.earR]) {
        const dx = earPt.x - L.head.x;
        const dy = earPt.y - L.head.y;
        const rawLen = Math.hypot(dx, dy) || 1;
        const ux = dx / rawLen;
        const uy = dy / rawLen;
        // 深入耳尖內側 3.6*s 起筆，確保耳廓到耳尖聰明毛過渡絲滑零斷差
        const tipX = L.head.x + ux * (rawLen * earLenScale - 3.6 * s);
        const tipY = L.head.y + uy * (rawLen * earLenScale - 3.6 * s);
        const earAng = Math.atan2(uy, ux);
        const outSign = Math.abs(ux) > 0.14 ? Math.sign(ux) : -(Math.sign(facing) || 1);

        drawTaperedFurTuft(ctx, tipX, tipY, earAng + outSign * 0.04, 7.6 * s * k, 4.4 * s * k, outSign * 1.15 * s * k, color);
        drawTaperedFurTuft(ctx, tipX, tipY + 0.6 * s, earAng + outSign * 0.28, 5.2 * s * k, 3.2 * s * k, outSign * 0.75 * s * k, color);
      }
    }

    ctx.save();
    ctx.translate(L.head.x, L.head.y);
    ctx.rotate(headFrame.rollAngle);
    drawCrownAhoge(ctx, s, k, facing, color, isLong);
    drawCheekFluff(ctx, s, k, facing, color, isLong);
    ctx.restore();
  }
}

// 計算 Hex 色票相對亮度（用於決定深毛時改以淺柔毛流高光勾勒側面 3 字毛線條）
function hexLuminance(hex) {
  if (typeof hex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(hex)) return 0.5;
  const n = Number.parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

// 側面與 3/4 側面臉頰「比例協調 3 字毛絨線條」：以繪本舒展雙瓣順毛弧呼應正面外緣 3 字腮毛，遠離嘴吻與眼眶、絕不像生硬印刷字體
function drawSideCheekThreeLine(sctx, { L, proj, coat, headFrame, s, amt, isLong }) {
  if (!headFrame) return;
  const yaw = proj.yaw || 0;
  const facing = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const absF = Math.abs(facing);

  // 僅於 3/4 側與正側面優雅浮現；正面（外緣已是 3 字輪廓）與背面平滑淡出歸零
  const sideVis = smoothstep(0.34, 0.78, absF);
  const notBack = smoothstep(-0.4, -0.02, sinY);
  const vis = sideVis * notBack;
  if (vis <= 0.04) return;

  const dir = facing >= 0 ? 1 : -1;
  const frontness = Math.max(0, sinY); // 正側 0° = 0，3/4 側 45° ≈ 0.707

  // 坐落於耳下至下腮頸側黃金位置：正側面位於側臉頰後下方、3/4 側退至近眼後方耳下，絕不撞眼亦絕不浮在臉正中
  const anchorX = dir * (-3.4 - frontness * 5.0) * s;
  const anchorY = (6.5 - frontness * 0.65) * s;
  const sizeMul = (isLong ? 1.2 : 1.06) * (0.86 + 0.14 * amt) * (1 - frontness * 0.15);
  const hSpan = 4.65 * s * sizeMul;
  const wTop = 3.15 * s * sizeMul;
  const wBot = 2.75 * s * sizeMul;
  const tilt = dir * (isLong ? 0.38 : 0.28);

  const furLum = hexLuminance(coat?.fur);
  const isDarkFur = furLum < 0.2;
  const isVeryLightFur = furLum > 0.88;
  const mainStroke = isDarkFur ? (coat?.furRim || "#7B8CA8") : (coat?.innerStroke || "#323D54");
  const baseAlpha = isDarkFur ? 0.52 : isVeryLightFur ? 0.38 : 0.54;
  const mainAlpha = baseAlpha * vis * (0.6 + 0.4 * amt);
  const glowAlpha = (isDarkFur ? 0.14 : isVeryLightFur ? 0.2 : 0.34) * vis * (0.55 + 0.45 * amt);

  // 局部座標：+X 朝後腦（順毛方向）、+Y 朝下巴；舒展微斜的雙瓣手繪腮毛弧（外展舒展波浪瓣、順腮滑落不收成封閉印刷 3）
  const traceCheekFluffArc = (ctx, ox = 0, oy = 0) => {
    ctx.beginPath();
    ctx.moveTo(ox - 0.55 * s * sizeMul, oy - hSpan * 0.98);
    ctx.quadraticCurveTo(ox + wTop * 0.92, oy - hSpan * 0.62, ox + wTop * 0.96, oy - hSpan * 0.22);
    ctx.quadraticCurveTo(ox + wTop * 0.42, oy - hSpan * 0.02, ox + 0.05 * s * sizeMul, oy + hSpan * 0.04);
    ctx.quadraticCurveTo(ox + wBot * 0.92, oy + hSpan * 0.28, ox + wBot * 0.64, oy + hSpan * 0.68);
    ctx.quadraticCurveTo(ox + wBot * 0.22, oy + hSpan * 0.96, ox - 0.72 * s * sizeMul, oy + hSpan * 1.06);
  };

  sctx.save();
  sctx.translate(L.head.x, L.head.y);
  sctx.rotate(headFrame.rollAngle);
  sctx.translate(anchorX, anchorY);
  sctx.rotate(tilt);
  // 局部 +X 永遠指向後腦順毛流向（朝左看呈開闊「3」瓣弧，朝右看鏡像對稱）
  sctx.scale(-dir, 1);
  sctx.lineCap = "round";
  sctx.lineJoin = "round";

  // 1) 內側柔和絨毛光暈面，賦予軟綿毛簇厚度感
  sctx.globalAlpha = glowAlpha;
  sctx.strokeStyle = "#FFFDF8";
  sctx.lineWidth = 2.2 * s;
  traceCheekFluffArc(sctx, -0.9 * s, -0.2 * s);
  sctx.stroke();

  // 2) 克制耐看的手繪 3 字雙瓣毛絨線（線寬 1.08*s 略細於主輪廓，融為一體不搶五官）
  sctx.globalAlpha = mainAlpha;
  sctx.strokeStyle = mainStroke;
  sctx.lineWidth = 1.08 * s;
  traceCheekFluffArc(sctx, 0, 0);
  sctx.stroke();

  // 3) 蓬鬆長毛額外補一撇輕柔垂墜細絲，強調布偶長頰毛層次
  if (isLong) {
    sctx.globalAlpha = mainAlpha * 0.52;
    sctx.lineWidth = 0.88 * s;
    sctx.beginPath();
    sctx.moveTo(wBot * 0.42, hSpan * 0.72);
    sctx.quadraticCurveTo(wBot * 0.65, hSpan * 1.24, -0.45 * s * sizeMul, hSpan * 1.56);
    sctx.stroke();
  }

  sctx.restore();
}

// 內部質感紋理疊層：在離屏剪影 `sctx` 內以 `source-atop` 繪製高雅清透順毛柔絲（絕不溢出剪影外）
function applyMaterialOverlay(sctx, { materialId = DEFAULT_MATERIAL_ID, strength = null, L, proj, coat = null, headFrame = null, size = 320, time = 0 } = {}) {
  if (!sctx || !L || !proj) return;
  const { id, strength: amt } = normalizeMaterial(materialId, strength);
  if (amt <= 0.01) return;

  const s = proj.scale || 1;
  const yaw = proj.yaw || 0;
  const facing = Math.cos(yaw);
  const frontAmt = Math.sin(yaw);

  sctx.save();
  sctx.globalCompositeOperation = "source-atop";

  if (id === "short_fur") {
    const tile = getShortFurTile();
    if (tile) {
      const pat = sctx.createPattern(tile, "repeat");
      if (pat) {
        sctx.save();
        sctx.globalAlpha = 0.52 * amt;
        sctx.translate(L.spine.x * 0.3, L.spine.y * 0.3);
        sctx.fillStyle = pat;
        sctx.fillRect(-L.spine.x * 0.3, -L.spine.y * 0.3, size, size);
        sctx.restore();
      }
    }
    const silkyGlow = sctx.createRadialGradient(L.head.x - 5 * s, L.head.y - 11 * s, 3 * s, L.spine.x, L.spine.y, 50 * s);
    silkyGlow.addColorStop(0, `rgba(255, 252, 246, ${(0.18 * amt).toFixed(3)})`);
    silkyGlow.addColorStop(1, "rgba(255, 252, 246, 0)");
    sctx.fillStyle = silkyGlow;
    sctx.fillRect(0, 0, size, size);
    sctx.restore();
    return;
  }

  if (id === "fluffy") {
    // 1) 2× 解析度細密均勻羊毛氈順毛短絲平鋪
    const tile = getSoftFurStrandTile();
    if (tile) {
      const pat = sctx.createPattern(tile, "repeat");
      if (pat) {
        sctx.save();
        sctx.globalAlpha = 0.68 * amt;
        const tx = L.spine.x * 0.35;
        const ty = L.spine.y * 0.35;
        sctx.translate(tx, ty);
        sctx.scale(0.5, 0.5);
        sctx.fillStyle = pat;
        sctx.fillRect(-tx * 2, -ty * 2, size * 2, size * 2);
        sctx.restore();
      }
    }

    const lightHair = `rgba(255, 253, 248, ${(0.28 * amt).toFixed(3)})`;
    const shadowHair = `rgba(34, 40, 58, ${(0.055 * amt).toFixed(3)})`;
    const hairW = 0.9 * s;

    // 2) 臉頰柔順微短絲（僅於非嘴吻側呈現）
    for (const screenSide of [-1, 1]) {
      const cw = computeCheekVisibility(screenSide, facing);
      if (cw <= 0.25) continue;
      const sx = L.head.x + screenSide * 12.2 * s;
      const sy = L.head.y + 3.4 * s;
      drawSilkHairStroke(
        sctx,
        sx,
        sy,
        sx + screenSide * 3.0 * s,
        sy + 1.4 * s,
        sx + screenSide * 5.2 * s,
        sy + 3.6 * s,
        { lightColor: lightHair, shadowColor: shadowHair, width: hairW, shadowShiftX: 0, shadowShiftY: 0.55 * s },
      );
    }

    // 3) 胸前小圍脖輕柔層次弧線（U 型柔和收尖陰影與頂光，絕非亮白直線條）
    const frontVis = smoothstep(-0.2, 0.35, frontAmt);
    if (frontVis > 0.1) {
      const rx = L.chest.x + facing * 6.4 * s;
      const ry = L.chest.y + 1.6 * s;
      const spread = 0.48 + 0.52 * Math.abs(frontAmt);
      const bibGlow = sctx.createRadialGradient(rx, ry + 1.5 * s, 1 * s, rx, ry + 2.5 * s, 12 * s);
      bibGlow.addColorStop(0, `rgba(255, 252, 246, ${(0.2 * amt * frontVis).toFixed(3)})`);
      bibGlow.addColorStop(1, "rgba(255, 252, 246, 0)");
      sctx.fillStyle = bibGlow;
      sctx.beginPath();
      sctx.arc(rx, ry + 2 * s, 12 * s, 0, Math.PI * 2);
      sctx.fill();

      for (const idx of [-1, 0, 1]) {
        const bx = rx + idx * 4.6 * spread * s;
        const by = ry + (idx === 0 ? 1.2 : 0.4) * s;
        drawSilkHairStroke(
          sctx,
          bx - 1.6 * s,
          by + 2.2 * s,
          bx,
          by + 5.0 * s,
          bx + 1.8 * s,
          by + 2.4 * s,
          { lightColor: lightHair, shadowColor: shadowHair, width: hairW * 0.95, shadowShiftX: 0, shadowShiftY: 0.7 * s },
        );
      }
    }

    // 4) 側面背脊柔毛微弧光（背面不亂畫雜線）
    const sideVis = smoothstep(0.25, 0.7, Math.abs(facing));
    if (sideVis > 0.1) {
      const backDir = facing >= 0 ? -1 : 1;
      drawSilkHairStroke(
        sctx,
        L.chest.x + backDir * 1.5 * s,
        L.chest.y - 4.2 * s,
        L.spine.x,
        L.spine.y - 4.8 * s,
        L.pelvis.x + backDir * 1.5 * s,
        L.pelvis.y - 3.0 * s,
        { lightColor: lightHair, shadowColor: shadowHair, width: hairW, shadowShiftX: 0, shadowShiftY: 0.65 * s },
      );
    }

    // 5) 蓬鬆毛球尾順毛弧光（單道柔和流光，不雜亂）
    if (L.tail?.length >= 5) {
      drawSilkHairStroke(
        sctx,
        L.tail[1].x,
        L.tail[1].y - 1.0 * s,
        L.tail[2].x,
        L.tail[2].y - 2.0 * s,
        L.tail[4].x,
        L.tail[4].y - 0.5 * s,
        { lightColor: lightHair, shadowColor: shadowHair, width: hairW * 1.05, shadowShiftX: 0.35 * s, shadowShiftY: 0.55 * s },
      );
    }

    // 6) 側面與 3/4 側面臉頰「3 字毛絨線條」（比例克制、順毛手繪感）
    drawSideCheekThreeLine(sctx, { L, proj, coat, headFrame, s, amt, isLong: false });

    // 7) 羊毛氈柔暖天鵝絨頂光暈
    const warmHalo = sctx.createRadialGradient(L.head.x - 2 * s, L.head.y - 8 * s, 4 * s, L.spine.x, L.spine.y, 56 * s);
    warmHalo.addColorStop(0, `rgba(255, 252, 245, ${(0.2 * amt).toFixed(3)})`);
    warmHalo.addColorStop(1, "rgba(255, 252, 245, 0)");
    sctx.fillStyle = warmHalo;
    sctx.fillRect(0, 0, size, size);
    sctx.restore();
    return;
  }

  if (id === "long_fur") {
    // 1) 2× 解析度布偶長毛絲緞微絲平鋪
    const tile = getLongSilkFurTile();
    if (tile) {
      const pat = sctx.createPattern(tile, "repeat");
      if (pat) {
        sctx.save();
        sctx.globalAlpha = 0.72 * amt;
        const tx = L.spine.x * 0.35;
        const ty = L.spine.y * 0.35;
        sctx.translate(tx, ty);
        sctx.scale(0.5, 0.5);
        sctx.fillStyle = pat;
        sctx.fillRect(-tx * 2, -ty * 2, size * 2, size * 2);
        sctx.restore();
      }
    }

    const ruffX = L.chest.x + facing * 6.8 * s;
    const ruffY = L.chest.y + 2.0 * s;
    const lightSilk = `rgba(255, 253, 248, ${(0.32 * amt).toFixed(3)})`;
    const shadowSilk = `rgba(30, 36, 54, ${(0.068 * amt).toFixed(3)})`;
    const silkW = 0.95 * s;

    // 2) 胸前大圍脖絲緞柔亮漸層＋雙層柔羽微笑弧瓣（軟綿蓬鬆圍巾層次，徹底告別垂直柵欄感！）
    const frontVis = smoothstep(-0.32, 0.25, frontAmt);
    if (frontVis > 0.08) {
      const ruffGlow = sctx.createRadialGradient(ruffX, ruffY + 1 * s, 2 * s, ruffX, ruffY + 3 * s, 17 * s);
      ruffGlow.addColorStop(0, `rgba(255, 252, 246, ${(0.28 * amt * frontVis).toFixed(3)})`);
      ruffGlow.addColorStop(0.6, `rgba(255, 250, 242, ${(0.11 * amt * frontVis).toFixed(3)})`);
      ruffGlow.addColorStop(1, "rgba(255, 250, 242, 0)");
      sctx.fillStyle = ruffGlow;
      sctx.beginPath();
      sctx.arc(ruffX, ruffY + 2 * s, 17 * s, 0, Math.PI * 2);
      sctx.fill();

      const spread = 0.46 + 0.54 * Math.abs(frontAmt);
      const bibLight = `rgba(255, 253, 248, ${(0.26 * amt * frontVis).toFixed(3)})`;
      const bibShadow = `rgba(30, 36, 54, ${(0.062 * amt * frontVis).toFixed(3)})`;
      // 上層 3 瓣微弧柔羽（貼近下巴圍領）
      for (const idx of [-1, 0, 1]) {
        const bx = ruffX + idx * 5.2 * spread * s;
        const by = ruffY + (idx === 0 ? 1.4 : 0.4) * s;
        drawSilkHairStroke(
          sctx,
          bx - 2.3 * s,
          by + 1.0 * s,
          bx + idx * 0.4 * s,
          by + 4.8 * s,
          bx + 2.3 * s,
          by + 1.2 * s,
          { lightColor: bibLight, shadowColor: bibShadow, width: silkW * 0.95, shadowShiftX: 0, shadowShiftY: 0.8 * s },
        );
      }
      // 下層 2 瓣錯落柔羽（營造層層垂墜的布偶圍脖蓬鬆感）
      for (const idx of [-0.55, 0.55]) {
        const bx = ruffX + idx * 6.4 * spread * s;
        const by = ruffY + 4.4 * s;
        drawSilkHairStroke(
          sctx,
          bx - 2.2 * s,
          by + 1.2 * s,
          bx + idx * 0.5 * s,
          by + 5.2 * s,
          bx + 2.2 * s,
          by + 1.4 * s,
          { lightColor: bibLight, shadowColor: bibShadow, width: silkW * 0.9, shadowShiftX: 0, shadowShiftY: 0.75 * s },
        );
      }
    }

    // 3) 柔長頰毛細緻絲光（收斂在臉頰腮毛區域內，絕不橫穿頸部或嘴吻）
    for (const screenSide of [-1, 1]) {
      const cw = computeCheekVisibility(screenSide, facing);
      if (cw <= 0.22) continue;
      const sx = L.head.x + screenSide * 11.4 * s;
      const sy = L.head.y + 3.0 * s;
      drawSilkHairStroke(
        sctx,
        sx,
        sy,
        sx + screenSide * 4.4 * s,
        sy + 2.2 * s,
        sx + screenSide * 6.8 * s,
        sy + 5.6 * s,
        { lightColor: lightSilk, shadowColor: shadowSilk, width: silkW * 0.95, shadowShiftX: 0, shadowShiftY: 0.6 * s },
      );
    }

    // 4) 背脊與臀部絲滑長流毛絲
    const backDir = facing >= 0 ? -1 : 1;
    const sideVis = smoothstep(0.22, 0.68, Math.abs(facing));
    if (sideVis > 0.1) {
      drawSilkHairStroke(
        sctx,
        L.chest.x + backDir * 1.2 * s,
        L.chest.y - 4.4 * s,
        L.spine.x,
        L.spine.y - 5.2 * s,
        L.pelvis.x + backDir * 2.5 * s,
        L.pelvis.y - 2.6 * s,
        { lightColor: lightSilk, shadowColor: shadowSilk, width: silkW, shadowShiftX: 0, shadowShiftY: 0.75 * s },
      );
      drawSilkHairStroke(
        sctx,
        L.pelvis.x + backDir * 3.0 * s,
        L.pelvis.y - 0.8 * s,
        L.pelvis.x + backDir * 6.8 * s,
        L.pelvis.y + 2.2 * s,
        L.pelvis.x + backDir * 8.6 * s,
        L.pelvis.y + 6.4 * s,
        { lightColor: lightSilk, shadowColor: shadowSilk, width: silkW * 0.95, shadowShiftX: 0, shadowShiftY: 0.65 * s },
      );
    } else if (frontAmt < -0.3) {
      // 正背面：左右對稱垂順長背毛光澤
      for (const side of [-1, 1]) {
        drawSilkHairStroke(
          sctx,
          L.spine.x + side * 6.2 * s,
          L.spine.y - 3.0 * s,
          L.spine.x + side * 8.0 * s,
          L.spine.y + 1.8 * s,
          L.pelvis.x + side * 8.8 * s,
          L.pelvis.y + 6.4 * s,
          { lightColor: lightSilk, shadowColor: shadowSilk, width: silkW * 0.9, shadowShiftX: 0.45 * s, shadowShiftY: 0.55 * s },
        );
      }
    }

    // 5) 1.58× 羽毛大掃把尾絲滑流光
    if (L.tail?.length >= 5) {
      drawSilkHairStroke(
        sctx,
        L.tail[1].x,
        L.tail[1].y - 1.4 * s,
        L.tail[2].x - 0.8 * s,
        L.tail[2].y - 2.6 * s,
        L.tail[4].x,
        L.tail[4].y - 0.8 * s,
        { lightColor: lightSilk, shadowColor: shadowSilk, width: silkW * 1.15, shadowShiftX: 0.5 * s, shadowShiftY: 0.8 * s },
      );
      drawSilkHairStroke(
        sctx,
        L.tail[1].x + 1.0 * s,
        L.tail[1].y + 2.4 * s,
        L.tail[2].x + 1.4 * s,
        L.tail[2].y + 2.8 * s,
        L.tail[3].x + 0.8 * s,
        L.tail[3].y + 2.0 * s,
        { lightColor: `rgba(255, 253, 248, ${(0.22 * amt).toFixed(3)})`, shadowColor: shadowSilk, width: silkW * 0.9, shadowShiftX: 0.35 * s, shadowShiftY: 0.7 * s },
      );
    }

    // 6) 側面與 3/4 側面臉頰「3 字垂墜長毛線條」
    drawSideCheekThreeLine(sctx, { L, proj, coat, headFrame, s, amt, isLong: true });

    sctx.restore();
    return;
  }

  if (id === "knit") {
    const tile = getKnitTile();
    if (tile) {
      const pat = sctx.createPattern(tile, "repeat");
      if (pat) {
        sctx.save();
        sctx.globalAlpha = 0.96 * amt;
        sctx.translate(Math.round(L.spine.x * 0.5), Math.round(L.spine.y * 0.5));
        sctx.fillStyle = pat;
        sctx.fillRect(-L.spine.x * 0.5, -L.spine.y * 0.5, size, size);
        sctx.restore();
      }
    }
    sctx.restore();
    return;
  }

  if (id === "stardust") {
    const nebula = sctx.createLinearGradient(L.head.x - 20 * s, L.head.y - 22 * s, L.pelvis.x + 22 * s, L.pelvis.y + 20 * s);
    nebula.addColorStop(0, `rgba(186, 158, 255, ${(0.28 * amt).toFixed(3)})`);
    nebula.addColorStop(0.5, `rgba(130, 206, 255, ${(0.18 * amt).toFixed(3)})`);
    nebula.addColorStop(1, `rgba(255, 224, 140, ${(0.24 * amt).toFixed(3)})`);
    sctx.fillStyle = nebula;
    sctx.fillRect(0, 0, size, size);

    const anchors = [
      [L.head.x - 8 * s, L.head.y - 9 * s, 3.6, 0.3, "#FFF7B8"],
      [L.head.x + 9 * s, L.head.y - 7 * s, 2.7, 1.7, "#D6ECFF"],
      [L.chest.x + 4 * s, L.chest.y - 1 * s, 3.8, 2.4, "#FFFFFF"],
      [L.spine.x - 3 * s, L.spine.y - 4 * s, 3.0, 0.9, "#FFE57A"],
      [L.pelvis.x - 5 * s, L.pelvis.y - 1 * s, 3.6, 3.5, "#E8D6FF"],
      [L.tail[1].x, L.tail[1].y, 2.6, 1.2, "#C2E6FF"],
      [L.tail[3].x, L.tail[3].y, 3.4, 2.9, "#FFFFFF"],
      [L.pawFL.x, L.pawFL.y - 3 * s, 2.4, 5.2, "#FFE88A"],
    ];
    for (const [gx, gy, gr, ph, col] of anchors) {
      const pulse = 0.52 + 0.48 * Math.pow(0.5 + 0.5 * Math.sin(time * 2.8 + ph), 1.3);
      sctx.globalAlpha = Math.min(1, pulse * amt * 1.2);
      drawTinySparkle(sctx, gx, gy, gr * s, col);
    }
    for (let i = 0; i < 16; i += 1) {
      const ox = (hash2d(i, 3) - 0.5) * 46 * s;
      const oy = (hash2d(i, 7) - 0.5) * 44 * s;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 3.2 + i * 1.4));
      sctx.globalAlpha = tw * 0.85 * amt;
      sctx.fillStyle = i % 2 === 0 ? "#FFFCE0" : "#E5F4FF";
      sctx.beginPath();
      sctx.arc(L.spine.x + ox, L.spine.y - 6 * s + oy, (0.85 + hash2d(i, 19) * 0.7) * s, 0, Math.PI * 2);
      sctx.fill();
    }
    sctx.restore();
  }
}

__exp["MATERIAL_IDS"] = MATERIAL_IDS;
__exp["DEFAULT_MATERIAL_ID"] = DEFAULT_MATERIAL_ID;
__exp["MATERIALS"] = MATERIALS;
__exp["MATERIAL_LIST"] = MATERIAL_LIST;
__exp["isValidMaterial"] = isValidMaterial;
__exp["resolveMaterialId"] = resolveMaterialId;
__exp["normalizeMaterial"] = normalizeMaterial;
__exp["getTailFurScale"] = getTailFurScale;
__exp["drawTaperedFurTuft"] = drawTaperedFurTuft;
__exp["drawFurSilhouetteAttachments"] = drawFurSilhouetteAttachments;
__exp["applyMaterialOverlay"] = applyMaterialOverlay;

},
"src/core/coats.js": function (__exp, __req) {
// 管什麼：8 款人氣真實斑紋貓咪花色、柔和羽化 3D 胸腹漸層斑紋生成器、6 款眼型／配件／耳型規則與配方序列化（零 DOM 依賴）。
// 誰呼叫：renderer.js、paintSystem.js、companionRuntime.js、塗裝工作室與 tests/core.test.mjs。
// 關鍵數值：COATS 定義 8 款花色；FACE_STYLES 定義 6 款眼型（star/ditto/sleepy/crescent/sparkle/cool）；ACCESSORIES 含 5 款配件。

const { BODY_TYPES, MOOD_MODES } = __req("src/core/rig.js");
const { DEFAULT_MATERIAL_ID, MATERIAL_IDS, normalizeMaterial } = __req("src/core/materials.js");

const APPEARANCE_VERSION = 3;
const DEFAULT_COAT_ID = "jerry_blue";
const EAR_STYLES = ["classic", "plump", "tall"];
const FACE_STYLES = ["star", "ditto", "sleepy", "crescent", "sparkle", "cool"];
const ACCESSORIES = ["none", "bow", "glasses", "halo", "scarf"];

const FACE_STYLE_META = {
  star: { id: "star", name: "經典亮眼", hint: "圓潤寶石眼＋大小雙高光" },
  ditto: { id: "ditto", name: "呆萌豆豆", hint: "極簡治癒豆豆眼" },
  sleepy: { id: "sleepy", name: "慵懶半瞇", hint: "溫柔微垂上眼皮" },
  crescent: { id: "crescent", name: "笑彎月牙", hint: "飽滿開心彎月眼" },
  sparkle: { id: "sparkle", name: "星星水汪", hint: "溫潤圓瞳＋細星芒" },
  cool: { id: "cool", name: "微挑酷眼", hint: "優雅俐落貓眼角" },
};

const FACE_STYLE_LIST = FACE_STYLES.map((id) => FACE_STYLE_META[id]);

const COAT_IDS = [
  "jerry_blue",
  "ginger_tabby",
  "calico",
  "tuxedo",
  "silver_tabby",
  "siamese",
  "cosmic_black",
  "cream_white",
];

const COATS = {
  jerry_blue: {
    id: "jerry_blue",
    name: "藍灰傑利",
    tagline: "藍灰毛＋柔霧暖淺胸毛＋琥珀金眼＋粉鼻（向傑利致敬）",
    pattern: "jerry_blue",
    swatch: "#6E7E91",
    fur: "#6E7E91",
    secondary: "#DFE4EA",
    accent: "#556476",
    furRim: "#A8B7C9",
    furRimEnd: "rgba(168, 183, 201, 0)",
    furShade: "rgba(46, 56, 70, 0.2)",
    innerStroke: "#384352",
    earInner: "#E8B6C0",
    nose: "#F29BA8",
    blush: "rgba(248, 146, 168, 0.42)",
    starMain: "#F5B841",
    starAlt: "#FFFFFF",
    eyeStroke: "#D98A1C",
    eyeFill: "#F2A93B",
    eyeGlow: "rgba(242, 169, 59, 0.36)",
    eyeSolid: "#F2A93B",
    pupil: "#2A1B0E",
    mouthFill: "#FF859D",
    mouthDark: "#702438",
    halo: "#F5B841",
    haloBack: "rgba(245, 184, 65, 0.42)",
    haloStar: "#FFF7CC",
  },
  ginger_tabby: {
    id: "ginger_tabby",
    name: "橘白虎斑",
    tagline: "暖橘毛＋額頭 M 虎斑＋條紋尾＋奶油白胸毛小白襪",
    pattern: "ginger_tabby",
    swatch: "#EB8B38",
    fur: "#EB8B38",
    secondary: "#FFF5E6",
    accent: "#B85314",
    furRim: "#FFD296",
    furRimEnd: "rgba(255, 210, 150, 0)",
    furShade: "rgba(148, 64, 14, 0.2)",
    innerStroke: "#5E2B0D",
    earInner: "#FFC9B8",
    nose: "#F08C94",
    blush: "rgba(244, 118, 118, 0.38)",
    starMain: "#FFF6E5",
    starAlt: "#FFE26A",
    eyeStroke: "#2F1B0C",
    eyeFill: "#7FB64B",
    eyeGlow: "rgba(164, 214, 96, 0.32)",
    eyeSolid: "#7FB64B",
    pupil: "#23140A",
    mouthFill: "#FF8196",
    mouthDark: "#6E1F28",
    halo: "#FFF038",
    haloBack: "rgba(255, 240, 56, 0.42)",
    haloStar: "#5E2B0D",
  },
  calico: {
    id: "calico",
    name: "三花貓",
    tagline: "溫潤白底＋焦糖橘與炭黑不對稱花斑＋粉耳粉肉球",
    pattern: "calico",
    swatch: "#E68332",
    fur: "#FAF6F0",
    secondary: "#E68332",
    accent: "#26242C",
    furRim: "#FFFFFF",
    furRimEnd: "rgba(255, 255, 255, 0)",
    furShade: "rgba(164, 148, 134, 0.18)",
    innerStroke: "#2D2832",
    earInner: "#F8B8C8",
    nose: "#F499AC",
    blush: "rgba(255, 136, 164, 0.44)",
    starMain: "#E68332",
    starAlt: "#FFD54F",
    eyeStroke: "#262028",
    eyeFill: "#D9922B",
    eyeGlow: "rgba(232, 166, 66, 0.3)",
    eyeSolid: "#D9922B",
    pupil: "#1D1820",
    mouthFill: "#FF879E",
    mouthDark: "#6E2334",
    halo: "#E68332",
    haloBack: "rgba(230, 131, 50, 0.38)",
    haloStar: "#FFF038",
  },
  tuxedo: {
    id: "tuxedo",
    name: "賓士貓",
    tagline: "漆黑背毛＋經典倒 V 白色口罩＋白領胸＋四隻小白襪",
    pattern: "tuxedo",
    swatch: "#1B1E28",
    fur: "#1B1E28",
    secondary: "#F8F9FB",
    accent: "#2F3545",
    furRim: "#49546E",
    furRimEnd: "rgba(73, 84, 110, 0)",
    furShade: "rgba(8, 10, 18, 0.12)",
    innerStroke: "#0C0E15",
    earInner: "#534B61",
    nose: "#F09CA8",
    blush: "rgba(255, 134, 164, 0.42)",
    starMain: "#FFE055",
    starAlt: "#FFFFFF",
    eyeStroke: "#F5C43D",
    eyeFill: "#F2C641",
    eyeGlow: "rgba(242, 198, 65, 0.38)",
    eyeSolid: "#F2C641",
    pupil: "#14161F",
    mouthFill: "#FF829A",
    mouthDark: "#6E1D34",
    halo: "#FFFFFF",
    haloBack: "rgba(255, 255, 255, 0.42)",
    haloStar: "#FFF038",
  },
  silver_tabby: {
    id: "silver_tabby",
    name: "美短銀虎斑",
    tagline: "銀灰毛＋深炭虎斑旋渦與背條＋翠綠亮眼",
    pattern: "silver_tabby",
    swatch: "#B9C0C9",
    fur: "#BCC3CC",
    secondary: "#E6E9EE",
    accent: "#343B46",
    furRim: "#EEF2F7",
    furRimEnd: "rgba(238, 242, 247, 0)",
    furShade: "rgba(62, 70, 84, 0.2)",
    innerStroke: "#2D333E",
    earInner: "#E4B8C4",
    nose: "#C77D84",
    blush: "rgba(246, 138, 158, 0.38)",
    starMain: "#4AC270",
    starAlt: "#FFFFFF",
    eyeStroke: "#21362A",
    eyeFill: "#46C46E",
    eyeGlow: "rgba(70, 196, 110, 0.38)",
    eyeSolid: "#46C46E",
    pupil: "#142219",
    mouthFill: "#F4869A",
    mouthDark: "#662432",
    halo: "#46C46E",
    haloBack: "rgba(70, 196, 110, 0.38)",
    haloStar: "#FFFFFF",
  },
  siamese: {
    id: "siamese",
    name: "暹羅重點色",
    tagline: "奶油象牙身＋焦糖黑臉罩／雙耳／尾尖／纖巧深爪＋冰藍眼",
    pattern: "siamese",
    swatch: "#F2E6D2",
    fur: "#F2E6D2",
    secondary: "#4A3228",
    accent: "#36231B",
    furRim: "#FFFBF2",
    furRimEnd: "rgba(255, 251, 242, 0)",
    furShade: "rgba(128, 96, 72, 0.16)",
    innerStroke: "#36231B",
    earInner: "#593F33",
    nose: "#36231B",
    blush: "rgba(242, 138, 154, 0.35)",
    starMain: "#64C8FF",
    starAlt: "#FFFFFF",
    eyeStroke: "#24577A",
    eyeFill: "#64C8FF",
    eyeGlow: "rgba(100, 200, 255, 0.45)",
    eyeSolid: "#64C8FF",
    pupil: "#162A3D",
    mouthFill: "#E88296",
    mouthDark: "#542228",
    halo: "#64C8FF",
    haloBack: "rgba(100, 200, 255, 0.4)",
    haloStar: "#FFF8D6",
  },
  cosmic_black: {
    id: "cosmic_black",
    name: "宇宙黑貓",
    tagline: "原版招牌曜石黑＋金星瞳＋微星塵高光",
    pattern: "cosmic_black",
    swatch: "#0E121F",
    fur: "#0E121F",
    secondary: "#2D427A",
    accent: "#FFD84D",
    furRim: "#2D427A",
    furRimEnd: "rgba(45, 66, 122, 0)",
    furShade: "rgba(4, 6, 14, 0.34)",
    innerStroke: "#090D18",
    earInner: "#3E3356",
    nose: "#3A314F",
    blush: "rgba(255, 126, 160, 0.46)",
    starMain: "#FFD84D",
    starAlt: "#8CB9FF",
    eyeStroke: "#FFD84D",
    eyeFill: "#0E121F",
    eyeGlow: "rgba(255, 216, 77, 0.45)",
    eyeSolid: "#FFD84D",
    pupil: "#0E121F",
    mouthFill: "#FF7892",
    mouthDark: "#7A1C38",
    halo: "#0B4DFF",
    haloBack: "rgba(11, 77, 255, 0.42)",
    haloStar: "#FFF038",
  },
  cream_white: {
    id: "cream_white",
    name: "奶油白貓",
    tagline: "牛奶白毛＋蜜桃粉內耳腮紅＋柔藍墨眼",
    pattern: "cream_white",
    swatch: "#FFFDF7",
    fur: "#FFFDF7",
    secondary: "#FFF3E4",
    accent: "#FFC6D4",
    furRim: "#FFFFFF",
    furRimEnd: "rgba(255, 255, 255, 0)",
    furShade: "rgba(182, 166, 150, 0.16)",
    innerStroke: "#323D54",
    earInner: "#FFC6D4",
    nose: "#F7A1B4",
    blush: "rgba(255, 146, 174, 0.46)",
    starMain: "#6AA4F8",
    starAlt: "#FFD666",
    eyeStroke: "#233B6B",
    eyeFill: "#4A7EC7",
    eyeGlow: "rgba(106, 164, 248, 0.34)",
    eyeSolid: "#4A7EC7",
    pupil: "#142240",
    mouthFill: "#FF8DA6",
    mouthDark: "#6E2338",
    halo: "#6AA4F8",
    haloBack: "rgba(106, 164, 248, 0.38)",
    haloStar: "#FFF038",
  },
};

const COAT_LIST = COAT_IDS.map((id) => COATS[id]);

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const EAR_SET = new Set(EAR_STYLES);
const FACE_SET = new Set(FACE_STYLES);
const ACC_SET = new Set(ACCESSORIES);
const BODY_SET = new Set(BODY_TYPES);
const MOOD_SET = new Set(MOOD_MODES);

function hexToRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

function mixRgb(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function relativeLuminance([r, g, b]) {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function isValidHex(val) {
  return typeof val === "string" && HEX_RE.test(val);
}

function isValidCoatId(id) {
  return id === "custom" || (typeof id === "string" && Object.prototype.hasOwnProperty.call(COATS, id));
}

function deriveCustomCoat(furHex = "#6E7E91", accentHex = "#F5B841") {
  const fur = HEX_RE.test(furHex) ? furHex.toUpperCase() : "#6E7E91";
  const accent = HEX_RE.test(accentHex) ? accentHex.toUpperCase() : "#F5B841";
  const rgb = hexToRgb(fur);
  const dark = relativeLuminance(rgb) < 0.42;
  const rimRgb = mixRgb(rgb, [255, 255, 255], dark ? 0.3 : 0.45);
  const shadeRgb = mixRgb(rgb, [14, 20, 38], dark ? 0.34 : 0.2);
  const strokeRgb = mixRgb(rgb, [14, 20, 40], dark ? 0.52 : 0.72);
  const earRgb = mixRgb(rgb, [255, 198, 212], dark ? 0.35 : 0.58);

  return {
    id: "custom",
    name: "自訂花色",
    tagline: "自由調色基礎毛色",
    pattern: "solid",
    swatch: fur,
    fur,
    secondary: rgbToHex(...rimRgb),
    accent,
    furRim: rgbToHex(...rimRgb),
    furRimEnd: `rgba(${Math.round(rimRgb[0])}, ${Math.round(rimRgb[1])}, ${Math.round(rimRgb[2])}, 0)`,
    furShade: `rgba(${Math.round(shadeRgb[0])}, ${Math.round(shadeRgb[1])}, ${Math.round(shadeRgb[2])}, ${dark ? 0.32 : 0.2})`,
    innerStroke: rgbToHex(...strokeRgb),
    earInner: rgbToHex(...earRgb),
    nose: dark ? "#F09CA8" : "#E88B9A",
    blush: "rgba(255, 134, 162, 0.42)",
    starMain: accent,
    starAlt: dark ? "#FFFFFF" : "#0B4DFF",
    eyeStroke: dark ? accent : "#1D263B",
    eyeFill: dark ? accent : "#2B3A5C",
    eyeGlow: dark ? "rgba(255, 240, 56, 0.4)" : "rgba(11, 77, 255, 0.2)",
    eyeSolid: dark ? accent : "#2B3A5C",
    pupil: dark ? "#121622" : "#FFFFFF",
    mouthFill: "#FF7E96",
    mouthDark: "#6E1D34",
    halo: accent,
    haloBack: "rgba(11, 77, 255, 0.36)",
    haloStar: dark ? "#FFFFFF" : "#0F1B38",
  };
}

function resolveCoat(appearanceOrId) {
  if (typeof appearanceOrId === "string") {
    if (appearanceOrId === "cosmic") return COATS.cosmic_black;
    return COATS[appearanceOrId] ?? COATS[DEFAULT_COAT_ID];
  }
  const coatId = appearanceOrId?.coat || DEFAULT_COAT_ID;
  if (coatId === "custom") {
    return deriveCustomCoat(appearanceOrId.customFur, appearanceOrId.customAccent);
  }
  if (coatId === "cosmic") return COATS.cosmic_black;
  return COATS[coatId] ?? COATS[DEFAULT_COAT_ID];
}

function createDefaultAppearance() {
  return {
    version: APPEARANCE_VERSION,
    coat: DEFAULT_COAT_ID,
    customFur: "#6E7E91",
    customAccent: "#F5B841",
    bodyType: "munchkin",
    material: DEFAULT_MATERIAL_ID,
    materialStrength: 0.55,
    earStyle: "classic",
    faceStyle: "star",
    accessory: "none",
    scale: 1,
    moodMode: "lively",
    paintEnabled: true,
  };
}

function normalizeAppearance(raw = {}) {
  const def = createDefaultAppearance();
  const coat = isValidCoatId(raw?.coat) ? raw.coat : raw?.coat === "cosmic" ? "cosmic_black" : def.coat;
  const mat = normalizeMaterial(raw?.material ?? def.material, raw?.materialStrength ?? null);
  const scaleNum = Number(raw?.scale);

  return {
    version: APPEARANCE_VERSION,
    coat,
    customFur: HEX_RE.test(raw?.customFur) ? raw.customFur.toUpperCase() : def.customFur,
    customAccent: HEX_RE.test(raw?.customAccent) ? raw.customAccent.toUpperCase() : def.customAccent,
    bodyType: BODY_SET.has(raw?.bodyType) ? raw.bodyType : def.bodyType,
    material: MATERIAL_IDS.includes(mat.id) ? mat.id : def.material,
    materialStrength: mat.strength,
    earStyle: EAR_SET.has(raw?.earStyle) ? raw.earStyle : def.earStyle,
    faceStyle: FACE_SET.has(raw?.faceStyle) ? raw.faceStyle : def.faceStyle,
    accessory: ACC_SET.has(raw?.accessory) ? raw.accessory : def.accessory,
    scale: Number.isFinite(scaleNum) ? Math.max(0.65, Math.min(1.35, Number(scaleNum.toFixed(2)))) : def.scale,
    moodMode: MOOD_SET.has(raw?.moodMode) ? raw.moodMode : def.moodMode,
    paintEnabled: typeof raw?.paintEnabled === "boolean" ? raw.paintEnabled : def.paintEnabled,
  };
}

function serializeAppearance(appearance) {
  return JSON.stringify(normalizeAppearance(appearance));
}

function deserializeAppearance(input) {
  try {
    const obj = typeof input === "string" ? JSON.parse(input) : input;
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
      return { ok: false, error: "外觀配方必須為物件結構。" };
    }
    return { ok: true, appearance: normalizeAppearance(obj) };
  } catch (err) {
    return { ok: false, error: `外觀配方解析失敗：${err.message}` };
  }
}

// --- 3D 骨骼跟隨程序化斑紋生成器（柔和羽化漸層，徹底消除肚底硬邊與鏡像重影錯覺） ---

function fillFeatheredPatch(ctx, pt, rx, ry, hexColor, peakAlpha = 0.78, rot = 0) {
  if (!pt || rx <= 0.1 || ry <= 0.1) return;
  const rgb = HEX_RE.test(hexColor) ? hexToRgb(hexColor) : [223, 228, 234];
  ctx.save();
  ctx.translate(pt.x, pt.y);
  ctx.rotate(rot);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
  g.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${peakAlpha.toFixed(3)})`);
  g.addColorStop(0.42, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(peakAlpha * 0.74).toFixed(3)})`);
  g.addColorStop(0.74, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(peakAlpha * 0.28).toFixed(3)})`);
  g.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function fillCrispOval(ctx, pt, rx, ry, color, rot = 0) {
  ctx.save();
  ctx.translate(pt.x, pt.y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPawTipMitten(ctx, root, paw, scale, hexColor, ratio = 0.72, width = 7.4, alpha = 0.92) {
  const sx = root.x + (paw.x - root.x) * ratio;
  const sy = root.y + (paw.y - root.y) * ratio;
  const rgb = HEX_RE.test(hexColor) ? hexToRgb(hexColor) : [245, 245, 245];
  ctx.save();
  const grad = ctx.createLinearGradient(sx, sy, paw.x, paw.y);
  grad.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(alpha * 0.2).toFixed(3)})`);
  grad.addColorStop(0.45, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`);
  grad.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`);
  ctx.strokeStyle = grad;
  ctx.lineWidth = width * scale;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(paw.x, paw.y);
  ctx.stroke();
  ctx.restore();
}

function drawTailRings(ctx, tailPts, scale, color, startIdx = 1) {
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  for (let i = startIdx; i < tailPts.length; i += 1) {
    const a = tailPts[Math.max(0, i - 1)];
    const b = tailPts[i];
    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5;
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    const half = (5.4 - i * 0.45) * scale;
    ctx.lineWidth = (3.1 - i * 0.2) * scale;
    ctx.beginPath();
    ctx.moveTo(mx - nx * half, my - ny * half);
    ctx.lineTo(mx + nx * half, my + ny * half);
    ctx.stroke();
  }
}

function drawForeheadM(ctx, p3, head3, headDepth, scale, color) {
  const center = p3({ x: head3.x + 14.5, y: head3.y - 6.8, z: 0 });
  if (center.depth < headDepth + 1) return;
  const vis = Math.min(1, Math.max(0.25, (center.depth - headDepth) / 14));
  const lOut = p3({ x: head3.x + 12.2, y: head3.y - 9.8, z: -5.4 });
  const lIn = p3({ x: head3.x + 13.8, y: head3.y - 5.2, z: -2.7 });
  const mid = p3({ x: head3.x + 14.6, y: head3.y - 8.6, z: 0 });
  const rIn = p3({ x: head3.x + 13.8, y: head3.y - 5.2, z: 2.7 });
  const rOut = p3({ x: head3.x + 12.2, y: head3.y - 9.8, z: 5.4 });

  ctx.save();
  ctx.globalAlpha = 0.94 * vis;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.45 * scale;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(lOut.x, lOut.y);
  ctx.lineTo(lIn.x, lIn.y);
  ctx.lineTo(mid.x, mid.y);
  ctx.lineTo(rIn.x, rIn.y);
  ctx.lineTo(rOut.x, rOut.y);
  ctx.stroke();
  ctx.restore();
}

function drawDorsalStripes(ctx, p3, pose, scale, color) {
  const stations = [
    { x: pose.chest.x - 1, y: pose.chest.y },
    { x: pose.spine.x + 2, y: pose.spine.y },
    { x: pose.spine.x - 4, y: pose.spine.y },
    { x: pose.pelvis.x + 2, y: pose.pelvis.y },
  ];
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  for (let i = 0; i < stations.length; i += 1) {
    const st = stations[i];
    const top = p3({ x: st.x, y: st.y - 10.5, z: 0 });
    const left = p3({ x: st.x - 1.5, y: st.y - 1.5, z: -10.5 });
    const right = p3({ x: st.x - 1.5, y: st.y - 1.5, z: 10.5 });
    ctx.lineWidth = (3.0 - i * 0.2) * scale;
    ctx.beginPath();
    ctx.moveTo(left.x, left.y);
    ctx.quadraticCurveTo(top.x, top.y, right.x, right.y);
    ctx.stroke();
  }
}

function drawTinyStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
  ctx.fill();
}

function drawCoatMarkings(sctx, L, proj, coat, scale, time, projectLocal) {
  const p3 = projectLocal;
  const pose = proj.pose;
  const pat = coat.pattern || coat.id;

  sctx.save();
  sctx.globalCompositeOperation = "source-atop";

  if (pat === "jerry_blue") {
    // 藍灰傑利：順著胸頸弧度柔和羽化漸淡的單一暖淺胸毛（無雙雲團硬邊、絕不佔滿肚底造成鏡像倒影錯覺）
    const muzzle = p3({ x: pose.head.x + 11.8, y: pose.head.y + 6.4, z: 0 });
    if (muzzle.depth >= L.head.depth - 2.5) {
      fillFeatheredPatch(sctx, muzzle, 8.8 * scale, 5.2 * scale, "#E8EDF3", 0.54);
    }
    const chestGlow = p3({ x: pose.chest.x + 5.6, y: pose.chest.y + 3.4, z: 0 });
    if (chestGlow.depth >= L.chest.depth - 7) {
      fillFeatheredPatch(sctx, chestGlow, 10.6 * scale, 10.4 * scale, "#E4E9F0", 0.68);
    }
    // 頭頂極淡銀藍絨毛自然高光
    const crown = p3({ x: pose.head.x, y: pose.head.y - 9.5, z: 0 });
    fillFeatheredPatch(sctx, crown, 13.5 * scale, 10.5 * scale, "#DCE6F2", 0.22);
    // 細緻微霧淡灰小爪尖（不連成整條白肚邊）
    drawPawTipMitten(sctx, L.shoulderFL, L.pawFL, scale, "#DCE2EA", 0.78, 6.4, 0.62);
    drawPawTipMitten(sctx, L.shoulderFR, L.pawFR, scale, "#DCE2EA", 0.78, 6.4, 0.62);
    drawPawTipMitten(sctx, L.hipBL, L.pawBL, scale, "#DCE2EA", 0.82, 6.2, 0.56);
    drawPawTipMitten(sctx, L.hipBR, L.pawBR, scale, "#DCE2EA", 0.82, 6.2, 0.56);
  } else if (pat === "ginger_tabby") {
    // 橘白虎斑：額頭 M 紋＋背脊虎斑＋環紋尾＋柔和羽化單一奶油暖胸＋精巧小白襪
    drawDorsalStripes(sctx, p3, pose, scale, coat.accent);
    drawTailRings(sctx, L.tail, scale, coat.accent, 1);
    drawForeheadM(sctx, p3, pose.head, L.head.depth, scale, coat.accent);

    const muzzle = p3({ x: pose.head.x + 11.8, y: pose.head.y + 6.6, z: 0 });
    if (muzzle.depth >= L.head.depth - 2.5) {
      fillFeatheredPatch(sctx, muzzle, 9.2 * scale, 5.4 * scale, coat.secondary, 0.78);
    }
    const chestGlow = p3({ x: pose.chest.x + 5.8, y: pose.chest.y + 3.8, z: 0 });
    if (chestGlow.depth >= L.chest.depth - 7) {
      fillFeatheredPatch(sctx, chestGlow, 11.0 * scale, 11.2 * scale, coat.secondary, 0.84);
    }
    drawPawTipMitten(sctx, L.shoulderFL, L.pawFL, scale, coat.secondary, 0.7, 7.2, 0.92);
    drawPawTipMitten(sctx, L.shoulderFR, L.pawFR, scale, coat.secondary, 0.7, 7.2, 0.92);
    drawPawTipMitten(sctx, L.hipBL, L.pawBL, scale, coat.secondary, 0.74, 7.0, 0.9);
    drawPawTipMitten(sctx, L.hipBR, L.pawBR, scale, coat.secondary, 0.74, 7.0, 0.9);
  } else if (pat === "calico") {
    // 三花貓：3D 左右不對稱焦糖橘斑與炭黑斑（落於頭耳、背肩與側臀，避免把下腹圍成硬圈）
    const orangePatches = [
      { pt: { x: pose.head.x + 2, y: pose.head.y - 10, z: -9.5 }, rx: 13.5, ry: 11.5 },
      { pt: { x: pose.earL.x, y: pose.earL.y + 6, z: pose.earL.z }, rx: 10.5, ry: 12.5 },
      { pt: { x: pose.spine.x + 1, y: pose.spine.y - 4.5, z: 8.5 }, rx: 12.5, ry: 9.8 },
      { pt: { x: pose.pelvis.x - 1, y: pose.pelvis.y - 5.5, z: -6.5 }, rx: 10.5, ry: 8.8 },
    ];
    const blackPatches = [
      { pt: { x: pose.head.x + 2, y: pose.head.y - 9, z: 9.8 }, rx: 13.0, ry: 11.0 },
      { pt: { x: pose.earR.x, y: pose.earR.y + 6, z: pose.earR.z }, rx: 10.5, ry: 12.5 },
      { pt: { x: pose.chest.x - 2, y: pose.chest.y - 5.5, z: -8.5 }, rx: 11.5, ry: 9.2 },
      { pt: { x: pose.pelvis.x - 2, y: pose.pelvis.y - 4.0, z: 7.5 }, rx: 10.8, ry: 8.8 },
    ];
    for (const patch of orangePatches) {
      const q = p3(patch.pt);
      if (q.depth >= L.spine.depth - 14) {
        fillCrispOval(sctx, q, patch.rx * scale, patch.ry * scale, coat.secondary);
      }
    }
    for (const patch of blackPatches) {
      const q = p3(patch.pt);
      if (q.depth >= L.spine.depth - 14) {
        fillCrispOval(sctx, q, patch.rx * scale, patch.ry * scale, coat.accent);
      }
    }
    fillCrispOval(sctx, L.tail[2], 7.5 * scale, 7.5 * scale, coat.secondary);
    fillCrispOval(sctx, L.tail[3], 6.5 * scale, 6.5 * scale, coat.accent);
    fillCrispOval(sctx, L.tail[4], 5.5 * scale, 5.5 * scale, coat.accent);
  } else if (pat === "tuxedo") {
    // 賓士貓：經典倒 V 雪白口罩＋優雅俐落單片白領胸圍兜（移除多餘肚底白球，避免雙團鏡像錯覺）＋精巧白襪
    const noseTop = p3({ x: pose.head.x + 15.0, y: pose.head.y - 0.6, z: 0 });
    const cheekL = p3({ x: pose.head.x + 8.5, y: pose.head.y + 13.0, z: -12.2 });
    const cheekR = p3({ x: pose.head.x + 8.5, y: pose.head.y + 13.0, z: 12.2 });
    const chin = p3({ x: pose.head.x + 13.8, y: pose.head.y + 15.8, z: 0 });
    if (noseTop.depth >= L.head.depth - 2.0) {
      sctx.fillStyle = coat.secondary;
      sctx.beginPath();
      sctx.moveTo(noseTop.x, noseTop.y);
      sctx.quadraticCurveTo((noseTop.x + cheekR.x) * 0.48, (noseTop.y + cheekR.y) * 0.52, cheekR.x, cheekR.y);
      sctx.quadraticCurveTo(chin.x, chin.y + 2.2 * scale, cheekL.x, cheekL.y);
      sctx.quadraticCurveTo((noseTop.x + cheekL.x) * 0.48, (noseTop.y + cheekL.y) * 0.52, noseTop.x, noseTop.y);
      sctx.closePath();
      sctx.fill();
    }
    const bib = p3({ x: pose.chest.x + 6.8, y: pose.chest.y + 4.0, z: 0 });
    if (bib.depth >= L.chest.depth - 6.5) {
      fillFeatheredPatch(sctx, bib, 10.6 * scale, 11.4 * scale, coat.secondary, 0.96);
    }
    drawPawTipMitten(sctx, L.shoulderFL, L.pawFL, scale, coat.secondary, 0.68, 7.2, 0.96);
    drawPawTipMitten(sctx, L.shoulderFR, L.pawFR, scale, coat.secondary, 0.68, 7.2, 0.96);
    drawPawTipMitten(sctx, L.hipBL, L.pawBL, scale, coat.secondary, 0.72, 7.0, 0.94);
    drawPawTipMitten(sctx, L.hipBR, L.pawBR, scale, coat.secondary, 0.72, 7.0, 0.94);
  } else if (pat === "silver_tabby") {
    // 美短銀虎斑：額頭 M 紋＋背脊條紋＋經典兩側牛眼旋渦＋環紋尾巴
    drawDorsalStripes(sctx, p3, pose, scale, coat.accent);
    drawForeheadM(sctx, p3, pose.head, L.head.depth, scale, coat.accent);
    drawTailRings(sctx, L.tail, scale, coat.accent, 1);
    for (const side of [-1, 1]) {
      const swirl = p3({ x: pose.spine.x - 1, y: pose.spine.y + 0.2, z: side * 10.5 });
      if (swirl.depth >= L.spine.depth - 2) {
        sctx.save();
        sctx.strokeStyle = coat.accent;
        sctx.lineWidth = 2.3 * scale;
        sctx.beginPath();
        sctx.ellipse(swirl.x, swirl.y, 7.0 * scale, 5.2 * scale, side * 0.2, 0, Math.PI * 1.75);
        sctx.stroke();
        sctx.beginPath();
        sctx.ellipse(swirl.x, swirl.y, 3.1 * scale, 2.2 * scale, 0, 0, Math.PI * 2);
        sctx.stroke();
        sctx.restore();
      }
    }
    const chin = p3({ x: pose.head.x + 12.2, y: pose.head.y + 6.8, z: 0 });
    if (chin.depth >= L.head.depth - 2) {
      fillFeatheredPatch(sctx, chin, 8.8 * scale, 5.2 * scale, coat.secondary, 0.68);
    }
  } else if (pat === "siamese") {
    // 暹羅重點色：柔霧焦糖黑雙耳、菱形臉罩、纖巧漸層黑小襪（取代粗圓黑點）與漸層深尾尖
    const earLSpot = p3({ x: pose.earL.x, y: pose.earL.y + 4.5, z: pose.earL.z });
    const earRSpot = p3({ x: pose.earR.x, y: pose.earR.y + 4.5, z: pose.earR.z });
    fillFeatheredPatch(sctx, earLSpot, 11.0 * scale, 14.0 * scale, coat.accent, 0.94);
    fillFeatheredPatch(sctx, earRSpot, 11.0 * scale, 14.0 * scale, coat.accent, 0.94);

    const mask = p3({ x: pose.head.x + 14.0, y: pose.head.y + 1.2, z: 0 });
    if (mask.depth >= L.head.depth - 2.2) {
      fillFeatheredPatch(sctx, mask, 13.8 * scale, 10.2 * scale, coat.accent, 0.94);
    }
    drawPawTipMitten(sctx, L.shoulderFL, L.pawFL, scale, coat.accent, 0.54, 6.8, 0.84);
    drawPawTipMitten(sctx, L.shoulderFR, L.pawFR, scale, coat.accent, 0.54, 6.8, 0.84);
    drawPawTipMitten(sctx, L.hipBL, L.pawBL, scale, coat.accent, 0.6, 6.4, 0.78);
    drawPawTipMitten(sctx, L.hipBR, L.pawBR, scale, coat.accent, 0.6, 6.4, 0.78);
    for (let i = 1; i < L.tail.length; i += 1) {
      const ratio = i / (L.tail.length - 1);
      fillFeatheredPatch(sctx, L.tail[i], (7.8 - i * 0.45) * scale, (7.8 - i * 0.45) * scale, coat.accent, 0.46 + ratio * 0.52);
    }
  } else if (pat === "cosmic_black") {
    const stars = [
      [L.pelvis.x - 3 * scale, L.pelvis.y - 2 * scale, 2.8, 0.4, coat.starMain],
      [L.spine.x + 2 * scale, L.spine.y - 3 * scale, 2.0, 2.1, coat.starAlt],
      [L.tail[2].x, L.tail[2].y, 2.2, 3.8, coat.starMain],
    ];
    for (const [sx, sy, sr, ph, col] of stars) {
      sctx.globalAlpha = 0.45 + 0.5 * Math.abs(Math.sin(time * 2.2 + ph));
      drawTinyStar(sctx, sx, sy, sr * scale, col);
    }
    sctx.globalAlpha = 1;
  } else if (pat === "cream_white") {
    const warmSpine = p3({ x: pose.spine.x, y: pose.spine.y - 5, z: 0 });
    fillFeatheredPatch(sctx, warmSpine, 17 * scale, 9.5 * scale, "#FFECD4", 0.42);
    const cheekGlow = p3({ x: pose.head.x + 11.5, y: pose.head.y + 4.8, z: 0 });
    if (cheekGlow.depth >= L.head.depth - 2) {
      fillFeatheredPatch(sctx, cheekGlow, 10.5 * scale, 6.0 * scale, "#FFE0E8", 0.24);
    }
  }

  sctx.restore();
}

__exp["APPEARANCE_VERSION"] = APPEARANCE_VERSION;
__exp["DEFAULT_COAT_ID"] = DEFAULT_COAT_ID;
__exp["EAR_STYLES"] = EAR_STYLES;
__exp["FACE_STYLES"] = FACE_STYLES;
__exp["ACCESSORIES"] = ACCESSORIES;
__exp["FACE_STYLE_META"] = FACE_STYLE_META;
__exp["FACE_STYLE_LIST"] = FACE_STYLE_LIST;
__exp["COAT_IDS"] = COAT_IDS;
__exp["COATS"] = COATS;
__exp["COAT_LIST"] = COAT_LIST;
__exp["isValidHex"] = isValidHex;
__exp["isValidCoatId"] = isValidCoatId;
__exp["deriveCustomCoat"] = deriveCustomCoat;
__exp["resolveCoat"] = resolveCoat;
__exp["createDefaultAppearance"] = createDefaultAppearance;
__exp["normalizeAppearance"] = normalizeAppearance;
__exp["serializeAppearance"] = serializeAppearance;
__exp["deserializeAppearance"] = deserializeAppearance;
__exp["drawCoatMarkings"] = drawCoatMarkings;

},
"src/core/paintSystem.js": function (__exp, __req) {
// 管什麼：2D 四視圖（front/back/left/right）256×256 塗色系統、圓滾滾萌貓塗色本輪廓、6 種專業畫筆、對稱／油漆桶／吸管／30 步 Undo-Redo、4px 智能接縫外擴補色與 8 款花色底圖烘培。
// 誰呼叫：renderer.js、塗裝工作室 UI 與 tests/core.test.mjs（純 RGBA 像素緩衝實作，Node 與瀏覽器皆可 100% 實跑）。
// 關鍵數值：PAINT_SIZE（256）、MAX_HISTORY（30）、SEAM_BLEED_RADIUS（4px）、BRUSH_IDS（6 筆刷）、STAMP_IDS（5 印章）。

const { COATS, DEFAULT_COAT_ID, resolveCoat } = __req("src/core/coats.js");

const PAINT_SIZE = 256;
const MAX_HISTORY = 30;
const SEAM_BLEED_RADIUS = 4;

const VIEW_IDS = ["front", "back", "left", "right"];
const BRUSH_IDS = ["fur", "airbrush", "solid", "tabby", "stamp", "eraser"];
const STAMP_IDS = ["heart", "star", "paw", "moon", "fish"];

const REGION_IDS = {
  outside: 0,
  head: 1,
  earL: 2,
  earR: 3,
  body: 4,
  tail: 5,
  frontLegs: 6,
  backLegs: 7,
};

const REGION_NAMES = {
  0: "outside",
  1: "head",
  2: "earL",
  3: "earR",
  4: "body",
  5: "tail",
  6: "frontLegs",
  7: "backLegs",
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// --- 色彩工具（支援 Hex #RGB / #RRGGBB、hsl(...) 與 {h, s, l}） ---

function hslToRgb(h, s, l) {
  const hue = (((h % 360) + 360) % 360) / 360;
  const sat = clamp(s > 1 ? s / 100 : s, 0, 1);
  const lig = clamp(l > 1 ? l / 100 : l, 0, 1);
  if (sat === 0) {
    const v = Math.round(lig * 255);
    return [v, v, v];
  }
  const q = lig < 0.5 ? lig * (1 + sat) : lig + sat - lig * sat;
  const p = 2 * lig - q;
  const hue2rgb = (t) => {
    let u = t;
    if (u < 0) u += 1;
    if (u > 1) u -= 1;
    if (u < 1 / 6) return p + (q - p) * 6 * u;
    if (u < 1 / 2) return q;
    if (u < 2 / 3) return p + (q - p) * (2 / 3 - u) * 6;
    return p;
  };
  return [Math.round(hue2rgb(hue + 1 / 3) * 255), Math.round(hue2rgb(hue) * 255), Math.round(hue2rgb(hue - 1 / 3) * 255)];
}

function parseColorToRgba(input, alpha = 1) {
  const a = Math.round(clamp(alpha, 0, 1) * 255);
  if (Array.isArray(input) && input.length >= 3) {
    return [clamp(Math.round(input[0]), 0, 255), clamp(Math.round(input[1]), 0, 255), clamp(Math.round(input[2]), 0, 255), a];
  }
  if (input && typeof input === "object" && "h" in input) {
    const [r, g, b] = hslToRgb(input.h, input.s ?? 70, input.l ?? 55);
    return [r, g, b, a];
  }
  const str = String(input ?? "#6E7E91").trim();
  const shortHex = /^#([0-9a-fA-F]{3})$/.exec(str);
  if (shortHex) {
    const s = shortHex[1];
    return [parseInt(s[0] + s[0], 16), parseInt(s[1] + s[1], 16), parseInt(s[2] + s[2], 16), a];
  }
  const fullHex = /^#([0-9a-fA-F]{6})$/.exec(str);
  if (fullHex) {
    const n = parseInt(fullHex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
  }
  const hslMatch = /^hsl\(\s*([\d.]+)\s*,\s*([\d.]+)%?\s*,\s*([\d.]+)%?\s*\)$/i.exec(str);
  if (hslMatch) {
    const [r, g, b] = hslToRgb(Number(hslMatch[1]), Number(hslMatch[2]), Number(hslMatch[3]));
    return [r, g, b, a];
  }
  return [110, 126, 145, a];
}

function rgbaToHex(r, g, b) {
  const h = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0").toUpperCase();
  return `#${h(r)}${h(g)}${h(b)}`;
}

// --- 2D 四視圖「圓滾滾萌貓塗色本」平面線稿輪廓與部位遮罩（與右側 2.5D 活貓頭身比例 1:1 統一） ---

function distToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const len2 = vx * vx + vy * vy || 1;
  const t = clamp(((px - ax) * vx + (py - ay) * vy) / len2, 0, 1);
  return { d: Math.hypot(px - (ax + vx * t), py - (ay + vy * t)), t };
}

function insideCapsule(px, py, ax, ay, bx, by, rA, rB) {
  const { d, t } = distToSegment(px, py, ax, ay, bx, by);
  return d <= rA * (1 - t) + rB * t;
}

function insideEllipse(px, py, cx, cy, rx, ry) {
  const dx = (px - cx) / rx;
  const dy = (py - cy) / ry;
  return dx * dx + dy * dy <= 1;
}

function insideTriangle(px, py, ax, ay, bx, by, cx, cy) {
  const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
  const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
  const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

// 飽滿柔和圓尖三角形萌貓耳（平滑二次曲線外擴，與 renderer.js drawPlushCatEar 同款輪廓）
function insidePlushEar(px, py, bx, by, tx, ty, baseHalfW, midHalfW, tipR) {
  const vx = tx - bx;
  const vy = ty - by;
  const len = Math.hypot(vx, vy) || 1;
  const ux = vx / len;
  const uy = vy / len;
  const dx = px - bx;
  const dy = py - by;
  const proj = dx * ux + dy * uy;
  const perp = Math.abs(-dx * uy + dy * ux);

  if (proj < -6) return false;
  if (proj >= len) {
    return Math.hypot(px - tx, py - ty) <= tipR;
  }
  const t = clamp(proj / len, 0, 1);
  // 圓潤微鼓的毛絨貓耳寬度曲線（底部寬實、中段微飽滿、尖端圓鈍）
  const halfW = baseHalfW * Math.pow(1 - t, 1.15) + midHalfW * 2 * t * (1 - t) * 0.55 + tipR * Math.pow(t, 0.85);
  return perp <= halfW;
}

// 計算四視圖對應 256×256 萌貓塗色本區域編號（大圓頭＋飽滿萌耳＋圓軟身體＋短圓小爪＋自然彎曲小尾）
function classifyTemplatePixel(viewId, x, y) {
  if (viewId === "front" || viewId === "back") {
    const isBack = viewId === "back";
    // 1. 大圓頭（上額圓潤＋下臉頰微澎，重現活貓超萌頭臉輪廓）
    if (insideEllipse(x, y, 128, 90, 55, 45) || insideEllipse(x, y, 128, 102, 58, 35)) {
      return REGION_IDS.head;
    }
    // 2. 飽滿微傾三角形萌耳
    const leftEarId = isBack ? REGION_IDS.earR : REGION_IDS.earL;
    const rightEarId = isBack ? REGION_IDS.earL : REGION_IDS.earR;
    if (insidePlushEar(x, y, 96, 66, 82, 24, 24, 18, 6.2)) {
      return leftEarId;
    }
    if (insidePlushEar(x, y, 160, 66, 174, 24, 24, 18, 6.2)) {
      return rightEarId;
    }
    // 3. 自然柔和 S 彎曲小尾
    if (isBack) {
      if (
        insideCapsule(x, y, 134, 186, 166, 170, 12, 10.5) ||
        insideCapsule(x, y, 166, 170, 190, 138, 10.5, 9.2) ||
        insideCapsule(x, y, 190, 138, 192, 102, 9.2, 8.2) ||
        insideCapsule(x, y, 192, 102, 178, 80, 8.2, 7.2)
      ) {
        return REGION_IDS.tail;
      }
    } else if (
      insideCapsule(x, y, 168, 184, 195, 166, 11, 9.5) ||
      insideCapsule(x, y, 195, 166, 208, 134, 9.5, 8.4) ||
      insideCapsule(x, y, 208, 134, 198, 108, 8.4, 7.4)
    ) {
      return REGION_IDS.tail;
    }
    // 4. 短圓可愛小爪（貼緊圓軟下身，告別生硬長方形積木腿！）
    if (insideCapsule(x, y, 109, 194, 108, 212, 13.8, 13.2) || insideCapsule(x, y, 147, 194, 148, 212, 13.8, 13.2)) {
      return isBack ? REGION_IDS.backLegs : REGION_IDS.frontLegs;
    }
    if (insideCapsule(x, y, 84, 195, 82, 210, 12.2, 11.4) || insideCapsule(x, y, 172, 195, 174, 210, 12.2, 11.4)) {
      return isBack ? REGION_IDS.frontLegs : REGION_IDS.backLegs;
    }
    // 5. 圓軟西洋梨狀萌貓身體
    if (insideEllipse(x, y, 128, 152, 44, 34) || insideEllipse(x, y, 128, 177, 53, 36)) {
      return REGION_IDS.body;
    }
    return REGION_IDS.outside;
  }

  // 側視圖：right（面向右 +X）與 left（面向左 -X，左右鏡像）
  const sx = viewId === "left" ? PAINT_SIZE - 1 - x : x;
  // 1. 圓潤側面萌大頭（含飽滿臉頰與柔順鼻額弧線）
  if (insideEllipse(sx, y, 166, 90, 48, 41) || insideEllipse(sx, y, 173, 100, 43, 31)) {
    return REGION_IDS.head;
  }
  // 2. 近側與遠側飽滿萌耳
  if (insidePlushEar(sx, y, 157, 62, 153, 24, 20, 15, 5.8)) {
    return viewId === "right" ? REGION_IDS.earR : REGION_IDS.earL;
  }
  if (insidePlushEar(sx, y, 175, 62, 180, 29, 15, 11, 4.8)) {
    return viewId === "right" ? REGION_IDS.earL : REGION_IDS.earR;
  }
  // 3. 優雅上揚 S 彎曲蓬鬆小尾
  if (
    insideCapsule(sx, y, 66, 154, 44, 134, 12.2, 10.5) ||
    insideCapsule(sx, y, 44, 134, 35, 98, 10.5, 9.2) ||
    insideCapsule(sx, y, 35, 98, 48, 70, 9.2, 7.8)
  ) {
    return REGION_IDS.tail;
  }
  // 4. 短圓曼赤肯感小前爪與圓潤後腿小爪
  if (insideCapsule(sx, y, 152, 184, 156, 210, 13.8, 12.2) || insideCapsule(sx, y, 136, 186, 139, 208, 11.4, 10.2)) {
    return REGION_IDS.frontLegs;
  }
  if (insideCapsule(sx, y, 86, 182, 84, 210, 15.2, 12.2) || insideCapsule(sx, y, 103, 184, 101, 208, 11.8, 10.2)) {
    return REGION_IDS.backLegs;
  }
  // 5. 圓滾滾軟豆身體與平滑頸胸過渡
  if (
    insideCapsule(sx, y, 90, 164, 150, 152, 38, 36) ||
    insideCapsule(sx, y, 148, 146, 163, 114, 27, 24) ||
    insideEllipse(sx, y, 88, 166, 37, 35)
  ) {
    return REGION_IDS.body;
  }
  return REGION_IDS.outside;
}

const templateCache = new Map();

function getViewTemplate(viewId) {
  const safeView = VIEW_IDS.includes(viewId) ? viewId : "front";
  if (templateCache.has(safeView)) return templateCache.get(safeView);

  const regionMask = new Uint8Array(PAINT_SIZE * PAINT_SIZE);
  const silhouetteMask = new Uint8Array(PAINT_SIZE * PAINT_SIZE);
  let minX = PAINT_SIZE;
  let minY = PAINT_SIZE;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < PAINT_SIZE; y += 1) {
    for (let x = 0; x < PAINT_SIZE; x += 1) {
      const idx = y * PAINT_SIZE + x;
      const r = classifyTemplatePixel(safeView, x, y);
      regionMask[idx] = r;
      if (r > 0) {
        silhouetteMask[idx] = 1;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  // 標記剪影輪廓線像素（供塗裝工作室疊加柔和插畫線稿與部位分隔）
  const outlineMask = new Uint8Array(PAINT_SIZE * PAINT_SIZE);
  for (let y = 1; y < PAINT_SIZE - 1; y += 1) {
    for (let x = 1; x < PAINT_SIZE - 1; x += 1) {
      const idx = y * PAINT_SIZE + x;
      const r = regionMask[idx];
      if (r === 0) continue;
      const s = silhouetteMask[idx];
      const outerEdge =
        silhouetteMask[idx - 1] !== s ||
        silhouetteMask[idx + 1] !== s ||
        silhouetteMask[idx - PAINT_SIZE] !== s ||
        silhouetteMask[idx + PAINT_SIZE] !== s;
      if (outerEdge) {
        outlineMask[idx] = 2;
      } else if (
        regionMask[idx - 1] !== r ||
        regionMask[idx + 1] !== r ||
        regionMask[idx - PAINT_SIZE] !== r ||
        regionMask[idx + PAINT_SIZE] !== r
      ) {
        outlineMask[idx] = 1;
      }
    }
  }

  const tpl = {
    viewId: safeView,
    width: PAINT_SIZE,
    height: PAINT_SIZE,
    regionMask,
    silhouetteMask,
    outlineMask,
    bounds: { minX, minY, maxX, maxY, width: maxX - minX + 1, height: maxY - minY + 1 },
  };
  templateCache.set(safeView, tpl);
  return tpl;
}

// --- 360° 視角權重計算（保證 4 視圖權重恆非負、平滑連續、總和精準等於 1.0） ---

function computeViewBlendWeights(yawRad) {
  const c = Math.cos(yawRad);
  const s = Math.sin(yawRad);
  const right = c > 0 ? c * c : 0;
  const left = c < 0 ? c * c : 0;
  const front = s > 0 ? s * s : 0;
  const back = s < 0 ? s * s : 0;

  const weights = { front, back, left, right };
  const active = VIEW_IDS
    .map((id) => ({ id, weight: weights[id] }))
    .filter((item) => item.weight > 0.0005)
    .sort((a, b) => b.weight - a.weight);

  return {
    weights,
    primary: active[0] || { id: "front", weight: 1 },
    secondary: active[1] || null,
    horizontalBias: c,
  };
}

// --- 4px 智能接縫外擴補色（避免 2.5D 貼圖邊緣因雙線性採樣或微形變露白縫） ---

function applySeamBleed(srcPixels, silhouetteMask, width = PAINT_SIZE, height = PAINT_SIZE, radius = SEAM_BLEED_RADIUS) {
  const out = new Uint8ClampedArray(srcPixels);
  let filled = new Uint8Array(silhouetteMask);
  let nextFilled = new Uint8Array(filled);
  const temp = new Uint8ClampedArray(out);

  for (let pass = 0; pass < radius; pass += 1) {
    temp.set(out);
    nextFilled.set(filled);
    for (let y = 0; y < height; y += 1) {
      const yMin = Math.max(0, y - 1);
      const yMax = Math.min(height - 1, y + 1);
      for (let x = 0; x < width; x += 1) {
        const idx = y * width + x;
        if (filled[idx]) continue;

        let sr = 0;
        let sg = 0;
        let sb = 0;
        let sa = 0;
        let count = 0;
        const xMin = Math.max(0, x - 1);
        const xMax = Math.min(width - 1, x + 1);
        for (let ny = yMin; ny <= yMax; ny += 1) {
          for (let nx = xMin; nx <= xMax; nx += 1) {
            const nIdx = ny * width + nx;
            if (!filled[nIdx]) continue;
            const p = nIdx * 4;
            if (out[p + 3] === 0) continue;
            sr += out[p];
            sg += out[p + 1];
            sb += out[p + 2];
            sa += out[p + 3];
            count += 1;
          }
        }
        if (count > 0) {
          const p = idx * 4;
          temp[p] = Math.round(sr / count);
          temp[p + 1] = Math.round(sg / count);
          temp[p + 2] = Math.round(sb / count);
          temp[p + 3] = Math.round(sa / count);
          nextFilled[idx] = 1;
        }
      }
    }
    out.set(temp);
    const swap = filled;
    filled = nextFilled;
    nextFilled = swap;
  }

  return out;
}

// --- 像素混合與 6 種專業畫筆核心 ---

function blendPixel(buf, idx4, r, g, b, alpha) {
  const a = clamp(alpha, 0, 1);
  if (a <= 0.001) return;
  const inv = 1 - a;
  const dstA = buf[idx4 + 3] / 255;
  if (dstA < 0.01) {
    buf[idx4] = r;
    buf[idx4 + 1] = g;
    buf[idx4 + 2] = b;
    buf[idx4 + 3] = Math.round(a * 255);
    return;
  }
  buf[idx4] = Math.round(buf[idx4] * inv + r * a);
  buf[idx4 + 1] = Math.round(buf[idx4 + 1] * inv + g * a);
  buf[idx4 + 2] = Math.round(buf[idx4 + 2] * inv + b * a);
  buf[idx4 + 3] = Math.min(255, Math.round((a + dstA * inv) * 255));
}

function hashSeed(a, b, c = 0) {
  let n = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647);
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function insideStamp(stampId, u, v) {
  if (stampId === "heart") {
    const x = u * 1.15;
    const y = -v * 1.15 + 0.16;
    const eq = Math.pow(x * x + y * y - 0.55, 3) - x * x * y * y * y * 1.35;
    return eq <= 0;
  }
  if (stampId === "star") {
    const r = Math.hypot(u, v);
    if (r > 0.96) return false;
    let inside = false;
    for (let i = 0, j = 9; i < 10; j = i, i += 1) {
      const ai = -Math.PI * 0.5 + (i * Math.PI) / 5;
      const aj = -Math.PI * 0.5 + (j * Math.PI) / 5;
      const ri = i % 2 === 0 ? 0.94 : 0.44;
      const rj = j % 2 === 0 ? 0.94 : 0.44;
      const xi = Math.cos(ai) * ri;
      const yi = Math.sin(ai) * ri;
      const xj = Math.cos(aj) * rj;
      const yj = Math.sin(aj) * rj;
      const intersect = (yi > v) !== (yj > v) && u < ((xj - xi) * (v - yi)) / ((yj - yi) || 1e-6) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }
  if (stampId === "paw") {
    if (insideEllipse(u, v, 0, 0.25, 0.46, 0.36)) return true;
    if (insideEllipse(u, v, -0.52, -0.22, 0.18, 0.22)) return true;
    if (insideEllipse(u, v, -0.18, -0.44, 0.18, 0.22)) return true;
    if (insideEllipse(u, v, 0.18, -0.44, 0.18, 0.22)) return true;
    if (insideEllipse(u, v, 0.52, -0.22, 0.18, 0.22)) return true;
    return false;
  }
  if (stampId === "moon") {
    const inOuter = u * u + v * v <= 0.85 * 0.85;
    const inCut = (u - 0.34) * (u - 0.34) + (v + 0.12) * (v + 0.12) <= 0.68 * 0.68;
    return inOuter && !inCut;
  }
  if (stampId === "fish") {
    const inBody = insideEllipse(u, v, -0.12, 0, 0.58, 0.34);
    const inTail = insideTriangle(u, v, 0.34, 0, 0.86, -0.38, 0.86, 0.38);
    return inBody || inTail;
  }
  return u * u + v * v <= 1;
}

// --- 8 款內建花色烘培到 4 視圖塗色本底稿（同步對齊柔和羽化胸毛與圓潤萌貓比例） ---

function paintBakedPresetOnView(viewId, pixels, template, coat) {
  const { regionMask, silhouetteMask } = template;
  const fur = parseColorToRgba(coat.fur, 1);
  const sec = parseColorToRgba(coat.secondary || coat.fur, 1);
  const acc = parseColorToRgba(coat.accent || coat.innerStroke, 1);
  const earPink = parseColorToRgba(coat.earInner || "#F8B8C8", 1);
  const pat = coat.pattern || coat.id;

  for (let i = 0; i < PAINT_SIZE * PAINT_SIZE; i += 1) {
    const p = i * 4;
    if (!silhouetteMask[i]) {
      pixels[p] = 0;
      pixels[p + 1] = 0;
      pixels[p + 2] = 0;
      pixels[p + 3] = 0;
      continue;
    }
    pixels[p] = fur[0];
    pixels[p + 1] = fur[1];
    pixels[p + 2] = fur[2];
    pixels[p + 3] = 255;
  }

  const blendIfIn = (x, y, rgba, alpha = 1) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= PAINT_SIZE || iy < 0 || iy >= PAINT_SIZE) return;
    const idx = iy * PAINT_SIZE + ix;
    if (!silhouetteMask[idx]) return;
    blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], alpha);
  };

  const paintOval = (cx, cy, rx, ry, rgba, soft = false, onlyRegions = null, maxAlpha = 1) => {
    const x0 = Math.max(0, Math.floor(cx - rx - 1));
    const x1 = Math.min(PAINT_SIZE - 1, Math.ceil(cx + rx + 1));
    const y0 = Math.max(0, Math.floor(cy - ry - 1));
    const y1 = Math.min(PAINT_SIZE - 1, Math.ceil(cy + ry + 1));
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const idx = y * PAINT_SIZE + x;
        if (!silhouetteMask[idx]) continue;
        if (onlyRegions && !onlyRegions.has(regionMask[idx])) continue;
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
        if (d > 1) continue;
        const falloff = soft ? Math.pow(1 - d * d, 1.45) : d > 0.9 ? (1 - d) * 10 : 1;
        blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], falloff * maxAlpha);
      }
    }
  };

  const paintSocks = (rgba, yThreshold = 204, alpha = 0.92) => {
    for (let y = yThreshold; y < PAINT_SIZE; y += 1) {
      for (let x = 0; x < PAINT_SIZE; x += 1) {
        const idx = y * PAINT_SIZE + x;
        const r = regionMask[idx];
        if (r === REGION_IDS.frontLegs || r === REGION_IDS.backLegs) {
          const fade = clamp((y - yThreshold + 4) / 10, 0.2, 1);
          blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], alpha * fade);
        }
      }
    }
  };

  const paintTailStripes = (rgba) => {
    for (let y = 60; y < 194; y += 1) {
      for (let x = 20; x < 224; x += 1) {
        const idx = y * PAINT_SIZE + x;
        if (regionMask[idx] !== REGION_IDS.tail) continue;
        const band = Math.sin((x + y) * 0.28);
        if (band > 0.35) blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], 0.88);
      }
    }
  };

  const isSide = viewId === "left" || viewId === "right";
  const flipX = (x) => (viewId === "left" ? PAINT_SIZE - 1 - x : x);

  if (pat === "jerry_blue") {
    // 藍灰傑利：柔和羽化暖淺下巴＋胸口柔霧微光（不佔滿整個肚底），配淡柔小爪尖
    if (viewId === "front") {
      paintOval(128, 118, 22, 11, sec, true, new Set([REGION_IDS.head]), 0.36);
      paintOval(128, 152, 26, 28, sec, true, new Set([REGION_IDS.body]), 0.46);
    } else if (isSide) {
      paintOval(flipX(194), 114, 17, 10, sec, true, new Set([REGION_IDS.head]), 0.36);
      paintOval(flipX(158), 156, 22, 20, sec, true, new Set([REGION_IDS.body]), 0.42);
    }
    paintSocks(sec, 208, 0.56);
  } else if (pat === "ginger_tabby") {
    if (viewId === "front") {
      paintOval(128, 120, 26, 14, sec, true, new Set([REGION_IDS.head]), 0.78);
      paintOval(128, 156, 30, 28, sec, true, new Set([REGION_IDS.body]), 0.84);
      for (let t = 0; t <= 40; t += 1) {
        const u = t / 40;
        for (const [mx, my] of [
          [104 + u * 12, 60 + u * 14],
          [116 + u * 12, 74 - u * 12],
          [128 + u * 12, 62 + u * 12],
          [140 + u * 12, 74 - u * 14],
        ]) {
          paintOval(mx, my, 3.2, 3.2, acc, false);
        }
      }
    } else if (viewId === "back") {
      for (const sy of [140, 158, 176, 192]) {
        paintOval(128, sy, 42, 4.5, acc, true, new Set([REGION_IDS.body]), 0.9);
      }
    } else if (isSide) {
      paintOval(flipX(194), 114, 18, 12, sec, true, new Set([REGION_IDS.head]), 0.74);
      paintOval(flipX(156), 158, 24, 20, sec, true, new Set([REGION_IDS.body]), 0.76);
      for (const bx of [96, 114, 132, 148]) {
        paintOval(flipX(bx), 144, 5.5, 22, acc, true, new Set([REGION_IDS.body]), 0.92);
      }
    }
    paintTailStripes(acc);
    paintSocks(sec, 202, 0.92);
  } else if (pat === "calico") {
    if (viewId === "front") {
      paintOval(94, 62, 34, 34, sec, false);
      paintOval(164, 64, 34, 32, acc, false);
      paintOval(94, 160, 22, 24, acc, false, new Set([REGION_IDS.body]));
      paintOval(160, 168, 22, 22, sec, false, new Set([REGION_IDS.body]));
    } else if (viewId === "back") {
      paintOval(162, 62, 34, 34, sec, false);
      paintOval(94, 64, 34, 32, acc, false);
      paintOval(102, 154, 28, 28, sec, false, new Set([REGION_IDS.body]));
      paintOval(154, 170, 26, 24, acc, false, new Set([REGION_IDS.body]));
    } else if (viewId === "right") {
      paintOval(160, 62, 32, 28, acc, false);
      paintOval(124, 148, 30, 24, sec, false, new Set([REGION_IDS.body]));
      paintOval(86, 156, 22, 22, acc, false, new Set([REGION_IDS.body]));
    } else {
      paintOval(96, 62, 32, 28, sec, false);
      paintOval(128, 148, 28, 24, sec, false, new Set([REGION_IDS.body]));
      paintOval(168, 156, 22, 22, acc, false, new Set([REGION_IDS.body]));
    }
    paintTailStripes(acc);
  } else if (pat === "tuxedo") {
    if (viewId === "front") {
      for (let y = 94; y <= 136; y += 1) {
        const span = ((y - 94) / 42) * 34;
        for (let x = Math.floor(128 - span); x <= Math.ceil(128 + span); x += 1) {
          blendIfIn(x, y, sec, 1);
        }
      }
      paintOval(128, 156, 24, 28, sec, true, new Set([REGION_IDS.body]), 0.96);
    } else if (isSide) {
      paintOval(flipX(196), 115, 18, 14, sec, false, new Set([REGION_IDS.head]));
      paintOval(flipX(160), 162, 18, 22, sec, true, new Set([REGION_IDS.body]), 0.94);
    }
    paintSocks(sec, 202, 0.95);
  } else if (pat === "silver_tabby") {
    if (viewId === "front") {
      paintOval(128, 118, 22, 12, sec, true, new Set([REGION_IDS.head]), 0.68);
      for (let t = 0; t <= 40; t += 1) {
        const u = t / 40;
        for (const [mx, my] of [
          [104 + u * 12, 60 + u * 14],
          [116 + u * 12, 74 - u * 12],
          [128 + u * 12, 62 + u * 12],
          [140 + u * 12, 74 - u * 14],
        ]) {
          paintOval(mx, my, 3.0, 3.0, acc, false);
        }
      }
    } else if (viewId === "back") {
      paintOval(128, 164, 8, 44, acc, true, new Set([REGION_IDS.body]), 0.9);
      for (const sy of [140, 160, 180]) {
        paintOval(128, sy, 42, 4.2, acc, true, new Set([REGION_IDS.body]), 0.9);
      }
    } else if (isSide) {
      const cx = flipX(120);
      const cy = 158;
      for (let y = 124; y <= 192; y += 1) {
        for (let x = cx - 34; x <= cx + 34; x += 1) {
          const ix = Math.round(x);
          if (ix < 0 || ix >= PAINT_SIZE) continue;
          const idx = y * PAINT_SIZE + ix;
          if (regionMask[idx] !== REGION_IDS.body) continue;
          const d = Math.hypot((ix - cx) / 1.15, y - cy);
          if ((d > 17 && d < 24) || d < 8) {
            blendPixel(pixels, idx * 4, acc[0], acc[1], acc[2], 0.88);
          }
        }
      }
    }
    paintTailStripes(acc);
  } else if (pat === "siamese") {
    for (let i = 0; i < PAINT_SIZE * PAINT_SIZE; i += 1) {
      const r = regionMask[i];
      if (r === REGION_IDS.earL || r === REGION_IDS.earR) {
        blendPixel(pixels, i * 4, acc[0], acc[1], acc[2], 0.92);
      } else if (r === REGION_IDS.tail) {
        blendPixel(pixels, i * 4, acc[0], acc[1], acc[2], 0.82);
      }
    }
    if (viewId === "front") {
      paintOval(128, 100, 32, 24, acc, true, new Set([REGION_IDS.head]), 0.94);
    } else if (isSide) {
      paintOval(flipX(194), 100, 22, 20, acc, true, new Set([REGION_IDS.head]), 0.94);
    }
    paintSocks(sec, 198, 0.88);
  } else if (pat === "cream_white") {
    if (viewId === "front") {
      paintOval(96, 54, 8, 13, earPink, true, new Set([REGION_IDS.earL]), 0.72);
      paintOval(160, 54, 8, 13, earPink, true, new Set([REGION_IDS.earR]), 0.72);
    }
  }
}

// --- 輕量無損 RGBA RLE 編解碼（支援無 DOM 的 Node 測試與精簡 JSON 儲存） ---

function encodeRgbaRle(pixels) {
  const bytes = [];
  let i = 0;
  const total = pixels.length;
  while (i < total) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const a = pixels[i + 3];
    let run = 1;
    while (
      run < 255 &&
      i + run * 4 < total &&
      pixels[i + run * 4] === r &&
      pixels[i + run * 4 + 1] === g &&
      pixels[i + run * 4 + 2] === b &&
      pixels[i + run * 4 + 3] === a
    ) {
      run += 1;
    }
    bytes.push(run, r, g, b, a);
    i += run * 4;
  }
  const u8 = new Uint8Array(bytes);
  let bin = "";
  const chunk = 8192;
  for (let p = 0; p < u8.length; p += chunk) {
    bin += String.fromCharCode(...u8.subarray(p, p + chunk));
  }
  return btoa(bin);
}

function decodeRgbaRle(b64, expectedLen = PAINT_SIZE * PAINT_SIZE * 4) {
  const bin = atob(b64);
  const out = new Uint8ClampedArray(expectedLen);
  let outPos = 0;
  for (let i = 0; i + 4 < bin.length && outPos < expectedLen; i += 5) {
    const run = bin.charCodeAt(i);
    const r = bin.charCodeAt(i + 1);
    const g = bin.charCodeAt(i + 2);
    const b = bin.charCodeAt(i + 3);
    const a = bin.charCodeAt(i + 4);
    for (let k = 0; k < run && outPos < expectedLen; k += 1) {
      out[outPos] = r;
      out[outPos + 1] = g;
      out[outPos + 2] = b;
      out[outPos + 3] = a;
      outPos += 4;
    }
  }
  return out;
}

// --- 核心四視圖塗裝文件類別 ---

class PaintDocument {
  constructor(options = {}) {
    this.width = PAINT_SIZE;
    this.height = PAINT_SIZE;
    this.baseCoatId = COATS[options.coatId] ? options.coatId : DEFAULT_COAT_ID;
    this.views = {};
    this.undoStack = [];
    this.redoStack = [];
    this._activeStroke = null;
    this.hasCustomEdits = false;

    for (const viewId of VIEW_IDS) {
      const template = getViewTemplate(viewId);
      const len = PAINT_SIZE * PAINT_SIZE * 4;
      this.views[viewId] = {
        id: viewId,
        template,
        basePixels: new Uint8ClampedArray(len),
        pixels: new Uint8ClampedArray(len),
        renderPixels: new Uint8ClampedArray(len),
        dirty: true,
        editCanvas: null,
        renderCanvas: null,
      };
    }

    this.bakePresetToViews(this.baseCoatId, { recordHistory: false, markEdited: false });
  }

  getView(viewId) {
    return this.views[VIEW_IDS.includes(viewId) ? viewId : "front"];
  }

  _pushHistory(entry) {
    this.undoStack.push(entry);
    if (this.undoStack.length > MAX_HISTORY) {
      this.undoStack.shift();
    }
    this.redoStack.length = 0;
  }

  _refreshBleed(viewId) {
    const view = this.getView(viewId);
    view.renderPixels = applySeamBleed(view.pixels, view.template.silhouetteMask, this.width, this.height, SEAM_BLEED_RADIUS);
    view.dirty = true;
  }

  syncLivePreview(viewId) {
    const view = this.getView(viewId);
    view.renderPixels.set(view.pixels);
    view.dirty = true;
  }

  resetView(viewId) {
    const view = this.getView(viewId);
    const before = new Uint8ClampedArray(view.pixels);
    view.pixels.set(view.basePixels);
    this._refreshBleed(view.id);
    this._pushHistory({
      kind: "view",
      viewId: view.id,
      before,
      after: new Uint8ClampedArray(view.pixels),
    });
    return true;
  }

  bakePresetToViews(coatId = DEFAULT_COAT_ID, { recordHistory = true, markEdited = false } = {}) {
    const coat = resolveCoat(coatId);
    const before = recordHistory
      ? Object.fromEntries(VIEW_IDS.map((id) => [id, new Uint8ClampedArray(this.views[id].pixels)]))
      : null;

    this.baseCoatId = coat.id === "custom" ? this.baseCoatId : coat.id;
    for (const viewId of VIEW_IDS) {
      const view = this.views[viewId];
      paintBakedPresetOnView(viewId, view.basePixels, view.template, coat);
      view.pixels.set(view.basePixels);
      this._refreshBleed(viewId);
    }

    if (recordHistory && before) {
      const after = Object.fromEntries(VIEW_IDS.map((id) => [id, new Uint8ClampedArray(this.views[id].pixels)]));
      this._pushHistory({ kind: "all", before, after });
    }
    this.hasCustomEdits = markEdited;
    return this;
  }

  beginStroke(viewId) {
    const view = this.getView(viewId);
    this._activeStroke = {
      viewId: view.id,
      before: new Uint8ClampedArray(view.pixels),
    };
  }

  commitStroke(viewId) {
    const targetId = viewId || this._activeStroke?.viewId;
    if (!targetId) return false;
    const view = this.getView(targetId);
    this._refreshBleed(view.id);
    if (this._activeStroke && this._activeStroke.viewId === view.id) {
      this._pushHistory({
        kind: "view",
        viewId: view.id,
        before: this._activeStroke.before,
        after: new Uint8ClampedArray(view.pixels),
      });
      this._activeStroke = null;
      this.hasCustomEdits = true;
      return true;
    }
    return false;
  }

  paintStroke(viewId, points, options = {}) {
    if (!Array.isArray(points) || points.length === 0) return false;
    const view = this.getView(viewId);
    const autoHistory = !this._activeStroke;
    if (autoHistory) this.beginStroke(view.id);

    const brush = BRUSH_IDS.includes(options.brush) ? options.brush : "solid";
    const size = clamp(Number(options.size) || 18, 4, 64);
    const opacity = clamp(Number(options.opacity ?? 1), 0.1, 1);
    const rgba = parseColorToRgba(options.color || "#E68332", 1);
    const mirror = Boolean(options.mirror);
    const lockSilhouette = options.lockSilhouette !== false;
    const lockRegion = options.lockRegion ?? null;
    const stampId = STAMP_IDS.includes(options.stampId) ? options.stampId : "heart";

    const drawSegment = (pts) => {
      if (brush === "stamp") {
        for (const pt of pts) {
          this._applyDab(view, pt.x, pt.y, 0, { brush, size, opacity, rgba, lockSilhouette, lockRegion, stampId });
        }
        return;
      }
      const step = Math.max(1.2, size * (brush === "tabby" ? 0.14 : brush === "fur" ? 0.18 : 0.22));
      for (let i = 0; i < pts.length; i += 1) {
        const a = pts[i];
        const b = pts[Math.min(pts.length - 1, i + 1)];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const angle = dist > 0.01 ? Math.atan2(dy, dx) : 0;
        const steps = Math.max(1, Math.ceil(dist / step));
        for (let s = 0; s <= steps; s += 1) {
          const t = steps === 0 ? 0 : s / steps;
          this._applyDab(view, a.x + dx * t, a.y + dy * t, angle, {
            brush,
            size,
            opacity,
            rgba,
            lockSilhouette,
            lockRegion,
            stampId,
            progress: pts.length > 1 ? (i + t) / (pts.length - 1) : 0.5,
          });
        }
      }
    };

    drawSegment(points);
    if (mirror) {
      const mirrored = points.map((pt) => ({ x: this.width - 1 - pt.x, y: pt.y }));
      drawSegment(mirrored);
    }

    if (autoHistory) {
      this.commitStroke(view.id);
    } else {
      view.dirty = true;
      this.hasCustomEdits = true;
    }
    return true;
  }

  _applyDab(view, cx, cy, angle, cfg) {
    const { brush, size, opacity, rgba, lockSilhouette, lockRegion, stampId, progress = 0.5 } = cfg;
    const { pixels, basePixels, template } = view;
    const { silhouetteMask, regionMask } = template;
    const r = size * 0.5;

    const canPaint = (idx) => {
      if (lockSilhouette && !silhouetteMask[idx]) return false;
      if (lockRegion !== null && regionMask[idx] !== lockRegion) return false;
      return true;
    };

    if (brush === "tabby") {
      const taper = Math.sin(clamp(progress, 0.08, 0.92) * Math.PI);
      const stripeR = Math.max(1.4, r * 0.22 * (0.45 + taper * 0.55));
      const nx = -Math.sin(angle);
      const ny = Math.cos(angle);
      const spacing = r * 0.62;
      for (const band of [-1, 0, 1]) {
        const bx = cx + nx * band * spacing;
        const by = cy + ny * band * spacing;
        const x0 = Math.max(0, Math.floor(bx - stripeR - 1));
        const x1 = Math.min(this.width - 1, Math.ceil(bx + stripeR + 1));
        const y0 = Math.max(0, Math.floor(by - stripeR - 1));
        const y1 = Math.min(this.height - 1, Math.ceil(by + stripeR + 1));
        for (let y = y0; y <= y1; y += 1) {
          for (let x = x0; x <= x1; x += 1) {
            const d = Math.hypot(x - bx, y - by);
            if (d > stripeR) continue;
            const idx = y * this.width + x;
            if (!canPaint(idx)) continue;
            const edge = 1 - d / stripeR;
            blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], opacity * Math.min(1, edge * 1.8));
          }
        }
      }
      return;
    }

    const pad = brush === "fur" ? r * 1.35 : r + 1;
    const x0 = Math.max(0, Math.floor(cx - pad));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + pad));
    const y0 = Math.max(0, Math.floor(cy - pad));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + pad));
    const cosA = Math.cos(-angle);
    const sinA = Math.sin(-angle);

    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const idx = y * this.width + x;
        if (!canPaint(idx)) continue;
        const dx = x - cx;
        const dy = y - cy;

        if (brush === "stamp") {
          const u = dx / r;
          const v = dy / r;
          if (Math.abs(u) > 1.05 || Math.abs(v) > 1.05) continue;
          if (insideStamp(stampId, u, v)) {
            blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], opacity);
          }
          continue;
        }

        const dist = Math.hypot(dx, dy);
        if (brush === "solid") {
          if (dist > r) continue;
          const edge = r - dist < 1.5 ? clamp((r - dist) / 1.5, 0, 1) : 1;
          blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], opacity * edge);
        } else if (brush === "airbrush") {
          if (dist > r) continue;
          const falloff = Math.pow(1 - dist / r, 2.1);
          blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], opacity * falloff * 0.45);
        } else if (brush === "fur") {
          const lx = dx * cosA - dy * sinA;
          const ly = dx * sinA + dy * cosA;
          const normD = Math.hypot(lx / (r * 1.24), ly / (r * 0.94));
          if (normD > 1) continue;
          const strand = hashSeed(Math.round(lx * 0.42), Math.round(ly * 1.95), Math.round(cx * 0.5 + cy * 0.5));
          const speckle = hashSeed(x, y, 17);
          const tuft = strand * 0.65 + speckle * 0.35;
          const threshold = normD < 0.48 ? 0.14 : 0.24 + (normD - 0.48) * 0.92;
          if (tuft < threshold) continue;
          const a = opacity * (1 - normD * 0.72) * clamp((tuft - threshold + 0.35) * 1.2, 0.24, 1);
          blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], a);
        } else if (brush === "eraser") {
          if (dist > r) continue;
          const edge = r - dist < 2 ? clamp((r - dist) / 2, 0, 1) : 1;
          const p = idx * 4;
          blendPixel(pixels, p, basePixels[p], basePixels[p + 1], basePixels[p + 2], opacity * edge);
        }
      }
    }
  }

  bucketFill(viewId, x, y, color, options = {}) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.width || iy < 0 || iy >= this.height) return false;

    const view = this.getView(viewId);
    const { pixels, template } = view;
    const { silhouetteMask, regionMask } = template;
    const startIdx = iy * this.width + ix;
    if (!silhouetteMask[startIdx]) return false;

    const rgba = parseColorToRgba(color, 1);
    const opacity = clamp(Number(options.opacity ?? 1), 0.1, 1);
    const mode = options.mode === "flood" ? "flood" : "region";
    const mirror = Boolean(options.mirror);
    const before = new Uint8ClampedArray(pixels);

    if (mode === "region") {
      const targetRegion = regionMask[startIdx];
      const targetRegions = new Set([targetRegion]);
      if (mirror && (targetRegion === REGION_IDS.earL || targetRegion === REGION_IDS.earR)) {
        targetRegions.add(REGION_IDS.earL);
        targetRegions.add(REGION_IDS.earR);
      }
      for (let i = 0; i < this.width * this.height; i += 1) {
        if (targetRegions.has(regionMask[i])) {
          blendPixel(pixels, i * 4, rgba[0], rgba[1], rgba[2], opacity);
        }
      }
    } else {
      const tol = clamp(Number(options.tolerance ?? 28), 0, 255);
      const floodFrom = (sx, sy) => {
        const sIdx = sy * this.width + sx;
        if (!silhouetteMask[sIdx]) return;
        const sp = sIdx * 4;
        const tr = pixels[sp];
        const tg = pixels[sp + 1];
        const tb = pixels[sp + 2];
        const visited = new Uint8Array(this.width * this.height);
        const queue = [sIdx];
        visited[sIdx] = 1;
        let head = 0;
        while (head < queue.length) {
          const cur = queue[head++];
          const p = cur * 4;
          if (Math.abs(pixels[p] - tr) + Math.abs(pixels[p + 1] - tg) + Math.abs(pixels[p + 2] - tb) > tol * 3) {
            continue;
          }
          blendPixel(pixels, p, rgba[0], rgba[1], rgba[2], opacity);
          const cx = cur % this.width;
          const cy = (cur - cx) / this.width;
          const neighbors = [
            cx > 0 ? cur - 1 : -1,
            cx < this.width - 1 ? cur + 1 : -1,
            cy > 0 ? cur - this.width : -1,
            cy < this.height - 1 ? cur + this.width : -1,
          ];
          for (const n of neighbors) {
            if (n >= 0 && !visited[n] && silhouetteMask[n]) {
              visited[n] = 1;
              queue.push(n);
            }
          }
        }
      };
      floodFrom(ix, iy);
      if (mirror) floodFrom(this.width - 1 - ix, iy);
    }

    this._refreshBleed(view.id);
    this._pushHistory({ kind: "view", viewId: view.id, before, after: new Uint8ClampedArray(pixels) });
    this.hasCustomEdits = true;
    return true;
  }

  pickColor(viewId, x, y) {
    const ix = clamp(Math.round(x), 0, this.width - 1);
    const iy = clamp(Math.round(y), 0, this.height - 1);
    const view = this.getView(viewId);
    const idx = iy * this.width + ix;
    const p = idx * 4;
    const r = view.pixels[p];
    const g = view.pixels[p + 1];
    const b = view.pixels[p + 2];
    const a = view.pixels[p + 3];
    return {
      r,
      g,
      b,
      a,
      hex: rgbaToHex(r, g, b),
      region: REGION_NAMES[view.template.regionMask[idx]] || "outside",
      inside: view.template.silhouetteMask[idx] === 1,
    };
  }

  canUndo() {
    return this.undoStack.length > 0;
  }

  canRedo() {
    return this.redoStack.length > 0;
  }

  getHistoryInfo() {
    return { undoCount: this.undoStack.length, redoCount: this.redoStack.length, max: MAX_HISTORY };
  }

  undo() {
    if (this.undoStack.length === 0) return false;
    const entry = this.undoStack.pop();
    if (entry.kind === "view") {
      const view = this.getView(entry.viewId);
      view.pixels.set(entry.before);
      this._refreshBleed(view.id);
    } else if (entry.kind === "all") {
      for (const id of VIEW_IDS) {
        this.views[id].pixels.set(entry.before[id]);
        this._refreshBleed(id);
      }
    }
    this.redoStack.push(entry);
    return true;
  }

  redo() {
    if (this.redoStack.length === 0) return false;
    const entry = this.redoStack.pop();
    if (entry.kind === "view") {
      const view = this.getView(entry.viewId);
      view.pixels.set(entry.after);
      this._refreshBleed(view.id);
    } else if (entry.kind === "all") {
      for (const id of VIEW_IDS) {
        this.views[id].pixels.set(entry.after[id]);
        this._refreshBleed(id);
      }
    }
    this.undoStack.push(entry);
    return true;
  }

  getViewCanvas(viewId, mode = "render") {
    if (typeof document === "undefined") return null;
    const view = this.getView(viewId);
    if (!view.editCanvas) {
      view.editCanvas = document.createElement("canvas");
      view.editCanvas.width = this.width;
      view.editCanvas.height = this.height;
      view.renderCanvas = document.createElement("canvas");
      view.renderCanvas.width = this.width;
      view.renderCanvas.height = this.height;
      view.dirty = true;
    }
    if (view.dirty) {
      const ectx = view.editCanvas.getContext("2d");
      const rctx = view.renderCanvas.getContext("2d");
      if (ectx && rctx) {
        const eImg = ectx.createImageData(this.width, this.height);
        eImg.data.set(view.pixels);
        ectx.putImageData(eImg, 0, 0);

        const rImg = rctx.createImageData(this.width, this.height);
        rImg.data.set(view.renderPixels);
        rctx.putImageData(rImg, 0, 0);
      }
      view.dirty = false;
    }
    return mode === "edit" ? view.editCanvas : view.renderCanvas;
  }

  exportSerialized(format = "auto") {
    const usePng = format === "png" || (format === "auto" && typeof document !== "undefined");
    const views = {};
    for (const id of VIEW_IDS) {
      if (usePng) {
        const c = this.getViewCanvas(id, "edit");
        views[id] = c ? c.toDataURL("image/png") : null;
      } else {
        views[id] = encodeRgbaRle(this.views[id].pixels);
      }
    }
    return {
      version: 1,
      size: this.width,
      format: usePng ? "png" : "rle",
      baseCoatId: this.baseCoatId,
      hasCustomEdits: this.hasCustomEdits,
      views,
    };
  }

  importSerialized(payload) {
    if (!payload || typeof payload !== "object" || !payload.views) return false;
    if (payload.baseCoatId && COATS[payload.baseCoatId]) {
      this.bakePresetToViews(payload.baseCoatId, { recordHistory: false, markEdited: false });
    }
    if (payload.format === "rle") {
      for (const id of VIEW_IDS) {
        if (typeof payload.views[id] === "string") {
          const decoded = decodeRgbaRle(payload.views[id], this.width * this.height * 4);
          this.views[id].pixels.set(decoded);
          this._refreshBleed(id);
        }
      }
      this.hasCustomEdits = Boolean(payload.hasCustomEdits);
      this.undoStack.length = 0;
      this.redoStack.length = 0;
      return true;
    }
    return false;
  }

  async importSerializedAsync(payload) {
    if (!payload || typeof payload !== "object" || !payload.views) return false;
    if (payload.format === "rle") return this.importSerialized(payload);
    if (typeof document === "undefined" || typeof Image === "undefined") return false;
    if (payload.baseCoatId && COATS[payload.baseCoatId]) {
      this.bakePresetToViews(payload.baseCoatId, { recordHistory: false, markEdited: false });
    }
    const loadOne = (url) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = url;
      });

    const tmp = document.createElement("canvas");
    tmp.width = this.width;
    tmp.height = this.height;
    const tctx = tmp.getContext("2d");
    for (const id of VIEW_IDS) {
      const url = payload.views[id];
      if (!url) continue;
      const img = await loadOne(url);
      tctx.clearRect(0, 0, this.width, this.height);
      tctx.drawImage(img, 0, 0, this.width, this.height);
      const data = tctx.getImageData(0, 0, this.width, this.height).data;
      this.views[id].pixels.set(data);
      this._refreshBleed(id);
    }
    this.hasCustomEdits = Boolean(payload.hasCustomEdits);
    this.undoStack.length = 0;
    this.redoStack.length = 0;
    return true;
  }
}

// 塗裝工作室輔助：在 2D 塗色本畫布上疊繪極輕柔暖褐插畫線稿（#7A7268）與柔和部位參考線
function drawTemplateOverlay(ctx, viewId, displaySize = PAINT_SIZE, { showRegions = true, strokeColor = "rgba(122, 114, 104, 0.56)" } = {}) {
  if (!ctx) return;
  const tpl = getViewTemplate(viewId);
  const cacheSize = Math.max(PAINT_SIZE, Math.round(displaySize));
  const cacheKey = `${cacheSize}|${showRegions ? "1" : "0"}|${strokeColor}`;
  if (typeof document !== "undefined") {
    if (!tpl._overlayCache) tpl._overlayCache = new Map();
    let cached = tpl._overlayCache.get(cacheKey);
    if (!cached) {
      cached = document.createElement("canvas");
      cached.width = cacheSize;
      cached.height = cacheSize;
      const octx = cached.getContext("2d");
      if (octx) {
        const silC = document.createElement("canvas");
        silC.width = PAINT_SIZE;
        silC.height = PAINT_SIZE;
        const sctx = silC.getContext("2d");
        const img = sctx.createImageData(PAINT_SIZE, PAINT_SIZE);
        for (let i = 0; i < PAINT_SIZE * PAINT_SIZE; i += 1) {
          img.data[i * 4 + 3] = tpl.silhouetteMask[i] ? 255 : 0;
        }
        sctx.putImageData(img, 0, 0);

        const k = cacheSize / PAINT_SIZE;
        const outerC = document.createElement("canvas");
        outerC.width = cacheSize;
        outerC.height = cacheSize;
        const outCtx = outerC.getContext("2d");
        outCtx.imageSmoothingEnabled = true;
        outCtx.imageSmoothingQuality = "high";
        const r = Math.max(1.0, 1.05 * k);
        for (let a = 0; a < 16; a += 1) {
          const ang = (Math.PI * 2 * a) / 16;
          outCtx.drawImage(silC, Math.cos(ang) * r, Math.sin(ang) * r, cacheSize, cacheSize);
        }
        outCtx.globalCompositeOperation = "destination-out";
        outCtx.drawImage(silC, 0, 0, cacheSize, cacheSize);
        outCtx.globalCompositeOperation = "source-in";
        outCtx.fillStyle = strokeColor;
        outCtx.fillRect(0, 0, cacheSize, cacheSize);
        octx.drawImage(outerC, 0, 0);

        if (showRegions) {
          octx.save();
          octx.scale(k, k);
          octx.fillStyle = "rgba(122, 114, 104, 0.2)";
          for (let y = 0; y < PAINT_SIZE; y += 1) {
            for (let x = 0; x < PAINT_SIZE; x += 1) {
              if (tpl.outlineMask[y * PAINT_SIZE + x] === 1 && (x + y) % 5 === 0) {
                octx.fillRect(x, y, 0.85, 0.85);
              }
            }
          }
          octx.restore();
        }
      }
      tpl._overlayCache.set(cacheKey, cached);
    }
    ctx.drawImage(cached, 0, 0, displaySize, displaySize);
    return;
  }

  const scale = displaySize / PAINT_SIZE;
  ctx.save();
  ctx.scale(scale, scale);
  for (let y = 0; y < PAINT_SIZE; y += 1) {
    for (let x = 0; x < PAINT_SIZE; x += 1) {
      const kind = tpl.outlineMask[y * PAINT_SIZE + x];
      if (kind === 2) {
        ctx.fillStyle = strokeColor;
        ctx.fillRect(x, y, 1.4, 1.4);
      } else if (kind === 1 && showRegions && (x + y) % 4 === 0) {
        ctx.fillStyle = "rgba(122, 114, 104, 0.22)";
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  ctx.restore();
}

__exp["PAINT_SIZE"] = PAINT_SIZE;
__exp["MAX_HISTORY"] = MAX_HISTORY;
__exp["SEAM_BLEED_RADIUS"] = SEAM_BLEED_RADIUS;
__exp["VIEW_IDS"] = VIEW_IDS;
__exp["BRUSH_IDS"] = BRUSH_IDS;
__exp["STAMP_IDS"] = STAMP_IDS;
__exp["REGION_IDS"] = REGION_IDS;
__exp["REGION_NAMES"] = REGION_NAMES;
__exp["hslToRgb"] = hslToRgb;
__exp["parseColorToRgba"] = parseColorToRgba;
__exp["rgbaToHex"] = rgbaToHex;
__exp["getViewTemplate"] = getViewTemplate;
__exp["computeViewBlendWeights"] = computeViewBlendWeights;
__exp["applySeamBleed"] = applySeamBleed;
__exp["PaintDocument"] = PaintDocument;
__exp["drawTemplateOverlay"] = drawTemplateOverlay;

},
"src/core/renderer.js": function (__exp, __req) {
// 管什麼：18 骨純白刀模貼紙 Canvas 2D 著色器，整合 8 款柔和斑紋、5 種外輪廓毛長／質感、6 款球面平衡眼型、四視圖精準貼圖與紙箱／蝴蝶／毛線球。
// 誰呼叫：companionRuntime.js、塗裝工作室 360° 預覽與展示頁。
// 關鍵數值：離屏畫布預設 320×320；白貼紙邊寬 3.4–4.1*s；球面眼位夾角 22° 確保 0°/30°/45°/90° 雙眼完全平衡不凸出臉頰。

const { CLIP_MAP } = __req("src/core/clips.js");
const { COATS, drawCoatMarkings, resolveCoat } = __req("src/core/coats.js");
const { applyMaterialOverlay, drawFurSilhouetteAttachments, getTailFurScale } = __req("src/core/materials.js");
const { computeViewBlendWeights } = __req("src/core/paintSystem.js");
const { projectPose } = __req("src/core/rig.js");



const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

let silCanvas = null;
let silCtx = null;
let maskCanvas = null;
let maskCtx = null;
let stickerCanvas = null;
let stickerCtx = null;
let blendCanvas = null;
let blendCtx = null;
let bodyCanvas = null;
let bodyCtx = null;
let headCanvas = null;
let headCtx = null;
let tailCanvas = null;
let tailCtx = null;

function ensureOffscreen(size = 320, pixelRatio = 1) {
  if (typeof document === "undefined") return null;
  const pr = pixelRatio >= 1.5 ? 2 : 1;
  const phys = size * pr;
  if (!silCanvas || silCanvas.width !== phys) {
    const mk = () => {
      const c = document.createElement("canvas");
      c.width = phys;
      c.height = phys;
      const c2d = c.getContext("2d");
      if (c2d && pr !== 1) c2d.setTransform(pr, 0, 0, pr, 0, 0);
      return [c, c2d];
    };
    [silCanvas, silCtx] = mk();
    [maskCanvas, maskCtx] = mk();
    [stickerCanvas, stickerCtx] = mk();
    [blendCanvas, blendCtx] = mk();
    [bodyCanvas, bodyCtx] = mk();
    [headCanvas, headCtx] = mk();
    [tailCanvas, tailCtx] = mk();
  }
  return {
    silCanvas,
    silCtx,
    maskCanvas,
    maskCtx,
    stickerCanvas,
    stickerCtx,
    blendCanvas,
    blendCtx,
    bodyCanvas,
    bodyCtx,
    headCanvas,
    headCtx,
    tailCanvas,
    tailCtx,
    size,
  };
}

function capsule(ctx, a, b, rA, rB, color) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  ctx.fillStyle = color;
  if (d < 0.5) {
    ctx.beginPath();
    ctx.arc(a.x, a.y, Math.max(rA, rB), 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const ang = Math.atan2(dy, dx);
  const nx = -Math.sin(ang);
  const ny = Math.cos(ang);
  ctx.beginPath();
  ctx.moveTo(a.x + nx * rA, a.y + ny * rA);
  ctx.lineTo(b.x + nx * rB, b.y + ny * rB);
  ctx.arc(b.x, b.y, rB, ang + Math.PI * 0.5, ang - Math.PI * 0.5, true);
  ctx.lineTo(a.x - nx * rA, a.y - ny * rA);
  ctx.arc(a.x, a.y, rA, ang - Math.PI * 0.5, ang + Math.PI * 0.5, true);
  ctx.closePath();
  ctx.fill();
}

function drawPlushCatEar(ctx, head, earTip, scale, color, earStyle = "classic", innerColor = null) {
  const dx = earTip.x - head.x;
  const dy = earTip.y - head.y;
  const rawLen = Math.hypot(dx, dy) || 1;
  const lenScale = earStyle === "plump" ? 0.84 : earStyle === "tall" ? 1.18 : 1;
  const len = rawLen * lenScale;
  const ux = dx / rawLen;
  const uy = dy / rawLen;
  const px = -uy;
  const py = ux;
  const tipX = head.x + ux * len;
  const tipY = head.y + uy * len;
  const baseDist = 5.5 * scale;
  const halfW = (earStyle === "plump" ? 11.8 : earStyle === "tall" ? 9.6 : 10.8) * scale;
  const tipR = (earStyle === "plump" ? 4.4 : earStyle === "tall" ? 1.8 : 2.5) * scale;
  const bx = head.x + ux * baseDist;
  const by = head.y + uy * baseDist;

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(bx + px * halfW, by + py * halfW);
  ctx.quadraticCurveTo(
    bx + ux * len * 0.58 + px * (earStyle === "plump" ? 7.6 : 6.0) * scale,
    by + uy * len * 0.58 + py * (earStyle === "plump" ? 7.6 : 6.0) * scale,
    tipX + px * tipR,
    tipY + py * tipR,
  );
  ctx.quadraticCurveTo(tipX + ux * 1.9 * scale, tipY + uy * 1.9 * scale, tipX - px * tipR, tipY - py * tipR);
  ctx.quadraticCurveTo(
    bx + ux * len * 0.58 - px * (earStyle === "plump" ? 7.6 : 6.0) * scale,
    by + uy * len * 0.58 - py * (earStyle === "plump" ? 7.6 : 6.0) * scale,
    bx - px * halfW,
    by - py * halfW,
  );
  ctx.closePath();
  ctx.fill();

  if (innerColor) {
    const iStart = baseDist + len * 0.2;
    const iTip = baseDist + len * 0.68;
    const iW = halfW * 0.44;
    ctx.fillStyle = innerColor;
    ctx.beginPath();
    ctx.moveTo(head.x + ux * iStart + px * iW, head.y + uy * iStart + py * iW);
    ctx.quadraticCurveTo(head.x + ux * iTip, head.y + uy * iTip, head.x + ux * iStart - px * iW, head.y + uy * iStart - py * iW);
    ctx.closePath();
    ctx.fill();
  }
}

function drawTailRibbon(ctx, pts, scale, puff, color, tailFurScale = 1) {
  if (tailFurScale <= 1.02) {
    const baseR = (5.0 + puff * 3.8) * scale * tailFurScale;
    const tipR = (2.5 + puff * 2.6) * scale * tailFurScale;
    for (let i = 0; i < pts.length - 1; i += 1) {
      const t0 = i / (pts.length - 1);
      const t1 = (i + 1) / (pts.length - 1);
      capsule(ctx, pts[i], pts[i + 1], baseR * (1 - t0) + tipR * t0, baseR * (1 - t1) + tipR * t1, color);
    }
    return;
  }
  // 毛茸茸／蓬鬆長毛羽尾核心骨架：尾根收斂、中段自然澎潤、尾尖柔順聚攏
  const radiusAt = (t) => {
    const baseCore = (5.0 * (1 - t) + 2.6 * t) + puff * (3.8 * (1 - t) + 2.6 * t);
    const swell = (tailFurScale - 1) * (3.4 + 5.8 * Math.sin(Math.pow(t, 0.78) * Math.PI));
    return (baseCore + swell) * scale;
  };
  const subSteps = 2;
  const totalSegs = (pts.length - 1) * subSteps;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    for (let j = 0; j < subSteps; j += 1) {
      const f0 = j / subSteps;
      const f1 = (j + 1) / subSteps;
      const t0 = (i * subSteps + j) / totalSegs;
      const t1 = (i * subSteps + j + 1) / totalSegs;
      const p0 = { x: a.x + (b.x - a.x) * f0, y: a.y + (b.y - a.y) * f0 };
      const p1 = { x: a.x + (b.x - a.x) * f1, y: a.y + (b.y - a.y) * f1 };
      capsule(ctx, p0, p1, radiusAt(t0), radiusAt(t1), color);
    }
  }
}

function getAccessoryInk(coat) {
  return coat?.innerStroke || "#323D54";
}

function isDarkCoatFur(coat) {
  const hex = coat?.fur;
  if (typeof hex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(hex)) return false;
  const n = Number.parseInt(hex.slice(1), 16);
  const lum = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  return lum < 0.24;
}

function computeHaloAnchor(proj, headFrame, { earStyle = "classic", materialId = "short_fur", time = 0 } = {}) {
  const s = proj.scale;
  const earLenScale = earStyle === "plump" ? 0.84 : earStyle === "tall" ? 1.18 : 1.0;
  const furTipExtra = materialId === "long_fur" ? 5.6 * s : materialId === "fluffy" ? 2.4 * s : 0;
  const earTopDist = headFrame.earDist * earLenScale + (materialId === "long_fur" ? 4.2 * s : 0);
  const haloOffset = headFrame.earDist * earLenScale + 9.2 * s + furTipExtra + Math.sin(time * 3.1) * 1.15 * s;
  return {
    x: proj.head.x + headFrame.upX * haloOffset,
    y: proj.head.y + headFrame.upY * haloOffset,
    offset: haloOffset,
    earTopDist,
    clearance: haloOffset - earTopDist,
  };
}

function drawFourPointStar(ctx, x, y, r, color, strokeColor = null, strokeWidth = 0) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
  if (strokeColor && strokeWidth > 0) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.fill();
}

function drawHaloArc(ctx, hx, hy, rollAngle, s, time, coat, isFront) {
  const ink = getAccessoryInk(coat);
  const rx = 14.4 * s;
  const ry = 3.55 * s;
  const startA = isFront ? 0.06 * Math.PI : 1.04 * Math.PI;
  const endA = isFront ? 0.94 * Math.PI : 1.96 * Math.PI;

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(rollAngle - 0.1 + Math.sin(time * 2.1) * 0.042);
  ctx.lineCap = "round";

  // 1) 與貓咪一致的手繪深色細外框，讓純白貓／淺紙底上土星環依然立體清透不發虛
  ctx.save();
  ctx.globalAlpha = isFront ? 0.82 : 0.44;
  ctx.strokeStyle = ink;
  ctx.lineWidth = (isFront ? 3.5 : 2.7) * s;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, startA, endA);
  ctx.stroke();
  ctx.restore();

  // 2) 主色星環帶
  ctx.strokeStyle = isFront ? coat.halo : coat.haloBack;
  ctx.lineWidth = (isFront ? 1.95 : 1.45) * s;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, startA, endA);
  ctx.stroke();

  // 3) 前弧頂部絲滑柔白高光
  if (isFront) {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.68)";
    ctx.lineWidth = 0.72 * s;
    ctx.beginPath();
    ctx.ellipse(0, -0.35 * s, rx * 0.92, ry * 0.85, 0, 0.24 * Math.PI, 0.76 * Math.PI);
    ctx.stroke();
  }

  // 4) 環繞四芒星（帶細緻外框，白底黑底皆清晰閃亮）
  const satAngle = time * 2.2;
  const sinA = Math.sin(satAngle);
  if ((isFront && sinA >= 0) || (!isFront && sinA < 0)) {
    const sx = Math.cos(satAngle) * rx;
    const sy = sinA * ry;
    const starFill = coat.haloStar === "#FFFFFF" || coat.haloStar === "#FFF7CC" ? "#FFF275" : coat.haloStar;
    drawFourPointStar(ctx, sx, sy, 4.1 * s, starFill, ink, 1.05 * s);
  }
  ctx.restore();
}

function computeHeadFrame(proj) {
  const earMidX = (proj.earL.x + proj.earR.x) * 0.5;
  const earMidY = (proj.earL.y + proj.earR.y) * 0.5;
  const dx = earMidX - proj.head.x;
  const dy = earMidY - proj.head.y;
  const len = Math.hypot(dx, dy) || 1;
  const upX = dx / len;
  const upY = dy / len;
  const rollAngle = Math.atan2(upX, -upY);
  return { upX, upY, earDist: len, rollAngle };
}

// 球面透視雙眼平衡幾何計算（純函式，同時供渲染器與單元測試驗證 0°/30°/45°/90° 雙眼對稱與臉頰邊界防溢出）
const EYE_SURFACE_ALPHA = (22 * Math.PI) / 180;
const COS_EYE_ALPHA = Math.cos(EYE_SURFACE_ALPHA);
const SIN_EYE_ALPHA = Math.sin(EYE_SURFACE_ALPHA);

function computeBalancedEyeGeometry(proj, headFrame, useSideCarvedMouth = false) {
  const s = proj.scale;
  const head3 = proj.pose.head;
  const yaw = proj.yaw;
  const eyeXOff = useSideCarvedMouth ? 10.2 : 11.4;
  const eyeLift = useSideCarvedMouth ? -3.4 : 0.4;
  const eyeZSpan = 6.2;

  const em = proj.pose.eyeMode;
  const isSurprised = em === "wide" || em === "fierce";
  const baseRx = (isSurprised ? 4.35 : 3.8) * s;
  const baseRy = (isSurprised ? 5.15 : 4.6) * s;

  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);

  const cosR = Math.cos(-headFrame.rollAngle);
  const sinR = Math.sin(-headFrame.rollAngle);
  const toHeadLocal = (pt) => {
    const dx = pt.x - proj.head.x;
    const dy = pt.y - proj.head.y;
    return { lx: dx * cosR - dy * sinR, ly: dx * sinR + dy * cosR };
  };
  const fromHeadLocal = (lx, ly) => {
    const c = Math.cos(headFrame.rollAngle);
    const sn = Math.sin(headFrame.rollAngle);
    return {
      x: proj.head.x + lx * c - ly * sn,
      y: proj.head.y + lx * sn + ly * c,
    };
  };

  const makeEye = (side) => {
    // side = -1 (貓左眼 z < 0), side = +1 (貓右眼 z > 0)
    const pt3 = { x: head3.x + eyeXOff, y: head3.y + eyeLift, z: side * eyeZSpan };
    const raw = proj.projectPoint(pt3);
    // 球面法線與相機深度軸點積（保證 90° 完全相等、45° 溫和自然縮窄、0° 近側眼飽滿遠側眼隱藏）
    const nDotV = COS_EYE_ALPHA * sinY + side * SIN_EYE_ALPHA * cosY;
    const visible = nDotV > 0.05 && raw.depth >= proj.head.depth - 1.4;
    const facingNorm = clamp((nDotV - 0.05) / 0.88, 0, 1);
    const wScale = 0.78 + 0.22 * Math.sqrt(facingNorm);
    const rx = baseRx * wScale;
    const ry = baseRy;
    const loc = toHeadLocal(raw);
    return {
      side,
      outerDir: -side, // 永遠指向該眼的眼尾／太陽穴側（90°、45°、0°、180° 幾何皆一致）
      raw,
      lx: loc.lx,
      ly: loc.ly,
      depth: raw.depth,
      nDotV,
      wScale,
      rx,
      ry,
      visible,
    };
  };

  const left = makeEye(-1);
  const right = makeEye(1);

  // 雙眼同時可見時，略微緩和俯角產生的左右眼高度斜差，避免 3/4 側面五官顯得歪斜
  if (left.visible && right.visible) {
    const avgLy = (left.ly + right.ly) * 0.5;
    left.ly = avgLy + (left.ly - avgLy) * 0.42;
    right.ly = avgLy + (right.ly - avgLy) * 0.42;
  }

  // 硬性臉頰內縮約束：確保任何角度的眼眶外緣永遠距頭輪廓內側保留 >= 2.5*s 絨毛餘裕，絕不凸出臉頰
  const clampEyeInsideCheek = (eye) => {
    const yNorm = clamp(eye.ly / (15.6 * s), -0.82, 0.82);
    const maxHeadX = 18.8 * s * Math.sqrt(Math.max(0.28, 1 - yNorm * yNorm));
    const safeLimit = Math.max(0, maxHeadX - eye.rx - 2.5 * s);
    let delta = 0;
    if (Math.abs(eye.lx) > safeLimit) {
      const clampedX = Math.sign(eye.lx) * safeLimit;
      delta = clampedX - eye.lx;
      eye.lx = clampedX;
    }
    return { delta, maxHeadX };
  };

  const cL = clampEyeInsideCheek(left);
  const cR = clampEyeInsideCheek(right);
  // 若遠側眼略向內收，將近側眼同方向微調 0.25 倍，維持自然眼距比例
  if (left.visible && right.visible) {
    if (cL.delta !== 0 && cR.delta === 0) right.lx += cL.delta * 0.25;
    else if (cR.delta !== 0 && cL.delta === 0) left.lx += cR.delta * 0.25;
  }

  const posL = fromHeadLocal(left.lx, left.ly);
  const posR = fromHeadLocal(right.lx, right.ly);
  left.x = posL.x;
  left.y = posL.y;
  right.x = posR.x;
  right.y = posR.y;
  left.headEdgeMargin = cL.maxHeadX - (Math.abs(left.lx) + left.rx);
  right.headEdgeMargin = cR.maxHeadX - (Math.abs(right.lx) + right.rx);

  let faceRoll = headFrame.rollAngle;
  if (left.visible && right.visible && Math.hypot(left.x - right.x, left.y - right.y) > 4 * s) {
    const rawRoll = Math.atan2(left.y - right.y, left.x - right.x);
    let diff = rawRoll - headFrame.rollAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    faceRoll = headFrame.rollAngle + clamp(diff, -0.09, 0.09);
  }

  return { left, right, faceRoll, baseRx, baseRy };
}

function carveSideMouth(sctx, headPt, rollAngle, facingDir, openAmt, s) {
  const op = Math.max(0.15, Math.min(1, openAmt));
  sctx.save();
  sctx.translate(headPt.x, headPt.y);
  sctx.rotate(rollAngle);
  sctx.scale(facingDir, 1);
  sctx.globalCompositeOperation = "destination-out";

  const ux = 19.6 * s;
  const uy = (6.8 - op * 0.4) * s;
  const cornerInX = 12.2 * s;
  const cornerMidY = (8.6 + op * 0.6) * s;
  const lx = 18.4 * s;
  const ly = (9.6 + op * 3.5) * s;

  sctx.fillStyle = "#000";
  sctx.beginPath();
  sctx.moveTo(ux + 4 * s, uy - 0.3 * s);
  sctx.lineTo(ux, uy);
  sctx.quadraticCurveTo(15.6 * s, 7.0 * s, 13.4 * s, 7.5 * s);
  sctx.quadraticCurveTo(cornerInX, cornerMidY, 13.4 * s, (9.8 + op * 1.4) * s);
  sctx.quadraticCurveTo(15.6 * s, (10.2 + op * 2.4) * s, lx, ly);
  sctx.lineTo(lx + 4 * s, ly + 2.0 * s);
  sctx.closePath();
  sctx.fill();
  sctx.restore();
}

function drawCatW(ctx, width, height, strokeColor, lineW) {
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineW;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-width, -height * 0.25);
  ctx.quadraticCurveTo(-width * 0.5, height, 0, -height * 0.2);
  ctx.quadraticCurveTo(width * 0.5, height, width, -height * 0.25);
  ctx.stroke();
}

function drawGroundShadow(ctx, proj, ox, oy) {
  const s = proj.scale;
  const groundY = oy + proj.lift * s;
  const xs = [proj.pelvis.x, proj.chest.x, proj.pawFL.x, proj.pawFR.x, proj.pawBL.x, proj.pawBR.x];
  const spanX = Math.max(...xs) - Math.min(...xs);
  const footCenterX = (Math.min(...xs) + Math.max(...xs)) * 0.5;
  const liftNorm = Math.min(1, Math.max(0, proj.lift / 68));
  const airFactor = Math.max(0.32, 1 - liftNorm * 0.62);
  const contactFactor = Math.max(0, 1 - proj.lift / 22);
  const baseRx = Math.max(25 * s, spanX * 0.58 + 14 * s);
  const rx = baseRx * (0.94 + liftNorm * 0.22);
  const ry = (7.6 + (proj.pose.sitPlump || 0) * 1.5) * s * (0.95 + liftNorm * 0.14);
  const sx = footCenterX + 2.4 * s;
  const sy = groundY + 1.4 * s;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(1, ry / rx);
  const penumbra = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx * 1.18);
  penumbra.addColorStop(0, `rgba(12, 24, 56, ${(0.22 * airFactor).toFixed(3)})`);
  penumbra.addColorStop(0.55, `rgba(15, 27, 56, ${(0.1 * airFactor).toFixed(3)})`);
  penumbra.addColorStop(1, "rgba(15, 27, 56, 0)");
  ctx.fillStyle = penumbra;
  ctx.beginPath();
  ctx.arc(0, 0, rx * 1.18, 0, Math.PI * 2);
  ctx.fill();

  if (contactFactor > 0.04) {
    const umbra = ctx.createRadialGradient(-1.5 * s, 0, 0, -1.5 * s, 0, rx * 0.66);
    umbra.addColorStop(0, `rgba(10, 20, 48, ${(0.26 * contactFactor).toFixed(3)})`);
    umbra.addColorStop(1, "rgba(10, 20, 48, 0)");
    ctx.fillStyle = umbra;
    ctx.beginPath();
    ctx.arc(-1.5 * s, 0, rx * 0.66, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// 計算領結 3D 頸前掛點與透視參數（嚴守下巴下方安全間距，絕不碰嘴鼻）
function computeBowGeometry(proj, headFrame) {
  const s = proj.scale;
  const yaw = proj.yaw;
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const pose = proj.pose;

  // 正面／45°／正側面可見前胸蝴蝶結；背面顯示優雅貼頸後緞帶
  const isBack = sinY < -0.18;
  const frontPt = proj.projectPoint({ x: pose.chest.x + 8.8, y: pose.chest.y + 3.0, z: 0 });
  const backPt = proj.projectPoint({ x: pose.chest.x - 6.8, y: pose.chest.y - 1.2, z: 0 });

  // 下巴正下方硬性安全線：正面與側面穩掛於前胸頸窩處，與鼻嘴下巴皆留自然餘裕
  const frontBlend = clamp((sinY + 0.05) / 0.85, 0, 1);
  const chinSafeY = proj.head.y + (17.2 + frontBlend * 0.6) * s;
  const pawFloorLimit = Math.max(proj.pawFL.y, proj.pawFR.y) - 6.0 * s;
  const safeFrontY = clamp(Math.max(frontPt.y, chinSafeY), proj.head.y + 16.0 * s, Math.max(proj.head.y + 16.6 * s, pawFloorLimit));

  const frontScale = clamp(0.42 + Math.max(0, sinY) * 0.58, 0.42, 1);
  const sideRatio = Math.abs(cosY);
  const facingDir = cosY >= 0 ? 1 : -1;
  // 面對右（cosY>0）時，螢幕左側為近側胸內、右側為遠側胸外，透視自然縮放
  const nearW = 8.4 * s * (0.72 + 0.28 * frontScale);
  const farW = 8.4 * s * clamp(0.28 + Math.max(0, sinY) * 0.72, 0.28, 1);
  const leftWingW = facingDir > 0 ? nearW : farW;
  const rightWingW = facingDir > 0 ? farW : nearW;
  const wingH = 4.65 * s;

  return {
    isBack,
    x: isBack ? backPt.x : frontPt.x,
    y: isBack ? Math.max(backPt.y, proj.head.y + 13.8 * s) : safeFrontY,
    topEdgeY: (isBack ? Math.max(backPt.y, proj.head.y + 13.8 * s) : safeFrontY) - wingH,
    roll: headFrame.rollAngle * 0.55 - cosY * 0.1 * (1 - frontBlend * 0.6),
    leftWingW,
    rightWingW,
    wingH,
    knotRx: (2.75 - sideRatio * 0.35) * s,
    knotRy: 3.15 * s,
    frontScale,
    sideRatio,
    facingDir,
  };
}

function tracePlushBowWing(ctx, dir, w, h) {
  // 圓潤飽滿手繪布料蝴蝶結翼（絕非銳角三角形！）
  const xTip = dir * w;
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.24);
  ctx.bezierCurveTo(
    dir * w * 0.36,
    -h * 0.96,
    dir * w * 0.96,
    -h * 1.12,
    xTip,
    -h * 0.34,
  );
  ctx.bezierCurveTo(
    dir * w * 1.08,
    0,
    dir * w * 1.08,
    h * 0.08,
    xTip,
    h * 0.36,
  );
  ctx.bezierCurveTo(
    dir * w * 0.96,
    h * 1.12,
    dir * w * 0.36,
    h * 0.96,
    0,
    h * 0.24,
  );
  ctx.closePath();
}

function drawBowTie(ctx, proj, headFrame, coat, { stickerMaskOnly = false, stickerPad = 0 } = {}) {
  const s = proj.scale;
  const g = computeBowGeometry(proj, headFrame);
  const ink = getAccessoryInk(coat);
  const lineW = 1.42 * s;

  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(g.roll);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (g.isBack) {
    // 背面：優雅貼合後頸的細柔緞帶，乾淨收妥不穿幫
    const bandW = 11.4 * s;
    const bandH = 2.15 * s;
    const traceBand = () => {
      ctx.beginPath();
      ctx.moveTo(-bandW, -bandH * 0.6);
      ctx.quadraticCurveTo(0, bandH * 1.45, bandW, -bandH * 0.6);
      ctx.quadraticCurveTo(bandW + 0.6 * s, bandH * 0.85, bandW * 0.94, bandH * 1.15);
      ctx.quadraticCurveTo(0, bandH * 2.65, -bandW * 0.94, bandH * 1.15);
      ctx.quadraticCurveTo(-bandW - 0.6 * s, bandH * 0.85, -bandW, -bandH * 0.6);
      ctx.closePath();
    };
    if (stickerMaskOnly) {
      traceBand();
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = stickerPad * 2;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }
    traceBand();
    const bgGrad = ctx.createLinearGradient(0, -bandH, 0, bandH * 2.5);
    bgGrad.addColorStop(0, "#EE5A6C");
    bgGrad.addColorStop(1, "#C53045");
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineW * 0.92;
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (stickerMaskOnly) {
    // Pass 2 貼紙底層純白融合：只對超出貓體的邊緣補上一致白邊，前景絕不切白痕進毛皮！
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = stickerPad * 2 + lineW;
    tracePlushBowWing(ctx, -1, g.leftWingW, g.wingH);
    ctx.fill();
    ctx.stroke();
    tracePlushBowWing(ctx, 1, g.rightWingW, g.wingH);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-g.knotRx, -g.knotRy, g.knotRx * 2, g.knotRy * 2, g.knotRx * 0.85);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 1) 貼合毛皮的柔和接觸陰影（立體貼身感）
  ctx.save();
  ctx.fillStyle = "rgba(24, 28, 46, 0.16)";
  ctx.beginPath();
  ctx.ellipse(0, g.wingH * 0.56, (g.leftWingW + g.rightWingW) * 0.44, g.wingH * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2) 繪製遠側翼先、近側翼後（3/4 與側面立體前後遮擋精準）
  const wings = g.facingDir > 0
    ? [{ dir: 1, w: g.rightWingW, shade: 0.92 }, { dir: -1, w: g.leftWingW, shade: 1.0 }]
    : [{ dir: -1, w: g.leftWingW, shade: 0.92 }, { dir: 1, w: g.rightWingW, shade: 1.0 }];

  for (const wing of wings) {
    tracePlushBowWing(ctx, wing.dir, wing.w, g.wingH);
    const wGrad = ctx.createLinearGradient(0, -g.wingH, 0, g.wingH);
    wGrad.addColorStop(0, wing.shade < 1 ? "#E95365" : "#F66779");
    wGrad.addColorStop(0.56, wing.shade < 1 ? "#D3384D" : "#E24258");
    wGrad.addColorStop(1, "#B82A3F");
    ctx.fillStyle = wGrad;
    ctx.fill();

    // 柔暖緞面頂高光
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "rgba(255, 236, 238, 0.34)";
    ctx.beginPath();
    ctx.ellipse(wing.dir * wing.w * 0.5, -g.wingH * 0.42, wing.w * 0.38, g.wingH * 0.28, wing.dir * -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 布料收褶皺摺線（立體布質感）
    ctx.strokeStyle = "rgba(102, 22, 36, 0.52)";
    ctx.lineWidth = 0.92 * s;
    ctx.beginPath();
    ctx.moveTo(wing.dir * 1.4 * s, -0.55 * s);
    ctx.quadraticCurveTo(wing.dir * wing.w * 0.42, -1.35 * s, wing.dir * wing.w * 0.64, -0.8 * s);
    ctx.moveTo(wing.dir * 1.4 * s, 0.55 * s);
    ctx.quadraticCurveTo(wing.dir * wing.w * 0.42, 1.35 * s, wing.dir * wing.w * 0.64, 0.85 * s);
    ctx.stroke();

    // 與貓咪本體一致的手繪深色外框
    tracePlushBowWing(ctx, wing.dir, wing.w, g.wingH);
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineW;
    ctx.stroke();
  }

  // 3) 圓潤布料結心（搭配小暖金高光點與一致深色描邊）
  const kGrad = ctx.createRadialGradient(-0.7 * s, -1.1 * s, 0.4 * s, 0, 0, g.knotRy * 1.35);
  kGrad.addColorStop(0, "#FFE48A");
  kGrad.addColorStop(0.55, "#F9C449");
  kGrad.addColorStop(1, "#D89624");
  ctx.fillStyle = kGrad;
  ctx.beginPath();
  ctx.roundRect(-g.knotRx, -g.knotRy, g.knotRx * 2, g.knotRy * 2, g.knotRx * 0.82);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = lineW;
  ctx.stroke();

  // 小亮點
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.beginPath();
  ctx.arc(-g.knotRx * 0.28, -g.knotRy * 0.34, 0.78 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// 計算真 3D 環繞頸部圍巾幾何：依 3D 頸環座標投影切分為「後頸繞層（主體前繪製）」與「前頸貼合環繞層（主體後繪製）」＋側前頸結點自然下垂巾尾
function computeScarfGeometry(proj, headFrame, time) {
  const s = proj.scale;
  const pose = proj.pose;
  const yaw = proj.yaw;
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const absCos = Math.abs(cosY);
  const roundness = proj.bodyRoundness || 1;

  // 3D 頸環中心與傾斜軌道：前喉微低貼胸（嚴守下巴下方淨空 >=3*s）、後頸緊貼後腦勺輪廓至背頸外緣，360° 旋轉皆完全環繞絕不橫凸也不提前截斷
  const cx3 = pose.chest.x * 0.9 + pose.head.x * 0.1;
  const rx3 = 11.4 * roundness;
  const rz3 = 11.5 * roundness;
  const yFront = pose.head.y + 17.1;
  const yBack = pose.head.y + 14.0;
  const yMid = (yFront + yBack) * 0.5;
  const yTilt = (yFront - yBack) * 0.5;

  const centerPt = proj.projectPoint({ x: cx3, y: yMid, z: 0 });
  const centerDepth = centerPt.depth;

  // 取 32 個 3D 環點，依深度精準分出後頸繞層與前頸貼合層（交界微重疊確保 0 縫隙）
  const sampleRingPt = (theta) => {
    const c = Math.cos(theta);
    const sn = Math.sin(theta);
    const pt = proj.projectPoint({
      x: cx3 + c * rx3,
      y: yMid + c * yTilt,
      z: sn * rz3,
    });
    return { theta, x: pt.x, y: pt.y, depth: pt.depth, relDepth: pt.depth - centerDepth };
  };

  // 以相對深度找出環上最靠近鏡頭的角度 thetaFront，將環連續切為前弧 [-π/2, +π/2] 與後弧 [+π/2, +3π/2]
  const thetaFront = Math.atan2(rz3 * cosY, rx3 * sinY);
  const steps = 18;
  const overlap = 0.08;
  const buildArc = (startA, endA) => {
    const pts = [];
    for (let i = 0; i <= steps; i += 1) {
      const u = i / steps;
      const th = startA + (endA - startA) * u;
      pts.push(sampleRingPt(th));
    }
    return pts;
  };

  const frontArc = buildArc(thetaFront - Math.PI * 0.5 - overlap, thetaFront + Math.PI * 0.5 + overlap);
  const backArc = buildArc(thetaFront + Math.PI * 0.5 - overlap, thetaFront + Math.PI * 1.5 + overlap);

  const upX = headFrame.upX;
  const upY = headFrame.upY;
  const halfH = 3.05 * s;

  // 計算前弧上緣最高點（供防遮鼻嘴單元測試檢核，正面／45°／正側面皆留足呼吸淨空）
  const frontTopEdgeY = frontArc.reduce((best, pt) => Math.min(best, pt.y - halfH), Infinity);
  // 計算前弧 X 範圍（供 0° 正側面檢核絕無橫凸紅舌頭）
  let frontMinX = Infinity;
  let frontMaxX = -Infinity;
  for (const pt of frontArc) {
    if (pt.x < frontMinX) frontMinX = pt.x;
    if (pt.x > frontMaxX) frontMaxX = pt.x;
  }

  // 側前頸結點（固定在貓體右前胸 θ=+0.22π）：正面偏左胸微垂、45° 順肩垂、0° 貼胸自然下垂、背面 -90° 收在身後微露尾端！
  const knotTheta = 0.22 * Math.PI;
  const knot3 = {
    x: cx3 + Math.cos(knotTheta) * rx3,
    y: yMid + Math.cos(knotTheta) * yTilt + 1.1,
    z: Math.sin(knotTheta) * rz3,
  };
  const knotPt = proj.projectPoint(knot3);
  const knotRelDepth = knotPt.depth - centerDepth;
  const knotInFront = knotRelDepth >= -1.2;

  // 巾尾受重力順胸口自然向下垂墜，底部不超過腳掌地線
  const pawFloorY = Math.max(proj.pawFL.y, proj.pawFR.y, proj.pawBL.y, proj.pawBR.y);
  const sway = Math.sin(time * 2.8) * 1.1 * s;
  const rawLen = 9.2 * s;
  const maxDrop = Math.max(6.2 * s, pawFloorY - knotPt.y + 0.6 * s);
  const tailLen = Math.min(rawLen, maxDrop);
  // 側面微順胸口曲線略向身內貼合，背面略外探微露可愛條紋尾端
  const isBack = sinY < -0.25;
  const tailDriftX = isBack ? 5.6 * s : -cosY * 1.5 * s - sinY * 1.1 * s;

  return {
    frontArc,
    backArc,
    centerPt,
    centerDepth,
    upX,
    upY,
    halfH,
    topEdgeY: frontTopEdgeY,
    frontMinX,
    frontMaxX,
    knotPt,
    knotInFront,
    knotRelDepth,
    tailLen,
    tailDriftX,
    sway,
    isBack,
    sinY,
    cosY,
    absCos,
  };
}

function traceRibbonArc(ctx, arcPts, upX, upY, halfH, taperEnds = 0.72) {
  const n = arcPts.length;
  if (n < 2) return;
  const topPts = [];
  const botPts = [];
  for (let i = 0; i < n; i += 1) {
    const u = i / (n - 1);
    // 兩端貼進頸側輪廓時柔和微收（taperEnds），像真布料繞進貓頸兩側，絕不方塊橫截！
    const endBell = Math.sin(u * Math.PI);
    const h = halfH * (taperEnds + (1 - taperEnds) * Math.pow(endBell, 0.55));
    const p = arcPts[i];
    topPts.push({ x: p.x + upX * h, y: p.y + upY * h });
    botPts.push({ x: p.x - upX * h, y: p.y - upY * h });
  }

  ctx.beginPath();
  ctx.moveTo(topPts[0].x, topPts[0].y);
  for (let i = 1; i < n; i += 1) {
    const prev = topPts[i - 1];
    const cur = topPts[i];
    ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
  }
  ctx.lineTo(topPts[n - 1].x, topPts[n - 1].y);

  // 右端圓弧繞進頸邊
  const lastTop = topPts[n - 1];
  const lastBot = botPts[n - 1];
  const rMidX = (lastTop.x + lastBot.x) * 0.5;
  const rMidY = (lastTop.y + lastBot.y) * 0.5;
  const rTanX = arcPts[n - 1].x - arcPts[n - 2].x;
  const rTanY = arcPts[n - 1].y - arcPts[n - 2].y;
  const rLen = Math.hypot(rTanX, rTanY) || 1;
  ctx.quadraticCurveTo(rMidX + (rTanX / rLen) * halfH * 0.52, rMidY + (rTanY / rLen) * halfH * 0.52, lastBot.x, lastBot.y);

  for (let i = n - 2; i >= 0; i -= 1) {
    const prev = botPts[i + 1];
    const cur = botPts[i];
    ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
  }
  ctx.lineTo(botPts[0].x, botPts[0].y);

  // 左端圓弧繞進頸邊
  const firstTop = topPts[0];
  const firstBot = botPts[0];
  const lMidX = (firstTop.x + firstBot.x) * 0.5;
  const lMidY = (firstTop.y + firstBot.y) * 0.5;
  const lTanX = arcPts[0].x - arcPts[1].x;
  const lTanY = arcPts[0].y - arcPts[1].y;
  const lLen = Math.hypot(lTanX, lTanY) || 1;
  ctx.quadraticCurveTo(lMidX + (lTanX / lLen) * halfH * 0.52, lMidY + (lTanY / lLen) * halfH * 0.52, firstTop.x, firstTop.y);
  ctx.closePath();
}

function traceDrapingScarfTail(ctx, g, s) {
  const ax = g.knotPt.x;
  const ay = g.knotPt.y + g.halfH * 0.22;
  const len = g.tailLen;
  const wTop = 2.85 * s;
  const wBot = 3.55 * s;
  const bx = ax + g.tailDriftX + g.sway * 0.45;
  const by = ay + len;
  const midX = (ax + bx) * 0.5 + g.sway * 0.18;
  const midY = ay + len * 0.52;

  ctx.beginPath();
  ctx.moveTo(ax - wTop, ay - 0.5 * s);
  ctx.quadraticCurveTo(midX - wTop * 0.96, midY, bx - wBot, by - 0.4 * s);
  ctx.quadraticCurveTo(bx, by + 1.35 * s, bx + wBot, by - 0.4 * s);
  ctx.quadraticCurveTo(midX + wTop * 0.98, midY, ax + wTop, ay - 0.5 * s);
  ctx.closePath();

  return {
    stripe: {
      x1: bx - wBot * 0.92,
      y1: by - 2.3 * s,
      x2: bx + wBot * 0.92,
      y2: by - 2.3 * s,
    },
  };
}

function drawScarfTailPiece(ctx, g, s, ink, lineW, darker = false) {
  const tailMeta = traceDrapingScarfTail(ctx, g, s);
  const grad = ctx.createLinearGradient(g.knotPt.x, g.knotPt.y, g.knotPt.x, g.knotPt.y + g.tailLen + 2 * s);
  grad.addColorStop(0, darker ? "#C43045" : "#E4455A");
  grad.addColorStop(1, darker ? "#9A1F31" : "#BA293E");
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.strokeStyle = darker ? "#E6BC58" : "#FFD670";
  ctx.lineWidth = 1.65 * s;
  ctx.beginPath();
  ctx.moveTo(tailMeta.stripe.x1, tailMeta.stripe.y1);
  ctx.lineTo(tailMeta.stripe.x2, tailMeta.stripe.y2);
  ctx.stroke();

  // 垂墜柔光高光
  ctx.fillStyle = "rgba(255, 238, 240, 0.22)";
  ctx.beginPath();
  ctx.ellipse(g.knotPt.x + g.tailDriftX * 0.35 - 0.6 * s, g.knotPt.y + g.tailLen * 0.42, 1.3 * s, g.tailLen * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  traceDrapingScarfTail(ctx, g, s);
  ctx.strokeStyle = ink;
  ctx.lineWidth = lineW;
  ctx.stroke();
}

// 繪製真環繞 3D 圍巾：layer = "back"（頭胸主體前繪製後頸環與身後尾端）| "front"（主體後繪製前頸環、垂墜巾尾與摺結）| "both"（僅 Pass 2 白貼紙底層用）
function drawScarfLayer(ctx, proj, headFrame, coat, time, { layer = "front", stickerMaskOnly = false, stickerPad = 0 } = {}) {
  const s = proj.scale;
  const g = computeScarfGeometry(proj, headFrame, time);
  const ink = getAccessoryInk(coat);
  const lineW = 1.42 * s;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (stickerMaskOnly) {
    // Pass 2 貼紙外白底層融合：同時包覆後頸弧、前頸弧與自然下垂巾尾，0 割痕零缺角
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = stickerPad * 2 + lineW;
    traceRibbonArc(ctx, g.backArc, g.upX, g.upY, g.halfH, 0.72);
    ctx.fill();
    ctx.stroke();
    traceRibbonArc(ctx, g.frontArc, g.upX, g.upY, g.halfH, 0.74);
    ctx.fill();
    ctx.stroke();
    traceDrapingScarfTail(ctx, g, s);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (layer === "back") {
    // 1) 若巾尾位於貓體背面（如背面 -90° 或朝左 180°），先在後層繪製微露於身側的垂墜巾尾
    if (!g.knotInFront) {
      drawScarfTailPiece(ctx, g, s, ink, lineW, true);
    }

    // 2) 後頸繞層（略深暖紅以表現遠側遮陰立體感，自然繞入貓頸輪廓背後）
    traceRibbonArc(ctx, g.backArc, g.upX, g.upY, g.halfH * 0.96, 0.74);
    const backGrad = ctx.createLinearGradient(
      g.centerPt.x,
      g.centerPt.y - g.halfH * 2,
      g.centerPt.x,
      g.centerPt.y + g.halfH * 2,
    );
    backGrad.addColorStop(0, "#CF354A");
    backGrad.addColorStop(1, "#9B1F32");
    ctx.fillStyle = backGrad;
    ctx.fill();

    ctx.strokeStyle = ink;
    ctx.lineWidth = lineW * 0.94;
    ctx.stroke();
    ctx.restore();
    return;
  }

  // --- Front Layer（前頸貼合環繞層 ＋ 自然向下垂墜巾尾 ＋ 側前頸摺結） ---

  // 1) 貼合毛皮的柔和接觸陰影
  ctx.save();
  ctx.translate(0, 1.5 * s);
  traceRibbonArc(ctx, g.frontArc, g.upX, g.upY, g.halfH * 0.95, 0.7);
  ctx.fillStyle = "rgba(24, 28, 46, 0.16)";
  ctx.fill();
  ctx.restore();

  // 2) 巾尾位於前側時，先於主環下方繪製自然下垂胸口的針織巾尾
  if (g.knotInFront) {
    drawScarfTailPiece(ctx, g, s, ink, lineW, false);
  }

  // 3) 3D 貼合頸部針織主環（沿真實 3D 頸環平滑彎曲，兩端柔順收進貓體輪廓！）
  traceRibbonArc(ctx, g.frontArc, g.upX, g.upY, g.halfH, 0.74);
  const minY = g.topEdgeY;
  const maxY = g.topEdgeY + g.halfH * 3.2;
  const ringGrad = ctx.createLinearGradient(0, minY, 0, maxY);
  ringGrad.addColorStop(0, "#F56476");
  ringGrad.addColorStop(0.54, "#DF3F54");
  ringGrad.addColorStop(1, "#B5283D");
  ctx.fillStyle = ringGrad;
  ctx.fill();

  // 針織金條紋與柔亮高光（隨 3D 角度 θ 真正跟著圍巾旋轉！）
  ctx.save();
  ctx.clip();
  const stripeThetas = [-0.55 * Math.PI, -0.15 * Math.PI, 0.28 * Math.PI, 0.75 * Math.PI];
  ctx.strokeStyle = "#FFD670";
  ctx.lineWidth = 1.68 * s;
  for (const st of stripeThetas) {
    // 找離該條紋角最近的前弧點（僅在位於前弧內時繪製）
    let bestPt = null;
    let bestDiff = Infinity;
    for (const pt of g.frontArc) {
      const diff = Math.abs(Math.atan2(Math.sin(pt.theta - st), Math.cos(pt.theta - st)));
      if (diff < bestDiff) {
        bestDiff = diff;
        bestPt = pt;
      }
    }
    if (bestPt && bestDiff < 0.24) {
      ctx.beginPath();
      ctx.moveTo(bestPt.x + g.upX * (g.halfH * 1.25) - 0.5 * s, bestPt.y + g.upY * (g.halfH * 1.25));
      ctx.quadraticCurveTo(bestPt.x + 0.5 * s, bestPt.y, bestPt.x - g.upX * (g.halfH * 1.25) + 0.5 * s, bestPt.y - g.upY * (g.halfH * 1.25));
      ctx.stroke();
    }
  }

  // 沿前弧中段繪製溫潤針織頂高光與底摺紋
  ctx.strokeStyle = "rgba(255, 240, 242, 0.34)";
  ctx.lineWidth = 1.35 * s;
  ctx.beginPath();
  for (let i = 2; i < g.frontArc.length - 2; i += 1) {
    const pt = g.frontArc[i];
    const hx = pt.x + g.upX * (g.halfH * 0.42);
    const hy = pt.y + g.upY * (g.halfH * 0.42);
    if (i === 2) ctx.moveTo(hx, hy);
    else ctx.lineTo(hx, hy);
  }
  ctx.stroke();

  ctx.strokeStyle = "rgba(104, 20, 34, 0.26)";
  ctx.lineWidth = 0.85 * s;
  ctx.beginPath();
  for (let i = 2; i < g.frontArc.length - 2; i += 1) {
    const pt = g.frontArc[i];
    const lx = pt.x - g.upX * (g.halfH * 0.36);
    const ly = pt.y - g.upY * (g.halfH * 0.36);
    if (i === 2) ctx.moveTo(lx, ly);
    else ctx.lineTo(lx, ly);
  }
  ctx.stroke();
  ctx.restore();

  // 一致手繪深色圓潤描邊
  traceRibbonArc(ctx, g.frontArc, g.upX, g.upY, g.halfH, 0.74);
  ctx.strokeStyle = ink;
  ctx.lineWidth = lineW;
  ctx.stroke();

  // 4) 前側結點澎潤針織小摺結（銜接環體與自然垂墜巾尾）
  if (g.knotInFront) {
    ctx.fillStyle = "#EC5165";
    ctx.beginPath();
    ctx.ellipse(g.knotPt.x, g.knotPt.y + 0.5 * s, 3.15 * s, 2.45 * s, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineW * 0.92;
    ctx.stroke();
  }

  ctx.restore();
}

// 繪製與球面雙眼精準對齊的手繪酷墨鏡（圓潤波士頓框、一致深色描邊、鼻橋、鏡片反光與側面鏡腳，背面自動隱藏）
function drawSunglasses(ctx, eyeL, eyeR, faceRoll, proj, headFrame, coat) {
  const eyeLVis = eyeL.visible;
  const eyeRVis = eyeR.visible;
  if (!eyeLVis && !eyeRVis) return;

  const s = proj.scale;
  const ink = getAccessoryInk(coat);
  const darkFur = isDarkCoatFur(coat);
  const frameStroke = darkFur ? "#2A3248" : ink;
  const cosY = Math.cos(proj.yaw);
  const absCos = Math.abs(cosY);
  const facingDir = cosY >= 0 ? 1 : -1;

  const lensSpec = (eye) => {
    const rx = (eye.rx + 1.95 * s) * Math.max(0.86, eye.wScale);
    const ry = eye.ry + 1.15 * s;
    return { x: eye.x, y: eye.y, rx, ry, wScale: eye.wScale };
  };

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 1) 45° 與正側面鏡腳（從近側鏡框外側上緣貼合太陽穴收至耳根前側，絕不飄浮出頭外！）
  if (absCos > 0.35) {
    const nearEye = facingDir > 0 ? (eyeRVis ? eyeR : eyeL) : (eyeLVis ? eyeL : eyeR);
    if (nearEye && nearEye.visible) {
      const sp = lensSpec(nearEye);
      const backDir = -facingDir;
      const cosR = Math.cos(faceRoll);
      const sinR = Math.sin(faceRoll);
      const startX = sp.x + (backDir * sp.rx * 0.88) * cosR - (-sp.ry * 0.28) * sinR;
      const startY = sp.y + (backDir * sp.rx * 0.88) * sinR + (-sp.ry * 0.28) * cosR;
      // 終點精準收於頭心偏後耳根前側（距頭心不超過 13.5*s，保證完全貼合臉側絕不穿出頭廓）
      const endX = proj.head.x + (backDir * (5.5 + absCos * 6.8) * s) * Math.cos(headFrame.rollAngle);
      const endY = proj.head.y - 3.6 * s;
      const ctrlX = (startX + endX) * 0.5;
      const ctrlY = Math.min(startY, endY) - 1.1 * s;

      ctx.strokeStyle = frameStroke;
      ctx.lineWidth = 2.0 * s;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
      ctx.stroke();

      if (darkFur) {
        ctx.strokeStyle = "rgba(244, 214, 134, 0.65)";
        ctx.lineWidth = 0.75 * s;
        ctx.stroke();
      }
    }
  }

  // 2) 鼻橋（雙眼皆可見時畫出微拱鼻橋，位置偏上讓開小粉鼻）
  if (eyeLVis && eyeRVis) {
    const spL = lensSpec(eyeL);
    const spR = lensSpec(eyeR);
    const midX = (spL.x + spR.x) * 0.5;
    const midY = (spL.y + spR.y) * 0.5;
    const dx = spR.x - spL.x;
    const dy = spR.y - spL.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;
    const upX = Math.sin(faceRoll);
    const upY = -Math.cos(faceRoll);
    const bridgeHalf = Math.max(1.2 * s, dist * 0.5 - Math.min(spL.rx, spR.rx) * 0.85);
    const p1x = midX - ux * bridgeHalf + upX * 1.2 * s;
    const p1y = midY - uy * bridgeHalf + upY * 1.2 * s;
    const p2x = midX + ux * bridgeHalf + upX * 1.2 * s;
    const p2y = midY + uy * bridgeHalf + upY * 1.2 * s;

    ctx.strokeStyle = frameStroke;
    ctx.lineWidth = 1.95 * s;
    ctx.beginPath();
    ctx.moveTo(p1x, p1y);
    ctx.quadraticCurveTo(midX + upX * 2.4 * s, midY + upY * 2.4 * s, p2x, p2y);
    ctx.stroke();

    if (darkFur) {
      ctx.strokeStyle = "rgba(244, 214, 134, 0.72)";
      ctx.lineWidth = 0.78 * s;
      ctx.stroke();
    }
  }

  // 3) 圓潤波士頓／微貓眼墨鏡片（依 3D 深度遠先近後繪製）
  const visibleEyes = [eyeL, eyeR].filter((e) => e.visible).sort((a, b) => a.depth - b.depth);
  for (const eye of visibleEyes) {
    const sp = lensSpec(eye);
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(faceRoll);

    const w = sp.rx;
    const h = sp.ry;
    const traceLens = () => {
      // 上緣俐落微弧、下緣圓潤飽滿的繪本風波士頓墨鏡框
      ctx.beginPath();
      ctx.moveTo(-w * 0.94, -h * 0.58);
      ctx.quadraticCurveTo(0, -h * 0.92, w * 0.94, -h * 0.58);
      ctx.bezierCurveTo(w * 1.08, -h * 0.25, w * 1.04, h * 0.84, 0, h * 0.96);
      ctx.bezierCurveTo(-w * 1.04, h * 0.84, -w * 1.08, -h * 0.25, -w * 0.94, -h * 0.58);
      ctx.closePath();
    };

    // 貼臉微柔陰影
    ctx.save();
    ctx.translate(0, 0.9 * s);
    traceLens();
    ctx.fillStyle = "rgba(15, 20, 36, 0.16)";
    ctx.fill();
    ctx.restore();

    // 煙藍深邃鏡片漸層
    traceLens();
    const lensGrad = ctx.createLinearGradient(-w * 0.5, -h, w * 0.5, h);
    lensGrad.addColorStop(0, "rgba(38, 50, 78, 0.92)");
    lensGrad.addColorStop(0.55, "rgba(21, 28, 46, 0.94)");
    lensGrad.addColorStop(1, "rgba(14, 19, 32, 0.96)");
    ctx.fillStyle = lensGrad;
    ctx.fill();

    // 鏡片斜向柔白反光條（clip 內零溢出）
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.44)";
    ctx.lineWidth = 1.55 * s;
    ctx.beginPath();
    ctx.moveTo(-w * 0.54, -h * 0.72);
    ctx.lineTo(-w * 0.05, h * 0.52);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 0.85 * s;
    ctx.beginPath();
    ctx.moveTo(-w * 0.08, -h * 0.76);
    ctx.lineTo(w * 0.34, h * 0.38);
    ctx.stroke();
    ctx.restore();

    // 一致深色圓潤鏡框外描邊（黑貓額外加極細暖金鑲邊確保立體清晰）
    traceLens();
    ctx.strokeStyle = frameStroke;
    ctx.lineWidth = 1.62 * s;
    ctx.stroke();

    if (darkFur) {
      ctx.strokeStyle = "rgba(244, 214, 134, 0.74)";
      ctx.lineWidth = 0.75 * s;
      ctx.stroke();
    }

    ctx.restore();
  }

  ctx.restore();
}

// 匯出純數學配件幾何檢核指標（供單元測試驗證圍巾／領結絕不蓋臉、光環絕不撞耳尖與長毛）
function computeAccessoryMetrics(proj, appearance = {}) {
  const headFrame = computeHeadFrame(proj);
  const eyeGeom = computeBalancedEyeGeometry(proj, headFrame, false);
  const earStyle = appearance.earStyle || "classic";
  const materialId = appearance.material || "short_fur";
  const s = proj.scale;
  const downY = Math.cos(eyeGeom.faceRoll);
  const noseY = eyeGeom.left.visible && eyeGeom.right.visible
    ? (eyeGeom.left.y + eyeGeom.right.y) * 0.5 + downY * 2.5 * s
    : proj.head.y + 3.0 * s;
  const mouthY = noseY + 2.1 * s;
  const bow = computeBowGeometry(proj, headFrame);
  const scarf = computeScarfGeometry(proj, headFrame, 0);
  const halo = computeHaloAnchor(proj, headFrame, { earStyle, materialId, time: 0 });
  // 側面檢核：前頸環最前緣與胸膛外緣之差（<= 2.5*s 確保貼胸絕無紅條橫凸）
  const chestFrontEdgeX = proj.chest.x + (11.8 * (proj.bodyRoundness || 1)) * s;
  return {
    noseY,
    mouthY,
    bowTopY: bow.topEdgeY,
    bowClearanceFromMouth: bow.topEdgeY - mouthY,
    scarfTopY: scarf.topEdgeY,
    scarfClearanceFromMouth: scarf.topEdgeY - mouthY,
    scarfBackPointCount: scarf.backArc.length,
    scarfFrontPointCount: scarf.frontArc.length,
    scarfFrontProtrusionFromChest: scarf.frontMaxX - chestFrontEdgeX,
    scarfWrapsBehindNeck: scarf.backArc.some((pt) => pt.relDepth < -1.0) && scarf.frontArc.some((pt) => pt.relDepth > 1.0),
    haloClearanceFromEarTip: halo.clearance,
    haloY: halo.y,
  };
}

// 四視圖解剖分區來源座標（精準對齊新版圓滾滾萌貓 256×256 塗色本模板）
const VIEW_ZONE_RECTS = {
  front: {
    head: { sx: 68, sy: 16, sw: 120, sh: 124 },
    body: { sx: 66, sy: 124, sw: 124, sh: 104 },
    tail: { sx: 162, sy: 100, sw: 54, sh: 92 },
  },
  back: {
    head: { sx: 68, sy: 16, sw: 120, sh: 124 },
    body: { sx: 66, sy: 124, sw: 124, sh: 104 },
    // 避開背脊中線 (x=128)，只取右側捲尾區，避免背面中央圖案重覆投影到尾巴
    tail: { sx: 148, sy: 72, sw: 54, sh: 112 },
  },
  right: {
    head: { sx: 114, sy: 16, sw: 108, sh: 122 },
    body: { sx: 48, sy: 118, sw: 132, sh: 108 },
    tail: { sx: 24, sy: 58, sw: 58, sh: 108 },
  },
  left: {
    head: { sx: 34, sy: 16, sw: 108, sh: 122 },
    body: { sx: 76, sy: 118, sw: 132, sh: 108 },
    tail: { sx: 174, sy: 58, sw: 58, sh: 108 },
  },
};

function resolveFeatherRightHeavy(secId, blend, yaw) {
  if (secId === "front") return blend.horizontalBias >= 0;
  if (secId === "back") return blend.horizontalBias < 0;
  if (secId === "right") return Math.sin(yaw) < 0;
  return Math.sin(yaw) >= 0;
}

function drawZonePainted(targetCtx, paintDoc, blend, zoneKey, dst, size, proj, blendCanvasLocal, blendCtxLocal, transformFn = null) {
  const drawOne = (ctx, viewId) => {
    const viewCanvas = paintDoc.getViewCanvas(viewId, "render");
    if (!viewCanvas) return;
    const z = VIEW_ZONE_RECTS[viewId]?.[zoneKey];
    if (!z) return;
    ctx.drawImage(viewCanvas, z.sx, z.sy, z.sw, z.sh, dst.x, dst.y, dst.w, dst.h);
  };

  targetCtx.save();
  targetCtx.globalCompositeOperation = "source-atop";
  if (transformFn) transformFn(targetCtx);
  drawOne(targetCtx, blend.primary.id);
  targetCtx.restore();

  if (blend.secondary && blend.secondary.weight > 0.02 && blendCtxLocal) {
    const w2 = blend.secondary.weight;
    blendCtxLocal.clearRect(0, 0, size, size);
    blendCtxLocal.save();
    if (transformFn) transformFn(blendCtxLocal);
    drawOne(blendCtxLocal, blend.secondary.id);

    blendCtxLocal.globalCompositeOperation = "destination-in";
    const rightHeavy = resolveFeatherRightHeavy(blend.secondary.id, blend, proj.yaw);
    const grad = rightHeavy
      ? blendCtxLocal.createLinearGradient(dst.x, 0, dst.x + dst.w, 0)
      : blendCtxLocal.createLinearGradient(dst.x + dst.w, 0, dst.x, 0);
    const minAlpha = Math.max(0, w2 * 0.52);
    const maxAlpha = Math.min(1, w2 * 1.44);
    grad.addColorStop(0, `rgba(0,0,0,${minAlpha.toFixed(3)})`);
    grad.addColorStop(0.5, `rgba(0,0,0,${w2.toFixed(3)})`);
    grad.addColorStop(1, `rgba(0,0,0,${maxAlpha.toFixed(3)})`);
    blendCtxLocal.fillStyle = grad;
    blendCtxLocal.fillRect(dst.x - 4, dst.y - 4, dst.w + 8, dst.h + 8);
    blendCtxLocal.restore();

    targetCtx.save();
    targetCtx.globalCompositeOperation = "source-atop";
    targetCtx.drawImage(blendCanvasLocal, 0, 0, size, size);
    targetCtx.restore();
  }
}

function composePaintedSilhouette(
  off,
  paintDoc,
  L,
  proj,
  coat,
  earStyle,
  headFrame,
  facingDir,
  jawOpen,
  useSideCarvedMouth,
  materialId,
  materialStrength,
) {
  const {
    silCtx: sctx,
    blendCanvas: bc,
    blendCtx: bctx,
    bodyCanvas: bodyC,
    bodyCtx: bodyX,
    headCanvas: headC,
    headCtx: headX,
    tailCanvas: tailC,
    tailCtx: tailX,
    size,
  } = off;
  const s = proj.scale;
  const plump = proj.pose.sitPlump || 0;
  const roundness = proj.bodyRoundness || 1;
  const pawRadScale = proj.bodyType === "munchkin" ? 0.94 : 1;
  const tailFurScale = getTailFurScale(materialId, materialStrength);
  const blend = computeViewBlendWeights(proj.yaw);

  // 1. 尾巴分區（含長毛／毛茸茸尾巴輪廓）
  tailX.clearRect(0, 0, size, size);
  drawTailRibbon(tailX, L.tail, s, proj.pose.tailPuff, coat.fur, tailFurScale);
  drawFurSilhouetteAttachments(tailX, { materialId, strength: materialStrength, L, proj, coat, earStyle, headFrame, zone: "tail" });
  let tMinX = size;
  let tMinY = size;
  let tMaxX = 0;
  let tMaxY = 0;
  for (const pt of L.tail) {
    if (pt.x < tMinX) tMinX = pt.x;
    if (pt.y < tMinY) tMinY = pt.y;
    if (pt.x > tMaxX) tMaxX = pt.x;
    if (pt.y > tMaxY) tMaxY = pt.y;
  }
  const tPad = 14 * s * tailFurScale;
  drawZonePainted(
    tailX,
    paintDoc,
    blend,
    "tail",
    {
      x: tMinX - tPad,
      y: tMinY - tPad,
      w: Math.max(24, tMaxX - tMinX + tPad * 2),
      h: Math.max(24, tMaxY - tMinY + tPad * 2),
    },
    size,
    proj,
    bc,
    bctx,
  );

  // 2. 軀幹與四肢分區（含圍脖／背毛輪廓）
  bodyX.clearRect(0, 0, size, size);
  const bodyParts = [
    { z: L.pawBL.depth, draw: () => capsule(bodyX, L.hipBL, L.pawBL, (5.8 + plump * 1.4) * s * pawRadScale, 4.3 * s * pawRadScale, coat.fur) },
    { z: L.pawBR.depth, draw: () => capsule(bodyX, L.hipBR, L.pawBR, (5.8 + plump * 1.4) * s * pawRadScale, 4.3 * s * pawRadScale, coat.fur) },
    { z: L.pelvis.depth, draw: () => capsule(bodyX, L.pelvis, L.spine, (12.2 + plump * 3.0) * s * roundness, (11.5 + plump * 1.4) * s * roundness, coat.fur) },
    { z: L.chest.depth, draw: () => capsule(bodyX, L.spine, L.chest, (11.5 + plump * 1.2) * s * roundness, (11.8 + plump * 0.6) * s * roundness, coat.fur) },
    { z: L.neck.depth, draw: () => capsule(bodyX, L.chest, L.head, 9.8 * s * roundness, 9.6 * s, coat.fur) },
    { z: L.pawFL.depth, draw: () => capsule(bodyX, L.shoulderFL, L.pawFL, 5.2 * s * pawRadScale, 4.1 * s * pawRadScale, coat.fur) },
    { z: L.pawFR.depth, draw: () => capsule(bodyX, L.shoulderFR, L.pawFR, 5.2 * s * pawRadScale, 4.1 * s * pawRadScale, coat.fur) },
  ];
  bodyParts.sort((a, b) => a.z - b.z);
  for (const part of bodyParts) part.draw();
  drawFurSilhouetteAttachments(bodyX, { materialId, strength: materialStrength, L, proj, coat, earStyle, headFrame, zone: "body" });

  const torsoPts = [
    { pt: L.pelvis, r: (12.2 + plump * 3.0) * s * roundness },
    { pt: L.spine, r: (11.5 + plump * 1.4) * s * roundness },
    { pt: L.chest, r: (11.8 + plump * 0.6) * s * roundness },
    { pt: L.pawFL, r: 4.6 * s * pawRadScale },
    { pt: L.pawFR, r: 4.6 * s * pawRadScale },
    { pt: L.pawBL, r: 4.6 * s * pawRadScale },
    { pt: L.pawBR, r: 4.6 * s * pawRadScale },
  ];
  let bMinX = size;
  let bMinY = size;
  let bMaxX = 0;
  let bMaxY = 0;
  for (const { pt, r } of torsoPts) {
    if (pt.x - r < bMinX) bMinX = pt.x - r;
    if (pt.y - r < bMinY) bMinY = pt.y - r;
    if (pt.x + r > bMaxX) bMaxX = pt.x + r;
    if (pt.y + r > bMaxY) bMaxY = pt.y + r;
  }
  drawZonePainted(
    bodyX,
    paintDoc,
    blend,
    "body",
    {
      x: bMinX - 3 * s,
      y: bMinY - 3 * s,
      w: Math.max(24, bMaxX - bMinX + 6 * s),
      h: Math.max(24, bMaxY - bMinY + 6 * s),
    },
    size,
    proj,
    bc,
    bctx,
  );

  // 3. 頭部與雙耳分區（含頰毛與耳尖聰明毛）
  headX.clearRect(0, 0, size, size);
  drawPlushCatEar(headX, L.head, L.earL, s, coat.fur, earStyle, null);
  drawPlushCatEar(headX, L.head, L.earR, s, coat.fur, earStyle, null);
  headX.fillStyle = coat.fur;
  headX.save();
  headX.translate(L.head.x, L.head.y);
  headX.rotate(headFrame.rollAngle);
  headX.beginPath();
  headX.ellipse(0, 0, 18.8 * s, 15.6 * s, 0, 0, Math.PI * 2);
  headX.fill();
  headX.restore();
  drawFurSilhouetteAttachments(headX, { materialId, strength: materialStrength, L, proj, coat, earStyle, headFrame, zone: "head" });
  if (useSideCarvedMouth) {
    carveSideMouth(headX, L.head, headFrame.rollAngle, facingDir, jawOpen, s);
  }

  const toHeadLocal = (pt) => {
    const dx = pt.x - L.head.x;
    const dy = pt.y - L.head.y;
    const c = Math.cos(-headFrame.rollAngle);
    const sn = Math.sin(-headFrame.rollAngle);
    return { x: dx * c - dy * sn, y: dx * sn + dy * c };
  };
  const earLL = toHeadLocal(L.earL);
  const earRL = toHeadLocal(L.earR);
  const earLenScale = earStyle === "plump" ? 0.84 : earStyle === "tall" ? 1.18 : 1;
  const earTopY = Math.min(earLL.y, earRL.y) * earLenScale - 4.4 * s;
  const chinBotY = 16.2 * s;
  const halfHeadW = Math.max(20.6 * s, Math.abs(earLL.x) + 7.2 * s, Math.abs(earRL.x) + 7.2 * s);
  const headTransform = (ctx) => {
    ctx.translate(L.head.x, L.head.y);
    ctx.rotate(headFrame.rollAngle);
  };
  drawZonePainted(
    headX,
    paintDoc,
    blend,
    "head",
    {
      x: -halfHeadW,
      y: earTopY,
      w: halfHeadW * 2,
      h: Math.max(24, chinBotY - earTopY),
    },
    size,
    proj,
    bc,
    bctx,
    headTransform,
  );

  // 4. 依 3D 深度組裝三分區至 sctx
  sctx.clearRect(0, 0, size, size);
  const layers = [
    { z: L.tail[2].depth - 2, canvas: tailC },
    { z: (L.pelvis.depth + L.chest.depth) * 0.5, canvas: bodyC },
    { z: L.head.depth + 2, canvas: headC },
  ];
  layers.sort((a, b) => a.z - b.z);
  for (const layer of layers) {
    sctx.drawImage(layer.canvas, 0, 0, size, size);
  }
}

// 繪製單一隻眼睛（支援 6 款眼型 ＋ 全動態表情覆寫，等寬筆畫＋等高垂直比例＋零疊加衝突）
function renderSingleEye(ctx, eye, { faceStyle, faceRoll, em, s, coat, isCosmicRingEye, accessory, time, lookAngle }) {
  if (!eye.visible) return;
  const { rx, ry, wScale, outerDir } = eye;
  const wearsVisor = em === "glasses";
  const wearsShades = accessory === "glasses" && !wearsVisor;
  const isSurprised = em === "wide" || em === "fierce";
  const inkStroke = isCosmicRingEye ? coat.eyeStroke : coat.pupil;

  ctx.save();
  ctx.translate(eye.x, eye.y);
  ctx.rotate(faceRoll);

  const lx = lookAngle !== null ? Math.cos(lookAngle - faceRoll) * 0.95 * s * wScale : 0;
  const ly = lookAngle !== null ? Math.sin(lookAngle - faceRoll) * 0.85 * s : 0;

  // --- 動態表情覆寫層（blink / sleep / happy / dizzy 優先，確保任何眼型進入待機表情都自然無雙重眼疊加） ---
  if (em === "blink" || em === "sleep") {
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = (faceStyle === "ditto" ? 1.75 : 1.95) * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (faceStyle === "ditto") {
      ctx.moveTo(-2.5 * s * wScale, 0.2 * s);
      ctx.quadraticCurveTo(0, 1.3 * s, 2.5 * s * wScale, 0.2 * s);
    } else {
      ctx.moveTo(-3.3 * s * wScale, 0.1 * s);
      ctx.quadraticCurveTo(0, 3.0 * s, 3.3 * s * wScale, 0.1 * s);
    }
    ctx.stroke();
  } else if (em === "happy") {
    // 飽滿溫柔笑彎月牙（嚕頭呼嚕／吐司趴／洗臉／打哈欠皆自然融合）
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = 2.05 * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-3.4 * s * wScale, 1.35 * s);
    ctx.quadraticCurveTo(0, -2.65 * s, 3.4 * s * wScale, 1.35 * s);
    ctx.stroke();
  } else if (em === "dizzy") {
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = 1.65 * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, 3.5 * s * wScale, time * 8, time * 8 + Math.PI * 1.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 1.6 * s * wScale, -time * 8, -time * 8 + Math.PI * 1.5);
    ctx.stroke();
  } else if (faceStyle === "ditto") {
    // 2) 呆萌豆豆眼（遇嚇一跳放大為超萌驚訝豆豆）
    const rScale = isSurprised ? 1.24 : 1.0;
    ctx.fillStyle = isCosmicRingEye ? coat.eyeSolid : coat.pupil;
    ctx.beginPath();
    ctx.ellipse(0, 0, 2.15 * s * wScale * rScale, 2.25 * s * rScale, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (faceStyle === "crescent" && !isSurprised) {
    // 4) 笑彎月牙（飽滿豐潤開心彎月弧，一眼傳遞治癒微笑感）
    const hw = 4.15 * s * wScale;
    ctx.fillStyle = inkStroke;
    ctx.beginPath();
    ctx.moveTo(-hw, 1.85 * s);
    ctx.quadraticCurveTo(0, -4.15 * s, hw, 1.85 * s);
    ctx.quadraticCurveTo(hw * 0.74, 2.55 * s, hw * 0.54, 1.55 * s);
    ctx.quadraticCurveTo(0, -1.65 * s, -hw * 0.54, 1.55 * s);
    ctx.quadraticCurveTo(-hw * 0.74, 2.55 * s, -hw, 1.85 * s);
    ctx.closePath();
    ctx.fill();
  } else if (faceStyle === "sleepy" && !isSurprised) {
    // 3) 慵懶半瞇（溫柔微垂上眼皮裁切半圓寶石眼＋柔光，通用全部花色與自訂塗色不穿幫）
    const lidY = -0.95 * s;
    const lidDropOuter = 0.35 * s;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-rx * 1.25, lidY - outerDir * lidDropOuter * 0.25);
    ctx.quadraticCurveTo(0, lidY + 0.5 * s, rx * 1.25, lidY + outerDir * lidDropOuter * 0.5);
    ctx.lineTo(rx * 1.35, ry * 1.4);
    ctx.lineTo(-rx * 1.35, ry * 1.4);
    ctx.closePath();
    ctx.clip();

    if (isCosmicRingEye) {
      ctx.fillStyle = coat.eyeFill;
      ctx.strokeStyle = coat.eyeStroke;
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0.2 * s, rx, ry * 0.94, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = coat.eyeSolid;
      ctx.beginPath();
      ctx.ellipse(0, 0.2 * s, rx, ry * 0.94, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(18, 22, 34, 0.42)";
      ctx.lineWidth = 0.85 * s;
      ctx.stroke();

      ctx.fillStyle = coat.pupil;
      ctx.beginPath();
      ctx.ellipse(lx * 0.4, ly * 0.3 + 0.45 * s, 1.55 * s * wScale, 2.25 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.beginPath();
      ctx.arc(-0.9 * s * wScale, 0.4 * s, 0.92 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 絲滑溫柔上眼瞼弧線（等粗不隨側面變細）
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = 1.75 * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-rx * 1.05, lidY - outerDir * 0.12 * s);
    ctx.quadraticCurveTo(0, lidY + 0.65 * s, rx * 1.05, lidY + outerDir * 0.36 * s);
    ctx.stroke();
  } else if (faceStyle === "sparkle") {
    // 5) 星星水汪（水潤深邃大圓瞳＋亮澄下緣月牙反光＋高辨識度純白四芒星高光）
    const srx = rx * 1.08;
    const sry = ry * 1.07;
    ctx.save();
    ctx.shadowColor = coat.eyeGlow;
    ctx.shadowBlur = 4.2 * s;
    ctx.fillStyle = isCosmicRingEye ? coat.eyeFill : coat.eyeSolid;
    ctx.beginPath();
    ctx.ellipse(0, 0, srx, sry, 0, 0, Math.PI * 2);
    ctx.fill();
    if (isCosmicRingEye) {
      ctx.strokeStyle = coat.eyeStroke;
      ctx.lineWidth = 1.8 * s;
      ctx.stroke();
    }
    ctx.restore();

    if (!isCosmicRingEye) {
      ctx.strokeStyle = "rgba(18, 22, 34, 0.45)";
      ctx.lineWidth = 0.85 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, srx, sry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 深邃大水汪汪圓瞳（襯托純白四芒星清晰閃耀）
      ctx.fillStyle = coat.pupil;
      ctx.beginPath();
      ctx.ellipse(lx * 0.4, ly * 0.35 - 0.15 * s, (isSurprised ? 2.4 : 2.65) * s * wScale, (isSurprised ? 2.95 : 3.25) * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // 下緣水光柔亮新月反光弧
      ctx.strokeStyle = "rgba(255, 250, 225, 0.82)";
      ctx.lineWidth = 1.3 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, 0.45 * s, Math.min(srx, sry) * 0.66, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }

    // 清晰亮眼四芒星主高光＋右下微星點
    drawFourPointStar(ctx, lx * 0.25 - 0.65 * s * wScale, ly * 0.25 - 1.35 * s, 2.45 * s, "#FFFFFF");
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(lx * 0.25 + 1.25 * s * wScale, ly * 0.25 + 1.4 * s, 0.72 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (faceStyle === "cool") {
    // 6) 微挑酷眼（飽滿清透微傾貓眼虹膜＋眼尾優雅俐落上挑眼線＋貓咪豎瞳，酷又可愛不瞇成細縫）
    const tilt = outerDir * -0.14;
    ctx.save();
    ctx.rotate(tilt);

    const crx = rx * 1.04;
    const cry = ry * (isSurprised ? 1.02 : 0.94);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-crx * 1.04, 0.15 * s);
    ctx.quadraticCurveTo(0, -cry * 1.02, crx * 1.04, -0.35 * s);
    ctx.quadraticCurveTo(crx * 0.18, cry * 1.28, -crx * 1.04, 0.15 * s);
    ctx.closePath();
    ctx.fillStyle = isCosmicRingEye ? coat.eyeFill : coat.eyeSolid;
    ctx.fill();
    ctx.clip();

    if (!isCosmicRingEye) {
      ctx.fillStyle = coat.pupil;
      ctx.beginPath();
      ctx.ellipse(lx * 0.4, ly * 0.3 + 0.1 * s, (isSurprised ? 1.55 : 1.28) * s * wScale, cry * 0.76, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(lx * 0.25 - outerDir * 0.85 * s * wScale, ly * 0.25 - 1.15 * s, 1.08 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 下眼緣微細勾勒，襯出清透虹膜
    ctx.strokeStyle = isCosmicRingEye ? coat.eyeStroke : "rgba(18, 22, 34, 0.44)";
    ctx.lineWidth = (isCosmicRingEye ? 1.3 : 0.9) * s;
    ctx.beginPath();
    ctx.moveTo(-crx * 0.98, 0.2 * s);
    ctx.quadraticCurveTo(crx * 0.16, cry * 1.24, crx * 0.96, -0.25 * s);
    ctx.stroke();

    // 俐落微挑貓眼上眼線＋眼尾小鉤（等寬精緻）
    ctx.strokeStyle = inkStroke;
    ctx.lineWidth = 1.85 * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-crx * 1.04, 0.12 * s);
    ctx.quadraticCurveTo(0, -cry * 1.02, crx * 1.02, -0.35 * s);
    ctx.lineTo(crx * 1.02 + outerDir * 1.6 * s * wScale, -1.15 * s);
    ctx.stroke();
    ctx.restore();
  } else {
    // 1) 經典亮眼（star — 圓潤大寶石眼＋大小雙高光，最討喜招牌款）
    if (isCosmicRingEye && !isSurprised) {
      ctx.save();
      ctx.shadowColor = coat.eyeGlow;
      ctx.shadowBlur = 4.5 * s;
      ctx.fillStyle = coat.eyeFill;
      ctx.strokeStyle = coat.eyeStroke;
      ctx.lineWidth = 1.9 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = coat.eyeStroke;
      ctx.beginPath();
      ctx.arc(lx * 0.75 + 0.4 * s * wScale, ly * 0.75 - 1.25 * s, 1.05 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.shadowColor = coat.eyeGlow;
      ctx.shadowBlur = 3.2 * s;
      ctx.fillStyle = coat.eyeSolid;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = "rgba(18, 22, 34, 0.46)";
      ctx.lineWidth = 0.85 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = coat.pupil;
      ctx.beginPath();
      ctx.ellipse(lx * 0.5, ly * 0.45, (isSurprised ? 1.7 : 1.65) * s * wScale, (isSurprised ? 2.55 : 2.55) * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // 大小雙純白高光（保持圓形不壓扁，閃亮透徹）
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(lx * 0.32 - 0.9 * s * wScale, ly * 0.32 - 1.6 * s, 1.22 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(lx * 0.32 + 0.85 * s * wScale, ly * 0.32 + 1.35 * s, 0.55 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 眼鏡查庫青藍掃描框覆蓋（酷墨鏡配件已升級由 drawSunglasses 統一繪製）
  if (wearsVisor) {
    ctx.strokeStyle = "#38BDF8";
    ctx.lineWidth = 1.9 * s;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx + 2.2 * s * wScale, ry + 1.6 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCosmicCat(
  ctx,
  proj,
  { coatName = "jerry_blue", appearance = null, paintDoc = null, showBones = false, hideShadow = false, time = 0, lookAngle = null, pawSync = null } = {},
) {
  const coat = appearance ? resolveCoat(appearance) : resolveCoat(coatName);
  const effectiveCoatId = appearance?.coat ?? coatName;
  const syncMood = pawSync?.active ? pawSync.mood : null;
  const faceStyle = syncMood === "claw" ? "cool" : (appearance?.faceStyle ?? "star");
  const accessory = appearance?.accessory ?? "none";
  const earStyle = appearance?.earStyle ?? "classic";
  const materialId = appearance?.material ?? "short_fur";
  const materialStrength = appearance?.materialStrength ?? null;
  const usePaint = Boolean(paintDoc && paintDoc.hasCustomEdits && appearance?.paintEnabled !== false);
  const s = proj.scale;
  const roundness = proj.bodyRoundness || 1;
  const pawRadScale = proj.bodyType === "munchkin" ? 0.94 : 1;
  const tailFurScale = getTailFurScale(materialId, materialStrength);

  let offPixelRatio = 1;
  if (typeof ctx.getTransform === "function") {
    const tr = ctx.getTransform();
    offPixelRatio = Math.hypot(tr.a, tr.b) >= 1.5 ? 2 : 1;
  }
  const off = ensureOffscreen(320, offPixelRatio);
  if (!off) return;

  const { silCanvas: sc, silCtx: sctx, maskCanvas: mc, maskCtx: mctx, stickerCanvas: stc, stickerCtx: stctx, size } = off;
  const cx = size * 0.5;
  const cy = size * 0.78;
  const ox = proj.pelvis.x * 0.35 + proj.chest.x * 0.65;
  const oy = Math.max(proj.pelvis.y + 12 * s, proj.pawFL.y, proj.pawFR.y, proj.pawBL.y, proj.pawBR.y) + 4 * s;
  const shift = (pt) => ({ x: cx + (pt.x - ox), y: cy + (pt.y - oy), depth: pt.depth });
  const projectLocal = (pt3) => shift(proj.projectPoint(pt3));

  const L = {
    pelvis: shift(proj.pelvis),
    spine: shift(proj.spine),
    chest: shift(proj.chest),
    neck: shift(proj.neck),
    head: shift(proj.head),
    earL: shift(proj.earL),
    earR: shift(proj.earR),
    shoulderFL: shift(proj.shoulderFL),
    shoulderFR: shift(proj.shoulderFR),
    pawFL: shift(proj.pawFL),
    pawFR: shift(proj.pawFR),
    hipBL: shift(proj.hipBL),
    hipBR: shift(proj.hipBR),
    pawBL: shift(proj.pawBL),
    pawBR: shift(proj.pawBR),
    tail: proj.tail.map(shift),
  };

  const plump = proj.pose.sitPlump || 0;
  const headFrame = computeHeadFrame(proj);
  const sideAmt = Math.abs(Math.cos(proj.yaw));
  const facingDir = Math.cos(proj.yaw) >= 0 ? 1 : -1;
  const jawOpen = proj.pose.jawOpen || 0;
  const useSideCarvedMouth = sideAmt > 0.55 && jawOpen > 0.14;

  // --- Pass 1：離屏融合成 18 骨有機剪影（含毛茸茸／蓬鬆長毛外輪廓毛簇！） ---
  if (usePaint) {
    composePaintedSilhouette(
      off,
      paintDoc,
      L,
      proj,
      coat,
      earStyle,
      headFrame,
      facingDir,
      jawOpen,
      useSideCarvedMouth,
      materialId,
      materialStrength,
    );
  } else {
    sctx.clearRect(0, 0, size, size);
    const parts = [
      {
        z: L.tail[2].depth - 2,
        draw: () => {
          drawTailRibbon(sctx, L.tail, s, proj.pose.tailPuff, coat.fur, tailFurScale);
          drawFurSilhouetteAttachments(sctx, { materialId, strength: materialStrength, L, proj, coat, earStyle, headFrame, zone: "tail" });
        },
      },
      { z: L.pawBL.depth, draw: () => capsule(sctx, L.hipBL, L.pawBL, (5.8 + plump * 1.4) * s * pawRadScale, 4.3 * s * pawRadScale, coat.fur) },
      { z: L.pawBR.depth, draw: () => capsule(sctx, L.hipBR, L.pawBR, (5.8 + plump * 1.4) * s * pawRadScale, 4.3 * s * pawRadScale, coat.fur) },
      { z: L.pelvis.depth, draw: () => capsule(sctx, L.pelvis, L.spine, (12.2 + plump * 3.0) * s * roundness, (11.5 + plump * 1.4) * s * roundness, coat.fur) },
      { z: L.chest.depth, draw: () => capsule(sctx, L.spine, L.chest, (11.5 + plump * 1.2) * s * roundness, (11.8 + plump * 0.6) * s * roundness, coat.fur) },
      {
        z: L.neck.depth,
        draw: () => {
          capsule(sctx, L.chest, L.head, 9.8 * s * roundness, 9.6 * s, coat.fur);
          drawFurSilhouetteAttachments(sctx, { materialId, strength: materialStrength, L, proj, coat, earStyle, headFrame, zone: "body" });
        },
      },
      { z: L.pawFL.depth, draw: () => capsule(sctx, L.shoulderFL, L.pawFL, 5.2 * s * pawRadScale, 4.1 * s * pawRadScale, coat.fur) },
      { z: L.pawFR.depth, draw: () => capsule(sctx, L.shoulderFR, L.pawFR, 5.2 * s * pawRadScale, 4.1 * s * pawRadScale, coat.fur) },
      {
        z: L.head.depth + 2,
        draw: () => {
          const sinY = Math.sin(proj.yaw);
          const cosY = Math.cos(proj.yaw);
          // 正面與 3/4 側面雙耳露柔粉內耳；正側面僅讓面向鏡頭的近側耳露內耳，避免遠側耳內粉穿幫
          const showInnerL = sinY > 0.14 || (sinY > -0.06 && cosY < -0.2);
          const showInnerR = sinY > 0.14 || (sinY > -0.06 && cosY > 0.2);
          drawPlushCatEar(sctx, L.head, L.earL, s, coat.fur, earStyle, showInnerL ? coat.earInner : null);
          drawPlushCatEar(sctx, L.head, L.earR, s, coat.fur, earStyle, showInnerR ? coat.earInner : null);
          sctx.fillStyle = coat.fur;
          sctx.save();
          sctx.translate(L.head.x, L.head.y);
          sctx.rotate(headFrame.rollAngle);
          sctx.beginPath();
          sctx.ellipse(0, 0, 18.8 * s, 15.6 * s, 0, 0, Math.PI * 2);
          sctx.fill();
          sctx.restore();
          drawFurSilhouetteAttachments(sctx, { materialId, strength: materialStrength, L, proj, coat, earStyle, headFrame, zone: "head" });
        },
      },
    ];
    parts.sort((a, b) => a.z - b.z);
    for (const part of parts) part.draw();

    if (useSideCarvedMouth) {
      carveSideMouth(sctx, L.head, headFrame.rollAngle, facingDir, jawOpen, s);
    }

    sctx.save();
    sctx.globalCompositeOperation = "source-atop";
    sctx.globalAlpha = 0.82;
    const baseRimGrad = sctx.createRadialGradient(L.head.x - 5 * s, L.head.y - 13 * s, 3, L.chest.x, L.chest.y, 58 * s);
    baseRimGrad.addColorStop(0, coat.furRim);
    baseRimGrad.addColorStop(1, coat.furRimEnd);
    sctx.fillStyle = baseRimGrad;
    sctx.fillRect(0, 0, size, size);
    sctx.restore();

    drawCoatMarkings(sctx, L, proj, coat, s, time, projectLocal);
  }

  // 柔和頂光與輕盈落地體積陰影（淡化底線陰影，杜絕肚底暗環鏡像感）
  sctx.save();
  sctx.globalCompositeOperation = "source-atop";
  sctx.globalAlpha = usePaint ? 0.34 : 0.22;
  const topSheen = sctx.createRadialGradient(L.head.x - 6 * s, L.head.y - 14 * s, 3, L.chest.x, L.chest.y, 56 * s);
  topSheen.addColorStop(0, "rgba(255, 255, 255, 0.85)");
  topSheen.addColorStop(1, "rgba(255, 255, 255, 0)");
  sctx.fillStyle = topSheen;
  sctx.fillRect(0, 0, size, size);

  if (coat.furShade) {
    sctx.globalAlpha = usePaint ? 0.42 : 0.62;
    const shadeGrad = sctx.createLinearGradient(0, L.spine.y - 2 * s, 0, cy + 8 * s);
    shadeGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
    shadeGrad.addColorStop(0.68, "rgba(0, 0, 0, 0)");
    shadeGrad.addColorStop(1, coat.furShade);
    sctx.fillStyle = shadeGrad;
    sctx.fillRect(0, 0, size, size);
  }
  sctx.restore();

  // ③ 5 種毛質內部紋理疊層（short_fur / fluffy / long_fur / stardust / knit，含側面 3 字毛絨線條）
  applyMaterialOverlay(sctx, { materialId, strength: materialStrength, L, proj, coat, headFrame, size, time });

  // --- Pass 2：零陰影合成 100% 銳利實心純白刀模貼紙圖層（24 向細密包邊，完美貼合尖瓣毛流與延伸配件零鋸齒） ---
  mctx.clearRect(0, 0, size, size);
  mctx.drawImage(sc, 0, 0, size, size);
  mctx.globalCompositeOperation = "source-in";
  mctx.fillStyle = "#FFFFFF";
  mctx.fillRect(0, 0, size, size);
  mctx.globalCompositeOperation = "source-over";

  const stickerBorder = Math.max(3.4, 4.1 * s);
  const drawX = ox - cx;
  const drawY = oy - cy;

  stctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 24; i += 1) {
    const ang = (Math.PI * 2 * i) / 24;
    stctx.drawImage(mc, Math.cos(ang) * stickerBorder, Math.sin(ang) * stickerBorder, size, size);
  }
  stctx.drawImage(mc, 0, 0, size, size);

  // 將超出貓咪輪廓的配件（領結／真環繞 3D 圍巾與巾尾）一併融合進純白刀模貼紙底層，消除毛皮白割痕同時維持完整白邊貼紙感！
  if (accessory === "bow" || accessory === "scarf") {
    stctx.save();
    stctx.translate(-drawX, -drawY);
    if (accessory === "bow") {
      drawBowTie(stctx, proj, headFrame, coat, { stickerMaskOnly: true, stickerPad: stickerBorder });
    } else if (accessory === "scarf") {
      drawScarfLayer(stctx, proj, headFrame, coat, time, { layer: "both", stickerMaskOnly: true, stickerPad: stickerBorder });
    }
    stctx.restore();
  }

  ctx.save();
  if (!hideShadow) drawGroundShadow(ctx, proj, ox, oy);

  // 肉球揉捏／開花同步呼嚕暖光環（畫於活貓背後，溫潤強化同步連結感）
  if (syncMood === "bloom" || (syncMood === "squish" && (pawSync?.pressure || 0) > 0.25)) {
    const auraAlpha = syncMood === "bloom" ? 0.36 : 0.24 * Math.max(0.5, pawSync?.pressure || 0);
    const auraR = (syncMood === "bloom" ? 48 : 42) * s;
    const aura = ctx.createRadialGradient(proj.chest.x, proj.chest.y - 8 * s, 6 * s, proj.chest.x, proj.chest.y - 8 * s, auraR);
    aura.addColorStop(0, `rgba(255, 162, 194, ${auraAlpha.toFixed(3)})`);
    aura.addColorStop(0.65, `rgba(255, 220, 174, ${(auraAlpha * 0.45).toFixed(3)})`);
    aura.addColorStop(1, "rgba(255, 210, 220, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(proj.chest.x, proj.chest.y - 8 * s, auraR, 0, Math.PI * 2);
    ctx.fill();
  }

  const haloPos = computeHaloAnchor(proj, headFrame, { earStyle, materialId, time });
  const haloX = haloPos.x;
  const haloY = haloPos.y;
  if (accessory === "halo") {
    drawHaloArc(ctx, haloX, haloY, headFrame.rollAngle, s, time, coat, false);
  }

  // --- Pass 3：單次繪製純白刀模貼紙＋乾淨薄外陰影 ---
  ctx.save();
  ctx.shadowColor = "rgba(15, 27, 56, 0.18)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.drawImage(stc, drawX, drawY, size, size);
  ctx.restore();

  // 真環繞 3D 圍巾「後頸繞層」：畫在頭／胸主體之前，讓貓身與頭部自然遮擋後段環帶，徹底呈現前後立體環繞感！
  if (accessory === "scarf") {
    drawScarfLayer(ctx, proj, headFrame, coat, time, { layer: "back" });
  }

  if (coat.innerStroke) {
    mctx.clearRect(0, 0, size, size);
    mctx.drawImage(sc, 0, 0, size, size);
    mctx.globalCompositeOperation = "source-in";
    mctx.fillStyle = coat.innerStroke;
    mctx.fillRect(0, 0, size, size);
    mctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 12; i += 1) {
      const ang = (Math.PI * 2 * i) / 12;
      ctx.drawImage(mc, drawX + Math.cos(ang) * 1.25, drawY + Math.sin(ang) * 1.25, size, size);
    }
  }

  ctx.globalAlpha = showBones ? 0.84 : 1;
  ctx.drawImage(sc, drawX, drawY, size, size);
  ctx.globalAlpha = 1;

  if (effectiveCoatId === "cosmic_black" || effectiveCoatId === "cosmic" || materialId === "stardust") {
    const tip = proj.tail[proj.tail.length - 1];
    drawFourPointStar(ctx, tip.x, tip.y, 3.8 * s, coat.haloStar);
  }

  // --- 3D 球面平衡五官（6 款眼型、小粉鼻、腮紅、小嘴） ---
  const eyeGeom = computeBalancedEyeGeometry(proj, headFrame, useSideCarvedMouth);
  const { left: eyeL, right: eyeR, faceRoll } = eyeGeom;
  const eyeLVis = eyeL.visible;
  const eyeRVis = eyeR.visible;
  const isCosmicRingEye = coat.id === "cosmic_black";
  const em = syncMood === "squish" || syncMood === "bloom" ? "happy" : syncMood === "claw" ? "normal" : proj.pose.eyeMode;

  renderSingleEye(ctx, eyeL, { faceStyle, faceRoll, em, s, coat, isCosmicRingEye, accessory, time, lookAngle });
  renderSingleEye(ctx, eyeR, { faceStyle, faceRoll, em, s, coat, isCosmicRingEye, accessory, time, lookAngle });

  // 眼鏡查庫鼻樑橫桿（酷墨鏡配件則交由下方 drawSunglasses 完整繪製）
  if (em === "glasses" && eyeLVis && eyeRVis) {
    ctx.strokeStyle = "#38BDF8";
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.moveTo((eyeL.x + eyeR.x) * 0.5 - 2.3 * s, (eyeL.y + eyeR.y) * 0.5);
    ctx.lineTo((eyeL.x + eyeR.x) * 0.5 + 2.3 * s, (eyeL.y + eyeR.y) * 0.5);
    ctx.stroke();
  }

  const downX = -Math.sin(faceRoll);
  const downY = Math.cos(faceRoll);
  const rightX = Math.cos(faceRoll);
  const rightY = Math.sin(faceRoll);

  // 可愛小粉鼻／立體貓鼻頭
  if (faceStyle !== "ditto" && !isCosmicRingEye && !useSideCarvedMouth && coat.nose && eyeLVis && eyeRVis) {
    const nx = (eyeL.x + eyeR.x) * 0.5 + downX * 2.5 * s;
    const ny = (eyeL.y + eyeR.y) * 0.5 + downY * 2.5 * s;
    ctx.save();
    ctx.translate(nx, ny);
    ctx.rotate(faceRoll);
    ctx.fillStyle = coat.nose;
    ctx.beginPath();
    ctx.moveTo(-1.75 * s, -0.65 * s);
    ctx.lineTo(1.75 * s, -0.65 * s);
    ctx.quadraticCurveTo(0, 1.75 * s, -1.75 * s, -0.65 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const showBlush = Boolean(proj.pose.blush || syncMood === "squish" || syncMood === "bloom");
  if (showBlush && coat.blush && eyeLVis && eyeRVis) {
    ctx.save();
    ctx.fillStyle = coat.blush;
    for (const [ep, dir] of [[eyeL, -1], [eyeR, 1]]) {
      ctx.save();
      ctx.translate(ep.x + rightX * dir * 3.5 * s + downX * 3.5 * s, ep.y + rightY * dir * 3.5 * s + downY * 3.5 * s);
      ctx.rotate(faceRoll);
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.8 * s * ep.wScale, 1.55 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  if (useSideCarvedMouth && proj.pose.mouthMode === "chomp" && jawOpen > 0.35) {
    ctx.save();
    ctx.translate(proj.head.x, proj.head.y);
    ctx.rotate(headFrame.rollAngle);
    ctx.scale(facingDir, 1);
    const fx = 16.4 * s;
    const fy = (6.6 - jawOpen * 0.3) * s;
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(fx - 1.0 * s, fy);
    ctx.lineTo(fx + 1.0 * s, fy);
    ctx.lineTo(fx, fy + (1.7 + jawOpen * 0.4) * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const head3 = proj.pose.head;
  const mouth3 = { x: head3.x + 11.4, y: head3.y + 5.2, z: 0 };
  const mouthP = proj.projectPoint(mouth3);
  const mm = syncMood === "squish" || syncMood === "bloom" ? "smile" : syncMood === "claw" ? "closed" : proj.pose.mouthMode;
  const mouthVisible = !useSideCarvedMouth && mouthP.depth >= proj.head.depth + 0.5;
  const useDittoDefaultMouth = faceStyle === "ditto" && (mm === "closed" || mm === "smile");

  if (mouthVisible && (useDittoDefaultMouth || mm !== "closed")) {
    const mVis = Math.min(1, Math.max(0.55, (mouthP.depth - proj.head.depth + 2.5) / 13));
    let mx = mouthP.x;
    let my = mouthP.y;
    if (eyeLVis && eyeRVis) {
      mx = (eyeL.x + eyeR.x) * 0.5 + downX * 4.6 * s;
      my = (eyeL.y + eyeR.y) * 0.5 + downY * 4.6 * s;
    } else {
      mx = proj.head.x + (mouthP.x - proj.head.x) * 0.78;
      my = mouthP.y + 0.6 * s;
    }

    const mouthStroke = isCosmicRingEye ? coat.eyeStroke : coat.pupil;
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(faceRoll);

    if (useDittoDefaultMouth) {
      ctx.strokeStyle = mouthStroke;
      ctx.lineWidth = 1.6 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4.3 * s * mVis, -0.4 * s);
      ctx.quadraticCurveTo(0, 2.5 * s, 4.3 * s * mVis, -0.4 * s);
      ctx.stroke();
    } else if (mm === "yawn") {
      ctx.fillStyle = coat.mouthDark;
      ctx.beginPath();
      ctx.ellipse(0, 1.8 * s, 3.1 * s * mVis, 3.9 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = coat.mouthFill;
      ctx.beginPath();
      ctx.ellipse(0, 3.0 * s, 1.85 * s * mVis, 1.45 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mm === "meow") {
      ctx.fillStyle = coat.mouthDark;
      ctx.beginPath();
      ctx.ellipse(0, 1.75 * s, 1.85 * s * mVis, 1.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = coat.mouthFill;
      ctx.beginPath();
      ctx.ellipse(0, 2.2 * s, 1.15 * s * mVis, 0.78 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      drawCatW(ctx, 3.5 * s * mVis, 1.75 * s, mouthStroke, 1.35 * s);
    } else if (mm === "chomp") {
      ctx.fillStyle = coat.mouthDark;
      ctx.beginPath();
      ctx.ellipse(0, 1.6 * s, 2.8 * s * mVis, 2.15 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      for (const side of [-1, 1]) {
        const fx = side * 1.35 * s * mVis;
        ctx.beginPath();
        ctx.moveTo(fx - 0.68 * s * mVis, 0.1 * s);
        ctx.lineTo(fx + 0.68 * s * mVis, 0.1 * s);
        ctx.lineTo(fx, 1.75 * s);
        ctx.closePath();
        ctx.fill();
      }
      drawCatW(ctx, 3.6 * s * mVis, 1.5 * s, mouthStroke, 1.35 * s);
    } else if (mm === "gasp") {
      ctx.strokeStyle = mouthStroke;
      ctx.fillStyle = coat.mouthDark;
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0.8 * s, 1.35 * s * mVis, 1.65 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mm === "smile") {
      drawCatW(ctx, 3.5 * s * mVis, 1.8 * s, mouthStroke, 1.4 * s);
    }
    ctx.restore();
  }

  // 酷墨鏡配件（統一繪製於五官後、鼻橋自然跨越小粉鼻上方，背面自動隱藏）
  if (accessory === "glasses" && em !== "glasses") {
    drawSunglasses(ctx, eyeL, eyeR, faceRoll, proj, headFrame, coat);
  }

  if (accessory === "halo") {
    drawHaloArc(ctx, haloX, haloY, headFrame.rollAngle, s, time, coat, true);
  } else if (accessory === "bow") {
    drawBowTie(ctx, proj, headFrame, coat);
  } else if (accessory === "scarf") {
    drawScarfLayer(ctx, proj, headFrame, coat, time, { layer: "front" });
  }

  if (showBones) {
    const segs = [
      [proj.pelvis, proj.spine, "#FBBF24"], [proj.spine, proj.chest, "#FBBF24"], [proj.chest, proj.neck, "#FBBF24"],
      [proj.neck, proj.head, "#34D399"], [proj.head, proj.earL, "#34D399"], [proj.head, proj.earR, "#34D399"],
      [proj.chest, proj.shoulderFL, "#FB7185"], [proj.shoulderFL, proj.pawFL, "#FB7185"],
      [proj.chest, proj.shoulderFR, "#38BDF8"], [proj.shoulderFR, proj.pawFR, "#38BDF8"],
      [proj.pelvis, proj.hipBL, "#F472B6"], [proj.hipBL, proj.pawBL, "#F472B6"],
      [proj.pelvis, proj.hipBR, "#22D3EE"], [proj.hipBR, proj.pawBR, "#22D3EE"],
      [proj.pelvis, proj.tail[0], "#C084FC"], [proj.tail[0], proj.tail[1], "#C084FC"],
      [proj.tail[1], proj.tail[2], "#C084FC"], [proj.tail[2], proj.tail[3], "#C084FC"], [proj.tail[3], proj.tail[4], "#C084FC"],
    ];
    ctx.lineCap = "round";
    for (const [a, b, col] of segs) {
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.3, 1.7 * s);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    const joints = [
      [proj.pelvis, "#FBBF24"], [proj.spine, "#FBBF24"], [proj.chest, "#FBBF24"],
      [proj.neck, "#34D399"], [proj.head, "#34D399"], [proj.earL, "#34D399"], [proj.earR, "#34D399"],
      [proj.shoulderFL, "#FB7185"], [proj.pawFL, "#FB7185"], [proj.shoulderFR, "#38BDF8"], [proj.pawFR, "#38BDF8"],
      [proj.hipBL, "#F472B6"], [proj.pawBL, "#F472B6"], [proj.hipBR, "#22D3EE"], [proj.pawBR, "#22D3EE"],
      ...proj.tail.map((pt) => [pt, "#C084FC"]),
    ];
    for (const [j, col] of joints) {
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(j.x, j.y, Math.max(1.7, 2.2 * s), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

// --- 互動道具與前後分層紙箱渲染 ---

function drawYarn(ctx, yarn) {
  if (!yarn) return;
  ctx.save();
  ctx.translate(yarn.x, yarn.y);
  ctx.rotate(yarn.angle);
  ctx.fillStyle = "rgba(15, 27, 56, 0.14)";
  ctx.beginPath();
  ctx.ellipse(0, yarn.r + 3, yarn.r * 0.9, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#FFF038";
  ctx.strokeStyle = "#0B4DFF";
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(0, 0, yarn.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(-2, -1, yarn.r * 0.72, -0.6, 2.2);
  ctx.moveTo(-yarn.r * 0.65, 3);
  ctx.quadraticCurveTo(0, -5, yarn.r * 0.7, 2);
  ctx.moveTo(-4, -yarn.r * 0.75);
  ctx.quadraticCurveTo(4, 0, -2, yarn.r * 0.75);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(yarn.r - 1, 2);
  ctx.quadraticCurveTo(yarn.r + 9, 9, yarn.r + 14, 3);
  ctx.stroke();
  ctx.restore();
}

function drawTokenChip(ctx, chip) {
  if (!chip) return;
  ctx.save();
  ctx.translate(chip.x, chip.y);
  const text = chip.label.slice(0, 14);
  ctx.font = "700 11.5px ui-monospace, Consolas, monospace";
  const w = Math.max(82, ctx.measureText(text).width + 22);
  ctx.fillStyle = "#FFF038";
  ctx.strokeStyle = "#D92D20";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -13, w, 26, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#131722";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 0, 0.5);
  ctx.restore();
}

function drawButterfly(ctx, bfly, time) {
  if (!bfly) return;
  const height = Math.max(8, bfly.groundY - bfly.y);
  const shadowScale = Math.max(0.38, 1 - height / 190);

  ctx.save();
  ctx.translate(bfly.x, bfly.groundY + 2);
  ctx.scale(1, 0.36);
  const sh = ctx.createRadialGradient(0, 0, 1, 0, 0, 15 * shadowScale);
  sh.addColorStop(0, `rgba(11, 77, 255, ${(0.22 * shadowScale).toFixed(3)})`);
  sh.addColorStop(1, "rgba(11, 77, 255, 0)");
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(0, 0, 15 * shadowScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const flap = Math.abs(Math.sin(time * 16));
  const wingW = 7 + flap * 8;
  ctx.save();
  ctx.translate(bfly.x, bfly.y);
  ctx.rotate(Math.sin(time * 4.2) * 0.2);

  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.fillStyle = "rgba(11, 77, 255, 0.82)";
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(wingW * 0.58, -3.5, wingW * 0.62, 6.4, -0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#FFF038";
    ctx.beginPath();
    ctx.ellipse(wingW * 0.45, 3.2, wingW * 0.42, 4.2, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = "#0F1B38";
  ctx.beginPath();
  ctx.ellipse(0, 0, 2.2, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function isCatInsideBoxLayer(cat) {
  const b = cat?.box;
  if (!b) return false;
  return Boolean(cat.inBox || b.phase === "inside" || (b.phase === "jumping" && b.jumpT >= 0.56));
}

function applyBoxInteriorClip(ctx, box) {
  if (!box) return;
  const sx = box.sx || 1;
  const sy = box.sy || 1;
  const w = box.w * sx;
  const h = box.h * sy;
  const rimY = box.y - h * 0.68;
  const floorSafeY = box.y - Math.max(8, h * 0.14);
  const halfTop = w * 0.48;
  const halfBot = w * 0.42;

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(ctx.canvas.width, 0);
  ctx.lineTo(ctx.canvas.width, rimY);
  ctx.lineTo(box.x + halfTop, rimY);
  ctx.lineTo(box.x + halfBot, floorSafeY);
  ctx.lineTo(box.x - halfBot, floorSafeY);
  ctx.lineTo(box.x - halfTop, rimY);
  ctx.lineTo(0, rimY);
  ctx.closePath();
  ctx.clip();
}

function drawBoxBack(ctx, box) {
  if (!box) return;
  const s = box.scale || 1;
  const sx = box.sx || 1;
  const sy = box.sy || 1;
  const w = box.w;
  const h = box.h;
  const lift = Math.max(0, (box.targetY ?? box.y) - box.y);
  const airFactor = Math.max(0.28, 1 - lift / 220);

  ctx.save();
  ctx.translate(box.x + 3 * s, (box.targetY ?? box.y) + 3 * s);
  ctx.scale(1, 0.23);
  const shR = w * 0.68 * (0.94 + (1 - airFactor) * 0.25);
  const sh = ctx.createRadialGradient(0, 0, shR * 0.14, 0, 0, shR);
  sh.addColorStop(0, `rgba(12, 24, 56, ${(0.28 * airFactor).toFixed(3)})`);
  sh.addColorStop(0.6, `rgba(15, 27, 56, ${(0.11 * airFactor).toFixed(3)})`);
  sh.addColorStop(1, "rgba(15, 27, 56, 0)");
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(0, 0, shR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(box.x, box.y);
  ctx.scale(sx, sy);

  const halfTop = w * 0.5;
  const halfBot = w * 0.44;
  const topY = -h;
  const rimY = -h * 0.66;
  const backFlapH = h * 0.24;

  ctx.save();
  ctx.shadowColor = "rgba(15, 27, 56, 0.18)";
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = Math.max(6, 7.5 * s);
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-halfTop - 13 * s, rimY + 6 * s);
  ctx.lineTo(-halfTop, rimY - 2 * s);
  ctx.lineTo(-halfTop + 4 * s, topY - backFlapH);
  ctx.lineTo(halfTop - 4 * s, topY - backFlapH);
  ctx.lineTo(halfTop, rimY - 2 * s);
  ctx.lineTo(halfTop + 13 * s, rimY + 6 * s);
  ctx.lineTo(halfTop + 8 * s, rimY + 17 * s);
  ctx.lineTo(halfBot, 0);
  ctx.lineTo(-halfBot, 0);
  ctx.lineTo(-halfTop - 8 * s, rimY + 17 * s);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();

  const flapGrad = ctx.createLinearGradient(0, topY - backFlapH, 0, topY);
  flapGrad.addColorStop(0, "#F0CE9D");
  flapGrad.addColorStop(1, "#D8AA72");
  ctx.fillStyle = flapGrad;
  ctx.strokeStyle = "#5B3B1A";
  ctx.lineWidth = 1.5 * s;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-halfTop + 2 * s, topY);
  ctx.lineTo(-halfTop + 6 * s, topY - backFlapH);
  ctx.lineTo(halfTop - 6 * s, topY - backFlapH);
  ctx.lineTo(halfTop - 2 * s, topY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const innerGrad = ctx.createLinearGradient(0, topY, 0, 0);
  innerGrad.addColorStop(0, "#9A6C3C");
  innerGrad.addColorStop(0.55, "#6E4924");
  innerGrad.addColorStop(1, "#4E3217");
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.moveTo(-halfTop + 1 * s, topY);
  ctx.lineTo(halfTop - 1 * s, topY);
  ctx.lineTo(halfBot, 0);
  ctx.lineTo(-halfBot, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "rgba(42, 24, 9, 0.35)";
  ctx.lineWidth = 1.1 * s;
  ctx.beginPath();
  ctx.moveTo(-halfTop + 11 * s, topY);
  ctx.lineTo(-halfBot + 9 * s, rimY + 10 * s);
  ctx.moveTo(halfTop - 11 * s, topY);
  ctx.lineTo(halfBot - 9 * s, rimY + 10 * s);
  ctx.stroke();

  ctx.restore();
}

function drawBoxFront(ctx, box, coatOrAppearance = null, showRimPaws = false) {
  if (!box) return;
  const s = box.scale || 1;
  const sx = box.sx || 1;
  const sy = box.sy || 1;
  const w = box.w;
  const h = box.h;

  ctx.save();
  ctx.translate(box.x, box.y);
  ctx.scale(sx, sy);

  const halfTop = w * 0.5;
  const halfBot = w * 0.44;
  const rimY = -h * 0.66;
  const frontH = -rimY;

  ctx.strokeStyle = "#5B3B1A";
  ctx.lineWidth = 1.5 * s;
  ctx.lineJoin = "round";
  for (const dir of [-1, 1]) {
    ctx.fillStyle = dir < 0 ? "#EBC694" : "#DCAD73";
    ctx.beginPath();
    ctx.moveTo(dir * halfTop, rimY + 1 * s);
    ctx.lineTo(dir * (halfTop + 13 * s), rimY + 7 * s);
    ctx.lineTo(dir * (halfTop + 8 * s), rimY + 18 * s);
    ctx.lineTo(dir * (halfTop - 2 * s), rimY + 12 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const frontGrad = ctx.createLinearGradient(-halfTop, rimY, halfBot, 0);
  frontGrad.addColorStop(0, "#EFC893");
  frontGrad.addColorStop(0.55, "#DFAF75");
  frontGrad.addColorStop(1, "#C79256");
  ctx.fillStyle = frontGrad;
  ctx.beginPath();
  ctx.moveTo(-halfTop, rimY);
  ctx.lineTo(halfTop, rimY);
  ctx.lineTo(halfBot, 0);
  ctx.lineTo(-halfBot, 0);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.strokeStyle = "rgba(105, 65, 25, 0.065)";
  ctx.lineWidth = 1;
  for (let gx = -halfTop + 6; gx < halfTop; gx += 6.5 * s) {
    ctx.beginPath();
    ctx.moveTo(gx, rimY);
    ctx.lineTo(gx * 0.88, 0);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255, 250, 236, 0.55)";
  ctx.fillRect(-halfTop, rimY, w, 2.4 * s);
  ctx.restore();

  ctx.strokeStyle = "#5B3B1A";
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.moveTo(-halfTop, rimY);
  ctx.lineTo(halfTop, rimY);
  ctx.lineTo(halfBot, 0);
  ctx.lineTo(-halfBot, 0);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 240, 56, 0.88)";
  ctx.strokeStyle = "rgba(180, 148, 12, 0.45)";
  ctx.lineWidth = 0.9 * s;
  ctx.beginPath();
  ctx.roundRect(-17 * s, rimY - 1 * s, 34 * s, 9.5 * s, 2 * s);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#5B3B1A";
  ctx.font = `800 ${Math.max(8, Math.round(9.5 * s))}px ui-monospace, Consolas, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("MEOW BOX", 0, -frontH * 0.44);

  if (showRimPaws) {
    const coat = coatOrAppearance ? resolveCoat(coatOrAppearance) : resolveCoat("jerry_blue");
    const pawFill = coat.pattern === "tuxedo" || coat.pattern === "ginger_tabby" ? coat.secondary : coat.fur;
    for (const px of [-24 * s, 24 * s]) {
      ctx.save();
      ctx.translate(px, rimY + 1.5 * s);
      ctx.fillStyle = "rgba(91, 59, 26, 0.24)";
      ctx.beginPath();
      ctx.ellipse(0, 4.4 * s, 6.2 * s, 2.3 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pawFill;
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0.5 * s, 6.2 * s, 4.6 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fill();
      if (coat.innerStroke) {
        ctx.strokeStyle = coat.innerStroke;
        ctx.lineWidth = 1.15 * s;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

function drawCatBubbleAndParticles(ctx, cat, proj, appearance = null) {
  if (cat.meowTimer > 0 && cat.meowBubble) {
    const label = String(cat.meowBubble).trim();
    const isMicroSymbol = label.length <= 2;
    ctx.save();
    ctx.font = isMicroSymbol ? "700 13px system-ui, sans-serif" : "700 11px system-ui, sans-serif";
    const hf = computeHeadFrame(proj);
    const earExtra = appearance?.earStyle === "tall" ? 5 * proj.scale : 0;
    const haloExtra = appearance?.accessory === "halo" ? 13 * proj.scale : 0;
    const bubbleOffset = hf.earDist + 28 * proj.scale + earExtra + haloExtra;
    const topX = proj.head.x + hf.upX * bubbleOffset;
    const topY = proj.head.y + hf.upY * bubbleOffset;

    if (isMicroSymbol) {
      // 極簡無雜訊微符號徽章（♡ / ✦ / ♪ / ! / ?）取代囉嗦長句氣泡
      const r = 11.5;
      const bx = Math.max(r + 8, Math.min(cat.w - r - 8, topX));
      const by = Math.max(r + 8, Math.min(topY, proj.head.y - 44 * proj.scale));
      const isHeart = label.includes("♡") || label.includes("♥");
      const isAlert = label.includes("!");
      const isStar = label.includes("✦");
      ctx.fillStyle = isHeart ? "rgba(255, 242, 246, 0.94)" : isAlert ? "rgba(255, 242, 240, 0.96)" : "rgba(255, 253, 248, 0.94)";
      ctx.strokeStyle = isHeart ? "rgba(232, 92, 130, 0.48)" : isAlert ? "rgba(217, 45, 32, 0.56)" : "rgba(31, 29, 36, 0.24)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isHeart ? "#E04F76" : isAlert ? "#D92D20" : isStar ? "#D98A1C" : "#1F1D24";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, bx, by + 0.5);
    } else {
      const tw = ctx.measureText(label).width + 16;
      const bx = Math.max(tw * 0.5 + 8, Math.min(cat.w - tw * 0.5 - 8, topX));
      const by = Math.max(24, Math.min(topY, proj.head.y - 46 * proj.scale));
      ctx.fillStyle = "rgba(255, 253, 248, 0.95)";
      ctx.strokeStyle = "rgba(31, 29, 36, 0.26)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(bx - tw / 2, by - 11, tw, 22, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#1F1D24";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, bx, by + 0.5);
    }
    ctx.restore();
  } else if (cat.clip === "sleep") {
    const fy = (cat.time * 13) % 18;
    ctx.fillStyle = "rgba(11, 77, 255, 0.72)";
    ctx.font = "700 12px ui-monospace, monospace";
    ctx.fillText("z", proj.head.x + 12, proj.head.y - 14 - fy * 0.5);
    ctx.font = "700 15px ui-monospace, monospace";
    ctx.fillText("Z", proj.head.x + 21, proj.head.y - 25 - fy);
  }

  for (const pt of cat.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.translate(pt.x, pt.y);
    if (pt.kind === "crumb") {
      ctx.rotate(pt.life * 9);
      ctx.fillRect(-pt.size * 0.5, -pt.size * 0.5, pt.size, pt.size * 0.7);
    } else if (pt.kind === "star") {
      ctx.font = "700 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("✦", 0, 0);
    } else if (pt.kind === "heart") {
      ctx.font = "700 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("♥", 0, 0);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function renderStage(
  ctx,
  cat,
  { coatName = "jerry_blue", appearance = null, paintDoc = null, showBones = false, showSpotlight = true, baseScale = 1.54 } = {},
) {
  const clipMeta = CLIP_MAP[cat.clip] || CLIP_MAP.idle;
  const u = (cat.clipTime / clipMeta.duration) % 1;
  const userScale = appearance?.scale ?? 1;
  const bodyType = appearance?.bodyType ?? cat.bodyType ?? "standard";
  const proj = projectPose(cat.clip, u, cat.yaw, cat.x, cat.y, baseScale * userScale, cat.sx, cat.sy, cat.extraAirY, bodyType);

  ctx.clearRect(0, 0, cat.w, cat.h);
  ctx.save();
  if (cat.stageShake > 0.01) {
    const amp = cat.stageShake * 4.5;
    ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
  }

  if (showSpotlight) {
    ctx.save();
    ctx.translate(cat.w * 0.5, cat.h * 0.66);
    const spotRx = Math.min(220, cat.w * 0.34);
    ctx.scale(1, 60 / spotRx);
    const spotGrad = ctx.createRadialGradient(0, 0, spotRx * 0.15, 0, 0, spotRx);
    spotGrad.addColorStop(0, "rgba(255, 240, 56, 0.3)");
    spotGrad.addColorStop(0.7, "rgba(255, 240, 56, 0.14)");
    spotGrad.addColorStop(1, "rgba(255, 240, 56, 0)");
    ctx.fillStyle = spotGrad;
    ctx.beginPath();
    ctx.arc(0, 0, spotRx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawYarn(ctx, cat.yarn);

  const behindFront = isCatInsideBoxLayer(cat);
  if (cat.box) drawBoxBack(ctx, cat.box);
  if (cat.box && !behindFront) drawBoxFront(ctx, cat.box, appearance ?? coatName, false);

  const lookTarget = cat.butterfly
    ? { x: cat.butterfly.x, y: cat.butterfly.y }
    : cat.pointer.active
      ? { x: cat.pointer.x, y: cat.pointer.y }
      : null;
  const lookAngle = lookTarget ? Math.atan2(lookTarget.y - proj.head.y, lookTarget.x - proj.head.x) : null;

  ctx.save();
  if (cat.box && behindFront) applyBoxInteriorClip(ctx, cat.box);
  drawCosmicCat(ctx, proj, {
    coatName,
    appearance,
    paintDoc,
    showBones,
    hideShadow: Boolean(cat.inBox),
    time: cat.time,
    lookAngle,
  });
  ctx.restore();

  if (cat.box && behindFront) drawBoxFront(ctx, cat.box, appearance ?? coatName, Boolean(cat.inBox));
  drawButterfly(ctx, cat.butterfly, cat.time);
  drawTokenChip(ctx, cat.tokenChip);
  drawCatBubbleAndParticles(ctx, cat, proj, appearance);

  ctx.restore();
  return proj;
}

__exp["COATS"] = COATS;
__exp["computeBalancedEyeGeometry"] = computeBalancedEyeGeometry;
__exp["computeAccessoryMetrics"] = computeAccessoryMetrics;
__exp["drawCosmicCat"] = drawCosmicCat;
__exp["drawYarn"] = drawYarn;
__exp["drawTokenChip"] = drawTokenChip;
__exp["drawButterfly"] = drawButterfly;
__exp["isCatInsideBoxLayer"] = isCatInsideBoxLayer;
__exp["applyBoxInteriorClip"] = applyBoxInteriorClip;
__exp["drawBoxBack"] = drawBoxBack;
__exp["drawBoxFront"] = drawBoxFront;
__exp["drawCatBubbleAndParticles"] = drawCatBubbleAndParticles;
__exp["renderStage"] = renderStage;

},
"src/core/pawAssets.js": function (__exp, __req) {
// 管什麼：候選 B 真實高清貓肉掌去背三層離線素材包（furLayer 中性立體白毛＋5 顆獨立肉球微顆粒明暗遮罩 beanLayers＋細毛壓邊 furOverhang），100% 離線內嵌零外部請求。
// 誰呼叫：pawRecolor.js（8 花色＋自訂塗裝離屏立體換色）與 pawPad.js（肉球解剖座標與探爪基準點）。
// 關鍵數值：PAW_ASSET_SIZE = 512；由 tools/build_paw_assets.py 從 tools/assets/chubby_kitten_paw_beans.jpg 自動產生，請勿手改 Base64。

const PAW_ASSET_SIZE = 512;
const PAW_BOUNDS = {"minX": 80, "minY": 57, "maxX": 438, "maxY": 480, "cx": 258.87, "cy": 285.97};
const PAW_FUR_LAYER_URI = "data:image/webp;base64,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";
const PAW_FUR_OVERHANG = {"x": 110, "y": 105, "w": 295, "h": 258, "dataUri": "data:image/webp;base64,UklGRiZgAABXRUJQVlA4TBpgAAAvJkFAEE1AjCQ5blP78DkfkX/AOBxgRRDR/wlA+4OXQfc70lhIGv8goAgJOKTqteM/IiaYDE14nwMZKj6WAPBxveIMAC9jwT3+GEmttIXOJS1ItexGEmQVlACYhJS4b9suQkCVmgGbDCUAyLYhSYCnP2WH0mQbACrMShRgOd3VkzZKAqq+BswxACBzevQnj4od+BoDzaQyD8QTEZ2XfBp+qzxhkgSQMt/qiw3Yi5Q8Y86d9IP7JqTivqexBdsAVgaAKHvwPc0VxxHcZu86hHfjYb3F3/jU83sott4jsQO/7wlpB7ZJda4zZ3+kKeGEbduyt7Gl+3npg58EduwkxbVgNzOMetYjZoYRc496yEzDzczMzMx7cUGSgnBsWfTDRy88z8Cy4P+sv7n7XVWqqiQViPCA7b8qt822/dfaOHsP84yYGUwyxXZshxxwmFPm3E25NzVP7vu4m97Uu0+ZmSFNE4casGPHiUkm2bJkMc5IMxqmzXutCQDK//fAP+z/Xe7/HfOVqMJYe078mcDvdv++4L8UbRzB9Qda7/73yDfaBPVlSMFSnqqV01Z/HvzU7n9rCzzRqdvQ2wajP7Ul9x+t/98br8QTB9/XFWFjKerBtH3apcqYUtz4/s1IjLsPTB7usXehLshR8m5EP/1z2/53xbeGOPSzF41T3H7ZDKTicFUPp3yaKzusYeICY/u3Gz1bPEKP94Xe9ILZFpVY8VrqHPjQ+ae6/lzD/374euurJvwKpJxqKHMI3Pu2sT0OuwqW/aqBDeBR/Y3Nf+3O6DR7utTylWD1qcQnSIXe6DZ8KDY0Zu/3DWj8M/H/nfCzdV+rizg4mEumn0yEwgknzTjjcioaPBlSjVwxEU+74Gj+chdHAjPYwUg5VJMRLX89biBoGkOeKSpuOEmKSWp0dGvG91db/nfAa/2m+Wf0yHCjv8hUGqKOclLEGfM2xuU+aaVCjqWQUj0DhddyI4lar4aA3dNt9Ndct9LZJMSG3/AqOVORKMk6GgtJ5jwLwuiG6JXWv9iw6yULIY4nJhjDnKoD268QHhaY117RxEg1ICcCiKqYeTQ42svCwfWV6Aj+fKP4fC4kMSLNYSlZ5LXuVOIVUcLqMCcWMdBJZ50NHWRLqBpIQQyzv0sx2em+Fo0aODaSkDCLMR+WGMU0jMQTY/hERfV2gTWOBArrMUuF/lXXP5DEiOcb/dumHH0xufpcVPv3+kk/OWS1S0Ff63WxUzmkNCQcLWOTxAnk2ekL1BSB/d0lVk18h3u1XXerlmE9Ksm2h/rr8ZrkgpYUI6Zy5DXNAsryIGAQAZmBS1Uz2L5mbjcfFT/qdaOWt+ovNqqY9qYKc77k9WgNyVQ07WwpwxKQCNGKJTY1TgCCHESpRZtrCvurcbodJd72x43Ct6sJihCjMZJIWI8LxKYM0aB/EoxkCo7IIqJCEwXNBt1FGjhHTAgr/mJ/KqV0eyZ5mwj5qh7UHSJ1p6VkmskrZrGmqmKTEQngk44OpoBCgGTBGGxNFCYEs9vQPr+YUP1+sVhnspsJJD3VqIVdqjFqgtkmjq3IA6L9A4crXCKDiGbFCJNsb1kucQydFZa6Y/1yvOTn+sVoKF+T2BrCH4Ix9+jhmI4cKiHljc1kSPY6rAw7EoNK+Og+tlAgA7A09ijY30t6KBviE2zNdyfFXy+7jLyLAQsNqyHnHuumw1SskRTFoCbskWUPmblYSQUlTIA8AGG4iAd50PlCw4GgaNKC7nNJdQ99V0VI6q716pYoVpS0YZqVx6/gWsy0IEafDGVQQM53D+kDBgAbdOJwnEMFX4glZ9UDmFhkBEi2Bq36i7w8uSFVm/Jf69+5tMM26vr+6vCmHR7m4mUuOpLYDmp0QGeOymU44oigCMg5ix8O5SKWmskbUptLa11QJUxapda/kTK28ROHtgL5UAtVtLLeXximKEu6YTUHCnh6CrAAF0544khItlgQhR2sjTYwNQfehsxQmGunk8v2RH3HYiObcNndX47LGQbnfU1IwS3Yus7KUEQhE0XAM1Us2coFF9WRq585n2WTqt1891pS3DbFG7eRtuHvkqPKSX37cM0r7K3liv8O4ELQfMm5Q7BQpoLETnykSxK5mafe7C/bnYkilKq+sFP1me/AzaySUNHCoN71Btu1VQesLCwQURQBl2VJM4IEEBYxVk5XoQ2WNTWu+okNix9W4Zv7p1pUQEzO6Lhn4a86UgkW4FrnQrIZhDALlr3rUo+N3Z0NZn9R9WpfM+/Fr9+7OxXBuAGLXML2xSHHCEw0vFlASVCDTlQswFWZZQwWvAhCBXKkva7a9c60oeVpAy7eFDZsWDf3s7KRrqqyWQHJ114hUHCJJ5LMntN0pfS6cYojFvqV6SMHd68Xd6WkuBjnYdgewwsik7VPFCo4okpRhrI0AVxjYAQgCOISQZ5iGxWvP27zujxM3dTfRIw3rPeTaLXtTFDLN1ky+QcMYLTNOnOFnVBUKUQt/eXmii/tRgqFdTFICNdtj5EUIpapgdKlHcCKCoIGuN4Og0Y1cSBZizZqwiaoPMOcQjdURkQJlmnVXcArLd9oge5yjgiGthNvNU/jBivrl3WDaQOjvTsR8qSiUu7jZWUng0gSiVUuwB3R7+frZ2CKas5R/0H1WDHC49ZdxW7kZ/oUDIZWVDPPxjWQm7nwLrPn+5HTtvV2a/W+4sFU/hiXd6CvtqZrfJknTR0bxoauTQfkhV8zQIAbBb3LOSfGheRaegusixK6iZ/YrstGqT8Aj5RA8lYmDkYkSWcYMlVdUldfLJxxeffR/Hy/awlrRHUTewxXMYnICmkQFAPYQovPGM4kTP2qLdWQuj4kJ5vLHdr/AxNubcCWitUpva74wJg4GO2qd5wd9YVdh2CYNv7Db5mmurcMmwjTxIiLqmIIAWwlMepSzNsDoKhS8Pr+bk4JYSxe5lmdgr0t+Q4ESNl1PCqmpTzcn1UqlnebVLN+5Juv2iHVEjNdCtQTX0YAAJy3lNGwrv2iwKnd2LguJFMpVsVQrTYeKWCbLTjJl1zD5GE1julK2mkUGzfAWN/wu+6FopU4bSurLzOCJEzeVtgl/4Gf46SUZ9J1fd7SMhekBsGaAlu1RMISU8XMcPt8/1LVFvM7DBYN2JAYxqnUsOaczAvyRJWhkqWkrcnJsj1mu/LpmGCkr+cfCvw8vKohFFkYckS2KkcwOKGgalMpITmMIbu7OAtThZPcJBN8YiRF15bHxLOtEGB7k60YEXkdeirMhWtBUfuGrBrQ7SCwQfOWMxRsNFy32+rcD+/bi+8suGQsJG2t2mRDyW3MihPoEuSFFwJgmxWfiv6qbmNgp5Dr+AUg1nBJt8Gvyqm8ddmAt6x3cne1rQjFNYV2lXTd5KigiWuadWi/RYwaC7qoYgO2OlZ1tx0kF2QKagtzV0OeEMw4BkGIVA3N2y+QRCXGCZ5r/uhn2pXdBOrHxkE10RBPlaQEe6BlUDCMj7crl4fAx3OoSDIRjlztRTbayRDNHbQ32nAeI0xtkGMYS8vZZ1HaSZKQNBWcPS0GG2wy6aktGsgwAFvuBoubZd6GCzFqDFdCGewmj6jphBXtRXQUIIU3wdmFstGEy8h+A+Z3kbrV9cAPnLJONBrI+84nSOG89cU3oOpCBcIjfaXPBJKCqtoxrCK7nsvjjHZUhc6fmn9YDGJjBvnd4+c8yjB+TqYrYIyLEKjT2U0S2O0L9yqikkVDdITWq/xNDLsCqh+KhVSwlWiPZG1u8prV3vadmOlOSBml3SO3z/MlJZg2t1c00N60IAojWNt31pr8aVmKwSkt9zsu90ejwpuort/8pj2j2loNdCQZNtL9lSFlKnUHFZ2Mws7x6ubJQNFbHHS7/XprgRJVTrCC8/ZvOqJsGCPFSApJ5FJ/7SAHGZIl1bPxlLB6ZwFG6yHQwhwEmHt3V3VhHsqO8dVWGvpu+x45eQ46aGNYX7LvFDuCE2FgU63eixZfHap/d+Qy3KaGhmTIqDVfIGdN8ngjgJ11lv2K1g/Hsf1GXN0xfrqFdogwnIqTqURmVhrRLDqjEeTQ0uZme1Jj5LoNr13iT8a7nF9HQYcTIDfdtecfUdYAZ9VeH4SgKwWZwW7xtTqWumzMsyIFBR4PxEqgcN8BxqiKnk3F6Bce7gZdAmspG5bZvPv+/pO6ep4aE6w3U5vJOLe4NxW7DGC3RECCAVGjuOq4hQS6ohAIyYobhWQ0066yKvHAsvxPhZ6VVSEoSbF9h1/vNzbLjo4px6oA8algeuvB5dRO8ZXWEB0i3FM/oUeMxHRtwSYOIHwe5Uc9Kopc9tEORGLv/9r6LC6QNRnWDc3PyHDdxI4KVFQtJ797/9ETbd0u8dWmHtO2oWVztntlMysq02B8VxhBeaR3QRneUgN2qwRR12nPwuokHKe7n/HG3lMWQRtV7gwyVTXlVw0vBWlwh1DxjRUCZz9dZyWNmtggUISSBTyW3FJ/tX/N7jOb2EPOPxV5RpZ8lxaNrCr0xu/zuEssjaev8IUf+4MLqa7d4fUekVVbrDGJbBGZSAOCpVTBIDBHI8hrcaWfVl2hZMNIP0tbE6Lo4Tf60weM48YFVZKBK3em8Pqnq5l7gzsDrm92KFf7yuzpXmFW2aAwlSkmE8BYK1aBLsWUbg52ApF84FnTIOikY691+d8itmhc+TR14GiWmh/Uu8qR5NkZss8JFywE1kd6BTZgY4opADIaWGD6sm1V7ST6tX4NuWeFUsT7n97kbMD5HBmZ1ykPkcTkG0Kx5wu37wqblmKTHtDxbvT8eSKAXCAGkDzeI28PQjAgVX9uSGHjWctyPX/YZauFzwUdGpmBgPpkUIrt66vnVxvYFdjtHTFQ3j8c59L7gKxZoWSP6HXZxKHrbhjxaqhG9lkLaUrLMOZtrI6DjoxRsDeKDrQXho3yUWr8UvNu8JWYqUsk4vZkWHQWLECGlfOIsm2wXaYjZcTQXEAfPOOFXrtk2aLl/neIAEYOC0VjJqFXEk0b3SyWdgOsE0655seCE/HOhHIGzaNe0cTOtpgmf6msi/qcf0bS09nZzsVdclW5XhgaWU7ISKau3Bck7woO2b0boGezkKrUq7sVlwoggEwAe1TvKEnSd6FtczRtOPc0mH+VcEFXUDN8pfsji/eeXzjGBhosDvTLtkffH2Pr/G4wmKhPzZOnUSclKDlnQhqNao3IVAWryTjrqst2/rb+yvkLuf+azTkHJZ4yxZe+OTsQllEcWxYr5sK6+Jq/ddMr5Uc8u8BX2uCGV3cNL26+yXrOOSuW8Kh6b7Fps0xOitk2EzYNB/99zK5Qyf/JTTl73Ykm2L3YXzmfy6MXZJrEkapSVW5DPewCpkX1RKa/tPxZP9fmADnPEAHsMb2G3+FUHxlhxvb601gxzecrLpA8L7rtrWovwDp5avNzWXjx+cSNz8pMVbfZ1p5Zz0UbpR3glYYhn0jIKFdMEdUmIGdQMvOYX5eKCNTZTVastvq3N4vFx09/W9Z/Juh2LbMNll7rKtwhTbqJfzQ+Bj9qGvvZfk2p+415BwRiUze6HalEfu1SkHPOoKN6PaDjts4eKO/TnZpd2TYMM6bc5iT6oAfV34G10mU3jFiPc84lM2FGNZT8SphL6/Wt9cHGmvXuAFhRTErY7exmSFUwOWfgPOq3orbLbLK3hPnub2W95XWi7u7Us3E0N6e9hf4kDBt69vCRg8+ZQBGo4i6qJGJHJZQw5ym2PtGl6veJdwegVhMnhsvf0TVSIgLkLHhcr2O1STqTYkyeiHO6db1m9jq3Lq1faMu6t6/01mpDSWVLWnlseVzuTaJXYY0q2SGdZs7/ENH02W5xk/gXem6/oMUS2PavojPb42jlnC03rsy6rUsq1QrkiD+p3eK19SsLuraSsH7PbpbzMTJ9QKWNugi3M8GqvIGMCjQUh2Q1uPfF5s8pP2nE9duPLTbZoVpD1tY7GxSQM9SRfbOgE3BRkaPStsnJoNuVyMpojaSsTg9iYKY7S37SsQzvfSEya7uSpAw6qtxT+KoDfmGYEC+8GLr9jGSCYCDqcFgzcs75AOWRn0LIyQ7JcmcaQBuH2jMI6sJQNPUaiibaIiXV3p+Zktkjre7atQADkKdoTAkzaV45/yN8qSJM0G4/Yr4fZqB97DcGpWCyRmA7NLIVp2Sl8JRPQRrOJ3OYFKEAQLeYCot/N7slNZmyWTtQ1B085KKo5ZyBxmQB5eVVQWbXD6PeVm6/Hw7riuNCWFQMLKIAB4MNOrLOqr2K2Dasrf4vGpsTRSDNntDW8srKbt90ob2vTFD3bVl3H037GwaQcxYYkxaExlK3GA6u5HPPfxq7/TAnCjHKAZcbMZJwibkDySPXsEqSijZyhkRKK4ekYgV20DeVSvfnLBQfay/bnJPs/RIBPK1gTOSAc32sebUv935s/43Dv8F962WfSznlhW1H6jbNVjiP/Stscg04LMczqVSE/dRmrjsbiwDQFgZU3aZh+imIH05ixQOACxnG5AzNr6/2mb6EJ+hw9P620K3nY4RNE6u83P0y5IAiHV3F7j9wbyCafcr2hyrrbJ+eL5Q5arGIL319cmOE8v54sQV337r9IoExgSS1K2tnd6kpJF/L5VufiXIwNVurncqMFjk1HV209Y76cGLDGvsSkzixlLW210zFfnn33q25f41Xu3/miaA9YS8o0fsjEkQOYI6rnQhKned+U/3thzRRSRpWR01Y8y5mHKOjzagfXkm1xX7dUDxko6QtjVAoiRX2Pt7C+iUIp+OrX813ngHg6YgU5BFrtrdBuplBtgcIeiXvgBZRit9SEhtcUSpxOeeBGdNPosNNWCvvjnDyZ6fP37//uZW4gt507Fw6+76q1YcluGHcQXF/FT+1QSUGHdP7ybS+/uL5e9MPtQiwC1pimOECKjakXIgwD8iZ6Jj2uui2YtjWPexSugvGUfgeRL7INEzh0ryfHY4AYra4/297/oF8xryGANmjkoOdx8zYycqFtuXswf5f7N0JsPQDjY1UjNhu6oHYopxBxlTfG0I0V6qzHRPU/tSo4b3DTx8vabLYzJWzudPfkOK8RX/ZPbgL6YmniX0s3JKJ7KiAQOsdabl8aDBn9TtBVroTMaMCpi0tDEWLAs6jjifLTvKIQyUcpIkqPDkUF1A+qR4+ZAzYcb1/Zb63iOvGw669+0N9bLMNETNmZlQRgVJV1u0uv160/p7OnUAZRQQb4bipVywrIO+Pq7+IsttCcd170L0Xr83pIF8rkS4ZN9cW3Q60tThUGw5rcb5/+gC2EyvgCWDUVp5u+d70sDaLuJGSthOwIRoYLkkViFAeObThB2mSek0Ugi2UK+WlyQCxD27/1smSrTchc+9zlT7npshKkyF7W2/BAAWM24kx7/Mq7I/NH1QUKzsB4VS0neUeXjcRzY0tr58XtX9VhTXdLLQ/xIlaevD1x7/uyvdvSJd1+v5ItlcOh8ud05uqOsDYN1jZPrH3ceUzVT7pJ/I1/i+OW0hzxEje1nM2asqfcM65QWM6S/ZXYKZlKxBg3Fyd+vGX11cnudmwFO9/YULV9eL4VDPw4rMbz+gMWlasgzJxun+pP79eudpvuIOl/9r9X7n+c+HWEdu4OM9lHeSEDhg+5wx+TAsM6ftxKeQqPuNVc6ZMPq7EZLlgqoccThRZ+xMzM7n1hacGbnSwYSk3vDaeiiY6D11pSLtYdG7YwcHcfydf6S/0P++QVJYUYGo3sUQUzjkHc0zQad3U9RNJtXLOeGFPKO2JndZmLjWL50WtT7jRxcOz/Xn8JWPaTFf/wuQW68H8FX552zohirFJJIf4ravq/J/dl/gjjfkvbv1T2/7krWvfn/nQn9j3fMucojXMKpeKoj5vECCDjCmHyTBj/MpBOD/9quMFEYWcv7hjWE2Z/sh69U12bJ90SGuwh2nFmExzKl8+VplhDwRihGVO+q3O09qudVQu+EJ7tMq2SYcIzPaAaLm1+11/ClOPZNSeY7iKSpxQoL0QxacwIOcnaETC1Ft13MSV18oXXDjb0q/2oz8/3bIIRPfIFOF8GGe7myq3NqNWv5xxzTdrh+tQDmaTHQq9IllNH/SX6rxWC81av6E4L1rH3ucnD61/61ftsL5VM+c/GY5JISQjaKzdo/hmPAtlCkQYyZylXuybyMhrg1ZU0NQRq3hAzqDjMc5BWv5eZWLKp0Auk0PGz04+X73v3ic39oYbF1FSlYuiahhYccm+zG/eU26CG4hzpaOKGG5IdCuDSfxh76xzqk3jab67lLLC6Ma9Z3V/oJvv6KGU6d9ul2EqwmUjK+eQ6InA9n2jC/6kAwtmQ0yxCSsVXmG1hOZXum9A6RqkrLzaTQD+mMlj9ogZ25BWbdDJUb0UaUbwz5kh88CkDuaoPukx2yyExHCNrJhH9hLd+maynWWOKRMTSrWgR5tA4dnO6d6JWLQNf4qXFS0G3cEkD6fXr/Zmws7qtc7StrKI1bxGkRSMCMRo2K7X6phARgv1sMmIJK6mfErCJg0BFZJCrJMAgq8OXhsSygGFlghURAQtjOlVocPOvXjWDmhfKGLlUlxlg5pLpo5iJo9a01CSkg35MVk1kygBni1WLMbs5MnF16aPpFKkPQgYl62PpNxivc7B7/Hy7P3FnrCCYOHp3l4/FyaZ0f7qIPjEhqRo7rb+7fbNkv2hYiw7DW/Pq2HxiJTsWE6EPZD0MILEcRIihSSf5gSbfgXJF0G6EZfwK0PXlCUnSSwTmAEbFseY5iEv2i6VKqz4TljLl0520smn4Nv9edSOLZ0wyo+yFHIs+WtIPasrBmwaSB4utkf9KoNlLE8M8pzrjrk6F9VV5wImdkiQppGReKlZKMJc6zLMJLMva1Buu5VEWkSNQfJVy6SDjC35RrdHyYaMMAtJCWkWhQONeqYqsxCVWzVpn2wonkUaib4h9b0kM7kmKaECgwwyrUPJ7+Hx/Ix4/4uwdY4W5CSlkbvcpnC8oOkbTybHqD6ysojaTZUh+YlUJZMv/lVNSmJLgOQ0wypTbStbcWJyIU75a8NVBc7tYv0YZ6yomWaptUHz0wMySOEBT7CRibciCQpKVxlShixgZRu+0ZGckQ+IObaTBF7FRQ5TMSc0FRQHLUKyNCYviObA9EtDPjHiTwGfSVryfGXwWpA1HK/RhsIqonyaH8+svhyy/v7b4c14HQbg8pE92MoOs23voyfsmAaiI2Vn0R8uc4rsVETiol8eCwApof6i3VXurkZMuHD77Ga5yQ3ZWKB12hAtlJy7jqZkmwPJl+xxxSWjw4WgnIW/7K221vunOxZte/EtYCJy4hBK4egV95DL/WQibJGqPFUTKclkEotsRsyKwiQmNeTSKjBxKkQGAqKS/B+E/h0BhStlavE0UkS85pW4Cm0sb5cUNjHrU+lu3jCAK65vrv6Tmz2cfGv5Pa9W8ni6ObHtbhcXpp+NpOjNT/+euyNVbCKqkaNoQ5MUhUitNRvLm2KxIaY22kywSsbMIgMCuHSDQHOP5li5ilDRZsL1zqpP1/yVsH5jxCUD7khESOKQ5lpfZnDgerWbMAimoZPAggD4VInLUYtWULkKWwk6HktShftDFSWTBXH93fI/yqByhRDzbKrTBz0jKV4VfRxviu8yq2XdbHbbg0VLV8lXfNe797A8uDl7/koocTKojZxuGctX+fZI6Zh9TgmJ6Uwt56fnfjgjY2RVb1SU4pV+LiS/M1iwxWZbLJRjbQAiFjoDcK0NN3OQRUycHI70f4qj2hLlhmADxSzrYdnPxeqgBsWqNmjqDfcJNKqxBh0YDqGig7AVtVRgkqwEP1TIhlVDqikvNQI4qnrCOgRw/0z4cjn6glvtQINUYy4q0RoDrP2DL96j561prDJunUXLVfLmro5plwdwkfPxpATH7M4lP4bX8QkQnoe7K/N9kzbNTXHhzDnn33dbalWsQsUhDHVz3a9lnkyyexM0e2CbqVisapi7nTsA4Ir3ESHQu+zxiq6xxomQlmYoj3S11dUZmm9EiBJ0RFAmO1WCLtYHrgfZTyRPRBhCpHMVVHECQsQUNkFShE96MtmG2WvKVCEuiEBR9rCDLUZJiRLw5TYtEVOYSVQ+RTUZREfwxuL56OTucrMs8wks6Gq+8tshXac7omP+tf78k6/e+9rxj5dkBK/ikmGqhHoLwd6/KkNsquScs3GjIdoJFX0qOYz2s2IqViOmOUdgbNhIoMNC3qUOeMBlP4NA89MJJUYIcODOdCaWAWHd+LSAq4Ve8zchVqpyUUcQYB4MG8a0kqRF/ZQUKEknSgBLTEWTBar4hGAAsfHzUf3gThAgAFdpjRrDGluxwJqEYo79wLb5T7ReJrMulmIpEmdkQYjmidm6N8IFX9XbuKhpSmtxFYWr5ffi9QGOe7b4sL9YHtggFVFbc85K6PBW1R5GpTB3733Uts8OMsaFnHPWpFeIHcSw0J1aXfc15SZHNEFzvgvEcJoH5IwCavl6X2STLVhIRQscaM/BybXZ3vnNky4N10fY+HUwZcktOBWTLjYZtIIVtcYsKVIWJAQmATCqEBMQBU0WsCAmP58IIOesGOPUoVRJptBUCFmpsKQauDki1i+TwamQ6gurcR1esZNeMFv2qnPv85qxTauvmYhtVIBavs71ALV2ZPEvyh0jL930oz9xz9LNj4Q+6H0g2/QKh55+6aCniE52TN5XSEM3IOccq80rilQOCpO2UTe1WDAugogAOdfYQCHkm72PQAkpJlFoE81Rxw3vtb9RKzh/XUQUtpFyxLhto4lAYCCTGalyCSnYADaJZsWilp/dUxDQp/KdYJKTzVUyY5bLCMDNLFTn+vAyWTehKXn9DDnETLiOBGOLvsbAzvsPTD9dNIeXlqNVzMlKAFzvcXS+jQSWzy8s34g/ozV11xd+cfCVVgVss/WliuKKYUeqy8af1Jxz9hvNVNW797jS44KFirG86AKggLyHSuyYwso3/BDdZWKFVZxxJK7wFr2hFtc3x65JbFF4g9dS9VM2LAeOTUKQYRMBEAWFlq/b21rra4MpCteY+NH2j8PFVIDbSJfpukWQoqylDNtsKSOswujRtryCygZfaOHlzx88VWw52DvzyJIuonhNOW+iZaMX58pUNsn4Zn1Lc6oWtspIUOpWrdWi/5GvAHLOuOT0w8fn9/NE4mpXxTQzMVNHa96iQ1RhRsFAOd98QiyyAMuYJarctvnw6Qd7Nbb8taCsBHFHU3jRfKbPdapYxIgBzBYMVAE3+h4roucsYcyO2l9AGSrdtmrTl8h3QDr+kWmyfciReWe9QNsBihXlvL85/j1NqwKvCeFKUgA32TZ1C5aFb/JJSX17uH/7rdwJsz2iV1sgxHyvmvfXm6cSEoCcY3RvXzftJ0puj6+D1lK2DT+IPRBLJtFoWwBsJ5m6miDyQtmhxDThIi/eXrmu4x8UiVBAdYhbykS91S5KCVQsponmmz7iyS8O16AkFUGxbCn8dF7NXCYrXnh4Zdr1qFm/AHZ+U28zrNEWzBxrNqa6q+D9S9VtGuQs5VkH3CyWD7c9/OHimScfasn9W139XtPWtJmQd3dLMKxvpu0T1IkEIOeMVDN19utKmB9mMO69m+YfqXuqYENABgINsKWgQgapwWz0zipU9Rm9jKgkpq/2Rh+8FGQNWCgRJgJ3sIQqDAy4+Ude2+52hLTSrIuKLmATZv2n6i6To5YS8ZRU5XrMkrt+IOYL9rA3wY0x7O+a79JyzHUnY7rcTRLlsZxverGv2C4cg92v7PXck5VteQ3CxjChmkItJP1CpwyRfGG/7CUzozjtc0+wQg1MEm2QQonL28swGM6aCFNcRvee0Cs4ObWv5llB8KZEmPIZWEk3BDxxhIkCtvBbzNSLSLmJ10PCkw/nSqXny2MhbRBjAnaH65+OaBXW4RErg94Q1DibfPc/7dqTGCbSqvaykbewWT198fFTy+dPfxXVvfpt6QLDmIoK9gaLvhCtfPGss2X2Yb9ZLqTlWCAXswprVPKQtigniDZhw1oZ1f5nuMYTePEqr/ewTKBCOi4qaCKsKZExU9h5O19z1tLe3YqWrH8taaxeIWctgUk5s+pE69D8wW/1/PrCDRUqKmevzg7Otqtp1wJF84CtHGrNejQ3700/VnzxbTbnfOI8Zq/vdfzUz6K3mCF4Xm2fK24Tb48Cimy+eHL7OXMy011rfhuPGSSylh2/F1AxhUu0TRkUJBBh6/7ZrTRWlWbaVZKHGwVzTrQk3PVEqT9kypC38BGymEQvV2E1oOsdQ+/MZcrgypUyDFlWq5Sn6RLNP1B4+t/DrrBI1/Q2+wrK+aRUWZNtrJiorQuvOVE78pYW9c4b1Gqn5j93lP4zPOt3kA3r2h5F5zveKr4Hb7EnvA7ub6aqVNSajjJNJuMufFFsf2usFcgz2TZ5oBpw4p5YO5QzFM+McwTYdsU6qT4Ufx3O4hrGL/fNMLOIESOWtqEF4omyxQbyzDacoMRbn+tFo7tDs66I43oa5wDXiBWjO1NNl7SIapZnkCka6gPG9wb3tuOo+eveo/pnfRuBPnVqz9u/FXItC68LhvNianl41wbCJM4AtrbPn6UpaHDVh491+ZOcMPm6Hzfy0OzRNDf3aHnaOv9AcZtmDu+XTH8sagmAABdOb++6vcd3Bc/sJiRDLsg2VLaVNz/c/gviP9a+dcLWkapBzp2UjI2ZyzEBnxTidIPzOuIJLNLYAAVs65O66eH6kLJKXb1sJzF2DTkjSXmnGd56tW3rpw/Mdpe3K18ZPvyZGr5/e3n4zcDjhnc63vYB8tcdiwNc6KdTaWnPcUQv/NV+4N7Pqq8sPrH/JKVcW1xVTN5mbzz88CTif9L+l07M9rvB6LyO15GRGNfb7bDeUt1UBFEp2+YPzz9o6+afx2rMW1nR/MxV9fRsa/TM9APJTLoo1keiqrBxwnVreeuf4L0dD/7l/tfN7Ew5QJeDK7E+wTTkQzWBgonINizAtr7LGNb4bXz+/mrIvSdvFea15IyMxkZGn7eEoejAKu/yq+5+E2/fqO7wi7rTr0qg/6myUoPqcX3D6dIbLzXLD/9YRQEKwl/TjHOlU04SPW930VIcOoeTV5tyIUWa8EE8zXOou3ZafqE5cutJWICcS7ymFQa3pJ/bvfghOzY/114N03ub1yQlNRUo7g5TOhcurY8afjIs/EXS/W7mtQnxONf9n/Rn3/pvQwon2CEPo0ZtOW9/omcT7ag3Fv/78h3377pcElOQtsdCKoANUICyEzDdmkfIOkxIhcobJvv0FWuqaSHXkzOh6CAXZOalGzemWlrSte4KIXUbu1WQuvoTYUL7wQhrt8kaJXlj+iG6Jimsbn49abGirGECsO2PBgdv9KfKcgUmeTfrSXWcYTyuPMT9MGrz/rS0rjZwWF8EJ1vUoXJLAFoenpOS3nABzrF3mK/vdlElbr6xmivQ5qLogKfV9ibfVVlmbrq/+Fi3tPx7mrbBboUrhtdI25U5AlBfW729+s/1tP1waL7U640fqba7kNHumBvsimHCFsHW5DPBxM0O229blFFgdYGtZF5Tzq6B2IBUj97LskI8GlKMaDCUdVz5g5Iqqjctta+WLeVePx4niqaCrYLNe6qaNpAAbP9xN3cdjTNveoYlcKuktWc7pFqGg4b66SN+qb55+M3xTw8+Vr8/LRJNYzqG6c0vJwPQsVIKzap3zvfVt6jp4cy772grADYAT1cx19ODNKuR+dObYvM6QtHqz6+NQJwJesDtMVBHkMk0apMIdrt49M5fufUykaOQahzOQRR1XYM9cQn7kdDtecJoKQoMVai6cX6PdcAtQkTXlXPWraYJDoU5KRUd7m0VjOWkVV1DLXCQNqMV4wuz/n62btHF96ZRyeM86t3oPVfdM6R1m3KHDdE1699M1DaWD9oIeM25doHm15sXhNx7sCgc/VzsvTgMY2MqRvf2lyPtVJzBccAzV9PdvAoNLv1pe3D55vqE3Zuux9VhnQ3LK71CH4HkMYL2Nehx/cNUr3ovwzJ6ZGB9SVDIeQpQStIIQLcnv4MsCGOcdafuse3ddF8ZykPl+nK2dUjmnLM0JeOksie55t4iB5f8uhjf3a/DFGC8jweD24vF9m6lmVKGJpFjiaR573yb0ZenU8KEm9PnxqHr4DP9a92Fk/IXRKHI5pzzpA8TgGfHapvtUgyqL8w9emSTLsKbn8Z5ZfSmk0I+mrABI+10X2vP0O6h0Gz89P5nfSP8nVBICJbkY9HgPUwgtgBgq19HAVmmDFr/5sjZd89fbRb66g1c3sexlsd+NCgR03B20jSrWFqpR2wQodmd8RePv9GimbNXGngxunfzenKY5DxKgKtH80zfKLbPPbb8r2GJLXBpPCkROXefW9ugebQE0RSs23z67HSwnoUNxUgFlo0J8iThgmMKELpd+S0cORuajFjW54PVam0Kye14Ln7FVwqLIWDesB4de3917CSJfOUqsBGcD9N9hG1kAdeIFOFkEzG8jjarXBxsTxX8cM7rDdCchS0p7JFkI0vb2bOx4voH57MyabzY/7g4zDQaYmtR6A9Bt+vbTOGo4yrWJrr3ViVmVKW2vHZr5PyGuxKx0TgrJhBU8o0utHtMqfpTcXYgSbEVb2soneQtDFBAPkYvsDDzSHsqxE8EZ2oIvo69RNTIEZPC6oEIFTFUKFDe6pXIscD2+SiWjvouzUiptCseK7DHc15PLJa2bDvPQ51UdHaZtuRCvqahm7exqee9K6D5riEvdL8QGQtIyHFx8WSsG6ri+1PdzxJHknT35seKsQwhmBEJ3a4nfN2F+sih23QWN7uB2nCrexKu5bG2fW+hBjmm2XQ8i2rOh23LDOCVwJttYznfhvNXO3Jb1+xj/GAd7uHN9z8+b/SD7uPLsAAJW8629GLFjCULL5AWdVTcvqTEZ6hm7ROHPqigeZewY8EDQLfrEYbLNP0wBVJGWcT4b8mFIo/ZsYTuDZrc5m72OaLDsc2ShQH5RmoyfW93ou3M/krddoWdmw3M55zpll4Sr0GnryF9lSybsEkd7Ovf/tS6nGr3A2+vsTVlS/bBA7GdVNh5tAEK7uyPZSvE9RjGnhFqbFd32D3V/kHrdQeKJQrY8icMfOI1HWKkdNmjr5pVZJHbol/kRPUy0Tm5ATta0zvlMZ6NjeTfKHvbmA6s2UHt5+ZbC5tS5d2Cd9z7DZi4IG1r1a4QUR0fElhz/SHincXw2c/eLRkDRs4pdqnMQ6bna283DNAh/2Zxwn32kcUzPL26sCwCRszakDXRcFkP9/i0+RnIhAyKcSZZYBJVlC3Quy3L+V1GB53H3T097KgtmiyWr+mdhmggfaVzF/hJXNVSDWlA3YLFp8RTtbQu33H613dGa8eknQLTH/hzEmleod2DuJFXqa5aC/dGonZTb4bL7qqnPbdMVAT5/OUnz6zza15RnW5489ywMakPTi+I3I6+WyjIBL7QXzYeX+v9aQdtvUz+psNzzjF3R8cAnztWwKqw/tykx7MT9nOeBRpNpGTZKMV7jtzl9mdkzfh3+BSzjgFWophE8wi/xTACo+XKVeWrMpav43dFEyapqB/mfoDrl2m8iafApLurxlKT3vNO2d4qm/v51WrUjvlStv6Wdqa+Q8lyzSuBSb7Ts/U9JLHQnvPYHujebaY/8/Uv/Ht7qU3fzKNes5O2nvyoVWpz3lyUhwr6i0f1ntYUx+lnwoT2EhpsrxJtkp5OnIs7K/v4Lyxj39AxhGLnZfLSbT31YfHOPxeWTn4nXNVRD9a3swt0H33R8XluJJ7ATIvGHVQ9lKTf2/gM05R8m9f7U2JqQhIxTMbwpmN2y953FBNfUQuOpw0krvbO9nO1sZ236OaELO+5cD5LB2FM55xX0YFU0VWOQtUN0lR9kN9KbzRHIZX1m9WzXLLuBWf3vDV9bg01rCxPNBbRmB2KOijXBiKb05Xin1ARmH2u3uPI+jcVRvXavukkAiX5JoPBrw8Ni7ZTmcOf15PJirINTe4s7lz/YFhlVXlVvqWhalwhB9b4i8HVkU7/3Ke68CY/gPcsg5fJLzzg/YmH4OuWr4i0Tgt1B2Y77tdBhZlHCsqQjHpHVPRIt95VLpJG1/t9cVMtWZ4R8kPQMZxyaoRty7l4OK0yBeDdK/06rziKXesVAcXpwGxAXefJtnx4I9tkcxJnz4Odw8gJs0kN0/9X9Pt3wjuaTVfWyg+TJlXL33/JCxLGipKPMsGqfSE/ZHnGbySVrSoMrejrftKNLv/kX15ea39UKnP2mo77JLSZS6YW2LVSlVdosvaeSlRm1y+wMbl9/ux7B5/oZNaca/BlCqPSrylRCbFEDDlibf8B5RpOpfzR3NvzR9Yr4mVyPuge3CHMwfUYs1FdpgILGHG0tbMfH8b8nNtcNF3Ulfo1cST9u2ySSVUQoDHk1x0tk1wP2ucHm78smIV8lW82a+nYCmvzT5yc0FavmCE4ie0zp1PzO4MN7qRgreRJpP54zO9/TsG3D1CZ3C98SDdzsd6/eaO+PwJDAs4b3/HPw6xkiUnrm6mzmgKCgrY0wMm3Dx88P7KmxY7h3Yn3yzv6F/H3K50FCqkpWe9sNx/aWNRNofUv15eSE2JeW4zv1e99O14vtkb28cGuFDVYRhzWoSTBL6WqT3At0WhPv1B9dBg7nV9PHCUVWewWUjmhXSpb5FM8q9kXf/j4K5/55re/NXFBBeT8C9A4FAj0Ez6zPC+7PXdRgvaa7RZzyIkFm/VPBUbxJq7aJ3eF4fo2+8rwJyyEyhWikALRIjspXmVDO9gf3bHgXKe5cHHyQDdj632BGqb3YQ/E4WenvzvX547at/9sKJRRu8ixWAW/eYPCbIJQPCwO59nkyvHyQGdgMWzAKTorn/8h4nmQ2w5+ZKr1dB/3u3HqWa86oOb8jz7ZdKwXjo8Imm6mXvWQjxN4aKZ0t4LV6UdfHkpTbnqXjdKd8A0vnH5TMc4528rcZn1Q+oJlbFCw0lyr27w+d3ruo6QnBXa1a/btelcpvlMFuVRepTzz2b9Xd0xuDtrnvnD+bRQAOf8oGkeioscNv6ZCwULgN/suKGU2U05vKfvJASwI9C6iMbyDAm/a58+oZpztf9xWzktPVi71u0Ou0x409GxWprTcQuFOxO5dn4AIa+8Tujv1DXOHT5//afUHE0d+k10qXwzu/4MMDRPM0tTJn+uAbR7GmgrLEw+kqPpMUsEEo7dAFwxsQM65V9e4Tw+v6OJ82xs//az04vCRC5ULZpH7DxVN3/qf99T73MsPv/BVDQyn8Nbh84xIOeHJLck8f1U56tumPf4tG/Junu4LOrq82OUn0X59Ne/qDu4fLgHV9bFEkfZ8+6c4qipksQ3LobihGqhj+dOvnptYA3+5/OC2v2l0+e69D35loHkrjzjBQCN2vX7x/Hv1yLThAgEmzQlxJ0SS4SGCEQQ6hpzzNzgTNH6tVrEaMzeRL6OEzYKI3K5R0H0yWVyjVFpFJxr2D65eO/stZ6Zf64+efE1bsdiZpVUGZkO2w/Or33Ilab1ZCA1D1gwiw0bABdur0XKMondEzgAUkC2661Fel8MbZ6oS9z0H37PqfNPRRdQA+TNbz5c1n7zTO2ebHn/usVH7XvhCNIXdf5ihs558dDOxqRlcRUxzyPmEdceacFX70TsJZg72+sJUqjjN+FJKOBTJsD4Uk75+XfcuvjhtjMany3JLfZqnjIQzZ9Y9z17f5f7WnX/zvzaVVeKtPfMwyJgEaUa1d7NeJbGdwNULhBIfzTgmGluOigEqGDDWr+K6xcXJrJ86/OTLA4IuoTziiFfc/dSa0qtJTevG83GUjTgsa8+3j1iou9P1Rz8mpMzSVcg+T5AsBczC+CCwgyX0YbSKnhdS0RuGmziVyzI+2VWgawwCyBtmxn6cV0gx5xtRPmh7+Bxn9kI+tpQeatOI7i22UX27Wn0iZik0r7z+4Owr0rP+1fr12SP2/uWL/XHFtWfXFc2VzsLH+cf5SF70rkoGXGcqSTWqGjYVsWpvkzjNOYhKS50jveFfX61t7IYW/EZfeGDUtFlqsov6vRuhe8+l8nFiObWs3ft4EV5eT9qIErWE/LrfurrrSsoXMilayl4goWA9G0hCgkbzhpu63E5OlgckTSLcs65nvFI3hHpYq6jYwTQNracFE6tRETqwHyykk3ztbd7wPFNtVwyDZix/L/B2ouAUPTMWLNG5s3KdpiftRQANVSYsnBfbMnTAxYcsLEALTph5X3zW3q0hTJ197cX/Xn0+bqyU0Pz4NdWlWrs3xQpWdU9xbxH69pZgFPoT3ZCDFrX5YMdq+slvYBKNBETxBETeNV9CHjakhzxFYDYmF0vnDFvnRNCkO+9nv89Gp1XRKQ95sRNBtpxr0V+H4rxSAJf/fP3iDreP7+9nFkNWCzOFWZICxtEhogNKV+Oy2dqyT44fey6AK1qQyEOyFhklDE7op2PJ3/Kgefrhwx9NPi8Rf7FfjsYFv8n9lrqeTVwoQetnVLSIpmSXS7wyB3tiL6/P+1KNYJNVzHcN1fhDi7846PPLtUIKJld74hyV6+20gfuS4lqLdJiAy8/xbKDsf/ytg7/X4tkzaV3mf8HxFax+254ZONVW7mmOhrliu2/5Be9L8Fe3PlkBBeQ8FyL3wi6VJOSYTdEikFQ5KjoAzXmFOqihAkXeP1Em2PGG3ahHG42urECbVIWg2ooh3ZJtn37Gn18u7jfXjitkE9RD5Pda93a3PmsvAbqhP4pGAXrHmtSEiPveByZ9xFwQscQSjhm/JIpoySJdEMNo8tcd1afKx+LE+l95BWy15TtPzZoC865OorfaGVVEIwEZq3KLF5yYjZEYKj7s8Qkm5/QA7zFndMq/NKLyZ3O1O1mRM2ag03DKNvmegACubBjNQa+0/T71s/PfcCqR17/0I4saivdN4RiOPhRmqruG0dJ/ID1Orsb3GWQBF77D7uNzExSQNdJwly/u4C5nmKiinBADKGxFDSaLxCapeEMODyhnHa/6JWdcV/hb9/2Cz0/e8lkE6lZZ3Fzrq4CxEivAWFQUeJFs5J/6qSDJSYHHxFOuMxgCCIENOp63G+pvL/8Wr+zfUHYNL+p1ySOT85/qfvJkvNXWz+rP1lMFG3VYyqxpbEAhtu+EWFI4on2nCDMED1yzhrT0rUUAqsQJu+/dF09qH+VrbYUHIYhHlco11382cVehw71f+Pk3n5l1m1QsU3az2M2vbNC8hXd5hkvHpvKgh/Oh3CYZXvm3V38cJ3jl4BCXVtKlfqQzDZgPvPffj08u06mgVViA8VogRjn642lymAE8jawYhGFAUpJCGgNFSiBoNK95FD6rzEX2kRWFg6ZYkHRdyzkPLfxY2rX3lDukcVeN4Lo+cLxlS5eymIB2pGYBh7GZndiZtK5gGrW8rZXj85/7a9/4IG8xCPKOBXMyHkABmUfqyxJn+mmpEpSNl/l77gqbutDGVqF7Dy7fRDKsd6UMOhKNFat88JmYdopWcBdk1LSGJc7ornKIuEQTAQYazSssLEDWLcZjxYP/KpLlOXwX1Zy/Hjmbf/w97KFtaTHp4BTDWmc5hwsbaCuAGjV5DWRMfH0FecA2N+gLbpS2Kf8kOpCMuLTnwnRvkz10Hj5F7rph8zZX82VbJm7iGx59afPG2pg2cylxhUOZMEeSaLQhAsU102ACirsIS3HyIyRVzHQFvkcCzAgazdM/0/DyG1Vo+Pe9uP8rLuecs20IwunF1ZsGYq7cXjUbFI2myECMsgGgIDDvUMvP84CUg/WeMiNc6X+xd1h37WlqHku1y/x4Z+RPftuUurW3SlBxCdBgkB6BjuROKNfIEC2sibVJX5RJ0xIIEeMuHWAZCQs0op9ApXP+BdUo40VMjaWzyD6V21KSqQ1Mmxam+BKvV5Iyu3KyZzwswPO+FQjDzW7LaLbqnW6NhTg361yr/ThKl+FYcJ9vtKbE7kuhBDhHQCCggJF+aHhh2AJb7E4koWcE69OYGM6nKHMCHokmdDxvN6n7Izp9eTFsQ7OHKIE3H7/5JgEcN+VN/U9EjmvDNjiMSlaYbOe07q0aR1IIMJ57nflAqJtbcigd7EH96sLszsOnNz/vLBQAl/wFh9o6PhD2iLg+c/5vNt+moeXxlqgQCZJiO1JFb57seIYOqnbdZxolLdVoBapQHu3XhDU5HFQR4yzv/4CM9mdls8MvhL+8qbvrqPpmwO9aeVfS5C7jchVd66tCeuq4tRn0/NxPQC7OHS/O62G1L4BSNf56vVHYgEu+1PXGtcd4z42hLhNXU1nK0PKIYXsbnOKHa36mH49ViV2A8Gy/2xzSPx9eZiWihjAGHU3+aX6/z7PTG1WsP7saO1IfSntNCvAP4c6hsXGKO97rmbOjfs7sGaY0CibsiWBN0OefQt/pVjrN50yXEmGQGDYUe995uOtZscxtJ3NL+7X8gVwO2QEnN6NhAnREHUq2CRKrnFJN66sprF9QB+vemFaMT5oOxTk60EgIjedVZGPnZyJrW0Lp5d0vtc1ukdYY4FuK/XGnX26W+0t7/1Jqm3dQUzCPGki6wfkWPIZBtSgY3rTB+QPfi1c2E8YzGZ4eehY71Z3lZ4qlyjvb5Y9tLuJ8Bs0jFlR4YjYVbA9ZpDkAXIjJt74+HLexsldkJRWcQhEEr/Bo8k/wyBe3+ktY91lvE1u0clPzRkSblyVaP5qkuD67PZUWgyVn7IJLVm/fBrknYjpsYU9ef396ePFRb4pc7w/p+9GL/qZ7Fg+l3k7U27tz7x5brsMEjFthOEkkJHkXdwGLLspQuRhn6gPIwXfnuIGKLfQcjeaveyZ3a7nc73o0o5iU7fLHPz6dPn7LVM5P9acmT8Q51zDtT3hT8WaBPQW9FXJvF7yGCd9cfeu33Vuf/eoL/8z28XPvVS46m2syffnkp5tX/NyyKBZg3CukOa6Vg7N7OMlp1JB+BrK123Iybn3kNQOlLzKgd3dj+Soz2ZdW331Z8fXNJR7G2vf6y8GsQkO1HrGd4dr6L6ncvOMvObO3hVYEcFuywXZByCayPP7e191INdJioAv2PZsqxdbnfHVQ19WiqlEP44pIMUSHUc1prG2q5GfHtLEKpwnv7SHehBhFBjDW1zB2TXeqc2XCCNqoaFoDSzZwsf+7ccF4la9d5YoOF7HKJqtkQG8LhQQxKeTDPYfO+7tIf+sDqqRxDRegNPOSVn1xOF5up9Vzc4r2fFBGpZBymACbm5eqHs1I9RLI0DrNWQk6ClwS5MlovlkfhYdHpx+cHig8RdT2WN/iC+VO09EcRXE5P0w4ddLVLgwzlgGNJN+aHjGacHubVdT6wL546IU20/Di0IvxC3IppLNkJYdfM7uqNsoimUddcGC0Y7ZnslW7nT/pl8gTVxV23u5KVJMZ6c+P5k+jz+z73HNcDeex5N/j9aJ/OhJOHF9g1ZHzypFZlpPmAlJd5jTRAHpbKLZBK9D0Xk8x7BrXpx8flfk4XjbP6y7COZn302Un9dhbZfH8MqqjOsLOVQS50o3GK+FKzKJyGRApD+9OWzTR9KMOMWY0ktxkwslhdN6NqWnArGkxXPLYmdNuE5uopqYQkLXvOVr6MSjgtoygoIAShdRk5+SuOmBNRTRCGccvykh0wIXy9uXvpGlxuJmhMowRAWtXLCixiqU81h3ky8LjY+188UBaG6qwCQxV+G00jiefVPDk6eJwqnEK6/3vizagvWghBtNviGMvtsrM3U586AAF3J53hqmxhcQ0o6Z7/sxB7+LA8FKcBlzy3i3FQ5upfiW8ky7FacCIS4mwi7lABfPoUAZcfrrf7izu7kaFZ+RtEMWAGUfx+W/dffAxOdhVFNqkK8HlymBXWeVgtXpQbeu0VxB0qIDblJlZ+KXWudC+HK4Mo3GOz85VnL+MGnj95PkL9uHgeuMUfjCijtfuqFS9slHv0m/Ypivcv8MvdS+6zRBgeANEA9CbeAzvbl+dmG0tbz2/uPjXWdxMVJXC2rvJNZUBt3WvLuVWC4ddFFjPPKi7TQwDogN6vx3UrOL6F/r8Zvz0EuCyGEjb2+BpLlx68JFKHZHCm5wTuahpd6QmrfsKOZrNRpqvDigqtKegBGDGgM3T28LVo0fhnTwgpJ1R1+gyzh7cu/iGLz75Y5uFspyaRZRRwm1yF/Gxsv9BM9wnJvc31Y21wjpyGfKFaGM1KJLHubM/hudG1FMtTPv7K46KbrV8VQ6nLGWBix3KIzjiaIG8hbbvtYb9znBk9WvRpeX8JVBjYM4V0zvvfEDb9vbNEaVsjA4OfAWt2dskC1PguULCYK2+l2gd+fJz1HGZTLHGGwPFZ+rqAsVT4/lJpPDhYSnd/5r/P58g+0pIOtY5KL//YLFLgbZBmQhsX6G/9dNuZoB5XEwdnG+tA1CQK43h/HSP2XdwII2vVkCsofxMb5X35zDfY4YWvensi598+Nt+8cm5t6XLVEPlrmn74tPTcJQTjEejUqgbVi+E03tPqhf5/JUyUkpVFjy2U86jlkHvtg8bYRpWQvubJ7fsfcJEUAUc+ipYADmXR4ZFPduvrdCe05RmcKtkENeFHvSbDwf92w9++/O+BuUyuS9EM7rP323w4kkXGcuRCBbOaEktHlsMKwOZq2U4fUFqMbL+fZvPo7Q7JPPCQ8PlMKPxogWA6rJms3X42z9br9N1CqwLS/uQnlZAb5e8TPRvv3Tf7IDbTdVGOzfy5YWpdh78h73z9JWHo/c3j+MdPAuWzXAM78034VK6POXzNRYyMGnKspGZADqGtVjcrzEfmUjWCteQzRnKZMerX7DqjJ3cevjQ3/qZBy0DO/Huu/bw7aLZd6HL9dF9wDxwLb3kuBxFT+yjiZVn+fJrIwGV0hjeRIaVICO2Iym2FJ2rVcB1YrJgy1ZL6jttW8ONYX5IMo6rDiwizd9SPuec/QSCC9/eJ0S0B+pDRaiKfrrnv8ffLvkRKukw9d49Ceqhmj8QH3RcatIT44+4cPPpV7z55gSUMQAbuexnTnAonp1z/ny9KJnFYt753DaNepLzMdqyN3cHCRNhpRIW290AG4Ccf/TQm5l9/+xxe4Okm1/WvUNGV/rcSaUjt0xiQGEfIV3SoCoHzfe2KLjME+dK3JSSEBb3GzU/8GMohMk229DP9cnZNq8ArhkZuxR+1Xx98enpp1h8AoAt/wl8tiiClivH5BZH2lHd3NfdZ0z32bLtts6YN6x19den9yS7qYBaANy2sDPhe5z1DKCcGiZtolwiW5d+QHZP3EWfgugcweu4FqwcLjI6Px/0fO04qcrB4nfsJtVaM9sG0lcXzbM7HaNTRuXGDZCdOEmjVGyTt08+2/6NIvW/Hn571gtqmTm6dbJiviwdul7aU/UKlKa2dHTRfYnFY9ObuobyG8X9RfRJcfveYec+INJIiTig3nd9ub9UK83vPe7frHEgW1b4ilv3PmREM2ZtJi1j5aJZV9wTR5/iEyT5TPfW0b8CaCVqHYCA3j6Gn0eSt2wcFjYn/J+efMWEJhb+9qz8OHG+Omj1ns+e+mx0+ywBJSHmZ10iSjDfINRgEDr44vqn5yc5s6Tb9Nf5BwP4RHWvWVHjcaZJUa9yIKH6ij2rnxtvmFQ+1lWtf+67x++Rvu9yALh9e8yuxjANZftkuPYVUqn0Fx794lnStrmPt/mGt+88/cXe/1U3H6Mte4cppaIO1qSjIoz+t9hNoKyQtYobUeiocIUDkPMraCtewYiXIX0f7bGW/IXfMiVfZF+fIQZNfrRoDJPzh+KlZDxRV2lsSFIsQyLNt/FBAIampUsW/egG9D7OBxULOa/7n7ItTeNy6zCy+FhYPX0teF7+YLVzq95BxCZRSZaUpk4wzTdK4fs3F13rn5+/VCuw2iIgZ9Bt+Fa3+oAWYYQXOS0kKJqUUbMrsX5dSJ+W0DDrGlejvboPIsaEVg0c6QFAb6PC3Ov05ZTvCwo/0u6FXG5dPao+dr3T8cV/q/wxj1oVL/t6Y3mlOdWV2ao7JQQstH09lWBvjeULfuJ00ZTtc6ulVs83PGkVzu2Mi9oOrM8Tztv55/GDrvqW5qyxJnV2FaoMNsV2dWUAEq7CKhzLRgrTYm1Wj4p7lCEi0Lt8G5/ptsvdEmdZmj1Rifc8h+8f/tephWvSUTyZ+k5OM0W2U30xosFBaJURizmqHOyM682iqm6LpmXkLN1OLb7eLWixbvkfPDeVuzToZJ+qg1QS4x5gO37CM+0iZbJ/EsVUuiyxIRzlgfEJzQrTr4S0C4KF2eU39j0UCCgI4Hb2BtTorJ4IeUilVNZ/6Z9UyZPB3UqBaa4cfsIVhQ1VG6x7TBNtSunNkcCsk6TOfEV8tQCyHTBiUuMuk8arTdMD62UrAG7eeZcnm6NKVAz569CUadGN/Sn8sKe8UQ9Xm0wZJzChEmBCQ2PGOnt483J32uCQX69bS/G94fhDdkARQAG3NOwuufxjfw7yF96L139i25PVepfsHm5gR1N7nFUXTZ2WqRqyqTxtbcUU9RPRDcfpn9cFQaTMKIytONfWWrLj8vxT6zdmrUYCbGOTWOxOGc6Wd00eRYP1g97QT+E6pje7+1zIAY3zqF5LlvR2WtrSrSUzTIQqp1ItaYbd6MpOEAEUcHsTk1L37j1/9dHh5ltPPvxS3Rd+84RuvM27jQ3dwLlS2BMv5l0URNoG0/Sn1hhpT6bF4aSoZU9G/uZWSKE9FIzl62547xM+Ydx5O8tQ0aXEh9/e/1hMugjZwtzIa6FQVwyaxskBmomvq5JJrVMIYGSgibTLHSqppJp1ZRMNTMGjCrjVlxcH+JGH733wW/+/rDv9I9ODF1NTf5xLqVIZNliI0KqOKoQL066W2liTTh2xZXMslGJlUCadfmGd8xTkhkAZvnvgq+N5/xMPPl/F8rYu+k/+ENdCYvPLalNxd7lrwt/Az4XqA+WDPBVHsYSqtZTSmOfsVFL1MWr3ty+lMhXOEkt9DgUFLVhYtxuMD47P7H105pw5qhtXeoAIbx0M4823Xbvd7npM0HVqNmZwERCaB3MNLRdRr3/QFLROXtiFiwC1m9gwDs8YA31Jd343mGfPvXcmb+/RqaHQnVj/13ASxPBFg4hvcW+h6/lqdDJc/DAtOep0ueDfTAtKR7YPwRsCG1UFh5mj7Ma+R4nCMggUcPtjTr+5F3tnvcDhTFF0RvxTXHO5vpwKk7tRopisdONQcs5rFzyIqTvVw9VwGRvWtMf2SsgxDqK1tq7LsQ/ayvZJqxWtg0BmONvZeZuRLInrG1Ixm4qxuny9wHNXUmBf6acZTzyehRaHdGfRaHMqQ1OqYso4nRr9jtA81LeT/fowsU53ZA91oKghgF3wftj24jzsJL75orfr2PkPHFY3rK+n68Pv/Vk+GkehA3LOpUcJvhwuRDIse0bk8lYbWR/jmbC0UTTABGTCIFc6QseLMV/vvXeYPN35ttzRWgBs+XQzROXRA4iRgKzP9GXFDjbI5X4O1R31UI6Mi1HG5ExRmxWHM4DcDfPWnluZ7Fy/xYbmSv/qytT2KALoLpA/14ATeR+p8gIetjWJuFq5MbsIhFK4ynOrY3EZlZxznjbOe196uHH4pkB8Oqb9FWZtnxhyMc00OViAq57igmHQXu0A211fP796JozOB/dv/F8925axDH+vlLtnn+T6zUvgddhXNPOdFk4dKwQjZyudqaBamHqsLzZND0uVimqdVnip0LEGyNlsaXGKx1BnwqvFgaiSSnRTT1KAHXEPYTXnL8ZOSkaQtU1pJbQ1hOzNhwf3D1LZqyg9lXFa0kslhVRv9PjksKbrlLdPpOXNVYuU1digOeca3V10ihIy/GyL9viEFIpNikN59Xy1c1h88bY8wl7oFC0zlEPu3mI712ClSuIm95ZdYaW7HK2qe/pgeo5d1Y0mFpaNWxFCOC3LRsUiIGfbOgRbPMBAh+q6qmzGhb+2lsuEdoUMmnPiB1+0wT/WnP3SCJzrN2c3Fx/0q7PWl0MX5PyeOzIBJ4f2oiWaKjgsNdeToRhHWuLUWmrZedu7Y2u7gH3ROtaFgJmb91WDJVpl/DjsJy85XzFYufrTZd35JcAoo5PNYTVch9VfOPmRMtKGkvef0ShsFMxwXmLT+2gcxN6s3HIujHHGcDKvS0gAsg95JHzZ2didkZiwnkDXi53KKTlUC7QzPE0SFw6CrHd6IZtIzdU7fTG9aIrLuaNi774g58fOKJUdg6W2Mr85BkWH3f60qgaN2p6nUFxZn1HixMFMZxb2hu49TpXjtwpaxaHW++vdcdyF1pP1iKh5pChP+8GlIlw+P72napre/r2C162k8oxU3RZBOqapnEaGbcI8Ha9jDZAbD3lUT5QRUZHNUqRxeTm/10+lbu48XwJgt5ywyZ41La2FpMJ2b+Cat+SPNjYEE19FiphpvyD3Az0bBLMlurrLKiB8TOs68qRcQnYb0me/OM3OeCAK2EB1X3378uNSKbfXu/sXujnn03Q/1P592gEYLxI6Prk3cv768I5UbItbJ754dHjeSHGsvFFhWZVpKJBT3mg4D8jn9Sm0qQ2e6SGzD3UJs8df5Cvd2/5qKhvw2o6R3y2LH1Ej2sbidnJUMG1II3GP6hN5qXgcmQty0xO5hAKbvH6DGLFdgxYS1SP6nuX/bY4rWJcKx/6TEFCUDbl28GDMYbG9ULa2U2GjsHEcMOoovTfGc1yrgpPO9EfRyt0MNiYTViYyzHIec6hHIuc89A7RGInxzdvesr1hQw/FfDLU2rvnWvM+Miz0XSM/ssxNGHz4wIP/2H+qfeNcpQebv61fkw9NPlsP2OZQvSDnY7/4WGbL9XFFI6qIi3qa2c38C0fP/9/j1+ug60VGlVSRC4452O9nfPbe7aXbegFjbwL7cYhikxmT1sWCa5JSWHGcECTzhacN1OaFXogydfrLy8tCExsndciqM/pDRwMB7J4g06n3vm1kOAfaZ3LzyjI9sXFS6exGRbPYwMJTmduiI5okWJ+q4cLaT5FBqw6H1qPvDkYpRjuUp7pBFYP8C0NEo6owpvNz8LODYmMCkPPGi2K+5LKHO4bg8goj0/aD9ZnOnPJlpF8VMmM1DJB30b/F1QQFHV9srhbO04mY602IvLHOyoZm2MC6n0fpqZzLqFCkATlntV0GTy97u8srOtkfjqOSdCiA5/dnN/vuzhdHhvn1X33RusCRFWyfVOCNDQlQwk6SwS9feHDj/HE2PcQXK0mxdThxldv4VECtpXnKI3/Bs6VtkM7XiKtHdC0uVAzm8vP7b66Tlo3CXTKyOZKqw7ovLrzM9GTC1gDyfo0AOypy0Obd/RIvm+Uwq3yzj2BIO9xAdwn6LJzmSoTE5fKJtCSGe7D7+GSyPwY8v//RxjO7F6aHpWsz7ldZo1paQY05x1PlI0IzAN1Vcs42GV7QSUm/ekbWXYN1KIfyFm06z6+pUlHF6cvl/G2+llDMz/P/bO/QvJ49K4F324jtTzWzZ4aFBQr0xAQRDNhpV1NvTNQmV56UKszTpyc25y27CE72FzLGcB2rV3jO/5q2vsEPtGtPJgZceY27Hz9bA80557u73SYPGy0t3IPa6w/qi0bNhWLB22jdWqz5pC9WAtZuj/w7h9Pm86ue73Kaj/mocSXZsAG7MEPplGrJa57ayi/50zZU726eti7NxQVklI7srfG7fMQl1Q64kemN528xaEdvKlQh0F0oZxhn4CS3RTr95fVf4OnOPEqsVwJMblH1revWQEG7dUvIdJeb0XqXlmxAK7YEHbAr3w180RBGl392O4Zjze8WUO+GG23zHh24Lah+vSRC9b5iSMWrdl2Ks5t83qUfG9ase+ohWTg/2RXcAdsR/FzX09sicKYlFPtzYQH2MDZUvAW0U2XQJ6Pt2DC3Wi5dLtif6saa8Wm/id0SrkON9GY76kvNpKCgE2PQbpVBlwoh4yO7ryimukVFAyo7b4ffER9K/UI/rtqY1WIsKggAumPlXHIIuxuEGBJzk6f1NnZF+VZo1JOVdi5UurFUK1v65bUB2LXfQRmogVRa/WbgfH75zOo5rqB2K+g4SZEN1O2ffjDxrFnlbtfKd+8hYgreDkwOsxJXFaRUvg3/y1bXrZrdvcUBxZ//tp3bH3A5kJ2LkUcROcGZRdQdmHzSbh7wbfBro12tTZcfGq42f2qOrvOhpDN5995gYIMcq5jmVPOcoPXZULx38Bb4ZZGOMW1m5PyNyeNkDtUCdQCye4FqmIoPRlxUDCUuf83CkfL40vPvNwZ7hy8UD8R8nKziBakQpKDe7V75bm31NQQI+gnX7/oedpxbLD33fqFTO4vuPtG9k6pJ6de7arCA8y4OGlWyXIS4MO021Xc+CCb03PvvfA+3Ri1ljevselQ071VtAXZzjQ1+MhZB+4tO27h/+4sdz7tf5x0k95iKqyCvdQUu1Y2sg+xopyCmMvYfqW7zx46/+vgvGHve5d9+cBP5QShV20ytq4RK4QsEdDdLuESFrOMvfMq5Z96pkJ/3v6tjI9l/wODmhC/HgteiwooGwG5eiJExLR+fHTl/0UpIPPd+tdttkvubKS77yTxUEnhCdDc75RMpPORV5fDctLGZAjz3f2e7uW3pZn8/t1rhGsCxZBvYzbQ48xV1LGzODJnZTSv1+fc7mhtHGmxnhxVilSTEen2F6W6mUVvqF6qOcnOxczOxX//8y7+2rZfZbfYkmziyfKlTA2V2F3uEot7qJjicffK7t//cjJl4Lz//fstg54y0W6HGkBadNY0U0ewuBhqtghk2zq6+V1W8jXPZOZ5/+dfva9e7EjEJEjJB5ZIikV0sT5zAZLTGy94vfdd4NWfQLfCrWiOI4mtmyzCjMKxYSGQXS0hoggHdD33hje73m7G4jswt8Mtb2R0oeVVUV4akCrJRSQntYISYzluNR/qHvJXKETsAeP7/ItmG0KK3md7+PJOYg+0YRRjtYJqNBKQcHEZNx2by03wb/uoeXU+bhtmw3K8aXUySDfP+DqbIqupyKqXaOqYXaPhW+C2bILNGTTos1UGBFQ1hALv3t9AXIJL3rY5c7G9bnPdWyP9oeViMs6mqWrU/ZdhktHDsXgqId+RTjiipxUtWO2+Hf4SSkFBOCeVFxTggav/ulZ3LsIGAJxZScOTbEebfGhVRh5QHwZTXsmajMRF3LkKRTruVv7/cv2Lap/23RP6Hw0U7ZG/AZXpiRdGkQHJ411IMyVTuV0DLnZ04a7ktshZZEVJs141SIe5TjaDf7VYgXI65fnVYiYzq7Tz3B2+N3OeGdVhcEVrutmHNBn3Hgt0XQzFUYy7xEZ0Ydfj2yEO5z/YTrNhWG6aKmAbtVksYTIIcUsxEW9rJeYvkyqctr6Q1twc5NgoCulMJHUymIifNJ1gmd75VExd5TlHVYKkJ2a1+wKav6LbqfsKpNOm6VX5L+L/Yxu3Gh5zd7vyEmO5UQp1be+2A5hQYBnC7qmbV7Xq5IooLKwqyQ72CBJGhDM5vrrYLwfTqLfPbGoVHykiqJAZYq7+/O30dDaQvtOP9OAREyWXlWyYbWXJ+TPv0UMyVmqi70/veDsZQQgBeHTQhaLfN7wzrsIgxr0NxXoltJqGdyQARQqLZuu56qJaN+bb93QFIdgCMpIxTGUg7e1dixIzmQw2s7qJQsrB262TiRS36xCRNymSTtStZzIQEkhBO6yCDnW/ff4XnnLKNE4bqEwwV1m7UUwUwocCIWrsyFCO6hVCJFV7BmsJaNrYUor4bERj5h6wrPuYhKPfdLZS/p3TeMAHTKbbooI7dhe4MZ/wmPqyyalx3ZQxwK3/PiFo2XQQK2ZDCE7oDJVOD5kCUZNyp2G8gdzvll2PCRTvmhOcqKk7efT7kUsoQT0JwRMfAnIv5tobMrkhjxqrKxXIydh2QdbVJ96lmup+hmHYbycZvrX+jKYkqRmHBkJy39EVmxwENNVFISPSTyAYO0Xx7k8h6TJUtplME1CqlpLsNSKxpXqxkm5j2DNS032K/pUeinRjS2qtSPgkh4t0m6ZoS7pPDht1kW1wQcJtzWxCJYEPbLqp4yxLsMhGlGtvaqyLJpiGJAW71PzFouuq6oq7YattjmmjtLtE4Fgh0u3oMMg5Pu3K0REAgmXG1r6qG2y0LRU0ZskJV5VF17AMqYetmmJjEDapnXmw4XephxkPfioZJCNYSfbn7KDFUQQN60CVFpLYu2kljnSK+RnIsRDPf9sSHTD/NVtJsFxmc1S7rXaCtIjTt3ttPqTZFola6zINvLP9jvT7vC6eNiPzNPOLKQGCELZraqxv9Cx/op87OJ6ib9z4Uq4+fhdXiAgpedNAtegUlq19PBUjNss9uqvn279ZjTrlUc1L9RdaEZaOKg9uemoeTsHHO9ta3poxm4mqq2cFik18ICRK6GV49PgJ6TT32tGDnveUWIzbXQ84Nzh7c/GT+pWH59Jmia/blkDn5inGLorjZAdag89jRFKyt+QYmnMxU0c2+6olHeRcUiBUIhLqzcYHIUMzFDRXalgqXnsXDcLvW5i9ULVurO8I5zs2+0B1VYXtH/17QzE3x1Nk3m7FGVWQhofZUhyICyTlHNJUeKxOoHJOutmwkYeyWaq9/K6Srwfk/P/5CWi76Uka5hul+aWBmzcrntmhff07X9UffnVDsQbjupUo4A3MLvoEUKjjDQ3N7tdBXhGmdO0FmA7Rs54pC5VbWnCBU5hPdEhJe3ilapPce4iljuE1aqff4q99jNSZlyJckZm/0Npzhssyt3tJDZunkxbMSKCDPcOmObFsJ8HDXR5xWrvlTKTu8Wu1z/fX29a+Id49V8Oatni7uiyvdmbXqsOIPvjy9IxTPP3M2M68v9rZHq7urj2y+t/r5ch024Oa/jRSjcRUqWlLC5wQ0ZZp3xKreNpqg4mxQecXdEs3qLoW2YMo59zQ2+XeD0snyBkqG15xUdOg1bSmZ1VhOdhDPFoqgCvcpc7d9qBtLZWrW0jAd3o4Ff7ld7OjAfekeqdexyePLpxbP6Ei4IAU7XJjhtL9ajLjNKr58pj1f3UiD65/2lUl7eUjd4Pwne5ZVERf+8nE/Xn4kvLv6+XtlQkXFKLBv6BEKQIzmhRSuomXxeDR7CuxkwM74qXGhwnP1Nq0XymFg8VBKw/dQfhndzFx++F/GbXo1JcesKf6Ys0bm8X7CGBMXqpV3qFhpwOwV+fzq0nSol5Rz9o8U7k8jPCzrnqiolv4PYbbfOPxyuV03ztHySNmQZlGpD6Z5OS0pGwVxdct3jscUaEa3uWFiTdTeCGH19PkFhfZuKPa3R4u9wnbHbVv15eb6yT+nHDPruSMT9AaOGQ8EghTnnMmcNJaBacD5jZR3SJ+XZcpNWss6F5nunWydbJ9/+MEH7917uOlHHde2z36mc7FfyW6PWZFVlXGW0cJRqsxGCtlfxFnAxb4t2efZJ8xEKBzBNXv/ZlR8alPzcnXfyY/KHTouOetCbjJgQ/6oM+JyWW/ccbG9QHrpi1pQT7QEgcy5JJZyMAtZiayl6jSgnaqFQYhYYE2oWVW7elsdCNm+PD0Y4PSfwulmBeh6znhGwdYMEQbFlyHjmmwzNQS83Tt2iYxE2kh5HbGtZVshlLILVLy2Jgenzx58+EvcFb4kPBAOcM75wDmt92WVLoIO1CzPaV2vVlycMwYXnIxFwBXto0+WV4X5nbHaT5b7QvPRz4w+/8TwNl8rA/3KxDFpKOyUIDhKogK45F6b4pLRF4OFcs65jLDFduEeqgO2LfU/6L3KxeChhUcf9cXmyoau4BrOcATwmmNSOKFp2bqIGA+nPurNls075h/p1Fv17iTENbBJ0z3deH8xGdSi9OXrseZtmM/yaOKf9bvN/eIwpXHRYuKusb7TGPFIPF5t01Y6N2EwCrjO07oGz1pMqF+2/WeTMkj1/vVUOeizepqpMCbyDdOtMdiX+ySLKs698uDZc6HUnNgkyGCrtDsb9iU2uJKFbTRi6zoTFAWqdaVSkzFgWCtMaOno3LtG/j0+G9F+4xdT1Zm9ycnlQY1cXA9rnE1kc0GRpLKm/SKlhR4LVaAZ7S5ih/9c35Tm/auTG20SNZWMp5ElMJyzMQa45raDCeaPgyaQfIkYl6yFNPJ5Gw973ic+edI+3pL29MDwXYHlX9avYCMuC0pym2Vbk0gUaIeNV/vWx1Kx6Fay9ikmzpW9/nKbqXDhBClR5ZzwgB309zkVKNZFbRszKoYtsj/oUYkLEJLaj/Wnlc9QLg1ZoUZJoKMGGygG606NXBOy8XWtxwTySJIHJcCN9j2rgmcLCh3ZvLX1TV1L6HZ3nL188rtOVfa6nDTGM6/tUH4TTxmKIUpGTPfXget+zlFOHFwxPtcznDbOaocsqTmnqWXAzvonIiasN6eIBFM1rnOdBHRdWgUzjMcV3WW7ZB2V6n6V18vaoqtp2bhQQdonUQRs4dKPfN7mviN5k0NaY5860J8UnoTmyLA8qJpxfbFgt9lOfxaqVNsrYEBICZbliS3lerjoRy2coKSzkNxdcv4rNyAcDRLIFQLRpi3iIIltFTVBk1Iir0oVSxjXNVmhsuYwDXgu/1woSWar7qUu2eKCDJtLrAO0BaF7PU0vJwMpaXJHxtKPS6ci1ktApuZI17SAjwC77V9q/V7i2QWXGkKYOOKB0gItoETI+NIaFTGen9+vRDtGGMsipHvDqtuWStoRL/ssm6EILmnKTVE3TMhp4V1thgpMK/pqwSEP2IX/crdpUD5W+3nt0LxklA4wAuYAz/f3Ng04ClEHKywbIdsXHK5CmE4dhDyjW8D7lWERhbxT/0xPMkLVOrCUb8fHg4V/nfbq9/Mzzz0o5f/rMw=="};
const PAW_BEAN_LAYERS = {"main": {"id": "main", "kind": "palm", "index": -1, "x": 150, "y": 212, "w": 211, "h": 154, "cx": 254.63, "cy": 292.78, "rx": 101.0, "ry": 72.5, "angle": 0.0, "dataUri": "data:image/webp;base64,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", "spreadSign": 0, "spreadWeight": 0.0}, "toe0": {"id": "toe0", "kind": "toe", "index": 0, "x": 108, "y": 182, "w": 90, "h": 105, "cx": 149.19, "cy": 234.09, "rx": 34.64, "ry": 46.53, "angle": -0.2782, "dataUri": "data:image/webp;base64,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", "tipX": 132.88, "tipY": 191.51, "clawAngle": -0.3659, "spreadSign": -1, "spreadWeight": 1.0}, "toe1": {"id": "toe1", "kind": "toe", "index": 1, "x": 168, "y": 104, "w": 103, "h": 116, "cx": 215.24, "cy": 163.94, "rx": 40.95, "ry": 49.51, "angle": 0.0678, "dataUri": "data:image/webp;base64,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", "tipX": 212.67, "tipY": 115.49, "clawAngle": -0.053, "spreadSign": -1, "spreadWeight": 0.48}, "toe2": {"id": "toe2", "kind": "toe", "index": 2, "x": 253, "y": 102, "w": 93, "h": 121, "cx": 297.49, "cy": 164.6, "rx": 38.2, "ry": 52.38, "angle": -0.0849, "dataUri": "data:image/webp;base64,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", "tipX": 299.96, "tipY": 113.32, "clawAngle": 0.0482, "spreadSign": 1, "spreadWeight": 0.48}, "toe3": {"id": "toe3", "kind": "toe", "index": 3, "x": 314, "y": 175, "w": 93, "h": 117, "cx": 362.33, "cy": 232.57, "rx": 37.28, "ry": 50.18, "angle": 0.0622, "dataUri": "data:image/webp;base64,UklGRugrAABXRUJQVlA4TNsrAAAvXAAdEAGHta2EzSE/HCV57D+wiGkniOj/BNg/3tc3YrxL5gHAaxjP1ZG0UIyxC9G9x2zQzjmvDYdzzkJCB7BInM/LzDI/YLkT7k/MMnOj96muxRr+Ps8DUIkywt0pC7F3v1qUERHuXmFmdMKjc+MOsETLGJQjpIO9JPVyQxEnaYUol5ErBkhSw6wBB7YcbiwzP1qHfWU/aA8Yt20jif23nXNmdv9m2rZxu/FH3MNxZNumtZ5t+71vK/9gbgj3zzTp/wTAw0pA3/hS/kBODwCsWI/wmcmJA/VAASQYxMwAwCrhUQAgAYjhRmbmjJnDJGUmh0VegZAw83SwsRHoHAiJsykbbnwQO8TEMOeNCMwLXPgioWl0gJhXp09Es8UEv6isfTfBYdu2gWRL+0/dpD38LxARE5Af1H4alTOvnqhy75geucSxbVV2ZyhtJevEBQMMnKWtA3hSoPPgSIGWQYAMZewVIEDbbBlZm0w+NC8ghT4BHZP0QR/8oEtG6NQ86dE2bb2he45s6tJo7nTSXE5q9S5Zzrwu+VTzz3AbSXIkxax0xK9z4sx48dV3lJrBWVfPcY2SrU2KhOqPyMwW3N0dVsAmbM5Yh4xhARyG7q4rcGfu7u72XmtVZkZkBARJktNIKZbspaP/vxJNmgCKbSRJkiR6ZvW7u3env6JvZbgCK4AvSZJV27ZtK6hAra3DGGsyfi2m/CdhpWGtv8mwBvXeW6u1BFKMJEmSAnn0APpLew/sdKpt24Zh6pr/r034rW1btW3btnIupdbWeht9zMWwGWWStsZoxraBSd0SbwO2tkzZNjBIzNyh1VpIG7S3Ab61bTMkbdu2PZBWl0/bl21Okj0BGrI1ptvGkG2r7e5yJSIjMiIkto0kSRKVteu/v/d00LJtO40kbVmWMSKpMiO7uPsL5z+AHgkzJAYZFZIbSXIkySKrdvf46S8p6+6K51EBfG/bZkjS9n+RkZFGJQpdrkb1VHu6H9u2F7n2bM+a+R88i7ZtW4Nb42m7y85iZiUjfUuSZEmSZFtIYhHZM///sXVzN/Zo25IiSbZtDRFVNTUzp0iGWoz//09MQe5GCiITAAHcNn1Bdk69Rf6P+bSzgZOWpOJmZPQWw3/K9goY+T458llHhvwQcUZTEn5HhwrNGoPlo6f8wbA/CCRBf2Q44zXr+m+IIgiRZzJxY9xFVBIkmCuoRbrFnAVQ8YQNYP//5nCHRE1JzSTsI8pEUKTuFfm+EVfNqSYOY53H/c2TngHnu993s+ofc8U1UdiayvaV7+Pjx8gL/g/H9q73YDvDMqyDVeQ1GUXoHUuITSbLsEa38IRWBmrpmkQoOVESFgmMx9r6couXj8rdCENxWSgHNNZWnSfieSzN/2lipg5XxMnM04wTfg/Fvq7b1F+yRownESN0jWoBVKxu2sTaiBhW9pyUv+GEEgNX2FXWWAsqYOHQE+ftHLdHxLZrzVxpkcpdN+nb+Zp2LsxmFJG3qUoFZiBTdWr+W3TA/0E4NgCDbxI0EUClhHOBnklmXXDF6B6mGvDp0Ltb3KqvYYx4X82M2qY6BmgHeg7tgrp7rr6fl38Ss6OX98DJyI92/DyEdGj3YO80jXRB5104feSZMRISPKr+HzjS9Lu08kwcI0DROsaKvUYtMU5YduptxHdHfDY5zagR3peafsTgJlJJKmJD6olSL3NfyqYPtyOJ0qEk1vX0zThTSVrknegBtBkW5GagyCvBJhSFr35yx4qPjR/CXX4zMaOL5iVYgnSDFpeeebcoXhHL+B9Dakxu4hOz3+ntO5dJaSJ2phUwoeWeI5+x6QpVBZf4rZZ6AHU+YxKhDaVprprIyHdGi4ABNBL1kiq9Q3piO5vuovsy+um/rn7JliQljy4bm4U5Zi8kb7bs/Ez/Uf4buMu8LpAz20msKOSAw8iOoPDUCHVQOuwo5VaEmeqats59zIChCcYhMIoTiW8zeAPbFXbGlbA2WAlE+aTykkqowDMCUiXkivGd5wZIJMHdZ4AC3YbfBjlkFbOZUc7j7CKhibUsTAmaMuNRvChq0IAfWQ5i0McwMbAL3A8YbghJhnCFReJ/B4KAfUS6CUXYQniSxAkwPR3fUXMqaS7pEUEGQFpYItSVR4001SeKL0BX4HsADpBpDn6OG+CQfAJX4iaaMyG3xgVwLjgi4jCdiPCL3/GCjzAh/UI4xMCFK4n8Fd7HKFOyM25nwlTEwo5/NHZ4MnypwlAFotYD9cqk3lWq0sNT8EzofgpuRDo4g3tVqGKfos6QkAzS4EAcZqlTgkw8FwD8K4xhBWKEBU1qAi0exiXW+D+8X6AHDOxBkVD/AjEQBLsJ6UwwI4PKAxaGnsqAaRKEAlJtEb3MdesZdWeSyC4RyRgD4f6KeP7IuZuxZ5QqzPRz+oNFIGA0zIEBd8JWeO5wI/w0KEMWDMjBKoxlKmNpg1FDYg7vB/YvxlCGi79wCpCQKKcJ7kn/vhj6CGUGTMWMa2qCY4plXeRpE88qwW2pXN/f7uoVPCkr4lAvMhagA7iDyDSGIERC4gdgmAzJ0BrO4V0HHb4DV+GVQxJ+wgUPcHTyFgpHAmDw6NMZD/HZ/3Bf1MIRdCbsF4AzAVN4iWYJ6XXRlicZq+IYQOKEwAlUgdr2eb40W9e1y8qNgIe4jckJh9MAgjjQoAX7B/TQBRJeOhjhHshBgy4Q4VvckxcoeSZAiDhsWkHDGQRNdQp/UDA/aOFh8EEATLgcN8x2hHHfovfnTwhPYG1CUU7u4GP7ZF4wF2b7SbmTqwiWmNU7VBhvuAjggQj+oAIF1g8ooAYa/jXsHuIhBpFBDDnkFVEE+8ZepJETTB0OZvrMyhgj/zMQoE4QoQhxUMCc630LMAMnifOlee2p8i0nxUfDuTSD8T5GR9uVjMjR9gxm8NQGdw+bd1jX1JhpuApg0IMY9ACHJsjD/i+ehv6Qhix4AUEh5BFi5B3buJTL2I11Uuck7WlNMVMcnJPT/FVOwxBACNSABuoL++Pwx4jLyEbuLGOv3FCDSW+9UXrs7IgzJ3KEnuEUDeaNgZc9kyrf4jWapTM3M9XcKHBQGESADwKwYDjcAHzYDMpAQitAoA07kEcKWkPXLAbV7AbnLv4/cUYxkhBkRmn/VU4Tnc6wcb7g+HzIwncl8GTmXbEuZWhMmYfK64EImJsCSToGjrN1N72CXaKdYt294oreVRdBfVQHFuGFMAi1wQL/cA6Xgwob0HtQA2ZYQNJBP9RIPr3KChaOAjLmZIQhbsObcT9OJnU6gL+SGaKV5Kv9QoDLiS9DQJ5SRLQBRermclyT01huITQJtPKsMjVptC8oPcivSlmUFaiGfYLJidUgh1vBgTxww71AhHVQhqMBh8VDamSKdEMpvchashgWICCAg9uZQpJBuViNEdwDX+XXMI6UX2Q4EgKCj69eEHQJt5ChgKmgteImUbzUVexQeyZmjeOtQ/+v5f+unxGrylcE3NqUVFCV+AVXf2CAHp4zDOFfQx6efWiDM6xBcpAe0kFmY49jqbLoWUUOetQnSkbOMNzESTCbEJLi4zLB5v/8mGA6+MWA4GgRgJcYPiiYJvqivpnMXUMft9ruhVK1drmnY4bRzDSqRni7x9ss2RQvOr8n/Z6AE1eHNCT+YA3Kh/0hDWi4P4wOMiiDNCCGwSPtaUdOF/Q53dL9iCBcJsEtN3OAMsPQjPAwnqwY/nOAOa7uiDQD4aMuhTYSIbAQobRGuHcv6Ctt90aFZauMgOkx60vl2w81EZaEVnemQZUmnKpHAGRko6u5ZcgcVg5n/8PVAwE0oIYYYJiGswGAGDpRE6lQ0J00Bu0UJzjpUhbEEHdwAqcpOlJH48+mj6EZzIkgVPDFByAGDoYLCMAhfALNNdXoYiQOYQlp+eCB4jGr80NeGsHUYyG9rLxmUiJuFtP57i5WbYd1oIdd6AX4i/H/gR5mcDioQz4UEAk00+ppdXqZLlm9iI8LBsUU3lARCAiigmuyoTii/shIggFaKaEuJ3bghcOgww/ggfOgc2CoqEoVmX50q3eInkifteLDtzvHm61oQw/cyI1WNdqziqwKRVUVtsno1OEiHIIxiEANyVD5f/gHbYhDcnAj1miMxc6N4sByiCKEkAzNzpmGILjkRgZYjTBCKEvRT5D/JkCJhE375KA0CBEERwT+QfDAD32gEiCKVV3MsOOsms6Huv9YFWBO3Zy03ly0LKeNTxXV00iSyZOkTAJi+nbTzyabWSImE+LEBoQBDi60gBiO/4D4AUfBdKhhRS/ZGo7x3Hqnaaxgd7mazBnpgoSosZoApaBkDfY82J+7YiZloT8EWdOJiIDC4xIdefAoBLpBoe294TSW59UvntbNp77xk7UAW+LZq9Ir39Gsp6XjWfHGF5eFqrbE4dyrigmXmIl8I+5V5JrBDBFqYAwI7oEHwqDD60eKD1j/xRLqaYSlYeNshsUeJgzFeSd7jLlkjhDgkg3gBCMBY8WVnTlxkAxRIwQRiELGjACOvCw4IuhhNLS/2HqzYDNrY533XD+0AiQBE/uyVYwVTa14I39wL7/rchIOy5qXZR5rJhOsKJAZBpeMy6mDCTegOiSH58OzoYCEw6OhQ0T/6jSrmM3JYkZAkpnizC6TM/YwSbiURSSMKUsp0lBM8QJJB5LiQEQMkVgxg0ERlxoOjXyIhwL/QQ/KYlST+Ib1ktOhZX0IT0psFFgoplBc5srZa5sDX6DfZQr3f6A3/5wbiSKfTvyq6RRBpQIDI1gbFoYoTODOcDV0IMS8FO3kHPZn2zpH8hwalOCGM51znv0QP0aAKElC1iCiJKkoIA6QW2eMNaKIyAgN3biCIWFYlx0OjkC86B/5hwgDwjEY+FBUS+aFF7wCxpqArEW0tNLSVUvPSaN5SfZKio3uZA6tdDtfMZ05yPGghtmDhZAbTiAO6UEdMPB/cDCYDQv2R/P9gj8/5kdMl0+C3cy5mLPHtcncmOpRAVUBEJoBWmAWU7wGclaW5rFxZZYkiRYRT4PGBh104Q8BCkeOx7ihqfYOQl1hU8EQ/1KUAJMkODSx4wqHejr6RDTxp2ArHoocg8WDq8F7IOrmhvhghyg8PvzpQTBYIA02pAfuGZ4Y0TCf5y98dL4wrwaCsSZ7ylXPXjIDXMcEWcEYelTNOB0IqhNCJciaufTYTiiBSGyjXZ7GuIxxhIEiwANDIPhZlG1BEW3jdWHepaUUQo59wZWrmHRfYw2UQvIZTHZ2eJvRvdjiZgZu1bUcGFRow3gYQR/YsPNgezgDYwQPTlGXtjQb5i3zhnkS4zPNXOK5gkmZDS6wjChIQIMAeIwjSaMRlSVZkZVZxM5Eo19y2GA8jrehGGiBw0AxonA3vgPcKiMks1jQyRovj/dq4TKyDmW00ilW9bnfbaWXkNg72qB9KsFkruplzBqQ4yEcdoGEHJADO7wY8nD6IAkaeEOGs1RzO+X5+fy8ziXcPH+3OZHZgQt2n6GYGleAIiEkVIM47CRADQ2UYHbPOrM9SwZfNCYAAY8OCwSCIJE4BuNhHAMAb8WSKY84RWH/+rYWLta5Qx966pNMT5YfwJ+PLp5voAWvMnPjQD+Og1UYweNwfShBMIggwPnw9wEfiIN9SLL/Om+ZP+/nry9niwnxOS3mBCYmMOYzJUOyU7JBIlYh0NiLx8YSkkyRIlBRpPmzYyIBqCg0YGAkGAWNiIkcMRoGatjgXqm18Jw7/UjLf0m0d397gdGxXN/FapNCg8qJkz7r/HyWvE2kCoZYQg7gi/7wy7AYCodHsHhgBhfQIL+A/IfND1vDDo+XfD0/nc8T1Owi59YYJmvCwSkmGIwglAMbUhSwSGd3doCQlEaBEpSeADwAhRYeAoaiRQXAUBcOGXmB0S+/CSo1JUWWi8I/C+FuvCAuiUoaVJnRlsAybmc6187oDepLnL+RTPwlrA3J8Bt4c0i9qIUoPDlcAFl4O/DTDvK2fIknJBXLGCwTSSQ5UcfrmI9zUiEGelhoaPSkgSDFanSG0CiHFdoBhh4GFloUMrY4wcALXBxygeG4AFAYCgIXBcNtez7nwt2uQwBDxtbEFQmIrXt2qmx0x8WtTbL/BLnEX2CDyIUBvANiw9eDCfsv3geF4BAO01UOnC/wkoTyT8uushMSSRAyFsaKuCEtZGiEVKQhGaCEokmQK1GKalgGUTA8OiI8BBA6aOyXvHgQfAAgEjxmPIOmQLnOplL6brQ//J72TmBiNieavEOqqYgxqRbtlix9r7Y/wTLLV7k1reszasFHuY/Ds+APofHi5SBFTHjMRbwpP3tunajhmufccJ7hEYkkMlnmhBGkEHGQGpEoEEpxsqQcyBGCaARcQBgcCgyODMcOGz7GcGQg+vBAVBTaOGPgPWhChvN51XeaxPVlx+aNH0h3Ar+n/y+WjpSgbv54k+LHFGbZflu+qHmVw+tVfLHd3awSR8RXw+/h/dAJ/4QF7Mh1yWvne7DZsGKXcxLZBwkkgCF7zbVO2jBKz1koKilGccoACg0EApSihJxoGGFxQwcPBIPgYXGBjgwBw6NGh4fHQA1nGL8Rt6kzY3rufOKKM+luoJEwnMfyh+LkJ1leUdiRe3vk2dau1frYeG741sa+qpmNT5NCPjL8EK0jzwtBuLFurJ/yHGyY1o9nXBEDARyMaXaS6SUZKrIiB45q0uANBSSEGhGQIAYaDAAcgREOCAIBwtFwYEQhotAhOGMOvshYlxkBRaIbaMLcdTJ1tMR7xpY6K2z+r0/Jtovex7Mw37Wsattwbuzn/VS/a/Y95Tkq5p6SEGbzlblCXwXPi17CfbDoXPfz6GgC6wQwjCGBmM3QuEmxUEc5jabNUUYBN8BBNDSQowzWwGBC4RiRIBhmXOHxiMQKiAEDoA8ccDnAwHEfLSAlbjfczlV27b74X6W4B6wvSm2qbrfo+lH92veqhQdSLzkjpas0e0faRv7ZnNWvhiuPJXjVSf0w+MlgBO+Idj/dZwmQKq7Ys5kqQSgaYxiLpRE8ejaTTCoJAkQgKDgxmOHwKAsBQsDAQYAABCBayMih4NHGEQyKQo4RHyCDQ3gGiaWqteHLp7H1PgAAgHf+RKvWrNwKK+Zc60qhfc02qu3tpfEneWjI5iVfSuMUuIbcMUs2a8E6TPcoOhdwEuxZiiYiJs3QlOK6P140G486CntqpFgEI0wQZDgIAEgseFh45MFixMJ17NgiAMOigWBBY8Aj4wpiIOfo1w0mWKizkDwWHgDw7mesKGQcUUtq04bcml5fOrnjzbmlPGpcLyvNn5rvDxcsXYh/onKWTY46B/KRHSJi7+RsMoB1mJpdJHQk5EFsyCbkMcAYZRTL2cgqtgAQHiLhCAAs7GB4CcY9IA4sDFQMaBAQCIs59MJj/EInXMHYEwpfYs2HMrbf/FAdAMwvPyz3v8rbtvn5c4bXJv5/+VEPy7J4kt0e+67P612vwxvsZ1PXQI740zBrD/ET4xjF2xgYKjuLW9SjsyxjMpBNAM4tQ6S4BhezjBQcBig4CApFBYSj4YgAheEO18BgCBZ4jBEXh+AYkTAGZOB0waKv4fU9KvekUgCA/YW6mdNe/r3Ds1NOOrO4qL/e4OO/P+3dZbvSlsvtwZFkCoQZ5+QwTIiQBKmCCOPxCZqw+Cw6ZQlJkaiD8JRD5QhhIzuJAGAAoYZQFLAi4AGAWKiogCAsJHT0IaHYY6FGBQUz8BgG4rupvbd07X2etwgAgOFzUvrPuup0p+3lZz6cznZ7rS9FRRugBwNCkoTI9NjljDrTUhSQiJjWYbHpOmygBwgFaGATIdAijKWEACAIQKkJVGQAHDAi4gCxEEHDoTAkKAQJChsDGhIuoIFZBd6H5sD4ImLWdoQAPvRTYV5R5F+VvKEYbVvb7tKP1eREKAYJWCQwYRjzXGp2xKJJB3WyALVQQwoBTUQDimCkiToICAEBSIACA3owTAYiow4nboEwIDQqAARGhoHhoHDsF/eFO+iErUMV5HIrJonxcKqHPrIqH2F63ndcrdeY6q4X+jjDt7VlRZWgTtQThvDjS4SdGTFUZgnZqAwxyQnAJouHAiHQopwGqJFwEBqICAEMRRFWeEAQFIiFGwgNGXpoCNDAwbBLXBxigBM9CeMs3EHrvyp6W04f32QAI+D5fbkfP0z9ENo8hXaM9KMQ7SJIiTkJTDAEPiND4BAWamhgQAa4oATKUEbTUHN0BuFwOAilIgNAAhQAERHh4XGBglG4ATDRECgQCIXEMzo4IMARQAlhEXq2RfWcPujKAACGF+ZOr8E/V9VWU/Oh34PorfkPbJPiU2EQ4mImMJtw6WYOHurFy/FZ4KAB2kxrEA4lx6YAQEJJCIJRKAg1RKEiIoEwJHA4HseJE/uIIWB4VADwsOIOCCwIAWugCoIrYqmxQoRFtZn/Fa7rblb9/r0VG45n5JaChIopTDnhEZLNVPhwJE6z1GLCwAClNKAMaUYMSmkCUAgUjEgkIxQAiBQyR3g4AjYICB2v4bhBhiAHgqDoIwMOZCAOPGNqCKpPCMyMwJbJ0IKxg3S3l1uW++V72dDpyC4fhqxkFClB7E3oyTnVSupJDyjSTkSBi+ppdsQgEnJEIhwwFAUCKDgyiRolUwBDPD0qFABCYGChxt1Y4IhRCPTR4gnn2AcBTI6oCa5iinzGJRQJRLOQfpTr/565u/ynXZdOX7vtX1/C3rnHS3C0XtQdFlNOjvJ/m3nDNWkOyWeGmBoC8RCF8ElnnaQPA4yGgoNgHA2MBKMoBlPzhDUcBgaPQAJB6PBRaFHjA3gwJOYYAQaeA9ysTqsJRYEYmUqwXPmvTZeXUTftlHz83zt85ufvHLwmsdPRJg9FkCDZ2JmiPKuNMMIyLWWHGHUgBWoWkH2cADgEBYHgqSgwmUgARARGcQCgQDB8TDg0+uBw0HBQFHwUHiIcPAgoaoFfY9uxVFtI/NtYJzWsHU8lVV1Jh97t11s6b+bILkzHjIIdqCLqAcExcjxwDswZdwcWdWgxokcwNCShYwIviYYDA0QGgAQxJCEIGSAonEgUAgOAAw2GDkKBgAAcSAxA4GDKYYaiFKpDhDzwe1/xG6b5k9TbUeMLx5pfOGPaNnrSPaPYUedwEJRBZ9ANKFIeEMy0+Q9nMLJB2TSMKkQPHRgALhp56QAYGg60EDyBiKL0SDCRxBWKEwZAAQNAyEFho4OjwUfAQyEjGQAMGDcoOzFcSCtUu7+t8oXPNLd3SV//k+a07r1t9e5wRfV87OGF4fvtWWcP20nLfkcwvXvIdMHHa9xjS+04NgeYnMxZPBsYoEB96KgRMCgKETAkYVQUlIxDCCQCBgUgEYODgMhoYUiMMNSYYch4AoweFlicQkBRfxF8Rz7DalobHP/7yrekM9NEptuPqkJ3HXuu8Zer+uWm9fz+3Vo3rB15/zK22PC/ePWQ9HlmDaRM8zBJH4lATCE1FBSEBsENkUKiTwQoFQqoAIkDDg4IDBw1fBQEOGJwtFBgSJwBB4j3oNiiBuygzjivI7ezOd+gI2kDxW+N9H/9u+3JFeqSnOeudPGq2FPLP62ybJVZ1utkjT7+HU7tsIJIDR5CITiN4VMCRUQFhyFAgZExCMKTYRwViQiBSCAyFgqEgo2GGgTFPmoYJhLnwHHiDIgC4LRcM0dcE62yuZASJZoqPxi5/HNpZ9uaHBnkggmHwY9/l/LLaA/K5I/xCMQYT+iQhI/ImPScxvREpQgfceCDApBxwFAwMgLjIBIEqEnUOBKJjIpAoI0Og41AR8LGBIxEIXAbgMe4gch5NUBDMF6RnIDgc1D8BtF+3li3jlq9bmSqWdDTcn7nBJz4g/gP7KEOm2EBaaDHeDMIB1NHnxmYNNIJDSABONChHSIwOCgSFQYYQDiEmgAhEIlAQQDAyAN8wRAUYuAwtBhDcUAGxASYITHUAYWxLnkH3uoiAySUkSBU/nEgRyG345Y+kaSrb41VJ6a8kHOHw/C6H8QONx8cR/HwER6hU55zY1pwArN0AmQbffRDHiAwLBKMAiEklIgAMgphFDoAGYwGQAREISMODQIEjhMcMAw+bJBDb0AgcgA6mkQrogdC4DsBqN70Zfjm3HfEhT1h3xitXRRsz1Pv0FWhpYk/wIOQCfEH/A/8i/3AU6X79DaYVCT60AHgyLCDhMcZAgQgFMbDeAqKYAgLDQAdHImAoHAMGv3QDhoWPWIMrFhwBwB8YOcIhtRM5lpVG5xF2dIv9ePCEbJtm4p6an0vHH7Zj29zzbvc+8b+WagH24EaEKCww47mQz744QIDjAnFMXLgQSICA2PhQMBwEJmEYTBGQTAKDhh+wTHgYYFDBo8YBYw6MCI8Gt4cQBAgBBoGOkYRdfAlA4qihsIvffmqatuVRqGNiWW9tpeFe512acuTmSykMMkKwQ3xIQk8/H+8QK4+vOiFQIigwMDDCgwOQ4NAEUAoiQgT8BCFiQZDgaKAQMBAMAqOjj4AL0PG/dCDHgKKHCBoh0ngzkFN291IJ5lpFIIZpQTwnoIGwVcMaLzGOdn+oY/AZocOoDRiGxDUwHjx+HL3AbEwI4IioZGQqAhgCM4AEBwOw1AyiSGJGoIgECAECjkIOfICF0TEFjZwdBB06IiHeFjgBmfAwOb6bSL3Ts7UZe3VyKIfawBQSM80DdcVhbes6TkWYKtI06D+Ckcv/H+B/oHDAAFBOJHBweAIMPCwxt3BEaOBAQCKwSQShCNBSDg4CIAKRw1CHzXGOOJ82NHGOQKBY+iAB/QDf9DA0ImqQEF00BJ/Fz8qzADAl4ma/1f6f2nXnKZke23YX2/QNf5ozP8k4B8Q/yD8BxAViAYNDACjYBEBIFQk9oNDUXAYSiHAFFowDkTAho1EIbBgYNTo6OMcMvhBDwUYMJ5xxRgywB8MHjfm0rrhhFphKmhqNxC8u9q/8YSot2iXW8ztM1PsvS/llna8V1cb4rnOeYXfoBEoVKzoGChoWCAGLAgtHDp6ZCQEgURiwETDAUPBQXgIBTi0bygIgRwwDBvG0JGRDxF3oHFDDzDgucuc9lTkdXyzhkCz654wE/cve9XiXJeyMLVH7bG1HX64XbTU8aCCjP+k7+LNGKBYIDgsBBKABGGPYzQgLAgtLBCCMgQEFAgG48gwDBk+5DBBQdEBWCOHDIQMgB2u3wRw4DDBzKW3U232rqMbTcpM0YoAot9JzZPbz30z+P/5eGap8W7naN3goqPIF6PhPjIaeBzBuMACByGGg0ZFgYMCIkEBGAJAEwEAQFCMSCHQgGON/ACjAAj0IXDwyHEgAeP4YnxxPwxAuqLi1F1pi2qHmcxzNfqeeW9k36f+z0t79U3Nc0J5uLQ6DmrHqPb/b8z5RfSf1IKH4RoACB94scFDYLHwGBaOHoUzZgAMpQlgFDraAIWCB2EowOBf5ANecDA4ADEUDh453oDxEOML53ECRzKVFV53m+4Uynbybs0Azm+HI9a8zCtefHnPXDHhsd161O6uerrvypeRnPjoGGAQgf0gLjE2BCoyDC0WOupAQw6EF/SYIDgAA4kWExs6AAwH4fDQwJGAB4wWN3AgYJxwmAMACoLA1NnPzrwVU+SYQVAYgfiVMgCA8SYy+5azPSLTd9Zf25Np8lqfzwtN53v0uQTyBfiAeoEDA7GCI8C4A0ZEglBxQGIbOjw6FBECG4ZAAREIBATFQ4BRA0CHhX4QLKxDjRMoRAZyDtfpFYY3Z/dmo6Tb1ciEEw0pSP+3JVQljx+q85LQb/G87OjWn4X9RrZe9SHwi8ZwEUygoYeHYUKQkUEoRHRY4GWMDsc5JCga+hhgGCIIDYkWijCCDQUfdmkjHmLEQeIKDw8WWLDqvK08b9AtpDkiREXnzlwnAOlfr0tbT+hXxMhU8YZ+udOyDgy79d33na8PMdhhM6QHAtjwDoB7eCgkEABBBl3sZYstbiMxccWGxPYykMDRkOEwMCBjIBAdNQw07EGhgYcnSERhmmE7MN4MvBPncLMqiNw1ZwC/HTD53zQxU88b9ONit/bR7eLBj5zewBUlbyggGP/FXWzxE+Y4wmCwiEHISMAfNEYwbtCxoyEQQQBYPEIxB2IFAlFgEAjDUdBRYOCDjveAhxYuwQo4Qqqagp+LagDxYjG+5gBef8jIv1rybxa/pbMfXcwfrao7ugxhE1MRI/oLKnh8hD12SNAYIOglLvxHC48ZGvpyj4AF4QQGxY4VxxDwAGAgAgQGkYkoM9ZQ6MhvdAA+ClswbUa6co1iKbeqbaUZzBygsYTxxbsdJHOaf/FsS0ZcdcF/rAnThf9EZ7eIfRXfDweFAwZiu8gLXBD9AwTHggZivwA0HA2ARMBAcTkgHDQMGABEgSCYCAw/1FD8PuCHy4CReDETwDIsc4uQSuQoAXT+HOJxE8RScp0Pq8Eq29We9YbVZW3jbeV8tegMh424PLzUBwWAY/twgoKDwyAvgkCCwYiAWAAMxIFRmMhB4AAUCNAgcxxwWLwDgMf9N6tHvJi8C8cL3c4skgnbCRY73nBV729EHEoJtxz0Pr02tvzD4fadsL+8DfMi6u+E+aL5gf8B98IBBDBAtF8sKhIxIAAFASJDcAbiBXfRcY4ABKCBEINQETixQAAYTBsAQB7sDPhtKBVwYNcFdbTpLH7cQeffpWIsqA42cZmL3mX47qL3tqQrs+t1Vbet3Ie8+T+R+ogB8X9oARHcgEB+gWhokchYQ14SDMEBAMSJB2AEaDACFQVCAkZDD0JBwDAMEBACCOM1pp346zgRrDO8CL8mPlFtuUyFYiJirffa+bC7Wr8rzF8zQUb9ryX93xJ/O2+BlxLhucQwDIGD4F+8wS08BBALHw36cB0JhsWBHR0VhkBhDvsQgQEoGGwA7LAQIHhABmjBrJMUnM2RFXvFaYCCFQP0jk1BYgkzMVVtoU2hAoV99P+6pid1SciBgq0FSuiH+YGEy38xBg4GIGLHX/D25d2HAMNg2OM69rDYUAjMwf+Aox9aCAQLeQFQLDwDEBUBK/PQTrl/S+9f2lW4Ud7V2NXf0fTju8TMNOWpcmRGamF/E5wdsO9d+o1mJuFcz6R8WSa1dHgYKh8MXwQDA/6AwhYE4U9fUKC9aGA4AAEIxwAhseGGCRjHD4WKBkIhBoICIIIITbAIRtQzcwSa/1gZPHrXvJvVQTNgPidKuCJdmVNHkSaeWmVo4fsXdgUd0o2qnd0vqy54+cTWUHvRgwlkw86wG25+sQmJAQKNBCKDR4HiHu9CMIYjRkeF/qAHPCAcJ2AA/CACCadEWTCTzSQ5g7qGomXZndXkpQvgksMMPW5tjqNQB5bWCA6OF7odWwBPyUYZF1C29wUzsQU2iADgb6H+ojSIMADwAgagIJHR8BF+B8aEDkLCQEMO5xf+oHFAAYDLgnUguSXKMrowk+yWvJuo2sMYxlTQDpjzlFVSky6ZxDNL6NCxo3MGvUIDyi+zduU6IRfQAzlhBJpg4BFQoH8xgcELdZhA4h4vYNzhMX4FxEQCsEYHjIXtixP6jT9A3OMzMD66YMBnVhVJIASLdjvudN2vDhPMuHxXpY4WU9skEmjnMoFBU9JaABsM59i3MRfgIp1TKJZIAfNVs1eggQuPB2aYh12AsAA4HA8Y1OAABB/IAQABI+AfZsD+gRYSAzlUApvjXzWQMGdIsKgz5o7iIcMVzNm+pq49bQmlCONoBMYV6BppD9n9T8Q7fQPLySUnUjxBDYmJ7KsaU8dEdiDgbKAgAdFwH0SIBgvwi+ABGkS4jhOMGuAH6iAE6hcqGLnouj4jUuL7GfRbuD9y/ErXhUUAB5gWr6kFXIwJHEFKII9tj7ElwQq/xF7EMa5CpKLfoL7OnuJFxAL+Vb0gDQg48MNg4EICOoMe1DAeRvCEGhITmQMM/tCEyz9GrdrSUQ7QoWfR3cYQxD0JXEEjgIkB3SaPqkZWRlGiOoh6Ioy/A9eBmwPUaJPOJvKE/BYCkSqbvoE/4YIAA7gPGwGHy6E4sLB7kKEx3MUfxuvxHBDEx7gzSsasQU/x6JxhUTEz7XKeFb2TuKHMNfxNAIwdZVnQItriWjBMW2BAsI5PgA28DQKKNwCLjHVBqvOqEvBzp3BCXAtpwBCFffjzsHYowQEkBgABFw62Tv6p+JrOjKzqXDO7Zq5VO5dxZcgyECOYPh9jXK0dVoOWFdiS/hJ7AQ/8GmsGC1DZcEl0ztIJHNS9VgIFN4nSxC8nfNgMLJTDClTnjLqELunAEf9jOg9kzbHdgkOxu1G7OR+d+UmSGQzO+QCtJmBG0/AK0sHRhTPyzFTFWYQay0XiO4pkeLuuKqPwzfaMEpITk+yS4gQbduGK28qMOpS2u1T9150v2XEhn4reKr7VM1VUD11m0xcHPqubOCI4QECzzXEO2EayU2yQTfcquIZdg88xr0CvcM60LeRVQNDXaQnOCfveeC4eNWImyJlkxq/a6N3I4gRWZwgbUtLLHKf0kFeNJPMu9p2RAk4CcKDWT4NDZzfqn2ABNJbImaBnRu8BuCP3CrVBEhL4RWDmgpN8dN3NjSltbqlmWtPStW5V2JvlTIto6bDNYup5xdWslxEvNyts4FDhwMyYEBAKR+EABWAHygvJG7IXLucIaJEP5ddxU28pOnhnfRk9VasKRcxl5Fa4/2nbbYCpErikBDft1c/ubgEHDIfZ9C99HdYpjKwC7oA3vpVgh81aIl8F9sAym5Lb385MLbrw3qCtmF4QH+i6pEqEoSaiIWVnoiUVHDhs8EfmIjpRgW2AO98KM0jUkgh2nAZCHtpzVVicCLjx6xYS4Rb17sYi1kXUrEWFBJY1BLgO7aetK8toGhn8l0nS3tkuZNb1CUcWdNY0QZfFFTRjfv9t0jcpOk8fOkxwPG2r/g8QNE7YgbIC0BFMZC2O43Yc9kWOZ8uaaU0q4AgrEFOuqAq8M6k4t8flPNx66i0W5mOkyGU1vk3fK0s0FUQ0ikN/0angONvcdCKKvkWD09wT3DYBAA==", "tipX": 377.11, "tipY": 185.67, "clawAngle": 0.3054, "spreadSign": 1, "spreadWeight": 1.0}};
const PAW_BEAN_ORDER = ['main', 'toe0', 'toe1', 'toe2', 'toe3'];

__exp["PAW_ASSET_SIZE"] = PAW_ASSET_SIZE;
__exp["PAW_BOUNDS"] = PAW_BOUNDS;
__exp["PAW_FUR_LAYER_URI"] = PAW_FUR_LAYER_URI;
__exp["PAW_FUR_OVERHANG"] = PAW_FUR_OVERHANG;
__exp["PAW_BEAN_LAYERS"] = PAW_BEAN_LAYERS;
__exp["PAW_BEAN_ORDER"] = PAW_BEAN_ORDER;

},
"src/core/pawAudio.js": function (__exp, __req) {
// 管什麼：純 Web Audio API 程式合成柔音引擎（軟膠悶噗、果凍回彈、28Hz 低頻暖呼嚕、肉球開花柔振與小爪輕響；預設靜音、0 外部音檔、0 連網）。
// 誰呼叫：pawPad.js（肉掌互動舞台右上靜音切換鈕控制）與 companionRuntime.js（擊掌輕拍音）。
// 關鍵數值：預設 muted=true；呼嚕基頻 28Hz＋56Hz 諧波配 0.45Hz 呼吸調變；全音量克制於 0.025–0.075 避免突兀。

function getAudioContextCtor() {
  if (typeof window === "undefined") return null;
  return window.AudioContext || window.webkitAudioContext || null;
}

function createPawAudioEngine({ muted = true } = {}) {
  let isMuted = Boolean(muted);
  let ctx = null;
  let noiseBuffer = null;
  let purrNodes = null;
  let purrTarget = 0;

  const ensureContext = () => {
    if (isMuted) return null;
    const Ctor = getAudioContextCtor();
    if (!Ctor) return null;
    if (!ctx) {
      try {
        ctx = new Ctor();
      } catch {
        return null;
      }
    }
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const ensureNoiseBuffer = (ac) => {
    if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) return noiseBuffer;
    const len = Math.floor(ac.sampleRate * 0.25);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    // 簡易柔和粉紅感雜訊，用於模擬軟墊輕悶空氣聲
    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.92 * b0 + white * 0.08;
      b1 = 0.72 * b1 + b0 * 0.28;
      data[i] = b1 * 2.2;
    }
    noiseBuffer = buf;
    return buf;
  };

  const ensurePurrGraph = (ac) => {
    if (purrNodes) return purrNodes;
    const osc1 = ac.createOscillator();
    const osc2 = ac.createOscillator();
    const lfo = ac.createOscillator();
    const lfoDepth = ac.createGain();
    const mixGain = ac.createGain();
    const filter = ac.createBiquadFilter();
    const outGain = ac.createGain();

    // 28Hz 貓咪呼嚕主頻＋56Hz 溫潤泛音，搭配緩慢呼吸節律起伏
    osc1.type = "triangle";
    osc1.frequency.value = 28;
    osc2.type = "sine";
    osc2.frequency.value = 56;

    const osc2Gain = ac.createGain();
    osc2Gain.gain.value = 0.42;

    lfo.type = "sine";
    lfo.frequency.value = 0.48;
    lfoDepth.gain.value = 0.24;

    mixGain.gain.value = 0.76;
    filter.type = "lowpass";
    filter.frequency.value = 135;
    filter.Q.value = 1.4;

    outGain.gain.value = 0.0001;

    osc1.connect(mixGain);
    osc2.connect(osc2Gain);
    osc2Gain.connect(mixGain);
    lfo.connect(lfoDepth);
    lfoDepth.connect(mixGain.gain);
    mixGain.connect(filter);
    filter.connect(outGain);
    outGain.connect(ac.destination);

    osc1.start();
    osc2.start();
    lfo.start();

    purrNodes = { osc1, osc2, lfo, outGain };
    return purrNodes;
  };

  const stopPurrNow = () => {
    if (!purrNodes || !ctx) return;
    const t = ctx.currentTime;
    purrNodes.outGain.gain.cancelScheduledValues(t);
    purrNodes.outGain.gain.setTargetAtTime(0.0001, t, 0.05);
  };

  const api = {
    isMuted() {
      return isMuted;
    },

    setMuted(next) {
      isMuted = Boolean(next);
      if (isMuted) {
        purrTarget = 0;
        stopPurrNow();
      } else {
        ensureContext();
      }
      return isMuted;
    },

    toggleMute() {
      return api.setMuted(!isMuted);
    },

    // 按壓軟墊：柔和低沉「噗」悶音＋微空氣感
    playSquish(intensity = 0.7) {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const amt = Math.max(0.2, Math.min(1, Number(intensity) || 0.7));

      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const lpf = ac.createBiquadFilter();

      osc.type = "sine";
      osc.frequency.setValueAtTime(190 + amt * 36, now);
      osc.frequency.exponentialRampToValueAtTime(104, now + 0.085);

      lpf.type = "lowpass";
      lpf.frequency.value = 380;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.052 * amt, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

      osc.connect(lpf);
      lpf.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.12);

      // 極輕微軟膠絨面氣流聲
      const src = ac.createBufferSource();
      src.buffer = ensureNoiseBuffer(ac);
      const bpf = ac.createBiquadFilter();
      bpf.type = "bandpass";
      bpf.frequency.value = 310;
      bpf.Q.value = 1.2;
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.016 * amt, now + 0.01);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      src.connect(bpf);
      bpf.connect(ng);
      ng.connect(ac.destination);
      src.start(now);
      src.stop(now + 0.065);
    },

    // 鬆手果凍回彈：極柔和上揚回震微音
    playRelease(intensity = 0.6) {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const amt = Math.max(0.2, Math.min(1, Number(intensity) || 0.6));

      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(126, now);
      osc.frequency.exponentialRampToValueAtTime(174, now + 0.07);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.03 * amt, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    },

    // 持續 28Hz 暖呼嚕共振（0 = 靜止，1 = 滿足呼嚕）
    setPurrLevel(level = 0) {
      const clamped = Math.max(0, Math.min(1, Number(level) || 0));
      purrTarget = clamped;
      if (isMuted || clamped < 0.02) {
        stopPurrNow();
        return;
      }
      const ac = ensureContext();
      if (!ac) return;
      const graph = ensurePurrGraph(ac);
      const now = ac.currentTime;
      graph.outGain.gain.cancelScheduledValues(now);
      graph.outGain.gain.setTargetAtTime(0.058 * clamped, now, 0.12);
    },

    // 肉球開花（Spready Toes）：溫柔微顫泛音
    playBloom() {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const notes = [392, 523.25, 659.25];
      notes.forEach((freq, idx) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        const t0 = now + idx * 0.045;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(0.024, t0 + 0.022);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(t0);
        osc.stop(t0 + 0.35);
      });
    },

    // 長按亮爪輕聲警告／彈爪
    playClawOut() {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.04);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.028, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    },

    // 貼玻璃擊掌輕拍音
    playHighFive() {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.09);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    },

    destroy() {
      purrTarget = 0;
      if (purrNodes) {
        try {
          purrNodes.osc1.stop();
          purrNodes.osc2.stop();
          purrNodes.lfo.stop();
        } catch {
          // 忽略已停止節點
        }
        purrNodes = null;
      }
      if (ctx) {
        try {
          ctx.close();
        } catch {
          // 忽略
        }
        ctx = null;
      }
      noiseBuffer = null;
    },
  };

  return api;
}

__exp["createPawAudioEngine"] = createPawAudioEngine;

},
"src/core/pawMeshWarp.js": function (__exp, __req) {
// 管什麼：純 Canvas 2D 14×14 彈性彈簧質點網格與仿射三角形貼圖引擎（像素級軟 Q 凹陷／體積守恆外鼓／黏滯揉捏／欠阻尼果凍回彈／肉球開花外撐／擬真半透明小指甲）。
// 誰呼叫：pawPad.js、tests/core.test.mjs 與 tools/capture_qa_v14.mjs。
// 關鍵數值：MESH_DIV = 14（15×15 = 225 質點、392 三角形）；仿射裁切微擴 0.8px 徹底消滅三角形接縫黑線；60fps 零 WebGL。

const { PAW_ASSET_SIZE, PAW_BEAN_LAYERS } = __req("src/core/pawAssets.js");

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};

const MESH_DIV = 14;
const MESH_COLS = MESH_DIV + 1; // 15
const MESH_ROWS = MESH_DIV + 1; // 15

const TOES_META = [
  PAW_BEAN_LAYERS.toe0,
  PAW_BEAN_LAYERS.toe1,
  PAW_BEAN_LAYERS.toe2,
  PAW_BEAN_LAYERS.toe3,
];
const MAIN_META = PAW_BEAN_LAYERS.main;

// 建立 14×14 彈性網格（全部座標皆採 512×512 照片母空間，純數學零 DOM 依賴）
function createPawMeshState() {
  const S = PAW_ASSET_SIZE;
  const verts = [];
  const pivotX = MAIN_META.cx;
  const pivotY = MAIN_META.cy + 14;

  for (let iy = 0; iy < MESH_ROWS; iy += 1) {
    const v = iy / MESH_DIV;
    const ry = v * S;
    for (let ix = 0; ix < MESH_COLS; ix += 1) {
      const u = ix / MESH_DIV;
      const rx = u * S;

      // 手腕底部溫和錨定，確保揉捏與回彈時上部四趾與大掌墊 Q 彈晃動而腕根穩重
      const wristPin = smoothstep(0.76, 0.98, v);

      // 預計算每個頂點受 4 顆趾豆「肉球開花（Spready Toes）」影響權重（僅覆蓋趾部上半，絕不扯歪大掌墊！）
      const toeW = [0, 0, 0, 0];
      let sumW = 0;
      const upperGate = smoothstep(325, 255, ry);
      if (upperGate > 0.001) {
        for (let t = 0; t < 4; t += 1) {
          const tm = TOES_META[t];
          // 趾峰略高於豆心，連同趾豆上方細毛一起自然外扇展開！
          const d = Math.hypot((rx - tm.cx) * 1.02, (ry - (tm.cy - 18)) * 0.84);
          const w = Math.exp(-0.5 * (d / 58) * (d / 58)) * upperGate;
          toeW[t] = w;
          sumW += w;
        }
        if (sumW > 1) {
          for (let t = 0; t < 4; t += 1) toeW[t] /= sumW;
        }
      }

      // 預計算該頂點在滿額開花（±17°）時的目標偏移向量，步進時 O(1) 乘法即可！
      let bloomDx = 0;
      let bloomDy = 0;
      const maxSpreadRad = (17 * Math.PI) / 180;
      for (let t = 0; t < 4; t += 1) {
        const w = toeW[t];
        if (w < 0.002) continue;
        const tm = TOES_META[t];
        const ang = tm.spreadSign * maxSpreadRad * tm.spreadWeight;
        const radial = 1 + 0.088 * (0.65 + 0.35 * tm.spreadWeight);
        const vx = (rx - pivotX) * radial;
        const vy = (ry - pivotY) * radial;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const tx = pivotX + (vx * ca - vy * sa);
        const ty = pivotY + (vx * sa + vy * ca);
        bloomDx += (tx - rx) * w;
        bloomDy += (ty - ry) * w;
      }

      verts.push({
        ix,
        iy,
        rx,
        ry,
        dx: 0,
        dy: 0,
        vx: 0,
        vy: 0,
        wristPin,
        bloomDx,
        bloomDy,
        // 供跳過純透明外框三角形加速
        active: rx >= 42 && rx <= 470 && ry >= 24 && ry <= 506,
      });
    }
  }

  return {
    div: MESH_DIV,
    cols: MESH_COLS,
    rows: MESH_ROWS,
    size: S,
    verts,
    // 連續互動量（供貼圖上層渲染指腹凹窩陰影、壓緣透紅次表面光澤與探爪）
    pressX: MAIN_META.cx,
    pressY: MAIN_META.cy,
    pressStrength: 0,
    hoverX: MAIN_META.cx,
    hoverY: MAIN_META.cy,
    hoverStrength: 0,
    kneadShearX: 0,
    kneadShearY: 0,
    lastPointerX: MAIN_META.cx,
    lastPointerY: MAIN_META.cy,
  };
}

// 瞬間按下軟 Q 衝量：指腹周圍組織立即向四周體積守恆鼓脹
function applyMeshSquishImpulse(mesh, x512, y512, radius = 78, strength = 1) {
  const s = clamp(strength, 0.25, 1.4);
  for (const v of mesh.verts) {
    const mobile = 1 - v.wristPin * 0.86;
    if (mobile <= 0.02) continue;
    const ox = v.rx + v.dx - x512;
    const oy = v.ry + v.dy - y512;
    const dist = Math.hypot(ox, oy);
    if (dist > radius * 2.2) continue;

    // 內圈微凹、外環（r ≈ 0.35R..1.3R）強外推鼓脹！
    const rn = dist / radius;
    const ring = Math.exp(-Math.pow((rn - 0.62) / 0.52, 2));
    const corePull = Math.exp(-Math.pow(rn / 0.28, 2));
    const nx = dist > 0.5 ? ox / dist : 0;
    const ny = dist > 0.5 ? oy / dist : 0;

    const radialKick = (ring * 135 - corePull * 38) * s * mobile;
    v.vx += nx * radialKick;
    v.vy += ny * radialKick + corePull * 34 * s * mobile;
  }
}

// 拖曳揉捏黏滯剪力：按住滑鼠畫圓或橫拉時，真實像素黏著指腹被軟 Q 拉歪！
function applyMeshKneadImpulse(mesh, x512, y512, deltaX512, deltaY512) {
  const dx = clamp(deltaX512, -32, 32);
  const dy = clamp(deltaY512, -32, 32);
  if (Math.hypot(dx, dy) < 0.15) return;

  mesh.kneadShearX = clamp(mesh.kneadShearX + dx * 0.72, -26, 26);
  mesh.kneadShearY = clamp(mesh.kneadShearY + dy * 0.72, -26, 26);

  for (const v of mesh.verts) {
    const mobile = 1 - v.wristPin * 0.84;
    if (mobile <= 0.02) continue;
    const d = Math.hypot(v.rx + v.dx - x512, v.ry + v.dy - y512);
    if (d > 175) continue;
    const w = Math.exp(-0.5 * (d / 74) * (d / 74)) * mobile;
    v.vx += dx * 22 * w;
    v.vy += dy * 22 * w;
  }
}

// 鬆手瞬間欠阻尼果凍 Q 彈回震脈衝（產生 1.5–2 下明顯麻糬軟彈！）
function applyMeshReleaseImpulse(mesh) {
  for (const v of mesh.verts) {
    const mobile = 1 - v.wristPin * 0.85;
    if (mobile <= 0.02) continue;
    // 反方向給予欠阻尼回彈動能，讓原本外鼓與拉歪的像素明顯「ㄉㄨㄞ ㄉㄨㄞ」震回去！
    v.vx = v.vx * 1.15 - v.dx * 14.5 * mobile;
    v.vy = v.vy * 1.15 - v.dy * 14.5 * mobile;
  }
}

// 每幀步進 14×14 軟組織彈簧質點網格
function stepPawMesh(
  mesh,
  dt,
  {
    pointerX = 256,
    pointerY = 290,
    inside = false,
    down = false,
    activePadKind = null,
    hoverPadId = null,
    pressure = 0,
    bloomAmount = 0,
    recoilY = 0,
    tremorAmp = 0,
    time = 0,
  } = {},
) {
  const safeDt = clamp(dt, 0.001, 0.033);
  const { cols, rows, verts } = mesh;

  // 平滑追蹤按壓與懸停焦點（供表層指腹凹窩與次表面透紅光澤使用）
  if (down && activePadKind) {
    mesh.pressX = lerp(mesh.pressX, pointerX, clamp(safeDt * 24, 0, 1));
    mesh.pressY = lerp(mesh.pressY, pointerY, clamp(safeDt * 24, 0, 1));
  }
  mesh.pressStrength = lerp(mesh.pressStrength, down && activePadKind ? pressure : 0, clamp(safeDt * (down ? 18 : 26), 0, 1));

  if (inside && hoverPadId && !down) {
    mesh.hoverX = lerp(mesh.hoverX, pointerX, clamp(safeDt * 18, 0, 1));
    mesh.hoverY = lerp(mesh.hoverY, pointerY, clamp(safeDt * 18, 0, 1));
  }
  mesh.hoverStrength = lerp(mesh.hoverStrength, inside && hoverPadId && !down ? 1 : 0, clamp(safeDt * 12, 0, 1));

  // 揉捏剪力在按住時緩慢保持黏滯感，鬆手立即卸載
  const shearDecay = down ? Math.exp(-safeDt * 3.8) : Math.exp(-safeDt * 16.0);
  mesh.kneadShearX *= shearDecay;
  mesh.kneadShearY *= shearDecay;

  const isPalmPress = activePadKind === "palm";
  const pressRadius = isPalmPress ? 96 : 64;
  const bulgeAmp = isPalmPress ? 22.5 : 16.5;
  const pressEff = down && activePadKind ? clamp(pressure, 0, 1) : 0;
  const hoverEff = mesh.hoverStrength;
  const tremX = tremorAmp > 0.01 ? Math.sin(time * 58) * tremorAmp * 1.45 : 0;
  const tremY = tremorAmp > 0.01 ? Math.cos(time * 52) * tremorAmp * 0.95 : 0;
  const recoil512 = recoilY * 1.45;

  // 預先計算目標靜態位移（開花 + 按壓凹陷/體積守恆外鼓 + 揉捏剪力 + 懸停預膨脹 + 長按微顫微縮）
  const kHomeBase = 215;
  const kNeighbor = 132; // 相鄰質點剪力張力：讓整塊真實肉球與周圍絨毛平滑連帶變形！
  const cDamp = 8.4;     // 欠阻尼 ζ ≈ 0.27 → 鬆手 1.5–2 次明顯果凍軟彈！

  for (let i = 0; i < verts.length; i += 1) {
    const v = verts[i];
    const mobile = 1 - v.wristPin * 0.88;

    let tx = v.bloomDx * bloomAmount + tremX * mobile;
    let ty = v.bloomDy * bloomAmount + (recoil512 + tremY) * mobile;

    // 1) 游標靠近肉球：局部像素輕柔迎向指尖微膨脹（~1.5–2.5px）
    if (hoverEff > 0.01 && mobile > 0.02) {
      const hx = v.rx - mesh.hoverX;
      const hy = v.ry - mesh.hoverY;
      const hd = Math.hypot(hx, hy);
      if (hd < 96) {
        const hw = Math.exp(-0.5 * (hd / 46) * (hd / 46)) * hoverEff * mobile;
        const hnx = hd > 0.5 ? hx / hd : 0;
        const hny = hd > 0.5 ? hy / hd : 0;
        tx += hnx * 3.2 * hw;
        ty += (hny * 3.2 - 1.8) * hw;
      }
    }

    // 2) 按壓局部深陷＋體積守恆外鼓＋揉捏剪力拉歪
    if (pressEff > 0.008 && mobile > 0.02) {
      const ox = v.rx - mesh.pressX;
      const oy = v.ry - mesh.pressY;
      const dist = Math.hypot(ox, oy);
      if (dist < pressRadius * 2.4) {
        const rn = dist / pressRadius;
        const nx = dist > 0.5 ? ox / dist : 0;
        const ny = dist > 0.5 ? oy / dist : 0;
        // 指腹內芯（rn < 0.34）向內壓縮凹陷；中環（rn ≈ 0.45..1.45）體積守恆明顯向外鼓脹並推擠鄰豆與毛！
        const coreIndent = Math.exp(-Math.pow(rn / 0.34, 2));
        const outerBulge = Math.exp(-Math.pow((rn - 0.68) / 0.56, 2));
        const push = (outerBulge * bulgeAmp - coreIndent * 5.8) * pressEff * mobile;
        tx += nx * push;
        ty += ny * push + coreIndent * 6.5 * pressEff * mobile;

        // 拖曳揉捏：真實像素像軟麻糬黏著指腹偏移
        const kneadW = Math.exp(-0.5 * (dist / 84) * (dist / 84)) * mobile;
        tx += mesh.kneadShearX * kneadW;
        ty += mesh.kneadShearY * kneadW;
      }
    }

    // 鄰域 4-連通剪力彈簧耦合（保持真實照片肉球平滑連續，絕不產生銳利折角）
    let nbX = 0;
    let nbY = 0;
    let nbCount = 0;
    if (v.ix > 0) {
      const n = verts[i - 1];
      nbX += n.dx;
      nbY += n.dy;
      nbCount += 1;
    }
    if (v.ix < cols - 1) {
      const n = verts[i + 1];
      nbX += n.dx;
      nbY += n.dy;
      nbCount += 1;
    }
    if (v.iy > 0) {
      const n = verts[i - cols];
      nbX += n.dx;
      nbY += n.dy;
      nbCount += 1;
    }
    if (v.iy < rows - 1) {
      const n = verts[i + cols];
      nbX += n.dx;
      nbY += n.dy;
      nbCount += 1;
    }
    const lapX = nbCount > 0 ? nbX / nbCount - v.dx : 0;
    const lapY = nbCount > 0 ? nbY / nbCount - v.dy : 0;

    // 腕部剛性略高確保手腕平滑固定
    const kHome = kHomeBase * (1 + v.wristPin * 1.4);
    const damp = cDamp * (1 + v.wristPin * 0.7);
    const fx = (tx - v.dx) * kHome + lapX * kNeighbor - v.vx * damp;
    const fy = (ty - v.dy) * kHome + lapY * kNeighbor - v.vy * damp;

    v.vx += fx * safeDt;
    v.vy += fy * safeDt;
  }

  for (let i = 0; i < verts.length; i += 1) {
    const v = verts[i];
    v.dx = clamp(v.dx + v.vx * safeDt, -54, 54);
    v.dy = clamp(v.dy + v.vy * safeDt, -54, 54);
  }
}

// 雙線性插值查詢任意 512 基準座標在當前變形後網格上的精準新座標（供探爪毛縫與肉球追蹤用！）
function sampleWarpedPoint(mesh, x512, y512) {
  const S = mesh.size;
  const gx = clamp((x512 / S) * mesh.div, 0, mesh.div - 0.0001);
  const gy = clamp((y512 / S) * mesh.div, 0, mesh.div - 0.0001);
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const fx = gx - ix;
  const fy = gy - iy;

  const cols = mesh.cols;
  const v00 = mesh.verts[iy * cols + ix];
  const v10 = mesh.verts[iy * cols + ix + 1];
  const v01 = mesh.verts[(iy + 1) * cols + ix];
  const v11 = mesh.verts[(iy + 1) * cols + ix + 1];

  const dx = lerp(lerp(v00.dx, v10.dx, fx), lerp(v01.dx, v11.dx, fx), fy);
  const dy = lerp(lerp(v00.dy, v10.dy, fx), lerp(v01.dy, v11.dy, fx), fy);
  return { x: x512 + dx, y: y512 + dy, dx, dy };
}

// 供單元測試量測網格變形幅度（凹陷／鼓脹／揉捏／開花／回彈）
function computeMeshMetrics(mesh) {
  let maxDisp = 0;
  let sumDisp = 0;
  let activeCount = 0;
  let maxVel = 0;
  for (const v of mesh.verts) {
    if (!v.active) continue;
    const d = Math.hypot(v.dx, v.dy);
    const vel = Math.hypot(v.vx, v.vy);
    if (d > maxDisp) maxDisp = d;
    if (vel > maxVel) maxVel = vel;
    sumDisp += d;
    activeCount += 1;
  }
  const toe0W = sampleWarpedPoint(mesh, TOES_META[0].cx, TOES_META[0].cy);
  const toe3W = sampleWarpedPoint(mesh, TOES_META[3].cx, TOES_META[3].cy);
  const restSpan = TOES_META[3].cx - TOES_META[0].cx;
  const warpedSpan = toe3W.x - toe0W.x;
  return {
    vertexCount: mesh.verts.length,
    triangleCount: mesh.div * mesh.div * 2,
    maxDisp,
    meanDisp: activeCount > 0 ? sumDisp / activeCount : 0,
    maxVel,
    toeSpanRatio: restSpan > 0 ? warpedSpan / restSpan : 1,
    kneadShear: Math.hypot(mesh.kneadShearX, mesh.kneadShearY),
  };
}

// --- 100% 零接縫、零半透明重疊線的純 Canvas 2D 14×14 彈性網格逆向雙線性像素變形器 ---
// 原理：直接以 14×14 彈簧質點位移場對輸出畫布逐像素執行 4 步穩定逆向反解 (u,v) 與預乘 Alpha 雙線性取樣；
// 不依賴任何三角形 clip() 疊畫，故在任何花色、細毛邊與半透明羽化手腕上皆 0 網格線、0 裂縫、0 雙倍重影，且單幀 < 2.5ms！

const WARP_BUF_SIZE = 448;
let warpCanvas = null;
let warpCtx = null;
let warpImgData = null;
let dispXGrid = null;
let dispYGrid = null;

function ensureWarpBuffer() {
  if (typeof document === "undefined") return null;
  if (!warpCanvas) {
    warpCanvas = document.createElement("canvas");
    warpCanvas.width = WARP_BUF_SIZE;
    warpCanvas.height = WARP_BUF_SIZE;
    warpCtx = warpCanvas.getContext("2d");
    warpImgData = warpCtx.createImageData(WARP_BUF_SIZE, WARP_BUF_SIZE);
  }
  return { canvas: warpCanvas, ctx: warpCtx, imgData: warpImgData };
}

function drawWarpedPawMesh(ctx, sourceCanvas, mesh, dstX, dstY, dstW, dstH) {
  if (!sourceCanvas || !mesh) return;

  // 若網格完全靜止（位移 < 0.12px），直接硬體高品質貼圖零損耗！
  const { div, cols, rows, verts, size: srcS } = mesh;
  let maxDisp = 0;
  for (let i = 0; i < verts.length; i += 1) {
    const v = verts[i];
    const adx = v.dx < 0 ? -v.dx : v.dx;
    const ady = v.dy < 0 ? -v.dy : v.dy;
    if (adx > maxDisp) maxDisp = adx;
    if (ady > maxDisp) maxDisp = ady;
  }

  const premul = sourceCanvas._pawPremul;
  if (maxDisp < 0.12 || !premul) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(sourceCanvas, dstX, dstY, dstW, dstH);
    ctx.restore();
    return;
  }

  const buf = ensureWarpBuffer();
  if (!buf) return;

  // 將 15×15 頂點位移拷貝到緊湊 Float32Array 加速內圈查表
  const nVerts = cols * rows;
  if (!dispXGrid || dispXGrid.length !== nVerts) {
    dispXGrid = new Float32Array(nVerts);
    dispYGrid = new Float32Array(nVerts);
  }
  for (let i = 0; i < nVerts; i += 1) {
    dispXGrid[i] = verts[i].dx;
    dispYGrid[i] = verts[i].dy;
  }

  const out = buf.imgData.data;
  out.fill(0);

  // 輸出畫布涵蓋 512×512 之外各加 20px 緩衝（共 552×552 空間），確保肉球開花外撐絕不裁切！
  const pad512 = 20;
  const span512 = srcS + pad512 * 2; // 552
  const step512 = span512 / WARP_BUF_SIZE;
  const invCell = div / srcS;
  const maxGridIdx = div - 1;
  const srcMax = srcS - 1.001;

  // 依目前最大位移收窄有效像素掃描包圍框（省去周圍大片純透明空氣 ~42% 算力！）
  const marginPix = Math.ceil(maxDisp + 28);
  const yStart = Math.max(0, Math.floor((34 - marginPix + pad512) / step512));
  const yEnd = Math.min(WARP_BUF_SIZE, Math.ceil((504 + marginPix + pad512) / step512));
  const xStart = Math.max(0, Math.floor((62 - marginPix + pad512) / step512));
  const xEnd = Math.min(WARP_BUF_SIZE, Math.ceil((450 + marginPix + pad512) / step512));

  for (let py = yStart; py < yEnd; py += 1) {
    const destY = py * step512 - pad512;
    const rowOut = py * WARP_BUF_SIZE;
    for (let px = xStart; px < xEnd; px += 1) {
      const destX = px * step512 - pad512;

      // 4 次阻尼固定點反解：求 u, v 使 (u,v) + D(u,v) = (destX, destY)
      let u = destX;
      let v = destY;
      for (let iter = 0; iter < 4; iter += 1) {
        const gu = u * invCell;
        const gv = v * invCell;
        const ix = gu <= 0 ? 0 : gu >= maxGridIdx ? maxGridIdx : gu | 0;
        const iy = gv <= 0 ? 0 : gv >= maxGridIdx ? maxGridIdx : gv | 0;
        const fx = gu <= 0 ? 0 : gu >= div ? 1 : gu - ix;
        const fy = gv <= 0 ? 0 : gv >= div ? 1 : gv - iy;

        const r0 = iy * cols + ix;
        const r1 = r0 + cols;
        const w00 = (1 - fx) * (1 - fy);
        const w10 = fx * (1 - fy);
        const w01 = (1 - fx) * fy;
        const w11 = fx * fy;

        const dx = dispXGrid[r0] * w00 + dispXGrid[r0 + 1] * w10 + dispXGrid[r1] * w01 + dispXGrid[r1 + 1] * w11;
        const dy = dispYGrid[r0] * w00 + dispYGrid[r0 + 1] * w10 + dispYGrid[r1] * w01 + dispYGrid[r1 + 1] * w11;

        u += (destX - (u + dx)) * 0.88;
        v += (destY - (v + dy)) * 0.88;
      }

      if (u < 0 || u >= srcMax || v < 0 || v >= srcMax) continue;

      // 預乘 Alpha 雙線性取樣（0 黑邊、0 奶油暈邊、0 鋸齒！）
      const sx0 = u | 0;
      const sy0 = v | 0;
      const tx = u - sx0;
      const ty = v - sy0;
      const itx = 1 - tx;
      const ity = 1 - ty;

      const idx00 = (sy0 * srcS + sx0) * 4;
      const idx10 = idx00 + 4;
      const idx01 = idx00 + srcS * 4;
      const idx11 = idx01 + 4;

      const a00 = premul[idx00 + 3];
      const a10 = premul[idx10 + 3];
      const a01 = premul[idx01 + 3];
      const a11 = premul[idx11 + 3];
      if ((a00 | a10 | a01 | a11) === 0) continue;

      const f00 = itx * ity;
      const f10 = tx * ity;
      const f01 = itx * ty;
      const f11 = tx * ty;

      const a = a00 * f00 + a10 * f10 + a01 * f01 + a11 * f11;
      if (a < 1.0) continue;

      const pr = premul[idx00] * f00 + premul[idx10] * f10 + premul[idx01] * f01 + premul[idx11] * f11;
      const pg = premul[idx00 + 1] * f00 + premul[idx10 + 1] * f10 + premul[idx01 + 1] * f01 + premul[idx11 + 1] * f11;
      const pb = premul[idx00 + 2] * f00 + premul[idx10 + 2] * f10 + premul[idx01 + 2] * f01 + premul[idx11 + 2] * f11;

      // 還原非預乘 RGBA 寫入 ImageData
      const invA = 255 / a;
      const o = (rowOut + px) * 4;
      const rOut = pr * invA;
      const gOut = pg * invA;
      const bOut = pb * invA;
      out[o] = rOut >= 255 ? 255 : rOut | 0;
      out[o + 1] = gOut >= 255 ? 255 : gOut | 0;
      out[o + 2] = bOut >= 255 ? 255 : bOut | 0;
      out[o + 3] = a >= 255 ? 255 : (a + 0.5) | 0;
    }
  }

  buf.ctx.putImageData(buf.imgData, 0, 0);

  // 將涵蓋 [−pad512, 512+pad512] 的零接縫變形畫布精準對位貼回主畫布
  const padDstX = (pad512 / srcS) * dstW;
  const padDstY = (pad512 / srcS) * dstH;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(buf.canvas, dstX - padDstX, dstY - padDstY, dstW + padDstX * 2, dstH + padDstY * 2);
  ctx.restore();
}

// --- 寫實觸覺光影疊層（指腹深陷暗窩陰影＋壓緣暖紅次表面透光＋游標微亮） ---

function drawTactileShadingOverlay(ctx, mesh, dstX, dstY, dstW, dstH, beanStyle, activePadKind) {
  const sx = dstW / mesh.size;
  const sy = dstH / mesh.size;

  // 1) 游標懸停肉球：極柔和微亮迎觸光暈
  if (mesh.hoverStrength > 0.02) {
    const wp = sampleWarpedPoint(mesh, mesh.hoverX, mesh.hoverY);
    const hx = dstX + wp.x * sx;
    const hy = dstY + wp.y * sy;
    const hr = 26 * sx;
    ctx.save();
    const hg = ctx.createRadialGradient(hx, hy, 2, hx, hy, hr);
    hg.addColorStop(0, `rgba(255, 250, 252, ${(0.18 * mesh.hoverStrength).toFixed(3)})`);
    hg.addColorStop(1, "rgba(255, 250, 252, 0)");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2) 按壓指腹凹窩陰影＋壓緣次表面暖紅微光
  if (mesh.pressStrength > 0.02) {
    const p = clamp(mesh.pressStrength, 0, 1);
    const wp = sampleWarpedPoint(mesh, mesh.pressX, mesh.pressY);
    const px = dstX + wp.x * sx;
    const py = dstY + wp.y * sy;
    const isPalm = activePadKind === "palm";
    const dimpleR = (isPalm ? 46 : 30) * sx;
    const flushR = (isPalm ? 86 : 54) * sx;

    ctx.save();
    // 壓緣外圈次表面透紅（血液受壓向周圍充盈的溫潤紅光！）
    const fg = ctx.createRadialGradient(px, py, dimpleR * 0.42, px, py, flushR);
    fg.addColorStop(0, "rgba(255, 96, 128, 0)");
    fg.addColorStop(0.48, beanStyle?.flushRgba || "rgba(255, 86, 120, 0.28)");
    fg.addColorStop(1, "rgba(255, 86, 120, 0)");
    ctx.globalAlpha = p * 0.92;
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(px, py, flushR, 0, Math.PI * 2);
    ctx.fill();

    // 指腹壓入處柔和暗窩（呈現真實往下凹陷的 3D 立體凹痕！）
    const dg = ctx.createRadialGradient(px, py - 2 * sy, 1, px, py + 2 * sy, dimpleR);
    dg.addColorStop(0, beanStyle?.dimpleRgba || "rgba(138, 36, 62, 0.28)");
    dg.addColorStop(0.55, "rgba(92, 28, 44, 0.14)");
    dg.addColorStop(1, "rgba(92, 28, 44, 0)");
    ctx.globalAlpha = p;
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(px, py, dimpleR, 0, Math.PI * 2);
    ctx.fill();

    // 凹窩下緣微細亮邊（光線斜射在凹陷邊緣的微高光）
    const rimG = ctx.createRadialGradient(px, py + dimpleR * 0.48, 1, px, py + dimpleR * 0.48, dimpleR * 0.72);
    rimG.addColorStop(0, `rgba(255, 248, 250, ${(0.24 * p).toFixed(3)})`);
    rimG.addColorStop(1, "rgba(255, 248, 250, 0)");
    ctx.fillStyle = rimG;
    ctx.beginPath();
    ctx.arc(px, py + dimpleR * 0.48, dimpleR * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// --- 寫實半透明象牙粉光澤微彎小貓爪尖（長按 >1.35s 從 4 趾真實毛縫平滑探出，0 卡通粗黑框！） ---

function drawRealisticClaws(ctx, mesh, dstX, dstY, dstW, dstH, clawExtend, bloomAmount = 0) {
  if (clawExtend <= 0.02) return;
  const sx = dstW / mesh.size;
  const sy = dstH / mesh.size;
  const ext = clamp(clawExtend, 0, 1.12);

  for (let i = 0; i < 4; i += 1) {
    const tm = TOES_META[i];
    // 精準跟隨當前變形後網格的真實趾尖毛縫座標！
    const baseW = sampleWarpedPoint(mesh, tm.tipX, tm.tipY);
    const bx = dstX + baseW.x * sx;
    const by = dstY + baseW.y * sy;
    const spreadRad = tm.spreadSign * ((16.5 * Math.PI) / 180) * tm.spreadWeight * bloomAmount;
    const ang = tm.clawAngle + spreadRad;
    // 左側兩趾微向內彎、右側兩趾對稱微向內彎，呈現真實貓咪微弧收斂爪型
    const curveSign = i < 2 ? 1 : -1;
    const len = (24 + (i === 1 || i === 2 ? 4 : 0)) * ext * sx;
    const halfW = (5.0 + (i === 1 || i === 2 ? 0.5 : 0)) * (0.65 + 0.35 * ext) * sx;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ang);

    // 1) 毛縫根部柔和暗影袋（讓小指甲看起來真的從毛叢深處探出，而非貼在表面！）
    const pocketG = ctx.createRadialGradient(0, 2 * sy, 1, 0, 2 * sy, halfW * 2.2);
    pocketG.addColorStop(0, `rgba(42, 28, 30, ${(0.34 * Math.min(1, ext * 1.2)).toFixed(3)})`);
    pocketG.addColorStop(1, "rgba(42, 28, 30, 0)");
    ctx.fillStyle = pocketG;
    ctx.beginPath();
    ctx.ellipse(0, 1.5 * sy, halfW * 2.1, halfW * 1.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2) 爪身在毛皮上的柔和投影
    ctx.save();
    ctx.translate(1.2 * sx, 2.2 * sy);
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.85, 2 * sy);
    ctx.quadraticCurveTo(-halfW * 0.9 - curveSign * 1.4 * sx, -len * 0.56, curveSign * 3.6 * sx, -len);
    ctx.quadraticCurveTo(halfW * 0.52 + curveSign * 0.8 * sx, -len * 0.45, halfW * 0.85, 2 * sy);
    ctx.closePath();
    ctx.fillStyle = `rgba(30, 22, 26, ${(0.18 * Math.min(1, ext)).toFixed(3)})`;
    ctx.fill();
    ctx.restore();

    // 3) 寫實半透明角質微彎小貓爪本體（根部微透嫩粉血線 → 中段乳白象牙 → 尖端晶透珍珠白）
    const traceClaw = () => {
      ctx.beginPath();
      ctx.moveTo(-halfW * 0.92, 3.6 * sy);
      ctx.bezierCurveTo(
        -halfW * 1.02 - curveSign * 1.8 * sx,
        -len * 0.36,
        -halfW * 0.36 + curveSign * 2.2 * sx,
        -len * 0.78,
        curveSign * 5.2 * sx,
        -len,
      );
      ctx.bezierCurveTo(
        halfW * 0.56 + curveSign * 2.8 * sx,
        -len * 0.64,
        halfW * 0.92,
        -len * 0.22,
        halfW * 0.92,
        3.6 * sy,
      );
      ctx.quadraticCurveTo(0, 5.4 * sy, -halfW * 0.92, 3.6 * sy);
      ctx.closePath();
    };

    traceClaw();
    const cg = ctx.createLinearGradient(0, 4 * sy, curveSign * 4 * sx, -len);
    cg.addColorStop(0, "rgba(218, 166, 172, 0.72)");   // 根部半透粉融進毛鞘
    cg.addColorStop(0.24, "rgba(244, 232, 224, 0.93)"); // 暖象牙角質
    cg.addColorStop(0.74, "rgba(255, 251, 246, 0.90)"); // 半透明玉白
    cg.addColorStop(1, "rgba(255, 255, 255, 0.78)");    // 晶透細尖
    ctx.fillStyle = cg;
    ctx.fill();

    // 爪根內部極淡暖粉角質心（更添真實活體感）
    ctx.save();
    traceClaw();
    ctx.clip();
    const qg = ctx.createRadialGradient(0, 1.8 * sy, 0.5, 0, -len * 0.14, halfW * 1.15);
    qg.addColorStop(0, "rgba(214, 128, 140, 0.44)");
    qg.addColorStop(1, "rgba(214, 128, 140, 0)");
    ctx.fillStyle = qg;
    ctx.fillRect(-halfW * 1.4, -len * 0.5, halfW * 2.8, len * 0.65);

    // 爪脊絲狀高光（角質弧面反光）
    ctx.strokeStyle = "rgba(255, 255, 255, 0.86)";
    ctx.lineWidth = Math.max(0.85, 1.15 * sx);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.34, 0);
    ctx.quadraticCurveTo(-halfW * 0.22 + curveSign * 0.9 * sx, -len * 0.48, curveSign * 3.8 * sx, -len * 0.86);
    ctx.stroke();
    ctx.restore();

    // 極細半透明柔灰邊界（絕非卡通黑粗線，同時確保在純白網頁上依然清晰辨識小爪尖！）
    traceClaw();
    ctx.strokeStyle = "rgba(118, 96, 100, 0.30)";
    ctx.lineWidth = Math.max(0.6, 0.75 * sx);
    ctx.lineJoin = "round";
    ctx.stroke();

    ctx.restore();
  }
}

__exp["MESH_DIV"] = MESH_DIV;
__exp["MESH_COLS"] = MESH_COLS;
__exp["MESH_ROWS"] = MESH_ROWS;
__exp["createPawMeshState"] = createPawMeshState;
__exp["applyMeshSquishImpulse"] = applyMeshSquishImpulse;
__exp["applyMeshKneadImpulse"] = applyMeshKneadImpulse;
__exp["applyMeshReleaseImpulse"] = applyMeshReleaseImpulse;
__exp["stepPawMesh"] = stepPawMesh;
__exp["sampleWarpedPoint"] = sampleWarpedPoint;
__exp["computeMeshMetrics"] = computeMeshMetrics;
__exp["drawWarpedPawMesh"] = drawWarpedPawMesh;
__exp["drawTactileShadingOverlay"] = drawTactileShadingOverlay;
__exp["drawRealisticClaws"] = drawRealisticClaws;

},
"src/core/pawRecolor.js": function (__exp, __req) {
// 管什麼：照片級貓肉掌 8 花色＋自訂 2D 塗裝立體換色引擎（雙段高光保護曲線、順毛流斑紋與真花豆色素斑、毛壓肉球 furOverhang 回貼與離屏 Canvas LRU 快取）。
// 誰呼叫：pawPad.js（肉掌舞台與貼玻璃擊掌渲染）與 tools/capture_qa_v14.mjs（8 花色深淺底對照）。
// 關鍵數值：離屏畫布固定 512×512；快取上限 14 張（切花色 0ms）；黑貓與賓士毛尖保留高頻毛絲光澤絕不死黑。

const { resolveCoat } = __req("src/core/coats.js");
const { PAW_ASSET_SIZE, PAW_BEAN_LAYERS, PAW_BEAN_ORDER, PAW_FUR_LAYER_URI, PAW_FUR_OVERHANG } = __req("src/core/pawAssets.js");

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const clampByte = (v) => (v <= 0 ? 0 : v >= 255 ? 255 : v | 0);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};

function hexToRgb(hex) {
  if (typeof hex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(hex)) return [120, 128, 142];
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const c = (v) => clampByte(Math.round(v)).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

function mixRgb(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function lumRgb([r, g, b]) {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

// --- 5 款照片級肉球 3 段立體光影色階（保留原始水蜜桃微顆粒＋暗色肉球天鵝絨高光） ---

const BEAN_RAMPS = {
  sakura: {
    shadow: [176, 86, 104],
    mid: [232, 148, 162],
    lit: [255, 206, 214],
    spec: [255, 246, 248],
    specGain: 0.42,
    flushRgba: "rgba(255, 86, 120, 0.28)",
    dimpleRgba: "rgba(138, 36, 62, 0.28)",
  },
  peach: {
    shadow: [184, 94, 100],
    mid: [238, 154, 160],
    lit: [255, 210, 210],
    spec: [255, 247, 244],
    specGain: 0.42,
    flushRgba: "rgba(255, 96, 114, 0.28)",
    dimpleRgba: "rgba(142, 42, 54, 0.26)",
  },
  mauve: {
    shadow: [104, 68, 84],
    mid: [166, 118, 138],
    lit: [214, 170, 186],
    spec: [246, 224, 234],
    specGain: 0.46,
    flushRgba: "rgba(232, 106, 142, 0.26)",
    dimpleRgba: "rgba(68, 30, 48, 0.30)",
  },
  rose: {
    shadow: [112, 62, 76],
    mid: [178, 108, 122],
    lit: [222, 164, 176],
    spec: [250, 230, 235],
    specGain: 0.44,
    flushRgba: "rgba(236, 102, 128, 0.26)",
    dimpleRgba: "rgba(74, 28, 42, 0.30)",
  },
  mochaPlum: {
    shadow: [30, 21, 35],
    mid: [68, 50, 72],
    lit: [116, 90, 122],
    spec: [206, 182, 216],
    specGain: 0.52,
    flushRgba: "rgba(196, 110, 172, 0.28)",
    dimpleRgba: "rgba(12, 6, 18, 0.38)",
  },
  sealMocha: {
    shadow: [34, 22, 18],
    mid: [78, 54, 46],
    lit: [126, 94, 84],
    spec: [214, 192, 182],
    specGain: 0.50,
    flushRgba: "rgba(202, 116, 98, 0.26)",
    dimpleRgba: "rgba(16, 8, 6, 0.38)",
  },
};

// --- 毛皮 3 段立體光影色階（針對深色毛額外提升毛尖絲光與高頻毛絲浮雕，嚴防死黑） ---

const FUR_RAMPS = {
  creamWhite: {
    shadow: [172, 162, 150],
    mid: [236, 231, 223],
    lit: [255, 253, 249],
    sheen: [255, 255, 252],
    sheenGain: 0.24,
    fiberGain: 52,
  },
  snowWhite: {
    shadow: [176, 180, 188],
    mid: [238, 241, 246],
    lit: [255, 255, 255],
    sheen: [255, 255, 255],
    sheenGain: 0.28,
    fiberGain: 56,
  },
  jerryBlue: {
    shadow: [56, 67, 82],
    mid: [112, 129, 149],
    lit: [176, 193, 212],
    sheen: [222, 234, 248],
    sheenGain: 0.38,
    fiberGain: 88,
  },
  ginger: {
    shadow: [152, 72, 22],
    mid: [228, 134, 52],
    lit: [255, 198, 132],
    sheen: [255, 236, 204],
    sheenGain: 0.32,
    fiberGain: 74,
  },
  gingerStripe: {
    shadow: [104, 42, 10],
    mid: [176, 82, 22],
    lit: [226, 136, 64],
    sheen: [248, 196, 138],
    sheenGain: 0.26,
    fiberGain: 76,
  },
  silverBase: {
    shadow: [88, 96, 108],
    mid: [180, 189, 200],
    lit: [236, 241, 248],
    sheen: [255, 255, 255],
    sheenGain: 0.36,
    fiberGain: 82,
  },
  silverStripe: {
    shadow: [32, 37, 46],
    mid: [68, 76, 90],
    lit: [122, 132, 148],
    sheen: [184, 196, 214],
    sheenGain: 0.38,
    fiberGain: 98,
  },
  charcoalVelvet: {
    shadow: [16, 19, 28],
    mid: [38, 43, 58],
    lit: [82, 91, 114],
    sheen: [156, 168, 196],
    sheenGain: 0.46,
    fiberGain: 122,
  },
  cosmicBlack: {
    shadow: [12, 15, 26],
    mid: [33, 41, 62],
    lit: [76, 89, 122],
    sheen: [154, 172, 214],
    sheenGain: 0.50,
    fiberGain: 136,
  },
  siameseCream: {
    shadow: [174, 156, 132],
    mid: [236, 222, 200],
    lit: [255, 248, 234],
    sheen: [255, 252, 244],
    sheenGain: 0.24,
    fiberGain: 58,
  },
  siameseSeal: {
    shadow: [28, 18, 14],
    mid: [66, 44, 35],
    lit: [118, 86, 72],
    sheen: [184, 152, 136],
    sheenGain: 0.44,
    fiberGain: 112,
  },
};

function deriveFurRampFromHex(hex) {
  const rgb = hexToRgb(hex);
  const lum = lumRgb(rgb);
  const dark = lum < 0.26;
  const shadow = dark
    ? mixRgb(rgb, [8, 10, 18], 0.58)
    : mixRgb(rgb, [24, 22, 30], 0.36);
  const mid = dark
    ? mixRgb(rgb, [54, 62, 84], 0.28)
    : rgb;
  const lit = dark
    ? mixRgb(rgb, [154, 166, 196], 0.46)
    : mixRgb(rgb, [255, 254, 250], lum > 0.75 ? 0.65 : 0.42);
  const sheen = dark
    ? mixRgb(rgb, [206, 218, 244], 0.64)
    : mixRgb(rgb, [255, 255, 255], 0.78);
  return {
    shadow,
    mid,
    lit,
    sheen,
    sheenGain: dark ? 0.48 : lum < 0.55 ? 0.38 : 0.26,
    fiberGain: dark ? 128 : lum < 0.55 ? 88 : 60,
  };
}

// --- 確定性平滑 2D 雜訊（用於自然毛流斑紋邊緣，杜絕生硬圓形貼片） ---

function hash2(ix, iy) {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

function fbm2D(x, y) {
  return valueNoise2D(x, y) * 0.62 + valueNoise2D(x * 2.13 + 7.1, y * 2.13 + 3.7) * 0.38;
}

// --- 2D 自訂塗裝多點採樣（取樣前視圖主色與副色，並產生精準快取簽章） ---

function sampleCustomPaintColors(paintDoc) {
  if (!paintDoc || !paintDoc.hasCustomEdits || typeof paintDoc.pickColor !== "function") return null;
  const pts = [
    [128, 172],
    [104, 180],
    [152, 180],
    [128, 146],
    [128, 108],
    [98, 118],
    [158, 118],
  ];
  const samples = [];
  for (const [x, y] of pts) {
    const s = paintDoc.pickColor("front", x, y);
    if (s && s.inside && s.a > 200) samples.push([s.r, s.g, s.b]);
  }
  if (!samples.length) return null;

  let sr = 0;
  let sg = 0;
  let sb = 0;
  for (const [r, g, b] of samples) {
    sr += r;
    sg += g;
    sb += b;
  }
  const primary = [sr / samples.length, sg / samples.length, sb / samples.length];

  // 找出與主色色差最大的輔助斑色（若使用者畫了雙色塗裝，掌腕自然融入副色點綴！）
  let secondary = null;
  let bestDist = 42;
  for (const col of samples) {
    const d = Math.hypot(col[0] - primary[0], col[1] - primary[1], col[2] - primary[2]);
    if (d > bestDist) {
      bestDist = d;
      secondary = col;
    }
  }

  return {
    primaryHex: rgbToHex(primary[0], primary[1], primary[2]),
    secondaryHex: secondary ? rgbToHex(secondary[0], secondary[1], secondary[2]) : null,
  };
}

// 取得花色肉掌配方（純函式，Node 測試與瀏覽器渲染共用同一份真實花色定義）
function resolvePawColorSpec(appearance = {}, paintDoc = null) {
  const coat = resolveCoat(appearance);
  const id = coat.id;
  const painted = appearance?.paintEnabled !== false ? sampleCustomPaintColors(paintDoc) : null;

  if (painted) {
    const lum = lumRgb(hexToRgb(painted.primaryHex));
    const beanKey = lum > 0.60 ? "sakura" : lum > 0.30 ? "mauve" : "mochaPlum";
    return {
      key: `paint:${painted.primaryHex}:${painted.secondaryHex || "none"}`,
      coatId: id,
      mode: "painted",
      primaryHex: painted.primaryHex,
      secondaryHex: painted.secondaryHex,
      beanKind: `painted_${beanKey}`,
      toes: [beanKey, beanKey, beanKey, beanKey],
      main: beanKey,
      mainBlotch: null,
      isDarkFur: lum < 0.28,
    };
  }

  if (id === "cream_white") {
    return {
      key: "coat:cream_white",
      coatId: id,
      mode: "cream_white",
      beanKind: "sakura_pink",
      toes: ["sakura", "sakura", "sakura", "sakura"],
      main: "sakura",
      mainBlotch: null,
      isDarkFur: false,
    };
  }
  if (id === "jerry_blue") {
    return {
      key: "coat:jerry_blue",
      coatId: id,
      mode: "jerry_blue",
      beanKind: "smoky_mauve",
      toes: ["mauve", "mauve", "mauve", "mauve"],
      main: "mauve",
      mainBlotch: null,
      isDarkFur: false,
    };
  }
  if (id === "ginger_tabby") {
    return {
      key: "coat:ginger_tabby",
      coatId: id,
      mode: "ginger_tabby",
      beanKind: "peach_sakura",
      toes: ["peach", "peach", "peach", "peach"],
      main: "peach",
      mainBlotch: null,
      isDarkFur: false,
    };
  }
  if (id === "calico") {
    return {
      key: "coat:calico",
      coatId: id,
      mode: "calico",
      beanKind: "calico_mixed",
      // 真實三花粉黑混色花豆＋大掌墊自然黑巧色素斑！
      toes: ["sakura", "mochaPlum", "sakura", "mochaPlum"],
      main: "sakura",
      mainBlotch: { ramp: "mochaPlum", side: 1 },
      isDarkFur: false,
    };
  }
  if (id === "tuxedo") {
    return {
      key: "coat:tuxedo",
      coatId: id,
      mode: "tuxedo",
      beanKind: "tuxedo_mixed",
      // 真實賓士深黑毛＋雪白指尖白襪＋粉黑混色花豆！
      toes: ["mochaPlum", "sakura", "sakura", "mochaPlum"],
      main: "sakura",
      mainBlotch: { ramp: "mochaPlum", side: -1 },
      isDarkFur: true,
    };
  }
  if (id === "silver_tabby") {
    return {
      key: "coat:silver_tabby",
      coatId: id,
      mode: "silver_tabby",
      beanKind: "dusty_rose",
      toes: ["rose", "rose", "rose", "rose"],
      main: "rose",
      mainBlotch: null,
      isDarkFur: false,
    };
  }
  if (id === "siamese") {
    return {
      key: "coat:siamese",
      coatId: id,
      mode: "siamese",
      beanKind: "mocha_seal",
      toes: ["sealMocha", "sealMocha", "sealMocha", "sealMocha"],
      main: "sealMocha",
      mainBlotch: null,
      isDarkFur: true,
    };
  }
  if (id === "cosmic_black") {
    return {
      key: "coat:cosmic_black",
      coatId: id,
      mode: "cosmic_black",
      beanKind: "mocha_plum",
      toes: ["mochaPlum", "mochaPlum", "mochaPlum", "mochaPlum"],
      main: "mochaPlum",
      mainBlotch: null,
      isDarkFur: true,
    };
  }

  // custom 花色
  const lum = lumRgb(hexToRgb(coat.fur));
  const beanKey = lum > 0.60 ? "sakura" : lum > 0.30 ? "mauve" : "mochaPlum";
  return {
    key: `custom:${coat.fur}:${coat.accent}`,
    coatId: "custom",
    mode: "custom",
    primaryHex: coat.fur,
    secondaryHex: coat.accent,
    beanKind: `custom_${beanKey}`,
    toes: [beanKey, beanKey, beanKey, beanKey],
    main: beanKey,
    mainBlotch: null,
    isDarkFur: lum < 0.28,
  };
}

function getBeanFeedbackStyle(beanKey = "sakura") {
  return BEAN_RAMPS[beanKey] || BEAN_RAMPS.sakura;
}

// --- 離線 Data URI 解碼與高頻毛絲預抽取（瀏覽器端執行一次並永久快取） ---

let decodedAssets = null;
let loadingPromise = null;
const recolorCache = new Map();
const MAX_CACHE = 14;

function loadImageFromUri(uri) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = uri;
  });
}

function imageToPixelData(img, w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
}

function arePawAssetsReady() {
  return Boolean(decodedAssets);
}

function ensurePawAssetsLoaded() {
  if (decodedAssets) return Promise.resolve(decodedAssets);
  if (typeof document === "undefined" || typeof Image === "undefined") {
    return Promise.resolve(null);
  }
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    const [furImg, overhangImg, ...beanImgs] = await Promise.all([
      loadImageFromUri(PAW_FUR_LAYER_URI),
      loadImageFromUri(PAW_FUR_OVERHANG.dataUri),
      ...PAW_BEAN_ORDER.map((id) => loadImageFromUri(PAW_BEAN_LAYERS[id].dataUri)),
    ]);

    const S = PAW_ASSET_SIZE;
    const furImageData = imageToPixelData(furImg, S, S);
    const furPx = furImageData.data;
    const nPix = S * S;
    const furLum = new Float32Array(nPix);
    for (let i = 0; i < nPix; i += 1) {
      const o = i * 4;
      furLum[i] = (0.299 * furPx[o] + 0.587 * furPx[o + 1] + 0.114 * furPx[o + 2]) / 255;
    }

    // 預算 3×3 高頻毛絲浮雕細節（furLum - localMean）：讓黑貓、賓士、暹羅換色後依然根根毛絲分明！
    const furDetail = new Float32Array(nPix);
    for (let y = 1; y < S - 1; y += 1) {
      const row = y * S;
      for (let x = 1; x < S - 1; x += 1) {
        const idx = row + x;
        const avg =
          (furLum[idx - S - 1] + furLum[idx - S] + furLum[idx - S + 1] +
            furLum[idx - 1] + furLum[idx] + furLum[idx + 1] +
            furLum[idx + S - 1] + furLum[idx + S] + furLum[idx + S + 1]) / 9;
        furDetail[idx] = furLum[idx] - avg;
      }
    }

    // 預算一次平滑 2D 雜訊圖（512×512，換花色重覆取用省去每像素 sin() 成本）
    const noiseMap = new Float32Array(nPix);
    for (let y = 0; y < S; y += 1) {
      const ny = y / 64;
      const row = y * S;
      for (let x = 0; x < S; x += 1) {
        noiseMap[row + x] = fbm2D(x / 64, ny);
      }
    }

    const overhangData = imageToPixelData(overhangImg, PAW_FUR_OVERHANG.w, PAW_FUR_OVERHANG.h);
    const beans = {};
    PAW_BEAN_ORDER.forEach((id, i) => {
      const meta = PAW_BEAN_LAYERS[id];
      beans[id] = {
        meta,
        imgData: imageToPixelData(beanImgs[i], meta.w, meta.h),
      };
    });

    decodedAssets = {
      size: S,
      furPx,
      furLum,
      furDetail,
      noiseMap,
      overhangData,
      beans,
    };
    return decodedAssets;
  })().catch((err) => {
    loadingPromise = null;
    throw err;
  });

  return loadingPromise;
}

// --- 單像素雙段立體光影染色器 ---

function shadeFurRamp(ramp, lum, detail, out, offset) {
  // 將原始白毛亮度範圍 [0.34..1.00] 映射到立體 3 段色階，避免暗部死黑或亮部過曝
  const t = clamp((lum - 0.34) / 0.66, 0, 1);
  let r;
  let g;
  let b;
  if (t < 0.56) {
    const u = t / 0.56;
    r = lerp(ramp.shadow[0], ramp.mid[0], u);
    g = lerp(ramp.shadow[1], ramp.mid[1], u);
    b = lerp(ramp.shadow[2], ramp.mid[2], u);
  } else {
    const u = (t - 0.56) / 0.44;
    r = lerp(ramp.mid[0], ramp.lit[0], u);
    g = lerp(ramp.mid[1], ramp.lit[1], u);
    b = lerp(ramp.mid[2], ramp.lit[2], u);
  }

  // 毛尖柔絲反光保護曲線（黑貓／賓士／暹羅不變黑塊的關鍵！）
  const hi = clamp((lum - 0.62) / 0.38, 0, 1);
  const sheenW = hi * hi * ramp.sheenGain;
  r = lerp(r, ramp.sheen[0], sheenW);
  g = lerp(g, ramp.sheen[1], sheenW);
  b = lerp(b, ramp.sheen[2], sheenW);

  // 高頻毛絲微浮雕
  const relief = detail * ramp.fiberGain;
  out[offset] = clampByte(r + relief);
  out[offset + 1] = clampByte(g + relief);
  out[offset + 2] = clampByte(b + relief);
}

function blendTwoFurRamps(rampA, rampB, wB, lum, detail, out, offset) {
  if (wB <= 0.004) {
    shadeFurRamp(rampA, lum, detail, out, offset);
    return;
  }
  if (wB >= 0.996) {
    shadeFurRamp(rampB, lum, detail, out, offset);
    return;
  }
  const tmpA = [0, 0, 0];
  const tmpB = [0, 0, 0];
  shadeFurRamp(rampA, lum, detail, tmpA, 0);
  shadeFurRamp(rampB, lum, detail, tmpB, 0);
  out[offset] = clampByte(lerp(tmpA[0], tmpB[0], wB));
  out[offset + 1] = clampByte(lerp(tmpA[1], tmpB[1], wB));
  out[offset + 2] = clampByte(lerp(tmpA[2], tmpB[2], wB));
}

function evaluateBeanColor(ramp, shade, spec, dome) {
  // 3 段水蜜桃／天鵝絨立體明暗曲線：保留原圖微顆粒質感而非平色覆蓋
  let r;
  let g;
  let b;
  if (shade < 0.52) {
    const u = shade / 0.52;
    r = lerp(ramp.shadow[0], ramp.mid[0], u);
    g = lerp(ramp.shadow[1], ramp.mid[1], u);
    b = lerp(ramp.shadow[2], ramp.mid[2], u);
  } else {
    const u = (shade - 0.52) / 0.48;
    r = lerp(ramp.mid[0], ramp.lit[0], u);
    g = lerp(ramp.mid[1], ramp.lit[1], u);
    b = lerp(ramp.mid[2], ramp.lit[2], u);
  }
  // 中心穹頂飽滿微亮，深色肉球也圓潤立體
  const domeLift = dome * 0.09;
  r = lerp(r, ramp.lit[0], domeLift);
  g = lerp(g, ramp.lit[1], domeLift);
  b = lerp(b, ramp.lit[2], domeLift);

  // 柔和微顆粒表面天鵝絨光澤
  const sw = spec * ramp.specGain;
  r = lerp(r, ramp.spec[0], sw);
  g = lerp(g, ramp.spec[1], sw);
  b = lerp(b, ramp.spec[2], sw);

  return [r, g, b];
}

// 合成指定花色的 512×512 照片級透明去背貓掌離屏畫布（內建 LRU 快取，切花色零延遲）
function getRecoloredPawCanvas(appearance = {}, paintDoc = null) {
  if (!decodedAssets || typeof document === "undefined") return null;
  const spec = resolvePawColorSpec(appearance, paintDoc);
  const cached = recolorCache.get(spec.key);
  if (cached) return cached;

  const { size: S, furPx, furLum, furDetail, noiseMap, overhangData, beans } = decodedAssets;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");
  const outImg = ctx.createImageData(S, S);
  const out = outImg.data;

  // 為 custom / painted 預建專屬毛皮色階
  const customPrimaryRamp = spec.primaryHex ? deriveFurRampFromHex(spec.primaryHex) : null;
  const customSecondaryRamp = spec.secondaryHex ? deriveFurRampFromHex(spec.secondaryHex) : null;

  // --- Layer 1：8 花色＋自訂塗裝順毛流立體換毛 ---
  const furSnapshot = new Uint8ClampedArray(S * S * 3);

  for (let y = 0; y < S; y += 1) {
    const ny = (y - 256) / 180; // -1.42 .. +1.42
    const row = y * S;
    for (let x = 0; x < S; x += 1) {
      const idx = row + x;
      const o = idx * 4;
      const a = furPx[o + 3];
      if (a === 0) {
        out[o + 3] = 0;
        continue;
      }

      const lum = furLum[idx];
      const detail = furDetail[idx];
      const nz = noiseMap[idx]; // 0..1
      // 以實際毛絲亮度微擾動斑紋邊界，讓花斑沿著真實毛簇羽化、絕無生硬切塊！
      const furJitter = (nz - 0.5) * 0.24 + (lum - 0.8) * 0.16 + detail * 0.55;
      const nx = (x - 256) / 180;

      if (spec.mode === "cream_white") {
        shadeFurRamp(FUR_RAMPS.creamWhite, lum, detail, out, o);
      } else if (spec.mode === "jerry_blue") {
        // 厚實英短藍灰毛＋趾間與手腕微淡銀藍柔光
        const toeMist = smoothstep(-0.35, -0.95, ny + furJitter * 0.45) * 0.14;
        blendTwoFurRamps(FUR_RAMPS.jerryBlue, FUR_RAMPS.silverBase, toeMist, lum, detail, out, o);
      } else if (spec.mode === "ginger_tabby") {
        // 暖橘白毛：趾周柔奶油白＋外側與掌腕暖橘毛＋柔和弧形橘虎斑條紋！
        const distCenter = Math.hypot(nx * 1.15, (ny + 0.12) * 0.95);
        const gingerArea = smoothstep(0.32, 0.78, distCenter + Math.max(0, ny - 0.18) * 0.72 + furJitter);
        // 沿手腕與側邊自然弧形虎斑條紋
        const stripePhase = Math.sin((ny * 8.6 + Math.abs(nx) * 2.8 + (nz - 0.5) * 1.4) * Math.PI * 0.5);
        const stripeW = smoothstep(0.36, 0.84, stripePhase) * smoothstep(0.18, 0.72, gingerArea) * 0.76;

        const baseTmp = [0, 0, 0];
        blendTwoFurRamps(FUR_RAMPS.creamWhite, FUR_RAMPS.ginger, gingerArea, lum, detail, baseTmp, 0);
        if (stripeW > 0.01) {
          const strTmp = [0, 0, 0];
          shadeFurRamp(FUR_RAMPS.gingerStripe, lum, detail, strTmp, 0);
          out[o] = clampByte(lerp(baseTmp[0], strTmp[0], stripeW));
          out[o + 1] = clampByte(lerp(baseTmp[1], strTmp[1], stripeW));
          out[o + 2] = clampByte(lerp(baseTmp[2], strTmp[2], stripeW));
        } else {
          out[o] = baseTmp[0];
          out[o + 1] = baseTmp[1];
          out[o + 2] = baseTmp[2];
        }
      } else if (spec.mode === "calico") {
        // 三花貓：溫潤白底＋左上／左掌自然毛流焦糖橘斑＋右掌側／右下腕絲絨炭黑斑！
        const dOrange1 = Math.hypot((nx + 0.62) * 1.15, (ny + 0.52) * 0.95) + furJitter * 0.85;
        const dOrange2 = Math.hypot((nx + 0.54) * 1.25, (ny - 0.74) * 1.15) + furJitter * 0.85;
        const orangeW = Math.max(smoothstep(0.68, 0.36, dOrange1), smoothstep(0.56, 0.28, dOrange2) * 0.92);

        const dBlack1 = Math.hypot((nx - 0.64) * 1.15, (ny + 0.22) * 0.92) + furJitter * 0.85;
        const dBlack2 = Math.hypot((nx - 0.38) * 1.1, (ny - 0.82) * 1.1) + furJitter * 0.85;
        const blackW = Math.max(smoothstep(0.68, 0.36, dBlack1), smoothstep(0.58, 0.28, dBlack2) * 0.95);

        const tmp = [0, 0, 0];
        blendTwoFurRamps(FUR_RAMPS.creamWhite, FUR_RAMPS.ginger, orangeW, lum, detail, tmp, 0);
        if (blackW > 0.01) {
          const blk = [0, 0, 0];
          shadeFurRamp(FUR_RAMPS.charcoalVelvet, lum, detail, blk, 0);
          const effBlk = clamp(blackW * (1 - orangeW * 0.55), 0, 1);
          out[o] = clampByte(lerp(tmp[0], blk[0], effBlk));
          out[o + 1] = clampByte(lerp(tmp[1], blk[1], effBlk));
          out[o + 2] = clampByte(lerp(tmp[2], blk[2], effBlk));
        } else {
          out[o] = tmp[0];
          out[o + 1] = tmp[1];
          out[o + 2] = tmp[2];
        }
      } else if (spec.mode === "tuxedo") {
        // 賓士貓：深炭黑柔絲毛手腕與掌心＋自然毛緣柔羽化雪白指尖白襪邊！
        const sockBoundary = -0.05 + Math.cos(nx * 2.2) * 0.13 + furJitter * 0.78;
        const whiteTipW = smoothstep(sockBoundary + 0.24, sockBoundary - 0.16, ny);
        blendTwoFurRamps(FUR_RAMPS.charcoalVelvet, FUR_RAMPS.snowWhite, whiteTipW, lum, detail, out, o);
      } else if (spec.mode === "silver_tabby") {
        // 美短銀虎斑：冷銀灰毛＋自然弧形銀黑虎斑紋
        const band = Math.sin((ny * 8.2 + Math.abs(nx) * 3.1 + (nz - 0.5) * 1.45) * Math.PI * 0.5);
        const sideWeight = smoothstep(0.18, 0.72, Math.abs(nx) + Math.max(0, ny - 0.25) * 0.65);
        const stripeW = smoothstep(0.28, 0.80, band) * (0.32 + 0.56 * sideWeight);
        blendTwoFurRamps(FUR_RAMPS.silverBase, FUR_RAMPS.silverStripe, stripeW, lum, detail, out, o);
      } else if (spec.mode === "siamese") {
        // 暹羅重點色：奶白下腕往上漸層暈染為可可焦糖重點色！
        const pointCurve = (0.72 - ny) * 0.82 + Math.abs(nx) * 0.14 + furJitter * 0.55;
        const sealW = smoothstep(0.14, 0.92, pointCurve);
        blendTwoFurRamps(FUR_RAMPS.siameseCream, FUR_RAMPS.siameseSeal, sealW, lum, detail, out, o);
      } else if (spec.mode === "cosmic_black") {
        // 宇宙黑貓：絲絨深夜黑藍毛，保留根根細毛絲銀藍光澤絕不變黑塊！
        shadeFurRamp(FUR_RAMPS.cosmicBlack, lum, detail, out, o);
      } else {
        // 自訂 2D 塗裝或 custom 花色
        if (customSecondaryRamp) {
          const accW = smoothstep(0.55, 0.22, Math.hypot(nx - 0.48, ny - 0.56) + furJitter * 0.8) * 0.72;
          blendTwoFurRamps(customPrimaryRamp, customSecondaryRamp, accW, lum, detail, out, o);
        } else {
          shadeFurRamp(customPrimaryRamp || FUR_RAMPS.jerryBlue, lum, detail, out, o);
        }
      }

      out[o + 3] = a;
      const f3 = idx * 3;
      furSnapshot[f3] = out[o];
      furSnapshot[f3 + 1] = out[o + 1];
      furSnapshot[f3 + 2] = out[o + 2];
    }
  }

  // --- Layer 2：5 顆獨立肉球立體微顆粒還原（含三花／賓士大掌墊自然雙色花豆！） ---
  for (const id of PAW_BEAN_ORDER) {
    const { meta, imgData } = beans[id];
    const bPx = imgData.data;
    const rampKey = id === "main" ? spec.main : spec.toes[meta.index];
    const baseRamp = BEAN_RAMPS[rampKey] || BEAN_RAMPS.sakura;
    const blotchCfg = id === "main" ? spec.mainBlotch : null;
    const blotchRamp = blotchCfg ? BEAN_RAMPS[blotchCfg.ramp] : null;

    for (let ly = 0; ly < meta.h; ly += 1) {
      const gy = meta.y + ly;
      const outRow = gy * S;
      const bRow = ly * meta.w;
      for (let lx = 0; lx < meta.w; lx += 1) {
        const bo = (bRow + lx) * 4;
        const bMask = bPx[bo + 3] / 255;
        if (bMask < 0.01) continue;

        const gx = meta.x + lx;
        const idx = outRow + gx;
        const o = idx * 4;
        if (out[o + 3] === 0) continue;

        const shade = bPx[bo] / 255;
        const specVal = bPx[bo + 1] / 255;
        const dome = bPx[bo + 2] / 255;

        let col = evaluateBeanColor(baseRamp, shade, specVal, dome);

        // 三花／賓士大掌墊真實有機黑色素花斑（自然柔邊、完整保留同一張肉球微顆粒！）
        if (blotchCfg && blotchRamp) {
          const rx = (gx - meta.cx) / Math.max(1, meta.rx);
          const ry = (gy - meta.cy) / Math.max(1, meta.ry);
          const nVal = noiseMap[idx];
          const spotDist = Math.hypot((rx - blotchCfg.side * 0.44) * 1.12, (ry - 0.16) * 1.05) + (nVal - 0.5) * 0.34;
          const bw = smoothstep(0.68, 0.34, spotDist);
          if (bw > 0.01) {
            const darkCol = evaluateBeanColor(blotchRamp, shade, specVal, dome);
            col = [
              lerp(col[0], darkCol[0], bw),
              lerp(col[1], darkCol[1], bw),
              lerp(col[2], darkCol[2], bw),
            ];
          }
        }

        // 肉球邊緣毛窩環境遮蔽（讓肉球自然深嵌在毛皮凹槽裡）
        const rimCrease = bMask * (1 - bMask) * 4; // 0..1 在交界處最高
        const bgDim = 1 - rimCrease * 0.16;
        const bgR = out[o] * bgDim;
        const bgG = out[o + 1] * bgDim;
        const bgB = out[o + 2] * bgDim;

        out[o] = clampByte(bgR * (1 - bMask) + col[0] * bMask);
        out[o + 1] = clampByte(bgG * (1 - bMask) + col[1] * bMask);
        out[o + 2] = clampByte(bgB * (1 - bMask) + col[2] * bMask);
      }
    }
  }

  // --- Layer 3：回貼換色後的細毛壓邊 furOverhang（讓每顆肉球依然被真實細毛絲微微蓋過！） ---
  const ohPx = overhangData.data;
  const { x: ohX, y: ohY, w: ohW, h: ohH } = PAW_FUR_OVERHANG;
  for (let ly = 0; ly < ohH; ly += 1) {
    const gy = ohY + ly;
    const outRow = gy * S;
    const ohRow = ly * ohW;
    for (let lx = 0; lx < ohW; lx += 1) {
      const oo = (ohRow + lx) * 4;
      const ohA = (ohPx[oo + 3] / 255) * 0.88;
      if (ohA < 0.015) continue;

      const gx = ohX + lx;
      const idx = outRow + gx;
      const o = idx * 4;
      if (out[o + 3] === 0) continue;

      const f3 = idx * 3;
      // 壓過肉球的毛尖微吃一點環境邊緣反光，確保深色細毛在深色或粉色豆緣都根根清晰
      const tipLift = spec.isDarkFur ? 1.12 : 1.03;
      const fr = Math.min(255, furSnapshot[f3] * tipLift);
      const fg = Math.min(255, furSnapshot[f3 + 1] * tipLift);
      const fb = Math.min(255, furSnapshot[f3 + 2] * tipLift);

      out[o] = clampByte(out[o] * (1 - ohA) + fr * ohA);
      out[o + 1] = clampByte(out[o + 1] * (1 - ohA) + fg * ohA);
      out[o + 2] = clampByte(out[o + 2] * (1 - ohA) + fb * ohA);
    }
  }

  ctx.putImageData(outImg, 0, 0);

  // 同步預算一份預乘 Alpha 像素緩衝（供 pawMeshWarp 逐像素無接縫雙線性變形使用，每幀 0 次 getImageData！）
  const premul = new Uint8ClampedArray(S * S * 4);
  for (let i = 0; i < S * S * 4; i += 4) {
    const a = out[i + 3];
    if (a === 0) continue;
    if (a === 255) {
      premul[i] = out[i];
      premul[i + 1] = out[i + 1];
      premul[i + 2] = out[i + 2];
      premul[i + 3] = 255;
    } else {
      const af = a / 255;
      premul[i] = (out[i] * af + 0.5) | 0;
      premul[i + 1] = (out[i + 1] * af + 0.5) | 0;
      premul[i + 2] = (out[i + 2] * af + 0.5) | 0;
      premul[i + 3] = a;
    }
  }

  // 把預乘緩衝直接掛在離屏 canvas 物件上，完全相容舊呼叫端又能讓網格變形 0 拷貝存取
  canvas._pawPremul = premul;
  canvas._pawSize = S;

  if (recolorCache.size >= MAX_CACHE) {
    const oldestKey = recolorCache.keys().next().value;
    recolorCache.delete(oldestKey);
  }
  recolorCache.set(spec.key, canvas);
  return canvas;
}

function clearPawRecolorCache() {
  recolorCache.clear();
}

__exp["sampleCustomPaintColors"] = sampleCustomPaintColors;
__exp["resolvePawColorSpec"] = resolvePawColorSpec;
__exp["getBeanFeedbackStyle"] = getBeanFeedbackStyle;
__exp["arePawAssetsReady"] = arePawAssetsReady;
__exp["ensurePawAssetsLoaded"] = ensurePawAssetsLoaded;
__exp["getRecoloredPawCanvas"] = getRecoloredPawCanvas;
__exp["clearPawRecolorCache"] = clearPawRecolorCache;

},
"src/core/pawPad.js": function (__exp, __req) {
// 管什麼：照片級去背透明貓肉掌軟 Q 互動引擎（14×14 純 Canvas 2D 彈性網格像素變形、8 花色＋自訂塗裝立體換色、體積守恆凹陷外鼓／揉捏／果凍回彈／肉球開花／擬真小指甲、無邊框透明浮現舞台與真實肉掌貼玻璃擊掌）。
// 誰呼叫：companionRuntime.js、tests/core.test.mjs 與 tools/capture_qa_v14.mjs。
// 關鍵數值：PAW_STAGE_W = 320, PAW_STAGE_H = 330；長按警告 1.13s–1.35s（220ms 微顫）、>1.35s 探出半透明象牙粉小貓爪；肉球開花外撐 ±17°。

const { resolveCoat } = __req("src/core/coats.js");
const { PAW_ASSET_SIZE, PAW_BEAN_LAYERS, PAW_BOUNDS } = __req("src/core/pawAssets.js");
const { createPawAudioEngine } = __req("src/core/pawAudio.js");
const { applyMeshKneadImpulse, applyMeshReleaseImpulse, applyMeshSquishImpulse, computeMeshMetrics, createPawMeshState, drawRealisticClaws, drawTactileShadingOverlay, drawWarpedPawMesh, sampleWarpedPoint, stepPawMesh } = __req("src/core/pawMeshWarp.js");
const { arePawAssetsReady, ensurePawAssetsLoaded, getBeanFeedbackStyle, getRecoloredPawCanvas, resolvePawColorSpec, sampleCustomPaintColors } = __req("src/core/pawRecolor.js");

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

const PAW_STAGE_W = 320;
const PAW_STAGE_H = 330;
const PAW_DRAW_X = 4;
const PAW_DRAW_Y = 14;
const PAW_DRAW_W = 312;
const PAW_DRAW_H = 312;
const CLAW_WARN_SEC = 1.13;
const CLAW_OUT_SEC = 1.35;
const SPREADY_DEG = 17;



// 舞台座標 (320×330) ⇄ 照片母圖座標 (512×512) 雙向對位轉換
function stageToPhoto(x, y, drawX = PAW_DRAW_X, drawY = PAW_DRAW_Y, drawW = PAW_DRAW_W, drawH = PAW_DRAW_H) {
  return {
    x: ((x - drawX) / drawW) * PAW_ASSET_SIZE,
    y: ((y - drawY) / drawH) * PAW_ASSET_SIZE,
  };
}

function photoToStage(x512, y512, drawX = PAW_DRAW_X, drawY = PAW_DRAW_Y, drawW = PAW_DRAW_W, drawH = PAW_DRAW_H) {
  return {
    x: drawX + (x512 / PAW_ASSET_SIZE) * drawW,
    y: drawY + (y512 / PAW_ASSET_SIZE) * drawH,
  };
}

// --- 向下相容色盤介面（供單元測試與淡霧擊掌印共讀，與 pawRecolor.js 完全同源） ---

const BEAN_UI_STYLES = {
  sakura: { top: "#FFC4D4", mid: "#F492AE", deep: "#CF6888", rim: "#B55A77" },
  peach: { top: "#FFCEC8", mid: "#F299A0", deep: "#CA6A72", rim: "#AE5860" },
  mauve: { top: "#DDB0BE", mid: "#BC8295", deep: "#8B586B", rim: "#744758" },
  rose: { top: "#D89BA6", mid: "#B66F7D", deep: "#844856", rim: "#6E3A47" },
  mochaPlum: { top: "#6B546A", mid: "#4B384C", deep: "#2D2030", rim: "#201524" },
  sealMocha: { top: "#70534B", mid: "#503932", deep: "#32221D", rim: "#251714" },
};

function getPawPalette(appearance = {}, paintDoc = null) {
  const coat = resolveCoat(appearance);
  const spec = resolvePawColorSpec(appearance, paintDoc);
  const painted = appearance?.paintEnabled !== false ? sampleCustomPaintColors(paintDoc) : null;

  return {
    id: coat.id,
    kind: spec.beanKind,
    furBase: painted ? painted.primaryHex : coat.fur,
    furRim: coat.furRim,
    furStroke: coat.innerStroke || "#323D54",
    toes: spec.toes.map((k) => BEAN_UI_STYLES[k] || BEAN_UI_STYLES.sakura),
    palm: BEAN_UI_STYLES[spec.main] || BEAN_UI_STYLES.sakura,
    palmBlotch: spec.mainBlotch ? { color: "#433444", deep: "#2B202E", side: spec.mainBlotch.side } : null,
    isDarkFur: spec.isDarkFur,
    spec,
  };
}

// --- 物理控制點與 14×14 彈性網格雙軌同步狀態（精準對齊真實候選 B 5 顆肉球解剖座標） ---

function buildClosedContourPoints(sampleFn, count) {
  const pts = [];
  for (let i = 0; i < count; i += 1) {
    const theta = (TAU * i) / count;
    const { x, y } = sampleFn(theta);
    pts.push({ theta, rx: x, ry: y, nx: 0, ny: 0, dx: 0, dy: 0, vx: 0, vy: 0 });
  }
  for (let i = 0; i < count; i += 1) {
    const prev = pts[(i - 1 + count) % count];
    const next = pts[(i + 1) % count];
    const tx = next.rx - prev.rx;
    const ty = next.ry - prev.ry;
    const len = Math.hypot(tx, ty) || 1;
    let nx = ty / len;
    let ny = -tx / len;
    if (nx * pts[i].rx + ny * pts[i].ry < 0) {
      nx = -nx;
      ny = -ny;
    }
    pts[i].nx = nx;
    pts[i].ny = ny;
  }
  return pts;
}

function createPalmContour(rx, ry) {
  return buildClosedContourPoints((theta) => {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const upperPeak = Math.exp(-Math.pow((s + 1) * 1.35, 2)) * 0.14;
    const lowerLobes = Math.max(0, s) * Math.pow(Math.abs(c), 1.15) * 0.28;
    const bottomIndent = Math.exp(-Math.pow(c * 3.1, 2)) * Math.max(0, s) * 0.19;
    return {
      x: c * rx * (1 + lowerLobes),
      y: s * ry * (1 + upperPeak - bottomIndent + lowerLobes * 0.22),
    };
  }, 16);
}

function createToeContour(rx, ry) {
  return buildClosedContourPoints((theta) => {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    return { x: c * rx * (1 + 0.08 * s), y: s * ry };
  }, 12);
}

function createPadEntityFromMeta(meta) {
  const sRatio = PAW_DRAW_W / PAW_ASSET_SIZE;
  const center = photoToStage(meta.cx, meta.cy);
  const rx = meta.rx * sRatio;
  const ry = meta.ry * sRatio;
  const isPalm = meta.kind === "palm";
  return {
    id: isPalm ? "palm" : meta.id,
    assetId: meta.id,
    kind: meta.kind,
    index: meta.index,
    baseCx: center.x,
    baseCy: center.y,
    cx: center.x,
    cy: center.y,
    rx,
    ry,
    baseAngle: meta.angle || 0,
    angle: meta.angle || 0,
    spreadSign: meta.spreadSign || 0,
    spreadWeight: meta.spreadWeight || 0,
    points: isPalm ? createPalmContour(rx, ry) : createToeContour(rx, ry),
    ox: 0,
    oy: 0,
    ovx: 0,
    ovy: 0,
    hover: 0,
    pressure: 0,
    targetPressure: 0,
    pressLocalX: 0,
    pressLocalY: 0,
    coupledPushX: 0,
    coupledPushY: 0,
    coupledBulge: 0,
  };
}

// 建立 0 DOM 依賴的貓肉掌軟 Q 物理＋14×14 彈性網格狀態
function createPawPhysicsState() {
  const palm = createPadEntityFromMeta(PAW_BEAN_LAYERS.main);
  const toes = [
    createPadEntityFromMeta(PAW_BEAN_LAYERS.toe0),
    createPadEntityFromMeta(PAW_BEAN_LAYERS.toe1),
    createPadEntityFromMeta(PAW_BEAN_LAYERS.toe2),
    createPadEntityFromMeta(PAW_BEAN_LAYERS.toe3),
  ];

  return {
    w: PAW_STAGE_W,
    h: PAW_STAGE_H,
    time: 0,
    palm,
    toes,
    pads: [palm, ...toes],
    mesh: createPawMeshState(),
    pointer: {
      x: palm.cx,
      y: palm.cy,
      inside: false,
      down: false,
      activePadId: null,
      hoverPadId: null,
      downX: 0,
      downY: 0,
      lastX: palm.cx,
      lastY: palm.cy,
      velX: 0,
      velY: 0,
    },
    strokeTracker: {
      toes: new Set(),
      windowTimer: 0,
    },
    bloomTimer: 0,
    bloomAmount: 0,
    bloomVel: 0,
    holdPadId: null,
    holdDuration: 0,
    clawWarn: false,
    clawActive: false,
    clawExtend: 0,
    clawVel: 0,
    recoilY: 0,
    recoilVel: 0,
    tremorAmp: 0,
    ripples: [],
  };
}

function worldToPadLocal(pad, wx, wy) {
  const dx = wx - (pad.cx + pad.ox);
  const dy = wy - (pad.cy + pad.oy);
  const c = Math.cos(-pad.angle);
  const s = Math.sin(-pad.angle);
  return { x: dx * c - dy * s, y: dx * s + dy * c };
}

function findHitPad(state, wx, wy, padMargin = 8) {
  for (let i = state.pads.length - 1; i >= 0; i -= 1) {
    const pad = state.pads[i];
    const loc = worldToPadLocal(pad, wx, wy);
    const nx = loc.x / (pad.rx + padMargin);
    const ny = loc.y / (pad.ry + padMargin);
    if (nx * nx + ny * ny <= 1.08) return pad;
  }
  return null;
}

// 判斷點位是否落在去背透明貓掌的有效實體毛區內（用於點擊透明空白自動收起！）
function isPointOnPawSilhouette(x, y) {
  const p = stageToPhoto(x, y);
  if (p.x < PAW_BOUNDS.minX - 18 || p.x > PAW_BOUNDS.maxX + 18) return false;
  if (p.y < PAW_BOUNDS.minY - 18 || p.y > PAW_BOUNDS.maxY + 8) return false;
  // 圓潤掌頭與手腕橢圓包絡，排除四角大片透明空氣
  const upperDx = (p.x - 256) / 192;
  const upperDy = (p.y - 244) / 194;
  if (upperDx * upperDx + upperDy * upperDy <= 1.0) return true;
  const wristHalfW = 148;
  return p.y >= 244 && p.y <= 496 && Math.abs(p.x - 256) <= wristHalfW;
}

function registerToeStroke(state, toeId) {
  if (!toeId || !toeId.startsWith("toe")) return false;
  state.strokeTracker.windowTimer = 1.55;
  state.strokeTracker.toes.add(toeId);
  if (state.strokeTracker.toes.size >= 3) {
    state.strokeTracker.toes.clear();
    state.bloomTimer = Math.max(state.bloomTimer, 1.9);
    state.ripples.push({
      x: state.palm.cx,
      y: state.palm.cy - 20,
      r: 22,
      maxR: 146,
      life: 0.92,
      maxLife: 0.92,
      kind: "bloom",
    });
    return true;
  }
  return false;
}

function triggerSpreadyToes(state, duration = 1.95) {
  state.bloomTimer = Math.max(state.bloomTimer, duration);
  state.ripples.push({
    x: state.palm.cx,
    y: state.palm.cy - 20,
    r: 22,
    maxR: 146,
    life: 0.92,
    maxLife: 0.92,
    kind: "bloom",
  });
}

function applyReleaseJellyImpulse(pad) {
  pad.pressure *= 0.28;
  for (const pt of pad.points) {
    pt.vx += -pt.nx * 78 + (Math.random() - 0.5) * 8;
    pt.vy += -pt.ny * 78 + (Math.random() - 0.5) * 8;
  }
  pad.ovx *= 1.24;
  pad.ovy *= 1.24;
}

function pointerDownPaw(state, x, y) {
  const p = state.pointer;
  p.x = x;
  p.y = y;
  p.inside = true;
  p.down = true;
  p.downX = x;
  p.downY = y;
  p.lastX = x;
  p.lastY = y;
  p.velX = 0;
  p.velY = 0;

  // 若點在毛掌非肉球毛皮區，仍允許輕柔捏毛；優先命中 5 顆肉球
  const hit = findHitPad(state, x, y, 8);
  p.activePadId = hit ? hit.id : null;
  p.hoverPadId = p.activePadId;
  state.holdPadId = p.activePadId;
  state.holdDuration = 0;
  state.clawWarn = false;
  state.clawActive = false;

  const events = [];
  const pt512 = stageToPhoto(x, y);
  if (hit) {
    const loc = worldToPadLocal(hit, x, y);
    hit.pressLocalX = clamp(loc.x, -hit.rx * 0.85, hit.rx * 0.85);
    hit.pressLocalY = clamp(loc.y, -hit.ry * 0.85, hit.ry * 0.85);
    hit.targetPressure = 1;

    for (const pt of hit.points) {
      const dist = Math.hypot(pt.rx - hit.pressLocalX, pt.ry - hit.pressLocalY);
      const nearContact = Math.exp(-Math.pow(dist / (Math.min(hit.rx, hit.ry) * 0.62), 2));
      const indent = nearContact * 28;
      const sideBulge = (1 - nearContact * 0.55) * 44;
      pt.vx += pt.nx * (sideBulge - indent);
      pt.vy += pt.ny * (sideBulge - indent);
    }

    // 同步注入 14×14 像素級軟 Q 外鼓衝量！
    state.mesh.pressX = pt512.x;
    state.mesh.pressY = pt512.y;
    applyMeshSquishImpulse(state.mesh, pt512.x, pt512.y, hit.kind === "palm" ? 96 : 64, 1.0);

    state.ripples.push({ x, y, r: 5, maxR: 34, life: 0.4, maxLife: 0.4, kind: "touch" });
    if (hit.kind === "toe" && registerToeStroke(state, hit.id)) {
      events.push("bloom");
    }
    events.push("squish");
  } else if (isPointOnPawSilhouette(x, y)) {
    // 輕按毛皮腕部也有細膩微彈反饋
    applyMeshSquishImpulse(state.mesh, pt512.x, pt512.y, 68, 0.55);
  }
  return events;
}

function pointerMovePaw(state, x, y, dtHint = 0.016) {
  const p = state.pointer;
  const safeDt = Math.max(0.004, Math.min(0.05, dtHint));
  const dx = x - p.lastX;
  const dy = y - p.lastY;
  p.velX = lerp(p.velX, dx / safeDt, 0.45);
  p.velY = lerp(p.velY, dy / safeDt, 0.45);
  p.lastX = x;
  p.lastY = y;
  p.x = x;
  p.y = y;
  p.inside = true;

  const events = [];
  const hit = findHitPad(state, x, y, 8);
  const prevHover = p.hoverPadId;
  p.hoverPadId = hit ? hit.id : null;

  if (hit && hit.kind === "toe" && hit.id !== prevHover) {
    if (registerToeStroke(state, hit.id)) {
      events.push("bloom");
    }
  }

  if (p.down) {
    const moveDist = Math.hypot(dx, dy);
    if (hit && hit.id !== p.activePadId && moveDist > 1.5) {
      const oldPad = state.pads.find((pd) => pd.id === p.activePadId);
      if (oldPad) {
        oldPad.targetPressure = 0;
        applyReleaseJellyImpulse(oldPad);
      }
      p.activePadId = hit.id;
      state.holdPadId = hit.id;
      state.holdDuration = 0;
      state.clawWarn = false;
      if (state.clawActive) {
        state.clawActive = false;
        events.push("claw_in");
      }
      events.push("squish");
    }

    const pt512 = stageToPhoto(x, y);
    const scale512 = PAW_ASSET_SIZE / PAW_DRAW_W;
    applyMeshKneadImpulse(state.mesh, pt512.x, pt512.y, dx * scale512, dy * scale512);

    const activePad = state.pads.find((pd) => pd.id === p.activePadId);
    if (activePad) {
      const loc = worldToPadLocal(activePad, x, y);
      activePad.pressLocalX = clamp(loc.x, -activePad.rx * 0.9, activePad.rx * 0.9);
      activePad.pressLocalY = clamp(loc.y, -activePad.ry * 0.9, activePad.ry * 0.9);
      activePad.targetPressure = 1;

      const shearLim = activePad.kind === "palm" ? 13.5 : 10.5;
      activePad.ovx += clamp(dx * 16, -240, 240);
      activePad.ovy += clamp(dy * 16, -240, 240);
      activePad.ox = clamp(activePad.ox, -shearLim, shearLim);
      activePad.oy = clamp(activePad.oy, -shearLim, shearLim);

      // 溫柔揉捏畫圓時放緩長按計時，不誤觸亮爪
      if (moveDist > 2.2) {
        state.holdDuration = Math.max(0, state.holdDuration - safeDt * 1.45);
      }
    }
  }
  return events;
}

function pointerUpPaw(state) {
  const p = state.pointer;
  const events = [];
  const activePad = state.pads.find((pd) => pd.id === p.activePadId);
  if (activePad) {
    activePad.targetPressure = 0;
    applyReleaseJellyImpulse(activePad);
    events.push("release");
  }
  applyMeshReleaseImpulse(state.mesh);

  p.down = false;
  p.activePadId = null;
  state.holdPadId = null;
  state.holdDuration = 0;
  state.clawWarn = false;
  if (state.clawActive) {
    state.clawActive = false;
    events.push("claw_in");
  }
  return events;
}

function pointerLeavePaw(state) {
  const events = state.pointer.down ? pointerUpPaw(state) : [];
  state.pointer.inside = false;
  state.pointer.hoverPadId = null;
  return events;
}

// 步進全部肉球控制點與 14×14 彈性網格物理
function stepPawPhysics(state, rawDt) {
  const dt = clamp(rawDt, 0.001, 0.033);
  state.time += dt;
  const events = [];

  if (state.strokeTracker.windowTimer > 0) {
    state.strokeTracker.windowTimer = Math.max(0, state.strokeTracker.windowTimer - dt);
    if (state.strokeTracker.windowTimer === 0) state.strokeTracker.toes.clear();
  }

  if (state.bloomTimer > 0) {
    state.bloomTimer = Math.max(0, state.bloomTimer - dt);
  }
  const targetBloom = state.bloomTimer > 0 ? 1 : 0;
  state.bloomVel += ((targetBloom - state.bloomAmount) * 145 - state.bloomVel * 13.5) * dt;
  state.bloomAmount = clamp(state.bloomAmount + state.bloomVel * dt, 0, 1.18);

  if (state.pointer.down && state.holdPadId) {
    state.holdDuration += dt;
    if (!state.clawWarn && state.holdDuration >= CLAW_WARN_SEC) {
      state.clawWarn = true;
      events.push("claw_warn");
    }
    if (!state.clawActive && state.holdDuration >= CLAW_OUT_SEC) {
      state.clawActive = true;
      state.recoilVel += 88;
      events.push("claw_out");
    }
  } else {
    state.holdDuration = 0;
    state.clawWarn = false;
    state.clawActive = false;
  }

  const targetClaw = state.clawActive ? 1 : 0;
  state.clawVel += ((targetClaw - state.clawExtend) * 320 - state.clawVel * 20) * dt;
  state.clawExtend = clamp(state.clawExtend + state.clawVel * dt, 0, 1.12);

  const targetRecoil = state.clawActive ? 9.5 : 0;
  state.recoilVel += ((targetRecoil - state.recoilY) * 190 - state.recoilVel * 16) * dt;
  state.recoilY = clamp(state.recoilY + state.recoilVel * dt, -3, 14);

  const targetTremor = state.clawActive ? 1.1 : state.clawWarn ? 1.65 : 0;
  state.tremorAmp = lerp(state.tremorAmp, targetTremor, clamp(dt * 18, 0, 1));

  // 更新 4 趾開花角度與位置
  const spreadRad = (SPREADY_DEG * Math.PI) / 180;
  const pivotX = state.palm.baseCx;
  const pivotY = state.palm.baseCy + 6;
  for (const toe of state.toes) {
    const dAng = toe.spreadSign * spreadRad * toe.spreadWeight * state.bloomAmount;
    const radialStretch = 1 + 0.095 * state.bloomAmount * (0.65 + 0.35 * toe.spreadWeight);
    const vx = (toe.baseCx - pivotX) * radialStretch;
    const vy = (toe.baseCy - pivotY) * radialStretch;
    const ca = Math.cos(dAng);
    const sa = Math.sin(dAng);
    toe.cx = pivotX + (vx * ca - vy * sa);
    toe.cy = pivotY + (vx * sa + vy * ca);
    toe.angle = toe.baseAngle + dAng * 1.08;
  }

  // 跨肉球連動推擠
  for (const pad of state.pads) {
    pad.coupledPushX = 0;
    pad.coupledPushY = 0;
    pad.coupledBulge = 0;
  }
  const activePad = state.pads.find((pd) => pd.id === state.pointer.activePadId);
  if (activePad && activePad.pressure > 0.02) {
    for (const other of state.pads) {
      if (other === activePad) continue;
      const dx = other.cx - activePad.cx;
      const dy = other.cy - activePad.cy;
      const dist = Math.hypot(dx, dy) || 1;
      if (activePad.kind === "palm") {
        const push = 4.4 * activePad.pressure;
        other.coupledPushX += (dx / dist) * push;
        other.coupledPushY += (dy / dist) * push;
        other.coupledBulge += 0.065 * activePad.pressure;
      } else if (dist < 110) {
        const falloff = clamp(1 - dist / 110, 0, 1);
        const push = 3.2 * falloff * activePad.pressure;
        other.coupledPushX += (dx / dist) * push;
        other.coupledPushY += (dy / dist) * push;
        other.coupledBulge += 0.04 * falloff * activePad.pressure;
      }
    }
  }

  for (const pad of state.pads) {
    const isHover = state.pointer.inside && state.pointer.hoverPadId === pad.id;
    const isPressed = state.pointer.down && state.pointer.activePadId === pad.id;
    pad.targetPressure = isPressed ? 1 : 0;
    pad.hover = lerp(pad.hover, isHover ? 1 : 0, clamp(dt * 12, 0, 1));
    pad.pressure = lerp(pad.pressure, pad.targetPressure, clamp(dt * (isPressed ? 20 : 36), 0, 1));

    const targetOx = pad.coupledPushX + (isHover && !isPressed ? clamp((state.pointer.x - pad.cx) * 0.04, -2.2, 2.2) : 0);
    const targetOy = pad.coupledPushY + (isHover && !isPressed ? -1.6 : 0);
    pad.ovx += ((targetOx - pad.ox) * 205 - pad.ovx * 9.2) * dt;
    pad.ovy += ((targetOy - pad.oy) * 205 - pad.ovy * 9.2) * dt;
    pad.ox = clamp(pad.ox + pad.ovx * dt, -15, 15);
    pad.oy = clamp(pad.oy + pad.ovy * dt, -15, 15);

    const pts = pad.points;
    const n = pts.length;
    const minR = Math.min(pad.rx, pad.ry);
    const hoverLift = pad.hover * (1 - pad.pressure) * 1.45;
    const volumeExpansion = pad.pressure * (pad.kind === "palm" ? 7.6 : 4.2) + pad.coupledBulge * minR * 0.55;
    const springK = pad.kind === "palm" ? 235 : 260;
    const dampingC = pad.kind === "palm" ? 8.4 : 9.2;
    const neighborK = 68;

    for (let i = 0; i < n; i += 1) {
      const pt = pts[i];
      const prev = pts[(i - 1 + n) % n];
      const next = pts[(i + 1) % n];
      let targetDx = pt.nx * hoverLift;
      let targetDy = pt.ny * hoverLift;

      if (pad.pressure > 0.01) {
        const distToPress = Math.hypot(pt.rx - pad.pressLocalX, pt.ry - pad.pressLocalY);
        const rimFocus = Math.exp(-Math.pow(distToPress / (minR * 0.68), 2));
        const pressRadiusNorm = clamp(Math.hypot(pad.pressLocalX / pad.rx, pad.pressLocalY / pad.ry), 0, 1);
        const localIndent = rimFocus * (0.28 + 0.72 * pressRadiusNorm) * (pad.kind === "palm" ? 8.2 : 4.6) * pad.pressure;
        const sideCompensate = (1 + 0.35 * (1 - rimFocus)) * volumeExpansion;
        const netNormal = sideCompensate - localIndent;
        targetDx += pt.nx * netNormal;
        targetDy += pt.ny * netNormal;
      } else if (pad.coupledBulge > 0.005) {
        targetDx += pt.nx * volumeExpansion;
        targetDy += pt.ny * volumeExpansion;
      }

      const nbDx = (prev.dx + next.dx) * 0.5 - pt.dx;
      const nbDy = (prev.dy + next.dy) * 0.5 - pt.dy;
      pt.vx += ((targetDx - pt.dx) * springK + nbDx * neighborK - pt.vx * dampingC) * dt;
      pt.vy += ((targetDy - pt.dy) * springK + nbDy * neighborK - pt.vy * dampingC) * dt;
    }

    for (let i = 0; i < n; i += 1) {
      const pt = pts[i];
      pt.dx = clamp(pt.dx + pt.vx * dt, -18, 18);
      pt.dy = clamp(pt.dy + pt.vy * dt, -18, 18);
    }
  }

  // 同步步進 14×14 彈性網格像素變形引擎
  const ptr512 = stageToPhoto(state.pointer.x, state.pointer.y);
  stepPawMesh(state.mesh, dt, {
    pointerX: ptr512.x,
    pointerY: ptr512.y,
    inside: state.pointer.inside,
    down: state.pointer.down,
    activePadKind: activePad ? activePad.kind : null,
    hoverPadId: state.pointer.hoverPadId,
    pressure: activePad ? activePad.pressure : 0,
    bloomAmount: state.bloomAmount,
    recoilY: state.recoilY,
    tremorAmp: state.tremorAmp,
    time: state.time,
  });

  // 更新柔波紋
  for (let i = state.ripples.length - 1; i >= 0; i -= 1) {
    const rp = state.ripples[i];
    rp.life -= dt;
    const prog = 1 - Math.max(0, rp.life / rp.maxLife);
    rp.r = lerp(rp.kind === "bloom" ? 22 : 5, rp.maxR, 1 - Math.pow(1 - prog, 2.2));
    if (rp.life <= 0) state.ripples.splice(i, 1);
  }

  let mood = "idle";
  let pressure = 0;
  if (state.clawActive) {
    mood = "claw";
    pressure = 1;
  } else if (state.bloomAmount > 0.25) {
    mood = "bloom";
    pressure = Math.max(0.65, activePad ? activePad.pressure : 0);
  } else if (state.pointer.down && activePad) {
    mood = "squish";
    pressure = activePad.pressure;
  } else if (state.pointer.inside && state.pointer.hoverPadId) {
    mood = "hover";
    pressure = 0.15;
  }

  return {
    events,
    sync: {
      mood,
      pressure,
      hoverPadId: state.pointer.hoverPadId,
      activePadId: state.pointer.activePadId,
      bloomAmount: state.bloomAmount,
      clawWarn: state.clawWarn,
      clawActive: state.clawActive,
      clawExtend: state.clawExtend,
      localCursorX: state.pointer.x,
      localCursorY: state.pointer.y,
    },
  };
}

function computePadMetrics(pad) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let restMinX = Infinity;
  let restMaxX = -Infinity;
  let maxOutwardDisp = 0;
  let maxInwardDisp = 0;

  for (const pt of pad.points) {
    const x = pt.rx + pt.dx;
    const y = pt.ry + pt.dy;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (pt.rx < restMinX) restMinX = pt.rx;
    if (pt.rx > restMaxX) restMaxX = pt.rx;
    const projN = pt.dx * pt.nx + pt.dy * pt.ny;
    if (projN > maxOutwardDisp) maxOutwardDisp = projN;
    if (projN < maxInwardDisp) maxInwardDisp = projN;
  }
  const width = maxX - minX;
  const restWidth = restMaxX - restMinX;
  return {
    width,
    restWidth,
    widthRatio: restWidth > 0 ? width / restWidth : 1,
    height: maxY - minY,
    maxOutwardDisp,
    maxInwardDisp,
    offsetX: pad.ox,
    offsetY: pad.oy,
    pressure: pad.pressure,
  };
}

// --- 照片級去背透明貓掌主繪製器（零白底卡、純 Canvas 2D 14×14 仿射網格＋凹窩次表面光＋寫實小指甲） ---

function renderPawPadCanvas(ctx, state, width = PAW_STAGE_W, height = PAW_STAGE_H, appearance = {}, paintDoc = null) {
  ctx.clearRect(0, 0, width, height);

  const scaleX = width / PAW_STAGE_W;
  const scaleY = height / PAW_STAGE_H;
  const drawX = PAW_DRAW_X * scaleX;
  const drawY = PAW_DRAW_Y * scaleY;
  const drawW = PAW_DRAW_W * scaleX;
  const drawH = PAW_DRAW_H * scaleY;

  // 1) 開花呼嚕柔光暖粉波紋（畫在透明貓掌背後，無方框不搶戲）
  if (state.bloomAmount > 0.04) {
    const cx = drawX + drawW * 0.5;
    const cy = drawY + drawH * 0.46;
    const glowR = drawW * 0.48;
    const bgGlow = ctx.createRadialGradient(cx, cy, glowR * 0.14, cx, cy, glowR);
    bgGlow.addColorStop(0, `rgba(255, 166, 194, ${(0.24 * state.bloomAmount).toFixed(3)})`);
    bgGlow.addColorStop(0.55, `rgba(255, 206, 220, ${(0.12 * state.bloomAmount).toFixed(3)})`);
    bgGlow.addColorStop(1, "rgba(255, 206, 220, 0)");
    ctx.fillStyle = bgGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, glowR, 0, TAU);
    ctx.fill();
  }

  for (const rp of state.ripples) {
    if (rp.kind !== "bloom") continue;
    const alpha = clamp(rp.life / rp.maxLife, 0, 1) * 0.42;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 146, 182, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(rp.x * scaleX, rp.y * scaleY, rp.r * scaleX, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // 2) 取得指定花色的 512×512 照片級去背離屏貓掌並以 14×14 仿射網格即時變形繪製
  const recolored = getRecoloredPawCanvas(appearance, paintDoc);
  if (recolored) {
    drawWarpedPawMesh(ctx, recolored, state.mesh, drawX, drawY, drawW, drawH);

    const spec = resolvePawColorSpec(appearance, paintDoc);
    const activePad = state.pads.find((pd) => pd.id === state.pointer.activePadId);
    const beanKey = activePad
      ? (activePad.kind === "palm" ? spec.main : spec.toes[activePad.index] || spec.main)
      : spec.main;
    const beanStyle = getBeanFeedbackStyle(beanKey);

    // 指腹壓陷暗窩陰影＋壓緣暖紅次表面透光＋游標懸停迎觸微光
    drawTactileShadingOverlay(ctx, state.mesh, drawX, drawY, drawW, drawH, beanStyle, activePad?.kind || "palm");

    // 長按 >1.35s 從 4 趾毛縫平滑探出半透明象牙粉光澤微彎小貓爪尖！
    if (state.clawExtend > 0.02) {
      drawRealisticClaws(ctx, state.mesh, drawX, drawY, drawW, drawH, state.clawExtend, state.bloomAmount);
    }
  } else {
    // 若極罕見首次未解碼完，立刻觸發背景解碼
    ensurePawAssetsLoaded().catch(() => {});
  }

  // 3) 保持照片純淨質感：僅保留開花時的背後呼嚕柔光波，不於真實肉球表面畫生硬細線圓圈
}

// --- 貼玻璃壓扁擊掌 ＋ 淡霧水氣掌印（v1.4.0 同步融合照片級去背真實肉掌紋理！） ---

function drawGlassHighFive(ctx, hf, appearance = {}, paintDoc = null) {
  if (!hf || hf.t >= hf.totalDur) return;
  const pal = getPawPalette(appearance, paintDoc);
  const recolored = getRecoloredPawCanvas(appearance, paintDoc);
  const t = hf.t;
  const pressStart = 0.14;
  const holdEnd = 0.69;
  const retractEnd = 0.88;
  const mistEnd = hf.totalDur;

  ctx.save();
  ctx.translate(hf.x, hf.y);
  ctx.rotate(hf.tilt || 0);
  ctx.scale(hf.scale || 1, hf.scale || 1);

  // 1) 收掌後留在螢幕玻璃上的淡霧水氣掌印（0.55s–1.92s 自然消散）
  if (t >= holdEnd - 0.14) {
    const mistFadeIn = clamp((t - (holdEnd - 0.14)) / 0.14, 0, 1);
    const mistFadeOut = 1 - clamp((t - retractEnd) / Math.max(0.2, mistEnd - retractEnd), 0, 1);
    const mistAlpha = mistFadeIn * mistFadeOut * 0.44;
    if (mistAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = mistAlpha;
      const halo = ctx.createRadialGradient(0, -6, 12, 0, -6, 98);
      halo.addColorStop(0, "rgba(255, 255, 255, 0.48)");
      halo.addColorStop(0.62, "rgba(232, 238, 248, 0.22)");
      halo.addColorStop(1, "rgba(232, 238, 248, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -6, 98, 0, TAU);
      ctx.fill();

      // 依真實 5 顆肉球相對座標繪製水氣壓痕
      const s = 210 / PAW_ASSET_SIZE;
      const ox = -256 * s;
      const oy = -270 * s;
      ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
      ctx.strokeStyle = "rgba(182, 194, 212, 0.42)";
      ctx.lineWidth = 1.4;
      for (const id of ["main", "toe0", "toe1", "toe2", "toe3"]) {
        const b = PAW_BEAN_LAYERS[id];
        ctx.save();
        ctx.translate(ox + b.cx * s * 1.06, oy + b.cy * s * 1.03);
        ctx.rotate(b.angle || 0);
        ctx.beginPath();
        ctx.ellipse(0, 0, b.rx * s * 1.08, b.ry * s * 1.02, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  // 2) 真實照片級透明貓掌貼玻璃壓扁瞬間
  if (t < retractEnd) {
    let scaleAnim = 1;
    let slideY = 0;
    let squishAmt = 1;
    let pawAlpha = 1;

    if (t < pressStart) {
      const k = t / pressStart;
      const ease = 1 - Math.pow(1 - k, 3);
      scaleAnim = lerp(0.58, 1.04, ease);
      slideY = lerp(56, 0, ease);
      squishAmt = ease * 0.65;
      pawAlpha = clamp(k * 1.6, 0, 1);
    } else if (t <= holdEnd) {
      const ht = t - pressStart;
      const bounce = Math.exp(-ht * 14) * Math.cos(ht * 28) * 0.07;
      scaleAnim = 1.0 + bounce;
      squishAmt = 1.0 + bounce * 0.5;
    } else {
      const k = clamp((t - holdEnd) / (retractEnd - holdEnd), 0, 1);
      const ease = k * k;
      scaleAnim = lerp(1.0, 0.72, ease);
      slideY = lerp(0, 48, ease);
      squishAmt = lerp(1.0, 0.2, ease);
      pawAlpha = 1 - ease;
    }

    ctx.save();
    ctx.globalAlpha = clamp(pawAlpha, 0, 1);
    ctx.translate(0, slideY);
    const flatX = scaleAnim * (1 + 0.14 * squishAmt);
    const flatY = scaleAnim * (1 + 0.07 * squishAmt);
    ctx.scale(flatX, flatY);

    if (recolored) {
      const drawSize = 228;
      ctx.save();
      ctx.shadowColor = "rgba(18, 22, 34, 0.28)";
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 5;
      ctx.drawImage(recolored, -drawSize * 0.5, -drawSize * 0.54, drawSize, drawSize);
      ctx.restore();

      // 肉球緊貼玻璃面產生的壓扁透亮光暈與斜向玻璃反光條
      const s = drawSize / PAW_ASSET_SIZE;
      const ox = -drawSize * 0.5;
      const oy = -drawSize * 0.54;
      for (const id of ["main", "toe0", "toe1", "toe2", "toe3"]) {
        const b = PAW_BEAN_LAYERS[id];
        const bx = ox + b.cx * s;
        const by = oy + b.cy * s;
        const br = Math.max(b.rx, b.ry) * s * 0.82;
        const bg = ctx.createRadialGradient(bx, by, 1, bx, by, br);
        bg.addColorStop(0, `rgba(255, 252, 254, ${(0.26 * squishAmt).toFixed(3)})`);
        bg.addColorStop(0.7, `rgba(255, 240, 245, ${(0.12 * squishAmt).toFixed(3)})`);
        bg.addColorStop(1, "rgba(255, 240, 245, 0)");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, TAU);
        ctx.fill();
      }

      // 斜向玻璃微反光
      const gl = ctx.createLinearGradient(-84, -84, 62, 58);
      gl.addColorStop(0, "rgba(255, 255, 255, 0)");
      gl.addColorStop(0.47, "rgba(255, 255, 255, 0.20)");
      gl.addColorStop(0.55, "rgba(255, 255, 255, 0.04)");
      gl.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.ellipse(0, -10, 74, 86, 0, 0, TAU);
      ctx.fill();
    } else {
      // 極早期離線未解碼回退
      ctx.fillStyle = pal.furBase;
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, TAU);
      ctx.fill();
    }

    if (t >= pressStart && t < pressStart + 0.28) {
      const sa = 1 - (t - pressStart) / 0.28;
      ctx.fillStyle = `rgba(255, 232, 118, ${sa.toFixed(3)})`;
      ctx.font = "700 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("✦", -82, -56);
      ctx.fillText("✦", 82, -48);
      ctx.fillText("✦", 68, 42);
    }

    ctx.restore();
  }

  ctx.restore();
}

// --- Shadow DOM 無邊框完全透明浮現貓掌舞台（徹底移除白底卡片，僅手腕旁 2 顆低調半透明小圓鈕） ---

const PAW_STAGE_CSS = `
  :host {
    all: initial;
    position: fixed;
    inset: 0;
    pointer-events: none;
    font-family: system-ui, -apple-system, sans-serif;
  }
  * {
    box-sizing: border-box;
  }
  .paw-float {
    position: fixed;
    width: ${PAW_STAGE_W}px;
    height: ${PAW_STAGE_H}px;
    background: transparent;
    border: none;
    box-shadow: none;
    pointer-events: none;
    overflow: visible;
    user-select: none;
    touch-action: none;
    animation: pawRiseIn 230ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  @keyframes pawRiseIn {
    from { opacity: 0; transform: translateY(28px) scale(0.92); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  .paw-canvas {
    width: 100%;
    height: 100%;
    display: block;
    background: transparent;
    pointer-events: auto;
    cursor: default;
    filter: drop-shadow(0 10px 18px rgba(16, 18, 28, 0.22));
  }
  .paw-canvas.is-over-paw {
    cursor: grab;
  }
  .paw-canvas.is-down {
    cursor: grabbing;
  }
  .paw-tools {
    position: absolute;
    right: 6px;
    bottom: 22px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    z-index: 2;
    pointer-events: auto;
  }
  .paw-ico-btn {
    all: unset;
    width: 26px;
    height: 26px;
    border-radius: 999px;
    background: rgba(24, 27, 36, 0.48);
    border: 1px solid rgba(255, 255, 255, 0.24);
    -webkit-backdrop-filter: blur(10px);
    backdrop-filter: blur(10px);
    box-shadow: 0 3px 10px rgba(0, 0, 0, 0.16);
    color: rgba(255, 255, 255, 0.90);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    opacity: 0.74;
    transition: opacity 120ms ease, background-color 120ms ease, transform 100ms ease;
  }
  .paw-ico-btn:hover {
    opacity: 1;
    background: rgba(24, 27, 36, 0.76);
  }
  .paw-ico-btn:active {
    transform: scale(0.92);
  }
  .paw-ico-btn:focus-visible {
    opacity: 1;
    outline: 2px solid #6EA0FF;
    outline-offset: 2px;
  }
  .paw-ico-btn.is-sound-on {
    opacity: 0.94;
    background: rgba(43, 92, 230, 0.82);
    border-color: rgba(255, 255, 255, 0.36);
    color: #FFFFFF;
  }
`;

function makeStageSvg(kind) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 20 20");
  svg.setAttribute("width", "13");
  svg.setAttribute("height", "13");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  const add = (d) => {
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", d);
    svg.appendChild(p);
  };
  if (kind === "close") {
    add("M6 6l8 8");
    add("M14 6l-8 8");
  } else if (kind === "sound_on") {
    add("M4.2 8.2h2.8l3.5-3v9.6l-3.5-3H4.2z");
    add("M13.3 7.5a3.5 3.5 0 0 1 0 5");
    add("M15.4 5.6a6 6 0 0 1 0 8.8");
  } else {
    add("M4.2 8.2h2.8l3.5-3v9.6l-3.5-3H4.2z");
    add("M13.2 8l3.2 4");
    add("M16.4 8l-3.2 4");
  }
  return svg;
}

function createPawPadStage({
  zIndex = 2147483639,
  getAppearance,
  getPaintDoc,
  onSync = null,
  onClose = null,
} = {}) {
  let host = null;
  let shadow = null;
  let wrap = null;
  let canvas = null;
  let ctx = null;
  let soundBtn = null;
  let state = null;
  let open = false;
  let rafId = 0;
  let lastNow = 0;
  let rect = { left: 0, top: 0, width: PAW_STAGE_W, height: PAW_STAGE_H };
  const audio = createPawAudioEngine({ muted: true });

  // 提早暖機解碼三層透明肉掌素材，首次點開零等待！
  ensurePawAssetsLoaded().catch(() => {});

  const ensureHost = () => {
    if (shadow || typeof document === "undefined") return;
    host = document.createElement("div");
    host.dataset.catCompanionPawHost = "1";
    host.style.position = "fixed";
    host.style.inset = "0";
    host.style.pointerEvents = "none";
    host.style.zIndex = String(zIndex);
    shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = PAW_STAGE_CSS;
    shadow.appendChild(style);
    const parent = document.documentElement || document.body;
    if (parent) parent.appendChild(host);
  };

  const updateSoundBtn = () => {
    if (!soundBtn) return;
    const muted = audio.isMuted();
    soundBtn.classList.toggle("is-sound-on", !muted);
    soundBtn.setAttribute("aria-pressed", String(!muted));
    soundBtn.setAttribute("aria-label", muted ? "開啟柔音" : "靜音");
    soundBtn.title = muted ? "開啟柔音" : "靜音";
    soundBtn.replaceChildren(makeStageSvg(muted ? "sound_off" : "sound_on"));
  };

  const handleEvents = (events) => {
    for (const ev of events) {
      if (ev === "squish") audio.playSquish(0.8);
      else if (ev === "release") audio.playRelease(0.65);
      else if (ev === "bloom") audio.playBloom();
      else if (ev === "claw_out") audio.playClawOut();
    }
  };

  const toCanvasLocal = (e) => {
    if (!canvas) return { x: PAW_STAGE_W * 0.5, y: PAW_STAGE_H * 0.55 };
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / (r.width || PAW_STAGE_W)) * PAW_STAGE_W,
      y: ((e.clientY - r.top) / (r.height || PAW_STAGE_H)) * PAW_STAGE_H,
    };
  };

  const tick = (now) => {
    rafId = 0;
    if (!open || !state || !ctx || !canvas) return;
    const dt = clamp((now - lastNow) / 1000, 0.001, 0.033);
    lastNow = now;

    const { events, sync } = stepPawPhysics(state, dt);
    handleEvents(events);

    const purrAmt = sync.mood === "bloom" ? 0.95 : sync.mood === "squish" ? 0.72 * sync.pressure : 0;
    audio.setPurrLevel(purrAmt);

    const app = typeof getAppearance === "function" ? getAppearance() : {};
    const pdoc = typeof getPaintDoc === "function" ? getPaintDoc() : null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderPawPadCanvas(ctx, state, PAW_STAGE_W, PAW_STAGE_H, app, pdoc);

    if (typeof onSync === "function") {
      onSync({
        ...sync,
        screenCursorX: rect.left + sync.localCursorX,
        screenCursorY: rect.top + sync.localCursorY,
      });
    }

    rafId = window.requestAnimationFrame(tick);
  };

  const closeStage = (notify = true) => {
    if (!open) return;
    open = false;
    audio.setPurrLevel(0);
    if (rafId && typeof window !== "undefined") {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap);
    wrap = null;
    canvas = null;
    ctx = null;
    soundBtn = null;
    state = null;
    if (notify && typeof onClose === "function") onClose();
  };

  const api = {
    openAt(anchorX = null, anchorY = null) {
      if (typeof document === "undefined" || typeof window === "undefined") return null;
      ensureHost();
      if (!shadow) return null;
      ensurePawAssetsLoaded().catch(() => {});
      closeStage(false);

      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      const w = PAW_STAGE_W;
      const h = PAW_STAGE_H;

      // 預設直接從視窗右下側自然升起（手腕羽化浮於視窗下緣留足呼吸空間，左側留給活貓貼身坐定）
      const prefLeft = anchorX != null ? anchorX - w * 0.5 : Math.max(148, vw - w - 34);
      const prefTop = anchorY != null ? anchorY - h * 0.5 : Math.max(20, vh - h - 18);
      const left = Math.round(clamp(prefLeft, 12, Math.max(12, vw - w - 12)));
      const top = Math.round(clamp(prefTop, 12, Math.max(12, vh - h - 4)));
      rect = { left, top, width: w, height: h };

      wrap = document.createElement("div");
      wrap.className = "paw-float";
      wrap.setAttribute("role", "dialog");
      wrap.setAttribute("aria-label", "貓肉掌互動");
      wrap.style.left = `${left}px`;
      wrap.style.top = `${top}px`;

      canvas = document.createElement("canvas");
      canvas.className = "paw-canvas";
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx = canvas.getContext("2d");

      const tools = document.createElement("div");
      tools.className = "paw-tools";

      soundBtn = document.createElement("button");
      soundBtn.type = "button";
      soundBtn.className = "paw-ico-btn";
      soundBtn.dataset.pawAction = "sound";
      updateSoundBtn();
      soundBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        audio.toggleMute();
        updateSoundBtn();
        if (!audio.isMuted()) audio.playRelease(0.5);
      });

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "paw-ico-btn";
      closeBtn.dataset.pawAction = "close";
      closeBtn.setAttribute("aria-label", "關閉");
      closeBtn.title = "關閉";
      closeBtn.appendChild(makeStageSvg("close"));
      closeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        closeStage(true);
      });

      tools.append(soundBtn, closeBtn);
      wrap.append(canvas, tools);
      shadow.appendChild(wrap);

      state = createPawPhysicsState();
      open = true;

      canvas.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || !state) return;
        const pt = toCanvasLocal(e);
        // 點到畫布外圍純透明空白處立即優雅收起，真正零方框感！
        if (!isPointOnPawSilhouette(pt.x, pt.y) && !findHitPad(state, pt.x, pt.y, 10)) {
          closeStage(true);
          return;
        }
        e.stopPropagation();
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // 忽略不支援 capture 環境
        }
        canvas.classList.add("is-down");
        handleEvents(pointerDownPaw(state, pt.x, pt.y));
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!state) return;
        const pt = toCanvasLocal(e);
        const over = isPointOnPawSilhouette(pt.x, pt.y) || Boolean(findHitPad(state, pt.x, pt.y, 10));
        canvas.classList.toggle("is-over-paw", over);
        handleEvents(pointerMovePaw(state, pt.x, pt.y, 0.016));
      });
      canvas.addEventListener("pointerup", (e) => {
        if (!state) return;
        canvas.classList.remove("is-down");
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          // 忽略
        }
        handleEvents(pointerUpPaw(state));
      });
      canvas.addEventListener("pointercancel", () => {
        if (!state) return;
        canvas.classList.remove("is-down");
        handleEvents(pointerUpPaw(state));
      });
      canvas.addEventListener("pointerleave", () => {
        if (!state || state.pointer.down) return;
        canvas.classList.remove("is-over-paw");
        handleEvents(pointerLeavePaw(state));
      });

      lastNow = performance.now();
      rafId = window.requestAnimationFrame(tick);
      return { ...rect };
    },

    close: (notify = true) => closeStage(notify),
    isOpen: () => open,
    getRect: () => ({ ...rect }),

    isEventInside(e) {
      if (!host) return false;
      const path = typeof e.composedPath === "function" ? e.composedPath() : [];
      return path.includes(host) || (wrap ? path.includes(wrap) : false);
    },

    playHighFiveSound() {
      audio.playHighFive();
    },

    destroy() {
      closeStage(false);
      audio.destroy();
      if (host && host.parentNode) host.parentNode.removeChild(host);
      host = null;
      shadow = null;
    },
  };

  return api;
}

__exp["PAW_STAGE_W"] = PAW_STAGE_W;
__exp["PAW_STAGE_H"] = PAW_STAGE_H;
__exp["PAW_DRAW_X"] = PAW_DRAW_X;
__exp["PAW_DRAW_Y"] = PAW_DRAW_Y;
__exp["PAW_DRAW_W"] = PAW_DRAW_W;
__exp["PAW_DRAW_H"] = PAW_DRAW_H;
__exp["CLAW_WARN_SEC"] = CLAW_WARN_SEC;
__exp["CLAW_OUT_SEC"] = CLAW_OUT_SEC;
__exp["SPREADY_DEG"] = SPREADY_DEG;
__exp["arePawAssetsReady"] = arePawAssetsReady;
__exp["computeMeshMetrics"] = computeMeshMetrics;
__exp["ensurePawAssetsLoaded"] = ensurePawAssetsLoaded;
__exp["getRecoloredPawCanvas"] = getRecoloredPawCanvas;
__exp["resolvePawColorSpec"] = resolvePawColorSpec;
__exp["stageToPhoto"] = stageToPhoto;
__exp["photoToStage"] = photoToStage;
__exp["getPawPalette"] = getPawPalette;
__exp["createPawPhysicsState"] = createPawPhysicsState;
__exp["isPointOnPawSilhouette"] = isPointOnPawSilhouette;
__exp["triggerSpreadyToes"] = triggerSpreadyToes;
__exp["pointerDownPaw"] = pointerDownPaw;
__exp["pointerMovePaw"] = pointerMovePaw;
__exp["pointerUpPaw"] = pointerUpPaw;
__exp["pointerLeavePaw"] = pointerLeavePaw;
__exp["stepPawPhysics"] = stepPawPhysics;
__exp["computePadMetrics"] = computePadMetrics;
__exp["renderPawPadCanvas"] = renderPawPadCanvas;
__exp["drawGlassHighFive"] = drawGlassHighFive;
__exp["createPawPadStage"] = createPawPadStage;

},
"src/core/runtimeConfig.js": function (__exp, __req) {
// 管什麼：浮層共通純設定常數與網域／縮放／右鍵守衛純函式（零 DOM、零圖層素材依賴，供 popup／studio／storageAdapter 輕量共用）。
// 誰呼叫：companionRuntime.js、storageAdapter.js、popup.js 與 tests/core.test.mjs。
// 關鍵數值：SCALE_MIN/MAX（0.65–1.35）、DEFAULT_CONTEXT_MENU_MODE（cat_or_alt）、DEFAULT_HIDDEN_DOMAINS（Meet/Teams/Zoom/Webex）。

const OVERLAY_Z_INDEX = 2147483640;
const SCALE_MIN = 0.65;
const SCALE_MAX = 1.35;

const CONTEXT_MENU_MODES = ["cat_or_alt", "page"];
const DEFAULT_CONTEXT_MENU_MODE = "cat_or_alt";

const DEFAULT_HIDDEN_DOMAINS = [
  "meet.google.com",
  "teams.microsoft.com",
  "teams.live.com",
  "zoom.us",
  "app.zoom.us",
  "webex.com",
];

// 從任意 URL 或主機字串正規化出小寫 hostname（純函式，Node 單元測試零 DOM 可直接測）
function extractHostname(hostOrUrl) {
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
function shouldAutoHideForHost(hostOrUrl, extraDomains = [], hiddenDomains = DEFAULT_HIDDEN_DOMAINS) {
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

function clampCompanionScale(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 1;
  return Math.max(SCALE_MIN, Math.min(SCALE_MAX, Number(n.toFixed(2))));
}

function normalizeContextMenuMode(mode) {
  return mode === "page" ? "page" : DEFAULT_CONTEXT_MENU_MODE;
}

// 右鍵伸爪互動選單觸發判定（純函式）：確保擴充版預設不搶工作右鍵、網頁版與 Shift+右鍵皆可保留原生選單
function shouldTriggerContextMenu({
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

__exp["OVERLAY_Z_INDEX"] = OVERLAY_Z_INDEX;
__exp["SCALE_MIN"] = SCALE_MIN;
__exp["SCALE_MAX"] = SCALE_MAX;
__exp["CONTEXT_MENU_MODES"] = CONTEXT_MENU_MODES;
__exp["DEFAULT_CONTEXT_MENU_MODE"] = DEFAULT_CONTEXT_MENU_MODE;
__exp["DEFAULT_HIDDEN_DOMAINS"] = DEFAULT_HIDDEN_DOMAINS;
__exp["extractHostname"] = extractHostname;
__exp["shouldAutoHideForHost"] = shouldAutoHideForHost;
__exp["clampCompanionScale"] = clampCompanionScale;
__exp["normalizeContextMenuMode"] = normalizeContextMenuMode;
__exp["shouldTriggerContextMenu"] = shouldTriggerContextMenu;

},
"src/core/companionRuntime.js": function (__exp, __req) {
// 管什麼：全網頁極輕浮層運行大腦（單層 pointer-events:none Canvas、Shadow DOM 隔離右鍵伸爪互動選單、追滑鼠／嚕頭／道具召喚／安靜與活潑模式／視訊會議自動隱身）。
// 誰呼叫：Chrome 擴充 content script、網頁體驗頁與 tests/core.test.mjs。
// 關鍵數值：OVERLAY_Z_INDEX（2147483640）、CONTEXT_MENU_MODES（cat_or_alt / page）、DEFAULT_HIDDEN_DOMAINS（Meet/Teams/Zoom/Webex）、SCALE_RANGE（0.65–1.35）。

const { CLIP_MAP } = __req("src/core/clips.js");
const { COATS, COAT_IDS, createDefaultAppearance, normalizeAppearance } = __req("src/core/coats.js");
const { createCatState, interactBoxAt, projectPose, resizeStage, setPointer, stepCat, triggerAction } = __req("src/core/rig.js");
const { applyBoxInteriorClip, drawBoxBack, drawBoxFront, drawButterfly, drawCatBubbleAndParticles, drawCosmicCat, drawYarn, isCatInsideBoxLayer } = __req("src/core/renderer.js");
const { createPawPadStage, drawGlassHighFive, ensurePawAssetsLoaded } = __req("src/core/pawPad.js");
const { CONTEXT_MENU_MODES, DEFAULT_CONTEXT_MENU_MODE, DEFAULT_HIDDEN_DOMAINS, OVERLAY_Z_INDEX, SCALE_MAX, SCALE_MIN, clampCompanionScale, extractHostname, normalizeContextMenuMode, shouldAutoHideForHost, shouldTriggerContextMenu } = __req("src/core/runtimeConfig.js");



// Shadow DOM 內建極簡線條圖示（零外部依賴、100% 離線）
const MENU_ICON_PATHS = {
  copy: "M8 5h8v10H8zM5 8v10h8",
  paw: "M6.8 13.4c0-2 1.4-3.3 3.2-3.3s3.2 1.3 3.2 3.3c0 1.4-1.1 2.2-2.2 2c-.6-.1-1.4-.1-2 0c-1.1.2-2.2-.6-2.2-2zM5.6 9.5a1.1 1.1 0 1 0 0-.1M8.4 7.3a1.1 1.1 0 1 0 0-.1M11.6 7.3a1.1 1.1 0 1 0 0-.1M14.4 9.5a1.1 1.1 0 1 0 0-.1",
  highfive: "M6.5 14.5v-5a1.1 1.1 0 0 1 2.2 0v2M8.7 11.5V6.2a1.1 1.1 0 0 1 2.2 0v5.3M10.9 11.5V7a1.1 1.1 0 0 1 2.2 0v4.8M13.1 11.8V9.2a1.1 1.1 0 0 1 2.2 0v4.2c0 2.3-1.8 3.8-4.4 3.8c-2.5 0-4.4-1.3-4.4-2.7M3.8 5.2l1.6 1.2M16.2 5.2l-1.6 1.2",
  yarn: "M10 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14M5.5 7.5c3 1.5 6 1.5 9 0M5.8 12.2c2.8-1.4 5.6-1.4 8.4 0",
  butterfly: "M10 7v6M10 9C7.5 5 3 5.5 4.2 9.5C5.2 12.2 8 11.8 10 10.6M10 9c2.5-4 7-3.5 5.8.5c-1 2.7-3.8 2.3-5.8 1.1",
  box: "M3.5 7.5L10 4.5l6.5 3v7L10 17.5l-6.5-3zM3.5 7.5L10 10.5l6.5-3M10 10.5v7",
  roll: "M5 12.5c0-3 2.2-5.5 5-5.5s5 2.5 5 5.5M7.2 8.2L6.2 5.4l2.4 1.3M12.8 8.2l1-2.8l-2.4 1.3M8.2 12.8c.9.9 2.7.9 3.6 0",
  munchkin: "M4 11.5c1.5-2.8 4-4 6.8-4c2.8 0 4.5 1.3 5.2 3.8M6.5 12v3.2M13.5 12v3.2M4 15.5h12",
  coat: "M10 3.5a6.5 6.5 0 1 0 6.5 6.5c0-1.4-.9-2.2-2.2-2.2h-1.2a1.3 1.3 0 0 1-1.3-1.3c0-1.7-.7-3-1.8-3z",
  studio: "M4.5 15.5l2.2-.6L15 6.6l-1.6-1.6l-8.3 8.3zM12.2 6.2l1.6 1.6",
  hide: "M3.5 10c1.8-2.8 4.1-4.2 6.5-4.2s4.7 1.4 6.5 4.2M4 4l12 12",
};

const MENU_SHADOW_CSS = `
  :host {
    all: initial;
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: ${OVERLAY_Z_INDEX - 1};
    font-family: "Segoe UI Variable Text", "Microsoft JhengHei UI", "PingFang TC", "Noto Sans TC", system-ui, -apple-system, sans-serif;
  }
  * {
    box-sizing: border-box;
  }
  .cat-ctx {
    position: fixed;
    width: 210px;
    padding: 5px;
    border-radius: 12px;
    border: 1px solid rgba(31, 29, 36, 0.14);
    background: rgba(250, 247, 242, 0.96);
    -webkit-backdrop-filter: blur(14px);
    backdrop-filter: blur(14px);
    box-shadow: 0 14px 34px rgba(31, 29, 36, 0.18), 0 2px 6px rgba(31, 29, 36, 0.08);
    display: grid;
    gap: 1px;
    pointer-events: auto;
    color: #1F1D24;
    user-select: none;
    animation: catCtxIn 115ms cubic-bezier(0.2, 0.85, 0.3, 1);
  }
  @keyframes catCtxIn {
    from { opacity: 0; transform: scale(0.96) translateY(-3px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }
  .cat-ctx-head {
    margin: 0 0 2px;
    padding: 4px 8px 4px;
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: #86818F;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .cat-ctx-item {
    all: unset;
    box-sizing: border-box;
    width: 100%;
    display: grid;
    grid-template-columns: 18px 1fr auto;
    align-items: center;
    gap: 8px;
    padding: 6.5px 8px;
    border-radius: 8px;
    font-size: 12.5px;
    font-weight: 600;
    line-height: 1.28;
    color: #1F1D24;
    cursor: pointer;
    transition: background-color 110ms ease, color 110ms ease;
  }
  .cat-ctx-item:hover,
  .cat-ctx-item:focus-visible {
    background: rgba(43, 92, 230, 0.11);
    color: #1E4BD0;
  }
  .cat-ctx-item:focus-visible {
    outline: 2px solid #2B5CE6;
    outline-offset: -1px;
  }
  .cat-ctx-ico {
    width: 16px;
    height: 16px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: #5C5866;
  }
  .cat-ctx-item:hover .cat-ctx-ico,
  .cat-ctx-item:focus-visible .cat-ctx-ico {
    color: #2B5CE6;
  }
  .cat-ctx-meta {
    font-size: 11px;
    font-weight: 500;
    color: #7E7989;
    font-variant-numeric: tabular-nums;
  }
  .cat-ctx-item:hover .cat-ctx-meta {
    color: #2B5CE6;
  }
  .cat-ctx-item.is-muted {
    margin-top: 4px;
    color: #6B6575;
  }
  .cat-ctx-item.is-muted:hover,
  .cat-ctx-item.is-muted:focus-visible {
    background: rgba(197, 56, 56, 0.09);
    color: #B42318;
  }
  .cat-ctx-item.is-muted:hover .cat-ctx-ico,
  .cat-ctx-item.is-muted:focus-visible .cat-ctx-ico {
    color: #B42318;
  }
`;

function createMenuSvgIcon(key) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 20 20");
  svg.setAttribute("width", "15");
  svg.setAttribute("height", "15");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.7");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", MENU_ICON_PATHS[key] || MENU_ICON_PATHS.yarn);
  svg.appendChild(path);
  return svg;
}

function isEditableDomTarget(target) {
  if (!target || typeof target.closest !== "function") return false;
  if (target.closest("input, textarea, select, [contenteditable='true'], [contenteditable=''], [data-no-cat-menu]")) {
    return true;
  }
  if (target.tagName === "CANVAS" && target.dataset?.catCompanionOverlay !== "1") {
    return true;
  }
  return Boolean(target.closest(".st-paint-canvas, .st-paint-stage, .st-stage-wrap"));
}

// 建立可掛載於任意網頁的極輕量單層 Canvas 浮層控制器（含 Shadow DOM 隔離右鍵伸爪互動選單）
function createCompanionOverlay(options = {}) {
  const initialAppearance = normalizeAppearance(options.appearance ?? createDefaultAppearance());
  let appearance = { ...initialAppearance };
  let paintDoc = options.paintDoc ?? null;
  let enabled = options.enabled !== false;
  let showBones = Boolean(options.showBones);
  let extraHiddenDomains = Array.isArray(options.hiddenDomains) ? [...options.hiddenDomains] : [];
  let autoHideOnMeeting = options.autoHideOnMeeting !== false;
  let contextMenuMode = normalizeContextMenuMode(options.contextMenuMode);
  const enableContextMenu = options.enableContextMenu !== false;
  const baseScale = Number(options.baseScale) || 0.94;
  const enableHotkeys = options.enableHotkeys !== false;
  const onToggleEnabled = typeof options.onToggleEnabled === "function" ? options.onToggleEnabled : null;
  const onAppearanceChange = typeof options.onAppearanceChange === "function" ? options.onAppearanceChange : null;
  const onOpenStudio = typeof options.onOpenStudio === "function" ? options.onOpenStudio : null;

  const isAutoHiddenNow = () => {
    if (!autoHideOnMeeting || typeof window === "undefined") return false;
    return shouldAutoHideForHost(window.location?.hostname || window.location?.href, extraHiddenDomains);
  };

  let mounted = false;
  let canvas = null;
  let ctx = null;
  let menuHost = null;
  let menuShadow = null;
  let menuEl = null;
  let menuOpen = false;
  let menuState = null;
  let pawStage = null;
  let glassHighFive = null;
  let cat = null;
  let rafId = 0;
  let lastNow = 0;
  let lastCatClickAt = 0;
  let yarnCleanupTimer = null;

  const ensurePawStage = () => {
    if (pawStage) return pawStage;
    pawStage = createPawPadStage({
      zIndex: OVERLAY_Z_INDEX - 1,
      getAppearance: () => appearance,
      getPaintDoc: () => paintDoc,
      onSync: (syncState) => {
        if (cat) triggerAction(cat, "pawSyncUpdate", syncState);
      },
      onClose: () => {
        if (cat) triggerAction(cat, "pawSyncEnd");
      },
    });
    return pawStage;
  };

  const openPawPad = (anchorX = null, anchorY = null) => {
    if (!cat || !shouldRender() || typeof window === "undefined") return false;
    closeMenu(false);
    glassHighFive = null;
    const stage = ensurePawStage();
    const r = stage.openAt(anchorX, anchorY);
    if (!r) return false;
    // 無邊框透明肉掌：讓 18 骨活貓緊貼透明貓掌左側手腕邊緣坐定（不再遠遠縮在卡片外！）
    // 透明畫布 320px 內毛腕左緣約於 r.left + 72，故站於 r.left + 12（依體型微調）剛好與手腕親密貼齊零重疊！
    const leftWristX = r.left + 72;
    const rightWristX = r.left + r.width - 72;
    const snugGap = Math.round(58 * appearance.scale);
    const canLeft = leftWristX - snugGap >= 58;
    const standX = canLeft
      ? leftWristX - snugGap
      : Math.min(window.innerWidth - 58, rightWristX + snugGap);
    const standY = Math.min(window.innerHeight - 16, Math.max(118, r.top + r.height - 20));
    cat.pointer.active = false;
    triggerAction(cat, "pawSyncStart", {
      standX,
      standY,
      stageX: r.left + r.width * 0.5,
      stageY: r.top + r.height * 0.48,
    });
    return true;
  };

  const closePawPad = (notifyCat = true) => {
    if (pawStage && pawStage.isOpen()) {
      pawStage.close(notifyCat);
    }
  };

  const triggerHighFive = (targetX = null, targetY = null) => {
    if (!cat || !shouldRender() || typeof window === "undefined") return false;
    closeMenu(false);
    closePawPad(false);
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const hx = Math.round(Math.max(116, Math.min(vw - 116, targetX ?? cat.x)));
    const hy = Math.round(Math.max(116, Math.min(vh - 126, targetY ?? (cat.y - 92 * appearance.scale))));
    glassHighFive = {
      x: hx,
      y: hy,
      t: 0,
      totalDur: 1.92,
      tilt: hx > vw * 0.5 ? -0.09 : 0.09,
      scale: Math.max(0.84, Math.min(1.16, 0.86 + appearance.scale * 0.16)),
    };
    triggerAction(cat, "highFive");
    if (pawStage) pawStage.playHighFiveSound();
    return true;
  };

  const applyCanvasStyle = (el) => {
    el.style.position = "fixed";
    el.style.inset = "0";
    el.style.width = "100vw";
    el.style.height = "100vh";
    el.style.pointerEvents = "none";
    // Canvas 置於 Shadow DOM 選單正上方一層，讓伸爪與星光粒子可輕探選單邊緣，同時 pointer-events:none 零阻擋選單點擊
    el.style.zIndex = String(OVERLAY_Z_INDEX + 1);
    el.style.display = "block";
    el.setAttribute("aria-hidden", "true");
    el.dataset.catCompanionOverlay = "1";
  };

  const syncSize = () => {
    if (!canvas || !ctx || !cat || typeof window === "undefined") return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    resizeStage(cat, w, h);
    if (menuOpen) closeMenu(true);
    if (pawStage?.isOpen()) closePawPad(true);
  };

  const shouldRender = () => mounted && enabled && !isAutoHiddenNow() && (typeof document === "undefined" || !document.hidden);

  const renderFrame = (now) => {
    rafId = 0;
    if (!shouldRender() || !ctx || !cat) {
      if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    ctx.clearRect(0, 0, cat.w, cat.h);
    stepCat(cat, dt);

    const clipMeta = CLIP_MAP[cat.clip] || CLIP_MAP.idle;
    const u = (cat.clipTime / clipMeta.duration) % 1;
    const pawBoost = cat.pawSync?.active ? 1.14 : 1;
    const proj = projectPose(
      cat.clip,
      u,
      cat.yaw,
      cat.x,
      cat.y,
      baseScale * appearance.scale * pawBoost,
      cat.sx,
      cat.sy,
      cat.extraAirY,
      appearance.bodyType,
      cat.pawSync,
    );

    drawYarn(ctx, cat.yarn);
    const behindFront = isCatInsideBoxLayer(cat);
    if (cat.box) drawBoxBack(ctx, cat.box);
    if (cat.box && !behindFront) drawBoxFront(ctx, cat.box, appearance, false);

    const lookTarget = cat.pawSync?.active
      ? { x: cat.pawSync.cursorX, y: cat.pawSync.cursorY }
      : cat.butterfly
        ? { x: cat.butterfly.x, y: cat.butterfly.y }
        : cat.pointer.active
          ? { x: cat.pointer.x, y: cat.pointer.y }
          : null;
    const lookAngle = lookTarget ? Math.atan2(lookTarget.y - proj.head.y, lookTarget.x - proj.head.x) : null;

    ctx.save();
    if (cat.box && behindFront) applyBoxInteriorClip(ctx, cat.box);
    drawCosmicCat(ctx, proj, {
      appearance,
      paintDoc,
      showBones,
      hideShadow: Boolean(cat.inBox),
      time: cat.time,
      lookAngle,
      pawSync: cat.pawSync,
    });
    ctx.restore();

    if (cat.box && behindFront) drawBoxFront(ctx, cat.box, appearance, Boolean(cat.inBox));
    drawButterfly(ctx, cat.butterfly, cat.time);
    drawCatBubbleAndParticles(ctx, cat, proj, appearance);

    // 貼玻璃壓扁擊掌＋淡霧掌印（置於活貓圖層最上層，呈現貼近螢幕玻璃之透視感）
    if (glassHighFive) {
      glassHighFive.t += dt;
      drawGlassHighFive(ctx, glassHighFive, appearance, paintDoc);
      if (glassHighFive.t >= glassHighFive.totalDur) {
        glassHighFive = null;
      }
    }

    rafId = window.requestAnimationFrame(renderFrame);
  };

  const ensureLoop = () => {
    if (typeof window === "undefined") return;
    if (shouldRender() && !rafId) {
      lastNow = performance.now();
      rafId = window.requestAnimationFrame(renderFrame);
    } else if (!shouldRender() && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
      if (menuOpen) closeMenu(true);
      if (pawStage?.isOpen()) closePawPad(true);
      glassHighFive = null;
      if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const isPointNearCat = (x, y) => {
    if (!cat) return false;
    const hitR = 50 * appearance.scale;
    return Math.hypot(x - cat.x, y - (cat.y - 30 * appearance.scale)) <= hitR;
  };

  const isPointOnInteractiveTarget = (x, y) => {
    if (!cat) return false;
    if (isPointNearCat(x, y)) return true;
    if (cat.box) {
      const b = cat.box;
      if (Math.abs(x - b.x) <= b.w * 0.68 && Math.abs(y - (b.y - b.h * 0.45)) <= b.h * 0.82) return true;
    }
    if (cat.yarn) {
      if (Math.hypot(x - cat.yarn.x, y - cat.yarn.y) <= cat.yarn.r + 18) return true;
    }
    if (cat.butterfly) {
      if (Math.hypot(x - cat.butterfly.x, y - cat.butterfly.y) <= 28) return true;
    }
    return false;
  };

  const summonToy = (toyKind) => {
    if (!cat) return;
    if (toyKind === "box") {
      triggerAction(cat, "box", {
        boxScale: 0.74 * appearance.scale,
        floorY: Math.min(cat.h - 28, Math.max(160, cat.y + 8)),
      });
    } else if (toyKind === "butterfly") {
      triggerAction(cat, "butterfly");
    } else if (toyKind === "yarn") {
      triggerAction(cat, "yarn");
      if (yarnCleanupTimer) clearTimeout(yarnCleanupTimer);
      yarnCleanupTimer = setTimeout(() => {
        if (cat?.yarn && Math.hypot(cat.yarn.vx, cat.yarn.vy) < 20) {
          cat.yarn = null;
        }
      }, 14000);
    }
  };

  const ensureMenuShadow = () => {
    if (menuShadow || typeof document === "undefined") return;
    menuHost = document.createElement("div");
    menuHost.dataset.catCompanionMenuHost = "1";
    menuHost.style.position = "fixed";
    menuHost.style.inset = "0";
    menuHost.style.pointerEvents = "none";
    menuHost.style.zIndex = String(OVERLAY_Z_INDEX - 1);
    menuShadow = menuHost.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = MENU_SHADOW_CSS;
    menuShadow.appendChild(style);
    const parent = document.documentElement || document.body;
    if (parent) parent.appendChild(menuHost);
  };

  const closeMenu = (notifyCat = true) => {
    if (menuEl && menuEl.parentNode) {
      menuEl.parentNode.removeChild(menuEl);
    }
    menuEl = null;
    menuOpen = false;
    menuState = null;
    if (notifyCat && cat) {
      triggerAction(cat, "menuClose");
    }
  };

  // 依貓咪目前位置智慧挑選最近且有足夠空間的選單側邊，避免貓奔跑時橫穿選單文字
  const pickMenuStandSide = (menuLeft, menuWidth) => {
    const minSpace = Math.round(112 * appearance.scale);
    const canLeft = menuLeft >= minSpace;
    const canRight = window.innerWidth - (menuLeft + menuWidth) >= minSpace;
    if (canLeft && canRight && cat) {
      const menuMidX = menuLeft + menuWidth * 0.5;
      return cat.x < menuMidX ? "left" : "right";
    }
    if (canRight) return "right";
    if (canLeft) return "left";
    return menuLeft > window.innerWidth - (menuLeft + menuWidth) ? "left" : "right";
  };

  const pokeMenuRow = (rowBtn, label) => {
    if (!cat || !menuEl || !menuOpen) return;
    const mr = menuEl.getBoundingClientRect();
    const br = rowBtn.getBoundingClientRect();
    const rowMidY = br.top + br.height * 0.5;
    const side = menuState?.standSide || pickMenuStandSide(mr.left, mr.width);
    const standLeft = side === "left";
    const standOffset = Math.round(52 * appearance.scale);
    const standX = standLeft ? mr.left - standOffset : mr.right + standOffset;
    const standY = Math.min(window.innerHeight - 24, Math.max(106, rowMidY + 24));
    cat.pointer.active = false;
    triggerAction(cat, "menuPeek", {
      x: standX,
      y: standY,
      menuX: standLeft ? mr.left : mr.right,
      menuY: rowMidY,
      label,
    });
  };

  const runMenuAction = (actionId) => {
    const sel = menuState?.selectedText || "";
    const mx = menuState?.x ?? null;
    const my = menuState?.y ?? null;
    closeMenu(true);
    if (!cat) return;

    if (actionId === "copy" && sel) {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(sel).catch(() => {});
      }
      triggerAction(cat, "purrTurn");
      cat.meowBubble = "✦";
      cat.meowTimer = 0.85;
    } else if (actionId === "paw") {
      openPawPad(mx != null ? mx + 120 : null, my != null ? my + 120 : null);
    } else if (actionId === "highfive") {
      triggerHighFive();
    } else if (actionId === "yarn") {
      summonToy("yarn");
    } else if (actionId === "butterfly") {
      summonToy("butterfly");
    } else if (actionId === "box") {
      summonToy("box");
    } else if (actionId === "roll") {
      triggerAction(cat, "roll");
    } else if (actionId === "toggle_munchkin") {
      const nextBody = appearance.bodyType === "munchkin" ? "standard" : "munchkin";
      const nextApp = api.updateAppearance({ bodyType: nextBody });
      triggerAction(cat, "purrTurn");
      cat.meowBubble = "✦";
      cat.meowTimer = 0.85;
      if (onAppearanceChange) onAppearanceChange({ appearance: nextApp, clearPaint: false });
    } else if (actionId === "cycle_coat") {
      const curIdx = COAT_IDS.indexOf(appearance.coat);
      const nextCoatId = COAT_IDS[(curIdx + 1 + COAT_IDS.length) % COAT_IDS.length];
      const nextCoat = COATS[nextCoatId] || COATS.jerry_blue;
      paintDoc = null;
      const nextApp = api.updateAppearance({ coat: nextCoatId });
      triggerAction(cat, "purrTurn");
      cat.meowBubble = "✦";
      cat.meowTimer = 0.85;
      if (onAppearanceChange) {
        onAppearanceChange({ appearance: { ...nextApp, name: nextCoat.name }, clearPaint: true });
      }
    } else if (actionId === "studio") {
      if (onOpenStudio) {
        onOpenStudio();
      } else if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
        try {
          chrome.runtime.sendMessage({ type: "CAT_OPEN_STUDIO" });
        } catch {
          // 忽略非擴充背景環境
        }
      }
    } else if (actionId === "hide") {
      api.setEnabled(false);
      if (onToggleEnabled) onToggleEnabled(false);
    }
  };

  const openMenuAt = (clientX, clientY, { selectedText = "" } = {}) => {
    if (!cat || !shouldRender() || typeof document === "undefined" || typeof window === "undefined") return false;
    ensureMenuShadow();
    if (!menuShadow) return false;
    closePawPad(true);
    closeMenu(false);

    const sel = String(selectedText || "").trim();
    const menuW = 210;
    const estH = sel ? 386 : 356;
    const left = Math.round(Math.max(12, Math.min(window.innerWidth - menuW - 12, clientX)));
    const top = Math.round(Math.max(16, Math.min(window.innerHeight - estH - 14, clientY)));

    const panel = document.createElement("div");
    panel.className = "cat-ctx";
    panel.setAttribute("role", "menu");
    panel.setAttribute("aria-label", "貓咪互動選單");
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;

    const head = document.createElement("p");
    head.className = "cat-ctx-head";
    head.textContent = contextMenuMode === "page" ? "Shift+右鍵 原生" : "Alt+右鍵";
    panel.appendChild(head);

    const coatMeta = COATS[appearance.coat] || COATS.jerry_blue;
    const isMunchkin = appearance.bodyType === "munchkin";
    const items = [];
    if (sel) {
      items.push({ id: "copy", icon: "copy", label: "複製", meta: `${sel.length}字`, bubble: "✦" });
    }
    items.push(
      { id: "paw", icon: "paw", label: "捏肉球", meta: "", bubble: "♡" },
      { id: "highfive", icon: "highfive", label: "擊掌", meta: "", bubble: "✦" },
      { id: "yarn", icon: "yarn", label: "毛線球", meta: "", bubble: "✦" },
      { id: "butterfly", icon: "butterfly", label: "蝴蝶", meta: "", bubble: "✦" },
      { id: "box", icon: "box", label: "紙箱", meta: "", bubble: "✦" },
      { id: "roll", icon: "roll", label: "翻肚", meta: "", bubble: "♡" },
      {
        id: "toggle_munchkin",
        icon: "munchkin",
        label: "短腿",
        meta: isMunchkin ? "曼赤肯" : "標準",
        bubble: "✦",
      },
      { id: "cycle_coat", icon: "coat", label: "換花色", meta: coatMeta.name, bubble: "✦" },
      { id: "studio", icon: "studio", label: "塗裝工坊", meta: "", bubble: "✦" },
      { id: "hide", icon: "hide", label: "收起", meta: "", bubble: "~", muted: true },
    );

    for (const item of items) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = item.muted ? "cat-ctx-item is-muted" : "cat-ctx-item";
      btn.setAttribute("role", "menuitem");
      btn.dataset.action = item.id;

      const icoSpan = document.createElement("span");
      icoSpan.className = "cat-ctx-ico";
      icoSpan.appendChild(createMenuSvgIcon(item.icon));

      const lblSpan = document.createElement("span");
      lblSpan.textContent = item.label;

      const metaSpan = document.createElement("span");
      metaSpan.className = "cat-ctx-meta";
      metaSpan.textContent = item.meta;

      btn.append(icoSpan, lblSpan, metaSpan);
      btn.addEventListener("pointerenter", () => pokeMenuRow(btn, item.bubble));
      btn.addEventListener("focus", () => pokeMenuRow(btn, item.bubble));
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        runMenuAction(item.id);
      });
      panel.appendChild(btn);
    }

    menuShadow.appendChild(panel);
    menuEl = panel;
    menuOpen = true;
    const standSide = pickMenuStandSide(left, menuW);
    menuState = { x: left, y: top, selectedText: sel, standSide };

    // 讓貓咪從最近一側快速奔到選單旁蹲守準備伸爪戳選項，不橫穿選單擋字！
    const standLeft = standSide === "left";
    const standOffset = Math.round(52 * appearance.scale);
    const standX = standLeft ? left - standOffset : left + menuW + standOffset;
    const standY = Math.min(window.innerHeight - 24, Math.max(106, top + 68));
    cat.pointer.active = false;
    triggerAction(cat, "menuPeek", {
      x: standX,
      y: standY,
      menuX: standLeft ? left : left + menuW,
      menuY: top + 34,
      label: "✦",
    });
    return true;
  };

  const isEventInsideMenu = (e) => {
    if (!menuHost) return false;
    const path = typeof e.composedPath === "function" ? e.composedPath() : [];
    return path.includes(menuHost) || (menuEl ? path.includes(menuEl) : false);
  };

  const onPointerMove = (e) => {
    if (!cat || !shouldRender()) return;
    if (menuOpen || pawStage?.isOpen()) {
      // 選單或肉掌舞台開啟期間，活貓專心守在旁側同步反應，不中途追游標跑開
      cat.pointer.active = false;
      return;
    }
    const offsetX = appearance.moodMode === "quiet" ? 0 : 24;
    const offsetY = appearance.moodMode === "quiet" ? 0 : 30;
    setPointer(cat, e.clientX + offsetX, Math.min(window.innerHeight - 24, e.clientY + offsetY), true);
  };

  const onPointerLeave = () => {
    if (!cat) return;
    setPointer(cat, cat.pointer.x, cat.pointer.y, false);
  };

  // 被動監聽點擊：不呼叫 preventDefault，確保 0 干擾網頁任何按鈕、連結或表單點擊
  const onPointerDown = (e) => {
    if (!cat || !shouldRender()) return;
    if (pawStage?.isOpen()) {
      if (pawStage.isEventInside(e)) return;
      closePawPad(true);
      return;
    }
    if (menuOpen) {
      if (isEventInsideMenu(e)) return;
      closeMenu(true);
      return;
    }
    if (e.button !== 0) return;
    if (interactBoxAt(cat, e.clientX, e.clientY)) return;
    if (isPointNearCat(e.clientX, e.clientY)) {
      const now = Date.now();
      if (now - lastCatClickAt < 450) {
        // 雙擊活貓 → 跳起貼玻璃壓扁擊掌＋淡霧掌印！
        triggerHighFive();
      } else {
        triggerAction(cat, "purrTurn");
      }
      lastCatClickAt = now;
    }
  };

  const onContextMenu = (e) => {
    if (!enableContextMenu || !cat || !shouldRender()) return;
    if (pawStage?.isOpen() && pawStage.isEventInside(e)) {
      e.preventDefault();
      return;
    }
    if (isEventInsideMenu(e)) {
      e.preventDefault();
      return;
    }
    const hitTarget = isPointOnInteractiveTarget(e.clientX, e.clientY);
    const isEditable = isEditableDomTarget(e.target);
    const allow = shouldTriggerContextMenu({
      mode: contextMenuMode,
      shiftKey: Boolean(e.shiftKey),
      altKey: Boolean(e.altKey),
      hitTarget,
      isEditable,
    });
    if (!allow) {
      if (menuOpen) closeMenu(true);
      return;
    }
    e.preventDefault();
    const sel = typeof window !== "undefined" ? window.getSelection?.()?.toString().trim() || "" : "";
    openMenuAt(e.clientX, e.clientY, { selectedText: sel });
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      if (pawStage?.isOpen()) {
        closePawPad(true);
        return;
      }
      if (menuOpen) {
        closeMenu(true);
        return;
      }
    }
    if (!enableHotkeys || !e.altKey || !e.shiftKey) return;
    const key = String(e.key || "").toUpperCase();
    if (key === "C") {
      api.setEnabled(!enabled);
      if (onToggleEnabled) onToggleEnabled(enabled);
    } else if (key === "B" && shouldRender()) {
      summonToy("box");
    } else if (key === "F" && shouldRender()) {
      summonToy("butterfly");
    } else if (key === "Y" && shouldRender()) {
      summonToy("yarn");
    }
  };

  const onVisibilityChange = () => ensureLoop();

  const api = {
    mount(container = null) {
      if (mounted || typeof document === "undefined" || typeof window === "undefined") return api;
      const target = container || document.documentElement || document.body;
      if (!target) return api;

      canvas = document.createElement("canvas");
      applyCanvasStyle(canvas);
      target.appendChild(canvas);
      ctx = canvas.getContext("2d");

      const w0 = window.innerWidth || 1280;
      const h0 = window.innerHeight || 720;
      cat = createCatState(w0, h0, {
        bodyType: appearance.bodyType,
        moodMode: appearance.moodMode,
        withYarn: false,
      });
      cat.time = 0.1;
      cat.x = Math.max(96, w0 - 88);
      cat.y = Math.max(130, h0 - 46);
      cat.yaw = Math.PI * 0.68;
      cat.targetYaw = Math.PI * 0.68;

      mounted = true;
      ensurePawAssetsLoaded().catch(() => {});
      syncSize();

      window.addEventListener("resize", syncSize, { passive: true });
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("pointerleave", onPointerLeave, { passive: true });
      window.addEventListener("pointerdown", onPointerDown, { passive: true });
      window.addEventListener("contextmenu", onContextMenu);
      window.addEventListener("keydown", onKeyDown);
      document.addEventListener("visibilitychange", onVisibilityChange);

      ensureLoop();
      return api;
    },

    destroy() {
      if (!mounted) return;
      mounted = false;
      closeMenu(false);
      if (pawStage) {
        pawStage.destroy();
        pawStage = null;
      }
      glassHighFive = null;
      if (rafId && typeof window !== "undefined") {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (yarnCleanupTimer) {
        clearTimeout(yarnCleanupTimer);
        yarnCleanupTimer = null;
      }
      if (typeof window !== "undefined") {
        window.removeEventListener("resize", syncSize);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerleave", onPointerLeave);
        window.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("contextmenu", onContextMenu);
        window.removeEventListener("keydown", onKeyDown);
      }
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
      if (canvas && canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
      if (menuHost && menuHost.parentNode) {
        menuHost.parentNode.removeChild(menuHost);
      }
      canvas = null;
      ctx = null;
      menuHost = null;
      menuShadow = null;
      menuEl = null;
      cat = null;
    },

    updateAppearance(patch = {}) {
      appearance = normalizeAppearance({ ...appearance, ...patch });
      if (cat) {
        cat.bodyType = appearance.bodyType;
        cat.moodMode = appearance.moodMode;
      }
      return { ...appearance };
    },

    setPaintDocument(doc) {
      paintDoc = doc ?? null;
    },

    setEnabled(next) {
      enabled = Boolean(next);
      ensureLoop();
    },

    setShowBones(next) {
      showBones = Boolean(next);
    },

    setMoodMode(mode) {
      return api.updateAppearance({ moodMode: mode });
    },

    setScale(scale) {
      return api.updateAppearance({ scale: clampCompanionScale(scale) });
    },

    setContextMenuMode(mode) {
      contextMenuMode = normalizeContextMenuMode(mode);
      return contextMenuMode;
    },

    setHiddenDomains(domains = []) {
      extraHiddenDomains = Array.isArray(domains) ? [...domains] : [];
      ensureLoop();
    },

    setAutoHideOnMeeting(next) {
      autoHideOnMeeting = Boolean(next);
      ensureLoop();
    },

    openContextMenuAt: (x, y, opts) => openMenuAt(x, y, opts),
    closeContextMenu: () => closeMenu(true),
    openPawPad: (x, y) => openPawPad(x, y),
    closePawPad: () => closePawPad(true),
    triggerHighFive: (x, y) => triggerHighFive(x, y),

    summonBox: () => summonToy("box"),
    summonButterfly: () => summonToy("butterfly"),
    tossYarn: () => summonToy("yarn"),
    summonToy,

    triggerAction(action, payload = null) {
      if (cat) triggerAction(cat, action, payload);
    },

    pet() {
      if (cat) triggerAction(cat, "purrTurn");
    },

    getStatus() {
      return {
        mounted,
        enabled,
        autoHidden: isAutoHiddenNow(),
        active: shouldRender(),
        contextMenuMode,
        menuOpen,
        pawPadOpen: Boolean(pawStage?.isOpen()),
        highFiveActive: Boolean(glassHighFive),
        appearance: { ...appearance },
        clip: cat?.clip ?? "idle",
        catPos: cat ? { x: Math.round(cat.x), y: Math.round(cat.y) } : null,
      };
    },
  };

  return api;
}

__exp["CONTEXT_MENU_MODES"] = CONTEXT_MENU_MODES;
__exp["DEFAULT_CONTEXT_MENU_MODE"] = DEFAULT_CONTEXT_MENU_MODE;
__exp["DEFAULT_HIDDEN_DOMAINS"] = DEFAULT_HIDDEN_DOMAINS;
__exp["OVERLAY_Z_INDEX"] = OVERLAY_Z_INDEX;
__exp["SCALE_MAX"] = SCALE_MAX;
__exp["SCALE_MIN"] = SCALE_MIN;
__exp["clampCompanionScale"] = clampCompanionScale;
__exp["extractHostname"] = extractHostname;
__exp["normalizeContextMenuMode"] = normalizeContextMenuMode;
__exp["shouldAutoHideForHost"] = shouldAutoHideForHost;
__exp["shouldTriggerContextMenu"] = shouldTriggerContextMenu;
__exp["createCompanionOverlay"] = createCompanionOverlay;

},
"src/shared/storageAdapter.js": function (__exp, __req) {
// 管什麼：跨環境統一本機儲存層（擴充走 chrome.storage.local 跨分頁即時同步，網頁版走 localStorage＋同頁事件匯流排）。
// 誰呼叫：popup.js、content.js、studioApp.js、webApp.js 與自動化測試。
// 關鍵數值：MAX_SLOTS（6 個自訂貓咪槽位）、STORAGE_KEY / COMMAND_KEY（免 tabs 權限派送玩具指令）。

const { createDefaultAppearance, normalizeAppearance } = __req("src/core/coats.js");
const { DEFAULT_CONTEXT_MENU_MODE, clampCompanionScale, extractHostname, normalizeContextMenuMode } = __req("src/core/runtimeConfig.js");

const STORAGE_KEY = "cat_companion_state_v1";
const COMMAND_KEY = "cat_companion_cmd_v1";
const MAX_SLOTS = 6;
const DEFAULT_CAT_NAME = "傑利";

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
function normalizeStudioAppearance(raw = {}) {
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

function createDefaultState() {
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

function normalizeState(raw = {}) {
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

function isExtensionContext() {
  return hasChromeStorage();
}

async function loadState() {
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

async function saveState(patchOrState) {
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

async function saveSlot({ id = null, name, appearance, paintData = null }) {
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

async function deleteSlot(slotId) {
  const current = await loadState();
  const slots = current.savedSlots.filter((s) => s.id !== slotId);
  const activeSlotId = current.activeSlotId === slotId ? null : current.activeSlotId;
  return saveState({ savedSlots: slots, activeSlotId });
}

async function applySlot(slotId) {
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

function subscribeState(callback) {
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
async function dispatchToyCommand(kind) {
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

function subscribeToyCommands(callback) {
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
function exportRecipeBundle({ name, appearance, paintData = null }) {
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

function importRecipeBundle(rawInput) {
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

__exp["STORAGE_KEY"] = STORAGE_KEY;
__exp["COMMAND_KEY"] = COMMAND_KEY;
__exp["MAX_SLOTS"] = MAX_SLOTS;
__exp["DEFAULT_CAT_NAME"] = DEFAULT_CAT_NAME;
__exp["normalizeStudioAppearance"] = normalizeStudioAppearance;
__exp["createDefaultState"] = createDefaultState;
__exp["normalizeState"] = normalizeState;
__exp["isExtensionContext"] = isExtensionContext;
__exp["loadState"] = loadState;
__exp["saveState"] = saveState;
__exp["saveSlot"] = saveSlot;
__exp["deleteSlot"] = deleteSlot;
__exp["applySlot"] = applySlot;
__exp["subscribeState"] = subscribeState;
__exp["dispatchToyCommand"] = dispatchToyCommand;
__exp["subscribeToyCommands"] = subscribeToyCommands;
__exp["exportRecipeBundle"] = exportRecipeBundle;
__exp["importRecipeBundle"] = importRecipeBundle;

},
"src/studio/icons.js": function (__exp, __req) {
// 管什麼：工作室與彈窗共用之精簡線條 SVG 圖示工廠＋6 款眼型視覺小圖示（0 外部字型、0 裝飾 Emoji、符合 MV3 嚴格 CSP）。
// 誰呼叫：studioApp.js、popup.js、webApp.js、colorPicker.js。
// 關鍵數值：VIEWBOX 固定 20×20（眼型圖示為 32×16），筆畫寬度 1.65，圓頭圓角一致對齊圖示槽。

const SVG_NS = "http://www.w3.org/2000/svg";

const ICON_PATHS = {
  // 頂部三模式分頁圖示
  style: [
    ["path", { d: "M10 3.2l1.4 4.1 4.1 1.4-4.1 1.4L10 14.2l-1.4-4.1-4.1-1.4 4.1-1.4z" }],
    ["path", { d: "M15.4 12.6l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z" }],
  ],
  paint: [
    ["path", { d: "M14.2 3.8l2 2-7.6 7.6c-.8.8-2 1.2-3.2 1.2l-.9.1.1-.9c0-1.2.4-2.4 1.2-3.2z" }],
    ["path", { d: "M11.8 6.2l2 2" }],
    ["path", { d: "M4 16.5h12" }],
  ],
  collection: [
    ["path", { d: "M5 4.2h10a1.4 1.4 0 0 1 1.4 1.4v10.8L10 13.2l-6.4 3.2V5.6A1.4 1.4 0 0 1 5 4.2z" }],
  ],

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
  highfive: [
    ["path", { d: "M6.5 14.5v-5a1.1 1.1 0 0 1 2.2 0v2" }],
    ["path", { d: "M8.7 11.5V6.2a1.1 1.1 0 0 1 2.2 0v5.3" }],
    ["path", { d: "M10.9 11.5V7a1.1 1.1 0 0 1 2.2 0v4.8" }],
    ["path", { d: "M13.1 11.8V9.2a1.1 1.1 0 0 1 2.2 0v4.2c0 2.3-1.8 3.8-4.4 3.8c-2.5 0-4.4-1.3-4.4-2.7" }],
    ["path", { d: "M3.8 5.2l1.6 1.2M16.2 5.2l-1.6 1.2" }],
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

function addSvgEl(svg, tag, attrs) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  svg.appendChild(el);
  return el;
}

function createIcon(name, size = 16, className = "ico") {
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
    addSvgEl(svg, tag, attrs);
  }
  return svg;
}

// 6 款眼型視覺化小圖示（雙眼比例直覺一目了然，用於工作室與 Popup 眼型鈕）
function createEyeStyleIcon(faceStyle, width = 32, className = "eye-ico") {
  const height = Math.round(width * 0.5);
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 32 16");
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  svg.setAttribute("fill", "none");
  svg.setAttribute("aria-hidden", "true");
  if (className) svg.setAttribute("class", className);

  const centers = [8.5, 23.5];

  if (faceStyle === "ditto") {
    for (const cx of centers) {
      addSvgEl(svg, "circle", { cx, cy: 7.2, r: 2.3, fill: "currentColor" });
    }
    addSvgEl(svg, "path", {
      d: "M12.2 11.4Q16 14 19.8 11.4",
      stroke: "currentColor",
      "stroke-width": 1.55,
      "stroke-linecap": "round",
    });
    return svg;
  }

  if (faceStyle === "sleepy") {
    for (const cx of centers) {
      addSvgEl(svg, "path", {
        d: `M${cx - 4.1} 7.2A4.1 4.4 0 0 0 ${cx + 4.1} 7.2Z`,
        fill: "#F2A93B",
        stroke: "currentColor",
        "stroke-width": 0.9,
      });
      addSvgEl(svg, "ellipse", { cx, cy: 8.8, rx: 1.5, ry: 2.1, fill: "currentColor" });
      addSvgEl(svg, "circle", { cx: cx - 1.2, cy: 8.3, r: 0.75, fill: "#FFFFFF" });
      addSvgEl(svg, "path", {
        d: `M${cx - 4.8} 6.9Q${cx} 7.9 ${cx + 4.8} 6.9`,
        stroke: "currentColor",
        "stroke-width": 1.85,
        "stroke-linecap": "round",
      });
    }
    return svg;
  }

  if (faceStyle === "crescent") {
    for (const cx of centers) {
      addSvgEl(svg, "path", {
        d: `M${cx - 4.6} 10.6Q${cx} 3.2 ${cx + 4.6} 10.6Q${cx + 3.1} 11.2 ${cx + 2.4} 10.3Q${cx} 6.4 ${cx - 2.4} 10.3Q${cx - 3.1} 11.2 ${cx - 4.6} 10.6Z`,
        fill: "currentColor",
      });
    }
    return svg;
  }

  if (faceStyle === "sparkle") {
    for (const cx of centers) {
      addSvgEl(svg, "ellipse", { cx, cy: 8, rx: 4.3, ry: 4.8, fill: "#F2A93B", stroke: "currentColor", "stroke-width": 0.9 });
      addSvgEl(svg, "ellipse", { cx, cy: 8.1, rx: 2.5, ry: 3.0, fill: "currentColor" });
      addSvgEl(svg, "path", {
        d: `M${cx - 1.2} 4.2L${cx - 0.7} 5.9L${cx + 1.0} 6.4L${cx - 0.7} 6.9L${cx - 1.2} 8.6L${cx - 1.7} 6.9L${cx - 3.4} 6.4L${cx - 1.7} 5.9Z`,
        fill: "#FFFFFF",
      });
      addSvgEl(svg, "circle", { cx: cx + 1.5, cy: 10.1, r: 0.75, fill: "#FFFFFF" });
    }
    return svg;
  }

  if (faceStyle === "cool") {
    for (const [cx, dir] of [[8.5, -1], [23.5, 1]]) {
      const tipX = cx + dir * 5.4;
      const inX = cx - dir * 3.8;
      addSvgEl(svg, "path", {
        d: `M${inX} 9.2Q${cx} 3.6 ${cx + dir * 4.4} 6.6Q${cx} 12.2 ${inX} 9.2Z`,
        fill: "#F2A93B",
      });
      addSvgEl(svg, "ellipse", { cx, cy: 8.1, rx: 1.25, ry: 2.8, fill: "currentColor" });
      addSvgEl(svg, "circle", { cx: cx - dir * 0.9, cy: 6.8, r: 0.85, fill: "#FFFFFF" });
      addSvgEl(svg, "path", {
        d: `M${inX} 9.1Q${cx} 3.4 ${cx + dir * 4.3} 6.5L${tipX} 5.1`,
        stroke: "currentColor",
        "stroke-width": 1.75,
        "stroke-linecap": "round",
      });
    }
    return svg;
  }

  // 預設 classic star 亮眼
  for (const cx of centers) {
    addSvgEl(svg, "ellipse", { cx, cy: 8, rx: 4.1, ry: 4.7, fill: "#F2A93B", stroke: "currentColor", "stroke-width": 0.9 });
    addSvgEl(svg, "ellipse", { cx, cy: 8.1, rx: 1.85, ry: 2.75, fill: "currentColor" });
    addSvgEl(svg, "circle", { cx: cx - 1.15, cy: 6.1, r: 1.3, fill: "#FFFFFF" });
    addSvgEl(svg, "circle", { cx: cx + 1.1, cy: 9.8, r: 0.6, fill: "#FFFFFF" });
  }
  return svg;
}

__exp["createIcon"] = createIcon;
__exp["createEyeStyleIcon"] = createEyeStyleIcon;

},
"src/studio/colorPicker.js": function (__exp, __req) {
// 管什麼：工作室專屬輕量互動調色盤（2D 飽和度/明度方塊＋色相滑條＋Hex 輸入＋12 顆自然貓毛色票＋最近 6 色）。
// 誰呼叫：studioApp.js 左側工具欄。
// 關鍵數值：NATURAL_CAT_SWATCHES（12 顆自然毛色與眼色）、RECENT_LIMIT（6 色）。

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const NATURAL_CAT_SWATCHES = [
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

function createColorPicker(container, { initialColor = "#EB8B38", onChange = null } = {}) {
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

__exp["NATURAL_CAT_SWATCHES"] = NATURAL_CAT_SWATCHES;
__exp["createColorPicker"] = createColorPicker;

},
"src/studio/paintCanvasView.js": function (__exp, __req) {
// 管什麼：工作室 512×512「奶油繪圖紙圓滾滾萌貓塗色本」2D 四視圖畫布元件（滑順連筆、暖褐插畫線稿、即時筆刷圓環與對稱軸導線）。
// 誰呼叫：studioApp.js。
// 關鍵數值：DISPLAY_SIZE（512）、底層 PAINT_SIZE（256）、奶油紙底色 #FBF8F1、暖褐插畫線稿 #7A7268。

const { PAINT_SIZE, drawTemplateOverlay } = __req("src/core/paintSystem.js");

const DISPLAY_SIZE = 512;
const LIVE_SYNC_INTERVAL_MS = 40;
const PAPER_BG = "#FBF8F1";

const REGION_LABELS_ZH = {
  outside: "畫紙外圍",
  head: "頭部",
  earL: "左耳",
  earR: "右耳",
  body: "身體",
  tail: "尾巴",
  frontLegs: "前爪",
  backLegs: "後爪",
};

// 在奶油紙上疊繪極輕柔的雙層暖褐插畫定位線（深毛／淺毛上皆能清楚柔和看見眼位、小鼻與微笑 w）
function drawColoringBookFaceGuides(ctx, viewId, displaySize) {
  const k = displaySize / PAINT_SIZE;
  const strokePass = (strokeColor, lineW, fillColor) => {
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = fillColor;
    ctx.lineWidth = lineW;
    ctx.lineCap = "round";

    if (viewId === "front") {
      ctx.setLineDash([4, 3.5]);
      ctx.beginPath();
      ctx.ellipse(104 * k, 90 * k, 9.2 * k, 11.2 * k, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(152 * k, 90 * k, 9.2 * k, 11.2 * k, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(124.6 * k, 100.5 * k);
      ctx.lineTo(131.4 * k, 100.5 * k);
      ctx.quadraticCurveTo(128 * k, 105.0 * k, 124.6 * k, 100.5 * k);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(120.5 * k, 108.5 * k);
      ctx.quadraticCurveTo(124.2 * k, 112.5 * k, 128 * k, 108.5 * k);
      ctx.quadraticCurveTo(131.8 * k, 112.5 * k, 135.5 * k, 108.5 * k);
      ctx.stroke();

      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(87 * k, 56 * k);
      ctx.quadraticCurveTo(85 * k, 37 * k, 99 * k, 50 * k);
      ctx.moveTo(169 * k, 56 * k);
      ctx.quadraticCurveTo(171 * k, 37 * k, 157 * k, 50 * k);
      ctx.stroke();
    } else if (viewId === "left" || viewId === "right") {
      const flip = (x) => (viewId === "left" ? PAINT_SIZE - 1 - x : x);
      ctx.setLineDash([4, 3.5]);
      ctx.beginPath();
      ctx.ellipse(flip(188) * k, 90 * k, 8.2 * k, 10.6 * k, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(flip(209) * k, 100 * k, 2.3 * k, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  strokePass("rgba(255, 252, 245, 0.32)", 2.2, "rgba(255, 252, 245, 0.25)");
  strokePass("rgba(82, 74, 68, 0.42)", 1.25, "rgba(82, 74, 68, 0.34)");
}

function createPaintCanvasView(canvas, {
  paintDoc,
  getToolState,
  onStrokeLive = null,
  onStrokeCommit = null,
  onColorPicked = null,
  onHoverRegion = null,
  onBeforeDraw = null,
} = {}) {
  canvas.width = DISPLAY_SIZE;
  canvas.height = DISPLAY_SIZE;
  const ctx = canvas.getContext("2d");

  let activeView = "front";
  let drawing = false;
  let lastDocPt = null;
  let hoverPt = null;
  let lastLiveSyncAt = 0;

  const toDocCoords = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    const nx = (clientX - rect.left) / (rect.width || 1);
    const ny = (clientY - rect.top) / (rect.height || 1);
    return {
      x: Math.max(0, Math.min(PAINT_SIZE - 1, nx * PAINT_SIZE)),
      y: Math.max(0, Math.min(PAINT_SIZE - 1, ny * PAINT_SIZE)),
    };
  };

  const render = () => {
    if (!ctx) return;
    const st = getToolState();
    ctx.clearRect(0, 0, DISPLAY_SIZE, DISPLAY_SIZE);

    // 1. 溫潤奶油繪圖紙底色 #FBF8F1（徹底告別刺眼棋盤格，搭配極輕柔邊緣紙暈）
    ctx.fillStyle = PAPER_BG;
    ctx.fillRect(0, 0, DISPLAY_SIZE, DISPLAY_SIZE);

    const paperGlow = ctx.createRadialGradient(
      DISPLAY_SIZE * 0.5,
      DISPLAY_SIZE * 0.46,
      DISPLAY_SIZE * 0.14,
      DISPLAY_SIZE * 0.5,
      DISPLAY_SIZE * 0.5,
      DISPLAY_SIZE * 0.68,
    );
    paperGlow.addColorStop(0, "rgba(255, 254, 250, 0.7)");
    paperGlow.addColorStop(1, "rgba(236, 228, 212, 0.24)");
    ctx.fillStyle = paperGlow;
    ctx.fillRect(0, 0, DISPLAY_SIZE, DISPLAY_SIZE);

    // 2. 繪製目前 2D 視圖的實際像素層（帶柔和紙面浮影讓奶油白貓也清晰立體）
    const editCanvas = paintDoc.getViewCanvas(activeView, "edit");
    if (editCanvas) {
      ctx.save();
      ctx.shadowColor = "rgba(122, 114, 104, 0.14)";
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(editCanvas, 0, 0, DISPLAY_SIZE, DISPLAY_SIZE);
      ctx.restore();
    }

    // 3. 暖褐插畫塗色本線稿與五官定位虛線
    if (st.showGuides) {
      drawTemplateOverlay(ctx, activeView, DISPLAY_SIZE, {
        showRegions: true,
        strokeColor: "rgba(122, 114, 104, 0.56)",
      });
      drawColoringBookFaceGuides(ctx, activeView, DISPLAY_SIZE);
    }

    // 4. 開啟左右對稱鏡像時顯示溫柔中軸虛線
    if (st.mirror && (activeView === "front" || activeView === "back")) {
      ctx.save();
      ctx.strokeStyle = "rgba(43, 92, 230, 0.36)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(DISPLAY_SIZE * 0.5, 16);
      ctx.lineTo(DISPLAY_SIZE * 0.5, DISPLAY_SIZE - 16);
      ctx.stroke();
      ctx.restore();
    }

    // 5. 滑鼠即時筆刷虛線圓環（黑白雙描邊，深毛白毛上皆清楚可見）
    if (hoverPt) {
      const scale = DISPLAY_SIZE / PAINT_SIZE;
      const hx = hoverPt.x * scale;
      const hy = hoverPt.y * scale;
      if (st.tool === "brush") {
        const radius = Math.max(3, st.size * 0.5 * scale);
        const drawRing = (cx, cy, alpha = 1) => {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = "rgba(62, 56, 52, 0.82)";
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        };
        drawRing(hx, hy, 1);
        if (st.mirror) {
          drawRing(DISPLAY_SIZE - hx, hy, 0.42);
        }
      } else {
        ctx.save();
        ctx.strokeStyle = "rgba(62, 56, 52, 0.85)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(hx - 8, hy);
        ctx.lineTo(hx + 8, hy);
        ctx.moveTo(hx, hy - 8);
        ctx.lineTo(hx, hy + 8);
        ctx.stroke();
        ctx.restore();
      }
    }
  };

  const emitHoverRegion = (pt) => {
    if (!onHoverRegion) return;
    if (!pt) {
      onHoverRegion(null);
      return;
    }
    const sample = paintDoc.pickColor(activeView, pt.x, pt.y);
    onHoverRegion({
      region: sample.region,
      label: REGION_LABELS_ZH[sample.region] || "畫紙外圍",
      inside: sample.inside,
      hex: sample.hex,
    });
  };

  const syncLiveThrottled = () => {
    const now = performance.now();
    if (now - lastLiveSyncAt < LIVE_SYNC_INTERVAL_MS) return;
    lastLiveSyncAt = now;
    paintDoc.syncLivePreview(activeView);
    if (onStrokeLive) onStrokeLive(activeView);
  };

  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    if (onBeforeDraw) onBeforeDraw();
    const pt = toDocCoords(e.clientX, e.clientY);
    hoverPt = pt;
    const st = getToolState();

    if (st.tool === "eyedropper") {
      const sample = paintDoc.pickColor(activeView, pt.x, pt.y);
      if (sample.inside && onColorPicked) {
        onColorPicked(sample.hex);
      }
      render();
      return;
    }

    if (st.tool === "bucket") {
      const filled = paintDoc.bucketFill(activeView, pt.x, pt.y, st.color, {
        mode: st.bucketMode,
        opacity: st.opacity,
        mirror: st.mirror,
        tolerance: 28,
      });
      if (filled) {
        render();
        if (onStrokeCommit) onStrokeCommit(activeView, st.color);
      }
      return;
    }

    drawing = true;
    lastDocPt = pt;
    canvas.setPointerCapture(e.pointerId);
    paintDoc.beginStroke(activeView);
    paintDoc.paintStroke(activeView, [pt], {
      brush: st.brush,
      stampId: st.stampId,
      color: st.color,
      size: st.size,
      opacity: st.opacity,
      mirror: st.mirror,
      lockSilhouette: st.lockSilhouette,
    });
    paintDoc.syncLivePreview(activeView);
    lastLiveSyncAt = performance.now();
    render();
    if (onStrokeLive) onStrokeLive(activeView);
  });

  canvas.addEventListener("pointermove", (e) => {
    const pt = toDocCoords(e.clientX, e.clientY);
    hoverPt = pt;
    emitHoverRegion(pt);

    if (!drawing) {
      render();
      return;
    }

    const st = getToolState();
    if (st.brush === "stamp") {
      const dist = lastDocPt ? Math.hypot(pt.x - lastDocPt.x, pt.y - lastDocPt.y) : 999;
      if (dist < Math.max(10, st.size * 0.85)) {
        render();
        return;
      }
      paintDoc.paintStroke(activeView, [pt], {
        brush: "stamp",
        stampId: st.stampId,
        color: st.color,
        size: st.size,
        opacity: st.opacity,
        mirror: st.mirror,
        lockSilhouette: st.lockSilhouette,
      });
      lastDocPt = pt;
    } else {
      const prev = lastDocPt || pt;
      paintDoc.paintStroke(activeView, [prev, pt], {
        brush: st.brush,
        color: st.color,
        size: st.size,
        opacity: st.opacity,
        mirror: st.mirror,
        lockSilhouette: st.lockSilhouette,
      });
      lastDocPt = pt;
    }

    render();
    syncLiveThrottled();
  });

  const finishStroke = (e) => {
    if (!drawing) return;
    drawing = false;
    lastDocPt = null;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // 忽略
    }
    paintDoc.commitStroke(activeView);
    render();
    const st = getToolState();
    if (onStrokeCommit) onStrokeCommit(activeView, st.brush === "eraser" ? null : st.color);
  };

  canvas.addEventListener("pointerup", finishStroke);
  canvas.addEventListener("pointercancel", finishStroke);
  canvas.addEventListener("pointerleave", () => {
    if (!drawing) {
      hoverPt = null;
      emitHoverRegion(null);
      render();
    }
  });

  return {
    setView(viewId) {
      activeView = viewId;
      render();
    },
    getView() {
      return activeView;
    },
    render,
  };
}

__exp["REGION_LABELS_ZH"] = REGION_LABELS_ZH;
__exp["createPaintCanvasView"] = createPaintCanvasView;

},
"src/studio/previewStage360.js": function (__exp, __req) {
// 管什麼：工作室右側大 360° 互動活貓轉盤舞台（滑鼠拖曳旋轉 0°–360°、角落慢轉鈕、5 動作試演、花色／槽位縮圖與 512×512 貼紙 PNG 匯出）。
// 誰呼叫：studioApp.js。
// 關鍵數值：VIEW_YAWS（四視圖預設正對角度）、自適應舞台縮放倍率（隨舞台高度自動放大聚焦毛絨與眼型細節）。

const { CLIP_MAP, getClipCadence } = __req("src/core/clips.js");
const { createCatState, projectPose, resizeStage, stepCat, triggerAction } = __req("src/core/rig.js");
const { applyBoxInteriorClip, drawBoxBack, drawBoxFront, drawButterfly, drawCatBubbleAndParticles, drawCosmicCat, isCatInsideBoxLayer } = __req("src/core/renderer.js");

const TAU = Math.PI * 2;

const VIEW_YAWS = {
  front: Math.PI * 0.5,
  right: 0,
  left: Math.PI,
  back: -Math.PI * 0.5,
};

const PREVIEW_DIRS = [
  { id: "front", label: "正", yaw: Math.PI * 0.5 },
  { id: "frontRight", label: "右前", yaw: Math.PI * 0.25 },
  { id: "right", label: "右", yaw: 0 },
  { id: "backRight", label: "右背", yaw: -Math.PI * 0.25 },
  { id: "back", label: "背", yaw: -Math.PI * 0.5 },
  { id: "backLeft", label: "左背", yaw: -Math.PI * 0.75 },
  { id: "left", label: "左", yaw: Math.PI },
  { id: "frontLeft", label: "左前", yaw: Math.PI * 0.75 },
];

function normalizeAngle(rad) {
  let a = rad % TAU;
  if (a > Math.PI) a -= TAU;
  if (a < -Math.PI) a += TAU;
  return a;
}

function lerpAngle(a, b, t) {
  const diff = ((b - a + Math.PI * 3) % TAU) - Math.PI;
  return a + diff * t;
}

function formatYawLabel(yawRad) {
  const deg = Math.round((((yawRad * 180) / Math.PI) % 360 + 360) % 360);
  let dir = "斜角";
  if (deg >= 68 && deg <= 112) dir = "正面";
  else if (deg >= 248 && deg <= 292) dir = "背面";
  else if (deg <= 22 || deg >= 338) dir = "右面";
  else if (deg >= 158 && deg <= 202) dir = "左面";
  else if (deg > 22 && deg < 68) dir = "右前";
  else if (deg > 112 && deg < 158) dir = "左前";
  else if (deg > 202 && deg < 248) dir = "左背";
  else dir = "右背";
  return `${deg}° ${dir}`;
}

function createPreviewStage360(canvas, {
  getAppearance,
  paintDoc,
  onYawChange = null,
} = {}) {
  const ctx = canvas.getContext("2d");
  const cat = createCatState(360, 340, {
    bodyType: getAppearance().bodyType || "munchkin",
    moodMode: "lively",
    withYarn: false,
    autoIdle: false,
  });

  let stageW = 360;
  let stageH = 340;
  let mode = "clip"; // "clip"（定點原地轉盤）或 "prop"（紙箱／蝴蝶互動演出）
  let activeAction = "idle";
  let targetYaw = Math.PI * 0.42;
  let currentYaw = Math.PI * 0.42;
  let autoRotate = false;
  let dragging = false;
  let dragStartX = 0;
  let dragStartYaw = 0;
  let rafId = 0;
  let lastNow = performance.now();
  let lastReportedDeg = -1;

  const syncSize = () => {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || 360));
    const h = Math.max(220, Math.round(rect.height || 340));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    stageW = w;
    stageH = h;
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    resizeStage(cat, w, h);
    if (mode === "clip") {
      cat.x = w * 0.5;
      cat.y = h * 0.78;
    }
  };

  const renderFrame = (now) => {
    rafId = window.requestAnimationFrame(renderFrame);
    if (!ctx) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    const appearance = getAppearance();
    cat.bodyType = appearance.bodyType;

    if (autoRotate && !dragging && mode === "clip") {
      targetYaw = normalizeAngle(targetYaw + dt * 0.85);
    }

    ctx.clearRect(0, 0, stageW, stageH);

    // 溫潤地面底座聚光（幫淺色與長毛貓建立穩固站地感）
    const baseY = stageH * 0.77;
    ctx.save();
    ctx.translate(stageW * 0.5, baseY + 6);
    ctx.scale(1, 0.28);
    const spotR = Math.min(136, stageW * 0.36);
    const spot = ctx.createRadialGradient(0, 0, 14, 0, 0, spotR);
    spot.addColorStop(0, "rgba(31, 29, 36, 0.085)");
    spot.addColorStop(0.68, "rgba(31, 29, 36, 0.03)");
    spot.addColorStop(1, "rgba(31, 29, 36, 0)");
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.arc(0, 0, spotR, 0, TAU);
    ctx.fill();
    ctx.restore();

    const baseScale = Math.min(2.26, Math.max(1.62, Math.min(stageW, stageH) / 158));

    if (mode === "prop") {
      stepCat(cat, dt);
      const clipMeta = CLIP_MAP[cat.clip] || CLIP_MAP.idle;
      const u = (cat.clipTime / clipMeta.duration) % 1;
      const proj = projectPose(
        cat.clip,
        u,
        cat.yaw,
        cat.x,
        cat.y,
        baseScale * 0.76,
        cat.sx,
        cat.sy,
        cat.extraAirY,
        appearance.bodyType,
      );
      const behindFront = isCatInsideBoxLayer(cat);
      if (cat.box) drawBoxBack(ctx, cat.box);
      if (cat.box && !behindFront) drawBoxFront(ctx, cat.box, appearance, false);
      ctx.save();
      if (cat.box && behindFront) applyBoxInteriorClip(ctx, cat.box);
      drawCosmicCat(ctx, proj, {
        appearance,
        paintDoc,
        hideShadow: Boolean(cat.inBox),
        time: cat.time,
      });
      ctx.restore();
      if (cat.box && behindFront) drawBoxFront(ctx, cat.box, appearance, Boolean(cat.inBox));
      drawButterfly(ctx, cat.butterfly, cat.time);
      drawCatBubbleAndParticles(ctx, cat, proj);
      currentYaw = cat.yaw;
    } else {
      currentYaw = dragging ? targetYaw : lerpAngle(currentYaw, targetYaw, Math.min(1, dt * 11));
      cat.time += dt;
      cat.clipTime += dt * getClipCadence(activeAction, appearance.bodyType);
      cat.x = stageW * 0.5;
      cat.y = baseY;
      cat.yaw = currentYaw;

      const clipMeta = CLIP_MAP[activeAction] || CLIP_MAP.idle;
      const u = (cat.clipTime / clipMeta.duration) % 1;
      const proj = projectPose(
        activeAction,
        u,
        currentYaw,
        cat.x,
        cat.y,
        baseScale,
        1,
        1,
        0,
        appearance.bodyType,
      );
      drawCosmicCat(ctx, proj, {
        appearance,
        paintDoc,
        time: cat.time,
      });
    }

    const deg = Math.round((((currentYaw * 180) / Math.PI) % 360 + 360) % 360);
    if (deg !== lastReportedDeg) {
      lastReportedDeg = deg;
      if (onYawChange) onYawChange(currentYaw, formatYawLabel(currentYaw));
    }
  };

  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    if (mode === "prop") {
      api.setAction("idle");
    }
    dragging = true;
    autoRotate = false;
    dragStartX = e.clientX;
    dragStartYaw = currentYaw;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add("is-dragging");
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartX;
    targetYaw = normalizeAngle(dragStartYaw - dx * 0.014);
  });

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    canvas.classList.remove("is-dragging");
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // 忽略
    }
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncSize) : null;
  if (resizeObserver) resizeObserver.observe(canvas);
  syncSize();
  rafId = window.requestAnimationFrame(renderFrame);

  const api = {
    setYaw(rad, immediate = false) {
      if (mode === "prop") api.setAction("idle");
      targetYaw = normalizeAngle(rad);
      if (immediate) currentYaw = targetYaw;
    },
    getYaw() {
      return currentYaw;
    },
    focusView(viewId) {
      if (viewId in VIEW_YAWS) {
        api.setYaw(VIEW_YAWS[viewId]);
      }
    },
    setAutoRotate(next) {
      autoRotate = Boolean(next);
      if (autoRotate && mode === "prop") api.setAction("idle");
      return autoRotate;
    },
    isAutoRotating() {
      return autoRotate;
    },
    setAction(actionId) {
      if (actionId === "box" || actionId === "butterfly") {
        mode = "prop";
        autoRotate = false;
        cat.box = null;
        cat.butterfly = null;
        cat.inBox = false;
        cat.x = stageW * (actionId === "box" ? 0.28 : 0.42);
        cat.y = stageH * 0.82;
        if (actionId === "box") {
          triggerAction(cat, "box", {
            x: stageW * 0.62,
            floorY: stageH * 0.86,
            boxScale: 0.86,
          });
        } else {
          triggerAction(cat, "butterfly", {
            x: stageW * 0.56,
            y: stageH * 0.34,
          });
        }
        return;
      }

      mode = "clip";
      cat.box = null;
      cat.butterfly = null;
      cat.inBox = false;
      activeAction = CLIP_MAP[actionId] ? actionId : "idle";
      cat.clipTime = 0;
    },
    destroy() {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
    },
  };

  return api;
}

// 渲染精巧高清縮圖（供 8 款花色卡與 6 個自訂槽位卡使用，統一對齊視平線）
function renderCatThumbnailDataUrl(appearance, paintDoc = null, { size = 128, yaw = Math.PI * 0.36 } = {}) {
  if (typeof document === "undefined") return "";
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  const scale = (size / 128) * 1.38;
  const proj = projectPose("idle", 0.18, yaw, size * 0.5, size * 0.85, scale, 1, 1, 0, appearance?.bodyType || "munchkin");
  drawCosmicCat(ctx, proj, {
    appearance,
    paintDoc,
    hideShadow: false,
    time: 0.8,
  });
  return c.toDataURL("image/png");
}

// 匯出高解析 512×512 透明底白邊貼紙 PNG
function renderStickerPngDataUrl(appearance, paintDoc, yaw = Math.PI * 0.36) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  const proj = projectPose("idle", 0.2, yaw, 256, 396, 3.3, 1, 1, 0, appearance.bodyType || "munchkin");
  drawCosmicCat(ctx, proj, {
    appearance,
    paintDoc,
    hideShadow: false,
    time: 0.4,
  });
  return c.toDataURL("image/png");
}

__exp["VIEW_YAWS"] = VIEW_YAWS;
__exp["PREVIEW_DIRS"] = PREVIEW_DIRS;
__exp["formatYawLabel"] = formatYawLabel;
__exp["createPreviewStage360"] = createPreviewStage360;
__exp["renderCatThumbnailDataUrl"] = renderCatThumbnailDataUrl;
__exp["renderStickerPngDataUrl"] = renderStickerPngDataUrl;

},
"src/studio/studioApp.js": function (__exp, __req) {
// 管什麼：貓咪塗裝工作室 v1.1 主控制器（頂部 3 模式漸進揭露：造型搭配／自由塗色／收藏與分享 ＋ 右側大 360° 活貓舞台，零資訊爆炸）。
// 誰呼叫：studioEntry.js（擴充獨立頁）與 webApp.js（免安裝網頁試玩頁）。
// 關鍵數值：預設開啟「造型搭配」清爽首頁；「自由塗色」採 64px 細長左工具條＋浮動色輪彈層＋動態 1 行筆刷列；「收藏與分享」具真實貓咪縮圖。

const { ACCESSORIES, COATS, COAT_LIST, EAR_STYLES, FACE_STYLES, FACE_STYLE_LIST, FACE_STYLE_META } = __req("src/core/coats.js");
const { MATERIAL_LIST } = __req("src/core/materials.js");
const { MAX_HISTORY, PaintDocument } = __req("src/core/paintSystem.js");
const { MAX_SLOTS, deleteSlot, exportRecipeBundle, importRecipeBundle, loadState, saveSlot, saveState } = __req("src/shared/storageAdapter.js");
const { createColorPicker } = __req("src/studio/colorPicker.js");
const { createEyeStyleIcon, createIcon } = __req("src/studio/icons.js");
const { createPaintCanvasView } = __req("src/studio/paintCanvasView.js");
const { createPreviewStage360, renderCatThumbnailDataUrl, renderStickerPngDataUrl } = __req("src/studio/previewStage360.js");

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

async function mountStudio(container, { mode = "extension", onApplied = null } = {}) {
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

__exp["mountStudio"] = mountStudio;

},
"src/web/webApp.js": function (__exp, __req) {
// 管什麼：免安裝網頁試玩版啟動腳本（載入即出現藍灰曼赤肯傑利追滑鼠、Hero 快切花色／體型／玩具、內嵌完整 2D 塗裝工作室即時連動）。
// 誰呼叫：dist/web/index.html（打包為零依賴 IIFE app.js）。
// 關鍵數值：同頁透過 storageAdapter 同步事件，工作室按「儲存並套用到本頁活貓」後 1 幀內變身。

const { COATS, COAT_LIST } = __req("src/core/coats.js");
const { createCompanionOverlay } = __req("src/core/companionRuntime.js");
const { PaintDocument } = __req("src/core/paintSystem.js");
const { loadState, saveState, subscribeState } = __req("src/shared/storageAdapter.js");
const { createIcon } = __req("src/studio/icons.js");
const { mountStudio } = __req("src/studio/studioApp.js");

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
__req("src/web/webApp.js");
})();
