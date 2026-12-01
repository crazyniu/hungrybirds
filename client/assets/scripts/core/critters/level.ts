// 一关的数据（config/levels/level_XXXX.json，docs/02 第 7.2 节）：哪个模型、几列队列、开局朝向。
// 队列里的一项：家（可以带蒙布、雪、第二层、结伴），或者占一项的树洞、钥匙、锁箱（机关规则在 docs/12）。开局工作位都空着：家只能由玩家点上去（docs/01 1.2）。
import { ShadeConfig, checkGaps } from './shade';
import type { ModelData } from './voxels';
import { Voxels } from './voxels';

/** 家：颜色名 + 家里几只 */
export interface HomeItem {
  t: 'home';
  c: string;
  n: number;
  /** 蒙布：到队首才看得到颜色和只数 */
  hide?: 1;
  /** 雪：还要几次入槽才化 */
  snow?: number;
  /** 双层：下面一层 */
  c2?: string;
  n2?: number;
  /** 结伴的组号：同组一起上 */
  pair?: number;
  /** 绳结的组号：同组的都到了各自那列的队首才解开，解开前取不了（docs/12 2.5） */
  knot?: number;
  /** 一局里的编号（界面认它） */
  uid?: number;
}

/** 树洞：到了队首一栋一栋吐出来 */
export interface HollowItem {
  t: 'hollow';
  list: HomeItem[];
  uid?: number;
}

/** 钥匙：到了队首就飞去开一个锁箱 */
export interface KeyItem {
  t: 'key';
  uid?: number;
}

/** 锁箱：挡住这一列 */
export interface LockItem {
  t: 'lock';
  uid?: number;
}

/** 核桃：挡住这一列；别的屋入槽一次敲它一下，敲够 n 下裂开走掉（docs/12 2.7） */
export interface WalnutItem {
  t: 'walnut';
  n: number;
  uid?: number;
}

/** 啄木鸟：到了队首自己飞去啄掉一片木桩墙；鹦鹉：到了队首把每个果壳罩敲一下（docs/12 2.10、2.11） */
export interface BirdItem {
  t: 'pecker' | 'parrot';
  uid?: number;
}

/** 模型上颜色名叫这个的块是木桩墙：不是果粒，不算数，小家伙不搬，只有啄木鸟啄得掉（docs/12 3.3） */
export const WALL = 'wall';

export type QueueItem = HomeItem | HollowItem | KeyItem | LockItem | WalnutItem | BirdItem;

/** 这一项里的家（树洞里的也算） */
export function homesIn(it: QueueItem): HomeItem[] {
  return it.t === 'home' ? [it] : it.t === 'hollow' ? it.list : [];
}

/** 一栋家的各层：[颜色, 几只] */
export function floors(it: HomeItem): [string, number][] {
  return it.c2 !== undefined && it.n2 !== undefined ? [[it.c, it.n], [it.c2, it.n2]] : [[it.c, it.n]];
}

export function cloneItem<T extends QueueItem>(it: T): T {
  return it.t === 'hollow' ? { ...it, list: it.list.map((h) => ({ ...h })) } : { ...it };
}

/** 冰晶区：一个盒子（含两头），里面的块冰化了才能搬 */
export interface IceBox {
  min: [number, number, number];
  max: [number, number, number];
  n: number;
}

export interface LevelData {
  v: 1;
  id: number;
  model: string;
  /** 档位：teach / relax / normal / hard / super（docs/01 2.1） */
  tier: string;
  /** 几个工作位 */
  slots: number;
  /** 模型换色：原来的颜色名 → 这一关的颜色名 */
  recolor?: Record<string, string>;
  /** 开局朝向（度）：先绕竖轴转 yaw，再前后倾 pitch（负 = 顶面朝镜头倾） */
  view: { yaw: number; pitch: number };
  columns: QueueItem[][];
  /** 冰晶区 */
  ice?: IceBox[];
  /** 竹笼：锁住的工作位和还要几次入槽才开，从最右边往左 */
  cages?: { slot: number; n: number }[];
  /** 果壳罩：一个盒子（含两头），里面的块罩着搬不了；每来一只鹦鹉敲一下，敲够 n 下裂开（docs/12 3.10） */
  shells?: IceBox[];
  /** 百叶窗：哪几列有、开局关着（1）还是开着（0）；每次入槽全部翻一次（docs/12 2.9） */
  shutters?: { col: number; shut: 0 | 1 }[];
  /** 连输后换用的更松的队列（没有就用 columns） */
  ease: QueueItem[][][];
  /** 生成时量到的（docs/02 7.5）：一群人、乱点的不用道具的过关率；量了几局（0 = 没量，skill 是目标值）、种子 */
  check: { skill: number; random: number; runs: number; seed: number };
}

/** 每家小家伙数、每色单位数的范围（docs/01 1.4） */
export const HOME_MIN = 8;
export const HOME_MAX = 72;
export const COLOR_MIN = 8;

/** 按这一关换色以后的颜色名，下标就是颜色号 */
export function levelColors(lv: LevelData, m: ModelData): string[] {
  return m.colors.map((c) => lv.recolor?.[c] ?? c);
}

/** 第 ease 档的队列（0 = 定稿） */
export function columnsFor(lv: LevelData, ease: number): QueueItem[][] {
  return ease > 0 && lv.ease.length > 0 ? lv.ease[Math.min(ease, lv.ease.length) - 1] : lv.columns;
}

/** 一共几个家（顶栏、统计用） */
export function homeCount(lv: LevelData, ease = 0): number {
  return columnsFor(lv, ease).reduce((a, c) => a + c.reduce((k, it) => k + homesIn(it).length, 0), 0);
}

/** 一关最多几种颜色（docs/01 2.2） */
export const COLORS_MAX = 11;

/** 关卡和模型对不对得上；返回问题（空 = 没问题）。给了 shade 连颜色分不分得开一起查。level-build、level-verify、单测都用 */
export function checkLevel(lv: LevelData, m: ModelData, palette: Readonly<Record<string, string>>, shade?: ShadeConfig): string[] {
  const bad: string[] = [];
  const names = levelColors(lv, m);
  if (new Set(names).size !== names.length) bad.push('换色以后有两种颜色重名');
  for (const c of names) if (!(c in palette)) bad.push(`调色板里没有 ${c}`);
  const tints = names.filter((c) => c !== WALL);
  if (tints.length > COLORS_MAX) bad.push(`有 ${tints.length} 种颜色，最多 ${COLORS_MAX} 种`);
  if (shade) bad.push(...checkGaps(tints, palette, shade));
  if (lv.slots < 1 || lv.slots > 6) bad.push(`工作位 ${lv.slots} 个`);
  const v = new Voxels(m);
  const units = v.byColor.map((l) => l.length);
  units.forEach((u, i) => u < COLOR_MIN && bad.push(`${names[i]} 只有 ${u} 格`));
  for (const [i, b] of (lv.shells ?? []).entries()) if (b.n < 1 || !Array.from(v.cellOf).some((_, k) => inBox(v, k, b))) bad.push(`果壳罩 ${i + 1} 里没有块或者次数不对`);
  for (const [i, b] of (lv.ice ?? []).entries()) if (b.n < 1 || !Array.from(v.cellOf).some((_, k) => inBox(v, k, b))) bad.push(`冰晶区 ${i + 1} 里没有块或者层数不对`);
  const shutters = lv.shutters ?? [];
  if (shutters.some((x) => x.col < 0 || x.col >= lv.columns.length) || new Set(shutters.map((x) => x.col)).size !== shutters.length) bad.push('百叶窗的列不对');
  if (shutters.length > 0 && shutters.length >= lv.columns.length) bad.push('至少一列没有百叶窗');
  const cages = lv.cages ?? [];
  if (cages.length > 2 || cages.some((c) => c.slot >= lv.slots || c.n < 1)) bad.push('竹笼最多 2 个，锁在工作位上');
  const sets: [string, QueueItem[][]][] = [['队列', lv.columns], ...lv.ease.map((e, i): [string, QueueItem[][]] => [`降档 ${i + 1}`, e])];
  for (const [what, cols] of sets) {
    const sum = names.map(() => 0);
    const items = cols.flat();
    for (const it of items)
      for (const h of homesIn(it)) {
        if (it.t === 'hollow' && (h.snow || h.pair !== undefined)) bad.push(`${what}的树洞里有雪盖或者结伴的`);
        if (h.c === h.c2) bad.push(`${what}里有一栋两层同色`);
        for (const [c, n] of floors(h)) {
          const i = names.indexOf(c);
          if (i < 0) bad.push(`${what}里有模型上没有的颜色 ${c}`);
          else sum[i] += n;
          if (n < HOME_MIN || n > HOME_MAX) bad.push(`${what}里有一层 ${n} 只`);
        }
      }
    sum.forEach((s, i) => names[i] !== WALL && s !== units[i] && bad.push(`${what}的 ${names[i]} 一共 ${s} 只，模型上有 ${units[i]} 格`));
    const walls = units[names.indexOf(WALL)] ?? 0;
    if ((walls > 0) !== items.some((x) => x.t === 'pecker')) bad.push(`${what}里木桩墙和啄木鸟要一起有`);
    const need = Math.max(0, ...(lv.shells ?? []).map((b) => b.n));
    if (items.filter((x) => x.t === 'parrot').length < need) bad.push(`${what}里鹦鹉不够敲开果壳罩`);
    if (items.filter((x) => x.t === 'key').length !== items.filter((x) => x.t === 'lock').length) bad.push(`${what}里钥匙和锁箱不一样多`);
    for (const it of items) if (it.t === 'walnut' && (it.n < 1 || it.n > 12)) bad.push(`${what}里有一颗核桃要敲 ${it.n} 下`);
    const knots = new Map<number, number[]>();
    cols.forEach((c, i) => c.forEach((it) => it.t === 'home' && it.knot !== undefined && knots.set(it.knot, [...(knots.get(it.knot) ?? []), i])));
    knots.forEach((at, g) => {
      if (at.length < 2 || at.length > 4 || new Set(at).size !== at.length) bad.push(`${what}的绳结 ${g} 要 2–4 栋、分在不同的列`);
    });
    for (const it of items) if (it.t === 'home' && it.knot !== undefined && (it.pair !== undefined || it.snow)) bad.push(`${what}里有绳结屋带着结伴或者雪`);
    const groups = new Map<number, number>();
    for (const it of items) if (it.t === 'home' && it.pair !== undefined) groups.set(it.pair, (groups.get(it.pair) ?? 0) + 1);
    groups.forEach((n, g) => (n < 2 || n > 3) && bad.push(`${what}的结伴组 ${g} 有 ${n} 栋`));
  }
  return bad;
}

/** 第 k 块在不在这个盒子里 */
export function inBox(v: Voxels, k: number, b: IceBox): boolean {
  return v.x[k] >= b.min[0] && v.x[k] <= b.max[0] && v.y[k] >= b.min[1] && v.y[k] <= b.max[1] && v.z[k] >= b.min[2] && v.z[k] <= b.max[2];
}

/** 这一关有哪些机关（界面第一次见到时说明；顺序就是说的顺序） */
export function mechsOf(lv: LevelData): string[] {
  const out: string[] = [];
  const seen = (id: string, yes: boolean): void => {
    if (yes) out.push(id);
  };
  const items = lv.columns.reduce<QueueItem[]>((a, c) => a.concat(c), []);
  const homes = items.reduce<HomeItem[]>((a, it) => a.concat(homesIn(it)), []);
  seen('hide', homes.some((h) => h.hide === 1));
  seen('pair', homes.some((h) => h.pair !== undefined));
  seen('snow', homes.some((h) => (h.snow ?? 0) > 0));
  seen('double', homes.some((h) => h.c2 !== undefined));
  seen('hollow', items.some((it) => it.t === 'hollow'));
  seen('lock', items.some((it) => it.t === 'lock'));
  seen('knot', homes.some((h) => h.knot !== undefined));
  seen('walnut', items.some((it) => it.t === 'walnut'));
  seen('shutter', (lv.shutters ?? []).length > 0);
  seen('wall', items.some((it) => it.t === 'pecker'));
  seen('shell', (lv.shells ?? []).length > 0);
  seen('gold', homes.some((h) => h.c === 'gold' || h.c2 === 'gold'));
  seen('ice', (lv.ice ?? []).length > 0);
  seen('cage', (lv.cages ?? []).length > 0);
  return out;
}
