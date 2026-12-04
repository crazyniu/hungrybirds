"""上架图导出：Codex 整张画好的宣传图（art/raw/store/posters/，store/gen.sh 出）→ 各商店要的尺寸（docs/10 第 6 节）。

用法：python3 tools/store/export.py
只做等比缩放和居中裁切，不往图上加任何东西（每张图都直接用 AI 生成，不要自己拼）。
出图时要求文字和主体都在中间 64% 宽里，所以裁掉两边不会切到字。
输出 store/images/<商店>/<语言>/<序号>.jpg（JPEG 质量 92；App Store 另有 6.jpg = 局内画面 game.png，各语言同一张）：
  app_store_6.9  1320×2868、app_store_6.5  1284×2778、google_play  1080×1920、wechat  1080×1920（只有中文）；
  google_play/<语言>/feature.jpg  1024×500（没有这种语言的置顶大图就用英文那张）；
  app_store_creative/header.png  3840×1646、search.png  1920×1280：App Store 商店页顶部和搜索结果的创意素材（不带字，各语言同一张，PNG 不带透明）。
"""
import sys
from pathlib import Path

from PIL import Image

REPO = Path(__file__).resolve().parents[2]
SRC = REPO / 'art/raw/store/posters'
OUT = REPO / 'store/images'
SIZES = {
    'app_store_6.9': (1320, 2868),
    'app_store_6.5': (1284, 2778),
    'google_play': (1080, 1920),
    'wechat': (1080, 1920),
}
# App 的语言（docs/10 第 8 节）；置顶大图只有标题不同，标题和英文一样的语言（比如欧洲语言都用英文名）用英文那张
LANGS = ['en', 'zh_CN', 'zh_TW', 'ja', 'ko', 'de', 'fr', 'es', 'pt', 'it', 'ru', 'tr', 'id']
# 只有商店页的语言和孟加拉文（tools/store/briefs.py 的 EXTRA）：只出 App Store 6.9 英寸和 Google Play 手机图，没有置顶大图、局内画面
EXTRA = ['bn', 'vi', 'th', 'ms', 'ar', 'hi', 'pl', 'nl', 'sv', 'da', 'no', 'fi', 'cs', 'hu', 'ro', 'el', 'uk', 'he']


def cover(im: Image.Image, w: int, h: int) -> Image.Image:
    k = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x = (im.width - w) // 2
    y = (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def trim_bands(im: Image.Image) -> Image.Image:
    """切掉上下的纯色带：Codex 照「只留中间一条」的要求画宽图时，常把上下直接涂成平的天、平的草，裁的时候不能带上接缝。"""
    g = im.convert('L')
    w, h = g.size

    def busy(y: int) -> bool:
        row = [g.getpixel((x, y)) for x in range(0, w, 8)]
        m = sum(row) / len(row)
        return (sum((v - m) ** 2 for v in row) / len(row)) ** 0.5 > 12

    top = next(y for y in range(h) if busy(y))
    bottom = next(y for y in range(h - 1, -1, -1) if busy(y))
    return im.crop((0, top + 2, w, bottom - 2)) if bottom - top > h // 3 else im


def main() -> None:
    only = set(sys.argv[1:])  # 只导出这几种语言的上架图（不给就全导）
    for store, (w, h) in SIZES.items():
        for lang in LANGS + EXTRA:
            if only and lang not in only:
                continue
            if store == 'wechat' and lang != 'zh_CN':
                continue
            if lang in EXTRA and store not in ('app_store_6.9', 'google_play'):
                continue
            if lang in EXTRA and not (SRC / f'shot_1_{lang}.png').exists():
                continue
            folder = OUT / store / lang
            folder.mkdir(parents=True, exist_ok=True)
            n = 0
            for i in range(1, 6):
                src = SRC / f'shot_{i}_{lang}.png'
                if not src.exists():
                    print('缺', src)
                    continue
                cover(Image.open(src).convert('RGB'), w, h).save(folder / f'{i}.jpg', quality=92, optimize=True)
                n += 1
            # 局内画面那张（不带字，各语言同一张）：只给 App Store（docs/06 第 7 节）
            game = SRC / 'game.png'
            if store.startswith('app_store') and game.exists() and lang in LANGS:
                cover(Image.open(game).convert('RGB'), w, h).save(folder / '6.jpg', quality=92, optimize=True)
            print(store, lang, n)
    if only:
        return
    for lang in LANGS:
        src = SRC / f'feature_{lang}.png'
        if not src.exists():
            src = SRC / 'feature_en.png'
        if src.exists():
            folder = OUT / 'google_play' / lang
            folder.mkdir(parents=True, exist_ok=True)
            cover(Image.open(src).convert('RGB'), 1024, 500).save(folder / 'feature.jpg', quality=92, optimize=True)
            print('feature', lang)

    # App Store 创意素材（docs/10 第 6 节）
    for name, (w, h) in {'header': (3840, 1646), 'search': (1920, 1280)}.items():
        src = SRC / f'{name}.png'
        if src.exists():
            folder = OUT / 'app_store_creative'
            folder.mkdir(parents=True, exist_ok=True)
            cover(trim_bands(Image.open(src).convert('RGB')), w, h).save(folder / f'{name}.png', optimize=True)
            print('creative', name)


if __name__ == '__main__':
    main()
