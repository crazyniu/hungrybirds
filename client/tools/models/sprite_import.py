#!/usr/bin/env python3
"""卡通底图 → 像素图（docs/02 7.3 的「卡通造型」）：一张 4×4 的图切成 16 个形象，每个缩成二十来格、颜色并到色板上，写进 sprites.ts。
用法：python3 tools/models/sprite_import.py <图.png> <16 个名字，逗号隔开> [...更多的 图 名字]
底图要求（出图需求见 art/briefs）：洋红底、纯色块、没有描边和渐变（出图需求见 art/briefs/hungrybirds.md 的「关卡造型」）。"""
import json, os, sys
from collections import Counter
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
# 色板的颜色 → 一个字母。底图里出现的颜色（ANCHOR，老图和新图用的两套）各归到哪一种：按最近的算
LETTER = {'red': 'r', 'orange': 'o', 'yellow': 'y', 'lime': 'm', 'green': 'g', 'teal': 't', 'sky': 's', 'blue': 'b', 'purple': 'u', 'lilac': 'l', 'pink': 'p', 'berry': 'e', 'peach': 'c', 'white': 'w', 'grey': 'h', 'ink': 'k'}
ANCHOR = {
    'red': ['#F0122E', '#FF5A5F', '#E8202F'],
    'orange': ['#FA8A10', '#FF7000', '#FF9A3C'],
    'yellow': ['#FFE01E', '#FFD93D', '#F5CF10'],
    'lime': ['#6E7410', '#B4E04C'],
    'green': ['#1EB850', '#06C650', '#43C465'],
    'teal': ['#0E6E6A', '#2FCFC0'],
    'sky': ['#1FBDF7', '#54C6FF', '#22C3FF'],
    'blue': ['#1C59FB', '#1A44F0', '#4A7DFF'],
    'lilac': ['#B4B0FF', '#CDB8FF'],
    'pink': ['#FF7EC6', '#FF8CC8', '#FF8FC0'],
    'berry': ['#741446', '#C23A86', '#E0479E'],
    'peach': ['#FFC4A0', '#FFB9B0', '#F9C2B4'],
    'white': ['#FFFFFF', '#F2F2F2'],
    'grey': ['#8C8C8C', '#A0A0A0'],
    'ink': ['#22222A', '#000000', '#2B2B33'],
}
RGB = [(LETTER[n], tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))) for n, hs in ANCHOR.items() for h in hs]
SIZE = 22  # 长边几格


CODES = ['.'] + list(LETTER.values())


def letters(cell):
    """每个像素归到哪个字母（CODES 的号）：洋红底是 0，别的按最近的颜色"""
    p = np.asarray(cell, dtype=np.int32)
    d = np.stack([2 * (p[..., 0] - c[0]) ** 2 + 4 * (p[..., 1] - c[1]) ** 2 + 3 * (p[..., 2] - c[2]) ** 2 for _, c in RGB])
    code = np.array([CODES.index(l) for l, _ in RGB])[d.argmin(0)]
    return np.where(np.minimum(p[..., 0], p[..., 2]) - p[..., 1] > 90, 0, code)


def votes_at(code, box, n, ox, oy):
    """长边 n 格、网格挪 (ox, oy) 格：每格各种颜色占几成"""
    x0, x1, y0, y1 = box
    k = max(x1 - x0, y1 - y0) / n
    gw, gh = int(np.ceil((x1 - x0) / k + ox - 1e-6)), int(np.ceil((y1 - y0) / k + oy - 1e-6))
    v = np.zeros((gh, gw, len(CODES)))
    ys, xs = np.mgrid[y0:y1, x0:x1]
    gx = np.minimum(((xs - x0) / k + ox).astype(int), gw - 1)
    gy = np.minimum(((ys - y0) / k + oy).astype(int), gh - 1)
    np.add.at(v, (gy, gx, code[y0:y1, x0:x1]), 1)
    # 不到一格的边（挪出来的）当空
    v[..., 0] += np.maximum(0, k * k - v.sum(2))
    return v / v.sum(2, keepdims=True)


INK = CODES.index('k')


def pick(v):
    """每格占得最多的颜色；眼睛、嘴这些深色的小地方占到四成就算它（不然缩没了）"""
    best = v.argmax(2)
    return np.where((v[..., INK] >= 0.4) & (v[..., 0] < 0.3), INK, best)


def cut(im, col, row):
    w, h = im.size
    cw, ch = w / 4, h / 4
    code = letters(im.crop((round(col * cw), round(row * ch), round((col + 1) * cw), round((row + 1) * ch))))
    ys, xs = np.nonzero(code)
    box = (xs.min(), xs.max() + 1, ys.min(), ys.max() + 1)
    top = None
    # 大小、网格挪多少都试一遍，挑每格颜色最干净的（深色的小地方算重一点：眼睛要圆）
    for n in (SIZE, SIZE - 1, SIZE + 1):
        for ox in (0, 0.25, 0.5, 0.75):
            for oy in (0, 0.25, 0.5, 0.75):
                v = votes_at(code, box, n, ox, oy)
                m = v[:, ::-1]
                # 左右基本对称的（脸、正面的东西）：左右两格的票合起来，缩完还是对称的
                if (pick(v) == pick(m)).mean() > 0.84:
                    v = (v + m) / 2
                g = pick(v)
                full = g > 0
                pure = v.max(2)[full].mean() + 1.5 * np.where(v[..., INK] > 0.1, np.abs(v[..., INK] - 0.5) * 2, 0)[v[..., INK] > 0.1].mean() if (v[..., INK] > 0.1).any() else v.max(2)[full].mean()
                if top is None or pure > top[0]:
                    top = (pure, g)
    rows = [''.join(CODES[c] for c in r) for r in top[1]]
    while not rows[0].strip('.'):
        rows.pop(0)
    while not rows[-1].strip('.'):
        rows.pop()
    left = min(len(r) - len(r.lstrip('.')) for r in rows)
    right = min(len(r) - len(r.rstrip('.')) for r in rows)
    rows = [r[left:len(r) - right] for r in rows]
    gh, gw = len(rows), len(rows[0])
    # 只有零星几格的颜色（出图的杂边）并进旁边最多的颜色
    count = Counter(c for r in rows for c in r if c != '.')
    for c, n in list(count.items()):
        if n >= 3:
            continue
        grid = [list(r) for r in rows]
        for y, r in enumerate(grid):
            for x, v in enumerate(r):
                if v != c:
                    continue
                near = Counter(grid[y + dy][x + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1) if 0 <= y + dy < gh and 0 <= x + dx < gw and grid[y + dy][x + dx] not in ('.', c))
                grid[y][x] = near.most_common(1)[0][0] if near else '.'
        rows = [''.join(r) for r in grid]
    return rows


def main():
    out = {}
    for path, names in zip(sys.argv[1::2], sys.argv[2::2]):
        im = Image.open(path).convert('RGB')
        for i, name in enumerate(names.split(',')):
            out[name] = cut(im, i % 4, i // 4)
    back = {v: k for k, v in LETTER.items()}
    text = '// 关卡造型的像素图（tools/models/sprite_import.py 从卡通底图生成，别手改；底图归档在仓库外）：一个字母一格，. 是空。\n'
    text += f'export const LETTERS: Record<string, string> = {json.dumps(back, ensure_ascii=False)};\n\n'
    text += 'export const SPRITES: Record<string, string[]> = {\n'
    for name, rows in out.items():
        text += f'  {name}: [\n' + ''.join(f"    '{r}',\n" for r in rows) + '  ],\n'
    text += '};\n'
    open(os.path.join(HERE, 'sprites.ts'), 'w').write(text)
    print(len(out), '个')


main()
