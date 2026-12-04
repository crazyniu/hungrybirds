"""上架图的出图需求：画面 × 语言 → store/briefs/posters/<画面>_<语言>.txt（docs/10 第 6 节）。改了标题或画面重跑：python3 tools/store/briefs.py

英文那张先画；别的语言照英文那张原样重画、只换标题（store/gen.sh 会把英文那张当参照附上）。
"""
import json
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
OUT = REPO / 'store/briefs/posters'
LANGS = ['en', 'zh_CN', 'zh_TW', 'ja', 'ko', 'de', 'fr', 'es', 'pt', 'it', 'ru', 'tr', 'id']
# 只有商店页、游戏里没有的语言（App Store 2026-12-04 加的，store/listing.md「App Store 加的语言」），加上游戏里有、之前没出图的孟加拉文
EXTRA = ['bn', 'vi', 'th', 'ms', 'ar', 'hi', 'pl', 'nl', 'sv', 'da', 'no', 'fi', 'cs', 'hu', 'ro', 'el', 'uk', 'he']
LANG_NAME = dict(en='English', zh_CN='Simplified Chinese', zh_TW='Traditional Chinese', ja='Japanese', ko='Korean', de='German', fr='French', es='Spanish', pt='Brazilian Portuguese', it='Italian', ru='Russian', tr='Turkish', id='Indonesian',
                 bn='Bengali', vi='Vietnamese', th='Thai', ms='Malay', ar='Arabic (right-to-left, correctly joined letters)', hi='Hindi (Devanagari)', pl='Polish', nl='Dutch', sv='Swedish', da='Danish', no='Norwegian', fi='Finnish', cs='Czech', hu='Hungarian', ro='Romanian', el='Greek', uk='Ukrainian', he='Hebrew (right-to-left)')

STYLE = """Our own game's look, see the attached style sheet (all pictures on it are ours): a chubby round plush kingfisher chick (turquoise head, back and wings, warm orange belly, big cream eye discs with glossy black pupils, dark slate beak, little orange feet); small round plush birds in bright colors (red, yellow, green, purple, pink; never grey) that carry cubes; a red plush mushroom house at the top; toy figures built from many small SQUARE-EDGED SOLID-COLOR CUBES (like a 3D pixel figure, bright saturated matte colors, soft light from the upper left, no outlines, no studs); soft pastel green meadow and clouds behind.
High-end 3D render look: volumetric soft light, strong silhouette, rich colors, happy casual-game advertising art that makes people want to tap. Keep the figures clearly made of cubes; the birds are plush, the cubes are NOT.
Original design only: no existing game, brand, film or cartoon character. No UI screenshot, no phone frame, no buttons, no extra small text, no watermark, no logo."""

SHOTS = {
    'shot_1': "Five small plush birds in different colors swoop in from all sides; the big kingfisher chick in the front middle flies towards the viewer carrying a red cube; behind it a huge cute cat figure built from hundreds of orange and white cubes, half of its cubes already lifted off so that bright inner layers of blue, purple and yellow cubes show; loose cubes fly up with the birds to the red mushroom house in the sky.",
    'shot_2': "A big burger figure built of cubes floats in the middle and spins, a bold curved white arrow swirls around it; the left half shows the normal front, the right half is turned so we see its hidden other side in different bright colors; below it, centered, the kingfisher chick looks up and pushes it round with both wings, two small birds fly in close beside the figure towards their matching color on the hidden side.",
    'shot_3': "Front and bottom: a compact row of only THREE chunky cube-shaped boxes (red, yellow, purple), close together in the middle, each with a small plush bird popping out of the top, and every bird is dyed completely in the color of its own box (a red bird, a yellow bird, a purple bird; never grey); the kingfisher chick stands behind them thinking, one wing on its chin, the other pointing at the yellow box; above, an octopus figure built of cubes with a few yellow cubes glowing on it.",
    'shot_4': "A lively whirl of special obstacles around a robot figure built of cubes: a clear ice block with cubes frozen inside, a bamboo cage, a treasure chest with a golden key, a big walnut with a crack, a snow-covered box, a woodpecker pecking a log (all of them smaller, in two close columns around the robot, far from the left and right edges); the kingfisher chick in front looks amazed, wings up.",
    'shot_5': "A narrow tall toy shelf exactly in the middle (only 55 percent of the picture width), three rows of THREE cute figures built of cubes (fish, burger, robot, octopus, tree, car, penguin, whale, cactus), each on its own rounded pastel card; the kingfisher chick in front proudly hugs one shining golden-framed card with a cube heart figure, confetti around.",
}
FEATURE = "The big kingfisher chick flies towards the viewer on the right third, hugging a red cube; small plush birds carry colored cubes behind it; on the left half the game title. In the far background a big cute smiling whale figure built of blue and white cubes and a red mushroom house on a soft green hill."

TITLES = {
    'shot_1': dict(en='Send the birds!', zh_CN='小鸟出动！', zh_TW='小鳥出動！', ja='小鳥 出動！', ko='작은 새 출동!', de='Vögel, los!', fr='À vous, les oiseaux !', es='¡A volar, pajaritos!', pt='Voem, passarinhos!', it='In volo, uccellini!', ru='Птички, вперёд!', tr='Uçun kuşlar!', id='Kirim burungnya!'),
    'shot_2': dict(en='Spin the figure!', zh_CN='转一转，看背面！', zh_TW='轉一轉，看背面！', ja='くるっと回そう！', ko='빙글 돌려 봐요!', de='Dreh die Figur!', fr='Fais-la tourner !', es='¡Gira la figura!', pt='Gire a figura!', it='Gira la figura!', ru='Крути фигурку!', tr='Figürü çevir!', id='Putar figurnya!'),
    'shot_3': dict(en='Who flies first?', zh_CN='先派谁去？', zh_TW='先派誰去？', ja='だれから行く？', ko='누구부터 갈까?', de='Wer fliegt zuerst?', fr='Qui part en premier ?', es='¿Quién va primero?', pt='Quem vai primeiro?', it='Chi parte prima?', ru='Кто полетит первым?', tr='Önce kim uçsun?', id='Siapa duluan?'),
    'shot_4': dict(en='Twist after twist!', zh_CN='机关越玩越多！', zh_TW='機關越玩越多！', ja='しかけがいっぱい！', ko='신기한 장치 가득!', de='Immer neue Tricks!', fr='Plein de surprises !', es='¡Nuevos retos!', pt='Novos desafios!', it='Nuove sfide!', ru='Новые сюрпризы!', tr='Yeni sürprizler!', id='Banyak kejutan!'),
    # 一关一张卡，1000 张（docs/01 4.9；2026-12-03 从「200 个模型」改的，200 个造型换配色）
    'shot_5': dict(en='Collect 1,000 cards!', zh_CN='集齐 1000 张卡片！', zh_TW='集齊 1000 張卡片！', ja='カードを1000枚集めよう！', ko='카드 1000장을 모아요!', de='Sammle 1.000 Karten!', fr='1 000 cartes à collectionner !', es='¡Reúne 1000 cartas!', pt='Reúna 1.000 cartas!', it='Raccogli 1.000 carte!', ru='Собери 1000 карточек!', tr='1.000 kart topla!', id='Kumpulkan 1.000 kartu!'),
}

# EXTRA 那些语言的标题（只在商店图上，游戏里没有这些语言；孟加拉文游戏里有）
EXTRA_TITLES = {
    'shot_1': dict(bn='পাখি পাঠাও!', vi='Thả chim đi!', th='ส่งนกออกไป!', ms='Hantar burung!', ar='أرسل الطيور!', hi='चिड़ियाँ भेजो!', pl='Wyślij ptaki!', nl='Stuur de vogels!', sv='Skicka fåglarna!', da='Send fuglene!', no='Send fuglene!', fi='Lähetä linnut!', cs='Pošli ptáčky!', hu='Küldd a madarakat!', ro='Trimite păsările!', el='Στείλε τα πουλιά!', uk='Пташки, вперед!', he='שלחו את הציפורים!'),
    'shot_2': dict(bn='মডেল ঘোরাও!', vi='Xoay mô hình!', th='หมุนโมเดลเลย!', ms='Putar figura!', ar='أدر المجسم!', hi='मॉडल घुमाओ!', pl='Obróć figurkę!', nl='Draai de figuur!', sv='Snurra figuren!', da='Drej figuren!', no='Snurr figuren!', fi='Pyöritä hahmoa!', cs='Otoč figurku!', hu='Forgasd a figurát!', ro='Rotește figura!', el='Γύρνα τη φιγούρα!', uk='Крути фігурку!', he='סובבו את הדמות!'),
    'shot_3': dict(bn='আগে কে যাবে?', vi='Ai bay trước?', th='ใครไปก่อนดี?', ms='Siapa dulu?', ar='من يطير أولًا؟', hi='पहले कौन जाएगा?', pl='Kto leci pierwszy?', nl='Wie vliegt eerst?', sv='Vem flyger först?', da='Hvem flyver først?', no='Hvem flyr først?', fi='Kuka lentää ensin?', cs='Kdo letí první?', hu='Ki repül először?', ro='Cine zboară primul?', el='Ποιος πετάει πρώτος;', uk='Хто летить першим?', he='מי עף ראשון?'),
    'shot_4': dict(bn='নতুন নতুন চমক!', vi='Bất ngờ liên tục!', th='เซอร์ไพรส์เพียบ!', ms='Banyak kejutan!', ar='مفاجآت متتالية!', hi='नए-नए सरप्राइज़!', pl='Same niespodzianki!', nl='Steeds nieuwe trucs!', sv='Nya överraskningar!', da='Nye overraskelser!', no='Nye overraskelser!', fi='Uusia yllätyksiä!', cs='Samá překvapení!', hu='Újabb meglepetések!', ro='Surprize noi!', el='Νέες εκπλήξεις!', uk='Нові сюрпризи!', he='הפתעה אחרי הפתעה!'),
    'shot_5': dict(bn='১,০০০ কার্ড জমাও!', vi='Sưu tập 1.000 thẻ!', th='สะสม 1,000 การ์ด!', ms='Kumpul 1,000 kad!', ar='اجمع 1000 بطاقة!', hi='1,000 कार्ड जमा करो!', pl='Zbierz 1000 kart!', nl='Verzamel 1000 kaarten!', sv='Samla 1 000 kort!', da='Saml 1.000 kort!', no='Samle 1000 kort!', fi='Kerää 1000 korttia!', cs='Sbírej 1000 karet!', hu='Gyűjts 1000 kártyát!', ro='Adună 1.000 de cartonașe!', el='Μάζεψε 1.000 κάρτες!', uk='Збери 1000 карток!', he='אספו 1,000 קלפים!'),
}
for _shot, _t in EXTRA_TITLES.items():
    TITLES[_shot].update(_t)

TALL = 'Vertical mobile game store poster, 1024x1536, full-bleed. TITLE: one line or two short lines at the top, exactly this {lang} text and nothing else: "{title}". Huge extra-bold rounded letters, white with a thick dark-blue outline and a soft drop shadow, readable at thumbnail size, the whole title including its outline inside the central 58 percent of the width (leave 21 percent of sky on the left and on the right), so break it into two or three short lines. VERY IMPORTANT, the left 18 percent and the right 18 percent of the picture are CUT OFF later: put only sky, grass, clouds and a few loose cubes there. The big chick, every bird, the figure and every object must be completely inside the middle 64 percent, so stack things vertically (figure in the upper middle, chick big and centered in the lower half, small birds above or between them), not side by side.'
WIDE = 'Horizontal store banner, 1536x1024 (it gets cropped to the middle 49:100 band, so keep the title and the characters inside the middle half of the HEIGHT; only sky and grass above and below). TITLE on the left half, exactly this {lang} text and nothing else: "{title}", two lines if needed, huge extra-bold rounded letters, white with a thick dark-blue outline.'
AGAIN = '\nThe LAST attached image is the finished English version of this poster: redraw exactly the same picture (same characters, composition, colors, light), only replace the title with the {lang} text above. Spell it letter by letter exactly as given, with all accents, and write any number exactly as given (do not add or change a comma, dot or space in it). Keep the title no wider than the English title: break it into up to three short lines (for example the number on its own line) so every letter stays well inside the central 58 percent.'

# App Store 商店页的创意素材（2026-10 起有的 Header and Search Results，只在 iOS 27 起显示）：不带字、不带界面，13 种语言共用一张。
# header → 3840×1646（21:9），手机上只看得到正中一小块；search → 1920×1280（3:2），搜索结果里显示（docs/10 第 6 节）
CREATIVE = {
    'header': 'Wide panoramic App Store header banner, 1536x1024 landscape. IMPORTANT LAYOUT: the picture gets cropped to a thin horizontal band (only the middle 64% of the height is kept), and on phones only the CENTER of that band is visible. So: put the main character dead center, fully inside the middle third of the width and the middle 40% of the height; keep the top 18% and bottom 18% of the image only plain sky and plain grass; spread the supporting scenery evenly to the left and right so the wide version also looks full.\nSCENE: Center: the chubby plush kingfisher chick flies straight at the viewer, wings spread, beak open in a happy grin, hugging a red cube against its belly. Left side: a big cute smiling cat figure built of orange and white cubes, a few cubes already missing from its outline, and plush birds flying away from it each carrying one cube of the matching color. Right side: a big smiling whale figure built of blue and white cubes, more plush birds carrying cubes, and the red plush mushroom house on a small hill with a little trail of colored cubes flying into its door. Bright summer day, soft sunbeams from the upper left.\n',
    'search': 'App Store search result banner, 1536x1024 landscape (3:2). It is shown small in search results, so it must read instantly: few big shapes, strong contrast, the main character large. Keep everything important inside the middle 56% of the width and the middle 45% of the height; the outer edges only sky, clouds and grass.\nSCENE: Center-right: the chubby plush kingfisher chick, big, flying towards the viewer with a red cube in its arms, beak open in a happy grin. Center-left, slightly behind it: a cute smiling cat figure built of orange and white cubes, a few cubes already missing, with three small plush birds (red, yellow, purple) flying away from it, each carrying one cube of its own color. Small red plush mushroom house far behind on a green hill. Bright summer day, clean blue sky.\n',
}
CREATIVE_STYLE = "STYLE: Our own game's look, see the attached style sheet (all pictures on it are ours): a chubby round plush kingfisher chick (turquoise head, back and wings, warm orange belly, big cream eye discs with glossy black pupils, dark slate beak, little orange feet); small round plush birds in bright colors (red, yellow, green, purple, pink; never grey) that carry cubes; a red plush mushroom house; toy figures built from many small SQUARE-EDGED SOLID-COLOR CUBES (like a 3D pixel figure, bright saturated matte colors, soft light from the upper left, no outlines, no studs); soft pastel green meadow, blue sky and fluffy clouds.\nHigh-end 3D render look: volumetric soft light, strong silhouette, rich colors, happy casual-game advertising art that makes people want to tap. Keep the figures clearly made of cubes; the birds are plush, the cubes are NOT.\nNO TEXT AT ALL: no title, no letters, no numbers, no logo. No game UI, no screenshot, no buttons, no phone frame, no watermark.\nOriginal design only: no existing game, brand, film or cartoon character.\nUse your image generation tool to draw ONE image in one go, do not composite from parts. Reply with only the saved file path.\n"


def main() -> None:
    names = json.loads((REPO / 'game.json').read_text())['name']
    OUT.mkdir(parents=True, exist_ok=True)
    n = 0
    for lang in LANGS + EXTRA:
        for shot, scene in SHOTS.items():
            t = TALL.format(lang=LANG_NAME[lang], title=TITLES[shot][lang]) + '\nSCENE: ' + scene + '\nSTYLE: ' + STYLE + ('' if lang == 'en' else AGAIN.format(lang=LANG_NAME[lang]))
            (OUT / f'{shot}_{lang}.txt').write_text(t + '\nUse your image generation tool to draw ONE image in one go, do not composite from parts. Reply with only the saved file path.\n')
            n += 1
        if lang in LANGS and (lang == 'en' or names[lang] != names['en']):
            t = WIDE.format(lang=LANG_NAME[lang], title=names[lang]) + '\nSCENE: ' + FEATURE + '\nSTYLE: ' + STYLE + ('' if lang == 'en' else AGAIN.format(lang=LANG_NAME[lang]))
            (OUT / f'feature_{lang}.txt').write_text(t + '\nUse your image generation tool to draw ONE image in one go, do not composite from parts. Reply with only the saved file path.\n')
            n += 1
    for k, body in CREATIVE.items():
        (OUT / f'{k}.txt').write_text(body + CREATIVE_STYLE)
        n += 1
    print(n, '份 →', OUT)


if __name__ == '__main__':
    main()
