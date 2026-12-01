// 每一关要做成什么样（docs/01 2.2 那张表）：哪个模型、几列、每家几只、会打的过几成、放哪些机关、开局朝向。./run.sh level-build 照它生成。
export interface Mechs {
  /** 蒙布几栋、结伴几组（两栋的、三栋的）、雪盖几栋、双层几栋、树洞几个、钥匙锁箱几对 */
  hide?: number;
  pair?: number;
  trio?: number;
  snow?: number;
  double?: number;
  hollow?: number;
  lock?: number;
  /** 冰晶区：占模型高度的哪一段（0 = 底、1 = 顶）、几次入槽以后化 */
  ice?: { from: number; to: number; n: number }[];
  /** 竹笼：从最右边数，各要几次入槽才开 */
  cages?: number[];
}

export interface LevelPlan {
  id: number;
  model: string;
  tier: 'teach' | 'relax' | 'normal' | 'hard' | 'super';
  columns: number;
  /** 平均一栋几只 */
  size: number;
  /** 会打的（只看屏幕、一成手滑）过几成（docs/01 2.1） */
  skill: number;
  /** 和目标差多少以内算到了 */
  tol: number;
  view: { yaw: number; pitch: number };
  mechs: Mechs;
  /** 模型换色：原来的颜色 → 这一关的 */
  recolor?: Record<string, string>;
  /** 排在队列最前面的几栋是什么颜色（同一种颜色写几次就平分成几栋），开局的朝向都看不见它们（第 2 关教转模型） */
  first?: string[];
}

const FRONT = { yaw: -24, pitch: -20 };

export const PLAN: LevelPlan[] = [
  { id: 1, model: 'apple', tier: 'teach', columns: 2, size: 50, skill: 1, tol: 0.01, view: FRONT, mechs: {} },
  { id: 2, model: 'mushroom', tier: 'teach', columns: 2, size: 46, skill: 1, tol: 0.02, view: FRONT, mechs: {}, first: ['green', 'green'] },
  { id: 3, model: 'umbrella', tier: 'normal', columns: 3, size: 26, skill: 0.9, tol: 0.04, view: FRONT, mechs: { hide: 6 } },
  { id: 4, model: 'duck', tier: 'normal', columns: 3, size: 28, skill: 0.75, tol: 0.06, view: { yaw: -30, pitch: -20 }, mechs: { hide: 4, pair: 3 } },
  { id: 5, model: 'cactus', tier: 'normal', columns: 3, size: 23, skill: 0.6, tol: 0.06, view: FRONT, mechs: { pair: 2, trio: 1, snow: 3 } },
  { id: 6, model: 'strawberry', tier: 'normal', columns: 3, size: 27, skill: 0.5, tol: 0.06, view: FRONT, mechs: { hide: 5, pair: 2, double: 4 } },
  { id: 7, model: 'pineapple', tier: 'hard', columns: 4, size: 31, skill: 0.4, tol: 0.06, view: FRONT, mechs: { pair: 2, snow: 2, hollow: 2 } },
  { id: 8, model: 'cupcake', tier: 'normal', columns: 4, size: 30, skill: 0.32, tol: 0.06, view: FRONT, mechs: { hide: 6, trio: 1, lock: 2 } },
  { id: 9, model: 'penguin', tier: 'normal', columns: 4, size: 30, skill: 0.25, tol: 0.06, view: FRONT, mechs: { hide: 5, pair: 2, double: 2, ice: [{ from: 0.62, to: 1, n: 9 }], cages: [8] } },
  { id: 10, model: 'lighthouse', tier: 'super', columns: 4, size: 32, skill: 0.12, tol: 0.05, view: FRONT, mechs: { hide: 8, pair: 2, trio: 1, snow: 3, double: 3, hollow: 1, lock: 1, ice: [{ from: 0.66, to: 1, n: 12 }], cages: [10] } },
  { id: 11, model: 'sailboat', tier: 'relax', columns: 4, size: 26, skill: 0.55, tol: 0.06, view: { yaw: -30, pitch: -16 }, mechs: { hide: 4, pair: 2, double: 2 } },
  { id: 12, model: 'teapot', tier: 'normal', columns: 4, size: 31, skill: 0.4, tol: 0.06, view: FRONT, mechs: { hide: 6, snow: 3, lock: 1, pair: 2 } },
  { id: 13, model: 'train', tier: 'normal', columns: 4, size: 34, skill: 0.32, tol: 0.06, view: FRONT, mechs: { hide: 6, hollow: 2, trio: 2, double: 2 } },
  { id: 14, model: 'rocket', tier: 'hard', columns: 4, size: 30, skill: 0.2, tol: 0.06, view: FRONT, mechs: { hide: 8, pair: 3, snow: 4, cages: [9, 5] } },
  { id: 15, model: 'donut', tier: 'relax', columns: 3, size: 22, skill: 0.5, tol: 0.06, view: { yaw: -24, pitch: -38 }, mechs: { hide: 4, double: 3, pair: 2 } },
  { id: 16, model: 'castle', tier: 'normal', columns: 4, size: 32, skill: 0.36, tol: 0.06, view: FRONT, mechs: { hide: 6, hollow: 2, ice: [{ from: 0.7, to: 1, n: 8 }], pair: 2 } },
  { id: 17, model: 'turtle', tier: 'hard', columns: 4, size: 31, skill: 0.18, tol: 0.06, view: { yaw: -34, pitch: -26 }, mechs: { hide: 9, trio: 2, lock: 2, double: 3 } },
  { id: 18, model: 'windmill', tier: 'relax', columns: 4, size: 31, skill: 0.5, tol: 0.06, view: FRONT, mechs: { hide: 5, pair: 2, snow: 2, cages: [6] } },
  { id: 19, model: 'whale', tier: 'normal', columns: 4, size: 36, skill: 0.28, tol: 0.06, view: { yaw: -42, pitch: -18 }, mechs: { hide: 7, pair: 2, hollow: 2, snow: 3, lock: 1 } },
  { id: 20, model: 'treehouse', tier: 'super', columns: 4, size: 34, skill: 0.1, tol: 0.05, view: FRONT, mechs: { hide: 12, pair: 3, trio: 2, snow: 4, double: 4, hollow: 2, lock: 1, ice: [{ from: 0.7, to: 1, n: 14 }], cages: [12] } },
];
