#!/usr/bin/env python3
"""这款游戏的插画进包：art/raw/hungrybirds/ 里 Codex 出的原图（品红底，需求全文在 art/briefs/hungrybirds.md）→
抠图、切开、缩放、拆成能染色的几层 → client/assets/resources/ui/ 的 play、mascot、home、icon、bg（还有 kit 里的小锁），
和 client/assets/boot/（加载页）、art/approved/logo/（应用图标）。每个文件的尺寸、帧排布、用在哪见 docs/13。
跑完接着跑 ./run.sh art-compress（会顺带补 .meta）；
加载页、应用图标换了的话再跑 ./run.sh native-icons art/approved/logo/logo_1024.png client/assets/boot/bg.jpg。
用法：python3 tools/art/play_art.py [原图目录]        （要 numpy、pillow）
"""
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

REPO = Path(__file__).resolve().parents[2]
RAW = Path(sys.argv[1]) if len(sys.argv) > 1 else REPO / 'art/raw/hungrybirds'
UI = Path(sys.argv[2]) if len(sys.argv) > 2 else REPO / 'client/assets/resources/ui'
# 试跑（给了第二个参数）时加载页、应用图标也写到那里，不动仓库里的
BOOT = UI / 'boot' if len(sys.argv) > 2 else REPO / 'client/assets/boot'
LOGO = UI / 'logo' if len(sys.argv) > 2 else REPO / 'art/approved/logo'
CARD = UI / 'card' if len(sys.argv) > 2 else REPO / 'client/assets/resources/card'


# ---------------------------------------------------------------- 抠图、缩放

def mask_filter(m: np.ndarray, f) -> np.ndarray:
    return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(f)) > 127


def matte(name: str, near: float = 0.14, grow: int = 2, reach: int = 7) -> np.ndarray:
    """品红底 → RGBA（直通 alpha，0–1 浮点）。
    先定「肯定是底」「肯定是物体」，夹在中间的那一圈用附近物体的颜色当前景，按它在「前景—底色」连线上的位置反解透明度。
    不按「品红占几成」算：蓝绿、绿色的物体混一点品红以后红蓝两路都不高于绿路，会当成不透明，留下一圈紫边"""
    a = np.asarray(Image.open(RAW / f'{name}.png').convert('RGB')).astype(np.float32) / 255
    h, w = a.shape[:2]
    n = 24
    key = np.median(np.concatenate([a[:n, :n].reshape(-1, 3), a[:n, -n:].reshape(-1, 3), a[-n:, :n].reshape(-1, 3), a[-n:, -n:].reshape(-1, 3)]), axis=0)
    obj = np.abs(a - key).max(-1) >= near
    # 两片叶子之间那种一两个像素宽的缝：颜色没到纯底色，但品红占得多，也算要反解的
    spill = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) / max(1e-3, min(key[0], key[2]) - key[1]) > 0.35
    core = mask_filter(obj, ImageFilter.MinFilter(grow * 2 + 1)) & ~mask_filter(spill, ImageFilter.MaxFilter(3))
    ys, xs = np.where(obj & ~core)
    c = a[ys, xs]
    best = np.full(len(ys), 9.0, np.float32)
    al = np.ones(len(ys), np.float32)
    fg = c.copy()
    offs = sorted(((dy, dx) for dy in range(-reach, reach + 1) for dx in range(-reach, reach + 1) if 0 < dy * dy + dx * dx <= reach * reach), key=lambda o: o[0] ** 2 + o[1] ** 2)
    for dy, dx in offs:
        yy, xx = np.clip(ys + dy, 0, h - 1), np.clip(xs + dx, 0, w - 1)
        f = a[yy, xx]
        d = key - f
        dd = (d * d).sum(-1)
        t = np.clip(((c - f) * d).sum(-1) / np.maximum(dd, 1e-4), 0, 1)
        res = np.abs(c - (f * (1 - t)[:, None] + key * t[:, None])).max(-1) + 0.004 * math.hypot(dy, dx)
        up = core[yy, xx] & (dd > 0.05) & (res < best)
        best, al = np.where(up, res, best), np.where(up, 1 - t, al)
        fg = np.where(up[:, None], f, fg)
    # 太细、旁边没有「肯定是物体」的点：退回按品红占几成
    none = best >= 9
    amt = np.clip((np.minimum(c[:, 0], c[:, 2]) - c[:, 1]) / max(1e-3, min(key[0], key[2]) - key[1]), 0, 1)
    al = np.where(none, 1 - amt, al)
    fg = np.where(none[:, None], np.clip((c - amt[:, None] * key) / np.maximum(1 - amt, 1e-2)[:, None], 0, 1), fg)
    out = np.dstack([a, obj.astype(np.float32)])
    out[ys, xs, :3] = fg
    out[ys, xs, 3] = np.clip((al - 0.03) / 0.94, 0, 1)
    return out


def crop(im: np.ndarray, box) -> np.ndarray:
    x0, y0, x1, y1 = box
    h, w = im.shape[:2]
    pad = np.zeros((y1 - y0, x1 - x0, 4), np.float32)
    sx0, sy0, sx1, sy1 = max(0, x0), max(0, y0), min(w, x1), min(h, y1)
    pad[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = im[sy0:sy1, sx0:sx1]
    return pad


def bbox(im: np.ndarray, t: float = 0.1):
    ys, xs = np.where(im[..., 3] > t)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def tight(im: np.ndarray, m: int = 0) -> np.ndarray:
    x0, y0, x1, y1 = bbox(im)
    return crop(im, (x0 - m, y0 - m, x1 + m, y1 + m))


def to_lin(x: np.ndarray) -> np.ndarray:
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def to_srgb(x: np.ndarray) -> np.ndarray:
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)


def scale(im: np.ndarray, w: int, h: int) -> np.ndarray:
    """线性空间、预乘 alpha 后 Lanczos 缩放"""
    pre = np.dstack([to_lin(im[..., :3]) * im[..., 3:4], im[..., 3]])
    ch = [np.asarray(Image.fromarray(pre[..., i].astype(np.float32), 'F').resize((w, h), Image.LANCZOS)) for i in range(4)]
    al = np.clip(ch[3], 0, 1)
    rgb = to_srgb(np.dstack(ch[:3]) / np.maximum(al, 1e-4)[..., None])
    return np.dstack([rgb, al]).astype(np.float32)


def to_img(a: np.ndarray) -> Image.Image:
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA')


def save(im, path: str) -> None:
    if isinstance(im, np.ndarray):
        im = to_img(im)
    p = UI / path
    p.parent.mkdir(parents=True, exist_ok=True)
    im.save(p)
    print(f'{path}  {im.size[0]}×{im.size[1]}')


def fit(im: np.ndarray, w: int, h: int) -> np.ndarray:
    """等比缩到 w×h 里（不补边）"""
    k = min(w / im.shape[1], h / im.shape[0])
    return scale(im, max(1, round(im.shape[1] * k)), max(1, round(im.shape[0] * k)))


def canvas(im: np.ndarray, w: int, h: int, x: int | None = None, y: int | None = None) -> np.ndarray:
    """放进 w×h 的透明画布；不给位置就居中"""
    out = np.zeros((h, w, 4), np.float32)
    x = (w - im.shape[1]) // 2 if x is None else x
    y = (h - im.shape[0]) // 2 if y is None else y
    x0, y0, x1, y1 = max(0, x), max(0, y), min(w, x + im.shape[1]), min(h, y + im.shape[0])
    out[y0:y1, x0:x1] = im[y0 - y:y1 - y, x0 - x:x1 - x]
    return out


def square(im: np.ndarray, side: int, inner: int) -> np.ndarray:
    return canvas(fit(im, inner, inner), side, side)


def over(dst: np.ndarray, src: np.ndarray) -> np.ndarray:
    a = src[..., 3:4] + dst[..., 3:4] * (1 - src[..., 3:4])
    rgb = (src[..., :3] * src[..., 3:4] + dst[..., :3] * dst[..., 3:4] * (1 - src[..., 3:4])) / np.maximum(a, 1e-4)
    return np.dstack([rgb, a]).astype(np.float32)


# ---------------------------------------------------------------- 颜色

def gray(im: np.ndarray) -> np.ndarray:
    return im[..., :3].mean(-1)


def smooth(a: float, b: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def dilate(alpha: np.ndarray, r: float, ss: int = 4) -> np.ndarray:
    """轮廓往外扩 r 像素（圆形），返回 0–1 的覆盖率。放大 ss 倍做、再缩回来，边缘是平滑的"""
    h, w = alpha.shape
    big = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).resize((w * ss, h * ss), Image.LANCZOS)) > 127
    rr = r * ss
    out = np.zeros_like(big)
    for dy in range(-int(rr), int(rr) + 1):
        half = int(math.sqrt(rr * rr - dy * dy))
        row = np.zeros_like(big)
        if dy >= 0:
            row[dy:] = big[:big.shape[0] - dy]
        else:
            row[:dy] = big[-dy:]
        c = np.concatenate([np.zeros((row.shape[0], half + 1), np.int32), np.cumsum(row, 1), np.zeros((row.shape[0], half), np.int32)], 1)
        c[:, -half or c.shape[1]:] = c[:, -half - 1][:, None] if half else 0
        n = row.shape[1]
        out |= (c[:, np.arange(n) + 2 * half + 1 if half else np.arange(n) + 1] - c[:, np.arange(n)]) > 0
    return np.asarray(Image.fromarray((out * 255).astype(np.uint8)).resize((w, h), Image.BOX)).astype(np.float32) / 255


# ---------------------------------------------------------------- 局内

def bits() -> None:
    b = matte('v1/bits')
    for name, box, w, h in (('finger', (512, 384, 744, 632), 229, 240), ('arrow', (816, 384, 1136, 616), 320, 224), ('feather', (1224, 392, 1472, 616), 150, 133)):
        save(canvas(fit(tight(crop(b, box)), w - 4, h - 4), w, h), f'play/{name}.png')
    # ---- 家落到工作位的一小团灰尘
    save(canvas(fit(tight(crop(matte('plates'), (960, 100, 1440, 560))), 152, 140), 160, 148), 'play/puff.png')
    # 「转」小角标：青色圆底 + 白色旋转箭头（程序画，放大 8 倍画再缩）
    s, ss = 96, 8
    im = Image.new('RGBA', (s * ss, s * ss), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = s * ss / 2
    d.ellipse((2 * ss, 2 * ss, (s - 2) * ss, (s - 2) * ss), fill='#12869A')
    d.ellipse((2 * ss, 2 * ss, (s - 2) * ss, (s - 7) * ss), fill='#1FB6C9')
    cy = c - 2 * ss
    r, t = 23 * ss, 9 * ss
    d.arc((c - r - t / 2, cy - r - t / 2, c + r + t / 2, cy + r + t / 2), 20, 300, fill='white', width=t)
    ang = math.radians(20)
    d.ellipse((c + r * math.cos(ang) - t / 2, cy + r * math.sin(ang) - t / 2, c + r * math.cos(ang) + t / 2, cy + r * math.sin(ang) + t / 2), fill='white')
    ang = math.radians(300)
    ex, ey = c + r * math.cos(ang), cy + r * math.sin(ang)
    tx, ty = -math.sin(ang), math.cos(ang)
    nx, ny = math.cos(ang), math.sin(ang)
    a, b2 = 17 * ss, 13 * ss
    d.polygon([(ex + tx * a * 0.95, ey + ty * a * 0.95), (ex - tx * 3 * ss + nx * b2, ey - ty * 3 * ss + ny * b2), (ex - tx * 3 * ss - nx * b2, ey - ty * 3 * ss - ny * b2)], fill='white')
    save(im.resize((s, s), Image.LANCZOS), 'play/turn.png')


def actors() -> None:
    # ---- 大嘴：三格（张嘴翅上、张嘴翅下、闭嘴鼓腮），身体在每格里位置不变
    bk = matte('beak')
    sheet = np.zeros((480, 1800, 4), np.float32)
    for i, (cx, cy) in enumerate(((0, 0), (768, 0), (0, 512))):
        x0, y0 = cx + 405 - 310, cy + 265 - 248
        sheet[:, i * 600:(i + 1) * 600] = scale(crop(bk, (x0, y0, x0 + 620, y0 + 496)), 600, 480)
    save(sheet, 'play/beak.png')
    # ---- 手套：两格（张开、抓起），手心朝下，抓点在格子 (0.5, 0.85)。抓起那一格整只往下挪，指尖落在抓点上
    gl = matte('glove')
    sheet = np.zeros((360, 600, 4), np.float32)
    h = 840
    w = round(h * 300 / 360)
    for i, down in enumerate((0, 73)):
        x0, y0 = i * 768 + 394 - w // 2, 64 - down
        c = crop(gl, (x0, y0, x0 + w, y0 + h))
        sheet[:, i * 300:(i + 1) * 300] = scale(c, 300, 360)
    save(sheet, 'play/glove.png')


# ---------------------------------------------------------------- 吉祥物

# 吉祥物整体缩放：原图一只高 1017 → 720 左右
MK = 0.7
NECK = 640          # 从这条横线切成头和身：正好是身子最宽的地方，两边轮廓是竖的，头歪几度接缝也看不出来
WING_AT = (106, 538, 0.763)


def mascot() -> None:
    m = matte('mascot_nowing')
    x0, y0, x1, y1 = bbox(m)
    # 身体：横线以下，往上多留 60（藏在头后面，头歪的时候不露底；再多就带上嘴的下半截了）
    top = NECK - 60
    bx0, bx1 = x0 - 4, x1 + 4
    # 身体的左右边界按横线附近和以下的轮廓取（嘴在上面，不算）
    low = m[top:]
    xs = np.where((low[..., 3] > 0.1).any(0))[0]
    bx0, bx1 = xs.min() - 4, xs.max() + 5
    body = crop(m, (bx0, top, bx1, y1 + 4))
    # 上沿那条切边做一点羽化，避免硬线
    body[:6, :, 3] *= np.linspace(0, 1, 6)[:, None]
    head = crop(m, (x0 - 4, y0 - 4, x1 + 4, NECK + 3))
    head[-3:, :, 3] *= np.array([0.75, 0.5, 0.25])[:, None]
    k = MK
    out = {}

    def put(im, name, ox, oy):
        w, h = round(im.shape[1] * k), round(im.shape[0] * k)
        save(scale(im, w, h), f'mascot/{name}.png')
        out[name] = (ox * k, oy * k, w, h)

    put(body, 'body', bx0, top)
    put(head, 'head', x0 - 4, y0 - 4)
    # ---- 近处的翅膀
    wg = tight(crop(matte('mascot_wing'), (40, 200, 760, 830)), 4)
    ww = round(wg.shape[1] * WING_AT[2] * k)
    wh = round(wg.shape[0] * WING_AT[2] * k)
    save(scale(wg, ww, wh), 'mascot/wing.png')
    out['wing'] = ((WING_AT[0] - 4 * WING_AT[2]) * k, (WING_AT[1] - 4 * WING_AT[2]) * k, ww, wh)
    # ---- 眼皮：形状 = 眼睛本身（含眼圈外 3 像素），颜色 = 眼睛周围的头色，闭眼线用出图里那条
    lids = matte('mascot_wing')
    arc_src = crop(lids, (900, 524, 1088, 632))
    arc_a = smooth(0.35, 0.15, gray(arc_src)) if False else (1 - smooth(0.16, 0.38, gray(arc_src)))
    arc = np.dstack([np.full(arc_a.shape + (3,), 0.105, np.float32) * [1.0, 0.95, 0.9], arc_a]).astype(np.float32)
    for name, box, aw in (('lid_a', (488, 244, 772, 544), 168), ('lid_b', (748, 188, 936, 400), 112)):
        c = crop(m, box)
        g = gray(c)
        white = (c[..., :3].min(-1) > 0.80) & (c[..., 3] > 0.9)
        black = (c[..., :3].max(-1) < 0.20) & (c[..., 3] > 0.9)
        eye = white | black
        # 眼睛里的小缝补上
        eye = mask_filter(mask_filter(eye, ImageFilter.MaxFilter(9)), ImageFilter.MinFilter(9))
        eye = mask_filter(eye, ImageFilter.MinFilter(3))
        eye = mask_filter(eye, ImageFilter.MaxFilter(3))
        # 只取中间那一块：和中心连着的
        lab = flood(eye)
        eye = lab
        teal = (c[..., 1] > 0.55) & (c[..., 2] > 0.6) & (c[..., 0] < 0.25) & (c[..., 3] > 0.95)
        far = mask_filter(eye, ImageFilter.MaxFilter(21))
        teal &= ~mask_filter(eye, ImageFilter.MaxFilter(7))
        # 眼睛上面那道深一点的眼影不算头色：只取亮的
        teal &= gray(c) > np.percentile(gray(c)[teal], 45)
        num = np.dstack([blur(np.where(teal, c[..., i], 0), 70) for i in range(3)])
        den = blur(teal.astype(np.float32), 70)
        fill = num / np.maximum(den, 1e-4)[..., None]
        a = dilate(eye.astype(np.float32), 4, 2)
        # 挨着嘴的那一段：眼皮里带上嘴边几像素，免得嘴的边上露出一圈眼白；不伸出头的轮廓
        beak = (c[..., :3].max(-1) < 0.45) & ~eye & (c[..., 2] > c[..., 0] + 0.06)
        beak = mask_filter(beak, ImageFilter.MedianFilter(9))
        bm = blur(beak.astype(np.float32), 0.9)[..., None]
        bc = np.dstack([blur(np.where(beak, c[..., i], 0), 8) for i in range(3)]) / np.maximum(blur(beak.astype(np.float32), 8), 1e-4)[..., None]
        lid = np.dstack([fill * (1 - bm) + bc * bm, a * c[..., 3]]).astype(np.float32)
        ys, xs = np.where(eye)
        ecx, ecy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
        ah = round(aw * arc.shape[0] / arc.shape[1])
        line = canvas(scale(arc, aw, ah), c.shape[1], c.shape[0], round(ecx - aw / 2 + (xs.max() - xs.min()) * 0.06), round(ecy - ah * 0.35))
        line[..., 3] *= a
        lid = over(lid, line)
        bx = bbox(lid, 0.02)
        lid = crop(lid, (bx[0] - 2, bx[1] - 2, bx[2] + 2, bx[3] + 2))
        put(lid, name, box[0] + bx[0] - 2, box[1] + bx[1] - 2)
    b = out['body']
    hd = out['head']
    print('  吉祥物（身体图左上角为原点）：')
    print(f"    head ({hd[0] - b[0]:.0f}, {hd[1] - b[1]:.0f})，歪头的轴 = 身体图 ({(585 * k - b[0]):.0f}, {(NECK * k - b[1]):.0f})")
    wg_ = out['wing']
    print(f"    wing ({wg_[0] - b[0]:.0f}, {wg_[1] - b[1]:.0f})")
    for n in ('lid_a', 'lid_b'):
        print(f"    {n} 在头图里 ({out[n][0] - hd[0]:.0f}, {out[n][1] - hd[1]:.0f})")

    mm = matte('v1/mascot_moods')
    for name, box in (('happy', (64, 96, 584, 544)), ('worried', (712, 96, 1168, 552)), ('sad', (88, 688, 552, 1160)), ('point', (656, 688, 1176, 1160))):
        c = tight(crop(mm, box), 2)
        # 两脚之间多画了一小块红的：去掉（按绿的多少当它旁边橙色的覆盖率）
        f = c[round(c.shape[0] * 0.87):]
        red = (f[..., 0] > f[..., 1] + 0.15) & (f[..., 0] > f[..., 2] + 0.15)
        f[..., 3] = np.where(red, f[..., 3] * smooth(0.28, 0.49, f[..., 1]), f[..., 3])
        f[..., 1] = np.where(red, np.maximum(f[..., 1], 0.52), f[..., 1])
        f[..., 2] = np.where(red, np.minimum(f[..., 2], 0.05), f[..., 2])
        save(fit(c, 480, 460), f'mascot/{name}.png')


def blur(x: np.ndarray, r: float) -> np.ndarray:
    n = max(1, round(r))
    k = np.exp(-0.5 * (np.arange(-3 * n, 3 * n + 1) / r) ** 2)
    k /= k.sum()
    p = np.pad(x.astype(np.float32), 3 * n, mode='edge')
    p = np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), 0, p)
    p = np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), 1, p)
    return p[3 * n:-3 * n, 3 * n:-3 * n].astype(np.float32)


def flood(m: np.ndarray) -> np.ndarray:
    """只留和最大那块连着的（从最厚的地方开始往外长）"""
    seed = m.copy()
    while True:
        nxt = mask_filter(seed, ImageFilter.MinFilter(9))
        if not nxt.any():
            break
        seed = nxt
    cur = seed
    while True:
        nxt = mask_filter(cur, ImageFilter.MaxFilter(9)) & m
        if (nxt == cur).all():
            return cur
        cur = nxt


# ---------------------------------------------------------------- 主页、图标、背景

def home() -> None:
    save(canvas(fit(tight(matte('v1/island_home')), 1256, 837), 1260, 841), 'home/island.png')
    # 左端（树还有上端）是贴着屏幕边切直的：出图最外面几列会发虚，照里面的抄
    br = matte('v1/branch_home')
    br[:, :8] = br[:, 8:9]
    save(fit(crop(br, (0, 168, 1520, 856)), 1080, 900), 'home/branch.png')
    tr = matte('v1/tree_home')
    tr[:, :8] = tr[:, 8:9]
    tr[:8] = tr[8:9]
    save(fit(crop(tr, (0, 0, 760, 872)), 760, 900), 'home/tree.png')


def icons() -> None:
    ih = matte('v1/icons_home')
    for name, box in (('tab_shop', (48, 144, 392, 448)), ('tab_collect', (416, 144, 760, 448)), ('tab_tasks', (792, 112, 1088, 448)), ('entry_levels', (1112, 136, 1488, 440)),
                      ('entry_signin', (224, 560, 512, 880)), ('entry_daily', (584, 544, 920, 888)), ('entry_wheel', (992, 544, 1296, 888))):
        save(square(tight(crop(ih, box)), 288, 276), f'icon/{name}.png')
    sk = matte('icons_skill')
    for name, box in (('skill_slot', (60, 280, 520, 720)), ('skill_glove', (560, 270, 1000, 720)), ('skill_clear', (1040, 280, 1500, 720))):
        save(square(tight(crop(sk, box)), 288, 276), f'icon/{name}.png')
    av = matte('v1/icons_skill')
    save(square(tight(crop(av, (1152, 352, 1512, 680))), 288, 276), 'icon/avatar.png')


def common() -> None:
    """顶栏、商店、任务、签到、宝箱、卡背的图标：同名同尺寸替掉底座的"""
    g = matte('icons_common')
    for i, (name, side, inner) in enumerate((('heart', 192, 190), ('heart_inf', 192, 190), ('star', 240, 232), ('gift', 360, 350), ('lock', 240, 226),
                                             ('kind_hard', 192, 182), ('kind_boss', 192, 182), ('first3', 240, 232), ('coin', 192, 184))):
        c, r = (i % 3) * 418, (i // 3) * 418
        save(square(tight(crop(g, (c, r, c + 418, r + 418))), side, inner), f'icon/{name}.png')
    # 界面里的小锁（kit/ic_lock）和图标里的锁是同一把
    save(square(tight(crop(g, (418, 418, 836, 836))), 192, 180), 'kit/ic_lock.png')
    tk = matte('icons_task')
    for i, name in enumerate(('task_ad', 'task_combo', 'task_win')):
        save(square(tight(crop(tk, (i * 724, 0, i * 724 + 724, 724))), 240, 224), f'icon/{name}.png')
    chests()
    save(canvas(fit(tight(matte('card_back')), 566, 768), 600, 800), 'icon/card_back.png')


def chests() -> None:
    """三种宝箱，左关右开。界面里换图就是开箱，箱身得一个像素不动：量出两张的箱身差多少平移，两张用同一个比例、同一个原点放进 660 的画布，
    箱身底对齐在 648，左右按两张合起来的宽居中"""
    for src, name in (('chest_a', 'chest'), ('chest_b', 'chest_daily'), ('chest_c', 'chest_wheel')):
        im = matte(src)
        w = im.shape[1] // 2
        shut, open_ = crop(im, (0, 0, w, im.shape[0])), crop(im, (w, 0, im.shape[1], im.shape[0]))
        # 箱身：关的那张最下面那一截
        x0, y0, x1, y1 = bbox(shut)
        ox0, oy0, ox1, oy1 = bbox(open_)
        h = round((y1 - y0) * 0.36)
        ref = shut[y1 - h:y1, x0:x1]
        best = (9.0, 0, 0)
        for dy in range(-14, 15):
            for dx in range(ox0 - x0 - 60, ox0 - x0 + 61):
                sub = open_[oy1 - h + dy:oy1 + dy, x0 + dx:x1 + dx]
                if sub.shape != ref.shape:
                    continue
                d = float(np.abs(ref[..., :3] * ref[..., 3:4] - sub[..., :3] * sub[..., 3:4]).mean())
                if d < best[0]:
                    best = (d, dx, oy1 + dy - y1)
        d, dx, dy = best
        # 把开的那张挪到箱身和关的重合，两张放在同一块画布里
        hh, ww = im.shape[0], w
        a = np.zeros((hh, ww * 3, 4), np.float32)
        a[:, ww:ww * 2] = shut
        b_ = np.zeros_like(a)
        b_[max(0, -dy):hh - max(0, dy), ww - dx:ww * 2 - dx] = open_[max(0, dy):hh - max(0, -dy)]
        bx0, by0, bx1, by1 = [f(u, v) for f, u, v in zip((min, min, max, max), bbox(a), bbox(b_))]
        base = bbox(a)[3]
        k = min(640 / (bx1 - bx0), 640 / (by1 - by0))
        for part, nm in ((a, name), (b_, f'{name}_open')):
            c = scale(crop(part, (bx0, by0, bx1, by1)), round((bx1 - bx0) * k), round((by1 - by0) * k))
            top = 648 - round((base - by0) * k)
            save(canvas(c, 660, 660, (660 - c.shape[1]) // 2, top), f'icon/{nm}.png')
        print(f'  {name}：开的那张平移 ({-dx}, {-dy}) 后箱身重合，平均差 {d:.3f}，比例 {k:.3f}')


def backgrounds() -> None:
    for src, dst in (('bg_game3', 'chapter_1'), ('bg_home2', 'home'), *((f'chapter_{i}', f'chapter_{i}') for i in range(2, 7))):
        im = Image.open(RAW / f'{src}.png').convert('RGB')
        if im.size != (1024, 1536):
            im = im.resize((1024, 1536), Image.LANCZOS)
        (UI / 'bg').mkdir(parents=True, exist_ok=True)
        im.save(UI / f'bg/{dst}.jpg', quality=85, optimize=True)
        print(f'bg/{dst}.jpg  {im.size[0]}×{im.size[1]}')


# 收藏卡：大图 3 列 2 排、每格 512，这里按左到右、上到下写每一格是哪张卡（None = 这一格不用，另有重画的）
CARDS = {
    'cards_a2': ('c01', 'c02', 'c03', 'c11', None, 'c13'),
    'cards_b': ('c21', None, 'c23', None, 'c05', None),
    'cards_c': ('c14', None, 'c16', None, 'c25', 'c26'),
    'cards_d': ('c07', 'c08', 'c17', 'c18', 'c27', None),
    'cards_e': ('c09', 'c19', None, 'c10', 'c20', 'c30'),
    'cards_f': ('c24', 'c22', None, None, 'c04', 'c29'),
    'cards_g': ('c12', 'c06', None, None, None, 'c28'),
}


def cards() -> None:
    """30 张收藏卡的小鸟：360×360 透明底，居中，四边至少留 8"""
    CARD.mkdir(parents=True, exist_ok=True)

    def put(cid: str, p: np.ndarray) -> None:
        # 羽毛尖、飘带尖太细，反解完还带一点底色的粉：半透明的那一圈里红蓝都高过绿的，把矮的那路压到和绿一样
        sp = np.clip(np.minimum(p[..., 0], p[..., 2]) - p[..., 1], 0, 1) * (p[..., 3] < 0.97)
        p = p.copy()
        if cid == 'c21':
            p[371:386, 66:88, 3] *= p[371:386, 66:88, 3] > 0.4      # 猫头鹰左翅下面，原图底色就有一小块发白的
        red = p[..., 0] <= p[..., 2]
        p[..., 0] -= sp * red
        p[..., 2] -= sp * ~red
        to_img(canvas(fit(tight(p), 344, 344), 360, 360)).save(CARD / f'{cid}.png')

    for src, ids in CARDS.items():
        im = matte(src)
        xs = (0, 512, 1000, 1536)       # 第二、三列切在 1000：cards_b 里没用的那只，尾巴伸到了 1022
        for i, cid in enumerate(ids):
            if cid:
                c, y = i % 3, i // 3 * 512
                put(cid, crop(im, (xs[c], y, xs[c + 1], y + 512)))
    put('c15', matte('card_budgie'))
    print(f'card/  {len([c for ids in CARDS.values() for c in ids if c]) + 1} 张')


def boot() -> None:
    """加载页背景、英文 logo、应用图标（应用图标再跑 ./run.sh native-icons）"""
    BOOT.mkdir(parents=True, exist_ok=True)
    LOGO.mkdir(parents=True, exist_ok=True)
    bg = Image.open(RAW / 'boot_bg5.png').convert('RGB')
    bg.save(BOOT / 'bg.jpg', quality=85, optimize=True)
    print(f'boot/bg.jpg  {bg.size[0]}×{bg.size[1]}')
    art = fit(tight(matte('logo_b')), 896, 896)
    to_img(canvas(art, 900, art.shape[0] + 4)).save(BOOT / 'logo.png')
    print(f'boot/logo.png  900×{art.shape[0] + 4}')
    Image.open(RAW / 'icon_b.png').convert('RGB').resize((1024, 1024), Image.LANCZOS).save(LOGO / 'logo_1024.png', optimize=True)
    adaptive()


def adaptive() -> None:
    """安卓自适应图标的前景、背景，都按 108dp = 1024。系统把中间 72dp 按各家的形状（圆、圆角方、水滴）切出来，
    只有中间直径 66dp 的圆保证不被切到：前景整组的外接圆缩到 64dp（607），圆心对准画布中心"""
    a = tight(matte('icon_fg'))
    ys, xs = np.where(a[..., 3] > 0.5)
    p = np.stack([xs, ys], 1).astype(np.float64)
    c = p.mean(0)
    for i in range(4000):                                    # 最小外接圆：圆心一直往最远的那点挪，步子越来越小
        far = p[np.argmax(((p - c) ** 2).sum(1))]
        c += (far - c) / (i + 2)
    k = 607 / (2 * math.sqrt(((p - c) ** 2).sum(1).max()))
    s = scale(a, round(a.shape[1] * k), round(a.shape[0] * k))
    to_img(canvas(s, 1024, 1024, round(512 - c[0] * k), round(512 - c[1] * k))).save(LOGO / 'icon_fg_1024.png', optimize=True)
    bg = Image.open(RAW / 'icon_bg2.png').convert('RGB')
    bg = Image.blend(bg, bg.filter(ImageFilter.GaussianBlur(60)), 0.4)      # 光放淡一点，和应用图标的底一样柔
    bg.resize((1024, 1024), Image.LANCZOS).save(LOGO / 'icon_bg_1024.png', optimize=True)
    print(f'logo/icon_fg_1024.png、icon_bg_1024.png  前景缩到 {k:.3f}')


def main() -> None:
    bits()
    actors()
    mascot()
    home()
    icons()
    common()
    backgrounds()
    cards()
    boot()


if __name__ == '__main__':
    main()
