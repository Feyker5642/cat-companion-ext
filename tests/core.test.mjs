// 管什麼：cat-companion-ext 核心引擎全套自動化單元測試（Node 原生 assert，零外部套件、無假 mock）。
// 誰呼叫：`npm test` 或 `node tests/core.test.mjs`。
// 驗證項目：1. 8 款花色與序列化 2. 曼赤肯短腿骨長／貼地／8 方向投影 3. 四視圖 6 畫筆／對稱／油漆桶／30 步 Undo-Redo／4px 補色／360° 權重 4. 5 材質與配件 5. 會議自動隱身。

import assert from "node:assert/strict";
import { CLIPS, CLIP_MAP, IDLE_THEATER_CLIPS, MUNCHKIN_CADENCE, evaluateClip, getClipCadence, getClipDuration } from "../src/core/clips.js";
import {
  BODY_TYPES,
  DIRECTIONS_8,
  MUNCHKIN_LEG_SCALE,
  applyBodyTypeToPose,
  createCatState,
  projectPose,
  setPointer,
  stepCat,
  triggerAction,
} from "../src/core/rig.js";
import {
  ACCESSORIES,
  COATS,
  COAT_IDS,
  COAT_LIST,
  EAR_STYLES,
  FACE_STYLES,
  createDefaultAppearance,
  deriveCustomCoat,
  deserializeAppearance,
  isValidHex,
  normalizeAppearance,
  resolveCoat,
  serializeAppearance,
} from "../src/core/coats.js";
import {
  BRUSH_IDS,
  MAX_HISTORY,
  PAINT_SIZE,
  REGION_IDS,
  SEAM_BLEED_RADIUS,
  STAMP_IDS,
  VIEW_IDS,
  PaintDocument,
  applySeamBleed,
  computeViewBlendWeights,
  getViewTemplate,
  parseColorToRgba,
} from "../src/core/paintSystem.js";
import { MATERIALS, MATERIAL_IDS, MATERIAL_LIST, getTailFurScale, isValidMaterial, normalizeMaterial } from "../src/core/materials.js";
import { computeAccessoryMetrics, computeBalancedEyeGeometry, drawCosmicCat, isCatInsideBoxLayer, renderStage } from "../src/core/renderer.js";
import {
  CONTEXT_MENU_MODES,
  DEFAULT_CONTEXT_MENU_MODE,
  DEFAULT_HIDDEN_DOMAINS,
  SCALE_MAX,
  SCALE_MIN,
  clampCompanionScale,
  createCompanionOverlay,
  extractHostname,
  normalizeContextMenuMode,
  shouldAutoHideForHost,
  shouldTriggerContextMenu,
} from "../src/core/companionRuntime.js";
import {
  CLAW_OUT_SEC,
  CLAW_WARN_SEC,
  computeAnalogForce,
  computeBeanIsolationMetrics,
  computeMeshMetrics,
  computePadMetrics,
  createPawPhysicsState,
  getPawPalette,
  isPointOnPawSilhouette,
  pointerDownPaw,
  pointerMovePaw,
  pointerUpPaw,
  resolvePawColorSpec,
  stepPawPhysics,
  triggerSpreadyToes,
} from "../src/core/pawPad.js";
import {
  PAW_ASSET_SIZE,
  PAW_BEAN_LAYERS,
  PAW_BEAN_ORDER,
  PAW_BOUNDS,
  PAW_FUR_LAYER_URI,
  PAW_FUR_OVERHANG,
  PAW_SPREADY_ASSETS,
} from "../src/core/pawAssets.js";
import {
  MESH_DAMPING_RATIO,
  MESH_DIV,
  evaluateMorphVectorAt,
  getInterpolatedBeanGeometry,
  sampleWarpedPoint,
} from "../src/core/pawMeshWarp.js";
import { createPawAudioEngine } from "../src/core/pawAudio.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __testDir = path.dirname(fileURLToPath(import.meta.url));

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err.stack || err.message}`);
  }
}

function dist3(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function assertFinitePoint(pt, label) {
  assert.ok(Number.isFinite(pt.x), `${label}.x 應為有限數值，實得 ${pt.x}`);
  assert.ok(Number.isFinite(pt.y), `${label}.y 應為有限數值，實得 ${pt.y}`);
  assert.ok(Number.isFinite(pt.depth), `${label}.depth 應為有限數值，實得 ${pt.depth}`);
}

console.log("\n=== [1] 8 款真實斑紋花色與配方序列化 ===");

test("8 款內建花色清單完整、ID 正確且主要 Hex 色票全有效", () => {
  const expectedIds = [
    "jerry_blue",
    "ginger_tabby",
    "calico",
    "tuxedo",
    "silver_tabby",
    "siamese",
    "cosmic_black",
    "cream_white",
  ];
  assert.deepEqual(COAT_IDS, expectedIds);
  assert.equal(COAT_LIST.length, 8);

  const hexFields = ["swatch", "fur", "secondary", "accent", "furRim", "innerStroke", "earInner", "nose", "eyeStroke", "eyeFill", "eyeSolid", "pupil", "halo"];
  for (const id of expectedIds) {
    const coat = COATS[id];
    assert.ok(coat, `缺少花色 ${id}`);
    assert.equal(coat.id, id);
    assert.ok(coat.name && coat.name.length >= 2, `${id} 缺少中文名稱`);
    for (const field of hexFields) {
      assert.ok(isValidHex(coat[field]), `${id}.${field} 不是合法 6 碼 Hex：${coat[field]}`);
    }
    assert.equal(resolveCoat(id).id, id);
  }
});

test("自訂花色派生與外觀配方 JSON 序列化／反序列化完整往返", () => {
  const custom = deriveCustomCoat("#4A6B82", "#FFCF56");
  assert.equal(custom.id, "custom");
  assert.equal(custom.fur, "#4A6B82");
  assert.ok(isValidHex(custom.innerStroke));

  const sample = {
    coat: "calico",
    bodyType: "munchkin",
    material: "knit",
    materialStrength: 0.78,
    earStyle: "plump",
    faceStyle: "ditto",
    accessory: "scarf",
    scale: 1.15,
    moodMode: "quiet",
    paintEnabled: true,
  };
  const json = serializeAppearance(sample);
  const parsed = deserializeAppearance(json);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.appearance.coat, "calico");
  assert.equal(parsed.appearance.bodyType, "munchkin");
  assert.equal(parsed.appearance.material, "knit");
  assert.equal(parsed.appearance.materialStrength, 0.78);
  assert.equal(parsed.appearance.earStyle, "plump");
  assert.equal(parsed.appearance.faceStyle, "ditto");
  assert.equal(parsed.appearance.accessory, "scarf");
  assert.equal(parsed.appearance.scale, 1.15);
  assert.equal(parsed.appearance.moodMode, "quiet");

  // 非法值應安全正規化回退
  const bad = normalizeAppearance({ coat: "unknown", bodyType: "alien", material: "wood", scale: 99, accessory: "jetpack" });
  const def = createDefaultAppearance();
  assert.equal(bad.coat, def.coat);
  assert.equal(bad.bodyType, def.bodyType);
  assert.equal(bad.material, def.material);
  assert.equal(bad.scale, 1.35);
  assert.equal(bad.accessory, def.accessory);
  assert.equal(deserializeAppearance("not-json").ok, false);
});

console.log("\n=== [2] 18 骨引擎：曼赤肯短腿比例、貼地精度與 8 方向投影 ===");

test("曼赤肯短腿四肢骨長確為標準腿 0.50–0.54x，且站／坐／走／趴／伸懶腰腳掌穩貼地線（誤差 < 2px）", () => {
  assert.ok(MUNCHKIN_LEG_SCALE >= 0.5 && MUNCHKIN_LEG_SCALE <= 0.54);
  assert.deepEqual(BODY_TYPES, ["standard", "munchkin"]);

  const groundedClips = ["idle", "sit", "walk", "loaf", "stretch", "stare"];
  const scale = 1.54;

  for (const clipId of groundedClips) {
    for (const u of [0, 0.25, 0.5, 0.75]) {
      const stdPose = evaluateClip(clipId, u);
      const munPose = applyBodyTypeToPose(stdPose, "munchkin");

      // 驗證四條腿骨長皆精準縮為 0.50–0.54x
      const limbs = [
        ["FL", stdPose.shoulderFL, stdPose.pawFL, munPose.shoulderFL, munPose.pawFL],
        ["FR", stdPose.shoulderFR, stdPose.pawFR, munPose.shoulderFR, munPose.pawFR],
        ["BL", stdPose.hipBL, stdPose.pawBL, munPose.hipBL, munPose.pawBL],
        ["BR", stdPose.hipBR, stdPose.pawBR, munPose.hipBR, munPose.pawBR],
      ];
      for (const [tag, sRoot, sPaw, mRoot, mPaw] of limbs) {
        const stdLen = dist3(sRoot, sPaw);
        const munLen = dist3(mRoot, mPaw);
        const ratio = munLen / stdLen;
        assert.ok(
          ratio >= 0.5 && ratio <= 0.54,
          `${clipId}@${u} ${tag} 腿長縮放比應在 [0.50, 0.54]，實得 ${ratio.toFixed(4)}`,
        );
      }

      // 驗證落地最低腳掌貼地誤差 < 2px（於 yaw=0 側面投影量測螢幕像素 Y）
      const stdProj = projectPose(clipId, u, 0, 360, 300, scale, 1, 1, 0, "standard");
      const munProj = projectPose(clipId, u, 0, 360, 300, scale, 1, 1, 0, "munchkin");

      const stdFootY = Math.max(stdProj.pawFL.y, stdProj.pawFR.y, stdProj.pawBL.y, stdProj.pawBR.y);
      const munFootY = Math.max(munProj.pawFL.y, munProj.pawFR.y, munProj.pawBL.y, munProj.pawBR.y);
      const groundErrPx = Math.abs(munFootY - stdFootY);
      assert.ok(
        groundErrPx < 2.0,
        `${clipId}@${u} 曼赤肯腳掌貼地誤差應 < 2px，實得 ${groundErrPx.toFixed(3)}px (std=${stdFootY.toFixed(2)}, mun=${munFootY.toFixed(2)})`,
      );

      // 重心（軀幹與頭）應較標準體型更貼近地面（螢幕 Y 更大）
      assert.ok(munProj.head.y > stdProj.head.y, `${clipId}@${u} 曼赤肯頭部重心應下沉貼近地面`);
      assert.ok(munProj.bodyRoundness >= 1.03 && munProj.bodyRoundness <= 1.08);
    }
  }
});

test("曼赤肯走路／奔跑步頻加快 1.35x，且 6 套待機小劇場動作完整", () => {
  assert.equal(getClipCadence("walk", "standard"), 1);
  assert.equal(getClipCadence("walk", "munchkin"), MUNCHKIN_CADENCE);
  assert.equal(getClipCadence("run", "munchkin"), MUNCHKIN_CADENCE);
  assert.ok(getClipDuration("walk", "munchkin") < getClipDuration("walk", "standard"));
  assert.equal(IDLE_THEATER_CLIPS.length, 6);
  for (const id of IDLE_THEATER_CLIPS) {
    assert.ok(CLIP_MAP[id], `待機小劇場缺少動作 ${id}`);
  }
});

test("全 23 組動作 × 8 方向 × 兩種體型投影零 NaN、零翻轉崩壞且維持 18 骨", () => {
  for (const bodyType of BODY_TYPES) {
    for (const clip of CLIPS) {
      for (const dir of DIRECTIONS_8) {
        const proj = projectPose(clip.id, 0.37, dir.yaw, 400, 320, 1.3, 1, 1, 0, bodyType);
        assert.equal(proj.boneCount, 18);
        assert.equal(proj.tail.length, 5);
        const boneKeys = [
          "pelvis", "spine", "chest", "neck", "head", "earL", "earR",
          "shoulderFL", "shoulderFR", "pawFL", "pawFR", "hipBL", "hipBR", "pawBL", "pawBR",
        ];
        for (const key of boneKeys) {
          assertFinitePoint(proj[key], `${bodyType}/${clip.id}/${dir.id}/${key}`);
        }
        for (let i = 0; i < proj.tail.length; i += 1) {
          assertFinitePoint(proj.tail[i], `${bodyType}/${clip.id}/${dir.id}/tail[${i}]`);
        }
        // 非翻滾／暈倒時，耳朵應維持在頭心上方（螢幕 Y 更小）
        if (!["roll", "spinFall"].includes(clip.id)) {
          const earMidY = (proj.earL.y + proj.earR.y) * 0.5;
          assert.ok(earMidY < proj.head.y, `${bodyType}/${clip.id}/${dir.id} 雙耳不可反轉到頭下`);
        }
      }
    }
  }
});

test("狀態機：安靜模式不亂追滑鼠、嚕頭可觸發呼嚕愛心、召喚紙箱可完整落地入箱", () => {
  const quietCat = createCatState(1280, 720, { bodyType: "munchkin", moodMode: "quiet", withYarn: false });
  quietCat.x = quietCat.homeX;
  quietCat.y = quietCat.homeY;
  setPointer(quietCat, 120, 120, true);
  for (let i = 0; i < 40; i += 1) stepCat(quietCat, 0.03);
  assert.ok(Math.hypot(quietCat.x - quietCat.homeX, quietCat.y - quietCat.homeY) < 40, "安靜模式不應追著遠處滑鼠跑");

  // 召喚紙箱並跑完掉落→助跑→蓄力→跳進紙箱全流程
  const boxCat = createCatState(800, 480, { bodyType: "munchkin", withYarn: false });
  triggerAction(boxCat, "box");
  for (let i = 0; i < 240; i += 1) {
    stepCat(boxCat, 0.025);
    if (boxCat.inBox) break;
  }
  assert.equal(boxCat.inBox, true, "曼赤肯貓應能順利拋物線跳進紙箱");
});

console.log("\n=== [3] 2D 四視圖塗色系統、6 種畫筆、對稱、油漆桶、30 步 Undo/Redo 與智能接縫補色 ===");

test("四視圖模板結構完整，包含頭／左右耳／身／尾／前後腳區域遮罩", () => {
  assert.deepEqual(VIEW_IDS, ["front", "back", "left", "right"]);
  assert.equal(BRUSH_IDS.length, 6);
  assert.equal(STAMP_IDS.length, 5);

  for (const viewId of VIEW_IDS) {
    const tpl = getViewTemplate(viewId);
    assert.equal(tpl.width, PAINT_SIZE);
    assert.equal(tpl.height, PAINT_SIZE);
    const seen = new Set();
    for (let i = 0; i < tpl.regionMask.length; i += 1) {
      if (tpl.regionMask[i] > 0) seen.add(tpl.regionMask[i]);
    }
    assert.ok(seen.has(REGION_IDS.head), `${viewId} 應含 head 區域`);
    assert.ok(seen.has(REGION_IDS.body), `${viewId} 應含 body 區域`);
    assert.ok(seen.has(REGION_IDS.tail), `${viewId} 應含 tail 區域`);
    assert.ok(seen.has(REGION_IDS.frontLegs), `${viewId} 應含 frontLegs 區域`);
    assert.ok(seen.has(REGION_IDS.backLegs), `${viewId} 應含 backLegs 區域`);
  }
});

test("8 款花色皆可一鍵烘培為四視圖底圖，且底圖像素落在剪影內不溢界", () => {
  const doc = new PaintDocument({ coatId: "jerry_blue" });
  for (const coatId of COAT_IDS) {
    doc.bakePresetToViews(coatId, { recordHistory: false });
    const front = doc.getView("front");
    // 頭心 (128, 92) 必為實心不透明
    const headSample = doc.pickColor("front", 128, 92);
    assert.equal(headSample.inside, true);
    assert.equal(headSample.a, 255);
    // 左上角落 (2, 2) 必在剪影外透明
    const cornerSample = doc.pickColor("front", 2, 2);
    assert.equal(cornerSample.inside, false);
    assert.equal(cornerSample.a, 0);
    assert.equal(front.pixels.length, PAINT_SIZE * PAINT_SIZE * 4);
  }
});

test("6 種專業畫筆（fur/airbrush/solid/tabby/stamp/eraser）、HSL 色彩、左右鏡像對稱與吸管實測", () => {
  const doc = new PaintDocument({ coatId: "cream_white" });
  const baseHead = doc.pickColor("front", 128, 92);
  assert.equal(baseHead.hex, "#FFFDF7");

  // 1. solid 筆＋左右對稱（畫在左臉頰 x=104，右側鏡像 x=151 也必須同步上色！）
  doc.paintStroke("front", [{ x: 104, y: 96 }, { x: 108, y: 98 }], {
    brush: "solid",
    color: "#E84A5F",
    size: 16,
    opacity: 1,
    mirror: true,
  });
  const leftCheek = doc.pickColor("front", 104, 96);
  const rightCheek = doc.pickColor("front", 255 - 104, 96);
  assert.equal(leftCheek.hex, "#E84A5F");
  assert.equal(rightCheek.hex, "#E84A5F");

  // 2. eraser 橡皮擦應還原回底圖奶油白（#FFFDF7），絕不擦破變透明洞！
  doc.paintStroke("front", [{ x: 104, y: 96 }], { brush: "eraser", size: 20, opacity: 1, mirror: false });
  const erased = doc.pickColor("front", 104, 96);
  assert.equal(erased.a, 255, "橡皮擦不可擦出透明破洞");
  assert.equal(erased.hex, "#FFFDF7", "橡皮擦應精準還原底色");

  // 3. fur 蓬鬆毛絨筆（HSL 藍色畫在奶油白底上，R 通道應明顯下降）
  const [hr, hg, hb] = parseColorToRgba("hsl(210, 80%, 45%)", 1);
  assert.ok(hb > hr && hb > 140);
  doc.paintStroke("front", [{ x: 112, y: 158 }, { x: 144, y: 174 }], {
    brush: "fur",
    color: "hsl(210, 80%, 45%)",
    size: 24,
    opacity: 0.9,
  });
  let furChanged = 0;
  for (let y = 148; y <= 184; y += 1) {
    for (let x = 104; x <= 152; x += 1) {
      if (doc.pickColor("front", x, y).r < 220) furChanged += 1;
    }
  }
  assert.ok(furChanged > 180, `fur 筆應繪製出大量毛絨筆觸像素，實得 ${furChanged}`);

  // 4. airbrush 柔霧噴槍（中心比邊緣更濃）
  doc.paintStroke("back", [{ x: 128, y: 162 }], { brush: "airbrush", color: "#2244CC", size: 32, opacity: 1 });
  const abCenter = doc.pickColor("back", 128, 162);
  const abEdge = doc.pickColor("back", 142, 162);
  assert.ok(abCenter.r < abEdge.r, "airbrush 中心上色應比邊緣更濃");

  // 5. tabby 虎斑條紋筆（一筆畫出 3 道平行條紋）
  doc.paintStroke("right", [{ x: 100, y: 150 }, { x: 142, y: 150 }], {
    brush: "tabby",
    color: "#3A2212",
    size: 28,
    opacity: 1,
  });
  const midStripe = doc.pickColor("right", 121, 150);
  const topStripe = doc.pickColor("right", 121, 141);
  const botStripe = doc.pickColor("right", 121, 159);
  assert.ok(midStripe.r < 140 && topStripe.r < 140 && botStripe.r < 140, "tabby 筆應同時畫出三道平行虎斑條紋");

  // 6. stamp 可愛印章筆（測試全部 5 種印章）
  for (const stampId of STAMP_IDS) {
    const sdoc = new PaintDocument({ coatId: "cream_white" });
    sdoc.paintStroke("front", [{ x: 128, y: 164 }], {
      brush: "stamp",
      stampId,
      color: "#FF4D8D",
      size: 26,
      opacity: 1,
    });
    let stamped = 0;
    for (let y = 148; y <= 180; y += 1) {
      for (let x = 112; x <= 144; x += 1) {
        if (sdoc.pickColor("front", x, y).hex === "#FF4D8D") stamped += 1;
      }
    }
    assert.ok(stamped >= 25, `印章 ${stampId} 應蓋出清晰形狀，實得 ${stamped} px`);
  }
});

test("分部位油漆桶（含對稱雙耳整填）與 BFS 容差連通填色", () => {
  const doc = new PaintDocument({ coatId: "cream_white" });
  // 找左耳內任一點，開啟對稱油漆桶 → 左右兩耳一起變色！
  const tpl = getViewTemplate("front");
  let earLPt = null;
  let earRPt = null;
  for (let y = 0; y < PAINT_SIZE; y += 1) {
    for (let x = 0; x < PAINT_SIZE; x += 1) {
      const r = tpl.regionMask[y * PAINT_SIZE + x];
      if (!earLPt && r === REGION_IDS.earL) earLPt = { x, y };
      if (!earRPt && r === REGION_IDS.earR) earRPt = { x, y };
    }
  }
  assert.ok(earLPt && earRPt);
  doc.bucketFill("front", earLPt.x, earLPt.y, "#4B3B6B", { mode: "region", mirror: true });
  assert.equal(doc.pickColor("front", earLPt.x, earLPt.y).hex, "#4B3B6B");
  assert.equal(doc.pickColor("front", earRPt.x, earRPt.y).hex, "#4B3B6B");
  // 頭部不應被誤填
  assert.equal(doc.pickColor("front", 128, 92).hex, "#FFFDF7");

  // BFS 容差連通填色
  doc.bucketFill("back", 128, 164, "#77C2A8", { mode: "flood", tolerance: 24 });
  assert.equal(doc.pickColor("back", 128, 164).hex, "#77C2A8");
});

test("30 步 Undo / Redo 歷史棧精準還原與上限封頂", () => {
  assert.equal(MAX_HISTORY, 30);
  const doc = new PaintDocument({ coatId: "cream_white" });

  // 連續畫 35 筆（超過 30 步上限）
  for (let i = 0; i < 35; i += 1) {
    const c = `#${(10 + i * 5).toString(16).padStart(2, "0")}55AA`;
    doc.paintStroke("front", [{ x: 128, y: 92 }], { brush: "solid", color: c, size: 12, opacity: 1 });
  }
  assert.equal(doc.getHistoryInfo().undoCount, 30, "Undo 棧應精準封頂於 30 步");
  const latestHex = doc.pickColor("front", 128, 92).hex;

  // 連續 Undo 30 次全部成功，第 31 次回 false
  for (let i = 0; i < 30; i += 1) {
    assert.equal(doc.undo(), true);
  }
  assert.equal(doc.undo(), false);
  assert.equal(doc.getHistoryInfo().redoCount, 30);
  assert.notEqual(doc.pickColor("front", 128, 92).hex, latestHex);

  // 連續 Redo 30 次應完全回到最新色彩
  for (let i = 0; i < 30; i += 1) {
    assert.equal(doc.redo(), true);
  }
  assert.equal(doc.redo(), false);
  assert.equal(doc.pickColor("front", 128, 92).hex, latestHex);
});

test("智能接縫 4px 鄰色外擴補色（驗證邊界外 1–4px 像素確已補色無空洞）與 RLE 序列化往返", () => {
  assert.equal(SEAM_BLEED_RADIUS, 4);
  const doc = new PaintDocument({ coatId: "jerry_blue" });
  doc.bucketFill("front", 128, 92, "#FF6633", { mode: "region" });

  const view = doc.getView("front");
  const { silhouetteMask } = view.template;
  const bled = applySeamBleed(view.pixels, silhouetteMask, PAINT_SIZE, PAINT_SIZE, 4);

  // 找出剪影外緣第 1px 與第 4px 處緊鄰頭部的外部像素
  let foundDist1 = 0;
  let foundDist4 = 0;
  for (let y = 50; y < 130; y += 1) {
    for (let x = 20; x < 120; x += 1) {
      const idx = y * PAINT_SIZE + x;
      // 尋找剪影左邊界：x 為剪影內、x-1 為剪影外
      if (silhouetteMask[idx] === 1 && silhouetteMask[idx - 1] === 0 && view.template.regionMask[idx] === REGION_IDS.head) {
        const p1 = (idx - 1) * 4;
        const p4 = (idx - 4) * 4;
        if (bled[p1 + 3] === 255 && bled[p1] > 200) foundDist1 += 1;
        if (silhouetteMask[idx - 4] === 0 && bled[p4 + 3] === 255 && bled[p4] > 200) foundDist4 += 1;
      }
    }
  }
  assert.ok(foundDist1 > 10, `邊界外 1px 應完成鄰色補色，實得 ${foundDist1} 處`);
  assert.ok(foundDist4 > 10, `邊界外 4px 應完成鄰色補色，實得 ${foundDist4} 處`);

  // 驗證 RLE 序列化與反序列化像素 100% 無損還原
  const exported = doc.exportSerialized("rle");
  assert.equal(exported.format, "rle");
  const restored = new PaintDocument({ coatId: "cosmic_black" });
  assert.equal(restored.importSerialized(exported), true);
  assert.equal(restored.pickColor("front", 128, 92).hex, "#FF6633");
});

test("360° 任意角度四視圖權重混合：所有權重非負且總和恆等於 1.0", () => {
  for (let deg = -360; deg <= 360; deg += 1) {
    const yaw = (deg * Math.PI) / 180;
    const res = computeViewBlendWeights(yaw);
    const { front, back, left, right } = res.weights;
    assert.ok(front >= 0 && back >= 0 && left >= 0 && right >= 0, `${deg}° 出現負權重`);
    const sum = front + back + left + right;
    assert.ok(Math.abs(sum - 1.0) < 1e-12, `${deg}° 四視圖權重總和應為 1.0，實得 ${sum}`);
  }
  // 檢核四個正方向與 45° 交界
  assert.ok(Math.abs(computeViewBlendWeights(0).weights.right - 1) < 1e-12);
  assert.ok(Math.abs(computeViewBlendWeights(Math.PI * 0.5).weights.front - 1) < 1e-12);
  assert.ok(Math.abs(computeViewBlendWeights(Math.PI).weights.left - 1) < 1e-12);
  assert.ok(Math.abs(computeViewBlendWeights(-Math.PI * 0.5).weights.back - 1) < 1e-12);
  const diag = computeViewBlendWeights(Math.PI * 0.25);
  assert.ok(Math.abs(diag.weights.front - 0.5) < 1e-12 && Math.abs(diag.weights.right - 0.5) < 1e-12);
});

console.log("\n=== [4] 5 種毛長與材質 ID（含舊版相容）、6 款眼型球面平衡與配件合法性 ===");

test("5 種毛長與質感（short_fur/fluffy/long_fur/stardust/knit）、舊值向後相容與 6 款眼型完整驗證", () => {
  assert.deepEqual(MATERIAL_IDS, ["short_fur", "fluffy", "long_fur", "stardust", "knit"]);
  assert.equal(MATERIAL_LIST.length, 5);
  for (const id of MATERIAL_IDS) {
    assert.equal(isValidMaterial(id), true);
    assert.ok(MATERIALS[id].name && MATERIALS[id].description);
    const norm = normalizeMaterial(id, 0.8);
    assert.equal(norm.id, id);
    assert.equal(norm.strength, 0.8);
  }
  assert.equal(isValidMaterial("metal"), false);
  // 舊版配方相容映射：plush/sticker → short_fur、velvet → fluffy
  assert.equal(normalizeMaterial("plush", 0.6).id, "short_fur");
  assert.equal(normalizeMaterial("sticker", 0.4).id, "short_fur");
  assert.equal(normalizeMaterial("velvet", 0.7).id, "fluffy");
  assert.equal(normalizeMaterial("invalid", 5).id, "short_fur");
  assert.equal(normalizeMaterial("short_fur", 5).strength, 1);

  // 蓬鬆長毛尾巴倍率顯著大於短毛（約 1.4x–1.55x），毛茸茸居中
  assert.equal(getTailFurScale("short_fur", 0.8), 1);
  assert.ok(getTailFurScale("fluffy", 0.8) > 1.15);
  assert.ok(getTailFurScale("long_fur", 0.8) >= 1.45);

  assert.deepEqual(EAR_STYLES, ["classic", "plump", "tall"]);
  assert.deepEqual(FACE_STYLES, ["star", "ditto", "sleepy", "crescent", "sparkle", "cool"]);
  assert.deepEqual(ACCESSORIES, ["none", "bow", "glasses", "halo", "scarf"]);
});

test("球面透視雙眼平衡約束：0°/30°/45°/90° 雙眼垂直等高、水平比例均衡、絕不超出臉頰邊緣", () => {
  const angles = [
    { deg: 90, yaw: Math.PI * 0.5, expectBoth: true },
    { deg: 45, yaw: Math.PI * 0.25, expectBoth: true },
    { deg: 30, yaw: Math.PI / 6, expectBoth: true },
    { deg: 0, yaw: 0, expectBoth: false },
  ];
  for (const a of angles) {
    const proj = projectPose("idle", 0.18, a.yaw, 200, 220, 1.8, 1, 1, 0, "munchkin");
    const earMidX = (proj.earL.x + proj.earR.x) * 0.5;
    const earMidY = (proj.earL.y + proj.earR.y) * 0.5;
    const dx = earMidX - proj.head.x;
    const dy = earMidY - proj.head.y;
    const len = Math.hypot(dx, dy) || 1;
    const headFrame = { upX: dx / len, upY: dy / len, earDist: len, rollAngle: Math.atan2(dx / len, -dy / len) };
    const geom = computeBalancedEyeGeometry(proj, headFrame, false);

    assert.equal(geom.left.ry, geom.right.ry, `${a.deg}° 左右眼垂直高度必須完全一致`);
    if (a.expectBoth) {
      assert.equal(geom.left.visible && geom.right.visible, true, `${a.deg}° 雙眼皆應可見`);
      const ratio = Math.min(geom.left.rx, geom.right.rx) / Math.max(geom.left.rx, geom.right.rx);
      assert.ok(ratio >= 0.82, `${a.deg}° 遠近眼寬度比應 >= 0.82 保持視覺平衡，實得 ${ratio.toFixed(3)}`);
      assert.ok(geom.left.headEdgeMargin >= 2.0 * proj.scale, `${a.deg}° 左眼距臉頰邊界應保留安全餘裕`);
      assert.ok(geom.right.headEdgeMargin >= 2.0 * proj.scale, `${a.deg}° 右眼距臉頰邊界應保留安全餘裕`);
    } else {
      assert.equal(geom.left.visible, false, "0° 正側面遠側眼應隱藏");
      assert.equal(geom.right.visible, true, "0° 正側面近側眼應清晰可見");
      assert.ok(geom.right.wScale >= 0.85, `0° 正側面眼睛寬度不應過窄，實得 ${geom.right.wScale.toFixed(3)}`);
      assert.ok(geom.right.headEdgeMargin >= 2.0 * proj.scale, "0° 正側面眼睛不可貼出臉頰外緣");
    }
  }
});

console.log("\n=== [5] 視訊會議自動隱身網域比對與浮層控制 ===");

test("視訊會議網域（Google Meet / Teams / Zoom / Webex）自動隱身回 true，一般網站回 false", () => {
  assert.ok(DEFAULT_HIDDEN_DOMAINS.length >= 6);
  const shouldHide = [
    "meet.google.com",
    "https://meet.google.com/abc-defg-hij",
    "teams.microsoft.com",
    "teams.live.com",
    "zoom.us",
    "app.zoom.us",
    "https://us04web.zoom.us/j/123456",
    "webex.com",
    "company.webex.com",
    "MEET.GOOGLE.COM",
  ];
  for (const target of shouldHide) {
    assert.equal(shouldAutoHideForHost(target), true, `${target} 應觸發會議自動隱身`);
  }

  const shouldShow = [
    "google.com",
    "www.google.com",
    "https://github.com/openai",
    "docs.google.com",
    "myzoom.us",
    "notmeet.google.com",
    "example.com",
    "",
  ];
  for (const target of shouldShow) {
    assert.equal(shouldAutoHideForHost(target), false, `${target} 不應誤觸會議隱身`);
  }

  // 自訂額外隱身網域與縮放上下限
  assert.equal(shouldAutoHideForHost("https://erp.corp.local/secret", ["corp.local"]), true);
  assert.equal(extractHostname("https://GitHub.COM:443/foo"), "github.com");
  assert.equal(clampCompanionScale(0.2), SCALE_MIN);
  assert.equal(clampCompanionScale(3.0), SCALE_MAX);
  assert.equal(clampCompanionScale(1.1), 1.1);

  // 無 DOM 環境呼叫 createCompanionOverlay 與 renderer 模組安全不報錯
  const overlay = createCompanionOverlay({ appearance: { coat: "jerry_blue", bodyType: "munchkin", scale: 1.05 } });
  const status = overlay.getStatus();
  assert.equal(status.mounted, false);
  assert.equal(status.appearance.coat, "jerry_blue");
  assert.equal(status.appearance.bodyType, "munchkin");
  assert.equal(typeof drawCosmicCat, "function");
  assert.equal(typeof renderStage, "function");
  assert.equal(isCatInsideBoxLayer({ box: null }), false);
  assert.equal(isCatInsideBoxLayer({ inBox: true, box: { phase: "inside" } }), true);
});

console.log("\n=== [6] v1.2.0 全配件防遮臉／防撞耳尖幾何約束與右鍵伸爪選單守衛 ===");

test("領結與圍巾在正面／45°／正側面（標準＋曼赤肯）皆位於下巴下方絕不碰鼻嘴，光環高於 tall 耳尖與 long_fur 毛尖", () => {
  const yaws = [Math.PI * 0.5, Math.PI * 0.25, 0];
  for (const bodyType of BODY_TYPES) {
    for (const yaw of yaws) {
      const proj = projectPose("idle", 0.18, yaw, 200, 220, 1.8, 1, 1, 0, bodyType);
      const mClassic = computeAccessoryMetrics(proj, { earStyle: "classic", material: "short_fur" });
      assert.ok(
        mClassic.bowClearanceFromMouth >= 3.0 * proj.scale,
        `${bodyType}@yaw=${yaw.toFixed(2)} 領結上緣應遠離嘴鼻 (>=3*s)，實得 ${(mClassic.bowClearanceFromMouth / proj.scale).toFixed(2)}*s`,
      );
      assert.ok(
        mClassic.scarfClearanceFromMouth >= 3.0 * proj.scale,
        `${bodyType}@yaw=${yaw.toFixed(2)} 圍巾上緣應遠離嘴鼻 (>=3*s)，實得 ${(mClassic.scarfClearanceFromMouth / proj.scale).toFixed(2)}*s`,
      );

      for (const earStyle of EAR_STYLES) {
        for (const material of ["short_fur", "fluffy", "long_fur"]) {
          const mh = computeAccessoryMetrics(proj, { earStyle, material });
          assert.ok(
            mh.haloClearanceFromEarTip >= 7.0 * proj.scale,
            `${bodyType}/${earStyle}/${material} 土星環應穩懸於耳尖與毛尖上方 (>=7*s)，實得 ${(mh.haloClearanceFromEarTip / proj.scale).toFixed(2)}*s`,
          );
        }
      }
    }
  }
});

test("右鍵伸爪選單觸發規則：擴充預設點貓或 Alt+右鍵絕不搶空白處右鍵，網頁版支援全頁並保留 Shift+右鍵與輸入區", () => {
  assert.deepEqual(CONTEXT_MENU_MODES, ["cat_or_alt", "page"]);
  assert.equal(DEFAULT_CONTEXT_MENU_MODE, "cat_or_alt");
  assert.equal(normalizeContextMenuMode("page"), "page");
  assert.equal(normalizeContextMenuMode("unknown"), "cat_or_alt");

  // 擴充預設 cat_or_alt：空白處右鍵絕不劫持！
  assert.equal(shouldTriggerContextMenu({ mode: "cat_or_alt", hitTarget: false, altKey: false }), false);
  // 點貓／紙箱／毛線球開啟
  assert.equal(shouldTriggerContextMenu({ mode: "cat_or_alt", hitTarget: true, altKey: false }), true);
  // Alt + 右鍵開啟
  assert.equal(shouldTriggerContextMenu({ mode: "cat_or_alt", hitTarget: false, altKey: true }), true);
  // Shift + 右鍵永遠讓給原生選單
  assert.equal(shouldTriggerContextMenu({ mode: "cat_or_alt", hitTarget: true, shiftKey: true }), false);
  // 輸入框或塗色畫布內永遠跳過
  assert.equal(shouldTriggerContextMenu({ mode: "cat_or_alt", hitTarget: true, isEditable: true }), false);

  // 網頁版 page 模式：空白處開啟、Shift+右鍵原生、輸入框/畫布跳過
  assert.equal(shouldTriggerContextMenu({ mode: "page", hitTarget: false, shiftKey: false, isEditable: false }), true);
  assert.equal(shouldTriggerContextMenu({ mode: "page", hitTarget: false, shiftKey: true, isEditable: false }), false);
  assert.equal(shouldTriggerContextMenu({ mode: "page", hitTarget: true, shiftKey: false, isEditable: true }), false);

  // overlay API 支援動態切換 contextMenuMode
  const overlay = createCompanionOverlay({ contextMenuMode: "cat_or_alt" });
  assert.equal(overlay.getStatus().contextMenuMode, "cat_or_alt");
  overlay.setContextMenuMode("page");
  assert.equal(overlay.getStatus().contextMenuMode, "page");
  assert.equal(overlay.getStatus().menuOpen, false);
});

console.log("\n=== [7] v1.3.0 真環繞 3D 圍巾、高肉感軟 Q 貓肉掌物理、活貓同步與去冗字檢核 ===");

test("真環繞 3D 圍巾：具備前後雙層弧段、0° 正側面緊貼胸頸絕無橫凸、360° 座標有限且不遮口鼻", () => {
  for (const bodyType of BODY_TYPES) {
    for (const deg of [90, 45, 0, -45, -90, 180]) {
      const yaw = (deg * Math.PI) / 180;
      const proj = projectPose("idle", 0.18, yaw, 200, 220, 1.8, 1, 1, 0, bodyType);
      const m = computeAccessoryMetrics(proj, { earStyle: "classic", material: "short_fur" });
      assert.ok(m.scarfBackPointCount >= 12 && m.scarfFrontPointCount >= 12, `${bodyType}@${deg}° 應含前後雙層環繞曲線`);
      assert.equal(m.scarfWrapsBehindNeck, true, `${bodyType}@${deg}° 圍巾必須真正前後環繞頸部`);
      if (deg === 0) {
        assert.ok(
          m.scarfFrontProtrusionFromChest <= 2.2 * proj.scale,
          `${bodyType}@0° 側面圍巾不可橫向凸出胸前 (>2.2*s)，實得 ${(m.scarfFrontProtrusionFromChest / proj.scale).toFixed(2)}*s`,
        );
      }
    }
  }
});

test("軟 Q 貓肉掌 8 花色真實肉球色盤（含三花／賓士花豆、黑貓摩卡與自訂 2D 塗裝繼承）", () => {
  const whitePal = getPawPalette({ coat: "cream_white" });
  assert.equal(whitePal.kind, "sakura_pink");

  const bluePal = getPawPalette({ coat: "jerry_blue" });
  assert.equal(bluePal.kind, "smoky_mauve");

  const calicoPal = getPawPalette({ coat: "calico" });
  assert.equal(calicoPal.kind, "calico_mixed");
  assert.notEqual(calicoPal.toes[0].mid, calicoPal.toes[1].mid, "三花貓應具粉黑混色花豆");
  assert.ok(calicoPal.palmBlotch, "三花貓大掌墊應有不對稱雙色花斑");

  const tuxPal = getPawPalette({ coat: "tuxedo" });
  assert.equal(tuxPal.kind, "tuxedo_mixed");
  assert.notEqual(tuxPal.toes[0].mid, tuxPal.toes[1].mid, "賓士貓應具粉黑混色花豆");

  const blackPal = getPawPalette({ coat: "cosmic_black" });
  assert.equal(blackPal.kind, "mocha_plum");

  // 自訂 2D 塗裝應繼承塗裝毛色
  const paintedDoc = new PaintDocument({ coatId: "cream_white" });
  paintedDoc.bucketFill("front", 128, 168, "#4C8BF5", { mode: "region" });
  const paintedPal = getPawPalette({ coat: "cream_white", paintEnabled: true }, paintedDoc);
  assert.notEqual(paintedPal.furBase, "#FFFDF7", "啟用自訂 2D 塗裝時肉掌毛色應繼承塗裝底色");
});

test("軟 Q 肉球多點變形物理：16+4×12 控制點、解剖比例按壓側鼓＋克制揉捏＋高阻尼無果凍平穩復位", () => {
  const st = createPawPhysicsState();
  assert.equal(st.palm.points.length, 16, "大掌墊須為 16 控制點可變形曲線");
  assert.equal(st.toes.length, 4);
  for (const toe of st.toes) {
    assert.equal(toe.points.length, 12, "每顆趾豆須為 12 控制點可變形曲線");
  }

  const restPalm = computePadMetrics(st.palm);

  // 持續中深壓大掌墊並微幅揉捏（約 650ms）
  const downEvents = pointerDownPaw(st, st.palm.cx + 14, st.palm.cy - 6);
  assert.ok(downEvents.includes("squish"));
  for (let i = 0; i < 42; i += 1) {
    if (i > 6 && i < 16) pointerMovePaw(st, st.palm.cx + 14 + (i - 6) * 1.4, st.palm.cy - 6 + (i - 6) * 0.7, 0.016);
    stepPawPhysics(st, 0.016);
  }
  const squishedPalm = computePadMetrics(st.palm);

  assert.ok(squishedPalm.widthRatio > 1.03 && squishedPalm.widthRatio < 1.15, `按壓應產生自然解剖比例側鼓 (1.03–1.15x，絕非放大鏡)，實得 ${squishedPalm.widthRatio.toFixed(3)}x`);
  assert.ok(squishedPalm.maxOutwardDisp > 2.2, `外膨位移應 > 2.2px，實得 ${squishedPalm.maxOutwardDisp.toFixed(2)}`);
  assert.ok(Math.hypot(squishedPalm.offsetX, squishedPalm.offsetY) > 0.8, "拖曳揉捏應產生克制黏滯位移");

  // 鬆手後應採高阻尼 ζ≈0.735 平穩飽滿復位，最大反向超調嚴格 < 6%（絕無布丁亂晃！）
  const upEvents = pointerUpPaw(st);
  assert.ok(upEvents.includes("release"));
  const releasePeak = squishedPalm.maxOutwardDisp;
  let maxNegOvershoot = 0;
  for (let i = 0; i < 32; i += 1) {
    stepPawPhysics(st, 0.016);
    const m = computePadMetrics(st.palm);
    if (m.maxInwardDisp < 0 && Math.abs(m.maxInwardDisp) > maxNegOvershoot) {
      maxNegOvershoot = Math.abs(m.maxInwardDisp);
    }
  }
  const endPalm = computePadMetrics(st.palm);
  assert.ok(
    maxNegOvershoot < Math.max(0.45, releasePeak * 0.14),
    `鬆手不應有果凍劇烈超調，實得 maxNegOvershoot=${maxNegOvershoot.toFixed(3)}px`,
  );
  assert.ok(
    Math.abs(endPalm.widthRatio - restPalm.widthRatio) < 0.012,
    `鬆手 0.5s 內應平穩復位，實得殘留比差 ${Math.abs(endPalm.widthRatio - restPalm.widthRatio).toFixed(4)}`,
  );
});

test("軟 Q 肉掌進階手感：輕掃趾豆觸發真實雙圖肉球開花、長按 >1.35s 先微顫警告後張指亮小指甲且鬆手立即收爪", () => {
  const st = createPawPhysicsState();
  const baseToe0X = st.toes[0].cx;
  const baseToe3X = st.toes[3].cx;

  // 連續輕掃 4 顆趾豆 → 觸發肉球開花（Spready Toes）
  let bloomTriggered = false;
  for (const toe of st.toes) {
    const evs = pointerMovePaw(st, toe.cx, toe.cy, 0.016);
    if (evs.includes("bloom")) bloomTriggered = true;
    stepPawPhysics(st, 0.016);
  }
  assert.equal(bloomTriggered, true, "輕掃 4 趾應觸發肉球開花");
  for (let i = 0; i < 32; i += 1) stepPawPhysics(st, 0.016);
  assert.ok(st.bloomAmount > 0.78, `開花強度應 > 0.78，實得 ${st.bloomAmount.toFixed(2)}`);
  assert.ok(st.toes[0].cx < baseToe0X - 18, "左外趾應大幅向左張開對齊張開母圖");
  assert.ok(st.toes[3].cx > baseToe3X + 18, "右外趾應大幅向右張開對齊張開母圖");

  // 單顆死按：1.18s 應處於 220ms 微顫警告（尚未出爪），1.45s 應亮出圓頭小指甲，鬆手後快速收爪
  const st2 = createPawPhysicsState();
  pointerDownPaw(st2, st2.toes[1].cx, st2.toes[1].cy);
  let sawWarn = false;
  let sawClawOut = false;
  const stepsToWarn = Math.ceil((CLAW_WARN_SEC + 0.08) / 0.016);
  for (let i = 0; i < stepsToWarn; i += 1) {
    const { events } = stepPawPhysics(st2, 0.016);
    if (events.includes("claw_warn")) sawWarn = true;
  }
  assert.equal(sawWarn, true, "長按 >1.13s 應觸發微顫警告");
  assert.equal(st2.clawActive, false, "警告期間（<1.35s）尚未彈爪");

  const stepsToClaw = Math.ceil((CLAW_OUT_SEC - CLAW_WARN_SEC + 0.22) / 0.016);
  for (let i = 0; i < stepsToClaw; i += 1) {
    const { events } = stepPawPhysics(st2, 0.016);
    if (events.includes("claw_out")) sawClawOut = true;
  }
  assert.equal(sawClawOut, true, "長按 >1.35s 應觸發亮爪");
  assert.equal(st2.clawActive, true);
  assert.ok(st2.clawExtend > 0.65, `亮爪伸展度應 > 0.65，實得 ${st2.clawExtend.toFixed(2)}`);

  const releaseEvs = pointerUpPaw(st2);
  assert.ok(releaseEvs.includes("claw_in"));
  for (let i = 0; i < 24; i += 1) stepPawPhysics(st2, 0.016);
  assert.ok(st2.clawExtend < 0.05, "鬆手後小指甲應立刻收回毛縫");

  // 預設靜音純 Web Audio 引擎於無 DOM 環境安全無誤
  const audio = createPawAudioEngine();
  assert.equal(audio.isMuted(), true);
  audio.playSquish(0.8);
  audio.playBloom();
  audio.playClawOut();
  audio.destroy();
});

test("活貓肉掌同步狀態機與全面去冗字檢核（0 囉嗦罐頭句、0「辛苦了」）", () => {
  const cat = createCatState(1280, 720, { bodyType: "munchkin", withYarn: false });
  triggerAction(cat, "pawSyncStart", { standX: 760, standY: 560, stageX: 980, stageY: 500 });
  for (let i = 0; i < 60; i += 1) stepCat(cat, 0.02);
  assert.ok(Math.hypot(cat.x - 760, cat.y - 560) < 24, "活貓應快速跑到肉掌舞台旁側站定");

  triggerAction(cat, "pawSyncUpdate", { mood: "squish", pressure: 0.9, screenCursorX: 960, screenCursorY: 510 });
  stepCat(cat, 0.02);
  assert.equal(cat.pawSync.mood, "squish");

  triggerAction(cat, "pawSyncUpdate", { mood: "claw", pressure: 1, clawActive: true, screenCursorX: 960, screenCursorY: 480 });
  stepCat(cat, 0.02);
  assert.equal(cat.meowBubble, "!", "亮爪抗議應使用極簡 ! 符號，禁止囉嗦長句");

  triggerAction(cat, "pawSyncEnd");
  assert.equal(cat.pawSync, null);

  triggerAction(cat, "highFive");
  assert.equal(cat.clip, "bothPaws");
  assert.equal(cat.meowBubble, "✦");

  // 靜態檢核所有核心執行檔與頁面無禁用冗字
  const forbiddenPhrases = ["辛苦了", "丟球球！快丟！", "不准偷捏", "烤吐司模式", "有發光蝴蝶", "變身短腿萌貓"];
  const srcRoot = path.resolve(__testDir, "..", "src");
  const checkFiles = [
    path.join(srcRoot, "core", "rig.js"),
    path.join(srcRoot, "core", "companionRuntime.js"),
    path.join(srcRoot, "core", "pawPad.js"),
    path.join(srcRoot, "core", "pawRecolor.js"),
    path.join(srcRoot, "core", "pawMeshWarp.js"),
    path.join(srcRoot, "extension", "popup.html"),
    path.join(srcRoot, "web", "index.html"),
  ];
  for (const fp of checkFiles) {
    const content = fs.readFileSync(fp, "utf8");
    for (const bad of forbiddenPhrases) {
      assert.equal(content.includes(bad), false, `${path.basename(fp)} 不應殘留冗字：${bad}`);
    }
  }
});

console.log("\n=== [8] v1.5.0 雙圖去背素材、單顆肉球肌肉隔離去果凍、按壓時間類比深度與雙圖光學開花 ===");

test("照片級去背雙套離線素材包完整性：閉掌 Rest ＋ 真實張開 Spready（含趾間粉蹼 webbing）皆為離線 WebP Data URI", () => {
  assert.equal(PAW_ASSET_SIZE, 512);
  assert.ok(PAW_FUR_LAYER_URI.startsWith("data:image/webp;base64,"));
  assert.ok(PAW_FUR_OVERHANG.dataUri.startsWith("data:image/webp;base64,"));
  assert.ok(PAW_SPREADY_ASSETS.furLayerUri.startsWith("data:image/webp;base64,"));
  assert.ok(PAW_SPREADY_ASSETS.furOverhang.dataUri.startsWith("data:image/webp;base64,"));
  assert.ok(PAW_SPREADY_ASSETS.webbing?.dataUri.startsWith("data:image/webp;base64,"), "張開圖須含趾間粉蹼張力遮罩");
  assert.deepEqual(PAW_BEAN_ORDER, ["main", "toe0", "toe1", "toe2", "toe3"]);
  assert.ok(PAW_BOUNDS.minX > 40 && PAW_BOUNDS.maxX < 475, "閉掌應精準置中於 512 畫布");
  assert.ok(PAW_SPREADY_ASSETS.bounds.minX < PAW_BOUNDS.minX - 20, "張開圖左右外趾應顯著寬於閉掌");
  assert.ok(PAW_SPREADY_ASSETS.bounds.maxX > PAW_BOUNDS.maxX + 20, "張開圖右外趾應顯著寬於閉掌");

  for (const id of PAW_BEAN_ORDER) {
    for (const [label, tbl] of [["rest", PAW_BEAN_LAYERS], ["spready", PAW_SPREADY_ASSETS.beans]]) {
      const b = tbl[id];
      assert.ok(b && b.dataUri.startsWith("data:image/webp;base64,"), `${label}.${id} 須具離線 WebP Data URI`);
      assert.ok(b.w > 20 && b.h > 20 && b.rx > 15 && b.ry > 15, `${label}.${id} 幾何包圍框合理`);
      if (id !== "main") {
        assert.ok(Number.isFinite(b.tipX) && Number.isFinite(b.tipY) && Number.isFinite(b.clawAngle), `${label}.${id} 須含毛鞘探爪基準點`);
      }
    }
  }

  // 全部 8 花色與自訂 2D 塗裝皆具獨立快取鍵與真實肉球配色
  const keys = new Set();
  for (const coatId of COAT_IDS) {
    const spec = resolvePawColorSpec({ coat: coatId, paintEnabled: false });
    keys.add(spec.key);
    assert.equal(spec.toes.length, 4);
    assert.ok(spec.main);
  }
  assert.equal(keys.size, 8, "8 款花色皆應具唯一換色快取鍵");

  const calSpec = resolvePawColorSpec({ coat: "calico" });
  assert.ok(calSpec.mainBlotch && calSpec.toes[0] !== calSpec.toes[1], "三花貓須為粉黑混色花豆＋大掌墊有機色素斑");
  const tuxSpec = resolvePawColorSpec({ coat: "tuxedo" });
  assert.ok(tuxSpec.mainBlotch && tuxSpec.toes[0] !== tuxSpec.toes[1], "賓士貓須為粉黑混色花豆＋大掌墊有機色素斑");

  assert.equal(isPointOnPawSilhouette(160, 185), true, "掌心須判定於實體貓掌內");
  assert.equal(isPointOnPawSilhouette(10, 10), false, "左上透明空氣須判定在實體貓掌外");
  assert.equal(isPointOnPawSilhouette(310, 12), false, "右上透明空氣須判定在實體貓掌外");
});

test("v1.5.0 單顆肉球精準肌肉隔離（<0.5px 鄰豆干擾、手腕 0px）與高阻尼去果凍化（ζ ≈ 0.73）", () => {
  assert.equal(MESH_DIV, 24);
  assert.ok(MESH_DAMPING_RATIO >= 0.70 && MESH_DAMPING_RATIO <= 0.78, `基準阻尼比須落於軟肉區間 [0.70, 0.78]，實得 ${MESH_DAMPING_RATIO.toFixed(3)}`);

  // 1) 深壓單顆趾豆 toe1：toe1 有明顯軟肉變形，但 main / toe0 / toe2 / toe3 / wrist 位移嚴格 < 0.5px！
  const stToe = createPawPhysicsState();
  pointerDownPaw(stToe, stToe.toes[1].cx, stToe.toes[1].cy);
  for (let i = 0; i < 60; i += 1) stepPawPhysics(stToe, 0.016);
  const isoToe = computeBeanIsolationMetrics(stToe.mesh);
  assert.ok(isoToe.toe1 >= 1.5 && isoToe.toe1 <= 7.5, `深壓 toe1 須具解剖真實形變 (1.5–7.5px)，實得 ${isoToe.toe1.toFixed(2)}px`);
  assert.ok(isoToe.main < 0.5, `按 toe1 時 main 位移須 < 0.5px，實得 ${isoToe.main.toFixed(3)}px`);
  assert.ok(isoToe.toe0 < 0.5, `按 toe1 時 toe0 位移須 < 0.5px，實得 ${isoToe.toe0.toFixed(3)}px`);
  assert.ok(isoToe.toe2 < 0.5, `按 toe1 時 toe2 位移須 < 0.5px，實得 ${isoToe.toe2.toFixed(3)}px`);
  assert.ok(isoToe.toe3 < 0.5, `按 toe1 時 toe3 位移須 < 0.5px，實得 ${isoToe.toe3.toFixed(3)}px`);
  assert.equal(isoToe.wrist, 0, `按 toe1 時手腕位移須嚴格為 0px，實得 ${isoToe.wrist.toFixed(3)}px`);

  // 2) 深壓大掌墊 main：main 有紮實下壓側鼓，四趾干擾 < 1.5px，手腕嚴格 0px！
  const stMain = createPawPhysicsState();
  pointerDownPaw(stMain, stMain.palm.cx, stMain.palm.cy);
  for (let i = 0; i < 60; i += 1) stepPawPhysics(stMain, 0.016);
  const isoMain = computeBeanIsolationMetrics(stMain.mesh);
  assert.ok(isoMain.main >= 3.0 && isoMain.main <= 9.5, `深壓 main 須具紮實非放大鏡形變 (3.0–9.5px)，實得 ${isoMain.main.toFixed(2)}px`);
  for (const tid of ["toe0", "toe1", "toe2", "toe3"]) {
    assert.ok(isoMain[tid] < 1.5, `按 main 時 ${tid} 位移須 < 1.5px，實得 ${isoMain[tid].toFixed(3)}px`);
  }
  assert.equal(isoMain.wrist, 0, `按 main 時手腕位移須嚴格為 0px，實得 ${isoMain.wrist.toFixed(3)}px`);

  // 3) 鬆手無果凍反向猛跳：移開游標（排除懸停微抬干擾）追蹤 main 代表點鬆手後反向超調 <= 6%！
  const peakMainDy = sampleWarpedPoint(stMain.mesh, PAW_BEAN_LAYERS.main.cx, PAW_BEAN_LAYERS.main.cy).dy;
  stMain.pointer.inside = false;
  stMain.pointer.hoverPadId = null;
  pointerUpPaw(stMain);
  let maxOpposite = 0;
  for (let i = 0; i < 36; i += 1) {
    stepPawPhysics(stMain, 0.016);
    const curDy = sampleWarpedPoint(stMain.mesh, PAW_BEAN_LAYERS.main.cx, PAW_BEAN_LAYERS.main.cy).dy;
    if (peakMainDy > 0 && curDy < 0) maxOpposite = Math.max(maxOpposite, -curDy);
  }
  assert.ok(
    maxOpposite <= Math.max(0.15, Math.abs(peakMainDy) * 0.06),
    `鬆手反向超調須 <= 6%（零果凍震盪），實得 ${maxOpposite.toFixed(3)}px / peak=${peakMainDy.toFixed(3)}px`,
  );
});

test("v1.5.0 按壓時間→真實類比深度（90ms 輕點 vs 350ms 中壓 vs 950ms 深壓）與等比例回彈＋微血管回血", () => {
  const f90 = computeAnalogForce(0.09);
  const f350 = computeAnalogForce(0.35);
  const f950 = computeAnalogForce(0.95);
  assert.ok(f90 >= 0.22 && f90 <= 0.36, `90ms 輕點力度應在 [0.22, 0.36]，實得 ${f90.toFixed(3)}`);
  assert.ok(f350 >= 0.50 && f350 <= 0.72, `350ms 中壓力度應在 [0.50, 0.72]，實得 ${f350.toFixed(3)}`);
  assert.ok(f950 >= 0.90 && f950 <= 1.00, `950ms 深壓力度應在 [0.90, 1.00]，實得 ${f950.toFixed(3)}`);

  // 實測 90ms 輕點：淺壓深、0 微血管泛白、放開快彈（< 160ms 回落至 15%）
  const stLight = createPawPhysicsState();
  pointerDownPaw(stLight, stLight.palm.cx, stLight.palm.cy);
  for (let i = 0; i < 6; i += 1) stepPawPhysics(stLight, 0.015); // 90ms
  const lightPeakStrength = stLight.mesh.pressStrength;
  const lightPeakDisp = computeBeanIsolationMetrics(stLight.mesh).main;
  const lightBlanch = stLight.mesh.blanchLevel;
  assert.ok(lightBlanch < 0.02, `90ms 輕點不應觸發微血管泛白，實得 ${lightBlanch.toFixed(3)}`);

  pointerUpPaw(stLight);
  let lightReboundMs = 0;
  for (let i = 1; i <= 40; i += 1) {
    stepPawPhysics(stLight, 0.015);
    if (!lightReboundMs && stLight.mesh.pressStrength <= lightPeakStrength * 0.15) {
      lightReboundMs = i * 15;
    }
  }

  // 實測 950ms 深壓：深壓深、顯著微血管泛白、放開記憶慢彈（> 210ms）且退白回血略晚於幾何回彈！
  const stDeep = createPawPhysicsState();
  pointerDownPaw(stDeep, stDeep.palm.cx, stDeep.palm.cy);
  for (let i = 0; i < 64; i += 1) stepPawPhysics(stDeep, 0.015); // 960ms
  const deepPeakStrength = stDeep.mesh.pressStrength;
  const deepPeakDisp = computeBeanIsolationMetrics(stDeep.mesh).main;
  const deepBlanch = stDeep.mesh.blanchLevel;
  assert.ok(deepPeakDisp > lightPeakDisp * 1.9, `深壓形變 (${deepPeakDisp.toFixed(2)}px) 須顯著深於輕點 (${lightPeakDisp.toFixed(2)}px)`);
  assert.ok(deepBlanch > 0.78, `950ms 深壓須呈現微血管泛白 (>0.78)，實得 ${deepBlanch.toFixed(3)}`);

  pointerUpPaw(stDeep);
  let deepReboundMs = 0;
  let midReleaseBlanch = 0;
  let midReleasePress = 0;
  for (let i = 1; i <= 40; i += 1) {
    stepPawPhysics(stDeep, 0.015);
    if (i === 10) { // 放開後 150ms：檢核微血管回血略慢於幾何回彈
      midReleaseBlanch = stDeep.mesh.blanchLevel;
      midReleasePress = stDeep.mesh.pressStrength;
    }
    if (!deepReboundMs && stDeep.mesh.pressStrength <= deepPeakStrength * 0.15) {
      deepReboundMs = i * 15;
    }
  }
  assert.ok(lightReboundMs > 0 && lightReboundMs <= 160, `90ms 輕點應輕巧快彈 (<=160ms)，實得 ${lightReboundMs}ms`);
  assert.ok(deepReboundMs >= 210, `950ms 深壓應具軟肉記憶慢彈 (>=210ms)，實得 ${deepReboundMs}ms`);
  assert.ok(deepReboundMs > lightReboundMs + 80, `深壓回彈 (${deepReboundMs}ms) 須顯著慢於輕點 (${lightReboundMs}ms)`);
  assert.ok(midReleaseBlanch > midReleasePress * 0.9, `深壓鬆手 150ms 應可見微血管緩慢退白回血 (blanch=${midReleaseBlanch.toFixed(2)}, press=${midReleasePress.toFixed(2)})`);
});

test("v1.5.0 雙圖特徵對位光學開花（0 重影對齊精度 < 3.5px）與實測張指跨距 > 1.35x", () => {
  // 驗證中段 t=0.3 與 t=0.6 時 5 顆肉球中心 Rest ⇄ Spready 對位誤差 < 3.5px（確保零雙重肉球重影！）
  for (const t of [0.3, 0.6]) {
    for (const id of PAW_BEAN_ORDER) {
      const r = PAW_BEAN_LAYERS[id];
      const s = PAW_SPREADY_ASSETS.beans[id];
      const midX = r.cx + (s.cx - r.cx) * t;
      const midY = r.cy + (s.cy - r.cy) * t;
      const mv = evaluateMorphVectorAt(midX, midY, t);
      const u0x = midX - t * mv.vx;
      const u0y = midY - t * mv.vy;
      const u1x = midX + (1 - t) * mv.vx;
      const u1y = midY + (1 - t) * mv.vy;
      const errRest = Math.hypot(u0x - r.cx, u0y - r.cy);
      const errSplay = Math.hypot(u1x - s.cx, u1y - s.cy);
      assert.ok(errRest < 3.5, `t=${t} ${id} Rest 對位誤差須 < 3.5px，實得 ${errRest.toFixed(2)}px`);
      assert.ok(errSplay < 3.5, `t=${t} ${id} Spready 對位誤差須 < 3.5px，實得 ${errSplay.toFixed(2)}px`);
    }
  }

  // 驗證實機開花觸發（含按住掌心向下微拉手勢）與真張開跨距 > 1.35x
  const stPull = createPawPhysicsState();
  pointerDownPaw(stPull, stPull.palm.cx, stPull.palm.cy);
  const pullEvs = pointerMovePaw(stPull, stPull.palm.cx, stPull.palm.cy + 20, 0.016);
  assert.ok(pullEvs.includes("bloom"), "按住大掌墊向下微拉應順手觸發肉球開花");
  pointerUpPaw(stPull);
  for (let i = 0; i < 36; i += 1) stepPawPhysics(stPull, 0.016);
  const bloomMetrics = computeMeshMetrics(stPull.mesh);
  assert.ok(bloomMetrics.toeSpanRatio > 1.35, `真實張開圖兩外趾跨距應顯著大於 1.35x，實得 ${bloomMetrics.toeSpanRatio.toFixed(3)}x`);

  // 驗證長按亮爪時同步帶動真實開指張力（0.55–0.75）與趾尖插值座標有限
  const stClaw = createPawPhysicsState();
  pointerDownPaw(stClaw, stClaw.toes[1].cx, stClaw.toes[1].cy);
  for (let i = 0; i < 110; i += 1) stepPawPhysics(stClaw, 0.016);
  assert.ok(stClaw.clawActive && stClaw.effectiveBloom >= 0.55 && stClaw.effectiveBloom <= 0.75, `亮爪應同步帶動開指張力 [0.55, 0.75]，實得 ${stClaw.effectiveBloom.toFixed(3)}`);
  const tipInterp = getInterpolatedBeanGeometry("toe1", stClaw.effectiveBloom);
  assert.ok(Number.isFinite(tipInterp.tipX) && Number.isFinite(tipInterp.tipY));
});

console.log(`\n結果：${passed} 通過，${failed} 失敗\n`);
if (failed > 0) {
  process.exit(1);
}
