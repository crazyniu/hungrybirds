# 上架文案（三端）

规矩见 `docs/06` 第 7 节。只写游戏里真有的东西，不提任何别的游戏；数字跟着配置改（关卡数 `levels.json` 的 `total`、收藏卡一关一张也是 1000 张、机关 17 样，商店里写「十几种」）。
字数上限按各商店当时的规定，提交前在后台再核一次。App 的每种语言一份（`game.json` 的 `languages.app`），按当地休闲游戏的说法写，不直译。名称 = 商店真名 + 主关键词。

`store/app-ads.txt`：放到开发者网站根目录；两个商店后台的「开发者网站」填同一个网站。

**App Store 搜索（2026-12-04 整理，苹果的说法见 developer.apple.com/app-store/product-page/ 和 App Store Connect 帮助里的 App Store localizations）**

- 苹果只按 名称、副标题、关键词 三样搜，描述不参与；同一种语言里这三样的词能互相拼成词组（名称的 Color + 副标题的 Sort = color sort）。
- 名称不改（商店真名 + 主关键词）。副标题放当地说法的主关键词（3D、方块、分类、益智这一类），不写口号。
- 关键词：英文逗号隔开、不加空格（词组里可以有空格）；不重复名称、副标题里已有的词，不写复数、不写 app、不写类别名（英文的 puzzle、casual），不写别的游戏名；名称、副标题、关键词里的词都要是游戏里真有的。
- **一个国家的商店会收录好几种语言的文案**：美国 = 英文（美国）+ 西语（墨西哥）、简中、繁中、法语、韩语、葡语（巴西）、俄语、越南语、阿拉伯语；日本 = 日语 + 英文（美国）；加拿大 = 英文（加拿大）+ 法语（加拿大）；澳大利亚 = 英文（澳大利亚）+ 英文（英国）；**印度、土耳其、印尼、越南、泰国、马来西亚、菲律宾、新加坡、沙特、波兰默认显示英文（英国）**，另加当地语言；欧洲、拉美、巴西、韩国、台湾、香港等的第二语言也是英文（英国）。所以英文（英国）是除了美国、日本以外最要紧的一份；同一个国家里收录的几份，关键词尽量不重复（英文（澳大利亚）和英文（英国）错开写；印尼、土耳其等的本地语言那份不再写英文词）。
- 宣传文字不影响搜索，随时能改、不用审；副标题、关键词、新加语言要跟新版本送审。
- 没写到的语言（加泰罗尼亚语、克罗地亚语、斯洛伐克语、斯洛文尼亚语和印度的十种地方语言）先不加：市场小，印度已有英文（英国）、印地语、孟加拉语。
- 以后有了自然流量再做：产品页 A/B 测试（Product Page Optimization，试图标、前三张图）、App 内活动（In-App Events，有新玩法或节日活动时发，能在搜索结果多占一行）、自定义产品页（投放广告时按关键词分页）。

上限：App Store 名称 30、副标题 30、关键词 100 **字节**（UTF-8：汉字、假名、韩文一个 3 字节，俄文、带重音的字母 2 字节；表里关键词那一行最后一列写的就是字节数，`./run.sh check` 会查）、宣传文字 170、描述 4000；Google Play 应用名称 30、简短说明 80、完整说明 4000。App Store 的描述和 Google Play 的完整说明用同一份；推广链接要带来源（CLAUDE.md 全局规则）。

---

## App Store、Google Play（App Store 不选中国大陆）

### English (U.S.) — 主语言（`en`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store、Google Play） | Hungry Birds: Color Match | 25 |
| 副标题（App Store） | 3D Block Sort & Cube Puzzle | 27 |
| 关键词（App Store） | relax,brain,teaser,logic,voxel,pixel,offline,collect,stress,relief,satisfying,fun,zen,rotate,iq,calm | 100 |
| 宣传文字（App Store） | 1,000 levels of cube-carrying birds! Spin each 3D figure, pick the right colored box and watch the flock take it apart cube by cube. | 132 |
| 简短说明（Google Play） | Relaxing 3D color sort puzzle: spin block figures, send birds, clear every cube! | 80 |

**描述 / 完整说明**（1319 字；2026-12-02 按 Google Play 搜索改：开头一句和简短说明带上主关键词 color sort puzzle、3D block puzzle，结尾一句带 color sort games、block puzzles、matching games，各出现一两次不堆；原来写的 prize wheel 改成游戏里实际的 treasure chests）

```
Hungry Birds is a relaxing 3D color sort puzzle: spin a block figure, send the right birds and clear it cube by cube!

Every level is a 3D figure built from colorful cubes: a cat, a burger, a robot, a whale. Tap a colored box and its birds fly off to grab the outer cubes of the same color. Clear every cube to win. Your perches are limited, though: fill them with birds that have nothing to carry and you're stuck. Plan ahead, because this color matching puzzle rewards a little thinking!

HOW TO PLAY
• Tap a box at the front of the queue to send its birds to a perch
• Birds grab the outer cubes of their own color that face you
• Drag to rotate the 3D figure and reach the other side
• Clear the whole figure before your perches fill up

FEATURES
• 1,000 levels of 3D block puzzles, from easy warm-ups to tricky brain teasers
• Over a dozen special twists: ice, cages, keys, walnuts, snow and more
• Collect 1,000 cute figure cards as you play
• 3 handy boosters for tight spots, plus a 2x speed button
• Daily challenges, tasks, daily gifts and treasure chests
• 30 cozy houses and 10 box styles to unlock
• Play offline at your own pace, with no timer

Love color sort games, block puzzles and satisfying matching games? Hungry Birds is easy to learn and hard to put down. Pick your first box and let the birds fly!
```

### 简体中文（`zh_CN`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store、Google Play） | Hungry Birds：小鸟搬方块 | 18 |
| 副标题（App Store） | 3D方块消除·颜色分类益智游戏 | 15 |
| 关键词（App Store） | 排序,烧脑,解压,单机,离线,像素,积木,逻辑,治愈,动脑,立方体,收集,小游戏 | 96 |
| 宣传文字（App Store） | 1000 关小鸟搬方块！转动 3D 模型，选对颜色的盒子，看小鸟一块一块把它搬空。 | 41 |
| 简短说明（Google Play） | 解压 3D 颜色分类益智游戏：转动方块模型，派出对色小鸟，把方块全部搬走！ | 37 |

**描述 / 完整说明**（390 字）

```
超解压的 3D 颜色分类益智游戏：派出饿坏了的小鸟，把方块模型一块一块搬空！

每一关都是一个方块拼成的模型：小猫、汉堡、机器人、鲸鱼……点一个彩色盒子，里面的小鸟就飞去搬外层同色的方块。全部搬完就过关；鸟位占满、谁都搬不动，就卡住了，所以点之前先想一想。

怎么玩
• 点队首的盒子，小鸟飞到鸟位上
• 小鸟只搬朝着你的、露在外面的同色方块
• 拖动模型，转到另一面
• 在鸟位占满之前，把方块全部搬走

游戏内容
• 1000 关，从轻松热身到真正烧脑
• 十几种机关：冰块、竹笼、钥匙、核桃、积雪……
• 1000 张模型卡片，过关就收
• 3 种道具帮你解围，还有 2 倍速
• 每日挑战、任务、签到、开宝箱
• 30 套房子、10 套盒子皮肤，随时换
• 不限时，没有网络也能玩

喜欢颜色分类、方块拼图、烧脑益智的小游戏？一学就会，越玩越上头。点开第一个盒子，小鸟出动！
```

### 繁體中文（`zh_TW`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store、Google Play） | Hungry Birds：小鳥搬方塊 | 18 |
| 副标题（App Store） | 3D方塊消除·顏色分類益智遊戲 | 15 |
| 关键词（App Store） | 排序,燒腦,紓壓,單機,離線,像素,積木,邏輯,療癒,動腦,立方體,收集,小遊戲 | 96 |
| 宣传文字（App Store） | 1000 關小鳥搬方塊！轉動 3D 模型，選對顏色的盒子，看小鳥一塊一塊把它搬空。 | 41 |
| 简短说明（Google Play） | 療癒 3D 顏色分類益智遊戲：轉動方塊模型，派出對色小鳥，把方塊全部搬走！ | 37 |

**描述 / 完整说明**（388 字）

```
超療癒的 3D 顏色分類益智遊戲：派出餓壞了的小鳥，把方塊模型一塊一塊搬空！

每一關都是方塊拼成的模型：小貓、漢堡、機器人、鯨魚……點一個彩色盒子，裡面的小鳥就會飛去搬外層同色的方塊。全部搬完就過關；鳥位占滿、誰都搬不動，就卡住了，所以點之前先想一想。

怎麼玩
• 點隊首的盒子，小鳥飛到鳥位上
• 小鳥只搬朝著你、露在外面的同色方塊
• 拖動模型，轉到另一面
• 在鳥位占滿之前，把方塊全部搬走

遊戲內容
• 1000 關，從輕鬆暖身到真正燒腦
• 十幾種機關：冰塊、竹籠、鑰匙、核桃、積雪……
• 1000 張模型卡片，過關就收
• 3 種道具幫你解圍，還有 2 倍速
• 每日挑戰、任務、簽到、開寶箱
• 30 款房子、10 款盒子造型，隨時換
• 不限時，沒有網路也能玩

喜歡顏色分類、方塊拼圖、燒腦益智的小遊戲？一學就會，越玩越上癮。點開第一個盒子，小鳥出動！
```

### 日本語（`ja`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store、Google Play） | Hungry Birds：色合わせパズル | 20 |
| 副标题（App Store） | 3Dブロック色分け脳トレ | 12 |
| 关键词（App Store） | ソート,暇つぶし,仕分け,小鳥,癒し,オフライン,立体,キューブ,ボクセル | 95 |
| 宣传文字（App Store） | 全1000ステージ！3Dモデルをくるっと回して、ぴったりの色の箱を選ぼう。小鳥たちがキューブをどんどん運んでくれるよ。 | 59 |
| 简短说明（Google Play） | 癒しの3D色分けパズル！モデルを回して、同じ色の小鳥でキューブを全部運ぼう | 37 |

**描述 / 完整说明**（499 字）

```
癒しの3D色分けパズル！はらぺこの小鳥たちが、ブロックのモデルをキューブひとつずつ運び出す！

ステージはどれもキューブでできたモデル。ネコ、ハンバーガー、ロボット、クジラ…。色つきの箱をタップすると、小鳥が飛び出して外側の同じ色のキューブを運びます。全部運べばクリア。止まり木がいっぱいで誰も動けなくなると手づまりなので、タップの前にひと考え！

遊び方
・列の先頭の箱をタップして、小鳥を止まり木へ
・小鳥が運べるのは、こちらを向いた外側の同じ色だけ
・ドラッグでモデルを回して、反対側もチェック
・止まり木が埋まる前に全部運び出そう

ゲームの特長
・全1000ステージ、のんびりから本格的な頭脳戦まで
・氷、かご、カギ、クルミ、雪など、10種類以上のしかけ
・クリアで集まる1000枚のモデルカード
・ピンチを助ける3つのアイテムと2倍速
・デイリーチャレンジ、ミッション、ログボ、宝箱
・着せ替えできる30種の家と10種の箱
・制限時間なし、オフラインでも遊べる

色分けパズル、ブロックパズル、脳トレが好きな人にぴったり。ルールはかんたん、やめどきが見つからない。さあ、最初の箱をタップ！
```

### 한국어（`ko`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store、Google Play） | Hungry Birds: 색 맞추기 퍼즐 | 22 |
| 副标题（App Store） | 3D 블록 색깔 정렬 두뇌 게임 | 17 |
| 关键词（App Store） | 큐브,힐링,작은새,수집,오프라인,매치,타임킬링,분류,픽셀,논리,스트레스 | 97 |
| 宣传文字（App Store） | 1000개의 레벨! 3D 모형을 돌려 보고 알맞은 색 상자를 골라요. 아기새들이 큐브를 하나씩 날라 줍니다. | 60 |
| 简短说明（Google Play） | 힐링 3D 색깔 분류 퍼즐! 블록 모형을 돌리고 같은 색 아기새로 큐브를 모두 날라요 | 47 |

**描述 / 完整说明**（566 字）

```
힐링 3D 색깔 분류 퍼즐! 배고픈 아기새들을 보내 블록 모형을 큐브 하나하나 날라 보세요!

레벨마다 고양이, 햄버거, 로봇, 고래처럼 알록달록한 큐브 모형이 나옵니다. 색깔 상자를 누르면 아기새들이 날아가 바깥쪽의 같은 색 큐브를 가져와요. 모두 옮기면 클리어! 자리가 꽉 찼는데 아무도 움직이지 못하면 막히니, 누르기 전에 생각해 보세요.

플레이 방법
• 줄 맨 앞의 상자를 눌러 아기새를 자리로 보내기
• 아기새는 나를 향한 바깥쪽의 같은 색 큐브만 옮겨요
• 드래그해서 모형을 돌려 반대쪽 보기
• 자리가 다 차기 전에 큐브를 모두 옮기기

게임 특징
• 가벼운 준비 운동부터 진짜 두뇌 게임까지 1000레벨
• 얼음, 새장, 열쇠, 호두, 눈 등 10가지가 넘는 장치
• 클리어할 때마다 모으는 모형 카드 1000장
• 위기를 돕는 아이템 3종과 2배속
• 일일 도전, 미션, 출석, 보물상자
• 바꿀 수 있는 집 30종과 상자 10종
• 시간제한 없이, 오프라인에서도 플레이

색깔 분류 게임, 블록 퍼즐, 두뇌 게임을 좋아한다면 딱이에요. 배우기는 쉽고 멈추기는 어려워요. 첫 상자를 눌러 보세요!
```

### Deutsch（`de`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store、Google Play） | Hungry Birds: Farben-Puzzle | 27 |
| 副标题（App Store） | 3D Block Sortieren & Denkspiel | 30 |
| 关键词（App Store） | würfel,logik,vogel,voxel,sammeln,offline,entspannung,rätsel,knobeln,farbe,gehirn,pixel,antistress | 99 |
| 宣传文字（App Store） | 1.000 Level! Dreh die 3D-Figur, wähle die richtige Box und sieh zu, wie die Vögel sie Würfel für Würfel abtragen. | 113 |
| 简短说明（Google Play） | Entspannendes 3D-Farbsortier-Puzzle: Figuren drehen, Vögel schicken, abräumen! | 78 |

**描述 / 完整说明**（1202 字）

```
Ein entspannendes 3D-Farbsortier-Puzzle: Schick hungrige kleine Vögel los und trag Blockfiguren Würfel für Würfel ab!

Jedes Level ist eine Figur aus bunten Würfeln: Katze, Burger, Roboter, Wal. Tippe auf eine farbige Box, und ihre Vögel holen sich die äußeren Würfel in ihrer Farbe. Sind alle weg, hast du gewonnen. Sind alle Plätze voll und kein Vogel kommt weiter, steckst du fest. Also erst denken, dann tippen!

SO GEHT'S
• Tippe auf eine vordere Box, um ihre Vögel auf einen Platz zu schicken
• Vögel holen nur äußere Würfel ihrer Farbe, die zu dir zeigen
• Zieh, um die Figur zu drehen und die Rückseite zu erreichen
• Räum alles ab, bevor die Plätze voll sind

DAS STECKT DRIN
• 1.000 Level, vom lockeren Aufwärmen bis zur echten Kopfnuss
• Über ein Dutzend Extras: Eis, Käfige, Schlüssel, Walnüsse, Schnee und mehr
• 1.000 Figurenkarten zum Sammeln
• 3 Helfer für knifflige Momente und doppeltes Tempo
• Tägliche Herausforderungen, Aufgaben, Anmeldegeschenke und Schatztruhen
• 30 niedliche Häuser und 10 Kisten zum Freischalten
• Ohne Zeitdruck und auch offline spielbar

Du magst Farbsortierspiele, Block-Puzzles und knifflige Denkspiele? Schnell gelernt, schwer wegzulegen. Tippe auf die erste Box!
```

### Français（`fr`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store、Google Play） | Hungry Birds : Jeu de couleurs | 30 |
| 副标题（App Store） | Casse-tête 3D : tri de blocs | 28 |
| 关键词（App Store） | cube,logique,réflexion,oiseau,voxel,collection,hors ligne,puzzle,couleur,trier,détente,cerveau,zen | 100 |
| 宣传文字（App Store） | 1 000 niveaux ! Fais tourner la figurine 3D, choisis la bonne boîte et regarde les oiseaux la démonter cube par cube. | 117 |
| 简短说明（Google Play） | Puzzle 3D relaxant de tri de couleurs : tourne les figurines, envoie les oiseaux | 80 |

**描述 / 完整说明**（1216 字）

```
Un puzzle 3D de tri de couleurs relaxant : envoie de petits oiseaux gourmands démonter des figurines en cubes, un par un !

Chaque niveau est une figurine faite de cubes colorés : un chat, un burger, un robot, une baleine. Touche une boîte de couleur et ses oiseaux partent chercher les cubes extérieurs de la même couleur. Retire-les tous pour gagner. Si tous les perchoirs sont pris et que personne ne peut bouger, c'est bloqué : réfléchis avant de toucher !

COMMENT JOUER
• Touche une boîte en tête de file pour envoyer ses oiseaux
• Ils ne prennent que les cubes extérieurs de leur couleur, face à toi
• Glisse pour faire tourner la figurine
• Retire tout avant que les perchoirs soient pleins

AU PROGRAMME
• 1 000 niveaux, de la mise en jambes au vrai casse-tête
• Plus d’une dizaine de surprises : glace, cages, clés, noix, neige…
• 1 000 cartes de figurines à collectionner
• 3 bonus pour les coups durs et une vitesse x2
• Défis du jour, missions, cadeaux de connexion et coffres au trésor
• 30 jolies maisons et 10 boîtes à débloquer
• Sans chrono, et jouable hors ligne

Tu aimes les jeux de tri de couleurs, les puzzles de blocs et les casse-tête ? Facile à apprendre, difficile à lâcher. Touche ta première boîte !
```

### Español（`es`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store、Google Play） | Hungry Birds: Une los colores | 29 |
| 副标题（App Store） | Puzle 3D: ordena bloques | 24 |
| 关键词（App Store） | cubo,lógica,pájaro,voxel,colección,sin conexión,relax,rompecabezas,color,mente,ordenar,cerebro | 98 |
| 宣传文字（App Store） | ¡1000 niveles! Gira la figura 3D, elige la caja correcta y mira cómo los pajaritos la desmontan cubo a cubo. | 108 |
| 简短说明（Google Play） | Relajante puzle 3D de ordenar colores: gira figuras, manda pájaros, despeja todo | 80 |

**描述 / 完整说明**（1189 字）

```
Un relajante puzle 3D de ordenar colores: ¡manda a los pajaritos glotones a desmontar figuras de bloques, cubo a cubo!

Cada nivel es una figura de cubos de colores: un gato, una hamburguesa, un robot, una ballena. Toca una caja y sus pajaritos volarán a por los cubos exteriores de su color. Llévatelos todos y ganas. Si todas las perchas están ocupadas y nadie puede moverse, te quedas atascado: ¡piensa antes de tocar!

CÓMO SE JUEGA
• Toca una caja del frente para enviar a sus pajaritos
• Solo agarran los cubos exteriores de su color que miran hacia ti
• Arrastra para girar la figura y llegar al otro lado
• Vacíala antes de que se llenen las perchas

QUÉ INCLUYE
• 1000 niveles, desde los más suaves hasta verdaderos retos
• Más de una docena de sorpresas: hielo, jaulas, llaves, nueces, nieve y más
• 1000 cartas de figuras para coleccionar
• 3 ayudas para los momentos difíciles y velocidad x2
• Desafíos diarios, tareas, regalos por entrar y cofres del tesoro
• 30 casitas y 10 cajas para desbloquear
• Sin cronómetro y también sin conexión

¿Te gustan los juegos de ordenar colores, los puzles de bloques y los retos de lógica? Fácil de aprender, difícil de soltar. ¡Toca tu primera caja!
```

### Português (Brasil)（`pt`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store、Google Play） | Hungry Birds: Combine as Cores | 30 |
| 副标题（App Store） | Quebra-cabeça 3D de blocos | 26 |
| 关键词（App Store） | cubo,lógica,mente,pássaro,voxel,coleção,offline,relaxar,puzzle,ordenar,separar,cor,cérebro | 95 |
| 宣传文字（App Store） | 1.000 fases! Gire a figura 3D, escolha a caixa certa e veja os passarinhos desmontarem tudo, cubo por cubo. | 107 |
| 简短说明（Google Play） | Quebra-cabeça 3D relaxante de separar cores: gire figuras e mande passarinhos! | 78 |

**描述 / 完整说明**（1164 字）

```
Um quebra-cabeça 3D relaxante de separar cores: mande passarinhos gulosos desmontarem figuras de blocos, cubo por cubo!

Cada fase é uma figura feita de cubos coloridos: um gato, um hambúrguer, um robô, uma baleia. Toque em uma caixa e os passarinhos voam para pegar os cubos de fora da mesma cor. Leve todos e você vence. Se todos os poleiros estiverem cheios e ninguém puder se mexer, você trava: pense antes de tocar!

COMO JOGAR
• Toque em uma caixa da frente para enviar os passarinhos
• Eles só pegam os cubos de fora da sua cor virados para você
• Arraste para girar a figura e alcançar o outro lado
• Leve tudo antes que os poleiros encham

O QUE TEM NO JOGO
• 1.000 fases, das mais tranquilas aos desafios de verdade
• Mais de uma dezena de surpresas: gelo, gaiolas, chaves, nozes, neve e mais
• 1.000 cartas de figuras para colecionar
• 3 reforços para os apertos e velocidade 2x
• Desafios diários, tarefas, presentes de login e baús do tesouro
• 30 casinhas e 10 caixas para liberar
• Sem cronômetro e dá para jogar offline

Curte jogos de separar cores, quebra-cabeças de blocos e desafios de lógica? Fácil de aprender, difícil de largar. Toque na primeira caixa!
```

### Italiano（`it`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store、Google Play） | Hungry Birds: Abbina i Colori | 29 |
| 副标题（App Store） | Rompicapo 3D: ordina blocchi | 28 |
| 关键词（App Store） | cubo,logica,mente,uccellino,voxel,collezione,offline,relax,puzzle,colore,cervello,antistress | 92 |
| 宣传文字（App Store） | 1.000 livelli! Gira la figura 3D, scegli la scatola giusta e guarda gli uccellini smontarla cubo dopo cubo. | 107 |
| 简短说明（Google Play） | Rilassante puzzle 3D di colori: gira le figure, manda gli uccellini, svuota! | 76 |

**描述 / 完整说明**（1201 字）

```
Un rilassante puzzle 3D per ordinare i colori: manda gli uccellini golosi a smontare figure di cubi, uno dopo l’altro!

Ogni livello è una figura fatta di cubi colorati: un gatto, un hamburger, un robot, una balena. Tocca una scatola e i suoi uccellini volano a prendere i cubi esterni dello stesso colore. Portali via tutti e hai vinto. Se i trespoli sono pieni e nessuno può muoversi, resti bloccato: pensaci prima di toccare!

COME SI GIOCA
• Tocca una scatola in testa alla fila per mandare i suoi uccellini
• Prendono solo i cubi esterni del loro colore rivolti verso di te
• Trascina per girare la figura e arrivare dall'altro lato
• Svuota tutto prima che i trespoli si riempiano

COSA TROVI
• 1.000 livelli, da quelli rilassanti ai veri rompicapi
• Più di una decina di sorprese: ghiaccio, gabbie, chiavi, noci, neve e altro
• 1.000 carte di figure da collezionare
• 3 aiuti per i momenti difficili e velocità 2x
• Sfide del giorno, missioni, regali di accesso e forzieri del tesoro
• 30 casette e 10 scatole da sbloccare
• Senza tempo limite, anche offline

Ti piacciono i giochi per ordinare i colori, i puzzle a blocchi e i rompicapi? Facile da imparare, difficile da lasciare. Tocca la prima scatola!
```

### Русский（`ru`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store、Google Play） | Hungry Birds: Подбери цвет | 26 |
| 副标题（App Store） | 3D головоломка: сортировка | 26 |
| 关键词（App Store） | блок,кубик,пазл,логика,птица,мозг,антистресс,цвета | 93 |
| 宣传文字（App Store） | 1000 уровней! Крутите 3D-фигурку, выбирайте нужную коробку и смотрите, как птички разбирают её по кубику. | 105 |
| 简短说明（Google Play） | Расслабляющая 3D-головоломка: сортируй цвета, крути фигурки, отправляй птичек! | 78 |

**描述 / 完整说明**（1123 字）

```
Расслабляющая 3D-головоломка на сортировку цветов: отправьте голодных птичек разбирать фигурки из блоков кубик за кубиком!

Каждый уровень — фигурка из ярких кубиков: кот, бургер, робот, кит. Нажмите на цветную коробку, и её птички полетят за внешними кубиками того же цвета. Унесли всё — победа. Если все места заняты и никто не может двинуться, вы застряли, так что сначала подумайте!

КАК ИГРАТЬ
• Нажмите на коробку в начале очереди, чтобы отправить птичек
• Птички берут только внешние кубики своего цвета, повёрнутые к вам
• Крутите фигурку, чтобы добраться до другой стороны
• Уберите все кубики, пока не закончились места

В ИГРЕ
• 1000 уровней: от лёгкой разминки до настоящих головоломок
• Больше десятка сюрпризов: лёд, клетки, ключи, орехи, снег и другое
• 1000 карточек с фигурками для коллекции
• 3 помощника для трудных моментов и скорость x2
• Ежедневные испытания, задания, подарки за вход и сундуки с сокровищами
• 30 милых домиков и 10 видов коробок
• Без таймера и без интернета

Любите игры на сортировку цветов, блочные головоломки и задачки на логику? Легко научиться, трудно оторваться. Нажмите на первую коробку!
```

### Türkçe（`tr`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store、Google Play） | Hungry Birds: Renk Eşleştirme | 29 |
| 副标题（App Store） | 3D Blok Sıralama Bulmacası | 26 |
| 关键词（App Store） | küp,mantık,zeka,kuş,voksel,koleksiyon,çevrimdışı,rahatlatıcı,beyin,yapboz,piksel | 89 |
| 宣传文字（App Store） | 1.000 bölüm! 3D figürü çevir, doğru kutuyu seç ve kuşların onu küp küp sökmesini izle. | 86 |
| 简短说明（Google Play） | Rahatlatıcı 3D renk sıralama bulmacası: figürleri çevir, kuşları gönder, topla! | 79 |

**描述 / 完整说明**（1051 字）

```
Rahatlatıcı bir 3D renk sıralama bulmacası: obur minik kuşları gönder, blok figürleri küp küp sök!

Her bölüm renkli küplerden yapılmış bir figür: kedi, hamburger, robot, balina. Renkli bir kutuya dokun, kuşları uçup dıştaki aynı renk küpleri alsın. Hepsini taşı ve kazan. Tüm tünekler dolar ve kimse kıpırdayamazsa takılırsın; dokunmadan önce düşün!

NASIL OYNANIR
• Sıranın önündeki kutuya dokunup kuşlarını gönder
• Kuşlar yalnızca sana bakan, dıştaki kendi renklerindeki küpleri alır
• Sürükleyip figürü çevir, öbür yüzüne ulaş
• Tünekler dolmadan tüm küpleri taşı

OYUNDA NELER VAR
• Kolay ısınmalardan gerçek zekâ oyunlarına 1.000 bölüm
• Ondan fazla sürpriz: buz, kafes, anahtar, ceviz, kar ve dahası
• Toplanacak 1.000 figür kartı
• Zor anlar için 3 yardımcı ve 2 kat hız
• Günlük meydan okuma, görevler, giriş hediyeleri ve hazine sandıkları
• Açılabilen 30 sevimli ev ve 10 kutu
• Süre sınırı yok, çevrimdışı da oynanır

Renk sıralama oyunlarını, blok bulmacalarını ve zekâ oyunlarını seviyor musun? Öğrenmesi kolay, bırakması zor. İlk kutuya dokun!
```

---

## Google Play 加的商店语言（2026-12-02）

游戏里没有对应语言的，完整说明最后一行写明游戏语言（免得下载后才发现看不懂）。英文变体用英式拼写 colour；拉美西语、加拿大法语、葡萄牙葡语、香港繁体按当地说法改写，游戏里分别显示西语、法语、巴西葡语、繁体。上架图：印尼文单独一套（`store/images/google_play/id/`）；es-419、es-US 用西语图，fr-CA 用法语图，pt-PT 用葡语图，zh-HK 用繁体图；其余语言不传图，商店自动显示默认语言（英文）的图。

### English (U.K., Australia, India, Singapore, South Africa)（`en-GB` `en-AU` `en-IN` `en-SG` `en-ZA`）

和美式英文一样，只把 color 改成 colour（名称、简短说明、完整说明）。

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: Colour Match | 26 |
| 简短说明 | Relaxing 3D colour sort puzzle: spin block figures, send birds, clear every cube | 80 |

### Español (Latinoamérica, Estados Unidos)（`es-419` `es-US`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: Ordena colores | 28 |
| 简短说明 | Rompecabezas 3D relajante de ordenar colores: gira figuras y manda pajaritos | 76 |

**完整说明**（1231 字）

```
Un rompecabezas 3D relajante para ordenar colores: ¡manda a los pajaritos glotones a desarmar figuras de bloques, cubo por cubo!

Cada nivel es una figura hecha de cubos de colores: un gato, una hamburguesa, un robot, una ballena. Toca una caja y sus pajaritos volarán por los cubos de afuera del mismo color. Llévatelos todos y ganas. Si todas las perchas están ocupadas y nadie puede moverse, te quedas atorado: ¡piensa antes de tocar!

CÓMO SE JUEGA
• Toca una caja del frente de la fila para enviar a sus pajaritos
• Solo toman los cubos de afuera de su color que miran hacia ti
• Desliza para girar la figura y llegar al otro lado
• Vacíala antes de que se llenen las perchas

QUÉ INCLUYE
• 1,000 niveles, desde los más tranquilos hasta verdaderos retos mentales
• Más de una docena de sorpresas: hielo, jaulas, llaves, nueces, nieve y más
• 1000 cartas de figuras para coleccionar
• 3 ayudas para los momentos difíciles y velocidad x2
• Desafíos diarios, misiones, regalos diarios y cofres del tesoro
• 30 casitas y 10 cajas para desbloquear
• Sin cronómetro y también sin internet

¿Te gustan los juegos de ordenar colores, los rompecabezas de bloques y los juegos de lógica? Fácil de aprender, difícil de dejar. ¡Toca tu primera caja!
```

### Français (Canada)（`fr-CA`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds : Tri de couleurs | 30 |
| 简短说明 | Casse-tête 3D de tri de couleurs : tourne les figurines et envoie les oiseaux! | 78 |

**完整说明**（1243 字）

```
Un casse-tête 3D de tri de couleurs relaxant : envoie de petits oiseaux gourmands défaire des figurines en cubes, un par un!

Chaque niveau est une figurine faite de cubes colorés : un chat, un burger, un robot, une baleine. Touche une boîte de couleur et ses oiseaux partent chercher les cubes extérieurs de la même couleur. Enlève-les tous pour gagner. Si tous les perchoirs sont pris et que personne ne peut bouger, tu es bloqué : réfléchis avant de toucher!

COMMENT JOUER
• Touche une boîte en tête de file pour envoyer ses oiseaux
• Ils ne prennent que les cubes extérieurs de leur couleur, tournés vers toi
• Glisse pour faire tourner la figurine
• Enlève tout avant que les perchoirs soient pleins

AU MENU
• 1 000 niveaux, de la petite mise en train au vrai casse-tête
• Plus d’une dizaine de surprises : glace, cages, clés, noix, neige et plus
• 1 000 cartes de figurines à collectionner
• 3 bonus pour les moments serrés et une vitesse x2
• Défis quotidiens, missions, cadeaux quotidiens et coffres au trésor
• 30 jolies maisons et 10 boîtes à débloquer
• Sans chrono, et jouable hors ligne

Tu aimes les jeux de tri de couleurs, les casse-têtes de blocs et les jeux de logique? Facile à apprendre, difficile à lâcher. Touche ta première boîte!
```

### Português (Portugal)（`pt-PT`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: Ordena as Cores | 29 |
| 简短说明 | Puzzle 3D relaxante de ordenar cores: roda figuras e envia passarinhos! | 71 |

**完整说明**（1172 字）

```
Um puzzle 3D relaxante de ordenar cores: envia passarinhos gulosos para desmontar figuras de blocos, cubo a cubo!

Cada nível é uma figura feita de cubos coloridos: um gato, um hambúrguer, um robô, uma baleia. Toca numa caixa e os passarinhos voam para apanhar os cubos exteriores da mesma cor. Leva-os todos e ganhas. Se todos os poleiros estiverem ocupados e ninguém se puder mexer, ficas encravado: pensa antes de tocar!

COMO JOGAR
• Toca numa caixa da frente da fila para enviar os passarinhos
• Só apanham os cubos exteriores da sua cor virados para ti
• Arrasta para rodar a figura e chegar ao outro lado
• Leva tudo antes de os poleiros encherem

O QUE TEM O JOGO
• 1000 níveis, dos mais calmos aos verdadeiros quebra-cabeças
• Mais de uma dezena de surpresas: gelo, gaiolas, chaves, nozes, neve e mais
• 1.000 cartas de figuras para colecionar
• 3 ajudas para os momentos difíceis e velocidade 2x
• Desafios diários, missões, prémios diários e baús do tesouro
• 30 casinhas e 10 caixas para desbloquear
• Sem cronómetro e também sem internet

Gostas de jogos de ordenar cores, puzzles de blocos e jogos de lógica? Fácil de aprender, difícil de largar. Toca na primeira caixa!
```

### 繁體中文（香港）（`zh-HK`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds：小鳥搬方塊 | 18 |
| 简短说明 | 療癒 3D 顏色分類益智遊戲：轉動方塊模型，派出同色小鳥，把方塊全部搬走！ | 37 |

**完整说明**（385 字）

```
超療癒的 3D 顏色分類益智遊戲：派出肚餓的小鳥，把方塊模型一塊一塊搬清光！

每一關都是方塊砌成的模型：小貓、漢堡包、機械人、鯨魚……點一個彩色盒子，裏面的小鳥就會飛去搬外層同色的方塊。全部搬完就過關；鳥位滿晒、誰都搬不動，就會卡住，所以點之前先諗一諗。

點樣玩
• 點隊頭的盒子，小鳥飛到鳥位上
• 小鳥只搬向着你、露在外面的同色方塊
• 拖動模型，轉到另一面
• 鳥位滿之前，把方塊全部搬走

遊戲內容
• 1000 關，由輕鬆熱身到真正燒腦
• 十幾種機關：冰塊、竹籠、鎖匙、核桃、積雪……
• 1000 張模型卡，過關就收集
• 3 種道具幫你解圍，仲有 2 倍速
• 每日挑戰、任務、簽到、開寶箱
• 30 款屋仔、10 款盒子造型，隨時換
• 不限時，無網絡都玩得

鍾意顏色分類、方塊砌圖、燒腦益智小遊戲？一學就識，越玩越上癮。點開第一個盒子，小鳥出動！
```

### Bahasa Indonesia（`id`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: Sortir Warna | 26 |
| 副标题（App Store） | Puzzle Balok 3D Asah Otak | 25 |
| 关键词（App Store） | kubus,santai,logika,koleksi,burung,putar,teka teki,susun,pikir,kotak,lucu,mainan | 80 |
| 宣传文字（App Store） | 1.000 level burung pengangkut kubus! Putar figur 3D, pilih kotak warna yang tepat, dan lihat kawanan burung membongkarnya kubus demi kubus. | 139 |
| 简短说明 | Puzzle sortir warna 3D santai: putar figur balok, kirim burung, angkut kubus! | 77 |

**完整说明**（1273 字）

```
Puzzle sortir warna 3D yang santai: kirim burung-burung kecil yang lapar untuk membongkar figur balok, kubus demi kubus!

Setiap level adalah figur 3D dari kubus warna-warni: kucing, burger, robot, paus. Ketuk kotak berwarna, lalu burungnya terbang mengambil kubus luar yang warnanya sama. Angkut semua kubus untuk menang. Tapi tempat bertengger terbatas: kalau penuh dan tak ada burung yang bisa bergerak, kamu buntu. Pikir dulu sebelum mengetuk!

CARA MAIN
• Ketuk kotak di depan antrean untuk mengirim burungnya
• Burung hanya mengambil kubus luar dengan warnanya sendiri yang menghadapmu
• Geser untuk memutar figur 3D dan meraih sisi lain
• Kosongkan figur sebelum tempat bertengger penuh

FITUR
• 1.000 level puzzle balok 3D, dari pemanasan santai sampai asah otak yang seru
• Lebih dari selusin kejutan: es, sangkar, kunci, kenari, salju, dan lainnya
• Kumpulkan 1.000 kartu figur yang lucu
• 3 booster untuk saat genting, plus tombol kecepatan 2x
• Tantangan harian, tugas, hadiah harian, dan peti harta karun
• 30 rumah imut dan 10 gaya kotak untuk dibuka
• Main offline sesukamu, tanpa batas waktu

Suka game sortir warna, puzzle balok, dan game asah otak? Hungry Birds mudah dipelajari dan bikin susah berhenti. Ketuk kotak pertamamu dan biarkan burungnya terbang!
```

### বাংলা（`bn-BD`）

游戏里有孟加拉文（2026-12-03 加，#39）。App Store 也有这种语言（后台叫 Bangla），下面三行 App Store 的字段照填；上架图不另做，两边都显示默认语言（英文）的图。

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: রং মেলানো ধাঁধা | 29 |
| 副标题（App Store） | 3D ব্লক ধাঁধা, রং সাজাও | 23 |
| 关键词（App Store） | কিউব,পাখি,মস্তিষ্ক,যুক্তি,অফলাইন | 88 |
| 宣传文字（App Store） | ১,০০০ লেভেল, কিউব বয়ে নেওয়া পাখির দল! 3D মডেল ঘোরাও, ঠিক রঙের বাক্স বাছো, পাখিরা কিউব কিউব করে খালি করবে। | 107 |
| 简短说明 | আরামের 3D রং মেলানো ধাঁধা: ব্লক মডেল ঘোরাও, পাখি পাঠাও, সব কিউব সরাও! | 69 |

**完整说明**（1054 字）

```
আরামের 3D রং মেলানো ধাঁধা: ক্ষুধার্ত ছোট্ট পাখিদের পাঠাও, ব্লক মডেলটা কিউব কিউব করে খালি করো!

প্রতিটা লেভেল রঙিন কিউবে গড়া একটা 3D মডেল: বিড়াল, বার্গার, রোবট, তিমি। রঙিন বাক্সে ট্যাপ করো, তার পাখিরা উড়ে গিয়ে বাইরের একই রঙের কিউব নিয়ে আসবে। সব কিউব সরালেই জয়। তবে বসার ডাল কম: সব ভরে গেলে আর কোনো পাখি নড়তে না পারলে আটকে যাবে। ট্যাপের আগে একটু ভাবো!

কীভাবে খেলবে
• সারির সামনের বাক্সে ট্যাপ করে পাখি পাঠাও
• পাখিরা শুধু নিজের রঙের, তোমার দিকে থাকা বাইরের কিউব নেয়
• টেনে 3D মডেল ঘোরাও, অন্য দিকে পৌঁছাও
• ডাল ভরার আগেই মডেল খালি করো

যা যা আছে
• ১,০০০ লেভেল: সহজ শুরু থেকে মাথা খাটানো চ্যালেঞ্জ
• এক ডজনেরও বেশি চমক: বরফ, খাঁচা, চাবি, আখরোট, তুষার আরও অনেক কিছু
• ১০০০টা মিষ্টি মডেল কার্ড জমাও
• কঠিন সময়ে ৩টা বুস্টার, সঙ্গে ২x গতি
• দৈনিক ধাঁধা, টাস্ক, রোজকার উপহার আর গুপ্তধনের সিন্দুক
• ৩০টা বাড়ি আর ১০ রকম বাক্সের স্টাইল আনলক করো
• অফলাইনে খেলো, কোনো টাইমার নেই

রং মেলানো খেলা, ব্লক ধাঁধা আর মাথা খাটানো গেম ভালো লাগে? Hungry Birds শেখা সহজ, ছাড়া কঠিন। প্রথম বাক্সে ট্যাপ করো, পাখিরা উড়ে যাক!

গেমের ভাষা: বাংলা, ইংরেজি আর আরও ১২টা ভাষা।
```

### Tiếng Việt（`vi`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: Xếp Màu 3D | 24 |
| 简短说明 | Game giải đố xếp màu 3D thư giãn: xoay mô hình khối, thả chim, dọn sạch khối! | 77 |

**完整说明**（1153 字）

```
Game giải đố xếp màu 3D thư giãn: thả những chú chim nhỏ háu ăn đi tháo từng khối của mô hình!

Mỗi màn chơi là một mô hình 3D ghép từ các khối nhiều màu: chú mèo, chiếc burger, robot, cá voi. Chạm vào một hộp màu, đàn chim sẽ bay đi lấy các khối cùng màu ở lớp ngoài. Dọn hết khối là thắng. Nhưng chỗ đậu có hạn: đầy chỗ mà không chú chim nào làm việc được là bạn bị kẹt. Hãy suy nghĩ trước khi chạm!

CÁCH CHƠI
• Chạm vào hộp ở đầu hàng để thả chim ra chỗ đậu
• Chim chỉ lấy khối cùng màu ở lớp ngoài, quay về phía bạn
• Vuốt để xoay mô hình 3D sang mặt khác
• Dọn sạch mô hình trước khi chỗ đậu đầy

TÍNH NĂNG
• 1.000 màn giải đố khối 3D, từ dễ đến thử thách trí não
• Hơn chục kiểu chướng ngại: băng, lồng, chìa khóa, quả óc chó, tuyết…
• Sưu tầm 1.000 thẻ mô hình dễ thương
• 3 vật phẩm hỗ trợ lúc khó và nút tăng tốc 2x
• Thử thách hằng ngày, nhiệm vụ, quà mỗi ngày và rương báu
• 30 ngôi nhà và 10 kiểu hộp để mở khóa
• Chơi offline, không giới hạn thời gian

Thích game xếp màu, xếp khối và giải đố trí tuệ? Dễ chơi, khó dừng. Chạm vào hộp đầu tiên và để đàn chim cất cánh!

Ngôn ngữ trong game: tiếng Anh và 13 ngôn ngữ khác (chưa có tiếng Việt).
```

### ไทย（`th`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: เกมจับคู่สี | 25 |
| 简短说明 | เกมพัซเซิลเรียงสี 3D สุดผ่อนคลาย หมุนโมเดลบล็อก ส่งนกน้อยไปเก็บลูกบาศก์ให้หมด! | 78 |

**完整说明**（971 字）

```
เกมพัซเซิลเรียงสี 3D สุดผ่อนคลาย ส่งนกน้อยหิวโหยไปรื้อโมเดลบล็อกทีละลูกบาศก์!

แต่ละด่านคือโมเดล 3D ที่ต่อจากลูกบาศก์สีสดใส ทั้งแมว เบอร์เกอร์ หุ่นยนต์ และวาฬ แตะกล่องสี นกในกล่องจะบินไปเก็บลูกบาศก์สีเดียวกันที่อยู่ด้านนอก เก็บหมดก็ผ่านด่าน แต่ที่เกาะมีจำกัด ถ้าเต็มแล้วไม่มีนกตัวไหนขยับได้ก็จะติด คิดก่อนแตะนะ!

วิธีเล่น
• แตะกล่องหัวแถวเพื่อส่งนกไปที่เกาะ
• นกเก็บได้เฉพาะลูกบาศก์สีเดียวกันด้านนอกที่หันมาทางคุณ
• ลากเพื่อหมุนโมเดล 3D ไปอีกด้าน
• เก็บให้หมดก่อนที่เกาะจะเต็ม

ในเกมมีอะไรบ้าง
• 1,000 ด่านพัซเซิลบล็อก 3D ตั้งแต่ง่ายๆ ไปจนถึงฝึกสมองจริงจัง
• อุปสรรคกว่าสิบแบบ: น้ำแข็ง กรง กุญแจ วอลนัท หิมะ และอื่นๆ
• สะสมการ์ดโมเดลน่ารัก 1,000 ใบ
• ไอเทมช่วย 3 แบบ และปุ่มเร่งความเร็ว 2 เท่า
• ภารกิจรายวัน ชาเลนจ์ประจำวัน ของขวัญรายวัน และหีบสมบัติ
• บ้าน 30 แบบ และกล่อง 10 แบบให้ปลดล็อก
• เล่นออฟไลน์ได้ ไม่จำกัดเวลา

ชอบเกมเรียงสี เกมบล็อก และเกมฝึกสมองใช่ไหม? เล่นง่าย แต่วางไม่ลง แตะกล่องแรกแล้วปล่อยนกน้อยบินเลย!

ภาษาในเกม: อังกฤษ และอีก 13 ภาษา (ยังไม่มีภาษาไทย)
```

### Bahasa Melayu（`ms`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: Isih Warna | 24 |
| 简短说明 | Teka-teki isih warna 3D santai: putar figura blok, hantar burung, kosongkan! | 76 |

**完整说明**（1248 字）

```
Teka-teki isih warna 3D yang santai: hantar burung kecil yang lapar untuk membuka figura blok, kiub demi kiub!

Setiap tahap ialah figura 3D daripada kiub berwarna-warni: kucing, burger, robot, ikan paus. Ketik kotak berwarna dan burungnya terbang mengambil kiub luar yang sama warna. Angkut semua kiub untuk menang. Tapi tempat hinggap terhad: jika penuh dan tiada burung boleh bergerak, anda tersekat. Fikir dulu sebelum mengetik!

CARA BERMAIN
• Ketik kotak di hadapan barisan untuk menghantar burungnya
• Burung hanya mengambil kiub luar warna sendiri yang menghadap anda
• Leret untuk memutar figura 3D ke sisi lain
• Kosongkan figura sebelum tempat hinggap penuh

CIRI-CIRI
• 1,000 tahap teka-teki blok 3D, daripada mudah hingga mencabar minda
• Lebih sedozen kejutan: ais, sangkar, kunci, walnut, salji dan banyak lagi
• Kumpul 1,000 kad figura yang comel
• 3 bantuan untuk saat sukar, serta butang kelajuan 2x
• Cabaran harian, tugasan, hadiah harian dan peti harta karun
• 30 rumah comel dan 10 gaya kotak untuk dibuka
• Main luar talian, tanpa had masa

Suka permainan isih warna, teka-teki blok dan permainan otak? Mudah dipelajari, susah berhenti. Ketik kotak pertama anda!

Bahasa dalam permainan: Inggeris, Indonesia dan 12 bahasa lain.
```

### Filipino（`fil`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: Color Sort 3D | 27 |
| 简短说明 | Relaxing na 3D color sort puzzle: ikutin ang block figure, ipadala ang mga ibon! | 80 |

**完整说明**（1296 字）

```
Relaxing na 3D color sort puzzle: ipadala ang gutom na maliliit na ibon para kalasin ang mga block figure, cube por cube!

Bawat level ay 3D figure na gawa sa makukulay na cube: pusa, burger, robot, balyena. I-tap ang isang kahon at lilipad ang mga ibon nito para kunin ang mga cube sa labas na kakulay nila. Ubusin lahat ng cube para manalo. Pero limitado ang mga dapuan: kapag puno na at walang ibong makagalaw, stuck ka. Mag-isip muna bago mag-tap!

PAANO LARUIN
• I-tap ang kahon sa unahan ng pila para ipadala ang mga ibon
• Kinukuha lang nila ang mga cube sa labas na kakulay nila at nakaharap sa iyo
• I-drag para ikutin ang 3D figure at maabot ang kabilang side
• Ubusin ang figure bago mapuno ang mga dapuan

MGA FEATURE
• 1,000 level ng 3D block puzzle, mula madali hanggang pampatalas ng utak
• Higit sa isang dosenang twist: yelo, kulungan, susi, walnut, niyebe at iba pa
• Mangolekta ng 1,000 cute na figure card
• 3 booster para sa mahihirap na sandali, at 2x speed
• Daily challenge, mga task, daily gift at treasure chest
• 30 bahay at 10 istilo ng kahon na pwedeng i-unlock
• Pwedeng laruin offline, walang timer

Mahilig ka ba sa color sort games, block puzzle at brain games? Madaling matutunan, mahirap bitawan. I-tap ang unang kahon!

Wika sa laro: English at 13 iba pang wika.
```

### हिन्दी（`hi-IN`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: कलर मैच पज़ल | 26 |
| 简短说明 | आरामदायक 3D कलर सॉर्ट पज़ल: ब्लॉक मॉडल घुमाएँ, चिड़ियाँ भेजें, सारे क्यूब हटाएँ! | 80 |

**完整说明**（1105 字）

```
आरामदायक 3D कलर सॉर्ट पज़ल: भूखी नन्ही चिड़ियों को भेजें और ब्लॉक मॉडल को एक-एक क्यूब करके खाली करें!

हर लेवल रंग-बिरंगे क्यूब से बना 3D मॉडल है: बिल्ली, बर्गर, रोबोट, व्हेल। किसी रंगीन डिब्बे पर टैप करें और उसकी चिड़ियाँ बाहर के उसी रंग के क्यूब उठाने उड़ जाएँगी। सारे क्यूब हटाएँ और जीतें। लेकिन बैठने की जगह कम है: सब भर जाए और कोई चिड़िया हिल न सके, तो आप फँस जाएँगे। टैप करने से पहले सोचें!

कैसे खेलें
• कतार में सबसे आगे वाले डिब्बे पर टैप करें
• चिड़ियाँ सिर्फ़ अपने रंग के बाहर वाले क्यूब उठाती हैं जो आपकी तरफ़ हों
• मॉडल को घुमाने के लिए ड्रैग करें
• जगह भरने से पहले पूरा मॉडल खाली करें

खास बातें
• 1,000 लेवल, आसान से लेकर दिमाग़ घुमा देने वाले तक
• दर्जन से ज़्यादा ट्विस्ट: बर्फ़, पिंजरे, चाबियाँ, अखरोट, बर्फ़बारी और भी
• 1,000 प्यारे मॉडल कार्ड जमा करें
• मुश्किल वक्त के लिए 3 बूस्टर और 2x स्पीड
• डेली चैलेंज, टास्क, रोज़ाना तोहफ़े और खज़ाने के संदूक
• 30 घर और 10 डिब्बा स्टाइल अनलॉक करें
• ऑफ़लाइन खेलें, कोई टाइमर नहीं

कलर सॉर्ट गेम, ब्लॉक पज़ल और दिमाग़ी खेल पसंद हैं? सीखना आसान, छोड़ना मुश्किल। पहले डिब्बे पर टैप करें!

गेम की भाषा: अंग्रेज़ी और 13 अन्य भाषाएँ (हिंदी अभी नहीं)।
```

### العربية（`ar`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: ترتيب الألوان | 27 |
| 简短说明 | لغز ترتيب ألوان ثلاثي الأبعاد مريح: أدر المجسم وأرسل الطيور لتفكيك المكعبات! | 76 |

**完整说明**（1063 字）

```
لغز ترتيب ألوان ثلاثي الأبعاد مريح: أرسل الطيور الصغيرة الجائعة لتفكيك مجسمات المكعبات مكعبًا تلو الآخر!

كل مرحلة مجسم ثلاثي الأبعاد مصنوع من مكعبات ملونة: قطة، برغر، روبوت، حوت. انقر على صندوق ملون فتطير طيوره لتأخذ المكعبات الخارجية من اللون نفسه. أزل كل المكعبات لتفوز. لكن أماكن الوقوف محدودة: إذا امتلأت ولم يستطع أي طائر التحرك، تتعثر. فكّر قبل أن تنقر!

طريقة اللعب
• انقر على الصندوق في مقدمة الطابور لإرسال طيوره
• تأخذ الطيور فقط المكعبات الخارجية بلونها والمواجهة لك
• اسحب لتدوير المجسم والوصول إلى الجهة الأخرى
• أفرغ المجسم قبل أن تمتلئ أماكن الوقوف

المزايا
• 1000 مرحلة من ألغاز المكعبات ثلاثية الأبعاد، من السهلة إلى المحيّرة
• أكثر من اثنتي عشرة مفاجأة: جليد، أقفاص، مفاتيح، جوز، ثلج والمزيد
• اجمع 1000 بطاقة مجسمات لطيفة
• 3 مساعدات للمواقف الصعبة وزر سرعة مضاعفة
• تحديات يومية ومهام وهدايا يومية وصناديق كنز
• 30 منزلًا و10 أشكال صناديق لفتحها
• العب دون إنترنت وبلا مؤقت

هل تحب ألعاب ترتيب الألوان وألغاز المكعبات وألعاب الذكاء؟ سهلة التعلم وصعبة الترك. انقر على أول صندوق!

لغة اللعبة: الإنجليزية و13 لغة أخرى (العربية غير متوفرة حاليًا).
```

### Polski（`pl-PL`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: Sortuj Kolory | 27 |
| 简短说明 | Relaksująca łamigłówka 3D z sortowaniem kolorów: obracaj figury, wysyłaj ptaki! | 79 |

**完整说明**（1261 字）

```
Relaksująca łamigłówka 3D z sortowaniem kolorów: wyślij głodne ptaszki, by rozebrały figury z klocków kostka po kostce!

Każdy poziom to figura 3D z kolorowych kostek: kot, burger, robot, wieloryb. Stuknij kolorowe pudełko, a jego ptaszki polecą po zewnętrzne kostki w tym samym kolorze. Zabierz wszystkie i wygrywasz. Miejsc na grzędach jest jednak mało: gdy się zapełnią i żaden ptaszek nie może się ruszyć, utkniesz. Pomyśl, zanim stukniesz!

JAK GRAĆ
• Stuknij pudełko na początku kolejki, by wysłać ptaszki
• Ptaszki biorą tylko zewnętrzne kostki swojego koloru zwrócone do ciebie
• Przeciągnij, by obrócić figurę 3D na drugą stronę
• Opróżnij figurę, zanim zapełnią się grzędy

W GRZE
• 1000 poziomów łamigłówek 3D, od łatwych po prawdziwe wyzwania
• Kilkanaście niespodzianek: lód, klatki, klucze, orzechy, śnieg i więcej
• 1000 uroczych kart z figurami do zebrania
• 3 wzmocnienia na trudne chwile i prędkość x2
• Codzienne wyzwania, zadania, codzienne prezenty i skrzynie ze skarbami
• 30 domków i 10 stylów pudełek do odblokowania
• Graj offline, bez limitu czasu

Lubisz gry z sortowaniem kolorów, łamigłówki z klockami i gry logiczne? Łatwo zacząć, trudno przestać. Stuknij pierwsze pudełko!

Język gry: angielski i 13 innych języków (bez polskiego).
```

### Nederlands（`nl-NL`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: Kleuren Sorteren | 30 |
| 简短说明 | Ontspannende 3D-kleurpuzzel: draai blokfiguren, stuur vogeltjes, ruim alles op! | 79 |

**完整说明**（1270 字）

```
Een ontspannende 3D-puzzel om kleuren te sorteren: stuur hongerige vogeltjes op pad en haal blokfiguren kubus voor kubus uit elkaar!

Elk level is een 3D-figuur van kleurige kubussen: een kat, een burger, een robot, een walvis. Tik op een gekleurde doos en de vogeltjes vliegen naar de buitenste kubussen van dezelfde kleur. Haal ze allemaal weg en je wint. Maar de zitstokken zijn beperkt: zijn ze vol en kan geen vogel verder, dan zit je vast. Denk dus even na!

ZO SPEEL JE
• Tik op een doos vooraan in de rij om de vogeltjes te sturen
• Ze pakken alleen buitenste kubussen in hun kleur die naar jou kijken
• Sleep om de 3D-figuur te draaien
• Ruim alles op voordat de zitstokken vol zijn

IN DE GAME
• 1000 levels met 3D-blokpuzzels, van rustig tot echte breinbrekers
• Meer dan tien verrassingen: ijs, kooien, sleutels, walnoten, sneeuw en meer
• Verzamel 1000 schattige figuurkaarten
• 3 boosters voor lastige momenten en 2x snelheid
• Dagelijkse uitdagingen, taken, dagelijkse cadeaus en schatkisten
• 30 huisjes en 10 dozen om vrij te spelen
• Speel offline, zonder timer

Hou je van kleuren sorteren, blokpuzzels en denkspellen? Makkelijk te leren, moeilijk weg te leggen. Tik op je eerste doos!

Taal in de game: Engels en 13 andere talen (nog geen Nederlands).
```

### Svenska（`sv-SE`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: Färgsortering | 27 |
| 简短说明 | Avslappnande 3D-färgpussel: snurra blockfigurer, skicka fåglar, töm allt! | 73 |

**完整说明**（1190 字）

```
Ett avslappnande 3D-pussel där du sorterar färger: skicka hungriga småfåglar att plocka isär blockfigurer kub för kub!

Varje nivå är en 3D-figur av färgglada kuber: en katt, en hamburgare, en robot, en val. Tryck på en färgad låda så flyger fåglarna iväg och hämtar de yttre kuberna i samma färg. Ta bort alla så vinner du. Men sittplatserna är få: blir de fulla och ingen fågel kan röra sig sitter du fast. Tänk efter innan du trycker!

SÅ SPELAR DU
• Tryck på lådan längst fram i kön för att skicka iväg fåglarna
• De tar bara yttre kuber i sin färg som är vända mot dig
• Dra för att snurra 3D-figuren
• Töm figuren innan sittplatserna blir fulla

I SPELET
• 1 000 nivåer, från lugna uppvärmningar till riktiga hjärngympa
• Över ett dussin överraskningar: is, burar, nycklar, valnötter, snö med mera
• Samla 1 000 söta figurkort
• 3 hjälpmedel för knepiga lägen och 2x hastighet
• Dagliga utmaningar, uppdrag, dagliga gåvor och skattkistor
• 30 mysiga hus och 10 lådor att låsa upp
• Spela offline, utan tidsgräns

Gillar du färgsortering, blockpussel och hjärnspel? Lätt att lära sig, svårt att sluta. Tryck på din första låda!

Spelets språk: engelska och 13 andra språk (inte svenska).
```

### Dansk（`da-DK`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: Farvesortering | 28 |
| 简短说明 | Afslappende 3D-farvepuslespil: drej blokfigurer, send fuglene, ryd det hele! | 76 |

**完整说明**（1195 字）

```
Et afslappende 3D-puslespil, hvor du sorterer farver: send sultne småfugle ud for at skille blokfigurer ad, terning for terning!

Hver bane er en 3D-figur af farverige terninger: en kat, en burger, en robot, en hval. Tryk på en farvet kasse, og fuglene flyver ud efter de yderste terninger i samme farve. Fjern dem alle, og du vinder. Men pindene er få: bliver de fyldt, og ingen fugl kan komme videre, sidder du fast. Tænk dig om, før du trykker!

SÅDAN SPILLER DU
• Tryk på kassen forrest i køen for at sende fuglene af sted
• De tager kun yderste terninger i deres farve, der vender mod dig
• Træk for at dreje 3D-figuren
• Ryd figuren, før pindene er fyldt

I SPILLET
• 1.000 baner, fra rolig opvarmning til ægte hjernevrid
• Over et dusin overraskelser: is, bure, nøgler, valnødder, sne og mere
• Saml 1.000 søde figurkort
• 3 hjælpemidler til svære øjeblikke og 2x hastighed
• Daglige udfordringer, opgaver, daglige gaver og skattekister
• 30 hyggelige huse og 10 kasser at låse op
• Spil offline, uden tidsgrænse

Kan du lide farvesortering, blokpuslespil og hjernespil? Let at lære, svært at lægge fra sig. Tryk på din første kasse!

Spillets sprog: engelsk og 13 andre sprog (ikke dansk).
```

### Norsk（`no-NO`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: Fargesortering | 28 |
| 简短说明 | Avslappende 3D-fargepuslespill: snurr blokkfigurer, send fuglene, rydd alt! | 75 |

**完整说明**（1164 字）

```
Et avslappende 3D-puslespill der du sorterer farger: send sultne småfugler for å plukke blokkfigurer fra hverandre, kube for kube!

Hvert brett er en 3D-figur av fargerike kuber: en katt, en burger, en robot, en hval. Trykk på en farget eske, så flyr fuglene ut etter de ytterste kubene i samme farge. Fjern alle, så vinner du. Men pinnene er få: blir de fulle og ingen fugl kommer videre, sitter du fast. Tenk deg om før du trykker!

SLIK SPILLER DU
• Trykk på esken fremst i køen for å sende fuglene
• De tar bare ytterste kuber i sin farge som vender mot deg
• Dra for å snurre 3D-figuren
• Rydd figuren før pinnene er fulle

I SPILLET
• 1000 brett, fra rolig oppvarming til ekte hjernetrim
• Over et dusin overraskelser: is, bur, nøkler, valnøtter, snø og mer
• Samle 1000 søte figurkort
• 3 hjelpemidler for vanskelige øyeblikk og 2x hastighet
• Daglige utfordringer, oppdrag, daglige gaver og skattekister
• 30 koselige hus og 10 esker å låse opp
• Spill offline, uten tidsgrense

Liker du fargesortering, blokkpuslespill og hjernetrim? Lett å lære, vanskelig å legge fra seg. Trykk på din første eske!

Spillets språk: engelsk og 13 andre språk (ikke norsk).
```

### Suomi（`fi-FI`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: Värilajittelu | 27 |
| 简短说明 | Rentouttava 3D-värilajittelupeli: pyöritä hahmoja ja lähetä linnut matkaan! | 75 |

**完整说明**（1264 字）

```
Rentouttava 3D-pulmapeli, jossa lajitellaan värejä: lähetä nälkäiset pikkulinnut purkamaan palikkahahmoja kuutio kerrallaan!

Jokainen taso on värikkäistä kuutioista rakennettu 3D-hahmo: kissa, hampurilainen, robotti, valas. Napauta värillistä laatikkoa, niin sen linnut lentävät hakemaan samanvärisiä uloimpia kuutioita. Vie kaikki pois ja voitat. Orsia on kuitenkin vähän: jos ne täyttyvät eikä yksikään lintu pääse liikkeelle, jäät jumiin. Mieti ennen kuin napautat!

NÄIN PELAAT
• Napauta jonon etummaista laatikkoa lähettääksesi sen linnut
• Linnut ottavat vain omanvärisiä uloimpia kuutioita, jotka ovat sinuun päin
• Pyöritä 3D-hahmoa vetämällä
• Tyhjennä hahmo ennen kuin orret täyttyvät

PELISSÄ
• 1 000 tasoa, rennoista lämmittelyistä oikeisiin aivopähkinöihin
• Yli tusina yllätystä: jäätä, häkkejä, avaimia, saksanpähkinöitä, lunta ja muuta
• Kerää 1 000 söpöä hahmokorttia
• 3 apuvälinettä tiukkoihin paikkoihin ja 2x nopeus
• Päivittäiset haasteet, tehtävät, päivälahjat ja aarrearkut
• 30 suloista taloa ja 10 laatikkotyyliä avattavaksi
• Pelaa offline, ilman aikarajaa

Pidätkö värilajittelupeleistä, palikkapulmista ja aivopeleistä? Helppo oppia, vaikea lopettaa. Napauta ensimmäistä laatikkoa!

Pelin kieli: englanti ja 13 muuta kieltä (ei suomea).
```

### Čeština（`cs-CZ`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: Třídění barev | 27 |
| 简短说明 | Relaxační 3D hlavolam s tříděním barev: otáčej figurky a posílej ptáčky! | 72 |

**完整说明**（1140 字）

```
Relaxační 3D hlavolam s tříděním barev: pošli hladové ptáčky, ať rozeberou figurky z kostek kostku po kostce!

Každá úroveň je 3D figurka z barevných kostek: kočka, burger, robot, velryba. Klepni na barevnou krabici a její ptáčci odletí pro vnější kostky stejné barvy. Odnes všechny a vyhráváš. Bidýlek je ale málo: když se zaplní a žádný ptáček se nemůže pohnout, zasekneš se. Přemýšlej, než klepneš!

JAK HRÁT
• Klepni na krabici na začátku fronty a pošli její ptáčky
• Berou jen vnější kostky své barvy otočené k tobě
• Tažením otoč 3D figurku na druhou stranu
• Vyčisti figurku, než se zaplní bidýlka

VE HŘE
• 1000 úrovní 3D hlavolamů, od pohodových po pořádné oříšky
• Přes tucet překvapení: led, klece, klíče, ořechy, sníh a další
• Sbírej 1000 roztomilých kartiček figurek
• 3 pomocníci na těžké chvíle a rychlost 2×
• Denní výzvy, úkoly, denní dárky a truhly s pokladem
• 30 domečků a 10 stylů krabic k odemčení
• Hraj offline, bez časového limitu

Máš rád hry na třídění barev, kostičkové hlavolamy a logické hry? Snadno se naučíš, těžko přestaneš. Klepni na první krabici!

Jazyk hry: angličtina a 13 dalších jazyků (bez češtiny).
```

### Magyar（`hu-HU`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: Színválogató | 26 |
| 简短说明 | Pihentető 3D színválogató kirakós: forgasd a figurákat, küldd a madarakat! | 74 |

**完整说明**（1220 字）

```
Pihentető 3D színválogató fejtörő: küldd el az éhes kismadarakat, hogy kockáról kockára szétszedjék a kockafigurákat!

Minden pálya egy színes kockákból épített 3D figura: macska, hamburger, robot, bálna. Koppints egy színes dobozra, és a madarai elrepülnek az azonos színű külső kockákért. Vidd el mindet, és nyertél. Az ülőhely viszont kevés: ha megtelik, és egyik madár sem tud mozdulni, elakadsz. Gondold át, mielőtt koppintasz!

ÍGY JÁTSZD
• Koppints a sor elején álló dobozra, hogy elküldd a madarait
• Csak a saját színű, feléd néző külső kockákat viszik el
• Húzással forgasd el a 3D figurát
• Ürítsd ki a figurát, mielőtt megtelnek a helyek

A JÁTÉKBAN
• 1000 pálya, a könnyű bemelegítéstől az igazi agytornáig
• Több mint egy tucat meglepetés: jég, ketrec, kulcs, dió, hó és még több
• Gyűjts 1000 aranyos figurakártyát
• 3 segítség a nehéz helyzetekre és 2x sebesség
• Napi kihívások, feladatok, napi ajándékok és kincsesládák
• 30 házikó és 10 dobozstílus feloldásra
• Offline is játszható, időkorlát nélkül

Szereted a színválogató játékokat, a kockás kirakósokat és a logikai játékokat? Könnyű megtanulni, nehéz letenni. Koppints az első dobozra!

A játék nyelve: angol és 13 másik nyelv (magyar még nincs).
```

### Română（`ro`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: Sortează Culori | 29 |
| 简短说明 | Puzzle 3D relaxant de sortat culori: rotește figurile, trimite păsărelele! | 74 |

**完整说明**（1255 字）

```
Un puzzle 3D relaxant de sortat culori: trimite păsărele flămânde să desfacă figurine din cuburi, cub cu cub!

Fiecare nivel e o figurină 3D din cuburi colorate: o pisică, un burger, un robot, o balenă. Atinge o cutie colorată și păsărelele ei zboară după cuburile exterioare de aceeași culoare. Ia-le pe toate și câștigi. Dar locurile sunt puține: dacă se umplu și nicio păsărică nu se poate mișca, te blochezi. Gândește-te înainte să atingi!

CUM SE JOACĂ
• Atinge cutia din fața cozii ca să-i trimiți păsărelele
• Ele iau doar cuburile exterioare de culoarea lor, întoarse spre tine
• Trage ca să rotești figurina 3D
• Golește figurina înainte să se umple locurile

ÎN JOC
• 1.000 de niveluri, de la încălzire ușoară la adevărate provocări
• Peste o duzină de surprize: gheață, cuști, chei, nuci, zăpadă și altele
• Colecționează 1.000 de cărți cu figurine drăguțe
• 3 ajutoare pentru momentele grele și viteză 2x
• Provocări zilnice, misiuni, cadouri zilnice și cufere cu comori
• 30 de căsuțe și 10 stiluri de cutii de deblocat
• Joacă offline, fără cronometru

Îți plac jocurile de sortat culori, puzzle-urile cu blocuri și jocurile de logică? Ușor de învățat, greu de lăsat. Atinge prima cutie!

Limba jocului: engleză și alte 13 limbi (fără română).
```

### Ελληνικά（`el-GR`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: Ταίριαξε Χρώματα | 30 |
| 简短说明 | Χαλαρωτικό 3D παζλ ταξινόμησης χρωμάτων: γύρνα φιγούρες, στείλε πουλάκια! | 73 |

**完整说明**（1315 字）

```
Ένα χαλαρωτικό 3D παζλ ταξινόμησης χρωμάτων: στείλε πεινασμένα πουλάκια να διαλύσουν φιγούρες από κύβους, κύβο προς κύβο!

Κάθε πίστα είναι μια 3D φιγούρα από πολύχρωμους κύβους: γάτα, μπέργκερ, ρομπότ, φάλαινα. Πάτα ένα χρωματιστό κουτί και τα πουλάκια του πετούν να πάρουν τους εξωτερικούς κύβους του ίδιου χρώματος. Πάρε τους όλους και κερδίζεις. Όμως οι θέσεις είναι λίγες: αν γεμίσουν και κανένα πουλί δεν μπορεί να κινηθεί, κολλάς. Σκέψου πριν πατήσεις!

ΠΩΣ ΠΑΙΖΕΤΑΙ
• Πάτα το κουτί στην αρχή της ουράς για να στείλεις τα πουλάκια
• Παίρνουν μόνο εξωτερικούς κύβους του χρώματός τους που κοιτούν προς εσένα
• Σύρε για να γυρίσεις τη 3D φιγούρα
• Άδειασε τη φιγούρα πριν γεμίσουν οι θέσεις

ΣΤΟ ΠΑΙΧΝΙΔΙ
• 1.000 πίστες, από χαλαρές μέχρι αληθινούς γρίφους
• Πάνω από δώδεκα εκπλήξεις: πάγος, κλουβιά, κλειδιά, καρύδια, χιόνι και άλλα
• Μάζεψε 1.000 χαριτωμένες κάρτες φιγούρων
• 3 βοήθειες για τις δύσκολες στιγμές και ταχύτητα 2x
• Καθημερινές προκλήσεις, αποστολές, καθημερινά δώρα και σεντούκια θησαυρού
• 30 σπιτάκια και 10 στιλ κουτιών για ξεκλείδωμα
• Παίξε offline, χωρίς χρονόμετρο

Σου αρέσουν τα παιχνίδια ταξινόμησης χρωμάτων, τα παζλ με κύβους και τα παιχνίδια λογικής; Εύκολο να το μάθεις, δύσκολο να το αφήσεις. Πάτα το πρώτο κουτί!

Γλώσσα παιχνιδιού: αγγλικά και 13 ακόμη γλώσσες (όχι ελληνικά).
```

### Українська（`uk`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: Сортуй кольори | 28 |
| 简短说明 | Розслаблива 3D-головоломка: сортуй кольори, крути фігурки, відправляй пташок! | 77 |

**完整说明**（1211 字）

```
Розслаблива 3D-головоломка на сортування кольорів: відправ голодних пташок розбирати фігурки з кубиків кубик за кубиком!

Кожен рівень — 3D-фігурка з яскравих кубиків: кіт, бургер, робот, кит. Натисни на кольорову коробку, і її пташки полетять по зовнішні кубики того самого кольору. Забери всі — і ти переміг. Але місць на жердинках мало: якщо всі зайняті й жодна пташка не може рухатися, ти застряг. Тож спершу подумай!

ЯК ГРАТИ
• Натисни на коробку на початку черги, щоб відправити пташок
• Пташки беруть лише зовнішні кубики свого кольору, повернуті до тебе
• Тягни, щоб повернути 3D-фігурку іншим боком
• Розбери фігурку, поки не заповнились місця

У ГРІ
• 1000 рівнів: від легкої розминки до справжніх головоломок
• Понад десяток сюрпризів: лід, клітки, ключі, горіхи, сніг та інше
• Збери 1000 милих карток із фігурками
• 3 помічники для складних моментів і швидкість x2
• Щоденні виклики, завдання, щоденні подарунки та скрині зі скарбами
• 30 затишних будиночків і 10 стилів коробок
• Грай офлайн, без таймера

Любиш ігри на сортування кольорів, блокові головоломки та логічні ігри? Легко почати, важко відірватися. Натисни на першу коробку!

Мова гри: англійська та ще 13 мов (української поки немає).
```

### עברית（`iw-IL`）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称 | Hungry Birds: מיון צבעים | 24 |
| 简短说明 | פאזל מיון צבעים תלת־ממדי מרגיע: סובבו דמויות, שלחו ציפורים ופנו את כל הקוביות! | 78 |

**完整说明**（1024 字）

```
פאזל מיון צבעים תלת־ממדי ומרגיע: שלחו ציפורים קטנות ורעבות לפרק דמויות מקוביות, קובייה אחר קובייה!

כל שלב הוא דמות תלת־ממדית מקוביות צבעוניות: חתול, המבורגר, רובוט, לווייתן. הקישו על קופסה צבעונית והציפורים שלה יעופו לקחת את הקוביות החיצוניות באותו הצבע. פנו את כולן וניצחתם. אבל מקומות הישיבה מוגבלים: אם הם מתמלאים ואף ציפור לא יכולה לזוז, נתקעתם. חשבו לפני שאתם מקישים!

איך משחקים
• הקישו על הקופסה בראש התור כדי לשלוח את הציפורים
• הציפורים לוקחות רק קוביות חיצוניות בצבע שלהן שפונות אליכם
• גררו כדי לסובב את הדמות לצד השני
• פנו את הדמות לפני שהמקומות מתמלאים

במשחק
• 1,000 שלבים של פאזלים תלת־ממדיים, מקלים ועד מאתגרים באמת
• יותר מתריסר הפתעות: קרח, כלובים, מפתחות, אגוזים, שלג ועוד
• אספו 1,000 קלפי דמויות חמודים
• 3 עזרים לרגעים קשים ומהירות כפולה
• אתגרים יומיים, משימות, מתנות יומיות ותיבות אוצר
• 30 בתים ו־10 סגנונות קופסה לפתיחה
• משחק אופליין, בלי שעון

אוהבים משחקי מיון צבעים, פאזלים של קוביות ומשחקי חשיבה? קל ללמוד, קשה להפסיק. הקישו על הקופסה הראשונה!

שפת המשחק: אנגלית ועוד 13 שפות (עברית עדיין לא).
```

---

## App Store 加的语言（2026-12-04）

前面「App Store、Google Play」里的西语一节是后台的 Spanish (Spain)（用词按西班牙），这里另加墨西哥西语（拉美各国和美国都收录它）；提交时在后台核对一下现有的西语是不是 Spanish (Spain)。游戏里没有对应语言的，描述用 Google Play 同一种语言那一节的完整说明（最后一行已写明游戏语言）。规矩见本文件开头「App Store 搜索」。上架图：英文三种用英文图，西语（墨西哥）用西语图，法语（加拿大）用法语图，葡语（葡萄牙）用葡语图；其余不传，商店显示主语言（英文）的图。新加的语言跟 1.0.2 一起提交了（2026-12-04），每种语言都要填「此版本的新内容」。

### English (U.K.)（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: Color Match | 25 |
| 副标题（App Store） | 3D Block Sort & Cube Puzzle | 27 |
| 关键词（App Store） | colour,relax,brain,teaser,logic,voxel,pixel,offline,collect,stress,relief,satisfying,fun,rotate,iq | 98 |
| 宣传文字（App Store） | 1,000 levels of cube-carrying birds! Spin each 3D figure, pick the right coloured box and watch the flock take it apart cube by cube. | 133 |

描述：Google Play「English (U.K., …)」一节的完整说明。上架图：英文。

### English (Australia)（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: Colour Match | 26 |
| 副标题（App Store） | Relaxing Bird Sort Brain Game | 29 |
| 关键词（App Store） | sorting,matching,tile,shape,cute,animal,easy,mini,family,flock,box,toy,figure,strategy,smart | 92 |
| 宣传文字（App Store） | 1,000 levels of cube-carrying birds! Spin each 3D figure, pick the right coloured box and watch the flock take it apart cube by cube. | 133 |

描述：Google Play「English (U.K., …)」一节的完整说明。上架图：英文。

### English (Canada)（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: Color Match | 25 |
| 副标题（App Store） | 3D Block Sort & Cube Puzzle | 27 |
| 关键词（App Store） | colour,relax,brain,teaser,logic,voxel,pixel,offline,collect,stress,relief,satisfying,fun,rotate,iq | 98 |
| 宣传文字（App Store） | 1,000 levels of cube-carrying birds! Spin each 3D figure, pick the right colored box and watch the flock take it apart cube by cube. | 132 |

描述：Google Play「English (U.S.)」一节的完整说明。上架图：英文。

### Spanish (Mexico)（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: Ordena colores | 28 |
| 副标题（App Store） | Rompecabezas 3D de bloques | 26 |
| 关键词（App Store） | cubo,lógica,pájaro,voxel,colección,sin conexión,relajante,mente,cerebro,antiestrés,clasificar | 98 |
| 宣传文字（App Store） | ¡1000 niveles! Gira la figura 3D, elige la caja correcta y mira cómo los pajaritos la desarman cubo por cubo. | 109 |

描述：Google Play「Español (Latinoamérica, …)」一节的完整说明。上架图：西语。

### French (Canada)（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds : Tri de couleurs | 30 |
| 副标题（App Store） | Casse-tête 3D avec des blocs | 28 |
| 关键词（App Store） | cube,logique,réflexion,oiseau,voxel,collection,hors ligne,couleur,détente,cerveau,jeu de tri | 94 |
| 宣传文字（App Store） | 1 000 niveaux! Fais tourner la figurine 3D, choisis la bonne boîte et regarde les oiseaux la défaire cube par cube. | 115 |

描述：Google Play「Français (Canada)」一节的完整说明。上架图：法语。

### Portuguese (Portugal)（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: Ordena as Cores | 29 |
| 副标题（App Store） | Puzzle 3D de blocos e cores | 27 |
| 关键词（App Store） | cubo,lógica,mente,pássaro,voxel,coleção,offline,relaxar,quebra-cabeças,separar,cérebro | 92 |
| 宣传文字（App Store） | 1000 níveis! Roda a figura 3D, escolhe a caixa certa e vê os passarinhos desmontá-la cubo a cubo. | 97 |

描述：Google Play「Português (Portugal)」一节的完整说明。上架图：葡语。

### Vietnamese（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: Xếp Màu 3D | 24 |
| 副标题（App Store） | Giải đố khối, sắp xếp màu | 25 |
| 关键词（App Store） | chim,trí tuệ,thư giãn,ngoại tuyến,sưu tập,xoay,lập phương,đố vui,não | 88 |
| 宣传文字（App Store） | 1000 màn chơi! Xoay mô hình 3D, chọn đúng hộp màu và xem bầy chim tháo từng khối. | 81 |

描述：Google Play「Tiếng Việt」一节的完整说明。

### Thai（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: เกมจับคู่สี | 25 |
| 副标题（App Store） | พัซเซิล 3D เรียงสีบล็อก | 23 |
| 关键词（App Store） | ลูกบาศก์,นก,ฝึกสมอง,ผ่อนคลาย,ปริศนา | 97 |
| 宣传文字（App Store） | 1,000 ด่าน! หมุนโมเดล 3D เลือกกล่องสีให้ถูก แล้วดูฝูงนกน้อยขนลูกบาศก์ออกไปทีละก้อน | 82 |

描述：Google Play「ไทย」一节的完整说明。

### Malay（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: Isih Warna | 24 |
| 副标题（App Store） | Teka-Teki Blok 3D Santai | 24 |
| 关键词（App Store） | kiub,burung,otak,logik,koleksi,putar,susun,minda,tenang,luar talian,kotak,comel | 79 |
| 宣传文字（App Store） | 1,000 tahap! Putar figura 3D, pilih kotak warna yang betul dan lihat burung-burung membongkarnya kiub demi kiub. | 112 |

描述：Google Play「Bahasa Melayu」一节的完整说明。

### Arabic（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: ترتيب الألوان | 27 |
| 副标题（App Store） | لغز مكعبات ثلاثي الأبعاد | 24 |
| 关键词（App Store） | مكعب,طيور,ذكاء,عقل,تفكير,هادئ,لون,بدون نت,فرز | 81 |
| 宣传文字（App Store） | 1000 مرحلة! أدر المجسم ثلاثي الأبعاد، واختر الصندوق الصحيح، وشاهد الطيور تفككه مكعبًا تلو الآخر. | 96 |

描述：Google Play「العربية」一节的完整说明。

### Hindi（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: कलर मैच पज़ल | 26 |
| 副标题（App Store） | 3D ब्लॉक सॉर्ट पज़ल गेम | 23 |
| 关键词（App Store） | क्यूब,दिमाग,चिड़िया,पहेली,रंग,तर्क | 92 |
| 宣传文字（App Store） | 1,000 लेवल! 3D मॉडल घुमाएँ, सही रंग का डिब्बा चुनें और चिड़ियों को क्यूब-क्यूब करके उसे खाली करते देखें। | 104 |

描述：Google Play「हिन्दी」一节的完整说明。

### Polish（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: Sortuj Kolory | 27 |
| 副标题（App Store） | Łamigłówka 3D z klockami | 24 |
| 关键词（App Store） | kostka,logika,ptak,voxel,kolekcja,bez internetu,relaks,układanka,kolor,mózg,puzzle,sortowanie | 95 |
| 宣传文字（App Store） | 1000 poziomów! Obracaj figurę 3D, wybierz właściwe pudełko i patrz, jak ptaszki rozbierają ją kostka po kostce. | 111 |

描述：Google Play「Polski」一节的完整说明。

### Dutch（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: Kleuren Sorteren | 30 |
| 副标题（App Store） | 3D Blokpuzzel & Breinbreker | 27 |
| 关键词（App Store） | kubus,logica,vogel,voxel,verzamelen,offline,ontspannen,puzzel,kleur,hersenen,denkspel,blok | 90 |
| 宣传文字（App Store） | 1000 levels! Draai het 3D-figuurtje, kies het juiste doosje en kijk hoe de vogeltjes het blokje voor blokje afbreken. | 117 |

描述：Google Play「Nederlands」一节的完整说明。

### Swedish（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: Färgsortering | 27 |
| 副标题（App Store） | 3D Blockpussel & Hjärngympa | 27 |
| 关键词（App Store） | kub,logik,fågel,voxel,samla,offline,avkoppling,pussel,färg,hjärna,tankenöt,sortera | 86 |
| 宣传文字（App Store） | 1 000 nivåer! Snurra 3D-figuren, välj rätt låda och se fåglarna plocka isär den kub för kub. | 92 |

描述：Google Play「Svenska」一节的完整说明。

### Danish（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: Farvesortering | 28 |
| 副标题（App Store） | 3D Blokpuslespil & Hjernegym | 28 |
| 关键词（App Store） | terning,logik,fugl,voxel,samle,offline,afslapning,farve,hjerne,tænkespil,sortere,klods | 87 |
| 宣传文字（App Store） | 1.000 baner! Drej 3D-figuren, vælg den rigtige kasse, og se fuglene pille den fra hinanden klods for klods. | 107 |

描述：Google Play「Dansk」一节的完整说明。

### Norwegian（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: Fargesortering | 28 |
| 副标题（App Store） | 3D Blokkpuslespill for Hjernen | 30 |
| 关键词（App Store） | kube,logikk,fugl,voxel,samle,offline,avslapping,farge,hjernetrim,tankespill,sortere,kloss | 89 |
| 宣传文字（App Store） | 1000 brett! Snurr 3D-figuren, velg riktig eske og se fuglene plukke den fra hverandre kube for kube. | 100 |

描述：Google Play「Norsk」一节的完整说明。

### Finnish（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: Värilajittelu | 27 |
| 副标题（App Store） | 3D Palapeli & Aivopähkinä | 25 |
| 关键词（App Store） | kuutio,logiikka,lintu,voxel,keräily,offline,rentoutus,väri,aivot,ajattelu,palikka | 83 |
| 宣传文字（App Store） | 1 000 tasoa! Pyöritä 3D-hahmoa, valitse oikea laatikko ja katso, kun linnut purkavat sen kuutio kerrallaan. | 107 |

描述：Google Play「Suomi」一节的完整说明。

### Czech（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: Třídění barev | 27 |
| 副标题（App Store） | 3D hlavolam s kostkami | 22 |
| 关键词（App Store） | logika,ptáček,voxel,sbírka,offline,relax,barva,mozek,puzzle,třídit,kostička,blok | 86 |
| 宣传文字（App Store） | 1000 úrovní! Otáčej 3D figurkou, vyber správnou krabičku a sleduj, jak ji ptáčci rozeberou kostku po kostce. | 108 |

描述：Google Play「Čeština」一节的完整说明。

### Hungarian（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: Színválogató | 26 |
| 副标题（App Store） | 3D kockás logikai kirakós | 25 |
| 关键词（App Store） | madár,voxel,gyűjtés,offline,pihentető,szín,agy,fejtörő,puzzle,válogatás,rejtvény,blokk | 96 |
| 宣传文字（App Store） | 1000 pálya! Forgasd a 3D figurát, válaszd ki a jó dobozt, és nézd, ahogy a madarak kockánként szétszedik. | 105 |

描述：Google Play「Magyar」一节的完整说明。

### Romanian（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: Sortează Culori | 29 |
| 副标题（App Store） | Puzzle 3D cu cuburi și blocuri | 30 |
| 关键词（App Store） | logică,pasăre,voxel,colecție,offline,relaxare,culoare,minte,creier,sortare,cub,bloc | 86 |
| 宣传文字（App Store） | 1.000 de niveluri! Rotește figura 3D, alege cutia potrivită și privește păsărelele cum o desfac cub cu cub. | 107 |

描述：Google Play「Română」一节的完整说明。

### Greek（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: Ταίριαξε Χρώματα | 30 |
| 副标题（App Store） | 3D Παζλ με Κύβους & Μπλοκ | 25 |
| 关键词（App Store） | λογική,πουλί,χρώμα,μυαλό,γρίφος,ταξινόμηση,χαλάρωση | 96 |
| 宣传文字（App Store） | 1.000 πίστες! Γύρνα τη 3D φιγούρα, διάλεξε το σωστό κουτί και δες τα πουλάκια να τη διαλύουν κύβο κύβο. | 103 |

描述：Google Play「Ελληνικά」一节的完整说明。

### Ukrainian（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: Сортуй кольори | 28 |
| 副标题（App Store） | 3D головоломка з блоками | 24 |
| 关键词（App Store） | кубик,пазл,логіка,птах,мозок,антистрес,сортування | 92 |
| 宣传文字（App Store） | 1000 рівнів! Крути 3D-фігурку, обирай правильну коробку й дивись, як пташки розбирають її кубик за кубиком. | 107 |

描述：Google Play「Українська」一节的完整说明。

### Hebrew（App Store）

| 字段 | 内容 | 字数 |
|---|---|---|
| 名称（App Store） | Hungry Birds: מיון צבעים | 24 |
| 副标题（App Store） | פאזל קוביות תלת ממדי | 20 |
| 关键词（App Store） | קוביה,ציפור,היגיון,מוח,חשיבה,צבע,רגיעה,אתגר,חידה | 88 |
| 宣传文字（App Store） | 1,000 שלבים! סובבו את הדמות התלת־ממדית, בחרו את הקופסה הנכונה וצפו בציפורים מפרקות אותה קובייה אחר קובייה. | 106 |

描述：Google Play「עברית」一节的完整说明。

---
## 版本更新说明

App Store「此版本的新增内容」、Google Play「版本说明」。每条不超过 500 字（Play 的上限）。用词照游戏里的叫法（生命、签到、Daily Gift…，`i18n/strings.csv`）；没有这种语言的商店区照最近的写。

### 1.0.2

**en (en-US 等英文区)**

```
• New how-to-play tips at the start and for every new obstacle
• Clearer 3D figures
• Levels rebalanced: new obstacles show up more gradually
• A collectible card for every level: 1,000 in all
• Lives refill every 10 minutes, and losing in the first 15 levels costs no life
• Now in Bengali
• Fixes for cloud save and the Daily Gift
```

**zh_CN（zh-Hans、zh-CN）**

```
• 开局和每种新机关出现时，都会弹出玩法说明
• 3D 模型看得更清楚
• 关卡重新调整：新机关出得更慢、更循序渐进
• 每关一张收藏卡，一共 1000 张
• 生命 10 分钟回一条，前 15 关输了不扣生命
• 新增孟加拉语
• 修复云存档和签到的问题
```

**zh_TW（zh-Hant、zh-TW、zh-HK）**

```
• 開局和每種新機關出現時，都會跳出玩法說明
• 3D 模型看得更清楚
• 關卡重新調整：新機關登場得更循序漸進
• 每關一張收藏卡，一共 1000 張
• 生命 10 分鐘回復一條，前 15 關失敗不扣生命
• 新增孟加拉語
• 修正雲端存檔和簽到的問題
```

**ja**

```
• 最初と、新しいしかけが出るたびに遊び方を表示
• 3Dフィギュアがもっと見やすく
• ステージを調整：新しいしかけが少しずつ登場
• 全ステージにコレクションカード、全1000枚
• ライフは10分で1つ回復、最初の15ステージは失敗してもライフが減りません
• ベンガル語に対応
• クラウドセーブとログボの不具合を修正
```

**ko**

```
• 처음 시작할 때와 새 장치가 나올 때마다 플레이 방법 안내
• 3D 모형이 더 선명해졌어요
• 레벨 재조정: 새 장치가 더 천천히 등장해요
• 레벨마다 수집 카드, 모두 1000장
• 하트가 10분마다 1개 충전, 처음 15레벨은 실패해도 하트가 줄지 않아요
• 벵골어 지원
• 클라우드 저장과 출석 오류 수정
```

**de**

```
• Spieltipps zum Start und bei jedem neuen Hindernis
• Besser erkennbare 3D-Figuren
• Level überarbeitet: neue Hindernisse kommen schrittweiser
• Zu jedem Level eine Sammelkarte: 1.000 insgesamt
• Leben laden alle 10 Minuten nach, und in den ersten 15 Leveln kostet Verlieren kein Leben
• Jetzt auch auf Bengalisch
• Fehler bei Cloud-Speicherstand und Tagesbonus behoben
```

**fr (fr-FR、fr-CA)**

```
• Des astuces au début et à chaque nouvel obstacle
• Des figurines 3D plus lisibles
• Niveaux rééquilibrés : les nouveaux obstacles arrivent plus progressivement
• Une carte à collectionner par niveau : 1 000 en tout
• Une vie se recharge toutes les 10 minutes, et perdre dans les 15 premiers niveaux ne coûte aucune vie
• Disponible en bengali
• Corrections de la sauvegarde cloud et du Cadeau du jour
```

**es (es-ES、es-419、es-US)**

```
• Consejos al empezar y con cada obstáculo nuevo
• Figuras 3D más fáciles de ver
• Niveles reajustados: los obstáculos nuevos llegan poco a poco
• Una carta coleccionable por nivel: 1000 en total
• Las vidas se recargan cada 10 minutos y perder en los primeros 15 niveles no gasta vidas
• Ahora en bengalí
• Arreglos en el guardado en la nube y el Regalo diario
```

**pt (pt-BR、pt-PT)**

```
• Dicas de como jogar no início e a cada novo obstáculo
• Figuras 3D mais fáceis de ver
• Fases reequilibradas: novos obstáculos chegam aos poucos
• Uma carta colecionável por fase: 1.000 no total
• Vidas recarregam a cada 10 minutos, e perder nas 15 primeiras fases não gasta vida
• Agora em bengali
• Correções no salvamento na nuvem e no Presente diário
```

**it**

```
• Consigli di gioco all'inizio e a ogni nuovo ostacolo
• Figure 3D più leggibili
• Livelli ribilanciati: i nuovi ostacoli arrivano più gradualmente
• Una carta da collezione per ogni livello: 1.000 in tutto
• Le vite si ricaricano ogni 10 minuti e nei primi 15 livelli perdere non costa vite
• Ora anche in bengalese
• Correzioni al salvataggio cloud e al Regalo del giorno
```

**ru**

```
• Подсказки, как играть, в начале и при каждом новом препятствии
• 3D-фигурки стали чётче
• Уровни перебалансированы: новые препятствия появляются постепенно
• Карточка за каждый уровень: всего 1000
• Жизни восстанавливаются каждые 10 минут, а на первых 15 уровнях проигрыш не отнимает жизнь
• Добавлен бенгальский язык
• Исправлены облачные сохранения и Подарок дня
```

**tr**

```
• Başlangıçta ve her yeni engelde nasıl oynanır ipuçları
• Daha net 3D figürler
• Seviyeler yeniden dengelendi: yeni engeller daha yavaş geliyor
• Her bölüme bir koleksiyon kartı: toplam 1.000
• Canlar 10 dakikada bir doluyor, ilk 15 seviyede kaybetmek can götürmüyor
• Artık Bengalce de var
• Bulut kaydı ve Günlük hediye hataları düzeltildi
```

**id**

```
• Tips cara main di awal dan setiap ada rintangan baru
• Figur 3D lebih jelas
• Level diseimbangkan ulang: rintangan baru muncul lebih bertahap
• Kartu koleksi untuk setiap level: total 1.000
• Nyawa terisi tiap 10 menit, dan kalah di 15 level pertama tidak mengurangi nyawa
• Kini tersedia dalam bahasa Bengali
• Perbaikan simpan cloud dan Hadiah Harian
```

**bn**

```
• শুরুতে আর প্রতিটা নতুন বাধা এলে খেলার নিয়ম দেখাবে
• 3D মডেল আরও পরিষ্কার দেখা যায়
• লেভেল নতুন করে সাজানো: নতুন বাধা ধীরে ধীরে আসে
• প্রতিটা লেভেলে একটা কালেকশন কার্ড, মোট ১০০০টা
• প্রতি ১০ মিনিটে একটা লাইফ ভরে, আর প্রথম ১৫ লেভেলে হারলে লাইফ কমে না
• এখন বাংলাতেও খেলা যায়
• ক্লাউড সেভ আর দৈনিক উপহারের সমস্যা ঠিক করা হয়েছে
```

以下是 App Store 新加的语言（只在商店页，游戏里没有这些语言；「新增孟加拉语」那条不写）。英文（英国、澳大利亚、加拿大）用 en，西语（墨西哥）用 es，法语（加拿大）用 fr，葡语（葡萄牙）用 pt。

**vi**

```
• Hướng dẫn cách chơi khi bắt đầu và mỗi khi có chướng ngại mới
• Mô hình 3D rõ nét hơn
• Cân chỉnh lại màn chơi: chướng ngại mới xuất hiện từ từ hơn
• Mỗi màn một thẻ sưu tập, tổng cộng 1.000 thẻ
• Mạng hồi lại sau mỗi 10 phút, thua ở 15 màn đầu không mất mạng
• Sửa lỗi lưu đám mây và quà hằng ngày
```

**th**

```
• มีวิธีเล่นตอนเริ่มเกมและทุกครั้งที่เจออุปสรรคใหม่
• โมเดล 3D ชัดขึ้น
• ปรับด่านใหม่: อุปสรรคใหม่ค่อย ๆ มาทีละอย่าง
• การ์ดสะสมทุกด่าน รวม 1,000 ใบ
• หัวใจฟื้นทุก 10 นาที และ 15 ด่านแรกแพ้ไม่เสียหัวใจ
• แก้ปัญหาเซฟบนคลาวด์และของขวัญรายวัน
```

**ms**

```
• Panduan cara main di awal dan setiap kali halangan baharu muncul
• Figura 3D lebih jelas
• Tahap diseimbangkan semula: halangan baharu muncul lebih perlahan
• Satu kad koleksi bagi setiap tahap, 1,000 semuanya
• Nyawa diisi semula setiap 10 minit, kalah dalam 15 tahap pertama tidak tolak nyawa
• Pembetulan simpanan awan dan Hadiah Harian
```

**ar**

```
• شرح طريقة اللعب في البداية ومع كل عائق جديد
• مجسمات ثلاثية الأبعاد أوضح
• إعادة ضبط المراحل: العوائق الجديدة تظهر بشكل أكثر تدرجًا
• بطاقة مجموعة لكل مرحلة، 1000 بطاقة في المجموع
• تُستعاد الحياة كل 10 دقائق، والخسارة في أول 15 مرحلة لا تُنقص الحياة
• إصلاحات للحفظ السحابي والهدية اليومية
```

**hi**

```
• शुरुआत में और हर नई रुकावट पर खेलने का तरीका दिखेगा
• 3D मॉडल अब और साफ़ दिखते हैं
• लेवल फिर से संतुलित: नई रुकावटें धीरे-धीरे आती हैं
• हर लेवल पर एक कलेक्शन कार्ड, कुल 1,000
• हर 10 मिनट में एक लाइफ़ भरती है, पहले 15 लेवल में हारने पर लाइफ़ नहीं घटती
• क्लाउड सेव और डेली गिफ़्ट की गड़बड़ी ठीक की गई
```

**pl**

```
• Wskazówki, jak grać, na start i przy każdej nowej przeszkodzie
• Wyraźniejsze figury 3D
• Nowy balans poziomów: nowe przeszkody pojawiają się stopniowo
• Karta kolekcjonerska za każdy poziom, razem 1000
• Życia odnawiają się co 10 minut, a przegrana w pierwszych 15 poziomach nie zabiera życia
• Poprawki zapisu w chmurze i codziennego prezentu
```

**nl**

```
• Speluitleg bij de start en bij elk nieuw obstakel
• Duidelijkere 3D-figuren
• Levels opnieuw afgesteld: nieuwe obstakels komen geleidelijker
• Een verzamelkaart voor elk level, 1000 in totaal
• Levens vullen elke 10 minuten bij en verliezen in de eerste 15 levels kost geen leven
• Oplossingen voor opslaan in de cloud en het dagelijkse cadeau
```

**sv**

```
• Spelinstruktioner i början och vid varje nytt hinder
• Tydligare 3D-figurer
• Nivåerna ombalanserade: nya hinder dyker upp mer gradvis
• Ett samlarkort för varje nivå, 1 000 totalt
• Liv fylls på var 10:e minut och förlust på de första 15 nivåerna kostar inget liv
• Fixar för molnsparning och den dagliga gåvan
```

**da**

```
• Spilleregler i starten og ved hver ny forhindring
• Tydeligere 3D-figurer
• Banerne er justeret: nye forhindringer kommer mere gradvist
• Et samlekort for hver bane, 1.000 i alt
• Liv fyldes op hvert 10. minut, og nederlag på de første 15 baner koster intet liv
• Rettelser til gem i skyen og den daglige gave
```

**no**

```
• Spilleregler i starten og ved hvert nye hinder
• Tydeligere 3D-figurer
• Brettene er justert: nye hindre kommer mer gradvis
• Et samlekort for hvert brett, 1000 til sammen
• Liv fylles på hvert 10. minutt, og tap på de første 15 brettene koster ikke liv
• Rettelser for skylagring og den daglige gaven
```

**fi**

```
• Peliohjeet alussa ja jokaisen uuden esteen kohdalla
• Selkeämmät 3D-hahmot
• Tasot tasapainotettu uudelleen: uudet esteet tulevat vähitellen
• Keräilykortti jokaisesta tasosta, yhteensä 1 000
• Elämät täyttyvät 10 minuutin välein, eikä häviö 15 ensimmäisellä tasolla vie elämää
• Korjauksia pilvitallennukseen ja päivän lahjaan
```

**cs**

```
• Návod ke hře na začátku a u každé nové překážky
• Zřetelnější 3D figurky
• Nově vyvážené úrovně: nové překážky přicházejí postupněji
• Sběratelská kartička za každou úroveň, celkem 1000
• Životy se doplňují každých 10 minut a prohra v prvních 15 úrovních život nebere
• Opravy ukládání do cloudu a denního dárku
```

**hu**

```
• Játékszabályok az elején és minden új akadálynál
• Jobban látható 3D figurák
• Újrahangolt pályák: az új akadályok fokozatosabban jönnek
• Minden pályáért egy gyűjthető kártya, összesen 1000
• Az életek 10 percenként töltődnek, az első 15 pályán a vereség nem visz el életet
• Javítások a felhőmentéshez és a napi ajándékhoz
```

**ro**

```
• Instrucțiuni de joc la început și la fiecare obstacol nou
• Figuri 3D mai clare
• Niveluri reechilibrate: obstacolele noi apar mai treptat
• Câte un cartonaș de colecție pentru fiecare nivel, 1.000 în total
• Viețile se reîncarcă la fiecare 10 minute, iar pierderile în primele 15 niveluri nu costă vieți
• Remedieri pentru salvarea în cloud și cadoul zilnic
```

**el**

```
• Οδηγίες παιχνιδιού στην αρχή και σε κάθε νέο εμπόδιο
• Πιο καθαρές 3D φιγούρες
• Νέα ισορροπία στις πίστες: τα νέα εμπόδια έρχονται πιο σταδιακά
• Μία κάρτα συλλογής για κάθε πίστα, 1.000 συνολικά
• Οι ζωές γεμίζουν κάθε 10 λεπτά και η ήττα στις πρώτες 15 πίστες δεν κοστίζει ζωή
• Διορθώσεις στην αποθήκευση στο cloud και στο καθημερινό δώρο
```

**uk**

```
• Підказки, як грати, на початку й біля кожної нової перешкоди
• Чіткіші 3D-фігурки
• Рівні перебалансовано: нові перешкоди з'являються поступовіше
• Колекційна картка за кожен рівень, усього 1000
• Життя відновлюються кожні 10 хвилин, а програш у перших 15 рівнях не забирає життя
• Виправлення хмарного збереження та щоденного подарунка
```

**he**

```
• הסבר איך משחקים בהתחלה ובכל מכשול חדש
• דמויות תלת־ממדיות ברורות יותר
• איזון מחדש של השלבים: מכשולים חדשים מופיעים בהדרגה
• קלף אספנות לכל שלב, 1,000 בסך הכול
• חיים מתמלאים כל 10 דקות, והפסד ב־15 השלבים הראשונים לא מוריד חיים
• תיקונים לשמירה בענן ולמתנה היומית
```

## 微信小游戏（第一版不上）

| 字段 | 内容 |
|---|---|
| 名称 | TODO（先在后台查重名） |
| 简介 | TODO（120 字以内） |
| 类目 | 休闲游戏 |
