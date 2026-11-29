// 每一关要做成什么样（docs/01 2.2 那张表）：哪个模型、几列、每屋几只、目标过关率、开局朝向。./run.sh level-build 照它生成。
export interface LevelPlan {
  id: number;
  model: string;
  tier: 'teach' | 'relax' | 'normal' | 'hard' | 'super';
  columns: number;
  /** 一共几栋屋、每屋几只的范围 */
  houses: number;
  size: [number, number];
  /** 目标：会打、乱点的过关率 */
  pass: number;
  random: number;
  view: { yaw: number; pitch: number };
  /** 队列起点：按层 / 层内洗牌 / 全局洗牌；能往前越几层（docs/02 7.4） */
  start: 'layers' | 'shuffleLayers' | 'shuffle';
  jump: number;
}

export const PLAN: LevelPlan[] = [
  { id: 1, model: 'apple', tier: 'teach', columns: 2, houses: 10, size: [12, 36], pass: 0.99, random: 0.97, view: { yaw: -24, pitch: -20 }, start: 'layers', jump: 0 },
];
