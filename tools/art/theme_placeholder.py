#!/usr/bin/env python3
"""造型占位图：在正式图出来以前，用仓库里现有的小鸟、鸟屋、背景拼出 ui/play/theme/ 那一套（docs/13 3.1）。
正式图直接盖掉同名文件，坐标写进 config/theme.json；那以后这个脚本就不用了。
用法：python3 tools/art/theme_placeholder.py（再跑 ./run.sh art-compress）"""
import math
import os
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
UI = os.path.join(ROOT, 'client/assets/resources/ui')
OUT = os.path.join(UI, 'play/theme')
SS = 4


def rgba(path):
    return Image.open(os.path.join(UI, path)).convert('RGBA')


def save(im, name):
    os.makedirs(OUT, exist_ok=True)
    im.save(os.path.join(OUT, name))


def flying():
    """飞、带着飞：现有小鸟的 6 帧里挑 4 帧（上、平、下、平）"""
    sheet = rgba('play/birds.png')
    for i, k in enumerate([0, 2, 4, 5]):
        c = sheet.crop((k % 3 * 192, k // 3 * 192, k % 3 * 192 + 192, k // 3 * 192 + 192))
        save(c, f'critter_fly_{i}.png')
        save(c, f'critter_carry_{i}.png')


def crawling():
    """爬：程序画一只俯视的（头朝上），翅膀合着，六条腿交替"""
    S = 192 * SS
    for i in range(4):
        im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)

        def ell(cx, cy, rx, ry, c):
            d.ellipse([(cx - rx) * S, (cy - ry) * S, (cx + rx) * S, (cy + ry) * S], fill=c)

        phase = i * math.pi / 2
        for side in (-1, 1):
            for k, y in enumerate((0.40, 0.54, 0.68)):
                a = math.sin(phase + k * math.pi + (0 if side > 0 else math.pi)) * 0.05
                x0, y0 = 0.5 + side * 0.16, y
                x1, y1 = 0.5 + side * 0.33, y + a - 0.02
                d.line([(x0 * S, y0 * S), (x1 * S, y1 * S)], fill=(255, 150, 46, 255), width=int(0.045 * S))
                ell(x1, y1, 0.03, 0.03, (255, 150, 46, 255))
        ell(0.5, 0.57, 0.235, 0.275, (196, 196, 196, 255))
        ell(0.5, 0.56, 0.22, 0.26, (232, 232, 232, 255))
        ell(0.5, 0.27, 0.16, 0.15, (196, 196, 196, 255))
        ell(0.5, 0.265, 0.147, 0.137, (238, 238, 238, 255))
        # 嘴、眼
        d.polygon([(0.455 * S, 0.17 * S), (0.545 * S, 0.17 * S), (0.5 * S, 0.1 * S)], fill=(255, 150, 46, 255))
        for side in (-1, 1):
            ell(0.5 + side * 0.085, 0.25, 0.026, 0.03, (0, 0, 0, 255))
        # 合着的翅膀
        for side in (-1, 1):
            ell(0.5 + side * 0.115, 0.58, 0.1, 0.2, (206, 206, 206, 255))
            ell(0.5 + side * 0.11, 0.565, 0.085, 0.18, (246, 246, 246, 255))
        save(im.resize((192, 192), Image.LANCZOS), f'critter_crawl_{i}.png')


def home_queue():
    """下面的家：现有的单色小屋，四边留 18 像素"""
    im = Image.new('RGBA', (444, 408), (0, 0, 0, 0))
    im.alpha_composite(rgba('play/flat.png'), (18, 18))
    save(im, 'home_queue.png')


def home_top():
    """上面的家：现有的木屋放大，屋顶染成红的，脚下垫一簇草"""
    body = rgba('play/house.png')
    roof = rgba('play/house_roof.png')
    px = roof.load()
    for y in range(roof.height):
        for x in range(roof.width):
            r, g, b, a = px[x, y]
            px[x, y] = (r * 238 // 255, g * 92 // 255, b * 70 // 255, a)
    body.alpha_composite(roof)
    big = body.resize((520, 575), Image.LANCZOS)
    im = Image.new('RGBA', (720, 600), (0, 0, 0, 0))
    im.alpha_composite(big, (100, 10))
    S = 3
    grass = Image.new('RGBA', (720 * S, 600 * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(grass)
    for n, (c, h) in enumerate([((92, 170, 60, 255), 70), ((128, 200, 78, 255), 52)]):
        for k in range(46):
            x = (60 + k * 13.2 + (n * 6)) * S
            lean = ((k * 37 + n * 11) % 21 - 10) * S
            hh = (h - abs(k - 22.5) * 0.9 + (k * 53 % 17)) * S
            d.polygon([(x - 9 * S, 598 * S), (x + 9 * S, 598 * S), (x + lean, 598 * S - hh)], fill=c)
    im.alpha_composite(grass.resize((720, 600), Image.LANCZOS))
    save(im, 'home_top.png')


def slot():
    """工作位的底盘：略俯视的圆木桩"""
    W, H, S = 372, 180, 4
    im = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    def ell(x0, y0, x1, y1, c):
        d.ellipse([x0 * S, y0 * S, x1 * S, y1 * S], fill=c)

    ell(10, 62, 362, 176, (150, 104, 62, 255))
    d.rectangle([10 * S, 72 * S, 362 * S, 118 * S], fill=(150, 104, 62, 255))
    ell(10, 10, 362, 136, (196, 148, 96, 255))
    ell(24, 18, 348, 126, (243, 214, 164, 255))
    for k, c in ((0.78, (226, 190, 136, 255)), (0.56, (243, 214, 164, 255)), (0.36, (226, 190, 136, 255)), (0.2, (243, 214, 164, 255))):
        ell(186 - 162 * k, 72 - 54 * k, 186 + 162 * k, 72 + 54 * k, c)
    save(im.resize((W, H), Image.LANCZOS), 'slot.png')


def background():
    """背景：第 1 章的背景竖着分三段，远处树丛的线放到约定的草坡线上，中间那片拉长"""
    src = Image.open(os.path.join(UI, 'bg/chapter_1.jpg')).convert('RGB')
    HORIZON, BOTTOM = 860, 1330
    for name, w, h, ridge in (('play_bg.jpg', 1440, 3120, 590), ('play_bg_wide.jpg', 1920, 2560, 430)):
        k = w / src.width
        top = ridge + 14
        foot = round((src.height - BOTTOM) * k)
        out = Image.new('RGB', (w, h))
        out.paste(src.crop((0, round(HORIZON - top / k), src.width, HORIZON)).resize((w, top), Image.LANCZOS), (0, 0))
        out.paste(src.crop((0, HORIZON, src.width, BOTTOM)).resize((w, h - top - foot), Image.LANCZOS), (0, top))
        out.paste(src.crop((0, BOTTOM, src.width, src.height)).resize((w, foot), Image.LANCZOS), (0, h - foot))
        out.filter(ImageFilter.GaussianBlur(0.6)).save(os.path.join(OUT, name), quality=84)


if __name__ == '__main__':
    flying()
    crawling()
    home_queue()
    home_top()
    slot()
    background()
    print('✓ 占位图写进', os.path.relpath(OUT, ROOT))
