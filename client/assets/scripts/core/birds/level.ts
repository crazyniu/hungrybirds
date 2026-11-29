// 一关的数据（config/levels/level_XXXX.json，docs/02 第 7.2 节）：哪个模型、几列队列、开局朝向、参考解。
// 队列、预放里的一项现在只有小鸟屋；机关（docs/12）以后往 QueueItem 里加类型。
import type { ModelData } from './voxels';
import { Voxels } from './voxels';

/** 小鸟屋：颜色名 + 屋里几只 */
export interface HouseItem {
  t: 'house';
  c: string;
  n: number;
}

export type QueueItem = HouseItem;

export interface LevelData {
  v: 1;
  id: number;
  model: string;
  /** 档位：teach / relax / normal / hard / super（docs/01 2.1） */
  tier: string;
  /** 几个枝头 */
  slots: number;
  /** 模型换色：原来的颜色名 → 这一关的颜色名 */
  recolor?: Record<string, string>;
  /** 开局朝向（度）：先绕竖轴转 yaw，再前后倾 pitch（负 = 顶面朝镜头倾） */
  view: { yaw: number; pitch: number };
  /** 开局已经停在枝头上的 */
  prefill: QueueItem[];
  columns: QueueItem[][];
  /** 连输后换用的更松的队列（没有就用 columns） */
  ease: QueueItem[][][];
  /** 参考解：依次点哪一列 */
  solution: number[];
  /** 生成时机器人量到的：会打 pass、乱点 random、局数、种子、朝向脚本数 */
  check: { pass: number; random: number; runs: number; seed: number; scripts: number };
}

/** 每屋小鸟数、每色单位数的范围（docs/01 1.4） */
export const HOUSE_MIN = 8;
export const HOUSE_MAX = 40;
export const COLOR_MIN = 8;

/** 按这一关换色以后的颜色名，下标就是颜色号 */
export function levelColors(lv: LevelData, m: ModelData): string[] {
  return m.colors.map((c) => lv.recolor?.[c] ?? c);
}

/** 第 ease 档的队列（0 = 定稿） */
export function columnsFor(lv: LevelData, ease: number): QueueItem[][] {
  return ease > 0 && lv.ease.length > 0 ? lv.ease[Math.min(ease, lv.ease.length) - 1] : lv.columns;
}

/** 一共几栋屋（顶栏、统计用） */
export function houseCount(lv: LevelData, ease = 0): number {
  return lv.prefill.length + columnsFor(lv, ease).reduce((a, c) => a + c.length, 0);
}

/** 关卡和模型对不对得上；返回问题（空 = 没问题）。加载时、level-verify、单测都用 */
export function checkLevel(lv: LevelData, m: ModelData, palette: Readonly<Record<string, unknown>>): string[] {
  const bad: string[] = [];
  const names = levelColors(lv, m);
  if (new Set(names).size !== names.length) bad.push('换色以后有两种颜色重名');
  for (const c of names) if (!(c in palette)) bad.push(`调色板里没有 ${c}`);
  if (lv.slots < 1 || lv.slots > 6) bad.push(`枝头 ${lv.slots} 个`);
  if (lv.prefill.length > lv.slots) bad.push('预放的屋比枝头多');
  const v = new Voxels(m);
  const units = v.byColor.map((l) => l.length);
  units.forEach((u, i) => u < COLOR_MIN && bad.push(`${names[i]} 只有 ${u} 格`));
  const sets: [string, QueueItem[][]][] = [['队列', lv.columns], ...lv.ease.map((e, i): [string, QueueItem[][]] => [`降档 ${i + 1}`, e])];
  for (const [what, cols] of sets) {
    const sum = names.map(() => 0);
    for (const it of [...lv.prefill, ...cols.flat()]) {
      const i = names.indexOf(it.c);
      if (i < 0) bad.push(`${what}里有模型上没有的颜色 ${it.c}`);
      else sum[i] += it.n;
      if (it.n < HOUSE_MIN || it.n > HOUSE_MAX) bad.push(`${what}里有一栋 ${it.n} 只`);
    }
    sum.forEach((s, i) => s !== units[i] && bad.push(`${what}的 ${names[i]} 一共 ${s} 只，模型上有 ${units[i]} 格`));
  }
  return bad;
}
