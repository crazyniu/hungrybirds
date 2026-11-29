# Hungry Birds 第一批插画（主页、局内）

流程见 `docs/03` 第 5 节。每张图由 Codex 整张画（不拼贴），附主页、局内两张概念图当风格参照；原图存 `art/raw/hungrybirds/<名字>.png`（不进仓库），`python3 tools/art/play_art.py` 抠图、切开、缩放、拆染色层，接着 `./run.sh art-compress`、`./run.sh meta`。

每条需求的末尾都接下面三段（透明底的多接「底色」那段）：

> **风格**：Style: cute casual mobile game illustration, vector-like, soft flat shading in two or three tones, plump rounded shapes, no outlines, clean crisp edges, bright and cheerful, light colors, exactly the same look as the attached concept images (they are our own art, use them as the style reference). Original design, do not reference any existing game, brand or character. No text, no letters, no numbers, no watermark, no logo.
>
> **底色**：Background: one perfectly flat solid magenta #FF00FF everywhere (it will be keyed out), no gradient, no floor, no cast shadow on the background, no glow around objects, no magenta or pink inside the objects.
>
> **出图**：Use your image generation tool to draw ONE image. Do not composite from parts, draw the whole picture in one go. Save it as a PNG. Reply with only the saved file path.

染色层：画面里「要染色」的部分一律画成不带颜色的浅灰（底 `#E6E6E6` 左右、暗部 `#C4C4C4`、高光白），脚本按饱和度把它拆成单独一层，游戏里乘颜色。

## bg_game · 局内背景（不要透明底）

产出：`client/assets/resources/ui/` 的 bg/chapter_1.jpg

> Portrait background illustration, 2:3 ratio (1024x1536), for the IN-GAME screen of a casual puzzle game. Very bright, calm, airy sky: soft sky blue (#A6E4FA) at the top, smoothly fading to pale mint (#D6F7F0) in the middle and almost white mint at the bottom third; three or four small soft white clouds only near the left and right edges in the upper half; along the very bottom edge (lowest 12%) a row of soft rounded light-green treetops and bushes, low contrast. The whole central area is empty, smooth and low contrast because a colorful 3D model and buttons are placed on top. High-key, nothing dark. No characters, no birds, no sun disc, no UI.

## bg_home · 主页背景（不要透明底）

产出：`client/assets/resources/ui/` 的 bg/home.jpg

> Portrait background illustration, 2:3 ratio (1024x1536), for the HOME screen of a casual puzzle game about little birds in a forest. A bright early-morning forest clearing seen straight on. Top 45%: very light sky, pale aqua (#C4F1F4) fading to warm cream (#FFF6DC) lower, a soft pale sun glow near the top right with gentle wide light rays. Middle: soft layered light-green tree silhouettes on the left and right sides and round bushes far away, hazy and low contrast. Bottom 42%: a gently rolling meadow in fresh light green (#CDEB9A to #A5DB74) with a few tiny white daisies, a few rounded bushes only in the two lower corners. Keep the central vertical band (about 65% of the width) calm, open and low contrast because characters and buttons will be placed there. Everything high-key and bright, no dark areas, nothing darker than a medium leaf green. No characters, no birds, no large foreground tree, no branch, no floating island, no UI.

## bird_frames · 飞行中的小鸟六帧（透明底）

产出：`client/assets/resources/ui/` 的 play/birds.png

> A game SPRITE SHEET of ONE tiny chubby titmouse-like bird flying to the RIGHT, side view: big round head and body in one ball shape, short wings, short tail, tiny round black eye with one small white highlight, small warm-orange beak, tiny orange feet. The whole plumage is plain light neutral grey to white (no hue at all: base #E9E9E9, shade #C9C9C9, highlight #FFFFFF) because it will be tinted to other colors in the game; only beak and feet are orange, the eye is black. Grid of 2 rows and 3 columns, six cells of equal size, the bird in exactly the same size, same position inside its cell, same head, same body and same face in every cell; ONLY the wings change, forming a smooth flapping cycle: frame 1 wings fully up, frame 2 wings half up, frame 3 wings level, frame 4 wings half down, frame 5 wings fully down, frame 6 wings level again on the way up. Feet tucked under the body, slightly open claws. The birds do not touch each other or the cell borders. Landscape image 1536x1024.

## house_wood · 枝头上的木屋（透明底）

产出：`client/assets/resources/ui/` 的 play/house.png、house_roof.png

> ONE single game object, centered, front view, orthographic and perfectly symmetrical: a wooden birdhouse. Light warm-wood front with four vertical planks, a big perfectly round dark-brown entrance hole in the upper half (diameter about 42% of the house width), under the hole a dark-brown wooden name plate (empty rounded rectangle, about 66% of the house width and 24% of the house height, with two tiny screws), a pitched roof with a thick rounded edge hanging over both sides. The roof is plain light neutral grey to white (base #E6E6E6, shade #C4C4C4, highlight #FAFAFA, no hue at all) because it will be tinted in the game. The bottom edge of the house is a clean straight horizontal line: no twig, no leaves, no branch, no stand, nothing else in the picture. Square image 1024x1024, the house fills about 80% of the height.

## houses · 队列里的单色小屋、门洞里探头的小鸟（左边那栋没用）（透明底）

产出：`client/assets/resources/ui/` 的 play/flat.png、flat_edge.png、peek.png、peek_tint.png

> Three separate game objects in one row, far apart, none touching, all front view, orthographic and symmetrical: (1) LEFT: a wooden birdhouse standing on a branch: light warm wood front with vertical planks, a big round dark entrance hole in the upper half, under it a dark-brown small wooden name plate (empty, a rounded rectangle about 60% of the house width), and a pitched roof with a thick rounded edge; the roof is plain light neutral grey to white (base #E6E6E6, shade #C4C4C4, no hue at all) because it will be tinted; (2) MIDDLE: a flat toy-like birdhouse icon in one single color, all plain light neutral grey (wall #E2E2E2, roof #F4F4F4, roof shade and bottom lip #BDBDBD, no hue at all, it will be tinted), rounded corners, pitched roof wider than the wall, one small round dark-grey entrance hole just under the roof, a large free flat area in the lower part for a number; (3) RIGHT: a tiny chubby bird peeking out, front view, only head and chest and the two small wing tips resting in front like on a window sill, plumage plain light neutral grey to white (no hue at all), black round eyes with white highlight, small warm-orange beak. Landscape image 1536x1024.

## branch_game · 枝头（透明底）

产出：`client/assets/resources/ui/` 的 play/branch.png

> A single game element: ONE long horizontal wooden branch spanning the full width of the picture from the left border to the right border, fairly straight with a slight natural wave, constant thickness (about 5% of the image width), smooth friendly warm-brown bark with two or three soft lighter streaks, both ends cut straight by the image border; near the left end and near the right end a small twig with three or four big simple fresh-green leaves; the middle 70% has no leaves and a smooth top side because birdhouses stand on it. Landscape image 1536x512 or 1536x1024 with the branch vertically centered.

## nests · 鸟巢四个阶段（透明底）

产出：`client/assets/resources/ui/` 的 play/nest_0..3.png

> Four versions of the same cozy woven bird nest (a round shallow bowl woven from light-brown twigs and straw, front view slightly from above), in a 2x2 grid, far apart, none touching, the nest exactly the same size and shape in all four: (1) empty with a soft cream lining; (2) one tiny fluffy turquoise baby bird sitting inside with closed eyes; (3) two fluffy baby birds (turquoise and yellow) with open hungry beaks; (4) three fluffy baby birds (turquoise, yellow, coral) cheering with open beaks and happy closed eyes. Square image 1536x1536.

## bits · 手指、转动箭头、羽毛（细枝没用）（透明底）

产出：`client/assets/resources/ui/` 的 play/finger.png、arrow.png、feather.png

> A set of FOUR separate small game elements in one row, far apart, none touching: (1) a thin horizontal wooden twig, long and slim, straight, with one small green leaf at each end; (2) a pointing cartoon hand glove in white with a turquoise cuff, index finger pointing up-left, for tutorials; (3) a curved arrow in white with a soft turquoise edge, an arc of about 120 degrees bending to the right with a clear arrow head; (4) a small fluffy white feather. Landscape image 1536x1024.

## mascot_parts · 吉祥物分层图（透明底）

产出：`client/assets/resources/ui/` 的 mascot/body、head、wing、lid_a、lid_b.png

> A cutout-puppet PARTS SHEET of our mascot, a chubby cute kingfisher chick (turquoise-blue back and head #1FB6C9, warm orange belly, long dark-slate beak, big friendly round eyes, small orange feet), three-quarter view facing RIGHT, the same bird as on the attached home-screen concept. Draw four separate pieces, clearly apart from each other, none touching, each piece complete and nicely rounded where it will be overlapped: (1) left half of the image: the BODY without head and without wing - plump egg-shaped body with orange belly in front, turquoise back, short turquoise tail at the back left, two small orange feet, smooth rounded top where the head will sit; (2) upper right: the HEAD alone - round turquoise head with two big open round eyes (white eyeball, black pupil with one white highlight), the long dark beak pointing right and slightly up, slightly open in a happy smile; the lower edge of the head is a smooth round edge; (3) lower right: one folded WING alone, a rounded turquoise wing in a slightly darker turquoise with two or three soft feather lobes; (4) next to the wing: two EYELIDS, two plain turquoise rounded caps exactly the size and shape of the two eyeballs, for a closed eye, each with a simple curved dark closed-eye line near its bottom. All pieces at the same scale. Landscape image 1536x1024.

## mascot_moods · 吉祥物四种表情（透明底）

产出：`client/assets/resources/ui/` 的 mascot/happy、worried、sad、point.png

> A character sheet of our mascot, a chubby cute kingfisher chick (turquoise-blue back and head #1FB6C9, warm orange belly, long dark-slate beak, big friendly round eyes, small orange feet), the same bird as on the attached concept images. Four full-body poses in a 2x2 grid, far apart from each other, none touching, all at the same scale: top left HAPPY: both wings raised high, eyes closed in a joyful smile, beak open; top right WORRIED: wings held to the cheeks, eyebrows up, small open beak, one light-blue sweat drop; bottom left SAD: head hanging a little, wings down, droopy eyelids, one small tear, still cute; bottom right POINTING: cheerful, looking at the viewer, one wing pointing up to the left. Square image 1536x1536.

## island_home · 主页浮岛（透明底）

产出：`client/assets/resources/ui/` 的 home/island.png

> A single object: a small floating grassy island, seen slightly from above, like a little pedestal: flat wide light-green grassy top (a clean flat ellipse area in the middle of the top where an object will stand), soft rounded grass edge hanging over, warm brown rocky earth underneath tapering to the bottom, a few tiny tufts of grass and two tiny daisies at the rim. Landscape image 1536x1024, the island centered and filling about 80% of the width, not touching the borders.

## branch_home · 主页树枝（透明底）

产出：`client/assets/resources/ui/` 的 home/branch.png

> A single decorative element: a thick friendly brown tree branch entering from the LEFT edge of the image, growing to the right and slightly upward, ending in a thin tip with a few big simple fresh-green leaves near the tip and two leaves underneath. A cartoon bird will sit on its middle later, so the top side of the middle part is smooth and free. Landscape image 1536x1024, the branch spans the full width of the picture, the left end is cut straight by the image border.

## tree_home · 主页左上角的树（透明底）

产出：`client/assets/resources/ui/` 的 home/tree.png

> A single decorative foreground element for the upper LEFT corner of a phone screen: the crown edge of a big friendly tree entering from the left and top edges: a warm brown trunk piece on the far left side, two leafy boughs reaching to the right, big simple rounded leaves in two or three fresh greens, some hanging leaves. The picture fills the upper-left; the right and the lower right stay empty background. The left and top edges of the drawing are cut straight by the image border (it continues outside the screen). Square image 1024x1024.

## icons_home · 主页入口图标（透明底）

产出：`client/assets/resources/ui/` 的 icon/tab_*.png、entry_*.png

> A set of seven game ICONS in one consistent style (same light, same plumpness, flat soft shading, no outlines), arranged in two rows (four on top, three below), far apart, none touching, each about the same visual size: top row: a small shop stall with red-white striped awning and turquoise door; a photo-card album (two turquoise cards with a tiny bird picture); a wooden clipboard checklist with two green check marks; a folded paper map with a red pin. Bottom row: a green-white tear-off calendar with a check mark; a red-white dartboard with a turquoise arrow in the center; a colorful prize wheel on a turquoise stand. Landscape image 1536x1024.

## icons_skill · 道具图标、头像（透明底）

产出：`client/assets/resources/ui/` 的 icon/skill_*.png、avatar.png

> A set of four game ICONS in one consistent style (same light, same plumpness, flat soft shading, no outlines), in one row, far apart, none touching, same visual size: (1) a short brown twig with two fresh green leaves and a bold white plus sign at its lower right (the plus has a thin turquoise edge so it reads on light tiles); (2) a friendly white cartoon glove, open hand, with a turquoise cuff; (3) the head of a cute toucan with a huge orange open beak; (4) a cute round portrait of our mascot kingfisher chick: turquoise head, orange breast, long dark beak, big eyes, only head and shoulders. Landscape image 1536x1024.

