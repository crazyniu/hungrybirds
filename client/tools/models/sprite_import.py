#!/usr/bin/env python3
"""卡通底图 → 像素图（docs/02 7.3 的「卡通造型」）：一张 4×4 的图切成 16 个形象，每个缩成二十来格、颜色并到色板上，写进 sprites.ts。
用法：python3 tools/models/sprite_import.py <图.png> <16 个名字，逗号隔开> [...更多的 图 名字]
底图要求：洋红底、纯色块、没有描边和渐变（出图需求见 art/briefs/hungrybirds.md 的「关卡造型」）。"""
import json, os, sys
from collections import Counter
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PLAY = json.load(open(os.path.join(HERE, '../../assets/resources/config/play.json')))
# 只用亮的颜色（主人 2026-12-01：不要棕的、暗的）。紫和蓝在一关里分不开，造型不用紫
LETTER = {'red': 'r', 'orange': 'o', 'yellow': 'y', 'green': 'g', 'sky': 's', 'blue': 'b', 'pink': 'p', 'white': 'w', 'aqua': 'a', 'lilac': 'l'}
RGB = {n: tuple(int(PLAY['palette'][n][i:i + 2], 16) for i in (1, 3, 5)) for n in LETTER}
SIZE = 22  # 长边几格
DARK, GREY = 'K', 'E'  # 底图里的黑、灰：色板里没有，缩完以后整张图一起换成一种亮色


def unit(p):
    m = max(p) or 1
    return tuple(v / m for v in p)


CHROMA = {n: unit(c) for n, c in RGB.items() if n != 'white'}


def nearest(p):
    """底图上一个点 → 色板的字母。没颜色的按明暗分成白、灰、黑；有颜色的不看明暗、只看是哪种颜色（暗黄算黄、暗红算粉红）"""
    mx, mn = max(p), min(p)
    if mx - mn < 0.22 * max(mx, 1) or mx < 60:
        return LETTER['white'] if mx > 190 else DARK if mx < 95 else GREY
    u = unit(p)
    return LETTER[min(CHROMA, key=lambda n: sum((a - b) ** 2 for a, b in zip(CHROMA[n], u)))]


def is_bg(p):
    r, g, b = p
    return min(r, b) - g > 90


def swap_dull(rows):
    """黑和灰各换成这张图里还没用的一种亮色：黑的先挑蓝（图里有蓝就挑红、绿、橙），灰的先挑淡紫（再天蓝、青）"""
    used = {c for r in rows for c in r}
    for dull, picks in ((DARK, 'brgo'), (GREY, 'lsaw')):
        if dull not in used:
            continue
        to = next((c for c in picks if c not in used), picks[0])
        used.add(to)
        rows = [r.replace(dull, to) for r in rows]
    return rows


def cut(im, col, row):
    w, h = im.size
    cw, ch = w / 4, h / 4
    cell = im.crop((round(col * cw), round(row * ch), round((col + 1) * cw), round((row + 1) * ch)))
    px = cell.load()
    xs = [x for x in range(cell.width) for y in range(cell.height) if not is_bg(px[x, y])]
    ys = [y for x in range(cell.width) for y in range(cell.height) if not is_bg(px[x, y])]
    x0, x1, y0, y1 = min(xs), max(xs) + 1, min(ys), max(ys) + 1
    k = max(x1 - x0, y1 - y0) / SIZE
    gw, gh = max(1, round((x1 - x0) / k)), max(1, round((y1 - y0) / k))
    rows = []
    for gy in range(gh):
        line = ''
        for gx in range(gw):
            votes = Counter()
            for y in range(int(y0 + gy * k), max(int(y0 + gy * k) + 1, int(y0 + (gy + 1) * k))):
                for x in range(int(x0 + gx * k), max(int(x0 + gx * k) + 1, int(x0 + (gx + 1) * k))):
                    if x < cell.width and y < cell.height:
                        p = px[x, y]
                        votes['.' if is_bg(p) else nearest(p)] += 1
            line += votes.most_common(1)[0][0]
        rows.append(line)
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
    return swap_dull(rows)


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
