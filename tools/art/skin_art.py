#!/usr/bin/env python3
"""皮肤图：品红底的原图（仓库外的 batch1204，skin_*.png、block_*.png）抠成透明，缩成 720×600 的 top_*.png、444×408 的 block_*.png。
python3 tools/art/skin_art.py <原图目录>；之后跑 ./run.sh art-compress。方块的图去掉颜色（代码里染色）、亮度对齐 home_queue.png。"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parents[2] / 'client/assets/resources/ui/play/theme'


def cut(path):
    """品红越纯越透明；边上沾的品红按透明度扣掉"""
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.clip((np.minimum(r, b) - g) / 255, 0, 1)
    alpha = np.clip(1 - (m - 0.12) / 0.6, 0, 1)
    # 只去和四边连着的底（里面的粉紫色不动）
    from collections import deque
    h, w = m.shape
    bg = np.zeros((h, w), bool)
    soft = alpha < 0.98
    q = deque([(y, x) for y in range(h) for x in (0, w - 1) if soft[y, x]] + [(y, x) for x in range(w) for y in (0, h - 1) if soft[y, x]])
    for p in q:
        bg[p] = True
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and soft[ny, nx] and not bg[ny, nx]:
                bg[ny, nx] = True
                q.append((ny, nx))
    # 里面围住的纯品红（提手和屋顶之间）也是底
    bg |= m > 0.8
    alpha = np.where(bg, alpha, 1)
    # 离底 3 个像素以内的边去品红
    edge = np.zeros_like(bg)
    cur = bg.copy()
    for _ in range(3):
        n = cur.copy()
        n[1:] |= cur[:-1]; n[:-1] |= cur[1:]; n[:, 1:] |= cur[:, :-1]; n[:, :-1] |= cur[:, 1:]
        cur = n
    edge = cur
    spill = np.clip(np.minimum(r, b) - g, 0, None) * edge
    out = np.dstack([r - spill, g, b - spill, alpha * 255]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def place(im, w, h, box, foot=None):
    """内容等比放进 box（左、上、右、下），底边对齐"""
    c = im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
    bw, bh = box[2] - box[0], box[3] - box[1]
    k = min(bw / c.width, bh / c.height)
    c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)
    o = Image.new('RGBA', (w, h))
    o.alpha_composite(c, (round((box[0] + box[2]) / 2 - c.width / 2), round(box[3] - c.height)))
    return o


src = Path(sys.argv[1])
ref = Image.open(OUT / 'home_top.png').convert('RGBA').resize((720, 600))
hb = ref.getchannel('A').getbbox()
rb = cut(src / 'home_top_ref.png').getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
k = (hb[2] - hb[0]) / (rb[2] - rb[0])
print('home_top', hb, rb, k)
q = Image.open(OUT / 'home_queue.png').convert('RGBA')
qb = q.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
qa = np.asarray(q).astype(np.float32)
qm = qa[..., :3].mean(-1)
front = (qa[..., 3] > 250)
lum = np.median(qm[front])
print('home_queue', qb, lum)
for p in sorted(src.glob('skin_*.png')):
    im = cut(p)
    # 版式和底图一样：照底图 → home_top 的那一套缩放、平移，门和脚对得上
    o = Image.new('RGBA', (720, 600))
    big = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    o.paste(big, (round(hb[0] - rb[0] * k), round(hb[3] - rb[3] * k)))
    b = o.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    # 没照版式画（偏了、碰到边）的，按内容放：两边和脚对齐 home_top
    if abs(b[0] - hb[0]) > 8 or abs(b[2] - hb[2]) > 8 or abs(b[3] - hb[3]) > 8:
        o = place(im, 720, 600, (hb[0], 4, hb[2], hb[3]))
    im = o
    im.save(OUT / f'top_{p.stem[5:]}.png')
    print(p.stem, im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
for p in sorted(src.glob('block_*.png')):
    if p.stem in ('block_ref', 'block_src'):
        continue
    im = place(cut(p), 444, 408, qb)
    a = np.asarray(im).astype(np.float32)
    g = a[..., :3].mean(-1)
    on = a[..., 3] > 250
    g = np.clip(g * (lum / np.median(g[on])), 0, 255)
    Image.fromarray(np.dstack([g, g, g, a[..., 3]]).astype(np.uint8), 'RGBA').save(OUT / f'block_{p.stem[6:]}.png')
    print(p.stem, im.getchannel('A').getbbox())
