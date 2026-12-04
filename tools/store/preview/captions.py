"""App 预览视频的字幕：5 句和上架图标题相同（tools/store/briefs.py 的 TITLES），每种语言一张 886×1920 透明 PNG → art/raw/store/preview/cap/<语言>_shot_<n>.png。
白字深蓝描边，压在画面上方的天空和蘑菇房子那块；中日韩优先一行，两行时挑最匀的断点。字体用游戏自己的（art/raw/fonts 的原字体，不进仓库）。docs/10 第 6 节。
"""
import sys
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
R=str(Path(__file__).resolve().parents[3])+'/'
sys.path.insert(0,R+'tools/store'); import briefs
FONT={'zh_CN':R+'art/raw/fonts/KNMaiyuan-Regular.ttf','zh_TW':R+'art/raw/fonts/KNMaiyuan-Regular.ttf','ja':R+'art/raw/fonts/KNMaiyuan-Regular.ttf','ko':R+'art/raw/fonts/ResourceHanRoundedKR-Bold.ttf','bn':R+'client/assets/resources/font/game_bn.ttf'}
OUT=R+'art/raw/store/preview/cap/'; Path(OUT).mkdir(parents=True,exist_ok=True)
W,H=886,1920; BLUE=(23,52,120)
def lines_for(text,font,maxw,d):
    if d.textlength(text,font=font)<=maxw: return [text]
    cuts=[]
    for i,c in enumerate(text):
        if c==' ': cuts.append((text[:i],text[i+1:]))
        elif c in '，、ををは' and i<len(text)-2: cuts.append((text[:i+1],text[i+1:]))
    if not cuts: return [text,'']
    return list(min(cuts,key=lambda ab:max(d.textlength(ab[0],font=font),d.textlength(ab[1],font=font))))
def render(lang,shot,text):
    fp=FONT.get(lang,R+'client/assets/boot/game.ttf')
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    for size in range(118,60,-4):
        f=ImageFont.truetype(fp,size); L=lines_for(text,f,760,d)
        if len(L)<=2 and '' not in L and all(d.textlength(l,font=f)<=760 for l in L): break
    lh=int(size*1.18); y0=330-lh*len(L)//2
    for i,l in enumerate(L):
        y=y0+i*lh
        d.text((W//2+6,y+8),l,font=f,fill=(0,0,0,90),anchor='mt',stroke_width=size//7,stroke_fill=(0,0,0,90))
        d.text((W//2,y),l,font=f,fill='white',anchor='mt',stroke_width=size//8,stroke_fill=BLUE)
    im.save(f'{OUT}{lang}_{shot}.png')
langs=briefs.LANGS+['bn']
for lang in langs:
    for shot in briefs.TITLES: render(lang,shot,briefs.TITLES[shot][lang])
# preview sheet
sh=Image.new('RGB',(886//2*5,int(560/2)*len(langs)),(120,170,220))
for j,lang in enumerate(langs):
    for i,shot in enumerate(briefs.TITLES):
        c=Image.open(f'{OUT}{lang}_{shot}.png').crop((0,120,886,680)).resize((443,280)); sh.paste(c,(i*443,j*280),c)
sh.save(OUT+'../capsheet.jpg',quality=80); print('ok',len(langs))
