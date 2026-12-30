// 管什麼：Edge Add-ons 與 Chrome Web Store 上架素材一鍵產出腳本（從 qa_proof_v151/、qa_proof_v15/、qa_proof_v12/ 與 qa_proof_v11/ 及向量圖示引擎精準合成全部 7 張標準像素 PNG 並同步新版 ZIP）。
// 誰呼叫：`node tools/build_store_kit.mjs`（需本機 Python 3 + Pillow；不硬編任何使用者本機路徑）。
// 關鍵數值：4 張 1280×800 截圖、1 張 440×280 宣傳磚、300×300 Edge Logo、128×128 Chrome Icon 與 cat-companion-ext-v1.5.1.zip，全部寫入 store_assets/。

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderCatIconPng } from "./generate_icons.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const QA_V151_DIR = path.join(ROOT, "qa_proof_v151");
const QA_V15_DIR = path.join(ROOT, "qa_proof_v15");
const QA_V12_DIR = path.join(ROOT, "qa_proof_v12");
const QA_V11_DIR = path.join(ROOT, "qa_proof_v11");
const DIST_ICONS = path.join(ROOT, "dist", "extension", "icons");
const DIST_ZIP = path.join(ROOT, "dist", "cat-companion-ext-v1.5.1.zip");
const OUT_DIR = path.join(ROOT, "store_assets");

const PYTHON_COMPOSITOR = String.raw`
import os
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

qa_v13_dir = sys.argv[1]
qa_v12_dir = sys.argv[2]
qa_v11_dir = sys.argv[3]
out_dir = sys.argv[4]

BG_WARM = (244, 240, 232)      # #F4F0E8 專案暖紙底
INK_1 = (31, 29, 36)           # #1F1D24 主文字色
INK_2 = (92, 88, 102)          # #5C5866 副文字色
ACCENT = (43, 92, 230)         # #2B5CE6 品牌藍
ACCENT_BG = (234, 240, 253)    # #EAF0FD 柔藍徽章底
BORDER_COL = (218, 212, 202)   # 卡片淡邊框

def load_font(candidates, size):
    for p in candidates:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()

CJK_BOLD = [
    r"C:\Windows\Fonts\msjhbd.ttc",
    r"C:\Windows\Fonts\msyhbd.ttc",
    r"C:\Windows\Fonts\NotoSansTC-VF.ttf",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
]
CJK_REG = [
    r"C:\Windows\Fonts\msjh.ttc",
    r"C:\Windows\Fonts\msyh.ttc",
    r"C:\Windows\Fonts\NotoSansTC-VF.ttf",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
]
LATIN_SEMI = [
    r"C:\Windows\Fonts\seguisb.ttf",
    r"C:\Windows\Fonts\arialbd.ttf",
]

def rounded_card_with_shadow(img_rgb, target_w, target_h, radius=16, shadow_blur=14, shadow_offset=(0, 6), shadow_alpha=28):
    resized = img_rgb.resize((target_w, target_h), Image.Resampling.LANCZOS).convert("RGBA")
    mask = Image.new("L", (target_w, target_h), 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle((0, 0, target_w - 1, target_h - 1), radius=radius, fill=255)

    card = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    card.paste(resized, (0, 0), mask)
    # 細緻描邊增加紙感層次
    bd = ImageDraw.Draw(card)
    bd.rounded_rectangle((0, 0, target_w - 1, target_h - 1), radius=radius, outline=(31, 29, 36, 26), width=1)

    pad = shadow_blur * 2 + 8
    wrap_w = target_w + pad * 2
    wrap_h = target_h + pad * 2
    shadow = Image.new("RGBA", (wrap_w, wrap_h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sx = pad + shadow_offset[0]
    sy = pad + shadow_offset[1]
    sd.rounded_rectangle((sx, sy, sx + target_w - 1, sy + target_h - 1), radius=radius, fill=(24, 22, 30, shadow_alpha))
    shadow = shadow.filter(ImageFilter.GaussianBlur(shadow_blur))
    shadow.alpha_composite(card, (pad, pad))
    return shadow, pad

def paste_centered_card(canvas_rgba, card_wrap, pad, left, top):
    canvas_rgba.alpha_composite(card_wrap, (left - pad, top - pad))

# 1. screenshot_1_style_1280x800.png
im1_path = os.path.join(qa_v12_dir, "06_v12_studio_style_1280x800.png")
if not os.path.exists(im1_path):
    im1_path = os.path.join(qa_v11_dir, "04_v11_studio_tab_style_1280x800.png")
im1 = Image.open(im1_path).convert("RGB")
im1.resize((1280, 800), Image.Resampling.LANCZOS).save(os.path.join(out_dir, "screenshot_1_style_1280x800.png"), optimize=True)

# 2. screenshot_2_paint_1280x800.png
im2 = Image.open(os.path.join(qa_v11_dir, "05_v11_studio_tab_paint_1280x800.png")).convert("RGB")
im2.resize((1280, 800), Image.Resampling.LANCZOS).save(os.path.join(out_dir, "screenshot_2_paint_1280x800.png"), optimize=True)

# 3. screenshot_3_fur_and_eyes_1280x800.png（從 v1.2 08_v12_fur_4angles_store.png 完整居中呈現白卡矩陣，無變形）
im9_path = os.path.join(qa_v12_dir, "08_v12_fur_4angles_store.png")
if not os.path.exists(im9_path):
    im9_path = os.path.join(qa_v11_dir, "09_v11_fur_closeup_4angles.png")
im9 = Image.open(im9_path).convert("RGB")
px9 = im9.load()
w9, h9 = im9.size
white_ys = [y for y in range(h9) if px9[w9 // 2, y] == (255, 255, 255)]
y_top, y_bot = min(white_ys), max(white_ys)
mid_y = (y_top + y_bot) // 2
white_xs = [x for x in range(w9) if px9[x, mid_y] == (255, 255, 255)]
x_left, x_right = min(white_xs), max(white_xs)
fur_card = im9.crop((x_left, y_top, x_right + 1, y_bot + 1))

c3 = Image.new("RGBA", (1280, 800), BG_WARM + (255,))
d3 = ImageDraw.Draw(c3)
f3_title = load_font(CJK_BOLD, 28)
f3_sub = load_font(CJK_REG, 15)
d3.text((48, 28), "三款毛長質感與手繪配件 · 360° 四角度實景對照", fill=INK_1, font=f3_title)
d3.text((48, 66), "柔順短毛 ／ 毛茸茸（含側面 3 字毛線條） ／ 蓬鬆長毛，搭配 6 眼型、8 花色與 4 款一致描邊配件", fill=INK_2, font=f3_sub)

# 保持原始長寬比縮放至最大可容區域 (1184 x 666) 居中擺放
max_w3, max_h3 = 1184, 666
scale3 = min(max_w3 / fur_card.width, max_h3 / fur_card.height)
tw3 = int(round(fur_card.width * scale3))
th3 = int(round(fur_card.height * scale3))
card3_wrap, pad3 = rounded_card_with_shadow(fur_card, tw3, th3, radius=18, shadow_blur=14, shadow_offset=(0, 6), shadow_alpha=24)
left3 = (1280 - tw3) // 2
top3 = 104 + (674 - th3) // 2
paste_centered_card(c3, card3_wrap, pad3, left3, top3)
c3.convert("RGB").save(os.path.join(out_dir, "screenshot_3_fur_and_eyes_1280x800.png"), optimize=True)

# 4. screenshot_4_popup_and_web_1280x800.png（左 Web 溫柔 3D 沉毛堆貓肉掌＋活貓貼身同步反應 ＋ 右 v1.5.1 Popup 工具列快控彈窗，等比居中排版）
im_web_path = os.path.join(qa_v13_dir, "07b_v151_web_paw_for_store.png")
if not os.path.exists(im_web_path):
    im_web_path = os.path.join(qa_v13_dir, "07b_v15_web_paw_for_store.png")
if not os.path.exists(im_web_path):
    im_web_path = os.path.join(qa_v12_dir, "07b_v12_web_for_store.png")
im_pop_path = os.path.join(qa_v13_dir, "07a_v151_popup_for_store.png")
if not os.path.exists(im_pop_path):
    im_pop_path = os.path.join(qa_v13_dir, "07a_v15_popup_for_store.png")
if not os.path.exists(im_pop_path):
    im_pop_path = os.path.join(qa_v12_dir, "07a_v12_popup_for_store.png")
im_web = Image.open(im_web_path).convert("RGB")
im_pop = Image.open(im_pop_path).convert("RGB")

c4 = Image.new("RGBA", (1280, 800), BG_WARM + (255,))
d4 = ImageDraw.Draw(c4)
f4_title = load_font(CJK_BOLD, 28)
f4_sub = load_font(CJK_REG, 15)
f4_cap = load_font(CJK_BOLD, 15)
f4_cap_sub = load_font(CJK_REG, 13)

d4.text((38, 28), "溫柔 3D 沉毛堆透明貓肉掌 ＋ 長按掌心自然開花 ＋ 工具列彈窗", fill=INK_1, font=f4_title)
d4.text((38, 66), "單顆肉球肌肉隔離與 Q 彈飽滿回彈 · 長按大掌墊自然張指 · 零連網僅 storage 權限 · 會議自動隱身", fill=INK_2, font=f4_sub)

# 嚴格等比縮放並確保不超出 800px 高度
web_w, web_h = 816, 510
pop_h = 548
pop_w = int(round(pop_h * im_pop.width / im_pop.height))

web_wrap, web_pad = rounded_card_with_shadow(im_web, web_w, web_h, radius=14, shadow_blur=14, shadow_offset=(0, 8), shadow_alpha=28)
pop_wrap, pop_pad = rounded_card_with_shadow(im_pop, pop_w, pop_h, radius=16, shadow_blur=16, shadow_offset=(0, 8), shadow_alpha=32)

gap4 = 24
total_w4 = web_w + gap4 + pop_w
left_web = (1280 - total_w4) // 2
left_pop = left_web + web_w + gap4
top_pop = 114
top_web = top_pop + (pop_h - web_h) // 2

paste_centered_card(c4, web_wrap, web_pad, left_web, top_web)
paste_centered_card(c4, pop_wrap, pop_pad, left_pop, top_pop)

# 下方乾淨標註
cap_y = top_pop + pop_h + 22
d4.text((left_web + 6, cap_y), "溫柔 3D 沉毛堆肉球與長按掌心自然開花", fill=INK_1, font=f4_cap)
d4.text((left_web + 6, cap_y + 24), "輕點至軟底 3D 沉入毛堆與單顆 Q 彈回彈，長按中間大掌墊自然撐開四趾", fill=INK_2, font=f4_cap_sub)

d4.text((left_pop + 6, cap_y), "工具列精簡快控彈窗", fill=INK_1, font=f4_cap)
d4.text((left_pop + 6, cap_y + 24), "一鍵捏肉球、擊掌、換花色與丟玩具", fill=INK_2, font=f4_cap_sub)

c4.convert("RGB").save(os.path.join(out_dir, "screenshot_4_popup_and_web_1280x800.png"), optimize=True)

# 5. promo_small_440x280.png（暖奶油漸層底 ＋ 藍灰蓬鬆長毛曼赤肯徽章 ＋ 清爽繁英標題，0 截字）
promo = Image.new("RGBA", (440, 280), (253, 250, 244, 255))
ppx = promo.load()
for y in range(280):
    t = y / 279.0
    r = int(round(253 - t * 11))
    g = int(round(250 - t * 14))
    b = int(round(244 - t * 17))
    for x in range(440):
        ppx[x, y] = (r, g, b, 255)

# 左側：動態從 fur_card 切出第 3 排（蓬鬆長毛）第 2 欄（3/4 側 45°）作為 2x 高清圓形徽章
fw, fh = fur_card.size
cell_w = int(round((fw - 340) / 4.0))
cell_h = int(round((fh - 70) / 3.0))
cx0 = int(round(340 + cell_w * 1.0 + 36))
cy0 = int(round(70 + cell_h * 2.0 + 36))
cx1 = min(fw - 10, int(round(340 + cell_w * 2.0 - 36)))
cy1 = min(fh - 10, int(round(70 + cell_h * 3.0 - 24)))
long_fur_raw = fur_card.crop((cx0, cy0, cx1, cy1))
medallion_d = 188
ss = 4
med_hi = long_fur_raw.resize((medallion_d * ss, medallion_d * ss), Image.Resampling.LANCZOS).convert("RGBA")
mask_hi = Image.new("L", (medallion_d * ss, medallion_d * ss), 0)
ImageDraw.Draw(mask_hi).ellipse((0, 0, medallion_d * ss - 1, medallion_d * ss - 1), fill=255)
med_circle_hi = Image.new("RGBA", (medallion_d * ss, medallion_d * ss), (0, 0, 0, 0))
med_circle_hi.paste(med_hi, (0, 0), mask_hi)
# 加上細緻柔白內環＋淡暖外環，反鋸齒收邊
md_hi = ImageDraw.Draw(med_circle_hi)
md_hi.ellipse((2, 2, medallion_d * ss - 3, medallion_d * ss - 3), outline=(255, 255, 255, 240), width=10)
md_hi.ellipse((0, 0, medallion_d * ss - 1, medallion_d * ss - 1), outline=(218, 210, 196, 235), width=4)
med_circle = med_circle_hi.resize((medallion_d, medallion_d), Image.Resampling.LANCZOS)

mx = 18
my = (280 - medallion_d) // 2
# 柔和圓形微投影
sh = Image.new("RGBA", (440, 280), (0, 0, 0, 0))
ImageDraw.Draw(sh).ellipse((mx + 2, my + 6, mx + medallion_d - 2, my + medallion_d + 4), fill=(36, 32, 28, 28))
sh = sh.filter(ImageFilter.GaussianBlur(8))
promo.alpha_composite(sh)
promo.alpha_composite(med_circle, (mx, my))

# 右側文字排布（精準計算邊距 x=222..422，零截字）
pd = ImageDraw.Draw(promo)
f_badge = load_font(CJK_BOLD, 12)
f_main = load_font(CJK_BOLD, 28)
f_en = load_font(LATIN_SEMI, 12)
f_desc = load_font(CJK_REG, 13)

tx = 222
# 頂部清爽小膠囊
badge_text = "100% 離線 · 零追蹤"
bb = pd.textbbox((0, 0), badge_text, font=f_badge)
bw = (bb[2] - bb[0]) + 18
bh = 24
pd.rounded_rectangle((tx, 46, tx + bw, 46 + bh), radius=12, fill=ACCENT_BG)
pd.text((tx + 9, 50), badge_text, fill=ACCENT, font=f_badge)

# 主標與副標
pd.text((tx, 84), "貓咪桌寵伴侶", fill=INK_1, font=f_main)
pd.text((tx + 1, 122), "Munchkin Cat Companion", fill=INK_2, font=f_en)

# 細分隔線
pd.line((tx, 148, tx + 188, 148), fill=(222, 214, 202), width=1)

# 精簡重點兩行
pd.text((tx, 162), "短腿曼赤肯 · 去背真實貓肉掌", fill=(58, 54, 66), font=f_desc)
pd.text((tx, 186), "立體換色揉捏 · 2D 塗裝工坊", fill=(58, 54, 66), font=f_desc)

# 右下極簡版本角標
f_ver = load_font(LATIN_SEMI, 11)
pd.text((tx, 224), "Chrome / Edge MV3  ·  v1.5.1", fill=(134, 129, 143), font=f_ver)

# 外框細緻暖邊收尾
pd.rectangle((0, 0, 439, 279), outline=(224, 216, 204), width=1)
promo.convert("RGB").save(os.path.join(out_dir, "promo_small_440x280.png"), optimize=True)

print("Python compositor finished 5 store PNGs.")
`;

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 24 || buf.subarray(12, 16).toString("ascii") !== "IHDR") {
    throw new Error(`非法 PNG 檔案：${filePath}`);
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    bytes: buf.length,
  };
}

function main() {
  console.log("=== Building Edge Add-ons & Chrome Web Store Asset Kit (v1.5.1) ===");
  const qaPawDir = fs.existsSync(QA_V151_DIR) ? QA_V151_DIR : QA_V15_DIR;
  if (!fs.existsSync(qaPawDir)) {
    throw new Error("缺少 qa_proof_v151/ 或 qa_proof_v15/ 視覺截圖目錄，請先執行 node tools/capture_qa_v151.mjs");
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });

  // 1. 產出無損向量 300×300 Edge Logo 與 128×128 Chrome Icon
  const edgeLogoPath = path.join(OUT_DIR, "edge_logo_300x300.png");
  fs.writeFileSync(edgeLogoPath, renderCatIconPng(300));

  const chromeIconPath = path.join(OUT_DIR, "chrome_icon_128x128.png");
  const distIcon128 = path.join(DIST_ICONS, "icon-128.png");
  if (fs.existsSync(distIcon128)) {
    fs.copyFileSync(distIcon128, chromeIconPath);
  } else {
    fs.writeFileSync(chromeIconPath, renderCatIconPng(128));
  }

  // 2. 透過本機 Python Pillow（優先 uv run --with pillow 確保零環境依賴失敗）合成 4 張 1280×800 截圖與 440×280 宣傳磚
  let py = spawnSync("uv", ["run", "--with", "pillow", "python", "-c", PYTHON_COMPOSITOR, qaPawDir, QA_V12_DIR, QA_V11_DIR, OUT_DIR], {
    encoding: "utf8",
    stdio: "pipe",
  });
  if (py.status !== 0) {
    py = spawnSync("python", ["-c", PYTHON_COMPOSITOR, qaPawDir, QA_V12_DIR, QA_V11_DIR, OUT_DIR], {
      encoding: "utf8",
      stdio: "pipe",
    });
  }
  if (py.status !== 0) {
    console.error(py.stdout);
    console.error(py.stderr);
    throw new Error(`Python Pillow 合成失敗（exit=${py.status}）`);
  }
  if (py.stdout.trim()) console.log(py.stdout.trim());

  // 同步複製新版商店上架包至 store_assets/cat-companion-ext-v1.4.0.zip（並清理舊版暫存商店 ZIP）
  if (fs.existsSync(DIST_ZIP)) {
    for (const ent of fs.readdirSync(OUT_DIR)) {
      if (/^cat-companion-ext-v[\d.]+\.zip$/.test(ent) && ent !== path.basename(DIST_ZIP)) {
        fs.unlinkSync(path.join(OUT_DIR, ent));
      }
    }
    const storeZip = path.join(OUT_DIR, path.basename(DIST_ZIP));
    fs.copyFileSync(DIST_ZIP, storeZip);
    console.log(`  OK  store_assets/${path.basename(DIST_ZIP)} (${(fs.statSync(storeZip).size / 1024).toFixed(1)} KB)`);
  }

  // 3. 嚴格校驗全部 7 張商店 PNG 精準尺寸
  const expected = [
    ["screenshot_1_style_1280x800.png", 1280, 800],
    ["screenshot_2_paint_1280x800.png", 1280, 800],
    ["screenshot_3_fur_and_eyes_1280x800.png", 1280, 800],
    ["screenshot_4_popup_and_web_1280x800.png", 1280, 800],
    ["promo_small_440x280.png", 440, 280],
    ["edge_logo_300x300.png", 300, 300],
    ["chrome_icon_128x128.png", 128, 128],
  ];

  for (const [name, ew, eh] of expected) {
    const abs = path.join(OUT_DIR, name);
    const info = readPngDimensions(abs);
    if (info.width !== ew || info.height !== eh) {
      throw new Error(`${name} 尺寸不符：實得 ${info.width}x${info.height}，預期 ${ew}x${eh}`);
    }
    console.log(`  OK  store_assets/${name}  ${info.width}x${info.height}  (${(info.bytes / 1024).toFixed(1)} KB)`);
  }
  console.log("=== Store asset kit ready ===");
}

main();
