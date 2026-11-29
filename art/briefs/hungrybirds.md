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
