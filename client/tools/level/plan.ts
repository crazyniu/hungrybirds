// 每一关要做成什么样（docs/01 2.2 那张表）：哪个模型、几列、每家几只、目标过关率、开局朝向。./run.sh level-build 照它生成。
export interface LevelPlan {
  id: number;
  model: string;
  tier: 'teach' | 'relax' | 'normal' | 'hard' | 'super';
  columns: number;
  /** 一共几个家、每家几只的范围 */
  homes: number;
  size: [number, number];
  /** 目标（各 100 局，docs/01 2.1）：普通的至少过几成；乱点的落在这一段 */
  normal: number;
  random: [number, number];
  /** 爬山瞄着乱点的哪一段（在上面那段里面，离两头留点余量，各关的松紧才有起伏） */
  aim: [number, number];
  /** 最紧空位至少几格（docs/02 7.5） */
  slack: number;
  view: { yaw: number; pitch: number };
  /** 队列从多乱开始找（docs/02 7.4）：0 = 浅埋的在前，1 = 全部打乱，2 = 深埋的在前 */
  mix: number;
  /** 会打的赢了的局平均最多几秒；不写 = 180 */
  limit?: number;
  /** 排在队列最前面的几栋是什么颜色（同一种颜色写几次就平分成几栋），开局的朝向都看不见它们：点上去先等着，转过去才出（第 2 关教转模型） */
  first?: string[];
}

const FRONT = { yaw: -24, pitch: -20 };
const SIZE: [number, number] = [12, 72];

export const PLAN: LevelPlan[] = [
  { id: 1, model: 'apple', tier: 'teach', columns: 2, homes: 11, size: SIZE, normal: 1, random: [1, 1], aim: [1, 1], slack: 2, view: FRONT, mix: 0, limit: 90 },
  { id: 2, model: 'mushroom', tier: 'teach', columns: 2, homes: 14, size: SIZE, normal: 1, random: [1, 1], aim: [1, 1], slack: 2, view: FRONT, mix: 0, limit: 90, first: ['green', 'green', 'green'] },
  { id: 3, model: 'strawberry', tier: 'teach', columns: 3, homes: 18, size: SIZE, normal: 1, random: [0.95, 1], aim: [0.98, 1], slack: 2, view: FRONT, mix: 0.6, limit: 90 },
  { id: 4, model: 'duck', tier: 'teach', columns: 3, homes: 18, size: SIZE, normal: 0.99, random: [0.88, 1], aim: [0.9, 0.95], slack: 2, view: { yaw: -30, pitch: -20 }, mix: 1.2, limit: 90 },
  { id: 5, model: 'cactus', tier: 'teach', columns: 3, homes: 18, size: SIZE, normal: 1, random: [0.95, 1], aim: [0.98, 1], slack: 2, view: FRONT, mix: 0.8, limit: 90 },
  { id: 6, model: 'umbrella', tier: 'normal', columns: 3, homes: 22, size: SIZE, normal: 1, random: [0.95, 1], aim: [0.965, 0.985], slack: 2, view: FRONT, mix: 1.2 },
  { id: 7, model: 'sailboat', tier: 'normal', columns: 3, homes: 26, size: SIZE, normal: 0.99, random: [0.88, 1], aim: [0.89, 0.94], slack: 2, view: { yaw: -30, pitch: -16 }, mix: 1.4 },
  { id: 8, model: 'cupcake', tier: 'relax', columns: 3, homes: 22, size: SIZE, normal: 1, random: [0.95, 1], aim: [0.98, 1], slack: 2, view: FRONT, mix: 1.0 },
  { id: 9, model: 'penguin', tier: 'normal', columns: 4, homes: 28, size: SIZE, normal: 1, random: [0.95, 1], aim: [0.96, 0.98], slack: 2, view: FRONT, mix: 1.3 },
  { id: 10, model: 'lighthouse', tier: 'hard', columns: 3, homes: 34, size: SIZE, normal: 0.97, random: [0.8, 1], aim: [0.82, 0.88], slack: 1, view: FRONT, mix: 1.5 },
  { id: 11, model: 'pineapple', tier: 'relax', columns: 4, homes: 24, size: SIZE, normal: 0.99, random: [0.9, 1], aim: [0.96, 0.99], slack: 2, view: FRONT, mix: 1.0 },
  { id: 12, model: 'teapot', tier: 'normal', columns: 4, homes: 30, size: SIZE, normal: 0.99, random: [0.9, 1], aim: [0.92, 0.95], slack: 2, view: FRONT, mix: 1.4 },
  { id: 13, model: 'train', tier: 'normal', columns: 4, homes: 34, size: SIZE, normal: 0.97, random: [0.82, 1], aim: [0.85, 0.9], slack: 1, view: FRONT, mix: 1.5 },
  { id: 14, model: 'rocket', tier: 'hard', columns: 3, homes: 36, size: SIZE, normal: 0.95, random: [0.7, 0.88], aim: [0.76, 0.83], slack: 0, view: FRONT, mix: 1.4 },
  { id: 15, model: 'donut', tier: 'relax', columns: 4, homes: 24, size: SIZE, normal: 0.99, random: [0.9, 1], aim: [0.96, 0.99], slack: 2, view: { yaw: -24, pitch: -38 }, mix: 1.0 },
  { id: 16, model: 'castle', tier: 'normal', columns: 4, homes: 36, size: SIZE, normal: 0.99, random: [0.9, 1], aim: [0.92, 0.95], slack: 2, view: FRONT, mix: 1.4 },
  { id: 17, model: 'turtle', tier: 'hard', columns: 3, homes: 40, size: SIZE, normal: 0.95, random: [0.7, 0.88], aim: [0.73, 0.8], slack: 0, view: { yaw: -34, pitch: -26 }, mix: 1.4 },
  { id: 18, model: 'windmill', tier: 'relax', columns: 4, homes: 30, size: SIZE, normal: 0.99, random: [0.9, 1], aim: [0.96, 0.99], slack: 2, view: FRONT, mix: 1.0 },
  { id: 19, model: 'whale', tier: 'normal', columns: 4, homes: 42, size: SIZE, normal: 0.97, random: [0.82, 1], aim: [0.84, 0.89], slack: 1, view: { yaw: -42, pitch: -18 }, mix: 1.4 },
  { id: 20, model: 'treehouse', tier: 'super', columns: 4, homes: 50, size: SIZE, normal: 0.9, random: [0.55, 0.75], aim: [0.61, 0.69], slack: 0, view: FRONT, mix: 1.4 },
];
