// 管什麼：18 骨 3D→2D 八方向投影（含標準體型與曼赤肯短腿數學縮放）＋互動行為狀態機（零 DOM 依賴）。
// 誰呼叫：renderer.js、companionRuntime.js、塗裝工作室與 tests/core.test.mjs。
// 關鍵數值：MUNCHKIN_LEG_SCALE（0.52x 腿長）、MUNCHKIN_ROUNDNESS（1.045x 胸腹圓潤）、GROUND_PAW_Y（-2.6）。

import { CLIP_MAP, IDLE_THEATER_CLIPS, QUIET_THEATER_CLIPS, evaluateClip, getClipCadence, getClipDuration } from "./clips.js";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

export const BODY_TYPES = ["standard", "munchkin"];
export const MOOD_MODES = ["lively", "quiet"];
export const MUNCHKIN_LEG_SCALE = 0.52;
export const MUNCHKIN_ROUNDNESS = 1.045;
const GROUND_PAW_Y = -2.6;

function lerpAngle(a, b, t) {
  const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * t;
}

// 8 方向方位角常數（0 = 東/右，π/2 = 南/正面看你，π = 西/左，-π/2 = 北/背對你）
export const DIRECTIONS_8 = [
  { id: "E", label: "→", yaw: 0 },
  { id: "SE", label: "↘", yaw: Math.PI * 0.25 },
  { id: "S", label: "↓", yaw: Math.PI * 0.5 },
  { id: "SW", label: "↙", yaw: Math.PI * 0.75 },
  { id: "W", label: "←", yaw: Math.PI },
  { id: "NW", label: "↖", yaw: -Math.PI * 0.75 },
  { id: "N", label: "↑", yaw: -Math.PI * 0.5 },
  { id: "NE", label: "↗", yaw: -Math.PI * 0.25 },
];

export function createCatState(width = 720, height = 430, options = {}) {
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

export function resizeStage(cat, width, height) {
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

export function impulseSquash(cat, dx, dy) {
  cat.svx += dx;
  cat.svy += dy;
}

export function spawnParticles(cat, x, y, color, count = 8, kind = "spark") {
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

export function setPointer(cat, x, y, active = true) {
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

export function startDragYarn(cat, x, y) {
  if (!cat.yarn) return false;
  if (Math.hypot(x - cat.yarn.x, y - cat.yarn.y) <= cat.yarn.r + 16) {
    cat.yarn.dragging = true;
    if (cat.clip === "sleep" || cat.clip === "sit" || cat.clip === "loaf") cat.clip = "idle";
    return true;
  }
  return false;
}

export function endDragYarn(cat) {
  if (cat.yarn) cat.yarn.dragging = false;
}

export function interactBoxAt(cat, x, y) {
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

export function triggerAction(cat, action, payload = null) {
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

export function stepCat(cat, rawDt) {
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
export function applyBodyTypeToPose(rawPose, bodyType = "standard") {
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
export function projectPose(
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
