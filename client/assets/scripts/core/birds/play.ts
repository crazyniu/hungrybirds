// config/play.json 的类型：局内的手感和规模（docs/01 1.15）。
import type { BotConfig } from './bot';
import type { RulesConfig } from './rules';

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
  hint: {
    /** 停手几秒后出「转一转」、收起后几秒内不再出 */
    rotateAfter: number;
    rotateAgain: number;
  };
  /** 取景：竖向视角（度）、模型外接球直径占场地短边几成 */
  camera: { fov: number; fill: number };
  /** 小鸟（docs/04 10.4）：多大 = 一块的几倍，夹在 [min, max]；一秒几帧；最多歪几度；爪子在一格图里的位置（左上起 0–1） */
  bird: {
    scale: number;
    min: number;
    max: number;
    fps: number;
    tilt: number;
    hook: [number, number];
    /** 从屋后面长出来几秒、飞进巢前几秒开始缩小 */
    grow: number;
    shrink: number;
    /** 抓着的方块是原来的几倍、碎屑一次几粒 */
    cube: number;
    crumbs: number;
  };
  /** 局内表现的时间（秒） */
  view: {
    /** 屋从队首飞到枝头、走空离开、续玩搬到备用枝（一栋隔一栋） */
    houseFly: number;
    leave: number;
    spareFly: number;
    spareGap: number;
    /** 队列补位 */
    advance: number;
    /** 进场：模型升起来转半圈几秒、转几度；枝头、队列、道具栏弹出几秒、一个隔一个 */
    intro: number;
    introTurn: number;
    introPop: number;
    introGap: number;
    /** 刚露出来的面从暗到亮 */
    fade: number;
    /** 鸟巢最多多久弹一次、数字最多多久刷一次 */
    nestBounce: number;
    nestNumber: number;
    /** 大嘴扫过屏幕几秒 */
    sweep: number;
  };
  bot: BotConfig;
  /** 总色板：颜色名 → 十六进制 */
  palette: Record<string, string>;
}
