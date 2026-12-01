import { Rng } from '../../assets/scripts/core/rng/rng';
import { GAP_MIN, gapOf } from '../../assets/scripts/core/critters/shade';
import { KINDS, PATTERNS, SolidSpec } from '../models/solid';
import { PuffSpec, spriteColors } from '../models/sprite';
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
  /** 核桃几颗、绳结几组（两栋一组，分在不同的列）、几列有百叶窗 */
  walnut?: number;
  knot?: number;
  shutters?: number;
  /** 木桩墙：几只啄木鸟（有这一项模型上就有一片墙）；果壳罩：占模型高度的哪一段、要几只鹦鹉敲开 */
  wall?: number;
  shell?: { from: number; to: number; n: number }[];
  /** 金果粒几块（模型里面一小团金色的，过关每块多给 1 个金币）；造型上有黄、橙的关放不了（和金色分不开） */
  gold?: number;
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

/** 第几关用哪个卡通造型（像素图在 tools/models/sprites.ts）：紧的关（末位 4、7、0）用圆滚滚的，里面藏得住颜色 */
export const SPRITE_AT: Record<number, string> = {
  11: 'dog', 13: 'bunny', 15: 'chick', 16: 'fox', 18: 'snowman',
  21: 'fish', 22: 'cherries', 23: 'pear', 24: 'panda', 25: 'carrot', 26: 'melon', 27: 'bear', 28: 'icecream', 29: 'butterfly', 30: 'frog',
  31: 'bell', 32: 'cake', 33: 'ladybird', 34: 'pig', 35: 'tulip', 36: 'pizza', 37: 'owl', 38: 'sunflower', 39: 'octopus', 40: 'burger',
  41: 'tree', 42: 'crab', 43: 'star', 44: 'teddy', 45: 'clover', 46: 'elephant', 47: 'avocado', 48: 'corn', 49: 'crown', 50: 'robot',
  51: 'grapes', 52: 'gift', 53: 'balloon', 54: 'ghost', 55: 'house', 56: 'car', 57: 'heart', 58: 'saucer', 59: 'airballoon', 60: 'cat',
  61: 'starfish', 62: 'snail', 63: 'plane', 64: 'lion', 65: 'leaf', 66: 'banana', 67: 'tiger', 68: 'kite', 69: 'seahorse', 70: 'monkey',
  71: 'flower', 72: 'guitar', 73: 'fries', 74: 'koala', 75: 'moon', 76: 'yacht', 77: 'hedgehog', 78: 'pine', 79: 'dragonfly', 80: 'tortoise',
  81: 'candy', 82: 'bus', 83: 'lobster', 84: 'puffer', 85: 'parasol', 86: 'loco', 87: 'sheep', 88: 'popsicle', 89: 'giraffe', 90: 'cow',
  91: 'raincloud', 92: 'spaceship', 93: 'jellyfish', 94: 'mouse', 95: 'orangeslice', 96: 'submarine', 97: 'duckling', 98: 'hotdog', 99: 'shark', 100: 'toadstool',
  101: 'bulb', 102: 'gamepad', 103: 'seaturtle', 104: 'sun', 105: 'tower', 106: 'ananas', 107: 'cookie', 108: 'cactuspot', 109: 'bluewhale', 110: 'doughnut',
  111: 'shell', 112: 'phone', 113: 'berry', 114: 'redapple', 115: 'muffin', 116: 'dolphin', 117: 'lemon', 118: 'egg', 119: 'camera', 120: 'milk',
};

const FRONT = { yaw: -24, pitch: -20 };
const ALL = { skill: 1, tol: 0.1 };
/** 第 5 关起：认真点基本都能过，但不能乱点也过（一群人九成，旋钮拧到开始有人输为止） */
const CARE = { skill: 0.9, tol: 0.05 };

/** 第 1–20 关：前 7 关都能过，第 8 关起认真点才稳过（docs/01 2.1），机关一样一样出：第 7 关结伴、第 12 关蒙布、第 18 关雪盖（docs/01 第 9 节） */
export const PLAN: LevelPlan[] = [
  { id: 1, model: 'apple', tier: 'teach', columns: 2, cap: 50, ...ALL, view: FRONT, mechs: {} },
  { id: 2, model: 'mushroom', tier: 'teach', columns: 2, cap: 46, ...ALL, view: FRONT, mechs: {}, first: ['green', 'green'] },
  { id: 3, model: 'umbrella', tier: 'normal', columns: 2, cap: 44, ...ALL, view: FRONT, mechs: {} },
  { id: 4, model: 'duck', tier: 'normal', columns: 3, cap: 44, ...ALL, view: { yaw: -30, pitch: -20 }, mechs: {} },
  { id: 5, model: 'cactus', tier: 'normal', columns: 3, cap: 36, ...ALL, view: FRONT, mechs: {} },
  { id: 6, model: 'strawberry', tier: 'normal', columns: 3, cap: 40, ...CARE, view: FRONT, mechs: {} },
  { id: 7, model: 'pineapple', tier: 'normal', columns: 3, cap: 48, ...CARE, view: FRONT, mechs: { pair: 2 } },
  { id: 8, model: 'cupcake', tier: 'normal', columns: 4, cap: 44, ...CARE, view: FRONT, mechs: { pair: 3 } },
  { id: 9, model: 'penguin', tier: 'normal', columns: 4, cap: 40, ...CARE, view: FRONT, mechs: { pair: 3, trio: 1 } },
  { id: 10, model: 'lighthouse', tier: 'normal', columns: 4, cap: 40, ...CARE, view: FRONT, mechs: { pair: 3, trio: 2 } },
  { id: 11, model: SPRITE_AT[11], tier: 'relax', columns: 4, cap: 48, ...CARE, view: { yaw: -30, pitch: -16 }, mechs: {} },
  { id: 12, model: 'teapot', tier: 'normal', columns: 4, cap: 44, ...CARE, view: FRONT, mechs: { hide: 4, pair: 2 } },
  { id: 13, model: SPRITE_AT[13], tier: 'normal', columns: 4, cap: 52, ...CARE, view: FRONT, mechs: { hide: 5, pair: 2 } },
  { id: 14, model: 'rocket', tier: 'normal', columns: 3, cap: 40, ...CARE, view: FRONT, mechs: { hide: 5, pair: 2, trio: 1 } },
  { id: 15, model: SPRITE_AT[15], tier: 'relax', columns: 4, cap: 36, ...CARE, view: { yaw: -24, pitch: -38 }, mechs: { hide: 4, pair: 2 } },
  { id: 16, model: SPRITE_AT[16], tier: 'normal', columns: 4, cap: 44, ...CARE, view: FRONT, mechs: { hide: 6, pair: 3 } },
  { id: 17, model: 'turtle', tier: 'normal', columns: 3, cap: 48, ...CARE, view: { yaw: -34, pitch: -26 }, mechs: { hide: 6, pair: 2, trio: 1 } },
  { id: 18, model: SPRITE_AT[18], tier: 'normal', columns: 3, cap: 44, ...CARE, view: FRONT, mechs: { snow: 3 } },
  { id: 19, model: 'whale', tier: 'normal', columns: 4, cap: 52, ...CARE, view: { yaw: -42, pitch: -18 }, mechs: { snow: 3, pair: 3 } },
  { id: 20, model: 'treehouse', tier: 'normal', columns: 4, cap: 48, ...CARE, view: FRONT, mechs: { snow: 4, pair: 3, trio: 1 } },
];

// ---------------------------------------------------------------- 第 21 关以后：照关号算出来

/** 机关从第几关起出（docs/01 第 9 节）；后面的数是出来以后一关里有它的机会。新机关首发放在松的关（末位 1、6），不放在最紧的关 */
export const INTRO: [keyof Mechs, number, number][] = [
  ['pair', 7, 0.85],
  ['hide', 12, 0.3],
  ['snow', 18, 0.22],
  ['double', 28, 0.22],
  ['lock', 36, 0.3],
  ['hollow', 44, 0.2],
  ['ice', 52, 0.1],
  ['cages', 60, 0.1],
  ['walnut', 71, 0.2],
  ['shutters', 81, 0.15],
  ['knot', 91, 0.2],
  ['wall', 101, 0.15],
  ['shell', 111, 0.12],
  ['gold', 116, 0.3],
];

/** 十关一轮的松紧（docs/01 2.1）：末位 1、5、8 松，4、7 紧，0 最紧；每一段的一次过目标 */
const BANDS: [number, Record<LevelPlan['tier'], number>][] = [
  [50, { teach: 1, relax: 0.92, normal: 0.88, hard: 0.78, super: 0.65 }],
  [100, { teach: 1, relax: 0.92, normal: 0.86, hard: 0.72, super: 0.58 }],
  [200, { teach: 1, relax: 0.92, normal: 0.82, hard: 0.62, super: 0.48 }],
  [Infinity, { teach: 1, relax: 0.9, normal: 0.75, hard: 0.55, super: 0.4 }],
];
const tierOf = (id: number): LevelPlan['tier'] => (id % 10 === 0 ? 'super' : [4, 7].includes(id % 10) ? 'hard' : [1, 5, 8].includes(id % 10) ? 'relax' : 'normal');

/** 从色板里随机挑一串两两分得开的颜色（play.json 的 palette；蓝和紫太近，不进同一关）；have 是已经定了的 */
function colorsFor(rng: Rng, have: readonly string[] = []): string[] {
  const { palette, shade } = playConfig();
  const all = Object.keys(palette).filter((c) => !have.includes(c) && c !== 'wall');
  rng.shuffle(all);
  const out: string[] = [];
  for (const c of all) if ([...have, ...out].every((o) => gapOf(palette[o], palette[c], shade) >= GAP_MIN)) out.push(c);
  return out;
}

/** 这个卡通造型怎么鼓：多厚、里面几圈什么颜色，照用它的那一关算 */
export function puffOf(name: string): PuffSpec {
  const id = Number(Object.keys(SPRITE_AT).find((k) => SPRITE_AT[Number(k)] === name) ?? 0);
  const rng = new Rng(id * 2654435761 + 97);
  const tier = id <= 20 ? 'normal' : tierOf(id);
  const tight = tier === 'hard' || tier === 'super';
  const gold = id > 20 ? (later(id).mechs.gold ?? 0) : 0;
  // 有金果粒的关：里面几圈的颜色也要和金色分得开
  const cols = colorsFor(rng, gold ? [...spriteColors(name), 'gold'] : spriteColors(name)).filter((c) => c !== 'gold');
  const inner: string[][] = [];
  let at = 0;
  for (let k = 0; k < (tight ? 3 : rng.rangeI(2, 3)); k++) {
    const n = Math.min(cols.length - at, rng.rangeI(tight ? 2 : 1, 3));
    if (n <= 0) break;
    inner.push(cols.slice(at, at + n));
    at += n;
  }
  const wall = id > 20 && later(id).mechs.wall !== undefined;
  return { id: name, sprite: name, seed: id * 131 + 5, wall, gold, depth: tier === 'relax' ? 4 : tight ? 6 : 5, inner, ring: tight ? 2 : rng.rangeI(1, 2), innerPattern: PATTERNS[rng.rangeI(0, PATTERNS.length - 1)] };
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
    else if (k === 'walnut') mechs.walnut = rng.rangeI(1, 3);
    else if (k === 'shutters') mechs.shutters = rng.rangeI(1, 2);
    else if (k === 'knot') mechs.knot = rng.rangeI(1, 2);
    else if (k === 'gold') {
      // 造型上的颜色和金色分得开才放
      const { palette, shade } = playConfig();
      const name = SPRITE_AT[id];
      if (name && spriteColors(name).every((c) => gapOf(palette[c], palette.gold, shade) >= GAP_MIN)) mechs.gold = rng.rangeI(12, 30);
    }
    else if (k === 'wall') mechs.wall = rng.rangeI(1, 3);
    else if (k === 'shell') mechs.shell = [{ from: 0, to: 0.16 + rng.randf() * 0.1, n: rng.rangeI(1, 2) }];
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
  return { id, model: SPRITE_AT[id] ?? solidOf(id).id, tier, columns: rng.randf() < 0.3 ? 3 : 4, cap: rng.rangeI(9, 14) * 4, skill, tol: 0.05, view: { yaw: -24 - rng.rangeI(0, 3) * 6, pitch: -20 }, mechs };
}

/** 第 id 关照什么做 */
export function planOf(id: number): LevelPlan {
  return PLAN.find((x) => x.id === id) ?? later(id);
}
