# 用法：python3 tools/art/queue_block.py client/assets/resources/ui/play/theme/home_queue.png，再 ./run.sh art-compress（2026-12-05 主人：队列方块没有立体感）
# 队列方块（home_queue.png）：灰度图，局内按颜色相乘染色（home.effect）。顶面最亮、正面暗一档、四边和底更暗、深色轮廓，顶上一个洞
import numpy as np, sys
from PIL import Image, ImageDraw, ImageFilter
W, H, S = 444, 408, 4
w, h = W * S, H * S
def poly_mask(pts, r):
    im = Image.new('L', (w, h), 0); d = ImageDraw.Draw(im)
    d.polygon([(x * S, y * S) for x, y in pts], fill=255)
    if r: im = im.filter(ImageFilter.MinFilter(r * 2 + 1)).filter(ImageFilter.MaxFilter(r * 2 + 1))
    return np.asarray(im).astype(np.float32) / 255
def rrect(x0, y0, x1, y1, r):
    im = Image.new('L', (w, h), 0); ImageDraw.Draw(im).rounded_rectangle([x0 * S, y0 * S, x1 * S, y1 * S], r * S, fill=255)
    return np.asarray(im).astype(np.float32) / 255
FX0, FX1, FY0, FY1 = 22, 422, 128, 396   # 正面
TX0, TX1, TY = 70, 374, 52               # 顶面后沿
front = np.maximum(rrect(FX0, FY0, FX1, FY1, 46), rrect(FX0, FY0, FX1, FY0 + 80, 8))
top = poly_mask([(FX0, FY0 + 2), (TX0, TY), (TX1, TY), (FX1, FY0 + 2)], 0)
top = np.asarray(Image.fromarray((top * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14 * S / 4))).astype(np.float32) / 255
top = np.clip((top - 0.5) * 6 + 0.5, 0, 1)
shape = np.maximum(front, top)
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32) / S
# 顶面：后沿 0.93 → 前沿 1.0
v_top = 0.95 + 0.05 * np.clip((yy - TY) / (FY0 - TY), 0, 1)
# 正面：上 0.86 → 下 0.74；左右两边、底边往里 18 像素再暗一截（圆角的厚度）
v_front = 0.86 - 0.12 * np.clip((yy - FY0) / (FY1 - FY0), 0, 1)
dist = np.minimum.reduce([xx - FX0, FX1 - xx, FY1 - yy])
v_front *= 1 - 0.14 * np.clip(1 - dist / 20, 0, 1) ** 1.5
# 正面上沿一道亮边（顶面和正面的转角）
v_front = np.where((yy > FY0) & (yy < FY0 + 22), np.maximum(v_front, 0.95 - 0.09 * (yy - FY0) / 22), v_front)
crease = np.clip(1 - np.abs(yy - FY0) / 2.5, 0, 1) * 0.16
fm = np.clip((yy - FY0) / 4, 0, 1) * front
val = (v_top * (1 - fm) + v_front * fm) * (1 - crease)
# 顶上的洞：椭圆，里面深、上半边更深（洞壁的影子）
cx, cy, rx, ry = 222, 90, 70, 19
e = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
hole = np.clip((1 - e) * 8, 0, 1)
inside = 0.36 + 0.16 * np.clip((yy - (cy - ry)) / (2 * ry), 0, 1)
rim = np.clip(1 - np.abs(e - 1) * 4, 0, 1) * 0.06
val = val * (1 - hole) + inside * hole + rim * (1 - hole)
# 轮廓：外面一圈 3 像素深色
a8 = Image.fromarray((shape * 255).astype(np.uint8))
inner = np.asarray(a8.filter(ImageFilter.MinFilter(3 * S * 2 + 1))).astype(np.float32) / 255
outline = np.clip(shape - inner, 0, 1)
val = val * (1 - outline) + 0.5 * outline
# 底下一点影子（半透明，染成方块颜色的暗色）
g = np.clip(val, 0, 1) * 255
rgba = np.dstack([g, g, g, shape * 255]).astype(np.uint8)
out = Image.fromarray(rgba, 'RGBA').resize((W, H), Image.LANCZOS)
out.save(sys.argv[1])
