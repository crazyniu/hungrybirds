// 造型清单（config/theme.json，docs/13 3.1）：局内的小家伙、家、工作位、背景用哪几张图，图里的坐标。
// 换造型只换 ui/play/theme/ 里的图和这张表，不改代码。图名都省了 play/theme/；坐标是图里的几成，从左上角量。

export type Point = [number, number];

/** 一组四帧的循环动画：图名、一秒几帧 */
export interface FrameSet {
  frames: string[];
  fps: number;
}

export interface ThemeConfig {
  critter: {
    /** 一帧的边长（像素） */
    size: number;
    /** 饱和度：低于前一个的整个染成方块颜色，高于后一个的不染 */
    keep: Point;
    /** 黑的（斑点、描线）染成几成深的方块颜色；图里的灰先提亮几倍 */
    dye: Point;
    /** 飞（侧面朝右）；带着方块飞的也是它，扇得快一点 */
    fly: FrameSet & { carryFps: number };
    /** 四周描的白边（飞到同色方块上也看得见）：片比图大几倍、白边多宽（图的几成） */
    rim: Point;
    /** 爪子：方块的上沿挂在哪 */
    hook: Point;
  };
  /** 鸟窝：排队的是一窝蛋（image），上了工作位孵出小鸟（hatch），两张一样大、窝在同一个位置；四边留 edge 像素给代码描的白边；
   * gain = 图里的灰提亮几倍再染，shine = 提亮后超过原色的那一截掺几成白（糖果方块的高光和顶面，home.effect）；
   * skinGain = 别的方块皮肤提亮几倍（它们只乘颜色，没有高光）；数字的中心、小鸟从哪出来（door）、脚底 */
  home: { image: string; hatch: string; w: number; h: number; edge: number; keep: Point; gain: number; shine: number; skinGain: number; num: Point; door: Point; foot: number };
  /** 上面的家：显示多宽（设计单位）、入口、脚底 */
  top: { image: string; w: number; h: number; show: number; entry: Point; foot: number };
  /** 工作位的底盘：家的脚踩在哪 */
  slot: { image: string; w: number; h: number; stand: number };
  /** 道具栏的格子（和底盘一套的釉面）：up = 下沿那道边占掉的高度，面上的图标和字整体往上挪这么多（设计单位） */
  tile: { image: string; w: number; h: number; up: number };
  /** 背景：竖屏、横宽屏各一张；ridge 是上面的家踩着的那条线 */
  bg: { tall: Backdrop; wide: Backdrop };
}

export interface Backdrop {
  image: string;
  w: number;
  h: number;
  ridge: number;
}

/** 图的键（ui/res.ts 用的） */
export const themeKey = (image: string): string => `play/theme/${image}`;

/** 背景怎么铺：ridge 那条线对着屏幕上离顶 foot 的地方、四边都不露；返回缩放和图的左上角（屏幕左上角为原点、往下为正） */
export function backdropFit(b: Backdrop, screenW: number, screenH: number, foot: number): { k: number; x: number; y: number } {
  const line = b.h * b.ridge;
  const k = Math.max(screenW / b.w, foot / line, (screenH - foot) / (b.h - line));
  return { k, x: (screenW - b.w * k) / 2, y: foot - line * k };
}

/** 清单里用到的图和它们该有的像素尺寸（单测拿它和文件对） */
export function themeImages(t: ThemeConfig): { image: string; w: number; h: number }[] {
  const c = t.critter;
  const out = c.fly.frames.map((image) => ({ image, w: c.size, h: c.size }));
  for (const x of [t.home, t.top, t.slot, t.tile, t.bg.tall, t.bg.wide]) out.push({ image: x.image, w: x.w, h: x.h });
  return out;
}
