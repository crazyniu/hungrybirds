# Hungry Birds 插画的出图需求

流程见 `docs/03` 第 5 节；切图、缩放、拆染色层由 `tools/art/play_art.py` 做，每个成品的尺寸和用法见 `docs/13`。
每张图由 Codex 整张画（不拼贴），附我们自己的图当参考（三张概念图的缩小版在 `docs/ux/ref/`）。原图存 `art/raw/hungrybirds/<名字>.png`，不进仓库；名字带 `v1/` 的是第一批就合格、直接沿用的原图。

每条需求后面都接「风格」和「出图」两段，要抠图的中间再接「底色」一段：

> **风格**：Style: cute casual mobile game illustration, vector-like, soft flat shading in two or three tones, plump rounded shapes, no outlines, clean crisp edges, bright and cheerful, light colors, exactly the same look as the attached concept images (they are our own art, use them as the style reference). Original design, do not reference any existing game, brand or character. No text, no letters, no numbers, no watermark, no logo.
>
> **底色**：Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out), no gradient, no floor, no cast shadow on the background, no glow around objects, no magenta or pink inside the objects.
>
> **出图**：Use your image generation tool to draw ONE image. Do not composite from parts, draw the whole picture in one go. Save it as a PNG. Reply with only the saved file path.

标题后面写「玩具质感」的（瓢虫、青蛙、道具、加载页这一批，主人 2026-11-30 选定的画风），接的是「局内造型」那一节的**玩具质感**、**玩具的底色**，不接上面的「风格」「底色」；不抠底的不接底色；「出图」照旧。参考图里 `r_` 开头的是从主人选的那张设计图（「选中图」）上裁的，`theme/…` 是局内造型的原图。

**不要**：任何现有游戏的画面、角色、图标，任何现成品牌；文字、水印；暗色调。

要染色的部分画成不带颜色的浅灰（底 `#E6E6E6`、暗 `#C4C4C4`、高光白），游戏里乘颜色。

## 一、局内

### 局内造型（小家伙、下面的家、上面的家、工作位、背景）

这一套整体可换，张数、尺寸、坐标、染色规格在 `docs/13` 3.1（造型清单），成品在 `ui/play/theme/`。现在是**七星瓢虫和蘑菇屋、玩具质感**，以主人选的那张设计图为准（背上七个点是选完以后主人定的，所以三组帧图都有「改成七星」这几步）（我们自己的图，下面叫「选中图」；`r_` 开头的参考图是从它裁的：`r_fly`、`r_fly3` 飞着的瓢虫，`r_crawl`、`r_crawl2` 爬着的，`r_home`、`r_home2` 下面的蘑菇屋，`r_top` 上面的蘑菇屋，`r_slot` 木盘）。原图放 `art/raw/hungrybirds/theme/<名字>.png`，抠图、切开、缩放、染色层的处理由 `tools/art/theme_art.py` 做。

这一套不接开头的「风格」「底色」，接下面这两段（背景不接底色）；「出图」照旧：

> **玩具质感**：Style: exactly the look of the attached images (they are our own concept art, use them as the style reference): cute glossy 3D toy render, smooth plastic and clay toy material, plump rounded shapes, soft even light, small soft highlights, bright and cheerful, clean crisp edges, no painted outlines. Original design, do not reference any existing game, brand or character. No text, no letters, no numbers, no watermark, no logo, no border.
>
> **玩具的底色**：Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out): no gradient, no floor, no cast shadow on the background, no glow around the objects, no magenta light or magenta reflection on the objects, no magenta and no pink inside the objects.

#### theme/fly · 飞的瓢虫四帧

参考图：r_fly、r_fly3、r_crawl

> A game SPRITE SHEET of ONE character drawn four times: a chubby cute toy LADYBUG that is flying to the RIGHT, seen from the side and turned a little towards the viewer, like the flying ladybugs in the attached images but chubbier, with a much bigger shell. The ladybug must still be recognisable when it is shown only 36 pixels big, so it is built from very few, very big, simple shapes: (a) the SHELL, the largest part by far: one big smooth round dome, glossy plastic, completely COLORLESS: white and light neutral grey only (base #E6E6E6, soft shade #C4C4C4, highlight #FFFFFF, red = green = blue everywhere, no tint at all) because the game multiplies it with a color; (b) the HEAD: one round ball in very dark chocolate brown (#3F2522) with a soft lighter highlight, clearly separated from the shell; two very big round eyes in warm cream (#FFF1C2, never white) with big black pupils; (c) the spots on the shell are very big, round, solid black, few and far apart; (d) thick short dark legs and two short thick antennae with ball tips, all very dark chocolate brown. In this view the shell is a big high dome that covers the back and the whole left two thirds of the body, with exactly THREE very big black spots (one in the middle of the dome, one near its left end, one lower right), and the dark belly shows as a thick dark band under the shell; the head is at the right end, about two fifths as wide as the whole body, with a happy open smile (coral-red mouth) and one soft peach cheek; six short stubby legs are tucked up under the belly. The WINGS: two long rounded petal wings in opaque pale sky blue (#C4ECFF with a slightly darker blue #8CCBF2 edge and one or two soft veins), both start at the same point at the top of the back and lie BEHIND the shell: the shell always covers their roots, the wings never cover the shell or the head.
>
> Square image 1254x1254, a grid of 2 columns and 2 rows, four equal cells of 627x627, no lines between the cells. The four cells differ ONLY in the wings: cell 1 (top left): both wings raised high, pointing up and to the left; cell 2 (top right): both wings level, pointing straight to the left behind the body; cell 3 (bottom left): both wings swung down, pointing down and to the left; cell 4 (bottom right): both wings half way, pointing left and slightly down. The shell, the spots, the head, the face and the legs are EXACTLY the same drawing in all four cells: same size, same angle, same position inside the cell. The body (without wings) is about 430 px wide and 340 px high and sits in the middle of its cell, a little to the right; wings included, nothing touches the cell borders.

产出 `critter_fly_0..3`。四格只有翅膀不同；切图时四格身体取平均、翅膀垫在后面，保证四帧身体一样。

#### theme/fly · 第二步：改成七星

参考图：theme/fly（第一步）

> Redraw the attached sprite sheet (image 1, our own art) exactly as it is: the same toy ladybug flying to the right, drawn four times, the same square 1254x1254 image with the same 2x2 cells, the same size, the same positions, the same colorless shell, the same head and face, the same legs, the same wings in every cell. Change ONLY the black spots on the shell, in the same way in all four cells: it is a SEVEN-SPOT LADYBUG now, seen from the side. The middle line of its back runs along the upper edge of the dome from the neck to the tail, as a thin dark line that is just visible. On the near half of the shell, which faces the viewer, there are exactly THREE big round solid black spots in a zigzag: one in the front upper part, one in the middle lower part, one in the rear upper part, all of the same size (each about a quarter of the height of the dome), clearly separated from each other and from the dark belly band by plain shell. ONE more spot sits on the middle line at the very front of the back, right behind the head; because it is seen from the side it shows as a flat half oval on the upper front edge of the dome. No other spots. All spots are solid black, clean and sharp, so that they stay clear when the ladybug is only 36 pixels big. Nothing else changes.

#### theme/fly · 第三步：近侧三个点改成前低、中高、后低（和俯视的一致）

参考图：theme/fly（第二步）

> Redraw the attached sprite sheet (image 1, our own art: a seven-spot toy ladybug flying to the right, drawn four times) exactly as it is: the same square 1254x1254 image with the same 2x2 cells, the same size, the same positions, the same colorless shell, the same head and face, the same legs, the same wings in every cell. Change ONLY the place of the three round black spots on the near half of the shell, in the same way in all four cells: they now form a triangle with its tip up: (1) the FRONT spot sits LOW, in the lower front part of the shell, just left of the head; (2) the MIDDLE spot sits HIGH, in the upper middle of the dome; (3) the REAR spot sits LOW again, in the lower rear part of the shell. All three have the same size as in image 1 and are clearly separated from each other, from the head and from the dark belly band by plain shell. The flat half oval spot on the upper front edge of the dome, right behind the head, stays exactly where it is. No other spots. Nothing else changes.

#### theme/carry · 带着方块飞的四帧

参考图：theme/fly、r_fly

> Redraw the attached sprite sheet (image 1, our own art) exactly as it is: the same toy ladybug drawn four times, the same square 1254x1254 image with the same 2x2 cells, the same size, the same positions, the same shell, the same three spots, the same head and face, the same wings in every cell. Change ONLY the legs, in the same way in all four cells: the six short thick dark-chocolate legs now reach straight DOWN from the belly, they are a little longer (about 80 px), they stand close together in two rows under the middle of the belly, and all feet end on one horizontal line, like a claw that holds the top of a box (as the ladybugs in image 2 hold their box). The box itself is NOT drawn: below the feet there is only the flat magenta background. Nothing else changes.

产出 `critter_carry_0..3`。和飞的用同一个框切，身体位置、大小一样；脚尖那条线就是 `carry.hook`。

#### theme/carry · 第二步：改成七星

参考图：theme/carry（第一步）、theme/fly（第三步）

> Redraw the attached sprite sheet (image 1, our own art: a toy ladybug drawn four times) exactly as it is: the same square 1254x1254 image with the same 2x2 cells, the same size, the same positions, the same colorless shell, the same head and face, the same six legs that reach straight down, the same wings in every cell. Change ONLY the black spots on the shell, in the same way in all four cells: it becomes the seven-spot ladybug of image 2 (our own art), with exactly the same four visible spots in exactly the same places and sizes as in image 2: three round black spots on the near half of the shell and the flat half oval spot on the upper front edge of the dome, right behind the head. No other spots. The thin dark middle line along the upper edge of the dome is the same as in image 2. Nothing else changes.

#### theme/crawl · 爬的四帧

参考图：r_crawl、r_crawl2、r_fly

> A game SPRITE SHEET of ONE character drawn four times: a chubby cute toy LADYBUG seen EXACTLY FROM ABOVE (strict top view), its head pointing UP to the top of the image, perfectly left-right symmetrical, like the crawling ladybugs in the attached images but with a bigger head and bigger eyes. The ladybug must still be recognisable when it is shown only 36 pixels big, so it is built from very few, very big, simple shapes: (a) the SHELL, the largest part by far: one big smooth round dome, glossy plastic, completely COLORLESS: white and light neutral grey only (base #E6E6E6, soft shade #C4C4C4, highlight #FFFFFF, red = green = blue everywhere, no tint at all) because the game multiplies it with a color; (b) the HEAD: one round ball in very dark chocolate brown (#3F2522) with a soft lighter highlight, clearly separated from the shell; two very big round eyes in warm cream (#FFF1C2, never white) with big black pupils; (c) the spots on the shell are very big, round, solid black, few and far apart; (d) thick short dark legs and two short thick antennae with ball tips, all very dark chocolate brown. In this view: the closed shell is a round dome, as wide as high, with a thick black line down the middle and exactly TWO very big round black spots on each half (four in total, every spot almost a third as wide as a shell half is high); the shell has a thick even dark chocolate rim all around; the dark head is a big rounded cap at the top, three quarters as wide as the shell, and carries two huge round cream eyes side by side, with big black pupils, looking up and forward. EXACTLY SIX short thick stubby legs: three on the left side, three on the right side. No antennae. The light comes straight from above: the highlights are symmetrical, no side light, no cast shadow.
>
> Square image 1254x1254, a grid of 2 columns and 2 rows, four equal cells of 627x627, no lines between the cells. The four cells differ ONLY in the legs: cell 1 (top left): all six legs stick straight out to the sides; cell 2 (top right): the left front leg, the right middle leg and the left rear leg are swung forward (up), the other three are swung backward (down); cell 3 (bottom left): the same as cell 1; cell 4 (bottom right): the mirror image of cell 2. The shell, the spots, the head and the eyes are EXACTLY the same drawing in all four cells: same size, same position in the middle of the cell. The whole ladybug is about 480 px high in its cell; nothing touches the cell borders.

产出 `critter_crawl_0..3`。切图时左右对称；第 2、4 帧是同一张腿的镜像。

#### theme/crawl · 第二步：改成七星

参考图：theme/crawl（第一步）

> Redraw the attached sprite sheet (image 1, our own art) exactly as it is: the same toy ladybug seen strictly from above, drawn four times, the same square 1254x1254 image with the same 2x2 cells, the same size and the same positions, the same round colorless shell with its thick dark rim, the same dark head with two huge cream eyes, the same six legs in every cell. Change ONLY the black spots on the shell, in the same way in all four cells: it is a SEVEN-SPOT LADYBUG now. The shell carries EXACTLY SEVEN round solid black spots, all of the same size, perfectly left-right symmetrical: (1) ONE spot in the middle of the front edge of the shell, directly behind the head, centered on the black middle line (the middle line starts below it); (2) exactly THREE spots on the left half and (3) exactly THREE spots on the right half, as a mirror image. The three spots of a half form a zigzag from front to back: the first spot in the front third, close to the outer rim; the second spot half way down, close to the middle line; the third spot in the rear third, close to the outer rim again. Every spot is about 66 px wide (one sixth of the width of the shell), a perfect clean circle; between any two spots, and between a spot and the middle line or the rim, there is a clear gap of plain shell of at least 22 px, so that all seven spots can be counted when the ladybug is only 36 pixels big. The middle line is thin (about 12 px). Nothing else changes.

#### theme/crawl · 第三步：六个点拉开一点

参考图：theme/crawl（第二步）

> Redraw the attached sprite sheet (image 1, our own art: a seven-spot toy ladybug seen strictly from above, drawn four times) exactly as it is: the same square 1254x1254 image with the same 2x2 cells, the same size, the same positions, the same colorless shell, rim, head, eyes and legs in every cell, the same seven round solid black spots of the same size. Change ONLY the place of the six side spots, in the same way in all four cells and perfectly left-right symmetrical, so that they stand further apart and fill the whole shell evenly. Measured from the center of the shell (whose radius is about 206 px): first pair 116 px to the left and right, 76 px above the center; second pair 68 px to the left and right, 16 px below the center; third pair 104 px to the left and right, 108 px below the center. The single spot on the middle line behind the head stays where it is (148 px above the center). Every spot stays about 72 px wide. Nothing else changes.

#### theme/home_queue · 下面的家

参考图：r_home、r_home2

> ONE single small toy MUSHROOM HOUSE, straight front view, perfectly left-right symmetrical, exactly the small house of the attached images (same proportions, same soft lower lip of the cap), but the cap and the door have NO COLOR: they are pure neutral white-grey plastic (red = green = blue everywhere: base #E6E6E6, shade #C4C4C4, highlight #FFFFFF) because the game multiplies them with a color. CAP: a very plump, high and wide dome with a soft rounded rim, it covers the upper 62 percent of the height; one round cream spot (#FFEFC2) at the far left and one at the far right, cut by the outline of the cap; everything between them is one plain empty smooth surface (a big number goes there). STEM: short and plump, 70 percent as wide as the cap, warm cream (#FFE9B4, shade #E8C787); DOOR: in the middle of the stem, arched, one third as wide as the stem and as high as the stem, neutral grey #CFCFCF with a soft darker grey rim and a golden knob (#FFC02E). No windows, no grass, no ground, no shadow on the ground. The whole house is 1.1 times as wide as high and fills about 80 percent of the image. Square image 1254x1254.

产出 `home_queue`。

#### theme/home_top · 上面的家

参考图：r_top、选中图

> ONE single big toy MUSHROOM HOUSE, straight front view, perfectly centered, exactly the big mushroom house of the attached images (our own concept art): a glossy raspberry-red cap (#F2304F) with five big cream spots (#FFF0CF), cream plump walls (#FFEBC4), one small round window with a golden frame on each side, and in the middle one big OPEN arched doorway with a thick golden frame; inside it only a warm bright honey-yellow light glow (#FFD76A to #FFB52E), nothing else: no furniture, no lamp, no door leaf; in front of it two flat round cream stone steps. At the foot of the house on both sides a low soft bank of fresh green grass tufts with two tiny white daisies and two tiny red mushrooms; the grass bank is as wide as the cap and its bottom edge is one soft, almost straight line. The doorway is a quarter of the house width wide and a third of the house height high. The whole object is 1.2 times as wide as high. Bright and cheerful, no dark tones. It fills about 88 percent of the image width. Landscape image 1536x1280.

产出 `home_top`。

#### theme/slot · 工作位的木盘

参考图：r_slot、选中图

> ONE single flat round wooden serving tray, empty, like the round wooden plates in the attached images (our own concept art), seen from the front and only slightly from above, so it looks like a very flat wide ellipse: the whole object is exactly twice as wide as high. Light warm honey wood (#F0AE5E, rim #FFC67E, side #C97F35) with two or three faint grain lines, a plump raised rounded rim, a thin visible side under the rim, a soft highlight on the rim, perfectly left-right symmetrical. No shadow on the ground, nothing on it. It fills about 85 percent of the image width. Landscape image 1536x1024.

产出 `slot`。

#### theme/bg_tall · 竖屏背景（不抠底）第一步：构图

参考图：线框（草坡、灌木、花丛的位置）、同一需求的上一版、选中图

> Very tall phone background. Redraw the finished landscape of image 2 (our own art) on the canvas of image 1: exactly the same canvas proportions as image 1: 864 wide by 1872 high, 6:13, much taller than 9:16. Image 1 is only a flat layout sketch that shows where things go: the sky, the rows of round bushes, the hill with its level crest in the middle (at 19 percent of the height), the white clouds, the flowers in the two bottom corners. The look, the colors, the bushes, the clouds, the daisies and the tulips are those of image 2 and image 3 (our own concept art): bright sunny glossy 3D toy world. The meadow below the hill is one huge calm smooth very light fresh green surface (#E2F7C8 near the hill, #CFF0B4 in the middle, #C4ECA6 lower) with extremely low contrast, empty from edge to edge, with only three tiny pale daisies close to the left edge and three close to the right edge, not symmetrical. The crest of the hill is one clean level line in the middle 40 percent of the width, with a soft lighter rim, and nothing stands on it. The sky in the middle is empty. In the two bottom corners, each at most 16 percent of the width and 10 percent of the height: pink tulips, white daisies, round green leaves; left and right are similar but not mirrored. No house, no ladybugs, no cubes, no plates, no panel, no buttons, no numbers, no icons. Very bright, high-key, sunny, no dark tone, no grey, no vignette, no border.

#### theme/bg_tall · 竖屏背景（不抠底）第二步：草地改成几乎白的

参考图：第一步那张、选中图

> Redraw image 1 (our own art, a tall phone background) as a whole, on exactly the same canvas proportions as image 1: 928 wide by 1695 high. Keep the same sky with its white clouds, the same rows of round green bushes left and right, the same hill with its level crest in the middle, the same pink tulips, white daisies and round leaves in the two bottom corners, the same bright glossy 3D toy look. Two things change. (1) The big meadow is now MUCH paler and completely empty: the fresh green of the hill is only a soft band along its crest and fades within a short distance into an almost white, very pale mint-cream (#F4FBEC); this almost white surface fills everything from just below the crest down to 62 percent of the height, from edge to edge, perfectly smooth, no flowers, no texture, no spots, no shade, like a softly lit white studio backdrop with only a hint of green; from 62 percent down to 88 percent it becomes a very light fresh green (#E2F6CF), still perfectly smooth and empty; only the lowest 12 percent have a richer light green (#C9EDA9) between the two flower corners. (2) The small daisies on the meadow are gone. Nothing else: no house, no ladybugs, no cubes, no plates, no panel, no buttons, no numbers, no icons. Very bright, high-key, sunny, no dark tone, no grey, no vignette, no border.

产出 `play_bg.jpg`。模型给的图没有 6:13 的，`theme_art.py` 只把没有细节的天空顶和草地渐变行拉长到 1440×3120。

#### theme/bg_wide · 横宽屏背景（不抠底）第一步：构图

参考图：选中图

> Background illustration for a tablet game, portrait 3:4 (1152 wide by 1536 high): the empty landscape of the attached image 1 (our own concept art), the same bright sunny toy world: blue sky, round plump 3D clouds, a soft green hill, round 3D bushes, little white daisies, pink tulips. Everything else of image 1 is GONE: no mushroom house, no ladybugs, no cube model, no wooden plates, no panel, no buttons, no numbers, no icons. Nothing but the landscape. Layout from top to bottom (in percent of the image height): 0 to 17: clear sky blue (#4FB4FF at the top to #BFE8FF at the hill), four small plump white clouds, nothing in the middle third; the CREST of one big smooth green hill is at 17 percent: in the middle third of the width it is one perfectly level horizontal line with nothing on it (a house will stand there later), from there it sinks very gently to 22 percent at the left and right edges; behind the hill at the left and right third, rows of round bushes rise to at most 11 percent; a few small daisies on the hill near the edges. 21 to 90 percent: one huge calm smooth meadow in very light fresh green (#E2F7C8 near the hill, #CFF0B4 in the middle, #C4ECA6 lower), extremely low contrast, like a soft studio backdrop, only a few tiny pale daisies close to the left and right edges, nothing in the middle. 90 to 100 percent: in the two bottom corners only, each at most 15 percent of the width: pink tulips, white daisies and round green leaves, the middle stays plain meadow. Very bright, high-key, sunny, no dark tone, no grey, no vignette.

#### theme/bg_wide · 横宽屏背景（不抠底）第二步：草地改成几乎白的

参考图：第一步那张、竖屏第一步的另一张

> Redraw image 1 (our own art, a tablet background) as a whole, on exactly the same canvas proportions as image 1: 1086 wide by 1448 high, 3:4. Keep the same sky with its white clouds, the same rows of round green bushes left and right, the same hill with its level crest in the middle, the same pink tulips, white daisies and round leaves in the two bottom corners, the same bright glossy 3D toy look. Two things change. (1) The big meadow is now MUCH paler and completely empty: the fresh green of the hill is only a soft band along its crest and fades within a short distance into an almost white, very pale mint-cream (#F4FBEC); this almost white surface fills everything from just below the crest down to 62 percent of the height, from edge to edge, perfectly smooth, no flowers, no texture, no spots, no shade, like a softly lit white studio backdrop with only a hint of green; from 62 percent down to 88 percent it becomes a very light fresh green (#E2F6CF), still perfectly smooth and empty; only the lowest 12 percent have a richer light green (#C9EDA9) between the two flower corners. (2) The small daisies on the meadow are gone. Nothing else: no house, no ladybugs, no cubes, no plates, no panel, no buttons, no numbers, no icons. Very bright, high-key, sunny, no dark tone, no grey, no vignette, no border.

产出 `play_bg_wide.jpg`。

### plates · 家落到底盘上的灰尘（这张里的牌子、细枝没用）

产出：`play/puff`；参考图：概念图（局内）、概念图（主页）

> THREE separate small game elements, far apart, none touching, front view: (1) top left: an empty rounded dark-brown wooden name plate, landscape format 7:4, about 620 px wide, slightly lighter upper edge, a darker lip along the bottom, one tiny golden round nail on the left and one on the right, the whole middle is one plain even brown area; (2) bottom: ONE long thin perfectly straight horizontal wooden twig, about 1300 px long, constant thickness of about 60 px along its whole length, straight parallel top and bottom edges, smooth warm-brown bark with a lighter upper edge and a darker lower edge and no knots in the middle; at the left end a cluster of two big fresh-green leaves and at the right end a mirrored cluster of two leaves, the leaves stay within the outer 220 px of each end; (3) top right: a round small white puff of dust made of four or five soft plump blobs, about 360 px wide, plain white with very light neutral grey shade. Landscape image 1536x1024.

### icons_skill · 三个道具图标（玩具质感）

产出：`icon/skill_slot、skill_glove、skill_clear`；参考图：r_icons（选中图底部的道具栏）、theme/slot

> A set of three game ICONS in one consistent style (same light, same plumpness), in one row, far apart, none touching, the same visual size (each about 400 px), in the look of the three toy icons of the attached image 1 (our own concept art, a toolbar), but WITHOUT the white tiles behind them and WITHOUT the red number badges: only the three objects. They will be shown only about 92 pixels big on a WHITE tile, so every icon is built from few, big, simple shapes with clear mid-tone colors and a soft darker edge; nothing may fade into white. (1) left: the round honey-wood tray of image 2 (our own art) lying at the bottom of the icon, seen from slightly above as a wide flat ellipse (#F0AE5E, rim #FFC67E, side #C97F35), and standing upright on it a very big bold plus sign of glossy leaf-green plastic (#3CC62B, darker lip #268F1B) with thick arms and rounded corners; the plus is as high as the tray is wide and is the main thing of the icon; (2) middle: a friendly plump toy glove, an open right hand with four thick rounded fingers and a thumb, slightly tilted, in sunny warm yellow (#FFC93C, shade #E59A14), soft matte plastic, with a thick rolled cuff in turquoise (#1FB6C9); (3) right: the head of a cute toy frog, straight front view, like in image 1: bright leaf green (#62C92F, shade #3C9A1C), two big round eyes that stand up on top of the head (warm cream white with very big black pupils and a small highlight), two tiny nostrils, two round coral cheeks (#FF8A6B), and a HUGE wide open happy mouth that fills the whole lower half of the face (inside dark red #8E1F2B, soft coral tongue #F2706B). Landscape image 1536x1024.

### beak · 「大嘴」道具的演出，第一步（玩具质感）

产出：`(中间稿)`；参考图：r_frog（选中图里的青蛙头）、theme/fly（第一步）

> A game SPRITE SHEET of ONE character: the cute toy frog of the attached image 1 (our own concept art: bright leaf green #62C92F, shade #3C9A1C, big round eyes standing up on top of the head, warm cream white with very big black pupils, coral cheeks #FF8A6B), now as a chubby full figure that LEAPS through the air to the RIGHT, seen from the side and turned a little towards the viewer, with a pale lime belly, plump short legs and big round toe tips, drawn three times. Landscape image 1536x1024, a grid of 2 columns and 2 rows, four equal cells of 768x512, no lines between the cells. Cell 1 (top left): the HUGE mouth is opened extremely wide to the right like a big round scoop (inside dark red #8E1F2B with a soft coral tongue #F2706B), both arms stretched forward and up, both long hind legs stretched far out behind it; cell 2 (top right): the same frog, the mouth equally wide open, the arms swung down and the hind legs pulled in under the body; cell 3 (bottom left): the mouth is closed in a big satisfied smile, the cheeks and the throat are puffed out very round because it has swallowed something big, the eyes are happily closed, arms and hind legs as in cell 2; cell 4 (bottom right) stays completely empty background. In all three drawings the body and the head have the same size and the same place inside the cell; only the legs, the mouth, the cheeks and the eyelids change. The mouth is at the right end of the figure, a little above its middle. The frog is about 640 px wide and at most 450 px high inside its cell, centered; nothing touches the cell borders. Friendly and funny, never scary.

### beak · 第二步：两格张嘴的身子和头一样、只动四肢（玩具质感）

产出：`play/beak`；参考图：beak（第一步）

> Redraw the attached sprite sheet (image 1, our own art: a cute toy frog, drawn three times on a 2x2 grid, the fourth cell is empty) as a whole: the same frog, the same colors, the same chubby shapes, the same landscape image 1536x1024 with four cells of 768x512. But now its BODY AND HEAD are exactly the same drawing in the first two cells: in both, the frog leaps horizontally to the RIGHT like in cell 1 of image 1 (body stretched out from lower left to upper right, belly down), with the same huge mouth opened extremely wide to the right, as wide as its whole head, deep dark red inside (#8E1F2B) with a soft coral tongue. Only the legs differ: cell 1 (top left): both arms stretched forward, both hind legs stretched far out behind; cell 2 (top right): both arms swung down and back along the belly, both hind legs pulled in with the knees up beside the belly. Cell 3 (bottom left): the same horizontal body, size and place, but the mouth is closed in a big satisfied smile, the cheeks and the throat are puffed out very round because it has swallowed something big, the eyes are happily closed (two curved lines), arms and hind legs as in cell 2. Cell 4 (bottom right) stays completely empty background. The frog is about 620 px wide in cell 1; nothing touches the cell borders.

### glove · 「手套」道具的演出，第一步（玩具质感）

产出：`(中间稿)`；参考图：上一版 glove、r_glove（选中图里的手套）

> Redraw the attached sprite sheet (image 1, our own art: a yellow glove hanging from above with the fingers pointing straight down, seen from the back of the hand, drawn two times: left cell open, right cell closed) as a whole in the look of image 2 (our own concept art, the toy glove): the same landscape image 1536x1024 with the same two cells of 768x1024, the same two poses, the same size and the same place of every part, but as a plump toy glove of soft matte plastic in sunny warm yellow (#FFC93C, shade #E59A14) with thick rounded fingers and a thick rolled cuff in the same yellow. In both drawings the cuff and the back of the hand have the same size and the same place inside the cell; only the fingers change: in the left cell the four plump fingers and the thumb are spread and slightly curved like a friendly grabber, ready to grab something below; in the right cell the fingers and the thumb are bent together at the bottom as if they hold the top of a small box (the box itself is not drawn), the closed finger tips meet in the horizontal middle of the cell. Nothing touches the cell borders.

### glove · 第二步：袖口改成绿松石，和图标一样（玩具质感）

产出：`play/glove`；参考图：glove（第一步）、icons_skill 里的手套

> Redraw the attached sprite sheet (image 1, our own art: a yellow toy glove hanging from above, drawn two times) exactly as it is: the same landscape image 1536x1024, the same two cells, the same size, the same positions, the same poses, the same yellow hand. Change ONLY the thick rolled cuff at the top: in both drawings it is glossy turquoise plastic (#1FB6C9, shade #12869A), exactly like the cuff of the glove in image 2 (our own art). Nothing else changes.

### bg_game3 · 局内背景（不抠底）

产出：`bg/chapter_1.jpg`；参考图：概念图（主页）、概念图（局内）

> Portrait background illustration, 2:3 ratio (1024x1536), for the IN-GAME screen of a casual puzzle game: a sunlit early-morning forest seen from a clearing, very bright and airy. Large soft shapes only. Top: light sky blue (#9BE2FF) with pale golden-white morning light entering from the upper left as a broad soft glow and four wide very soft sunbeams; far in the background, between 40 and 62 percent of the height, a hazy forest line of round tree crowns in pale aqua (#BDEBE6) that is taller at the left and right edges and sinks to almost nothing in the middle; below it an empty, smooth, pale aqua-mint glade (#CBF3E9 to #BFEFD6). At the left and right edge (each side at most 11 percent of the width) a few soft light-green leaves and tree trunks in pale tones; at the very bottom (lowest 10 percent) fresh light-green rounded bushes with a taller bush in each corner. The whole central area (74 percent of the width, from top to bottom) is smooth, calm, empty and low contrast because a colorful 3D model, colorful birdhouses and buttons are placed on top of it. High-key and cheerful: no dark tone anywhere, no grey. No characters, no birds, no sun disc, no path, no flowers, no UI.

### v1/bits · 手指、转动箭头（细枝、羽毛没用）

产出：`play/finger、arrow`；参考图：概念图（局内）、概念图（主页）

> A set of FOUR separate small game elements in one row, far apart, none touching: (1) a thin horizontal wooden twig, long and slim, straight, with one small green leaf at each end; (2) a pointing cartoon hand glove in white with a turquoise cuff, index finger pointing up-left, for tutorials; (3) a curved arrow in white with a soft turquoise edge, an arc of about 120 degrees bending to the right with a clear arrow head; (4) a small fluffy white feather. Landscape image 1536x1024.

### petal · 主页飘的花瓣（玩具质感）

产出：`play/petal`；参考图：theme/fly

> A single small game asset: ONE falling FLOWER PETAL, seen big: one plump thick glossy petal of a toy flower, shaped like a drop with a soft notch at its wide end, a little curved like a small bowl, lying diagonally: the narrow end points to the lower left, the wide end to the upper right. Color: warm peach coral (#FF9A76) that becomes pale cream (#FFE6C8) at the narrow end; one soft highlight. No purple, no pink. It fills about 70 percent of the picture. Nothing else in the picture. Square image 1254x1254.

## 二、主页和弹窗

### mascot_sheet · 吉祥物七星瓢虫：分层的四格（玩具质感）

产出：`mascot/body、head、lid_a、lid_b`、`icon/avatar`；参考图：theme/fly、r_fly3

> A puppet SHEET of ONE character drawn four times: the mascot of our game, a chubby cute toy SEVEN-SPOT LADYBUG, the same toy ladybug as in the attached images (our own art), now as a big friendly hero figure with a glossy bright red shell. Square image 1254x1254, a grid of 2 columns and 2 rows, four equal cells of 627x627, no lines between the cells.
>
> THE CHARACTER: it sits up like a proud little pet and faces RIGHT in a three-quarter view: its rear end is low at the left, its head is high at the right. A big round head ball in very dark chocolate brown (#4A2C27, one soft highlight) with two huge round warm cream eyes (#FFF1C2) with very big black pupils and a small white sparkle, one soft peach cheek, a big happy open smile (coral-red mouth) and two short thick antennae with ball tips. A big round domed shell in glossy bright red (#F0262E, softly darker toward its lower edge, one soft highlight) covers its back and fills the left half of the figure; the thin black middle line runs along the upper edge of the back from the neck to the tail; the spots are those of a seven-spot ladybug as in image 1: one flat half oval black spot on the middle line right behind the head, and three big round black spots on the near half of the shell (the front one low, the middle one high, the rear one low). A plump warm cream belly (#FFE3B0) with two soft bands shows at the lower right under the head. Short thick dark chocolate legs: two feet with round toes stand on the ground, two short arms with round hands rest in front of the belly. No wings.
>
> THE FOUR CELLS: cell 1 (top left): the complete character, eyes wide open, looking to the upper right. Cell 2 (top right): exactly the same complete character, only its eyes are closed: both eyes are covered by smooth lids in a lighter chocolate brown (#7A4A3C), each with one thick dark happy curve. Cell 3 (bottom left): only the BODY of the same character: shell, spots, belly, arms and legs, without the head and without the antennae; where the head was, one sees the smooth rounded dark chocolate front end of the body, like a short round neck. Cell 4 (bottom right): only the HEAD of the same character, with its antennae and the face of cell 1, floating alone. Every part that is drawn has exactly the same size, the same angle and the same position inside its cell as in cell 1. The complete character is about 540 px wide and 560 px high in its cell; nothing touches the cell borders.

### mascot_wing · 吉祥物的后翅（玩具质感）

产出：`mascot/wing`；参考图：theme/fly

> ONE single puppet piece, far from the image borders: the pair of wings of the toy ladybug in the attached image (our own art), alone, without the ladybug: two long rounded petal wings in opaque pale sky blue (#C4ECFF with a slightly darker blue #8CCBF2 edge and one or two soft veins), one above the other like a fan; both grow from the same small root point at the RIGHT end of the piece and point to the left and up (the upper wing about 55 degrees up, the lower wing about 20 degrees up). The whole piece is about 900 px wide and 800 px high. Square image 1254x1254.

### mascot_moods · 吉祥物四种表情（玩具质感）

产出：`mascot/happy、worried、sad、point`；参考图：mascot_sheet 的第一格、theme/fly

> A character SHEET of ONE character in four poses: the mascot of our game, the chubby toy SEVEN-SPOT LADYBUG of image 1 (our own art): exactly the same character: big round head ball in dark chocolate brown, two huge cream eyes with big black pupils, peach cheeks, coral-red mouth, two short thick antennae with ball tips, big round glossy red shell with big round black spots on its back, plump cream belly with soft bands, short thick dark chocolate arms and legs. Square image 1254x1254, a grid of 2 columns and 2 rows, four equal cells of 627x627, no lines between the cells, one full-body pose in each cell, all at the same scale, far apart, none touching.
>
> Cell 1 (top left) HAPPY: it jumps for joy, turned a little to the right, both short arms raised high, eyes closed in two joyful curves, mouth wide open in a big laugh; its red wing-cases are lifted open to the left and to the right behind it, each one shows three big round black spots, and two pale sky-blue petal wings spread out under them.
>
> Cell 2 (top right) WORRIED: it stands three quarters to the right, both hands on its cheeks, raised brows, small open mouth, big worried eyes, one light-blue sweat drop at its head; the closed red shell with its black spots on its back.
>
> Cell 3 (bottom left) SAD: it sits three quarters to the right, the head hangs a little, the antennae droop, the arms hang down, the eyelids droop, a small down-turned mouth, one small light-blue tear on the cheek; the closed red shell with its black spots on its back; still very cute.
>
> Cell 4 (bottom right) POINTING: it stands, cheerful, looks at the viewer with a big smile, one arm stretched far out and pointing UP TO THE LEFT with a clear round pointing hand, the other hand on its belly; the red shell with its black spots is visible behind it on its right side.
>
> The head is big in every pose so that the face stays clear when the figure is only 110 pixels high. Every figure is about 520 px high in its cell; nothing touches the cell borders.

### bg_home2 · 主页背景（不抠底）

产出：`bg/home.jpg`；参考图：概念图（主页）、上一版主页背景

> Portrait background illustration, 2:3 ratio (1024x1536), for the HOME SCREEN of a casual mobile game, the same scenery and the same soft flat look as the first attached concept image (our own art) but only the empty landscape: a bright sunny early-morning forest clearing. Sky from light sky blue (#A9E9FB) at the top to pale cream (#FFF6DC) at the horizon; a soft round pale sun in the upper right (center at 82 percent of the width, 12 percent of the height) with wide soft golden-white rays falling to the lower left; hazy mint-green trees on both sides between 38 and 62 percent of the height, each side up to 30 percent of the width, getting paler towards the middle; a fresh light-green meadow (#D3EE83 to #BDE573) below 62 percent with soft sunlit patches and five small white daisies near the edges; rounded light-green bushes in the two bottom corners up to 25 percent of the width. The middle of the picture (a floating island and a big green button will be placed there) stays calm and clear. High-key and cheerful, no dark tone, no grey. No tree or branch in front, no characters, no birds, no island, no path, no floating dots, no particles, no UI.

### v1/island_home · 主页浮岛

产出：`home/island`；参考图：概念图（主页）

> A single object: a small floating grassy island, seen slightly from above, like a little pedestal: flat wide light-green grassy top (a clean flat ellipse area in the middle of the top where an object will stand), soft rounded grass edge hanging over, warm brown rocky earth underneath tapering to the bottom, a few tiny tufts of grass and two tiny daisies at the rim. Landscape image 1536x1024, the island centered and filling about 80% of the width, not touching the borders.

### v1/branch_home · 主页左边伸进来的树枝

产出：`home/branch`；参考图：概念图（主页）

> A single decorative element: a thick friendly brown tree branch entering from the LEFT edge of the image, growing to the right and slightly upward, ending in a thin tip with a few big simple fresh-green leaves near the tip and two leaves underneath. A cartoon bird will sit on its middle later, so the top side of the middle part is smooth and free. Landscape image 1536x1024, the branch spans the full width of the picture, the left end is cut straight by the image border.

### v1/tree_home · 主页左上角的树

产出：`home/tree`；参考图：概念图（主页）

> A single decorative foreground element for the upper LEFT corner of a phone screen: the crown edge of a big friendly tree entering from the left and top edges: a warm brown trunk piece on the far left side, two leafy boughs reaching to the right, big simple rounded leaves in two or three fresh greens, some hanging leaves. The picture fills the upper-left; the right and the lower right stay empty background. The left and top edges of the drawing are cut straight by the image border (it continues outside the screen). Square image 1024x1024.

### v1/icons_home · 主页入口图标

产出：`icon/tab_*、entry_*`；参考图：概念图（主页）

> A set of seven game ICONS in one consistent style (same light, same plumpness, flat soft shading, no outlines), arranged in two rows (four on top, three below), far apart, none touching, each about the same visual size: top row: a small shop stall with red-white striped awning and turquoise door; a photo-card album (two turquoise cards with a tiny bird picture); a wooden clipboard checklist with two green check marks; a folded paper map with a red pin. Bottom row: a green-white tear-off calendar with a check mark; a red-white dartboard with a turquoise arrow in the center; a colorful prize wheel on a turquoise stand. Landscape image 1536x1024.

## 三、加载页、图标、章节背景

### boot_bg6 · 加载页背景第一步：构图（不抠底，玩具质感）

产出：`(构图)`；参考图：选中图、mascot_sheet 的第一格、theme/fly

> Portrait loading screen illustration for a phone game, 9:16 (1080 wide by 1920 high), the bright sunny toy world of the attached images (our own art): image 1 is the landscape style, image 2 is our mascot, image 3 shows our small flying ladybugs. Layout from top to bottom, in percent of the height: 0 to 6: clear sky blue (#4FB4FF), two or three small plump white 3D clouds near the left and right edges. 6 to 24: FOUR small chubby toy seven-spot ladybugs fly in one gentle arc from the left to the right, evenly spaced, all facing right, with pale blue petal wings; every ladybug carries one glossy toy cube with its six legs, the cube hangs right under its feet; shell and cube of one ladybug have the same color: the first red, the second sunny yellow, the third sky blue, the fourth purple; all shells have round black spots, all heads are dark chocolate brown with huge cream eyes. 25 to 71: completely EMPTY smooth sky, a soft gradient from #6FC4FF (upper part) to #BFE8FF (lower part), nothing in it at all, no clouds, no hill, because the title and a progress bar will be placed there. 71 to 74: the soft level crest of a big smooth fresh-green hill with a few round 3D bushes only near the left and right edges. 74 to 100: bright fresh green meadow; at the lower LEFT our mascot from image 2, big (about 36 percent of the image width), sitting in the grass, facing right and looking up happily; at the lower RIGHT a small neat pile of glossy toy cubes (red, orange, yellow, green, sky blue, purple, about eight cubes) with one tiny yellow seven-spot ladybug sitting on its top cube; pink tulips, white daisies and round green leaves in the two bottom corners. Everything important (the four ladybugs, the mascot, the pile) stays inside the middle 76 percent of the width and above 93 percent of the height; the outer left and right strips hold only sky, meadow, bushes and leaves. Very bright, high-key, sunny, no dark tone, no grey, no vignette, no border.

### boot_bg7 · 加载页背景第二步：改成三只飞的、都往中间挪，长屏不裁到（不抠底，玩具质感）

产出：`boot/bg.jpg`；参考图：boot_bg6

> Redraw the attached portrait illustration exactly as it is: the same blue sky with the same clouds, the same green meadow and round bushes, the same pink tulips and white daisies in the two lower corners, the same toy look, the same colors, the same light, the same completely empty sky between 25 and 62 percent of the height. Change ONLY these two things. 1) The row of flying ladybugs at the top: draw only THREE of them instead of four, the same size as now, in a loose arc: the RED one on the left, the YELLOW one in the middle and a little higher, the SKY-BLUE one on the right, all flying to the right, each one carries one glossy cube of its own color with its legs exactly as now; all three together with their wings, antennae and cubes stay inside the middle of the picture: the wings of the red one end at least 140 pixels away from the left edge, the face of the blue one ends at least 140 pixels away from the right edge. No purple ladybug. 2) The big red ladybug in the lower left: exactly the same ladybug and pose, a little smaller (about 92 percent of its size now), standing on the same spot of the meadow but moved to the right, so that its red shell is at least 130 pixels away from the left edge of the picture; the pyramid of cubes with the small yellow ladybug on top moves a little to the right too, so that it does not touch the big ladybug, and its right edge stays at least 110 pixels away from the right edge of the picture. Every red, yellow and blue ladybug has big round black spots. Portrait 941x1672.

### logo_b · 英文 logo

产出：`boot/logo.png`；参考图：概念图（主页）

> A game title LOGO with exactly these two words, correctly spelled: "Hungry" on the first line and "Birds" on the second line (capital H and capital B, all other letters lower case). Chunky, plump, rounded toy-like letters in a soft arc, tightly packed, very easy to read; the letters of "Hungry" are sunny orange (#FF9A1C) with a lighter top, the letters of "Birds" are fresh turquoise (#1FB6C9) with a lighter top; every letter has a thick clean white edge and the whole block has one darker turquoise lip (#12869A) underneath. A little woven twig nest with two happy chicks (one yellow, one turquoise) sits snugly in the bowl of the letter "u"; our kingfisher chick from the attached image peeks over the top right corner of the word "Birds"; one fresh green leaf pair on the left. No decoration hides any letter. The whole lockup is a compact landscape block, aspect 2.4:1, about 1400 px wide, centered in a landscape image 1536x1024.

### icon_b · 应用图标（不抠底）

产出：`art/approved/logo/logo_1024.png`；参考图：概念图里的翠鸟、概念图（主页）

> APP ICON artwork, square 1254x1254, full-bleed (no rounded corners, no frame, no border): the face and upper body of our mascot, the chubby cute kingfisher chick of the attached images (turquoise head and back, warm orange throat and belly, long dark-slate beak, two very big shiny friendly eyes), three-quarter view facing right, cheerful, flying with raised wings and carrying one big glossy soft red cube with its orange feet; four smaller glossy soft cubes (yellow, purple, lime, sky blue) around. Background: warm sunny yellow with a few broad soft lighter rays. The bird with the cube fills about 80 percent of the picture. Very clean, strong silhouette, readable at 48 px, saturated and cheerful. All important parts stay inside the central 80 percent circle.

### chapter_2 · 第 2 章背景：花坡（不抠底）

产出：`bg/chapter_2.jpg`；参考图：bg_game3

> Portrait background illustration, 2:3 ratio (1024x1536), for one chapter of a casual puzzle game; same flat soft look and the same calm composition as the attached picture (our own art): the whole central area (72 percent of the width, from top to bottom) is smooth, calm, empty and low contrast because a colorful 3D model, colorful birdhouses and buttons are placed on top of it; scenery only at the left and right edges (each side at most 14 percent of the width, getting hazy towards the middle), a hazy low silhouette line between 45 and 60 percent of the height that sinks to almost nothing in the middle, and a row of soft shapes along the very bottom (lowest 10 percent, higher in the two corners). Very bright, high-key, cheerful, no dark tone anywhere, no grey, not washed out to white. No characters, no birds, no sun disc, no path, no text, no UI.
> Theme: a FLOWER MEADOW in the morning. Sky from light aqua-blue (#A4E4FB) at the top to pale buttery cream (#FFF6D8) in the middle, then a smooth pale lime-cream meadow (#E6F6C2 to #D5EFB0); soft round light-green trees with a few white blossoms at the edges; at the bottom rounded light-green bushes dotted with big simple daisies, pink tulips and yellow buttercups.

### chapter_3 · 第 3 章背景：湖边（不抠底）

产出：`bg/chapter_3.jpg`；参考图：bg_game3

> Portrait background illustration, 2:3 ratio (1024x1536), for one chapter of a casual puzzle game; same flat soft look and the same calm composition as the attached picture (our own art): the whole central area (72 percent of the width, from top to bottom) is smooth, calm, empty and low contrast because a colorful 3D model, colorful birdhouses and buttons are placed on top of it; scenery only at the left and right edges (each side at most 14 percent of the width, getting hazy towards the middle), a hazy low silhouette line between 45 and 60 percent of the height that sinks to almost nothing in the middle, and a row of soft shapes along the very bottom (lowest 10 percent, higher in the two corners). Very bright, high-key, cheerful, no dark tone anywhere, no grey, not washed out to white. No characters, no birds, no sun disc, no path, no text, no UI.
> Theme: a FOREST LAKE in the morning. Sky from clear light sky blue (#93DAFF) at the top to pale aqua (#D6F6FA) in the middle, then a smooth calm lake surface in light aqua-turquoise (#BDEFF2 to #A9E6EA) with two or three barely visible wide ripples; soft willow branches and reeds at the edges, hazy round trees on the far shore; at the bottom light-green reeds, round lily pads with a few pink and white water lilies in the two corners.

### chapter_4 · 第 4 章背景：果园（不抠底）

产出：`bg/chapter_4.jpg`；参考图：bg_game3

> Portrait background illustration, 2:3 ratio (1024x1536), for one chapter of a casual puzzle game; same flat soft look and the same calm composition as the attached picture (our own art): the whole central area (72 percent of the width, from top to bottom) is smooth, calm, empty and low contrast because a colorful 3D model, colorful birdhouses and buttons are placed on top of it; scenery only at the left and right edges (each side at most 14 percent of the width, getting hazy towards the middle), a hazy low silhouette line between 45 and 60 percent of the height that sinks to almost nothing in the middle, and a row of soft shapes along the very bottom (lowest 10 percent, higher in the two corners). Very bright, high-key, cheerful, no dark tone anywhere, no grey, not washed out to white. No characters, no birds, no sun disc, no path, no text, no UI.
> Theme: an ORCHARD in golden morning light. Sky from pale peach (#FFE3BF) at the top through warm cream (#FFF4DC) in the middle, then a smooth pale yellow-green meadow (#F1F3BE to #E0EFAE); soft apple trees with round light-green crowns, a few red and yellow apples and pale birch trunks at the edges; at the bottom rounded fresh green bushes with a few apples and berries in the two corners.

### chapter_5 · 第 5 章背景：雪山（不抠底）

产出：`bg/chapter_5.jpg`；参考图：bg_game3

> Portrait background illustration, 2:3 ratio (1024x1536), for one chapter of a casual puzzle game; same flat soft look and the same calm composition as the attached picture (our own art): the whole central area (72 percent of the width, from top to bottom) is smooth, calm, empty and low contrast because a colorful 3D model, colorful birdhouses and buttons are placed on top of it; scenery only at the left and right edges (each side at most 14 percent of the width, getting hazy towards the middle), a hazy low silhouette line between 45 and 60 percent of the height that sinks to almost nothing in the middle, and a row of soft shapes along the very bottom (lowest 10 percent, higher in the two corners). Very bright, high-key, cheerful, no dark tone anywhere, no grey, not washed out to white. No characters, no birds, no sun disc, no path, no text, no UI.
> Theme: a MOUNTAIN VALLEY in the morning. Sky from light periwinkle blue (#B9D8FF) at the top to pale rose-cream (#FFF1EC) in the middle, then a smooth pale mint meadow (#D9F5E3 to #C6EED6); soft rounded pastel mountains with white tops, very hazy, sinking in the middle; a few simple rounded light-green fir trees at the edges; at the bottom rounded light-green bushes and smooth light stones with tiny blue and white flowers in the two corners.

### chapter_6 · 第 6 章背景：云海（不抠底）

产出：`bg/chapter_6.jpg`；参考图：bg_game3

> Portrait background illustration, 2:3 ratio (1024x1536), for one chapter of a casual puzzle game; same flat soft look and the same calm composition as the attached picture (our own art): the whole central area (72 percent of the width, from top to bottom) is smooth, calm, empty and low contrast because a colorful 3D model, colorful birdhouses and buttons are placed on top of it; scenery only at the left and right edges (each side at most 14 percent of the width, getting hazy towards the middle), a hazy low silhouette line between 45 and 60 percent of the height that sinks to almost nothing in the middle, and a row of soft shapes along the very bottom (lowest 10 percent, higher in the two corners). Very bright, high-key, cheerful, no dark tone anywhere, no grey, not washed out to white. No characters, no birds, no sun disc, no path, no text, no UI.
> Theme: ABOVE THE TREETOPS at sunrise. Sky from light blue (#A6DCFF) at the top through pale pink (#FFE4EC) to warm cream (#FFF3D6) in the middle, then a smooth soft sea of pale morning mist (#EAF8F4 to #DDF4EA); hazy round tree crowns in pale mint and lime rising out of the mist at the edges, two or three small fluffy clouds close to the left and right borders; at the bottom big soft round treetops in fresh light green and lime with a few leaves in the two corners.

### icons_common · 心、星、礼物、锁、难关、奖牌、金币

产出：`icon/heart、heart_inf、star、gift、lock、kind_hard、kind_boss、first3、coin`；参考图：概念图（主页）、概念图里的道具图标

> One square image with NINE separate game icons in a clean 3 by 3 grid, wide spacing, no icon touches another icon or the border. All icons have the same visual size (about 280 pixels in a 1024 pixel image), the same soft light from the upper left, seen straight from the front.
> Row 1, left to right: (1) a plump red heart (#F0433E) with one soft highlight; (2) exactly the same red heart with a chunky white infinity symbol (two round loops side by side) in its middle; (3) a plump golden five point star with rounded tips (#FFC62E, orange lower shade).
> Row 2: (4) a gift box, teal box (#1FB6C9) with a wide amber ribbon and a big amber bow; (5) a closed golden padlock, rounded body, small dark brown keyhole, steel grey shackle; (6) a friendly orange and yellow flame.
> Row 3: (7) a chunky yellow lightning bolt with rounded corners and an orange lower shade; (8) a gold medal with three small stars on its face and two red ribbon tails below; (9) a plain thick round gold coin seen from the front, only a raised rim ring and a smooth lighter centre, darker gold lower edge.
> Simple, clean, readable at small size, like the coin and heart in the top bar of the attached home screen concept.

### icons_task · 任务图标

产出：`icon/task_ad、task_combo、task_win`；参考图：概念图（主页）、概念图里的道具图标

> One wide image with THREE separate game icons in a single row, wide spacing, no icon touches another icon or the border, all the same visual size, same soft light from the upper left.
> (1) a cute little retro television: rounded teal body (#1FB6C9), two short antennae with round red tips, a white screen with a big green play triangle;
> (2) a combo icon: three plump rounded cubes, red, yellow and teal, flying one after another in an upward arc, each bigger than the one before, with three small golden sparkles;
> (3) a win flag: a red triangular pennant with a golden star on it, on a light wooden pole, planted in a small round green grass mound with one little white daisy.
> Simple, clean, readable at small size.

### chests · 三种宝箱的造型（太小，只当下面三张的参考图）

产出：`(参考图)`；参考图：概念图（主页）

> One wide image with SIX separate treasure chests in a grid of three columns and two rows, wide spacing, nothing touches anything else or the border. Top row: the three chests CLOSED. Bottom row: the same three chests OPEN. In each column the closed and the open chest are exactly the same chest, same size, same three-quarter front view, same base.
> Column 1: a small plump light wooden chest with a teal lid (#1FB6C9), golden trim and a golden leaf shaped clasp.
> Column 2: a plump light wooden chest with a fresh green lid (#3CC62B), golden trim and a golden sunflower shaped clasp.
> Column 3: the grandest one, a plump light wooden chest with an amber orange lid (#FFB02E), wide golden trim, rounded golden corners and a big red gem as the clasp.
> Open chests: the lid is tilted back, a warm yellow light inside, the chest is heaped with golden coins; column 1 also a few small colorful rounded cubes, column 2 also a few small white and teal feathers, column 3 also a few red and teal gems.
> Bright, cheerful forest birds theme, clean simple shapes with soft shading, no outlines, no sea shells, no skulls.

### chest_a · 蓝绿宝箱，关着和打开

产出：`icon/chest、chest_open`；参考图：chests、概念图（主页）

> Redraw the treasure chest in column 1 of the attached six-chest image: the plump light wooden chest with the teal lid (#1FB6C9), golden trim and the golden leaf shaped clasp. Exactly the same design, colors, golden parts and three-quarter front view as in the attached image, but MUCH LARGER and with clean smooth edges.
> Landscape image 1536x1024 with TWO drawings of this one chest side by side: LEFT the chest CLOSED, RIGHT the same chest OPEN. In both drawings the wooden base with its golden rim and feet is the same size, the same shape and the same angle, about 600 px wide, and stands on the same invisible horizontal line; the closed chest is about 560 px high, the open chest about 760 px high because the lid is tilted back.
> Open chest: a warm golden light inside, it is heaped with golden coins and three small rounded cubes (red, teal, yellow).
> The two chests do not touch each other, the border or anything else, at least 50 px of free background all around each of them. Bright, cheerful forest birds theme, clean simple shapes with soft shading, no outlines, no sea shells, no skulls, nothing else in the picture.

### chest_b · 绿宝箱，关着和打开

产出：`icon/chest_daily、chest_daily_open`；参考图：chests、概念图（主页）

> Redraw the treasure chest in column 2 of the attached six-chest image: the plump light wooden chest with the fresh green lid (#3CC62B), golden trim and the golden sunflower shaped clasp. Exactly the same design, colors, golden parts and three-quarter front view as in the attached image, but MUCH LARGER and with clean smooth edges.
> Landscape image 1536x1024 with TWO drawings of this one chest side by side: LEFT the chest CLOSED, RIGHT the same chest OPEN. In both drawings the wooden base with its golden rim and feet is the same size, the same shape and the same angle, about 600 px wide, and stands on the same invisible horizontal line; the closed chest is about 560 px high, the open chest about 760 px high because the lid is tilted back.
> Open chest: a warm golden light inside, it is heaped with golden coins and a few small white and teal feathers.
> The two chests do not touch each other, the border or anything else, at least 50 px of free background all around each of them. Bright, cheerful forest birds theme, clean simple shapes with soft shading, no outlines, no sea shells, no skulls, nothing else in the picture.

### chest_b · 第二步：箱里的羽毛换成方块

产出：`icon/chest_daily、chest_daily_open`；参考图：chest_b（第一步）。接「出图」，不接「风格」「底色」（照原图的来）

> Redraw the attached picture (our own art) exactly as it is: the same two treasure chests, closed on the left and open on the right, the same positions, sizes, colors, light and drawing style, the same solid magenta background. Change ONLY the three feathers inside the open chest: instead of the white feather on the left, the white feather in the middle and the turquoise feather on the right, three glossy rounded toy cubes stand among the gold coins: a red cube on the left, a sky-blue cube in the middle, a green cube on the right, each one about as big as the feather it replaces, each shows three faces, drawn in the same style as the coins. No feather anywhere. Nothing else changes.

### chest_c · 橙宝箱，关着和打开

产出：`icon/chest_wheel、chest_wheel_open`；参考图：chests、概念图（主页）

> Redraw the treasure chest in column 3 of the attached six-chest image: the grandest chest, light wooden with the amber orange lid (#FFB02E), wide golden trim, rounded golden corners and the big red gem as the clasp. Exactly the same design, colors, golden parts and three-quarter front view as in the attached image, but MUCH LARGER and with clean smooth edges.
> Landscape image 1536x1024 with TWO drawings of this one chest side by side: LEFT the chest CLOSED, RIGHT the same chest OPEN. In both drawings the wooden base with its golden rim and feet is the same size, the same shape and the same angle, about 600 px wide, and stands on the same invisible horizontal line; the closed chest is about 560 px high, the open chest about 760 px high because the lid is tilted back.
> Open chest: a warm golden light inside, it is heaped with golden coins and a few red and teal gems.
> The two chests do not touch each other, the border or anything else, at least 50 px of free background all around each of them. Bright, cheerful forest birds theme, clean simple shapes with soft shading, no outlines, no sea shells, no skulls, nothing else in the picture.

### card_back · 卡背

产出：`icon/card_back`；参考图：概念图（主页）

> One single upright playing card back, seen straight from the front, filling most of the picture height, width to height ratio 3 to 4, rounded corners, perfectly symmetric and vertical.
> A cream white border, inside it a teal field (#1FB6C9) with a slightly darker teal (#12869A) soft pattern of tiny leaves, a thin golden inner frame line with rounded corners, and in the middle one big plump white feather emblem standing upright inside a lighter teal circle; a small golden leaf in each of the four corners.
> Simple, clean, bright.

## 四、安卓自适应图标、收藏卡

### icon_fg · 安卓自适应图标的前景

产出：`art/approved/logo/icon_fg_1024.png`；参考图：icon_b

> The kingfisher with the red cube from the attached app icon (our own art), alone, as a cut-out on a square 1254x1254 canvas: exactly the same bird with the same face, the same big friendly eyes, the same open smiling long dark-slate beak, the same turquoise and warm orange colors, the same three-quarter view facing right, flying with raised wings, holding the one big glossy soft red cube with its orange feet. Only two changes: the wings are lifted a little higher and held a little closer to the body so that the whole group is compact and nearly as wide as it is high, and there is NO yellow background, no rays and NO small extra cubes.
> The whole group including wing tips, beak tip, tail and the cube fits inside an imaginary circle centered on the canvas with a diameter of 1120 px, and nothing is cropped.

### icon_bg2 · 安卓自适应图标的背景（不抠底）

产出：`art/approved/logo/icon_bg_1024.png`；参考图：icon_b

> A square 1254x1254 sunburst background in the same warm sunny yellows as the attached app icon (our own art): base #FFC814 at the border, melting to #FFE24E in the middle; on it exactly twelve broad, perfectly STRAIGHT light-yellow rays (#FFE566), all the same width, evenly spread every 30 degrees like a clock, each one a clean wedge that starts softly near the center and gets wider toward the border, and every ray reaches the border of the picture. Symmetric, calm, flat and clean. Nothing else: no bird, no cubes, no objects, no curved rays, no frame, no vignette, no text.

### cards_a2 · 收藏卡六只（第 5 格的八哥重画过，不用）

产出：`card/c01、c02、c03、c11、c13`；参考图：cards_c、v1/mascot_moods

> A sheet of six collectible small birds for a casual mobile game, landscape image 1536x1024, a grid of 3 columns and 2 rows, every cell 512x512, one bird centered in each cell, no bird touches another bird or the border, at least 45 px of free background around every bird. Every bird together with its tail and everything it wears fits in a box of about 410x410 px in the middle of its cell.
> Attached: our own sheet of six finished birds of the same series (the style reference) and our kingfisher mascot. Draw six NEW birds in exactly that style: a very plump round body with a big round head, two very big round white eyes with large black pupils and one white highlight, short wings folded at the sides with two or three scalloped feather lobes, tiny rounded toes, soft flat shading in two or three tones, no outlines. All six look to the RIGHT in the same three-quarter view, stand upright, have the same size and the same eye level. Every bird is a REAL species and must be recognizable by its true plumage colors and marks and by ITS OWN BEAK as described (do not reuse the long dark kingfisher beak), drawn in light, clean, cheerful colors; what is black in nature is drawn as a light blue-slate (about #4D6A94), never navy and never black. Friendly, gentle, smiling faces only: no eyebrows, no eyelids, no dark line slanting above the eyes, no frowning. All parts are solid and opaque with crisp edges, no smears.
> These six are plain birds: they wear nothing and hold nothing.
> Row 1, left: EURASIAN TREE SPARROW: warm chestnut-brown cap, pure white cheeks with one small dark round cheek spot, a small slate bib, a SHORT THICK CONE-SHAPED dark gray beak, slightly open and smiling, warm brown back and wings with a few darker streaks and one thin white wing bar, light beige-cream belly, pinkish-brown feet.
> Row 1, middle: BARN SWALLOW: bright royal-blue cap, back and wings, rusty-orange forehead and throat, blue breast band, cream belly, a VERY SMALL SHORT WIDE dark beak open in a happy smile, long pointed wings, a short deeply forked blue tail (a V of two points) that stays close to the body.
> Row 1, right: BLACK-CAPPED CHICKADEE: light blue-slate cap and bib, big pure white cheeks, soft light gray back and wings with white edges, cream belly with warm buff sides, a TINY STUBBY dark gray beak, open and singing.
> Row 2, left: CALIFORNIA QUAIL: light blue-gray breast, olive-brown back, slate face framed by a white band, cream belly with neat little scales, chestnut-and-white streaks at the side, one slate comma-shaped topknot plume curling forward over the head, a TINY ROUNDED HOOKED gray beak like a little hen, smiling.
> Row 2, middle: CRESTED MYNA: light blue-slate plumage with a soft sky-blue sheen on breast and wings, a small tuft of feathers standing up above the beak, a SHORT STRAIGHT POINTED ivory-yellow beak, one big pure white patch on the wing, white tail tip, yellow legs.
> Row 2, right: JAPANESE WHITE-EYE: fresh lime-olive head, back and wings, bright lemon-yellow throat, pale cream belly with a faint buff side, a THIN SHORT POINTED gray beak, open and singing; each eye is a large shiny black bead with one white highlight inside a broad crisp pure-white ring (the white ring is its mark).

### cards_b · 收藏卡六只（第 2、4、6 格重画过，不用）

产出：`card/c21、c23、c05`；参考图：v1/mascot_moods、概念图（主页）

> A sheet of six collectible small birds for a casual mobile game, landscape image 1536x1024, a grid of 3 columns and 2 rows, every cell 512x512, one bird centered in each cell, no bird touches another bird or the border, at least 45 px of free background around every bird. Every bird together with everything it wears fits in a box of about 420x420 px in its cell.
> All six are drawn in exactly the same style as the attached kingfisher mascot (our own art, the style reference): a very plump round body with a big round head, two very big round white eyes with large black pupils and one white highlight, a friendly happy open beak, short wings folded at the sides with two or three scalloped feather lobes, tiny rounded toes, soft flat shading in two or three tones, no outlines. All six look to the RIGHT in the same three-quarter view, stand upright, have the same size and the same eye level. Every bird is a REAL species and must be recognizable by its true plumage colors and marks, drawn in light, clean, cheerful colors (what is black in nature is drawn as a soft dark blue-slate, never pure black). Friendly and gentle faces only: no eyebrows, no frowning.
> The first three are plain birds that wear nothing; the last three each have one small accessory as described.
> Row 1, left: LITTLE OWL: small round owl, warm brown with neat cream dots on the head and wings, cream facial discs, big yellow eyes with large black pupils, small yellow hooked beak (smiling), cream belly with soft brown streaks, fluffy cream feet.
> Row 1, middle: JAVA SPARROW: smooth light blue-gray body and wings, soft dark slate cap and throat, big pure white cheeks, large thick rosy-red beak, thin red eye ring, peach-colored belly.
> Row 1, right: COMMON STARLING: plumage with a cheerful teal-green and blue-violet sheen, covered with neat small cream star-like dots, wing feathers with warm golden edges, pointed yellow beak, reddish-orange legs.
> Row 2, left: EUROPEAN ROBIN: bright orange face and breast edged with a soft blue-gray band, olive-brown cap, back and wings, white belly; it holds a small twig with two red berries and one green leaf in its beak.
> Row 2, middle: CANARY: clear lemon-yellow all over with slightly deeper yellow wings and tail, small peach-colored beak wide open singing; one small white daisy on its head.
> Row 2, right: MAGPIE: soft dark blue-slate head, breast and back, pure white belly and shoulder patch, wings with a bright blue sheen, long blue-green tail raised up behind; a shiny golden ring in its beak.

### cards_c · 收藏卡六只（第 2、4 格重画过，不用）

产出：`card/c14、c16、c25、c26`；参考图：v1/mascot_moods、概念图（主页）

> A sheet of six collectible small birds for a casual mobile game, landscape image 1536x1024, a grid of 3 columns and 2 rows, every cell 512x512, one bird centered in each cell, no bird touches another bird or the border, at least 45 px of free background around every bird. Every bird together with everything it wears fits in a box of about 420x420 px in its cell.
> All six are drawn in exactly the same style as the attached kingfisher mascot (our own art, the style reference): a very plump round body with a big round head, two very big round white eyes with large black pupils and one white highlight, a friendly happy open beak, short wings folded at the sides with two or three scalloped feather lobes, tiny rounded toes, soft flat shading in two or three tones, no outlines. All six look to the RIGHT in the same three-quarter view, stand upright, have the same size and the same eye level. Every bird is a REAL species and must be recognizable by its true plumage colors and marks, drawn in light, clean, cheerful colors (what is black in nature is drawn as a soft dark blue-slate, never pure black). Friendly and gentle faces only: no eyebrows, no frowning.
> Each bird has one small accessory as described.
> Row 1, left: GOLDEN ORIOLE: bright golden-yellow body, a bold dark slate stripe through the eye, dark slate wings with a yellow patch, dark tail with yellow corners, coral-red beak; a small white blossom with one green leaf on its head.
> Row 1, middle: GREEN BUDGERIGAR: lime-green body, yellow face with small dark throat dots and a light blue-violet cheek spot, yellow nape and wings with fine dark wavy bars, small hooked beak with a blue cere, long slim blue tail; a tiny golden bell on a red ribbon around its neck.
> Row 1, right: ZEBRA FINCH: light gray head and back, big bright orange cheek patches, strong coral-orange beak, finely striped gray-and-white breast, chestnut flanks with white dots, white belly, orange legs; a small sky-blue bow tie.
> Row 2, left: EASTERN BLUEBIRD: vivid sky-blue head, back and wings, warm rust-orange throat and breast, white belly, small dark beak; a four-leaf clover in its beak.
> Row 2, middle: PEACH-FACED LOVEBIRD: fresh grass-green body, coral-peach face and throat, ivory hooked beak, light blue tail; it hugs a small glossy red heart with one wing.
> Row 2, right: BULLFINCH: soft dark blue-slate cap and chin, soft rose-coral cheeks and breast, light blue-gray back, slate wings with one broad white bar, white rump, short thick dark beak; a cream knitted scarf with two green stripes.

### cards_d · 收藏卡六只（第 6 格重画过，不用）

产出：`card/c07、c08、c17、c18、c27`；参考图：v1/mascot_moods、概念图（主页）

> A sheet of six collectible small birds for a casual mobile game, landscape image 1536x1024, a grid of 3 columns and 2 rows, every cell 512x512, one bird centered in each cell, no bird touches another bird or the border, at least 45 px of free background around every bird. Every bird together with everything it wears fits in a box of about 420x420 px in its cell.
> All six are drawn in exactly the same style as the attached kingfisher mascot (our own art, the style reference): a very plump round body with a big round head, two very big round white eyes with large black pupils and one white highlight, a friendly happy open beak, short wings folded at the sides with two or three scalloped feather lobes, tiny rounded toes, soft flat shading in two or three tones, no outlines. All six look to the RIGHT in the same three-quarter view, stand upright, have the same size and the same eye level. Every bird is a REAL species and must be recognizable by its true plumage colors and marks, drawn in light, clean, cheerful colors (what is black in nature is drawn as a soft dark blue-slate, never pure black). Friendly and gentle faces only: no eyebrows, no frowning.
> Each bird wears the wreath or necklace described.
> Row 1, left: GREAT SPOTTED WOODPECKER: slate back with one big white shoulder patch and white wing bars, white cheeks with a slate moustache stripe, crimson patch on the back of the head and crimson under the tail, cream belly, long straight gray beak; around its neck a wreath of small green oak leaves with three little acorns.
> Row 1, middle: BOHEMIAN WAXWING: silky fawn-peach plumage, pointed swept-back crest, slate eye mask and throat, gray wings with small glossy red drops and yellow-white edges, tail with a bright yellow tip; around its neck a wreath of red rowan berries and green leaves.
> Row 1, right: COCKATIEL: soft pearl-gray body, bright yellow face with a tall yellow crest, round orange cheek spots, white wing patch, small gray hooked beak, long slim tail; around its neck a garland of small white and yellow flowers.
> Row 2, left: LONG-TAILED TIT (white-headed northern form): a perfectly round fluffy snow-white ball of a bird with very soft pale blue shading, tiny dark beak, slate wings with white edges and a soft peach tint, long thin slate tail; on its head a tiny wreath of pale blue flowers with green leaves.
> Row 2, middle: ATLANTIC PUFFIN: soft dark blue-slate back, wings and cap, white face and belly, big triangular beak with bright orange-red, yellow and blue-gray stripes, orange feet; a necklace of white pearls with one small golden shell.
> Row 2, right: GOLDCREST: tiny olive-green bird with pale cream belly, two white wing bars, a bright golden-yellow crown stripe framed by two slate lines, thin dark beak; around its neck a wreath of small yellow primroses and green leaves.

### cards_e · 收藏卡六只（第 3 格重画过，不用）

产出：`card/c09、c19、c10、c20、c30`；参考图：v1/mascot_moods、概念图（主页）

> A sheet of six collectible small birds for a casual mobile game, landscape image 1536x1024, a grid of 3 columns and 2 rows, every cell 512x512, one bird centered in each cell, no bird touches another bird or the border, at least 45 px of free background around every bird. Every bird together with everything it wears fits in a box of about 420x420 px in its cell.
> All six are drawn in exactly the same style as the attached kingfisher mascot (our own art, the style reference): a very plump round body with a big round head, two very big round white eyes with large black pupils and one white highlight, a friendly happy open beak, short wings folded at the sides with two or three scalloped feather lobes, tiny rounded toes, soft flat shading in two or three tones, no outlines. All six look to the RIGHT in the same three-quarter view, stand upright, have the same size and the same eye level. Every bird is a REAL species and must be recognizable by its true plumage colors and marks, drawn in light, clean, cheerful colors (what is black in nature is drawn as a soft dark blue-slate, never pure black). Friendly and gentle faces only: no eyebrows, no frowning.
> These six are the precious ones: each has the jewelry described, gold drawn in warm flat tones (#FFC531, #D98A00, #FFE9A0). Sparkles and stars are solid crisp shapes, no glow.
> Row 1, left: HOOPOE: cinnamon-peach head and breast, a grand fan-shaped crest of peach feathers with dark tips fully raised, long thin slightly curved beak, slate wings and tail with bold white bands; jewelry: a wide golden collar with one big turquoise gem; two small golden four-point sparkles beside it.
> Row 1, middle: ASIAN PARADISE FLYCATCHER: glossy deep-blue head with a small crest and a bright blue eye ring, white belly, warm chestnut-orange back and wings, two very long chestnut-orange ribbon tail feathers sweeping up behind it in an elegant S-curve; jewelry: a small silver tiara with one blue gem; three tiny golden stars along the tail ribbons.
> Row 1, right: FAIRY PITTA: emerald-green back and wings with a shiny sky-blue shoulder patch, chestnut crown, dark stripe through the eye, cream-yellow throat and breast, bright scarlet lower belly, short tail, long peach legs; jewelry: a small golden crown with one ruby; two small golden four-point sparkles beside it.
> Row 2, left: KINGFISHER: exactly the kingfisher mascot of the attached image, happy, standing proudly with one wing raised; a golden crown with one big turquoise gem, fine golden swirl patterns on its wing, three golden five-point stars floating around it.
> Row 2, middle: SUNBIRD (Mrs Gould's sunbird): shimmering blue-violet cap and throat, crimson-red cheeks and back, bright lemon-yellow belly, olive-green wings, long thin down-curved beak, slim blue tail; behind its head a golden sun disc with short rounded rays, fine golden swirl patterns on its wing, two golden five-point stars beside it.
> Row 2, right: LESSER BIRD-OF-PARADISE: lemon-yellow head and nape, emerald-green throat, warm chestnut body and wings, a lush fountain of long golden-yellow and white plumes rising and arching behind it; a small golden crown with one emerald, fine golden swirl patterns on its wing, two golden five-point stars beside it.

### cards_f · 收藏卡重画（第 3、4 格没用）

产出：`card/c24、c22、c04、c29`；参考图：cards_c、v1/mascot_moods

> A sheet of six collectible small birds for a casual mobile game, landscape image 1536x1024, a grid of 3 columns and 2 rows, every cell 512x512, one bird centered in each cell, no bird touches another bird or the border, at least 45 px of free background around every bird. Every bird together with its tail and everything it wears fits in a box of about 410x410 px in the middle of its cell.
> Attached: our own sheet of six finished birds of the same series (the style reference) and our kingfisher mascot. Draw six NEW birds in exactly that style: a very plump round body with a big round head, two very big round white eyes with large black pupils and one white highlight, short wings folded at the sides with two or three scalloped feather lobes, tiny rounded toes, soft flat shading in two or three tones, no outlines. All six look to the RIGHT in the same three-quarter view, stand upright, have the same size and the same eye level. Every bird is a REAL species and must be recognizable by its true plumage colors and marks and by ITS OWN BEAK as described (do not reuse the long dark kingfisher beak), drawn in light, clean, cheerful colors; what is black in nature is drawn as a light blue-slate (about #4D6A94), never navy and never black. Friendly, gentle, smiling faces only: no eyebrows, no eyelids, no dark line slanting above the eyes, no frowning. All parts are solid and opaque with crisp edges, no smears.
> The first three have nothing on, except as described; every accessory is complete, solid and clean.
> Row 1, left: EASTERN BLUEBIRD: vivid sky-blue head, back and wings, warm rust-orange throat and breast, white belly, a SHORT SLIM gray beak, open and smiling; a green four-leaf clover sits on the side of its head like a hair ornament (no stem in the beak, nothing in front of the face).
> Row 1, middle: JAVA SPARROW: smooth light blue-gray body and wings, light blue-slate cap and throat, big pure white cheeks, a LARGE THICK CONE-SHAPED rosy-coral beak, open and smiling, peach-colored belly, coral feet; the same very big round WHITE eyes with black pupils as the other birds, each with a thin coral ring around the white.
> Row 1, right: LITTLE OWL: small round owl, warm light brown with neat cream dots on the head and wings, cream facial discs, big round yellow eyes with large black pupils and one white highlight, a small yellow HOOKED beak, smiling, cream belly with soft brown streaks, fluffy cream feet.
> Row 2, left: MAGPIE: light blue-slate head and breast, pure white belly and shoulder patch, wings with a bright sky-blue sheen, long blue-green tail raised up behind, a medium STRAIGHT STRONG gray beak that holds one shiny golden ring at its tip, solid slate feet.
> Row 2, middle: EUROPEAN ROBIN: bright orange face and breast edged with a soft blue-gray band, olive-brown cap, back and wings, white belly, a SMALL THIN gray beak, open and singing, golden-brown feet; on its head, like a little hat, one green leaf with two red berries.
> Row 2, right: FAIRY PITTA: emerald-green back and wings with a shiny sky-blue shoulder patch, warm chestnut crown, a slate stripe that runs only BEHIND the eye, cream-yellow throat and breast, bright scarlet lower belly, short tail, a STRONG MEDIUM gray beak, open and smiling, short peach feet with tiny rounded toes; jewelry: a small golden crown with one ruby; two small golden four-point sparkles beside it (solid crisp shapes, no glow).

### cards_g · 收藏卡重画（第 3、4、5 格没用）

产出：`card/c12、c06、c28`；参考图：cards_a2、v1/mascot_moods

> A sheet of six collectible small birds for a casual mobile game, landscape image 1536x1024, a grid of 3 columns and 2 rows, every cell 512x512, one bird centered in each cell, no bird touches another bird or the border, at least 45 px of free background around every bird. Every bird together with its tail and everything it wears fits in a box of about 410x410 px in the middle of its cell.
> Attached: our own sheet of six finished birds of the same series (the style reference) and our kingfisher mascot. Draw six NEW birds in exactly that style: a very plump round body with a big round head, two very big round white eyes with large black pupils and one white highlight, short wings folded at the sides with two or three scalloped feather lobes, tiny rounded toes, soft flat shading in two or three tones, no outlines. All six look to the RIGHT in the same three-quarter view, stand upright, have the same size and the same eye level. Every bird is a REAL species and must be recognizable by its true plumage colors and marks and by ITS OWN BEAK as described (do not reuse the long dark kingfisher beak), drawn in light, clean, cheerful colors; what is black in nature is drawn as a light blue-slate (about #4D6A94), never navy and never black. Friendly, gentle, smiling faces only: no eyebrows, no eyelids, no dark line slanting above the eyes, no frowning. All parts are solid and opaque with crisp edges, no smears.
> Only the accessories named below; every accessory is complete, solid and clean.
> Row 1, left: CRESTED MYNA: the whole bird — head, back, wings, breast and belly — is ONE soft slate-blue (#4A638F), a slightly lighter slate (#5E7CAB) only as the soft light on the breast, no light-blue belly; a small tuft of feathers standing up right above the beak; a SHORT STRAIGHT POINTED ivory-yellow beak, open and smiling; one big pure white patch on the wing, white tip of the tail, yellow feet. It wears nothing.
> Row 1, middle: MAGPIE: slate-blue head, breast and back (#43597F), pure white belly and one big pure white shoulder patch, wings with a bright sky-blue sheen, long blue-green tail raised up behind the body and joined to it, a medium STRAIGHT STRONG gray beak, a little open, that holds one shiny golden ring at its tip; solid opaque slate feet.
> Row 1, right: GREEN BUDGERIGAR: lime-green body, yellow face with two or three small dark throat dots and one blue cheek spot, yellow nape and wings with fine slate wavy bars, a SMALL HOOKED yellow beak with a blue cere, smiling, long slim blue tail; a little coral-orange flower with one green leaf at the side of its head. No collar, no ribbon, no bell.
> Row 2, left: EUROPEAN ROBIN: bright orange face and breast edged with a soft narrow blue-gray band, olive-brown cap, back and wings, white belly, a SMALL THIN gray beak, closed in a gentle smile, golden-brown feet; on its head, like a little hat, one green leaf with two red berries.
> Row 2, middle: LITTLE OWL: small round owl, warm brown with neat cream dots on the head and wings, round cream facial discs, big round yellow eyes with large black pupils and one white highlight, both eyes complete and not covered, a small yellow HOOKED beak, smiling, cream belly with soft brown teardrop streaks, fluffy cream feet. It wears nothing.
> Row 2, right: GOLDCREST: tiny olive-green bird with pale cream belly, two white wing bars, a bright golden-yellow crown stripe framed by two slate lines, a SHORT THIN gray beak, open and singing; around its neck a complete wreath of small yellow primroses and green leaves that follows the round breast.

### card_budgie · 收藏卡虎皮鹦鹉重画

产出：`card/c15`；参考图：cards_c 里的那一只、cards_c

> One collectible bird for a casual mobile game on a square 1024x1024 canvas: exactly the green budgerigar of the first attached image (our own art) — the same plump round body, the same clear yellow head with the same slate wavy bars on the nape, the same blue cere and hooked yellow smiling beak, the same blue-violet cheek spot and two small dark throat dots, the same lime-green body and barred wing, the same slim blue tail, the same yellow feet, the same very big round white eyes, the same three-quarter view looking to the RIGHT, the same flat style. Only one change: NO collar, NO ribbon and NO bell — its neck and breast are plain yellow and green; instead a small coral-orange flower with five round petals, a yellow center and one green leaf sits at the side of its head, like the flowers the birds of the second attached image wear.
> The bird with its tail and flower fits in a box of about 800x800 px in the middle of the canvas. All parts are solid and opaque with crisp edges. Friendly smiling face: no eyebrows, no eyelids, no frowning.
