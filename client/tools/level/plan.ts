import { Rng } from '../../assets/scripts/core/rng/rng';
import { GAP_MIN, gapOf } from '../../assets/scripts/core/critters/shade';
import { KINDS, PATTERNS, SolidSpec } from '../models/solid';
import { playConfig } from './common';

// 每一关要做成什么样（docs/01 2.2 那张表）：哪个模型、几列、每家几只、一次过几成、放哪些机关、开局朝向。./run.sh level-build 照它生成。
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
  /** teach 教学 / relax 松 / normal 普通 / hard 紧 / super 最紧（docs/01 2.1） */
  tier: 'teach' | 'relax' | 'normal' | 'hard' | 'super';
  columns: number;
  /** 每窝最多几只：一种颜色攒够这么多就出一窝 */
  cap: number;
  /** 一次过几成（一群水平不同的人）（docs/01 2.1）；0.98 以上 = 都能过，只管别太紧 */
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
const ALL = { skill: 1, tol: 0.1 };

/** 第 1–20 关：都能过（docs/01 2.1），机关一样一样出：第 7 关结伴、第 12 关蒙布、第 18 关雪盖（docs/01 第 9 节） */
export const PLAN: LevelPlan[] = [
  { id: 1, model: 'apple', tier: 'teach', columns: 2, cap: 50, ...ALL, view: FRONT, mechs: {} },
  { id: 2, model: 'mushroom', tier: 'teach', columns: 2, cap: 46, ...ALL, view: FRONT, mechs: {}, first: ['green', 'green'] },
  { id: 3, model: 'umbrella', tier: 'normal', columns: 2, cap: 44, ...ALL, view: FRONT, mechs: {} },
  { id: 4, model: 'duck', tier: 'normal', columns: 3, cap: 44, ...ALL, view: { yaw: -30, pitch: -20 }, mechs: {} },
  { id: 5, model: 'cactus', tier: 'normal', columns: 3, cap: 36, ...ALL, view: FRONT, mechs: {} },
  { id: 6, model: 'strawberry', tier: 'normal', columns: 3, cap: 40, ...ALL, view: FRONT, mechs: {} },
  { id: 7, model: 'pineapple', tier: 'normal', columns: 3, cap: 48, ...ALL, view: FRONT, mechs: { pair: 2 } },
  { id: 8, model: 'cupcake', tier: 'normal', columns: 4, cap: 44, ...ALL, view: FRONT, mechs: { pair: 3 } },
  { id: 9, model: 'penguin', tier: 'normal', columns: 4, cap: 40, ...ALL, view: FRONT, mechs: { pair: 3, trio: 1 } },
  { id: 10, model: 'lighthouse', tier: 'normal', columns: 4, cap: 40, ...ALL, view: FRONT, mechs: { pair: 3, trio: 2 } },
  { id: 11, model: 'sailboat', tier: 'relax', columns: 4, cap: 48, ...ALL, view: { yaw: -30, pitch: -16 }, mechs: {} },
  { id: 12, model: 'teapot', tier: 'normal', columns: 4, cap: 44, ...ALL, view: FRONT, mechs: { hide: 4, pair: 2 } },
  { id: 13, model: 'train', tier: 'normal', columns: 4, cap: 52, ...ALL, view: FRONT, mechs: { hide: 5, pair: 2 } },
  { id: 14, model: 'rocket', tier: 'normal', columns: 3, cap: 40, ...ALL, view: FRONT, mechs: { hide: 5, pair: 2, trio: 1 } },
  { id: 15, model: 'donut', tier: 'relax', columns: 4, cap: 36, ...ALL, view: { yaw: -24, pitch: -38 }, mechs: { hide: 4, pair: 2 } },
  { id: 16, model: 'castle', tier: 'normal', columns: 4, cap: 44, ...ALL, view: FRONT, mechs: { hide: 6, pair: 3 } },
  { id: 17, model: 'turtle', tier: 'normal', columns: 3, cap: 48, ...ALL, view: { yaw: -34, pitch: -26 }, mechs: { hide: 6, pair: 2, trio: 1 } },
  { id: 18, model: 'windmill', tier: 'normal', columns: 3, cap: 44, ...ALL, view: FRONT, mechs: { snow: 3 } },
  { id: 19, model: 'whale', tier: 'normal', columns: 4, cap: 52, ...ALL, view: { yaw: -42, pitch: -18 }, mechs: { snow: 3, pair: 3 } },
  { id: 20, model: 'treehouse', tier: 'normal', columns: 4, cap: 48, ...ALL, view: FRONT, mechs: { snow: 4, pair: 3, trio: 1 } },
];

// ---------------------------------------------------------------- 第 21 关以后：照关号算出来

/** 机关从第几关起出（docs/01 第 9 节）；后面的数是出来以后一关里有它的机会 */
export const INTRO: [keyof Mechs, number, number][] = [
  ['pair', 7, 0.85],
  ['hide', 12, 0.3],
  ['snow', 18, 0.22],
  ['double', 28, 0.22],
  ['lock', 36, 0.3],
  ['hollow', 44, 0.2],
  ['ice', 52, 0.1],
  ['cages', 60, 0.1],
];

/** 十关一轮的松紧（docs/01 2.1）：末位 1、5、8 松，4、7 紧，0 最紧；每一段的一次过目标 */
const BANDS: [number, Record<LevelPlan['tier'], number>][] = [
  [50, { teach: 1, relax: 1, normal: 0.95, hard: 0.85, super: 0.7 }],
  [100, { teach: 1, relax: 1, normal: 0.9, hard: 0.75, super: 0.6 }],
  [200, { teach: 1, relax: 0.95, normal: 0.85, hard: 0.65, super: 0.5 }],
  [Infinity, { teach: 1, relax: 0.9, normal: 0.75, hard: 0.55, super: 0.4 }],
];
const tierOf = (id: number): LevelPlan['tier'] => (id % 10 === 0 ? 'super' : [4, 7].includes(id % 10) ? 'hard' : [1, 5, 8].includes(id % 10) ? 'relax' : 'normal');

/** 从色板里随机挑一串两两分得开的颜色（play.json 的 palette；蓝和紫太近，不进同一关） */
function colorsFor(rng: Rng): string[] {
  const { palette, shade } = playConfig();
  const all = Object.keys(palette);
  rng.shuffle(all);
  const out: string[] = [];
  for (const c of all) if (out.every((o) => gapOf(palette[o], palette[c], shade) >= GAP_MIN)) out.push(c);
  return out;
}

const THICK: readonly SolidSpec['kind'][] = ['cube', 'ball', 'egg', 'drum', 'gem', 'pill', 'hex', 'cone'];

/** 第 id 关（21 起）的造型：形状、大小、花纹、配色都从关号算，相邻的关不重样 */
export function solidOf(id: number): SolidSpec {
  const rng = new Rng(id * 2654435761 + 97);
  const tier = tierOf(id);
  // 紧的关用厚实的造型、里面多几圈颜色（扁的造型里外都露着，怎么排都不紧）
  const tight = tier === 'hard' || tier === 'super';
  const kinds = tight ? THICK : KINDS;
  const kind = kinds[(id * 7 + Math.floor(id / kinds.length) * 3) % kinds.length];
  const big = tier === 'super' ? 1.25 : tier === 'hard' ? 1.1 : tier === 'relax' ? 0.85 : 1;
  const blocks = Math.round((1300 + Math.min(900, (id - 20) * 9) + rng.rangeI(0, 500)) * big);
  const cols = colorsFor(rng);
  const nOuter = tight ? rng.rangeI(4, 5) : rng.rangeI(4, 6);
  const rings = tight ? 3 : rng.rangeI(2, 3);
  const inner: string[][] = [];
  let at = nOuter;
  for (let k = 0; k < rings; k++) {
    const n = Math.min(cols.length - at, rng.rangeI(tight ? 2 : 1, 3));
    if (n <= 0) break;
    inner.push(cols.slice(at, at + n));
    at += n;
  }
  const pick = <T>(l: readonly T[]): T => l[rng.rangeI(0, l.length - 1)];
  return { id: `s${String(id).padStart(3, '0')}`, seed: id * 131 + 5, kind, blocks, outer: cols.slice(0, nOuter), skin: !tight && rng.randf() < 0.3 ? 2 : 1, pattern: pick(PATTERNS), inner, ring: rng.rangeI(1, 2), innerPattern: pick(PATTERNS) };
}

function later(id: number): LevelPlan {
  const rng = new Rng(id * 40503 + 11);
  const tier = tierOf(id);
  const skill = (BANDS.find(([upto]) => id <= upto) as (typeof BANDS)[number])[1][tier];
  const mechs: Mechs = {};
  const amount = (k: keyof Mechs): void => {
    if (k === 'pair') {
      mechs.pair = rng.rangeI(2, 4);
      if (rng.randf() < 0.4) mechs.trio = rng.rangeI(1, 2);
    } else if (k === 'hide') mechs.hide = rng.rangeI(4, 8);
    else if (k === 'snow') mechs.snow = rng.rangeI(2, 5);
    else if (k === 'double') mechs.double = rng.rangeI(2, 5);
    else if (k === 'lock') mechs.lock = rng.rangeI(1, 2);
    else if (k === 'hollow') mechs.hollow = rng.rangeI(1, 2);
    else if (k === 'ice') mechs.ice = [{ from: 0.6 + rng.randf() * 0.15, to: 1, n: rng.rangeI(6, 12) }];
    else if (k === 'cages') mechs.cages = [rng.rangeI(6, 12)];
  };
  // 新机关出来的那一关只带它（最多加个结伴），后面两关也一定有它；别的关在已经出过的里头挑，一关最多三样
  const fresh = INTRO.find(([, from]) => id >= from && id <= from + 2);
  if (fresh) amount(fresh[0]);
  const have = INTRO.filter(([k, from]) => from <= id && k !== fresh?.[0]);
  rng.shuffle(have);
  for (const [k, from, chance] of have) {
    if (Object.keys(mechs).filter((x) => x !== 'trio').length >= (fresh && id === fresh[1] ? 2 : 3)) break;
    if (fresh && id === from) continue;
    if (rng.randf() < chance) amount(k);
  }
  return { id, model: solidOf(id).id, tier, columns: rng.randf() < 0.3 ? 3 : 4, cap: rng.rangeI(9, 14) * 4, skill, tol: 0.08, view: { yaw: -24 - rng.rangeI(0, 3) * 6, pitch: -20 }, mechs };
}

/** 第 id 关照什么做 */
export function planOf(id: number): LevelPlan {
  return PLAN.find((x) => x.id === id) ?? later(id);
}
