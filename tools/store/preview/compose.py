"""在 Mac 上跑（要 ffmpeg）。docs/10 第 6 节「App 预览视频」。
"""
# compose.py <语言> <L19.mp4> <L50.mp4> <字幕目录> <输出.mp4> '<片段 JSON>'
# 片段：[[源(0=L19,1=L50), 起点秒, 时长秒, 字幕号 1-5]]，片段之间 0.3 秒淡入淡出；字幕在片段内淡入淡出
import json, subprocess, sys
lang, a, b, capdir, out, segs = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5], json.loads(sys.argv[6])
X = 0.3
inp = ['-i', a, '-i', b]
for i in range(1, 6): inp += ['-loop', '1', '-framerate', '30', '-i', f'{capdir}/{lang}_shot_{i}.png']
f = []; t = 0; starts = []
for k, (src, st, du, cap) in enumerate(segs):
    f.append(f'[{src}:v]trim={st}:{st+du},setpts=PTS-STARTPTS,fps=30,scale=886:1920,setsar=1,format=yuv420p[v{k}]')
    f.append(f'[{src}:a]atrim={st}:{st+du},asetpts=PTS-STARTPTS,aresample=48000[a{k}]')
    starts.append(t); t += du - X
total = t + X
cur, acur = 'v0', 'a0'
for k in range(1, len(segs)):
    off = starts[k]
    f.append(f'[{cur}][v{k}]xfade=transition=fade:duration={X}:offset={off:.3f}[x{k}]'); cur = f'x{k}'
    f.append(f'[{acur}][a{k}]acrossfade=d={X}[y{k}]'); acur = f'y{k}'
for k, (src, st, du, cap) in enumerate(segs):
    s0 = starts[k] + (0.15 if k else 0.3); d = du - X - 0.35
    f.append(f'[{1+cap}:v]trim=0:{d:.3f},setpts=PTS-STARTPTS+{s0:.3f}/TB,format=rgba,fade=t=in:st={s0:.3f}:d=0.25:alpha=1,fade=t=out:st={s0+d-0.25:.3f}:d=0.25:alpha=1[c{k}]')
    f.append(f'[{cur}][c{k}]overlay=0:0:eof_action=pass:enable=between(t\\,{s0:.3f}\\,{s0+d:.3f})[o{k}]'); cur = f'o{k}'
f.append(f'[{acur}]afade=t=out:st={total-1.2:.3f}:d=1.2,volume=1.0[aout]')
cmd = ['ffmpeg', '-v', 'error', '-y'] + inp + ['-filter_complex', ';'.join(f), '-map', f'[{cur}]', '-map', '[aout]', '-t', f'{total:.3f}',
       '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-pix_fmt', 'yuv420p', '-r', '30', '-b:v', '6M', '-maxrate', '8M', '-bufsize', '12M',
       '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', out]
subprocess.run(cmd, check=True)
print(out, round(total, 2))
