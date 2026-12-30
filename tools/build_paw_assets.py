"""
管什麼：從候選 B 高清貓肉球原圖（tools/assets/chubby_kitten_paw_beans.jpg）執行專業細毛級去背、背景暖奶油溢色解混（Color Decontamination）、手腕底部絨毛自然羽化，並分層切出 furLayer、5 顆獨立 beanLayers（main + toe0..toe3）與 furOverhang 細毛壓邊遮罩，輸出離線零依賴資料模組 src/core/pawAssets.js 與除錯檢核圖。
誰呼叫：開發者或建置流程以 `uv run --with pillow --with numpy --with scipy python tools/build_paw_assets.py` 執行。
關鍵數值：原生 900×900 高解析 Closed-Form Matting 解算細毛 alpha 後無暈降採樣至 512×512；輸出 WebP Data URI 內嵌於 src/core/pawAssets.js，總體積壓於 160 KB 內以維持擴充 ZIP < 900 KB。
"""

from __future__ import annotations

import base64
import io
import json
import math
import os
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage, sparse
from scipy.sparse.linalg import spsolve

ROOT = Path(__file__).resolve().parent.parent
SRC_JPG = ROOT / "tools" / "assets" / "chubby_kitten_paw_beans.jpg"
OUT_JS = ROOT / "src" / "core" / "pawAssets.js"
DEBUG_DIR = ROOT / "qa_proof_v14"

TARGET_SIZE = 512
# 在 1024×1024 原圖上精準置中裁切 900×900（頂部留足 105px 供肉球開花與探爪伸展，左右各留 132px 供彈性揉捏變形）
CROP_BOX = (60, 46, 960, 946)  # (left, top, right, bottom)


def smoothstep(edge0: float, edge1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - edge0) / (edge1 - edge0 + 1e-8), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def fit_cubic_background(img: np.ndarray) -> np.ndarray:
    """以周邊純攝影棚背景區域擬合 2D 三次多項式背景場 B(x,y)，還原暖奶油微漸層。"""
    h, w, _ = img.shape
    yy, xx = np.mgrid[0:h, 0:w]
    xn = xx / float(w) - 0.5
    yn = yy / float(h) - 0.5

    # 上、左、右安全無毛邊帶
    bg_mask = (yy < 78) | ((xx < 96) & (yy < 840)) | ((xx > w - 96) & (yy < 840))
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


def build_trimap(img: np.ndarray, bg: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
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
    fg_cue &= (yy >= 72) & (xx >= 88) & (xx <= w - 88)

    # 形態學閉合填補內部平滑亮毛與毛縫，取連接手腕的最大連通塊
    closed = ndimage.binary_closing(fg_cue, iterations=6)
    filled = ndimage.binary_fill_holes(closed)
    # 手腕底邊連通填補（確保最底緣不漏缺口）
    pad_bottom = np.pad(filled, ((0, 1), (0, 0)), constant_values=True)
    filled = ndimage.binary_fill_holes(pad_bottom)[:-1, :]

    lbl, ncomp = ndimage.label(filled)
    sizes = ndimage.sum(filled, lbl, range(1, ncomp + 1))
    main_mask = lbl == (1 + int(np.argmax(sizes)))

    # 細毛邊緣精修：輕微開運算去孤立噪點，並做溫和半徑圓形閉合修順左下白毛腕邊，保持真實茸毛輪廓
    core_mask = ndimage.binary_opening(main_mask, iterations=3)
    core_mask = ndimage.binary_closing(core_mask, iterations=3)
    core_mask = ndimage.binary_fill_holes(core_mask)

    # Definite FG（往內縮 10px，但保護底邊手腕直接到底）
    pad_fg = np.pad(core_mask, ((0, 16), (0, 0)), mode="edge")
    def_fg = ndimage.binary_erosion(pad_fg, iterations=10)[:-16, :]

    # Definite BG（往外擴 13px 涵蓋所有探出細毛絲，同時避免左下背景噪點外凸）
    pad_bg = np.pad(core_mask, ((0, 16), (0, 0)), mode="edge")
    outer_halo = ndimage.binary_dilation(pad_bg, iterations=13)[:-16, :]
    def_bg = (~outer_halo) | (yy < 64) | (xx < 80) | (xx > w - 80)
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


def segment_beans_and_overhang(rgb: np.ndarray, alpha: np.ndarray) -> tuple[np.ndarray, dict, np.ndarray]:
    """
    在 512×512 精準分割 5 顆獨立肉球（main + toe0..toe3）、抽取微顆粒立體明暗／柔光／飽滿度通道、
    產生壓過肉球邊緣的半透明細毛遮罩 furOverhang，並輸出零粉紅殘留的中性立體白毛 furLayer。
    """
    h, w, _ = rgb.shape
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]

    # 精準粉紅肉球指標：暖粉紅 R >> G 且 G 與 B 接近（毛皮則 R≈G≈B）
    pinkness = (r - g) - 0.30 * np.maximum(0.0, g - b)

    # 1) 先以乾淨門檻定位 5 個核心連通區（main + 4 toes）
    core_bean_bin = (pinkness > 26.0) & (r > 115.0) & (alpha > 0.85)
    core_bean_bin = ndimage.binary_opening(core_bean_bin, iterations=2)
    core_bean_bin = ndimage.binary_fill_holes(core_bean_bin)

    lbl, ncomp = ndimage.label(core_bean_bin)
    comps = []
    for cid in range(1, ncomp + 1):
        ys, xs = np.where(lbl == cid)
        if len(ys) < 350:
            continue
        comps.append({
            "cid": cid,
            "area": len(ys),
            "cx": float(xs.mean()),
            "cy": float(ys.mean()),
            "mask": (lbl == cid),
        })

    if len(comps) != 5:
        raise RuntimeError(f"預期偵測到 5 顆獨立肉球，實得 {len(comps)} 顆：{[c['area'] for c in comps]}")

    # 面積最大者為大掌墊 main，其餘 4 顆依 X 由左至右排序為 toe0..toe3
    comps.sort(key=lambda c: c["area"], reverse=True)
    main_comp = comps[0]
    toe_comps = sorted(comps[1:], key=lambda c: c["cx"])
    ordered = [("main", main_comp)] + [(f"toe{i}", toe_comps[i]) for i in range(4)]

    # 2) 建立每顆肉球的平滑連續遮罩（0..1）與毛緣壓邊遮罩 furOverhang
    # 計算局部毛絲高頻紋理，用來偵測肉球邊緣探入肉球上方的細毛絲！
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    lum_smooth = ndimage.gaussian_filter(lum, sigma=2.2)
    # 肉球內部的柔紅連續機率圖：pinkness ∈ [14, 34] 平滑過渡
    pink_soft = smoothstep(13.0, 32.0, pinkness)

    total_bean_mask = np.zeros((h, w), dtype=np.float32)
    fur_overhang = np.zeros((h, w), dtype=np.float32)
    beans_meta: dict[str, dict] = {}

    # 預先計算全圖肉球幾何中心供開花與指甲方向校準
    main_cx = main_comp["cx"]
    main_cy = main_comp["cy"]

    for name, comp in ordered:
        # 每顆肉球專屬擴張區域（避免互相干擾）
        region = ndimage.binary_dilation(comp["mask"], iterations=9)
        dist_in = ndimage.distance_transform_edt(comp["mask"])
        dist_out = ndimage.distance_transform_edt(~comp["mask"])

        # 基礎平滑遮罩：在肉球外緣依實際粉紅度平滑過渡，既保留完整肉感又讓細毛自然切入邊緣
        rim_falloff = 1.0 - smoothstep(0.0, 7.0, dist_out)
        mask_i = np.where(comp["mask"], np.maximum(pink_soft, smoothstep(0.5, 4.0, dist_in)), pink_soft * rim_falloff)
        mask_i *= region.astype(np.float32)
        # 極輕微 0.8px 反鋸齒柔化
        mask_i = np.clip(ndimage.gaussian_filter(mask_i, sigma=0.75), 0.0, 1.0)
        mask_i[mask_i < 0.02] = 0.0

        # 偵測肉球周緣「毛壓肉球」細毛覆蓋層 furOverhang：
        # 在距離肉球邊緣 -7px（微蓋進肉球內部）到 +4px（緊貼邊緣）的狹窄毛邊帶，
        # 結合非粉紅毛絲比例＋細毛高頻絲紋，讓所有 5 顆肉球在換色後依然深埋於真實毛絨中！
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
        # 主軸角度（對大掌墊鎖定 0，對 4 趾豆算長軸偏角）
        if name == "main":
            angle = 0.0
            rx = float((xs.max() - xs.min()) * 0.5)
            ry = float((ys.max() - ys.min()) * 0.5)
        else:
            evals, evecs = np.linalg.eigh(np.array([[cxx, cxy], [cxy, cyy]]))
            major_vec = evecs[:, 1]  # 長軸（約略指向趾尖上方）
            if major_vec[1] > 0:
                major_vec = -major_vec
            angle = float(math.atan2(major_vec[0], -major_vec[1]))
            # 沿局部長短軸量測實半徑
            rx = float(2.05 * math.sqrt(max(1.0, evals[0])))
            ry = float(2.05 * math.sqrt(max(1.0, evals[1])))

        # 萃取該顆肉球 3 通道照片級立體結構（R=微顆粒明暗, G=柔光高光, B=中心飽滿度, A=精細遮罩）：
        sub_rgb = rgb[y0:y1, x0:x1]
        sub_m = mask_i[y0:y1, x0:x1]
        sub_lum = 0.299 * sub_rgb[..., 0] + 0.587 * sub_rgb[..., 1] + 0.114 * sub_rgb[..., 2]
        # 保留 100% 原始微顆粒與立體穹頂陰影：
        # 在該肉球內部對照標準亮度範圍 [88..236] 正規化到 [0.16..0.98]，讓淺粉豆與深黑巧豆都立體不平色！
        valid_lums = sub_lum[sub_m > 0.55]
        p05 = float(np.percentile(valid_lums, 4))
        p95 = float(np.percentile(valid_lums, 97))
        # 加上微小共用基準讓 5 顆肉球之間保留真實光影層次（左側受光略亮、右側略陰）
        shade_norm = np.clip((sub_lum - (p05 * 0.55 + 78.0 * 0.45)) / max(45.0, (p95 * 0.55 + 236.0 * 0.45) - (p05 * 0.55 + 78.0 * 0.45)), 0.0, 1.0)
        # 額外疊回 1.15× 微顆粒高頻細節（水蜜桃霧面質感！）
        sub_hf = (sub_lum - ndimage.gaussian_filter(sub_lum, sigma=2.0)) / 255.0
        shade_ch = np.clip(shade_norm + sub_hf * 0.45, 0.0, 1.0)

        # G 通道：柔和天鵝絨高光（頂部受光最亮且飽和度偏白嫩處）
        sat = (sub_rgb[..., 0] - np.minimum(sub_rgb[..., 1], sub_rgb[..., 2])) / np.maximum(sub_rgb[..., 0], 1.0)
        spec_ch = smoothstep(0.66, 0.98, shade_norm) * (1.0 - smoothstep(0.28, 0.55, sat) * 0.45)
        spec_ch = np.clip(ndimage.gaussian_filter(spec_ch, sigma=1.1), 0.0, 1.0)

        # B 通道：中心穹頂飽滿度（距離邊緣越深越飽滿，用於暗色肉球立體提亮與按壓次表面發紅）
        sub_dist = ndimage.distance_transform_edt(sub_m > 0.35)
        max_d = max(6.0, float(sub_dist.max()))
        dome_ch = np.clip(smoothstep(0.0, max_d * 0.78, sub_dist), 0.0, 1.0)

        bean_rgba = np.zeros((bh, bw, 4), dtype=np.uint8)
        bean_rgba[..., 0] = np.round(shade_ch * 255.0).astype(np.uint8)
        bean_rgba[..., 1] = np.round(spec_ch * 255.0).astype(np.uint8)
        bean_rgba[..., 2] = np.round(dome_ch * 255.0).astype(np.uint8)
        bean_rgba[..., 3] = np.round(sub_m * 255.0).astype(np.uint8)

        # 無損 WebP（體積小且 RGB 獨立通道零色度抽樣串色！）
        buf = io.BytesIO()
        Image.fromarray(bean_rgba, mode="RGBA").save(buf, format="WEBP", lossless=True, quality=92, method=6)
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
            # 解剖對稱微扇形探爪角度（四趾自然略微外展，避免內二趾朝內歪斜）
            anatomical_ang = [-0.40, -0.10, 0.10, 0.40][idx]
            claw_ang = anatomical_ang * 0.72 + angle * 0.28
            # 趾尖毛縫探爪基準點：精準落在各趾豆正上方 2–4px 毛縫內
            entry["tipX"] = round(cx + math.sin(claw_ang) * (ry * 0.98), 2)
            entry["tipY"] = round(cy - math.cos(claw_ang) * (ry * 0.98), 2)
            entry["clawAngle"] = round(claw_ang, 4)
            entry["spreadSign"] = -1 if idx < 2 else 1
            entry["spreadWeight"] = 1.0 if idx in (0, 3) else 0.48
        else:
            entry["spreadSign"] = 0
            entry["spreadWeight"] = 0.0

        beans_meta[name] = entry

    # 3) 產出中性立體白毛 furLayer：
    # - 去除攝影棚暖黃微偏色，使中性毛呈現純淨立體白毛灰階＋極淡自然暖陰影，換藍灰／銀虎斑／黑貓絕不偏綠泥濁！
    # - 去除肉球區域內部的粉紅溢色（僅留柔和毛縫凹陷暗影），避免換黑巧肉球時透出粉紅細圈！
    fur_rgb = rgb.copy()
    fur_gray = 0.28 * fur_rgb[..., 0] + 0.56 * fur_rgb[..., 1] + 0.16 * fur_rgb[..., 2]

    # 在純毛區域量測平均暖色偏移並將其 82% 中性化（保留極細微真實毛陰影色溫層次，同時讓任意換色 100% 準確）
    neutral_fur = np.stack([fur_gray, fur_gray, fur_gray], axis=-1)
    # 陰影微暖（真實立體毛縫感），亮部純淨雪白
    warm_shadow_tint = (1.0 - smoothstep(135.0, 225.0, fur_gray))[..., None]
    neutral_fur[..., 0] = np.clip(neutral_fur[..., 0] + warm_shadow_tint[..., 0] * 3.2, 0.0, 255.0)
    neutral_fur[..., 1] = np.clip(neutral_fur[..., 1] + warm_shadow_tint[..., 0] * 1.2, 0.0, 255.0)
    neutral_fur[..., 2] = np.clip(neutral_fur[..., 2] - warm_shadow_tint[..., 0] * 2.2, 0.0, 255.0)

    # 在肉球區與肉球外 5px 保護圈內，將所有殘留粉紅色相 100% 去飽和化並微微加深成真實毛囊窩陰影
    bean_pad_zone = ndimage.gaussian_filter(np.clip(total_bean_mask * 1.4, 0.0, 1.0), sigma=2.2)
    bean_pad_zone = np.clip(bean_pad_zone, 0.0, 1.0)
    # 去除肉球內部的高紅度，改用柔和中性窩影亮度
    crease_lum = np.clip(fur_gray * (1.0 - 0.12 * bean_pad_zone), 0.0, 255.0)
    crease_neutral = np.stack([crease_lum, crease_lum, crease_lum], axis=-1)

    fur_clean = neutral_fur * (1.0 - bean_pad_zone[..., None]) + crease_neutral * bean_pad_zone[..., None]
    # 針對高光毛絲稍微拉開對比，讓 512×512 縮圖依然毛絨絲絲分明
    fur_blur = ndimage.gaussian_filter(fur_clean, sigma=(1.2, 1.2, 0))
    fur_clean = np.clip(fur_clean + (fur_clean - fur_blur) * 0.28, 0.0, 255.0)

    fur_rgba = np.zeros((h, w, 4), dtype=np.uint8)
    fur_rgba[..., :3] = np.round(fur_clean).astype(np.uint8)
    fur_rgba[..., 3] = np.round(np.clip(alpha, 0.0, 1.0) * 255.0).astype(np.uint8)

    # 4) 產出緊湊裁切的 furOverhang 細毛壓邊遮罩（只涵蓋 5 顆肉球包圍區）
    oy, ox = np.where(fur_overhang > 0.02)
    ox0, oy0 = max(0, int(ox.min()) - 2), max(0, int(oy.min()) - 2)
    ox1, oy1 = min(w, int(ox.max()) + 3), min(h, int(oy.max()) + 3)
    oh_crop = fur_overhang[oy0:oy1, ox0:ox1]
    # 以灰階亮度 + alpha 封存（RGB 儲存該處毛絲微對比亮度，A 儲存蓋過肉球的細毛強度）
    oh_rgba = np.zeros((oy1 - oy0, ox1 - ox0, 4), dtype=np.uint8)
    oh_lum = np.clip(fur_clean[oy0:oy1, ox0:ox1].mean(axis=-1), 0, 255).astype(np.uint8)
    oh_rgba[..., 0] = oh_lum
    oh_rgba[..., 1] = oh_lum
    oh_rgba[..., 2] = oh_lum
    oh_rgba[..., 3] = np.round(np.clip(oh_crop, 0.0, 1.0) * 255.0).astype(np.uint8)

    oh_buf = io.BytesIO()
    Image.fromarray(oh_rgba, mode="RGBA").save(oh_buf, format="WEBP", lossless=True, quality=90, method=6)
    oh_meta = {
        "x": ox0,
        "y": oy0,
        "w": ox1 - ox0,
        "h": oy1 - oy0,
        "bytes": len(oh_buf.getvalue()),
        "dataUri": "data:image/webp;base64," + base64.b64encode(oh_buf.getvalue()).decode("ascii"),
    }

    return fur_rgba, beans_meta, oh_meta, fur_overhang, total_bean_mask


def save_debug_sheet(
    crop_512: np.ndarray,
    orig_cutout_rgba: np.ndarray,
    fur_rgba: np.ndarray,
    total_bean_mask: np.ndarray,
    fur_overhang: np.ndarray,
    beans_meta: dict,
) -> Path:
    """輸出高解析去背與分層除錯接觸表，供肉眼確認深色/純白底 0 奶油暈邊與 5 豆精準分割。"""
    DEBUG_DIR.mkdir(parents=True, exist_ok=True)
    S = TARGET_SIZE
    # 3×2 格：原圖 / 深色底 #181B22 去背 / 純白底 #FFFFFF 去背 / 200% 左＆右＆頂細毛大特寫(深色底) / 中性 furLayer(深色底) / 5 豆分割＋furOverhang＋探爪點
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

    # Panel 4: 4 象限 200% 放大深色底細毛邊緣（左上/右上/左腰/手腕底部）
    p4 = Image.new("RGB", (S, S), (24, 27, 34))
    crops_200 = [
        (56, 56, 184, 184, 0, 0),       # 左上毛邊
        (320, 56, 448, 184, 256, 0),    # 右上毛邊
        (56, 220, 184, 348, 0, 256),    # 左側白毛邊
        (160, 384, 288, 512, 256, 256), # 手腕底部羽化
    ]
    for x0, y0, x1, y1, dx, dy in crops_200:
        sub = p2.crop((x0, y0, x1, y1)).resize((256, 256), Image.Resampling.NEAREST)
        p4.paste(sub, (dx, dy))
    d4 = ImageDraw.Draw(p4)
    d4.line((256, 0, 256, S), fill=(90, 96, 112), width=2)
    d4.line((0, 256, S, 256), fill=(90, 96, 112), width=2)

    p5 = paste_over((24, 27, 34), fur_rgba)

    # Panel 6: 5 豆彩色遮罩 + 青色 furOverhang + 探爪方向箭頭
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
    # 疊加青色 furOverhang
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
        (p1, "1. Cropped Master (512x512)", 12, 34),
        (p2, "2. Cutout on Dark #181B22 (Check 0 Cream Halo)", 24 + S, 34),
        (p3, "3. Cutout on Pure White #FFFFFF", 36 + S * 2, 34),
        (p4, "4. 200% Hair-Edge Zoom on Dark #181B22", 12, 80 + S),
        (p5, "5. Neutral furLayer on Dark (Pink Neutralized)", 24 + S, 80 + S),
        (p6, "6. 5 Bean Masks + Cyan furOverhang + Claw Vectors", 36 + S * 2, 80 + S),
    ]
    for pim, title, px, py in panels:
        draw.text((px + 4, py - 20), title, fill=(31, 29, 36))
        sheet.paste(pim, (px, py))

    out_path = DEBUG_DIR / "_cutout_debug.png"
    sheet.save(out_path, optimize=True)
    return out_path


def main() -> None:
    if not SRC_JPG.exists():
        raise FileNotFoundError(f"找不到母圖：{SRC_JPG}")

    print("=== Building v1.4.0 Photorealistic Paw Assets (900x900 Closed-Form Matting -> 512x512) ===")
    im = Image.open(SRC_JPG).convert("RGB")
    cropped = im.crop(CROP_BOX)  # 900×900
    img_900 = np.asarray(cropped, dtype=np.float32)

    print("1/5 Fitting 2D cubic backdrop model...")
    bg_900 = fit_cubic_background(img_900)

    print("2/5 Building multi-cue hair trimap...")
    trimap_900, _ = build_trimap(img_900, bg_900)
    unk_count = int((trimap_900 == 0.5).sum())
    print(f"    Unknown hair fringe pixels: {unk_count:,}")

    print("3/5 Solving Closed-Form Matting Laplacian & color decontamination...")
    alpha_cf = solve_closed_form_matte(img_900 / 255.0, trimap_900)
    fg_900, alpha_900 = refine_alpha_and_decontaminate(img_900, bg_900, alpha_cf, trimap_900)
    alpha_900 = apply_wrist_bottom_feather(fg_900, alpha_900)

    print("4/5 Premultiplied Lanczos downsampling to 512x512 & segmenting 5 beans + furOverhang...")
    fg_512, alpha_512 = downsample_premultiplied(fg_900, alpha_900, TARGET_SIZE)
    crop_512 = np.asarray(cropped.resize((TARGET_SIZE, TARGET_SIZE), Image.Resampling.LANCZOS), dtype=np.float32)

    orig_cutout_rgba = np.zeros((TARGET_SIZE, TARGET_SIZE, 4), dtype=np.uint8)
    orig_cutout_rgba[..., :3] = np.round(fg_512).astype(np.uint8)
    orig_cutout_rgba[..., 3] = np.round(alpha_512 * 255.0).astype(np.uint8)

    fur_rgba, beans_meta, overhang_meta, fur_overhang_map, total_bean_mask = segment_beans_and_overhang(fg_512, alpha_512)

    # 將 furLayer 壓成高畫質透明 WebP（quality=91, alpha_quality=96, method=6）
    fur_buf = io.BytesIO()
    Image.fromarray(fur_rgba, mode="RGBA").save(fur_buf, format="WEBP", quality=91, alpha_quality=96, method=6)
    fur_bytes = fur_buf.getvalue()
    fur_uri = "data:image/webp;base64," + base64.b64encode(fur_bytes).decode("ascii")

    # 計算貓掌有效不透明邊界
    ay, ax = np.where(alpha_512 > 0.08)
    bounds = {
        "minX": int(ax.min()),
        "minY": int(ay.min()),
        "maxX": int(ax.max()),
        "maxY": int(ay.max()),
        "cx": round(float(ax.mean()), 2),
        "cy": round(float(ay.mean()), 2),
    }

    total_binary = len(fur_bytes) + overhang_meta["bytes"] + sum(b["bytes"] for b in beans_meta.values())
    print(f"    furLayer WebP:      {len(fur_bytes) / 1024:6.1f} KB")
    print(f"    furOverhang WebP:   {overhang_meta['bytes'] / 1024:6.1f} KB")
    for k, v in beans_meta.items():
        print(f"    bean[{k:4s}] WebP:    {v['bytes'] / 1024:6.1f} KB  (cx={v['cx']}, cy={v['cy']}, rx={v['rx']}, ry={v['ry']})")
    print(f"    TOTAL binary assets:{total_binary / 1024:6.1f} KB (base64 JS ~{total_binary * 4 / 3 / 1024:.1f} KB)")

    # 5) 輸出零外部依賴 src/core/pawAssets.js（無 BOM UTF-8）
    print("5/5 Writing src/core/pawAssets.js & debug sheet...")
    clean_beans = {}
    for k, v in beans_meta.items():
        clean_beans[k] = {fk: fv for fk, fv in v.items() if fk != "bytes"}
    clean_overhang = {fk: fv for fk, fv in overhang_meta.items() if fk != "bytes"}

    js_lines = [
        "// 管什麼：候選 B 真實高清貓肉掌去背三層離線素材包（furLayer 中性立體白毛＋5 顆獨立肉球微顆粒明暗遮罩 beanLayers＋細毛壓邊 furOverhang），100% 離線內嵌零外部請求。",
        "// 誰呼叫：pawRecolor.js（8 花色＋自訂塗裝離屏立體換色）與 pawPad.js（肉球解剖座標與探爪基準點）。",
        "// 關鍵數值：PAW_ASSET_SIZE = 512；由 tools/build_paw_assets.py 從 tools/assets/chubby_kitten_paw_beans.jpg 自動產生，請勿手改 Base64。",
        "",
        f"export const PAW_ASSET_SIZE = {TARGET_SIZE};",
        f"export const PAW_BOUNDS = {json.dumps(bounds, ensure_ascii=False)};",
        f"export const PAW_FUR_LAYER_URI = {json.dumps(fur_uri)};",
        f"export const PAW_FUR_OVERHANG = {json.dumps(clean_overhang, ensure_ascii=False)};",
        f"export const PAW_BEAN_LAYERS = {json.dumps(clean_beans, ensure_ascii=False)};",
        "export const PAW_BEAN_ORDER = ['main', 'toe0', 'toe1', 'toe2', 'toe3'];",
        "",
    ]
    OUT_JS.write_text("\n".join(js_lines), encoding="utf-8", newline="\n")

    dbg_path = save_debug_sheet(crop_512, orig_cutout_rgba, fur_rgba, total_bean_mask, fur_overhang_map, beans_meta)
    print(f"    Saved JS module:   {OUT_JS} ({OUT_JS.stat().st_size / 1024:.1f} KB)")
    print(f"    Saved debug sheet: {dbg_path}")
    print("=== Done ===")


if __name__ == "__main__":
    main()
