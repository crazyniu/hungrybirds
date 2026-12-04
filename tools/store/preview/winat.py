# winat.py <mp4>：找通关那一闪的秒数（画面上半部亮度一帧跳 5 以上；搬方块时只是慢慢变亮）
import subprocess, sys, re
f = sys.argv[1]; T0 = 34
out = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(T0), '-i', f, '-vf', 'fps=4,crop=886:700:0:200,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-', '-f', 'null', '-'], capture_output=True, text=True).stdout
ys = [float(x) for x in re.findall(r'YAVG=([\d.]+)', out)]
for i in range(1, len(ys)):
    if ys[i] - ys[i - 1] >= 5:
        print(round(T0 + i / 4, 2)); break
else:
    print('none')
