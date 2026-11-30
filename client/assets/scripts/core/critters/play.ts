// config/play.json 的类型：局内的手感和规模（docs/01 1.15）。
import type { BotConfig } from './bot';
import type { CrawlConfig } from './crawl';
import type { RulesConfig } from './rules';
import type { ShadeConfig } from './shade';

export interface PlayConfig {
  rules: RulesConfig;
  turn: {
    /** 手指每拖 1 设计像素转几度：横、竖 */
    perX: number;
    perY: number;
    /** 移动超过多少设计像素才算拖 */
    threshold: number;
    /** 跟手平滑（秒） */
    smooth: number;
    /** 自动慢转：每秒几度、松手几秒后恢复 */
    spin: number;
    spinResume: number;
  };
  /** 同一列点完几秒内不再接下一次：快速连点只上一栋，别的列照常能点 */
  tap: { again: number };
  hint: {
    /** 停手几秒后出「转一转」、收起后几秒内不再出 */
    rotateAfter: number;
    rotateAgain: number;
  };
  /** 取景（core/critters/frame.ts）：竖向视角（度）；模型转到哪都离屏幕左右边、离上面的家的脚底和工作位至少几个设计像素 */
  camera: { fov: number; padX: number; padY: number };
  /** 模型后面的一片素色：颜色、盖住背景几成、上下各多少设计像素淡出去（任何一种方块都要看得清轮廓） */
  veil: { color: string; alpha: number; fade: number };
  /** 小家伙（docs/04 10.4）：多大 = 一块的几倍，夹在 [min, max]；最多歪几度。图和图里的坐标在 theme.json */
  critter: {
    scale: number;
    min: number;
    max: number;
    tilt: number;
    /** 从家门口长出来几秒、飞进上面的家前几秒开始缩小 */
    grow: number;
    shrink: number;
    /** 抓着的方块是原来的几倍、碎屑一次几粒 */
    cube: number;
    crumbs: number;
    /** 贴着表面爬：几格、多快（core/critters/crawl.ts）；爬的时候是飞的时候几倍大、离表面几格、往镜头让几格（不被旁边的块切到）、影子多浓；侧对镜头的面上身子往镜头抬，法线和视线夹角的余弦至少 lean */
    crawl: CrawlConfig & { size: number; lift: number; bias: number; shadow: number; lean: number };
  };
  /** 局内表现的时间（秒） */
  view: {
    /** 家从队首挪到工作位、走空离开、续玩搬到备用位（一个隔一个） */
    homeFly: number;
    leave: number;
    spareFly: number;
    spareGap: number;
    /** 队列补位 */
    advance: number;
    /** 进场：模型升起来转半圈几秒、转几度；工作位、队列、道具栏弹出几秒、一个隔一个 */
    intro: number;
    introTurn: number;
    introPop: number;
    introGap: number;
    /** 刚露出来的面从暗到亮 */
    fade: number;
    /** 小家伙进上面的家，它最多多久弹一次；过关从里面飞出来几只欢呼 */
    topBounce: number;
    cheer: number;
    /** 大嘴扫过屏幕几秒 */
    sweep: number;
  };
  bot: BotConfig;
  /** 方块各面的深浅、缝（core/critters/shade.ts、effect/voxel.effect） */
  shade: ShadeConfig;
  /** 总色板：颜色名 → 十六进制 */
  palette: Record<string, string>;
}
