#!/usr/bin/env python3
"""全部音效（原创）：木头（马林巴、木鱼）、拨弦（竖琴、拨弦提琴、拇指琴）、小铃（钟琴、钢片琴）用真实乐器采样按谱子渲染，
小鸟叫、软糖「啵」、风声、沙沙声用代码合成。有音高的都在 C 大调 / C 五声音阶上，和背景音乐同调，叠在一起不打架。
写出 22050 Hz 单声道 16 位 wav，头上不留空（点下去马上响）。每个什么时候响、最长多久见 docs/13。

用法：python3 client/tools/audio/sfx.py <FluidR3_GM.sf2 的路径> [只出这几个的名字…]
"""
import sys

import numpy as np

import kit
from kit import BASS, CELESTA, CLARINET, DRUMS, FLUTE, GLOCK, HARP, HORNS, KALIMBA, MARIMBA, PIZZ, SR, STRINGS, TIMPANI, TRUMPET, VIBES, hz, penta

OUT_SR = 22050
C4, C5, C6 = 60, 72, 84
# 各乐器的混音比例：音色库里响度差很多（同样力度的单簧管、木鱼比竖琴、颤音琴响十几分贝），乘上它主次才对
GAIN = {CELESTA: 1.6, GLOCK: 0.8, VIBES: 2.4, MARIMBA: 1.5, HARP: 2.0, PIZZ: 1.0, KALIMBA: 1.4, TIMPANI: 3.2, STRINGS: 0.9, TRUMPET: 0.42, HORNS: 0.8,
        CLARINET: 0.34, FLUTE: 0.8, BASS: 0.8, DRUMS: 0.5}

R: kit.Renderer


# ---------------------------------------------------------------- 零件

def inst(notes: list, sec: float) -> np.ndarray:
    """(起始秒, 乐器, 音高, 力度, 时值)：每种乐器一轨，按 GAIN 叠"""
    out = np.zeros(int(sec * SR))
    for prog in dict.fromkeys(n[1] for n in notes):
        out += R.stem(prog, [(n[0], n[2], n[3], n[4]) for n in notes if n[1] == prog], sec)[: len(out)] * GAIN[prog]
    return out


def mix(sec: float, *parts) -> np.ndarray:
    """(起始秒, 波形, 音量)"""
    out = np.zeros(int(sec * SR))
    for at, sig, gain in parts:
        i = int(at * SR)
        n = min(len(sig), len(out) - i)
        if n > 0:
            out[i:i + n] += sig[:n] * gain
    return out


def ramp(n: int) -> np.ndarray:
    return np.arange(n) / SR


def glide(f0: float, f1: float, sec: float, decay: float = 5.0, harm: float = 0.2, curve: float = 1.0) -> np.ndarray:
    """从 f0 滑到 f1 的一声，按 decay 衰减"""
    t = ramp(int(sec * SR))
    f = f0 * (f1 / f0) ** ((t / sec) ** curve)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + harm * np.sin(2 * ph) * np.exp(-t * 10 / sec)) * np.exp(-t * decay / sec) * np.minimum(1, t * 500)


def noise(sec: float, lo: float, hi: float, seed: int = 1) -> np.ndarray:
    x = np.random.default_rng(seed).standard_normal(int(sec * SR))
    x = kit.band(x, lo, hi)
    return x / np.abs(x).max()


def hump(sec: float, peak: float = 0.5, sharp: float = 1.5) -> np.ndarray:
    """一个鼓包形状的包络，最高点在 peak（0–1）处"""
    x = np.linspace(0, 1, int(sec * SR))
    return np.where(x < peak, np.sin(np.pi / 2 * x / peak), np.cos(np.pi / 2 * (x - peak) / (1 - peak))) ** sharp


def swish(sec: float, lo0: float, hi0: float, lo1: float, hi1: float, peak: float = 0.6, seed: int = 2) -> np.ndarray:
    """一阵风：低的和高的两段噪声交叉淡过去（频率往上或者往下走）"""
    x = np.linspace(0, 1, int(sec * SR))
    return (noise(sec, lo0, hi0, seed) * (1 - x) + noise(sec, lo1, hi1, seed + 1) * x) * hump(sec, peak)


def pop(f: float, sec: float = 0.14, soft: float = 1.0) -> np.ndarray:
    """软糖「啵」：音高很快地往上弹到 f，再轻轻收掉"""
    t = ramp(int(sec * SR))
    fr = f * (0.5 + 0.5 * (1 - np.exp(-t / 0.011)))
    ph = 2 * np.pi * np.cumsum(fr) / SR
    body = (np.sin(ph) + 0.22 * np.sin(2 * ph) * np.exp(-t / 0.02)) * np.exp(-t / 0.036) * np.minimum(1, t / 0.002)
    click = noise(0.006, 1500, 5000, 7) * np.exp(-ramp(int(0.006 * SR)) / 0.0016) * 0.18 * soft
    return mix(sec, (0, body, 1), (0, click, 1))


def tweet(f: float, sec: float = 0.09, up: float = 0.24, down: float = 0.06, body: float = 0.12) -> np.ndarray:
    """一声小鸟叫：往上一扬再落一点"""
    n = int(sec * SR)
    x = np.linspace(0, 1, n)
    fr = f * (1 + up * np.sin(np.pi * np.minimum(1, x * 1.3)) - down * x)
    ph = 2 * np.pi * np.cumsum(fr) / SR
    return (np.sin(ph) + body * np.sin(2 * ph)) * np.sin(np.pi * x) ** 1.3


def thump(f0: float = 170, f1: float = 60, sec: float = 0.1) -> np.ndarray:
    return glide(f0, f1, sec, 5, 0.1, 0.6)


def wood(k: float = 60, vel: float = 92, low: bool = True) -> np.ndarray:
    """敲一下木头：木鱼 + 马林巴的低音 + 一点低频"""
    x = inst([(0, DRUMS, 77 if low else 76, vel, 0.1), (0, MARIMBA, k, vel, 0.12)], 0.3)
    return mix(0.3, (0, x, 1), (0, thump(150, 80, 0.07), 0.25))


def done(x: np.ndarray, wet: float = 0.0, room: float = 0.4) -> np.ndarray:
    return kit.reverb(x, wet, room) if wet else x


def save(name: str, x: np.ndarray, peak: float, cut: float, fade: float = 0.06) -> None:
    """头上的静音去掉；cut 秒处收尾（最后 fade 秒淡出）；降到 22050 Hz；峰值归到 peak"""
    on = np.flatnonzero(np.abs(x) > np.abs(x).max() * 0.004)
    x = x[max(0, on[0] - 8):][: int(cut * SR)].copy()
    tail = np.flatnonzero(np.abs(x) > np.abs(x).max() * 0.0025)
    x = x[: tail[-1] + 1]
    f = min(len(x) // 2, int(fade * SR))
    x[-f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 2
    pad = int(0.02 * SR)
    x = np.concatenate([np.zeros(pad), x, np.zeros(pad + (len(x) % 2))])
    y = kit.resample(x, len(x) // 2)[pad // 2 - 2: -(pad // 2)]
    y *= peak / np.abs(y).max()
    kit.write(kit.OUT / f'{name}.wav', y, OUT_SR)
    print(f'  {name}: {len(y) / OUT_SR:.2f} 秒')


# ---------------------------------------------------------------- 界面

def ui() -> None:
    # 点一下：很短的一声木头 + 拇指琴；切页低一点；开关是两个音往上、往下
    tok = lambda k, v=88: inst([(0, KALIMBA, k, v, 0.06), (0, MARIMBA, k - 12, v - 14, 0.06)], 0.22)
    save('tap', mix(0.2, (0, tok(79), 1), (0, noise(0.004, 1800, 5000, 4), 0.02)), 0.42, 0.1, 0.05)
    save('tab', mix(0.2, (0, tok(76), 1)), 0.42, 0.12, 0.06)
    save('toggle_on', mix(0.34, (0, tok(76), 0.8), (0.075, tok(81), 1)), 0.42, 0.2, 0.08)
    save('toggle_off', mix(0.34, (0, tok(81), 0.8), (0.075, tok(76), 1)), 0.4, 0.2, 0.08)
    # 点不了：闷闷的两下木头
    dull = kit.shape(wood(63, 100), [(60, -8), (200, 0), (700, 0), (1400, -14), (5000, -40)])
    save('error', mix(0.4, (0, dull, 1), (0.085, dull, 0.65)), 0.5, 0.2, 0.06)
    # 枝头满了还点：「嗯—哦」两个音往下掉，不刺耳
    x = inst([(0, MARIMBA, 69, 96, 0.14), (0, PIZZ, 69, 80, 0.14), (0.17, MARIMBA, 64, 100, 0.2), (0.17, PIZZ, 64, 84, 0.2), (0.17, MARIMBA, 52, 70, 0.2)], 0.8)
    save('warn', done(x, 0.08, 0.25), 0.55, 0.4, 0.12)
    # 提示：两个往上的小铃
    x = inst([(0, GLOCK, 91, 84, 0.2), (0, CELESTA, 79, 80, 0.2), (0.11, GLOCK, 96, 92, 0.3), (0.11, CELESTA, 84, 86, 0.3)], 1.0)
    save('hint', done(x, 0.12, 0.4), 0.45, 0.55, 0.18)
    save('tick', mix(0.12, (0, inst([(0, DRUMS, 76, 80, 0.05), (0, KALIMBA, 84, 60, 0.05)], 0.12), 1)), 0.36, 0.07, 0.04)
    # 蓄势：一股气往上
    x = mix(0.4, (0, glide(220, 990, 0.36, 0.6, 0.15) * hump(0.36, 0.85, 1), 0.6), (0, swish(0.36, 500, 1500, 1800, 5200, 0.85), 0.35))
    save('swell', x, 0.36, 0.36, 0.03)
    # 落地
    save('land', mix(0.24, (0, thump(260, 110, 0.12), 0.5), (0, wood(60, 88), 1), (0.01, noise(0.06, 900, 3000, 5) * hump(0.06, 0.1), 0.05)), 0.5, 0.2, 0.06)


# ---------------------------------------------------------------- 局内

def game() -> None:
    # 屋飞起：一拨弦 + 往上的一阵风
    x = inst([(0, MARIMBA, 67, 100, 0.1), (0, PIZZ, 67, 100, 0.1), (0.05, PIZZ, 72, 92, 0.16), (0.05, KALIMBA, 84, 60, 0.12)], 0.5)
    save('take', mix(0.4, (0, x, 1), (0.02, swish(0.22, 500, 1400, 1600, 4600, 0.45), 0.10)), 0.5, 0.25, 0.08)
    # 落到枝头：「笃」+ 叶子沙一下
    save('perch', mix(0.3, (0, wood(60, 100), 1), (0.015, noise(0.11, 3000, 8000, 9) * hump(0.11, 0.2, 1.2), 0.06)), 0.55, 0.2, 0.06)
    # 派出一只小鸟：四个音高，很轻
    for i, f in enumerate((2350, 2640, 2960, 3300)):
        save(f'chirp_{i}', mix(0.12, (0, tweet(f, 0.055, 0.2), 0.8), (0.048, tweet(f * 1.12, 0.06, 0.26), 1)), 0.17, 0.115, 0.02)
    # 抓起一颗果粒：软糖「啵」，沿五声音阶往上
    for i, k in enumerate(penta(C5, 8)):
        save(f'grab_{i}', mix(0.16, (0, pop(hz(k)), 1), (0, inst([(0, KALIMBA, k, 46, 0.08)], 0.16), 0.25)), 0.44, 0.145, 0.04)
    # 一栋屋走空 = 连击命中：低频垫一下 + 马林巴 + 钟琴，沿五声音阶往上；越高后面拖一粒亮音
    for i, k in enumerate(penta(C5, 11)):
        n = [(0, GLOCK, k, 100, 0.35), (0, MARIMBA, k - 12, 104, 0.25), (0, KALIMBA, k, 84, 0.3), (0.055, GLOCK, min(k + (12 if i < 8 else 7), 105), 46 + i * 3, 0.3)]
        x = mix(0.8, (0, inst(n, 0.8), 1), (0, thump(190, 62, 0.11), 0.42))
        save(f'hit_{i}', done(x, 0.10, 0.35), 0.62, 0.5, 0.22)
    # 拖动模型：很轻的一声摩擦
    save('turn', swish(0.15, 700, 1800, 1100, 2800, 0.4, 13), 0.15, 0.15, 0.05)
    # 鸟巢多一只雏鸟：竖琴往上四个音 + 小铃和弦 + 两声叽叽
    n = [(i * 0.06, HARP, k, 84 + i * 5, 0.4) for i, k in enumerate((67, 69, 72, 76))]
    n += [(0.24, CELESTA, k, 92, 0.5) for k in (79, 84)] + [(0.24, GLOCK, 88, 84, 0.5), (0.24, VIBES, 72, 90, 0.6), (0.24, VIBES, 76, 86, 0.6)]
    x = mix(1.2, (0, inst(n, 1.2), 1), (0.30, tweet(2500, 0.08), 0.10), (0.41, tweet(2900, 0.09), 0.12))
    save('nest', done(x, 0.14, 0.4), 0.6, 0.8, 0.25)
    # 过关演出：雏鸟一起叫 + 一串小铃 + 沙铃
    rng = np.random.default_rng(21)
    calls = []
    t = 0.0
    for i in range(13):
        calls.append((t, tweet(float(rng.choice([1900, 2200, 2500, 2800, 3200])) * rng.uniform(0.96, 1.04), float(rng.uniform(0.07, 0.11)), 0.28), float(rng.uniform(0.16, 0.26))))
        t += float(rng.uniform(0.055, 0.1))
    n = [(0.02 + i * 0.07, GLOCK, k, 80 + i * 2, 0.4) for i, k in enumerate((84, 88, 91, 96, 91, 96, 100))]
    n += [(0.02 + i * 0.14, MARIMBA, k, 90, 0.25) for i, k in enumerate((72, 76, 79, 84))] + [(0.02 + i * 0.14, DRUMS, 54, 44 + i * 4, 0.1) for i in range(5)]
    n += [(0.6, VIBES, k, 92, 0.6) for k in (72, 76, 79, 84)] + [(0.6, HARP, k, 84, 0.6) for k in (60, 67)]
    save('nest_win', done(mix(1.6, (0, inst(n, 1.6), 1), *calls), 0.14, 0.4), 0.7, 1.2, 0.3)


def skills() -> None:
    # 加枝头：枝条「吱」地伸出来（音高往上的一拨弦滑音）+ 两片叶子啪啪 + 落一个亮音
    t = ramp(int(0.34 * SR))
    f = 150 * (420 / 150) ** (t / 0.34) * (1 + 0.03 * np.sin(2 * np.pi * 17 * t))
    grow = np.sin(2 * np.pi * np.cumsum(f) / SR)
    grow = (grow + 0.5 * np.sign(grow) * np.abs(grow) ** 0.5) * hump(0.34, 0.8, 1)
    grow = kit.band(grow, 120, 1800)
    n = [(0.30, MARIMBA, 79, 100, 0.2), (0.30, GLOCK, 91, 90, 0.35), (0.38, GLOCK, 96, 84, 0.35), (0, PIZZ, 60, 90, 0.1), (0.10, PIZZ, 64, 90, 0.1), (0.20, PIZZ, 67, 92, 0.1)]
    x = mix(1.0, (0, inst(n, 1.0), 1), (0, grow, 0.12), (0.22, noise(0.05, 2500, 7000, 3) * hump(0.05, 0.1), 0.10), (0.30, noise(0.06, 2500, 7000, 5) * hump(0.06, 0.1), 0.12), (0.30, thump(150, 80, 0.08), 0.25))
    save('slot', done(x, 0.12, 0.35), 0.62, 0.6, 0.16)
    # 手套：呼地下来、一捏、提起来
    sq = mix(0.2, (0, glide(680, 330, 0.07, 1.5, 0.3), 0.6), (0.07, glide(360, 980, 0.11, 3, 0.3), 1))
    x = mix(0.6, (0, swish(0.16, 1500, 4200, 500, 1500, 0.6), 0.22), (0.15, sq, 0.55), (0.14, wood(57, 70), 0.5), (0.24, swish(0.24, 500, 1500, 1600, 4600, 0.4, 8), 0.14),
            (0.30, inst([(0, PIZZ, 72, 80, 0.12), (0.05, PIZZ, 79, 84, 0.15)], 0.3), 0.7))
    save('glove', x, 0.55, 0.5, 0.12)
    # 大嘴：两下扑翅 → 越来越急、越来越高的一串啵 → 咕咚咽下去 → 满足地「嗯」一声（小铃）
    parts = [(0, swish(0.2, 200, 700, 300, 1100, 0.4, 31), 0.5), (0.2, swish(0.2, 200, 700, 300, 1100, 0.4, 33), 0.5), (0.32, swish(0.72, 400, 1200, 900, 3400, 0.85, 35), 0.20)]
    at, gap = 0.36, 0.1
    for i, k in enumerate(penta(C5, 11)):
        parts.append((at, pop(hz(k), 0.12), 0.34 + i * 0.012))
        at += gap
        gap *= 0.9
    parts += [(1.06, glide(300, 120, 0.13, 2.5, 0.35), 0.85), (1.17, glide(170, 85, 0.12, 3, 0.35), 0.7), (1.06, thump(140, 55, 0.16), 0.6)]
    parts.append((1.26, inst([(0, MARIMBA, 72, 92, 0.2), (0.06, MARIMBA, 79, 96, 0.2), (0.06, GLOCK, 91, 70, 0.2)], 0.4), 0.6))
    save('gulp', done(mix(1.7, *parts), 0.08, 0.3), 0.72, 1.5, 0.15)
    # 2 倍开、关
    zip_ = lambda a, b: mix(0.16, (0, glide(a, b, 0.14, 2.0, 0.1), 1))
    save('fast_on', mix(0.34, (0, zip_(420, 1250), 0.18), (0, inst([(0, KALIMBA, 72, 90, 0.06), (0.055, KALIMBA, 79, 94, 0.06), (0.11, KALIMBA, 84, 98, 0.1)], 0.34), 1)), 0.48, 0.2, 0.06)
    save('fast_off', mix(0.34, (0, zip_(1150, 420), 0.16), (0, inst([(0, KALIMBA, 84, 92, 0.06), (0.055, KALIMBA, 79, 90, 0.06), (0.11, KALIMBA, 72, 92, 0.1)], 0.34), 1)), 0.46, 0.2, 0.06)
    # 续玩：竖琴滑上去、屋落到备用枝（木头「笃」）、亮一下
    n = [(i * 0.036, HARP, k, 78 + i * 3, 0.5) for i, k in enumerate(penta(C4, 10))]
    n += [(0.40, VIBES, k, 100, 0.6) for k in (72, 76, 79)] + [(0.40, CELESTA, k, 88, 0.5) for k in (84, 88)] + [(0.46, GLOCK, 91, 84, 0.4), (0.53, GLOCK, 96, 88, 0.4)]
    x = mix(1.2, (0, inst(n, 1.2), 1), (0.38, wood(60, 92), 0.7))
    save('revive', done(x, 0.14, 0.4), 0.66, 0.8, 0.22)
    # 吉祥物：小翠鸟「啾啾—啾」
    x = mix(0.5, (0, tweet(2050, 0.075, 0.3), 0.8), (0.095, tweet(2300, 0.075, 0.3), 0.9), (0.2, tweet(2700, 0.13, 0.34, 0.16), 1))
    save('mascot', done(x, 0.10, 0.25), 0.3, 0.4, 0.08)


# ---------------------------------------------------------------- 奖励、结算

def reward() -> None:
    n = [(0, GLOCK, 96, 92, 0.3), (0, CELESTA, 84, 92, 0.3), (0.035, GLOCK, 103, 58, 0.3)]
    save('star', done(inst(n, 0.9), 0.14, 0.4), 0.52, 0.5, 0.18)
    coin = [(0, GLOCK, 91, 88, 0.12), (0.055, GLOCK, 96, 100, 0.25), (0.055, CELESTA, 84, 84, 0.25)]
    save('coin', done(inst(coin, 0.6), 0.10, 0.3), 0.48, 0.36, 0.14)
    n = []
    for i in range(8):
        n += [(i * 0.085, GLOCK, (91, 93, 91, 96)[i % 4], 80 + i * 2, 0.15), (i * 0.085 + 0.042, GLOCK, (96, 98, 100, 103)[i % 4], 88 + i * 2, 0.2)]
    n += [(0.68, CELESTA, k, 86, 0.3) for k in (84, 88, 91)]
    save('coins', done(inst(n, 1.4), 0.12, 0.35), 0.52, 1.0, 0.25)
    # 开箱：竖琴滑上去 → 和弦 + 一串亮音 + 小镲
    n = [(i * 0.03, HARP, k, 76 + i * 4, 0.6) for i, k in enumerate(penta(C4, 10))]
    n += [(0.30, VIBES, k, 108, 1.0) for k in (72, 76, 79, 84)] + [(0.30, CELESTA, k, 96, 0.9) for k in (84, 88, 91)]
    n += [(0.40 + i * 0.055, GLOCK, k, 88, 0.35) for i, k in enumerate((91, 96, 100, 103))] + [(0.30, MARIMBA, 60, 100, 0.4), (0.30, TIMPANI, 48, 92, 0.5)]
    x = mix(2.2, (0, inst(n, 2.2), 1), (0.30, noise(0.5, 4500, 9500, 6) * np.exp(-ramp(int(0.5 * SR)) / 0.11), 0.05), (0.5, tweet(2600, 0.08), 0.06), (0.61, tweet(3000, 0.09), 0.06))
    save('chest', done(x, 0.16, 0.6), 0.78, 1.5, 0.35)
    # 得卡：卡片「唰」地翻过来 + 三个小铃
    x = mix(1.0, (0, swish(0.16, 900, 2600, 2200, 6500, 0.35, 17), 0.35), (0.05, noise(0.05, 1500, 4500, 18) * hump(0.05, 0.2), 0.2),
            (0.1, inst([(0, CELESTA, 88, 88, 0.3), (0.06, CELESTA, 91, 92, 0.3), (0.12, CELESTA, 96, 96, 0.3), (0.12, GLOCK, 96, 66, 0.3)], 0.9), 1))
    save('card', done(x, 0.12, 0.4), 0.42, 0.6, 0.18)
    n = [(i * 0.075, VIBES, k, 102, 0.6) for i, k in enumerate((79, 84, 88))] + [(i * 0.075, MARIMBA, k, 88, 0.2) for i, k in enumerate((67, 72, 76))]
    n += [(0.15, GLOCK, 96, 80, 0.4), (0.23, GLOCK, 100, 86, 0.4)]
    save('unlock', done(inst(n, 1.4), 0.14, 0.45), 0.58, 0.9, 0.25)
    # 烟花：哨音升上去 → 轻轻炸开 → 亮点落下来
    boom = noise(0.6, 250, 2600, 41) * np.exp(-ramp(int(0.6 * SR)) / 0.12)
    n = [(0.30 + i * 0.05, GLOCK, k, 70 - i * 5, 0.3) for i, k in enumerate((103, 98, 100, 96, 93, 91, 88))]
    x = mix(1.2, (0, glide(520, 1700, 0.24, 0.6, 0.05) * hump(0.24, 0.7, 1), 0.16), (0.24, boom, 0.5), (0.24, thump(150, 45, 0.24), 0.8), (0, inst(n, 1.2), 0.7))
    save('firework', done(x, 0.12, 0.5), 0.58, 0.9, 0.3)
    # 蓄力：9 拍越来越密、越来越高（拍点和 pages/wheel.ts 的 BEATS 对齐）
    n = []
    for i, (t, k) in enumerate(zip([0, 0.19, 0.35, 0.49, 0.61, 0.71, 0.8, 0.88, 0.95], penta(C5, 9))):
        n += [(t, MARIMBA, k, 88 + i * 4, 0.15), (t, PIZZ, k - 12, 84 + i * 4, 0.15), (t, TIMPANI, 43 if i % 2 else 48, 60 + i * 6, 0.2)]
    save('wheel_charge', done(inst(n, 1.6), 0.10, 0.3), 0.74, 1.2, 0.12)
    # 连击升档：竖琴往上滑 → 颤音琴、钢片琴的和弦 → 钟琴往上点；档位越高滑得越长、和弦越高，后两档加圆号、定音鼓和小鸟叫
    chords = [(72, 76, 79), (76, 79, 84), (79, 84, 88), (84, 88, 91, 96)]
    for t, ch in enumerate(chords):
        run = [k for k in penta(C4 - 12, 16) if k < min(ch[0], C6)][-(6 + t * 2):]
        n = [(i * 0.032, HARP, k, 74 + i * 4, 0.5) for i, k in enumerate(run)]
        at = len(run) * 0.032 + 0.02
        n += [(at, VIBES, k, 110, 1.1) for k in ch] + [(at, CELESTA, min(k + 12, 103), 92, 0.9) for k in ch] + [(at, MARIMBA, ch[0] - 12, 104, 0.4)]
        n += [(at + 0.12 + i * 0.055, GLOCK, min(ch[-1] + s, 108), 84, 0.4) for i, s in enumerate((0, 4, 7, 12) if t < 2 else (0, 4, 7, 12, 7, 12))]
        parts = []
        if t >= 1:
            parts.append((at, noise(0.4, 5000, 9500, 50 + t) * np.exp(-ramp(int(0.4 * SR)) / 0.09), 0.04 + t * 0.012))
        if t >= 2:
            n += [(at, HORNS, k - 12, 96, 0.6) for k in ch[:3]] + [(at, TIMPANI, 48, 104, 0.8)]
            parts += [(at + 0.16, tweet(2500, 0.08), 0.07), (at + 0.27, tweet(2900, 0.09), 0.07)]
        if t >= 3:
            n += [(at, TRUMPET, 84, 92, 0.5), (at - 0.09, TIMPANI, 43, 92, 0.2)]
            parts += [(at + 0.38, tweet(3200, 0.09), 0.07)]
        x = mix(at + 1.8, (0, inst(n, at + 1.8), 1), *parts)
        save(f'tier_{t + 1}', done(x, 0.16, 0.6), 0.8, at + 1.25, 0.35)
    # 过关：「do mi sol — la sol — do」，走 C–F–G–C；长笛、小号、马林巴唱，圆号、弦乐、定音鼓托着，竖琴滑进最后的和弦，钟琴和小鸟在上面
    u = 0.12
    tune = [(0, 72, u), (u, 76, u), (2 * u, 79, 2 * u), (4 * u, 81, u), (5 * u, 79, u)]
    end = 6.2 * u
    n = []
    for t, k, d in tune + [(end, 84, 1.2)]:
        n += [(t, TRUMPET, k, 102, d), (t, FLUTE, k, 100, d), (t, MARIMBA, k, 104, d), (t, PIZZ, k - 12, 92, d), (t, GLOCK, k + 12, 66, d)]
    n += [(0, HORNS, k, 84, 2 * u) for k in (60, 64)] + [(2 * u, HORNS, k, 88, 2 * u) for k in (60, 67)] + [(4 * u, HORNS, k, 90, u) for k in (65, 69)] + [(5 * u, HORNS, k, 92, u) for k in (62, 67)]
    n += [(end, HORNS, k, 96, 1.2) for k in (60, 64, 67)] + [(end, STRINGS, k, 92, 1.3) for k in (48, 55, 60, 64, 72, 76)]
    n += [(0, TIMPANI, 48, 92, 0.2), (2 * u, TIMPANI, 48, 96, 0.2), (4 * u, TIMPANI, 41, 100, 0.15), (5 * u, TIMPANI, 43, 104, 0.15), (end, TIMPANI, 48, 120, 1.0), (end, BASS, 36, 100, 1.0)]
    n += [(4.4 * u + i * 0.021, HARP, k, 70 + i * 4, 0.6) for i, k in enumerate(penta(C4, 10))]
    n += [(end + 0.14 + i * 0.07, GLOCK, k, 80, 0.4) for i, k in enumerate((96, 100, 103, 108, 103, 108))]
    x = mix(end + 2.2, (0, inst(n, end + 2.2), 1), (end, noise(0.9, 4200, 9500, 61) * np.exp(-ramp(int(0.9 * SR)) / 0.2), 0.09), (end + 0.5, tweet(2400, 0.08), 0.09), (end + 0.6, tweet(2800, 0.09), 0.09), (end + 0.74, tweet(2600, 0.12), 0.08))
    save('win', done(x, 0.17, 0.7), 0.86, 2.5, 0.5)
    # 没过：短、轻、不丧。单簧管和马林巴往下走四个音，最后一个音低八度垫一下
    n = []
    for i, (t, k) in enumerate(((0, 67), (0.2, 64), (0.4, 62), (0.66, 60))):
        d = 0.5 if i == 3 else 0.18
        n += [(t, MARIMBA, k, 100 - i * 5, d), (t, CLARINET, k, 74 - i * 3, d), (t, PIZZ, k - 12, 72, 0.2)]
    n += [(0.66, MARIMBA, 48, 84, 0.6), (0.66, VIBES, 64, 72, 0.6)]
    save('lose', done(inst(n, 1.9), 0.12, 0.4), 0.58, 1.5, 0.35)


def main() -> None:
    global R, save
    R = kit.Renderer(sys.argv[1])
    only = set(sys.argv[2:])
    if only:
        full = save
        save = lambda name, *a: full(name, *a) if name in only else None  # noqa: E731
    for f in (ui, game, skills, reward):
        f()


if __name__ == '__main__':
    main()
