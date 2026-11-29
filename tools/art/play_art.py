#!/usr/bin/env python3
"""这款游戏的插画进包：art/raw/hungrybirds/ 里 Codex 出的原图（品红底，需求在 art/briefs/hungrybirds.md）→
抠图（按颜色混合比例还原半透明边）、切开、缩放、拆成能染色的几层 → client/assets/resources/ui/ 的 play、mascot、home、icon、bg。
跑完接着跑 ./run.sh art-compress 和 ./run.sh meta。用法：python3 tools/art/play_art.py [原图目录]
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

REPO = Path(__file__).resolve().parents[2]
RAW = Path(sys.argv[1]) if len(sys.argv) > 1 else REPO / 'art/raw/hungrybirds'
UI = REPO / 'client/assets/resources/ui'


def matte(name: str) -> np.ndarray:
    """品红底 → RGBA（直通 alpha，0–1 浮点）：一点的品红占几成就是透几成，再把品红从颜色里减掉"""
    a = np.asarray(Image.open(RAW / f'{name}.png').convert('RGB')).astype(np.float32) / 255
    # 底色按四角的中位数取，不当它正好是 #FF00FF
    key = np.median(np.concatenate([a[-24:, -24:].reshape(-1, 3), a[-24:, :24].reshape(-1, 3)]), axis=0)
    amount = np.clip((np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) / max(1e-3, min(key[0], key[2]) - key[1]), 0, 1)
    alpha = np.clip((1 - amount - 0.02) / 0.96, 0, 1)
    rgb = (a - (1 - alpha)[..., None] * key) / np.maximum(alpha, 1e-3)[..., None]
    out = np.dstack([np.clip(rgb, 0, 1), alpha])
    # 全透的地方填附近的颜色，缩小时不掺品红
    solid = alpha > 0.6
    fill = Image.fromarray((np.where(solid[..., None], out[..., :3], 0) * 255).astype(np.uint8))
    w = Image.fromarray((solid * 255).astype(np.uint8))
    fb = np.asarray(fill.filter(ImageFilter.BoxBlur(6))).astype(np.float32)
    wb = np.asarray(w.filter(ImageFilter.BoxBlur(6))).astype(np.float32)
    near = fb / np.maximum(wb, 1)[..., None]
    out[..., :3] = np.where(solid[..., None], out[..., :3], np.where(wb[..., None] > 0, np.clip(near, 0, 1), out[..., :3]))
    return out


def crop(im: np.ndarray, box) -> np.ndarray:
    x0, y0, x1, y1 = box
    h, w = im.shape[:2]
    pad = np.zeros((y1 - y0, x1 - x0, 4), np.float32)
    sx0, sy0, sx1, sy1 = max(0, x0), max(0, y0), min(w, x1), min(h, y1)
    pad[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = im[sy0:sy1, sx0:sx1]
    return pad


def tight(im: np.ndarray, m: int = 0) -> np.ndarray:
    ys, xs = np.where(im[..., 3] > 0.02)
    return crop(im, (xs.min() - m, ys.min() - m, xs.max() + 1 + m, ys.max() + 1 + m))


def scale(im: np.ndarray, w: int, h: int) -> Image.Image:
    """线性空间、预乘 alpha 后 Lanczos 缩放"""
    lin = np.where(im[..., :3] <= 0.04045, im[..., :3] / 12.92, ((im[..., :3] + 0.055) / 1.055) ** 2.4)
    pre = np.dstack([lin * im[..., 3:4], im[..., 3]])
    ch = [np.asarray(Image.fromarray(pre[..., i].astype(np.float32), 'F').resize((w, h), Image.LANCZOS)) for i in range(4)]
    al = np.clip(ch[3], 0, 1)
    rgb = np.clip(np.dstack(ch[:3]) / np.maximum(al, 1e-4)[..., None], 0, 1)
    rgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * rgb ** (1 / 2.4) - 0.055)
    out = (np.dstack([rgb, al]) * 255 + 0.5).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def save(im: Image.Image, path: str) -> None:
    p = UI / path
    p.parent.mkdir(parents=True, exist_ok=True)
    im.save(p)
    print(f'{path}  {im.size[0]}×{im.size[1]}')


def fit_box(im: np.ndarray, w: int, h: int) -> Image.Image:
    """等比缩到 w×h 里（不补边）"""
    k = min(w / im.shape[1], h / im.shape[0])
    return scale(im, max(1, round(im.shape[1] * k)), max(1, round(im.shape[0] * k)))


def square(im: np.ndarray, side: int, inner: int) -> Image.Image:
    """等比缩到 inner 见方里、居中放进 side 见方的透明图"""
    s = fit_box(im, inner, inner)
    out = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    out.paste(s, ((side - s.size[0]) // 2, (side - s.size[1]) // 2))
    return out


def saturation(im: np.ndarray) -> np.ndarray:
    return im[..., :3].max(-1) - im[..., :3].min(-1)


def smooth(a: float, b: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def gray_part(im: np.ndarray, lo: float, hi: float, gain: float) -> np.ndarray:
    """只留没颜色的部分（要染色的那一层），提亮 gain 倍，染出来才鲜"""
    k = 1 - smooth(lo, hi, saturation(im))
    out = im.copy()
    g = np.clip(im[..., :3].mean(-1) * gain, 0, 1)
    out[..., :3] = g[..., None]
    out[..., 3] = im[..., 3] * k
    return out


def main() -> None:
    # ---- 小鸟六帧：六格里位置对齐，各取同一块
    b = matte('bird_frames')
    CELL = 144
    sheet = Image.new('RGBA', (CELL * 3, CELL * 2), (0, 0, 0, 0))
    for i in range(6):
        cx, cy = (i % 3) * 512, (i // 3) * 512
        sheet.paste(scale(crop(b, (cx + 88, cy + 80, cx + 424, cy + 416)), CELL, CELL), ((i % 3) * CELL, (i // 3) * CELL))
    save(sheet, 'play/birds.png')

    # ---- 枝头上的木屋：整栋 + 要染色的屋顶
    hw = crop(matte('house_wood'), (136, 56, 1112, 1136))
    W, H = 320, 354
    save(scale(hw, W, H), 'play/house.png')
    roof = gray_part(hw, 0.08, 0.22, 1.06)
    # 屋顶只在上半截，木板上偶尔的浅灰不算
    yy = np.arange(hw.shape[0])[:, None] / hw.shape[0]
    roof[..., 3] *= 1 - smooth(0.52, 0.58, np.repeat(yy, hw.shape[1], 1))
    save(scale(roof, W, H), 'play/house_roof.png')

    # ---- 门洞里探头的小鸟：整只 + 要染色的羽毛；队列里的单色小屋 + 白边
    hs = matte('houses')
    peek = tight(crop(hs, (1088, 360, 1488, 688)))
    save(fit_box(peek, 168, 168), 'play/peek.png')
    save(fit_box(gray_part(peek, 0.08, 0.2, 1.02), 168, 168), 'play/peek_tint.png')
    flat = tight(crop(hs, (600, 272, 1032, 712)))
    fw, fh = 372, round(372 * flat.shape[0] / flat.shape[1])
    f = scale(gray_part(flat, 2, 3, 1.1), fw, fh)
    save(f, 'play/flat.png')
    M = 18
    edge = Image.new('L', (fw + M * 2, fh + M * 2), 0)
    edge.paste(f.getchannel('A'), (M, M))
    big = edge.resize((edge.size[0] * 2, edge.size[1] * 2), Image.LANCZOS)
    # 往外扩一圈：圆形的扩张用几次模糊加阈值近似，边缘再柔一下
    for _ in range(3):
        big = big.filter(ImageFilter.GaussianBlur(9)).point(lambda v: min(255, max(0, (v - 26) * 6)))
    edge = big.resize(edge.size, Image.LANCZOS)
    white = Image.new('RGBA', edge.size, (255, 255, 255, 0))
    white.putalpha(edge)
    save(white, 'play/flat_edge.png')

    # ---- 枝头、小件
    save(fit_box(crop(matte('branch_game'), (0, 312, 1536, 656)), 1440, 400), 'play/branch.png')
    bits = matte('bits')
    for name, box, side in (('finger', (512, 384, 744, 632), 240), ('arrow', (816, 384, 1136, 616), 320), ('feather', (1224, 392, 1472, 616), 150)):
        save(fit_box(tight(crop(bits, box), 2), side, side), f'play/{name}.png')

    # ---- 鸟巢四个阶段：巢的位置对齐
    n = matte('nests')
    for i, (x, y) in enumerate(((88, 72), (712, 72), (88, 704), (712, 704))):
        save(scale(crop(n, (x - 8, y - 8, x + 456, y + 448)), 392, 385), f'play/nest_{i}.png')

    # ---- 吉祥物：分层的（主页）和四种表情（弹窗、教学）
    mp = matte('mascot_parts')
    for name, box, w in (('body', (80, 264, 696, 856), 520), ('head', (768, 96, 1448, 552), 574), ('wing', (712, 592, 1048, 928), 284), ('lid_a', (1096, 656, 1264, 808), 142), ('lid_b', (1272, 656, 1440, 808), 142)):
        im = crop(mp, box)
        save(scale(im, w, round(w * im.shape[0] / im.shape[1])), f'mascot/{name}.png')
    mm = matte('mascot_moods')
    for name, box in (('happy', (64, 96, 584, 544)), ('worried', (712, 96, 1168, 552)), ('sad', (88, 688, 552, 1160)), ('point', (656, 688, 1176, 1160))):
        save(fit_box(tight(crop(mm, box), 2), 480, 460), f'mascot/{name}.png')

    # ---- 主页：浮岛、树枝、树
    save(fit_box(tight(matte('island_home'), 2), 1260, 900), 'home/island.png')
    save(fit_box(crop(matte('branch_home'), (0, 168, 1520, 856)), 1080, 900), 'home/branch.png')
    save(fit_box(crop(matte('tree_home'), (0, 0, 760, 872)), 760, 900), 'home/tree.png')

    # ---- 图标
    ih = matte('icons_home')
    for name, box in (('tab_shop', (48, 144, 392, 448)), ('tab_collect', (416, 144, 760, 448)), ('tab_tasks', (792, 112, 1088, 448)), ('entry_levels', (1112, 136, 1488, 440)),
                      ('entry_signin', (224, 560, 512, 880)), ('entry_daily', (584, 544, 920, 888)), ('entry_wheel', (992, 544, 1296, 888))):
        save(square(tight(crop(ih, box)), 288, 276), f'icon/{name}.png')
    sk = matte('icons_skill')
    for name, box in (('skill_slot', (48, 336, 376, 664)), ('skill_glove', (440, 336, 736, 672)), ('skill_clear', (784, 344, 1112, 664)), ('avatar', (1152, 352, 1512, 680))):
        save(square(tight(crop(sk, box)), 288, 276), f'icon/{name}.png')

    # ---- 背景
    for src, dst in (('bg_game', 'chapter_1'), ('bg_home', 'home')):
        Image.open(RAW / f'{src}.png').convert('RGB').save(UI / f'bg/{dst}.jpg', quality=85, optimize=True)
        print(f'bg/{dst}.jpg')


if __name__ == '__main__':
    main()
