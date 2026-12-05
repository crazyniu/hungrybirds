import { Rng } from '../../assets/scripts/core/rng/rng';
import { GAP_MIN, gapOf } from '../../assets/scripts/core/critters/shade';
import { PuffSpec, spriteArea, spriteColors } from '../models/sprite';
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
  /** 大果块几块、竹卷帘几面、双色果块几块、蒙住颜色的几块、玻璃片占正面几成 */
  big?: number;
  gate?: number;
  twin?: number;
  mud?: number;
  glass?: number;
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
  /** 「看见就点」的、乱点的最多让过几成 */
  quick: number;
  /** 「看见就点」的至少让过几成（前期松的关：大部分玩家走在前几十关，松的关要真松，#39） */
  quickMin?: number;
  luck: number;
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
  71: 'pine', 72: 'dragonfly', 73: 'candy', 74: 'koala', 75: 'moon', 76: 'yacht', 77: 'hedgehog', 78: 'flower', 79: 'guitar', 80: 'tortoise',
  81: 'fries', 82: 'bus', 83: 'lobster', 84: 'puffer', 85: 'parasol', 86: 'loco', 87: 'sheep', 88: 'popsicle', 89: 'giraffe', 90: 'cow',
  91: 'raincloud', 92: 'spaceship', 93: 'jellyfish', 94: 'mouse', 95: 'orangeslice', 96: 'submarine', 97: 'duckling', 98: 'hotdog', 99: 'shark', 100: 'toadstool',
  101: 'bulb', 102: 'gamepad', 103: 'seaturtle', 104: 'sun', 105: 'tower', 106: 'ananas', 107: 'cookie', 108: 'cactuspot', 109: 'bluewhale', 110: 'doughnut',
  111: 'shell', 112: 'phone', 113: 'berry', 114: 'redapple', 115: 'muffin', 116: 'dolphin', 117: 'lemon', 118: 'egg', 119: 'camera', 120: 'milk',
  121: 'raccoon', 122: 'kiwi', 123: 'tractor', 124: 'polarbear', 125: 'mango', 126: 'redpanda', 127: 'pumpkin', 128: 'toucan', 129: 'backpack', 130: 'hippo',
  131: 'dino', 132: 'firetruck', 133: 'hamster', 134: 'snowglobe', 135: 'chili', 136: 'trophy', 137: 'goat', 138: 'parrot', 139: 'igloo', 140: 'zebra',
  141: 'peach', 142: 'helicopter', 143: 'squirrel', 144: 'potato', 145: 'caterpillar', 146: 'clock', 147: 'walrus', 148: 'flamingo', 149: 'windmillhouse', 150: 'unicorn',
  151: 'swan', 152: 'tram', 153: 'eggplant', 154: 'rhino', 155: 'moth', 156: 'piggybank', 157: 'tomato', 158: 'scooter', 159: 'kangaroo', 160: 'fort',
  161: 'macaron', 162: 'policecar', 163: 'chameleon', 164: 'coconut', 165: 'stingray', 166: 'beanie', 167: 'otter', 168: 'tent', 169: 'rooster', 170: 'fishbowl',
  171: 'llama', 172: 'sneaker', 173: 'acorn', 174: 'bellpepper', 175: 'squid', 176: 'planet', 177: 'beaver', 178: 'magnet', 179: 'icecreamtruck', 180: 'dragon',
  181: 'seal', 182: 'toydrum', 183: 'broccoli', 184: 'deer', 185: 'bat', 186: 'mitten', 187: 'onion', 188: 'trumpet', 189: 'medal', 190: 'dragonfruit',
  191: 'camel', 192: 'telescope', 193: 'rockinghorse', 194: 'snowball', 195: 'partyhat', 196: 'beacon', 197: 'sushi', 198: 'rainboot', 199: 'chest', 200: 'piano',
};

/** 第 200 关以后一共做到第几关 */
export const LAST = 1000;
/** 换装的造型至少隔这么多关再出 */
const APART = 100;

/** 第 201 关起用哪个造型：像素图轮着来，一轮一套新颜色（`<像素图>_<第几套>`，tools/models/sprite.ts 的 rowsOf）；紧的关挑圆滚滚的 */
const figures = new Map<number, string>(Object.entries(SPRITE_AT).map(([id, n]) => [Number(id), n]));
const levelOf = new Map<string, number>([...figures].map(([id, n]) => [n, id]));
/** 圆滚滚的程度：像素图的面积 */
const plump = spriteArea;
{
  // 只用前 200 关出过的（收藏里有它的卡片）；太瘦的里面藏不住颜色，怎么排都松，不再出
  const pool = Object.values(SPRITE_AT).filter((n) => plump(n) >= 170);
  let left: string[] = [];
  const times = new Map<string, number>();
  for (let id = 201; id <= LAST; id++) {
    const rng = new Rng(id * 6151 + 29);
    if (left.length === 0) {
      left = [...pool];
      new Rng(id * 31 + 5).shuffle(left);
    }
    const recent = new Set<string>();
    for (let k = id - 1; k > id - APART && k > 0; k--) recent.add((figures.get(k) ?? '').replace(/_\d+$/, ''));
    const free = left.filter((n) => !recent.has(n));
    const from = free.length ? free : pool.filter((n) => !recent.has(n));
    const tight = [0, 4, 7].includes(id % 10);
    // 紧的关从里头挑几个、要最圆的；松的关要最不圆的
    const some = from.slice(0, 8).sort((a, b) => plump(b) - plump(a));
    const name = tight ? some[0] : [1, 5, 8].includes(id % 10) ? some[some.length - 1] : rng.pick(some);
    const at = left.indexOf(name);
    if (at >= 0) left.splice(at, 1);
    const n = (times.get(name) ?? 1) + 1;
    times.set(name, n);
    figures.set(id, `${name}_${n}`);
    levelOf.set(`${name}_${n}`, id);
  }
}

/** 第 id 关的造型名（第 11 关起） */
export const figureAt = (id: number): string => figures.get(id) as string;

/** 前 200 关里这几关原来只有七八种颜色、怎么排都松：里面多几圈颜色 */
const RICH = [63, 71, 79, 81, 83, 88, 92, 95, 103, 109, 155, 168, 181, 188];

/** 怎么排都松、或者机关放不下的几关：换机关，或者块少的一窝少装几只（窝多了才要动脑） */
const FIX: Record<number, { mechs?: Mechs; cap?: number }> = {
  63: { cap: 24 },
  79: { cap: 20 },
  188: { cap: 24 },
  // 小号换装：块少颜色少，一窝装得多，同色怎么拆都挨着；少装几只、多几窝（2026-12-05 重出第 51 关以后时）
  288: { cap: 14 },
  // 原来是核桃放不下改的（换成留着的机关，没有金果粒：模型里没画）
  725: { mechs: { mud: 32, knot: 1 } },
  596: { mechs: { knot: 1, ice: [{ from: 0.75, to: 1, n: 10 }], double: 4 } },
};

const FRONT = { yaw: -24, pitch: -20 };
const ALL = { skill: 1, tol: 0.1, quick: 1, luck: 1 };
/** 第 6 关起：往前想一步的基本都能过，看见就点的要输一些，乱点的过不去（主人 2026-12-01：没有难度不行） */
const CARE = { skill: 0.96, tol: 0.08, quick: 0.8, luck: 0.3 };
const THINK = { skill: 0.9, tol: 0.1, quick: 0.55, luck: 0.15 };
/** 前 20 关里松的两关（11、15）：看见就点的也要过一大半（#39：2026-12-02 版只有两成多） */
const BREATHE = { skill: 0.96, tol: 0.08, quick: 0.95, quickMin: 0.55, luck: 0.3 };
const TOUGH = { skill: 0.72, tol: 0.12, quick: 0.3, luck: 0.1 };

/** 第 1–20 关：前 5 关都能过，第 6 关起乱点过不去，第 10、14、17、20 关紧（docs/01 2.1），机关一样一样出：第 7 关结伴、第 12 关蒙布、第 18 关雪盖（docs/01 第 9 节） */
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
  { id: 10, model: 'lighthouse', tier: 'hard', columns: 4, cap: 40, ...TOUGH, view: FRONT, mechs: { pair: 3, trio: 2 } },
  { id: 11, model: SPRITE_AT[11], tier: 'relax', columns: 4, cap: 48, ...BREATHE, view: { yaw: -30, pitch: -16 }, mechs: {} },
  { id: 12, model: 'teapot', tier: 'normal', columns: 4, cap: 44, ...THINK, view: FRONT, mechs: { hide: 4, pair: 2 } },
  { id: 13, model: SPRITE_AT[13], tier: 'normal', columns: 4, cap: 52, ...THINK, view: FRONT, mechs: { hide: 5, pair: 2 } },
  { id: 14, model: 'rocket', tier: 'hard', columns: 3, cap: 40, ...TOUGH, view: FRONT, mechs: { hide: 5, pair: 2, trio: 1 } },
  { id: 15, model: SPRITE_AT[15], tier: 'relax', columns: 4, cap: 36, ...BREATHE, view: { yaw: -24, pitch: -38 }, mechs: { hide: 4, pair: 2 } },
  { id: 16, model: SPRITE_AT[16], tier: 'normal', columns: 4, cap: 44, ...THINK, view: FRONT, mechs: { hide: 6, pair: 3 } },
  { id: 17, model: 'turtle', tier: 'hard', columns: 3, cap: 48, ...TOUGH, view: { yaw: -34, pitch: -26 }, mechs: { hide: 6, pair: 2, trio: 1 } },
  { id: 18, model: SPRITE_AT[18], tier: 'normal', columns: 3, cap: 44, ...THINK, view: FRONT, mechs: { snow: 3 } },
  { id: 19, model: 'whale', tier: 'normal', columns: 4, cap: 52, ...THINK, view: { yaw: -42, pitch: -18 }, mechs: { snow: 3, pair: 3 } },
  { id: 20, model: 'treehouse', tier: 'super', columns: 4, cap: 48, ...TOUGH, view: FRONT, mechs: { snow: 4, pair: 3, trio: 1 } },
];

// ---------------------------------------------------------------- 第 21 关以后：照关号算出来

/**
 * 机关从第几关起出（docs/01 第 9 节，2026-12-03 改，#39）：前 50 关只出五样，一样玩十几二十关再来下一样，后面越隔越远，第 601 关出完。
 * 大部分玩家打不到第 100 关：前面少学几样、每样玩熟；能打到几百关的人隔几十关还有新东西。首发放在松的关（末位 1）。
 * 竹卷帘、玻璃片 2026-12-02 砍掉了，不在表里；大果块、树洞、果壳、竹笼、核桃、双色果块 2026-12-04 砍掉了（RETIRED），
 * 还留在表里只是为了排表不变（见 RETIRED），关卡里不出
 */
export const INTRO: [keyof Mechs, number][] = [
  ['pair', 7],
  ['hide', 12],
  ['snow', 18],
  ['double', 28],
  ['lock', 41],
  ['big', 51],
  ['wall', 71],
  ['hollow', 125],
  ['ice', 151],
  ['knot', 201],
  ['shell', 225],
  ['gold', 301],
  ['cages', 321],
  ['shutters', 351],
  ['mud', 451],
  ['walnut', 501],
  ['twin', 601],
];
/** 机关分三类：窝上的、队列上的、模型上的。一关从不同的类里挑，免得看着都一样 */
const KINDS: readonly (readonly (keyof Mechs)[])[] = [
  ['pair', 'hide', 'snow', 'double'],
  ['lock', 'hollow', 'walnut', 'shutters', 'knot', 'cages'],
  ['ice', 'wall', 'shell', 'gold', 'big', 'mud', 'gate', 'glass', 'twin'],
];
const kindOf = (k: keyof Mechs): number => KINDS.findIndex((l) => l.includes(k));
/** 占模型上地方的，一关只放一样（叠着看不懂） */
const BODY: readonly (keyof Mechs)[] = ['wall', 'shell', 'ice', 'glass', 'big', 'gate', 'twin'];

/**
 * 不再出的机关 → 依次换成哪一样（这一关已经出过、同一关没有的第一样）。只在发到这一关时换：排表（menuOf）照旧带着它们算，
 * 木桩墙、金果粒画在模型里，排表一动就要重出模型和收藏卡，所以排表不动。
 * - 2026-12-02（主人同意）：竹卷帘玩起来和大果块一样，玻璃片只会让人看错。
 * - 2026-12-04（主人：把没有实质意义的玩法去掉）：核桃、竹笼和雪盖屋、冰晶区一样是「再放几个盒子才开」；树洞只是一列长一点；
 *   果壳和鹦鹉就是另一种木桩墙和啄木鸟；大果块、双色果块只是方块长得不一样，不改变怎么点。规则代码留着（旧存档），见 docs/01 第 9 节
 */
const RETIRED: Partial<Record<keyof Mechs, (keyof Mechs)[]>> = {
  gate: ['ice', 'mud', 'double', 'hide', 'snow'],
  glass: ['mud', 'ice', 'double'],
  big: ['ice', 'mud', 'double', 'hide', 'snow'],
  twin: ['mud', 'ice', 'double', 'hide'],
  shell: ['ice', 'mud', 'double'],
  hollow: ['knot', 'shutters', 'lock', 'snow'],
  cages: ['shutters', 'knot', 'lock', 'snow'],
  walnut: ['shutters', 'knot', 'lock', 'snow'],
};

/**
 * 砍掉的那一格换成什么，挑得最少的：留着的里面这一关已经出过、同一关还没有的，近 40 关真正放过几次最少的先，刚放过的往后排；
 * 一样少就按 RETIRED 里的先后。木桩墙、金果粒画在模型里，不拿来补。
 * 2026-12-05：原来固定按 RETIRED 的先后挑第一样，第 201–1000 关冰晶区出了 407 关、绳结 332、百叶窗 309，别的一百四上下
 */
const FILL: readonly (keyof Mechs)[] = ['ice', 'mud', 'double', 'hide', 'snow', 'pair', 'lock', 'knot', 'shutters'];
const swaps: [keyof Mechs, keyof Mechs | null][][] = [];
/** 排表上的每一样在这一关真正放什么：留着的照旧，砍掉的换成挑得最少的一样（换不了是 null，少放一样） */
function swapped(id: number): [keyof Mechs, keyof Mechs | null][] {
  while (swaps.length <= id - 21) {
    const at = swaps.length + 21;
    const menu = menuOf(at);
    const have: (keyof Mechs)[] = menu.filter((k) => !RETIRED[k]);
    const recent = swaps.slice(-40);
    const score = (a: keyof Mechs): number => {
      const used = recent.filter((s) => s.some(([, x]) => x === a)).length;
      const ago = [1, 2].find((d) => swaps[swaps.length - d]?.some(([, x]) => x === a)) ?? 9;
      return used + (ago === 1 ? 4 : ago === 2 ? 2 : 0);
    };
    swaps.push(
      menu.map((k) => {
        const alt = RETIRED[k];
        if (!alt) return [k, k];
        const order = [...alt.filter((a) => FILL.includes(a)), ...FILL.filter((a) => !alt.includes(a))];
        const ok = order.filter((a) => (INTRO.find(([y]) => y === a)?.[1] ?? Infinity) <= at && !have.includes(a) && !(BODY.includes(a) && have.some((o) => BODY.includes(o))));
        const x = ok.length === 0 ? null : ok.reduce((b, a) => (score(a) < score(b) ? a : b));
        if (x) have.push(x);
        return [k, x];
      }),
    );
  }
  return swaps[id - 21];
}

/** 这一关真正放的机关 */
export const mechsAt = (id: number): (keyof Mechs)[] => swapped(id).flatMap(([, x]) => (x ? [x] : []));

/** 第 id 关放哪几样：每类里轮着挑出得最少的，用过的隔几关再来；松的关两样，别的三样（新机关首发那一关两样） */
const menus: (keyof Mechs)[][] = [];
function menuOf(id: number): (keyof Mechs)[] {
  while (menus.length <= id - 21) {
    const at = menus.length + 21;
    const rng = new Rng(at * 7919 + 3);
    const fresh = INTRO.find(([, from]) => at >= from && at <= from + 2)?.[0];
    const first = fresh !== undefined && INTRO.some(([, from]) => from === at);
    const out: (keyof Mechs)[] = fresh ? [fresh] : [];
    const want = first || tierOf(at) === 'relax' ? 2 : 3;
    // 出得少的、隔得久的先：近四十关出过几次，刚出过的往后排
    const score = (k: keyof Mechs): number => {
      const from = (INTRO.find(([x]) => x === k) as [keyof Mechs, number])[1];
      const used = menus.slice(-40).filter((m) => m.includes(k)).length;
      const ago = [1, 2, 3].find((d) => menus[menus.length - d]?.includes(k)) ?? 9;
      return used / Math.max(6, Math.min(40, at - Math.max(21, from) + 1)) + (ago === 1 ? 1 : ago === 2 ? 0.3 : ago === 3 ? 0.1 : 0) + rng.randf() * 0.04;
    };
    const fits = (k: keyof Mechs): boolean => !out.includes(k) && !(BODY.includes(k) && out.some((o) => BODY.includes(o))) && (k !== 'gold' || goldFits(at));
    const take = (kind: number): void => {
      const l = INTRO.filter(([k, from]) => from <= at && kindOf(k) === kind && fits(k)).map(([k]) => k);
      if (l.length === 0) return;
      const s = new Map(l.map((k) => [k, score(k)]));
      const best = l.sort((x, y) => (s.get(x) as number) - (s.get(y) as number))[0];
      // 模型上的刚出来一两样的时候不天天放它
      if (kind < 2 || (s.get(best) as number) < 0.36) out.push(best);
    };
    // 模型上的、队列上的先放：看得出不一样；窝上的补满
    const kinds = rng.randf() < 0.5 ? [2, 1, 0] : [1, 2, 0];
    for (const kind of kinds) if (out.length < want && !out.some((k) => kindOf(k) === kind)) take(kind);
    for (const kind of [0, 1]) if (out.length < want) take(kind);
    menus.push(out);
  }
  return menus[id - 21];
}

/** 造型上的颜色和金色分得开才放金果粒 */
function goldFits(id: number): boolean {
  const { palette, shade } = playConfig();
  const name = figures.get(id);
  return !!name && spriteColors(name).every((c) => gapOf(palette[c], palette.gold, shade) >= GAP_MIN);
}

/** 十关一轮的松紧（docs/01 2.1）：末位 1、5、8 松，4、7 紧，0 最紧；[会往前想的一次过几成, 看见就点的最多几成] */
const BANDS: [number, Record<LevelPlan['tier'], [number, number]>][] = [
  [50, { teach: [1, 1], relax: [0.92, 0.6], normal: [0.8, 0.4], hard: [0.6, 0.2], super: [0.45, 0.15] }],
  [100, { teach: [1, 1], relax: [0.88, 0.5], normal: [0.72, 0.35], hard: [0.5, 0.18], super: [0.36, 0.12] }],
  [Infinity, { teach: [1, 1], relax: [0.85, 0.45], normal: [0.66, 0.3], hard: [0.44, 0.15], super: [0.3, 0.1] }],
];
const tierOf = (id: number): LevelPlan['tier'] => (id % 10 === 0 ? 'super' : [4, 7].includes(id % 10) ? 'hard' : [1, 5, 8].includes(id % 10) ? 'relax' : 'normal');

/** 从色板里随机挑一串两两分得开的颜色（play.json 的 palette；蓝和紫太近，不进同一关）；have 是已经定了的 */
function colorsFor(rng: Rng, have: readonly string[] = []): string[] {
  const { palette, shade } = playConfig();
  const all = Object.keys(palette).filter((c) => !have.includes(c) && c !== 'wall' && c !== 'glass');
  rng.shuffle(all);
  const out: string[] = [];
  for (const c of all) if ([...have, ...out].every((o) => gapOf(palette[o], palette[c], shade) >= GAP_MIN)) out.push(c);
  return out;
}

/** 这个卡通造型怎么鼓：多厚、里面几圈什么颜色，照用它的那一关算 */
export function puffOf(name: string): PuffSpec {
  const id = levelOf.get(name) ?? 0;
  const rng = new Rng(id * 2654435761 + 97);
  const tier = id <= 20 ? 'normal' : tierOf(id);
  const tight = tier === 'hard' || tier === 'super';
  const gold = id > 20 ? (later(id).mechs.gold ?? 0) : 0;
  // 有金果粒的关：里面几圈的颜色也要和金色分得开
  const cols = colorsFor(rng, gold ? [...spriteColors(name), 'gold'] : spriteColors(name)).filter((c) => c !== 'gold').slice(0, 13 - spriteColors(name).length - (gold ? 1 : 0));
  const inner: string[][] = [];
  let at = 0;
  // 颜色少的造型里面多几圈：一共不到九种颜色的关怎么排都松
  const rich = !tight && (RICH.includes(id) || id > 200) && spriteColors(name).length <= 6;
  for (let k = 0; k < (tight || rich || id <= 20 ? 3 : rng.rangeI(2, 3)); k++) {
    const n = Math.min(cols.length - at, rich ? (k === 0 ? 3 : 2) : tight ? rng.rangeI(2, 3) : 2);
    if (n <= 0) break;
    inner.push(cols.slice(at, at + n));
    at += n;
  }
  const wall = id > 20 && later(id).mechs.wall !== undefined;
  const glass = id > 20 ? later(id).mechs.glass : undefined;
  return { id: name, sprite: name, seed: id * 131 + 5, wall, gold, glass, depth: Math.max(4, Math.min(tier === 'relax' ? 5 : 6, Math.floor(3100 / (spriteArea(name) * 1.5)))), inner, ring: tight ? 2 : rich ? 1 : rng.rangeI(1, 2) };
}

function later(id: number): LevelPlan {
  const rng = new Rng(id * 40503 + 11);
  const tier = tierOf(id);
  const [skill, quick] = (BANDS.find(([upto]) => id <= upto) as (typeof BANDS)[number])[1][tier];
  const mechs: Mechs = {};
  const amount = (k: keyof Mechs, rng: Rng): void => {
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
    else if (k === 'gold') mechs.gold = rng.rangeI(12, 30);
    else if (k === 'big') mechs.big = rng.rangeI(1, 3);
    else if (k === 'gate') mechs.gate = rng.rangeI(1, 2);
    else if (k === 'twin') mechs.twin = rng.rangeI(1, 2);
    else if (k === 'mud') mechs.mud = rng.rangeI(6, 14) * 4;
    else if (k === 'glass') mechs.glass = 0.35 + rng.randf() * 0.15;
    else if (k === 'wall') mechs.wall = rng.rangeI(1, 3);
    else if (k === 'shell') mechs.shell = [{ from: 0, to: 0.16 + rng.randf() * 0.1, n: rng.rangeI(1, 2) }];
  };
  // 砍掉的那样照旧抽一回随机数再扔掉：后面的数（金果粒几块、几列、每窝几只、朝向）和以前一样，画在模型里的金果粒、木桩墙对得上
  const other = new Rng(id * 15013 + 7);
  for (const [k, x] of swapped(id)) {
    amount(k, rng);
    if (x === k) continue;
    delete mechs[k];
    if (x) amount(x, other);
  }
  const name = figureAt(id);
  const columns = rng.randf() < 0.3 ? 3 : 4;
  let cap = rng.rangeI(9, 13) * 4;
  // 第 201 关起，块少的造型一窝少装几只
  if (id > 200) cap = Math.min(cap, Math.max(20, Math.round((spriteArea(name) * 8) / 40 / 2) * 2));
  // 前 50 关松的关：看见就点的也要过一大半（#39）
  const quickMin = tier === 'relax' && id <= 50 ? 0.5 : undefined;
  return { id, model: name, tier, columns, cap: FIX[id]?.cap ?? cap, skill, tol: 0.12, quick, quickMin, luck: tier === 'relax' ? 0.25 : 0.1, view: { yaw: -24 - rng.rangeI(0, 3) * 6, pitch: -20 }, mechs: FIX[id]?.mechs ?? mechs };
}

/** 第 id 关照什么做 */
export function planOf(id: number): LevelPlan {
  return PLAN.find((x) => x.id === id) ?? later(id);
}
