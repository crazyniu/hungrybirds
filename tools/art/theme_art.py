#!/usr/bin/env python3
"""局内造型（docs/13 3.1）进包：art/raw/hungrybirds/theme/ 里 Codex 出的原图（需求全文在 art/briefs/hungrybirds.md）→
client/assets/resources/ui/play/theme/：小鸟四帧、机关的道具、下面的小蘑菇屋、上面的大蘑菇屋、工作位底盘、两张背景。
跑完会打印每张图里的坐标（门、数字、入口、脚底、抓点、草坡线），和 config/theme.json 对着改；再跑 ./run.sh art-compress。
抠图、缩放用 play_art.py 里的。
用法：python3 tools/art/theme_art.py [原图目录] [输出目录]        （要 numpy、pillow）
"""
import numpy as np
from PIL import Image, ImageFilter

from play_art import RAW, UI, bbox, canvas, crop, fit, mask_filter, matte, over, save, scale, smooth, tight

DIR = 'play/theme'
SIZE = 192          # 小家伙一帧的边长


# ---------------------------------------------------------------- 颜色

def sat(c: np.ndarray) -> np.ndarray:
    return c[..., :3].max(-1) - c[..., :3].min(-1)


def grow(m: np.ndarray, n: int) -> np.ndarray:
    return mask_filter(m, ImageFilter.MaxFilter(2 * n + 1))


def shrink(m: np.ndarray, n: int) -> np.ndarray:
    return mask_filter(m, ImageFilter.MinFilter(2 * n + 1))


def blur(x: np.ndarray, r: float) -> np.ndarray:
    """高斯模糊（挪着加，比逐行卷积快）"""
    n = max(1, round(3 * r))
    k = np.exp(-0.5 * (np.arange(-n, n + 1) / r) ** 2)
    k = (k / k.sum()).astype(np.float32)
    for ax in (0, 1):
        pad = [(0, 0), (0, 0)]
        pad[ax] = (n, n)
        p = np.pad(x.astype(np.float32), pad, mode='edge')
        m = x.shape[ax]
        x = sum(w * np.take(p, np.arange(i, i + m), axis=ax) for i, w in enumerate(k))
    return x


def parts(m: np.ndarray) -> list:
    """连成一片的各是哪些（每片是一串 (行, 起, 止)），大的在前"""
    root: list = []

    def find(i: int) -> int:
        while root[i] != i:
            root[i] = root[root[i]]
            i = root[i]
        return i

    runs: list = []
    prev: list = []
    for y in range(m.shape[0]):
        d = np.flatnonzero(np.diff(np.concatenate([[0], m[y].astype(np.int8), [0]])))
        cur = []
        for a, b in zip(d[::2], d[1::2]):
            i = len(runs)
            runs.append((y, int(a), int(b)))
            root.append(i)
            for j in prev:
                if runs[j][1] < b and a < runs[j][2]:
                    root[find(j)] = find(i)
            cur.append(i)
        prev = cur
    out: dict = {}
    for i, r in enumerate(runs):
        out.setdefault(find(i), []).append(r)
    return sorted(out.values(), key=lambda rs: -sum(b - a for _, a, b in rs))


def paint(rs: list, shape: tuple) -> np.ndarray:
    out = np.zeros(shape, bool)
    for y, a, b in rs:
        out[y, a:b] = True
    return out


def largest(m: np.ndarray) -> np.ndarray:
    return paint(parts(m)[0], m.shape)


def neutral(c: np.ndarray, gamma: float, where: np.ndarray | None = None) -> np.ndarray:
    """要染色的地方：去掉残留的颜色，亮的再提亮一点（黑点、深色不动）"""
    lum = c[..., :3].mean(-1)
    k = 1 - smooth(0.09, 0.16, sat(c)) if where is None else blur(where.astype(np.float32), 1.0)
    up = lum + (np.clip(lum, 0, 1) ** gamma - lum) * smooth(0.25, 0.55, lum)
    out = c.copy()
    out[..., :3] = c[..., :3] * (1 - k[..., None]) + up[..., None] * k[..., None]
    return out


def cells(name: str) -> list:
    """2×2 的表切成四格"""
    a = matte(f'theme/{name}')
    h, w = a.shape[0] // 2, a.shape[1] // 2
    return [a[:h, :w], a[:h, w:w * 2], a[h:h * 2, :w], a[h:h * 2, w:w * 2]]


# ---------------------------------------------------------------- 小家伙：小鸟

def lift(g: np.ndarray) -> np.ndarray:
    u = np.clip(g, 0, 1) ** 0.62
    return np.where(g > 0.35, u + (1 - u) * 0.25, g)


def fuzz(g: np.ndarray, on: np.ndarray, k: float, r: float = 9.0) -> np.ndarray:
    """绒的纹路加重 k 倍：缩到一百多像素还看得出是布，不是光面"""
    on = on.astype(np.float32)
    low = blur(g * on, r) / np.maximum(blur(on, r), 1e-3)
    return np.clip(g + (g - low) * k * on, 0, 1)


def critters() -> None:
    """四帧（翅膀上、平、下、平）：灰的身体、翅膀由着色器染成方块颜色，嘴、肚皮、脚、眼圈有颜色不染。四帧一个框，外框占一帧的 96%"""
    fs = cells('bird_fly')
    for f in fs:
        # 灰的一律没有颜色（出图会带一点冷暖），提亮一点：毛绒的灰比光面的暗一级，染出来会发闷
        g = f[..., :3].mean(-1)
        m = (1 - smooth(0.06, 0.14, sat(f)))[..., None]
        wool = (m[..., 0] > 0.5) & (g > 0.4) & (f[..., 3] > 0.5)
        dark = ((1 - smooth(0.3, 0.42, g)) * (f[..., 3] > 0.5))[..., None]      # 黑眼珠：留一点褐，不跟着身子染
        g = fuzz(lift(g), wool, 1.5)[..., None]
        f[..., :3] = np.clip(f[..., :3] * (1 - m) + g * m, 0, 1)
        f[..., :3] = f[..., :3] * (1 - dark * m) + np.array([0.27, 0.05, 0.03], np.float32) * dark * m
    bb = np.array([bbox(f, 0.05) for f in fs])
    x0, y0, x1, y1 = bb[:, 0].min(), bb[:, 1].min(), bb[:, 2].max(), bb[:, 3].max()
    side = round(max(x1 - x0, y1 - y0) / 0.96)
    ox, oy = round((x0 + x1 - side) / 2), round((y0 + y1 - side) / 2)
    for i, f in enumerate(fs):
        save(scale(crop(f, (ox, oy, ox + side, oy + side)), SIZE, SIZE), f'{DIR}/critter_fly_{i}.png')
    # 爪子：橙的那两只脚的中心、脚底
    c = fs[0]
    feet = (c[..., 0] > 0.8) & (c[..., 2] < 0.35) & (c[..., 3] > 0.5) & (np.mgrid[0:c.shape[0], 0:c.shape[1]][0] > c.shape[0] * 0.8)
    ys, xs = np.where(feet)
    print(f'  hook ({((xs.min() + xs.max()) / 2 - ox) / side:.3f}, {(ys.max() - oy) / side:.3f})')


# ---------------------------------------------------------------- 机关的道具（docs/13）

MECHS = ('key', 'lock', 'hollow', 'cloth', 'snow', 'cage', 'ice')


def mechs() -> None:
    """3×3 的表：钥匙、锁箱、树洞、盖布的家、雪帽、竹笼、冰晶（后两格不用）"""
    a = matte('theme/mech')
    k = a.shape[0] // 3
    box = {'cloth': (444, 408), 'snow': (384, 264), 'cage': (336, 372), 'ice': (276, 276)}
    for i, n in enumerate(MECHS):
        r, c = divmod(i, 3)
        t = tight(crop(a, (c * k, r * k, c * k + k, r * k + k)), 2)
        if n == 'hollow':
            # 洞画成了底色：补一块深褐，上沿最暗（洞里的影子）
            yy, xx = np.mgrid[0:t.shape[0], 0:t.shape[1]]
            hole = largest((t[..., 3] < 0.6) & (abs(xx / t.shape[1] - 0.5) < 0.24) & (abs(yy / t.shape[0] - 0.58) < 0.3))
            ys = np.where(hole)[0]
            v = np.clip((yy - ys.min()) / (ys.max() - ys.min()), 0, 1)[..., None]
            deep = np.dstack([np.full(t.shape[:2], 1.0)] * 4).astype(np.float32)
            deep[..., :3] = np.array([0.2, 0.09, 0.04]) * (1 - v) + np.array([0.36, 0.18, 0.09]) * v
            deep[..., 3] = grow(hole, 4)
            t = over(deep, t)
        if n == 'cloth':
            # 和家的图一样大：四边留出描边，脚底对齐
            f = fit(t, 408, 372)
            save(canvas(f, 444, 408, (444 - f.shape[1]) // 2, 390 - f.shape[0]), f'{DIR}/mech_{n}.png')
            continue
        w, h = box.get(n, (330, 330))
        f = fit(t, w, h)
        save(canvas(f, w, h), f'{DIR}/mech_{n}.png')


# ---------------------------------------------------------------- 家、底盘

def nests() -> None:
    """鸟窝两张（一样大、窝在同一个位置）：排队的是一窝蛋 home_queue，上了工作位破壳的 home_hatch。
    窝、小鸟是没有颜色的灰（染成方块的颜色）；蛋、蛋壳是自然的奶白色，正面写数字的牌子是奶油色，嘴橙色，都不染
    （主人 2026-12-01 晚：窝按颜色染、蛋统一颜色，蛋不要像上了色的）"""
    ms = {n: matte(f'theme/nest_{n}') for n in ('eggs', 'hatch')}
    bb = {n: bbox(m) for n, m in ms.items()}
    # 两张的窝缩成一样宽（出图时大小会差一点；最宽的地方就是窝），高的那张（破壳的）顶到上边
    wide = min(408, 372 / max((b[3] - b[1]) / (b[2] - b[0]) for b in bb.values()))
    for n, m in ms.items():
        x0, y0, x1, y1 = bb[n]
        k = wide / (x1 - x0)
        lum = m[..., :3].mean(-1)
        # 蛋是奶白色的（不染）：亮的地方彩度不够会被当成灰的染上颜色，把暖色的浅处补到够（r − b 至少 0.24 × 最亮的通道）
        r_, g_, b_ = m[..., 0], m[..., 1], m[..., 2]
        warm = (r_ - b_ > 0.045) & (r_ >= g_) & (g_ >= b_) & (m[..., 3] > 0.5) & (lum > 0.45)
        need = np.clip(0.26 * r_ - (r_ - b_), 0, 1) * warm
        m[..., 2] = b_ - need
        m[..., 1] = g_ - need * 0.42
        gray = (sat(m) < 0.14) & (m[..., 3] > 0.5) & (lum > 0.38) & ~warm
        gray = grow(shrink(gray, 2), 2) | gray
        dark = (lum < 0.3) & (m[..., 3] > 0.5) & (sat(m) < 0.2)
        # 眼睛里的亮点带上奶油色，不然会跟着染
        glint = gray & grow(dark, 9) & ~largest(gray)
        m[..., :3] = np.where(glint[..., None], np.array([1.0, 0.93, 0.76], np.float32), m[..., :3])
        gray &= ~glint
        m = neutral(m, 0.5, gray)
        w, h = round((x1 - x0) * k), round((y1 - y0) * k)
        im = scale(crop(m, (x0, y0, x1, y1)), w, h)
        left, top = (444 - w) // 2, 390 - h
        save(canvas(im, 444, 408, left, top), f'{DIR}/home_{"queue" if n == "eggs" else "hatch"}.png')
        # 窝正面那块素的（写数字）：窝底往上约 0.23 个窝宽；小鸟的头（从这里飞出来）：这张图灰的那一片的正中
        ys, xs = np.where(largest(gray))
        print(f'  nest_{n}：{w}×{h}，左上 ({left}, {top})；num ({(left + w / 2) / 444:.3f}, {(390 - 0.23 * w) / 408:.3f})；'
              f'灰的正中 ({(left + (xs.mean() - x0) * k) / 444:.3f}, {(top + (ys.mean() - y0) * k) / 408:.3f})，foot {390 / 408:.3f}')


def mechs2() -> None:
    """第二批机关的道具（原图 theme/mech2：3×2 一张）：核桃、百叶窗、啄木鸟、鹦鹉、绳结、果壳，各 330×330"""
    a = matte('theme/mech2')
    x0, y0, x1, y1 = bbox(a)
    names = ['walnut', 'shutter', 'pecker', 'parrot', 'knot', 'shell']
    for i, n in enumerate(names):
        cx0 = x0 + (x1 - x0) * (i % 3) // 3
        cx1 = x0 + (x1 - x0) * (i % 3 + 1) // 3
        cy0 = y0 + (y1 - y0) * (i // 3) // 2
        cy1 = y0 + (y1 - y0) * (i // 3 + 1) // 2
        f = fit(tight(crop(a, (cx0, cy0, cx1, cy1))), 318, 318)
        save(canvas(f, 330, 330), f'{DIR}/mech_{n}.png')


def mechs3() -> None:
    """第三批（原图 theme/mech3：3×2 一张）：蒙布（换掉旧的，大小、脚底照旧）、泥、竹卷帘、玻璃、金果、双色箱"""
    a = matte('theme/mech3')
    k = a.shape[1] // 3
    h2 = a.shape[0] // 2
    for i, n in enumerate(['cloth', 'mud', 'gate', 'glass', 'gold', 'twin']):
        r, c = divmod(i, 3)
        t = tight(crop(a, (c * k, r * h2, c * k + k, r * h2 + h2)))
        if n == 'cloth':
            f = fit(t, 372, 340)
            save(canvas(f, 444, 408, (444 - f.shape[1]) // 2, 390 - f.shape[0]), f'{DIR}/mech_{n}.png')
            continue
        f = fit(t, 318, 318)
        save(canvas(f, 330, 330), f'{DIR}/mech_{n}.png')


SKINS = ('sakura', 'starry', 'winter', 'pumpkin', 'candy', 'ocean', 'rainbow', 'royal')


def tops() -> None:
    """上面的家的皮肤（原图 theme/skin_*：和 home_top 的原图同一个版式），门洞、脚底和原来那张对齐，所以坐标共用 theme.json 的 top"""
    for n in SKINS:
        if not (RAW / f'theme/skin_{n}.png').exists():
            continue
        m = matte(f'theme/skin_{n}')
        # 台阶的底边、左右两边的草是对齐的：按一样的倍数缩、一样的位置放
        k = 708 / 1248
        x0, y0, x1, y1 = bbox(m)
        w, h = round((x1 - x0) * k), round((y1 - y0) * k)
        ox, oy = round(6 + (x0 - 62) * k), 596 - round((1056 - y0) * k)
        save(canvas(scale(crop(m, (x0, y0, x1, y1)), w, h), 720, 600, max(0, ox), max(0, oy)), f'{DIR}/top_{n}.png')


# 糖果方块的灰怎么存（home.effect 照这个解）：图里 SHINE_AT 以下是「颜色 × 明暗」，以上是往白里掺（高光、朝上的顶面）
SHINE_AT = 2 / 3
FRONT = 0.965       # 正面正中染出来是原色的几成
TOP_POW = 1.55      # 顶面掺白的曲线：大了顶面更接近原色，高光不变


def candy(im: np.ndarray) -> tuple:
    """灰按 SHINE_AT 分两段存：正面正中（下半截的中间）的灰当原色的 FRONT 成，比它暗的乘颜色，比它亮的往白里掺"""
    h, w = im.shape[:2]
    g = im[..., :3].mean(-1)
    solid = im[..., 3] > 0.9
    mid = np.zeros_like(solid)
    mid[int(h * 0.5):int(h * 0.75), int(w * 0.25):int(w * 0.75)] = True
    full = float(np.median(g[mid & solid])) / FRONT
    body = np.clip(g / full, 0, 1) * SHINE_AT
    white = np.clip((g - full) / (1 - full), 0, 1) ** TOP_POW
    out = im.copy()
    out[..., :3] = np.where(g < full, body, SHINE_AT + (1 - SHINE_AT) * white)[..., None]
    return out, g, full


BLOCK_W = 400       # 方块在 444×408 的图里多宽；脚底在第 396 行
BLOCK_SKINS = ('pot', 'barrel', 'cup', 'gift', 'egg', 'cloud', 'jelly', 'crown', 'gem')


def block() -> None:
    """排队的、工作位上的「家」：一块糖果质感的立体方块（主人 2026-12-05：没有立体感，改糖果风）。
    整块没有颜色（代码染成方块的颜色），顶上一个洞，小鸟从那儿飞出来。home_queue、home_hatch 用同一张。
    只乘颜色的话最亮也只到原色，顶面亮不过正面、高光出不来；所以灰分两段存，见 SHINE_AT。"""
    m = matte('theme/block')
    x0, y0, x1, y1 = bbox(m)
    w = BLOCK_W
    h = round((y1 - y0) * w / (x1 - x0))
    im, g, full = candy(scale(crop(m, (x0, y0, x1, y1)), w, h))
    solid = im[..., 3] > 0.9
    left, top = (444 - w) // 2, 396 - h
    for name in ('queue', 'hatch'):
        save(canvas(im, 444, 408, left, top), f'{DIR}/home_{name}.png')
    # 顶上的洞：上面三成里最暗的那一片；数字写在高光那道弧下面的正面正中
    hole = (g < full * 0.72) & solid
    hole[int(h * 0.3):] = False
    hole[:, :int(w * 0.25)] = False
    hole[:, int(w * 0.75):] = False
    ys, xs = np.where(hole)
    print(f'  block：{w}×{h}，左上 ({left}, {top})；原色 = 原图的 {full:.3f}，gain {1 / SHINE_AT:.2f}；num ({(left + w / 2) / 444:.3f}, {(top + h * 0.64) / 408:.3f})；door ({(left + xs.mean()) / 444:.3f}, {(top + ys.mean()) / 408:.3f})，foot {396 / 408:.3f}')
    block_skins(h)


def block_skins(cube_h: int) -> None:
    """方块皮肤（原图 theme/block_<皮肤>.png，糖果釉面、和 block 一样的灰）：放进方块占的那个框（宽 BLOCK_W、高 cube_h、脚底第 396 行），
    灰照 block 分两段存，所以着色器、gain、shine 和默认方块共用；数字、小鸟出口也用 theme.json home 的"""
    for n in BLOCK_SKINS:
        if not (RAW / f'theme/block_{n}.png').exists():
            continue
        m = matte(f'theme/block_{n}')
        x0, y0, x1, y1 = bbox(m)
        k = min(BLOCK_W / (x1 - x0), cube_h / (y1 - y0))
        w, h = round((x1 - x0) * k), round((y1 - y0) * k)
        im, _, full = candy(scale(crop(m, (x0, y0, x1, y1)), w, h))
        save(canvas(im, 444, 408, (444 - w) // 2, 396 - h), f'{DIR}/block_{n}.png')
        print(f'  block_{n}：{w}×{h}，原色 = 原图的 {full:.3f}')


def homes() -> None:
    block()
    # ---- 上面的家：脚下的草接在背景的草坡上
    m = matte('theme/home_top')
    x0, y0, x1, y1 = bbox(m)
    k = min(708 / (x1 - x0), 592 / (y1 - y0))
    w, h = round((x1 - x0) * k), round((y1 - y0) * k)
    ox, oy = (720 - w) // 2, 596 - h
    save(canvas(scale(crop(m, (x0, y0, x1, y1)), w, h), 720, 600, ox, oy), f'{DIR}/home_top.png')
    # 入口：门洞里那片黄光
    r, g, b = m[..., 0], m[..., 1], m[..., 2]
    mid = np.zeros(m.shape[:2], bool)
    mid[:, (x0 + x1) // 2 - (x1 - x0) // 6:(x0 + x1) // 2 + (x1 - x0) // 6] = True
    glow = largest((r > 0.85) & (g > 0.55) & (b < 0.45) & (r - b > 0.5) & mid & (m[..., 3] > 0.9))
    ys, xs = np.where(glow)
    print(f'  top：{w}×{h}，门洞 x {(ox + (xs.min() - x0) * k):.0f}–{(ox + (xs.max() - x0) * k):.0f}、y {(oy + (ys.min() - y0) * k):.0f}–{(oy + (ys.max() - y0) * k):.0f}，图底 {(oy + h)}')
    slot()


def slot() -> None:
    """工作位的底盘：和方块一套的奶白釉面（主人 2026-12-05：下面这一块整体不搭）。道具栏是底座的样式，不动"""
    m = matte('theme/slot')
    x0, y0, x1, y1 = bbox(m)
    k = min(364 / (x1 - x0), 176 / (y1 - y0))
    w, h = round((x1 - x0) * k), round((y1 - y0) * k)
    save(canvas(scale(crop(m, (x0, y0, x1, y1)), w, h), 372, 180), f'{DIR}/slot.png')
    print(f'  slot：{w}×{h}')


# ---------------------------------------------------------------- 方块的面

TILE = 128          # 一个面的贴图边长；四个拼成 2×2


def cube() -> None:
    """毛绒方块一个面的贴图（docs/04 10.2）：四个样子拼成 256×256 的灰度图，着色器乘方块的颜色。
    正中是 FACE_MID（= 方块原色），往边上暗下去，四边和圆角外面是块和块之间的深缝"""
    a = np.asarray(Image.open(RAW / 'theme/face.png').convert('L')).astype(np.float32) / 255
    h, w = a.shape
    out = np.zeros((TILE * 2, TILE * 2), np.float32)
    for i in range(4):
        r, c = divmod(i, 2)
        q = a[r * h // 2:(r + 1) * h // 2, c * w // 2:(c + 1) * w // 2]
        ys, xs = np.where(q > 0.5)
        x0, x1, y0, y1 = np.percentile(xs, 0.3), np.percentile(xs, 99.7), np.percentile(ys, 0.3), np.percentile(ys, 99.7)
        # 垫子占一面的 CUSHION 成，四周是深缝（两块之间的缝 = 两边的加起来）
        side = max(x1 - x0, y1 - y0) / CUSHION
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        box = (round(cx - side / 2), round(cy - side / 2), round(cx + side / 2), round(cy + side / 2))
        big = np.asarray(Image.fromarray((q * 255).astype(np.uint8)).crop(box).resize((TILE * 4, TILE * 4), Image.LANCZOS)).astype(np.float32) / 255
        # 出图的光不匀（一边亮一边暗）：大块的明暗去掉，只留垫子的鼓和绒
        yy, xx = np.mgrid[0:TILE * 4, 0:TILE * 4] / (TILE * 4 - 1) * 2 - 1
        inner = (abs(xx) < 0.55) & (abs(yy) < 0.55)
        k = np.linalg.lstsq(np.stack([xx[inner], yy[inner], np.ones(inner.sum())], 1), big[inner], rcond=None)[0]
        big = big - (k[0] * xx + k[1] * yy) * (big > 0.4)
        mid = np.median(big[inner])
        gap = np.percentile(big, 1)
        v = np.clip((big - gap) / (mid - gap), 0, 1.6)
        # 鼓得再明显一点（缩到一二十个像素还看得出一块一块），绒的纹路加重
        # 垫子的边抹软（不要一圈硬线），绒的细纹照原样加重
        low = blur(v, 8)
        wide = blur(v, 30)
        v = np.clip(np.clip(wide * 1.04, 0, 1) ** BULGE + (v - low) * FUZZ, 0, 1 / FACE_MID)
        t = np.asarray(Image.fromarray((v * FACE_MID * 255).astype(np.uint8)).resize((TILE, TILE), Image.LANCZOS)).astype(np.float32) / 255
        out[r * TILE:(r + 1) * TILE, c * TILE:(c + 1) * TILE] = t
    path = UI / f'{DIR}/cube.png'
    Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8), 'L').save(path, optimize=True)
    print(f'{DIR}/cube.png  {TILE * 2}×{TILE * 2}，{path.stat().st_size // 1024} KB')


FACE_MID = 0.8      # 贴图里多亮算「原色」（上面留两成给发亮的绒尖）
CUSHION = 0.94
BULGE = 1.3
FUZZ = 2.4


# ---------------------------------------------------------------- 背景

def rows(a: np.ndarray, pts: list) -> np.ndarray:
    """竖着按折线重排：pts = [(原图第几行, 新图第几行), …]。有东西的地方一行对一行，只拉长没有东西的渐变"""
    src, dst = zip(*pts)
    y = np.interp(np.arange(dst[-1]) + 0.5, dst, src) - 0.5
    i = np.clip(np.floor(y).astype(int), 0, a.shape[0] - 2)
    f = np.clip(y - i, 0, 1).astype(np.float32)[:, None, None]
    return a[i] * (1 - f) + a[i + 1] * f


def ridge(a: np.ndarray) -> int:
    """草坡线：x 正中那一条里从天（蓝比绿多）变成草（绿比蓝多）的那一行"""
    w = a.shape[1]
    c = a[:, w // 2 - w // 40:w // 2 + w // 40].mean(1)
    return int(np.argmax(c[:, 1] > c[:, 2] + 4))


def backgrounds() -> None:
    for name, w, h in (('tall', 1440, 3120), ('wide', 1920, 2560)):
        im = Image.open(RAW / f'theme/bg_{name}.png').convert('RGB')
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6, 60, 2))
        a = np.asarray(im).astype(np.float32)
        r = ridge(a)
        if name == 'tall':
            # 作图工具出不了 6:13 这么长的：最上面那条天、草坡下面那片草地都只有渐变，拉长到够
            a = rows(a, [(0, 0), (56, 56 + RIDGE - r), (r, RIDGE), (r + HILL, RIDGE + HILL), (a.shape[0] - FOOT, h - FOOT), (a.shape[0], h)])
            r = RIDGE
        # 一点点噪点：浅渐变压成 JPEG 不起条纹
        a = a + np.random.default_rng(1).uniform(-0.5, 0.5, a.shape[:2] + (1,)).astype(np.float32)
        out = UI / f'{DIR}/play_bg{"" if name == "tall" else "_wide"}.jpg'
        Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8)).save(out, quality=88, optimize=True)
        print(f'{out.name}  {a.shape[1]}×{a.shape[0]}，{out.stat().st_size // 1024} KB，ridge {r} / {h} = {r / h:.4f}')


RIDGE = 590         # 竖屏那张的草坡线放在第几行
HILL = 175          # 草坡线往下多少行里还有坡的边（两边比中间低）
FOOT = 370          # 最底下多少行不拉


def main() -> None:
    critters()
    mechs()
    mechs2()
    mechs3()
    homes()
    tops()
    cube()
    backgrounds()


if __name__ == '__main__':
    main()
