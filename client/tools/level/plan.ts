// 每一关要做成什么样（docs/01 2.2 那张表）：哪个模型、几列、每家几只、目标过关率、开局朝向。./run.sh level-build 照它生成。
export interface LevelPlan {
  id: number;
  model: string;
  tier: 'teach' | 'relax' | 'normal' | 'hard' | 'super';
  columns: number;
  /** 一共几个家、每家几只的范围 */
  homes: number;
  size: [number, number];
  /** 目标：会打、乱点的过关率 */
  pass: number;
  random: number;
  view: { yaw: number; pitch: number };
  /** 队列从多乱开始找（docs/02 7.4）：0 = 浅埋的在前，1 = 全部打乱，2 = 深埋的在前 */
  mix: number;
  /** 会打的赢了的局平均最多几秒；不写 = 180 */
  limit?: number;
  /** 排在队列最前面的几种颜色（整色一栋），开局的朝向都看不见它们：点上去先等着，转过去才出（第 2 关教转模型） */
  first?: string[];
}

const FRONT = { yaw: -24, pitch: -20 };

export const PLAN: LevelPlan[] = [
  { id: 1, model: 'apple', tier: 'teach', columns: 2, homes: 11, size: [12, 72], pass: 0.99, random: 0.97, view: FRONT, mix: 0 },
  { id: 2, model: 'mushroom', tier: 'teach', columns: 2, homes: 14, size: [12, 72], pass: 0.99, random: 0.97, view: FRONT, mix: 0, first: ['yellow', 'green', 'brown'] },
  { id: 3, model: 'strawberry', tier: 'teach', columns: 3, homes: 18, size: [12, 72], pass: 0.99, random: 0.97, view: FRONT, mix: 0 },
  { id: 4, model: 'duck', tier: 'teach', columns: 3, homes: 18, size: [12, 72], pass: 0.99, random: 0.97, view: { yaw: -30, pitch: -20 }, mix: 0 },
  { id: 5, model: 'cactus', tier: 'teach', columns: 3, homes: 18, size: [12, 72], pass: 0.99, random: 0.97, view: FRONT, mix: 0 },
  { id: 6, model: 'umbrella', tier: 'normal', columns: 3, homes: 22, size: [12, 72], pass: 0.97, random: 0.95, view: FRONT, mix: 1.4 },
  { id: 7, model: 'sailboat', tier: 'normal', columns: 3, homes: 32, size: [12, 72], pass: 0.95, random: 0.92, view: { yaw: -30, pitch: -16 }, mix: 1.7 },
  { id: 8, model: 'cupcake', tier: 'relax', columns: 3, homes: 22, size: [12, 72], pass: 0.98, random: 0.95, view: FRONT, mix: 1.0 },
  { id: 9, model: 'penguin', tier: 'normal', columns: 4, homes: 28, size: [12, 72], pass: 0.97, random: 0.9, view: FRONT, mix: 1.4, limit: 90 },
  { id: 10, model: 'lighthouse', tier: 'hard', columns: 3, homes: 28, size: [12, 72], pass: 0.92, random: 0.7, view: FRONT, mix: 1.6 },
  { id: 11, model: 'pineapple', tier: 'relax', columns: 4, homes: 24, size: [12, 72], pass: 0.98, random: 0.95, view: FRONT, mix: 1.0 },
  { id: 12, model: 'teapot', tier: 'normal', columns: 4, homes: 30, size: [12, 72], pass: 0.97, random: 0.88, view: FRONT, mix: 1.4 },
  { id: 13, model: 'train', tier: 'normal', columns: 4, homes: 34, size: [12, 72], pass: 0.96, random: 0.86, view: FRONT, mix: 1.7 },
  { id: 14, model: 'rocket', tier: 'hard', columns: 3, homes: 36, size: [12, 72], pass: 0.9, random: 0.65, view: FRONT, mix: 1.2 },
  { id: 15, model: 'donut', tier: 'relax', columns: 4, homes: 22, size: [12, 72], pass: 0.98, random: 0.95, view: { yaw: -24, pitch: -38 }, mix: 1.0 },
  { id: 16, model: 'castle', tier: 'normal', columns: 4, homes: 36, size: [12, 72], pass: 0.96, random: 0.86, view: FRONT, mix: 1.4 },
  { id: 17, model: 'turtle', tier: 'hard', columns: 3, homes: 40, size: [12, 72], pass: 0.89, random: 0.6, view: { yaw: -34, pitch: -26 }, mix: 1.6 },
  { id: 18, model: 'windmill', tier: 'relax', columns: 4, homes: 28, size: [12, 72], pass: 0.98, random: 0.95, view: FRONT, mix: 1.0 },
  { id: 19, model: 'whale', tier: 'normal', columns: 4, homes: 42, size: [12, 72], pass: 0.95, random: 0.85, view: { yaw: -42, pitch: -18 }, mix: 1.4 },
  { id: 20, model: 'treehouse', tier: 'super', columns: 4, homes: 50, size: [12, 72], pass: 0.83, random: 0.5, view: FRONT, mix: 1.4, limit: 220 },
];
