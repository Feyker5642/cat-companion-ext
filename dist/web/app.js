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
      cat.meowBubble = "被發現了！";
      cat.meowTimer = 1.3;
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

  if (action === "menuPeek" && payload) {
    const tx = clamp(payload.x, 58, cat.w - 58);
    const ty = clamp(payload.y, 96, cat.h - 24);
    const dist = Math.hypot(tx - cat.x, ty - cat.y);
    cat.menuTarget = { x: tx, y: ty, menuX: payload.menuX ?? tx, menuY: payload.menuY ?? ty, label: payload.label || "點這個？" };
    if (dist <= 46) {
      cat.targetYaw = Math.atan2(cat.menuTarget.menuY - (cat.y - 26), cat.menuTarget.menuX - cat.x);
      cat.clip = cat.menuTarget.menuX >= cat.x ? "rightPaw" : "leftPaw";
      cat.lockTimer = 0.58;
      cat.meowBubble = cat.menuTarget.label;
      cat.meowTimer = 1.25;
      spawnParticles(cat, (cat.x + cat.menuTarget.menuX) * 0.5, cat.y - 34, "#FFF038", 5, "star");
    } else {
      cat.lockTimer = 0;
      cat.clip = "run";
      cat.meowBubble = cat.menuTarget.label;
      cat.meowTimer = 1.25;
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
    cat.meowBubble = "有星塵蝴蝶！";
    cat.meowTimer = 1.4;
    spawnParticles(cat, cx + 70, cy - 18, "#FFF038", 6, "star");
    return;
  }

  if (action === "box") {
    if (cat.box && (cat.inBox || cat.box.phase === "inside")) {
      cat.inBox = false;
      cat.box = null;
      triggerAction(cat, "startled");
      cat.meowBubble = "跳出來囉！";
      cat.meowTimer = 1.25;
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
    cat.meowBubble = "是紙箱！！";
    cat.meowTimer = 1.25;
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
    cat.meowBubble = payload?.text || "喵～♪";
    cat.meowTimer = 1.1;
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
    cat.meowBubble = "抓到金鑰！";
    cat.meowTimer = 1.4;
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
      cat.meowBubble = "仔細觀察中…";
      cat.meowTimer = 1.6;
      spawnParticles(cat, cat.x + 12, cat.y - 76, "#0B4DFF", 6, "star");
    } else if (mapped === "purrTurn") {
      cat.meowBubble = "呼嚕呼嚕 ♡";
      cat.meowTimer = 1.5;
      spawnParticles(cat, cat.x, cat.y - 68, "#FF7096", 6, "heart");
    } else if (mapped === "loaf") {
      cat.targetYaw = 0.48;
      cat.meowBubble = "烤吐司模式…";
      cat.meowTimer = 1.25;
    } else if (mapped === "wash") {
      cat.targetYaw = 0.6;
    } else if (mapped === "yawn") {
      cat.targetYaw = 0.52;
    } else if (mapped === "stare") {
      cat.targetYaw = 0.72;
      cat.meowBubble = "……？";
      cat.meowTimer = 1.2;
    } else if (mapped === "startled") {
      impulseSquash(cat, -3.2, 4.4);
      spawnParticles(cat, cat.x, cat.y - 68, "#FFF038", 7, "star");
    } else if (mapped === "leftPaw" || mapped === "rightPaw" || mapped === "bothPaws") {
      impulseSquash(cat, 2.8, -2.4);
      spawnParticles(cat, cat.x + Math.cos(cat.yaw) * 34, cat.y - 30, "#FFF038", 6);
    } else if (mapped === "spinFall") {
      cat.meowBubble = "轉暈啦…";
      cat.meowTimer = 1.5;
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
  if (cat.moodMode !== "quiet" && cat.pointer.shakeEnergy >= 5.2 && !["alarm", "pounce", "chomp", "spinFall"].includes(cat.clip)) {
    cat.pointer.shakeEnergy = 0;
    triggerAction(cat, "spinFall");
    events.push("dizzy");
  } else if (cat.pointer.petScore >= 1.5 && ["idle", "sit", "walk", "loaf", "sleep", "stare"].includes(cat.clip)) {
    cat.pointer.petScore = 0;
    if (cat.inBox) {
      cat.meowBubble = "呼嚕呼嚕 ♡";
      cat.meowTimer = 1.5;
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
        cat.meowBubble = "箱子剛剛好！✦";
        cat.meowTimer = 1.6;
        spawnParticles(cat, b.x, b.targetY - b.h * 0.95, "#FFF038", 6, "star");
        events.push("box-enter");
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
        const maxSpd = (fast ? 290 : 118) * speedMul;
        cat.vx = lerp(cat.vx, (dx / dist) * maxSpd, clamp(dt * 9.5, 0, 1));
        cat.vy = lerp(cat.vy, (dy / dist) * maxSpd, clamp(dt * 9.5, 0, 1));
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
          cat.meowTimer = 1.3;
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
) {
  const safeBodyType = bodyType === "munchkin" ? "munchkin" : "standard";
  const pose = applyBodyTypeToPose(evaluateClip(clipId, u), safeBodyType);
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
// 管什麼：5 種輕量離屏材質質感疊層（plush / velvet / stardust / knit / sticker），零執行期依賴。
// 誰呼叫：renderer.js、coats.js 與塗裝工作室材質選擇器。
// 關鍵數值：MATERIALS 定義各材質預設強度與動畫標記；tile 尺寸固定 64×64 / 32×32 並快取重用。

const MATERIAL_IDS = ["plush", "velvet", "stardust", "knit", "sticker"];

const MATERIALS = {
  plush: {
    id: "plush",
    name: "蓬鬆短毛絨",
    description: "細膩暖噪點與微短毛絨流向，柔和耐看",
    defaultStrength: 0.55,
    animated: false,
  },
  velvet: {
    id: "velvet",
    name: "絲絨柔光",
    description: "天鵝絨邊緣微霧反光與深層立體體積感",
    defaultStrength: 0.62,
    animated: false,
  },
  stardust: {
    id: "stardust",
    name: "星塵亮粉",
    description: "隨時間柔和呼吸閃爍的微星芒與銀河亮片",
    defaultStrength: 0.72,
    animated: true,
  },
  knit: {
    id: "knit",
    name: "毛線編織",
    description: "可愛手作 V 字針織交叉毛線紋理",
    defaultStrength: 0.58,
    animated: false,
  },
  sticker: {
    id: "sticker",
    name: "純平貼紙",
    description: "乾淨俐落的賽璐珞純白刀模原味",
    defaultStrength: 0.35,
    animated: false,
  },
};

const MATERIAL_LIST = MATERIAL_IDS.map((id) => MATERIALS[id]);

function isValidMaterial(id) {
  return typeof id === "string" && Object.prototype.hasOwnProperty.call(MATERIALS, id);
}

function normalizeMaterial(id = "plush", strength = null) {
  const safeId = isValidMaterial(id) ? id : "plush";
  const def = MATERIALS[safeId].defaultStrength;
  const num = Number(strength);
  const safeStrength = Number.isFinite(num) ? Math.max(0, Math.min(1, Number(num.toFixed(2)))) : def;
  return { id: safeId, strength: safeStrength, meta: MATERIALS[safeId] };
}

// 可預測的微雜訊產生器，確保每次產生的毛絨 tile 細膩且無閃爍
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

function getPlushTile() {
  if (tileCache.has("plush")) return tileCache.get("plush");
  const tile = createTileCanvas(64, 64, (ctx, w, h) => {
    // 絲滑乾淨短絨毛流：以暖光細毛絲為主、極微淡柔影為輔，避免淺毛色發灰顯髒
    ctx.lineCap = "round";
    for (let i = 0; i < 140; i += 1) {
      const rx = hash2d(i, 11) * w;
      const ry = hash2d(i, 29) * h;
      const light = hash2d(i, 47) > 0.36;
      ctx.strokeStyle = light ? "rgba(255, 252, 246, 0.22)" : "rgba(38, 44, 62, 0.075)";
      ctx.lineWidth = light ? 1.15 : 0.9;
      const dx = (hash2d(i, 61) - 0.5) * 2.2;
      const dy = 2.8 + hash2d(i, 73) * 2.6;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + dx, ry + dy);
      ctx.stroke();
    }
  });
  tileCache.set("plush", tile);
  return tile;
}

function getKnitTile() {
  if (tileCache.has("knit")) return tileCache.get("knit");
  const tile = createTileCanvas(16, 12, (ctx, w, h) => {
    // 手作毛衣 V 字雙股針織羅紋（左股暖受光、右股微陰影、中槽立體感）
    const stepX = 8;
    const stepY = 6;
    ctx.lineCap = "round";
    for (let y = -stepY; y <= h + stepY; y += stepY) {
      for (let x = -stepX; x <= w + stepX; x += stepX) {
        // 針織縱向微暗縫
        ctx.strokeStyle = "rgba(20, 24, 40, 0.14)";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(x - stepX * 0.5, y - stepY * 0.5);
        ctx.lineTo(x - stepX * 0.5, y + stepY * 0.5);
        ctx.stroke();

        // 左股受光毛線弧
        ctx.strokeStyle = "rgba(255, 252, 245, 0.36)";
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.moveTo(x - 2.6, y - 2.4);
        ctx.quadraticCurveTo(x - 1.4, y + 0.5, x - 0.25, y + 2.4);
        ctx.stroke();

        // 右股陰影毛線弧
        ctx.strokeStyle = "rgba(18, 22, 38, 0.22)";
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(x + 2.6, y - 2.4);
        ctx.quadraticCurveTo(x + 1.4, y + 0.5, x + 0.25, y + 2.4);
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

// 必須在離屏剪影畫布 `sctx` 呼叫（函式內部會鎖定 `source-atop`，絕不溢出剪影外）
function applyMaterialOverlay(sctx, { materialId = "plush", strength = null, L, proj, size = 320, time = 0 } = {}) {
  if (!sctx || !L || !proj) return;
  const { id, strength: amt } = normalizeMaterial(materialId, strength);
  if (amt <= 0.01) return;

  const s = proj.scale || 1;
  sctx.save();
  sctx.globalCompositeOperation = "source-atop";

  if (id === "sticker") {
    // 純平貼紙：乾淨俐落賽璐珞原味＋左上角一道精緻斜切亮面覆膜反光帶
    const band = sctx.createLinearGradient(L.head.x - 24 * s, L.head.y - 26 * s, L.pelvis.x + 22 * s, L.pelvis.y + 18 * s);
    band.addColorStop(0, "rgba(255, 255, 255, 0)");
    band.addColorStop(0.24, `rgba(255, 255, 255, ${(0.26 * amt).toFixed(3)})`);
    band.addColorStop(0.32, `rgba(255, 255, 255, ${(0.34 * amt).toFixed(3)})`);
    band.addColorStop(0.41, "rgba(255, 255, 255, 0)");
    band.addColorStop(1, "rgba(255, 255, 255, 0)");
    sctx.fillStyle = band;
    sctx.fillRect(0, 0, size, size);
    sctx.restore();
    return;
  }

  if (id === "plush") {
    const tile = getPlushTile();
    if (tile) {
      const pat = sctx.createPattern(tile, "repeat");
      if (pat) {
        sctx.save();
        sctx.globalAlpha = 0.92 * amt;
        sctx.translate(L.spine.x * 0.4, L.spine.y * 0.4);
        sctx.fillStyle = pat;
        sctx.fillRect(-L.spine.x * 0.4, -L.spine.y * 0.4, size, size);
        sctx.restore();
      }
    }
    // 柔暖毛絨外緣蓬鬆反光
    const softGlow = sctx.createRadialGradient(L.head.x - 4 * s, L.head.y - 10 * s, 4 * s, L.spine.x, L.spine.y, 54 * s);
    softGlow.addColorStop(0, `rgba(255, 250, 240, ${(0.18 * amt).toFixed(3)})`);
    softGlow.addColorStop(1, "rgba(255, 250, 240, 0)");
    sctx.fillStyle = softGlow;
    sctx.fillRect(0, 0, size, size);
    sctx.restore();
    return;
  }

  if (id === "velvet") {
    // 絲絨柔光：深邃絲絨核心＋高辨識度斜向銀紫絲緞漫射光帶＋柔和頭頂 Fresnel 霧光
    const depthCore = sctx.createRadialGradient(L.chest.x + 2 * s, L.chest.y + 4 * s, 4 * s, L.spine.x, L.spine.y, 38 * s);
    depthCore.addColorStop(0, `rgba(18, 16, 42, ${(0.34 * amt).toFixed(3)})`);
    depthCore.addColorStop(0.62, `rgba(28, 22, 54, ${(0.14 * amt).toFixed(3)})`);
    depthCore.addColorStop(1, "rgba(255, 250, 255, 0)");
    sctx.fillStyle = depthCore;
    sctx.fillRect(0, 0, size, size);

    // 絲緞斜向光澤帶（一眼與純平貼紙拉開高級質感差距）
    const satin = sctx.createLinearGradient(L.head.x - 26 * s, L.head.y - 24 * s, L.pelvis.x + 28 * s, L.pelvis.y + 24 * s);
    satin.addColorStop(0, `rgba(248, 240, 255, ${(0.52 * amt).toFixed(3)})`);
    satin.addColorStop(0.28, `rgba(235, 228, 255, ${(0.14 * amt).toFixed(3)})`);
    satin.addColorStop(0.55, `rgba(18, 16, 38, ${(0.22 * amt).toFixed(3)})`);
    satin.addColorStop(0.84, `rgba(244, 236, 255, ${(0.32 * amt).toFixed(3)})`);
    satin.addColorStop(1, `rgba(255, 248, 255, ${(0.44 * amt).toFixed(3)})`);
    sctx.fillStyle = satin;
    sctx.fillRect(0, 0, size, size);

    // 頭頂與雙耳柔霧天鵝絨包邊光
    const headRim = sctx.createRadialGradient(L.head.x, L.head.y + 4 * s, 9 * s, L.head.x, L.head.y - 2 * s, 25 * s);
    headRim.addColorStop(0, "rgba(255, 255, 255, 0)");
    headRim.addColorStop(0.65, `rgba(255, 245, 255, ${(0.2 * amt).toFixed(3)})`);
    headRim.addColorStop(1, `rgba(255, 250, 255, ${(0.45 * amt).toFixed(3)})`);
    sctx.fillStyle = headRim;
    sctx.fillRect(0, 0, size, size);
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
    // 銀河星塵亮粉：淡幻彩星雲暈染＋清透不發髒的四芒星與微鑽亮片
    const nebula = sctx.createLinearGradient(L.head.x - 20 * s, L.head.y - 22 * s, L.pelvis.x + 22 * s, L.pelvis.y + 20 * s);
    nebula.addColorStop(0, `rgba(196, 176, 255, ${(0.2 * amt).toFixed(3)})`);
    nebula.addColorStop(0.5, `rgba(148, 212, 255, ${(0.12 * amt).toFixed(3)})`);
    nebula.addColorStop(1, `rgba(255, 232, 162, ${(0.18 * amt).toFixed(3)})`);
    sctx.fillStyle = nebula;
    sctx.fillRect(0, 0, size, size);

    const anchors = [
      [L.head.x - 8 * s, L.head.y - 9 * s, 3.2, 0.3, "#FFF7B8"],
      [L.head.x + 9 * s, L.head.y - 6 * s, 2.3, 1.7, "#D6ECFF"],
      [L.chest.x + 4 * s, L.chest.y - 1 * s, 3.4, 2.4, "#FFFFFF"],
      [L.spine.x - 3 * s, L.spine.y - 4 * s, 2.6, 0.9, "#FFE57A"],
      [L.pelvis.x - 5 * s, L.pelvis.y - 1 * s, 3.3, 3.5, "#E0D1FF"],
      [L.tail[1].x, L.tail[1].y, 2.3, 1.2, "#C2E6FF"],
      [L.tail[3].x, L.tail[3].y, 3.0, 2.9, "#FFFFFF"],
      [L.pawFL.x, L.pawFL.y - 3 * s, 2.1, 5.2, "#FFE88A"],
    ];
    for (const [gx, gy, gr, ph, col] of anchors) {
      const pulse = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(time * 2.8 + ph), 1.4);
      sctx.globalAlpha = Math.min(1, pulse * amt * 1.15);
      drawTinySparkle(sctx, gx, gy, gr * s, col);
    }
    for (let i = 0; i < 12; i += 1) {
      const ox = (hash2d(i, 3) - 0.5) * 44 * s;
      const oy = (hash2d(i, 7) - 0.5) * 42 * s;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 3.2 + i * 1.4));
      sctx.globalAlpha = tw * 0.78 * amt;
      sctx.fillStyle = i % 2 === 0 ? "#FFFCE0" : "#E5F4FF";
      sctx.beginPath();
      sctx.arc(L.spine.x + ox, L.spine.y - 6 * s + oy, (0.75 + hash2d(i, 19) * 0.65) * s, 0, Math.PI * 2);
      sctx.fill();
    }
    sctx.restore();
  }
}

__exp["MATERIAL_IDS"] = MATERIAL_IDS;
__exp["MATERIALS"] = MATERIALS;
__exp["MATERIAL_LIST"] = MATERIAL_LIST;
__exp["isValidMaterial"] = isValidMaterial;
__exp["normalizeMaterial"] = normalizeMaterial;
__exp["applyMaterialOverlay"] = applyMaterialOverlay;

},
"src/core/coats.js": function (__exp, __req) {
// 管什麼：8 款人氣真實斑紋貓咪花色、3D 跟隨程序化斑紋生成器、配件／耳眼規則與配方序列化（零 DOM 依賴）。
// 誰呼叫：renderer.js、paintSystem.js、companionRuntime.js、塗裝工作室與 tests/core.test.mjs。
// 關鍵數值：COATS 定義 8 款花色色票與斑紋類型；ACCESSORIES 支援 none / bow / glasses / halo / scarf。

const { BODY_TYPES, MOOD_MODES } = __req("src/core/rig.js");
const { MATERIAL_IDS, normalizeMaterial } = __req("src/core/materials.js");

const APPEARANCE_VERSION = 2;
const DEFAULT_COAT_ID = "jerry_blue";
const EAR_STYLES = ["classic", "plump", "tall"];
const FACE_STYLES = ["star", "ditto"];
const ACCESSORIES = ["none", "bow", "glasses", "halo", "scarf"];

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
    tagline: "藍灰毛＋奶油淺灰肚肚＋琥珀金眼＋粉鼻（向傑利致敬）",
    pattern: "jerry_blue",
    swatch: "#6E7E91",
    fur: "#6E7E91",
    secondary: "#DFE4EA",
    accent: "#556476",
    furRim: "#A8B7C9",
    furRimEnd: "rgba(168, 183, 201, 0)",
    furShade: "rgba(46, 56, 70, 0.28)",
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
    tagline: "暖橘毛＋額頭 M 虎斑＋條紋尾＋奶油白肚白襪",
    pattern: "ginger_tabby",
    swatch: "#EB8B38",
    fur: "#EB8B38",
    secondary: "#FFF5E6",
    accent: "#B85314",
    furRim: "#FFD296",
    furRimEnd: "rgba(255, 210, 150, 0)",
    furShade: "rgba(148, 64, 14, 0.26)",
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
    furShade: "rgba(164, 148, 134, 0.24)",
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
    furShade: "rgba(8, 10, 18, 0.14)",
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
    furShade: "rgba(62, 70, 84, 0.25)",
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
    tagline: "奶油象牙身＋焦糖黑臉罩／雙耳／尾尖／四爪＋冰藍眼",
    pattern: "siamese",
    swatch: "#F2E6D2",
    fur: "#F2E6D2",
    secondary: "#4A3228",
    accent: "#36231B",
    furRim: "#FFFBF2",
    furRimEnd: "rgba(255, 251, 242, 0)",
    furShade: "rgba(128, 96, 72, 0.22)",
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
    furShade: "rgba(4, 6, 14, 0.42)",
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
    furShade: "rgba(196, 184, 172, 0.28)",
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
  const shadeRgb = mixRgb(rgb, [14, 20, 38], dark ? 0.42 : 0.25);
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
    furShade: `rgba(${Math.round(shadeRgb[0])}, ${Math.round(shadeRgb[1])}, ${Math.round(shadeRgb[2])}, ${dark ? 0.38 : 0.26})`,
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
    material: "plush",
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

// --- 3D 骨骼跟隨程序化斑紋生成器（須於 sctx `source-atop` 內繪製，確保 360° 轉向立體跟隨不穿幫） ---

function fillSoftOval(ctx, pt, rx, ry, color, rot = 0, soft = false) {
  ctx.save();
  ctx.translate(pt.x, pt.y);
  ctx.rotate(rot);
  if (soft) {
    ctx.scale(1, ry / (rx || 1));
    const g = ctx.createRadialGradient(0, 0, rx * 0.25, 0, 0, rx);
    g.addColorStop(0, color);
    g.addColorStop(0.72, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSock(ctx, root, paw, scale, color, ratio = 0.56) {
  const sx = root.x + (paw.x - root.x) * ratio;
  const sy = root.y + (paw.y - root.y) * ratio;
  ctx.strokeStyle = color;
  ctx.lineWidth = 10.2 * scale;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(paw.x, paw.y);
  ctx.stroke();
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
    // 藍灰傑利：奶油淺灰下巴嘴套、胸前圍兜與肚肚，腳尖微奶油白
    const muzzle = p3({ x: pose.head.x + 12.5, y: pose.head.y + 7.2, z: 0 });
    if (muzzle.depth >= L.head.depth - 3) {
      fillSoftOval(sctx, muzzle, 11.5 * scale, 7.6 * scale, coat.secondary, 0, true);
    }
    const bib = p3({ x: pose.chest.x + 6.5, y: pose.chest.y + 5.2, z: 0 });
    const belly = p3({ x: pose.spine.x, y: pose.spine.y + 8.5, z: 0 });
    fillSoftOval(sctx, bib, 11.2 * scale, 10.5 * scale, coat.secondary, 0, true);
    fillSoftOval(sctx, belly, 12.8 * scale, 7.6 * scale, coat.secondary, 0, true);
    // 頭頂極淡銀藍絨毛自然高光（柔和漸層不生硬邊）
    const crown = p3({ x: pose.head.x, y: pose.head.y - 9.5, z: 0 });
    sctx.save();
    const cg = sctx.createRadialGradient(crown.x, crown.y, 1, crown.x, crown.y, 14 * scale);
    cg.addColorStop(0, "rgba(222, 232, 244, 0.18)");
    cg.addColorStop(1, "rgba(222, 232, 244, 0)");
    sctx.fillStyle = cg;
    sctx.beginPath();
    sctx.arc(crown.x, crown.y, 14 * scale, 0, Math.PI * 2);
    sctx.fill();
    sctx.restore();
    drawSock(sctx, L.shoulderFL, L.pawFL, scale, coat.secondary, 0.72);
    drawSock(sctx, L.shoulderFR, L.pawFR, scale, coat.secondary, 0.72);
    drawSock(sctx, L.hipBL, L.pawBL, scale, coat.secondary, 0.74);
    drawSock(sctx, L.hipBR, L.pawBR, scale, coat.secondary, 0.74);
  } else if (pat === "ginger_tabby") {
    // 橘白虎斑：奶油白肚肚＋下巴＋四隻小白襪＋額頭 M 紋＋背脊與尾巴條紋
    drawDorsalStripes(sctx, p3, pose, scale, coat.accent);
    drawTailRings(sctx, L.tail, scale, coat.accent, 1);
    drawForeheadM(sctx, p3, pose.head, L.head.depth, scale, coat.accent);

    const muzzle = p3({ x: pose.head.x + 12.5, y: pose.head.y + 7.4, z: 0 });
    if (muzzle.depth >= L.head.depth - 3) {
      fillSoftOval(sctx, muzzle, 11.8 * scale, 7.5 * scale, coat.secondary, 0, true);
    }
    const bib = p3({ x: pose.chest.x + 6, y: pose.chest.y + 5.5, z: 0 });
    const belly = p3({ x: pose.spine.x, y: pose.spine.y + 8.5, z: 0 });
    fillSoftOval(sctx, bib, 11.8 * scale, 10.6 * scale, coat.secondary, 0, true);
    fillSoftOval(sctx, belly, 13.5 * scale, 7.8 * scale, coat.secondary, 0, true);
    drawSock(sctx, L.shoulderFL, L.pawFL, scale, coat.secondary, 0.56);
    drawSock(sctx, L.shoulderFR, L.pawFR, scale, coat.secondary, 0.56);
    drawSock(sctx, L.hipBL, L.pawBL, scale, coat.secondary, 0.58);
    drawSock(sctx, L.hipBR, L.pawBR, scale, coat.secondary, 0.58);
  } else if (pat === "calico") {
    // 三花貓：3D 左右不對稱焦糖橘斑與炭黑斑，隨 360° 轉向自然立體旋轉
    const orangePatches = [
      { pt: { x: pose.head.x + 2, y: pose.head.y - 10, z: -9.5 }, rx: 14, ry: 12 },
      { pt: { x: pose.earL.x, y: pose.earL.y + 6, z: pose.earL.z }, rx: 11, ry: 13 },
      { pt: { x: pose.spine.x + 1, y: pose.spine.y - 3, z: 8.5 }, rx: 13.5, ry: 10.5 },
      { pt: { x: pose.pelvis.x - 1, y: pose.pelvis.y - 5, z: -6 }, rx: 11, ry: 9.5 },
    ];
    const blackPatches = [
      { pt: { x: pose.head.x + 2, y: pose.head.y - 9, z: 9.8 }, rx: 13.5, ry: 11.5 },
      { pt: { x: pose.earR.x, y: pose.earR.y + 6, z: pose.earR.z }, rx: 11, ry: 13 },
      { pt: { x: pose.chest.x - 2, y: pose.chest.y - 4, z: -8.5 }, rx: 12.5, ry: 10 },
      { pt: { x: pose.pelvis.x - 2, y: pose.pelvis.y - 2, z: 7.5 }, rx: 11.5, ry: 9.5 },
    ];
    for (const patch of orangePatches) {
      const q = p3(patch.pt);
      if (q.depth >= L.spine.depth - 14) {
        fillSoftOval(sctx, q, patch.rx * scale, patch.ry * scale, coat.secondary);
      }
    }
    for (const patch of blackPatches) {
      const q = p3(patch.pt);
      if (q.depth >= L.spine.depth - 14) {
        fillSoftOval(sctx, q, patch.rx * scale, patch.ry * scale, coat.accent);
      }
    }
    // 三花尾巴：橘黑雙色分段斑
    fillSoftOval(sctx, L.tail[2], 7.5 * scale, 7.5 * scale, coat.secondary);
    fillSoftOval(sctx, L.tail[3], 6.5 * scale, 6.5 * scale, coat.accent);
    fillSoftOval(sctx, L.tail[4], 5.5 * scale, 5.5 * scale, coat.accent);
  } else if (pat === "tuxedo") {
    // 賓士貓：經典倒 V 雪白口罩＋亮白領胸圍兜＋四隻小白襪（高對比不發灰）
    const noseTop = p3({ x: pose.head.x + 16.2, y: pose.head.y - 1.2, z: 0 });
    const cheekL = p3({ x: pose.head.x + 8.5, y: pose.head.y + 13.8, z: -13.5 });
    const cheekR = p3({ x: pose.head.x + 8.5, y: pose.head.y + 13.8, z: 13.5 });
    const chin = p3({ x: pose.head.x + 14.8, y: pose.head.y + 17.0, z: 0 });
    if (noseTop.depth >= L.head.depth - 2.5) {
      sctx.fillStyle = coat.secondary;
      sctx.beginPath();
      sctx.moveTo(noseTop.x, noseTop.y);
      sctx.quadraticCurveTo((noseTop.x + cheekR.x) * 0.48, (noseTop.y + cheekR.y) * 0.52, cheekR.x, cheekR.y);
      sctx.quadraticCurveTo(chin.x, chin.y + 2.5 * scale, cheekL.x, cheekL.y);
      sctx.quadraticCurveTo((noseTop.x + cheekL.x) * 0.48, (noseTop.y + cheekL.y) * 0.52, noseTop.x, noseTop.y);
      sctx.closePath();
      sctx.fill();
    }
    const bib = p3({ x: pose.chest.x + 7.2, y: pose.chest.y + 4.8, z: 0 });
    if (bib.depth >= L.chest.depth - 8) {
      fillSoftOval(sctx, bib, 12.6 * scale, 13.4 * scale, coat.secondary);
    }
    const belly = p3({ x: pose.spine.x + 1, y: pose.spine.y + 9.2, z: 0 });
    fillSoftOval(sctx, belly, 11.2 * scale, 7.2 * scale, coat.secondary);
    drawSock(sctx, L.shoulderFL, L.pawFL, scale, coat.secondary, 0.52);
    drawSock(sctx, L.shoulderFR, L.pawFR, scale, coat.secondary, 0.52);
    drawSock(sctx, L.hipBL, L.pawBL, scale, coat.secondary, 0.54);
    drawSock(sctx, L.hipBR, L.pawBR, scale, coat.secondary, 0.54);
  } else if (pat === "silver_tabby") {
    // 美短銀虎斑：額頭 M 紋＋背脊條紋＋經典兩側牛眼旋渦＋環紋尾巴
    drawDorsalStripes(sctx, p3, pose, scale, coat.accent);
    drawForeheadM(sctx, p3, pose.head, L.head.depth, scale, coat.accent);
    drawTailRings(sctx, L.tail, scale, coat.accent, 1);
    for (const side of [-1, 1]) {
      const swirl = p3({ x: pose.spine.x - 1, y: pose.spine.y + 1, z: side * 10.5 });
      if (swirl.depth >= L.spine.depth - 2) {
        sctx.save();
        sctx.strokeStyle = coat.accent;
        sctx.lineWidth = 2.4 * scale;
        sctx.beginPath();
        sctx.ellipse(swirl.x, swirl.y, 7.2 * scale, 5.4 * scale, side * 0.2, 0, Math.PI * 1.75);
        sctx.stroke();
        sctx.beginPath();
        sctx.ellipse(swirl.x, swirl.y, 3.2 * scale, 2.3 * scale, 0, 0, Math.PI * 2);
        sctx.stroke();
        sctx.restore();
      }
    }
    const chin = p3({ x: pose.head.x + 13, y: pose.head.y + 7.5, z: 0 });
    if (chin.depth >= L.head.depth - 2) {
      fillSoftOval(sctx, chin, 9.5 * scale, 5.8 * scale, coat.secondary, 0, true);
    }
  } else if (pat === "siamese") {
    // 暹羅重點色：焦糖黑雙耳、經典菱形臉罩（精準鎖在眼鼻周圍）、精巧四黑爪與漸層深尾尖，保留乾淨奶油象牙軀幹
    const earLSpot = p3({ x: pose.earL.x, y: pose.earL.y + 4.5, z: pose.earL.z });
    const earRSpot = p3({ x: pose.earR.x, y: pose.earR.y + 4.5, z: pose.earR.z });
    fillSoftOval(sctx, earLSpot, 10.5 * scale, 13.5 * scale, coat.accent, 0, true);
    fillSoftOval(sctx, earRSpot, 10.5 * scale, 13.5 * scale, coat.accent, 0, true);

    const mask = p3({ x: pose.head.x + 15.2, y: pose.head.y + 1.5, z: 0 });
    if (mask.depth >= L.head.depth - 2.5) {
      fillSoftOval(sctx, mask, 14.2 * scale, 10.8 * scale, coat.accent, 0, true);
    }
    const drawPointPaw = (root, paw) => {
      const mx = root.x + (paw.x - root.x) * 0.72;
      const my = root.y + (paw.y - root.y) * 0.72;
      fillSoftOval(sctx, { x: mx, y: my }, 5.6 * scale, 5.2 * scale, coat.secondary, 0, true);
      fillSoftOval(sctx, paw, 5.4 * scale, 4.8 * scale, coat.accent, 0, true);
    };
    drawPointPaw(L.shoulderFL, L.pawFL);
    drawPointPaw(L.shoulderFR, L.pawFR);
    drawPointPaw(L.hipBL, L.pawBL);
    drawPointPaw(L.hipBR, L.pawBR);
    for (let i = 1; i < L.tail.length; i += 1) {
      const ratio = i / (L.tail.length - 1);
      sctx.globalAlpha = 0.48 + ratio * 0.52;
      fillSoftOval(sctx, L.tail[i], (7.4 - i * 0.5) * scale, (7.4 - i * 0.5) * scale, coat.accent, 0, true);
    }
    sctx.globalAlpha = 1;
  } else if (pat === "cosmic_black") {
    // 宇宙黑貓：保留原版招牌銀河星塵微光點綴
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
    // 奶油白貓：極柔暖杏奶暈染，讓純白毛色仍有溫潤奶泡層次
    const warmSpine = p3({ x: pose.spine.x, y: pose.spine.y - 5, z: 0 });
    fillSoftOval(sctx, warmSpine, 18 * scale, 10 * scale, "rgba(255, 236, 212, 0.42)", 0, true);
    const cheekGlow = p3({ x: pose.head.x + 12, y: pose.head.y + 5, z: 0 });
    if (cheekGlow.depth >= L.head.depth - 2) {
      fillSoftOval(sctx, cheekGlow, 12 * scale, 7 * scale, "rgba(255, 224, 232, 0.25)", 0, true);
    }
  }

  sctx.restore();
}

__exp["APPEARANCE_VERSION"] = APPEARANCE_VERSION;
__exp["DEFAULT_COAT_ID"] = DEFAULT_COAT_ID;
__exp["EAR_STYLES"] = EAR_STYLES;
__exp["FACE_STYLES"] = FACE_STYLES;
__exp["ACCESSORIES"] = ACCESSORIES;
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
// 管什麼：2D 四視圖（front/back/left/right）256×256 塗色系統、6 種專業畫筆、對稱／油漆桶／吸管／30 步 Undo-Redo、4px 智能接縫外擴補色與 8 款花色底圖烘培。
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

// --- 2D 四視圖平面線稿輪廓與部位遮罩（精準對齊 18 骨頭身比例） ---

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

// 計算四個視圖對應 256×256 平面區域編號，保證頭、左右耳、身體、尾巴、前後腳皆有清楚可點選區塊
function classifyTemplatePixel(viewId, x, y) {
  if (viewId === "front" || viewId === "back") {
    const isBack = viewId === "back";
    // 1. 頭（優先壓在身體上方）
    if (insideEllipse(x, y, 128, 92, 54, 45)) return REGION_IDS.head;
    // 2. 左耳／右耳（正視圖左側為畫面左 x<128、背視圖左右鏡像仍保留 earL / earR 辨識）
    const leftEarId = isBack ? REGION_IDS.earR : REGION_IDS.earL;
    const rightEarId = isBack ? REGION_IDS.earL : REGION_IDS.earR;
    if (insideTriangle(x, y, 76, 76, 86, 22, 114, 58) || insideCapsule(x, y, 87, 30, 96, 66, 8, 16)) {
      return leftEarId;
    }
    if (insideTriangle(x, y, 180, 76, 170, 22, 142, 58) || insideCapsule(x, y, 169, 30, 160, 66, 8, 16)) {
      return rightEarId;
    }
    // 3. 尾巴（背面顯眼居中捲起、正面優雅從右側後方探出）
    if (isBack) {
      if (
        insideCapsule(x, y, 128, 176, 168, 152, 12, 10) ||
        insideCapsule(x, y, 168, 152, 192, 108, 10, 8) ||
        insideCapsule(x, y, 192, 108, 180, 74, 8, 7)
      ) {
        return REGION_IDS.tail;
      }
    } else if (insideCapsule(x, y, 164, 180, 198, 154, 10, 8) || insideCapsule(x, y, 198, 154, 206, 116, 8, 6.5)) {
      return REGION_IDS.tail;
    }
    // 4. 前腳（正面在前）與後腳（背面在外側）
    if (insideCapsule(x, y, 106, 164, 104, 224, 14, 12) || insideCapsule(x, y, 150, 164, 152, 224, 14, 12)) {
      return isBack ? REGION_IDS.backLegs : REGION_IDS.frontLegs;
    }
    if (insideCapsule(x, y, 82, 174, 78, 220, 13, 11) || insideCapsule(x, y, 174, 174, 178, 220, 13, 11)) {
      return isBack ? REGION_IDS.frontLegs : REGION_IDS.backLegs;
    }
    // 5. 身體
    if (insideEllipse(x, y, 128, 166, 48, 48)) return REGION_IDS.body;
    return REGION_IDS.outside;
  }

  // 側視圖：right（面向右 +X）與 left（面向左 -X，鏡像 x）
  const sx = viewId === "left" ? PAINT_SIZE - 1 - x : x;
  if (insideEllipse(sx, y, 168, 94, 46, 40)) return REGION_IDS.head;
  if (insideTriangle(sx, y, 146, 66, 156, 22, 178, 60) || insideCapsule(sx, y, 158, 30, 162, 62, 7, 13)) {
    return viewId === "right" ? REGION_IDS.earR : REGION_IDS.earL;
  }
  if (insideTriangle(sx, y, 164, 62, 176, 26, 192, 64)) {
    return viewId === "right" ? REGION_IDS.earL : REGION_IDS.earR;
  }
  if (
    insideCapsule(sx, y, 76, 148, 48, 128, 12, 10) ||
    insideCapsule(sx, y, 48, 128, 36, 90, 10, 8.5) ||
    insideCapsule(sx, y, 36, 90, 50, 62, 8.5, 7)
  ) {
    return REGION_IDS.tail;
  }
  if (insideCapsule(sx, y, 156, 164, 162, 224, 14, 11.5) || insideCapsule(sx, y, 140, 166, 144, 222, 12, 10)) {
    return REGION_IDS.frontLegs;
  }
  if (insideCapsule(sx, y, 86, 164, 82, 224, 15, 11.5) || insideCapsule(sx, y, 102, 166, 98, 222, 13, 10)) {
    return REGION_IDS.backLegs;
  }
  if (insideCapsule(sx, y, 88, 156, 152, 150, 35, 34) || insideCapsule(sx, y, 148, 146, 164, 108, 24, 22)) {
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

  // 標記剪影輪廓線像素（供塗裝工作室疊加清晰 2D 線稿與部位邊界）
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
        outlineMask[idx] = 2; // 外輪廓粗線
      } else if (
        regionMask[idx - 1] !== r ||
        regionMask[idx + 1] !== r ||
        regionMask[idx - PAINT_SIZE] !== r ||
        regionMask[idx + PAINT_SIZE] !== r
      ) {
        outlineMask[idx] = 1; // 內部部位分隔虛參考線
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
    // 水平羽化方向：+1 代表次視圖靠右側融合，-1 代表靠左側融合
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
          // 保持實心 alpha 避免外擴像素與透明色混合變灰邊，最後由 renderer source-atop 精準裁切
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

// 可愛印章幾何判定（歸一化座標 u, v ∈ [-1, 1]）
function insideStamp(stampId, u, v) {
  if (stampId === "heart") {
    const x = u * 1.15;
    const y = -v * 1.15 + 0.16;
    const eq = Math.pow(x * x + y * y - 0.55, 3) - x * x * y * y * y * 1.35;
    return eq <= 0;
  }
  if (stampId === "star") {
    // 飽滿可愛的經典五角星（10 頂點外半徑 0.94／內半徑 0.44 精準多邊形判定）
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
    // 1 顆主肉球＋4 顆可愛小趾球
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

// --- 8 款內建花色烘培到 4 視圖底稿 ---

function paintBakedPresetOnView(viewId, pixels, template, coat) {
  const { regionMask, silhouetteMask } = template;
  const fur = parseColorToRgba(coat.fur, 1);
  const sec = parseColorToRgba(coat.secondary || coat.fur, 1);
  const acc = parseColorToRgba(coat.accent || coat.innerStroke, 1);
  const earPink = parseColorToRgba(coat.earInner || "#F8B8C8", 1);
  const pat = coat.pattern || coat.id;

  // 先填滿基礎底色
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

  const paintOval = (cx, cy, rx, ry, rgba, soft = false, onlyRegions = null) => {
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
        // 柔邊平頂毛斑（核心均勻柔順、僅外環 32% 柔霧漸隱，避免像光球發亮）
        const a = soft
          ? d < 0.66
            ? 0.94
            : Math.pow((1 - d) / 0.34, 1.35) * 0.94
          : d > 0.9
            ? (1 - d) * 10
            : 1;
        blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], a);
      }
    }
  };

  const paintSocks = (rgba, yThreshold = 198) => {
    for (let y = yThreshold; y < PAINT_SIZE; y += 1) {
      for (let x = 0; x < PAINT_SIZE; x += 1) {
        const idx = y * PAINT_SIZE + x;
        const r = regionMask[idx];
        if (r === REGION_IDS.frontLegs || r === REGION_IDS.backLegs) {
          blendPixel(pixels, idx * 4, rgba[0], rgba[1], rgba[2], 1);
        }
      }
    }
  };

  const paintTailStripes = (rgba) => {
    for (let y = 58; y < 190; y += 1) {
      for (let x = 20; x < 220; x += 1) {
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
    if (viewId === "front") {
      paintOval(128, 118, 30, 18, sec, true);
      paintOval(128, 166, 32, 34, sec, true);
    } else if (isSide) {
      paintOval(flipX(194), 114, 22, 14, sec, true);
      paintOval(flipX(132), 178, 38, 18, sec, true);
    }
    paintSocks(sec, 208);
  } else if (pat === "ginger_tabby") {
    if (viewId === "front") {
      paintOval(128, 120, 32, 18, sec, true);
      paintOval(128, 168, 34, 38, sec, true);
      // 額頭經典 M 虎斑紋
      for (let t = 0; t <= 40; t += 1) {
        const u = t / 40;
        const x1 = 104 + u * 12;
        const y1 = 62 + u * 14;
        const x2 = 116 + u * 12;
        const y2 = 76 - u * 12;
        const x3 = 128 + u * 12;
        const y3 = 64 + u * 12;
        const x4 = 140 + u * 12;
        const y4 = 76 - u * 14;
        for (const [mx, my] of [[x1, y1], [x2, y2], [x3, y3], [x4, y4]]) {
          paintOval(mx, my, 3.2, 3.2, acc, false);
        }
      }
    } else if (viewId === "back") {
      for (const sy of [138, 156, 174, 192]) {
        paintOval(128, sy, 42, 4.5, acc, true, new Set([REGION_IDS.body]));
      }
    } else if (isSide) {
      paintOval(flipX(195), 114, 20, 14, sec, true);
      paintOval(flipX(124), 182, 44, 18, sec, true);
      for (const bx of [96, 114, 132, 148]) {
        paintOval(flipX(bx), 140, 5.5, 22, acc, true, new Set([REGION_IDS.body]));
      }
    }
    paintTailStripes(acc);
    paintSocks(sec, 198);
  } else if (pat === "calico") {
    if (viewId === "front") {
      paintOval(94, 62, 34, 34, sec, false);
      paintOval(164, 64, 34, 32, acc, false);
      paintOval(96, 162, 24, 28, acc, false, new Set([REGION_IDS.body]));
      paintOval(158, 172, 22, 24, sec, false, new Set([REGION_IDS.body]));
    } else if (viewId === "back") {
      paintOval(162, 62, 34, 34, sec, false);
      paintOval(94, 64, 34, 32, acc, false);
      paintOval(102, 154, 30, 32, sec, false, new Set([REGION_IDS.body]));
      paintOval(154, 172, 28, 28, acc, false, new Set([REGION_IDS.body]));
    } else if (viewId === "right") {
      paintOval(160, 62, 32, 28, acc, false);
      paintOval(124, 148, 32, 26, sec, false, new Set([REGION_IDS.body]));
      paintOval(86, 156, 22, 24, acc, false, new Set([REGION_IDS.body]));
    } else {
      paintOval(96, 62, 32, 28, sec, false);
      paintOval(128, 148, 30, 26, acc, false, new Set([REGION_IDS.body]));
      paintOval(168, 158, 24, 24, sec, false, new Set([REGION_IDS.body]));
    }
    paintTailStripes(acc);
  } else if (pat === "tuxedo") {
    if (viewId === "front") {
      // 倒 V 白色口罩
      for (let y = 94; y <= 138; y += 1) {
        const span = ((y - 94) / 44) * 38;
        for (let x = Math.floor(128 - span); x <= Math.ceil(128 + span); x += 1) {
          blendIfIn(x, y, sec, 1);
        }
      }
      paintOval(128, 168, 26, 36, sec, false, new Set([REGION_IDS.body]));
    } else if (isSide) {
      paintOval(flipX(198), 116, 20, 16, sec, false, new Set([REGION_IDS.head]));
      paintOval(flipX(158), 170, 20, 24, sec, false, new Set([REGION_IDS.body]));
    }
    paintSocks(sec, 198);
  } else if (pat === "silver_tabby") {
    if (viewId === "front") {
      paintOval(128, 120, 24, 14, sec, true);
      for (let t = 0; t <= 40; t += 1) {
        const u = t / 40;
        for (const [mx, my] of [
          [104 + u * 12, 62 + u * 14],
          [116 + u * 12, 76 - u * 12],
          [128 + u * 12, 64 + u * 12],
          [140 + u * 12, 76 - u * 14],
        ]) {
          paintOval(mx, my, 3.0, 3.0, acc, false);
        }
      }
    } else if (viewId === "back") {
      paintOval(128, 164, 8, 46, acc, true, new Set([REGION_IDS.body]));
      for (const sy of [140, 160, 180]) {
        paintOval(128, sy, 42, 4.2, acc, true, new Set([REGION_IDS.body]));
      }
    } else if (isSide) {
      // 側面經典美短牛眼旋渦
      const cx = flipX(120);
      const cy = 156;
      for (let y = 122; y <= 190; y += 1) {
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
    // 暹羅重點色：焦糖黑臉罩＋雙耳＋四爪＋深尾巴
    for (let i = 0; i < PAINT_SIZE * PAINT_SIZE; i += 1) {
      const r = regionMask[i];
      if (r === REGION_IDS.earL || r === REGION_IDS.earR) {
        blendPixel(pixels, i * 4, acc[0], acc[1], acc[2], 0.92);
      } else if (r === REGION_IDS.tail) {
        blendPixel(pixels, i * 4, acc[0], acc[1], acc[2], 0.82);
      }
    }
    if (viewId === "front") {
      paintOval(128, 102, 34, 26, acc, true, new Set([REGION_IDS.head]));
    } else if (isSide) {
      paintOval(flipX(196), 102, 24, 22, acc, true, new Set([REGION_IDS.head]));
    }
    paintSocks(sec, 190);
  } else if (pat === "cream_white") {
    if (viewId === "front") {
      paintOval(98, 56, 8, 14, earPink, true, new Set([REGION_IDS.earL]));
      paintOval(158, 56, 8, 14, earPink, true, new Set([REGION_IDS.earR]));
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

  // 拖曳落筆期間即時同步編輯像素至 360° 預覽（不重算 4px 外擴以維持 60fps；放開畫筆由 commitStroke 補齊接縫）
  syncLivePreview(viewId) {
    const view = this.getView(viewId);
    view.renderPixels.set(view.pixels);
    view.dirty = true;
  }

  // 清空單一視圖還原為目前底稿（支援 Ctrl+Z 復原）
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

  // 一鍵從 8 款花色烘培為 4 視圖可編輯底稿，同時更新橡皮擦還原底圖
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

  // 在指定視圖落下一筆或連續筆觸（支援 6 種專業畫筆、任意色、大小 4–64px、不透明度 10%–100%、對稱與輪廓鎖定）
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
      // 虎斑條紋筆：沿筆觸法線方向同時繪製 3 道自然漸細平行虎斑條紋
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
          // 蓬鬆毛絨筆：筆心柔和密實帶微絨紋理，外緣沿筆觸方向散開細短毛絲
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
          // 橡皮擦還原為目前烘培底色毛色，絕不擦破出透明破洞
          if (dist > r) continue;
          const edge = r - dist < 2 ? clamp((r - dist) / 2, 0, 1) : 1;
          const p = idx * 4;
          blendPixel(pixels, p, basePixels[p], basePixels[p + 1], basePixels[p + 2], opacity * edge);
        }
      }
    }
  }

  // 分部位油漆桶（一鍵整填頭／耳／身／尾／腳）或經典容差連通填色（BFS）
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

  // 吸管滴管工具：取指定座標色彩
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

  // 瀏覽器端取得即時快取離屏畫布（mode: "render" 含 4px 接縫補色供 2.5D 貼圖，"edit" 乾淨剪影供工作室顯示）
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

  // 序列化：在瀏覽器預設匯出精簡 PNG DataURL（極省 chrome.storage.local 空間），Node 環境自動切 RLE 無損格式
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

  // 同步載入 RLE 序列化資料（Node 與瀏覽器皆適用）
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

  // 瀏覽器非同步載入 PNG DataURL（亦自動相容 RLE）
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

// 塗裝工作室輔助：在 2D 編輯畫布上疊繪平滑抗鋸齒貓咪輪廓與部位參考線（高解析 512×512 快取以維持 60fps）
function drawTemplateOverlay(ctx, viewId, displaySize = PAINT_SIZE, { showRegions = true, strokeColor = "rgba(31, 29, 36, 0.46)" } = {}) {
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
        // 先將 256×256 剪影放大並以微柔平滑濾鏡取精細抗鋸齒外框，消除像素鋸齒感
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
        const r = Math.max(1.25, 1.35 * k);
        for (let a = 0; a < 12; a += 1) {
          const ang = (Math.PI * 2 * a) / 12;
          outCtx.drawImage(silC, Math.cos(ang) * r, Math.sin(ang) * r, cacheSize, cacheSize);
        }
        outCtx.globalCompositeOperation = "destination-out";
        outCtx.drawImage(silC, 0, 0, cacheSize, cacheSize);
        outCtx.globalCompositeOperation = "source-in";
        outCtx.fillStyle = strokeColor;
        outCtx.fillRect(0, 0, cacheSize, cacheSize);
        octx.drawImage(outerC, 0, 0);

        // 內部部位參考分隔虛線（低調極細）
        if (showRegions) {
          octx.save();
          octx.scale(k, k);
          octx.fillStyle = "rgba(31, 29, 36, 0.16)";
          for (let y = 0; y < PAINT_SIZE; y += 1) {
            for (let x = 0; x < PAINT_SIZE; x += 1) {
              if (tpl.outlineMask[y * PAINT_SIZE + x] === 1 && (x + y) % 4 === 0) {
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
      } else if (kind === 1 && showRegions && (x + y) % 3 === 0) {
        ctx.fillStyle = "rgba(24, 34, 58, 0.22)";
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
// 管什麼：18 骨純白刀模貼紙 Canvas 2D 著色器，整合 8 款真實斑紋、四視圖智能接縫混合塗色、5 種材質疊層、配件與紙箱／蝴蝶／毛線球。
// 誰呼叫：companionRuntime.js、塗裝工作室 360° 預覽與展示頁。
// 關鍵數值：離屏畫布預設 320×320；白貼紙邊寬 3.4–4.1*s；支援 accessories（none/bow/glasses/halo/scarf）。

const { CLIP_MAP } = __req("src/core/clips.js");
const { COATS, drawCoatMarkings, resolveCoat } = __req("src/core/coats.js");
const { applyMaterialOverlay } = __req("src/core/materials.js");
const { computeViewBlendWeights } = __req("src/core/paintSystem.js");
const { projectPose } = __req("src/core/rig.js");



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

function ensureOffscreen(size = 320) {
  if (typeof document === "undefined") return null;
  if (!silCanvas || silCanvas.width !== size) {
    const mk = () => {
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      return [c, c.getContext("2d")];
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

function drawTailRibbon(ctx, pts, scale, puff, color) {
  const baseR = (5.0 + puff * 3.8) * scale;
  const tipR = (2.5 + puff * 2.6) * scale;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const t0 = i / (pts.length - 1);
    const t1 = (i + 1) / (pts.length - 1);
    capsule(ctx, pts[i], pts[i + 1], baseR * (1 - t0) + tipR * t0, baseR * (1 - t1) + tipR * t1, color);
  }
}

function drawFourPointStar(ctx, x, y, r, color) {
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

function drawHaloArc(ctx, hx, hy, rollAngle, s, time, coat, isFront) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(rollAngle - 0.12 + Math.sin(time * 2.1) * 0.045);
  ctx.strokeStyle = isFront ? coat.halo : coat.haloBack;
  ctx.lineWidth = (isFront ? 1.8 : 1.45) * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (isFront) {
    ctx.ellipse(0, 0, 14 * s, 3.3 * s, 0, 0.08 * Math.PI, 0.92 * Math.PI);
  } else {
    ctx.ellipse(0, 0, 14 * s, 3.3 * s, 0, 1.05 * Math.PI, 1.95 * Math.PI);
  }
  ctx.stroke();

  const satAngle = time * 2.2;
  const sinA = Math.sin(satAngle);
  if ((isFront && sinA >= 0) || (!isFront && sinA < 0)) {
    drawFourPointStar(ctx, Math.cos(satAngle) * 14 * s, sinA * 3.3 * s, 3.8 * s, coat.haloStar);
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

function drawBowTie(ctx, proj, coat) {
  const s = proj.scale;
  const frontAmt = Math.sin(proj.yaw);
  if (frontAmt < 0.05) return;
  const bx = proj.chest.x * 0.55 + proj.neck.x * 0.45;
  const by = proj.chest.y * 0.52 + proj.neck.y * 0.48 + 4.5 * s;
  const w = 8.8 * s * Math.min(1, frontAmt * 1.15 + 0.35);
  const h = 4.8 * s;
  ctx.save();
  ctx.translate(bx, by);
  ctx.fillStyle = "#E84A5F";
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 1.45 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-w, -h);
  ctx.lineTo(-w, h);
  ctx.closePath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, -h);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = coat.halo === "#FFF038" ? "#FFF038" : "#FFCF56";
  ctx.beginPath();
  ctx.arc(0, 0, 2.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawScarf(ctx, proj, time) {
  const s = proj.scale;
  const nx = proj.chest.x * 0.48 + proj.neck.x * 0.52;
  const ny = proj.chest.y * 0.46 + proj.neck.y * 0.54 + 2.5 * s;
  const facing = Math.cos(proj.yaw);
  const sway = Math.sin(time * 4.2) * 2.4 * s;

  ctx.save();
  // 飄逸小圍巾尾端（偏向胸前或背側自然垂落）
  const tailDir = facing >= 0 ? -1 : 1;
  ctx.fillStyle = "#D63A4D";
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 1.3 * s;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(nx + tailDir * 3 * s, ny + 1 * s);
  ctx.quadraticCurveTo(nx + tailDir * 10 * s + sway * 0.5, ny + 9 * s, nx + tailDir * 12 * s + sway, ny + 16 * s);
  ctx.lineTo(nx + tailDir * 5 * s + sway, ny + 17.5 * s);
  ctx.quadraticCurveTo(nx + tailDir * 3 * s, ny + 9 * s, nx - tailDir * 1 * s, ny + 3 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 圍巾主圈＋暖金條紋裝飾
  ctx.fillStyle = "#E8485C";
  ctx.beginPath();
  ctx.ellipse(nx, ny, 12.8 * s, 5.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "#FFD166";
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.moveTo(nx - 6 * s, ny - 3.6 * s);
  ctx.lineTo(nx - 4.2 * s, ny + 3.6 * s);
  ctx.moveTo(nx + 4.2 * s, ny - 3.6 * s);
  ctx.lineTo(nx + 6 * s, ny + 3.6 * s);
  ctx.stroke();
  ctx.restore();
}

// 四視圖解剖分區來源座標（與 paintSystem.js 256×256 模板完全一致，將頭耳／軀幹四肢／尾巴獨立精準對位）
const VIEW_ZONE_RECTS = {
  front: {
    head: { sx: 68, sy: 18, sw: 120, sh: 124 },
    body: { sx: 64, sy: 120, sw: 128, sh: 106 },
    tail: { sx: 162, sy: 108, sw: 52, sh: 80 },
  },
  back: {
    head: { sx: 68, sy: 18, sw: 120, sh: 124 },
    body: { sx: 64, sy: 120, sw: 128, sh: 106 },
    // 避開背脊中線 (x=128)，只取右側捲尾區，避免背面中央圖案重覆投影到尾巴
    tail: { sx: 148, sy: 66, sw: 54, sh: 102 },
  },
  right: {
    head: { sx: 116, sy: 18, sw: 104, sh: 122 },
    body: { sx: 56, sy: 114, sw: 132, sh: 104 },
    tail: { sx: 26, sy: 54, sw: 60, sh: 104 },
  },
  left: {
    head: { sx: 36, sy: 18, sw: 104, sh: 122 },
    body: { sx: 68, sy: 114, sw: 132, sh: 104 },
    tail: { sx: 170, sy: 54, sw: 60, sh: 104 },
  },
};

function resolveFeatherRightHeavy(secId, blend, yaw) {
  if (secId === "front") return blend.horizontalBias >= 0;
  if (secId === "back") return blend.horizontalBias < 0;
  if (secId === "right") return Math.sin(yaw) < 0;
  return Math.sin(yaw) >= 0;
}

// 單一解剖分區之 360° 雙視圖羽化混合貼圖（支援全域座標或頭耳旋轉局部座標）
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

    // 依相鄰視角左右幾何方位施加柔和水平漸層羽化，確保跨 45° 交換主次視圖時方向連續零跳變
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
    targetCtx.drawImage(blendCanvasLocal, 0, 0);
    targetCtx.restore();
  }
}

// 2D 四視圖解剖錨定混合貼圖：將頭耳、軀幹四肢與尾巴分別精準貼合至 18 骨部位，徹底消除尾巴擺動偏移與跨角鬼影
function composePaintedSilhouette(off, paintDoc, L, proj, coat, earStyle, headFrame, facingDir, jawOpen, useSideCarvedMouth) {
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
  const blend = computeViewBlendWeights(proj.yaw);

  // 1. 尾巴分區
  tailX.clearRect(0, 0, size, size);
  drawTailRibbon(tailX, L.tail, s, proj.pose.tailPuff, coat.fur);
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
  const tPad = 10 * s;
  drawZonePainted(
    tailX,
    paintDoc,
    blend,
    "tail",
    {
      x: tMinX - tPad,
      y: tMinY - tPad,
      w: Math.max(20, tMaxX - tMinX + tPad * 2),
      h: Math.max(20, tMaxY - tMinY + tPad * 2),
    },
    size,
    proj,
    bc,
    bctx,
  );

  // 2. 軀幹與四肢分區（完全排除尾巴水平偏移，精準對齊左右側體與背脊中心）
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
      x: bMinX - 2 * s,
      y: bMinY - 2 * s,
      w: Math.max(24, bMaxX - bMinX + 4 * s),
      h: Math.max(24, bMaxY - bMinY + 4 * s),
    },
    size,
    proj,
    bc,
    bctx,
  );

  // 3. 頭部與雙耳分區（鎖定 L.head 旋轉局部座標，確保粉紅雙耳與額頭愛心 100% 精準對位）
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

  // 4. 依 3D 深度組裝三分區至 sctx（正面頭在前、背面尾巴與背脊在前，零遮擋穿幫）
  sctx.clearRect(0, 0, size, size);
  const layers = [
    { z: L.tail[2].depth - 2, canvas: tailC },
    { z: (L.pelvis.depth + L.chest.depth) * 0.5, canvas: bodyC },
    { z: L.head.depth + 2, canvas: headC },
  ];
  layers.sort((a, b) => a.z - b.z);
  for (const layer of layers) {
    sctx.drawImage(layer.canvas, 0, 0);
  }
}

function drawCosmicCat(
  ctx,
  proj,
  { coatName = "jerry_blue", appearance = null, paintDoc = null, showBones = false, hideShadow = false, time = 0, lookAngle = null } = {},
) {
  const coat = appearance ? resolveCoat(appearance) : resolveCoat(coatName);
  const effectiveCoatId = appearance?.coat ?? coatName;
  const faceStyle = appearance?.faceStyle ?? "star";
  const accessory = appearance?.accessory ?? "none";
  const earStyle = appearance?.earStyle ?? "classic";
  const materialId = appearance?.material ?? "plush";
  const materialStrength = appearance?.materialStrength ?? null;
  const usePaint = Boolean(paintDoc && paintDoc.hasCustomEdits && appearance?.paintEnabled !== false);
  const s = proj.scale;
  const roundness = proj.bodyRoundness || 1;
  const pawRadScale = proj.bodyType === "munchkin" ? 0.94 : 1;

  const off = ensureOffscreen(320);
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

  // --- Pass 1：離屏融合成 18 骨無縫有機剪影（自訂塗裝走解剖分區精準貼圖，預設走 8 款程序化斑紋） ---
  if (usePaint) {
    composePaintedSilhouette(off, paintDoc, L, proj, coat, earStyle, headFrame, facingDir, jawOpen, useSideCarvedMouth);
  } else {
    sctx.clearRect(0, 0, size, size);
    const parts = [
      { z: L.tail[2].depth - 2, draw: () => drawTailRibbon(sctx, L.tail, s, proj.pose.tailPuff, coat.fur) },
      { z: L.pawBL.depth, draw: () => capsule(sctx, L.hipBL, L.pawBL, (5.8 + plump * 1.4) * s * pawRadScale, 4.3 * s * pawRadScale, coat.fur) },
      { z: L.pawBR.depth, draw: () => capsule(sctx, L.hipBR, L.pawBR, (5.8 + plump * 1.4) * s * pawRadScale, 4.3 * s * pawRadScale, coat.fur) },
      { z: L.pelvis.depth, draw: () => capsule(sctx, L.pelvis, L.spine, (12.2 + plump * 3.0) * s * roundness, (11.5 + plump * 1.4) * s * roundness, coat.fur) },
      { z: L.chest.depth, draw: () => capsule(sctx, L.spine, L.chest, (11.5 + plump * 1.2) * s * roundness, (11.8 + plump * 0.6) * s * roundness, coat.fur) },
      { z: L.neck.depth, draw: () => capsule(sctx, L.chest, L.head, 9.8 * s * roundness, 9.6 * s, coat.fur) },
      { z: L.pawFL.depth, draw: () => capsule(sctx, L.shoulderFL, L.pawFL, 5.2 * s * pawRadScale, 4.1 * s * pawRadScale, coat.fur) },
      { z: L.pawFR.depth, draw: () => capsule(sctx, L.shoulderFR, L.pawFR, 5.2 * s * pawRadScale, 4.1 * s * pawRadScale, coat.fur) },
      {
        z: L.head.depth + 2,
        draw: () => {
          const showInnerEar = Math.sin(proj.yaw) > -0.1;
          drawPlushCatEar(sctx, L.head, L.earL, s, coat.fur, earStyle, showInnerEar ? coat.earInner : null);
          drawPlushCatEar(sctx, L.head, L.earR, s, coat.fur, earStyle, showInnerEar ? coat.earInner : null);
          sctx.fillStyle = coat.fur;
          sctx.save();
          sctx.translate(L.head.x, L.head.y);
          sctx.rotate(headFrame.rollAngle);
          sctx.beginPath();
          sctx.ellipse(0, 0, 18.8 * s, 15.6 * s, 0, 0, Math.PI * 2);
          sctx.fill();
          sctx.restore();
        },
      },
    ];
    parts.sort((a, b) => a.z - b.z);
    for (const part of parts) part.draw();

    if (useSideCarvedMouth) {
      carveSideMouth(sctx, L.head, headFrame.rollAngle, facingDir, jawOpen, s);
    }

    // 先為基礎毛色上色調體積高光（避免深色貓的 furRim 把賓士雪白口罩／白胸蓋灰），再疊 8 款斑紋
    sctx.save();
    sctx.globalCompositeOperation = "source-atop";
    sctx.globalAlpha = 0.85;
    const baseRimGrad = sctx.createRadialGradient(L.head.x - 5 * s, L.head.y - 13 * s, 3, L.chest.x, L.chest.y, 58 * s);
    baseRimGrad.addColorStop(0, coat.furRim);
    baseRimGrad.addColorStop(1, coat.furRimEnd);
    sctx.fillStyle = baseRimGrad;
    sctx.fillRect(0, 0, size, size);
    sctx.restore();

    drawCoatMarkings(sctx, L, proj, coat, s, time, projectLocal);
  }

  // 2 階賽璐珞柔光與底部體積陰影（改用純白微光，保護雪白斑紋與自訂亮色不發灰）
  sctx.save();
  sctx.globalCompositeOperation = "source-atop";
  sctx.globalAlpha = usePaint ? 0.35 : 0.22;
  const topSheen = sctx.createRadialGradient(L.head.x - 6 * s, L.head.y - 14 * s, 3, L.chest.x, L.chest.y, 56 * s);
  topSheen.addColorStop(0, "rgba(255, 255, 255, 0.85)");
  topSheen.addColorStop(1, "rgba(255, 255, 255, 0)");
  sctx.fillStyle = topSheen;
  sctx.fillRect(0, 0, size, size);

  if (coat.furShade) {
    sctx.globalAlpha = usePaint ? 0.55 : 0.85;
    const shadeGrad = sctx.createLinearGradient(0, L.spine.y - 2 * s, 0, cy + 8 * s);
    shadeGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
    shadeGrad.addColorStop(0.62, "rgba(0, 0, 0, 0)");
    shadeGrad.addColorStop(1, coat.furShade);
    sctx.fillStyle = shadeGrad;
    sctx.fillRect(0, 0, size, size);
  }
  sctx.restore();

  // ③ 5 種材質質感疊層（plush / velvet / stardust / knit / sticker）
  applyMaterialOverlay(sctx, { materialId, strength: materialStrength, L, proj, size, time });

  // --- Pass 2：零陰影合成 100% 銳利實心純白刀模貼紙圖層 ---
  mctx.clearRect(0, 0, size, size);
  mctx.drawImage(sc, 0, 0);
  mctx.globalCompositeOperation = "source-in";
  mctx.fillStyle = "#FFFFFF";
  mctx.fillRect(0, 0, size, size);
  mctx.globalCompositeOperation = "source-over";

  const stickerBorder = Math.max(3.4, 4.1 * s);
  stctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 16; i += 1) {
    const ang = (Math.PI * 2 * i) / 16;
    stctx.drawImage(mc, Math.cos(ang) * stickerBorder, Math.sin(ang) * stickerBorder);
  }
  stctx.drawImage(mc, 0, 0);

  const drawX = ox - cx;
  const drawY = oy - cy;

  ctx.save();
  if (!hideShadow) drawGroundShadow(ctx, proj, ox, oy);

  const haloOffset = headFrame.earDist + 8.5 * s + Math.sin(time * 3.1) * 1.3 * s;
  const haloX = proj.head.x + headFrame.upX * haloOffset;
  const haloY = proj.head.y + headFrame.upY * haloOffset;
  if (accessory === "halo") {
    drawHaloArc(ctx, haloX, haloY, headFrame.rollAngle, s, time, coat, false);
  }

  // --- Pass 3：單次繪製純白刀模貼紙＋乾淨薄外陰影 ---
  ctx.save();
  ctx.shadowColor = "rgba(15, 27, 56, 0.18)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.drawImage(stc, drawX, drawY);
  ctx.restore();

  if (coat.innerStroke) {
    mctx.clearRect(0, 0, size, size);
    mctx.drawImage(sc, 0, 0);
    mctx.globalCompositeOperation = "source-in";
    mctx.fillStyle = coat.innerStroke;
    mctx.fillRect(0, 0, size, size);
    mctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 8; i += 1) {
      const ang = (Math.PI * 2 * i) / 8;
      ctx.drawImage(mc, drawX + Math.cos(ang) * 1.3, drawY + Math.sin(ang) * 1.3);
    }
  }

  ctx.globalAlpha = showBones ? 0.84 : 1;
  ctx.drawImage(sc, drawX, drawY);
  ctx.globalAlpha = 1;

  if (effectiveCoatId === "cosmic_black" || effectiveCoatId === "cosmic" || materialId === "stardust") {
    const tip = proj.tail[proj.tail.length - 1];
    drawFourPointStar(ctx, tip.x, tip.y, 3.8 * s, coat.haloStar);
  }

  // --- 3D 鎖臉五官（雙眼、小粉鼻、腮紅、小嘴） ---
  const head3 = proj.pose.head;
  const eyeXOff = useSideCarvedMouth ? 11.8 : 14.2;
  const eyeLift = useSideCarvedMouth ? -3.8 : 0.2;
  const eyeL3 = { x: head3.x + eyeXOff, y: head3.y + eyeLift, z: -6.2 };
  const eyeR3 = { x: head3.x + eyeXOff, y: head3.y + eyeLift, z: 6.2 };
  const mouth3 = { x: head3.x + 12.2, y: head3.y + 5.0, z: 0 };
  const eyeLP = proj.projectPoint(eyeL3);
  const eyeRP = proj.projectPoint(eyeR3);
  const mouthP = proj.projectPoint(mouth3);

  const eyeLVis = eyeLP.depth >= proj.head.depth - 0.5;
  const eyeRVis = eyeRP.depth >= proj.head.depth - 0.5;
  let faceRoll = headFrame.rollAngle;
  if (eyeLVis && eyeRVis && Math.hypot(eyeLP.x - eyeRP.x, eyeLP.y - eyeRP.y) > 4 * s) {
    faceRoll = Math.atan2(eyeLP.y - eyeRP.y, eyeLP.x - eyeRP.x);
  }

  const isCosmicRingEye = coat.id === "cosmic_black";
  const drawEye = (ep, visible) => {
    if (!visible) return;
    const vis = Math.min(1, Math.max(0.38, (ep.depth - proj.head.depth + 2.5) / 14));
    const em = proj.pose.eyeMode;
    const wearsVisor = em === "glasses";
    const wearsShades = accessory === "glasses" && !wearsVisor;
    const isSurprised = em === "wide" || em === "fierce";
    const rx = (isSurprised ? 4.6 : 3.9) * s * vis;
    const ry = (isSurprised ? 5.5 : 5.0) * s;

    ctx.save();
    ctx.translate(ep.x, ep.y);
    ctx.rotate(faceRoll);

    if (faceStyle === "ditto") {
      if (em === "sleep" || em === "blink") {
        ctx.strokeStyle = coat.eyeStroke;
        ctx.lineWidth = 1.65 * s;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-2.4 * s * vis, 0);
        ctx.lineTo(2.4 * s * vis, 0);
        ctx.stroke();
      } else {
        ctx.fillStyle = isCosmicRingEye ? coat.eyeSolid : coat.pupil;
        ctx.beginPath();
        ctx.arc(0, 0, 2.05 * s * Math.max(0.65, vis), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (em === "blink" || em === "sleep") {
      ctx.strokeStyle = isCosmicRingEye ? coat.eyeStroke : coat.pupil;
      ctx.lineWidth = 1.85 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-3.4 * s * vis, 0.2 * s);
      ctx.quadraticCurveTo(0, 3.2 * s, 3.4 * s * vis, 0.2 * s);
      ctx.stroke();
    } else if (em === "happy") {
      ctx.strokeStyle = isCosmicRingEye ? coat.eyeStroke : coat.pupil;
      ctx.lineWidth = 1.85 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-3.5 * s * vis, 1.4 * s);
      ctx.quadraticCurveTo(0, -2.5 * s, 3.5 * s * vis, 1.4 * s);
      ctx.stroke();
    } else if (em === "dizzy") {
      ctx.strokeStyle = isCosmicRingEye ? coat.eyeStroke : coat.pupil;
      ctx.lineWidth = 1.7 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 3.8 * s * vis, time * 8, time * 8 + Math.PI * 1.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 1.7 * s * vis, -time * 8, -time * 8 + Math.PI * 1.5);
      ctx.stroke();
    } else {
      const lx = lookAngle !== null ? Math.cos(lookAngle - faceRoll) * 1.1 * s : 0;
      const ly = lookAngle !== null ? Math.sin(lookAngle - faceRoll) * 1.0 * s : 0;

      if (isCosmicRingEye && !isSurprised) {
        ctx.save();
        ctx.shadowColor = coat.eyeGlow;
        ctx.shadowBlur = 4.5 * s;
        ctx.fillStyle = coat.eyeFill;
        ctx.strokeStyle = coat.eyeStroke;
        ctx.lineWidth = 1.95 * s;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = coat.eyeStroke;
        ctx.beginPath();
        ctx.arc(lx * 0.8 + 0.4 * s * vis, ly * 0.8 - 1.3 * s, 1.05 * s, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 擬真寶石貓眼（琥珀金／翠綠／冰藍／柔藍）：實心虹膜＋垂直微橢圓瞳孔＋雙高光點
        ctx.save();
        ctx.shadowColor = coat.eyeGlow;
        ctx.shadowBlur = 3.5 * s;
        ctx.fillStyle = coat.eyeSolid;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = "rgba(18, 22, 34, 0.45)";
        ctx.lineWidth = 0.85 * s;
        ctx.stroke();

        ctx.fillStyle = coat.pupil;
        ctx.beginPath();
        ctx.ellipse(lx * 0.55, ly * 0.5, (isSurprised ? 1.85 : 1.55) * s * vis, (isSurprised ? 2.8 : 2.55) * s, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(lx * 0.35 - 0.9 * s * vis, ly * 0.35 - 1.75 * s, 1.25 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(lx * 0.35 + 0.85 * s * vis, ly * 0.35 + 1.45 * s, 0.55 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (wearsVisor) {
      ctx.strokeStyle = "#38BDF8";
      ctx.lineWidth = 1.9 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx + 2.4 * s * vis, ry + 1.8 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (wearsShades) {
      // 酷墨鏡鏡片（深墨灰漸層＋斜切反光高光＋精緻白框邊）
      const sw = (rx + 2.2 * s) * Math.max(0.75, vis);
      const sh = ry + 1.2 * s;
      ctx.fillStyle = "rgba(15, 20, 32, 0.92)";
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.15 * s;
      ctx.beginPath();
      ctx.roundRect(-sw, -sh * 0.82, sw * 2, sh * 1.68, 2.8 * s);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 1.1 * s;
      ctx.beginPath();
      ctx.moveTo(-sw * 0.52, -sh * 0.52);
      ctx.lineTo(-sw * 0.1, sh * 0.42);
      ctx.stroke();
    }
    ctx.restore();
  };

  drawEye(eyeLP, eyeLVis);
  drawEye(eyeRP, eyeRVis);

  // 眼鏡／酷墨鏡鼻樑橫桿
  if ((proj.pose.eyeMode === "glasses" || accessory === "glasses") && eyeLVis && eyeRVis) {
    ctx.strokeStyle = proj.pose.eyeMode === "glasses" ? "#38BDF8" : "#1B2233";
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.moveTo((eyeLP.x + eyeRP.x) * 0.5 - 2.4 * s, (eyeLP.y + eyeRP.y) * 0.5);
    ctx.lineTo((eyeLP.x + eyeRP.x) * 0.5 + 2.4 * s, (eyeLP.y + eyeRP.y) * 0.5);
    ctx.stroke();
  }

  // 可愛小粉鼻／立體貓鼻頭（非豆豆眼且正面朝向時顯示）
  if (faceStyle !== "ditto" && !isCosmicRingEye && !useSideCarvedMouth && coat.nose && eyeLVis && eyeRVis) {
    const downX = -Math.sin(faceRoll);
    const downY = Math.cos(faceRoll);
    const nx = (eyeLP.x + eyeRP.x) * 0.5 + downX * 2.5 * s;
    const ny = (eyeLP.y + eyeRP.y) * 0.5 + downY * 2.5 * s;
    ctx.save();
    ctx.translate(nx, ny);
    ctx.rotate(faceRoll);
    ctx.fillStyle = coat.nose;
    ctx.beginPath();
    ctx.moveTo(-1.8 * s, -0.7 * s);
    ctx.lineTo(1.8 * s, -0.7 * s);
    ctx.quadraticCurveTo(0, 1.8 * s, -1.8 * s, -0.7 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (proj.pose.blush && coat.blush && eyeLVis && eyeRVis) {
    const downX = -Math.sin(faceRoll);
    const downY = Math.cos(faceRoll);
    const rightX = Math.cos(faceRoll);
    const rightY = Math.sin(faceRoll);
    ctx.save();
    ctx.fillStyle = coat.blush;
    for (const [ep, dir] of [[eyeLP, -1], [eyeRP, 1]]) {
      ctx.save();
      ctx.translate(ep.x + rightX * dir * 3.8 * s + downX * 3.6 * s, ep.y + rightY * dir * 3.8 * s + downY * 3.6 * s);
      ctx.rotate(faceRoll);
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.0 * s, 1.65 * s, 0, 0, Math.PI * 2);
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

  const showDittoMouth = faceStyle === "ditto" && !useSideCarvedMouth && mouthP.depth >= proj.head.depth + 0.5;
  if (showDittoMouth || (!useSideCarvedMouth && mouthP.depth >= proj.head.depth + 0.8 && proj.pose.mouthMode !== "closed")) {
    const mm = proj.pose.mouthMode;
    const mVis = Math.min(1, Math.max(0.38, (mouthP.depth - proj.head.depth + 1.5) / 14));
    let mx = mouthP.x;
    let my = mouthP.y;
    if (eyeLVis && eyeRVis) {
      const downX = -Math.sin(faceRoll);
      const downY = Math.cos(faceRoll);
      mx = (eyeLP.x + eyeRP.x) * 0.5 + downX * 4.7 * s;
      my = (eyeLP.y + eyeRP.y) * 0.5 + downY * 4.7 * s;
    } else {
      mx = proj.head.x + (mouthP.x - proj.head.x) * 0.78;
      my = mouthP.y + 0.8 * s;
    }

    const mouthStroke = isCosmicRingEye ? coat.eyeStroke : coat.pupil;
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(faceRoll);

    if (showDittoMouth) {
      ctx.strokeStyle = mouthStroke;
      ctx.lineWidth = 1.55 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4.6 * s * mVis, -0.5 * s);
      ctx.quadraticCurveTo(0, 2.7 * s, 4.6 * s * mVis, -0.5 * s);
      ctx.stroke();
    } else if (mm === "yawn") {
      ctx.fillStyle = coat.mouthDark;
      ctx.beginPath();
      ctx.ellipse(0, 1.8 * s, 3.2 * s * mVis, 4.0 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = coat.mouthFill;
      ctx.beginPath();
      ctx.ellipse(0, 3.1 * s, 1.9 * s * mVis, 1.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mm === "meow") {
      ctx.fillStyle = coat.mouthDark;
      ctx.beginPath();
      ctx.ellipse(0, 1.8 * s, 1.9 * s * mVis, 1.55 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = coat.mouthFill;
      ctx.beginPath();
      ctx.ellipse(0, 2.25 * s, 1.2 * s * mVis, 0.8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      drawCatW(ctx, 3.6 * s * mVis, 1.8 * s, mouthStroke, 1.35 * s);
    } else if (mm === "chomp") {
      ctx.fillStyle = coat.mouthDark;
      ctx.beginPath();
      ctx.ellipse(0, 1.6 * s, 2.9 * s * mVis, 2.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      for (const side of [-1, 1]) {
        const fx = side * 1.4 * s * mVis;
        ctx.beginPath();
        ctx.moveTo(fx - 0.7 * s * mVis, 0.1 * s);
        ctx.lineTo(fx + 0.7 * s * mVis, 0.1 * s);
        ctx.lineTo(fx, 1.8 * s);
        ctx.closePath();
        ctx.fill();
      }
      drawCatW(ctx, 3.7 * s * mVis, 1.5 * s, mouthStroke, 1.35 * s);
    } else if (mm === "gasp") {
      ctx.strokeStyle = mouthStroke;
      ctx.fillStyle = coat.mouthDark;
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0.8 * s, 1.35 * s * mVis, 1.65 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mm === "smile") {
      drawCatW(ctx, 3.6 * s * mVis, 1.85 * s, mouthStroke, 1.4 * s);
    }
    ctx.restore();
  }

  if (accessory === "halo") {
    drawHaloArc(ctx, haloX, haloY, headFrame.rollAngle, s, time, coat, true);
  } else if (accessory === "bow") {
    drawBowTie(ctx, proj, coat);
  } else if (accessory === "scarf") {
    drawScarf(ctx, proj, time);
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

function drawCatBubbleAndParticles(ctx, cat, proj) {
  if (cat.meowTimer > 0 && cat.meowBubble) {
    ctx.save();
    ctx.font = "700 11.5px system-ui, sans-serif";
    const tw = ctx.measureText(cat.meowBubble).width + 18;
    const hf = computeHeadFrame(proj);
    const bubbleOffset = hf.earDist + 30 * proj.scale;
    const topX = proj.head.x + hf.upX * bubbleOffset;
    const topY = proj.head.y + hf.upY * bubbleOffset;
    const bx = Math.max(tw * 0.5 + 8, Math.min(cat.w - tw * 0.5 - 8, topX));
    const by = Math.max(24, Math.min(topY, proj.head.y - 48 * proj.scale));
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#0F1B38";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(bx - tw / 2, by - 12, tw, 24, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#0F1B38";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(cat.meowBubble, bx, by);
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
  drawCatBubbleAndParticles(ctx, cat, proj);

  ctx.restore();
  return proj;
}

__exp["COATS"] = COATS;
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
"src/core/companionRuntime.js": function (__exp, __req) {
// 管什麼：全網頁極輕浮層運行大腦（單層 pointer-events:none Canvas、追滑鼠／嚕頭／道具召喚／安靜與活潑模式／視訊會議自動隱身）。
// 誰呼叫：Chrome 擴充 content script、網頁體驗頁與 tests/core.test.mjs。
// 關鍵數值：OVERLAY_Z_INDEX（2147483640）、DEFAULT_HIDDEN_DOMAINS（Meet/Teams/Zoom/Webex）、SCALE_RANGE（0.65–1.35）。

const { CLIP_MAP } = __req("src/core/clips.js");
const { createDefaultAppearance, normalizeAppearance } = __req("src/core/coats.js");
const { createCatState, interactBoxAt, projectPose, resizeStage, setPointer, stepCat, triggerAction } = __req("src/core/rig.js");
const { applyBoxInteriorClip, drawBoxBack, drawBoxFront, drawButterfly, drawCatBubbleAndParticles, drawCosmicCat, drawYarn, isCatInsideBoxLayer } = __req("src/core/renderer.js");

const OVERLAY_Z_INDEX = 2147483640;
const SCALE_MIN = 0.65;
const SCALE_MAX = 1.35;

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

// 建立可掛載於任意網頁的極輕量單層 Canvas 浮層控制器
function createCompanionOverlay(options = {}) {
  const initialAppearance = normalizeAppearance(options.appearance ?? createDefaultAppearance());
  let appearance = { ...initialAppearance };
  let paintDoc = options.paintDoc ?? null;
  let enabled = options.enabled !== false;
  let showBones = Boolean(options.showBones);
  let extraHiddenDomains = Array.isArray(options.hiddenDomains) ? [...options.hiddenDomains] : [];
  let autoHideOnMeeting = options.autoHideOnMeeting !== false;
  const baseScale = Number(options.baseScale) || 0.94;
  const enableHotkeys = options.enableHotkeys !== false;
  const onToggleEnabled = typeof options.onToggleEnabled === "function" ? options.onToggleEnabled : null;

  const isAutoHiddenNow = () => {
    if (!autoHideOnMeeting || typeof window === "undefined") return false;
    return shouldAutoHideForHost(window.location?.hostname || window.location?.href, extraHiddenDomains);
  };

  let mounted = false;
  let canvas = null;
  let ctx = null;
  let cat = null;
  let rafId = 0;
  let lastNow = 0;
  let lastCatClickAt = 0;
  let yarnCleanupTimer = null;

  const applyCanvasStyle = (el) => {
    el.style.position = "fixed";
    el.style.inset = "0";
    el.style.width = "100vw";
    el.style.height = "100vh";
    el.style.pointerEvents = "none";
    el.style.zIndex = String(OVERLAY_Z_INDEX);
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
    const proj = projectPose(
      cat.clip,
      u,
      cat.yaw,
      cat.x,
      cat.y,
      baseScale * appearance.scale,
      cat.sx,
      cat.sy,
      cat.extraAirY,
      appearance.bodyType,
    );

    drawYarn(ctx, cat.yarn);
    const behindFront = isCatInsideBoxLayer(cat);
    if (cat.box) drawBoxBack(ctx, cat.box);
    if (cat.box && !behindFront) drawBoxFront(ctx, cat.box, appearance, false);

    const lookTarget = cat.butterfly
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
    });
    ctx.restore();

    if (cat.box && behindFront) drawBoxFront(ctx, cat.box, appearance, Boolean(cat.inBox));
    drawButterfly(ctx, cat.butterfly, cat.time);
    drawCatBubbleAndParticles(ctx, cat, proj);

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
      if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const isPointNearCat = (x, y) => {
    if (!cat) return false;
    const hitR = 46 * appearance.scale;
    return Math.hypot(x - cat.x, y - (cat.y - 30 * appearance.scale)) <= hitR;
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

  const onPointerMove = (e) => {
    if (!cat || !shouldRender()) return;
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
    if (e.button !== 0) return;
    if (interactBoxAt(cat, e.clientX, e.clientY)) return;
    if (isPointNearCat(e.clientX, e.clientY)) {
      const now = Date.now();
      if (now - lastCatClickAt < 450) {
        // 連點兩下貓咪輪流召喚紙箱／蝴蝶／毛線球
        const cycle = ["box", "butterfly", "yarn"];
        const nextToy = cycle[Math.floor(cat.time) % cycle.length];
        summonToy(nextToy);
      } else {
        triggerAction(cat, "purrTurn");
      }
      lastCatClickAt = now;
    }
  };

  const onKeyDown = (e) => {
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
      window.addEventListener("keydown", onKeyDown);
      document.addEventListener("visibilitychange", onVisibilityChange);

      ensureLoop();
      return api;
    },

    destroy() {
      if (!mounted) return;
      mounted = false;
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
        window.removeEventListener("keydown", onKeyDown);
      }
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
      if (canvas && canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
      canvas = null;
      ctx = null;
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

    setHiddenDomains(domains = []) {
      extraHiddenDomains = Array.isArray(domains) ? [...domains] : [];
      ensureLoop();
    },

    setAutoHideOnMeeting(next) {
      autoHideOnMeeting = Boolean(next);
      ensureLoop();
    },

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
        appearance: { ...appearance },
        clip: cat?.clip ?? "idle",
      };
    },
  };

  return api;
}

__exp["OVERLAY_Z_INDEX"] = OVERLAY_Z_INDEX;
__exp["SCALE_MIN"] = SCALE_MIN;
__exp["SCALE_MAX"] = SCALE_MAX;
__exp["DEFAULT_HIDDEN_DOMAINS"] = DEFAULT_HIDDEN_DOMAINS;
__exp["extractHostname"] = extractHostname;
__exp["shouldAutoHideForHost"] = shouldAutoHideForHost;
__exp["clampCompanionScale"] = clampCompanionScale;
__exp["createCompanionOverlay"] = createCompanionOverlay;

},
"src/shared/storageAdapter.js": function (__exp, __req) {
// 管什麼：跨環境統一本機儲存層（擴充走 chrome.storage.local 跨分頁即時同步，網頁版走 localStorage＋同頁事件匯流排）。
// 誰呼叫：popup.js、content.js、studioApp.js、webApp.js 與自動化測試。
// 關鍵數值：MAX_SLOTS（6 個自訂貓咪槽位）、STORAGE_KEY / COMMAND_KEY（免 tabs 權限派送玩具指令）。

const { createDefaultAppearance, normalizeAppearance } = __req("src/core/coats.js");
const { clampCompanionScale, extractHostname } = __req("src/core/companionRuntime.js");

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
    material: src.material ?? src.materialId ?? "plush",
    materialStrength: src.materialStrength ?? 0.72,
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
    moodMode: "lively",
    scale: 1.0,
    appearance: {
      ...base,
      coat: "jerry_blue",
      bodyType: "munchkin",
      material: "plush",
      materialStrength: 0.72,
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
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    svg.appendChild(el);
  }
  return svg;
}

__exp["createIcon"] = createIcon;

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
// 管什麼：工作室中欄 512×512 2D 四視圖繪圖畫布元件（滑順連筆、即時筆刷圓環、對稱軸導線、部位懸停提示與節流同步）。
// 誰呼叫：studioApp.js。
// 關鍵數值：DISPLAY_SIZE（512）、底層 PAINT_SIZE（256）、LIVE_SYNC_INTERVAL_MS（40ms 節流同步右側 360° 貓）。

const { PAINT_SIZE, drawTemplateOverlay } = __req("src/core/paintSystem.js");

const DISPLAY_SIZE = 512;
const LIVE_SYNC_INTERVAL_MS = 40;

const REGION_LABELS_ZH = {
  outside: "輪廓外",
  head: "頭部",
  earL: "左耳",
  earR: "右耳",
  body: "身體",
  tail: "尾巴",
  frontLegs: "前腳",
  backLegs: "後腳",
};

function createCheckerPattern(ctx) {
  const tile = document.createElement("canvas");
  tile.width = 24;
  tile.height = 24;
  const tctx = tile.getContext("2d");
  if (!tctx) return null;
  tctx.fillStyle = "#F4EFE6";
  tctx.fillRect(0, 0, 24, 24);
  tctx.fillStyle = "#EAE2D6";
  tctx.fillRect(0, 0, 12, 12);
  tctx.fillRect(12, 12, 12, 12);
  return ctx.createPattern(tile, "repeat");
}

// 正面視圖疊加極淡眼鼻定位輔助記號，讓使用者畫臉頰、眼罩與賓士倒 V 口罩有精準參照
function drawFaceLandmarks(ctx, viewId, displaySize) {
  if (viewId !== "front") return;
  const k = displaySize / PAINT_SIZE;
  ctx.save();
  ctx.strokeStyle = "rgba(31, 29, 36, 0.22)";
  ctx.fillStyle = "rgba(31, 29, 36, 0.18)";
  ctx.lineWidth = 1.1;
  ctx.setLineDash([3, 3]);
  // 雙眼定位參考橢圓
  ctx.beginPath();
  ctx.ellipse(106 * k, 92 * k, 9.5 * k, 11.5 * k, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(150 * k, 92 * k, 9.5 * k, 11.5 * k, 0, 0, Math.PI * 2);
  ctx.stroke();
  // 鼻尖中心參考點
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(128 * k, 102 * k, 2.2 * k, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function createPaintCanvasView(canvas, {
  paintDoc,
  getToolState,
  onStrokeLive = null,
  onStrokeCommit = null,
  onColorPicked = null,
  onHoverRegion = null,
} = {}) {
  canvas.width = DISPLAY_SIZE;
  canvas.height = DISPLAY_SIZE;
  const ctx = canvas.getContext("2d");
  const checker = ctx ? createCheckerPattern(ctx) : null;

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

    // 1. 溫潤紙感棋盤格底（不刺眼，純白毛色也一清二楚）
    if (checker) {
      ctx.fillStyle = checker;
      ctx.fillRect(0, 0, DISPLAY_SIZE, DISPLAY_SIZE);
    }

    // 2. 繪製目前 2D 視圖的實際像素層
    const editCanvas = paintDoc.getViewCanvas(activeView, "edit");
    if (editCanvas) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(editCanvas, 0, 0, DISPLAY_SIZE, DISPLAY_SIZE);
      ctx.restore();
    }

    // 3. 貓咪線稿與部位分隔導引線
    if (st.showGuides) {
      drawTemplateOverlay(ctx, activeView, DISPLAY_SIZE, {
        showRegions: true,
        strokeColor: "rgba(31, 29, 36, 0.42)",
      });
      drawFaceLandmarks(ctx, activeView, DISPLAY_SIZE);
    }

    // 4. 開啟左右鏡像對稱時，顯示中軸細線
    if (st.mirror) {
      ctx.save();
      ctx.strokeStyle = "rgba(43, 92, 230, 0.48)";
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(DISPLAY_SIZE * 0.5, 14);
      ctx.lineTo(DISPLAY_SIZE * 0.5, DISPLAY_SIZE - 14);
      ctx.stroke();
      ctx.restore();
    }

    // 5. 滑鼠即時筆刷虛線圓環（黑白雙層描邊，黑貓白貓上皆清楚可見）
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
          ctx.strokeStyle = "rgba(31, 29, 36, 0.85)";
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        };
        drawRing(hx, hy, 1);
        if (st.mirror) {
          drawRing(DISPLAY_SIZE - hx, hy, 0.45);
        }
      } else {
        // 吸管／油漆桶精準十字準星
        ctx.save();
        ctx.strokeStyle = "rgba(31, 29, 36, 0.85)";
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
      label: REGION_LABELS_ZH[sample.region] || "輪廓外",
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

    // 開始連續筆觸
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
    // 印章筆每點蓋一次，避免拖曳糊成一長條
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
// 管什麼：工作室右欄 360° 互動活貓轉盤舞台（滑鼠拖曳水平旋轉 0°–360°、自動慢轉、8 方向快切、6 動作試演、貼紙 PNG 匯出）。
// 誰呼叫：studioApp.js。
// 關鍵數值：VIEW_YAWS（四視圖預設正對角度）、BASE_STAGE_SCALE（1.62，聚焦展示毛紋與材質）。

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
  // 對應視覺方位（90°=正面、0°=右面、180°=左面、270°=背面）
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
  const cat = createCatState(360, 240, {
    bodyType: getAppearance().bodyType || "munchkin",
    moodMode: "lively",
    withYarn: false,
    autoIdle: false,
  });

  let stageW = 360;
  let stageH = 240;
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
    const w = Math.max(240, Math.round(rect.width || 340));
    const h = Math.max(210, Math.round(rect.height || 236));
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
      targetYaw = normalizeAngle(targetYaw + dt * 0.9);
    }

    ctx.clearRect(0, 0, stageW, stageH);

    // 柔和地面底座聚光（不搶色、幫淺色貓咪建立真實站地感）
    ctx.save();
    ctx.translate(stageW * 0.5, stageH * 0.8);
    ctx.scale(1, 0.28);
    const spot = ctx.createRadialGradient(0, 0, 12, 0, 0, 108);
    spot.addColorStop(0, "rgba(31, 29, 36, 0.08)");
    spot.addColorStop(0.7, "rgba(31, 29, 36, 0.03)");
    spot.addColorStop(1, "rgba(31, 29, 36, 0)");
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.arc(0, 0, 108, 0, TAU);
    ctx.fill();
    ctx.restore();

    const baseScale = 1.62;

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
        baseScale * 0.84,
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
      // 定點原地 360° 轉盤：以接地底座中心 (w*0.5, h*0.78) 穩定旋轉
      currentYaw = dragging ? targetYaw : lerpAngle(currentYaw, targetYaw, Math.min(1, dt * 11));
      cat.time += dt;
      cat.clipTime += dt * getClipCadence(activeAction, appearance.bodyType);
      cat.x = stageW * 0.5;
      cat.y = stageH * 0.78;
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

  // 水平滑鼠／觸控拖曳旋轉 0°–360°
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
    // 往右拖往順時針翻轉貓身，符合直覺 3D 轉盤手感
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
    setYaw(rad) {
      if (mode === "prop") api.setAction("idle");
      targetYaw = normalizeAngle(rad);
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
            boxScale: 0.78,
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
__exp["renderStickerPngDataUrl"] = renderStickerPngDataUrl;

},
"src/studio/studioApp.js": function (__exp, __req) {
// 管什麼：專業 2D 四視圖＋360° 活貓塗裝工作室主控制器（擴充 studio.html 與獨立網頁版 100% 共用同一份元件）。
// 誰呼叫：studioEntry.js（擴充獨立頁）與 webApp.js（免安裝網頁試玩頁）。
// 關鍵數值：三欄佈局（左畫筆調色／中 2D 四視圖畫布／右 360° 活貓與材質槽位）、支援 Ctrl+Z/Y 與 [ / ] 快捷鍵。

const { ACCESSORIES, COATS, COAT_LIST, EAR_STYLES, FACE_STYLES } = __req("src/core/coats.js");
const { MATERIAL_LIST } = __req("src/core/materials.js");
const { MAX_HISTORY, PaintDocument } = __req("src/core/paintSystem.js");
const { MAX_SLOTS, deleteSlot, exportRecipeBundle, importRecipeBundle, loadState, saveSlot, saveState } = __req("src/shared/storageAdapter.js");
const { createColorPicker } = __req("src/studio/colorPicker.js");
const { createIcon } = __req("src/studio/icons.js");
const { createPaintCanvasView } = __req("src/studio/paintCanvasView.js");
const { PREVIEW_DIRS, createPreviewStage360, renderStickerPngDataUrl } = __req("src/studio/previewStage360.js");

const VIEW_TABS = [
  { id: "front", label: "正面" },
  { id: "left", label: "左面" },
  { id: "right", label: "右面" },
  { id: "back", label: "背面" },
];

const BRUSHES = [
  { id: "fur", label: "毛絨筆", icon: "fur" },
  { id: "airbrush", label: "噴槍", icon: "airbrush" },
  { id: "solid", label: "色塊", icon: "solid" },
  { id: "tabby", label: "虎斑紋", icon: "tabby" },
  { id: "stamp", label: "印章", icon: "stamp" },
  { id: "eraser", label: "橡皮擦", icon: "eraser" },
];

const STAMPS = [
  { id: "heart", label: "愛心", icon: "heart" },
  { id: "star", label: "星星", icon: "star" },
  { id: "paw", label: "肉球", icon: "paw" },
  { id: "moon", label: "月亮", icon: "moon" },
  { id: "fish", label: "小魚", icon: "fish" },
];

const PREVIEW_ACTIONS = [
  { id: "idle", label: "待機" },
  { id: "run", label: "小跑" },
  { id: "sit", label: "坐下" },
  { id: "loaf", label: "貓咪麵包" },
  { id: "box", label: "鑽紙箱" },
  { id: "butterfly", label: "撲蝴蝶" },
];

const EAR_LABELS = { classic: "經典", plump: "圓潤", tall: "尖長" };
const FACE_LABELS = { star: "亮眼", ditto: "豆豆眼" };
const ACC_LABELS = { none: "無", bow: "小領結", glasses: "墨鏡", halo: "土星環", scarf: "小圍巾" };
const MAT_SHORT_LABELS = {
  plush: "短毛絨",
  velvet: "絲絨光",
  stardust: "星塵粉",
  knit: "毛線織",
  sticker: "純貼紙",
};

function el(tag, className = "", text = null) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== null) node.textContent = text;
  return node;
}

function makeIconBtn({ icon, label, title = "", className = "st-btn", pressed = false, onClick }) {
  const btn = el("button", className);
  btn.type = "button";
  if (title) btn.title = title;
  if (pressed) btn.setAttribute("aria-pressed", "true");
  if (icon) btn.appendChild(createIcon(icon, 15, "st-ico"));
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
    syncPreviewAngle: true,
  };

  let activeView = "front";
  let activePreviewAction = "idle";
  let statusResetTimer = null;

  container.replaceChildren();
  const root = el("div", `studio-shell studio-shell--${mode}`);

  // ===== 頂部極簡工作列（只在獨立擴充頁顯示完整標題列，網頁內嵌時保持輕量） =====
  const topbar = el("header", "st-topbar");
  const topLeft = el("div", "st-topbar-left");
  const brandTitle = el("h1", "st-brand-title", "貓咪塗裝工作室");
  const brandBadge = el("span", "st-brand-meta", mode === "extension" ? "四視圖 2D 畫板 · 360° 即時預覽" : "畫完即套用到本頁活貓");
  topLeft.append(brandTitle, brandBadge);

  const topRight = el("div", "st-topbar-right");
  const statusHint = el("span", "st-status-pill");
  statusHint.setAttribute("role", "status");
  statusHint.setAttribute("aria-live", "polite");
  const shortcutHint = el("span", "st-kbd-hint", "Ctrl+Z 復原  [ / ] 調筆刷");
  topRight.append(statusHint, shortcutHint);
  topbar.append(topLeft, topRight);

  const showStatus = (msg, tone = "ok") => {
    statusHint.textContent = msg;
    statusHint.className = `st-status-pill is-visible is-${tone}`;
    if (statusResetTimer) clearTimeout(statusResetTimer);
    statusResetTimer = setTimeout(() => {
      statusHint.classList.remove("is-visible");
    }, 2800);
  };

  // ===== 主三欄網格 =====
  const grid = el("div", "st-grid");

  // ---------- 左欄：畫筆、繪圖輔助、筆刷參數、調色盤 ----------
  const leftCol = el("aside", "st-panel st-col-left");
  leftCol.setAttribute("aria-label", "繪圖工具與調色盤");

  // 1. 6 種畫筆
  const brushSec = el("section", "st-group");
  brushSec.appendChild(el("div", "st-group-title", "畫筆工具"));
  const brushGrid = el("div", "st-brush-grid");
  const brushBtnMap = new Map();
  for (const b of BRUSHES) {
    const btn = makeIconBtn({
      icon: b.icon,
      label: b.label,
      className: "st-tool-btn",
      onClick: () => {
        toolState.tool = "brush";
        toolState.brush = b.id;
        syncToolButtons();
      },
    });
    brushBtnMap.set(b.id, btn);
    brushGrid.appendChild(btn);
  }
  brushSec.appendChild(brushGrid);

  // 印章子列（選中印章筆時原地展開）
  const stampRow = el("div", "st-sub-bar is-hidden");
  const stampBtnMap = new Map();
  for (const st of STAMPS) {
    const btn = makeIconBtn({
      icon: st.icon,
      label: st.label,
      className: "st-chip-btn",
      onClick: () => {
        toolState.stampId = st.id;
        syncToolButtons();
      },
    });
    stampBtnMap.set(st.id, btn);
    stampRow.appendChild(btn);
  }
  brushSec.appendChild(stampRow);

  // 2. 輔助工具（油漆桶 / 吸管 / 鏡像 / 鎖輪廓 / 線稿）
  const auxSec = el("section", "st-group");
  auxSec.appendChild(el("div", "st-group-title", "繪圖輔助"));
  const auxGrid = el("div", "st-aux-grid");
  const bucketBtn = makeIconBtn({
    icon: "bucket",
    label: "油漆桶",
    title: "油漆桶填色 (G)",
    className: "st-tool-btn",
    onClick: () => {
      toolState.tool = toolState.tool === "bucket" ? "brush" : "bucket";
      syncToolButtons();
    },
  });
  const eyedropperBtn = makeIconBtn({
    icon: "eyedropper",
    label: "吸管",
    title: "吸取畫布顏色 (I)",
    className: "st-tool-btn",
    onClick: () => {
      toolState.tool = toolState.tool === "eyedropper" ? "brush" : "eyedropper";
      syncToolButtons();
    },
  });
  auxGrid.append(bucketBtn, eyedropperBtn);
  auxSec.appendChild(auxGrid);

  // 油漆桶模式子切（填部位 / 填相鄰色）
  const bucketSub = el("div", "st-seg st-seg--compact is-hidden");
  const bucketRegionBtn = el("button", "st-seg-btn", "整填部位");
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
  bucketSub.append(bucketRegionBtn, bucketFloodBtn);
  auxSec.appendChild(bucketSub);

  // 三顆輔助開關膠囊
  const toggleGrid = el("div", "st-toggle-list");
  const mirrorBtn = makeIconBtn({
    icon: "mirror",
    label: "左右對稱鏡像",
    className: "st-toggle-row",
    onClick: () => {
      toolState.mirror = !toolState.mirror;
      syncToolButtons();
      paintView.render();
    },
  });
  const lockBtn = makeIconBtn({
    icon: "lock",
    label: "鎖定輪廓不出界",
    className: "st-toggle-row",
    onClick: () => {
      toolState.lockSilhouette = !toolState.lockSilhouette;
      syncToolButtons();
    },
  });
  const guideBtn = makeIconBtn({
    icon: "guides",
    label: "顯示部位線稿",
    className: "st-toggle-row",
    onClick: () => {
      toolState.showGuides = !toolState.showGuides;
      syncToolButtons();
      paintView.render();
    },
  });
  for (const row of [mirrorBtn, lockBtn, guideBtn]) {
    row.appendChild(el("span", "st-toggle-dot"));
    toggleGrid.appendChild(row);
  }
  auxSec.appendChild(toggleGrid);

  // 3. 筆刷大小與不透明度
  const sliderSec = el("section", "st-group");
  const sizeHead = el("div", "st-slider-head");
  sizeHead.appendChild(el("span", "st-field-label", "筆刷大小"));
  const sizeMeta = el("div", "st-size-meta");
  const sizePreviewDot = el("span", "st-size-preview");
  const sizeVal = el("span", "st-num-readout", `${toolState.size} px`);
  sizeMeta.append(sizePreviewDot, sizeVal);
  sizeHead.appendChild(sizeMeta);

  const sizeRange = el("input", "st-range");
  sizeRange.type = "range";
  sizeRange.min = "4";
  sizeRange.max = "64";
  sizeRange.step = "1";
  sizeRange.value = String(toolState.size);
  sizeRange.setAttribute("aria-label", "筆刷大小");

  const opHead = el("div", "st-slider-head st-slider-head--spaced");
  opHead.appendChild(el("span", "st-field-label", "不透明度"));
  const opVal = el("span", "st-num-readout", `${Math.round(toolState.opacity * 100)}%`);
  opHead.appendChild(opVal);

  const opRange = el("input", "st-range");
  opRange.type = "range";
  opRange.min = "10";
  opRange.max = "100";
  opRange.step = "1";
  opRange.value = String(Math.round(toolState.opacity * 100));
  opRange.setAttribute("aria-label", "不透明度");

  const syncBrushSliders = () => {
    sizeRange.value = String(toolState.size);
    sizeVal.textContent = `${toolState.size} px`;
    const dotD = Math.max(5, Math.min(20, Math.round(toolState.size * 0.34)));
    sizePreviewDot.style.width = `${dotD}px`;
    sizePreviewDot.style.height = `${dotD}px`;
    sizePreviewDot.style.backgroundColor = toolState.brush === "eraser" ? "#86818F" : toolState.color;
    opRange.value = String(Math.round(toolState.opacity * 100));
    opVal.textContent = `${Math.round(toolState.opacity * 100)}%`;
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
  sliderSec.append(sizeHead, sizeRange, opHead, opRange);

  // 4. 調色盤
  const colorSec = el("section", "st-group");
  colorSec.appendChild(el("div", "st-group-title", "調色盤"));
  const colorMount = el("div");
  colorSec.appendChild(colorMount);
  const colorPicker = createColorPicker(colorMount, {
    initialColor: toolState.color,
    onChange: (hex) => {
      toolState.color = hex;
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

  leftCol.append(brushSec, auxSec, sliderSec, colorSec);

  // ---------- 中欄：2D 四視圖平面畫布工作台 ----------
  const centerCol = el("main", "st-panel st-col-center");
  centerCol.setAttribute("aria-label", "2D 四視圖畫布");

  const canvasToolbar = el("div", "st-canvas-toolbar");

  // 四視圖分頁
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
      if (toolState.syncPreviewAngle) {
        previewStage.focusView(vt.id);
      }
    });
    viewTabBtns.set(vt.id, btn);
    viewTabsWrap.appendChild(btn);
  }

  // 載入 8 花色底稿 ＋ Undo/Redo ＋ 清空本面
  const canvasActions = el("div", "st-canvas-actions");
  const presetSelect = el("select", "st-select");
  presetSelect.setAttribute("aria-label", "載入內建花色當底稿");
  const placeholderOpt = el("option", "", "套用花色底稿");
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
    presetSelect.value = "";
    showStatus(`已載入「${COATS[coatId].name}」為四視圖底稿`);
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
    label: "清空本面",
    title: "還原目前視圖為底稿（可 Ctrl+Z 復原）",
    className: "st-ghost-btn",
    onClick: () => {
      paintDoc.resetView(activeView);
      paintView.render();
      syncHistoryButtons();
      showStatus("已還原目前視圖底稿");
    },
  });

  canvasActions.append(presetSelect, undoBtn, historyReadout, redoBtn, clearViewBtn);
  canvasToolbar.append(viewTabsWrap, canvasActions);

  // 2D 512×512 畫布容器
  const canvasFrame = el("div", "st-canvas-frame");
  const paintCanvas = el("canvas", "st-paint-canvas");
  paintCanvas.setAttribute("aria-label", "貓咪 2D 塗裝畫布");
  canvasFrame.appendChild(paintCanvas);

  // 畫布底部資訊列（懸停部位名稱 ＋ 視圖聯動預覽開關）
  const canvasFooter = el("div", "st-canvas-footer");
  const regionTag = el("span", "st-region-readout", "部位：移動至貓咪輪廓檢視");
  const linkAngleLabel = el("label", "st-inline-check");
  const linkAngleInput = el("input");
  linkAngleInput.type = "checkbox";
  linkAngleInput.checked = toolState.syncPreviewAngle;
  linkAngleInput.addEventListener("change", () => {
    toolState.syncPreviewAngle = linkAngleInput.checked;
  });
  linkAngleLabel.append(linkAngleInput, el("span", "", "切換視圖自動轉動右側貓咪"));
  canvasFooter.append(regionTag, linkAngleLabel);

  centerCol.append(canvasToolbar, canvasFrame, canvasFooter);

  // ---------- 右欄：360° 活貓預覽、材質、體型造型、槽位與儲存 ----------
  const rightCol = el("aside", "st-panel st-col-right");
  rightCol.setAttribute("aria-label", "360 度即時預覽與造型設定");

  // 1. 360° 互動舞台
  const stageSec = el("section", "st-group st-stage-sec");
  const stageHead = el("div", "st-stage-head");
  stageHead.appendChild(el("span", "st-group-title", "360° 活貓即時預覽"));
  const stageMeta = el("div", "st-stage-meta");
  const yawReadout = el("span", "st-num-readout", "76° 正面");
  const autoSpinBtn = makeIconBtn({
    icon: "rotate",
    label: "慢轉",
    title: "開啟或暫停 360° 自動慢轉",
    className: "st-mini-toggle",
    onClick: () => {
      const next = previewStage.setAutoRotate(!previewStage.isAutoRotating());
      autoSpinBtn.classList.toggle("is-active", next);
      autoSpinBtn.setAttribute("aria-pressed", String(next));
    },
  });
  stageMeta.append(yawReadout, autoSpinBtn);
  stageHead.appendChild(stageMeta);

  const stageWrap = el("div", "st-stage-wrap");
  const previewCanvas = el("canvas", "st-preview-canvas");
  previewCanvas.setAttribute("aria-label", "360 度活貓預覽舞台，左右拖曳可旋轉角度");
  const dragTip = el("span", "st-stage-tip", "左右拖曳旋轉 360°");
  stageWrap.append(previewCanvas, dragTip);

  // 8 方向快切列
  const dirBar = el("div", "st-dir-bar");
  for (const d of PREVIEW_DIRS) {
    const btn = el("button", "st-dir-btn", d.label);
    btn.type = "button";
    btn.addEventListener("click", () => {
      previewStage.setAutoRotate(false);
      autoSpinBtn.classList.remove("is-active");
      autoSpinBtn.setAttribute("aria-pressed", "false");
      previewStage.setYaw(d.yaw);
    });
    dirBar.appendChild(btn);
  }

  // 6 組即時試演動作鈕
  const actionBar = el("div", "st-action-grid");
  const actionBtnMap = new Map();
  for (const act of PREVIEW_ACTIONS) {
    const btn = el("button", "st-action-btn", act.label);
    btn.type = "button";
    btn.addEventListener("click", () => {
      activePreviewAction = act.id;
      previewStage.setAction(act.id);
      for (const [k, b] of actionBtnMap) {
        b.classList.toggle("is-active", k === activePreviewAction);
      }
    });
    actionBtnMap.set(act.id, btn);
    actionBar.appendChild(btn);
  }
  actionBtnMap.get("idle").classList.add("is-active");

  // 2. 5 種材質質感 ＋ 強度滑桿
  const matSec = el("section", "st-group");
  const matHead = el("div", "st-slider-head");
  matHead.appendChild(el("span", "st-group-title", "毛質紋理"));
  const matStrengthReadout = el("span", "st-num-readout", `${Math.round(appearance.materialStrength * 100)}%`);
  matHead.appendChild(matStrengthReadout);

  const matGrid = el("div", "st-mat-grid");
  const matBtnMap = new Map();
  for (const m of MATERIAL_LIST) {
    const btn = el("button", "st-pill-btn", MAT_SHORT_LABELS[m.id] || m.name);
    btn.type = "button";
    btn.title = m.description;
    btn.addEventListener("click", () => {
      appearance.material = m.id;
      syncAppearanceControls();
    });
    matBtnMap.set(m.id, btn);
    matGrid.appendChild(btn);
  }

  const matRange = el("input", "st-range");
  matRange.type = "range";
  matRange.min = "0";
  matRange.max = "100";
  matRange.step = "1";
  matRange.value = String(Math.round(appearance.materialStrength * 100));
  matRange.setAttribute("aria-label", "材質紋理強度");
  matRange.addEventListener("input", () => {
    appearance.materialStrength = Number(((Number(matRange.value) || 0) / 100).toFixed(2));
    matStrengthReadout.textContent = `${Math.round(appearance.materialStrength * 100)}%`;
  });
  matSec.append(matHead, matGrid, matRange);

  // 3. 體型、耳型、眼型、配件
  const styleSec = el("section", "st-group");
  styleSec.appendChild(el("div", "st-group-title", "體型與造型細節"));

  // 標準腿 / 短腿曼赤肯雙段鈕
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

  // 耳型 ＋ 眼型並排
  const earFaceRow = el("div", "st-pair-row");
  const earBox = el("div", "st-mini-group");
  earBox.appendChild(el("span", "st-field-label", "耳型"));
  const earSeg = el("div", "st-seg st-seg--compact");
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
  earBox.appendChild(earSeg);

  const faceBox = el("div", "st-mini-group");
  faceBox.appendChild(el("span", "st-field-label", "眼型"));
  const faceSeg = el("div", "st-seg st-seg--compact");
  const faceBtnMap = new Map();
  for (const id of FACE_STYLES) {
    const b = el("button", "st-seg-btn", FACE_LABELS[id]);
    b.type = "button";
    b.addEventListener("click", () => {
      appearance.faceStyle = id;
      syncAppearanceControls();
    });
    faceBtnMap.set(id, b);
    faceSeg.appendChild(b);
  }
  faceBox.appendChild(faceSeg);
  earFaceRow.append(earBox, faceBox);

  // 配件
  const accBox = el("div", "st-mini-group");
  accBox.appendChild(el("span", "st-field-label", "配件"));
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
  accBox.appendChild(accRow);
  styleSec.append(bodySeg, earFaceRow, accBox);

  // 4. 暱稱、6 個自訂槽位與主要套用鈕
  const saveSec = el("section", "st-group st-save-sec");
  const nameRow = el("div", "st-name-row");
  const nameInput = el("input", "st-text-input");
  nameInput.type = "text";
  nameInput.maxLength = 20;
  nameInput.placeholder = "幫這隻貓取個名字";
  nameInput.value = appearance.name || "傑利";
  nameInput.setAttribute("aria-label", "貓咪暱稱");
  nameInput.addEventListener("input", () => {
    appearance.name = nameInput.value.trim() || "傑利";
  });

  const saveSlotBtn = makeIconBtn({
    icon: "plus",
    label: "存進槽位",
    title: `將目前外觀與塗裝存進自訂槽位（最多 ${MAX_SLOTS} 隻）`,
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
      renderSlots();
      showStatus(`已存入槽位「${res.slot.name}」`);
      if (onApplied) onApplied(res.state);
    },
  });
  nameRow.append(nameInput, saveSlotBtn);

  const slotHeader = el("div", "st-slider-head");
  slotHeader.appendChild(el("span", "st-field-label", "自訂槽位"));
  const slotCounter = el("span", "st-num-readout", `0/${MAX_SLOTS}`);
  slotHeader.appendChild(slotCounter);
  const slotGrid = el("div", "st-slot-grid");

  // 唯一實心主 CTA 按鈕
  const applyPrimaryBtn = makeIconBtn({
    icon: "check",
    label: mode === "extension" ? "儲存並套用到全部網頁" : "儲存並套用到本頁活貓",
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

  // 次要匯出／匯入／貼紙 PNG 列（純靜音幽靈按鈕，無技術術語堆砌）
  const ioRow = el("div", "st-io-row");
  const exportBtn = makeIconBtn({
    icon: "download",
    label: "匯出配方",
    className: "st-ghost-btn",
    onClick: () => {
      const paintData = paintDoc.hasCustomEdits ? paintDoc.exportSerialized("auto") : null;
      const text = exportRecipeBundle({ name: appearance.name, appearance, paintData });
      const safeName = (appearance.name || "cat").replace(/[^\w\u4e00-\u9fff-]+/g, "_");
      downloadBlob(`${safeName}-recipe.json`, new Blob([text], { type: "application/json;charset=utf-8" }));
      showStatus("已匯出貓咪配方檔");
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
      renderSlots();
      showStatus(`已匯入「${appearance.name}」配方`);
    } catch {
      showStatus("讀取配方檔案失敗", "err");
    }
  });

  const importBtn = makeIconBtn({
    icon: "upload",
    label: "匯入配方",
    className: "st-ghost-btn",
    onClick: () => fileInput.click(),
  });

  const stickerBtn = makeIconBtn({
    icon: "image",
    label: "下載貼紙",
    className: "st-ghost-btn",
    onClick: () => {
      const dataUrl = renderStickerPngDataUrl(appearance, paintDoc);
      if (!dataUrl) return;
      const safeName = (appearance.name || "cat").replace(/[^\w\u4e00-\u9fff-]+/g, "_");
      downloadBlob(`${safeName}-sticker.png`, dataUrl);
      showStatus("已下載透明白邊貼紙圖檔");
    },
  });

  ioRow.append(exportBtn, importBtn, stickerBtn, fileInput);
  saveSec.append(nameRow, slotHeader, slotGrid, applyPrimaryBtn, ioRow);

  stageSec.append(stageHead, stageWrap, dirBar, actionBar);
  rightCol.append(stageSec, matSec, styleSec, saveSec);

  grid.append(leftCol, centerCol, rightCol);
  root.append(topbar, grid);
  container.appendChild(root);

  // ===== 掛載 2D 畫布與 360° 預覽舞台 =====
  const previewStage = createPreviewStage360(previewCanvas, {
    getAppearance: () => appearance,
    paintDoc,
    onYawChange: (_yaw, label) => {
      yawReadout.textContent = label;
    },
  });

  const paintView = createPaintCanvasView(paintCanvas, {
    paintDoc,
    getToolState: () => toolState,
    onStrokeLive: () => {
      // 360° 預覽每幀直接讀取 paintDoc.getViewCanvas(id, "render")，無需額外重建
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
        regionTag.textContent = "部位：移動至貓咪輪廓檢視";
        return;
      }
      regionTag.textContent = info.inside ? `部位：${info.label} · ${info.hex}` : "部位：輪廓外";
    },
  });

  // ===== 狀態同步輔助函式 =====
  function syncToolButtons() {
    for (const [id, btn] of brushBtnMap) {
      const active = toolState.tool === "brush" && toolState.brush === id;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    }
    stampRow.classList.toggle("is-hidden", !(toolState.tool === "brush" && toolState.brush === "stamp"));
    for (const [id, btn] of stampBtnMap) {
      btn.classList.toggle("is-active", toolState.stampId === id);
    }

    const isBucket = toolState.tool === "bucket";
    bucketBtn.classList.toggle("is-active", isBucket);
    bucketBtn.setAttribute("aria-pressed", String(isBucket));
    bucketSub.classList.toggle("is-hidden", !isBucket);
    bucketRegionBtn.classList.toggle("is-active", toolState.bucketMode === "region");
    bucketFloodBtn.classList.toggle("is-active", toolState.bucketMode === "flood");

    const isDropper = toolState.tool === "eyedropper";
    eyedropperBtn.classList.toggle("is-active", isDropper);
    eyedropperBtn.setAttribute("aria-pressed", String(isDropper));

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
    for (const [id, btn] of matBtnMap) {
      btn.classList.toggle("is-active", appearance.material === id);
    }
    matRange.value = String(Math.round(appearance.materialStrength * 100));
    matStrengthReadout.textContent = `${Math.round(appearance.materialStrength * 100)}%`;

    stdLegBtn.classList.toggle("is-active", appearance.bodyType === "standard");
    munLegBtn.classList.toggle("is-active", appearance.bodyType === "munchkin");
    for (const [id, btn] of earBtnMap) btn.classList.toggle("is-active", appearance.earStyle === id);
    for (const [id, btn] of faceBtnMap) btn.classList.toggle("is-active", appearance.faceStyle === id);
    for (const [id, btn] of accBtnMap) btn.classList.toggle("is-active", appearance.accessory === id);
  }

  function renderSlots() {
    slotCounter.textContent = `${savedSlots.length}/${MAX_SLOTS}`;
    slotGrid.replaceChildren();
    for (let i = 0; i < MAX_SLOTS; i += 1) {
      const slot = savedSlots[i];
      if (!slot) {
        const emptyBtn = el("button", "st-slot st-slot--empty", `空槽位 ${i + 1}`);
        emptyBtn.type = "button";
        emptyBtn.addEventListener("click", async () => {
          const paintData = paintDoc.hasCustomEdits ? paintDoc.exportSerialized("auto") : null;
          const cleanName = nameInput.value.trim() || `自訂貓 ${i + 1}`;
          appearance.name = cleanName;
          const res = await saveSlot({ id: null, name: cleanName, appearance, paintData });
          savedSlots = res.state.savedSlots;
          activeSlotId = res.slot.id;
          renderSlots();
          showStatus(`已存入新槽位「${res.slot.name}」`);
          if (onApplied) onApplied(res.state);
        });
        slotGrid.appendChild(emptyBtn);
        continue;
      }

      const item = el("div", `st-slot ${slot.id === activeSlotId ? "is-active" : ""}`);
      const loadBtn = el("button", "st-slot-load");
      loadBtn.type = "button";
      const coat = COATS[slot.appearance?.coat] || COATS.jerry_blue;
      const dot = el("span", "st-slot-dot");
      dot.style.backgroundColor = coat.swatch;
      loadBtn.append(dot, el("span", "st-slot-name", slot.name));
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
        renderSlots();
        showStatus(`已載入槽位「${slot.name}」`);
      });

      const delBtn = makeIconBtn({
        icon: "close",
        title: `刪除槽位 ${slot.name}`,
        className: "st-slot-del",
        onClick: async (e) => {
          e.stopPropagation();
          const next = await deleteSlot(slot.id);
          savedSlots = next.savedSlots;
          activeSlotId = next.activeSlotId;
          renderSlots();
          showStatus(`已移除槽位「${slot.name}」`);
        },
      });

      item.append(loadBtn, delBtn);
      slotGrid.appendChild(item);
    }
  }

  function runUndo() {
    if (!paintDoc.undo()) return;
    paintDoc.hasCustomEdits = paintDoc.getHistoryInfo().undoCount > 0;
    paintView.render();
    syncHistoryButtons();
  }

  function runRedo() {
    if (!paintDoc.redo()) return;
    paintDoc.hasCustomEdits = true;
    paintView.render();
    syncHistoryButtons();
  }

  // 全域工作室快捷鍵（輸入框內自動略過，絕不干擾打字）
  const onKeyDown = (e) => {
    const tag = (e.target?.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    const key = String(e.key || "").toLowerCase();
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
    if (e.ctrlKey || e.metaKey || e.altKey) return;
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
  renderSlots();
  paintView.setView(activeView);

  return {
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
      renderSlots();
    },
    destroy() {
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

const TOYS = [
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

  const initialDoc = await hydrateOverlayPaint(state);
  const overlay = createCompanionOverlay({
    appearance: state.appearance,
    paintDoc: initialDoc,
    enabled: true,
    autoHideOnMeeting: false,
    enableHotkeys: true,
    onToggleEnabled: (nextEnabled) => {
      syncToggleBtn(nextEnabled);
    },
  });
  overlay.mount();

  let catVisible = true;
  const syncToggleBtn = (visible) => {
    catVisible = visible;
    toggleCatBtn.textContent = visible ? "隱藏本頁活貓" : "叫回本頁活貓";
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
  const studio = await mountStudio(studioRoot, {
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

  // 丟玩具試玩鈕
  for (const toy of TOYS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "web-toy-btn";
    btn.append(createIcon(toy.icon, 15), document.createTextNode(toy.label));
    btn.addEventListener("click", () => {
      if (!catVisible) {
        overlay.setEnabled(true);
        syncToggleBtn(true);
      }
      overlay.summonToy(toy.id);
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
