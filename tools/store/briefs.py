"""Google Play 宣传图的出图需求：每个画面 × 每种语言一份，给 store/gen.sh 交 Codex 整张画（docs/10 第 6 节、store/README.md）。

用法：python3 tools/store/briefs.py
两套：正式 store/briefs/posters/、备用 store/briefs/backup/（审核因为图片被拒时整套换上）。每套 5 张竖图 shot_1..5 和一张置顶大图 feature。
英文的那张是原稿（画面写在下面 SCENES、FEATURES 里）；别的语言照着英文成品重画一遍，只换大标题，构图、小鸟、颜色都不变。
画面和标题在这里改；改完重跑这个脚本，删掉 art/raw/store/<套>/ 里要重画的图，再跑 ./store/gen.sh。
标题不写价格、排名、号召下载的词（docs/06 第 4 节）；数字跟着配置：收藏 cards.json 30 种。
"""
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
OUT = REPO / 'store/briefs'
KINDS = {'formal': 'posters', 'backup': 'backup'}

LANGS = {
    'en': 'English', 'zh_CN': 'Simplified Chinese', 'zh_TW': 'Traditional Chinese', 'ja': 'Japanese', 'ko': 'Korean', 'de': 'German',
    'fr': 'French', 'es': 'Spanish', 'pt': 'Brazilian Portuguese', 'it': 'Italian', 'ru': 'Russian', 'tr': 'Turkish',
}

STYLE = 'art/raw/store/ref_style.png'
CAST_REF = 'art/raw/store/ref_cast.png'
MODELS = 'art/raw/store/ref_models.png'
BIRDS = 'art/raw/store/ref_cards.png'
POLISH = 'art/raw/store/ref_polish.png'

CAST = (
    'The first attached picture shows the characters and objects of the game, match them exactly: the mascot is the turquoise kingfisher '
    'with the orange belly, big round white eyes and the long dark beak; the flock are tiny ball-shaped birds, each in ONE solid colour with '
    'a cream cheek patch, one round black eye and a tiny orange beak, always facing the way they fly; a bird that carries something holds one '
    'cube of its own colour in its CLAWS, hanging right under the body, never in the beak; birdhouses are plain wood with a coloured roof and '
    'an empty round hole, nobody inside; a woven nest with three fluffy baby birds (turquoise, yellow, white). Birds, nests, birdhouses, '
    'trees, leaves, clouds, ground, chests and letters all look like smooth soft vinyl toys: plain seamless rounded surfaces, no grid, tile or '
    'block pattern on them; a single carried or loose cube is one plain smooth rounded glossy cube. '
)
# 有 3D 模型的画面加这句；没有的不加，参照图也不带灯塔，免得小鸟和字也被画成方块拼的
CUBES = (
    'Only the toy models named in the scene are built from hundreds of small rounded glossy candy-like cubes stacked on a grid, every single '
    'cube clearly visible. '
)
POLISH_NOTE = (
    'The picture with the fish is from our other game and shows only the headline style and the level of polish: never draw its fish, '
    'bubbles or sea. '
)
LOOK = (
    'Design it like the posters of a top-grossing hit casual mobile game: bright, light, vibrant, polished, eye-catching, one clear focal '
    'point, very clear at a glance, soft 3D cartoon shading with crisp glossy highlights. '
)
# 两套标题的字样不同
LETTERS = {
    'formal': 'huge chunky rounded bold 3D cartoon letters with a bright yellow-to-orange gradient, a thick dark navy outline, a white inner rim and a soft shadow, slightly tilted',
    'backup': 'huge chunky rounded bold 3D cartoon letters in the style of the logo in the first attached picture: the first line bright orange, the second line bright turquoise, both with a soft shine on top, a deep teal 3D underside and a very thick clean white outer outline, gently arched',
}
HEAD = (
    'HEADLINE at the top, centred, in exactly TWO lines: first line "{a}", second line "{b}" (spell exactly). Draw it as {letters}; each line '
    'no more than 66 percent of the image width, the whole headline inside the top 28 percent of the picture, no bird or object touches or '
    'covers a letter. '
)
END = (
    'Keep ALL text and all important subjects inside the central 76 percent of the width and away from the very top and bottom edges. '
    'No other text, letters or numbers anywhere. No user interface, no buttons, no panels, no icons, no counters, no hand, no arrows, no '
    'phone frame, no screenshot, no watermark, no logo. Bright cheerful light colours only, nothing dark. All birds look friendly and happy, '
    'round open eyes or happy closed eyes, no eyebrows. Original design, not imitating any existing game, film, brand or character. Use your '
    'image generation tool to draw the whole picture in one go and reply with only the saved file path.'
)
POSTER = (
    'Final promotional store poster (one complete finished illustration) for our own original casual mobile 3D puzzle game Hungry Birds. '
    'Portrait 9:16 image. The attached pictures are our own art. {cast}{extra}{polish}{look}{head}SCENE: {scene} {end}'
)
REPAINT = (
    'Repaint the attached finished store poster of our own game as its {lang} edition: one COMPLETE new portrait picture in the same 9:16 '
    'size, with the same composition, birds, cubes, colours and lighting, changing only the headline lettering. The headline "{a0}" / "{b0}" '
    'becomes exactly "{a}" on the first line and "{b}" on the second line, in the same huge chunky rounded 3D lettering (same colours, same '
    'outlines), each line at most 72 percent of the image width, not covering any bird. Write every letter, accent and character exactly as '
    'given. No other text anywhere, no interface, no buttons, no frame, no border, no watermark, no logos. Use your image generation tool and '
    'reply with only the saved file path.'
)
BANNER = (
    'Final Google Play feature banner (one complete finished illustration) for our own original casual mobile 3D puzzle game. Landscape 2:1 '
    'image. The attached pictures are our own art. {cast}{extra}{look}SCENE: {scene} Keep the title and all faces within the central 86 '
    'percent of the width and the middle 76 percent of the height. The ONLY lettering is the title, exactly "{a}" above "{b}". No other text, '
    'no interface, no badges, no buttons, no frame, no watermark. Bright cheerful light colours only. All birds look friendly and happy, no '
    'eyebrows. Original design, not imitating any existing game, film, brand or character. Use your image generation tool to draw the whole '
    'picture in one go and reply with only the saved file path.'
)
BANNER_REPAINT = (
    'Repaint the attached finished feature banner of our own game as its {lang} edition: one COMPLETE new landscape 2:1 picture, same scene, '
    'birds, cubes and colours, changing only the title lettering: "{a0}" / "{b0}" becomes exactly "{a}" above "{b}" in the same chunky 3D '
    'style, colours and outlines, in the same place. Write every letter, accent and character exactly as given. No other text, no interface, '
    'no logos, no watermark. Use your image generation tool and reply with only the saved file path.'
)

MODELS_NOTE = CUBES + 'The second attached picture shows the cube models of the game; copy their shape and colours. '
BIRDS_NOTE = 'The second attached picture is our collection of thirty birds; draw the birds exactly like there (body, colours, crest, beak and accessories). '

# 画面：套 → [(参照图, 补充说明, 画面, {语言: (第一行, 第二行)})]，顺序就是 1–5
SCENES = {
    'formal': [
        (
            [CAST_REF, POLISH], '',
            'in the lower third a big cosy woven nest sits on a sturdy leafy branch; three fluffy baby birds (turquoise, sunny yellow, white) '
            'stretch up with wide open happy beaks, waiting for food. Above the nest, big and central, the kingfisher mascot swoops in with '
            'spread wings and an open smile, holding one large shiny red cube in its claws right above the baby birds. Behind it a long curved '
            'line of tiny flock birds in yellow, sky blue, green, purple, orange and pink comes flying in from the upper right, facing left, each '
            'with a small cube of its own colour in its claws, leaving soft sparkling trails. Bright blue morning sky with sun rays and puffy clouds, '
            'fresh green leaves framing the corners, a few white flowers.',
            {
                'en': ('Feed the', 'Baby Birds!'), 'zh_CN': ('喂饱', '鸟宝宝！'), 'zh_TW': ('餵飽', '鳥寶寶！'), 'ja': ('ヒナに', 'ごはん！'),
                'ko': ('아기새에게', '밥을 줘요!'), 'de': ('Füttere', 'die Küken!'), 'fr': ('Nourris', 'les oisillons !'), 'es': ('¡Alimenta', 'a los polluelos!'),
                'pt': ('Alimente', 'os filhotes!'), 'it': ('Sfama', 'gli uccellini!'), 'ru': ('Накорми', 'птенцов!'), 'tr': ('Yavru kuşları', 'doyur!'),
            },
        ),
        (
            [STYLE, MODELS, POLISH], MODELS_NOTE,
            'a tall lighthouse built from hundreds of small glossy cubes (the lighthouse of the second picture: red and white stripes, grey '
            'gallery and foot, yellow lamp room, red dome, blue water at its base) stands huge in the centre on a small round grassy island '
            'floating in a bright blue sky. A busy happy flock of about sixteen tiny birds swarms around it, near ones bigger, far ones smaller: '
            'cream-white birds pull out white cubes, yellow birds yellow cubes, sky-blue birds blue cubes, purple birds purple cubes, orange '
            'birds orange cubes, and only two small far-away red birds take red cubes; the birds on the left of the lighthouse fly away to the '
            'left, the birds on the right fly away to the right, each with one cube in its claws and a soft white speed trail. Two holes in the '
            'outer shell show shining purple and orange cubes inside. At the foot the kingfisher mascot cheers with raised wings beside the '
            'nest with the three baby birds. A few loose cubes pop out with star sparkles. Sunny and airy.',
            {
                'en': ('Grab Every', 'Cube!'), 'zh_CN': ('抓光', '小方块！'), 'zh_TW': ('抓光', '小方塊！'), 'ja': ('キューブを', 'ぜんぶゲット！'),
                'ko': ('큐브를', '모두 모아요!'), 'de': ('Hol dir', 'jeden Würfel!'), 'fr': ('Attrape tous', 'les cubes !'), 'es': ('¡Atrapa todos', 'los cubos!'),
                'pt': ('Pegue todos', 'os cubos!'), 'it': ('Prendi tutti', 'i cubi!'), 'ru': ('Собери', 'все кубики!'), 'tr': ('Tüm küpleri', 'topla!'),
            },
        ),
        (
            [STYLE, MODELS, POLISH], MODELS_NOTE,
            'a giant doughnut built from hundreds of small glossy cubes (the doughnut of the second picture: pink icing with colourful sprinkle '
            'cubes on orange dough) hangs tilted in mid-air and spins, so that we look through its big round hole; two thick glowing ribbons of '
            'light swirl all the way around it like orbits and show that it is turning; the side that is just turning into view has a patch of '
            'bright purple and lime-green cubes. The laughing kingfisher mascot flies big out of the hole towards us with spread wings; four '
            'tiny flock birds (sky blue, orange, yellow, lime green) ride along the ribbons, each with a cube of its own colour in its claws. '
            'Fresh mint-to-sky-blue background with soft clouds, sun rays and a flowery meadow far below.',
            {
                'en': ('Spin It', 'in 3D!'), 'zh_CN': ('3D 模型', '随便转！'), 'zh_TW': ('3D 模型', '隨你轉！'), 'ja': ('3Dで', 'くるくる！'),
                'ko': ('3D로', '빙글빙글!'), 'de': ('Dreh es', 'in 3D!'), 'fr': ('Fais tourner', 'en 3D !'), 'es': ('¡Gíralo', 'en 3D!'),
                'pt': ('Gire tudo', 'em 3D!'), 'it': ('Gira tutto', 'in 3D!'), 'ru': ('Крути', 'в 3D!'), 'tr': ('3D modeli', 'çevir!'),
            },
        ),
        (
            [STYLE, MODELS, POLISH], MODELS_NOTE,
            'a fairy-tale castle built from hundreds of small glossy cubes (the castle of the second picture: grey walls, magenta roofs, red and '
            'yellow details, green lawn) stands in the lower right half. From the left the big navy-blue toucan of the first picture flies in, huge and funny, its '
            'giant orange beak opened extremely wide like a scoop, and sucks in a swirling spiral of dozens of magenta cubes that fly off the '
            'castle roofs straight into its mouth; all other colours stay on the castle. Three tiny flock birds (yellow, sky blue, lime green) watch and cheer. Cheerful light '
            'turquoise sky, sun rays, speed sparkles, little clouds.',
            {
                'en': ('Gobble a', 'Whole Color!'), 'zh_CN': ('一口吞掉', '一种颜色！'), 'zh_TW': ('一口吞掉', '一種顏色！'), 'ja': ('好きな色を', 'ひとのみ！'),
                'ko': ('한 가지 색을', '통째로 꿀꺽!'), 'de': ('Verputz eine', 'ganze Farbe!'), 'fr': ('Avale toute', 'une couleur !'), 'es': ('¡Trágate', 'todo un color!'),
                'pt': ('Engula uma', 'cor inteira!'), 'it': ('Ingoia un', 'colore intero!'), 'ru': ('Проглоти', 'целый цвет!'), 'tr': ('Bir rengi', 'bir lokmada yut!'),
            },
        ),
        (
            [STYLE, BIRDS, POLISH], BIRDS_NOTE,
            'ten shiny collectible cards float in a big pyramid-shaped fan with golden sparkles and swirls of light above a flower meadow; every '
            'card has a thick rounded frame in light blue, green, royal blue, purple or gold, a pale window and one bird: the big golden card in '
            'the middle shows the crowned kingfisher; around it the yellow canary with a daisy, the robin with red berries, the hoopoe with the '
            'jewel collar, the green budgie with a flower, the cockatiel with the flower garland, the white long-tailed tit with the blue flower '
            'wreath, the puffin with the pearl necklace, the little owl and the bird of paradise with the crown. The cards have NO text. Bright '
            'blue sky with soft light, green leaves in the corners.',
            {
                'en': ('Collect', '30 Birds!'), 'zh_CN': ('收集', '30 种小鸟！'), 'zh_TW': ('收集', '30 種小鳥！'), 'ja': ('30種の小鳥を', '集めよう！'),
                'ko': ('30종의 새를', '모아 봐요!'), 'de': ('Sammle', '30 Vögel!'), 'fr': ('Collectionne', '30 oiseaux !'), 'es': ('¡Colecciona', '30 pájaros!'),
                'pt': ('Colecione', '30 pássaros!'), 'it': ('Colleziona', '30 uccellini!'), 'ru': ('Собери', '30 птичек!'), 'tr': ('30 kuşu', 'topla!'),
            },
        ),
    ],
    'backup': [
        (
            [STYLE, MODELS, POLISH], MODELS_NOTE,
            'a huge juicy pineapple built from hundreds of small glossy cubes (the pineapple of the second picture: yellow, orange and brown '
            'body, green crown) stands in the centre on a small round grassy island that floats in the air. Below it three wooden birdhouses '
            'with a yellow, an orange and a green roof stand side by side on one thick leafy branch across the lower part of the picture; out of '
            'every round hole bursts a stream of dozens of tiny flock birds of the same colour as the roof, their claws empty, and the three '
            'bright curved streams swoop up around the pineapple to the cubes of their colour. The kingfisher mascot stands big at the front in '
            'the lower right corner on a mossy stump, one wing raised high like a starter giving the signal, laughing. Sunny golden-yellow and '
            'peach morning sky with soft rays, a few feathers and petals in the air.',
            {
                'en': ('Let the', 'Birds Out!'), 'zh_CN': ('小鸟们', '出发啦！'), 'zh_TW': ('小鳥們', '出發囉！'), 'ja': ('小鳥たち', 'しゅっぱつ！'),
                'ko': ('새들아,', '출동!'), 'de': ('Lass die', 'Vögel raus!'), 'fr': ('Laisse sortir', 'les oiseaux !'), 'es': ('¡Suelta a', 'los pajaritos!'),
                'pt': ('Solte os', 'passarinhos!'), 'it': ('Fai uscire', 'gli uccellini!'), 'ru': ('Выпускай', 'птичек!'), 'tr': ('Kuşları', 'uçur!'),
            },
        ),
        (
            [STYLE, MODELS, POLISH], MODELS_NOTE,
            'a big beach parasol built from hundreds of small glossy cubes (the parasol of the second picture: wedges in red, yellow, lime green, '
            'magenta, sky blue and cream on a brown pole, yellow sand at its foot) stands on a little round sandy island in the centre. From both '
            'sides neat lines of tiny flock birds arrive like coloured ribbons, their claws empty, every line in exactly one colour and heading '
            'for the wedge of the same colour: yellow birds, lime-green birds, magenta birds, sky-blue birds and cream birds; right above each of '
            'these wedges one bigger bird of that colour happily lifts a cube of the same colour out of the parasol with its claws. In front the '
            'kingfisher mascot cheers on a leafy branch. Light turquoise sky, white clouds, calm pale water, sunny.',
            {
                'en': ('Match the', 'Colors!'), 'zh_CN': ('颜色对上', '就起飞！'), 'zh_TW': ('顏色對上', '就起飛！'), 'ja': ('おなじ色を', 'キャッチ！'),
                'ko': ('같은 색을', '맞춰요!'), 'de': ('Farbe', 'zu Farbe!'), 'fr': ('Associe', 'les couleurs !'), 'es': ('¡Combina', 'los colores!'),
                'pt': ('Combine', 'as cores!'), 'it': ('Abbina', 'i colori!'), 'ru': ('Цвет', 'к цвету!'), 'tr': ('Renkleri', 'eşleştir!'),
            },
        ),
        (
            [STYLE, MODELS, POLISH], MODELS_NOTE,
            'eight cute toys built from small glossy cubes float on little round grass islands, arranged in a loose zigzag from the middle to the '
            'bottom of the picture: an apple, a penguin, a rocket, a cupcake, a little steam train, a sea turtle, a pineapple and a sailboat, '
            'each exactly like in the second picture and large enough to see every cube. The kingfisher mascot flies big through the middle with '
            'spread wings, holding one large shiny yellow cube in its claws; a handful of tiny flock birds (yellow, sky blue, green, purple, pink) '
            'circle here and there, each with a small cube of its own colour in its claws; at the very bottom the nest with the three baby birds '
            'looks up from a flowery meadow. Soft pink-to-sky-blue candy sky with fluffy clouds and twinkling stars.',
            {
                'en': ('Cute 3D', 'Puzzles!'), 'zh_CN': ('可爱的', '3D 谜题！'), 'zh_TW': ('可愛的', '3D 謎題！'), 'ja': ('かわいい', '3Dパズル！'),
                'ko': ('귀여운', '3D 퍼즐!'), 'de': ('Süße', '3D-Puzzles!'), 'fr': ('Puzzles 3D', 'trop mignons !'), 'es': ('¡Puzles 3D', 'adorables!'),
                'pt': ('Puzzles 3D', 'fofinhos!'), 'it': ('Teneri', 'puzzle 3D!'), 'ru': ('Милые', '3D-головоломки!'), 'tr': ('Sevimli', '3D bulmacalar!'),
            },
        ),
        (
            [CAST_REF, POLISH], '',
            'a big wooden treasure chest with golden edges and a red gem lid (the chest of the first picture) stands open in the lower half on a '
            'flowery meadow and bursts with light: golden coins, glossy cubes in many colours, wrapped gift boxes with ribbons and golden feathers '
            'fly out in a wide fountain. The kingfisher mascot dances on the rim with both wings up and eyes closed in a big laugh; the three fluffy '
            'baby birds (turquoise, yellow, white) jump for joy beside the chest, and five tiny flock birds (yellow, sky blue, green, purple, pink) carry '
            'little gift boxes hanging from their claws. Warm bright golden rays on a light turquoise sky.',
            {
                'en': ('Treasure', 'Every Day!'), 'zh_CN': ('天天', '开宝箱！'), 'zh_TW': ('天天', '開寶箱！'), 'ja': ('まいにち', '宝箱！'),
                'ko': ('매일매일', '보물상자!'), 'de': ('Jeden Tag', 'Schätze!'), 'fr': ('Un trésor', 'chaque jour !'), 'es': ('¡Tesoros', 'cada día!'),
                'pt': ('Tesouros', 'todo dia!'), 'it': ('Tesori', 'ogni giorno!'), 'ru': ('Клад', 'каждый день!'), 'tr': ('Her gün', 'hazine!'),
            },
        ),
        (
            [CAST_REF, BIRDS, POLISH], BIRDS_NOTE,
            'a huge friendly old tree with big curving branches and bright green leaves fills the picture below the headline; on its branches, in '
            'four levels, perch fifteen different birds of the second picture, every one clearly different and easy to recognise: sparrow, '
            'swallow, canary, robin, magpie, woodpecker, hoopoe, budgie, cockatiel, white long-tailed tit, little owl, starling, lovebird with '
            'the heart, puffin and bird of paradise; they look at us and smile, some wave a wing. The crowned kingfisher sits big in the centre. '
            'Pink blossoms, dappled sunlight, light lemon-and-mint sky.',
            {
                'en': ('Meet the', 'Flock!'), 'zh_CN': ('来认识', '小鸟们！'), 'zh_TW': ('來認識', '小鳥們！'), 'ja': ('いろんな鳥', '大集合！'),
                'ko': ('새 친구들을', '만나요!'), 'de': ('Triff die', 'Vogelschar!'), 'fr': ('Voici toute', 'la bande !'), 'es': ('¡Conoce a', 'la bandada!'),
                'pt': ('Conheça', 'a turma!'), 'it': ('Incontra', 'lo stormo!'), 'ru': ('Вся стая', 'в сборе!'), 'tr': ('Sürüyle', 'tanış!'),
            },
        ),
    ],
}

# 置顶大图的标题是各语言的游戏名（game.json 的 name）；简繁中文也叫 Hungry Birds，用英文那张
NAMES = {
    'en': ('Hungry', 'Birds'), 'ja': ('はらぺこ', '小鳥'), 'ko': ('배고픈', '아기새'), 'de': ('Hungrige', 'Vögel'), 'fr': ('Oiseaux', 'gourmands'),
    'es': ('Pajaritos', 'Glotones'), 'pt': ('Passarinhos', 'Gulosos'), 'it': ('Pennuti', 'Golosi'), 'ru': ('Голодные', 'птички'), 'tr': ('Obur', 'Kuşlar'),
}
FEATURES = {
    'formal': (
        [CAST_REF], '',
        'a sunny bright blue sky with rays and puffy clouds over a light green flowery meadow. On the left half the game title in the style of '
        'the logo in the first picture: "Hungry" in huge chunky rounded orange letters above "Birds" in huge chunky rounded turquoise letters, '
        'soft shine on top, deep teal 3D underside, very thick clean white outer outline; the title is plain lettering without birds or a nest '
        'inside the letters. On the right half the kingfisher mascot flies big towards the left with spread wings and an open smile, a large '
        'shiny red cube in its claws; below it on a leafy branch the woven nest with the three fluffy baby birds with wide open happy beaks; '
        'four tiny flock birds (yellow, purple, green, pink) follow with small cubes of their own colour in their claws.',
    ),
    'backup': (
        [STYLE, MODELS], MODELS_NOTE,
        'a sunny golden-yellow background with soft lighter rays bursting from the middle. On the left third stands the lighthouse of the second '
        'picture, built from hundreds of small glossy cubes, red and white, on a small round grassy island, and eight tiny flock birds (cream, yellow, '
        'sky blue, purple, orange) swarm around it and fly off with one cube of their own colour each in their claws, the ones on its left '
        'facing left, the ones on its right facing right. In the middle and right the game title: '
        '"Hungry" above "Birds" in huge chunky rounded white letters with a soft cream shade, a thick turquoise outline and a deep teal 3D '
        'underside, slightly tilted; the title is plain lettering without birds inside the letters. At the far right the kingfisher mascot '
        'peeks in with a big smile and points one wing at the title.',
    ),
}


def write(kind: str, name: str, refs: list[str], text: str) -> None:
    folder = OUT / KINDS[kind]
    folder.mkdir(parents=True, exist_ok=True)
    (folder / f'{name}.txt').write_text(''.join(f'# ref: {r}\n' for r in refs) + text.strip() + '\n', encoding='utf-8')


def main() -> None:
    n = 0
    for kind, scenes in SCENES.items():
        raw = f'art/raw/store/{KINDS[kind]}'
        for i, (refs, extra, scene, titles) in enumerate(scenes, 1):
            assert set(titles) == set(LANGS), (kind, i)
            a0, b0 = titles['en']
            for lang, (a, b) in titles.items():
                if lang == 'en':
                    write(kind, f'shot_{i}_en', refs, POSTER.format(
                        cast=CAST, extra=extra, polish=POLISH_NOTE, look=LOOK, head=HEAD.format(a=a, b=b, letters=LETTERS[kind]), scene=scene, end=END))
                else:
                    write(kind, f'shot_{i}_{lang}', [f'{raw}/shot_{i}_en.png'], REPAINT.format(lang=LANGS[lang], a0=a0, b0=b0, a=a, b=b))
                n += 1
        refs, extra, scene = FEATURES[kind]
        a0, b0 = NAMES['en']
        for lang, (a, b) in NAMES.items():
            if lang == 'en':
                write(kind, 'feature_en', refs, BANNER.format(cast=CAST, extra=extra, look=LOOK, scene=scene, a=a, b=b))
            else:
                write(kind, f'feature_{lang}', [f'{raw}/feature_en.png'], BANNER_REPAINT.format(lang=LANGS[lang], a0=a0, b0=b0, a=a, b=b))
            n += 1
    print(f'写了 {n} 份到 {OUT.relative_to(REPO)}')


if __name__ == '__main__':
    main()
