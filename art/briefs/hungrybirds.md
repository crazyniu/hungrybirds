# Hungry Birds 插画的出图需求

流程见 `docs/03` 第 5 节；切图、缩放、拆染色层由 `tools/art/play_art.py` 做，每个成品的尺寸和用法见 `docs/13`。
每张图由 Codex 整张画（不拼贴），附我们自己的图当参考（三张概念图的缩小版在 `docs/ux/ref/`）。原图存 `art/raw/hungrybirds/<名字>.png`，不进仓库；名字带 `v1/` 的是第一批就合格、直接沿用的原图。

每条需求后面都接「风格」和「出图」两段，要抠图的中间再接「底色」一段：

> **风格**：Style: cute casual mobile game illustration, vector-like, soft flat shading in two or three tones, plump rounded shapes, no outlines, clean crisp edges, bright and cheerful, light colors, exactly the same look as the attached concept images (they are our own art, use them as the style reference). Original design, do not reference any existing game, brand or character. No text, no letters, no numbers, no watermark, no logo.
>
> **底色**：Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out), no gradient, no floor, no cast shadow on the background, no glow around objects, no magenta or pink inside the objects.
>
> **出图**：Use your image generation tool to draw ONE image. Do not composite from parts, draw the whole picture in one go. Save it as a PNG. Reply with only the saved file path.

**不要**：任何现有游戏的画面、角色、图标，任何现成品牌；文字、水印；暗色调。

要染色的部分画成不带颜色的浅灰（底 `#E6E6E6`、暗 `#C4C4C4`、高光白），游戏里乘颜色。

## 一、局内

### bird_frames · 飞行小鸟六帧

产出：`play/birds.png`；参考图：概念图（局内）、概念图（主页）

> A game SPRITE SHEET of ONE tiny chubby titmouse (a little tit bird) flying to the RIGHT, strict side view, drawn six times. Shape: the big head and the plump body form one single round ball without a neck, the head is clearly the larger part; one big round black eye with one small white highlight; a tiny short pointed orange beak, closed; a very short rounded stubby wing; a very short stubby tail; two short thin orange legs hanging straight DOWN from the middle of the belly, close together side by side, each ending in a small open three-toed orange claw ready to grip something; the claws are the lowest point of the bird and sit exactly below the center of the body. The whole plumage is plain light neutral grey to white with no hue at all (base #E6E6E6, shade #C4C4C4, highlight #FFFFFF; a soft darker shade along the belly and on the wing so the ball looks plump, and a white round cheek patch around the eye that gives it the tit look) because it will be tinted in the game. Only beak, legs and claws are orange (#F59A23), only the eye is black.
> Layout: landscape image 1536x1024, a grid of 3 columns and 2 rows, six equal cells of 512x512. In every cell the head, face, body, tail, legs and claws are exactly the same drawing at exactly the same place inside the cell; ONLY the near wing changes. The wing is attached at one fixed shoulder point in the middle of the upper body and flaps: cell 1 wing raised fully up; cell 2 wing half raised, pointing up and back; cell 3 wing level, pointing straight back; cell 4 wing half lowered; cell 5 wing fully lowered beside the belly; cell 6 wing level and slightly folded, on its way up again. The wing is so short that it never covers the legs, the claws or the face. The bird is about 350 px wide inside its 512 px cell and centered; the birds do not touch each other or the cell borders.

### peek · 门洞里探头、打盹的小鸟

产出：`play/peek、peek_tint、peek_doze、peek_doze_tint`；参考图：概念图（局内）、概念图（主页）

> TWO poses of the same tiny chubby titmouse (a little tit bird) in FRONT view, side by side, far apart, at the same scale, perfectly symmetrical. LEFT pose, awake: the bird leans out of a round hole, only its big round head, the chest and the two small rounded wing tips resting in front like on a window sill; the bottom is cut by one perfectly straight horizontal line; big round black eyes with one white highlight each, a tiny orange beak slightly open in a happy smile, one little tuft of two feathers on top of the head. RIGHT pose, dozing: the same bird has slid down, only the upper half of the same head with the tuft shows above the same straight horizontal bottom line, eyes closed as two short dark downward curved lines, no wings, no beak visible or only its upper tip. Both poses stand on the same invisible bottom line. The whole plumage is plain light neutral grey to white with no hue at all (base #E6E6E6, shade #C4C4C4, highlight #FFFFFF, a white round cheek patch on each side) because it will be tinted in the game; only the beak is orange, only the eyes are black. Landscape image 1536x1024; the left pose is about 560 px wide and 460 px high.

### house_wood2 · 枝头上的木屋

产出：`play/house、house_roof`；参考图：house_wood（上一版原图）

> Redraw the attached birdhouse game object: the same wooden front with vertical planks, the same plain light neutral grey-white pitched roof with a thick rounded edge, the same round dark-brown entrance hole with a thin wooden rim, the same proportions, front view, orthographic, perfectly symmetrical, with one change: the round hole sits HIGHER, tucked right up under the roof peak. The object is 955 px wide and 1058 px high in a square image 1254x1254; the hole has an outer diameter (with rim) of 400 px, its center is in the horizontal middle and 497 px below the top of the roof, so the top of the rim is only about 100 px below the inner corner of the roof and there is a large empty plank area (about 360 px high) between the hole and the bottom edge. The hole is inside plain, fully dark brown. The roof has no hue at all (base #E6E6E6, shade #C4C4C4, highlight #FFFFFF). The bottom edge of the house is a clean straight horizontal line. No name plate, no sign, no perch, no nails, no branch, no leaves.

### flat2 · 队列里的单色小屋

产出：`play/flat、flat_edge`；参考图：flat（上一版原图）

> Redraw the attached toy-like birdhouse game piece, the same soft smooth plastic look, the same plain neutral greys (no hue at all), front view, perfectly symmetrical, with a WIDER, flatter shape: total width 1128 px, total height 1028 px in a square image 1254x1254 (aspect 1.097). The wide pitched roof with its thick rounded edge spans the full width and is a little flatter than in the attached image; the wall is 80 percent as wide as the roof with generously rounded bottom corners and a thick darker lip along the bottom edge; one SMALL round dark-grey entrance hole right under the roof peak (diameter 190 px, center 411 px below the top of the roof); everything below the hole down to the lip is one large empty flat surface. Wall #E6E6E6, roof #F8F8F8, roof underside and bottom lip #BDBDBD, hole #6E6E6E. No twig, no leaves, no plate, nothing else.

### plate · 木屋数字牌

产出：`play/plate、plate_gray`；参考图：概念图（局内）

> ONE single game element, centered, front view: an empty rounded dark-brown wooden name plate in landscape format with the exact aspect ratio 7:4 (1120 px wide, 640 px high) in an image 1536x1024, plump rounded corners (radius about 130 px), a slightly lighter upper edge, a darker lip along the bottom, the whole middle is one plain even warm dark brown area (#6F3B17) with only a hint of two wood-grain streaks; one small golden round nail at the middle of the left side and one at the middle of the right side, each about 60 px in diameter and close to the edge. Nothing else.

### plates · 备用枝细枝、屋落枝头的灰尘（这张里的牌子没用）

产出：`play/twig、puff`；参考图：概念图（局内）、概念图（主页）

> THREE separate small game elements, far apart, none touching, front view: (1) top left: an empty rounded dark-brown wooden name plate, landscape format 7:4, about 620 px wide, slightly lighter upper edge, a darker lip along the bottom, one tiny golden round nail on the left and one on the right, the whole middle is one plain even brown area; (2) bottom: ONE long thin perfectly straight horizontal wooden twig, about 1300 px long, constant thickness of about 60 px along its whole length, straight parallel top and bottom edges, smooth warm-brown bark with a lighter upper edge and a darker lower edge and no knots in the middle; at the left end a cluster of two big fresh-green leaves and at the right end a mirrored cluster of two leaves, the leaves stay within the outer 220 px of each end; (3) top right: a round small white puff of dust made of four or five soft plump blobs, about 360 px wide, plain white with very light neutral grey shade. Landscape image 1536x1024.

### branch_game3 · 枝头大树枝

产出：`play/branch`；参考图：branch_game2（上一版原图）、概念图（局内）

> Redraw the attached branch game element with a THINNER wooden limb: ONE long horizontal wooden branch that spans the full width of the picture from the left border to the right border. The limb has a constant thickness of 84 px in a 1536 px wide picture (about 70 percent of the thickness on the attached image); its TOP EDGE is one straight horizontal line because birdhouses stand on it; the lower edge waves very slightly; warm chestnut-brown bark (top streak #E0A35A, middle #B8702F, lower edge #8A4A1C), two or three soft bark streaks; both ends are cut straight by the image border (the branch continues outside the screen). Near the far left end and near the far right end (only within the outer 13 percent of the width) grows a small twig upward with three big simple fresh-green leaves and a small twig downward with two leaves; the middle 74 percent has no leaves, no twigs and no knots. Landscape image 1536x1024 with the branch vertically centered; the leaves reach at most 160 px above the top edge and 100 px below the lower edge of the wood.

### nests · 鸟巢四个阶段

产出：`play/nest_0..3`；参考图：概念图（局内）、概念图（主页）

> Four versions of the same cozy woven bird nest (a round shallow bowl woven from light golden-brown twigs and straw, front view slightly from above, a soft cream lining), in a 2x2 grid, far apart, none touching; the nest is exactly the same drawing, same size, same shape and at the same place inside its cell in all four: (1) top left: empty; (2) top right: one tiny fluffy turquoise baby bird sitting inside, sleeping with closed eyes; (3) bottom left: two fluffy baby birds (turquoise and sunny yellow) looking up with open hungry beaks; (4) bottom right: three fluffy baby birds (turquoise, sunny yellow and white) cheering with open beaks and happy closed eyes and tiny raised wings. The baby birds are round, friendly and cute with tiny tufts, small orange beaks; no red bird, no eyebrows. Square image 1254x1254, every nest about 430 px wide.

### cage_* · 顶部正中的鸟笼，六套皮肤

产出：`play/cage/<皮肤>_0..3、_thumb`；参考图：第一张是定位稿（`tools/art/cage_layout.py` 写的 `cage_layout.png`），第二张是竹编笼的上一版原图，第三张（竹编以外的）是皮肤概念图。六套的需求 = 下面的「共同」+ 各自的「主题」+「风格」+「底色」+ 出图；原图存 `cage_<皮肤>.png`。

> **共同**：Paint ONE finished game object for our own original casual mobile game: an open decorative birdcage, an empty friendly little home for birds, front view, orthographic, square image 1254x1254. The FIRST attached picture is the exact LAYOUT GUIDE drawn in flat colors: keep every part at exactly the same position, size and proportion as in the guide: the hanging ring at the top middle, the small knob under it, the low wide dome, the waist band, two vertical bars on each side, the very big arched doorway with its frame, the straight horizontal perch, the wide base, and the little arched lattice door that is swung WIDE OPEN on two hinges at the right, seen from the side. Everything except the open door is mirror-symmetrical about the vertical middle line. The doorway is empty and see-through, there is nothing inside it except the perch, no bars inside it and no bars behind it. All bars are at least 34 px thick. The SECOND attached picture shows how finished and plump the painting looks (our own art: thick toy-like rounded shapes, soft shading).
>
> （竹编以外的接一句）The THIRD attached picture is our own concept sheet; the cage of the same theme there shows the idea of the decoration (but not the layout, and without birds).
>
> **竹编 bamboo**：MATERIAL: light golden bamboo and braided straw exactly like in the second picture (#F2BE5C, highlight #FFE09A, shade #D9963A): five thick curved bamboo bars as the dome, a braided waist band, a braided round basket as the base; two small fresh green leaves beside the knob; warm-brown wooden perch; golden ring.
>
> **花藤 blossom**：THEME BLOSSOM: the bars, the five curved dome bars, the doorway frame and the open door are smooth plump fresh green vines (#7CC142, highlight #B5E36B, shade #4A9632), lightly twisted; pink cherry blossoms (#FFB3CE, shade #F58BB2, yellow centers) with small bright leaves grow in a garland over the whole dome (one big blossom in the middle under the knob, two on each side, some sticking out beyond the outline) and at both ends of the waist band; the base is a braided basket of green and light-brown vines with one big pink blossom in the middle and two smaller ones on the sides; golden ring; warm-brown wooden perch.
>
> **草莓 berry**：THEME BERRY: the dome is CLOSED and looks like the top of a juicy strawberry, bright red (#F4504A, highlight #FF8A7A, shade #D23434) with small golden seeds, with a green leaf cap (#6BBF3A) in the middle under the knob and a wavy lower rim in place of the waist band; one plump little strawberry with a green cap hangs at the left end and one at the right end of the waist; the bars, the doorway frame and the open door are smooth coral red (#FF6F61, highlight #FFA79B); the base is a round bright red bowl with golden seeds, decorated with three white daisies with yellow centers and small green leaves along its upper rim; golden ring; warm-brown wooden perch.
>
> **云朵 cloud**：THEME CLOUD: the bars, the doorway frame and the open door are smooth white tubes with light-blue shade (#FFFFFF, shade #B9D6F5) and a clear darker blue edge (#7FAFE6) all around, so that they stay visible on a white and on a pale-blue background; the waist band and the base are made of plump fluffy white clouds with light-blue swirls and the same clear blue lower edges; the dome is a low wide thick RAINBOW arc with five bands (coral red, orange, yellow, light green, sky blue) that rises from a fluffy cloud at the left end of the waist to a fluffy cloud at the right end, open below the rainbow; golden ring, golden knob; warm-brown wooden perch.
>
> **水晶 crystal**：THEME CRYSTAL: the bars, the doorway frame and the open door are smooth sky-blue ice rods (#8FD0FF, highlight #E6F7FF, shade #3E97DE) with crisp facets; the dome is CLOSED, made of big faceted ice-blue crystals with one diamond-shaped crystal in the middle in place of the knob, pointed crystals at both ends of the waist sticking out a little; the base is a row of chunky pointed faceted ice-blue crystals with one white snowflake in the middle and one smaller snowflake on each side; a clear darker blue edge (#2E86D0) all around keeps the silhouette visible on a white and on a pale-blue background; everything opaque, no background color showing through the ice; golden ring; warm-brown wooden perch.
>
> **皇家金笼 royal**：THEME ROYAL: the bars, the doorway frame and the open door are shining gold (#FFC93C, highlight #FFF1B0, shade #D98A14); the dome is CLOSED with red velvet panels (#DB3A50, highlight #F0677A) between five golden curved ribs; a small golden crown with rounded points and one red gem sits in the middle on top of the dome directly under the ring, in place of the knob; the waist band is an ornamental golden band with a red gem in the middle and a blue gem at each end; the base is a bowl of red velvet with golden scroll ornaments, a golden upper rim and one big red gem in the middle; golden ring; warm-brown wooden perch with small golden ends.
>
> **风格**：Style: cute casual mobile game illustration, vector-like, soft flat shading in two or three tones, plump rounded shapes, no black outlines, clean crisp edges, bright and cheerful, light colors. Original design, do not reference any existing game, brand or character. No text, no letters, no numbers, no watermark, no logo, no birds, no padlock, no chain.
>
> **底色**：Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out), also in every gap between the bars, in the ring and inside the open doorway, no gradient, no floor, no cast shadow on the background, no glow around the object, no magenta or purple-pink inside the object.

### cage_chicks · 鸟笼里的雏鸟

产出：`play/cage/<皮肤>_1..3` 里的雏鸟；参考图：nests（原来鸟巢的原图）

> SIX separate baby birds for a game, the very same three baby birds as in the attached picture of ours (turquoise, sunny yellow, white; the same round fluffy bodies, tiny head tufts, small orange beaks, eyes and wings, the same colors), but WITHOUT any nest: full round bodies, standing upright, seen from the front, with two small orange feet side by side at the bottom as if gripping a thin horizontal perch. A grid of 3 columns and 2 rows, six equal cells, far apart, none touching, the body of every bird has the same size and the feet are on the same line in each row. TOP ROW: (1) the turquoise bird asleep, closed eyes as two dark downward curved lines, beak closed; (2) the turquoise bird awake, looking up to the right with round black eyes and a wide open hungry beak, wings at the sides; (3) the yellow bird awake, looking up to the left with round black eyes and a wide open hungry beak, wings at the sides. BOTTOM ROW: cheering birds facing front with happy closed eyes (dark upward curved lines), wide open happy beaks and both tiny wings raised: (4) the turquoise bird; (5) the yellow bird; (6) the white bird. No eyebrows, no red bird. Landscape image 1536x1024, every bird about 330 px wide including wings and about 380 px high.

### cage_hook · 挂钩枝叶

产出：`play/cage/hook`；参考图：cage_hook 的上一版原图（先画一根细直枝，再单独改钩子）

> （第一步）Redraw the attached leafy twig hook (our own game object) with the same materials and colors but as a THIN long twig: one slim smooth warm-brown twig (highlight #D9A05B, middle #A86A34, shade #7A4420), only 85 px thick, perfectly straight and vertical in the horizontal middle of the picture (x 512), from the top border (it is cut by the top border) down to y 1290; there it bends into ONE small round hook: a small open loop of the same thin twig with an outer diameter of about 210 px like the letter U that opens to the right, the lowest point of the loop is at y 1500 exactly in the horizontal middle (x 512), the short rounded tip curls up on the right side and ends at y 1380. One big fresh bright green leaf grows on the left side of the straight twig and one on the right side, mirrored, each about 260 px long, between y 1030 and y 1260, pointing outward and slightly up. Nothing else. Portrait image 1024x1536, the object fills the full height.
>
> （第二步）Redraw the attached leafy twig hook (our own game object) with the same materials, colors, the same slim straight twig and the same pair of leaves; change only the hook at the lower end. The straight twig stays exactly in the horizontal middle of the picture (x 512) from the top border down to y 1250. Below that it becomes a round hook like the lower part of a question mark or a crane hook: the twig swings a little to the LEFT, then curves round in one smooth circular arc, its lowest point is exactly under the straight twig (x 512, y 1490), and the short rounded tip comes up on the RIGHT side and ends at y 1370, leaving a clear gap between the tip and the twig. The hook is a compact circle of about 250 px outer diameter centered on x 512, made of the same thin twig (85 px thick). Nothing else. Portrait image 1024x1536.

### icons_skill · 三个道具图标

产出：`icon/skill_slot、skill_glove、skill_clear`；参考图：概念图（局内）、上一版道具图标

> A set of three game ICONS in one consistent style (same light, same plumpness, soft shading), in one row, far apart, none touching, same visual size (each about 400 px). They will be shown on a WHITE tile, so every icon needs clear mid-tone colors and a soft darker edge, nothing may fade into white: (1) a short sturdy brown twig with two fresh green leaves and, at its lower right, a bold plus sign in solid leaf green (#3CC62B) with a darker green lip (#268F1B); (2) a friendly cartoon work glove, open right hand with four plump fingers, in sunny warm yellow (#FFC93C, shade #E59A14) with a turquoise cuff (#1FB6C9); (3) the head and shoulders of a cute toucan facing right with a huge wide open orange beak (inside dark red with a soft tongue), navy-blue plumage, white throat, a big friendly eye. Landscape image 1536x1024.

### beak · 「大嘴」道具的演出

产出：`play/beak`；参考图：icons_skill

> A game SPRITE SHEET of ONE character, the cute toucan of the attached icon set (the bird with the huge orange beak, navy-blue plumage, white throat and white face patch, big friendly eye), now as a full figure FLYING to the RIGHT, strict side view, drawn three times. Landscape image 1536x1024, a grid of 2 columns and 2 rows, cells of 768x512: cell 1 (top left): the huge beak is opened extremely wide like a scoop (inside dark red with a soft tongue), near wing raised up; cell 2 (top right): the same bird, beak equally wide open, near wing swung down; cell 3 (bottom left): the beak is closed, the cheeks and throat are puffed out roundly because it has swallowed something big, happily closed eyes, satisfied smile, near wing half lowered; cell 4 (bottom right) stays completely empty background. In all three drawings the body, tail, head and little orange feet (tucked back) have the same size and the same place inside the cell; only the beak, the cheeks, the eye and the wing change. The bird is about 640 px wide and at most 450 px high inside its cell, centered; nothing touches the cell borders. Friendly and funny, never scary.

### glove · 「手套」道具的演出

产出：`play/glove`；参考图：icons_skill

> A game SPRITE SHEET of ONE object, the sunny-yellow work glove with the turquoise cuff of the attached icon set (same colors, same plump soft shading), hanging from above with the FINGERS POINTING STRAIGHT DOWN, seen from the back of the hand (palm facing away and down), drawn two times side by side: landscape image 1536x1024, two cells of 768x1024: left cell: the hand is wide open, the four plump fingers and the thumb are spread and slightly curved like a friendly grabber, ready to grab something below; right cell: the same hand has just closed, the fingers and the thumb are bent together at the bottom as if they hold the top of a small box (the box itself is not drawn), the closed finger tips meet in the horizontal middle of the cell. The cuff is at the top, its opening points up. In both drawings the cuff and the back of the hand have the same size and the same place inside the cell; only the fingers change. The glove is about 600 px wide and 860 px high in its cell; nothing touches the cell borders.

### bg_game3 · 局内背景（不抠底）

产出：`bg/chapter_1.jpg`；参考图：概念图（主页）、概念图（局内）

> Portrait background illustration, 2:3 ratio (1024x1536), for the IN-GAME screen of a casual puzzle game: a sunlit early-morning forest seen from a clearing, very bright and airy. Large soft shapes only. Top: light sky blue (#9BE2FF) with pale golden-white morning light entering from the upper left as a broad soft glow and four wide very soft sunbeams; far in the background, between 40 and 62 percent of the height, a hazy forest line of round tree crowns in pale aqua (#BDEBE6) that is taller at the left and right edges and sinks to almost nothing in the middle; below it an empty, smooth, pale aqua-mint glade (#CBF3E9 to #BFEFD6). At the left and right edge (each side at most 11 percent of the width) a few soft light-green leaves and tree trunks in pale tones; at the very bottom (lowest 10 percent) fresh light-green rounded bushes with a taller bush in each corner. The whole central area (74 percent of the width, from top to bottom) is smooth, calm, empty and low contrast because a colorful 3D model, colorful birdhouses and buttons are placed on top of it. High-key and cheerful: no dark tone anywhere, no grey. No characters, no birds, no sun disc, no path, no flowers, no UI.

### v1/bits · 手指、转动箭头、羽毛（细枝没用）

产出：`play/finger、arrow、feather`；参考图：概念图（局内）、概念图（主页）

> A set of FOUR separate small game elements in one row, far apart, none touching: (1) a thin horizontal wooden twig, long and slim, straight, with one small green leaf at each end; (2) a pointing cartoon hand glove in white with a turquoise cuff, index finger pointing up-left, for tutorials; (3) a curved arrow in white with a soft turquoise edge, an arc of about 120 degrees bending to the right with a clear arrow head; (4) a small fluffy white feather. Landscape image 1536x1024.

## 二、主页和弹窗

### mascot_nowing · 吉祥物：没有近处翅膀的整只

产出：`mascot/body、head、lid_a、lid_b`；参考图：概念图里的翠鸟、mascot_moods

> ONE single character, full figure, centered: our mascot, a chubby cute kingfisher chick, the bird on the first attached image (our own concept art) but drawn WITHOUT its wing (the wing will be a separate puppet piece): standing upright, three-quarter view facing RIGHT, head and body are one plump egg-shaped mass without a neck. The complete left half of the body is the plain flat bright turquoise back (#14BCCB), smooth and empty where the wing was, with no wing, no feather lines and no shade; the throat and belly are plain warm orange (#FF9A1C), beginning right under the beak and filling the right half of the body, with a soft darker orange shade only along the lower edge of the belly; two very big round friendly eyes (white eyeball, tall black pupil, one white highlight, a soft darker turquoise shade above each eye), a long dark-slate beak pointing right and slightly up, opened in a happy smile with a pink tongue; a short darker turquoise tail at the lower left; two small rounded orange feet at the bottom. The area of the neck (between the eyes and the lower half of the body) is completely flat: plain turquoise on the left, plain orange on the right, no shading, no line. Without the branch and without any background scenery. The bird is about 900 px high. Square image 1254x1254.

### mascot_wing · 吉祥物：近处的翅膀、闭着的眼睛

产出：`mascot/wing、lid_a、lid_b`；参考图：概念图里的翠鸟、mascot_moods

> TWO separate puppet pieces of our mascot, the kingfisher chick on the attached images, far apart, not touching: (1) left: the near WING alone, folded, exactly like the wing on the first attached image: a plump rounded shoulder at the upper right, the wing points down-left, darker turquoise (#0A9DB0) with a second, even darker turquoise layer (#077E90) of feathers below, three soft rounded feather tips at the lower left, smooth complete outline all around; about 620 px wide; (2) right: two EYELIDS side by side: two plain flat turquoise ovals (#14BCCB), a little taller than wide, each with one simple thick dark downward-curved happy closed-eye line in its lower third; about 260 px wide each. Clean edges, no rim, no outline. Landscape image 1536x1024.

### v1/mascot_moods · 吉祥物四种表情

产出：`mascot/happy、worried、sad、point`；参考图：概念图（局内）、概念图（主页）

> A character sheet of our mascot, a chubby cute kingfisher chick (turquoise-blue back and head #1FB6C9, warm orange belly, long dark-slate beak, big friendly round eyes, small orange feet), the same bird as on the attached concept images. Four full-body poses in a 2x2 grid, far apart from each other, none touching, all at the same scale: top left HAPPY: both wings raised high, eyes closed in a joyful smile, beak open; top right WORRIED: wings held to the cheeks, eyebrows up, small open beak, one light-blue sweat drop; bottom left SAD: head hanging a little, wings down, droopy eyelids, one small tear, still cute; bottom right POINTING: cheerful, looking at the viewer, one wing pointing up to the left. Square image 1536x1536.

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

### v1/icons_skill · 头像（这张里的道具图标没用）

产出：`icon/avatar`；参考图：概念图（局内）、概念图（主页）

> A set of four game ICONS in one consistent style (same light, same plumpness, flat soft shading, no outlines), in one row, far apart, none touching, same visual size: (1) a short brown twig with two fresh green leaves and a bold white plus sign at its lower right (the plus has a thin turquoise edge so it reads on light tiles); (2) a friendly white cartoon glove, open hand, with a turquoise cuff; (3) the head of a cute toucan with a huge orange open beak; (4) a cute round portrait of our mascot kingfisher chick: turquoise head, orange breast, long dark beak, big eyes, only head and shoulders. Landscape image 1536x1024.

## 三、加载页、图标、章节背景、艺术字

### boot_bg3 · 加载页背景第一步：构图（这一步的方块颜色不对，被下一步改掉）（不抠底）

产出：`(构图)`；参考图：boot_bg2（上一版原图）

> Portrait LOADING SCREEN key art, 9:16 portrait (1024x1820 or the closest tall format), same scenery, characters and look as the attached picture (our own art): a bright sunny early-morning forest clearing with fresh greens, light sky blue and mint, golden morning light from the upper right. COMPOSITION (very important): the wide band between 25 and 76 percent of the height is completely calm and empty: open light-blue sky with very soft wide sunbeams fading into a hazy pale forest line, no object, no bird, no leaf there, because the game logo and a progress bar are placed on it. In the top quarter four tiny round chubby birds (red, yellow, turquoise, purple) with short raised wings and happy closed eyes fly in a loose arc from left to right, each carrying ONE soft cube (white, red, yellow, orange) with its two feet: the two short orange legs point straight down and the claws grip the top of the cube that hangs directly below the body; a few fresh leaves in the upper left corner. In the bottom quarter: at the lower left our kingfisher chick (turquoise back, orange belly, long dark beak, big eyes) stands on a short branch that comes in from the left edge and looks up happily to the right; at the lower right a sunny grassy mound with a neat heap of glossy soft cubes (red, white, yellow, purple, lime) and one tiny yellow bird sitting on top; bright meadow and soft bushes in the corners. No UI, no buttons, no text, no logo.

### boot_bg4 · 加载页背景第二步：方块改成和小鸟同色（不抠底）

产出：`(中间稿)`；参考图：boot_bg3

> Redraw the attached portrait illustration exactly as it is: same composition, same sky, sun and light rays, same leaves in the top left corner, same kingfisher on its branch in the lower left corner, same meadow, flowers, distant trees and bushes, same pile of cubes with the small yellow chick in the lower right corner, same colors, same positions and sizes, same empty sky in the middle. Change ONLY the four cubes carried by the four small birds flying in the sky: every one of these four birds must carry one cube of exactly its own color. The red bird carries a red cube, the yellow bird carries a yellow cube, the teal bird carries a teal cube, the purple bird carries a purple cube. Each cube hangs directly below the two feet of its bird, the same size as now. Nothing else changes.

### boot_bg5 · 加载页背景第三步：翠鸟往右挪，长屏不裁到（不抠底）

产出：`boot/bg.jpg`；参考图：boot_bg4

> Redraw the attached portrait illustration exactly as it is: same composition, same sky, sun and light rays, same leaves in the top left corner, the same four small flying birds each carrying a cube of its own color (red bird with red cube, yellow bird with yellow cube, teal bird with teal cube, purple bird with purple cube), same meadow, flowers, distant trees and bushes, same pile of cubes with the small yellow chick in the lower right corner, same colors, same empty sky in the middle. Change ONLY the kingfisher in the lower left: move the kingfisher together with its branch to the RIGHT by about 100 pixels, so that the whole kingfisher including its back, wing and tail is at least 150 pixels away from the left edge of the picture; the branch still comes in from the left edge and simply gets longer. Keep the kingfisher the same size and the same look. Keep also the red flying bird in the upper left at least 130 pixels away from the left edge. Nothing else changes.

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

### digits · 连击的数字和「×」（这张里的「连击」没用），要写字，整条照抄、不接上面三段

产出：`skin/j_dg_0..9、j_dg_x`；参考图：logo_b

> A lettering sprite sheet for a casual mobile game, landscape image 1536x1024, a grid of 4 columns and 3 rows (every cell 384x341), one element centered in each cell, none touching anything else. Row 1: the digits 0, 1, 2, 3. Row 2: the digits 4, 5, 6, 7. Row 3: the digit 8, the digit 9, a multiplication sign × (a plump diagonal cross), and the two simplified Chinese characters 连击 side by side as one word.
> All ten digits have exactly the same height, about 250 px, and stand on the same baseline in their row. The × is about 190 px high. The word 连击 is about 330 px wide and 200 px high, spelled correctly: 连 then 击, with every stroke clean and clearly readable.
> Colors: all faces sunny orange (#FF9A1C) with a lighter golden top (#FFC63A), the lip along the bottom darker orange (#D9680A).
> Lettering style: exactly the style of the word "Hungry" in the attached logo (our own art, use it as the style reference): chunky, plump, rounded, toy-like glyphs with soft flat shading in two or three tones, a lighter highlight area on the upper part, a darker lip of the same hue along the bottom, and a thick clean pure white edge around every element. Bright and cheerful, crisp clean edges. No black, no dark blue outline, no sparkles, no bubbles, no stars, no decoration, no watermark, nothing else in the picture. Original design, do not reference any existing game or brand.
> Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out), no gradient, no floor, no cast shadow on the background, no glow around objects, no magenta or pink inside the objects.
> Use your image generation tool to draw ONE image. Do not composite from parts, draw the whole picture in one go. Save it as a PNG. Reply with only the saved file path.

### combo_word · 「连击」，要写字，整条照抄、不接上面三段

产出：`skin/j_combo_word`；参考图：logo_b

> A lettering asset for a casual mobile game, square image 1254x1254, exactly one word centered on the canvas: the two simplified Chinese characters 连击 side by side (first 连, then 击), spelled correctly, every stroke clean and clearly readable even when the word is shown only 100 pixels wide.
> The characters are tall and narrow, tightly packed into one compact block: the whole word including its white edge is about 1100 px wide and 900 px high, so each character is about 540 px wide and 880 px high. Generous gaps between the strokes inside each character (the gaps show the darker orange lip or white), strokes of even thickness.
> Colors: all faces sunny orange (#FF9A1C) with a lighter golden top (#FFC63A), the lip along the bottom darker orange (#D9680A).
> Lettering style: exactly the style of the word "Hungry" in the attached logo (our own art, use it as the style reference): chunky, plump, rounded, toy-like glyphs with soft flat shading in two or three tones, a lighter highlight area on the upper part, a darker lip of the same hue along the bottom, and a thick clean pure white edge around the whole word. Bright and cheerful, crisp clean edges. No black, no dark blue outline, no sparkles, no bubbles, no stars, no decoration, no watermark, nothing else in the picture. Original design, do not reference any existing game or brand.
> Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out), no gradient, no floor, no cast shadow on the background, no glow around objects, no magenta or pink inside the objects.
> Use your image generation tool to draw ONE image. Do not composite from parts, draw the whole picture in one go. Save it as a PNG. Reply with only the saved file path.

### praise · 夸奖词，要写字，整条照抄、不接上面三段

产出：`skin/j_praise_1..4`；参考图：logo_b

> A lettering sprite sheet for a casual mobile game, landscape image 1536x1024, a grid of 2 columns and 2 rows (every cell 768x512), one short simplified Chinese word of praise centered in each cell, none touching anything else, spelled exactly as given, every stroke clean and clearly readable, each ending with a plump exclamation mark.
> Top left: 不错! in fresh turquoise (#22BFD8, lip #12869A). Top right: 漂亮! in golden amber (#FFB020, lip #D07C00). Bottom left: 太强了! in coral red (#F2553E, lip #B8331F). Bottom right: 无敌! in soft purple (#A066F5, lip #6B3CC4).
> Each word is one compact block on a gentle upward arc, the letters tightly packed, about 640 px wide and at most 330 px high; the word with four glyphs (太强了!) is a little less high than the others.
> Lettering style: exactly the style of the word "Hungry" in the attached logo (our own art, use it as the style reference): chunky, plump, rounded, toy-like glyphs with soft flat shading in two or three tones, a lighter highlight area on the upper part, a darker lip of the same hue along the bottom, and a thick clean pure white edge around every element. Bright and cheerful, crisp clean edges. No black, no dark blue outline, no sparkles, no bubbles, no stars, no decoration, no watermark, nothing else in the picture. Original design, do not reference any existing game or brand.
> Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out), no gradient, no floor, no cast shadow on the background, no glow around objects, no magenta or pink inside the objects.
> Use your image generation tool to draw ONE image. Do not composite from parts, draw the whole picture in one go. Save it as a PNG. Reply with only the saved file path.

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
