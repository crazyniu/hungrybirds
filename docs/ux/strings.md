# 局内和主页的新文案

> 落地时进 `i18n/strings.csv`；这里先定字和用在哪。写法照 `docs/10` 第 8 节：按当地休闲游戏的说法，不直译；界面上叫「小鸟、蘑菇屋、方块、格子、备用位、道具」，不写设计用词（小家伙、家、屋、工作位）。蘑菇屋放不下的语言短着叫：英、法、西、葡、意叫「蘑菇」，日语个别地方叫「ハウス」，俄语、西语、葡语的任务名叫「小屋」。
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
| `TUT_TAP` | 第 1 关、第 2 关开头的教学气泡 | 30 |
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

机关的文案（说明 `MECH_HIDE / PAIR / SNOW / DOUBLE / HOLLOW / LOCK / ICE / CAGE`、标题 `MECH_TITLE`，点不了 `TIP_SNOW / LOCK / GROUP / ROOM`，卡关 `UI_LOSE_SNOW / LOCK / GROUP`、`REVIVE_SNOW / LOCK`）12 种语言以 `i18n/strings.csv` 为准，用在哪见 `docs/12` 1.6、1.9。

「+8 分钟」这类用已有的 `UI_MINUTES` 前面加「+」；「还有 N 栋」写成「+N」不翻译；金币键是图标加数字。已有的 `H_REVIVE_AD` 不再用（改成 `H_FREE`）。

| 键 | 简中 | 英 | 繁中 | 日 | 韩 |
|---|---|---|---|---|---|
| `UI_LOSE_SLOTS` | 格子满了！ | No Room! | 格子滿了！ | 枠がいっぱい！ | 칸이 꽉 찼어요! |
| `UI_LOSE_STUCK` | 走不动了！ | Stuck! | 走不動了！ | 手づまり！ | 막혔어요! |
| `REVIVE_SLOTS` | 最多 3 栋蘑菇屋搬到备用位，空出格子 | Up to 3 mushrooms go to spare slots | 最多 3 棟蘑菇屋搬到備用位，空出格子 | ハウスを最大3つ、予備の枠へ移す | 버섯집 최대 3채를 예비 칸으로 옮겨요 |
| `REVIVE_STUCK` | 帮你理出一条路 | We’ll clear a path for you | 幫你理出一條路 | 進める道をつくるよ | 길을 열어 드려요 |
| `H_FREE` | 免费 | Free | 免費 | 無料 | 무료 |
| `H_GIVE_UP` | 放弃 | Give up | 放棄 | あきらめる | 포기 |
| `UI_REVIVE_HOLD` | 按住看场地 | Hold to look | 按住看場地 | 長押しで見る | 눌러서 보기 |
| `UI_WIN_TITLE` | 过关！ | Well Done! | 過關！ | クリア！ | 클리어! |
| `UI_COMING_SOON` | 新关卡马上就来 | New levels soon | 新關卡馬上就來 | 新ステージ近日公開 | 새 레벨이 곧 나와요 |
| `TUT_TAP` | 点一栋蘑菇屋 | Tap a mushroom | 點一棟蘑菇屋 | きのこハウスをタップ | 버섯집을 눌러요 |
| `TIP_ROTATE` | 拖一拖，把背面转过来 | Drag to spin it around | 拖一拖，把背面轉過來 | ドラッグで裏側を見よう | 드래그해서 돌려 봐요 |
| `H_AUTO_SPIN` | 自动转动 | Auto-spin | 自動轉動 | 自動回転 | 자동 회전 |
| `H_SKILL_SLOT` | 加一格 | +1 Slot | 加一格 | 枠+1 | 칸 +1 |
| `H_SKILL_GLOVE` | 手套 | Glove | 手套 | グローブ | 장갑 |
| `H_SKILL_CLEAR` | 大嘴 | Gobble | 大嘴 | まるのみ | 꿀꺽 |
| `UI_SLOT_MAX` | 格子已经最多了 | No more slots to add | 格子已經最多了 | 枠はこれ以上ふやせない | 칸을 더 늘릴 수 없어요 |
| `UI_GLOVE_PICK` | 选一栋蘑菇屋 | Pick a mushroom | 選一棟蘑菇屋 | きのこハウスをえらぼう | 버섯집을 골라요 |
| `UI_GLOVE_NO_SLOT` | 先空出一格 | Free a slot first | 先空出一格 | まず枠をあけよう | 먼저 칸을 비워요 |
| `UI_GLOVE_NONE` | 后面没有能取的 | Nothing to grab behind | 後面沒有能取的 | 取れるきのこハウスがない | 꺼낼 버섯집이 없어요 |
| `UI_CLEAR_PICK` | 点一块有颜色的方块 | Tap a color to gobble | 點一塊有顏色的方塊 | のみこむ色をタップ | 삼킬 색을 눌러요 |
| `UI_CLEAR_OK` | 吞掉 | Gobble | 吞掉 | のみこむ | 삼키기 |
| `UI_CANCEL` | 取消 | Cancel | 取消 | キャンセル | 취소 |
| `SPEED_TITLE` | 2 倍速 | 2x Speed | 2 倍速 | 2倍速 | 2배속 |
| `UI_SPEED_KEY` | 2x | 2x | 2x | 2x | 2x |
| `SPEED_LINE` | 只有开着的时候才扣时间 | Time only runs while it’s on | 開著的時候才扣時間 | ONのときだけ時間がへるよ | 켜져 있을 때만 시간이 줄어요 |
| `UI_SPEED_OUT` | 2 倍时间用完了 | 2x time is up | 2 倍時間用完了 | 2倍速の時間が終わった | 2배속 시간이 끝났어요 |
| `SKILL_TIP_SLOT` | 多一格 | One more slot | 多一格 | 枠が1つふえる | 칸이 하나 늘어요 |
| `SKILL_TIP_GLOVE` | 后排的也能先取 | Grab one from behind | 後排的也能先取 | 後ろのきのこハウスも取れる | 뒤에 있는 버섯집도 꺼내요 |
| `SKILL_TIP_CLEAR` | 一口吞掉一种颜色 | Gobbles up a whole color | 一口吞掉一種顏色 | 好きな色をひとのみ | 한 가지 색을 통째로 꿀꺽 |

| 键 | 德 | 法 | 西 | 葡 | 意 | 俄 | 土 |
|---|---|---|---|---|---|---|---|
| `UI_LOSE_SLOTS` | Alles voll! | Plus de place ! | ¡Todo lleno! | Tudo cheio! | Tutto pieno! | Нет места! | Yer kalmadı! |
| `UI_LOSE_STUCK` | Nichts geht! | Bloqué ! | ¡Sin salida! | Travou! | Bloccato! | Тупик! | Tıkandı! |
| `REVIVE_SLOTS` | Bis zu 3 Pilzhäuser ziehen auf Ersatzplätze | Jusqu’à 3 champignons vont sur les places de secours | Hasta 3 champiñones pasan a los huecos extra | Até 3 cogumelos vão para os espaços extras | Fino a 3 funghi vanno nei posti extra | До 3 домиков переедут на запасные места | En fazla 3 mantar ev yedek yerlere taşınır |
| `REVIVE_STUCK` | Wir machen den Weg frei | On te dégage un passage | Te abrimos camino | Abrimos um caminho | Ti apriamo la strada | Расчистим тебе путь | Sana yol açalım |
| `H_FREE` | Gratis | Gratuit | Gratis | Grátis | Gratis | Даром | Bedava |
| `H_GIVE_UP` | Aufgeben | Abandonner | Rendirse | Desistir | Rinuncia | Сдаться | Vazgeç |
| `UI_REVIVE_HOLD` | Gedrückt halten | Reste appuyé | Mantén para ver | Segure para ver | Tieni premuto | Зажми и смотри | Basılı tut, bak |
| `UI_WIN_TITLE` | Geschafft! | Bravo ! | ¡Bien hecho! | Muito bem! | Ben fatto! | Готово! | Aferin! |
| `UI_COMING_SOON` | Bald neue Level | Bientôt la suite | Pronto, más niveles | Mais fases em breve | Livelli in arrivo | Скоро новые уровни | Devamı yakında |
| `TUT_TAP` | Tippe ein Pilzhaus an | Touche un champignon | Toca un champiñón | Toque num cogumelo | Tocca un fungo | Нажми на грибной домик | Bir mantar eve dokun |
| `TIP_ROTATE` | Ziehen zum Drehen | Glisse pour tourner | Arrastra para girar | Arraste para girar | Trascina per girare | Потяни, чтобы повернуть | Sürükle ve çevir |
| `H_AUTO_SPIN` | Autodrehung | Rotation auto | Giro automático | Giro automático | Rotazione auto | Автоповорот | Otomatik dönüş |
| `H_SKILL_SLOT` | +1 Platz | +1 place | +1 hueco | +1 espaço | +1 posto | +1 место | +1 yer |
| `H_SKILL_GLOVE` | Greifer | Gant | Guante | Luva | Guanto | Захват | Eldiven |
| `H_SKILL_CLEAR` | Haps | Gloup | Tragón | Bocão | Boccone | Ам-ам | Ham! |
| `UI_SLOT_MAX` | Mehr Plätze gehen nicht | Impossible d’ajouter une place | Ya no caben más huecos | Não dá para ter mais espaços | Non ci stanno altri posti | Больше мест не добавить | Daha fazla yer eklenemez |
| `UI_GLOVE_PICK` | Wähle ein Pilzhaus | Choisis un champignon | Elige un champiñón | Escolha um cogumelo | Scegli un fungo | Выбери грибной домик | Bir mantar ev seç |
| `UI_GLOVE_NO_SLOT` | Mach erst einen Platz frei | Libère d’abord une place | Primero libera un hueco | Libere um espaço antes | Prima libera un posto | Сначала освободи место | Önce bir yer boşalt |
| `UI_GLOVE_NONE` | Dahinter ist nichts | Rien à prendre derrière | No hay nada detrás | Não há nada atrás | Niente da prendere | Сзади брать нечего | Arkada alınacak ev yok |
| `UI_CLEAR_PICK` | Tippe eine Farbe an | Touche une couleur | Toca un color | Toque numa cor | Tocca un colore | Нажми на цвет | Bir renge dokun |
| `UI_CLEAR_OK` | Haps! | Avaler | Tragar | Engolir | Ingoia | Съесть | Yut |
| `UI_CANCEL` | Abbrechen | Annuler | Cancelar | Cancelar | Annulla | Отмена | İptal |
| `SPEED_TITLE` | 2x Tempo | Vitesse x2 | Velocidad x2 | Velocidade x2 | Velocità x2 | Скорость x2 | 2x Hız |
| `UI_SPEED_KEY` | 2x | x2 | x2 | x2 | x2 | x2 | 2x |
| `SPEED_LINE` | Läuft nur ab, wenn es an ist | Décompté seulement si activé | Solo cuenta cuando está activo | Só conta quando está ligado | Si consuma solo se attivo | Тратится, только когда включено | Süre yalnızca açıkken işler |
| `UI_SPEED_OUT` | 2x-Zeit ist um | Temps x2 écoulé | Se acabó el x2 | O x2 acabou | Tempo x2 finito | Время x2 вышло | 2x süresi bitti |
| `SKILL_TIP_SLOT` | Ein Platz mehr | Une place de plus | Un hueco más | Mais um espaço | Un posto in più | Ещё одно место | Bir yer daha |
| `SKILL_TIP_GLOVE` | Holt auch Pilzhäuser von hinten | Prend un champignon de derrière | Saca un champiñón de atrás | Pega um cogumelo de trás | Prende un fungo da dietro | Достаёт домик сзади | Arkadaki evi bile alır |
| `SKILL_TIP_CLEAR` | Verputzt eine ganze Farbe | Avale toute une couleur | Se traga todo un color | Engole uma cor inteira | Ingoia un colore intero | Съест целый цвет | Bir rengi bir lokmada yutar |
