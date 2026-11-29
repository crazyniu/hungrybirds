# 局内和主页的新文案

> 落地时进 `i18n/strings.csv`；这里先定字和用在哪。写法照 `docs/10` 第 8 节：按当地休闲游戏的说法，不直译；界面上叫「小鸟屋、枝头、备用枝、道具」，不写设计用词（屋、工作槽）。
> 宽度按我们的字体在浏览器里量过，都放得下；落地后以 `gsDebug.fitLog` 为空为准。**第一步（主页 + 第 1 关）用到的**：前 12 条和三个道具名。

| 键 | 用在哪 | 字号 |
|---|---|---|
| `UI_LOSE_SLOTS` | 续玩窗、失败窗的彩带 / 原因 | 46 |
| `UI_LOSE_STUCK` | 同上（兜底） | 46 |
| `REVIVE_SLOTS` | 续玩窗的一句话（≤ 520 宽，两行） | 30 |
| `REVIVE_STUCK` | 同上（兜底） | 30 |
| `H_FREE` | 续玩窗看广告的键 | 40 |
| `H_GIVE_UP` | 续玩窗底下的灰字 | 28 |
| `UI_REVIVE_HOLD` | 续玩窗下面的长按条 | 28 |
| `UI_WIN_TITLE` | 过关结算的彩带 | 46 |
| `UI_COMING_SOON` | 第 2 关还没做时的提示条 | 30 |
| `TUT_TAP` | 第 1 关教学气泡 | 30 |
| `TIP_ROTATE` | 第 2 关教学提示 | 30 |
| `H_AUTO_SPIN` | 设置、暂停里的开关 | 32 |
| `H_SKILL_SLOT` | 技能键名字（≤ 112 宽） | 22 |
| `H_SKILL_GLOVE` | 同上 | 22 |
| `H_SKILL_CLEAR` | 同上 | 22 |
| `UI_SLOT_MAX` | 提示条 | 30 |
| `UI_GLOVE_PICK` | 选取提示 | 30 |
| `UI_GLOVE_NO_SLOT` | 提示条 | 30 |
| `UI_GLOVE_NONE` | 提示条 | 30 |
| `UI_CLEAR_PICK` | 选取提示 | 30 |
| `UI_CLEAR_OK` | 选取时的绿键 | 38 |
| `UI_CANCEL` | 选取时的蓝键 | 38 |
| `SPEED_TITLE` | 2 倍购买窗标题 | 46 |
| `UI_SPEED_KEY` | 2 倍键上的字（用小写 x：这套字体的 × 两边空得太宽） | 34 |
| `SPEED_LINE` | 2 倍购买窗说明 | 30 |
| `UI_SPEED_OUT` | 提示条 | 30 |
| `SKILL_TIP_SLOT` | 道具教学的气泡：它干什么（第 3 关） | 30 |
| `SKILL_TIP_GLOVE` | 同上（第 6 关） | 30 |
| `SKILL_TIP_CLEAR` | 同上（第 9 关） | 30 |

「+8 分钟」这类用已有的 `UI_MINUTES` 前面加「+」；「还有 N 栋」写成「+N」不翻译；金币键是图标加数字。已有的 `H_REVIVE_AD` 不再用（改成 `H_FREE`）。

| 键 | 简中 | 英 | 繁中 | 日 | 韩 |
|---|---|---|---|---|---|
| `UI_LOSE_SLOTS` | 枝头满了！ | No Room! | 枝頭滿了！ | 枝がいっぱい！ | 가지가 꽉 찼어요! |
| `UI_LOSE_STUCK` | 走不动了！ | Stuck! | 走不動了！ | 手づまり！ | 막혔어요! |
| `REVIVE_SLOTS` | 最多 3 栋小鸟屋搬到备用枝，空出枝头 | Move up to 3 birdhouses to the spare branch | 最多 3 棟小鳥屋搬到備用枝，空出枝頭 | 巣箱を最大3つ、予備の枝へ移す | 새집을 최대 3채까지 예비 가지로 옮겨요 |
| `REVIVE_STUCK` | 帮你理出一条路 | We’ll clear a path for you | 幫你理出一條路 | 進める道をつくるよ | 길을 열어 드려요 |
| `H_FREE` | 免费 | Free | 免費 | 無料 | 무료 |
| `H_GIVE_UP` | 放弃 | Give up | 放棄 | あきらめる | 포기 |
| `UI_REVIVE_HOLD` | 按住看场地 | Hold to look | 按住看場地 | 長押しで見る | 눌러서 보기 |
| `UI_WIN_TITLE` | 过关！ | Well Done! | 過關！ | クリア！ | 클리어! |
| `UI_COMING_SOON` | 新关卡马上就来 | New levels coming soon | 新關卡馬上就來 | 新ステージは近日公開 | 새 레벨이 곧 나와요 |
| `TUT_TAP` | 点一栋小鸟屋 | Tap a birdhouse | 點一棟小鳥屋 | 巣箱をタップ | 새집을 눌러요 |
| `TIP_ROTATE` | 拖一拖，把背面转过来 | Drag to spin it around | 拖一拖，把背面轉過來 | ドラッグで裏側を見よう | 드래그해서 돌려 봐요 |
| `H_AUTO_SPIN` | 自动转动 | Auto-spin | 自動轉動 | 自動回転 | 자동 회전 |
| `H_SKILL_SLOT` | 加枝头 | +Branch | 加枝頭 | 枝+1 | 가지 +1 |
| `H_SKILL_GLOVE` | 手套 | Glove | 手套 | グローブ | 장갑 |
| `H_SKILL_CLEAR` | 大嘴 | Gobble | 大嘴 | まるのみ | 꿀꺽 |
| `UI_SLOT_MAX` | 枝头已经最多了 | No room for more branches | 枝頭已經最多了 | 枝はこれ以上ふやせない | 가지를 더 늘릴 수 없어요 |
| `UI_GLOVE_PICK` | 选一栋小鸟屋 | Pick a birdhouse | 選一棟小鳥屋 | 巣箱をえらぼう | 새집을 골라요 |
| `UI_GLOVE_NO_SLOT` | 先空出一个枝头 | Free a branch first | 先空出一個枝頭 | まず枝をあけよう | 먼저 가지를 비워요 |
| `UI_GLOVE_NONE` | 后面没有能取的 | Nothing to grab behind | 後面沒有能取的 | 取れる巣箱がない | 꺼낼 새집이 없어요 |
| `UI_CLEAR_PICK` | 点一块有颜色的果粒 | Tap a color to gobble | 點一塊有顏色的果粒 | のみこむ色をタップ | 삼킬 색을 눌러요 |
| `UI_CLEAR_OK` | 吞掉 | Gobble | 吞掉 | のみこむ | 삼키기 |
| `UI_CANCEL` | 取消 | Cancel | 取消 | キャンセル | 취소 |
| `SPEED_TITLE` | 2 倍速 | 2x Speed | 2 倍速 | 2倍速 | 2배속 |
| `UI_SPEED_KEY` | 2x | 2x | 2x | 2x | 2x |
| `SPEED_LINE` | 只有开着的时候才扣时间 | Time only runs while it’s on | 開著的時候才扣時間 | ONのときだけ時間がへるよ | 켜져 있을 때만 시간이 줄어요 |
| `UI_SPEED_OUT` | 2 倍时间用完了 | 2x time is up | 2 倍時間用完了 | 2倍速の時間が終わった | 2배속 시간이 끝났어요 |
| `SKILL_TIP_SLOT` | 多一个枝头 | One more branch | 多一個枝頭 | 枝が1本ふえる | 가지가 하나 늘어요 |
| `SKILL_TIP_GLOVE` | 后排的也能先取 | Grab one from behind | 後排的也能先取 | 後ろの巣箱も取れる | 뒤에 있는 새집도 꺼내요 |
| `SKILL_TIP_CLEAR` | 一口吞掉一种颜色 | Gobbles up a whole color | 一口吞掉一種顏色 | 好きな色をひとのみ | 한 가지 색을 통째로 꿀꺽 |

| 键 | 德 | 法 | 西 | 葡 | 意 | 俄 | 土 |
|---|---|---|---|---|---|---|---|
| `UI_LOSE_SLOTS` | Alles voll! | Plus de place ! | ¡Ramas llenas! | Galhos cheios! | Rami pieni! | Нет места! | Yer kalmadı! |
| `UI_LOSE_STUCK` | Nichts geht! | Bloqué ! | ¡Sin salida! | Travou! | Bloccato! | Тупик! | Tıkandı! |
| `REVIVE_SLOTS` | Bis zu 3 Häuschen ziehen auf den Ersatzast | Jusqu’à 3 nichoirs vont sur la branche de secours | Hasta 3 casitas pasan a la rama extra | Até 3 casinhas vão para o galho extra | Fino a 3 casette vanno sul ramo extra | До 3 домиков переедут на запасную ветку | En fazla 3 kuş evi yedek dala taşınır |
| `REVIVE_STUCK` | Wir machen den Weg frei | On te dégage un passage | Te abrimos camino | Abrimos um caminho | Ti apriamo la strada | Расчистим тебе путь | Sana yol açalım |
| `H_FREE` | Gratis | Gratuit | Gratis | Grátis | Gratis | Даром | Bedava |
| `H_GIVE_UP` | Aufgeben | Abandonner | Rendirse | Desistir | Rinuncia | Сдаться | Vazgeç |
| `UI_REVIVE_HOLD` | Halten zum Ansehen | Maintenir pour voir | Mantén para ver | Segure para ver | Tieni premuto | Зажми и смотри | Basılı tut ve bak |
| `UI_WIN_TITLE` | Geschafft! | Bravo ! | ¡Bien hecho! | Muito bem! | Ben fatto! | Готово! | Aferin! |
| `UI_COMING_SOON` | Neue Level kommen bald | Nouveaux niveaux bientôt | Pronto, más niveles | Novos níveis em breve | Nuovi livelli in arrivo | Скоро новые уровни | Yeni seviyeler yakında |
| `TUT_TAP` | Tippe ein Häuschen an | Touche un nichoir | Toca una casita | Toque numa casinha | Tocca una casetta | Нажми на домик | Bir kuş evine dokun |
| `TIP_ROTATE` | Ziehen zum Drehen | Glisse pour tourner | Arrastra para girar | Arraste para girar | Trascina per girare | Потяни, чтобы повернуть | Sürükle ve çevir |
| `H_AUTO_SPIN` | Autodrehung | Rotation auto | Giro automático | Giro automático | Rotazione auto | Автоповорот | Otomatik dönüş |
| `H_SKILL_SLOT` | +1 Ast | +Branche | +1 rama | +1 galho | +1 ramo | +1 ветка | +1 dal |
| `H_SKILL_GLOVE` | Greifer | Gant | Guante | Luva | Guanto | Захват | Eldiven |
| `H_SKILL_CLEAR` | Haps | Gloup | Tragón | Bocão | Boccone | Ам-ам | Ham! |
| `UI_SLOT_MAX` | Mehr Äste gehen nicht | Plus de place pour une branche | No caben más ramas | Não cabem mais galhos | Non ci stanno altri rami | Больше веток не добавить | Daha fazla dal olmaz |
| `UI_GLOVE_PICK` | Wähle ein Häuschen | Choisis un nichoir | Elige una casita | Escolha uma casinha | Scegli una casetta | Выбери домик | Bir kuş evi seç |
| `UI_GLOVE_NO_SLOT` | Erst einen Ast leeren | Libère d’abord une branche | Primero libera una rama | Libere um galho antes | Prima libera un ramo | Сначала освободи ветку | Önce bir dal boşalt |
| `UI_GLOVE_NONE` | Dahinter ist nichts | Rien à prendre derrière | No hay nada detrás | Não há nada atrás | Niente da prendere | Сзади брать нечего | Arkada ev yok |
| `UI_CLEAR_PICK` | Tippe eine Farbe an | Touche une couleur | Toca un color | Toque numa cor | Tocca un colore | Нажми на цвет | Bir renge dokun |
| `UI_CLEAR_OK` | Haps! | Avaler | Tragar | Engolir | Ingoia | Съесть | Yut |
| `UI_CANCEL` | Abbrechen | Annuler | Cancelar | Cancelar | Annulla | Отмена | İptal |
| `SPEED_TITLE` | 2x Tempo | Vitesse x2 | Velocidad x2 | Velocidade x2 | Velocità x2 | Скорость x2 | 2x Hız |
| `UI_SPEED_KEY` | 2x | x2 | x2 | x2 | x2 | x2 | 2x |
| `SPEED_LINE` | Läuft nur ab, wenn es an ist | Décompté seulement si activé | Solo cuenta cuando está activo | Só conta quando está ligado | Si consuma solo se attivo | Тратится, только когда включено | Süre yalnızca açıkken işler |
| `UI_SPEED_OUT` | 2x-Zeit ist um | Temps x2 écoulé | Se acabó el x2 | O x2 acabou | Tempo x2 finito | Время x2 вышло | 2x süresi bitti |
| `SKILL_TIP_SLOT` | Ein Ast mehr | Une branche de plus | Una rama más | Mais um galho | Un ramo in più | Ещё одна ветка | Bir dal daha |
| `SKILL_TIP_GLOVE` | Holt auch Häuschen von hinten | Prend un nichoir de derrière | Saca una casita de atrás | Pega uma casinha de trás | Prende una casetta da dietro | Достаёт домик сзади | Arkadaki evi bile alır |
| `SKILL_TIP_CLEAR` | Verputzt eine ganze Farbe | Avale toute une couleur | Se traga todo un color | Engole uma cor inteira | Ingoia un colore intero | Съест целый цвет | Bir rengi bir lokmada yutar |
