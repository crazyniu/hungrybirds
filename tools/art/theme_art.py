#!/usr/bin/env python3
"""局内造型（docs/13 3.1）进包：art/raw/hungrybirds/theme/ 里 Codex 出的原图（需求全文在 art/briefs/hungrybirds.md）→
client/assets/resources/ui/play/theme/：瓢虫三组帧图、下面的小蘑菇屋、上面的大蘑菇屋、工作位底盘、两张背景。
跑完会打印每张图里的坐标（门、数字、入口、脚底、抓点、草坡线），和 config/theme.json 对着改；再跑 ./run.sh art-compress。
抠图、缩放用 play_art.py 里的。
用法：python3 tools/art/theme_art.py [原图目录] [输出目录]        （要 numpy、pillow）
"""
import numpy as np
from PIL import Image, ImageFilter

from play_art import RAW, UI, bbox, canvas, crop, mask_filter, matte, over, save, scale, smooth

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


def darken(c: np.ndarray, k: float) -> np.ndarray:
    """深棕的头、腿、壳边再压深一点，和任何颜色的壳都分得开"""
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    m = blur(((r > g + 0.04) & (g > b - 0.02)) * (1 - smooth(0.55, 0.85, r)), 1.0)[..., None]
    out = c.copy()
    out[..., :3] = c[..., :3] * (1 - m + m * k)
    return out


def warm(c: np.ndarray, shell: bool = True) -> np.ndarray:
    """壳以外的地方（头、腿、眼睛的高光）都带上颜色：着色器按饱和度分，没有颜色的会跟着壳一起染"""
    k = np.ones(c.shape[:2] + (1,), np.float32)
    if shell:
        m = (sat(c) < 0.16) & (c[..., :3].mean(-1) > 0.45) & (c[..., 3] > 0.5)
        k = blur((~grow(shrink(grow(largest(m), 24), 24), 2)).astype(np.float32), 1.0)[..., None]
    out = c.copy()
    r = c[..., 0]
    dark = 1 - smooth(0.7, 0.9, r)      # 头上的高光是暖褐，眼睛是奶油
    tinted = np.dstack([r, np.minimum(c[..., 1], r - (0.06 + 0.08 * dark) * smooth(0.1, 0.4, r)), np.minimum(c[..., 2], r - 0.24 * smooth(0.1, 0.4, r))])
    out[..., :3] = c[..., :3] * (1 - k) + np.clip(tinted, 0, 1) * k
    return out


def mean(ims: list, weights: list) -> np.ndarray:
    """几张对齐的图按各自的权重平均（预乘 alpha）"""
    num = np.zeros_like(ims[0])
    den = np.zeros(ims[0].shape[:2], np.float32) + 1e-6
    for c, w in zip(ims, weights):
        num[..., :3] += c[..., :3] * (c[..., 3] * w)[..., None]
        num[..., 3] += c[..., 3] * w
        den += w
    a = num[..., 3] / den
    return np.dstack([num[..., :3] / np.maximum(num[..., 3], 1e-4)[..., None], a]).astype(np.float32)


def spread(c: np.ndarray, core: np.ndarray, into: np.ndarray, r: float = 5) -> np.ndarray:
    """把 core 里的颜色往 into 里抹开一点（垫在别的东西下面，接缝不露底）"""
    den = blur(core.astype(np.float32), r)
    rgb = np.dstack([blur(np.where(core, c[..., i], 0), r) for i in range(3)]) / np.maximum(den, 1e-4)[..., None]
    return np.dstack([rgb, ((den > 0.03) & into).astype(np.float32)]).astype(np.float32)


def cells(name: str) -> list:
    """2×2 的表切成四格"""
    a = matte(f'theme/{name}')
    h, w = a.shape[0] // 2, a.shape[1] // 2
    return [a[:h, :w], a[:h, w:w * 2], a[h:h * 2, :w], a[h:h * 2, w:w * 2]]


# ---------------------------------------------------------------- 小家伙：瓢虫

def flying(name: str) -> list:
    """飞、带着飞：四格里只有翅膀不同。身体取四格的平均（挨着翅膀的地方只用没有翅膀的那几格），翅膀垫在身体后面，所以四帧的身体一个像素都不差"""
    cs = cells(name)

    def winged(c):
        return (c[..., 2] > c[..., 0] + 0.10) & (c[..., 1] > c[..., 0] + 0.04) & (c[..., 3] > 0.02)

    body = mean(cs, [(~grow(winged(c), 5)).astype(np.float32) for c in cs])
    inside = grow(body[..., 3] > 0.5, 1)
    body = darken(neutral(warm(body), SHELL), HEAD)
    out = []
    for c in cs:
        w = c.copy()
        w[..., 3] = np.where(inside, 0, c[..., 3])
        core = winged(w)
        w[..., 3] *= grow(core, 4)
        w = over(spread(w, core, inside), w)
        w[..., 0] = np.minimum(w[..., 0], w[..., 2] - 0.23)     # 高光也带一点蓝，不会被染色
        out.append(over(w, body))
    return out


SHELL = 0.3         # 壳提亮的指数（越小越亮）
HEAD = 0.72


def critters() -> None:
    sets = {'fly': flying('fly'), 'carry': flying('carry')}
    # 两组用同一个框：整组（带翅膀）的外框占一帧的 96%
    bb = np.array([bbox(f, 0.05) for fs in sets.values() for f in fs])
    x0, y0, x1, y1 = bb[:, 0].min(), bb[:, 1].min(), bb[:, 2].max(), bb[:, 3].max()
    side = round(max(x1 - x0, y1 - y0) / 0.96)
    ox, oy = round((x0 + x1 - side) / 2), round((y0 + y1 - side) / 2)
    for n, fs in sets.items():
        for i, f in enumerate(fs):
            save(scale(crop(f, (ox, oy, ox + side, oy + side)), SIZE, SIZE), f'{DIR}/critter_{n}_{i}.png')
    # 抓点：脚底的中心
    c = sets['carry'][0]
    legs = c[..., 3] > 0.5
    foot = np.where(legs[:, legs.shape[1] // 4:legs.shape[1] * 3 // 4].any(1))[0].max()
    xs = np.where(legs[foot - 24:foot - 8].any(0))[0]
    print(f'  carry.hook ({(xs.min() + xs.max()) / 2 / side - ox / side:.3f}, {(foot - oy) / side:.3f})')

    # ---- 爬：俯视。身体（头、壳、壳边）取四格平均再左右对称；腿各用各的，垫在身体下面
    cs = cells('crawl')
    h, w = cs[0].shape[:2]
    xs = np.where((cs[0][..., 3] > 0.5).any(0))[0]
    cx = (xs.min() + xs.max() + 1) / 2
    shift = round(w / 2 - cx)
    cs = [np.roll(c, shift, 1) for c in cs]
    solid = [shrink(c[..., 3] > 0.5, 25) for c in cs]
    disc = grow(np.logical_and.reduce(solid), 25)
    disc |= disc[:, ::-1]
    edge = blur(disc.astype(np.float32), 1.2)
    body = mean(cs, [np.ones((h, w), np.float32)] * 4)
    body = mean([body, body[:, ::-1]], [np.ones((h, w), np.float32)] * 2)
    body[..., 3] *= edge
    body = darken(neutral(warm(body), SHELL), HEAD)
    inner = shrink(disc, 2)

    def step(c):
        legs = warm(c, shell=False)
        legs[..., 3] = np.where(inner, 0, c[..., 3])
        core = (legs[..., 3] > 0.9)
        legs = over(spread(legs, core, inner), legs)
        return over(darken(legs, HEAD), body)

    still, reach = step(cs[0]), step(cs[1])
    frames = [still, reach, still, reach[:, ::-1]]
    bb = np.array([bbox(f, 0.05) for f in frames])
    x0, y0, x1, y1 = bb[:, 0].min(), bb[:, 1].min(), bb[:, 2].max(), bb[:, 3].max()
    side = round(max(x1 - x0, y1 - y0) / 0.96)
    ox, oy = round(w / 2 - side / 2), round((y0 + y1 - side) / 2)
    for i, f in enumerate(frames):
        save(scale(crop(f, (ox, oy, ox + side, oy + side)), SIZE, SIZE), f'{DIR}/critter_crawl_{i}.png')


# ---------------------------------------------------------------- 家、底盘

def homes() -> None:
    # ---- 下面的家：帽、门是没有颜色的大块，其余（菌杆、斑点、门把手）有颜色
    m = matte('theme/home_queue')
    gray = largest((sat(m) < 0.16) & (m[..., 3] > 0.5))
    x0, y0, x1, y1 = bbox(m)
    cap = grow(shrink(gray, 2), 4) & (m[..., 3] > 0)
    door = (sat(m) < 0.14) & (m[..., 3] > 0.5) & ~grow(cap, 6)
    door = largest(door)
    ys, xs = np.where(door)
    dx0, dx1, dy0, dy1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    gray_all = cap | grow(door, 1)
    # 菌杆、斑点上的高光也要带颜色，不然会被染
    warm = (m[..., 3] > 0.5) & ~grow(gray_all, 2)
    m[..., 2] = np.where(warm, np.minimum(m[..., 2], m[..., 0] - 0.22), m[..., 2])
    m[..., 1] = np.where(warm, np.minimum(m[..., 1], m[..., 0] - 0.05), m[..., 1])
    m = neutral(m, 0.5, gray_all)
    k = 408 / (x1 - x0)
    im = scale(crop(m, (x0, y0, x1, y1)), 408, round((y1 - y0) * k))
    top = 390 - im.shape[0]
    save(canvas(im, 444, 408, 18, top), f'{DIR}/home_queue.png')
    capb = np.where(gray[:, (x0 + x1) // 2])[0]
    capb = capb[capb < dy0 - 4]
    print(f'  home：帽在 x 正中从 y {top + (capb.min() - y0) * k:.0f} 到 {top + (capb.max() - y0) * k:.0f}，num 圆心 y {(top + ((capb.min() + capb.max()) / 2 - y0) * k) / 408:.3f}；'
          f'门 ({(18 + ((dx0 + dx1) / 2 - x0) * k) / 444:.3f}, {(top + ((dy0 + dy1) / 2 - y0) * k) / 408:.3f}) {(dx1 - dx0) * k:.0f}×{(dy1 - dy0) * k:.0f}，foot {390 / 408:.3f}')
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
    # ---- 工作位的底盘
    m = matte('theme/slot')
    x0, y0, x1, y1 = bbox(m)
    k = min(364 / (x1 - x0), 176 / (y1 - y0))
    w, h = round((x1 - x0) * k), round((y1 - y0) * k)
    save(canvas(scale(crop(m, (x0, y0, x1, y1)), w, h), 372, 180), f'{DIR}/slot.png')
    print(f'  slot：{w}×{h}')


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
            # 作图工具出不了 6:13 这么长的：最上面那条天、草坡下面到花丛上面那片草地都只有渐变，拉长到够
            a = rows(a, [(0, 0), (56, 56 + RIDGE - r), (r, RIDGE), (r + HILL, RIDGE + HILL), (a.shape[0] - FLOWERS, h - FLOWERS), (a.shape[0], h)])
            r = RIDGE
        # 一点点噪点：浅渐变压成 JPEG 不起条纹
        a = a + np.random.default_rng(1).uniform(-0.5, 0.5, a.shape[:2] + (1,)).astype(np.float32)
        out = UI / f'{DIR}/play_bg{"" if name == "tall" else "_wide"}.jpg'
        Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8)).save(out, quality=88, optimize=True)
        print(f'{out.name}  {a.shape[1]}×{a.shape[0]}，{out.stat().st_size // 1024} KB，ridge {r} / {h} = {r / h:.4f}')


RIDGE = 590         # 竖屏那张的草坡线放在第几行
HILL = 175          # 草坡线往下多少行里还有坡的边（两边比中间低）
FLOWERS = 370       # 底下的花丛占多少行


def main() -> None:
    critters()
    homes()
    backgrounds()


if __name__ == '__main__':
    main()
