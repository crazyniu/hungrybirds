# Hungry Birds 插画的出图需求

流程见 `docs/03` 第 5 节；切图、缩放、拆染色层由 `tools/art/play_art.py` 做，每个成品的尺寸和用法见 `docs/13`。
每张图由 Codex 整张画（不拼贴），附我们自己的图当参考（三张概念图的缩小版在 `docs/ux/ref/`）。原图存 `art/raw/hungrybirds/<名字>.png`，不进仓库；名字带 `v1/` 的是第一批就合格、直接沿用的原图。

每条需求后面都接「风格」和「出图」两段，要抠图的中间再接「底色」一段：

> **风格**：Style: cute casual mobile game illustration, vector-like, soft flat shading in two or three tones, plump rounded shapes, no outlines, clean crisp edges, bright and cheerful, light colors, exactly the same look as the attached concept images (they are our own art, use them as the style reference). Original design, do not reference any existing game, brand or character. No text, no letters, no numbers, no watermark, no logo.
>
> **底色**：Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out), no gradient, no floor, no cast shadow on the background, no glow around objects, no magenta or pink inside the objects.
>
> **出图**：Use your image generation tool to draw ONE image. Do not composite from parts, draw the whole picture in one go. Save it as a PNG. Reply with only the saved file path.

标题后面写「玩具质感」的（小鸟、青蛙、道具、加载页这一批，主人 2026-11-30 选定的画风），接的是「局内造型」那一节的**玩具质感**、**玩具的底色**，不接上面的「风格」「底色」；不抠底的不接底色；「出图」照旧。**现在进包的是第五节「偏毛绒」那一版**（照这些图只换材质重出的）。参考图里 `r_` 开头的是从主人选的那张设计图（「选中图」）上裁的，`theme/…` 是局内造型的原图。

**不要**：任何现有游戏的画面、角色、图标，任何现成品牌；文字、水印；暗色调。

要染色的部分画成不带颜色的浅灰（底 `#E6E6E6`、暗 `#C4C4C4`、高光白），游戏里乘颜色。

## 一、局内

### 局内造型（小家伙、下面的家、上面的家、工作位、背景）

这一套整体可换，张数、尺寸、坐标、染色规格在 `docs/13` 3.1（造型清单），成品在 `ui/play/theme/`。现在是**小鸟和蘑菇屋、玩具质感**，以主人选的那张设计图的质感为准（我们自己的图，下面叫「选中图」；`r_` 开头的参考图是从它裁的：`r_fly`、`r_fly3` 飞着的小家伙（只取质感），`r_home`、`r_home2` 下面的蘑菇屋，`r_top` 上面的蘑菇屋，`r_slot` 木盘）。原图放 `art/raw/hungrybirds/theme/<名字>.png`，抠图、切开、缩放、染色层的处理由 `tools/art/theme_art.py` 做。

这一套不接开头的「风格」「底色」，接下面这两段（背景不接底色）；「出图」照旧：

> **玩具质感**：Style: exactly the look of the attached images (they are our own concept art, use them as the style reference): cute glossy 3D toy render, smooth plastic and clay toy material, plump rounded shapes, soft even light, small soft highlights, bright and cheerful, clean crisp edges, no painted outlines. Original design, do not reference any existing game, brand or character. No text, no letters, no numbers, no watermark, no logo, no border.
>
> **玩具的底色**：Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out): no gradient, no floor, no cast shadow on the background, no glow around the objects, no magenta light or magenta reflection on the objects, no magenta and no pink inside the objects.

#### theme/bird_fly · 飞的小鸟四帧，第一步

参考图：早先那只平涂小鸟（形）、r_fly3 和 r_home2（质感）

> A game SPRITE SHEET of ONE character drawn four times: a roly-poly, very chubby, cute toy BIRD that is flying to the RIGHT, seen from the side and turned a little towards the viewer. Attached image 1 is our own earlier flat drawing of this round little bird: keep its idea (round ball, tuft, tail, orange beak, big black eye), but draw it fatter and as a glossy 3D toy in the material and light of attached images 2 and 3 (our own toy art). The bird must still be recognisable as a BIRD when it is shown only 36 pixels big, so it is built from very few, very big, simple shapes. (a) THE BALL: head and body are ONE big, fat, almost perfectly round ball (no neck), glossy plastic, completely COLORLESS: white and very light neutral grey only (base #EDEDED, soft shade #CFCFCF only near the lower edge, small soft highlight #FFFFFF, red = green = blue everywhere, no tint at all), because the game multiplies it with a color. (b) a little tuft of three short fat rounded feathers on the top of the head and a short fat tail of three rounded feathers, both in the same colorless light grey. (c) THE WINGS: big, fat, simple, rounded, in the same colorless plastic, only one step darker (#D6D6D6) so that they stand out from the ball, with two or three big rounded feather tips. (d) one BIG round solid BLACK eye (#141414), about a quarter as high as the ball, with one small glint in warm cream (#FFF1C2) and one thin ring in warm cream around it. (e) BEAK: short, thick, rounded, shiny, in strong pure orange (#FF8A00), about a quarter as wide as the ball, closed in a friendly smile. (f) FEET: short, thick, rounded toes in the same strong orange. (g) one SMALL rounded belly patch in warm cream (#FFE0A3). Nothing else is colored: no cheeks, no white mask, no other markings, no thin legs, no single feathers, no fluff, no texture. In this view the ball fills the right part of the cell, the beak points right, the eye sits in the upper right part of the ball, the cream belly patch is small and sits at the lower right of the ball (about a seventh of the ball), the tail sticks out at the left end, pointing left and slightly up, the two orange feet are tucked up close under the ball. The NEAR WING is attached at the middle of the ball, a little above its center, in front of the ball; it is about three quarters as long as the ball is wide; the FAR WING is the same size, mostly hidden behind the ball, its tip shows.
>
> Square image 1254x1254, a grid of 2 columns and 2 rows, four equal cells of 627x627, no lines between the cells. The four cells differ ONLY in the wings: cell 1 (top left): both wings raised high, pointing up and a little to the left, the near wing starts at the shoulder and rises far above the ball; cell 2 (top right): both wings level, pointing straight to the left, spread out behind; cell 3 (bottom left): both wings swung down, pointing down and to the left, the near wing covers the lower left part of the ball and its tip reaches below the ball; cell 4 (bottom right): both wings half way, pointing left and slightly down. The ball, the tuft, the tail, the eye, the beak, the belly patch and the feet are EXACTLY the same drawing in all four cells: same size, same angle, same position inside the cell. The ball is about 370 px wide; the bird without wings is about 480 px wide (beak and tail included) and sits in the middle of its cell; wings included, nothing touches the cell borders and nothing is cut off.

#### theme/bird_fly · 第二步：去掉远处的翅膀、嘴和脚大一点

参考图：第一步的图

> Redraw the attached sprite sheet (image 1, our own art: one roly-poly toy bird drawn four times on a 2x2 grid, flying to the right) exactly as it is: the same 1254x1254 square image, the same four cells, the same bird, the same glossy grey plastic, the same light, the same size and the same position in every cell, the same near wing pose in every cell (1 raised, 2 level, 3 down, 4 half way). Change ONLY these four things, in all four cells: (1) remove the far wing completely: behind the ball nothing sticks out except the tail at the left and the tuft on the top, so the upper left outline of the ball is one clean round curve; only the near wing in front of the ball is left; (2) the warm cream belly patch is smaller, about half as big: one small rounded patch at the lower right of the ball, warm cream #FFDF9E; (3) the tuft is a little shorter, two fat rounded feathers; (4) the beak and the feet are a little bigger and in a stronger pure orange (#FF8200), the feet are two fat rounded blobs with three rounded toes each. The ball, the tail, the wing and the tuft stay completely COLORLESS: white and very light neutral grey only, red = green = blue everywhere. The four cells differ ONLY in the near wing; the ball, the tuft, the tail, the eye, the beak, the belly patch and the feet are EXACTLY the same drawing in all four cells.

产出 `critter_fly_0..3`。四格用同一个框切；脚底那条线就是 `critter.hook`。

#### theme/mech · 机关的道具（3×3 一张表）

参考图：theme/home_queue、r_fly3

> A SHEET of nine separate game props for a bright casual puzzle game, landscape-free square image 1254x1254, a grid of 3 columns and 3 rows, nine equal cells of 418x418, no lines between the cells, one prop centered in each cell, none touching another or the cell borders, every prop about 330 px big. Attached image 1 is our own toy mushroom house (a stall the birds live in), image 2 shows our toy material: everything is drawn in exactly that glossy 3D toy style, seen straight from the front.
>
> Row 1: (1) a big friendly golden brass KEY, standing upright, round bow on top, short thick bit; (2) a chunky wooden LOCK BOX, rounded warm-brown planks with golden metal bands and one big golden padlock in the middle; (3) a HOLLOW tree stump: a thick upright log of warm brown bark with a light round cut on top, two small green leaves, and one big round dark hole in the middle of the front.
>
> Row 2: (4) the mushroom house of image 1, same shape and size, completely COVERED by a soft draped violet cloth (#8C6BD8) with small pale polka dots and one big clear cream question mark in the middle of the cap; (5) a thick fluffy white SNOW CAP seen from the front: a wide puffy half dome of snow with rounded lower lobes and three short icicles, soft pale blue shade, nothing else (it will be laid over the roof of the house); (6) a BAMBOO CAGE seen from the front: dome shape, thick green-yellow bamboo bars with clear empty gaps between them (the background shows through the gaps), a ring on top.
>
> Row 3: (7) one chunky pale-blue ICE CRYSTAL cluster, translucent looking but solid colors, bright; (8) a short piece of thick twisted ROPE, horizontal, warm tan, with a round knot at each end; (9) one round wooden number PLATE, plain light wood disc with a thick darker rim, empty.
>
> Style: cute glossy 3D toy render, smooth plastic and clay, plump rounded shapes, soft even light, small soft highlights, bright and cheerful, crisp edges, no painted outlines. Original design, do not reference any existing game, brand or character. No text, no letters except the one question mark in prop 4, no numbers, no watermark, no border. Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out), also in the gaps of the cage: no gradient, no floor, no cast shadow, no glow, no magenta light on the objects. Use your image generation tool to draw ONE image in one go. Reply with only the saved file path.

产出 `mech_key、lock、hollow、cloth、snow、cage、ice`（后两格绳子、木牌没用，绳子由代码画）。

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

### mascot_sheet · 吉祥物小鸟：分层的四格（玩具质感）

产出：`mascot/body、head、lid_a、lid_b`、`icon/avatar`；参考图：icon_b、theme/bird_fly、theme/home_queue

> A puppet SHEET of ONE character drawn four times: the mascot of our game, the KINGFISHER chick of image 1 (our own mascot, flat drawing), redrawn as a glossy 3D toy in the material of images 2 and 3 (our own toy art): a very plump round body with a big round head in bright turquoise (#19B9CC), darker turquoise wings (#0E93A8) with three big rounded feather lobes, a plump orange belly (#FFA028), two huge round warm cream eyes (#FFF6E0) with very big black pupils and a small sparkle, a long thick rounded pointed beak in dark slate blue (#3E5577), open in a happy smile with a coral tongue, short thick orange feet. Square image 1254x1254, a grid of 2 columns and 2 rows, four equal cells of 627x627, no lines between the cells. The character stands like a proud little pet and faces RIGHT in a three-quarter view, beak pointing to the right and slightly up. THE FOUR CELLS: cell 1 (top left): the complete character, eyes wide open, looking to the upper right, wings folded at the sides. Cell 2 (top right): exactly the same complete character, only its eyes are closed: both eyes are covered by smooth lids in a slightly darker turquoise (#149FB2), each with one thick dark happy curve. Cell 3 (bottom left): only the BODY of the same character: turquoise back, folded near wing, orange belly, tail and feet, without the head; where the head was one sees the smooth rounded turquoise top end of the body like a short round neck. Cell 4 (bottom right): only the HEAD of the same character: a full round turquoise ball with the beak and the face of cell 1, floating alone. Every part that is drawn has exactly the same size, the same angle and the same position inside its cell as in cell 1. The complete character is about 540 px wide including the beak and 540 px high in its cell; nothing touches the cell borders. Style: exactly the toy material of the attached images (our own art): cute glossy 3D toy render, smooth plastic and clay, plump rounded shapes, soft even light, small soft highlights, bright and cheerful, crisp edges, no painted outlines. Original design, do not reference any existing game, brand or character. Friendly gentle face only: no eyebrows slanting down, no frown. No text, no letters, no numbers, no watermark, no logo, no border. Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out): no gradient, no floor, no cast shadow, no glow, no magenta light on the objects, no magenta and no pink inside the objects. Use your image generation tool to draw ONE image in one go, do not composite from parts. Reply with only the saved file path.

### mascot_wing · 吉祥物的翅膀（玩具质感）

产出：`mascot/wing`；参考图：mascot_sheet 的第一格

> ONE single puppet piece, far from the image borders: one raised, spread bird wing of the toy kingfisher in the attached image (our own art), alone, without the bird: dark turquoise (#0E93A8), glossy plastic toy, four big rounded feather lobes like a fan; it grows from a small root at the lower RIGHT end of the piece and points up to the left (about 45 degrees). About 900 px wide and 850 px high. Square image 1254x1254. Style: exactly the toy material of the attached images (our own art): cute glossy 3D toy render, smooth plastic and clay, plump rounded shapes, soft even light, small soft highlights, bright and cheerful, crisp edges, no painted outlines. Original design, do not reference any existing game, brand or character. Friendly gentle face only: no eyebrows slanting down, no frown. No text, no letters, no numbers, no watermark, no logo, no border. Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out): no gradient, no floor, no cast shadow, no glow, no magenta light on the objects, no magenta and no pink inside the objects. Use your image generation tool to draw ONE image in one go, do not composite from parts. Reply with only the saved file path.

### mascot_moods · 吉祥物四种表情（玩具质感）

产出：`mascot/happy、worried、sad、point`；参考图：mascot_sheet 的第一格、theme/bird_fly

> A character SHEET of ONE character in four poses: the mascot of our game, the same toy kingfisher chick in every attached image (our own art): turquoise round head and body, darker turquoise wings with rounded feather lobes, orange belly, huge cream eyes with very big black pupils, long thick rounded dark slate blue beak, short orange feet. Square image 1254x1254, a grid of 2 columns and 2 rows, four equal cells of 627x627, no lines between the cells, one full-body pose in each cell, all at the same scale, far apart, none touching. Cell 1 (top left) HAPPY: it jumps for joy, turned a little to the right, both wings raised high and spread, eyes closed in two joyful curves, beak wide open laughing. Cell 2 (top right) WORRIED: it stands three quarters to the right, both wing tips held to its cheeks, small open beak, big worried eyes, one light-blue sweat drop at its head. Cell 3 (bottom left) SAD: it sits three quarters to the right, the head hangs a little, wings hang down, eyelids droop, beak closed and pointing down, one small light-blue tear; still very cute. Cell 4 (bottom right) POINTING: it stands, cheerful, looks at the viewer with a happy open beak, one wing stretched far out and pointing UP TO THE LEFT, the other wing on its belly. The head is big in every pose. Every figure is about 520 px high in its cell; nothing touches the cell borders. Style: exactly the toy material of the attached images (our own art): cute glossy 3D toy render, smooth plastic and clay, plump rounded shapes, soft even light, small soft highlights, bright and cheerful, crisp edges, no painted outlines. Original design, do not reference any existing game, brand or character. Friendly gentle face only: no eyebrows slanting down, no frown. No text, no letters, no numbers, no watermark, no logo, no border. Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out): no gradient, no floor, no cast shadow, no glow, no magenta light on the objects, no magenta and no pink inside the objects. Use your image generation tool to draw ONE image in one go, do not composite from parts. Reply with only the saved file path.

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

产出：`(构图)`；参考图：boot_bg6

> Redraw the attached portrait illustration exactly as it is: the same blue sky with the same clouds, the same green meadow and round bushes, the same pink tulips and white daisies in the two lower corners, the same toy look, the same colors, the same light, the same completely empty sky between 25 and 62 percent of the height. Change ONLY these two things. 1) The row of flying ladybugs at the top: draw only THREE of them instead of four, the same size as now, in a loose arc: the RED one on the left, the YELLOW one in the middle and a little higher, the SKY-BLUE one on the right, all flying to the right, each one carries one glossy cube of its own color with its legs exactly as now; all three together with their wings, antennae and cubes stay inside the middle of the picture: the wings of the red one end at least 140 pixels away from the left edge, the face of the blue one ends at least 140 pixels away from the right edge. No purple ladybug. 2) The big red ladybug in the lower left: exactly the same ladybug and pose, a little smaller (about 92 percent of its size now), standing on the same spot of the meadow but moved to the right, so that its red shell is at least 130 pixels away from the left edge of the picture; the pyramid of cubes with the small yellow ladybug on top moves a little to the right too, so that it does not touch the big ladybug, and its right edge stays at least 110 pixels away from the right edge of the picture. Every red, yellow and blue ladybug has big round black spots. Portrait 941x1672.

### boot_bg8 · 加载页背景第三步：动物换成小鸟、方块换成毛绒（不抠底，玩具质感）

产出：`boot/bg.jpg`；参考图：boot_bg7、mascot_sheet 的第一格、theme/bird_fly

> Redraw the first attached portrait illustration exactly as it is: the same blue sky with the same clouds, the same green meadow and bushes, the same flowers in the two lower corners, the same toy look, colors and light, the same completely empty sky between 25 and 62 percent of the height. Change ONLY the animals and the cubes. 1) The three flying ladybugs at the top become three round chubby toy BIRDS exactly like the bird of the last attached image (our own art: one fat ball body, little tuft, short tail, big black eye in a cream ring, short orange beak, small cream belly patch, orange feet, wings raised): the first one red, the middle one sunny yellow, the right one sky blue, all flying to the right, same places and sizes as the ladybugs, each carries one cube of its own color with its feet. 2) The big ladybug at the lower left becomes our mascot: the toy kingfisher chick of the second attached image (turquoise, orange belly, long slate beak), same place and size, standing in the grass, looking up happily to the right. 3) All cubes become soft PLUSH cubes: rounded, covered with short dense fluffy fur, in the same colors; the small ladybug on top of the pile becomes one tiny yellow round bird. No ladybug is left anywhere. Portrait 941x1672. No text, no watermark. Original design, do not reference any existing game, brand or character. Use your image generation tool to draw ONE image in one go. Reply with only the saved file path.

### logo_b · 英文 logo

产出：`boot/logo.png`（2026-12-02 重出：鸟窝换成方块；旧的在归档里 `logo_b_nest_old.png`）；参考图：自己的艺术字、吉祥物

> The first attached image is our own title logo (same lettering style, same colors, same layout and characters, only the first word changes); the second is our own plush mascot, a kingfisher chick. A game title LOGO with exactly these two words, correctly spelled: "Hungry" on the first line and "Birds" on the second line (capital H and capital B, all other letters lower case). Chunky, plump, rounded toy-like letters in a soft arc, tightly packed, very easy to read; the letters of "Hungry" are sunny orange (#FF9A1C) with a lighter top, the letters of "Birds" are fresh turquoise (#1FB6C9) with a lighter top; every letter has a thick clean white edge and the whole block has one darker turquoise lip (#12869A) underneath. The dot of the "i" is a small glossy red cube. The kingfisher chick peeks over the top right corner of the word "Hungry", holding a yellow cube in its beak; a small round yellow chick flies in from the left carrying a small purple cube. No decoration hides any letter. Compact landscape lockup, aspect about 1.8:1, about 1400 px wide, centered in a landscape image 1536x1024. Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out): no gradient, no shadow, no glow, no magenta or pink inside the lettering. Original design, do not reference any existing game, brand or character. No other text, no watermark, no border. Use your image generation tool to draw ONE image in one go. Reply with only the saved file path.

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

## 五、整套换成偏毛绒（2026-12-01）

上面各节标「玩具质感」的图都照自己的上一版**只换材质**重出了一遍：第一张参考图是自己的上一版，最后一张参考图是上一版加载页 boot_bg8（毛绒小鸟、翠鸟的质感锚）。每条后面接「毛绒」，要抠图的再接「毛绒的底色」，最后接「出图」。成品名、尺寸、切法不变。

> **毛绒**：MATERIAL (the only thing that changes): exactly the material of the birds and the kingfisher in the LAST attached image (our own art): a soft stuffed plush toy made of short, fine, dense velvety fleece, matte, a little fuzzy at the outline, with soft even light. RESTRAINED: very short pile, smooth calm surfaces, clean readable shapes; not shaggy, no long hair, no strands. NO glossy plastic, NO candy look, NO wet highlights, NO shiny white spots, no glass. Original design, do not reference any existing game, brand or character. No text, no letters, no numbers, no watermark, no logo, no border.

> **毛绒的底色**：Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out): no gradient, no floor, no cast shadow, no glow, no magenta light on the objects, no magenta and no pink inside the objects.

### theme/bird_fly · 飞的小鸟四帧（毛绒）

产出：`critter_fly_0..3`；参考图：上一版 `theme/bird_fly`、boot_bg8

> It is a sprite sheet of one roly-poly bird drawn four times in a 2x2 grid, flying to the right. Redraw the first attached image (our own art) with exactly the same layout, the same shapes, the same sizes, the same positions, the same colors and the same image size; change only the material of everything. The ball, the wings, the tail and the tuft stay completely COLORLESS light neutral grey fleece (base #E6E6E6, shade #C8C8C8, red = green = blue everywhere, no tint at all), the wings one step darker than the ball so that they stand out; the game multiplies them with a color. The belly patch is warm cream fleece (#FFE2AE), the beak and the feet are soft matte orange felt (#FF8A1E), the eye stays a big black matte button with a cream ring and one tiny cream glint. The ball, tail, tuft, face, belly and feet are EXACTLY the same drawing in all four cells, only the near wing differs (1 raised, 2 level, 3 down, 4 half way). It must still read as a bird at 36 pixels: big simple shapes.

### boot_bg9 · 加载页背景：去掉下角的花（毛绒，不抠底）

产出：`boot/bg.jpg`；参考图：上一版 `boot_bg8`、boot_bg8

> Redraw this portrait illustration (our own art) exactly as it is: the same sky, clouds, hill, bushes, the same three flying plush birds with their cubes, the same big kingfisher, the same pyramid of plush cubes with the little bird, same places and sizes, the same completely empty sky between 25 and 62 percent of the height. Change ONLY two things: (1) REMOVE ALL FLOWERS and all big leaves from the lower left and the lower right corner: no tulips, no daisies, no leaves there, just the calm green meadow going down to the bottom edge, with a few tiny tufts of grass; no flowers anywhere; (2) the bushes and the meadow are matte and soft like felt, no shine. Portrait 941x1672.

### theme/home_top · 上面的家（毛绒）

产出：`home_top`；参考图：上一版 `theme/home_top`、boot_bg8

> It is a big mushroom house seen from the front. Redraw the first attached image (our own art) with exactly the same layout, the same shapes, the same sizes, the same positions, the same colors and the same image size; change only the material of everything. The red cap and its cream spots, the cream body, the window frames, the golden door frame and the steps are sewn from short fleece and felt with soft rounded seams; the open arched doorway keeps its warm yellow glow; grass, daisies and the two little mushrooms at the foot are felt too.

### theme/home_queue · 下面的家（毛绒）

产出：`home_queue`；参考图：上一版 `theme/home_queue`、boot_bg8

> It is a small mushroom house seen from the front. Redraw the first attached image (our own art) with exactly the same layout, the same shapes, the same sizes, the same positions, the same colors and the same image size; change only the material of everything. The cap and the door stay completely COLORLESS light neutral grey fleece (base #E6E6E6, shade #C8C8C8, red = green = blue everywhere, no tint), the game multiplies them with a color; the middle of the cap is calm and clean because a number is written on it; the two spots and the stem are warm cream fleece (#FFE2AE), the door knob is a matte golden felt button.

### theme/slot · 工作位底盘（毛绒）

产出：`slot`；参考图：上一版 `theme/slot`、boot_bg8

> It is an oval tray. Redraw the first attached image (our own art) with exactly the same layout, the same shapes, the same sizes, the same positions, the same colors and the same image size; change only the material of everything. The tray is a flat round cushion of warm honey-orange felt with a soft padded rim and a fine stitched seam, no wood grain.

### theme/mech · 机关的道具（毛绒）

产出：`mech_*`；参考图：上一版 `theme/mech`、boot_bg8

> It is a sheet of nine separate props in a 3x3 grid. Redraw the first attached image (our own art) with exactly the same layout, the same shapes, the same sizes, the same positions, the same colors and the same image size; change only the material of everything. Everything becomes a soft sewn toy prop: the key is golden fleece, the lock box is brown felt with golden felt bands and padlock, the tree stump is brown fleece with felt leaves and a dark round hole, the cloth is soft violet fabric with pale dots and a cream felt question mark, the snow cap is fluffy white fleece with a soft pale blue shade, the cage bars are green-yellow felt tubes with clear empty gaps between them (the magenta background shows through the gaps), the ice crystals are soft pale blue satin-matte padded crystals, the rope is wool, the plate is a round cushion of light felt.

### mascot_sheet · 吉祥物分层的四格（毛绒）

产出：`mascot/body、head、lid_a、lid_b`、`icon/avatar`；参考图：上一版 `mascot_sheet`、boot_bg8

> It is a puppet sheet of one kingfisher chick in a 2x2 grid (1 complete with open eyes, 2 complete with closed eyes, 3 the body without the head, 4 the head alone). Redraw the first attached image (our own art) with exactly the same layout, the same shapes, the same sizes, the same positions, the same colors and the same image size; change only the material of everything. Its head and back are turquoise fleece, the wings darker turquoise fleece, the belly orange fleece, the feet orange felt; the eyes are cream felt discs with big matte black pupils, the beak is smooth matte dark slate blue felt with a coral tongue. Every part has exactly the same size, angle and position inside its cell in all four cells.

### mascot_wing · 吉祥物的翅膀（毛绒）

产出：`mascot/wing`；参考图：上一版 `mascot_wing`、boot_bg8

> It is one single raised spread wing. Redraw the first attached image (our own art) with exactly the same layout, the same shapes, the same sizes, the same positions, the same colors and the same image size; change only the material of everything. The wing is dark turquoise fleece with four big soft rounded feather lobes.

### mascot_moods · 吉祥物四种表情（毛绒）

产出：`mascot/happy、worried、sad、point`；参考图：上一版 `mascot_moods`、boot_bg8

> It is a sheet of one kingfisher chick in four poses in a 2x2 grid (happy, worried, sad, pointing). Redraw the first attached image (our own art) with exactly the same layout, the same shapes, the same sizes, the same positions, the same colors and the same image size; change only the material of everything. Head and back turquoise fleece, wings darker turquoise fleece, belly orange fleece, feet orange felt, eyes cream felt discs with matte black pupils, beak smooth matte dark slate blue felt with a coral tongue.

### icons_skill · 三个道具图标（毛绒）

产出：`icon/skill_*`；参考图：上一版 `icons_skill`、boot_bg8

> It is a sheet of separate game icons. Redraw the first attached image (our own art) with exactly the same layout, the same shapes, the same sizes, the same positions, the same colors and the same image size; change only the material of everything. Every icon becomes a soft sewn toy made of short fleece and felt, in the same colors, still clear at 60 pixels.

### beak · 「大嘴」的演出（毛绒）

产出：`play/beak`；参考图：上一版 `beak`、boot_bg8

> It is a sprite sheet of a green frog in three poses. Redraw the first attached image (our own art) with exactly the same layout, the same shapes, the same sizes, the same positions, the same colors and the same image size; change only the material of everything. The frog is green fleece, the mouth is soft coral felt, the eyes are matte.

### glove · 「手套」的演出（毛绒）

产出：`play/glove`；参考图：上一版 `glove`、boot_bg8

> It is a sprite sheet of a yellow glove, open and closed. Redraw the first attached image (our own art) with exactly the same layout, the same shapes, the same sizes, the same positions, the same colors and the same image size; change only the material of everything. The glove is soft yellow fleece with a turquoise fleece cuff.

### theme/bg_tall · 竖屏背景（毛绒，不抠底）

产出：`play_bg`；参考图：上一版 `theme/bg_tall`、boot_bg8

> Redraw this very tall phone background (our own art) on exactly the same canvas, exactly the same size and the same composition: the same sky gradient, the same clouds in the same places, the same ridge line of the hill in the same place, the same bushes on both sides of the hill, the same very pale calm meadow. Change ONLY two things: (1) REMOVE ALL FLOWERS everywhere: no flowers in the two lower corners (only the plain calm pale green gradient down to the bottom edge), no daisies on the bushes; (2) the bushes are soft matte green fleece bushes and the clouds are soft matte white fleece, no shine, no plastic balls; the sky and the meadow stay plain smooth gradients without any texture.

### theme/bg_wide · 横宽屏背景（毛绒，不抠底）

产出：`play_bg_wide`；参考图：上一版 `theme/bg_wide`、boot_bg8

> Redraw this tablet background (our own art) on exactly the same canvas, exactly the same size and the same composition: the same sky gradient, the same clouds in the same places, the same ridge line of the hill in the same place, the same bushes on both sides of the hill, the same very pale calm meadow. Change ONLY two things: (1) REMOVE ALL FLOWERS everywhere: no flowers in the two lower corners (only the plain calm pale green gradient down to the bottom edge), no daisies on the bushes; (2) the bushes are soft matte green fleece bushes and the clouds are soft matte white fleece, no shine, no plastic balls; the sky and the meadow stay plain smooth gradients without any texture.

### 关卡造型 · 卡通形象底图（纯色块，抠底）

用途：缩成 22 格的像素图再鼓成立体的关卡模型（`docs/02` 7.3，`client/tools/models/sprite_import.py`）。一张 4×4 共 16 个，一次出一张；出完跑 `python3 client/tools/models/sprite_import.py <图> <16 个名字>`（会重写 `sprites.ts`，要把以前的图和名字一起带上）。原图归档在仓库外的 `sprites/`。不拿任何现有游戏的图当参考。

已出三张（2026-12-01）：动物（cat,dog,bunny,bear,panda,frog,owl,fox,pig,chick,fish,butterfly,ladybird,octopus,crab,elephant）、食物和植物（cherries,pear,carrot,melon,icecream,lollipop,cake,burger,pizza,tulip,sunflower,tree,clover,corn,grapes,avocado）、物件（heart,star,crown,gift,balloon,house,car,robot,ghost,saucer,airballoon,bell,rainbow,teddy,snowman,anchor）。

> A sheet of 16 cute animal figures: 1 cat face, 2 dog face with floppy ears, …（16 个，按从左到右、从上到下的顺序写）.
> LAYOUT: one square image, a strict grid of 4 columns and 4 rows = 16 equal cells, ONE figure per cell, in the order listed. Every figure is centered in its cell, fills about 80 percent of the cell, and never touches the cell borders or a neighbour. No grid lines, no labels.
> STYLE (they will be reduced to 22x22 pixel mosaics): extremely simple, chunky, bold cartoon figures seen straight from the FRONT, built from a few BIG flat colour areas. Perfectly FLAT fills: no outlines, no gradients, no shading, no highlights, no texture, no shadows. No thin lines and no tiny details. Each figure uses 3 to 5 colours and ONLY colours from this list: red #F0122E, orange #FA8A10, yellow #FFE01E, green #1EB850, sky blue #1FBDF7, blue #1C59FB, pink #FF7EC6, white #FFFFFF, black #22222A, olive #6E7410, teal #0E6E6A, maroon #741446, lilac #B4B0FF, grey #8C8C8C. Compact silhouettes (plump, rounded, no long thin parts).
> BACKGROUND: one perfectly flat solid magenta #FF00FF everywhere; no magenta or purple inside the figures.
> Original designs, cute and friendly, do not reference any existing game, brand or character. No text, no letters, no numbers, no watermark.

紧的关要圆滚滚的形象（脸、水果、汉堡这类）；细长的（棒棒糖、郁金香）里面藏不住颜色，乱点也能过，少要。

### theme/nest_eggs、nest_hatch、slot、mech · 局内的窝、托盘、机关重画成有立体感的（抠底）

主人 2026-12-01：「游戏页面里这些图太扁平化了」。照原来的版式重画，只换材质和光：像光滑的搪胶、塑料玩具的 3D 渲染，左上来光、背面暗、接缝里有暗影、有高光，一看是立体的；不要贴纸、不要毛毡毛绒、不要缝线。蛋、蛋壳、小鸟仍是没有颜色的灰（代码染色）。需求全文和出图脚本在原图目录的 `toy3d/gen.py`；出完拷到 `theme/` 再跑 `tools/art/theme_art.py`。

### 第 121–200 关造型、蘑菇屋皮肤、卡片背景、机关图（2026-12-01，原图目录 batch1202）

下面是出图脚本里的提示词原样（`spr_*` 造型底图，`bg01–bg13` 卡片背景每张 16 块，`skin_*` 皮肤，`mech3` 机关图；一次一张）：

```python
END=" Original design, do not reference any existing game, brand or character. No text, no letters, no numbers, no watermark, no border. Use your image generation tool to draw ONE image in one go. Reply with only the saved file path."
SPR=""" LAYOUT: one square image, a strict grid of 4 columns and 4 rows = 16 equal cells, ONE figure per cell, in the order listed (left to right, top to bottom). Every figure is centered in its cell, fills about 82 percent of the cell, and never touches the cell borders or a neighbour. No grid lines, no labels.
STYLE (very important, they will be reduced to 20x20 pixel mosaics): extremely simple, chunky, bold cartoon figures seen straight from the FRONT (flat, no perspective), built from a few BIG flat colour areas. Perfectly FLAT fills: no outlines, no gradients, no shading, no highlights, no texture, no shadows. No thin lines and no tiny details: every part is thick and big (eyes are big dark dots). Each figure uses 3 to 5 colours and ONLY colours from this list: red #FF5A5F, orange #FF9A3C, yellow #FFD93D, lime #B4E04C, green #43C465, teal #2FCFC0, sky blue #54C6FF, blue #4A7DFF, lilac #CDB8FF, pink #FF8CC8, berry #C23A86, peach #FFC4A0, white #FFFFFF, grey #8C8C8C, dark navy #22222A. Neighbouring areas must have clearly different colours. Compact silhouettes (plump, rounded, no long thin parts).
BACKGROUND: one perfectly flat solid magenta #FF00FF everywhere; no magenta or purple inside the figures."""
BG=""" LAYOUT: one square image, a strict grid of 4 columns and 4 rows = 16 equal square tiles that touch each other exactly edge to edge (no gaps, no borders, no frames, no rounded corners), each tile one complete small background scene, all 16 clearly different from each other in place, light and colours. STYLE: soft, dreamy, cute 3D-rendered toy diorama backgrounds in clean pastel candy colours, gentle light, friendly, cozy; the middle of every tile is calm, open and pale (a toy stands in front of it later), details only near the edges and on the ground. No people, no animals, no characters, no objects in the middle."""
SKIN=""" It is a big mushroom house seen from the front, a soft sewn plush toy of short fleece and felt (our own art). Redraw it with exactly the same layout, the same silhouette size and position, the same open arched doorway at the same place and size with its warm glow, the same two round windows, the same image size and the same soft plush fleece material; only the colours and the decoration change: """
MAG=" Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out): no gradient, no floor, no cast shadow, no glow, and no magenta inside the object."
J={}
def sp(n,t): J['spr_'+n]=('',f"A sheet of 16 cute figures: {t}"+SPR+END)
sp('a3',"1 raccoon face, 2 red panda face, 3 hamster face, 4 unicorn head, 5 zebra face, 6 hippo face, 7 rhino face, 8 camel face, 9 llama face, 10 toucan, 11 flamingo body round, 12 parrot, 13 rooster, 14 swan, 15 otter face, 16 beaver face.")
sp('a4',"1 baby dinosaur, 2 baby dragon face, 3 chameleon, 4 walrus face, 5 seal, 6 polar bear face, 7 deer face with antlers, 8 goat face, 9 kangaroo face, 10 bat, 11 squirrel with a big tail, 12 caterpillar, 13 moth, 14 stingray, 15 squid, 16 goldfish in a round bowl.")
sp('f3',"1 peach fruit, 2 kiwi slice, 3 coconut half, 4 mango, 5 dragon fruit half, 6 pumpkin, 7 eggplant in berry colour, 8 broccoli, 9 bell pepper, 10 tomato, 11 onion, 12 potato with a face, 13 pea pod, 14 chili pepper, 15 acorn, 16 macaron.")
sp('t3',"1 teddy rocking horse, 2 wooden drum, 3 trumpet chunky, 4 piano keys block, 5 alarm clock, 6 backpack, 7 rain boot, 8 sneaker, 9 winter hat with pompom, 10 mitten, 11 scarf snowball, 12 cupcake stand replaced by a birthday hat, 13 trophy cup, 14 gold medal, 15 magnet, 16 piggy bank.")
sp('v3',"1 tractor, 2 fire truck, 3 police car, 4 helicopter, 5 tram, 6 scooter, 7 ice cream truck, 8 lighthouse, 9 windmill, 10 castle, 11 tent, 12 igloo, 13 telescope chunky, 14 planet with a ring, 15 rainbow with clouds, 16 snow globe.")
for i,t in enumerate(["flower meadows, spring gardens, orchards, flower fields","seaside beaches, lagoons, harbours, islands","forests, forest clearings, bamboo groves, autumn woods","sky scenes with clouds, sunrise, sunset, rainbows, floating islands","little villages, cobbled streets, rooftops, market squares","night scenes with stars, moons, lanterns, fireflies, northern lights","winter scenes with snow hills, frozen lakes, snowy villages","outer space with pastel planets, nebulae, moon surfaces, space stations","candy lands with cookies, lollipops, cream hills, ice cream mountains","underwater scenes with corals, seaweed, bubbles, sunken arches","deserts, canyons, oases, savannas, red rock valleys","cozy rooms and playrooms, reading corners, kitchens, attics, windowsills","mountains, waterfalls, lakes, terraces, hot springs"]):
    J[f'bg{i+1:02d}']=('',f"A sheet of 16 small background scenes on the theme: {t}."+BG+END)
for n,t in {
'sakura':"a soft sakura pink cap with white cherry blossoms instead of the dots, pale cream body, rose door frame, little pink blossoms at the foot",
'starry':"a deep blue night-sky cap with golden felt stars and a little moon instead of the dots, light lavender body, silver door frame, tiny glowing stars at the foot",
'winter':"a cap covered with thick fluffy white snow over ice blue, small icicles at its rim, white body, red and white striped door frame, a tiny green fir wreath above the door, snow mounds at the foot",
'pumpkin':"a ribbed orange pumpkin cap with a green stem on top instead of the dots, warm cream body, brown-orange door frame, small pumpkins and autumn leaves at the foot",
'candy':"a cap like a swirl of pink and white whipped cream with colourful candy sprinkles instead of the dots, vanilla body like a cake, chocolate-caramel door frame, lollipops and gumdrops at the foot",
'ocean':"a turquoise cap with pearly shell shapes instead of the dots, sand coloured body, coral door frame, starfish and little corals at the foot",
'rainbow':"a cap with soft rainbow stripes and white fleece cloud tufts along the rim instead of the dots, white body, golden door frame, little white clouds at the foot",
'royal':"a royal purple cap with golden crown ornaments and gold trim instead of the dots, ivory body, shining golden door frame, a golden crown on the very top, red roses at the foot",
}.items(): J['skin_'+n]=('home_top_ref.png',SKIN+t+"."+MAG+END)
J['mech3']=('',"""A sheet of separate game props, square image, strict grid of 3 columns and 2 rows, one prop centered per cell, each fills about 75 percent of its cell, seen straight from the front. RENDER STYLE: high-end 3D render of a chunky soft matte TOY with full volume, clear form shading from the upper left, bright fresh colours. Props in order: 1 a round draped cloth cover in clear bright violet #8F6BFF with white polka dots and one big cream-white question mark in the middle, smooth clean folds; 2 a blob of soft mud-clay in caramel honey colour with a little splash; 3 a rolled bamboo blind with a hanging bead; 4 a thick square sheet of pale blue clear glass with two bright diagonal streaks; 5 a bright golden acorn fruit; 6 a wooden crate-cube split diagonally in two colours (coral red and sky blue)."""+MAG+END)
```

### batch1203：充值图标（2026-12-01，主页右边的充值入口）

附图是我们自己的金币图标（`icon_ref.png`）。成品 `resources/ui/icon/entry_store.png`（`docs/13`）。

```
The attached image shows the icon style of our own game (smooth glossy rounded cartoon icon). Draw ONE new icon in the same style, seen from the front: a chunky open turquoise coin purse / pouch overflowing with big shiny golden coins (plain coins, no symbols), with one bright golden sparkle on top. Compact, filling 88 percent of the square canvas, readable when very small. Background: one perfectly flat solid magenta #FF00FF everywhere (keyed out): no floor, no shadow, no glow, no magenta in the object. Square image. Original design. No text, no letters, no numbers, no watermark, no border.
```

## 皮肤（2026-12-02，原图 `batch1204/`，`python3 tools/art/skin_art.py` 抠图对齐）

### skin_<名字> · 顶上的房子（带 `home_top` 版式参考）

```
The attached image is the layout reference: a small house seen from the front, a soft sewn plush toy of short fleece and felt (our own art). Draw a DIFFERENT house, NOT a mushroom, in the same soft plush felt-and-fleece material and the same clean bright look. Keep exactly: the same image size; the house centered, standing on the same ground line; the same overall width and height (its top may be lower, never higher; never wider); the same open arched doorway at the very same place and the same size with its warm glow and a small step in front. Everything else is a new building: <形状>. Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out): no gradient, no floor, no cast shadow, no glow around it, and no magenta or purple-pink inside the object. Original design, do not reference any existing game, brand or character. No text, no letters, no numbers, no watermark, no border, no people, no animals. Use your image generation tool to draw ONE image in one go. Reply with only the saved file path.
```

| 名字 | 形状 |
|---|---|
| strawberry | a plump red strawberry house: the whole body is a strawberry with cream felt seeds, a green leafy crown as the roof, two round windows, little white flowers at the foot |
| acorn | an acorn house: a knitted brown acorn cap as the roof with a short stem, a smooth golden-caramel body, two round windows, oak leaves and tiny acorns at the foot |
| igloo | an igloo: a wide white-and-ice-blue dome of plump felt snow bricks, two round windows, small icicles, snow mounds and a tiny blue flag at the foot |
| watermelon | a watermelon house: a half watermelon dome with striped green rind as the roof, the red flesh body with dark felt seeds, two round windows, small watermelon slices at the foot |
| snail | a spiral shell house: a big round spiral seashell in cream, peach and mint stripes as the roof, a sand coloured body, two round windows, pebbles and grass at the foot |
| stump | a tree stump house: a thick warm brown bark stump with a small leafy green tree-top roof and a tiny round balcony, two round windows, ferns and red berries at the foot |
| cactus | a cactus house: a plump round green cactus with soft white felt stitches and two short arms, an orange flower on top, two round windows, sand and small stones at the foot |
| tent | a cozy camping tent house: a round yellow and white striped canvas tent with a wooden pole top and bunting flags, two round windows, a little campfire and a log at the foot |
| gift | a gift box house: a square turquoise felt gift box body with a big red ribbon and a huge red bow as the roof, two round windows, small wrapped presents at the foot |
| nest | a woven basket house: a round wicker basket body in honey brown weave with a thatched straw dome roof, two round windows, green leaves and little white eggs at the foot |
| boot | a boot house: one big red felt boot with a white fleece cuff and yellow laces, a little chimney on top, two round windows, grass tufts and daisies at the foot |
| teapot | a teapot house: a round white and sky blue porcelain-like felt teapot with a short spout on the right and a handle on the left, the lid with a knob as the roof, two round windows, tea cups at the foot |
| book | a storybook house: an open green book standing like a gabled roof over a cream body of stacked colourful books, two round windows, a golden bookmark ribbon, pencils and paper stars at the foot |
| cake | a birthday cake house: a three-tier round cake with strawberry cream drips, cherries and one lit candle on top, vanilla body, two round windows, macarons and berries at the foot |
| lantern | a festive lantern house: a big round red felt paper-lantern body with golden ribs, a golden curved little roof with tassels, two round windows, small glowing lanterns and peach blossoms at the foot |
| windmill | a windmill house: a round white tower with a blue dome roof and four soft cream sails in front of the roof (above the door, kept inside the silhouette), two round windows, colourful tulips at the foot |
| castle | a fairy castle: a cream stone castle with two short round side towers with blue cone roofs, a bigger middle tower, golden flags, two arched windows, rose bushes at the foot |
| carousel | a carousel house: a round carousel with a red and gold striped tent roof with scalloped trim, gold poles, warm light bulbs along the rim, a golden star on top, cream walls with two round windows, colourful balloons at the foot |
| ufo | a friendly flying saucer house that has landed: a teal and silver round saucer body with a clear pale-blue dome on top, a ring of yellow lights, two round windows, small planets and stars at the foot |
| crystal | a crystal palace: a cluster of big clear aqua and sky-blue crystal spires with soft sparkling facets as the roof, a pearly white body, silver door frame, two round windows, small glowing crystals at the foot |
| moon | a moon palace: a big golden crescent moon hugging a deep-blue dome with twinkling golden stars, an ivory body with gold trim, two round windows, fluffy white clouds at the foot |

### block_<名字> · 下面的方块（带去色方块参考；2026-12-04 的哑光版，已被下面的糖果版换掉）

```
The attached image is the layout reference: a grey-white chunky toy block seen from the front with a small dark oval hole on its top, where little birds come out (our own art, it is tinted to any colour in code). Draw a DIFFERENT container in exactly the same place, the same overall width and height and the same image size, also seen straight from the front. It must be COMPLETELY neutral light grey-white (pure greys only, no hue at all, about as light as the reference, gentle soft form shading from the upper left), matte soft toy look, thick and simple, readable at 100 pixels; keep the small dark oval opening at the top; the big front middle area must stay smooth, plain and empty (a number is written there). The container: <形状>. Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out): no gradient, no floor, no cast shadow, no glow around it, and no magenta or purple-pink inside the object. Original design, do not reference any existing game, brand or character. No text, no letters, no numbers, no watermark, no border, no people, no animals. Use your image generation tool to draw ONE image in one go. Reply with only the saved file path.
```

| 名字 | 形状 |
|---|---|
| gift | a gift box: a softly rounded cube with a ribbon band only near the left and right edges and a small flat bow at the top around the hole |
| barrel | a round wooden-style barrel with two plain hoops near the top and the bottom, gently bulging sides |
| cup | a wide tea cup with a rounded bottom and a small handle on the right side |
| pot | a flower pot: a thick rim at the top, the body narrowing a little towards the bottom |
| jelly | a wobbly jelly dome-cube with very round corners, a glossy soft highlight at the upper left and a scalloped bottom edge |
| egg | a big plump egg-shaped pod standing upright with a flat bottom, a zigzag cracked rim around the hole at the top |
| cloud | a puffy fleece cloud cushion: a chunky cushion whose outline is made of five or six big round puffs |
| gem | a chunky cut gem block with a few big soft facets only along the edges, flat smooth front |
| crown | a crown block: a rounded cube whose top edge has five short rounded crown points around the hole and three small round studs along the bottom edge |

### block_<名字> · 方块皮肤改糖果釉面（2026-12-05）

主人：盒子的皮肤都做完。九张皮肤和默认方块（下一节的 `theme/block`）一套釉面，灰的分段一样，代码里共用一个材质（白高光、顶面比原色浅）。每张带一张参考图：左边是上一版哑光皮肤（只取形状），右边是新的糖果方块（只取材质和灰度）。原图 `theme/block_<名字>.png`，`tools/art/theme_art.py` 的 `block_skins()` 处理。`__SHAPE__` 换成上面表里的形状（barrel 去掉 wooden-style，jelly 去掉 glossy soft highlight 那半句，cloud 去掉 fleece——材质统一由提示词定）。

```
The attached image shows two pieces of our own art side by side on magenta. LEFT: a game container in the shape of __SHAPE__, colourless grey-white, matte. RIGHT: our new glossy candy cube, colourless grey.

Draw ONE container with EXACTLY the shape, proportions, view and details of the LEFT one (the same outline, the same parts, the same small dark oval hole on top where little birds come out), but with EXACTLY the material, light and grey levels of the RIGHT candy cube: a glossy glazed hard-candy / jelly surface with a wet polished look.
- COMPLETELY neutral grey, no hue at all (red = green = blue everywhere): the game multiplies it with a colour.
- The big front area is a calm MID-LIGHT GREY (about #B4B4B4), surfaces facing up are clearly lighter (about #D8D8D8), the lowest parts and the underside darker (about #8C8C8C), a thin lighter rim of bounced light along the very bottom.
- Crisp pure WHITE specular highlights like the right cube: a long soft streak following the upper edge, a short streak and a small dot near the upper left, a thin glint on the rim of the hole. Highlights clearly brighter than the body.
- The middle of the front must stay smooth, plain and empty, without highlights (a number is written there).
- The hole: dark grey inside (about #4A4A4A).
- Thick and simple, readable at 100 pixels. Straight front view, slightly from above, the same as the left one.
Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out): no gradient, no floor, no cast shadow, no glow around the object, and no magenta or purple-pink inside the object or reflected on it. Original design, do not reference any existing game, brand or character. No text, no letters, no numbers, no face, no watermark, no border. Square image 1024x1024, the object centred and filling about 80% of the width.
Use your image generation tool to draw ONE image in one go. Reply with only the saved file path.
```

### theme/block、theme/slot · 排队的方块、工作位的底盘改糖果质感（2026-12-05）

主人：下面这一块整体不搭，方块没有一点立体感，改糖果风或毛绒风，我定。定糖果风：亮面高光在一百像素宽的小图上立体感最清楚，数字写在光滑面上也好认；毛绒的那版（12-01）去了色以后明暗太浅，染出来是平的。两样一套釉面：方块无色（代码染九种颜色），底盘奶白。原图 `theme/block.png`、`theme/slot.png`（出图时同一张里还画了一个道具栏的格子，主人说道具栏是底座的、不改，没用），`tools/art/theme_art.py` 的 `block()`、`slot()` 处理。

产出：`home_queue`、`home_hatch`；参考图：上一版 `home_queue.png`（只取版式）

> The attached image is only the LAYOUT reference (our own art): a chunky toy block seen from the front and slightly from above, with a small dark oval hole in the middle of its top face, where little birds come out. The game multiplies the block with a colour, so it must be colourless.
>
> Draw ONE chunky CANDY CUBE in the same place, the same overall proportions (a little wider than tall) and the same view, but truly three-dimensional and delicious: a glossy glazed jelly / hard-candy cube, like a big gummy sweet with a wet polished surface.
> - View: straight from the front, the camera clearly above it, so the TOP FACE is visible as a band about one quarter of the total height; no side face visible; symmetric left to right.
> - Shape: a plump cube with generous rounded edges and rounded corners, thick and simple, readable at 100 pixels.
> - Colour: COMPLETELY neutral grey, no hue at all (red = green = blue everywhere). The big front face is a calm MID-LIGHT GREY (about #B4B4B4), the top face is clearly lighter (about #D8D8D8), the lowest part of the front and the rounded bottom edge are darker (about #8C8C8C), with a thin lighter rim of bounced light along the very bottom, like translucent jelly.
> - Gloss: pure WHITE specular highlights: one long soft curved streak that follows the rounded upper edge of the front face, a short bright streak plus a small dot near the upper left corner, and a thin white glint along the rim of the hole. Highlights must be crisp and bright white, clearly brighter than the body.
> - The middle of the front face must stay smooth, plain and empty, without highlights (a number is written there).
> - The hole: a small oval opening in the centre of the top face, dark grey inside (about #4A4A4A), with a slightly raised rounded lip.
>
> Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out): no gradient, no floor, no cast shadow, no glow around the object, and no magenta or purple-pink inside the object or reflected on it. Original design, do not reference any existing game, brand or character. No text, no letters, no numbers, no face, no watermark, no border. Square image 1024x1024, the cube centred and filling about 80% of the width. Use your image generation tool to draw ONE image in one go. Reply with only the saved file path.

产出：`slot`（图里第 2 样格子不用）；参考图：上一版 `slot.png`（品红底）

> The attached image is our own art: an oval tray seen from the front and slightly from above (a game piece stands on it). Draw TWO separate objects in one image, both in exactly the same material and light, one above the other, well apart, not touching:
>
> 1 (upper half) THE TRAY: the same oval tray with the same view, the same proportions (about twice as wide as tall) and the same thick rounded rim, but change the material and colour: a glossy glazed CANDY DISH, like white chocolate or milky hard candy with a wet polished surface. Colour: creamy milk-white (#FFF6E6) rim, the flat inner well a little deeper warm cream (#F3E2C4) so that an object standing on it reads clearly, the outer underside of the rim shaded soft caramel (#D9A566). Crisp pure white specular streaks along the rim, a soft broad sheen on the well. Plump, thick, simple, readable at 100 pixels wide.
>
> 2 (lower half) A TILE: a rounded-square candy tile seen straight from the front and very slightly from above, like a big flat glossy sweet or a soft key cap: about as wide as it is tall, generously rounded corners, a flat creamy milk-white (#FFF6E6) top surface that is smooth, plain and EMPTY (an icon is placed on it), a thick rounded edge, the lower lip shaded soft caramel (#D9A566), one crisp white highlight arc along the upper edge and a small white dot near the upper left corner. Same glaze as the tray.
>
> Soft studio light from the upper left, bright clear colours, no hard black outlines. Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out): no gradient, no floor, no cast shadow, no glow around the objects, and no magenta or purple-pink inside the objects or reflected on them. Original design, do not reference any existing game, brand or character. No text, no letters, no numbers, no face, no watermark, no border. Square image 1024x1024; the tray about 85% of the image width, the tile about 45% of the image width, both centred horizontally. Use your image generation tool to draw ONE image in one go. Reply with only the saved file path.
