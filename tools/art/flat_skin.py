#!/usr/bin/env python3
"""平面界面部件（docs/03）：纯色平面、圆角方块，没有渐变、高光、描边；
凸起的部件（按钮、标签牌、图标键）只在下面压一道同色系的粗边。

程序直接画，不经 Codex：形状规整、边缘干净，同一类部件的各种颜色完全一致。
输出到 client/assets/resources/ui/skin/：
  j_btn_*      五色按钮（横向三宫格）
  f_plate_blue 标签牌 / 页标题牌 / 弹窗标题牌（三宫格）
  f_dock       白色圆角小条：顶栏的资源条、局内的信息条、提示条（三宫格）
  f_card(_s)   白色容器：面板、信息块（九宫格；_s 是小圆角，给矮的用）
  f_popup      弹窗的白色底板（九宫格）
  f_inset      容器里的浅青格子：设置行、签到格、资料行（九宫格）
  f_block(_s)  凸起的蓝绿色块：列表行、商品卡、技能键（九宫格）
  f_block_gold(_s) 凸起的金色块：今天能领的那一格、选中的头像
  f_bar_*      进度条：两种槽（深色底用 track、白色容器里用 track_light）和四色填充（三宫格）
  f_slot(_warn) 枝头的格子：半透明白格子，剩最后一个空位时换成红的（九宫格）
  f_slot_plus  枝头第 6 格「＋」：白色虚线圆角框（九宫格同 f_slot，按原尺寸的比例显示，不要拉长）
  f_toggle_on/off 开关
  f_node_*     选关路线上的关卡圆牌
  f_ribbon     结算页的横幅（三宫格）；f_ribbon_red / green / teal 弹窗的三色彩带（坏消息 / 好消息 / 教学）
  f_card_<稀有度> 收藏卡的卡框（翻卡用的大卡）
  j_card_<稀有度> 收藏卡的小卡框（收藏页、奖品格）：只有一扇窗，越稀有顶上的装饰越多；尺寸和窗口照 ui/popups.ts 的 CARD_FRAME
  j_orb        奖品的光球：半透明白圆、白边
  j_burst      连击升档的爆炸星
  j_medal_1..3 金银铜奖牌
  f_key_*      图标键（设置、加号、返回、关闭）
  f_avatar(_gold) 头像框
  f_card_glass 入口图标后面垫的半透明白色方块
  f_skill      局内道具键的格子：白 82%（这款游戏整体明亮，不用半透明深蓝）
  f_hud        局内顶上的信息条：白 82% 的圆头小条（三宫格），配深青字
  f_dot        红点
  f_check      完成的对勾（绿色圆片 + 白勾）
  f_tag_hard / f_tag_boss  难关、超难关的小牌子（三宫格，docs/09）
  f_g_*        平面的白色图标（放在白色容器里时由界面染成蓝绿色）：加号、齿轮、返回箭头、叉、摄像机（看广告）、音符、喇叭、震动、地球、秒表、眼睛（按住看场地）
三宫格的边距写进 client/tools/art/slices_skin.json。用法：python3 tools/art/flat_skin.py [输出目录]，跑完接着跑 ./run.sh art-compress
"""
import json
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw

REPO = Path(__file__).resolve().parents[2]
OUT = REPO / 'client/assets/resources/ui/skin'
SLICES = REPO / 'client/tools/art/slices_skin.json'

SS = 4            # 超采样倍数
H = 300           # 三宫格部件的高（运行时按高度缩放）
CAP = 186         # 三宫格左右两头各留多宽（中间 4 像素横向拉伸）
MID = 4
LIP = 0.11        # 下面那道粗边 = 部件高的几分之几

# 这款游戏的主色：翠鸟蓝绿（底座的蓝色系都换成它；名字里的 blue 不改，代码照旧用）
TEAL = ('#1FB6C9', '#12869A')
# 面的颜色、下边的颜色
BUTTONS = {
    'green': ('#3CC62B', '#268F1B'),
    'blue': TEAL,
    'amber': ('#FFAA1C', '#D07C00'),
    'red': ('#F2553E', '#BC3320'),
    'gray': ('#B4C0CF', '#8894A8'),
}
PLATE_BLUE = TEAL
KEYS = {'blue': TEAL, 'green': ('#3CC62B', '#268F1B'), 'red': ('#F2553E', '#BC3320')}
AVATAR = {'': ('#CDF3F2', '#1FA6B8'), '_gold': ('#FFD75E', '#D08A00')}
DOT = ('#F2453A', '#FFFFFF')
BLOCK = TEAL
BLOCK_GOLD = ('#FFB62E', '#D98A00')
WHITE_CARD = (255, 255, 255, 240)
INSET = '#E1F5F5'
# 进度条的槽：彩色块上、局内信息条上用 TRACK，白色容器里用 TRACK_LIGHT
TRACK = '#D5EFF0'
TRACK_LIGHT = '#CBE9EB'
# 局内的信息条、道具格、枝头格子：白色半透明（docs/ux：整体明亮，没有大面积深色）
GLASS = (255, 255, 255, 209)
SLOT = (255, 255, 255, 115)
FILLS = {'green': '#43CF2F', 'yellow': '#FFC531', 'blue': '#2CC3D5', 'purple': '#A066F5'}
NODES = {'green': ('#43CF2F', '#268F1B'), 'blue': TEAL, 'purple': ('#A066F5', '#6B3CC4'), 'gray': ('#B4C0CF', '#8894A8'), 'orange': ('#FF7A3D', '#C2410C')}
# 难关 / 超难关的小牌子（docs/09）：平面纯色圆头小条
TAGS = {'hard': '#FF7A3D', 'boss': '#8E5CF7'}
RIBBON = ('#F2553E', '#BC3320')
# 弹窗的三色彩带：坏消息红、好消息绿、教学蓝绿（docs/ux/popups.md）
RIBBONS = {'red': RIBBON, 'green': BUTTONS['green'], 'teal': TEAL}
# 收藏卡：卡框的面、下边，窗口里的底色
RARITY = {
    'common': ('#7FB6F5', '#4C86CF', '#E8F3FF'),
    'uncommon': ('#59CC4A', '#2F8F3A', '#E9FAE4'),
    'rare': ('#3F8DFF', '#1E55C4', '#E2EEFF'),
    'epic': ('#A066F5', '#6B3CC4', '#F0E6FF'),
    'legend': ('#FFB62E', '#D98A00', '#FFF4D6'),
}


def raised(w: int, h: int, face: str, edge: str, radius: float, lip: float = LIP) -> Image.Image:
    """凸起的圆角方块：底下一块深色的，面往上让出一道边。radius、lip 是高的几分之几。"""
    W, HH = w * SS, h * SS
    im = Image.new('RGBA', (W, HH), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    lp = round(HH * lip)
    r = round(HH * radius)
    d.rounded_rectangle((0, lp, W - 1, HH - 1), r, fill=edge)
    d.rounded_rectangle((0, 0, W - 1, HH - 1 - lp), r, fill=face)
    return im.resize((w, h), Image.LANCZOS)


def flat(w: int, h: int, color: str, radius: float, corners=(True, True, True, True)) -> Image.Image:
    """不凸起的圆角方块。corners：左上、右上、右下、左下哪几个角是圆的。"""
    W, HH = w * SS, h * SS
    im = Image.new('RGBA', (W, HH), (0, 0, 0, 0))
    ImageDraw.Draw(im).rounded_rectangle((0, 0, W - 1, HH - 1), round(HH * radius), fill=color, corners=corners)
    return im.resize((w, h), Image.LANCZOS)


def dot(s: int, color: str, ring: str) -> Image.Image:
    S = s * SS
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((0, 0, S - 1, S - 1), fill=ring)
    k = round(S * 0.1)
    d.ellipse((k, k, S - 1 - k, S - 1 - k), fill=color)
    return im.resize((s, s), Image.LANCZOS)


def glyph_plus(s: int) -> Image.Image:
    """白色加号：两根圆头的粗杠。"""
    S = s * SS
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    t, m = round(S * 0.24), round(S * 0.12)
    d.rounded_rectangle((m, S // 2 - t // 2, S - m, S // 2 + t // 2), t // 2, fill='white')
    d.rounded_rectangle((S // 2 - t // 2, m, S // 2 + t // 2, S - m), t // 2, fill='white')
    return im.resize((s, s), Image.LANCZOS)


def glyph_gear(s: int, teeth: int = 8) -> Image.Image:
    """白色齿轮：圆盘 + 一圈圆角方齿，中间挖一个洞。"""
    S = s * SS
    c = S / 2
    mask = Image.new('L', (S, S), 0)
    d = ImageDraw.Draw(mask)
    r_body, r_tip, r_hole = S * 0.33, S * 0.46, S * 0.15
    half = math.pi / teeth * 0.52
    for i in range(teeth):
        a = 2 * math.pi * i / teeth
        pts = []
        for da, r in ((-half, r_body * 0.9), (-half * 0.72, r_tip), (half * 0.72, r_tip), (half, r_body * 0.9)):
            pts.append((c + r * math.cos(a + da), c + r * math.sin(a + da)))
        d.polygon(pts, fill=255)
    d.ellipse((c - r_body, c - r_body, c + r_body, c + r_body), fill=255)
    d.ellipse((c - r_hole, c - r_hole, c + r_hole, c + r_hole), fill=0)
    im = Image.new('RGBA', (S, S), (255, 255, 255, 0))
    im.putalpha(mask)
    return im.resize((s, s), Image.LANCZOS)


def px(color, size):
    return Image.new('RGBA', size, color)


def raised_px(w: int, h: int, face, edge, r: int, lp: int) -> Image.Image:
    """凸起的圆角方块，圆角和下边按像素给（九宫格部件：拉大以后圆角、下边粗细不变）。"""
    W, HH = w * SS, h * SS
    im = Image.new('RGBA', (W, HH), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, lp * SS, W - 1, HH - 1), r * SS, fill=edge)
    d.rounded_rectangle((0, 0, W - 1, HH - 1 - lp * SS), r * SS, fill=face)
    return im.resize((w, h), Image.LANCZOS)


def flat_px(w: int, h: int, color, r: int) -> Image.Image:
    W, HH = w * SS, h * SS
    im = Image.new('RGBA', (W, HH), (0, 0, 0, 0))
    ImageDraw.Draw(im).rounded_rectangle((0, 0, W - 1, HH - 1), r * SS, fill=color)
    return im.resize((w, h), Image.LANCZOS)


def stroke(d: ImageDraw.ImageDraw, pts, t: float, fill='white') -> None:
    """一笔圆头圆角的粗线。"""
    d.line(pts, fill=fill, width=round(t), joint='curve')
    for x, y in pts:
        d.ellipse((x - t / 2, y - t / 2, x + t / 2, y + t / 2), fill=fill)


def glyph(s: int, draw) -> Image.Image:
    S = s * SS
    im = Image.new('RGBA', (S, S), (255, 255, 255, 0))
    mask = Image.new('L', (S, S), 0)
    draw(ImageDraw.Draw(mask), S)
    im.putalpha(mask)
    return im.resize((s, s), Image.LANCZOS)


def g_back(d, S):
    t = S * 0.2
    stroke(d, [(S * 0.84, S * 0.5), (S * 0.2, S * 0.5)], t, 255)
    stroke(d, [(S * 0.46, S * 0.22), (S * 0.18, S * 0.5), (S * 0.46, S * 0.78)], t, 255)


def g_x(d, S):
    t = S * 0.22
    stroke(d, [(S * 0.22, S * 0.22), (S * 0.78, S * 0.78)], t, 255)
    stroke(d, [(S * 0.78, S * 0.22), (S * 0.22, S * 0.78)], t, 255)


def g_video(d, S):
    d.rounded_rectangle((S * 0.06, S * 0.24, S * 0.68, S * 0.76), S * 0.13, fill=255)
    d.polygon([(S * 0.62, S * 0.5), (S * 0.94, S * 0.27), (S * 0.94, S * 0.73)], fill=255)
    d.polygon([(S * 0.29, S * 0.37), (S * 0.29, S * 0.63), (S * 0.5, S * 0.5)], fill=0)


def g_eye(d, S):
    # 两段圆弧围成的眼形，中间挖一圈、留瞳孔
    n, a, b = 40, S * 0.46, S * 0.3
    r = (a * a + b * b) / (2 * b)
    up = [(-a + 2 * a * i / n, (r - b) - math.sqrt(max(0.0, r * r - (-a + 2 * a * i / n) ** 2))) for i in range(n + 1)]
    d.polygon([(S / 2 + x, S / 2 + y) for x, y in up] + [(S / 2 + x, S / 2 - y) for x, y in reversed(up)], fill=255)
    for k, c in ((0.2, 0), (0.12, 255)):
        d.ellipse((S / 2 - S * k, S / 2 - S * k, S / 2 + S * k, S / 2 + S * k), fill=c)


def g_music(d, S):
    t = S * 0.1
    # 两个音符头 + 两根杆 + 一道横梁
    for cx, cy in ((S * 0.3, S * 0.74), (S * 0.72, S * 0.64)):
        d.ellipse((cx - S * 0.15, cy - S * 0.11, cx + S * 0.15, cy + S * 0.11), fill=255)
    d.line([(S * 0.41, S * 0.74), (S * 0.41, S * 0.22)], fill=255, width=round(t))
    d.line([(S * 0.83, S * 0.64), (S * 0.83, S * 0.12)], fill=255, width=round(t))
    d.polygon([(S * 0.36, S * 0.2), (S * 0.88, S * 0.1), (S * 0.88, S * 0.28), (S * 0.36, S * 0.38)], fill=255)


def g_sound(d, S):
    d.rounded_rectangle((S * 0.08, S * 0.36, S * 0.34, S * 0.64), S * 0.05, fill=255)
    d.polygon([(S * 0.22, S * 0.5), (S * 0.54, S * 0.16), (S * 0.54, S * 0.84)], fill=255)
    for r in (0.2, 0.36):
        d.arc((S * (0.52 - r), S * (0.5 - r), S * (0.52 + r), S * (0.5 + r)), -48, 48, fill=255, width=round(S * 0.09))


def g_vibrate(d, S):
    d.rounded_rectangle((S * 0.3, S * 0.1, S * 0.7, S * 0.9), S * 0.1, fill=255)
    d.rounded_rectangle((S * 0.38, S * 0.2, S * 0.62, S * 0.72), S * 0.03, fill=0)
    for x0, x1 in ((0.2, 0.12), (0.8, 0.88)):
        stroke(d, [(S * x0, S * 0.3), (S * x1, S * 0.4), (S * x0, S * 0.5), (S * x1, S * 0.6), (S * x0, S * 0.7)], S * 0.06, 255)


def g_globe(d, S):
    t = round(S * 0.08)
    d.ellipse((S * 0.08, S * 0.08, S * 0.92, S * 0.92), outline=255, width=t)
    d.ellipse((S * 0.3, S * 0.08, S * 0.7, S * 0.92), outline=255, width=t)
    d.line([(S * 0.1, S * 0.5), (S * 0.9, S * 0.5)], fill=255, width=t)
    d.line([(S * 0.5, S * 0.1), (S * 0.5, S * 0.9)], fill=255, width=t)


def g_timer(d, S):
    t = round(S * 0.1)
    d.ellipse((S * 0.12, S * 0.2, S * 0.88, S * 0.96), outline=255, width=t)
    d.rounded_rectangle((S * 0.38, S * 0.04, S * 0.62, S * 0.16), S * 0.04, fill=255)
    stroke(d, [(S * 0.5, S * 0.36), (S * 0.5, S * 0.58), (S * 0.66, S * 0.66)], S * 0.09, 255)


def check_badge(s: int) -> Image.Image:
    S = s * SS
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((0, 0, S - 1, S - 1), fill='#3CC62B')
    stroke(d, [(S * 0.27, S * 0.52), (S * 0.44, S * 0.68), (S * 0.73, S * 0.35)], S * 0.13, 'white')
    return im.resize((s, s), Image.LANCZOS)


def toggle(on: bool) -> Image.Image:
    w, h = 330, 157
    W, HH = w * SS, h * SS
    im = Image.new('RGBA', (W, HH), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, W - 1, HH - 1), HH // 2, fill='#3CC62B' if on else '#B9C5D6')
    m = round(HH * 0.12)
    x = W - HH + m if on else m
    d.ellipse((x, m, x + HH - 2 * m, HH - m), fill='white')
    return im.resize((w, h), Image.LANCZOS)


def node(face: str, edge: str) -> Image.Image:
    """关卡圆牌：一个平面的圆，下面压一道同色系的边。"""
    w, h = 300, 310
    W, HH = w * SS, h * SS
    im = Image.new('RGBA', (W, HH), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    lp = 26 * SS
    d.ellipse((0, lp, W - 1, HH - 1), fill=edge)
    d.ellipse((0, 0, W - 1, HH - 1 - lp), fill=face)
    return im.resize((w, h), Image.LANCZOS)


def ribbon(face: str, edge: str) -> Image.Image:
    """横幅：中间一块凸起的牌子，两头各露出一截折到后面去的尾巴。"""
    w3 = CAP * 2 + MID
    W, HH = w3 * SS, H * SS
    im = Image.new('RGBA', (W, HH), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    tail = 70 * SS
    top, bot = round(HH * 0.3), round(HH * 0.92)
    for x0, x1, notch in ((0, tail * 2, tail * 0.7), (W - 1, W - 1 - tail * 2, W - 1 - tail * 0.7)):
        d.polygon([(x0, top), (x1, top), (x1, bot), (x0, bot), (notch, (top + bot) / 2)], fill=edge)
    lp = round(HH * 0.1)
    r = round(HH * 0.16)
    d.rounded_rectangle((tail, round(HH * 0.1) + lp, W - 1 - tail, round(HH * 0.8)), r, fill=edge)
    d.rounded_rectangle((tail, round(HH * 0.1), W - 1 - tail, round(HH * 0.8) - lp), r, fill=face)
    return im.resize((w3, H), Image.LANCZOS)


def slot_plus() -> Image.Image:
    """枝头第 6 格「＋」的底：18% 白的圆角方块，一圈白色虚线。虚线均匀分布在整圈上，四个角是圆角弧的一段"""
    w, r, t = 216 * SS, 60 * SS, 9 * SS
    im = Image.new('RGBA', (w, w), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w - 1, w - 1), r, fill=(255, 255, 255, 46))
    # 沿着圆角方块的中线走一圈，按弧长切成等长的虚线
    m = t / 2 + 3 * SS
    rr, side = r - m, w - 2 * r
    total = 4 * side + 2 * math.pi * rr

    def at(s: float):
        s %= total
        for k in range(4):
            a0 = -math.pi / 2 + k * math.pi / 2
            # 每一边：先走直线，再走它右端的圆角
            if s < side:
                cx, cy = [(r + s, m), (w - m, r + s), (w - r - s, w - m), (m, w - r - s)][k]
                return cx, cy
            s -= side
            arc = math.pi / 2 * rr
            if s < arc:
                ox, oy = [(w - r, r), (w - r, w - r), (r, w - r), (r, r)][k]
                a = a0 + s / rr
                return ox + rr * math.cos(a), oy + rr * math.sin(a)
            s -= arc
        return at(0)

    n = 20
    step = total / n
    # 虚线的中点落在每条边的正中，四边对称
    off = side / 2 - step * 0.29
    for i in range(n):
        pts = [at(off + i * step + step * 0.58 * j / 24) for j in range(25)]
        stroke(d, pts, t, (255, 255, 255, 255))
    return im.resize((216, 216), Image.LANCZOS)


def card_frame(face: str, edge: str, inner: str) -> Image.Image:
    """收藏卡的卡框 600×803：稀有度颜色的凸起卡片，上面一扇浅色的窗（放卡面），下面一条浅色的名字条。"""
    w, h = 600, 803
    W, HH = w * SS, h * SS
    im = Image.new('RGBA', (W, HH), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    lp, r = 30 * SS, 64 * SS
    d.rounded_rectangle((0, lp, W - 1, HH - 1), r, fill=edge)
    d.rounded_rectangle((0, 0, W - 1, HH - 1 - lp), r, fill=face)
    m = 38 * SS
    d.rounded_rectangle((m, m, W - 1 - m, round(HH * 0.69)), 40 * SS, fill=inner)
    d.rounded_rectangle((m + 30 * SS, round(HH * 0.735), W - 1 - m - 30 * SS, round(HH * 0.895)), 46 * SS, fill=inner)
    return im.resize((w, h), Image.LANCZOS)


def mix(a: str, b: str, t: float) -> tuple:
    """两个颜色按比例混"""
    pa, pb = (tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in (a, b))
    return tuple(round(x * (1 - t) + y * t) for x, y in zip(pa, pb)) + (255,)


def leaf_pts(cx: float, cy: float, length: float, width: float, deg: float, n: int = 24) -> list:
    """叶子（两段圆弧围成的尖叶）的轮廓：中心在 (cx, cy)，朝 deg 度（0 = 右，90 = 上）"""
    a, b = length / 2, width / 2
    r = (a * a + b * b) / (2 * b)
    up = [(-a + 2 * a * i / n, math.sqrt(max(0.0, r * r - (-a + 2 * a * i / n) ** 2)) - (r - b)) for i in range(n + 1)]
    pts = up + [(x, -y) for x, y in reversed(up)]
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    return [(cx + x * c + y * s, cy - x * s + y * c) for x, y in pts]


def leaf(d: ImageDraw.ImageDraw, cx: float, cy: float, length: float, width: float, deg: float, face: str, dark: str) -> None:
    """两个色的叶子：整片 + 半片压暗，中间一道脉"""
    pts = leaf_pts(cx, cy, length, width, deg)
    d.polygon(pts, fill=face)
    half = pts[: len(pts) // 2]
    d.polygon(half + [half[0]], fill=dark)
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    d.line([(cx - length * 0.34 * c, cy + length * 0.34 * s), (cx + length * 0.34 * c, cy - length * 0.34 * s)], fill=face, width=max(1, round(width * 0.05)))


def star_pts(cx: float, cy: float, r1: float, r2: float, n: int, rot: float = -90) -> list:
    return [(cx + (r1 if i % 2 == 0 else r2) * math.cos(math.radians(rot + 180 * i / n)), cy + (r1 if i % 2 == 0 else r2) * math.sin(math.radians(rot + 180 * i / n))) for i in range(2 * n)]


# 小卡框：高、卡身顶在哪、顶上的装饰（宽都是 360；窗口的位置照 ui/popups.ts 的 CARD_FRAME）
MINI = {
    'common': (495, 0, 455, None),
    'uncommon': (531, 46, 491, 'leaf'),
    'rare': (508, 22, 467, 'feather'),
    'epic': (559, 62, 519, 'flower'),
    'legend': (557, 92, 490, 'crown'),
}


def mini_card(name: str) -> Image.Image:
    """收藏卡的小卡框 360 宽：凸起的圆角卡片、浅色的窗；稀有度越高顶上的装饰越华丽"""
    h, top, bot, deco = MINI[name]
    face, edge, inner = RARITY[name]
    w, k = 360, SS
    W, HH = w * k, h * k
    im = Image.new('RGBA', (W, HH), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    lp, r = 18 * k, 42 * k
    d.rounded_rectangle((0, top * k + lp, W - 1, HH - 1), r, fill=edge)
    d.rounded_rectangle((0, top * k, W - 1, HH - 1 - lp), r, fill=face)
    # 高光：卡身顶上一道亮边；窗：顶上一道深一点的内边，看着是凹进去的
    d.rounded_rectangle((30 * k, (top + 8) * k, W - 1 - 30 * k, (top + 14) * k), 3 * k, fill=mix(face, '#FFFFFF', 0.42))
    wt = (42 if deco is None else top + (44 if deco != 'feather' else 38)) * k
    d.rounded_rectangle((24 * k, wt, W - 1 - 24 * k, bot * k), 30 * k, fill=mix(face, edge, 0.55))
    d.rounded_rectangle((24 * k, wt + 6 * k, W - 1 - 24 * k, bot * k), 28 * k, fill=inner)
    cx = W // 2
    if deco == 'leaf':
        for sx, deg in ((-1, 148), (1, 32)):
            leaf(d, cx + sx * 46 * k, (top - 4) * k, 92 * k, 44 * k, deg, '#A6E86A', '#59CC4A')
        d.ellipse((cx - 15 * k, (top + 4) * k, cx + 15 * k, (top + 34) * k), fill='#FFC531')
        d.ellipse((cx - 15 * k, (top + 4) * k, cx + 15 * k, (top + 34) * k), outline='#D98A00', width=3 * k)
    elif deco == 'feather':
        cy = top * k + 16 * k
        d.ellipse((cx - 38 * k, cy - 38 * k, cx + 38 * k, cy + 38 * k), fill=edge)
        d.ellipse((cx - 32 * k, cy - 34 * k, cx + 32 * k, cy + 30 * k), fill='#E2EEFF')
        leaf(d, cx, cy - 2 * k, 54 * k, 25 * k, 58, '#FFFFFF', '#CBE3FF')
        d.line([(cx - 15 * k, cy + 22 * k), (cx - 11 * k, cy + 15 * k)], fill='#8FB8F2', width=4 * k)
    elif deco == 'flower':
        cy = top * k + 4 * k
        for a in range(5):
            x, y = cx + 33 * k * math.cos(math.radians(-90 + a * 72)), cy + 33 * k * math.sin(math.radians(-90 + a * 72))
            d.ellipse((x - 27 * k, y - 27 * k, x + 27 * k, y + 27 * k), fill='#FFD3F6')
            d.ellipse((x - 18 * k, y - 18 * k, x + 18 * k, y + 18 * k), fill='#FFE9FB')
        for sx, deg in ((-1, 160), (1, 20)):
            leaf(d, cx + sx * 82 * k, (top + 18) * k, 74 * k, 34 * k, deg, '#A6E86A', '#59CC4A')
        d.ellipse((cx - 21 * k, cy - 21 * k, cx + 21 * k, cy + 21 * k), fill='#FFC531')
        d.ellipse((cx - 13 * k, cy - 16 * k, cx + 13 * k, cy + 8 * k), fill='#FFE08A')
    elif deco == 'crown':
        # 皇冠：三个尖，尖上是球，底边一道深
        y1 = 92 * k
        d.rounded_rectangle((cx - 112 * k, y1, cx + 112 * k, y1 + 32 * k), 10 * k, fill='#B86E00')
        d.polygon([(cx - 112 * k, y1 + 16 * k), (cx - 122 * k, 38 * k), (cx - 62 * k, 66 * k), (cx, 20 * k), (cx + 62 * k, 66 * k), (cx + 122 * k, 38 * k), (cx + 112 * k, y1 + 16 * k)], fill='#FFD75E')
        d.rounded_rectangle((cx - 112 * k, y1 - 6 * k, cx + 112 * k, y1 + 20 * k), 9 * k, fill='#FFC531')
        for x, y, rr, c, hi in ((-122, 34, 13, '#F2553E', '#FF9C8B'), (0, 18, 16, '#1FB6C9', '#8FE6EF'), (122, 34, 13, '#F2553E', '#FF9C8B')):
            d.ellipse((cx + (x - rr) * k, (y - rr) * k, cx + (x + rr) * k, (y + rr) * k), fill=c)
            d.ellipse((cx + (x - rr * 0.56) * k, (y - rr * 0.64) * k, cx + (x + rr * 0.04) * k, (y - rr * 0.04) * k), fill=hi)
        for x in (-62, 0, 62):
            d.ellipse((cx + (x - 9) * k, y1 - 2 * k, cx + (x + 9) * k, y1 + 16 * k), fill='#FFF4D6')
        # 卡底的红宝石
        gy = (bot + 30) * k
        d.polygon([(cx, gy - 18 * k), (cx + 18 * k, gy), (cx, gy + 18 * k), (cx - 18 * k, gy)], fill='#B8331F')
        d.polygon([(cx, gy - 18 * k), (cx + 18 * k, gy), (cx, gy + 2 * k), (cx - 18 * k, gy)], fill='#F2553E')
    return im.resize((w, h), Image.LANCZOS)


def orb(s: int = 480) -> Image.Image:
    """奖品的光球：半透明的白圆片、白边、左上角一道高光"""
    S = s * 2
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    m = round(S * 0.02)
    d.ellipse((m, m, S - 1 - m, S - 1 - m), fill=(255, 255, 255, 120))
    d.ellipse((m, m, S - 1 - m, S - 1 - m), outline=(255, 255, 255, 235), width=round(S * 0.026))
    d.arc((S * 0.12, S * 0.12, S * 0.88, S * 0.88), 196, 262, fill=(255, 255, 255, 235), width=round(S * 0.036))
    return im.resize((s, s), Image.LANCZOS)


def burst() -> Image.Image:
    """连击升档背后的爆炸星：三个色调，外圈琥珀、里面亮黄、正中奶油色；不带别的东西"""
    w, h = 600, 643
    k = 2
    im = Image.new('RGBA', (w * k, h * k), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy = w * k / 2, h * k / 2
    for r1, r2, c in ((296, 178, '#FFB020'), (258, 156, '#FFD75E')):
        d.polygon(star_pts(cx, cy, r1 * k, r2 * k, 12), fill=c)
    d.ellipse((cx - 150 * k, cy - 150 * k, cx + 150 * k, cy + 150 * k), fill='#FFE98F')
    d.ellipse((cx - 112 * k, cy - 112 * k, cx + 112 * k, cy + 112 * k), fill='#FFF8D6')
    for x, y, r in ((-236, -226, 34), (232, -214, 26), (-222, 238, 24), (240, 226, 34)):
        d.polygon(star_pts(cx + x * k, cy + y * k, r * k, r * 0.32 * k, 4), fill='#FFFDF2')
    return im.resize((w, h), Image.LANCZOS)


def medal(face: str, edge: str, light: str, ribbon_a: str, ribbon_b: str) -> Image.Image:
    """奖牌 200×300：两条交叉的绶带、圆牌、正中一颗星"""
    w, h, k = 200, 300, 4
    im = Image.new('RGBA', (w * k, h * k), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    P = lambda *q: [(x * k, y * k) for x, y in q]
    d.polygon(P((20, 0), (76, 0), (118, 128), (66, 134)), fill=ribbon_b)
    d.polygon(P((124, 0), (180, 0), (134, 134), (82, 128)), fill=ribbon_a)
    d.polygon(P((20, 0), (76, 0), (92, 48), (38, 56)), fill=ribbon_a)
    cx, cy, r = 100, 200, 90
    d.ellipse(((cx - r) * k, (cy - r + 10) * k, (cx + r) * k, (cy + r + 10) * k), fill=edge)
    d.ellipse(((cx - r) * k, (cy - r) * k, (cx + r) * k, (cy + r) * k), fill=face)
    d.ellipse(((cx - 66) * k, (cy - 66) * k, (cx + 66) * k, (cy + 66) * k), fill=light)
    d.polygon(star_pts(cx * k, cy * k, 50 * k, 24 * k, 5), fill=edge)
    d.polygon(star_pts(cx * k, (cy - 3) * k, 46 * k, 22 * k, 5), fill=face)
    return im.resize((w, h), Image.LANCZOS)


def main() -> None:
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT
    out.mkdir(parents=True, exist_ok=True)
    slices = json.loads(SLICES.read_text()) if SLICES.exists() else {}
    w3 = CAP * 2 + MID

    def save(name: str, im: Image.Image, three: bool = False, nine: int = 0, bottom: int = 0) -> None:
        im.save(out / f'{name}.png')
        if three:
            slices[name] = [0, 0, CAP, CAP]
        if nine:
            # 上、下、左、右；凸起的部件下面多留一道边
            slices[name] = [nine, bottom or nine, nine, nine]
        print(f'  {name}: {im.size}')

    for name, (face, edge) in BUTTONS.items():
        save(f'j_btn_{name}', raised(w3, H, face, edge, 0.24), True)
    save('f_plate_blue', raised(w3, H, *PLATE_BLUE, 0.3, 0.12), True)
    # 白色圆角小条（容器一律是白的，上面写深蓝字）
    save('f_dock', flat(w3, H, (255, 255, 255, 238), 0.3), True)
    # 局内顶上的信息条（鸟巢进度、金币）：和道具格子同一种白 82%，深青字
    save('f_hud', flat(w3, H, GLASS, 0.5), True)
    for name, (face, edge) in KEYS.items():
        save(f'f_key_{name}', raised(256, 256, face, edge, 0.3))
    for name, (face, edge) in AVATAR.items():
        save(f'f_avatar{name}', raised(256, 256, face, edge, 0.26))
    # 入口图标后面垫的半透明白色方块：大小形状各不相同的图标放进同样的格子里，排起来才整齐
    save('f_card_glass', flat(256, 256, (255, 255, 255, 175), 0.24))
    # 局内道具键的格子：白 82%（图标都按放在白格子上画，docs/03）
    save('f_skill', flat(256, 256, GLASS, 0.24))
    save('f_dot', dot(96, *DOT))
    save('f_g_plus', glyph_plus(192))
    save('f_g_gear', glyph_gear(192))
    for name, color in TAGS.items():
        save(f'f_tag_{name}', flat(w3, H, color, 0.5), True)
    for name, fn in (('back', g_back), ('x', g_x), ('video', g_video), ('music', g_music), ('sound', g_sound), ('vibrate', g_vibrate), ('globe', g_globe), ('timer', g_timer), ('eye', g_eye)):
        save(f'f_g_{name}', glyph(192, fn))
    save('f_check', check_badge(192))
    # 容器（九宫格，图是 3 倍的：圆角 30 → 90 像素）
    save('f_card', flat_px(240, 240, WHITE_CARD, 90), nine=116)
    save('f_card_s', flat_px(180, 180, WHITE_CARD, 60), nine=88)
    save('f_popup', flat_px(300, 300, (255, 255, 255, 255), 126), nine=146)
    save('f_inset', flat_px(180, 180, INSET, 60), nine=88)
    # 凸起的块：圆角 26、下边 10（小的：20、8）
    save('f_block', raised_px(240, 240, *BLOCK, 78, 30), nine=110, bottom=126)
    save('f_block_s', raised_px(180, 180, *BLOCK, 60, 24), nine=82, bottom=94)
    save('f_block_gold', raised_px(240, 240, *BLOCK_GOLD, 78, 30), nine=110, bottom=126)
    save('f_block_gold_s', raised_px(180, 180, *BLOCK_GOLD, 60, 24), nine=82, bottom=94)
    # 进度条：槽和填充都是平的圆头条
    save('f_bar_track', flat(w3, H, TRACK, 0.5), True)
    save('f_bar_track_light', flat(w3, H, TRACK_LIGHT, 0.5), True)
    for name, color in FILLS.items():
        save(f'f_bar_{name}', flat(w3, H, color, 0.5), True)
    # 局内
    save('f_slot', flat_px(216, 216, SLOT, 60), nine=100)
    save('f_slot_plus', slot_plus(), nine=100)
    save('f_slot_warn', flat_px(216, 216, (255, 90, 78, 150), 60), nine=100)
    save('f_toggle_on', toggle(True))
    save('f_toggle_off', toggle(False))
    for name, (face, edge) in NODES.items():
        save(f'f_node_{name}', node(face, edge))
    save('f_ribbon', ribbon(*RIBBON), True)
    for name, (face, edge) in RIBBONS.items():
        save(f'f_ribbon_{name}', ribbon(face, edge), True)
    for name, (face, edge, inner) in RARITY.items():
        save(f'f_card_{name}', card_frame(face, edge, inner))
        save(f'j_card_{name}', mini_card(name))
    save('j_orb', orb())
    save('j_burst', burst())
    for i, c in enumerate((('#FFC531', '#D98A00', '#FFE08A', '#F2553E', '#BC3320'), ('#D5DEE8', '#8E9DB0', '#F1F5F9', '#1FB6C9', '#12869A'), ('#E59A57', '#A9622B', '#F6C79A', '#3CC62B', '#268F1B')), 1):
        save(f'j_medal_{i}', medal(*c))
    if out == OUT:
        SLICES.write_text(json.dumps(slices, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
