# 从 Silkscreen Bold 取字标用到的字形（125 单位一格），输出贴进 client/assets/scripts/studio/art.ts 的 GLYPHS。
# 用法：python3 art/studio-splash/glyphs.py art/studio-splash/silkscreen.woff2 litejoygams（要 fonttools、brotli）
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import RecordingPen
f = TTFont(sys.argv[1]); gs = f.getGlyphSet(); cmap = f.getBestCmap()
U = 125
def inside(contours, x, y):
    # even-odd ray casting over polygon contours
    c = False
    for poly in contours:
        n = len(poly)
        for i in range(n):
            x1, y1 = poly[i]; x2, y2 = poly[(i + 1) % n]
            if (y1 > y) != (y2 > y):
                xi = x1 + (y - y1) * (x2 - x1) / (y2 - y1)
                if xi > x: c = not c
    return c
out = {}
for ch in sys.argv[2]:
    g = cmap[ord(ch)]; p = RecordingPen(); gs[g].draw(p)
    contours = []; cur = []
    for op, pts in p.value:
        if op == 'moveTo': cur = [pts[0]]
        elif op == 'lineTo': cur.append(pts[0])
        elif op in ('closePath', 'endPath'): contours.append(cur); cur = []
        else: raise SystemExit('curve in ' + ch)
    b = BoundsPen(gs); gs[g].draw(b)
    adv = f['hmtx'][g][0] // U
    top = 5
    assert b.bounds[1] >= 0 and b.bounds[3] <= top * U, (ch, b.bounds)
    rows = []
    for r in range(top):
        y = (top - r - 0.5) * U
        rows.append(''.join('#' if inside(contours, (c + 0.5) * U, y) else '.' for c in range(adv)))
    out[ch] = rows
    print(ch, adv, rows)
# kerning check
print('GPOS lookups', len(f['GPOS'].table.LookupList.Lookup) if f['GPOS'].table.LookupList else 0,
      [fr.FeatureTag for fr in f['GPOS'].table.FeatureList.FeatureRecord])
