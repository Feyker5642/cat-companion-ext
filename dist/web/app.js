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
      // 輕點（pressure < 0.42）僅輕動耳微眨眼；持續中深壓才轉為呼嚕 ♡ 與愛心，與重壓體感分明！
      if (ps.pressure >= 0.42) {
        impulseSquash(cat, 1.5, -1.4);
        cat.meowBubble = "♡";
        cat.meowTimer = 1.05;
        spawnParticles(cat, cat.x, cat.y - 68, "#FF7EA4", 3, "heart");
      } else {
        impulseSquash(cat, 0.75, -0.65);
        cat.blinkTimer = 0.04;
      }
    } else if (ps.mood === "squish" && ps.pressure >= 0.45 && cat.meowTimer <= 0.05) {
      cat.meowBubble = "♡";
      cat.meowTimer = 0.95;
      spawnParticles(cat, cat.x, cat.y - 68, "#FF7EA4", 2, "heart");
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
        // 輕點微呼吸；中深壓才開啟呼嚕微震＋持續淡粉愛心與極簡 ♡
        cat.sx = 1 + Math.sin(cat.time * 28) * 0.02 * ps.pressure;
        cat.sy = 1 - Math.sin(cat.time * 28) * 0.018 * ps.pressure;
        if (ps.pressure >= 0.42) {
          if (cat.meowTimer < 0.2) {
            cat.meowBubble = "♡";
            cat.meowTimer = 0.9;
          }
          ps.heartTimer -= dt;
          if (ps.heartTimer <= 0) {
            ps.heartTimer = 0.45;
            spawnParticles(cat, cat.x + sideSign * 6, cat.y - 66, "#FF7CA4", 2, "heart");
          }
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
      // 輕點（pressure < 0.42）只輕輕動耳；中深壓或開花則快樂輕擺尾尖
      if (pawSync.mood === "squish" && (pawSync.pressure || 0) < 0.42) {
        const twitch = Math.sin(u * Math.PI * 6) * 1.4;
        pose.earL = { x: pose.earL.x + 0.5, y: pose.earL.y - 0.8 + twitch * 0.3, z: pose.earL.z - twitch };
        pose.earR = { x: pose.earR.x + 0.5, y: pose.earR.y - 0.8 - twitch * 0.3, z: pose.earR.z + twitch };
      } else {
        const wag = Math.sin(u * Math.PI * 4) * (pawSync.mood === "bloom" ? 5.2 : 2.6 * Math.max(0.5, pawSync.pressure || 0.7));
        pose.tail[3] = { ...pose.tail[3], z: pose.tail[3].z + wag * 0.6 };
        pose.tail[4] = { ...pose.tail[4], z: pose.tail[4].z + wag };
      }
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
// 管什麼：候選 B 同源雙套高清貓肉掌去背三層離線素材包（閉掌 Rest ＋ 手指張開張力 Spready Toes；含中性白毛 furLayer、5 顆獨立肉球微顆粒明暗 beanLayers、細毛壓邊 furOverhang 與張開趾間粉蹼張力遮罩 webbing），100% 離線內嵌零外部請求。
// 誰呼叫：pawRecolor.js（8 花色＋自訂塗裝雙圖立體換色）、pawMeshWarp.js（雙圖對位光學變形與逐像素 3D 凹陷重打光）與 pawPad.js。
// 關鍵數值：PAW_ASSET_SIZE = 512；由 tools/build_paw_assets.py 自動產生，請勿手改 Base64。

const PAW_ASSET_SIZE = 512;
const PAW_BOUNDS = {"minX": 80, "minY": 57, "maxX": 438, "maxY": 480, "cx": 258.87, "cy": 285.97};
const PAW_FUR_LAYER_URI = "data:image/webp;base64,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";
const PAW_FUR_OVERHANG = {"x": 110, "y": 105, "w": 295, "h": 258, "dataUri": "data:image/webp;base64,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"};
const PAW_BEAN_LAYERS = {"main": {"id": "main", "kind": "palm", "index": -1, "x": 150, "y": 212, "w": 211, "h": 154, "cx": 254.63, "cy": 292.78, "rx": 101.0, "ry": 72.5, "angle": 0.0, "dataUri": "data:image/webp;base64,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", "spreadSign": 0, "spreadWeight": 0.0}, "toe0": {"id": "toe0", "kind": "toe", "index": 0, "x": 108, "y": 182, "w": 90, "h": 105, "cx": 149.19, "cy": 234.09, "rx": 34.64, "ry": 46.53, "angle": -0.2782, "dataUri": "data:image/webp;base64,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", "tipX": 132.88, "tipY": 191.51, "clawAngle": -0.3659, "spreadSign": -1, "spreadWeight": 1.0}, "toe1": {"id": "toe1", "kind": "toe", "index": 1, "x": 168, "y": 104, "w": 103, "h": 116, "cx": 215.24, "cy": 163.94, "rx": 40.95, "ry": 49.51, "angle": 0.0678, "dataUri": "data:image/webp;base64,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", "tipX": 212.67, "tipY": 115.49, "clawAngle": -0.053, "spreadSign": -1, "spreadWeight": 0.48}, "toe2": {"id": "toe2", "kind": "toe", "index": 2, "x": 253, "y": 102, "w": 93, "h": 121, "cx": 297.49, "cy": 164.6, "rx": 38.2, "ry": 52.38, "angle": -0.0849, "dataUri": "data:image/webp;base64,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", "tipX": 299.96, "tipY": 113.32, "clawAngle": 0.0482, "spreadSign": 1, "spreadWeight": 0.48}, "toe3": {"id": "toe3", "kind": "toe", "index": 3, "x": 314, "y": 175, "w": 93, "h": 117, "cx": 362.33, "cy": 232.57, "rx": 37.28, "ry": 50.18, "angle": 0.0622, "dataUri": "data:image/webp;base64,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", "tipX": 377.11, "tipY": 185.67, "clawAngle": 0.3054, "spreadSign": 1, "spreadWeight": 1.0}};
const PAW_SPREADY_ASSETS = {"bounds": {"minX": 33, "minY": 48, "maxX": 483, "maxY": 480, "cx": 257.25, "cy": 272.97}, "furLayerUri": "data:image/webp;base64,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", "furOverhang": {"x": 50, "y": 84, "w": 412, "h": 283, "dataUri": "data:image/webp;base64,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"}, "webbing": {"x": 76, "y": 115, "w": 364, "h": 201, "dataUri": "data:image/webp;base64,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"}, "beans": {"main": {"id": "main", "kind": "palm", "index": -1, "x": 155, "y": 213, "w": 205, "h": 153, "cx": 255.69, "cy": 296.58, "rx": 98.0, "ry": 72.0, "angle": 0.0, "dataUri": "data:image/webp;base64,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", "spreadSign": 0, "spreadWeight": 0.0}, "toe0": {"id": "toe0", "kind": "toe", "index": 0, "x": 51, "y": 199, "w": 97, "h": 97, "cx": 97.95, "cy": 247.71, "rx": 34.02, "ry": 46.38, "angle": -0.7988, "dataUri": "data:image/webp;base64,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", "tipX": 54.42, "tipY": 214.54, "clawAngle": -0.9198, "spreadSign": -1, "spreadWeight": 1.0}, "toe1": {"id": "toe1", "kind": "toe", "index": 1, "x": 141, "y": 85, "w": 96, "h": 111, "cx": 187.44, "cy": 140.27, "rx": 39.18, "ry": 47.6, "angle": 0.1101, "dataUri": "data:image/webp;base64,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", "tipX": 181.27, "tipY": 86.36, "clawAngle": -0.114, "spreadSign": -1, "spreadWeight": 0.48}, "toe2": {"id": "toe2", "kind": "toe", "index": 2, "x": 279, "y": 81, "w": 92, "h": 113, "cx": 327.2, "cy": 140.35, "rx": 35.79, "ry": 48.98, "angle": 0.3464, "dataUri": "data:image/webp;base64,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", "tipX": 338.59, "tipY": 85.68, "clawAngle": 0.2053, "spreadSign": 1, "spreadWeight": 0.48}, "toe3": {"id": "toe3", "kind": "toe", "index": 3, "x": 365, "y": 189, "w": 96, "h": 103, "cx": 414.13, "cy": 239.66, "rx": 32.16, "ry": 50.16, "angle": 0.7837, "dataUri": "data:image/webp;base64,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", "tipX": 457.64, "tipY": 201.02, "clawAngle": 0.8447, "spreadSign": 1, "spreadWeight": 1.0}}};
const PAW_BEAN_ORDER = ['main', 'toe0', 'toe1', 'toe2', 'toe3'];

__exp["PAW_ASSET_SIZE"] = PAW_ASSET_SIZE;
__exp["PAW_BOUNDS"] = PAW_BOUNDS;
__exp["PAW_FUR_LAYER_URI"] = PAW_FUR_LAYER_URI;
__exp["PAW_FUR_OVERHANG"] = PAW_FUR_OVERHANG;
__exp["PAW_BEAN_LAYERS"] = PAW_BEAN_LAYERS;
__exp["PAW_SPREADY_ASSETS"] = PAW_SPREADY_ASSETS;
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
// 管什麼：純 Canvas 2D 精準單顆肉球肌肉隔離彈簧網格（單顆專屬 Q 彈回彈 ζ≈0.43 ＋ 鄰豆與手腕 0.000px 零串擾）、真實 3D 透視沉毛堆下沉（輕點 -3% → 長按軟底緩衝 -7%）與高毛緣環狀立體毛影（Fur-Bed Rim Shadow）重打光、19 點雙圖對位光學變形（Rest ⇄ Spready Toes 0 重影開花）與對位張指小指甲引擎。
// 誰呼叫：pawPad.js、tests/core.test.mjs 與 tools/capture_qa_v151.mjs。
// 關鍵數值：MESH_DIV = 24（25×25 = 625 質點，格距 21.3px 精準鎖定單顆肉球＋10–14px 鄰接毛邊）；單顆放開阻尼比 ζ = 0.43（+1.5%～+2.2% 飽滿浮回、非死黏土也非全掌果凍）；blanch <= 0.16 零虐貓感；60fps 零 WebGL。

const { PAW_ASSET_SIZE, PAW_BEAN_LAYERS, PAW_BEAN_ORDER, PAW_SPREADY_ASSETS } = __req("src/core/pawAssets.js");

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};

const MESH_DIV = 24;
const MESH_COLS = MESH_DIV + 1; // 25
const MESH_ROWS = MESH_DIV + 1; // 25

// 單顆肉球專屬 Q 彈回彈物理常數（放開阻尼比 ζ = 0.43，僅活躍單顆飽滿彈回 +1.5%～+2.2%，鄰豆與手腕嚴格 0.000px！）
const MESH_K_HOME = 320;
const MESH_REBOUND_DAMPING_RATIO = 0.43;
const MESH_HOLD_DAMPING_RATIO = 0.72;
const MESH_C_DAMP = 2 * MESH_REBOUND_DAMPING_RATIO * Math.sqrt(MESH_K_HOME);
const MESH_K_NEIGHBOR = 24;
const MESH_DAMPING_RATIO = MESH_C_DAMP / (2 * Math.sqrt(MESH_K_HOME));
const MAX_BLANCH_LEVEL = 0.16;

// 按壓時間 → 溫柔軟底緩衝類比深度曲線（force ∈ [0, 0.85]，約 0.55–0.65s 即平緩達軟底飽和，絕不無止境死壓！）
// - 0–130ms（輕點）：0.12 → 0.31（90ms ≈ 0.27，3D 溫柔微沉約 -3%，0 泛白、約 0.12s 輕快彈回）
// - 130–380ms（中壓）：0.31 → 0.67（350ms ≈ 0.64，連續沉進毛堆、高毛緣環狀立體毛影漸深）
// - 380–650ms（溫柔軟底緩衝）：0.67 → 0.84（650ms ≈ 0.84 沉縮約 -7%，之後平緩停於溫柔軟墊上限 ~0.85，絕不虐貓！）
function computeAnalogForce(holdSec) {
  const t = Math.max(0, Number(holdSec) || 0);
  if (t <= 0.13) {
    const u = t / 0.13;
    return 0.12 + 0.19 * (1 - Math.pow(1 - u, 1.35));
  }
  if (t <= 0.38) {
    const u = (t - 0.13) / 0.25;
    return 0.31 + 0.36 * (1 - Math.pow(1 - u, 1.3));
  }
  const u = clamp((t - 0.38) / 0.28, 0, 1);
  const softFloor = 0.67 + 0.17 * (1 - Math.pow(1 - u, 2.4));
  const tail = t > 0.66 ? 0.01 * (1 - Math.exp(-(t - 0.66) * 3.0)) : 0;
  return clamp(softFloor + tail, 0, 0.85);
}

// 類比深度 force → 真實 3D 透視往鏡頭後方內縮比例（含 24×24 網格鄰域補償：實測輕點 90ms ≈ -2.8%～-3.0%；溫柔深壓 650ms ≈ -6.9%～-7.5%）
function computeSinkScaleForForce(force) {
  const f = clamp(Number(force) || 0, 0, 0.9);
  if (f <= 0.28) {
    return 0.050 * (f / 0.28);
  }
  const u = clamp((f - 0.28) / (0.84 - 0.28), 0, 1);
  return 0.050 + 0.031 * u;
}

const REST_BEANS = PAW_BEAN_ORDER.map((id) => PAW_BEAN_LAYERS[id]); // [main, toe0, toe1, toe2, toe3]
const SPREADY_BEANS = PAW_BEAN_ORDER.map((id) => PAW_SPREADY_ASSETS.beans[id]);
const TOES_REST = REST_BEANS.slice(1);
const TOES_SPREADY = SPREADY_BEANS.slice(1);
const MAIN_META = PAW_BEAN_LAYERS.main;

const PAD_ID_TO_BEAN_IDX = {
  palm: 0,
  main: 0,
  toe0: 1,
  toe1: 2,
  toe2: 3,
  toe3: 4,
};

function padIdToBeanIndex(padId) {
  if (!padId) return -1;
  return padId in PAD_ID_TO_BEAN_IDX ? PAD_ID_TO_BEAN_IDX[padId] : -1;
}

// 計算某點在 512 母圖空間距離指定肉球真實橢圓外緣之有號像素距離（<=0 在肉球內，>0 在肉球外）
function beanEllipseSignedDist(x, y, meta) {
  const dx = x - meta.cx;
  const dy = y - meta.cy;
  const ang = -(meta.angle || 0);
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  const lx = dx * ca - dy * sa;
  const ly = dx * sa + dy * ca;
  const en = Math.hypot(lx / Math.max(1, meta.rx), ly / Math.max(1, meta.ry));
  if (en < 1e-4) return -Math.min(meta.rx, meta.ry);
  const rDir = Math.hypot(lx, ly) / en;
  return (en - 1) * rDir;
}

// --- 19 點精確薄板樣條（Exact 2D Thin-Plate Spline）解剖＋外輪廓對位表（5 肉球中心＋4 趾尖毛冠＋3 趾間凹谷＋2 左右外緣＋5 手腕錨點）---
// 徹底消除雙圖融合中段（t=0.3/0.6）的肉球重影與外緣細毛殘影！

function buildMorphControlPoints() {
  const pts = [];
  // 1) 5 顆肉球真實中心
  for (let i = 0; i < 5; i += 1) {
    const r = REST_BEANS[i];
    const s = SPREADY_BEANS[i];
    pts.push({ rX: r.cx, rY: r.cy, sX: s.cx, sY: s.cy, dx: s.cx - r.cx, dy: s.cy - r.cy });
  }
  // 2) 4 根腳趾頂部外毛冠（實測 512 閉掌與張開輪廓精準對應）
  const extraPairs = [
    // toe0 左外毛冠與最左外緣
    [98, 198, 52, 206],
    [86, 240, 40, 240],
    // toe1 頂毛冠
    [206, 74, 178, 60],
    // toe2 頂毛冠
    [306, 70, 336, 59],
    // toe3 右外毛冠與最右外緣
    [416, 196, 464, 202],
    [429, 240, 474, 240],
    // 3 個趾間深凹谷（特別是中央 V 縫 256: y=73→103 與兩側外趾縫，讓外毛輪廓在每個 t 都 100% 重合！）
    [138, 152, 128, 168],
    [256, 73, 256, 103],
    [376, 150, 388, 166],
    // 5 個掌下側與手腕剛性錨點（鎖死手腕與下側毛邊 0 漂移）
    [94, 342, 92, 342],
    [426, 342, 428, 342],
    [122, 412, 122, 412],
    [256, 424, 256, 424],
    [392, 412, 392, 412],
  ];
  for (const [rX, rY, sX, sY] of extraPairs) {
    pts.push({ rX, rY, sX, sY, dx: sX - rX, dy: sY - rY });
  }
  return pts;
}

const MORPH_CONTROLS = buildMorphControlPoints();
let cachedTpsKey = -1;
let cachedTpsModel = null;

function tpsKernel(r2) {
  return r2 < 1e-6 ? 0 : r2 * Math.log(r2 + 1e-6);
}

// 小型 (N+3)×(N+3) 帶選主元高斯消去法（N=19 → 22×22，< 0.04ms！）
function solveLinearSystem(A, b) {
  const n = b.length;
  const M = new Array(n);
  for (let i = 0; i < n; i += 1) {
    M[i] = new Float64Array(n + 1);
    for (let j = 0; j < n; j += 1) M[i][j] = A[i][j];
    M[i][n] = b[i];
  }
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let row = col + 1; row < n; row += 1) {
      const av = Math.abs(M[row][col]);
      if (av > maxAbs) {
        maxAbs = av;
        pivot = row;
      }
    }
    if (pivot !== col) {
      const tmp = M[col];
      M[col] = M[pivot];
      M[pivot] = tmp;
    }
    const diag = M[col][col] || 1e-12;
    for (let row = col + 1; row < n; row += 1) {
      const factor = M[row][col] / diag;
      if (Math.abs(factor) < 1e-14) continue;
      for (let k = col; k <= n; k += 1) M[row][k] -= factor * M[col][k];
    }
  }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i -= 1) {
    let sum = M[i][n];
    for (let j = i + 1; j < n; j += 1) sum -= M[i][j] * x[j];
    x[i] = sum / (M[i][i] || 1e-12);
  }
  return x;
}

function getTpsModelForT(t) {
  const q = Math.round(clamp(t, 0, 1) * 1000);
  if (cachedTpsModel && cachedTpsKey === q) return cachedTpsModel;

  const tt = q / 1000;
  const N = MORPH_CONTROLS.length;
  const dim = N + 3;
  const px = new Float64Array(N);
  const py = new Float64Array(N);
  const bx = new Float64Array(dim);
  const by = new Float64Array(dim);
  const A = Array.from({ length: dim }, () => new Float64Array(dim));

  for (let i = 0; i < N; i += 1) {
    const c = MORPH_CONTROLS[i];
    px[i] = c.rX + c.dx * tt;
    py[i] = c.rY + c.dy * tt;
    bx[i] = c.dx;
    by[i] = c.dy;
  }

  // 薄板正則項 λ=120 確保平滑極小彎曲能量、零摺疊且全 19 點對位誤差 < 0.8px！
  const reg = 120;
  for (let i = 0; i < N; i += 1) {
    A[i][i] = reg;
    for (let j = i + 1; j < N; j += 1) {
      const dx = px[i] - px[j];
      const dy = py[i] - py[j];
      const kv = tpsKernel(dx * dx + dy * dy);
      A[i][j] = kv;
      A[j][i] = kv;
    }
    A[i][N] = 1;
    A[i][N + 1] = px[i];
    A[i][N + 2] = py[i];
    A[N][i] = 1;
    A[N + 1][i] = px[i];
    A[N + 2][i] = py[i];
  }

  const wx = solveLinearSystem(A, bx);
  const wy = solveLinearSystem(A, by);
  cachedTpsKey = q;
  cachedTpsModel = { N, px, py, wx, wy };
  return cachedTpsModel;
}

// 在任意目標座標 (x, y) 與開花比例 t ∈ [0, 1] 以精確薄板樣條求光學位移向量 V(x, y; t)
function evaluateMorphVectorAt(x, y, t) {
  const m = getTpsModelForT(t);
  const { N, px, py, wx, wy } = m;
  let vx = wx[N] + wx[N + 1] * x + wx[N + 2] * y;
  let vy = wy[N] + wy[N + 1] * x + wy[N + 2] * y;
  for (let j = 0; j < N; j += 1) {
    const dx = x - px[j];
    const dy = y - py[j];
    const kv = tpsKernel(dx * dx + dy * dy);
    vx += wx[j] * kv;
    vy += wy[j] * kv;
  }
  const wristLock = 1 - smoothstep(374, 422, y);
  return {
    vx: clamp(vx, -74, 74) * wristLock,
    vy: clamp(vy, -58, 58) * wristLock,
  };
}

// 取得任意肉球在當前開花進度 bloomT 下的真實對位中心（供單顆按壓與觸控命中同步對齊！）
function getInterpolatedBeanGeometry(beanId, bloomT = 0) {
  const t = clamp(bloomT, 0, 1);
  const r = PAW_BEAN_LAYERS[beanId];
  const s = PAW_SPREADY_ASSETS.beans[beanId];
  if (!r || !s) return r || s;
  const out = {
    id: r.id,
    kind: r.kind,
    index: r.index,
    cx: lerp(r.cx, s.cx, t),
    cy: lerp(r.cy, s.cy, t),
    rx: lerp(r.rx, s.rx, t),
    ry: lerp(r.ry, s.ry, t),
    angle: lerp(r.angle || 0, s.angle || 0, t),
  };
  if (r.tipX != null && s.tipX != null) {
    out.tipX = lerp(r.tipX, s.tipX, t);
    out.tipY = lerp(r.tipY, s.tipY, t);
    out.clawAngle = lerp(r.clawAngle, s.clawAngle, t);
  }
  return out;
}

// 建立 24×24 精準單顆肉球肌肉隔離彈簧網格（全部座標為 512×512 母圖空間，零 DOM 依賴）
function createPawMeshState() {
  const S = PAW_ASSET_SIZE;
  const verts = [];

  for (let iy = 0; iy < MESH_ROWS; iy += 1) {
    const v = iy / MESH_DIV;
    const ry = v * S;
    for (let ix = 0; ix < MESH_COLS; ix += 1) {
      const u = ix / MESH_DIV;
      const rx = u * S;

      // 手腕嚴格鎖定（y >= 386 處 100% 剛性錨定，按壓任何肉球時手腕位移 0.00px！）
      const wristPin = smoothstep(356, 386, ry);
      const wristFree = 1 - wristPin;

      // 預計算該質點對 5 顆肉球各自的真實橢圓外距
      const dists = [
        beanEllipseSignedDist(rx, ry, REST_BEANS[0]),
        beanEllipseSignedDist(rx, ry, REST_BEANS[1]),
        beanEllipseSignedDist(rx, ry, REST_BEANS[2]),
        beanEllipseSignedDist(rx, ry, REST_BEANS[3]),
        beanEllipseSignedDist(rx, ry, REST_BEANS[4]),
      ];

      // 預計算精確「解剖肌肉區域權重 muscleW[0..4]」：
      // - 肉球本體內（dist <= 0）：權重 1.0（整塊肉球肌肉紮實回應，不會太小！）
      // - 緊鄰毛邊僅外擴 10–14px 柔化歸零至 0.0，且嚴格排除其餘 4 顆無關肉球！
      const muscleW = [0, 0, 0, 0, 0];
      for (let b = 0; b < 5; b += 1) {
        const collarPx = b === 0 ? 13.5 : 10.5;
        let w = (1 - smoothstep(-1.5, collarPx, dists[b])) * wristFree;
        if (w > 0.0001) {
          for (let o = 0; o < 5; o += 1) {
            if (o === b) continue;
            // 壓單顆小趾豆時嚴格歸零其他所有肉球（<0.5px）；壓大掌墊時僅留極微弱毛縫緩衝、四趾 <1.5px！
            const guard = b === 0
              ? smoothstep(-4, 6, dists[o])
              : smoothstep(0, 10, dists[o]);
            w *= guard;
          }
        }
        muscleW[b] = w < 0.002 ? 0 : w;
      }

      // 標記該質點主屬哪一顆肉球區域（供單元測試檢核隔離精度）
      let ownerBean = -1;
      for (let b = 0; b < 5; b += 1) {
        if (dists[b] <= 0) {
          ownerBean = b;
          break;
        }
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
        muscleW,
        ownerBean,
        active: rx >= 36 && rx <= 476 && ry >= 24 && ry <= 504,
      });
    }
  }

  return {
    div: MESH_DIV,
    cols: MESH_COLS,
    rows: MESH_ROWS,
    size: S,
    verts,
    // 連續互動與 3D 沉毛堆重打光追蹤狀態（含溫柔軟底 peakForce、極微 blanchLevel <= 0.16 與單顆飽滿彈回微光 reboundPlump）
    pressX: MAIN_META.cx,
    pressY: MAIN_META.cy,
    pressStrength: 0,
    peakForce: 0,
    blanchLevel: 0,
    reboundPlump: 0,
    releaseElapsed: 99,
    isPressing: false,
    activeBeanIdx: -1,
    lastBeanIdx: 0,
    hoverX: MAIN_META.cx,
    hoverY: MAIN_META.cy,
    hoverStrength: 0,
    kneadShearX: 0,
    kneadShearY: 0,
    bloomAmount: 0,
  };
}

// 瞬間按下溫柔 3D 初沉微衝量：嚴格乘上被按那一顆肉球的解剖肌肉遮罩 muscleW[beanIdx]，往中心溫柔內縮沉入毛堆（去外鼓放大感、0 全掌串擾！）
function applyMeshSquishImpulse(mesh, x512, y512, padIdOrRadius = "palm", strength = 1) {
  const beanIdx = typeof padIdOrRadius === "string" ? padIdToBeanIndex(padIdOrRadius) : -1;
  const s = clamp(strength, 0.10, 0.75);
  const isPalm = beanIdx === 0;
  const radius = beanIdx >= 0 ? (isPalm ? 62 : 34) : clamp(Number(padIdOrRadius) || 32, 22, 48);
  const beanMeta = beanIdx >= 0 ? REST_BEANS[beanIdx] : null;
  const anchorX = beanMeta ? lerp(beanMeta.cx, x512, 0.35) : x512;
  const anchorY = beanMeta ? lerp(beanMeta.cy, y512, 0.35) : y512;

  if (beanIdx >= 0) {
    mesh.activeBeanIdx = beanIdx;
    mesh.lastBeanIdx = beanIdx;
  }
  mesh.reboundPlump = 0;
  mesh.releaseElapsed = 99;

  for (const v of mesh.verts) {
    const zoneW = beanIdx >= 0 ? v.muscleW[beanIdx] : (1 - v.wristPin) * Math.exp(-Math.pow(Math.hypot(v.rx - x512, v.ry - y512) / radius, 2));
    if (zoneW <= 0.002) continue;

    // 往肉球中心微縮＋極輕向下沉移，模擬指腹初接觸把這顆肉球輕輕按進毛堆
    const ox = v.rx - anchorX;
    const oy = v.ry - anchorY;
    v.vx += -ox * 0.65 * s * zoneW;
    v.vy += (-oy * 0.65 + (isPalm ? 16 : 12)) * s * zoneW;
  }
}

// 拖曳揉捏黏滯剪力：嚴格限制在 <= 7.5px（大掌墊）／<= 5.5px（單顆趾豆）並乘上該顆肉球遮罩！
function applyMeshKneadImpulse(mesh, x512, y512, deltaX512, deltaY512, activePadId = null) {
  const dx = clamp(deltaX512, -14, 14);
  const dy = clamp(deltaY512, -14, 14);
  if (Math.hypot(dx, dy) < 0.15) return;

  const beanIdx = activePadId != null ? padIdToBeanIndex(activePadId) : mesh.activeBeanIdx;
  if (beanIdx < 0) return;

  const maxShear = beanIdx === 0 ? 7.5 : 5.5;
  mesh.kneadShearX = clamp(mesh.kneadShearX + dx * 0.38, -maxShear, maxShear);
  mesh.kneadShearY = clamp(mesh.kneadShearY + dy * 0.38, -maxShear, maxShear);

  const radius = beanIdx === 0 ? 58 : 34;
  for (const v of mesh.verts) {
    const zoneW = v.muscleW[beanIdx];
    if (zoneW <= 0.002) continue;
    const d = Math.hypot(v.rx + v.dx - x512, v.ry + v.dy - y512);
    const w = Math.exp(-0.5 * (d / radius) * (d / radius)) * zoneW;
    v.vx += dx * 6.5 * w;
    v.vy += dy * 6.5 * w;
  }
}

// 單顆肉球專屬 Q 彈飽滿回彈初速（嚴格限被按壓的那一顆 v.muscleW[beanIdx]，其餘 4 顆與手腕依舊 0.000px！）
function applyMeshReleaseImpulse(mesh) {
  const beanIdx = mesh.activeBeanIdx >= 0 ? mesh.activeBeanIdx : mesh.lastBeanIdx;
  const peak = clamp(Math.max(mesh.peakForce, mesh.pressStrength), 0, 0.85);
  const energy = clamp(peak / 0.84, 0.35, 1.0);
  mesh.releaseElapsed = 0;

  if (beanIdx < 0 || peak < 0.05) {
    for (const v of mesh.verts) {
      v.vx *= 0.5;
      v.vy *= 0.5;
    }
    return;
  }

  // 給予該單一活躍肉球柔和飽滿的浮起回彈初速，搭配 ζ = 0.43 彈簧在 +95ms 呈現 +1.7%～+2.1% Q 彈浮回！
  const reboundKick = lerp(8.2, 11.2, energy);
  for (const v of mesh.verts) {
    const zoneW = v.muscleW[beanIdx];
    if (zoneW <= 0.002) {
      v.vx = 0;
      v.vy = 0;
      continue;
    }
    // 保留回彈方向慣性、不把速度砍死成 0.32×，改為朝原位外推飽滿浮起！
    v.vx = v.vx * 0.42 - v.dx * reboundKick * zoneW;
    v.vy = v.vy * 0.42 - v.dy * reboundKick * zoneW;
  }
}

// 每幀步進 24×24 單顆肌肉隔離軟肉網格
function stepPawMesh(
  mesh,
  dt,
  {
    pointerX = 256,
    pointerY = 290,
    inside = false,
    down = false,
    activePadId = null,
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

  // 解析目前被按到的確切肉球索引（0=main, 1..4=toe0..toe3）
  const resolvedBeanIdx = activePadId != null
    ? padIdToBeanIndex(activePadId)
    : (activePadKind === "palm" ? 0 : -1);
  if (down && resolvedBeanIdx >= 0) {
    mesh.activeBeanIdx = resolvedBeanIdx;
    mesh.lastBeanIdx = resolvedBeanIdx;
  } else if (!down) {
    mesh.activeBeanIdx = -1;
  }

  mesh.bloomAmount = clamp(bloomAmount, 0, 1.12);

  // 將按壓與懸停點位（以當前閉掌基準座標追蹤，若有開花時反算回閉掌對應位置供 3D 法線中心與遮罩一致）
  const activeMeta = resolvedBeanIdx >= 0 ? REST_BEANS[resolvedBeanIdx] : null;
  const isHoldingBean = Boolean(down && activeMeta);
  mesh.isPressing = isHoldingBean;

  const targetPress = isHoldingBean ? clamp(pressure, 0, 0.85) : 0;
  if (isHoldingBean) {
    const curGeom = getInterpolatedBeanGeometry(activeMeta.id, mesh.bloomAmount);
    const relX = clamp(pointerX - curGeom.cx, -curGeom.rx * 0.72, curGeom.rx * 0.72);
    const relY = clamp(pointerY - curGeom.cy, -curGeom.ry * 0.72, curGeom.ry * 0.72);
    const restTargetX = activeMeta.cx + relX;
    const restTargetY = activeMeta.cy + relY;
    mesh.pressX = lerp(mesh.pressX, restTargetX, clamp(safeDt * 24, 0, 1));
    mesh.pressY = lerp(mesh.pressY, restTargetY, clamp(safeDt * 24, 0, 1));
    // 按壓時溫柔順暢沉進毛堆，並達軟底緩衝飽和
    mesh.pressStrength = lerp(mesh.pressStrength, targetPress, clamp(safeDt * 36, 0, 1));
    mesh.peakForce = Math.max(mesh.peakForce, mesh.pressStrength, targetPress);
    // 極微溫和透粉泛亮（上限嚴格壓在 <= 0.16，徹底告別「缺血虐貓」死白！）
    const targetBlanch = smoothstep(0.56, 0.85, mesh.pressStrength) * 0.15;
    mesh.blanchLevel = clamp(lerp(mesh.blanchLevel, targetBlanch, clamp(safeDt * 12, 0, 1)), 0, MAX_BLANCH_LEVEL);
    mesh.reboundPlump = lerp(mesh.reboundPlump, 0, clamp(safeDt * 24, 0, 1));
    mesh.releaseElapsed = 99;
  } else {
    // 放開時依最大壓深決定自然回浮節奏：輕點 ~0.12s 輕快浮回、長按 ~0.20–0.24s 溫柔飽滿彈回！
    const depthFrac = clamp((mesh.peakForce - 0.22) / 0.62, 0, 1);
    const opticalDecayRate = lerp(24.0, 13.5, depthFrac);
    const blanchRefillRate = lerp(24.0, 14.0, depthFrac);
    mesh.pressStrength *= Math.exp(-safeDt * opticalDecayRate);
    mesh.blanchLevel *= Math.exp(-safeDt * blanchRefillRate);
    if (mesh.releaseElapsed < 2.0) mesh.releaseElapsed += safeDt;
    if (mesh.pressStrength < 0.003) mesh.pressStrength = 0;
    if (mesh.blanchLevel < 0.002) mesh.blanchLevel = 0;
  }

  if (inside && hoverPadId && !down) {
    mesh.hoverX = lerp(mesh.hoverX, pointerX, clamp(safeDt * 18, 0, 1));
    mesh.hoverY = lerp(mesh.hoverY, pointerY, clamp(safeDt * 18, 0, 1));
  }
  mesh.hoverStrength = lerp(mesh.hoverStrength, inside && hoverPadId && !down ? 1 : 0, clamp(safeDt * 12, 0, 1));

  // 揉捏剪力在按住時保持溫柔皮表黏滯牽引，鬆手快速回零
  const shearDecay = down ? Math.exp(-safeDt * 1.8) : Math.exp(-safeDt * 20.0);
  mesh.kneadShearX *= shearDecay;
  mesh.kneadShearY *= shearDecay;

  const isPalmPress = resolvedBeanIdx === 0;
  const pressEff = isHoldingBean ? mesh.pressStrength : 0;
  const sinkScale = computeSinkScaleForForce(pressEff) * (isPalmPress ? 0.90 : 1.0); // 輕點 ≈ -2.7%～-3.0% → 長按 ≈ -6.9%～-7.2%
  const sinkDropY = (isPalmPress ? 2.4 : 1.9) * clamp(pressEff / 0.84, 0, 1); // 溫柔 Z 沉落差 1.5–2.5px
  const hoverBeanIdx = !down && hoverPadId ? padIdToBeanIndex(hoverPadId) : -1;
  const hoverEff = mesh.hoverStrength;

  // 長按警告微顫僅作用於掌上四趾區，手腕仍鎖死
  const tremX = tremorAmp > 0.01 ? Math.sin(time * 58) * tremorAmp * 1.15 : 0;
  const tremY = tremorAmp > 0.01 ? Math.cos(time * 52) * tremorAmp * 0.78 : 0;
  const recoil512 = recoilY * 1.15;

  const activeZoneIdx = resolvedBeanIdx >= 0 ? resolvedBeanIdx : mesh.lastBeanIdx;

  // 動態彈簧參數：
  // - 按住下沉階段：跟手平穩沉入毛堆（ζ_hold = 0.72，90ms 輕點即穩妥沉至 -3%、650ms 穩達 -7%）
  // - 放開回彈階段：單顆專屬 Q 彈回彈（ζ = 0.43，輕點 ~0.12s 輕快彈回、長按 +95ms 飽滿浮起 +1.6%～+2.2% 並於 ~0.22s 柔和歸位！）
  const depthFracSpring = clamp((mesh.peakForce - 0.22) / 0.62, 0, 1);
  const dynamicKHome = isHoldingBean ? 640 : lerp(980, 640, depthFracSpring);
  const dynamicZeta = isHoldingBean ? MESH_HOLD_DAMPING_RATIO : MESH_REBOUND_DAMPING_RATIO;
  const dynamicCDamp = 2 * dynamicZeta * Math.sqrt(dynamicKHome);

  // 計算 3D 透視下沉收斂中心（65% 肉球幾何中心 + 35% 指壓點，讓整顆肉球整體往毛堆裡均勻下沉並微向指腹傾靠）
  const sinkAnchorX = activeMeta ? lerp(activeMeta.cx, mesh.pressX, 0.35) : mesh.pressX;
  const sinkAnchorY = activeMeta ? lerp(activeMeta.cy, mesh.pressY, 0.35) : mesh.pressY;
  const beanMaxR = activeMeta ? Math.max(activeMeta.rx, activeMeta.ry) : 40;

  for (let i = 0; i < verts.length; i += 1) {
    const v = verts[i];
    const wristFree = 1 - v.wristPin;
    if (wristFree <= 0.001) {
      v.dx = 0;
      v.dy = 0;
      v.vx = 0;
      v.vy = 0;
      continue;
    }

    let tx = tremX * wristFree;
    let ty = (recoil512 + tremY) * wristFree;

    // 1) 游標懸停某顆肉球：僅該顆肉球極細微迎觸（<= 1.0px），不驚動鄰豆！
    if (hoverEff > 0.01 && hoverBeanIdx >= 0) {
      const hw = v.muscleW[hoverBeanIdx] * hoverEff;
      if (hw > 0.002) {
        const hx = v.rx - mesh.hoverX;
        const hy = v.ry - mesh.hoverY;
        const hd = Math.hypot(hx, hy);
        const hnx = hd > 0.5 ? hx / hd : 0;
        const hny = hd > 0.5 ? hy / hd : 0;
        tx += hnx * 0.75 * hw;
        ty += (hny * 0.75 - 0.55) * hw;
      }
    }

    // 2) 真實 3D 透視沉毛堆下沉：被按到的那顆肉球本體（嚴格限 v.muscleW[resolvedBeanIdx]）向中心微縮下沉（-3% → -7%）
    //    ＋ 1.5–2.5px 輕微向下沉移；外緣僅極克制柔軟微靠（<= 2.2px，徹底去放大感、零全掌串擾！）
    if (pressEff > 0.005 && resolvedBeanIdx >= 0) {
      const zoneW = v.muscleW[resolvedBeanIdx];
      if (zoneW > 0.002) {
        const ox = v.rx - sinkAnchorX;
        const oy = v.ry - sinkAnchorY;
        const dist = Math.hypot(ox, oy);
        const rn = dist / Math.max(1, beanMaxR);
        // 肉球本體均勻 3D 內縮；外緣毛圈（rn > 0.92）自然柔和收斂（<= 2.2px）絕不外鼓放大
        const edgeSoftCap = rn <= 0.95 ? 1.0 : Math.exp(-Math.pow((rn - 0.95) / 0.45, 2));
        const shrinkX = -ox * sinkScale * edgeSoftCap;
        const shrinkY = -oy * sinkScale * edgeSoftCap;
        // 中心略深一點點形成溫柔球面下沉，外緣自然跟沉
        const dropProfile = 0.65 + 0.35 * Math.exp(-Math.pow(rn / 0.82, 2));

        tx += (shrinkX + mesh.kneadShearX) * zoneW;
        ty += (shrinkY + sinkDropY * dropProfile + mesh.kneadShearY) * zoneW;
      }
    }

    // 3) 嚴格區域閘控鄰域耦合：只允許活躍肉球區內部平滑柔順，徹底阻止震波洩漏到其餘 4 顆與手腕！
    const zoneGate = activeZoneIdx >= 0 ? v.muscleW[activeZoneIdx] : 0;
    let lapX = 0;
    let lapY = 0;
    if (zoneGate > 0.01) {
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
      if (nbCount > 0) {
        lapX = (nbX / nbCount - v.dx) * zoneGate;
        lapY = (nbY / nbCount - v.dy) * zoneGate;
      }
    }

    // 單顆專屬彈簧阻尼積分（按住平穩沉毛堆 ζ=0.72；放開單顆 Q 彈飽滿回彈 ζ=0.43！）
    const kHome = dynamicKHome * (1 + v.wristPin * 1.2);
    const cDamp = dynamicCDamp * (1 + v.wristPin * 0.5);
    const fx = (tx - v.dx) * kHome + lapX * MESH_K_NEIGHBOR - v.vx * cDamp;
    const fy = (ty - v.dy) * kHome + lapY * MESH_K_NEIGHBOR - v.vy * cDamp;

    v.vx += fx * safeDt;
    v.vy += fy * safeDt;
  }

  for (let i = 0; i < verts.length; i += 1) {
    const v = verts[i];
    if (v.wristPin >= 0.999) continue;
    v.dx = clamp(v.dx + v.vx * safeDt, -22, 22);
    v.dy = clamp(v.dy + v.vy * safeDt, -22, 22);
  }

  // 追蹤放開後該顆活躍肉球的飽滿浮起量（reboundPlump ∈ [0, 1]），讓飽滿彈回瞬間同步亮出溫潤球面微光！
  if (!isHoldingBean && mesh.lastBeanIdx >= 0) {
    const lastId = PAW_BEAN_ORDER[mesh.lastBeanIdx] || "main";
    const scaleNow = measureBeanRadialScale(mesh, lastId);
    const overshootPct = Math.max(0, scaleNow - 1.0);
    const targetPlump = clamp(overshootPct / 0.022, 0, 1);
    mesh.reboundPlump = lerp(mesh.reboundPlump, targetPlump, clamp(safeDt * 26, 0, 1));
    if (mesh.reboundPlump < 0.005) mesh.reboundPlump = 0;
    if (mesh.pressStrength === 0 && mesh.blanchLevel === 0 && mesh.reboundPlump === 0 && mesh.releaseElapsed > 0.45) {
      mesh.peakForce = 0;
    }
  }
}

// 精準量測指定肉球當前在 24×24 網格上的徑向縮放比（1.000 = 靜止，<1.0 = 3D 下沉內縮如 0.930/-7.0%，>1.0 = 放開飽滿浮起如 1.018/+1.8%）
function measureBeanRadialScale(mesh, beanId = "main") {
  const meta = PAW_BEAN_LAYERS[beanId];
  if (!mesh || !meta) return 1;
  let sumRest = 0;
  let sumWarped = 0;
  // 在肉球輪廓 0.72R 處取 12 個等角點，排除整體平移、精準量出純徑向縮放比！
  const centerW = sampleWarpedPoint(mesh, meta.cx, meta.cy);
  const samples = 12;
  for (let k = 0; k < samples; k += 1) {
    const a = (Math.PI * 2 * k) / samples;
    const lx = Math.cos(a) * meta.rx * 0.72;
    const ly = Math.sin(a) * meta.ry * 0.72;
    const ca = Math.cos(meta.angle || 0);
    const sa = Math.sin(meta.angle || 0);
    const px = meta.cx + lx * ca - ly * sa;
    const py = meta.cy + lx * sa + ly * ca;
    const restR = Math.hypot(px - meta.cx, py - meta.cy);
    const wp = sampleWarpedPoint(mesh, px, py);
    const warpedR = Math.hypot(wp.x - centerW.x, wp.y - centerW.y);
    sumRest += restR;
    sumWarped += warpedR;
  }
  return sumRest > 1e-4 ? sumWarped / sumRest : 1;
}

// 雙線性插值查詢任意 512 基準座標在當前單顆肌肉變形網格上的精準偏移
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

// 供單元測試與 QA 接觸表精準量測 5 顆肉球與手腕的位移隔離度（證明 0 果凍全掌串擾！）
function computeBeanIsolationMetrics(mesh) {
  const maxByBean = { main: 0, toe0: 0, toe1: 0, toe2: 0, toe3: 0, wrist: 0 };
  const beanKeys = ["main", "toe0", "toe1", "toe2", "toe3"];

  for (const v of mesh.verts) {
    const d = Math.hypot(v.dx, v.dy);
    if (v.ry >= 386) {
      if (d > maxByBean.wrist) maxByBean.wrist = d;
    }
    if (v.ownerBean >= 0) {
      const key = beanKeys[v.ownerBean];
      if (d > maxByBean[key]) maxByBean[key] = d;
    }
  }
  return maxByBean;
}

// 供單元測試量測網格變形幅度、開花跨距（結合真實雙圖張開座標）與阻尼表現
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
  const t = clamp(mesh.bloomAmount || 0, 0, 1);
  const toe0Geom = getInterpolatedBeanGeometry("toe0", t);
  const toe3Geom = getInterpolatedBeanGeometry("toe3", t);
  const toe0W = sampleWarpedPoint(mesh, TOES_REST[0].cx, TOES_REST[0].cy);
  const toe3W = sampleWarpedPoint(mesh, TOES_REST[3].cx, TOES_REST[3].cy);
  const restSpan = TOES_REST[3].cx - TOES_REST[0].cx;
  const warpedSpan = (toe3Geom.cx + toe3W.dx) - (toe0Geom.cx + toe0W.dx);
  return {
    vertexCount: mesh.verts.length,
    triangleCount: mesh.div * mesh.div * 2,
    maxDisp,
    meanDisp: activeCount > 0 ? sumDisp / activeCount : 0,
    maxVel,
    toeSpanRatio: restSpan > 0 ? warpedSpan / restSpan : 1,
    kneadShear: Math.hypot(mesh.kneadShearX, mesh.kneadShearY),
    isolation: computeBeanIsolationMetrics(mesh),
  };
}

// --- 零接縫純 Canvas 2D 逐像素渲染核心：雙圖對位光學變形（Rest ⇄ Spready）＋ 單顆肌肉變形 ＋ 逐像素 3D 表面法線凹陷重打光 ---

const WARP_BUF_SIZE = 448;
let warpCanvas = null;
let warpCtx = null;
let warpImgData = null;
let dispXGrid = null;
let dispYGrid = null;
let morphVxGrid = null;
let morphVyGrid = null;
let cachedMorphT = -1;

// 候選 B 原圖左上方主光向量與 Blinn-Phong 絲絨半角向量（單位向量）
const LIGHT_X = -0.6143;
const LIGHT_Y = -0.7134;
const LIGHT_Z = 0.3369;
const HALF_X = -0.3712;
const HALF_Y = -0.4311;
const HALF_Z = 0.8224;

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

// 雙線性預乘取樣小工具（inline 展開於下方熱迴圈確保 60fps）
function ensureMorphFieldGrid(cols, rows, div, srcS, morphT) {
  const nVerts = cols * rows;
  if (!morphVxGrid || morphVxGrid.length !== nVerts) {
    morphVxGrid = new Float32Array(nVerts);
    morphVyGrid = new Float32Array(nVerts);
    cachedMorphT = -1;
  }
  if (Math.abs(morphT - cachedMorphT) < 0.0005) return;
  cachedMorphT = morphT;

  for (let iy = 0; iy < rows; iy += 1) {
    const ry = (iy / div) * srcS;
    const rowOff = iy * cols;
    for (let ix = 0; ix < cols; ix += 1) {
      const rx = (ix / div) * srcS;
      const mv = evaluateMorphVectorAt(rx, ry, morphT);
      morphVxGrid[rowOff + ix] = mv.vx;
      morphVyGrid[rowOff + ix] = mv.vy;
    }
  }
}

function drawWarpedPawMesh(
  ctx,
  restCanvas,
  mesh,
  dstX,
  dstY,
  dstW,
  dstH,
  {
    spreadyCanvas = null,
    bloomAmount = 0,
    beanStyle = null,
  } = {},
) {
  if (!restCanvas || !mesh) return;

  const { div, cols, rows, verts, size: srcS } = mesh;
  let maxDisp = 0;
  for (let i = 0; i < verts.length; i += 1) {
    const v = verts[i];
    const adx = v.dx < 0 ? -v.dx : v.dx;
    const ady = v.dy < 0 ? -v.dy : v.dy;
    if (adx > maxDisp) maxDisp = adx;
    if (ady > maxDisp) maxDisp = ady;
  }

  const morphT = spreadyCanvas && spreadyCanvas._pawPremul ? clamp(bloomAmount, 0, 1) : 0;
  const pressP = clamp(mesh.pressStrength || 0, 0, 0.86);
  const depthNorm = clamp(pressP / 0.84, 0, 1);
  const blanchP = clamp(mesh.blanchLevel || 0, 0, MAX_BLANCH_LEVEL);
  const plumpP = clamp(mesh.reboundPlump || 0, 0, 1);
  const flushP = smoothstep(0.16, 0.82, pressP);
  const aoP = smoothstep(0.10, 0.84, pressP);
  const needsPixelRelight = (pressP > 0.01 || blanchP > 0.005 || plumpP > 0.02) && (mesh.activeBeanIdx >= 0 || mesh.lastBeanIdx >= 0);

  const restPremul = restCanvas._pawPremul;
  const spreadyPremul = spreadyCanvas?._pawPremul || null;

  // 完全靜止、未開花且無按壓凹陷打光：零開銷硬體直貼！
  if (maxDisp < 0.08 && morphT < 0.004 && !needsPixelRelight) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(restCanvas, dstX, dstY, dstW, dstH);
    ctx.restore();
    return;
  }
  // 完全滿額開花靜止、無網格位移且無按壓：直接硬體直貼高清張開母圖！
  if (maxDisp < 0.08 && morphT > 0.996 && spreadyCanvas && !needsPixelRelight) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(spreadyCanvas, dstX, dstY, dstW, dstH);
    ctx.restore();
    return;
  }
  if (!restPremul) {
    ctx.drawImage(restCanvas, dstX, dstY, dstW, dstH);
    return;
  }

  const buf = ensureWarpBuffer();
  if (!buf) return;

  const nVerts = cols * rows;
  if (!dispXGrid || dispXGrid.length !== nVerts) {
    dispXGrid = new Float32Array(nVerts);
    dispYGrid = new Float32Array(nVerts);
  }
  const hasMeshDisp = maxDisp >= 0.08;
  if (hasMeshDisp) {
    for (let i = 0; i < nVerts; i += 1) {
      dispXGrid[i] = verts[i].dx;
      dispYGrid[i] = verts[i].dy;
    }
  }

  const useDualMorph = Boolean(spreadyPremul && morphT > 0.004 && morphT < 0.996);
  const usePureSpready = Boolean(spreadyPremul && morphT >= 0.996);
  const fadeSplay = useDualMorph ? smoothstep(0.05, 0.95, morphT) : (usePureSpready ? 1 : 0);
  const fadeRest = 1 - fadeSplay;
  if (useDualMorph) {
    ensureMorphFieldGrid(cols, rows, div, srcS, morphT);
  }

  // 準備逐像素 3D 沉毛堆重打光參數（高毛緣環狀立體毛影 Fur-Bed Rim Shadow ＋ 柔和暖玫折光 ＋ 放開飽滿浮光，徹底零虐貓黑坑死白！）
  const activeBeanIdx = mesh.activeBeanIdx >= 0 ? mesh.activeBeanIdx : mesh.lastBeanIdx;
  const activeBeanCode = activeBeanIdx + 1; // 1=main, 2=toe0, 3=toe1, 4=toe2, 5=toe3
  const activeBeanId = PAW_BEAN_ORDER[activeBeanIdx] || "main";
  const isPalmActive = activeBeanIdx === 0;
  const rIndent = isPalmActive ? 42.0 : 26.0;
  const invRIndent = 1 / rIndent;

  // 計算當前活躍肉球與指壓點在畫面空間（512）的真實中心
  const restBeanMeta = REST_BEANS[activeBeanIdx] || MAIN_META;
  const curBeanGeom = getInterpolatedBeanGeometry(activeBeanId, morphT);
  const pressRelX = mesh.pressX - restBeanMeta.cx;
  const pressRelY = mesh.pressY - restBeanMeta.cy;
  const pressMeshW = hasMeshDisp ? sampleWarpedPoint(mesh, mesh.pressX, mesh.pressY) : { dx: 0, dy: 0 };
  const pressCenterX = curBeanGeom.cx + pressRelX + pressMeshW.dx * 0.45;
  const pressCenterY = curBeanGeom.cy + pressRelY + pressMeshW.dy * 0.45;
  const beanCenterX = curBeanGeom.cx;
  const beanCenterY = curBeanGeom.cy;
  const beanSpanR = Math.max(16, Math.max(curBeanGeom.rx, curBeanGeom.ry));

  // 包圍整顆活躍肉球＋16px 毛緣，確保 360° 環狀立體毛影完整零切角！
  const beanBoxR = beanSpanR + 18;
  const relightMinX = Math.min(beanCenterX - beanBoxR, pressCenterX - rIndent * 2.1);
  const relightMaxX = Math.max(beanCenterX + beanBoxR, pressCenterX + rIndent * 2.1);
  const relightMinY = Math.min(beanCenterY - beanBoxR, pressCenterY - rIndent * 2.1);
  const relightMaxY = Math.max(beanCenterY + beanBoxR, pressCenterY + rIndent * 2.1);

  const isDarkBean = Boolean(beanStyle?.isDarkBean);
  const shCol = beanStyle?.indentShadow || (isDarkBean ? [28, 18, 36] : [172, 82, 106]);
  const furBedCol = beanStyle?.furBedShadow || (isDarkBean ? [12, 8, 18] : [126, 62, 80]);
  const blCol = beanStyle?.blanchCol || (isDarkBean ? [148, 128, 154] : [255, 232, 238]);
  const flCol = beanStyle?.flushCol || (isDarkBean ? [146, 88, 124] : [244, 120, 148]);
  const spCol = beanStyle?.velvetSpec || (isDarkBean ? [220, 200, 230] : [255, 246, 248]);

  const restBeanIdMap = restCanvas._pawBeanId;
  const restBeanAlphaMap = restCanvas._pawBeanAlpha;
  const restRimAoMap = restCanvas._pawBeanRimAo;
  const restRimOwnerMap = restCanvas._pawRimOwner;
  const restEdgeDepthMap = restCanvas._pawBeanEdgeDepth;

  const splayBeanIdMap = spreadyCanvas?._pawBeanId || null;
  const splayBeanAlphaMap = spreadyCanvas?._pawBeanAlpha || null;
  const splayRimAoMap = spreadyCanvas?._pawRimAo || null;
  const splayRimOwnerMap = spreadyCanvas?._pawRimOwner || null;
  const splayEdgeDepthMap = spreadyCanvas?._pawBeanEdgeDepth || null;

  const out = buf.imgData.data;
  out.fill(0);

  // 輸出畫布涵蓋 [−16, 528] 共 544×544 空間（確保最寬張開外趾也 0 裁切！）
  const pad512 = 16;
  const span512 = srcS + pad512 * 2;
  const step512 = span512 / WARP_BUF_SIZE;
  const invCell = div / srcS;
  const maxGridIdx = div - 1;
  const srcMax = srcS - 1.001;

  // 動態收窄有效像素掃描包圍框（開花時涵蓋較寬外趾 x∈[24..492]）
  const marginPix = Math.ceil(maxDisp + 14);
  const minBoundX = morphT > 0.01 ? 26 : 66;
  const maxBoundX = morphT > 0.01 ? 490 : 448;
  const yStart = Math.max(0, Math.floor((30 - marginPix + pad512) / step512));
  const yEnd = Math.min(WARP_BUF_SIZE, Math.ceil((502 + marginPix + pad512) / step512));
  const xStart = Math.max(0, Math.floor((minBoundX - marginPix + pad512) / step512));
  const xEnd = Math.min(WARP_BUF_SIZE, Math.ceil((maxBoundX + marginPix + pad512) / step512));

  for (let py = yStart; py < yEnd; py += 1) {
    const destY = py * step512 - pad512;
    const rowOut = py * WARP_BUF_SIZE;
    const inRelightY = needsPixelRelight && destY >= relightMinY && destY <= relightMaxY;

    for (let px = xStart; px < xEnd; px += 1) {
      const destX = px * step512 - pad512;

      // 步驟 1：若有單顆肌肉位移，以 3 步阻尼固定點反解得無肌肉變形座標 (uBase, vBase)
      let uBase = destX;
      let vBase = destY;
      if (hasMeshDisp) {
        for (let iter = 0; iter < 3; iter += 1) {
          const gu = uBase * invCell;
          const gv = vBase * invCell;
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

          uBase += (destX - (uBase + dx)) * 0.90;
          vBase += (destY - (vBase + dy)) * 0.90;
        }
      }

      // 步驟 2：依開花進度取樣 Rest／Splayed 雙圖對位光學融合（預乘 Alpha 雙線性，0 黑邊、0 奶油邊、0 重影！）
      let pr = 0;
      let pg = 0;
      let pb = 0;
      let a = 0;
      let maskU = uBase;
      let maskV = vBase;
      let useSplayMask = usePureSpready;

      if (useDualMorph) {
        // 從 25×25 光學位移場雙線性查表 V(uBase, vBase; morphT)
        const gu = uBase * invCell;
        const gv = vBase * invCell;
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

        const mvx = morphVxGrid[r0] * w00 + morphVxGrid[r0 + 1] * w10 + morphVxGrid[r1] * w01 + morphVxGrid[r1 + 1] * w11;
        const mvy = morphVyGrid[r0] * w00 + morphVyGrid[r0 + 1] * w10 + morphVyGrid[r1] * w01 + morphVyGrid[r1 + 1] * w11;

        // Rest 往前變形取樣 U0、Spready 逆向對位取樣 U1
        const u0 = uBase - morphT * mvx;
        const v0 = vBase - morphT * mvy;
        const u1 = uBase + (1 - morphT) * mvx;
        const v1 = vBase + (1 - morphT) * mvy;

        if (u0 >= 0 && u0 < srcMax && v0 >= 0 && v0 < srcMax) {
          const sx0 = u0 | 0;
          const sy0 = v0 | 0;
          const tx = u0 - sx0;
          const ty = v0 - sy0;
          const itx = 1 - tx;
          const ity = 1 - ty;
          const idx00 = (sy0 * srcS + sx0) * 4;
          const idx10 = idx00 + 4;
          const idx01 = idx00 + srcS * 4;
          const idx11 = idx01 + 4;
          const a00 = restPremul[idx00 + 3];
          const a10 = restPremul[idx10 + 3];
          const a01 = restPremul[idx01 + 3];
          const a11 = restPremul[idx11 + 3];
          if ((a00 | a10 | a01 | a11) !== 0) {
            const f00 = itx * ity;
            const f10 = tx * ity;
            const f01 = itx * ty;
            const f11 = tx * ty;
            pr += (restPremul[idx00] * f00 + restPremul[idx10] * f10 + restPremul[idx01] * f01 + restPremul[idx11] * f11) * fadeRest;
            pg += (restPremul[idx00 + 1] * f00 + restPremul[idx10 + 1] * f10 + restPremul[idx01 + 1] * f01 + restPremul[idx11 + 1] * f11) * fadeRest;
            pb += (restPremul[idx00 + 2] * f00 + restPremul[idx10 + 2] * f10 + restPremul[idx01 + 2] * f01 + restPremul[idx11 + 2] * f11) * fadeRest;
            a += (a00 * f00 + a10 * f10 + a01 * f01 + a11 * f11) * fadeRest;
          }
        }

        if (u1 >= 0 && u1 < srcMax && v1 >= 0 && v1 < srcMax) {
          const sx0 = u1 | 0;
          const sy0 = v1 | 0;
          const tx = u1 - sx0;
          const ty = v1 - sy0;
          const itx = 1 - tx;
          const ity = 1 - ty;
          const idx00 = (sy0 * srcS + sx0) * 4;
          const idx10 = idx00 + 4;
          const idx01 = idx00 + srcS * 4;
          const idx11 = idx01 + 4;
          const a00 = spreadyPremul[idx00 + 3];
          const a10 = spreadyPremul[idx10 + 3];
          const a01 = spreadyPremul[idx01 + 3];
          const a11 = spreadyPremul[idx11 + 3];
          if ((a00 | a10 | a01 | a11) !== 0) {
            const f00 = itx * ity;
            const f10 = tx * ity;
            const f01 = itx * ty;
            const f11 = tx * ty;
            pr += (spreadyPremul[idx00] * f00 + spreadyPremul[idx10] * f10 + spreadyPremul[idx01] * f01 + spreadyPremul[idx11] * f11) * fadeSplay;
            pg += (spreadyPremul[idx00 + 1] * f00 + spreadyPremul[idx10 + 1] * f10 + spreadyPremul[idx01 + 1] * f01 + spreadyPremul[idx11 + 1] * f11) * fadeSplay;
            pb += (spreadyPremul[idx00 + 2] * f00 + spreadyPremul[idx10 + 2] * f10 + spreadyPremul[idx01 + 2] * f01 + spreadyPremul[idx11 + 2] * f11) * fadeSplay;
            a += (a00 * f00 + a10 * f10 + a01 * f01 + a11 * f11) * fadeSplay;
          }
        }

        if (fadeSplay >= 0.5) {
          maskU = u1;
          maskV = v1;
          useSplayMask = true;
        } else {
          maskU = u0;
          maskV = v0;
          useSplayMask = false;
        }
      } else {
        if (uBase < 0 || uBase >= srcMax || vBase < 0 || vBase >= srcMax) continue;
        const srcBuf = usePureSpready ? spreadyPremul : restPremul;
        const sx0 = uBase | 0;
        const sy0 = vBase | 0;
        const tx = uBase - sx0;
        const ty = vBase - sy0;
        const itx = 1 - tx;
        const ity = 1 - ty;
        const idx00 = (sy0 * srcS + sx0) * 4;
        const idx10 = idx00 + 4;
        const idx01 = idx00 + srcS * 4;
        const idx11 = idx01 + 4;
        const a00 = srcBuf[idx00 + 3];
        const a10 = srcBuf[idx10 + 3];
        const a01 = srcBuf[idx01 + 3];
        const a11 = srcBuf[idx11 + 3];
        if ((a00 | a10 | a01 | a11) === 0) continue;
        const f00 = itx * ity;
        const f10 = tx * ity;
        const f01 = itx * ty;
        const f11 = tx * ty;
        a = a00 * f00 + a10 * f10 + a01 * f01 + a11 * f11;
        if (a < 1.0) continue;
        pr = srcBuf[idx00] * f00 + srcBuf[idx10] * f10 + srcBuf[idx01] * f01 + srcBuf[idx11] * f11;
        pg = srcBuf[idx00 + 1] * f00 + srcBuf[idx10 + 1] * f10 + srcBuf[idx01 + 1] * f01 + srcBuf[idx11 + 1] * f11;
        pb = srcBuf[idx00 + 2] * f00 + srcBuf[idx10 + 2] * f10 + srcBuf[idx01 + 2] * f01 + srcBuf[idx11 + 2] * f11;
      }

      if (a < 1.0) continue;

      const invA = 255 / a;
      let rOut = pr * invA;
      let gOut = pg * invA;
      let bOut = pb * invA;

      // 步驟 3：逐像素 3D 沉毛堆重打光（高毛緣立體環狀毛影 Fur-Bed Rim Shadow ＋ 柔和暖粉折光 ＋ 極微柔光內收 ＋ 放開飽滿浮光！）
      if (inRelightY && destX >= relightMinX && destX <= relightMaxX && maskU >= 0 && maskU < srcMax && maskV >= 0 && maskV < srcMax) {
        const mIdx = (maskV | 0) * srcS + (maskU | 0);
        const bIdArr = useSplayMask && splayBeanIdMap ? splayBeanIdMap : restBeanIdMap;
        const bAlphaArr = useSplayMask && splayBeanAlphaMap ? splayBeanAlphaMap : restBeanAlphaMap;
        const rimAoArr = useSplayMask && splayRimAoMap ? splayRimAoMap : restRimAoMap;
        const rimOwnArr = useSplayMask && splayRimOwnerMap ? splayRimOwnerMap : restRimOwnerMap;
        const edgeDepthArr = useSplayMask && splayEdgeDepthMap ? splayEdgeDepthMap : restEdgeDepthMap;

        const beanMask = bIdArr && bIdArr[mIdx] === activeBeanCode ? bAlphaArr[mIdx] / 255 : 0;
        const rimAoMask = rimOwnArr && rimOwnArr[mIdx] === activeBeanCode ? rimAoArr[mIdx] / 255 : 0;
        const edgeRing = edgeDepthArr && beanMask > 0.02 ? edgeDepthArr[mIdx] / 255 : 0;

        if (beanMask > 0.02) {
          // 3a) 整體 3D 沉入毛堆高度明度差（讓下沉的單顆肉球自然與周圍較高毛面與鄰豆拉出立體 Z 軸落差，絕非瘀青！）
          if (depthNorm > 0.01) {
            const zDim = depthNorm * beanMask * (isDarkBean ? 0.09 : 0.11);
            rOut = rOut + (shCol[0] - rOut) * zDim;
            gOut = gOut + (shCol[1] - gOut) * zDim;
            bOut = bOut + (shCol[2] - bOut) * zDim;
          }

          // 3b) 核心視覺焦點：高毛緣投下之立體環狀毛影（Fur-Bed Rim Shadow）
          //     周圍比肉球更高的蓬鬆毛堆從左上主光方向往肉球外緣投下立體環狀柔影，深淺隨下沉進度平滑加深！
          if (edgeRing > 0.01 && depthNorm > 0.01) {
            const dirDot = ((destX - beanCenterX) * LIGHT_X + (destY - beanCenterY) * LIGHT_Y) / beanSpanR;
            const furWallFactor = clamp(0.76 + 0.46 * dirDot, 0.48, 1.26);
            const furBedW = clamp(
              edgeRing * (0.12 + 0.40 * depthNorm) * furWallFactor * beanMask,
              0,
              isDarkBean ? 0.56 : 0.48,
            );
            if (furBedW > 0.004) {
              rOut = rOut + (furBedCol[0] - rOut) * furBedW;
              gOut = gOut + (furBedCol[1] - gOut) * furBedW;
              bOut = bOut + (furBedCol[2] - bOut) * furBedW;
            }
          }

          // 3c) 溫柔指腹 3D 緩曲面折光（取消機械外唇白環、暗壁壓在 ~40% 鎖暖玫色相、零硬凹黑坑與死白！）
          if (pressP > 0.01 || blanchP > 0.005) {
            const rx = destX - pressCenterX;
            const ry = (destY - pressCenterY) * 0.94;
            const dist = Math.hypot(rx, ry);
            const u = dist * invRIndent;

            if (u < 2.25) {
              const ePit = Math.exp(-(u * u) / 1.35);
              // 單調平滑廣幅指腹緩弧（徹底移除 eLip 外唇突起環，避免深色肉球出現人造白圈！）
              const dHdu = (2 * u / 1.35) * ePit;

              // 溫柔淺弧斜率（非鋼球硬凹洞）
              const slope = dHdu * pressP * (isDarkBean ? 0.30 : 0.28);
              const nxDir = dist > 0.25 ? rx / dist : 0;
              const nyDir = dist > 0.25 ? ry / dist : 0;
              const nxRaw = -nxDir * slope;
              const nyRaw = -nyDir * slope;
              const invN = 1 / Math.sqrt(nxRaw * nxRaw + nyRaw * nyRaw + 1);
              const Nx = nxRaw * invN;
              const Ny = nyRaw * invN;
              const Nz = invN;

              const ndotl = Nx * LIGHT_X + Ny * LIGHT_Y + Nz * LIGHT_Z;
              const deltaL = ndotl - LIGHT_Z;

              // 極微溫和透粉泛亮（blanchP <= 0.16，實際混合 < 2.5%，徹底告別缺血死白！）
              const blanchW = Math.exp(-(u * u) / 0.42) * blanchP * beanMask * (isDarkBean ? 0.10 : 0.15);
              if (blanchW > 0.003) {
                rOut = rOut + (blCol[0] - rOut) * blanchW;
                gOut = gOut + (blCol[1] - gOut) * blanchW;
                bOut = bOut + (blCol[2] - bOut) * blanchW;
              }

              // 柔和暖粉次表面折光（讓下沉的肉球保持活體溫潤嫩粉，毫無瘀青感！）
              const warmBounce = Math.exp(-Math.pow((u - 0.65) / 0.65, 2)) * flushP * beanMask * (isDarkBean ? 0.12 : 0.16);
              if (warmBounce > 0.004) {
                rOut = rOut + (flCol[0] - rOut) * warmBounce;
                gOut = gOut + (flCol[1] - gOut) * warmBounce;
                bOut = bOut + (flCol[2] - bOut) * warmBounce;
              }

              // 溫柔暖玫暗壁（原暗度 ~40%，柔和過渡不黑紫）
              const wallDark = deltaL < 0 ? -deltaL : 0;
              const pitSoftAO = ePit * 0.065 * pressP;
              const shadeW = clamp((wallDark * (isDarkBean ? 0.42 : 0.38) + pitSoftAO) * beanMask, 0, isDarkBean ? 0.28 : 0.23);
              if (shadeW > 0.004) {
                rOut = rOut + (shCol[0] - rOut) * shadeW;
                gOut = gOut + (shCol[1] - gOut) * shadeW;
                bOut = bOut + (shCol[2] - bOut) * shadeW;
              }

              // 球面柔光微微內收：極克制右下緩斜絲絨折射光澤（絕無生硬白圈！）
              if (deltaL > 0) {
                const ndoth = Math.max(0, Nx * HALF_X + Ny * HALF_Y + Nz * HALF_Z);
                const velvetPow = Math.pow(ndoth, isDarkBean ? 12 : 16);
                const rimMask = smoothstep(0.24, 0.72, u);
                const specW = clamp(
                  (deltaL * (isDarkBean ? 0.16 : 0.16) + velvetPow * deltaL * rimMask * pressP * (isDarkBean ? 0.16 : 0.15)) * beanMask,
                  0,
                  isDarkBean ? 0.18 : 0.16,
                );
                if (specW > 0.004) {
                  rOut = rOut + (spCol[0] - rOut) * specW;
                  gOut = gOut + (spCol[1] - gOut) * specW;
                  bOut = bOut + (spCol[2] - bOut) * specW;
                }
              }
            }
          }

          // 3d) 放開飽滿彈回瞬間：單顆肉球微幅浮回毛面時透出一絲圓潤暖嫩球面光澤！
          if (plumpP > 0.02) {
            const domeW = (1 - edgeRing * 0.72) * plumpP * beanMask * (isDarkBean ? 0.14 : 0.10);
            if (domeW > 0.004) {
              rOut = rOut + (spCol[0] - rOut) * domeW;
              gOut = gOut + (spCol[1] - gOut) * domeW;
              bOut = bOut + (spCol[2] - bOut) * domeW;
            }
          }
        }

        // 3e) 肉球外緊鄰毛根 0..9px 環狀毛窩柔影（與內側 Fur-Bed Rim Shadow 無縫銜接，把肉球溫柔托進毛堆裡！）
        if (rimAoMask > 0.02 && aoP > 0.01) {
          const aoW = rimAoMask * aoP * (isDarkBean ? 0.38 : 0.30);
          rOut = rOut * (1 - aoW * 0.85) + furBedCol[0] * (aoW * 0.22);
          gOut = gOut * (1 - aoW * 0.90) + furBedCol[1] * (aoW * 0.18);
          bOut = bOut * (1 - aoW * 0.92) + furBedCol[2] * (aoW * 0.18);
        }
      }

      const o = (rowOut + px) * 4;
      out[o] = rOut <= 0 ? 0 : rOut >= 255 ? 255 : rOut | 0;
      out[o + 1] = gOut <= 0 ? 0 : gOut >= 255 ? 255 : gOut | 0;
      out[o + 2] = bOut <= 0 ? 0 : bOut >= 255 ? 255 : bOut | 0;
      out[o + 3] = a >= 255 ? 255 : (a + 0.5) | 0;
    }
  }

  buf.ctx.putImageData(buf.imgData, 0, 0);

  const padDstX = (pad512 / srcS) * dstW;
  const padDstY = (pad512 / srcS) * dstH;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(buf.canvas, dstX - padDstX, dstY - padDstY, dstW + padDstX * 2, dstH + padDstY * 2);
  ctx.restore();
}

// --- 極克制觸覺輔助光暈（無進度條、無文字、無人造白霧圓圈：僅保留游標懸停微亮迎觸柔光，按壓完全交由真實 3D 沉毛堆物理與環狀毛影呈現！） ---

function drawTactileShadingOverlay(ctx, mesh, dstX, dstY, dstW, dstH) {
  if (!mesh) return;
  const sx = dstW / mesh.size;
  const sy = dstH / mesh.size;

  // 僅懸停微亮迎觸柔光
  if (mesh.hoverStrength > 0.02 && mesh.pressStrength < 0.08) {
    const wp = sampleWarpedPoint(mesh, mesh.hoverX, mesh.hoverY);
    const hx = dstX + wp.x * sx;
    const hy = dstY + wp.y * sy;
    const hr = 22 * sx;
    ctx.save();
    const hg = ctx.createRadialGradient(hx, hy, 2, hx, hy, hr);
    hg.addColorStop(0, `rgba(255, 252, 253, ${(0.12 * mesh.hoverStrength).toFixed(3)})`);
    hg.addColorStop(1, "rgba(255, 252, 253, 0)");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// --- 寫實半透明象牙粉光澤微彎小貓爪尖（精準對位真實張開手指母圖 4 趾毛鞘座標，根部深嵌毛鞘 0 縫隙！） ---

function drawRealisticClaws(ctx, mesh, dstX, dstY, dstW, dstH, clawExtend, effectiveBloom = 0) {
  if (clawExtend <= 0.02) return;
  const sx = dstW / mesh.size;
  const sy = dstH / mesh.size;
  const ext = clamp(clawExtend, 0, 1.12);
  const morphT = clamp(effectiveBloom, 0, 1);

  for (let i = 0; i < 4; i += 1) {
    const restTm = TOES_REST[i];
    const geom = getInterpolatedBeanGeometry(restTm.id, morphT);
    const localW = sampleWarpedPoint(mesh, restTm.tipX, restTm.tipY);
    const ang = geom.clawAngle;
    // 爪根向內縮入趾尖毛鞘 5px，讓半透明小爪尖自然從蓬鬆毛叢深處探出無懸空！
    const inset = 5.0;
    const bx = dstX + (geom.tipX - Math.sin(ang) * inset + localW.dx) * sx;
    const by = dstY + (geom.tipY + Math.cos(ang) * inset + localW.dy) * sy;
    const curveSign = i < 2 ? 1 : -1;
    const len = (24 + (i === 1 || i === 2 ? 4.5 : 0)) * ext * sx;
    const halfW = (4.8 + (i === 1 || i === 2 ? 0.5 : 0)) * (0.65 + 0.35 * ext) * sx;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ang);

    // 1) 毛鞘根部柔和暗影袋
    const pocketG = ctx.createRadialGradient(0, 2 * sy, 1, 0, 2 * sy, halfW * 2.1);
    pocketG.addColorStop(0, `rgba(42, 28, 30, ${(0.32 * Math.min(1, ext * 1.2)).toFixed(3)})`);
    pocketG.addColorStop(1, "rgba(42, 28, 30, 0)");
    ctx.fillStyle = pocketG;
    ctx.beginPath();
    ctx.ellipse(0, 1.5 * sy, halfW * 2.0, halfW * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2) 爪身在毛皮上的柔和投影
    ctx.save();
    ctx.translate(1.2 * sx, 2.2 * sy);
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.85, 2 * sy);
    ctx.quadraticCurveTo(-halfW * 0.9 - curveSign * 1.4 * sx, -len * 0.56, curveSign * 3.4 * sx, -len);
    ctx.quadraticCurveTo(halfW * 0.52 + curveSign * 0.8 * sx, -len * 0.45, halfW * 0.85, 2 * sy);
    ctx.closePath();
    ctx.fillStyle = `rgba(30, 22, 26, ${(0.18 * Math.min(1, ext)).toFixed(3)})`;
    ctx.fill();
    ctx.restore();

    // 3) 寫實半透明角質微彎小貓爪本體
    const traceClaw = () => {
      ctx.beginPath();
      ctx.moveTo(-halfW * 0.90, 3.4 * sy);
      ctx.bezierCurveTo(
        -halfW * 1.0 - curveSign * 1.7 * sx,
        -len * 0.36,
        -halfW * 0.36 + curveSign * 2.1 * sx,
        -len * 0.78,
        curveSign * 4.8 * sx,
        -len,
      );
      ctx.bezierCurveTo(
        halfW * 0.54 + curveSign * 2.6 * sx,
        -len * 0.64,
        halfW * 0.90,
        -len * 0.22,
        halfW * 0.90,
        3.4 * sy,
      );
      ctx.quadraticCurveTo(0, 5.2 * sy, -halfW * 0.90, 3.4 * sy);
      ctx.closePath();
    };

    traceClaw();
    const cg = ctx.createLinearGradient(0, 4 * sy, curveSign * 3.8 * sx, -len);
    cg.addColorStop(0, "rgba(218, 166, 172, 0.72)");
    cg.addColorStop(0.24, "rgba(244, 232, 224, 0.94)");
    cg.addColorStop(0.74, "rgba(255, 251, 246, 0.91)");
    cg.addColorStop(1, "rgba(255, 255, 255, 0.80)");
    ctx.fillStyle = cg;
    ctx.fill();

    // 爪根粉嫩角質心＋角質脊絲狀高光
    ctx.save();
    traceClaw();
    ctx.clip();
    const qg = ctx.createRadialGradient(0, 1.8 * sy, 0.5, 0, -len * 0.14, halfW * 1.12);
    qg.addColorStop(0, "rgba(214, 128, 140, 0.42)");
    qg.addColorStop(1, "rgba(214, 128, 140, 0)");
    ctx.fillStyle = qg;
    ctx.fillRect(-halfW * 1.4, -len * 0.5, halfW * 2.8, len * 0.65);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
    ctx.lineWidth = Math.max(0.85, 1.15 * sx);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.34, 0);
    ctx.quadraticCurveTo(-halfW * 0.22 + curveSign * 0.9 * sx, -len * 0.48, curveSign * 3.5 * sx, -len * 0.86);
    ctx.stroke();
    ctx.restore();

    traceClaw();
    ctx.strokeStyle = "rgba(118, 96, 100, 0.28)";
    ctx.lineWidth = Math.max(0.6, 0.75 * sx);
    ctx.lineJoin = "round";
    ctx.stroke();

    ctx.restore();
  }
}

__exp["MESH_DIV"] = MESH_DIV;
__exp["MESH_COLS"] = MESH_COLS;
__exp["MESH_ROWS"] = MESH_ROWS;
__exp["MESH_K_HOME"] = MESH_K_HOME;
__exp["MESH_REBOUND_DAMPING_RATIO"] = MESH_REBOUND_DAMPING_RATIO;
__exp["MESH_HOLD_DAMPING_RATIO"] = MESH_HOLD_DAMPING_RATIO;
__exp["MESH_C_DAMP"] = MESH_C_DAMP;
__exp["MESH_K_NEIGHBOR"] = MESH_K_NEIGHBOR;
__exp["MESH_DAMPING_RATIO"] = MESH_DAMPING_RATIO;
__exp["MAX_BLANCH_LEVEL"] = MAX_BLANCH_LEVEL;
__exp["computeAnalogForce"] = computeAnalogForce;
__exp["computeSinkScaleForForce"] = computeSinkScaleForForce;
__exp["padIdToBeanIndex"] = padIdToBeanIndex;
__exp["evaluateMorphVectorAt"] = evaluateMorphVectorAt;
__exp["getInterpolatedBeanGeometry"] = getInterpolatedBeanGeometry;
__exp["createPawMeshState"] = createPawMeshState;
__exp["applyMeshSquishImpulse"] = applyMeshSquishImpulse;
__exp["applyMeshKneadImpulse"] = applyMeshKneadImpulse;
__exp["applyMeshReleaseImpulse"] = applyMeshReleaseImpulse;
__exp["stepPawMesh"] = stepPawMesh;
__exp["measureBeanRadialScale"] = measureBeanRadialScale;
__exp["sampleWarpedPoint"] = sampleWarpedPoint;
__exp["computeBeanIsolationMetrics"] = computeBeanIsolationMetrics;
__exp["computeMeshMetrics"] = computeMeshMetrics;
__exp["drawWarpedPawMesh"] = drawWarpedPawMesh;
__exp["drawTactileShadingOverlay"] = drawTactileShadingOverlay;
__exp["drawRealisticClaws"] = drawRealisticClaws;

},
"src/core/pawRecolor.js": function (__exp, __req) {
// 管什麼：照片級貓肉掌雙套素材（閉掌 Rest ＋ 手指張開張力 Spready Toes）8 花色＋自訂 2D 塗裝立體換色引擎（雙段高光保護曲線、順毛流斑紋與真花豆色素斑、張開趾間同色系粉蹼張力、毛壓肉球 furOverhang 回貼、每像素肉球遮罩／毛縫 AO 索引表與離屏 Canvas LRU 快取）。
// 誰呼叫：pawPad.js（肉掌舞台與貼玻璃擊掌渲染）、pawMeshWarp.js（逐像素 3D 凹陷法線重打光與雙圖光學變形）與 QA 腳本。
// 關鍵數值：離屏畫布固定 512×512；快取上限 24 張（雙圖切花色 0ms）；黑貓與賓士毛尖保留高頻毛絲光澤絕不死黑。

const { resolveCoat } = __req("src/core/coats.js");
const { PAW_ASSET_SIZE, PAW_BEAN_LAYERS, PAW_BEAN_ORDER, PAW_FUR_LAYER_URI, PAW_FUR_OVERHANG, PAW_SPREADY_ASSETS } = __req("src/core/pawAssets.js");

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

// --- 6 款照片級肉球 3 段立體光影色階＋3D 凹陷法線重打光光學參數（深暖陰影／微血管泛白／壓緣暖紅充血／絲絨高光／張指粉蹼膚色） ---

const BEAN_RAMPS = {
  sakura: {
    shadow: [176, 86, 104],
    mid: [232, 148, 162],
    lit: [255, 206, 214],
    spec: [255, 246, 248],
    specGain: 0.42,
    webbing: [228, 134, 152],
    indentShadow: [172, 82, 106],
    furBedShadow: [126, 62, 80],
    blanchCol: [255, 232, 238],
    flushCol: [244, 120, 148],
    velvetSpec: [255, 246, 248],
    isDarkBean: false,
    flushRgba: "rgba(255, 118, 146, 0.22)",
    dimpleRgba: "rgba(166, 76, 100, 0.20)",
  },
  peach: {
    shadow: [184, 94, 100],
    mid: [238, 154, 160],
    lit: [255, 210, 210],
    spec: [255, 247, 244],
    specGain: 0.42,
    webbing: [232, 140, 148],
    indentShadow: [180, 90, 96],
    furBedShadow: [134, 68, 74],
    blanchCol: [255, 236, 232],
    flushCol: [248, 126, 134],
    velvetSpec: [255, 247, 244],
    isDarkBean: false,
    flushRgba: "rgba(255, 126, 136, 0.22)",
    dimpleRgba: "rgba(172, 84, 90, 0.20)",
  },
  mauve: {
    shadow: [104, 68, 84],
    mid: [166, 118, 138],
    lit: [214, 170, 186],
    spec: [246, 224, 234],
    specGain: 0.46,
    webbing: [166, 112, 132],
    indentShadow: [98, 60, 78],
    furBedShadow: [70, 44, 58],
    blanchCol: [230, 208, 216],
    flushCol: [204, 114, 144],
    velvetSpec: [246, 228, 238],
    isDarkBean: false,
    flushRgba: "rgba(224, 120, 150, 0.22)",
    dimpleRgba: "rgba(92, 54, 72, 0.22)",
  },
  rose: {
    shadow: [112, 62, 76],
    mid: [178, 108, 122],
    lit: [222, 164, 176],
    spec: [250, 230, 235],
    specGain: 0.44,
    webbing: [176, 108, 124],
    indentShadow: [108, 60, 76],
    furBedShadow: [78, 44, 56],
    blanchCol: [238, 212, 216],
    flushCol: [214, 106, 130],
    velvetSpec: [250, 232, 238],
    isDarkBean: false,
    flushRgba: "rgba(230, 114, 138, 0.22)",
    dimpleRgba: "rgba(100, 54, 70, 0.22)",
  },
  mochaPlum: {
    shadow: [30, 21, 35],
    mid: [68, 50, 72],
    lit: [116, 90, 122],
    spec: [206, 182, 216],
    specGain: 0.52,
    webbing: [96, 66, 86],
    indentShadow: [28, 18, 36],
    furBedShadow: [12, 8, 18],
    blanchCol: [148, 128, 154],
    flushCol: [146, 88, 124],
    velvetSpec: [220, 200, 230],
    isDarkBean: true,
    flushRgba: "rgba(196, 120, 174, 0.22)",
    dimpleRgba: "rgba(22, 14, 28, 0.26)",
  },
  sealMocha: {
    shadow: [34, 22, 18],
    mid: [78, 54, 46],
    lit: [126, 94, 84],
    spec: [214, 192, 182],
    specGain: 0.50,
    webbing: [108, 72, 64],
    indentShadow: [32, 20, 16],
    furBedShadow: [16, 10, 8],
    blanchCol: [160, 136, 126],
    flushCol: [160, 96, 78],
    velvetSpec: [226, 206, 198],
    isDarkBean: true,
    flushRgba: "rgba(202, 124, 104, 0.22)",
    dimpleRgba: "rgba(24, 14, 10, 0.26)",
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

// --- 離線 Data URI 解碼與高頻毛絲／肉球像素遮罩預抽取（瀏覽器端執行一次並永久快取） ---

let decodedAssets = null;
let loadingPromise = null;
const recolorCache = new Map();
const MAX_CACHE = 24;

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

// 依單套素材（閉掌或張開）預算每像素肉球 ID（1..5）、精確豆面遮罩 beanAlpha、貼毛細縫 rimAo 與肉球內緣環狀毛影深度 beanEdgeDepth
function buildBeanRelightMaps(S, beans) {
  const nPix = S * S;
  const beanIdMap = new Uint8Array(nPix);
  const beanAlphaMap = new Uint8Array(nPix);
  const beanRimAoMap = new Uint8Array(nPix);
  const beanEdgeDepthMap = new Uint8Array(nPix);

  // 1) 填入 5 顆肉球的精準像素遮罩（id: 1=main, 2=toe0, 3=toe1, 4=toe2, 5=toe3）
  PAW_BEAN_ORDER.forEach((id, bIdx) => {
    const code = bIdx + 1;
    const { meta, imgData } = beans[id];
    const px = imgData.data;
    for (let ly = 0; ly < meta.h; ly += 1) {
      const gy = meta.y + ly;
      const gRow = gy * S;
      const lRow = ly * meta.w;
      for (let lx = 0; lx < meta.w; lx += 1) {
        const a = px[(lRow + lx) * 4 + 3];
        if (a < 4) continue;
        const gIdx = gRow + meta.x + lx;
        if (a > beanAlphaMap[gIdx]) {
          beanAlphaMap[gIdx] = a;
          beanIdMap[gIdx] = code;
        }
      }
    }
  });

  // 2) 建立每顆肉球緊鄰 0..9px 貼毛外細縫 AO 帶（肉球沉入毛堆時周圍毛根立體暗縫）
  const rimOwner = new Uint8Array(beanIdMap);
  const rimR = 9;
  PAW_BEAN_ORDER.forEach((id, bIdx) => {
    const code = bIdx + 1;
    const { meta } = beans[id];
    const y0 = Math.max(0, meta.y - rimR);
    const y1 = Math.min(S - 1, meta.y + meta.h + rimR);
    const x0 = Math.max(0, meta.x - rimR);
    const x1 = Math.min(S - 1, meta.x + meta.w + rimR);

    for (let y = y0; y <= y1; y += 1) {
      const row = y * S;
      for (let x = x0; x <= x1; x += 1) {
        const idx = row + x;
        const a = beanAlphaMap[idx];
        // 肉球外緣半透明交界帶（直接得最強毛縫權重）
        if (beanIdMap[idx] === code && a > 6 && a < 240) {
          const edgeStrength = Math.round(Math.sin((a / 255) * Math.PI) * 255);
          if (edgeStrength > beanRimAoMap[idx]) {
            beanRimAoMap[idx] = edgeStrength;
            rimOwner[idx] = code;
          }
          continue;
        }
        if (a >= 16) continue;
        // 在肉球外緊鄰 9px 內找最近肉球像素距離
        let minD2 = 999;
        const ky0 = Math.max(0, y - rimR);
        const ky1 = Math.min(S - 1, y + rimR);
        const kx0 = Math.max(0, x - rimR);
        const kx1 = Math.min(S - 1, x + rimR);
        for (let ky = ky0; ky <= ky1; ky += 2) {
          const kRow = ky * S;
          const dy = ky - y;
          const dy2 = dy * dy;
          for (let kx = kx0; kx <= kx1; kx += 2) {
            if (beanIdMap[kRow + kx] !== code || beanAlphaMap[kRow + kx] < 96) continue;
            const dx = kx - x;
            const d2 = dx * dx + dy2;
            if (d2 < minD2) minD2 = d2;
          }
        }
        if (minD2 <= rimR * rimR) {
          const d = Math.sqrt(minD2);
          const w = clamp(1 - d / rimR, 0, 1);
          const aoVal = Math.round(Math.pow(w, 1.55) * 235);
          if (aoVal > beanRimAoMap[idx]) {
            beanRimAoMap[idx] = aoVal;
            rimOwner[idx] = code;
          }
        }
      }
    }

    // 3) 2-pass Chamfer 距離場計算肉球內側到高毛緣的像素距離（0..12px → 環狀毛影權重 255..0）
    //    下壓時周圍高起的毛堆會在肉球外緣內側投下立體柔和環狀毛影（Fur-Bed Rim Shadow）！
    const pad = 2;
    const bx0 = Math.max(1, meta.x - pad);
    const by0 = Math.max(1, meta.y - pad);
    const bx1 = Math.min(S - 2, meta.x + meta.w + pad);
    const by1 = Math.min(S - 2, meta.y + meta.h + pad);
    const bw = bx1 - bx0 + 1;
    const bh = by1 - by0 + 1;
    const distGrid = new Float32Array(bw * bh);
    const innerShadowSpan = id === "main" ? 13.5 : 10.5;

    for (let ly = 0; ly < bh; ly += 1) {
      const gy = by0 + ly;
      const gRow = gy * S;
      const lRow = ly * bw;
      for (let lx = 0; lx < bw; lx += 1) {
        const gIdx = gRow + bx0 + lx;
        const inside = beanIdMap[gIdx] === code && beanAlphaMap[gIdx] >= 120;
        distGrid[lRow + lx] = inside ? 99 : 0;
      }
    }
    // Pass 1: top-left → bottom-right
    for (let ly = 1; ly < bh; ly += 1) {
      const r = ly * bw;
      const rp = r - bw;
      for (let lx = 1; lx < bw - 1; lx += 1) {
        let d = distGrid[r + lx];
        if (d === 0) continue;
        const dL = distGrid[r + lx - 1] + 1;
        const dU = distGrid[rp + lx] + 1;
        const dUL = distGrid[rp + lx - 1] + 1.414;
        const dUR = distGrid[rp + lx + 1] + 1.414;
        if (dL < d) d = dL;
        if (dU < d) d = dU;
        if (dUL < d) d = dUL;
        if (dUR < d) d = dUR;
        distGrid[r + lx] = d;
      }
    }
    // Pass 2: bottom-right → top-left
    for (let ly = bh - 2; ly >= 0; ly -= 1) {
      const r = ly * bw;
      const rn = r + bw;
      for (let lx = bw - 2; lx >= 1; lx -= 1) {
        let d = distGrid[r + lx];
        if (d === 0) continue;
        const dR = distGrid[r + lx + 1] + 1;
        const dD = distGrid[rn + lx] + 1;
        const dDR = distGrid[rn + lx + 1] + 1.414;
        const dDL = distGrid[rn + lx - 1] + 1.414;
        if (dR < d) d = dR;
        if (dD < d) d = dD;
        if (dDR < d) d = dDR;
        if (dDL < d) d = dDL;
        distGrid[r + lx] = d;
      }
    }
    for (let ly = 0; ly < bh; ly += 1) {
      const gy = by0 + ly;
      const gRow = gy * S;
      const lRow = ly * bw;
      for (let lx = 0; lx < bw; lx += 1) {
        const gIdx = gRow + bx0 + lx;
        if (beanIdMap[gIdx] !== code || beanAlphaMap[gIdx] < 8) continue;
        const d = distGrid[lRow + lx];
        const t = clamp(1 - d / innerShadowSpan, 0, 1);
        const val = Math.round(t * t * (3 - 2 * t) * 255);
        if (val > beanEdgeDepthMap[gIdx]) beanEdgeDepthMap[gIdx] = val;
      }
    }
  });

  return { beanIdMap, beanAlphaMap, beanRimAoMap, rimOwner, beanEdgeDepthMap };
}

async function decodeVariantBundle({ furUri, overhangMeta, beansMeta, webbingMeta = null, isSpready = false }, S) {
  const jobs = [
    loadImageFromUri(furUri),
    loadImageFromUri(overhangMeta.dataUri),
    ...PAW_BEAN_ORDER.map((id) => loadImageFromUri(beansMeta[id].dataUri)),
  ];
  if (webbingMeta?.dataUri) jobs.push(loadImageFromUri(webbingMeta.dataUri));

  const imgs = await Promise.all(jobs);
  const furImg = imgs[0];
  const overhangImg = imgs[1];
  const beanImgs = imgs.slice(2, 2 + PAW_BEAN_ORDER.length);
  const webbingImg = webbingMeta?.dataUri ? imgs[2 + PAW_BEAN_ORDER.length] : null;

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

  const overhangData = imageToPixelData(overhangImg, overhangMeta.w, overhangMeta.h);
  const webbingData = webbingImg && webbingMeta ? imageToPixelData(webbingImg, webbingMeta.w, webbingMeta.h) : null;
  const beans = {};
  PAW_BEAN_ORDER.forEach((id, i) => {
    const meta = beansMeta[id];
    beans[id] = {
      meta,
      imgData: imageToPixelData(beanImgs[i], meta.w, meta.h),
    };
  });

  const relightMaps = buildBeanRelightMaps(S, beans);

  return {
    isSpready,
    size: S,
    furPx,
    furLum,
    furDetail,
    overhangMeta,
    overhangData,
    webbingMeta,
    webbingData,
    beans,
    ...relightMaps,
  };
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
    const S = PAW_ASSET_SIZE;
    const nPix = S * S;

    const [rest, spready] = await Promise.all([
      decodeVariantBundle(
        {
          furUri: PAW_FUR_LAYER_URI,
          overhangMeta: PAW_FUR_OVERHANG,
          beansMeta: PAW_BEAN_LAYERS,
          webbingMeta: null,
          isSpready: false,
        },
        S,
      ),
      decodeVariantBundle(
        {
          furUri: PAW_SPREADY_ASSETS.furLayerUri,
          overhangMeta: PAW_SPREADY_ASSETS.furOverhang,
          beansMeta: PAW_SPREADY_ASSETS.beans,
          webbingMeta: PAW_SPREADY_ASSETS.webbing || null,
          isSpready: true,
        },
        S,
      ),
    ]);

    // 預算一次共用平滑 2D 雜訊圖（512×512，雙圖換花色共用零重複運算）
    const noiseMap = new Float32Array(nPix);
    for (let y = 0; y < S; y += 1) {
      const ny = y / 64;
      const row = y * S;
      for (let x = 0; x < S; x += 1) {
        noiseMap[row + x] = fbm2D(x / 64, ny);
      }
    }

    decodedAssets = {
      size: S,
      noiseMap,
      rest,
      spready,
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

// 合成指定花色與姿態（rest 閉掌 / spready 張開手指）的 512×512 照片級透明去背貓掌離屏畫布（內建 LRU 快取，切花色零延遲）
function renderPawVariantCanvas(variantKey, appearance = {}, paintDoc = null) {
  if (!decodedAssets || typeof document === "undefined") return null;
  const variant = variantKey === "spready" ? decodedAssets.spready : decodedAssets.rest;
  if (!variant) return null;

  const spec = resolvePawColorSpec(appearance, paintDoc);
  const cacheKey = `${variantKey}:${spec.key}`;
  const cached = recolorCache.get(cacheKey);
  if (cached) return cached;

  const { size: S, noiseMap } = decodedAssets;
  const {
    isSpready,
    furPx,
    furLum,
    furDetail,
    overhangMeta,
    overhangData,
    webbingMeta,
    webbingData,
    beans,
    beanIdMap,
    beanAlphaMap,
    beanRimAoMap,
    rimOwner,
    beanEdgeDepthMap,
  } = variant;

  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");
  const outImg = ctx.createImageData(S, S);
  const out = outImg.data;

  // 為 custom / painted 預建專屬毛皮色階
  const customPrimaryRamp = spec.primaryHex ? deriveFurRampFromHex(spec.primaryHex) : null;
  const customSecondaryRamp = spec.secondaryHex ? deriveFurRampFromHex(spec.secondaryHex) : null;

  // --- Layer 1：8 花色＋自訂塗裝順毛流立體換毛（張開圖與閉掌圖保持完全一致的花斑拓撲） ---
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
      const nz = noiseMap[idx];
      const furJitter = (nz - 0.5) * 0.24 + (lum - 0.8) * 0.16 + detail * 0.55;
      const nx = (x - 256) / 180;
      // 張開圖四趾外擴較寬，將上半趾區的橫向花斑座標微收斂至與閉掌同一解剖方位，確保雙圖變形 0 跳斑！
      const toeSpreadComp = isSpready ? smoothstep(0.18, -0.55, ny) : 0;
      const nxPat = nx * (1 - 0.18 * toeSpreadComp);

      if (spec.mode === "cream_white") {
        shadeFurRamp(FUR_RAMPS.creamWhite, lum, detail, out, o);
      } else if (spec.mode === "jerry_blue") {
        const toeMist = smoothstep(-0.35, -0.95, ny + furJitter * 0.45) * 0.14;
        blendTwoFurRamps(FUR_RAMPS.jerryBlue, FUR_RAMPS.silverBase, toeMist, lum, detail, out, o);
      } else if (spec.mode === "ginger_tabby") {
        const distCenter = Math.hypot(nxPat * 1.15, (ny + 0.12) * 0.95);
        const gingerArea = smoothstep(0.32, 0.78, distCenter + Math.max(0, ny - 0.18) * 0.72 + furJitter);
        const stripePhase = Math.sin((ny * 8.6 + Math.abs(nxPat) * 2.8 + (nz - 0.5) * 1.4) * Math.PI * 0.5);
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
        const dOrange1 = Math.hypot((nxPat + 0.62) * 1.15, (ny + 0.52) * 0.95) + furJitter * 0.85;
        const dOrange2 = Math.hypot((nx + 0.54) * 1.25, (ny - 0.74) * 1.15) + furJitter * 0.85;
        const orangeW = Math.max(smoothstep(0.68, 0.36, dOrange1), smoothstep(0.56, 0.28, dOrange2) * 0.92);

        const dBlack1 = Math.hypot((nxPat - 0.64) * 1.15, (ny + 0.22) * 0.92) + furJitter * 0.85;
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
        // 賓士貓：張開時外二趾微向下張開，白襪線順應趾扇弧度微下彎，四趾穩穿雪白白襪！
        const splayArch = isSpready ? Math.min(0.24, nx * nx * 0.20) : 0;
        const sockBoundary = -0.05 + Math.cos(nxPat * 2.2) * 0.13 + splayArch + furJitter * 0.78;
        const whiteTipW = smoothstep(sockBoundary + 0.24, sockBoundary - 0.16, ny);
        blendTwoFurRamps(FUR_RAMPS.charcoalVelvet, FUR_RAMPS.snowWhite, whiteTipW, lum, detail, out, o);
      } else if (spec.mode === "silver_tabby") {
        const band = Math.sin((ny * 8.2 + Math.abs(nxPat) * 3.1 + (nz - 0.5) * 1.45) * Math.PI * 0.5);
        const sideWeight = smoothstep(0.18, 0.72, Math.abs(nxPat) + Math.max(0, ny - 0.25) * 0.65);
        const stripeW = smoothstep(0.28, 0.80, band) * (0.32 + 0.56 * sideWeight);
        blendTwoFurRamps(FUR_RAMPS.silverBase, FUR_RAMPS.silverStripe, stripeW, lum, detail, out, o);
      } else if (spec.mode === "siamese") {
        const pointCurve = (0.72 - ny) * 0.82 + Math.abs(nxPat) * 0.14 + furJitter * 0.55;
        const sealW = smoothstep(0.14, 0.92, pointCurve);
        blendTwoFurRamps(FUR_RAMPS.siameseCream, FUR_RAMPS.siameseSeal, sealW, lum, detail, out, o);
      } else if (spec.mode === "cosmic_black") {
        shadeFurRamp(FUR_RAMPS.cosmicBlack, lum, detail, out, o);
      } else {
        if (customSecondaryRamp) {
          const accW = smoothstep(0.55, 0.22, Math.hypot(nxPat - 0.48, ny - 0.56) + furJitter * 0.8) * 0.72;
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

  // --- Layer 1.5（張開手指專屬）：趾間拉扯透膚粉蹼張力（隨花色自動匹配粉嫩／煙燻／深可可皮蹼！） ---
  if (webbingData && webbingMeta) {
    const wPx = webbingData.data;
    const { x: wx0, y: wy0, w: wW, h: wH } = webbingMeta;
    const mainRamp = BEAN_RAMPS[spec.main] || BEAN_RAMPS.sakura;
    const webCol = mainRamp.webbing || [228, 134, 152];
    const webStrength = spec.isDarkFur ? 0.58 : 0.76;

    for (let ly = 0; ly < wH; ly += 1) {
      const gy = wy0 + ly;
      const outRow = gy * S;
      const wRow = ly * wW;
      for (let lx = 0; lx < wW; lx += 1) {
        const wo = (wRow + lx) * 4;
        const wA = (wPx[wo + 3] / 255) * webStrength;
        if (wA < 0.015) continue;

        const gx = wx0 + lx;
        const idx = outRow + gx;
        const o = idx * 4;
        if (out[o + 3] === 0) continue;

        // 以原圖趾縫光影（wPx[wo]）調變皮蹼深淺，毛稀疏凹谷處呈現真實拉緊微透紅皮蹼！
        const shadeFactor = clamp(wPx[wo] / 210, 0.52, 1.12);
        const wr = clampByte(webCol[0] * shadeFactor);
        const wg = clampByte(webCol[1] * shadeFactor);
        const wb = clampByte(webCol[2] * shadeFactor);

        out[o] = clampByte(out[o] * (1 - wA) + wr * wA);
        out[o + 1] = clampByte(out[o + 1] * (1 - wA) + wg * wA);
        out[o + 2] = clampByte(out[o + 2] * (1 - wA) + wb * wA);

        // 同步微溫潤 furSnapshot，使壓邊毛絲自然與張力皮蹼銜接
        const f3 = idx * 3;
        furSnapshot[f3] = clampByte(furSnapshot[f3] * (1 - wA * 0.45) + wr * (wA * 0.45));
        furSnapshot[f3 + 1] = clampByte(furSnapshot[f3 + 1] * (1 - wA * 0.45) + wg * (wA * 0.45));
        furSnapshot[f3 + 2] = clampByte(furSnapshot[f3 + 2] * (1 - wA * 0.45) + wb * (wA * 0.45));
      }
    }
  }

  // --- Layer 2：5 顆獨立肉球立體微顆粒還原（含三花／賓士大掌墊自然雙色花豆，與閉掌 100% 顏色位置一致！） ---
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

        const rimCrease = bMask * (1 - bMask) * 4;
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
  const { x: ohX, y: ohY, w: ohW, h: ohH } = overhangMeta;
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

  // 同步預算預乘 Alpha 像素緩衝（供 pawMeshWarp 逐像素無接縫變形與雙圖光學融合使用，每幀 0 次 getImageData！）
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

  // 把預乘緩衝與每像素肉球／毛縫 AO／內緣毛影索引表掛在離屏畫布上，零拷貝供 3D 沉毛堆重打光讀取！
  canvas._pawPremul = premul;
  canvas._pawSize = S;
  canvas._pawBeanId = beanIdMap;
  canvas._pawBeanAlpha = beanAlphaMap;
  canvas._pawBeanRimAo = beanRimAoMap;
  canvas._pawRimOwner = rimOwner;
  canvas._pawBeanEdgeDepth = beanEdgeDepthMap;

  if (recolorCache.size >= MAX_CACHE) {
    const oldestKey = recolorCache.keys().next().value;
    recolorCache.delete(oldestKey);
  }
  recolorCache.set(cacheKey, canvas);
  return canvas;
}

function getRecoloredPawCanvas(appearance = {}, paintDoc = null) {
  return renderPawVariantCanvas("rest", appearance, paintDoc);
}

function getRecoloredSpreadyPawCanvas(appearance = {}, paintDoc = null) {
  return renderPawVariantCanvas("spready", appearance, paintDoc);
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
__exp["getRecoloredSpreadyPawCanvas"] = getRecoloredSpreadyPawCanvas;
__exp["clearPawRecolorCache"] = clearPawRecolorCache;

},
"src/core/pawPad.js": function (__exp, __req) {
// 管什麼：照片級去背雙圖透明貓肉掌軟 Q 互動引擎（24×24 單顆肉球肌肉隔離＋單顆專屬 Q 彈回彈 ζ≈0.43、溫柔 3D 沉毛堆壓深與高毛緣環狀立體毛影重打光、長按中間大掌墊自然開花反射 Rest ⇄ Spready Toes 與對位小指甲、無邊框透明浮現舞台與真實肉掌貼玻璃擊掌）。
// 誰呼叫：companionRuntime.js、tests/core.test.mjs 與 tools/capture_qa_v151.mjs。
// 關鍵數值：PAW_STAGE_W = 320, PAW_STAGE_H = 330；溫柔軟底深度 0–130ms（輕點 -3%）→ 0.55–0.65s 軟底飽和（-7%、blanch<=0.16）；長按大掌墊 >0.22s 自然開花、放開順勢合掌；1.13s 微顫與 >1.35s 微探可愛小指甲。

const { resolveCoat } = __req("src/core/coats.js");
const { PAW_ASSET_SIZE, PAW_BEAN_LAYERS, PAW_BOUNDS, PAW_SPREADY_ASSETS } = __req("src/core/pawAssets.js");
const { createPawAudioEngine } = __req("src/core/pawAudio.js");
const { applyMeshKneadImpulse, applyMeshReleaseImpulse, applyMeshSquishImpulse, computeAnalogForce, computeBeanIsolationMetrics, computeMeshMetrics, createPawMeshState, drawRealisticClaws, drawTactileShadingOverlay, drawWarpedPawMesh, getInterpolatedBeanGeometry, measureBeanRadialScale, sampleWarpedPoint, stepPawMesh } = __req("src/core/pawMeshWarp.js");
const { arePawAssetsReady, ensurePawAssetsLoaded, getBeanFeedbackStyle, getRecoloredPawCanvas, getRecoloredSpreadyPawCanvas, resolvePawColorSpec, sampleCustomPaintColors } = __req("src/core/pawRecolor.js");

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};
const TAU = Math.PI * 2;

const PAW_STAGE_W = 320;
const PAW_STAGE_H = 330;
const PAW_DRAW_X = 4;
const PAW_DRAW_Y = 14;
const PAW_DRAW_W = 312;
const PAW_DRAW_H = 312;
const PALM_BLOOM_DELAY_SEC = 0.22;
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
    peakForce: 0,
    pressLocalX: 0,
    pressLocalY: 0,
    coupledPushX: 0,
    coupledPushY: 0,
    coupledBulge: 0,
  };
}

// 建立 0 DOM 依賴的貓肉掌軟 Q 物理＋24×24 單顆肌肉隔離網格狀態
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
      lastPadId: "palm",
      hoverPadId: null,
      downX: 0,
      downY: 0,
      lastX: palm.cx,
      lastY: palm.cy,
      velX: 0,
      velY: 0,
    },
    pressHoldSec: 0,
    currentForce: 0,
    lastPeakForce: 0,
    palmBloomFired: false,
    bloomTimer: 0,
    bloomAmount: 0,
    bloomVel: 0,
    effectiveBloom: 0,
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

// 判斷點位是否落在去背透明貓掌的有效實體毛區內（開花張指時同步涵蓋較寬外趾，點透明空氣自動收起！）
function isPointOnPawSilhouette(x, y, bloomAmount = 0) {
  const p = stageToPhoto(x, y);
  const b = clamp(bloomAmount, 0, 1);
  const sb = PAW_SPREADY_ASSETS.bounds;
  const minX = lerp(PAW_BOUNDS.minX, sb.minX, b) - 18;
  const maxX = lerp(PAW_BOUNDS.maxX, sb.maxX, b) + 18;
  const minY = lerp(PAW_BOUNDS.minY, sb.minY, b) - 18;
  const maxY = lerp(PAW_BOUNDS.maxY, sb.maxY, b) + 8;
  if (p.x < minX || p.x > maxX) return false;
  if (p.y < minY || p.y > maxY) return false;
  const upperRx = lerp(192, 238, b);
  const upperDx = (p.x - 256) / upperRx;
  const upperDy = (p.y - 242) / 196;
  if (upperDx * upperDx + upperDy * upperDy <= 1.0) return true;
  const wristHalfW = 148;
  return p.y >= 244 && p.y <= 496 && Math.abs(p.x - 256) <= wristHalfW;
}

// 右側開花圓鈕手動觸發（優雅張開約 2 秒後順勢合回閉掌）
function triggerSpreadyToes(state, duration = 2.0) {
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

// 單顆肉球專屬 Q 彈飽滿回彈（搭配 ζ ≈ 0.43 讓放開該顆肉球輕快飽滿浮回！）
function applyReleaseSoftRebound(pad) {
  for (const pt of pad.points) {
    pt.vx = pt.vx * 0.42 - pt.dx * 8.5;
    pt.vy = pt.vy * 0.42 - pt.dy * 8.5;
  }
  pad.ovx *= 0.48;
  pad.ovy *= 0.48;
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

  const hit = findHitPad(state, x, y, 8);
  p.activePadId = hit ? hit.id : null;
  if (hit) p.lastPadId = hit.id;
  p.hoverPadId = p.activePadId;
  state.holdPadId = p.activePadId;
  state.pressHoldSec = 0;
  state.currentForce = hit ? computeAnalogForce(0) : 0;
  state.palmBloomFired = false;
  state.holdDuration = 0;
  state.clawWarn = false;
  state.clawActive = false;

  const events = [];
  const pt512 = stageToPhoto(x, y);
  if (hit) {
    const loc = worldToPadLocal(hit, x, y);
    hit.pressLocalX = clamp(loc.x, -hit.rx * 0.85, hit.rx * 0.85);
    hit.pressLocalY = clamp(loc.y, -hit.ry * 0.85, hit.ry * 0.85);
    const initForce = computeAnalogForce(0);
    hit.targetPressure = initForce;
    hit.peakForce = initForce;

    // 輕觸瞬間溫柔微沉初接觸感（無放大感外爆）
    for (const pt of hit.points) {
      pt.vx -= pt.nx * 5.5;
      pt.vy -= pt.ny * 5.5;
    }

    // 同步注入嚴格隔離於該顆肉球肌肉的 3D 初沉微衝量（0 全掌串擾！）
    const curGeom = getInterpolatedBeanGeometry(hit.assetId, state.effectiveBloom || 0);
    const restMeta = PAW_BEAN_LAYERS[hit.assetId] || PAW_BEAN_LAYERS.main;
    const restPtX = restMeta.cx + clamp(pt512.x - curGeom.cx, -curGeom.rx * 0.72, curGeom.rx * 0.72);
    const restPtY = restMeta.cy + clamp(pt512.y - curGeom.cy, -curGeom.ry * 0.72, curGeom.ry * 0.72);
    state.mesh.pressX = restPtX;
    state.mesh.pressY = restPtY;
    applyMeshSquishImpulse(state.mesh, restPtX, restPtY, hit.id, 0.28);

    state.ripples.push({ x, y, r: 5, maxR: 28, life: 0.34, maxLife: 0.34, kind: "touch" });
    events.push("squish");
  } else if (isPointOnPawSilhouette(x, y, state.effectiveBloom || 0)) {
    // 輕按毛皮區僅極小局部柔感，絕不震動肉球與手腕
    applyMeshSquishImpulse(state.mesh, pt512.x, pt512.y, 28, 0.20);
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
  p.hoverPadId = hit ? hit.id : null;

  // v1.5.1：徹底拔除滑過 2/3 顆趾豆與掌心下拉 16px 誤觸開花！僅保留長按中間大掌墊自然開花與右側圓鈕手動點看。
  if (p.down) {
    const moveDist = Math.hypot(dx, dy);
    if (hit && hit.id !== p.activePadId && moveDist > 1.5) {
      const oldPad = state.pads.find((pd) => pd.id === p.activePadId);
      if (oldPad) {
        oldPad.targetPressure = 0;
        applyReleaseSoftRebound(oldPad);
      }
      p.activePadId = hit.id;
      p.lastPadId = hit.id;
      state.holdPadId = hit.id;
      state.pressHoldSec = 0;
      state.palmBloomFired = false;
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
    if (p.activePadId) {
      applyMeshKneadImpulse(state.mesh, pt512.x, pt512.y, dx * scale512, dy * scale512, p.activePadId);
    }

    const activePad = state.pads.find((pd) => pd.id === p.activePadId);
    if (activePad) {
      const loc = worldToPadLocal(activePad, x, y);
      activePad.pressLocalX = clamp(loc.x, -activePad.rx * 0.85, activePad.rx * 0.85);
      activePad.pressLocalY = clamp(loc.y, -activePad.ry * 0.85, activePad.ry * 0.85);

      const shearLim = activePad.kind === "palm" ? 6.0 : 4.4;
      activePad.ovx += clamp(dx * 7.8, -100, 100);
      activePad.ovy += clamp(dy * 7.8, -100, 100);
      activePad.ox = clamp(activePad.ox, -shearLim, shearLim);
      activePad.oy = clamp(activePad.oy, -shearLim, shearLim);

      // 溫柔揉捏畫圓時放緩長按亮爪計時，不誤觸亮爪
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
    state.lastPeakForce = Math.max(activePad.peakForce, state.currentForce);
    activePad.targetPressure = 0;
    applyReleaseSoftRebound(activePad);
    events.push("release");
  }
  applyMeshReleaseImpulse(state.mesh);

  p.down = false;
  p.activePadId = null;
  state.holdPadId = null;
  state.pressHoldSec = 0;
  state.currentForce = 0;
  state.palmBloomFired = false;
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

// 步進全部肉球控制點與 24×24 單顆肌肉隔離網格物理（溫柔 3D 沉毛堆＋單顆 Q 彈回彈 ζ≈0.43＋長按大掌墊自然開花反射）
function stepPawPhysics(state, rawDt) {
  const dt = clamp(rawDt, 0.001, 0.033);
  state.time += dt;
  const events = [];

  if (state.pointer.down && state.holdPadId) {
    state.pressHoldSec += dt;
    state.currentForce = computeAnalogForce(state.pressHoldSec);
    state.holdDuration += dt;
    if (!state.clawWarn && state.holdDuration >= CLAW_WARN_SEC) {
      state.clawWarn = true;
      events.push("claw_warn");
    }
    if (!state.clawActive && state.holdDuration >= CLAW_OUT_SEC) {
      state.clawActive = true;
      state.recoilVel += 64;
      events.push("claw_out");
    }
  } else {
    state.pressHoldSec = 0;
    state.currentForce = 0;
    state.holdDuration = 0;
    state.clawWarn = false;
    state.clawActive = false;
  }

  // 長按中間大掌墊（> 0.22s）自然開花反射：隨按壓溫柔撐開四趾、放開順勢優雅合回閉掌！
  // 單點／長按 4 顆小趾豆（toe0..toe3）絕不誤觸張開（僅 >1.35s 亮小指甲時柔和微帶半開）。
  const isHoldingPalm = Boolean(state.pointer.down && state.pointer.activePadId === "palm");
  let palmHoldBloomTarget = 0;
  if (isHoldingPalm && state.pressHoldSec > PALM_BLOOM_DELAY_SEC) {
    palmHoldBloomTarget = smoothstep(PALM_BLOOM_DELAY_SEC, PALM_BLOOM_DELAY_SEC + 0.22, state.pressHoldSec);
    if (!state.palmBloomFired) {
      state.palmBloomFired = true;
      state.ripples.push({
        x: state.palm.cx,
        y: state.palm.cy - 20,
        r: 22,
        maxR: 146,
        life: 0.92,
        maxLife: 0.92,
        kind: "bloom",
      });
      events.push("bloom");
    }
  } else if (!isHoldingPalm) {
    state.palmBloomFired = false;
  }

  if (state.bloomTimer > 0) {
    state.bloomTimer = Math.max(0, state.bloomTimer - dt);
  }
  const targetBloom = Math.max(state.bloomTimer > 0 ? 1 : 0, palmHoldBloomTarget);
  // 平滑自然開花與放開合掌節奏（按住大掌墊張開有真實肌腱張力、放開順勢合回不抖動）
  state.bloomVel += ((targetBloom - state.bloomAmount) * 190 - state.bloomVel * 22.0) * dt;
  state.bloomAmount = clamp(state.bloomAmount + state.bloomVel * dt, 0, 1.04);

  const targetClaw = state.clawActive ? 1 : 0;
  state.clawVel += ((targetClaw - state.clawExtend) * 280 - state.clawVel * 24) * dt;
  state.clawExtend = clamp(state.clawExtend + state.clawVel * dt, 0, 1.08);

  const targetRecoil = state.clawActive ? 7.2 : 0;
  state.recoilVel += ((targetRecoil - state.recoilY) * 185 - state.recoilVel * 20) * dt;
  state.recoilY = clamp(state.recoilY + state.recoilVel * dt, -2, 11);

  const targetTremor = state.clawActive ? 0.95 : state.clawWarn ? 1.45 : 0;
  state.tremorAmp = lerp(state.tremorAmp, targetTremor, clamp(dt * 18, 0, 1));

  // 長按亮小指甲時同步微帶真實張指張力（約 0.65 開指），讓小指甲穩穩落在張開趾尖毛鞘上！
  const effectiveBloom = clamp(Math.max(state.bloomAmount, state.clawExtend * 0.65), 0, 1.04);
  state.effectiveBloom = effectiveBloom;

  // 依真實 Rest ⇄ Spready 對位幾何同步更新 5 顆肉球命中中心與角度
  const sRatio = PAW_DRAW_W / PAW_ASSET_SIZE;
  for (const pad of state.pads) {
    const geom = getInterpolatedBeanGeometry(pad.assetId, effectiveBloom);
    const stagePt = photoToStage(geom.cx, geom.cy);
    pad.cx = stagePt.x;
    pad.cy = stagePt.y;
    pad.rx = geom.rx * sRatio;
    pad.ry = geom.ry * sRatio;
    pad.angle = geom.angle || 0;
    pad.coupledPushX = 0;
    pad.coupledPushY = 0;
    pad.coupledBulge = 0;
  }

  // 精準隔離：按單顆趾豆不推擠鄰近肉球；按大掌墊僅給予 < 1.2px 極微弱自然皮面連動
  const activePad = state.pads.find((pd) => pd.id === state.pointer.activePadId);
  if (activePad && activePad.kind === "palm" && activePad.pressure > 0.05) {
    for (const other of state.pads) {
      if (other === activePad) continue;
      const dx = other.cx - activePad.cx;
      const dy = other.cy - activePad.cy;
      const dist = Math.hypot(dx, dy) || 1;
      const push = 1.05 * activePad.pressure;
      other.coupledPushX += (dx / dist) * push;
      other.coupledPushY += (dy / dist) * push;
      other.coupledBulge += 0.014 * activePad.pressure;
    }
  }

  for (const pad of state.pads) {
    const isHover = state.pointer.inside && state.pointer.hoverPadId === pad.id;
    const isPressed = state.pointer.down && state.pointer.activePadId === pad.id;
    const analogTarget = isPressed ? state.currentForce : 0;
    pad.targetPressure = analogTarget;
    pad.hover = lerp(pad.hover, isHover ? 1 : 0, clamp(dt * 12, 0, 1));

    if (isPressed) {
      pad.pressure = lerp(pad.pressure, analogTarget, clamp(dt * 22, 0, 1));
      pad.peakForce = Math.max(pad.peakForce, pad.pressure, analogTarget);
    } else {
      const depthFrac = clamp((pad.peakForce - 0.22) / 0.62, 0, 1);
      const decayRate = lerp(24.0, 13.5, depthFrac);
      pad.pressure *= Math.exp(-dt * decayRate);
      if (pad.pressure < 0.003) {
        pad.pressure = 0;
        pad.peakForce = 0;
      }
    }

    const depthFrac = clamp((pad.peakForce - 0.22) / 0.62, 0, 1);
    const springK = isPressed ? 640 : lerp(980, 640, depthFrac);
    const springZeta = isPressed ? 0.72 : 0.43;
    const dampingC = 2 * springZeta * Math.sqrt(springK);
    const neighborK = 24;

    const heldDragX = isPressed ? clamp((state.pointer.x - state.pointer.downX) * 0.22, -4.4, 4.4) : 0;
    const heldDragY = isPressed ? clamp((state.pointer.y - state.pointer.downY) * 0.22, -4.4, 4.4) : 0;
    const targetOx = pad.coupledPushX + heldDragX + (isHover && !isPressed ? clamp((state.pointer.x - pad.cx) * 0.022, -1.0, 1.0) : 0);
    const targetOy = pad.coupledPushY + heldDragY + (isHover && !isPressed ? -0.65 : 0);
    pad.ovx += ((targetOx - pad.ox) * springK - pad.ovx * dampingC) * dt;
    pad.ovy += ((targetOy - pad.oy) * springK - pad.ovy * dampingC) * dt;
    pad.ox = clamp(pad.ox + pad.ovx * dt, -8.0, 8.0);
    pad.oy = clamp(pad.oy + pad.ovy * dt, -8.0, 8.0);

    const pts = pad.points;
    const n = pts.length;
    const minR = Math.min(pad.rx, pad.ry);
    const hoverLift = pad.hover * (1 - pad.pressure) * 0.65;
    // 同步 3D 透視沉縮模型（-3% → -7% 溫柔內縮下沉、放開目標立即歸零讓 ζ=0.43 飽滿浮回！）
    const activePress = isPressed ? pad.pressure : 0;
    const sinkFrac = activePress <= 0.28 ? 0.030 * (activePress / 0.28) : 0.030 + 0.040 * clamp((activePress - 0.28) / 0.56, 0, 1);

    for (let i = 0; i < n; i += 1) {
      const pt = pts[i];
      const prev = pts[(i - 1 + n) % n];
      const next = pts[(i + 1) % n];
      let targetDx = pt.nx * hoverLift;
      let targetDy = pt.ny * hoverLift;

      if (activePress > 0.01) {
        const inward = -minR * sinkFrac;
        targetDx += pt.nx * inward;
        targetDy += pt.ny * inward + (pad.kind === "palm" ? 1.5 : 1.1) * (activePress / 0.84);
      } else if (pad.coupledBulge > 0.005) {
        const soft = pad.coupledBulge * minR * 0.22;
        targetDx += pt.nx * soft;
        targetDy += pt.ny * soft;
      }

      const nbDx = (prev.dx + next.dx) * 0.5 - pt.dx;
      const nbDy = (prev.dy + next.dy) * 0.5 - pt.dy;
      pt.vx += ((targetDx - pt.dx) * springK + nbDx * neighborK - pt.vx * dampingC) * dt;
      pt.vy += ((targetDy - pt.dy) * springK + nbDy * neighborK - pt.vy * dampingC) * dt;
    }

    for (let i = 0; i < n; i += 1) {
      const pt = pts[i];
      pt.dx = clamp(pt.dx + pt.vx * dt, -10, 10);
      pt.dy = clamp(pt.dy + pt.vy * dt, -10, 10);
    }
  }

  // 同步步進 24×24 單顆肌肉隔離網格（傳入精確 activePadId 與類比力度！）
  const ptr512 = stageToPhoto(state.pointer.x, state.pointer.y);
  stepPawMesh(state.mesh, dt, {
    pointerX: ptr512.x,
    pointerY: ptr512.y,
    inside: state.pointer.inside,
    down: state.pointer.down,
    activePadId: activePad ? activePad.id : null,
    activePadKind: activePad ? activePad.kind : null,
    hoverPadId: state.pointer.hoverPadId,
    pressure: activePad ? state.currentForce : 0,
    bloomAmount: effectiveBloom,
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
      effectiveBloom,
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

  // 2) 取得指定花色的雙套 512×512 照片級去背離屏貓掌（閉掌 Rest ＋ 真實張開 Spready）並以逐像素雙圖光學變形＋3D 法線重打光即時渲染！
  const restCanvas = getRecoloredPawCanvas(appearance, paintDoc);
  const spreadyCanvas = getRecoloredSpreadyPawCanvas(appearance, paintDoc);
  if (restCanvas) {
    const spec = resolvePawColorSpec(appearance, paintDoc);
    const activePad = state.pads.find((pd) => pd.id === (state.pointer.activePadId || state.pointer.lastPadId));
    const beanKey = activePad
      ? (activePad.kind === "palm" ? spec.main : spec.toes[activePad.index] || spec.main)
      : spec.main;
    const beanStyle = getBeanFeedbackStyle(beanKey);
    const effectiveBloom = state.effectiveBloom != null
      ? state.effectiveBloom
      : clamp(Math.max(state.bloomAmount || 0, (state.clawExtend || 0) * 0.65), 0, 1);

    drawWarpedPawMesh(ctx, restCanvas, state.mesh, drawX, drawY, drawW, drawH, {
      spreadyCanvas,
      bloomAmount: effectiveBloom,
      beanStyle,
    });

    // 極克制懸停微光＋按住往下壓時幾乎無形的向內微縮深度焦點（嚴禁進度條或文字！）
    drawTactileShadingOverlay(ctx, state.mesh, drawX, drawY, drawW, drawH);

    // 長按 >1.35s 從真實張開的 4 趾毛鞘精準平滑探出半透明象牙粉微彎小貓爪尖！
    if (state.clawExtend > 0.02) {
      drawRealisticClaws(ctx, state.mesh, drawX, drawY, drawW, drawH, state.clawExtend, effectiveBloom);
    }
  } else {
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
  } else if (kind === "bloom") {
    // 極簡肉球張指開花線條圖示（零文字）
    add("M7.3 13.6c0-1.6 1.2-2.7 2.7-2.7s2.7 1.1 2.7 2.7c0 1.2-.9 1.9-1.9 1.7c-.5-.1-1.1-.1-1.6 0c-1 .2-1.9-.5-1.9-1.7z");
    add("M4.2 8.8L5.8 10.2");
    add("M7.6 5.2L8.4 7.5");
    add("M12.4 5.2L11.6 7.5");
    add("M15.8 8.8L14.2 10.2");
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

      const bloomBtn = document.createElement("button");
      bloomBtn.type = "button";
      bloomBtn.className = "paw-ico-btn";
      bloomBtn.dataset.pawAction = "bloom";
      bloomBtn.setAttribute("aria-label", "肉球開花");
      bloomBtn.title = "肉球開花";
      bloomBtn.appendChild(makeStageSvg("bloom"));
      bloomBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!state) return;
        if (state.bloomTimer > 0.25) {
          state.bloomTimer = 0;
        } else {
          triggerSpreadyToes(state, 2.0);
          audio.playBloom();
        }
      });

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

      tools.append(bloomBtn, soundBtn, closeBtn);
      wrap.append(canvas, tools);
      shadow.appendChild(wrap);

      state = createPawPhysicsState();
      open = true;

      canvas.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || !state) return;
        const pt = toCanvasLocal(e);
        // 點到畫布外圍純透明空白處立即優雅收起，真正零方框感！
        if (!isPointOnPawSilhouette(pt.x, pt.y, state.effectiveBloom || 0) && !findHitPad(state, pt.x, pt.y, 10)) {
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
        const over = isPointOnPawSilhouette(pt.x, pt.y, state.effectiveBloom || 0) || Boolean(findHitPad(state, pt.x, pt.y, 10));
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
__exp["PALM_BLOOM_DELAY_SEC"] = PALM_BLOOM_DELAY_SEC;
__exp["CLAW_WARN_SEC"] = CLAW_WARN_SEC;
__exp["CLAW_OUT_SEC"] = CLAW_OUT_SEC;
__exp["SPREADY_DEG"] = SPREADY_DEG;
__exp["arePawAssetsReady"] = arePawAssetsReady;
__exp["computeAnalogForce"] = computeAnalogForce;
__exp["computeBeanIsolationMetrics"] = computeBeanIsolationMetrics;
__exp["computeMeshMetrics"] = computeMeshMetrics;
__exp["ensurePawAssetsLoaded"] = ensurePawAssetsLoaded;
__exp["getRecoloredPawCanvas"] = getRecoloredPawCanvas;
__exp["getRecoloredSpreadyPawCanvas"] = getRecoloredSpreadyPawCanvas;
__exp["measureBeanRadialScale"] = measureBeanRadialScale;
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
