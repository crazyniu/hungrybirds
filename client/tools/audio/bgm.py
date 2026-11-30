#!/usr/bin/env python3
"""背景音乐：现成的 CC0 曲子 Children's March Theme（Cleyton Kauffman；来源、许可见同目录 LICENSE-childrens-march.txt，原包放在哪见 docs/13 第 7 节），
转成能无缝循环的 wav，再由 bgm_mp3.mjs 转 mp3 进包。主页和局内是同一首：
- bgm_play：局内，响度 −23 LUFS，让音效站在前面
- bgm：主页和其余页面，响 2 分贝

循环：整首按 mp3 的整帧凑长度（64.000 → 64.008 秒，差万分之一，听不出）；接缝前留 35 毫秒静音，mp3 编解码的头尾误差都落在那里面
（做法见 bgm_mp3.mjs）。

用法：python3 client/tools/audio/bgm.py <childrens_march_theme.zip 的路径>，然后 ./run.sh art-compress
"""
import hashlib
import io
import sys
import wave
import zipfile
from pathlib import Path

import numpy as np

import kit

SHA256 = 'feea4abc34d3ba19a742603bedc2619b75820e1bef423773ccaae03538f7f02a'
OUT_SR = 32000
FRAME = 1152        # mp3 一帧；整首的长度必须是它的整数倍
FRAMES = 1778
GAP = 0.0352        # 接缝前的静音（秒）
FADE = 0.014        # 静音前收一下（秒）
LOUD = -22.5        # 拉到的响度；压峰值、转 mp3 以后量出来是 −23.0
PEAK = 0.75
HOME_DB = 2.0       # 主页那份响多少


def source(path: Path) -> np.ndarray:
    """原包里的 wav → 单声道波形"""
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != SHA256:
        raise SystemExit(f'{path} 不是留底的那个包')
    z = zipfile.ZipFile(io.BytesIO(data))
    with wave.open(io.BytesIO(z.read(next(n for n in z.namelist() if n.endswith('.wav'))))) as w:
        if (w.getframerate(), w.getsampwidth()) != (kit.SR, 2):
            raise SystemExit('要 44100 Hz、16 位')
        return np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, w.getnchannels()).mean(1) / 32768


def main() -> None:
    x = source(Path(sys.argv[1]))
    x = kit.limit(x * 10 ** ((LOUD - kit.loudness(x)) / 20), PEAK)
    y = kit.resample(x, FRAMES * FRAME)
    gap, fade = int(OUT_SR * GAP), int(OUT_SR * FADE)
    y[-gap:] = 0
    y[-gap - fade:-gap] *= np.cos(np.linspace(0, np.pi / 2, fade)) ** 2
    for name, db in (('bgm_play', 0.0), ('bgm', HOME_DB)):
        kit.write(kit.OUT / f'{name}.wav', y * 10 ** (db / 20), OUT_SR)
        print(f'  {name}: {len(y) / OUT_SR:.3f} 秒，峰值 {np.abs(y).max() * 10 ** (db / 20):.2f}')


if __name__ == '__main__':
    main()
