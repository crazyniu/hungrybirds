#!/usr/bin/env python3
"""鸟笼皮肤的定位稿：按 480×480 的约定坐标（docs/13「鸟笼皮肤」）画一张平涂的空笼，当 Codex 出图的第一张参考图。
六套皮肤都照它画，挂环、门洞、横杆、底盘才落在同一个位置；画法见 art/briefs/hungrybirds.md 的 cage_*。
用法：python3 tools/art/cage_layout.py        写 art/raw/hungrybirds/cage_layout.png（1254×1254，品红底）"""
import math
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / 'art/raw/hungrybirds/cage_layout.png'
K = 8
KEY, GOLD, DARK, LIGHT, BROWN, LEAF = '#FF00FF', '#F2BE5C', '#D9963A', '#FFDB85', '#A86A34', '#7CC62F'
im = Image.new('RGB', (480 * K, 480 * K), KEY)
d = ImageDraw.Draw(im)


def p(*a):
    return [v * K for v in a]


def rr(x0, y0, x1, y1, r, c):
    d.rounded_rectangle(p(x0, y0, x1, y1), r * K, fill=c)


def poly(pts, c):
    d.polygon([(x * K, y * K) for x, y in pts], fill=c)


def bow(x0, x1, y0, y1, th, c):
    """半椭圆的弯条：从 (x0, y1) 经顶上 y0 到 (x1, y1)"""
    for i in range(201):
        t = math.pi * i / 200
        x, y = (x0 + x1) / 2 - (x1 - x0) / 2 * math.cos(t), y1 - (y1 - y0) * math.sin(t)
        d.ellipse(p(x - th / 2, y - th / 2, x + th / 2, y + th / 2), fill=c)


def arch(x0, x1, top, bottom, c, ry=78):
    pts = [(x0, bottom)]
    for i in range(201):
        t = math.pi * i / 200
        pts.append(((x0 + x1) / 2 - (x1 - x0) / 2 * math.cos(t), top + ry - ry * math.sin(t)))
    poly(pts + [(x1, bottom)], c)


# 穹顶、竖栅条、腰箍
bow(50, 430, 84, 172, 17, GOLD)
bow(140, 340, 82, 172, 17, DARK)
rr(231.5, 78, 248.5, 172, 8, GOLD)
for x in (46, 84, 396, 434):
    rr(x - 8, 170, x + 8, 382, 6, GOLD)
rr(30, 158, 450, 186, 14, DARK)
# 门框和门洞（x 119–361，y 186–368）、横杆
arch(102, 378, 168, 378, LIGHT)
arch(119, 361, 186, 368, KEY)
rr(112, 343, 368, 358, 7, BROWN)
# 底盘
poly(((20, 378), (26, 366), (454, 366), (460, 378), (458, 402), (438, 452), (424, 468), (56, 468), (42, 452), (22, 402)), DARK)
rr(20, 364, 460, 386, 11, GOLD)
# 敞开的门扇（在右边，斜着）和两个合页
poly(((380, 212), (392, 196), (420, 188), (448, 194), (464, 214), (466, 390), (462, 396), (380, 372)), LIGHT)
poly(((393, 218), (404, 208), (422, 203), (440, 207), (452, 220), (453, 378), (393, 360)), KEY)
for box in ((390, 262, 456, 268), (390, 314, 456, 324)):
    d.line(p(*box), fill=LIGHT, width=11 * K)
for y in (232, 340):
    rr(370, y, 382, y + 24, 5, DARK)
# 挂环（顶 y=10）、两片叶子、圆钮
d.ellipse(p(213, 10, 267, 64), fill=GOLD)
d.ellipse(p(226, 23, 254, 51), fill=KEY)
d.ellipse(p(196, 62, 236, 80), fill=LEAF)
d.ellipse(p(244, 62, 284, 80), fill=LEAF)
d.ellipse(p(228, 58, 252, 82), fill=DARK)
OUT.parent.mkdir(parents=True, exist_ok=True)
im.resize((1254, 1254), Image.LANCZOS).save(OUT)
print(OUT)
