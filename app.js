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
"src/core/pawPad.js": function (__exp, __req) {
// 管什麼：高肉感軟 Q 貓肉掌互動引擎（12–16 控制點可變形曲線物理、體積守恆側邊鼓脹、拖曳揉捏與欠阻尼果凍回彈、8 花色真實肉球色、肉球開花與長按亮爪、貼玻璃壓扁擊掌渲染、Shadow DOM 極簡毛玻璃舞台）。
// 誰呼叫：companionRuntime.js、tests/core.test.mjs 與 tools/capture_qa_v13.mjs。
// 關鍵數值：大掌墊 16 控制點、4 趾豆各 12 控制點；長按警告 1.13s–1.35s（220ms 微顫）、>1.35s 亮圓頭小指甲；肉球開花外張 ±18°。

const { resolveCoat } = __req("src/core/coats.js");
const { createPawAudioEngine } = __req("src/core/pawAudio.js");

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

const PAW_STAGE_W = 304;
const PAW_STAGE_H = 314;
const CLAW_WARN_SEC = 1.13;
const CLAW_OUT_SEC = 1.35;
const SPREADY_DEG = 18;

// --- 色彩工具與 8 花色真實肉球色盤（含三花／賓士粉黑花豆、黑貓／暹羅黑巧摩卡暖紫光澤、自訂塗裝繼承） ---

function hexToRgb(hex) {
  if (typeof hex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(hex)) return [120, 128, 142];
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

function mixHex(a, b, t) {
  const ra = hexToRgb(a);
  const rb = hexToRgb(b);
  return rgbToHex(lerp(ra[0], rb[0], t), lerp(ra[1], rb[1], t), lerp(ra[2], rb[2], t));
}

function luminanceOf(hex) {
  const [r, g, b] = hexToRgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

const PINK_BEAN = {
  top: "#FFC4D4",
  mid: "#F492AE",
  deep: "#CF6888",
  flush: "rgba(255, 96, 136, 0.34)",
  dimple: "rgba(154, 48, 82, 0.30)",
  spec: "rgba(255, 248, 250, 0.76)",
  rim: "#B55A77",
};

const MAUVE_BEAN = {
  top: "#DDB0BE",
  mid: "#BC8295",
  deep: "#8B586B",
  flush: "rgba(232, 114, 148, 0.30)",
  dimple: "rgba(88, 42, 60, 0.32)",
  spec: "rgba(255, 240, 246, 0.66)",
  rim: "#744758",
};

const ROSE_BEAN = {
  top: "#D89BA6",
  mid: "#B66F7D",
  deep: "#844856",
  flush: "rgba(235, 110, 134, 0.30)",
  dimple: "rgba(92, 38, 52, 0.32)",
  spec: "rgba(255, 242, 245, 0.66)",
  rim: "#6E3A47",
};

const MOCHA_PLUM_BEAN = {
  top: "#6B546A",
  mid: "#4B384C",
  deep: "#2D2030",
  flush: "rgba(186, 112, 168, 0.32)",
  dimple: "rgba(18, 10, 24, 0.42)",
  spec: "rgba(232, 206, 240, 0.48)",
  rim: "#201524",
};

const SEAL_MOCHA_BEAN = {
  top: "#70534B",
  mid: "#503932",
  deep: "#32221D",
  flush: "rgba(196, 122, 108, 0.30)",
  dimple: "rgba(22, 12, 10, 0.42)",
  spec: "rgba(244, 224, 214, 0.46)",
  rim: "#251714",
};

// 從自訂 2D 塗裝畫布前視圖中央採樣毛色，確保使用者手繪塗裝貓咪的肉掌也與身上毛色一致
function samplePaintedFurColor(paintDoc) {
  if (!paintDoc || !paintDoc.hasCustomEdits || typeof paintDoc.pickColor !== "function") return null;
  const samples = [
    paintDoc.pickColor("front", 128, 168),
    paintDoc.pickColor("front", 108, 178),
    paintDoc.pickColor("front", 148, 178),
    paintDoc.pickColor("front", 128, 108),
  ].filter((s) => s && s.inside && s.a > 200);
  if (!samples.length) return null;
  const avg = [0, 0, 0];
  for (const s of samples) {
    avg[0] += s.r;
    avg[1] += s.g;
    avg[2] += s.b;
  }
  return rgbToHex(avg[0] / samples.length, avg[1] / samples.length, avg[2] / samples.length);
}

function getPawPalette(appearance = {}, paintDoc = null) {
  const coat = resolveCoat(appearance);
  const id = coat.id;
  const paintedHex = appearance?.paintEnabled !== false ? samplePaintedFurColor(paintDoc) : null;

  // 預設毛皮底色（橘白／賓士採白手套；暹羅採重點深咖爪）
  let furBase = coat.fur;
  let furRim = coat.furRim;
  let furShade = mixHex(coat.fur, "#1F1D24", 0.18);
  let furStroke = coat.innerStroke || "#323D54";
  let furSpot = null;
  let furSpot2 = null;
  let toes = [PINK_BEAN, PINK_BEAN, PINK_BEAN, PINK_BEAN];
  let palm = PINK_BEAN;
  let palmBlotch = null;
  let webColor = "rgba(246, 152, 174, 0.42)";
  let kind = "pink";

  if (id === "cream_white") {
    furBase = "#FFFDF7";
    furRim = "#FFFFFF";
    furShade = "#ECE4D8";
    toes = [PINK_BEAN, PINK_BEAN, PINK_BEAN, PINK_BEAN];
    palm = PINK_BEAN;
    kind = "sakura_pink";
  } else if (id === "ginger_tabby") {
    // 橘白虎斑：奶油小白襪＋上方暖橘袖口＋櫻花粉肉球
    furBase = "#FFF7EB";
    furRim = "#FFFFFF";
    furShade = "#EADBC6";
    furSpot = "#EB8B38";
    toes = [PINK_BEAN, PINK_BEAN, PINK_BEAN, PINK_BEAN];
    palm = PINK_BEAN;
    kind = "sakura_pink";
  } else if (id === "jerry_blue") {
    furBase = "#738498";
    furRim = "#AEBDCF";
    furShade = "#546375";
    toes = [MAUVE_BEAN, MAUVE_BEAN, MAUVE_BEAN, MAUVE_BEAN];
    palm = MAUVE_BEAN;
    webColor = "rgba(202, 134, 154, 0.36)";
    kind = "smoky_mauve";
  } else if (id === "calico") {
    // 三花貓：奶油白掌毛＋橘黑花斑＋粉黑混色花豆！
    furBase = "#FAF6F0";
    furRim = "#FFFFFF";
    furShade = "#E4DCD0";
    furSpot = "#E68332";
    furSpot2 = "#2A2730";
    toes = [PINK_BEAN, MOCHA_PLUM_BEAN, PINK_BEAN, MOCHA_PLUM_BEAN];
    palm = PINK_BEAN;
    palmBlotch = { color: "#433444", deep: "#2B202E", ox: 14, oy: 6, rx: 22, ry: 17 };
    kind = "calico_mixed";
  } else if (id === "tuxedo") {
    // 賓士貓：雪白手套＋炭黑手腕＋粉黑混色花豆！
    furBase = "#F8F9FB";
    furRim = "#FFFFFF";
    furShade = "#DCE1EA";
    furSpot = "#1B1E28";
    toes = [MOCHA_PLUM_BEAN, PINK_BEAN, PINK_BEAN, MOCHA_PLUM_BEAN];
    palm = PINK_BEAN;
    palmBlotch = { color: "#3A2D3C", deep: "#231926", ox: -15, oy: 8, rx: 20, ry: 16 };
    kind = "tuxedo_mixed";
  } else if (id === "silver_tabby") {
    furBase = "#C1C8D1";
    furRim = "#EFF3F8";
    furShade = "#959FA9";
    furSpot = "#444C58";
    toes = [ROSE_BEAN, ROSE_BEAN, ROSE_BEAN, ROSE_BEAN];
    palm = ROSE_BEAN;
    webColor = "rgba(196, 128, 140, 0.36)";
    kind = "dusty_rose";
  } else if (id === "siamese") {
    // 暹羅重點色：焦糖深爪＋深烘焙摩卡肉球
    furBase = "#4A3329";
    furRim = "#735446";
    furShade = "#2E1E17";
    furSpot = "#EDE0CA";
    toes = [SEAL_MOCHA_BEAN, SEAL_MOCHA_BEAN, SEAL_MOCHA_BEAN, SEAL_MOCHA_BEAN];
    palm = SEAL_MOCHA_BEAN;
    webColor = "rgba(156, 108, 98, 0.34)";
    kind = "mocha_seal";
  } else if (id === "cosmic_black") {
    furBase = "#151A2B";
    furRim = "#384B82";
    furShade = "#0B0E18";
    toes = [MOCHA_PLUM_BEAN, MOCHA_PLUM_BEAN, MOCHA_PLUM_BEAN, MOCHA_PLUM_BEAN];
    palm = MOCHA_PLUM_BEAN;
    webColor = "rgba(136, 92, 134, 0.34)";
    kind = "mocha_plum";
  } else {
    // custom 花色依毛色明度自然派生真實肉球色
    const lum = luminanceOf(coat.fur);
    furBase = coat.fur;
    furRim = coat.furRim;
    furShade = mixHex(coat.fur, "#181B28", 0.22);
    const bean = lum > 0.62 ? PINK_BEAN : lum > 0.32 ? MAUVE_BEAN : MOCHA_PLUM_BEAN;
    toes = [bean, bean, bean, bean];
    palm = bean;
    kind = lum > 0.62 ? "custom_pink" : lum > 0.32 ? "custom_mauve" : "custom_mocha";
  }

  // 若使用者啟用自訂 2D 塗裝，繼承塗裝底毛色
  if (paintedHex) {
    furBase = paintedHex;
    furRim = mixHex(paintedHex, "#FFFFFF", 0.35);
    furShade = mixHex(paintedHex, "#1E2232", 0.22);
    furStroke = mixHex(paintedHex, "#1B2030", 0.64);
    furSpot = null;
    furSpot2 = null;
  }

  return {
    id,
    kind,
    furBase,
    furRim,
    furShade,
    furStroke,
    furSpot,
    furSpot2,
    toes,
    palm,
    palmBlotch,
    webColor,
    isDarkFur: luminanceOf(furBase) < 0.24,
  };
}

// --- 12–16 控制點軟 Q 肉球幾何生成（三葉愛心大掌墊 ＋ 4 顆飽滿橢圓趾豆） ---

function buildClosedContourPoints(sampleFn, count) {
  const pts = [];
  for (let i = 0; i < count; i += 1) {
    const theta = (TAU * i) / count;
    const { x, y } = sampleFn(theta);
    pts.push({
      theta,
      rx: x,
      ry: y,
      nx: 0,
      ny: 0,
      dx: 0,
      dy: 0,
      vx: 0,
      vy: 0,
    });
  }
  // 依相鄰弦切線計算精準單位外法線（順時針螢幕座標系下右手法線朝外）
  for (let i = 0; i < count; i += 1) {
    const prev = pts[(i - 1 + count) % count];
    const next = pts[(i + 1) % count];
    const tx = next.rx - prev.rx;
    const ty = next.ry - prev.ry;
    const len = Math.hypot(tx, ty) || 1;
    // 螢幕 Y 向下、theta 順時針增加：外法線為 (ty, -tx)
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

// 經典貓咪大掌墊輪廓：上中飽滿主圓峰＋下左右兩片豐潤肉瓣（16 個控制點）
function createPalmContour(rx = 48, ry = 37) {
  return buildClosedContourPoints((theta) => {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    // 上峰 (-π/2) 微收聚、下半左右兩葉 (+0.26π 與 +0.74π) 外擴、底心 (+π/2) 微凹成柔美三葉心形
    const upperPeak = Math.exp(-Math.pow((s + 1) * 1.35, 2)) * 0.14;
    const lowerLobes = Math.max(0, s) * Math.pow(Math.abs(c), 1.15) * 0.28;
    const bottomIndent = Math.exp(-Math.pow(c * 3.1, 2)) * Math.max(0, s) * 0.19;
    const shoulderTuck = Math.exp(-Math.pow((s + 0.35) * 2.2, 2)) * 0.06;
    const scaleX = 1 + lowerLobes - shoulderTuck;
    const scaleY = 1 + upperPeak - bottomIndent + lowerLobes * 0.25;
    return {
      x: c * rx * scaleX,
      y: s * ry * scaleY,
    };
  }, 16);
}

// 飽滿貓趾豆輪廓：微卵形上潤下圓（12 個控制點）
function createToeContour(rx = 18.5, ry = 23.5) {
  return buildClosedContourPoints((theta) => {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    // 下半略飽滿、頂端溫潤微收
    const plumpBot = 1 + 0.08 * s;
    return {
      x: c * rx * plumpBot,
      y: s * ry,
    };
  }, 12);
}

function createPadEntity({ id, kind, index, cx, cy, rx, ry, angle, spreadSign, spreadWeight, points }) {
  return {
    id,
    kind,
    index,
    baseCx: cx,
    baseCy: cy,
    cx,
    cy,
    rx,
    ry,
    baseAngle: angle,
    angle,
    spreadSign,
    spreadWeight,
    points,
    // 整體重心剪力位移與速度（拖曳揉捏＋果凍整體微晃）
    ox: 0,
    oy: 0,
    ovx: 0,
    ovy: 0,
    // 按壓／懸停／充血動態量
    hover: 0,
    pressure: 0,
    targetPressure: 0,
    pressLocalX: 0,
    pressLocalY: 0,
    coupledPushX: 0,
    coupledPushY: 0,
    coupledBulge: 0,
    bulgeScale: 1,
  };
}

// 建立 0 DOM 依賴的軟 Q 貓肉掌物理狀態（基準畫布 304×314）
function createPawPhysicsState() {
  const palm = createPadEntity({
    id: "palm",
    kind: "palm",
    index: -1,
    cx: 152,
    cy: 204,
    rx: 49,
    ry: 37,
    angle: 0,
    spreadSign: 0,
    spreadWeight: 0,
    points: createPalmContour(49, 37),
  });

  // 4 顆飽滿貓趾豆弧形排列（外左、內左、內右、外右）
  const toeSpecs = [
    { id: "toe0", index: 0, cx: 74, cy: 146, rx: 18.2, ry: 23.2, angle: -0.44, spreadSign: -1, spreadWeight: 1.0 },
    { id: "toe1", index: 1, cx: 121, cy: 108, rx: 19.2, ry: 24.8, angle: -0.14, spreadSign: -1, spreadWeight: 0.45 },
    { id: "toe2", index: 2, cx: 183, cy: 108, rx: 19.2, ry: 24.8, angle: 0.14, spreadSign: 1, spreadWeight: 0.45 },
    { id: "toe3", index: 3, cx: 230, cy: 146, rx: 18.2, ry: 23.2, angle: 0.44, spreadSign: 1, spreadWeight: 1.0 },
  ];

  const toes = toeSpecs.map((sp) =>
    createPadEntity({
      ...sp,
      kind: "toe",
      points: createToeContour(sp.rx, sp.ry),
    }),
  );

  return {
    w: PAW_STAGE_W,
    h: PAW_STAGE_H,
    time: 0,
    palm,
    toes,
    pads: [palm, ...toes],
    pointer: {
      x: 152,
      y: 165,
      inside: false,
      down: false,
      activePadId: null,
      hoverPadId: null,
      downX: 0,
      downY: 0,
      lastX: 0,
      lastY: 0,
      velX: 0,
      velY: 0,
    },
    // 肉球開花（Spready Toes）狀態
    strokeTracker: {
      toes: new Set(),
      windowTimer: 0,
    },
    bloomTimer: 0,
    bloomAmount: 0,
    bloomVel: 0,
    // 長按微顫警告＋圓頭小指甲
    holdPadId: null,
    holdDuration: 0,
    clawWarn: false,
    clawActive: false,
    clawExtend: 0,
    clawVel: 0,
    recoilY: 0,
    recoilVel: 0,
    tremorAmp: 0,
    // 柔波紋（接觸波紋與開花呼嚕波）
    ripples: [],
  };
}

function worldToPadLocal(pad, wx, wy) {
  const dx = wx - (pad.cx + pad.ox);
  const dy = wy - (pad.cy + pad.oy);
  const c = Math.cos(-pad.angle);
  const s = Math.sin(-pad.angle);
  return {
    x: dx * c - dy * s,
    y: dx * s + dy * c,
  };
}

function findHitPad(state, wx, wy, padMargin = 6) {
  // 優先檢查 4 趾豆再檢查大掌墊，避免交界誤判
  for (let i = state.pads.length - 1; i >= 0; i -= 1) {
    const pad = state.pads[i];
    const loc = worldToPadLocal(pad, wx, wy);
    const nx = loc.x / (pad.rx + padMargin);
    const ny = loc.y / (pad.ry + padMargin);
    if (nx * nx + ny * ny <= 1.06) return pad;
  }
  return null;
}

function registerToeStroke(state, toeId) {
  if (!toeId || !toeId.startsWith("toe")) return false;
  state.strokeTracker.windowTimer = 1.55;
  state.strokeTracker.toes.add(toeId);
  // 連續輕掃 3–4 顆不同趾豆立刻觸發肉球開花！
  if (state.strokeTracker.toes.size >= 3) {
    state.strokeTracker.toes.clear();
    state.bloomTimer = Math.max(state.bloomTimer, 1.85);
    state.ripples.push({
      x: state.palm.cx,
      y: state.palm.cy - 22,
      r: 22,
      maxR: 138,
      life: 0.9,
      maxLife: 0.9,
      kind: "bloom",
    });
    return true;
  }
  return false;
}

function triggerSpreadyToes(state, duration = 1.9) {
  state.bloomTimer = Math.max(state.bloomTimer, duration);
  state.ripples.push({
    x: state.palm.cx,
    y: state.palm.cy - 22,
    r: 24,
    maxR: 138,
    life: 0.9,
    maxLife: 0.9,
    kind: "bloom",
  });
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

  const hit = findHitPad(state, x, y, 7);
  p.activePadId = hit ? hit.id : null;
  p.hoverPadId = p.activePadId;
  state.holdPadId = p.activePadId;
  state.holdDuration = 0;
  state.clawWarn = false;
  state.clawActive = false;

  const events = [];
  if (hit) {
    const loc = worldToPadLocal(hit, x, y);
    hit.pressLocalX = clamp(loc.x, -hit.rx * 0.85, hit.rx * 0.85);
    hit.pressLocalY = clamp(loc.y, -hit.ry * 0.85, hit.ry * 0.85);
    hit.targetPressure = 1;

    // 瞬間按下軟 Q 衝量：接觸點局部內凹＋周圍外膨（體積守恆初始脈衝）
    for (const pt of hit.points) {
      const dist = Math.hypot(pt.rx - hit.pressLocalX, pt.ry - hit.pressLocalY);
      const nearContact = Math.exp(-Math.pow(dist / (Math.min(hit.rx, hit.ry) * 0.62), 2));
      const indent = nearContact * 28;
      const sideBulge = (1 - nearContact * 0.55) * 44;
      pt.vx += pt.nx * (sideBulge - indent);
      pt.vy += pt.ny * (sideBulge - indent);
    }

    // 接觸柔波紋
    state.ripples.push({
      x,
      y,
      r: 5,
      maxR: 36,
      life: 0.42,
      maxLife: 0.42,
      kind: "touch",
    });

    if (hit.kind === "toe" && registerToeStroke(state, hit.id)) {
      events.push("bloom");
    }
    events.push("squish");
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
  const hit = findHitPad(state, x, y, 7);
  const prevHover = p.hoverPadId;
  p.hoverPadId = hit ? hit.id : null;

  // 滑鼠輕掃過不同趾豆（即使未按下或輕按拖曳皆可累積掃描觸發開花！）
  if (hit && hit.kind === "toe" && hit.id !== prevHover) {
    if (registerToeStroke(state, hit.id)) {
      events.push("bloom");
    }
  }

  if (p.down) {
    // 若拖曳移動距離明顯，進入揉捏剪切而非原地死按
    const moveDist = Math.hypot(dx, dy);
    if (hit && hit.id !== p.activePadId && moveDist > 1.5) {
      // 滑入另一顆肉球：原肉球軟彈回震，新肉球順滑接手按壓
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

    const activePad = state.pads.find((pd) => pd.id === p.activePadId);
    if (activePad) {
      const loc = worldToPadLocal(activePad, x, y);
      activePad.pressLocalX = clamp(loc.x, -activePad.rx * 0.9, activePad.rx * 0.9);
      activePad.pressLocalY = clamp(loc.y, -activePad.ry * 0.9, activePad.ry * 0.9);
      activePad.targetPressure = 1;

      // 拖曳揉捏剪切力：肉球帶著微黏滯彈性跟著指腹方向偏移！
      const shearLim = activePad.kind === "palm" ? 13.5 : 10.5;
      activePad.ovx += clamp(dx * 16, -240, 240);
      activePad.ovy += clamp(dy * 16, -240, 240);
      activePad.ox = clamp(activePad.ox, -shearLim, shearLim);
      activePad.oy = clamp(activePad.oy, -shearLim, shearLim);

      // 揉捏時拖曳速度較快會把長按死壓計時減緩，讓溫柔畫圓揉捏享受呼嚕不誤觸亮爪
      if (moveDist > 2.2) {
        state.holdDuration = Math.max(0, state.holdDuration - safeDt * 1.45);
      }
    }
  }

  return events;
}

function applyReleaseJellyImpulse(pad) {
  // 鬆手瞬間卸載壓力並施放欠阻尼果凍 Q 彈反衝，產生 1.5–2 次明顯果凍回彈抖動！
  pad.pressure *= 0.28;
  for (const pt of pad.points) {
    pt.vx += -pt.nx * 78 + (Math.random() - 0.5) * 8;
    pt.vy += -pt.ny * 78 + (Math.random() - 0.5) * 8;
  }
  pad.ovx *= 1.24;
  pad.ovy *= 1.24;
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

// 步進全部 64 個軟組織控制點彈簧、體積守恆鼓脹、跨豆連動、開花與長按亮爪狀態
function stepPawPhysics(state, rawDt) {
  const dt = clamp(rawDt, 0.001, 0.033);
  state.time += dt;
  const events = [];

  // 1) 輕掃開花追蹤窗衰減
  if (state.strokeTracker.windowTimer > 0) {
    state.strokeTracker.windowTimer = Math.max(0, state.strokeTracker.windowTimer - dt);
    if (state.strokeTracker.windowTimer === 0) {
      state.strokeTracker.toes.clear();
    }
  }

  // 2) 肉球開花（Spready Toes）彈簧
  if (state.bloomTimer > 0) {
    state.bloomTimer = Math.max(0, state.bloomTimer - dt);
  }
  const targetBloom = state.bloomTimer > 0 ? 1 : 0;
  state.bloomVel += ((targetBloom - state.bloomAmount) * 145 - state.bloomVel * 13.5) * dt;
  state.bloomAmount = clamp(state.bloomAmount + state.bloomVel * dt, 0, 1.18);

  // 3) 長按同一顆肉球 > 1.13s 微顫警告 → > 1.35s 亮圓頭小指甲＋微縮抗議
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

  // 4) 更新 4 顆趾豆因開花外展（±18°）與整體微縮之基礎定位
  const spreadRad = (SPREADY_DEG * Math.PI) / 180;
  const pivotX = state.palm.baseCx;
  const pivotY = state.palm.baseCy + 4;
  for (const toe of state.toes) {
    const dAng = toe.spreadSign * spreadRad * toe.spreadWeight * state.bloomAmount;
    const radialStretch = 1 + 0.105 * state.bloomAmount * (0.65 + 0.35 * toe.spreadWeight);
    const vx = (toe.baseCx - pivotX) * radialStretch;
    const vy = (toe.baseCy - pivotY) * radialStretch;
    const ca = Math.cos(dAng);
    const sa = Math.sin(dAng);
    toe.cx = pivotX + (vx * ca - vy * sa);
    toe.cy = pivotY + (vx * sa + vy * ca);
    toe.angle = toe.baseAngle + dAng * 1.08;
  }

  // 5) 跨肉球連動擠壓：壓大掌墊時周圍 4 趾向外微推微脹；壓趾豆時微推鄰近肉球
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
        // 按大掌墊 → 4 顆趾豆同步向外推開 4.2px 並微微膨脹！
        const push = 4.4 * activePad.pressure;
        other.coupledPushX += (dx / dist) * push;
        other.coupledPushY += (dy / dist) * push;
        other.coupledBulge += 0.065 * activePad.pressure;
      } else if (dist < 105) {
        const falloff = clamp(1 - dist / 105, 0, 1);
        const push = 3.2 * falloff * activePad.pressure;
        other.coupledPushX += (dx / dist) * push;
        other.coupledPushY += (dy / dist) * push;
        other.coupledBulge += 0.04 * falloff * activePad.pressure;
      }
    }
  }

  // 6) 更新每顆肉球的懸停隆起、壓力漸變、重心揉捏彈簧與 12–16 控制點軟組織物理
  for (const pad of state.pads) {
    const isHover = state.pointer.inside && state.pointer.hoverPadId === pad.id;
    const isPressed = state.pointer.down && state.pointer.activePadId === pad.id;
    pad.targetPressure = isPressed ? 1 : 0;

    pad.hover = lerp(pad.hover, isHover ? 1 : 0, clamp(dt * 12, 0, 1));
    // 鬆手時接觸力瞬間釋放（dt * 36），讓軟組織慣性自由彈出真實果凍回震！
    pad.pressure = lerp(pad.pressure, pad.targetPressure, clamp(dt * (isPressed ? 20 : 36), 0, 1));

    // 重心揉捏位移欠阻尼彈簧（鬆手後 Q 彈回原位）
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
    // 體積守恆基礎膨脹量：主壓高達 +16.5%，連動膨脹約 +6.5%
    const volumeExpansion = pad.pressure * (pad.kind === "palm" ? 7.6 : 4.2) + pad.coupledBulge * minR * 0.55;

    // 欠阻尼果凍係數（ζ ≈ 0.28，鬆手有 1.5–2 次明顯 Q 彈麻糬回震！）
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
        // 離按壓點越近的邊緣產生「局部壓陷凹窩」，而其餘側邊產生「體積守恆向外鼓脹」！
        const distToPress = Math.hypot(pt.rx - pad.pressLocalX, pt.ry - pad.pressLocalY);
        const rimFocus = Math.exp(-Math.pow(distToPress / (minR * 0.68), 2));
        const pressRadiusNorm = clamp(Math.hypot(pad.pressLocalX / pad.rx, pad.pressLocalY / pad.ry), 0, 1);
        // 按壓在邊緣附近時局部凹陷最強；按壓在正中央時四周均勻飽滿鼓脹
        const localIndent = rimFocus * (0.28 + 0.72 * pressRadiusNorm) * (pad.kind === "palm" ? 8.2 : 4.6) * pad.pressure;
        const sideCompensate = (1 + 0.35 * (1 - rimFocus)) * volumeExpansion;
        const netNormal = sideCompensate - localIndent;
        targetDx += pt.nx * netNormal;
        targetDy += pt.ny * netNormal;
      } else if (pad.coupledBulge > 0.005) {
        targetDx += pt.nx * volumeExpansion;
        targetDy += pt.ny * volumeExpansion;
      }

      // 相鄰控制點表皮張力耦合，確保輪廓始終如Q彈麻糬般滑順不出現尖角
      const nbDx = (prev.dx + next.dx) * 0.5 - pt.dx;
      const nbDy = (prev.dy + next.dy) * 0.5 - pt.dy;

      const fx = (targetDx - pt.dx) * springK + nbDx * neighborK - pt.vx * dampingC;
      const fy = (targetDy - pt.dy) * springK + nbDy * neighborK - pt.vy * dampingC;
      pt.vx += fx * dt;
      pt.vy += fy * dt;
    }

    for (let i = 0; i < n; i += 1) {
      const pt = pts[i];
      pt.dx = clamp(pt.dx + pt.vx * dt, -18, 18);
      pt.dy = clamp(pt.dy + pt.vy * dt, -18, 18);
    }
  }

  // 7) 柔波紋更新
  for (let i = state.ripples.length - 1; i >= 0; i -= 1) {
    const rp = state.ripples[i];
    rp.life -= dt;
    const prog = 1 - Math.max(0, rp.life / rp.maxLife);
    rp.r = lerp(rp.kind === "bloom" ? 22 : 5, rp.maxR, 1 - Math.pow(1 - prog, 2.2));
    if (rp.life <= 0) state.ripples.splice(i, 1);
  }

  // 計算同步給旁邊 18 骨活貓的即時狀態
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

// 供單元測試量測單顆肉球之實時包圍寬高、面積與局部形變量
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

// --- Canvas 2D 高肉感繪製器 ---

function traceClosedSmoothPoints(ctx, pts) {
  const n = pts.length;
  if (n < 3) return;
  const firstMidX = (pts[n - 1].x + pts[0].x) * 0.5;
  const firstMidY = (pts[n - 1].y + pts[0].y) * 0.5;
  ctx.beginPath();
  ctx.moveTo(firstMidX, firstMidY);
  for (let i = 0; i < n; i += 1) {
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + next.x) * 0.5, (cur.y + next.y) * 0.5);
  }
  ctx.closePath();
}

// 繪製可愛圓潤半透明貓小爪（長按 >1.35s 從趾尖毛縫滑出，清晰探出毛緣上方、圓頭無銳刺！）
function drawCuteClaw(ctx, toe, extend, inkColor) {
  if (extend <= 0.02) return;
  const len = 22 * extend;
  const baseW = 7.4 * (0.72 + 0.28 * extend);
  // 精準對準各趾毛峰頂緣（毛緣約在 toe 中心上方 34px），讓小指甲半截自然探出毛縫！
  const sheathOffset = toe.ry + 11.5;

  ctx.save();
  ctx.translate(toe.cx + toe.ox * 0.55, toe.cy + toe.oy * 0.55);
  ctx.rotate(toe.angle);
  ctx.translate(0, -sheathOffset);

  // 可愛小毛縫口袋陰影（表現指甲從肉趾毛鞘滑出的立體感）
  ctx.fillStyle = "rgba(42, 34, 48, 0.30)";
  ctx.beginPath();
  ctx.ellipse(0, 2.2, baseW * 0.92, 2.8, 0, 0, TAU);
  ctx.fill();

  // 圓潤珠光象牙白半透明小彎爪（柔和圓頭、帶暖粉根部透光，可愛抗議毫不尖銳）
  const g = ctx.createLinearGradient(-baseW * 0.4, -len, baseW * 0.4, 3);
  g.addColorStop(0, "rgba(255, 255, 252, 0.98)");
  g.addColorStop(0.58, "rgba(249, 240, 232, 0.95)");
  g.addColorStop(1, "rgba(232, 206, 204, 0.92)");
  ctx.fillStyle = g;
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 1.45;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-baseW * 0.52, 2.0);
  ctx.bezierCurveTo(-baseW * 0.56, -len * 0.48, -baseW * 0.36, -len * 0.88, -1.3, -len);
  ctx.quadraticCurveTo(0.4, -len - 2.6, 2.1, -len + 0.4);
  ctx.bezierCurveTo(baseW * 0.46, -len * 0.72, baseW * 0.56, -len * 0.36, baseW * 0.52, 2.0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 珠光絲滑高光弧
  ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
  ctx.lineWidth = 1.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-1.3, -len * 0.22);
  ctx.quadraticCurveTo(-1.6, -len * 0.62, -0.3, -len * 0.84);
  ctx.stroke();
  ctx.restore();
}

function drawSquishyPad(ctx, pad, beanStyle, blotch, pointerLocal, inkStroke) {
  ctx.save();
  ctx.translate(pad.cx + pad.ox, pad.cy + pad.oy);
  ctx.rotate(pad.angle);

  const deformed = pad.points.map((pt) => ({
    x: pt.rx + pt.dx,
    y: pt.ry + pt.dy,
  }));

  // 1) 柔軟毛窩包覆陰影（讓肉球厚實地深嵌在鬆軟貓毛裡，呈現豐潤麻糬立體度）
  ctx.save();
  ctx.translate(0, 4.0 - pad.pressure * 1.6);
  traceClosedSmoothPoints(ctx, deformed);
  ctx.fillStyle = "rgba(38, 24, 42, 0.18)";
  ctx.fill();
  ctx.restore();

  // 2) 主脂肪墊立體多層漸層（上左奶油柔亮、中段飽滿彈潤、下緣厚實暖深）
  traceClosedSmoothPoints(ctx, deformed);
  const gX = -pad.rx * 0.24 + pad.hover * clamp(pointerLocal.x * 0.12, -5, 5);
  const gY = -pad.ry * 0.36 + pad.pressure * 4.5;
  const rad = Math.max(pad.rx, pad.ry) * 1.32;
  const baseGrad = ctx.createRadialGradient(gX, gY, rad * 0.06, 0, pad.ry * 0.18, rad);
  baseGrad.addColorStop(0, beanStyle.top);
  baseGrad.addColorStop(0.52, beanStyle.mid);
  baseGrad.addColorStop(0.88, beanStyle.deep);
  baseGrad.addColorStop(1, beanStyle.rim);
  ctx.fillStyle = baseGrad;
  ctx.fill();

  // 3) 裁切於變形肉球內部之細節層（三花／賓士花斑、次表面暖紅充血、深陷有機指腹凹窩、動態滑動絲絨高光）
  ctx.save();
  traceClosedSmoothPoints(ctx, deformed);
  ctx.clip();

  // 三花／賓士大掌墊不對稱雙色花斑
  if (blotch) {
    const bg = ctx.createRadialGradient(blotch.ox - 4, blotch.oy - 4, 2, blotch.ox, blotch.oy, blotch.rx * 1.25);
    bg.addColorStop(0, blotch.color);
    bg.addColorStop(1, blotch.deep);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(blotch.ox, blotch.oy, blotch.rx, blotch.ry, 0.25, 0, TAU);
    ctx.fill();
  }

  // 次表面暖紅充血光澤（按壓時整顆肉球邊緣脂肪透出溫潤暖粉紅光！）
  if (pad.pressure > 0.03) {
    const flushGrad = ctx.createRadialGradient(
      pad.pressLocalX,
      pad.pressLocalY,
      rad * 0.14,
      pad.pressLocalX,
      pad.pressLocalY,
      rad * 1.05,
    );
    flushGrad.addColorStop(0, "rgba(255, 118, 152, 0)");
    flushGrad.addColorStop(0.48, beanStyle.flush);
    flushGrad.addColorStop(0.82, beanStyle.flush);
    flushGrad.addColorStop(1, "rgba(255, 96, 136, 0)");
    ctx.globalAlpha = clamp(pad.pressure * 1.15, 0, 1);
    ctx.fillStyle = flushGrad;
    ctx.fillRect(-pad.rx * 1.8, -pad.ry * 1.8, pad.rx * 3.6, pad.ry * 3.6);
    ctx.globalAlpha = 1;
  }

  // 指腹按壓有機凹窩（Shape-from-Shading：柔和橢圓深陷暗暈＋下緣飽滿受光膨脹唇，完全無生硬標靶圈！）
  if (pad.pressure > 0.04) {
    const dimpleRx = (pad.kind === "palm" ? 26 : 14.5) * (0.82 + 0.18 * pad.pressure);
    const dimpleRy = dimpleRx * 0.82;
    const dx = pad.pressLocalX;
    const dy = pad.pressLocalY;

    ctx.save();
    ctx.translate(dx, dy);
    ctx.scale(1, dimpleRy / dimpleRx);
    // 深陷中心柔和暗影（上緣偏深模擬光線由上左照入凹坑）
    const dGrad = ctx.createRadialGradient(-dimpleRx * 0.18, -dimpleRx * 0.22, dimpleRx * 0.06, 0, 0, dimpleRx);
    dGrad.addColorStop(0, beanStyle.dimple);
    dGrad.addColorStop(0.55, "rgba(136, 44, 74, 0.16)");
    dGrad.addColorStop(1, "rgba(136, 44, 74, 0)");
    ctx.globalAlpha = clamp(pad.pressure * 1.15, 0, 1);
    ctx.fillStyle = dGrad;
    ctx.beginPath();
    ctx.arc(0, 0, dimpleRx, 0, TAU);
    ctx.fill();

    // 凹窩下方柔光膨脹受光唇（讓指腹凹痕立刻有 3D 深陷矽膠墊觸感）
    const rimGrad = ctx.createRadialGradient(dimpleRx * 0.22, dimpleRx * 0.34, 1, dimpleRx * 0.22, dimpleRx * 0.34, dimpleRx * 0.72);
    rimGrad.addColorStop(0, beanStyle.spec);
    rimGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.globalAlpha = pad.pressure * 0.42;
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(dimpleRx * 0.22, dimpleRx * 0.34, dimpleRx * 0.72, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // 絲絨緞面柔光高光（隨游標預接觸偏向、按壓時拉長變寬位移！）
  const hlShiftX = -pad.rx * 0.26 + pad.hover * clamp(pointerLocal.x * 0.14, -4, 4) - pad.pressure * clamp(pad.pressLocalX * 0.16, -6, 6);
  const hlShiftY = -pad.ry * 0.35 + pad.hover * clamp(pointerLocal.y * 0.08, -2.5, 2.5) + pad.pressure * 2.5;
  const hlRx = (pad.kind === "palm" ? 18.5 : 7.4) * (1 + pad.pressure * 0.28);
  const hlRy = (pad.kind === "palm" ? 8.2 : 4.0) * (1 - pad.pressure * 0.16);

  ctx.save();
  ctx.translate(hlShiftX, hlShiftY);
  ctx.rotate(-0.32);
  const hlGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, hlRx);
  hlGrad.addColorStop(0, beanStyle.spec);
  hlGrad.addColorStop(0.6, "rgba(255, 248, 250, 0.22)");
  hlGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = hlGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, hlRx, hlRy, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // 掌墊下緣柔和環境反光弧（呈現豐盈圓嘟嘟彈性厚度）
  ctx.strokeStyle = "rgba(255, 246, 248, 0.32)";
  ctx.lineWidth = pad.kind === "palm" ? 3.8 : 2.3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, pad.ry * 0.06, Math.min(pad.rx, pad.ry) * 0.85, 0.22 * Math.PI, 0.78 * Math.PI);
  ctx.stroke();

  ctx.restore(); // 結束 clip

  // 4) 柔和暖邊輪廓（與貓咪本體手繪貼紙畫風統一）
  traceClosedSmoothPoints(ctx, deformed);
  ctx.strokeStyle = beanStyle.rim;
  ctx.globalAlpha = 0.56;
  ctx.lineWidth = 1.45;
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.restore();
}

// 繪製外圈毛茸茸山竹貓掌手背＋花色斑塊＋長毛細柔絲狀趾間毛
function drawPlushPawFurBase(ctx, state, pal, materialId) {
  const bloom = state.bloomAmount;
  const cx = 152;
  const cy = 192;

  ctx.save();

  // 柔和舞台落地微陰影
  ctx.save();
  ctx.translate(cx, 254);
  ctx.fillStyle = "rgba(31, 29, 36, 0.08)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 108 + bloom * 8, 52, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // 建立飽滿圓潤「山竹手」毛茸茸貓掌外型（隨 4 趾開花同步外張，兩側圓潤毛感一體成形絕不切斑塊！）
  const traceFurSilhouette = () => {
    const t0 = state.toes[0];
    const t1 = state.toes[1];
    const t2 = state.toes[2];
    const t3 = state.toes[3];
    const fluff = materialId === "long_fur" ? 5.5 : materialId === "fluffy" ? 3.2 : 0;

    ctx.beginPath();
    ctx.moveTo(cx - 76 - fluff * 0.4, state.h + 18);
    ctx.bezierCurveTo(cx - 102 - fluff, 258, t0.cx - 38 - fluff, t0.cy + 44, t0.cx - 28 - fluff * 0.4, t0.cy + 2);
    // 左外趾 t0 圓潤毛頂
    ctx.bezierCurveTo(t0.cx - 29, t0.cy - 34, t0.cx + 12, t0.cy - 44, (t0.cx + t1.cx) * 0.5 - 3, (t0.cy + t1.cy) * 0.5 - 24);
    // 內左趾 t1 圓潤毛頂
    ctx.bezierCurveTo(t1.cx - 20, t1.cy - 44, t1.cx + 22, t1.cy - 46, (t1.cx + t2.cx) * 0.5, t1.cy - 28 + bloom * 8);
    // 內右趾 t2 圓潤毛頂
    ctx.bezierCurveTo(t2.cx - 22, t2.cy - 46, t2.cx + 20, t2.cy - 44, (t2.cx + t3.cx) * 0.5 + 3, (t2.cy + t3.cy) * 0.5 - 24);
    // 右外趾 t3 圓潤毛頂
    ctx.bezierCurveTo(t3.cx - 12, t3.cy - 44, t3.cx + 29, t3.cy - 34, t3.cx + 28 + fluff * 0.4, t3.cy + 2);
    // 右側蓬鬆飽滿掌緣收進手腕
    ctx.bezierCurveTo(t3.cx + 38 + fluff, t3.cy + 44, cx + 102 + fluff, 258, cx + 76 + fluff * 0.4, state.h + 18);
    ctx.closePath();
  };

  // 1) 純白貼紙微光外緣（呼應貓本體的純白刀模貼紙質感）
  traceFurSilhouette();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.94)";
  ctx.lineWidth = 10;
  ctx.lineJoin = "round";
  ctx.stroke();

  // 2) 毛皮底色與柔和 3D 球面蓬鬆體積光
  traceFurSilhouette();
  const furGrad = ctx.createRadialGradient(cx - 24, cy - 42, 18, cx, cy + 22, 154);
  furGrad.addColorStop(0, pal.furRim);
  furGrad.addColorStop(0.56, pal.furBase);
  furGrad.addColorStop(1, pal.furShade);
  ctx.fillStyle = furGrad;
  ctx.fill();

  // 3) 花色專屬毛斑（全部嚴格 clip 於毛掌剪影內，絕不被外部毛簇切出白三角！）
  ctx.save();
  traceFurSilhouette();
  ctx.clip();

  if (pal.id === "ginger_tabby" && pal.furSpot) {
    const g = ctx.createLinearGradient(0, 236, 0, state.h);
    g.addColorStop(0, "rgba(235, 139, 56, 0)");
    g.addColorStop(0.45, pal.furSpot);
    g.addColorStop(1, "#D87624");
    ctx.fillStyle = g;
    ctx.fillRect(0, 236, state.w, 90);
  } else if (pal.id === "tuxedo" && pal.furSpot) {
    const g = ctx.createLinearGradient(0, 248, 0, state.h);
    g.addColorStop(0, "rgba(27, 30, 40, 0)");
    g.addColorStop(0.35, pal.furSpot);
    g.addColorStop(1, "#12151E");
    ctx.fillStyle = g;
    ctx.fillRect(0, 248, state.w, 80);
  } else if (pal.id === "calico") {
    ctx.fillStyle = pal.furSpot;
    ctx.beginPath();
    ctx.ellipse(68, 236, 46, 36, -0.28, 0, TAU);
    ctx.fill();
    ctx.fillStyle = pal.furSpot2;
    ctx.beginPath();
    ctx.ellipse(236, 152, 36, 40, 0.25, 0, TAU);
    ctx.fill();
  } else if (pal.id === "silver_tabby" && pal.furSpot) {
    ctx.strokeStyle = "rgba(52, 59, 70, 0.36)";
    ctx.lineWidth = 6.5;
    ctx.lineCap = "round";
    for (const [x1, y1, x2, y2] of [
      [48, 224, 92, 240],
      [256, 224, 212, 240],
      [60, 268, 108, 280],
      [244, 268, 196, 280],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  } else if (pal.id === "siamese" && pal.furSpot) {
    const g = ctx.createLinearGradient(0, 234, 0, state.h);
    g.addColorStop(0, "rgba(237, 224, 202, 0)");
    g.addColorStop(0.55, "rgba(237, 224, 202, 0.72)");
    g.addColorStop(1, pal.furSpot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 234, state.w, 90);
  }

  // 趾縫微紅柔嫩肉色（肉球開花時從 4 趾之間溫暖透出！）
  if (bloom > 0.04) {
    ctx.globalAlpha = clamp(bloom * 1.15, 0, 1);
    const gaps = [
      [state.toes[0], state.toes[1]],
      [state.toes[1], state.toes[2]],
      [state.toes[2], state.toes[3]],
    ];
    for (const [a, b] of gaps) {
      const mx = (a.cx + b.cx) * 0.5;
      const my = (a.cy + b.cy) * 0.5 + 10;
      const wg = ctx.createRadialGradient(mx, my, 2, mx, my, 24);
      wg.addColorStop(0, pal.webColor);
      wg.addColorStop(1, "rgba(246, 152, 174, 0)");
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(mx, my, 24, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // 掌心極柔繪本風絨毛光澤弧（取代生硬短豎線，乾淨溫潤！）
  ctx.strokeStyle = pal.isDarkFur ? "rgba(210, 222, 250, 0.14)" : "rgba(255, 255, 255, 0.44)";
  ctx.lineWidth = 2.0;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(96, 266);
  ctx.quadraticCurveTo(152, 278, 208, 266);
  ctx.stroke();

  // 手腕底部柔和暖白霧化收邊，自然融入毛玻璃舞台底緣
  const wristFade = ctx.createLinearGradient(0, state.h - 40, 0, state.h + 4);
  wristFade.addColorStop(0, "rgba(252, 249, 244, 0)");
  wristFade.addColorStop(1, pal.isDarkFur ? "rgba(24, 28, 44, 0.28)" : "rgba(252, 249, 244, 0.42)");
  ctx.fillStyle = wristFade;
  ctx.fillRect(0, state.h - 40, state.w, 46);

  ctx.restore(); // 結束 fur clip

  // 4) 統一暖炭深框（乾淨細緻，與貓咪本體一致）
  traceFurSilhouette();
  ctx.strokeStyle = pal.furStroke;
  ctx.lineWidth = 1.9;
  ctx.lineJoin = "round";
  ctx.stroke();

  // 5) 毛茸茸／蓬鬆長毛專屬：極柔細絲狀趾間毛（無生硬黑框叉子感，如絲緞細毛自然滑出趾縫！）
  if (materialId === "fluffy" || materialId === "long_fur") {
    const isLong = materialId === "long_fur";
    const hairLight = pal.isDarkFur ? "rgba(182, 198, 236, 0.42)" : "rgba(255, 253, 248, 0.92)";
    const hairSoft = pal.isDarkFur ? "rgba(92, 112, 156, 0.34)" : "rgba(164, 152, 144, 0.28)";
    const gaps = [
      { a: state.toes[0], b: state.toes[1], ang: -Math.PI * 0.62 },
      { a: state.toes[1], b: state.toes[2], ang: -Math.PI * 0.5 },
      { a: state.toes[2], b: state.toes[3], ang: -Math.PI * 0.38 },
    ];
    ctx.save();
    ctx.lineCap = "round";
    for (const gp of gaps) {
      const gx = (gp.a.cx + gp.b.cx) * 0.5;
      const gy = (gp.a.cy + gp.b.cy) * 0.5 + 16;
      const len = isLong ? 22 : 13;
      const strands = isLong ? [-0.26, -0.09, 0.09, 0.26] : [-0.18, 0.02, 0.2];
      for (const off of strands) {
        const a = gp.ang + off;
        const ex = gx + Math.cos(a) * len;
        const ey = gy + Math.sin(a) * len;
        const ctrlX = gx + Math.cos(a - off * 0.4) * (len * 0.56);
        const ctrlY = gy + Math.sin(a - off * 0.4) * (len * 0.56);

        // 極淡底影毛絲＋明亮絲緞毛絲，零硬邊感
        ctx.strokeStyle = hairSoft;
        ctx.lineWidth = isLong ? 2.6 : 2.1;
        ctx.beginPath();
        ctx.moveTo(gx, gy + 1);
        ctx.quadraticCurveTo(ctrlX, ctrlY + 1, ex, ey + 0.8);
        ctx.stroke();

        ctx.strokeStyle = hairLight;
        ctx.lineWidth = isLong ? 1.65 : 1.35;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.quadraticCurveTo(ctrlX, ctrlY, ex, ey);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  ctx.restore();
}

// 完整繪製一幀高肉感軟 Q 貓肉掌畫布（無任何文字雜訊）
function renderPawPadCanvas(ctx, state, width, height, appearance = {}, paintDoc = null) {
  const pal = getPawPalette(appearance, paintDoc);
  const materialId = appearance?.material || "short_fur";
  const sx = width / state.w;
  const sy = height / state.h;

  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.scale(sx, sy);

  // 長按警告微顫＋亮爪微縮抗議偏移
  const jitterX = state.tremorAmp > 0.05 ? Math.sin(state.time * 62) * state.tremorAmp : 0;
  const jitterY = state.tremorAmp > 0.05 ? Math.cos(state.time * 54) * state.tremorAmp * 0.65 : 0;
  const breathY = Math.sin(state.time * 2.1) * 1.1;
  const recoilScale = 1 - state.recoilY * 0.0045;

  ctx.translate(state.w * 0.5 + jitterX, state.h * 0.58 + state.recoilY + breathY + jitterY);
  ctx.scale(recoilScale, recoilScale);
  ctx.translate(-state.w * 0.5, -state.h * 0.58);

  // 1) 開花呼嚕底層暖光環
  if (state.bloomAmount > 0.04) {
    const glow = ctx.createRadialGradient(152, 178, 18, 152, 178, 146);
    glow.addColorStop(0, `rgba(255, 178, 200, ${(0.24 * state.bloomAmount).toFixed(3)})`);
    glow.addColorStop(0.65, `rgba(255, 224, 176, ${(0.12 * state.bloomAmount).toFixed(3)})`);
    glow.addColorStop(1, "rgba(255, 210, 220, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(152, 178, 146, 0, TAU);
    ctx.fill();
  }

  // 2) 鬆軟貓掌毛皮本體＋趾間毛
  drawPlushPawFurBase(ctx, state, pal, materialId);

  // 3) 可愛圓頭小指甲（畫於毛頂緣毛縫口袋探出，半截圓潤珠光小指甲清晰討喜！）
  if (state.clawExtend > 0.02) {
    for (const toe of state.toes) {
      drawCuteClaw(ctx, toe, state.clawExtend, pal.furStroke);
    }
  }

  // 4) 繪製 1 顆大掌墊＋4 顆飽滿可變形軟 Q 肉球
  const pWorld = state.pointer;
  drawSquishyPad(
    ctx,
    state.palm,
    pal.palm,
    pal.palmBlotch,
    worldToPadLocal(state.palm, pWorld.x, pWorld.y),
    pal.furStroke,
  );
  for (let i = 0; i < state.toes.length; i += 1) {
    const toe = state.toes[i];
    drawSquishyPad(
      ctx,
      toe,
      pal.toes[i] || pal.palm,
      null,
      worldToPadLocal(toe, pWorld.x, pWorld.y),
      pal.furStroke,
    );
  }

  // 5) 極淡柔光擴散波紋（開花呼嚕柔波與極淡接觸氣暈，絕無生硬標靶圈）
  for (const rp of state.ripples) {
    const a = clamp(rp.life / rp.maxLife, 0, 1);
    ctx.save();
    if (rp.kind === "bloom") {
      ctx.strokeStyle = `rgba(244, 134, 166, ${(a * 0.34).toFixed(3)})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, TAU);
      ctx.stroke();
    } else {
      const rg = ctx.createRadialGradient(rp.x, rp.y, rp.r * 0.5, rp.x, rp.y, rp.r);
      rg.addColorStop(0, "rgba(255, 255, 255, 0)");
      rg.addColorStop(0.75, `rgba(255, 246, 248, ${(a * 0.24).toFixed(3)})`);
      rg.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // 6) 極淡指尖溫潤光暈（hover 時溫柔迎合，按壓時融入凹窩不搶眼）
  if (pWorld.inside && pWorld.hoverPadId && !pWorld.down) {
    ctx.save();
    const fg = ctx.createRadialGradient(pWorld.x, pWorld.y, 1, pWorld.x, pWorld.y, 18);
    fg.addColorStop(0, "rgba(255, 244, 248, 0.22)");
    fg.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(pWorld.x, pWorld.y, 18, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// --- 貼玻璃壓扁擊掌（High-Five on Glass）＋ 淡霧掌印渲染器 ---

const GLASS_PAW_TOES = [
  { x: -46, y: -26, rx: 14.8, ry: 18.6, rot: -0.44 },
  { x: -17, y: -50, rx: 15.6, ry: 19.6, rot: -0.14 },
  { x: 17, y: -50, rx: 15.6, ry: 19.6, rot: 0.14 },
  { x: 46, y: -26, rx: 14.8, ry: 18.6, rot: 0.44 },
];

function traceGlassPalm(ctx, scaleX = 1, scaleY = 1) {
  ctx.beginPath();
  ctx.moveTo(0, -19 * scaleY);
  ctx.bezierCurveTo(22 * scaleX, -20 * scaleY, 44 * scaleX, 2 * scaleY, 37 * scaleX, 24 * scaleY);
  ctx.bezierCurveTo(32 * scaleX, 38 * scaleY, 12 * scaleX, 34 * scaleY, 0, 26 * scaleY);
  ctx.bezierCurveTo(-12 * scaleX, 34 * scaleY, -32 * scaleX, 38 * scaleY, -37 * scaleX, 24 * scaleY);
  ctx.bezierCurveTo(-44 * scaleX, 2 * scaleY, -22 * scaleX, -20 * scaleY, 0, -19 * scaleY);
  ctx.closePath();
}

// 狀態生命週期：0..0.16s 飛撲貼上 → 0.16..0.71s（0.55s）壓扁貼玻 → 0.71..1.91s（1.20s）收回＋淡霧掌印自然消散
function drawGlassHighFive(ctx, hf, appearance = {}, paintDoc = null) {
  if (!hf || hf.t > hf.totalDur) return;
  const pal = getPawPalette(appearance, paintDoc);
  const t = hf.t;
  const pressStart = 0.14;
  const holdEnd = pressStart + 0.55; // 0.69s
  const retractEnd = holdEnd + 0.16; // 0.85s
  const fogEnd = holdEnd + 1.2; // 1.89s

  ctx.save();
  ctx.translate(hf.x, hf.y);
  ctx.rotate(hf.tilt || -0.08);
  const baseScale = hf.scale || 1;
  ctx.scale(baseScale, baseScale);

  // 1) 淡霧掌印層（從貼玻瞬間成形，掌收回後停留 1.2 秒自然蒸發消散）
  if (t >= pressStart && t <= fogEnd) {
    const fogAlpha =
      t < holdEnd
        ? clamp((t - pressStart) / 0.16, 0, 1) * 0.56
        : Math.pow(clamp(1 - (t - holdEnd) / 1.2, 0, 1), 1.35) * 0.68;

    if (fogAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = fogAlpha;

      // 整體柔霧微光暈（模擬溫熱貓掌貼在冰涼玻璃上的水氣霧圈）
      const mist = ctx.createRadialGradient(0, -10, 14, 0, -6, 92);
      mist.addColorStop(0, "rgba(255, 255, 255, 0.42)");
      mist.addColorStop(0.68, "rgba(232, 240, 252, 0.24)");
      mist.addColorStop(1, "rgba(232, 240, 252, 0)");
      ctx.fillStyle = mist;
      ctx.beginPath();
      ctx.arc(0, -8, 92, 0, TAU);
      ctx.fill();

      // 淡霧壓扁大掌印＋4 顆趾印（外帶極細水氣邊，白頁黑頁皆清晰可辨）
      const drawFogPrint = (traceFn) => {
        traceFn();
        ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
        ctx.fill();
        ctx.strokeStyle = "rgba(130, 148, 178, 0.34)";
        ctx.lineWidth = 2.0;
        ctx.stroke();
      };

      drawFogPrint(() => traceGlassPalm(ctx, 1.18, 1.12));
      for (const td of GLASS_PAW_TOES) {
        drawFogPrint(() => {
          ctx.save();
          ctx.translate(td.x * 1.06, td.y * 1.04);
          ctx.rotate(td.rot);
          ctx.beginPath();
          ctx.ellipse(0, 0, td.rx * 1.18, td.ry * 1.12, 0, 0, TAU);
          ctx.restore();
        });
      }
      ctx.restore();
    }
  }

  // 2) 壓扁貼玻實體大貓掌（0..0.85s，含貼玻面積膨脹＋玻璃接觸白亮邊＋毛茸茸扁平外緣）
  if (t <= retractEnd) {
    let pawAlpha = 1;
    let squishAmt = 0;
    let scaleAnim = 1;
    let slideY = 0;

    if (t < pressStart) {
      const k = clamp(t / pressStart, 0, 1);
      const ease = 1 - Math.pow(1 - k, 2.4);
      scaleAnim = lerp(0.56, 1.06, ease);
      slideY = lerp(52, 0, ease);
      squishAmt = ease * 0.65;
      pawAlpha = clamp(k * 1.6, 0, 1);
    } else if (t <= holdEnd) {
      const ht = t - pressStart;
      // 貼上瞬間微小 Q 彈震動後穩穩壓扁在玻璃上
      const impactBounce = Math.exp(-ht * 14) * Math.cos(ht * 28) * 0.08;
      scaleAnim = 1.0 + impactBounce;
      squishAmt = 1.0 + impactBounce * 0.5;
    } else {
      const k = clamp((t - holdEnd) / (retractEnd - holdEnd), 0, 1);
      const ease = k * k;
      scaleAnim = lerp(1.0, 0.72, ease);
      slideY = lerp(0, 46, ease);
      squishAmt = lerp(1.0, 0.2, ease);
      pawAlpha = 1 - ease;
    }

    ctx.save();
    ctx.globalAlpha = clamp(pawAlpha, 0, 1);
    ctx.translate(0, slideY);
    ctx.scale(scaleAnim, scaleAnim);

    const flatX = 1 + 0.22 * squishAmt;
    const flatY = 1 + 0.14 * squishAmt;

    // 貼玻璃四趾山竹毛掌外輪廓（取代生硬橢圓徽章，呈現真實毛茸茸貓掌貼在透明玻璃上壓平鋪開！）
    const traceGlassFurPaw = () => {
      const sp = 1 + 0.08 * squishAmt;
      ctx.beginPath();
      ctx.moveTo(-42 * sp, 58);
      ctx.bezierCurveTo(-68 * sp, 44, -76 * sp, 4, -68 * sp, -22 * sp);
      ctx.bezierCurveTo(-72 * sp, -52 * sp, -40 * sp, -60 * sp, -32 * sp, -46 * sp);
      ctx.bezierCurveTo(-36 * sp, -76 * sp, -4 * sp, -82 * sp, 0, -68 * sp);
      ctx.bezierCurveTo(4 * sp, -82 * sp, 36 * sp, -76 * sp, 32 * sp, -46 * sp);
      ctx.bezierCurveTo(40 * sp, -60 * sp, 72 * sp, -52 * sp, 68 * sp, -22 * sp);
      ctx.bezierCurveTo(76 * sp, 4, 68 * sp, 44, 42 * sp, 58);
      ctx.quadraticCurveTo(0, 68, -42 * sp, 58);
      ctx.closePath();
    };

    ctx.save();
    ctx.shadowColor = "rgba(24, 30, 48, 0.22)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    traceGlassFurPaw();
    const gFur = ctx.createRadialGradient(-16, -24, 12, 0, 8, 92);
    gFur.addColorStop(0, pal.furRim);
    gFur.addColorStop(0.58, pal.furBase);
    gFur.addColorStop(1, pal.furShade);
    ctx.fillStyle = gFur;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.94)";
    ctx.lineWidth = 7;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.fill();
    ctx.restore();

    traceGlassFurPaw();
    ctx.strokeStyle = pal.furStroke;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = "round";
    ctx.stroke();

    // 壓扁在玻璃上的大掌墊與 4 趾豆（中心偏平、緊貼玻璃處呈現明亮濕潤密合光圈！）
    const drawGlassSquishedBean = (traceFn, beanStyle, cx, cy, rx, ry) => {
      traceFn();
      const bg = ctx.createRadialGradient(cx, cy, 2, cx, cy, Math.max(rx, ry) * 1.25);
      // 貼玻中心微扁發亮、邊緣充血暖粉
      bg.addColorStop(0, beanStyle.top);
      bg.addColorStop(0.68, beanStyle.mid);
      bg.addColorStop(1, beanStyle.deep);
      ctx.fillStyle = bg;
      ctx.fill();

      // 玻璃密合白亮邊圈（經典貓掌貼玻璃壓扁視覺簽名！）
      ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
      ctx.lineWidth = 2.2 * squishAmt;
      ctx.stroke();

      ctx.strokeStyle = beanStyle.rim;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    drawGlassSquishedBean(() => traceGlassPalm(ctx, flatX, flatY), pal.palm, 0, 6, 40 * flatX, 32 * flatY);
    for (let i = 0; i < GLASS_PAW_TOES.length; i += 1) {
      const td = GLASS_PAW_TOES[i];
      const bStyle = pal.toes[i] || pal.palm;
      ctx.save();
      ctx.translate(td.x * (1 + 0.06 * squishAmt), td.y * (1 + 0.04 * squishAmt));
      ctx.rotate(td.rot);
      drawGlassSquishedBean(
        () => {
          ctx.beginPath();
          ctx.ellipse(0, 0, td.rx * flatX, td.ry * flatY, 0, 0, TAU);
        },
        bStyle,
        0,
        0,
        td.rx * flatX,
        td.ry * flatY,
      );
      ctx.restore();
    }

    // 斜向玻璃反光條（一眼看出肉掌正隔著透明螢幕玻璃壓扁！）
    ctx.save();
    traceGlassFurPaw();
    ctx.clip();
    const gl = ctx.createLinearGradient(-74, -76, 54, 50);
    gl.addColorStop(0, "rgba(255, 255, 255, 0)");
    gl.addColorStop(0.45, "rgba(255, 255, 255, 0.24)");
    gl.addColorStop(0.54, "rgba(255, 255, 255, 0.06)");
    gl.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = gl;
    ctx.fillRect(-98, -94, 196, 188);
    ctx.restore();

    // 貼上瞬間極簡 3 顆小閃光（無任何文字！）
    if (t >= pressStart && t < pressStart + 0.28) {
      const sa = 1 - (t - pressStart) / 0.28;
      ctx.fillStyle = `rgba(255, 232, 118, ${sa.toFixed(3)})`;
      ctx.font = "700 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("✦", -78, -56);
      ctx.fillText("✦", 80, -48);
      ctx.fillText("✦", 68, 42);
    }

    ctx.restore();
  }

  ctx.restore();
}

// --- Shadow DOM 極簡毛玻璃貓肉掌舞台（0 標題列廢話、0 教學長文、僅靜音與關閉兩顆圖示鈕） ---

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
  .paw-card {
    position: fixed;
    width: ${PAW_STAGE_W}px;
    height: ${PAW_STAGE_H}px;
    border-radius: 26px;
    border: 1px solid rgba(31, 29, 36, 0.12);
    background: rgba(252, 249, 244, 0.86);
    -webkit-backdrop-filter: blur(18px) saturate(1.15);
    backdrop-filter: blur(18px) saturate(1.15);
    box-shadow: 0 20px 48px rgba(24, 22, 34, 0.18), 0 2px 8px rgba(24, 22, 34, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.8);
    pointer-events: auto;
    overflow: hidden;
    user-select: none;
    touch-action: none;
    animation: pawStageIn 190ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  @keyframes pawStageIn {
    from { opacity: 0; transform: scale(0.92) translateY(10px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }
  .paw-canvas {
    width: 100%;
    height: 100%;
    display: block;
    cursor: grab;
  }
  .paw-canvas.is-down {
    cursor: grabbing;
  }
  .paw-tools {
    position: absolute;
    top: 10px;
    right: 10px;
    display: flex;
    gap: 6px;
    z-index: 2;
  }
  .paw-ico-btn {
    all: unset;
    width: 28px;
    height: 28px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.72);
    border: 1px solid rgba(31, 29, 36, 0.10);
    color: #5C5866;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background-color 120ms ease, color 120ms ease, transform 100ms ease;
  }
  .paw-ico-btn:hover {
    background: rgba(255, 255, 255, 0.96);
    color: #1F1D24;
  }
  .paw-ico-btn:active {
    transform: scale(0.94);
  }
  .paw-ico-btn:focus-visible {
    outline: 2px solid #2B5CE6;
    outline-offset: 2px;
  }
  .paw-ico-btn.is-sound-on {
    color: #2B5CE6;
    background: rgba(234, 240, 253, 0.92);
    border-color: rgba(43, 92, 230, 0.28);
  }
`;

function makeStageSvg(kind) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 20 20");
  svg.setAttribute("width", "14");
  svg.setAttribute("height", "14");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.75");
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
  let card = null;
  let canvas = null;
  let ctx = null;
  let soundBtn = null;
  let state = null;
  let open = false;
  let rafId = 0;
  let lastNow = 0;
  let rect = { left: 0, top: 0, width: PAW_STAGE_W, height: PAW_STAGE_H };
  const audio = createPawAudioEngine({ muted: true });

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
    if (!canvas) return { x: 152, y: 165 };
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

    // 揉捏或開花時開啟柔和 28Hz 低頻暖呼嚕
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
    if (card && card.parentNode) card.parentNode.removeChild(card);
    card = null;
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
      closeStage(false);

      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      const w = PAW_STAGE_W;
      const h = PAW_STAGE_H;

      // 預設優雅停靠中右側並於左側留足 150px+ 空間讓活貓坐定同步反應
      const prefLeft = anchorX != null ? anchorX - w * 0.5 : Math.max(176, vw - w - 54);
      const prefTop = anchorY != null ? anchorY - h * 0.5 : Math.max(48, vh - h - 42);
      const left = Math.round(clamp(prefLeft, 16, Math.max(16, vw - w - 16)));
      const top = Math.round(clamp(prefTop, 16, Math.max(16, vh - h - 16)));
      rect = { left, top, width: w, height: h };

      card = document.createElement("div");
      card.className = "paw-card";
      card.setAttribute("role", "dialog");
      card.setAttribute("aria-label", "貓肉掌互動");
      card.style.left = `${left}px`;
      card.style.top = `${top}px`;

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
      card.append(canvas, tools);
      shadow.appendChild(card);

      state = createPawPhysicsState();
      open = true;

      canvas.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || !state) return;
        e.stopPropagation();
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // 忽略不支援 capture 環境
        }
        canvas.classList.add("is-down");
        const pt = toCanvasLocal(e);
        handleEvents(pointerDownPaw(state, pt.x, pt.y));
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!state) return;
        const pt = toCanvasLocal(e);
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
      return path.includes(host) || (card ? path.includes(card) : false);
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
__exp["CLAW_WARN_SEC"] = CLAW_WARN_SEC;
__exp["CLAW_OUT_SEC"] = CLAW_OUT_SEC;
__exp["SPREADY_DEG"] = SPREADY_DEG;
__exp["getPawPalette"] = getPawPalette;
__exp["createPawPhysicsState"] = createPawPhysicsState;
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
"src/core/companionRuntime.js": function (__exp, __req) {
// 管什麼：全網頁極輕浮層運行大腦（單層 pointer-events:none Canvas、Shadow DOM 隔離右鍵伸爪互動選單、追滑鼠／嚕頭／道具召喚／安靜與活潑模式／視訊會議自動隱身）。
// 誰呼叫：Chrome 擴充 content script、網頁體驗頁與 tests/core.test.mjs。
// 關鍵數值：OVERLAY_Z_INDEX（2147483640）、CONTEXT_MENU_MODES（cat_or_alt / page）、DEFAULT_HIDDEN_DOMAINS（Meet/Teams/Zoom/Webex）、SCALE_RANGE（0.65–1.35）。

const { CLIP_MAP } = __req("src/core/clips.js");
const { COATS, COAT_IDS, createDefaultAppearance, normalizeAppearance } = __req("src/core/coats.js");
const { createCatState, interactBoxAt, projectPose, resizeStage, setPointer, stepCat, triggerAction } = __req("src/core/rig.js");
const { applyBoxInteriorClip, drawBoxBack, drawBoxFront, drawButterfly, drawCatBubbleAndParticles, drawCosmicCat, drawYarn, isCatInsideBoxLayer } = __req("src/core/renderer.js");
const { createPawPadStage, drawGlassHighFive } = __req("src/core/pawPad.js");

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
    // 計算零遮擋活貓站位：優先站於毛玻璃肉掌舞台左側面向舞台；左側空間不足改站右側
    const padGap = Math.round(74 * appearance.scale);
    const canLeft = r.left >= padGap + 56;
    const standX = canLeft
      ? r.left - padGap
      : Math.min(window.innerWidth - 62, r.left + r.width + padGap);
    const standY = Math.min(window.innerHeight - 24, Math.max(118, r.top + r.height - 26));
    cat.pointer.active = false;
    triggerAction(cat, "pawSyncStart", {
      standX,
      standY,
      stageX: r.left + r.width * 0.5,
      stageY: r.top + r.height * 0.5,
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
__exp["createCompanionOverlay"] = createCompanionOverlay;

},
"src/shared/storageAdapter.js": function (__exp, __req) {
// 管什麼：跨環境統一本機儲存層（擴充走 chrome.storage.local 跨分頁即時同步，網頁版走 localStorage＋同頁事件匯流排）。
// 誰呼叫：popup.js、content.js、studioApp.js、webApp.js 與自動化測試。
// 關鍵數值：MAX_SLOTS（6 個自訂貓咪槽位）、STORAGE_KEY / COMMAND_KEY（免 tabs 權限派送玩具指令）。

const { createDefaultAppearance, normalizeAppearance } = __req("src/core/coats.js");
const { DEFAULT_CONTEXT_MENU_MODE, clampCompanionScale, extractHostname, normalizeContextMenuMode } = __req("src/core/companionRuntime.js");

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
