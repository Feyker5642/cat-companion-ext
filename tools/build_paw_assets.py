"""
管什麼：從候選 B 高清閉掌原圖（chubby_kitten_paw_beans.jpg）與同源手指張開張力原圖（chubby_kitten_paw_spready.jpg）執行專業細毛級去背、背景暖奶油溢色解混（Color Decontamination）、手腕底部絨毛自然羽化，並分層切出雙套 furLayer、5 顆獨立 beanLayers（main + toe0..toe3）、furOverhang 細毛壓邊遮罩與張開趾間粉蹼張力遮罩（webbing），輸出離線零依賴資料模組 src/core/pawAssets.js 與除錯檢核圖。
誰呼叫：開發者或建置流程以 `uv run --with pillow --with numpy --with scipy python tools/build_paw_assets.py` 執行。
關鍵數值：原生 900×900 高解析 Closed-Form Matting 解算細毛 alpha 後無暈降採樣至 512×512；雙套 WebP Data URI 內嵌於 src/core/pawAssets.js，總二進位壓於 280 KB 內以維持擴充 ZIP < 950 KB。
"""

from __future__ import annotations

import base64
import io
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage, sparse
from scipy.sparse.linalg import spsolve

ROOT = Path(__file__).resolve().parent.parent
SRC_REST_JPG = ROOT / "tools" / "assets" / "chubby_kitten_paw_beans.jpg"
SRC_SPREADY_JPG = ROOT / "tools" / "assets" / "chubby_kitten_paw_spready.jpg"
OUT_JS = ROOT / "src" / "core" / "pawAssets.js"
DEBUG_DIR = ROOT / "qa_proof_v15"

TARGET_SIZE = 512
# 閉掌與張開圖皆在 1024×1024 上採精準對位 900×900 裁切（張開圖微調 +2px X, +3px Y 使大掌墊與腕軸心與閉掌對齊至 < 1px！）
CROP_BOX_REST = (60, 46, 960, 946)
CROP_BOX_SPREADY = (62, 49, 962, 949)


def smoothstep(edge0: float, edge1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - edge0) / (edge1 - edge0 + 1e-8), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def fit_cubic_background(img: np.ndarray, side_margin: int = 96, top_margin: int = 78) -> np.ndarray:
    """以周邊純攝影棚背景區域擬合 2D 三次多項式背景場 B(x,y)，還原暖奶油微漸層。"""
    h, w, _ = img.shape
    yy, xx = np.mgrid[0:h, 0:w]
    xn = xx / float(w) - 0.5
    yn = yy / float(h) - 0.5

    # 上、左、右安全無毛邊帶（張開圖因左右外趾較寬，使用較緊緻之安全外邊帶）
    bg_mask = (
        (yy < top_margin)
        | ((xx < side_margin) & (yy < 840))
        | ((xx > w - side_margin) & (yy < 840))
    )
    terms = [
        np.ones_like(xn),
        xn,
        yn,
        xn * xn,
        xn * yn,
        yn * yn,
        xn**3,
        (xn**2) * yn,
        xn * (yn**2),
        yn**3,
    ]
    basis = np.stack(terms, axis=-1)
    bg = np.zeros_like(img, dtype=np.float32)
    for c in range(3):
        coef, *_ = np.linalg.lstsq(basis[bg_mask], img[bg_mask, c], rcond=None)
        bg[..., c] = np.tensordot(basis, coef, axes=([-1], [0]))
    return bg


def build_trimap(
    img: np.ndarray,
    bg: np.ndarray,
    side_guard: int = 88,
    top_guard: int = 72,
) -> tuple[np.ndarray, np.ndarray]:
    """
    結合色差、冷白毛色相偏移（抗白毛貼奶油底）與局部細毛紋理標準差建立精準三值圖（Trimap）：
    0.0 = 確定背景，0.5 = 細毛半透明未知帶，1.0 = 確定前景貓掌。
    """
    h, w, _ = img.shape
    resid = img - bg
    diff_norm = np.linalg.norm(resid, axis=-1)

    # 暖奶油背景 R-B ≈ +16；白毛反光側偏冷白（B 通道大幅高於背景），用冷白偏移抓出左／頂亮毛
    cool_shift = (resid[..., 2] - 0.45 * resid[..., 0])
    # 陰影側比背景明顯偏暗
    dark_shift = -resid.mean(axis=-1)
    # 粉紅肉球偏紅
    pink_shift = (img[..., 0] - img[..., 1]) - 0.35 * np.maximum(0.0, img[..., 1] - img[..., 2])

    # 局部 5×5 紋理標準差：攝影棚底 < 1.1，貓毛細絲顯著偏高
    gray = img.mean(axis=-1)
    mean5 = ndimage.uniform_filter(gray, size=5)
    std5 = np.sqrt(np.maximum(0.0, ndimage.uniform_filter(gray * gray, size=5) - mean5 * mean5))

    # 高信心前景核（肉球＋明顯色差毛皮＋高紋理貓掌）
    fg_cue = (
        (diff_norm > 9.5)
        | (cool_shift > 5.0)
        | (dark_shift > 9.0)
        | (pink_shift > 22.0)
        | (std5 > 2.6)
    )
    # 清除四周攝影棚邊角雜訊
    yy, xx = np.mgrid[0:h, 0:w]
    fg_cue &= (yy >= top_guard) & (xx >= side_guard) & (xx <= w - side_guard)

    # 形態學閉合填補內部平滑亮毛與毛縫，取連接手腕的最大連通塊
    closed = ndimage.binary_closing(fg_cue, iterations=6)
    filled = ndimage.binary_fill_holes(closed)
    # 手腕底邊連通填補（確保最底緣不漏缺口）
    pad_bottom = np.pad(filled, ((0, 1), (0, 0)), constant_values=True)
    filled = ndimage.binary_fill_holes(pad_bottom)[:-1, :]

    lbl, ncomp = ndimage.label(filled)
    sizes = ndimage.sum(filled, lbl, range(1, ncomp + 1))
    main_mask = lbl == (1 + int(np.argmax(sizes)))

    # 細毛邊緣精修：輕微開運算去孤立噪點，保持真實茸毛輪廓
    core_mask = ndimage.binary_opening(main_mask, iterations=3)
    core_mask = ndimage.binary_closing(core_mask, iterations=3)
    core_mask = ndimage.binary_fill_holes(core_mask)

    # Definite FG（往內縮 10px，保護底邊手腕直接到底）
    pad_fg = np.pad(core_mask, ((0, 16), (0, 0)), mode="edge")
    def_fg = ndimage.binary_erosion(pad_fg, iterations=10)[:-16, :]

    # Definite BG（往外擴 13px 涵蓋所有探出細毛絲）
    pad_bg = np.pad(core_mask, ((0, 16), (0, 0)), mode="edge")
    outer_halo = ndimage.binary_dilation(pad_bg, iterations=13)[:-16, :]
    bg_x_guard = max(16, side_guard - 8)
    bg_y_guard = max(36, top_guard - 8)
    def_bg = (~outer_halo) | (yy < bg_y_guard) | (xx < bg_x_guard) | (xx > w - bg_x_guard)
    def_bg &= ~def_fg

    trimap = np.full((h, w), 0.5, dtype=np.float32)
    trimap[def_fg] = 1.0
    trimap[def_bg] = 0.0
    return trimap, core_mask


def solve_closed_form_matte(img_01: np.ndarray, trimap: np.ndarray, eps: float = 1e-6) -> np.ndarray:
    """
    Levin et al. (2008) Closed-Form Matting（僅在未知細毛帶建立稀疏 3×3 Matting Laplacian 並精準線性求解）。
    兼顧極致細毛絲還原與毫秒～秒級運算速度。
    """
    h, w, _ = img_01.shape
    known = (trimap <= 0.01) | (trimap >= 0.99)
    unknown = ~known

    # 僅收集覆蓋至少一個未知像素的 3×3 視窗（中心座標 y, x）
    win_active = ndimage.binary_dilation(unknown, structure=np.ones((3, 3), dtype=bool))
    win_active[0, :] = False
    win_active[-1, :] = False
    win_active[:, 0] = False
    win_active[:, -1] = False

    wy, wx = np.where(win_active)
    n_win = len(wy)
    win_size = 9

    # 批次抽取所有 3×3 視窗的 9 個像素索引與 RGB（向量化加速，無 Python 像素迴圈！）
    dy = np.array([-1, -1, -1, 0, 0, 0, 1, 1, 1], dtype=np.int32)
    dx = np.array([-1, 0, 1, -1, 0, 1, -1, 0, 1], dtype=np.int32)

    py = wy[:, None] + dy[None, :]  # (N, 9)
    px = wx[:, None] + dx[None, :]  # (N, 9)
    pidx = py * w + px  # (N, 9)

    win_rgb = img_01[py, px]  # (N, 9, 3)
    win_mu = win_rgb.mean(axis=1, keepdims=True)  # (N, 1, 3)
    centered = win_rgb - win_mu  # (N, 9, 3)

    # 3×3 共變異矩陣 (N, 3, 3) + (eps/9)*I
    cov = np.einsum("nji,njk->nik", centered, centered) / float(win_size)
    cov += (eps / float(win_size)) * np.eye(3, dtype=np.float64)[None, :, :]

    # 批次求解 3×3 逆矩陣 @ centered^T → affinity W = (1/9)*(1 + centered @ inv(cov) @ centered^T)
    inv_cov_c = np.linalg.solve(cov, np.transpose(centered, (0, 2, 1)))  # (N, 3, 9)
    aff = (1.0 + np.einsum("nik,nkj->nij", centered, inv_cov_c)) / float(win_size)  # (N, 9, 9)

    # Matting Laplacian: L_ij = sum_k (delta_ij - aff_ij)
    eye9 = np.eye(win_size, dtype=np.float64)[None, :, :]
    vals = (eye9 - aff).reshape(-1)
    rows = np.repeat(pidx, win_size, axis=1).reshape(-1)
    cols = np.tile(pidx, (1, win_size)).reshape(-1)

    n_pix = h * w
    lap = sparse.coo_matrix((vals, (rows, cols)), shape=(n_pix, n_pix)).tocsr()

    # 僅針對未知像素解 L_uu * alpha_u = -L_uk * alpha_k（大幅縮減矩陣維度！）
    unk_flat = np.where(unknown.reshape(-1))[0]
    kno_flat = np.where(known.reshape(-1))[0]
    alpha_k = (trimap.reshape(-1)[kno_flat] >= 0.5).astype(np.float64)

    l_uu = lap[unk_flat][:, unk_flat].tocsc()
    rhs = -(lap[unk_flat][:, kno_flat] @ alpha_k)

    alpha_u = spsolve(l_uu, rhs)
    alpha = trimap.astype(np.float64).copy()
    alpha.reshape(-1)[unk_flat] = np.clip(alpha_u, 0.0, 1.0)
    return alpha.astype(np.float32)


def refine_alpha_and_decontaminate(
    img: np.ndarray, bg: np.ndarray, alpha_cf: np.ndarray, trimap: np.ndarray
) -> tuple[np.ndarray, np.ndarray]:
    """
    結合 Closed-Form Matting 結果與背景色差精煉毛邊、徹底解混奶油背景溢色（Color Decontamination）。
    """
    h, w, _ = img.shape
    alpha = alpha_cf.copy()

    # 1) 在背景殘差極微弱處收斂殘留微霧，並收乾淨左下白毛外側的極微弱背景噪點
    resid = img - bg
    diff_norm = np.linalg.norm(resid, axis=-1)
    cool_shift = resid[..., 2] - 0.45 * resid[..., 0]
    outer_weak = (trimap < 0.99) & (diff_norm < 4.8) & (cool_shift < 2.6) & (alpha < 0.35)
    alpha[outer_weak] *= smoothstep(1.8, 4.8, diff_norm[outer_weak])

    # 清除與主貓掌斷開的孤立微碎 alpha 斑點（> 0.08 的主連通體外擴 4px 之外歸零）
    lbl_a, n_a = ndimage.label(alpha > 0.12)
    if n_a > 1:
        sizes_a = ndimage.sum(alpha > 0.12, lbl_a, range(1, n_a + 1))
        main_a = lbl_a == (1 + int(np.argmax(sizes_a)))
        keep_zone = ndimage.binary_dilation(main_a, iterations=5)
        alpha = np.where(keep_zone, alpha, 0.0)

    # 溫和清理極低噪點 alpha（< 0.018 歸零、> 0.992 歸 1）
    alpha = np.where(alpha < 0.018, 0.0, alpha)
    alpha = np.where(alpha > 0.992, 1.0, alpha)

    # 2) 計算確定前景毛皮的就近擴散色 F_near（排除粉紅肉球以免肉球色外溢到白毛）
    r, g, b = img[..., 0], img[..., 1], img[..., 2]
    pink = (r - g) - 0.35 * np.maximum(0.0, g - b)
    pure_fur_seed = (alpha > 0.96) & (pink < 16.0)

    # 多尺度正規化卷積向外擴散純毛皮色（距離越近權重越高）
    f_near = np.zeros_like(img, dtype=np.float32)
    seed_w = pure_fur_seed.astype(np.float32)
    for sigma in (4.0, 10.0, 22.0):
        w_blur = ndimage.gaussian_filter(seed_w, sigma=sigma)
        for c in range(3):
            c_blur = ndimage.gaussian_filter(img[..., c] * seed_w, sigma=sigma)
            est = c_blur / np.maximum(w_blur, 1e-6)
            if sigma == 4.0:
                f_near[..., c] = est
            else:
                blend = np.clip((0.08 - prev_w) / 0.08, 0.0, 1.0)
                f_near[..., c] = f_near[..., c] * (1.0 - blend) + est * blend
        prev_w = w_blur if sigma == 4.0 else np.maximum(prev_w, w_blur)

    # 3) 背景逆解混（Unmix）：F_unmix = (I - (1 - a) * B) / a，搭配平滑正則化防止極低 alpha 爆噪點
    a_safe = np.maximum(alpha, 0.08)[..., None]
    f_unmix = np.clip((img - (1.0 - alpha[..., None]) * bg) / a_safe, 0.0, 255.0)

    # alpha >= 0.78 全信解混值；alpha <= 0.18 漸進融向就近純毛色 f_near
    trust = smoothstep(0.16, 0.78, alpha)[..., None]
    fg_rgb = f_unmix * trust + f_near * (1.0 - trust)

    # 4) 邊緣防奶油黃暈保護（核心抗深色底毛邊發黃！）：
    # 在半透明毛緣（alpha < 0.96）壓制任何高於就近純毛色的暖黃 R-B 溢色
    edge_band = (alpha > 0.0) & (alpha < 0.96)
    near_warmth = f_near[..., 0] - f_near[..., 2]
    fg_warmth = fg_rgb[..., 0] - fg_rgb[..., 2]
    excess_yellow = np.maximum(0.0, fg_warmth - np.minimum(near_warmth + 1.5, 9.0))
    edge_weight = (1.0 - smoothstep(0.75, 0.96, alpha)) * edge_band.astype(np.float32)
    # 補回等量冷藍並微降紅，讓毛尖在深色底上呈現純淨雪白細毛而非奶油黃框
    fg_rgb[..., 2] = np.clip(fg_rgb[..., 2] + excess_yellow * 0.72 * edge_weight, 0.0, 255.0)
    fg_rgb[..., 0] = np.clip(fg_rgb[..., 0] - excess_yellow * 0.28 * edge_weight, 0.0, 255.0)

    # 確定內部前景保留原汁原味像素（僅做背景外緣去背與解混）
    inner_keep = smoothstep(0.92, 0.995, alpha)[..., None]
    fg_rgb = img * inner_keep + fg_rgb * (1.0 - inner_keep)

    return fg_rgb.astype(np.float32), alpha.astype(np.float32)


def apply_wrist_bottom_feather(fg_rgb: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """手腕底部加上順應毛絨紋理的自然羽化透明漸變（無生硬水平一刀切）。"""
    h, w = alpha.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    yn = yy / float(h)
    xn = (xx / float(w) - 0.5) * 2.0  # -1..1

    # 略帶微弧形（中央手腕略長、兩側略早收柔），外加細毛高頻亮度微擾動形成自然毛尾消散
    gray = fg_rgb.mean(axis=-1) / 255.0
    hair_hf = gray - ndimage.gaussian_filter(gray, sigma=3.0)
    arc_offset = 0.032 * (xn * xn)
    # 羽化帶：y ∈ [0.802, 0.965]（最底 3.5% 100% 透明，確保彈性網格下拉晃動也絕無底邊截斷！）
    y_eff = yn + arc_offset - hair_hf * 0.082
    wrist_fade = 1.0 - smoothstep(0.802, 0.962, y_eff)
    wrist_fade *= (1.0 - smoothstep(0.950, 0.976, yn))
    return (alpha * wrist_fade).astype(np.float32)


def downsample_premultiplied(rgb: np.ndarray, alpha: np.ndarray, size: int) -> tuple[np.ndarray, np.ndarray]:
    """使用預乘 Alpha（Premultiplied Alpha）執行 Lanczos 降採樣，確保縮圖零黑邊／零奶油邊。"""
    premul = rgb * alpha[..., None]
    out_rgb = np.zeros((size, size, 3), dtype=np.float32)
    for c in range(3):
        ch_im = Image.fromarray(np.clip(premul[..., c], 0, 255).astype(np.float32), mode="F")
        out_rgb[..., c] = np.asarray(ch_im.resize((size, size), Image.Resampling.LANCZOS), dtype=np.float32)

    a_im = Image.fromarray(np.clip(alpha, 0.0, 1.0).astype(np.float32), mode="F")
    out_a = np.clip(np.asarray(a_im.resize((size, size), Image.Resampling.LANCZOS), dtype=np.float32), 0.0, 1.0)

    # 還原非預乘 RGB（極小 alpha 保持就近有效色避免除零）
    safe_a = np.maximum(out_a, 1e-4)[..., None]
    unpremul = np.clip(out_rgb / safe_a, 0.0, 255.0)
    # 清理極低 alpha 雜訊
    out_a = np.where(out_a < 0.01, 0.0, out_a)
    unpremul[out_a <= 0.0] = 0.0
    return unpremul, out_a


def segment_beans_and_overhang(
    rgb: np.ndarray,
    alpha: np.ndarray,
    is_spready: bool = False,
) -> tuple[np.ndarray, dict, dict, dict | None, np.ndarray, np.ndarray]:
    """
    在 512×512 精準分割 5 顆獨立肉球（main + toe0..toe3）、抽取微顆粒立體明暗／柔光／飽滿度通道、
    產生壓過肉球邊緣的半透明細毛遮罩 furOverhang；張開圖額外萃取趾間拉伸粉蹼遮罩 webbing；
    並輸出零粉紅殘留的中性立體白毛 furLayer。
    """
    h, w, _ = rgb.shape
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]

    # 精準粉紅肉球指標：暖粉紅 R >> G 且 G 與 B 接近（毛皮則 R≈G≈B）
    pinkness = (r - g) - 0.30 * np.maximum(0.0, g - b)
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    lum_smooth = ndimage.gaussian_filter(lum, sigma=2.2)

    # 局部 5×5 亮度標準差：肉球皮面細緻平滑，趾間毛皮覆蓋的粉紅皮蹼則高頻毛絲紋理顯著較高
    mean5 = ndimage.uniform_filter(lum, size=5)
    std5 = np.sqrt(np.maximum(0.0, ndimage.uniform_filter(lum * lum, size=5) - mean5 * mean5))

    # 1) 定位 5 個核心光滑肉球連通區（main + 4 toes）
    if is_spready:
        core_bean_bin = (pinkness > 38.0) & (r > 120.0) & (std5 < 16.0) & (alpha > 0.85)
        core_bean_bin = ndimage.binary_opening(core_bean_bin, iterations=2)
        core_bean_bin = ndimage.binary_fill_holes(core_bean_bin)
        min_area = 2300
    else:
        core_bean_bin = (pinkness > 26.0) & (r > 115.0) & (alpha > 0.85)
        core_bean_bin = ndimage.binary_opening(core_bean_bin, iterations=2)
        core_bean_bin = ndimage.binary_fill_holes(core_bean_bin)
        min_area = 350

    lbl, ncomp = ndimage.label(core_bean_bin)
    comps = []
    for cid in range(1, ncomp + 1):
        ys, xs = np.where(lbl == cid)
        if len(ys) < min_area:
            continue
        comps.append({
            "cid": cid,
            "area": len(ys),
            "cx": float(xs.mean()),
            "cy": float(ys.mean()),
            "mask": (lbl == cid),
        })

    if len(comps) != 5:
        raise RuntimeError(f"預期偵測到 5 顆獨立肉球 (spready={is_spready})，實得 {len(comps)} 顆：{[c['area'] for c in comps]}")

    # 面積最大者為大掌墊 main，其餘 4 顆依 X 由左至右排序為 toe0..toe3
    comps.sort(key=lambda c: c["area"], reverse=True)
    main_comp = comps[0]
    toe_comps = sorted(comps[1:], key=lambda c: c["cx"])
    ordered = [("main", main_comp)] + [(f"toe{i}", toe_comps[i]) for i in range(4)]

    # 張開圖：先將高門檻種子輕微回補至完整肉球亮部（包含左上反光淡粉／亮白穹頂），並做橢圓閉合補齊高光亮斑，同時排除高紋理趾間粉蹼
    if is_spready:
        close_struct = np.ones((9, 9), dtype=bool)
        for name, comp in ordered:
            grow_zone = ndimage.binary_dilation(comp["mask"], iterations=8)
            bean_skin = (
                ((pinkness > 24.0) & (std5 < 14.5))
                | ((pinkness > 12.0) & (lum > 180.0) & (std5 < 12.0))
                | ((pinkness > 6.0) & (lum > 202.0) & (std5 < 10.5))
            )
            grown = comp["mask"] | (grow_zone & bean_skin & (alpha > 0.85))
            grown = ndimage.binary_closing(grown, structure=close_struct)
            grown = ndimage.binary_fill_holes(grown)
            glbl, _ = ndimage.label(grown)
            seed_vals = glbl[comp["mask"]]
            main_gid = int(np.bincount(seed_vals[seed_vals > 0]).argmax())
            comp["mask"] = ndimage.binary_fill_holes(glbl == main_gid)

    # 2) 建立每顆肉球的平滑連續遮罩（0..1）與毛緣壓邊遮罩 furOverhang
    pink_soft = smoothstep(16.0 if is_spready else 13.0, 35.0 if is_spready else 32.0, pinkness)

    total_bean_mask = np.zeros((h, w), dtype=np.float32)
    fur_overhang = np.zeros((h, w), dtype=np.float32)
    beans_meta: dict[str, dict] = {}

    for name, comp in ordered:
        # 每顆肉球專屬擴張區域（避免互相干擾）
        dil_iters = 7 if is_spready else 9
        region = ndimage.binary_dilation(comp["mask"], iterations=dil_iters)
        dist_in = ndimage.distance_transform_edt(comp["mask"])
        dist_out = ndimage.distance_transform_edt(~comp["mask"])

        rim_falloff = 1.0 - smoothstep(0.0, 5.5 if is_spready else 7.0, dist_out)
        in_core = smoothstep(0.2, 2.2, dist_in) if is_spready else smoothstep(0.5, 4.0, dist_in)
        mask_i = np.where(comp["mask"], np.maximum(pink_soft, in_core), pink_soft * rim_falloff)
        mask_i *= region.astype(np.float32)
        mask_i = np.clip(ndimage.gaussian_filter(mask_i, sigma=0.75), 0.0, 1.0)
        mask_i[mask_i < 0.02] = 0.0

        # 偵測肉球周緣「毛壓肉球」細毛覆蓋層 furOverhang
        rim_band = ((dist_in > 0.0) & (dist_in <= 7.5)) | ((dist_out > 0.0) & (dist_out <= 4.0))
        hair_hf_local = np.clip((lum - lum_smooth + 10.0) / 24.0, 0.25, 1.25)
        hair_whisp = (1.0 - smoothstep(14.0, 44.0, pinkness)) * smoothstep(75.0, 175.0, lum) * hair_hf_local
        rim_weight = np.exp(-0.5 * (np.where(comp["mask"], dist_in / 3.8, dist_out / 2.1)) ** 2)
        overhang_i = np.clip(hair_whisp * rim_weight * 1.45, 0.0, 0.92) * rim_band.astype(np.float32)
        fur_overhang = np.maximum(fur_overhang, overhang_i)
        total_bean_mask = np.maximum(total_bean_mask, mask_i)

        # 擷取單顆肉球緊湊外框（四周留 4px 緩衝）
        ys, xs = np.where(mask_i > 0.02)
        x0 = max(0, int(xs.min()) - 4)
        y0 = max(0, int(ys.min()) - 4)
        x1 = min(w, int(xs.max()) + 5)
        y1 = min(h, int(ys.max()) + 5)
        bw, bh = x1 - x0, y1 - y0

        # 計算該肉球精確幾何（重心、半軸、傾角、趾尖與探爪方向）
        w_sum = float(mask_i[y0:y1, x0:x1].sum())
        gy, gx = np.mgrid[y0:y1, x0:x1]
        cx = float((gx * mask_i[y0:y1, x0:x1]).sum() / w_sum)
        cy = float((gy * mask_i[y0:y1, x0:x1]).sum() / w_sum)
        dx = gx - cx
        dy = gy - cy
        cxx = float((dx * dx * mask_i[y0:y1, x0:x1]).sum() / w_sum)
        cyy = float((dy * dy * mask_i[y0:y1, x0:x1]).sum() / w_sum)
        cxy = float((dx * dy * mask_i[y0:y1, x0:x1]).sum() / w_sum)

        if name == "main":
            angle = 0.0
            rx = float((xs.max() - xs.min()) * 0.5)
            ry = float((ys.max() - ys.min()) * 0.5)
        else:
            evals, evecs = np.linalg.eigh(np.array([[cxx, cxy], [cxy, cyy]]))
            major_vec = evecs[:, 1]
            if major_vec[1] > 0:
                major_vec = -major_vec
            angle = float(math.atan2(major_vec[0], -major_vec[1]))
            rx = float(2.05 * math.sqrt(max(1.0, evals[0])))
            ry = float(2.05 * math.sqrt(max(1.0, evals[1])))

        # 萃取該顆肉球 3 通道照片級立體結構（R=微顆粒明暗, G=柔光高光, B=中心飽滿度, A=精細遮罩）
        sub_rgb = rgb[y0:y1, x0:x1]
        sub_m = mask_i[y0:y1, x0:x1]
        sub_lum = 0.299 * sub_rgb[..., 0] + 0.587 * sub_rgb[..., 1] + 0.114 * sub_rgb[..., 2]
        valid_lums = sub_lum[sub_m > 0.55]
        p05 = float(np.percentile(valid_lums, 4))
        p95 = float(np.percentile(valid_lums, 97))
        shade_norm = np.clip(
            (sub_lum - (p05 * 0.55 + 78.0 * 0.45)) / max(45.0, (p95 * 0.55 + 236.0 * 0.45) - (p05 * 0.55 + 78.0 * 0.45)),
            0.0,
            1.0,
        )
        sub_hf = (sub_lum - ndimage.gaussian_filter(sub_lum, sigma=2.0)) / 255.0
        shade_ch = np.clip(shade_norm + sub_hf * 0.45, 0.0, 1.0)

        sat = (sub_rgb[..., 0] - np.minimum(sub_rgb[..., 1], sub_rgb[..., 2])) / np.maximum(sub_rgb[..., 0], 1.0)
        spec_ch = smoothstep(0.66, 0.98, shade_norm) * (1.0 - smoothstep(0.28, 0.55, sat) * 0.45)
        spec_ch = np.clip(ndimage.gaussian_filter(spec_ch, sigma=1.1), 0.0, 1.0)

        sub_dist = ndimage.distance_transform_edt(sub_m > 0.35)
        max_d = max(6.0, float(sub_dist.max()))
        dome_ch = np.clip(smoothstep(0.0, max_d * 0.78, sub_dist), 0.0, 1.0)

        bean_rgba = np.zeros((bh, bw, 4), dtype=np.uint8)
        bean_rgba[..., 0] = np.round(shade_ch * 255.0).astype(np.uint8)
        bean_rgba[..., 1] = np.round(spec_ch * 255.0).astype(np.uint8)
        bean_rgba[..., 2] = np.round(dome_ch * 255.0).astype(np.uint8)
        bean_rgba[..., 3] = np.round(sub_m * 255.0).astype(np.uint8)

        buf = io.BytesIO()
        Image.fromarray(bean_rgba, mode="RGBA").save(buf, format="WEBP", lossless=True, quality=90, method=6)
        b64 = base64.b64encode(buf.getvalue()).decode("ascii")

        entry = {
            "id": name,
            "kind": "palm" if name == "main" else "toe",
            "index": -1 if name == "main" else int(name[3:]),
            "x": x0,
            "y": y0,
            "w": bw,
            "h": bh,
            "cx": round(cx, 2),
            "cy": round(cy, 2),
            "rx": round(rx, 2),
            "ry": round(ry, 2),
            "angle": round(angle, 4),
            "bytes": len(buf.getvalue()),
            "dataUri": f"data:image/webp;base64,{b64}",
        }

        if name != "main":
            idx = int(name[3:])
            if is_spready:
                # 對應真實張開母圖 4 趾外扇角度與趾尖毛鞘座標（實測比對 1798614494599 亮爪圖校準！）
                anatomical_ang = [-0.95, -0.17, 0.17, 0.86][idx]
                claw_ang = anatomical_ang * 0.80 + angle * 0.20
                tip_dist = [ry * 1.18, ry * 1.14, ry * 1.14, ry * 1.16][idx]
                entry["tipX"] = round(cx + math.sin(claw_ang) * tip_dist, 2)
                entry["tipY"] = round(cy - math.cos(claw_ang) * tip_dist, 2)
                entry["clawAngle"] = round(claw_ang, 4)
            else:
                anatomical_ang = [-0.40, -0.10, 0.10, 0.40][idx]
                claw_ang = anatomical_ang * 0.72 + angle * 0.28
                entry["tipX"] = round(cx + math.sin(claw_ang) * (ry * 0.98), 2)
                entry["tipY"] = round(cy - math.cos(claw_ang) * (ry * 0.98), 2)
                entry["clawAngle"] = round(claw_ang, 4)
            entry["spreadSign"] = -1 if idx < 2 else 1
            entry["spreadWeight"] = 1.0 if idx in (0, 3) else 0.48
        else:
            entry["spreadSign"] = 0
            entry["spreadWeight"] = 0.0

        beans_meta[name] = entry

    # 3) 若為張開手指圖：萃取「趾間拉扯粉紅皮蹼（webbing）」連續遮罩供 8 花色同色系透膚渲染！
    webbing_meta = None
    if is_spready:
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        # 限制在趾縫與掌心上方張力區（不含手腕下部）
        valley_zone = (yy >= 120) & (yy <= 310) & (xx >= 80) & (xx <= 435) & (alpha > 0.75)
        not_bean = np.clip(1.0 - total_bean_mask * 1.25, 0.0, 1.0)
        # 粉蹼特質：毛縫下透出明顯暖紅粉膚（pinkness ∈ [11..42]）且位在肉球之外的趾間谷地
        web_raw = smoothstep(10.5, 36.0, pinkness) * not_bean * valley_zone.astype(np.float32)
        web_smooth = np.clip(ndimage.gaussian_filter(web_raw, sigma=1.6) * 0.92, 0.0, 0.88)
        web_smooth[web_smooth < 0.03] = 0.0
        wy, wx = np.where(web_smooth > 0.03)
        if len(wy) > 20:
            wx0, wy0 = max(0, int(wx.min()) - 2), max(0, int(wy.min()) - 2)
            wx1, wy1 = min(w, int(wx.max()) + 3), min(h, int(wy.max()) + 3)
            web_rgba = np.zeros((wy1 - wy0, wx1 - wx0, 4), dtype=np.uint8)
            web_lum = np.clip(lum[wy0:wy1, wx0:wx1], 0, 255).astype(np.uint8)
            web_rgba[..., 0] = web_lum
            web_rgba[..., 1] = web_lum
            web_rgba[..., 2] = web_lum
            web_rgba[..., 3] = np.round(web_smooth[wy0:wy1, wx0:wx1] * 255.0).astype(np.uint8)
            wbuf = io.BytesIO()
            Image.fromarray(web_rgba, mode="RGBA").save(wbuf, format="WEBP", quality=86, alpha_quality=92, method=6)
            webbing_meta = {
                "x": wx0,
                "y": wy0,
                "w": wx1 - wx0,
                "h": wy1 - wy0,
                "bytes": len(wbuf.getvalue()),
                "dataUri": "data:image/webp;base64," + base64.b64encode(wbuf.getvalue()).decode("ascii"),
            }

    # 4) 產出中性立體白毛 furLayer（100% 去除粉紅溢色，確保藍灰／銀虎斑／黑貓換色不偏泥濁！）
    fur_rgb = rgb.copy()
    fur_gray = 0.28 * fur_rgb[..., 0] + 0.56 * fur_rgb[..., 1] + 0.16 * fur_rgb[..., 2]

    neutral_fur = np.stack([fur_gray, fur_gray, fur_gray], axis=-1)
    warm_shadow_tint = (1.0 - smoothstep(135.0, 225.0, fur_gray))[..., None]
    neutral_fur[..., 0] = np.clip(neutral_fur[..., 0] + warm_shadow_tint[..., 0] * 3.2, 0.0, 255.0)
    neutral_fur[..., 1] = np.clip(neutral_fur[..., 1] + warm_shadow_tint[..., 0] * 1.2, 0.0, 255.0)
    neutral_fur[..., 2] = np.clip(neutral_fur[..., 2] - warm_shadow_tint[..., 0] * 2.2, 0.0, 255.0)

    bean_pad_zone = ndimage.gaussian_filter(np.clip(total_bean_mask * 1.4, 0.0, 1.0), sigma=2.2)
    bean_pad_zone = np.clip(bean_pad_zone, 0.0, 1.0)
    crease_lum = np.clip(fur_gray * (1.0 - 0.12 * bean_pad_zone), 0.0, 255.0)
    crease_neutral = np.stack([crease_lum, crease_lum, crease_lum], axis=-1)

    fur_clean = neutral_fur * (1.0 - bean_pad_zone[..., None]) + crease_neutral * bean_pad_zone[..., None]
    fur_blur = ndimage.gaussian_filter(fur_clean, sigma=(1.2, 1.2, 0))
    fur_clean = np.clip(fur_clean + (fur_clean - fur_blur) * 0.28, 0.0, 255.0)

    fur_rgba = np.zeros((h, w, 4), dtype=np.uint8)
    fur_rgba[..., :3] = np.round(fur_clean).astype(np.uint8)
    fur_rgba[..., 3] = np.round(np.clip(alpha, 0.0, 1.0) * 255.0).astype(np.uint8)

    # 5) 產出緊湊裁切的 furOverhang 細毛壓邊遮罩
    oy, ox = np.where(fur_overhang > 0.02)
    ox0, oy0 = max(0, int(ox.min()) - 2), max(0, int(oy.min()) - 2)
    ox1, oy1 = min(w, int(ox.max()) + 3), min(h, int(oy.max()) + 3)
    oh_crop = fur_overhang[oy0:oy1, ox0:ox1]
    oh_rgba = np.zeros((oy1 - oy0, ox1 - ox0, 4), dtype=np.uint8)
    oh_lum = np.clip(fur_clean[oy0:oy1, ox0:ox1].mean(axis=-1), 0, 255).astype(np.uint8)
    oh_rgba[..., 0] = oh_lum
    oh_rgba[..., 1] = oh_lum
    oh_rgba[..., 2] = oh_lum
    oh_rgba[..., 3] = np.round(np.clip(oh_crop, 0.0, 1.0) * 255.0).astype(np.uint8)

    oh_buf = io.BytesIO()
    Image.fromarray(oh_rgba, mode="RGBA").save(oh_buf, format="WEBP", quality=88, alpha_quality=94, method=6)
    oh_meta = {
        "x": ox0,
        "y": oy0,
        "w": ox1 - ox0,
        "h": oy1 - oy0,
        "bytes": len(oh_buf.getvalue()),
        "dataUri": "data:image/webp;base64," + base64.b64encode(oh_buf.getvalue()).decode("ascii"),
    }

    return fur_rgba, beans_meta, oh_meta, webbing_meta, fur_overhang, total_bean_mask


def save_debug_sheet(
    tag: str,
    crop_512: np.ndarray,
    orig_cutout_rgba: np.ndarray,
    fur_rgba: np.ndarray,
    total_bean_mask: np.ndarray,
    fur_overhang: np.ndarray,
    beans_meta: dict,
    webbing_meta: dict | None = None,
) -> Path:
    """輸出高解析去背與分層除錯接觸表，供肉眼確認深色/純白底 0 奶油暈邊與 5 豆精準分割。"""
    DEBUG_DIR.mkdir(parents=True, exist_ok=True)
    S = TARGET_SIZE
    sheet = Image.new("RGB", (S * 3 + 48, S * 2 + 104), (244, 240, 232))
    draw = ImageDraw.Draw(sheet)

    def paste_over(bg_rgb: tuple[int, int, int], rgba: np.ndarray) -> Image.Image:
        bg_im = Image.new("RGBA", (S, S), bg_rgb + (255,))
        fg_im = Image.fromarray(rgba, mode="RGBA")
        bg_im.alpha_composite(fg_im)
        return bg_im.convert("RGB")

    p1 = Image.fromarray(crop_512.astype(np.uint8), mode="RGB")
    p2 = paste_over((24, 27, 34), orig_cutout_rgba)
    p3 = paste_over((255, 255, 255), orig_cutout_rgba)

    p4 = Image.new("RGB", (S, S), (24, 27, 34))
    if tag == "spready":
        crops_200 = [
            (28, 168, 156, 296, 0, 0),       # 左外張趾毛邊
            (360, 160, 488, 288, 256, 0),    # 右外張趾毛邊
            (180, 64, 308, 192, 0, 256),     # 中間二趾與趾縫
            (160, 384, 288, 512, 256, 256),  # 手腕底部羽化
        ]
    else:
        crops_200 = [
            (56, 56, 184, 184, 0, 0),
            (320, 56, 448, 184, 256, 0),
            (56, 220, 184, 348, 0, 256),
            (160, 384, 288, 512, 256, 256),
        ]
    for x0, y0, x1, y1, dx, dy in crops_200:
        sub = p2.crop((x0, y0, x1, y1)).resize((256, 256), Image.Resampling.NEAREST)
        p4.paste(sub, (dx, dy))
    d4 = ImageDraw.Draw(p4)
    d4.line((256, 0, 256, S), fill=(90, 96, 112), width=2)
    d4.line((0, 256, S, 256), fill=(90, 96, 112), width=2)

    p5 = paste_over((24, 27, 34), fur_rgba)

    vis = (fur_rgba[..., :3].astype(np.float32) * 0.45).copy()
    colors = {
        "main": np.array([255, 110, 150]),
        "toe0": np.array([255, 185, 90]),
        "toe1": np.array([120, 225, 150]),
        "toe2": np.array([110, 195, 255]),
        "toe3": np.array([200, 145, 255]),
    }
    for name, info in beans_meta.items():
        b_im = Image.open(io.BytesIO(base64.b64decode(info["dataUri"].split(",", 1)[1]))).convert("RGBA")
        ba = np.asarray(b_im, dtype=np.float32)[..., 3] / 255.0
        x0, y0, bw, bh = info["x"], info["y"], info["w"], info["h"]
        vis[y0:y0 + bh, x0:x0 + bw] = (
            vis[y0:y0 + bh, x0:x0 + bw] * (1.0 - ba[..., None] * 0.72)
            + colors[name][None, None, :] * (ba[..., None] * 0.72)
        )
    if webbing_meta:
        w_im = Image.open(io.BytesIO(base64.b64decode(webbing_meta["dataUri"].split(",", 1)[1]))).convert("RGBA")
        wa = np.asarray(w_im, dtype=np.float32)[..., 3] / 255.0
        wx0, wy0, ww, wh = webbing_meta["x"], webbing_meta["y"], webbing_meta["w"], webbing_meta["h"]
        vis[wy0:wy0 + wh, wx0:wx0 + ww] = (
            vis[wy0:wy0 + wh, wx0:wx0 + ww] * (1.0 - wa[..., None] * 0.75)
            + np.array([255, 95, 195])[None, None, :] * (wa[..., None] * 0.75)
        )
    vis = vis * (1.0 - fur_overhang[..., None] * 0.75) + np.array([50, 245, 235])[None, None, :] * (fur_overhang[..., None] * 0.75)
    p6 = Image.fromarray(np.clip(vis, 0, 255).astype(np.uint8), mode="RGB")
    d6 = ImageDraw.Draw(p6)
    for name, info in beans_meta.items():
        cx, cy = info["cx"], info["cy"]
        d6.ellipse((cx - 4, cy - 4, cx + 4, cy + 4), fill=(255, 255, 255), outline=(20, 20, 20))
        if "tipX" in info:
            tx, ty = info["tipX"], info["tipY"]
            ang = info["clawAngle"]
            d6.line((cx, cy, tx, ty), fill=(255, 255, 100), width=2)
            d6.line((tx, ty, tx + math.sin(ang) * 20, ty - math.cos(ang) * 20), fill=(255, 80, 80), width=3)

    panels = [
        (p1, f"1. [{tag}] Cropped Master (512x512)", 12, 34),
        (p2, "2. Cutout on Dark #181B22 (Check 0 Cream Halo)", 24 + S, 34),
        (p3, "3. Cutout on Pure White #FFFFFF", 36 + S * 2, 34),
        (p4, "4. 200% Hair-Edge Zoom on Dark #181B22", 12, 80 + S),
        (p5, "5. Neutral furLayer on Dark (Pink Neutralized)", 24 + S, 80 + S),
        (p6, "6. 5 Bean Masks + Magenta Webbing + Cyan Overhang + Claws", 36 + S * 2, 80 + S),
    ]
    for pim, title, px, py in panels:
        draw.text((px + 4, py - 20), title, fill=(31, 29, 36))
        sheet.paste(pim, (px, py))

    out_path = DEBUG_DIR / f"_cutout_debug_{tag}.png"
    sheet.save(out_path, optimize=True)
    return out_path


def process_paw_master(
    tag: str,
    src_jpg: Path,
    crop_box: tuple[int, int, int, int],
    is_spready: bool,
) -> dict:
    if not src_jpg.exists():
        raise FileNotFoundError(f"找不到母圖：{src_jpg}")

    print(f"\n--- Processing [{tag}] ({src_jpg.name}) ---")
    im = Image.open(src_jpg).convert("RGB")
    cropped = im.crop(crop_box)
    img_900 = np.asarray(cropped, dtype=np.float32)

    side_margin = 44 if is_spready else 96
    side_guard = 36 if is_spready else 88
    top_margin = 68 if is_spready else 78
    top_guard = 60 if is_spready else 72

    print("  1/4 Fitting 2D cubic backdrop model...")
    bg_900 = fit_cubic_background(img_900, side_margin=side_margin, top_margin=top_margin)

    print("  2/4 Building multi-cue hair trimap...")
    trimap_900, _ = build_trimap(img_900, bg_900, side_guard=side_guard, top_guard=top_guard)
    print(f"      Unknown hair fringe pixels: {int((trimap_900 == 0.5).sum()):,}")

    print("  3/4 Solving Closed-Form Matting Laplacian & color decontamination...")
    alpha_cf = solve_closed_form_matte(img_900 / 255.0, trimap_900)
    fg_900, alpha_900 = refine_alpha_and_decontaminate(img_900, bg_900, alpha_cf, trimap_900)
    alpha_900 = apply_wrist_bottom_feather(fg_900, alpha_900)

    print("  4/4 Premultiplied Lanczos downsampling -> 512x512 & 3-layer segmentation...")
    fg_512, alpha_512 = downsample_premultiplied(fg_900, alpha_900, TARGET_SIZE)
    crop_512 = np.asarray(cropped.resize((TARGET_SIZE, TARGET_SIZE), Image.Resampling.LANCZOS), dtype=np.float32)

    orig_cutout_rgba = np.zeros((TARGET_SIZE, TARGET_SIZE, 4), dtype=np.uint8)
    orig_cutout_rgba[..., :3] = np.round(fg_512).astype(np.uint8)
    orig_cutout_rgba[..., 3] = np.round(alpha_512 * 255.0).astype(np.uint8)

    fur_rgba, beans_meta, overhang_meta, webbing_meta, fur_overhang_map, total_bean_mask = segment_beans_and_overhang(
        fg_512, alpha_512, is_spready=is_spready
    )

    # 雙套素材採高精細 WebP（quality=90, alpha_quality=96, method=6）維持極致細毛品質並控管總 ZIP < 950 KB
    fur_buf = io.BytesIO()
    Image.fromarray(fur_rgba, mode="RGBA").save(fur_buf, format="WEBP", quality=90, alpha_quality=96, method=6)
    fur_bytes = fur_buf.getvalue()
    fur_uri = "data:image/webp;base64," + base64.b64encode(fur_bytes).decode("ascii")

    ay, ax = np.where(alpha_512 > 0.08)
    bounds = {
        "minX": int(ax.min()),
        "minY": int(ay.min()),
        "maxX": int(ax.max()),
        "maxY": int(ay.max()),
        "cx": round(float(ax.mean()), 2),
        "cy": round(float(ay.mean()), 2),
    }

    web_bytes = webbing_meta["bytes"] if webbing_meta else 0
    total_binary = len(fur_bytes) + overhang_meta["bytes"] + web_bytes + sum(b["bytes"] for b in beans_meta.values())
    print(f"      furLayer WebP:      {len(fur_bytes) / 1024:6.1f} KB")
    print(f"      furOverhang WebP:   {overhang_meta['bytes'] / 1024:6.1f} KB")
    if webbing_meta:
        print(f"      webbing WebP:       {web_bytes / 1024:6.1f} KB")
    for k, v in beans_meta.items():
        print(f"      bean[{k:4s}] WebP:    {v['bytes'] / 1024:6.1f} KB  (cx={v['cx']}, cy={v['cy']}, rx={v['rx']}, ry={v['ry']})")
    print(f"      SUBTOTAL binary:    {total_binary / 1024:6.1f} KB")

    dbg_path = save_debug_sheet(
        tag, crop_512, orig_cutout_rgba, fur_rgba, total_bean_mask, fur_overhang_map, beans_meta, webbing_meta
    )
    print(f"      Saved debug sheet:  {dbg_path}")

    clean_beans = {k: {fk: fv for fk, fv in v.items() if fk != "bytes"} for k, v in beans_meta.items()}
    clean_overhang = {fk: fv for fk, fv in overhang_meta.items() if fk != "bytes"}
    clean_webbing = {fk: fv for fk, fv in webbing_meta.items() if fk != "bytes"} if webbing_meta else None

    return {
        "bounds": bounds,
        "furLayerUri": fur_uri,
        "furOverhang": clean_overhang,
        "webbing": clean_webbing,
        "beans": clean_beans,
        "binaryBytes": total_binary,
    }


def main() -> None:
    print("=== Building v1.5.0 Dual Photorealistic Paw Assets (Rest + Spready Toes) ===")
    rest = process_paw_master("rest", SRC_REST_JPG, CROP_BOX_REST, is_spready=False)
    spready = process_paw_master("spready", SRC_SPREADY_JPG, CROP_BOX_SPREADY, is_spready=True)

    grand_bin = rest["binaryBytes"] + spready["binaryBytes"]
    print(f"\nTOTAL dual binary assets: {grand_bin / 1024:.1f} KB (base64 JS ~{grand_bin * 4 / 3 / 1024:.1f} KB)")

    # 輸出雙套零外部依賴 src/core/pawAssets.js（完全保留 v1.4.0 頂層匯出並新增 PAW_SPREADY_ASSETS）
    spready_export = {
        "bounds": spready["bounds"],
        "furLayerUri": spready["furLayerUri"],
        "furOverhang": spready["furOverhang"],
        "webbing": spready["webbing"],
        "beans": spready["beans"],
    }

    js_lines = [
        "// 管什麼：候選 B 同源雙套高清貓肉掌去背三層離線素材包（閉掌 Rest ＋ 手指張開張力 Spready Toes；含中性白毛 furLayer、5 顆獨立肉球微顆粒明暗 beanLayers、細毛壓邊 furOverhang 與張開趾間粉蹼張力遮罩 webbing），100% 離線內嵌零外部請求。",
        "// 誰呼叫：pawRecolor.js（8 花色＋自訂塗裝雙圖立體換色）、pawMeshWarp.js（雙圖對位光學變形與逐像素 3D 凹陷重打光）與 pawPad.js。",
        "// 關鍵數值：PAW_ASSET_SIZE = 512；由 tools/build_paw_assets.py 自動產生，請勿手改 Base64。",
        "",
        f"export const PAW_ASSET_SIZE = {TARGET_SIZE};",
        f"export const PAW_BOUNDS = {json.dumps(rest['bounds'], ensure_ascii=False)};",
        f"export const PAW_FUR_LAYER_URI = {json.dumps(rest['furLayerUri'])};",
        f"export const PAW_FUR_OVERHANG = {json.dumps(rest['furOverhang'], ensure_ascii=False)};",
        f"export const PAW_BEAN_LAYERS = {json.dumps(rest['beans'], ensure_ascii=False)};",
        f"export const PAW_SPREADY_ASSETS = {json.dumps(spready_export, ensure_ascii=False)};",
        "export const PAW_BEAN_ORDER = ['main', 'toe0', 'toe1', 'toe2', 'toe3'];",
        "",
    ]
    OUT_JS.write_text("\n".join(js_lines), encoding="utf-8", newline="\n")
    print(f"Saved JS module: {OUT_JS} ({OUT_JS.stat().st_size / 1024:.1f} KB)")
    print("=== Done ===")


if __name__ == "__main__":
    main()
