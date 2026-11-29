#!/usr/bin/env python3
"""两首背景音乐：谱子写在这里（原创），用真实乐器采样渲染成能无缝循环的 wav，再由 bgm_mp3.mjs 转 mp3 进包。
- bgm：主页和外围。清晨的树林，轻快，长笛 / 口哨主旋律（开头的 sol–mi 像布谷鸟叫），拨弦、马林巴、吉他、低音提琴、沙锤。
- bgm_play：局内。同一个调，更轻：马林巴和拇指琴的分解和弦垫着，颤音琴、单簧管偶尔说一句，中高音留给音效。
两首都是 C 大调（旋律以五声音阶为主），和音效同调。

循环：尾音绕回开头；最后一拍不放新音，接缝前留 35 毫秒的静音，mp3 编解码的头尾误差都落在那里面，接上去听不出来
（做法见 bgm_mp3.mjs）。

用法：python3 client/tools/audio/bgm.py <FluidR3_GM.sf2 的路径>，然后 ./run.sh art-compress
"""
import sys

import numpy as np

import kit
from kit import BASS, BRUSH, CLARINET, DRUMS, FLUTE, GLOCK, GUITAR, HARP, KALIMBA, MARIMBA, PIZZ, SLOW, SR, STRINGS, VIBES, WHISTLE, key

OUT_SR = 32000
FRAME = 1152        # mp3 一帧；整首的长度必须是它的整数倍
TAIL = 5.0          # 尾音多渲染几秒，绕回开头

# 和弦：低音、吉他的四根弦、拨弦的两个音、分解和弦的四个音
CHORDS = {
    'C': ('C3', 'G2', ('C4', 'E4', 'G4', 'C5'), ('E4', 'G4'), ('C4', 'E4', 'G4', 'C5')),
    'Am': ('A2', 'E3', ('A3', 'C4', 'E4', 'A4'), ('E4', 'A4'), ('A3', 'C4', 'E4', 'A4')),
    'F': ('F2', 'C3', ('C4', 'F4', 'A4', 'C5'), ('F4', 'A4'), ('F3', 'A3', 'C4', 'F4')),
    'G': ('G2', 'D3', ('B3', 'D4', 'G4', 'B4'), ('D4', 'G4'), ('G3', 'B3', 'D4', 'G4')),
    'Em': ('E3', 'B2', ('B3', 'E4', 'G4', 'B4'), ('E4', 'G4'), ('G3', 'B3', 'E4', 'G4')),
    'Dm': ('D3', 'A2', ('A3', 'D4', 'F4', 'A4'), ('F4', 'A4'), ('A3', 'D4', 'F4', 'A4')),
}


class Song:
    def __init__(self, frames: int, bars: int, swing: float, seed: int) -> None:
        self.n32 = frames * FRAME
        self.sec = self.n32 / OUT_SR
        self.beat = self.sec / (bars * 4)
        self.swing = swing
        self.rng = np.random.default_rng(seed)
        self.parts: dict = {}

    def at(self, beat: float) -> float:
        """第几拍 → 第几秒。后半拍往后晚一点（摇摆）"""
        i = np.floor(beat)
        f = beat - i
        f = f * self.swing / 0.5 if f < 0.5 else self.swing + (f - 0.5) * (1 - self.swing) / 0.5
        return (i + f) * self.beat

    def put(self, part: str, beat: float, k, vel: float, dur: float, loose: float = 0.005) -> None:
        """往一轨里放一个音（拍、音名或音高、力度、几拍）。时间和力度随机偏一点，不像机器"""
        k = key(k) if isinstance(k, str) else k
        t = self.at(beat) + self.rng.normal(0, loose)
        self.parts.setdefault(part, []).append((max(0.0, t), k, vel + self.rng.normal(0, 2.5), max(0.04, dur * self.beat)))

    def line(self, part: str, bar: int, text: str, vel: float = 84, gate: float = 0.92, up: int = 0) -> None:
        """一条旋律：'G5:1 E5:.5 r:.5 | …'（r = 停），每小节核对正好 4 拍。每小节头一拍重一点、长音轻轻收"""
        for i, b in enumerate(x for x in text.split('|') if x.strip()):
            t = 0.0
            for tok in b.split():
                n, d = tok.split(':')
                d = float(d)
                if n != 'r':
                    acc = 5 if t % 2 == 0 else (-5 if t % 1 else 0)
                    self.put(part, (bar + i) * 4 + t, key(n) + up, vel + acc, d * gate, 0.004)
                t += d
            assert abs(t - 4) < 1e-6, f'{part} 第 {bar + i + 1} 小节是 {t} 拍：{b}'

    # ---- 伴奏
    def bass(self, bar: int, chord: str, beats: float = 4, start: float = 0, vel: float = 84, walk: str | None = None) -> None:
        root, fifth = CHORDS[chord][:2]
        b = bar * 4 + start
        self.put('bass', b, root, vel, 1.5 if beats == 4 else 1.2)
        if beats == 4:
            self.put('bass', b + 2, fifth, vel - 10, 1.2 if walk else 1.5)
            if walk:
                self.put('bass', b + 3.5, walk, vel - 14, 0.42)

    def strum(self, bar: int, chord: str, hits=((0, 'd', 66), (1, 'd', 82), (1.5, 'u', 58), (2.5, 'u', 64), (3, 'd', 80), (3.5, 'u', 56)), start: float = 0, beats: float = 4) -> None:
        s = [key(k) for k in CHORDS[chord][2]]
        for b, way, vel in hits:
            if not start <= b < start + beats:
                continue
            order = s if way == 'd' else s[:0:-1]
            for i, k in enumerate(order):
                self.put('guitar', bar * 4 + b + i * 0.022, k, vel - i * 3, 0.42, 0.003)

    def chop(self, bar: int, chord: str, beats=(1, 3), vel: float = 74) -> None:
        for b in beats:
            for k in CHORDS[chord][3]:
                self.put('pizz', bar * 4 + b, k, vel, 0.3)

    def arp(self, part: str, bar: int, chord: str, idx=(0, 2, 1, 2, 3, 2, 1, 2), vel: float = 58, step: float = 0.5, start: float = 0, up: int = 0) -> None:
        s = [key(k) for k in CHORDS[chord][4]]
        for i, j in enumerate(idx):
            if j is not None:
                self.put(part, bar * 4 + start + i * step, s[j] + up, vel + (6 if i % 4 == 0 else 0), step * 1.1)

    def pad(self, bar: int, chord: str, bars: float = 1, vel: float = 56) -> None:
        s = [key(k) for k in CHORDS[chord][4]]
        for k in (s[0], s[1] + 12 if s[1] < 57 else s[1], s[2]):
            self.put('pad', bar * 4, k, vel, bars * 4 * 0.97, 0.01)

    def gliss(self, bar: int, start: float, notes: list, span: float, vel: float = 60) -> None:
        for i, k in enumerate(notes):
            self.put('harp', bar * 4 + start + span * i / len(notes), k, vel + i * 2, 0.8, 0.002)

    def drums(self, part: str, bar: int, hits) -> None:
        for b, k, vel in hits:
            self.put(part, bar * 4 + b, k, vel, 0.2, 0.004)

    def chirps(self, bar: int, start: float, calls) -> None:
        for dt, f, k in calls:
            self.parts.setdefault('birds', []).append((self.at(bar * 4 + start) + dt, f, k))


def bird_call(f: float, sec: float) -> np.ndarray:
    """一声小鸟叫：正弦音很快地往上扬再落一点"""
    n = int(SR * sec)
    x = np.linspace(0, 1, n)
    fr = f * (1 + 0.22 * np.sin(np.pi * np.minimum(1, x * 1.35)) - 0.06 * x)
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.sin(np.pi * x) ** 1.4


def render(r: kit.Renderer, song: Song, mix: dict, target: float, tilt: list) -> np.ndarray:
    """每种乐器单独渲染成一轨 → 调频响 → 按响度定主次 → 混响 → 尾音绕回开头"""
    n = round(song.sec * SR)
    total = np.zeros(n + int(TAIL * SR))
    send = np.zeros(len(total))
    for part, notes in song.parts.items():
        prog, level, wet, eq = mix[part]
        if part == 'birds':
            x = np.zeros(len(total))
            for t, f, k in notes:
                c = bird_call(f, 0.09)
                i = int(t * SR)
                x[i:i + len(c)] += c * k
        else:
            x = r.stem(prog, notes, len(total) / SR)
        x = kit.shape(x, eq) if eq else x
        x *= 10 ** ((level - kit.loudness(x)) / 20)
        total += x
        send += x * wet
    y = kit.convolve(send, kit.impulse(1.3, 11, 0.018, 4600))
    total += y[: len(total)]
    loop = total[:n].copy()
    loop[: len(total) - n] += total[n:]
    loop = kit.shape(loop, tilt)
    loop *= 10 ** ((target - kit.loudness(loop)) / 20)
    loop = kit.limit(loop, 0.62)
    # 接缝：第 1 拍之前留 35 毫秒静音（前面 14 毫秒淡出），mp3 的编解码延迟（1105 个采样 = 34.5 毫秒）落在里面
    gap, fade = int(SR * 0.0352), int(SR * 0.014)
    loop[n - gap:] = 0
    loop[n - gap - fade:n - gap] *= np.cos(np.linspace(0, np.pi / 2, fade)) ** 2
    return loop


# ---------------------------------------------------------------- 主页

def home() -> Song:
    s = Song(1905, 32, 0.57, 5)      # 68.6 秒，每分钟 112 拍
    prog = ['C', 'Am', 'F', 'G', 'C', 'Am', 'F/G', 'C',
            'C', 'Am', 'F', 'G', 'C', 'Am', 'Dm/G', 'C',
            'F', 'G', 'Em', 'Am', 'Dm', 'G', 'C', 'G',
            'C', 'Am', 'F', 'G', 'C', 'Am', 'F/G', 'C']
    # ---- 旋律
    s.line('flute', 0, '''G5:1 E5:1 r:.5 C5:.5 D5:.5 E5:.5 | G5:1 E5:1 r:.5 A4:.5 C5:.5 D5:.5 | A5:1 G5:.5 E5:.5 D5:.5 C5:.5 D5:.5 E5:.5 | D5:1.5 E5:.5 D5:1 r:1 |
        G5:1 E5:1 r:.5 C5:.5 D5:.5 E5:.5 | G5:1 A5:1 r:.5 E5:.5 G5:.5 A5:.5 | C6:1 A5:.5 G5:.5 E5:.5 D5:.5 E5:.5 G5:.5 | E5:1 D5:.5 E5:.5 C5:1 r:1''', 82)
    s.line('whistle', 8, '''G5:.5 A5:.5 G5:.5 E5:.5 r:.5 C5:.5 D5:.5 E5:.5 | G5:.5 A5:.5 G5:.5 E5:.5 r:.5 A4:.5 C5:.5 D5:.5 | A5:.5 C6:.5 A5:.5 G5:.5 E5:.5 D5:.5 C5:.5 E5:.5 | D5:1 G5:1 D5:1 r:1 |
        G5:1 E5:1 r:.5 C5:.5 D5:.5 E5:.5 | A5:1 C6:1 r:.5 A5:.5 G5:.5 E5:.5 | D5:.5 E5:.5 G5:.5 A5:.5 B5:.5 A5:.5 G5:.5 D5:.5 | E5:.5 D5:.5 C5:1 r:2''', 80)
    s.line('counter', 8, 'E4:2 G4:2 | A4:2 E4:2 | F4:2 A4:2 | B4:2 G4:2 | E4:2 G4:2 | A4:2 C5:2 | A4:2 B4:2 | G4:2 r:2', 70, 0.96)
    s.line('clarinet', 16, 'A4:1 C5:1 A5:1.5 G5:.5 | G5:2 r:.5 D5:.5 E5:.5 G5:.5 | E5:1.5 G5:.5 B5:1 G5:1 | A5:2.5 r:.5 E5:.5 G5:.5', 80, 0.97)
    s.line('flute', 20, 'A5:1 F5:.5 A5:.5 D6:1 C6:1 | B5:1 G5:.5 A5:.5 B5:1 D6:1 | C6:1 G5:1 E5:1 G5:1 | D6:.5 C6:.5 A5:.5 G5:.5 E5:.5 D5:.5 G5:1', 84)
    last = '''G5:1 E5:1 r:.5 C5:.5 D5:.5 E5:.5 | G5:1 E5:1 r:.5 A4:.5 C5:.5 D5:.5 | A5:.5 C6:.5 A5:.5 G5:.5 E5:.5 D5:.5 C5:.5 E5:.5 | D5:1.5 E5:.5 G5:1 r:1 |
        G5:1 E5:1 r:.5 C5:.5 D5:.5 E5:.5 | G5:1 A5:1 r:.5 E5:.5 G5:.5 A5:.5 | C6:1 A5:.5 G5:.5 A5:.5 G5:.5 E5:.5 D5:.5 | C5:.5 r:.5 G5:.5 r:.5 C6:.5 r:1.5'''
    s.line('flute', 24, last, 88)
    s.line('whistle', 24, last, 74)
    s.line('counter', 24, 'E4:2 G4:2 | A4:2 E4:2 | F4:2 A4:2 | B4:2 G4:2 | E4:2 G4:2 | A4:2 C5:2 | A4:2 B4:2 | C5:.5 r:3.5', 72, 0.96)
    # 钟琴：一句说完答一句
    for bar, t in ((3, 'r:3 G5:.5 A5:.5'), (7, 'r:2 C6:.5 E6:.5 G6:.5 r:.5'), (11, 'r:3 D6:.5 E6:.5'), (15, 'r:2 G5:.5 C6:.5 E6:.5 G6:.5'),
                   (17, 'r:1 D6:.5 G6:.5 r:2'), (19, 'r:1 C6:.5 E6:.5 A6:1 r:1'), (27, 'r:3 G5:.5 A5:.5'), (31, 'C6:.5 r:.5 G6:.5 r:.5 C7:.5 r:1.5')):
        s.line('glock', bar, t, 78)
    for bar in range(24, 31):
        s.line('glock', bar, 'G6:1 E6:1 r:2' if bar % 4 in (0, 1) else 'r:4', 60)
    # ---- 伴奏
    for bar, c in enumerate(prog):
        a, b = (c.split('/') + [''])[:2]
        sec = bar // 8
        stop = bar == 31
        nxt = (prog[(bar + 1) % 32]).split('/')[0]
        walk = {'C': 'B2', 'Am': 'B2', 'F': 'G2', 'G': 'F2', 'Em': 'D3', 'Dm': 'C3'}[nxt]
        if stop:
            for t in (0, 1, 2):
                s.put('bass', bar * 4 + t, 'C3', 88, 0.45)
                s.strum(bar, 'C', ((t, 'd', 80),))
                s.chop(bar, 'C', (t,), 80)
                s.arp('marimba', bar, 'C', (0,), 74, 0.5, t)
                s.drums('brush', bar, ((t, 38, 60),))
            continue
        if b:
            s.bass(bar, a, 2)
            s.bass(bar, b, 2, 2)
        else:
            s.bass(bar, a, 4, 0, 84, walk if sec in (1, 3) else None)
        # 第一段只有拨弦敲后半拍；第二段起吉他进来
        if sec in (0, 3):
            s.chop(bar, a, (1,) if b else (1, 3))
            if b:
                s.chop(bar, b, (3,))
        if sec in (1, 3):
            s.strum(bar, a, beats=2 if b else 4)
            if b:
                s.strum(bar, b, start=2, beats=2)
        if sec == 2:
            s.arp('guitar', bar, a, (0, 2, 3, 2, 1, 2, 3, 2), 66)
            s.chop(bar, a, (1.5, 3.5), 60)
        if sec in (0, 1, 3):
            s.arp('marimba', bar, a, (0, 2, 1, 2) if b else (0, 2, 1, 2, 3, 2, 1, 2), 60)
            if b:
                s.arp('marimba', bar, b, (0, 2, 1, 2), 60, 0.5, 2)
        if sec >= 2:
            s.pad(bar, a, 0.5 if b else 1, 58)
        # 打击
        s.drums('shaker', bar, [(i * 0.5, 70, (44, 60, 48, 62)[i % 4]) for i in range(8)])
        if sec in (0, 2):
            s.drums('wood', bar, ((1.5, 76, 58), (3, 77, 62)))
        if sec in (1, 3):
            s.drums('brush', bar, ((0, 36, 58), (1, 38, 62), (2.5, 36, 50), (3, 38, 66)))
            s.drums('wood', bar, ((1.5, 76, 54), (3.5, 76, 46)))
        if sec == 3:
            s.drums('tamb', bar, ((1, 54, 52), (3, 54, 56)))
        if bar % 4 == 0:
            s.drums('tri', bar, ((0, 81, 62),))
        if sec == 2 and bar % 2:
            s.drums('tri', bar, ((2, 80, 50),))
    up = kit.penta(60, 10)
    s.gliss(15, 3, up, 1.0, 52)
    s.gliss(23, 3, up, 1.0, 58)
    # 远处的小鸟（很轻）
    for bar, st, f in ((3, 3.2, 3500), (7, 3.1, 3900), (15, 2.4, 3300), (19, 2.6, 3700), (27, 3.2, 3500)):
        s.chirps(bar, st, ((0, f, 1), (0.13, f * 1.12, 0.8), (0.24, f * 1.06, 0.6)))
    return s


HOME_MIX = {
    # 乐器、响度、送多少混响、频响
    'flute': (FLUTE, -21, 0.22, [(120, -18), (260, 0), (1800, 0), (3400, -2.5), (9000, -4)]),
    'whistle': (WHISTLE, -23, 0.22, [(200, -18), (400, 0), (2400, -1), (4000, -4), (9000, -8)]),
    'clarinet': (CLARINET, -21.5, 0.24, [(120, -12), (240, 0), (2200, 0), (3600, -3), (9000, -5)]),
    'counter': (CLARINET, -29, 0.26, [(120, -12), (220, 0), (2000, -1), (5000, -6)]),
    'glock': (GLOCK, -30, 0.30, [(400, -12), (900, 0), (4000, -1), (9000, -6)]),
    'marimba': (MARIMBA, -29, 0.16, None),
    'pizz': (PIZZ, -28.5, 0.22, [(90, -12), (200, 0), (3000, 0), (8000, -4)]),
    'guitar': (GUITAR, -28.5, 0.14, [(90, -14), (190, -2), (320, 0), (2600, 0), (5000, -3)]),
    'bass': (BASS, -24.5, 0.04, [(40, -8), (70, 0), (900, 1), (4000, -4)]),
    'pad': (STRINGS, -33, 0.30, [(120, -14), (260, -2), (1400, 0), (3000, -6), (8000, -14)]),
    'harp': (HARP, -29, 0.30, None),
    'shaker': (DRUMS, -38, 0.08, [(1500, -12), (3500, 0), (7000, 0), (12000, -8)]),
    'wood': (DRUMS, -36, 0.20, [(300, -8), (800, 0), (3000, -2), (8000, -8)]),
    'brush': (BRUSH, -32.5, 0.10, [(60, -4), (120, 0), (4000, -2), (10000, -8)]),
    'tamb': (DRUMS, -39, 0.14, [(1500, -12), (4000, 0), (9000, -6)]),
    'tri': (DRUMS, -40, 0.20, [(1500, -10), (4000, -2), (9000, -8)]),
    'birds': (None, -38, 0.45, None),
}


# ---------------------------------------------------------------- 局内

def play() -> Song:
    s = Song(2135, 32, 0.53, 9)      # 76.9 秒，每分钟 100 拍
    prog = ['C', 'C', 'Am', 'Am', 'F', 'F', 'G', 'G',
            'C', 'C', 'Em', 'Em', 'F', 'F', 'G', 'G',
            'Am', 'Am', 'F', 'F', 'C', 'C', 'G', 'G',
            'F', 'G', 'Em', 'Am', 'Dm', 'G', 'C', 'C']
    s.line('vibes', 0, 'r:4 | r:2 G4:.5 A4:.5 C5:1 | E5:2 D5:1 C5:1 | A4:3 r:1 | r:4 | r:2 A4:.5 C5:.5 D5:1 | E5:1.5 D5:.5 D5:2 | r:4', 70, 1.1)
    s.line('vibes', 8, 'r:2 E5:1 G5:1 | E5:3 r:1 | D5:1 B4:1 G4:2 | r:4 | r:2 A4:1 C5:1 | D5:2 C5:1 A4:1 | G4:3 r:1 | r:4', 70, 1.1)
    s.line('clarinet', 16, 'E5:1.5 D5:.5 C5:1 A4:1 | C5:3 r:1 | A4:1.5 C5:.5 D5:1 E5:1 | D5:3 r:1 | G4:1 C5:1 E5:1 D5:1 | C5:3 r:1 | D5:1 E5:1 D5:1 B4:1 | G4:3 r:1', 64, 0.97)
    s.line('vibes', 24, 'A4:1 C5:1 D5:1 E5:1 | D5:2 B4:2 | G4:1 B4:1 E5:1 D5:1 | C5:3 r:1 | F4:1 A4:1 C5:1 D5:1 | B4:1 D5:1 G4:2 | C5:2 r:2 | r:4', 70, 1.1)
    for bar, c in enumerate(prog):
        stop = bar >= 30
        if bar == 31:
            continue
        s.bass(bar, c, 4, 0, 74)
        if bar == 30:
            s.arp('marimba', bar, c, (0, 2, 1, 2, 3, None, None, None), 58)
            s.pad(bar, c, 0.8, 50)
            continue
        s.arp('marimba', bar, c, (0, 2, 1, 2, 3, 2, 1, 2) if bar % 2 == 0 else (0, 2, 3, 2, 1, 2, 3, 2), 56)
        if bar % 2 == 0:
            s.pad(bar, c, 2 if bar < 24 else 1, 52)
        elif bar >= 24:
            s.pad(bar, c, 1, 52)
        if 8 <= bar < 24:
            s.arp('kalimba', bar, c, (None, None, 3, None, None, 2, None, 1) if bar % 2 == 0 else (None, 3, None, None, 2, None, None, None), 62, 0.5, 0, 12 if c in ('F', 'G') else 0)
        if bar >= 24 or 8 <= bar < 16:
            s.chop(bar, c, (1.5, 3.5), 56)
        s.drums('shaker', bar, [(i * 0.5, 70, (40, 56, 44, 58)[i % 4]) for i in range(8)])
        if bar % 4 == 3:
            s.drums('wood', bar, ((2, 77, 50), (2.5, 76, 46), (3, 77, 52)))
    for bar in (0, 8, 16, 24):
        root = key(CHORDS[prog[bar]][4][0])
        s.gliss(bar, 0, [root, root + 7, root + 12, root + 16 if prog[bar] != 'Am' else root + 15, root + 19], 0.9, 54)
    return s


PLAY_MIX = {
    'vibes': (VIBES, -25, 0.26, [(120, -12), (240, 0), (2200, -1), (5000, -6)]),
    'clarinet': (CLARINET, -26, 0.28, [(120, -12), (240, 0), (2000, -1), (3600, -5), (9000, -9)]),
    'marimba': (MARIMBA, -28, 0.18, [(100, -3), (200, 0), (2000, 0), (5000, -5)]),
    'kalimba': (KALIMBA, -31, 0.24, [(160, -10), (300, 0), (2600, -2), (6000, -8)]),
    'pizz': (PIZZ, -33, 0.24, [(90, -12), (200, 0), (2400, 0), (6000, -6)]),
    'bass': (BASS, -27, 0.04, [(40, -8), (70, 0), (800, 1), (3000, -6)]),
    'pad': (SLOW, -31, 0.30, [(120, -12), (240, -1), (1200, 0), (2600, -7), (8000, -16)]),
    'harp': (HARP, -31, 0.30, [(160, -8), (300, 0), (3000, -2), (8000, -8)]),
    'shaker': (DRUMS, -42, 0.10, [(1500, -12), (3500, 0), (6500, 0), (11000, -10)]),
    'wood': (DRUMS, -39, 0.24, [(300, -8), (800, 0), (2500, -3), (8000, -10)]),
}


def main() -> None:
    r = kit.Renderer(sys.argv[1])
    for name, song, mix, target, tilt in (
            ('bgm', home(), HOME_MIX, -20.5, [(30, -10), (60, 0), (900, 0), (2600, -1.5), (5000, -2), (12000, -5)]),
            ('bgm_play', play(), PLAY_MIX, -23.0, [(30, -10), (60, 0), (900, 0), (2400, -3), (5000, -4), (12000, -8)])):
        x = kit.resample(render(r, song, mix, target, tilt), song.n32)
        kit.write(kit.OUT / f'{name}.wav', x, OUT_SR)
        print(f'  {name}: {song.sec:.2f} 秒，每分钟 {60 / song.beat:.1f} 拍，峰值 {np.abs(x).max():.2f}')


if __name__ == '__main__':
    main()
