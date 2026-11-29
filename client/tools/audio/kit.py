#!/usr/bin/env python3
"""做声音的公共部分：用音色库按谱子渲染、滤波、混响、响度、写 wav。bgm.py（背景音乐）和 sfx.py（音效）都用它。

音色库：FluidR3_GM（MIT 许可，同目录 LICENSE-fluidr3.txt），Debian 的 fluid-soundfont 源码包
（fluid-soundfont_3.1.orig.tar.gz）里的 FluidR3_GM.sf2，不进仓库，跑脚本时给它的路径。
依赖：pip install --no-deps tinysoundfont；pip install numpy
"""
import wave
from pathlib import Path

import numpy as np
import tinysoundfont

SR = 44100  # 渲染用
OUT = Path(__file__).resolve().parents[2] / 'assets' / 'resources' / 'audio'

# GM 音色号
CELESTA, GLOCK, MUSICBOX, VIBES, MARIMBA, XYLO = 8, 9, 10, 11, 12, 13
GUITAR, BASS, PIZZ, HARP, TIMPANI, STRINGS, SLOW = 24, 32, 45, 46, 47, 48, 49
TRUMPET, HORNS, BRASS, CLARINET, PICCOLO, FLUTE, RECORDER, WHISTLE, OCARINA = 56, 60, 61, 71, 72, 73, 74, 78, 79
KALIMBA, STEEL, WOODBLOCK = 108, 114, 115
DRUMS, BRUSH = 'drums', 'brush'  # 打击乐组：标准鼓、刷子鼓（音高 = 哪种打击乐器）

NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
PENTA = [0, 2, 4, 7, 9]


def key(name: str) -> int:
    """音名 → MIDI 音高：C4 = 60，F#4 = 66"""
    k = NAMES[name[0]] + (1 if '#' in name else 0) - (1 if 'b' in name else 0)
    return k + 12 * (int(name[-1]) + 1)


def hz(k: float) -> float:
    return 440.0 * 2 ** ((k - 69) / 12)


def penta(start: int, n: int) -> list:
    """从 start（必须是 C）起往上的 n 个五声音阶音"""
    return [start + 12 * (i // 5) + PENTA[i % 5] for i in range(n)]


class Renderer:
    def __init__(self, sf2: str) -> None:
        self.synth = tinysoundfont.Synth(samplerate=SR)
        self.sf = self.synth.sfload(sf2)
        self.chan: dict = {}

    def channel(self, prog) -> int:
        if prog not in self.chan:
            drum = isinstance(prog, str)
            ch = {DRUMS: 9, BRUSH: 10}[prog] if drum else [c for c in range(16) if c not in (9, 10)][len([p for p in self.chan if not isinstance(p, str)]) % 14]
            # 音色比通道多：一个通道换着用（每轨单独渲染，不会抢）
            for p, c in list(self.chan.items()):
                if c == ch:
                    del self.chan[p]
            self.synth.program_select(ch, self.sf, 128 if drum else 0, {DRUMS: 0, BRUSH: 40}[prog] if drum else prog, drum)
            self.chan[prog] = ch
        return self.chan[prog]

    def stem(self, prog, notes: list, length: float) -> np.ndarray:
        """一种音色一轨。notes：(起始秒, 音高, 力度 1–127, 时值秒) → 单声道波形"""
        ch = self.channel(prog)
        ev = []
        for t, k, vel, dur in notes:
            ev.append((max(0.0, t), 1, int(round(k)), int(np.clip(vel, 1, 127))))
            ev.append((max(0.0, t) + dur, 0, int(round(k)), 0))
        ev.sort(key=lambda e: (e[0], e[1]))
        out = []
        pos = 0
        for t, on, k, vel in ev:
            n = int(t * SR) - pos
            if n > 0:
                out.append(np.frombuffer(bytes(self.synth.generate(n)), dtype=np.float32).copy())
                pos += n
            if on:
                self.synth.noteon(ch, k, vel)
            else:
                self.synth.noteoff(ch, k)
        total = int(length * SR)
        if total > pos:
            out.append(np.frombuffer(bytes(self.synth.generate(total - pos)), dtype=np.float32).copy())
        self.synth.sounds_off(ch)
        self.synth.generate(4096)
        a = np.concatenate(out).reshape(-1, 2).mean(axis=1).astype(np.float64)[:total]
        return np.concatenate([a, np.zeros(total - len(a))])


# ---------------------------------------------------------------- 滤波、响度

def shape(x: np.ndarray, pts: list) -> np.ndarray:
    """频响按 (频率, 分贝) 的折线调（频率取对数插值）；不改相位"""
    n = len(x)
    f = np.maximum(np.fft.rfftfreq(n, 1 / SR), 1.0)
    g = np.interp(np.log(f), np.log([p[0] for p in pts]), [p[1] for p in pts])
    return np.fft.irfft(np.fft.rfft(x) * 10 ** (g / 20), n)


def band(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
    """带通（12 分贝 / 倍频程左右的斜坡）"""
    pts = []
    if lo > 0:
        pts += [(lo / 8, -48), (lo / 2, -14), (lo, 0)]
    else:
        pts += [(1, 0)]
    pts += [(hi, 0), (hi * 2, -14), (hi * 8, -48)]
    return shape(x, pts)


def _k_gain(n: int) -> np.ndarray:
    """K 计权（BS.1770）的频响"""
    w = np.exp(-2j * np.pi * np.fft.rfftfreq(n, 1 / SR) / SR)
    kk = np.tan(np.pi * 1681.974450955533 / SR)
    vh = 10 ** (3.999843853973347 / 20)
    vb = vh ** 0.4996667741545416
    q = 0.7071752369554196
    a0 = 1 + kk / q + kk * kk
    h = ((vh + vb * kk / q + kk * kk) + 2 * (kk * kk - vh) * w + (vh - vb * kk / q + kk * kk) * w**2) / a0 / (1 + 2 * (kk * kk - 1) / a0 * w + (1 - kk / q + kk * kk) / a0 * w**2)
    kk = np.tan(np.pi * 38.13547087602444 / SR)
    q = 0.5003270373238773
    a0 = 1 + kk / q + kk * kk
    h2 = (1 - 2 * w + w**2) / (1 + 2 * (kk * kk - 1) / a0 * w + (1 - kk / q + kk * kk) / a0 * w**2)
    return np.abs(h * h2)


def loudness(x: np.ndarray) -> float:
    """响度（LUFS，单声道；按 400 毫秒一块、两道门限，静音的地方不算）"""
    y = np.fft.irfft(np.fft.rfft(x) * _k_gain(len(x)), len(x))
    b, hop = int(SR * 0.4), int(SR * 0.1)
    if len(y) < b:
        y = np.concatenate([y, np.zeros(b - len(y))])
    c = np.concatenate([[0], np.cumsum(y * y)])
    p = np.array([(c[i + b] - c[i]) / b for i in range(0, len(y) - b + 1, hop)])
    p = p[p > 10 ** (-70 / 10)]
    if not len(p):
        return -99.0
    p2 = p[p > p.mean() * 0.1]
    return -0.691 + 10 * np.log10(p2.mean())


# ---------------------------------------------------------------- 混响、限幅、采样率

def impulse(sec: float, seed: int = 3, pre: float = 0.012, dark: float = 5200) -> np.ndarray:
    """一段指数衰减的噪声当混响：去掉低频轰鸣，高频收一收，听起来是木头房间、不是浴室"""
    n = int(SR * sec)
    t = np.arange(n) / SR
    ir = np.random.default_rng(seed).standard_normal(n) * np.exp(-t * (6.9 / sec))
    ir[: int(SR * pre)] = 0
    ir = band(np.concatenate([ir, np.zeros(n)]), 220, dark)[:n]
    return ir / np.sqrt((ir**2).sum())


def convolve(x: np.ndarray, ir: np.ndarray) -> np.ndarray:
    size = len(x) + len(ir)
    return np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)


def reverb(x: np.ndarray, wet: float = 0.14, sec: float = 0.5, seed: int = 3) -> np.ndarray:
    if wet <= 0:
        return x
    y = convolve(x, impulse(sec, seed))
    y = wet * y
    y[: len(x)] += x
    return y


def limit(x: np.ndarray, ceil: float, win: float = 0.004) -> np.ndarray:
    """峰值压到 ceil 以内：提前看一小段，增益平滑地降下去再回来"""
    n = max(1, int(SR * win))
    a = np.abs(x)
    env = a.copy()
    k = 1
    while k < n:  # 往两边各看 n 个采样的最大值
        s = min(k, n - k)
        env = np.maximum(env, np.maximum(np.concatenate([env[s:], np.zeros(s)]), np.concatenate([np.zeros(s), env[:-s]])))
        k += s
    g = np.minimum(1, ceil / np.maximum(env, 1e-9))
    h = np.hanning(2 * n + 1)
    g = np.convolve(np.pad(g, n, mode='edge'), h / h.sum(), mode='valid')
    return np.clip(x * g, -ceil, ceil)


def resample(x: np.ndarray, n: int) -> np.ndarray:
    """整段重采样成 n 点（按频谱做，头尾当成是接着的：循环的音乐正好，音效头尾都是静音也没事）"""
    X = np.fft.rfft(x)
    m = n // 2 + 1
    Y = np.zeros(m, complex)
    k = min(m, len(X))
    Y[:k] = X[:k]
    # 最上面 3% 慢慢收掉，免得在截止频率上振铃
    edge = int(min(m, len(X)) * 0.97)
    Y[edge:k] *= np.cos(np.linspace(0, np.pi / 2, k - edge)) ** 2
    return np.fft.irfft(Y, n) * (n / len(x))


def write(path: Path, x: np.ndarray, sr: int) -> None:
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
