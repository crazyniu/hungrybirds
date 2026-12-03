// 工作室启动画面（littlejoy games）的全部素材和参数：颜色、尺寸、间距、时长、笑脸两帧、字标的像素字形。
// 定稿是「方案 1」（主人 2026-12-03 选定，三个游戏一样）；说明和对照图见 art/studio-splash/README.md。
// 尺寸都按定稿稿子 360×640 的 CSS 像素写，画的时候整体乘同一个倍数（studio/splash.ts）。
// 这里的东西加载页出来以前就要用（resources 还没读），所以写在代码里，不放 config JSON。

/** 整页底色：官网深色 #0b0817（原生启动屏、微信首屏也是这个色，接上不闪） */
export const BG = '#0b0817';
/** 「littlejoy」的白、「games」的黄 */
export const INK = '#f6f1ff';
export const SUN = '#ffd54b';

/** 定稿稿子的画布：按它的宽高等比缩到屏幕上，取放得下的那个倍数 */
export const STAGE_W = 360;
export const STAGE_H = 640;

/** 笑脸一格多大（11×10 格 → 99×90） */
export const LOGO_CELL = 9;
/** 笑脸和字标之间的空 */
export const GAP = 22;
/** 字标的字号（行高 = 字号）；Silkscreen 一个 em 是 8 个像素格 */
export const FONT_SIZE = 25;
export const FONT_GRID = 8;
/** 字距 -0.04em（每个字后面都减，最后一个也减，和浏览器一样） */
export const LETTER_SPACING = -0.04;
/** 「games」前面空 0.3em */
export const WORD_GAP = 0.3;
/** 字形的顶离这一行的顶多远（em）：行高 1 时基线在 1.03 −（1.28 − 1）/ 2 = 0.89em，字高 5 格 = 0.625em */
export const INK_TOP = 0.89 - 0.625;
/** 整组（笑脸 + 空 + 一行字）比正中再往上多少（稿子里 margin-top: -24px 在居中排版里等于上移 12） */
export const LIFT = 12;

/** 时长（秒）：淡入 → 停（停的时候眨一次眼）→ 整页淡出，共 1.75 秒 */
export const FADE_IN = 0.35;
export const HOLD = 1.0;
export const FADE_OUT = 0.4;
/** 停下来以后多久闭眼、闭多久（官网：4 秒一轮，最后 6% 闭眼 = 0.24 秒） */
export const BLINK_AT = 0.45;
export const BLINK_FOR = 0.24;

/** 笑脸：littlejoy 官网 lib/sprites.js 的 logo（和 public/icon-512.png 是同一个），第 0 帧睁眼、第 1 帧闭眼 */
export const LOGO_PALETTE: Record<string, string> = { k: '#1a1230', y: '#ffd54b', r: '#ff5d8f' };
export const LOGO_FRAMES: readonly (readonly string[])[] = [
  ['kkkkkkkkkkk', 'kyyyyyyyyyk', 'kyykyyykyyk', 'kyykyyykyyk', 'kyyyyyyyyyk', 'kyryyyyyryk', 'kyykyyykyyk', 'kyyykkkyyyk', 'kyyyyyyyyyk', 'kkkkkkkkkkk'],
  ['kkkkkkkkkkk', 'kyyyyyyyyyk', 'kyyyyyyyyyk', 'kyykkykkyyk', 'kyyyyyyyyyk', 'kyryyyyyryk', 'kyykyyykyyk', 'kyyykkkyyyk', 'kyyyyyyyyyk', 'kkkkkkkkkkk'],
];

/**
 * 字标用到的字：Silkscreen Bold（OFL，官网 public/fonts/silkscreen.woff2）的字形，按它自己的 125 单位像素格取出来。
 * 每个字 5 行，从上到下；宽度就是它的步进（含左右留白），# 是有墨的格
 */
export const GLYPHS: Record<string, readonly string[]> = {
  l: ['.##...', '.##...', '.##...', '.##...', '.####.'],
  i: ['.##.', '.##.', '.##.', '.##.', '.##.'],
  t: ['.####.', '..##..', '..##..', '..##..', '..##..'],
  e: ['.####.', '.##...', '.####.', '.##...', '.####.'],
  j: ['....##.', '....##.', '....##.', '.##.##.', '..###..'],
  o: ['..###..', '.##.##.', '.##.##.', '.##.##.', '..###..'],
  y: ['.##..##.', '..####..', '...##...', '...##...', '...##...'],
  g: ['..####.', '.##....', '.##.##.', '.##.##.', '..###..'],
  a: ['..###..', '.##.##.', '.#####.', '.##.##.', '.##.##.'],
  m: ['.##..##.', '.######.', '.######.', '.##..##.', '.##..##.'],
  s: ['..####.', '.##....', '..###..', '....##.', '.####..'],
};

/** 字标两段：字、颜色 */
export const WORDMARK: readonly { text: string; color: string }[] = [
  { text: 'littlejoy', color: INK },
  { text: 'games', color: SUN },
];
