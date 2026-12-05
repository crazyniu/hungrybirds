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
  /** 工作位几个（不写 = 5） */
  slots?: number;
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
  /** 出题时用：机关已经减过半、一窝已经加过只数（build.ts 只各试一回） */
  softened?: boolean;
  bigger?: boolean;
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

/**
 * 一层一层搬从第几关起（docs/01 1.6、2.3）：第 1–3 关各教一样（基本玩法、转模型、卡住和结伴），第 4 关起都带，进第 4 关弹说明。
 * 2026-12-05 晚定：原来只有第 21–26 关带，从第 20 关到第 21 关规则突然变了、又没说明
 */
export const RING_FROM = 4;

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

/** 怎么排都松、或者机关放不下的几关：换机关，或者块少的一窝少装几只（窝多了才要动脑） */
const FIX: Record<number, { mechs?: Mechs; cap?: number; slots?: number; columns?: number }> = {
  // 熊猫 2906 块、7 色 3 圈：一圈一圈搬、续玩收紧（2026-12-05 晚）以后 5 个位子会想的只过 15%，带道具也过不去；给 6 个位子
  24: { slots: 6 },
  // 2026-12-05 晚第 1–50 关重出：树、四叶草 5 个位子真规则 20 局一局都过不了（缓口气的关、普通关），和熊猫一样给 6 个。
  // 树的表面几乎全是绿（808 块、十二三窝），3 列里绿的中间夹着里圈的颜色，拿到绿的之前位子就占满了：再多一列
  41: { slots: 6, columns: 4 },
  45: { slots: 6 },
  // 向日葵是第 37 关（难关）后面缓口气的关，5 个位子真规则只过 8/20，比难关还难
  38: { slots: 6 },
  63: { cap: 24 },
  79: { cap: 20 },
  188: { cap: 24 },
  // 小号换装：块少颜色少，一窝装得多，同色怎么拆都挨着；少装几只、多几窝（2026-12-05 重出第 51 关以后时）
  288: { cap: 14 },
  // 原来是核桃放不下改的（换成留着的机关，没有金果粒：模型里没画）；596 原来还有冰晶区，12-05 砍了换蒙泥
  725: { mechs: { hide: 6 } },
  596: { mechs: { hide: 6, pair: 2 } },
};

const FRONT = { yaw: -24, pitch: -20 };
const ALL = { skill: 1, tol: 0.1, quick: 1, luck: 1 };
/**
 * 2026-12-05 起前 20 关的难度（docs/01 2.1）：skill ± tol 是会往前想的一次过的范围，quick、luck 是看见就点、乱点最多过几成。
 * 第 6–9 关好过，第 10、20 关第一次难（教道具），中间的普通
 */
const EARLY = { skill: 0.85, tol: 0.1, quick: 0.6, luck: 0.3 };
const MID = { skill: 0.75, tol: 0.1, quick: 0.4, luck: 0.2 };
const TOUGH = { skill: 0.5, tol: 0.12, quick: 0.2, luck: 0.1 };

/**
 * 第 1–20 关：前 5 关都能过，第 6 关起乱点过不去，第 10、20 关紧（docs/01 2.1）。
 * 机关只有两样（2026-12-05 晚）：结伴第 3 关出、蒙布第 5 关出，之后每关一两样（docs/01 第 9 节）
 */
export const PLAN: LevelPlan[] = [
  { id: 1, model: 'apple', tier: 'teach', columns: 2, cap: 50, ...ALL, view: FRONT, mechs: {} },
  { id: 2, model: 'mushroom', tier: 'teach', columns: 2, cap: 46, ...ALL, view: FRONT, mechs: {}, first: ['green', 'green'] },
  { id: 3, model: 'umbrella', tier: 'normal', columns: 2, cap: 44, ...ALL, view: FRONT, mechs: { pair: 2 } },
  // 第 4 关第一次「一层一层搬」（RING_FROM）：只教这一样，不放结伴（12-05 晚放了 3 组结伴，会往前想的只过 73%）
  { id: 4, model: 'duck', tier: 'normal', columns: 3, cap: 44, ...ALL, view: { yaw: -30, pitch: -20 }, mechs: {} },
  { id: 5, model: 'cactus', tier: 'normal', columns: 3, cap: 36, ...ALL, view: FRONT, mechs: { hide: 3 } },
  { id: 6, model: 'strawberry', tier: 'normal', columns: 3, cap: 40, ...EARLY, view: FRONT, mechs: { hide: 4, pair: 2 } },
  { id: 7, model: 'pineapple', tier: 'normal', columns: 3, cap: 48, ...EARLY, view: FRONT, mechs: { pair: 2, trio: 1 } },
  { id: 8, model: 'cupcake', tier: 'normal', columns: 4, cap: 44, ...EARLY, view: FRONT, mechs: { hide: 4 } },
  { id: 9, model: 'penguin', tier: 'normal', columns: 4, cap: 40, ...EARLY, view: FRONT, mechs: { pair: 3, trio: 1 } },
  { id: 10, model: 'lighthouse', tier: 'hard', columns: 4, cap: 40, ...TOUGH, view: FRONT, mechs: { hide: 4, pair: 3 } },
  { id: 11, model: SPRITE_AT[11], tier: 'normal', columns: 4, cap: 48, ...MID, view: { yaw: -30, pitch: -16 }, mechs: { pair: 3, hide: 3 } },
  { id: 12, model: 'teapot', tier: 'normal', columns: 4, cap: 44, ...MID, view: FRONT, mechs: { hide: 5 } },
  { id: 13, model: SPRITE_AT[13], tier: 'normal', columns: 4, cap: 52, ...MID, view: FRONT, mechs: { pair: 3 } },
  { id: 14, model: 'rocket', tier: 'normal', columns: 3, cap: 40, ...MID, view: FRONT, mechs: { hide: 4, trio: 1 } },
  { id: 15, model: SPRITE_AT[15], tier: 'normal', columns: 4, cap: 36, ...MID, view: { yaw: -24, pitch: -38 }, mechs: { pair: 3, hide: 3 } },
  { id: 16, model: SPRITE_AT[16], tier: 'normal', columns: 4, cap: 44, ...MID, view: FRONT, mechs: { hide: 5, pair: 2 } },
  { id: 17, model: 'turtle', tier: 'normal', columns: 3, cap: 48, ...MID, view: { yaw: -34, pitch: -26 }, mechs: { pair: 2, trio: 1 } },
  { id: 18, model: SPRITE_AT[18], tier: 'normal', columns: 3, cap: 44, ...MID, view: FRONT, mechs: { hide: 5, pair: 2 } },
  { id: 19, model: 'whale', tier: 'normal', columns: 4, cap: 52, ...MID, view: { yaw: -42, pitch: -18 }, mechs: { hide: 5, pair: 3 } },
  { id: 20, model: 'treehouse', tier: 'hard', columns: 4, cap: 48, ...TOUGH, view: FRONT, mechs: { pair: 3, trio: 1, hide: 4 } },
];

// ---------------------------------------------------------------- 第 21 关以后：照关号算出来

/**
 * 机关从第几关起出（docs/01 第 9 节）：2026-12-05 主人看第 11 关「还都是普通玩法」，改成第 3 关起隔一关出一样，第 15 关出齐（同天砍双层，原来第 17 关）；
 * 第 1–20 关照上面的表放，第 21 关起轮着出。之前定过前 50 关出齐（12-05 早些时候）、拉到第 601 关（12-03，#39）。
 * 砍掉的（竹卷帘、玻璃片 12-02；大果块、树洞、果壳、竹笼、核桃、双色果块 12-04；冰晶区、金果粒、木桩墙、双层、雪盖、锁箱、百叶窗、蒙泥、绳结 12-05）不在表里，关卡里不出。
 * 12-05 晚只剩两样：结伴（连体）、蒙布——拿第 21–26 关去掉绳结再量，会往前想的过关率几乎不变，去掉结伴明显变容易（docs/01 第 9 节）
 */
export const INTRO: [keyof Mechs, number][] = [
  ['pair', 3],
  ['hide', 5],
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
 * - 2026-12-05（主人：一样玩法的都删了）：冰晶区和雪盖屋都是「再放几个盒子才开」，留雪盖屋
 * - 2026-12-05（主人：没有实质意义的玩法都不要）：金果粒只是过关多给金币，不改怎么点；12-05 色板缩成 9 色以后模型里也不再画金色。
 *   木桩墙和啄木鸟主人点名不要。这三样 12-05 起不在 INTRO 里，排表也不会排到它们（这张表只管旧的排法）
 * - 2026-12-05（主人看第 22 关：「双层盒子删了，没意义」）：一栋派完换个颜色接着派，和两栋分开排没区别
 * - 2026-12-05 晚（主人：没用的玩法删干净，绳子那样没用也删）：绳结去掉以后会往前想的过关率不变，只是让人等另一列，删
 */
const RETIRED: Partial<Record<keyof Mechs, (keyof Mechs)[]>> = {
  snow: ['hide', 'pair'],
  lock: ['pair', 'hide'],
  shutters: ['pair', 'hide'],
  mud: ['hide', 'pair'],
  knot: ['pair', 'hide'],
  double: ['hide', 'snow', 'pair'],
  gate: ['mud', 'hide', 'snow'],
  glass: ['mud'],
  big: ['mud', 'hide', 'snow'],
  twin: ['mud', 'hide'],
  shell: ['mud'],
  ice: ['mud', 'hide', 'snow'],
  gold: ['mud', 'hide', 'snow'],
  hollow: ['knot', 'shutters', 'lock', 'snow'],
  cages: ['shutters', 'knot', 'lock', 'snow'],
  walnut: ['shutters', 'knot', 'lock', 'snow'],
};

/**
 * 砍掉的那一格换成什么，挑得最少的：留着的里面这一关已经出过、同一关还没有的，近 40 关真正放过几次最少的先，刚放过的往后排；
 * 一样少就按 RETIRED 里的先后。木桩墙、金果粒画在模型里，不拿来补。
 * 2026-12-05：原来固定按 RETIRED 的先后挑第一样，第 201–1000 关冰晶区出了 407 关、绳结 332、百叶窗 309，别的一百四上下
 */
const FILL: readonly (keyof Mechs)[] = ['pair', 'hide'];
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

/** 第 id 关放哪几样：每类里轮着挑出得最少的，用过的隔几关再来；一关三样（新机关首发那一关两样） */
const menus: (keyof Mechs)[][] = [];
function menuOf(id: number): (keyof Mechs)[] {
  while (menus.length <= id - 21) {
    const at = menus.length + 21;
    const rng = new Rng(at * 7919 + 3);
    const fresh = INTRO.find(([, from]) => at >= from && at <= from + 2)?.[0];
    const first = fresh !== undefined && INTRO.some(([, from]) => from === at);
    const out: (keyof Mechs)[] = fresh ? [fresh] : [];
    const want = first ? 2 : 3;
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

/**
 * 第 21 关起的难度（docs/01 2.1，2026-12-05 按同类游戏的做法定）：普通关、难关（末位 4、7）、超难关（末位 0）三档。
 * [会往前想的一次过的中间, 上下差多少, 不动脑的（乱点、看见就点）最多过几成]；难关后面那一关（末位 1、8）取普通档的上沿，缓口气
 */
const BAND: Record<LevelPlan['tier'], [number, number, number]> = { teach: [1, 0, 1], relax: [0.77, 0.05, 0.2], normal: [0.7, 0.1, 0.2], hard: [0.45, 0.1, 0.1], super: [0.28, 0.08, 0.05] };
/** 工作位几个：都是 5 个。2026-12-05 晚试过 4 个、3 个：加了「一圈一圈搬」以后点错一步就要占着位子等一整圈，3 个位子连照着顺序点都过不去 */
const SLOTS_AT: Record<LevelPlan['tier'], number> = { teach: 5, relax: 5, normal: 5, hard: 5, super: 5 };
/** 十关一轮：末位 1、5、8 原来是松的关；现在只管造型挑哪个，难度见 BAND */
const tierOf = (id: number): LevelPlan['tier'] => (id % 10 === 0 ? 'super' : [4, 7].includes(id % 10) ? 'hard' : [1, 5, 8].includes(id % 10) ? 'relax' : 'normal');

/** 从色板里随机挑一串两两分得开的颜色（play.json 的 palette；蓝和紫太近，不进同一关）；have 是已经定了的 */
function colorsFor(rng: Rng, have: readonly string[] = []): string[] {
  const { palette, shade, colors } = playConfig();
  const all = colors.filter((c) => !have.includes(c));
  rng.shuffle(all);
  const out: string[] = [];
  for (const c of all) if ([...have, ...out].every((o) => gapOf(palette[o], palette[c], shade) >= GAP_MIN)) out.push(c);
  return out;
}

/** 外面没有、只在里面的颜色至少几种 */
const INSIDE_MIN = 3;
/** 一关几种颜色（新色板 9 种全用上；2026-12-05 试过 5–7 种：每种颜色露在外面的总比一窝要的多，点上去马上搬完，乱点也过九成） */
const COLORS_MAX = 9;

/**
 * 这个卡通造型怎么鼓：多厚、里面几圈什么颜色，照用它的那一关算。
 * 2026-12-05 起里面三组颜色一圈一圈轮着来（主人：同一个颜色放到不同的层；原来每种颜色只在一处、挨成一大块，外壳一开全露）：
 * A 组 = 造型自己的颜色（表面一层厚，2026-12-05 晚从两层改），B、C 组 = 外面没有的几种对半分；从外往里 A → B → C → A → B → C，每圈一层厚、三大片（两层厚的话模型只有六层上下，一种颜色只在一层）。
 * 任何时候总有一两组颜色还埋着，那些颜色的窝上早了只能占着位子等
 */
export function puffOf(name: string): PuffSpec {
  const id = levelOf.get(name) ?? 0;
  const rng = new Rng(id * 2654435761 + 97);
  const own = spriteColors(name);
  const mixed = [...own];
  rng.shuffle(mixed);
  const group = (list: readonly string[], k: number): string[] => Array.from({ length: Math.min(3, list.length) }, (_, j) => list[(k * 3 + j) % list.length]);
  const inside = colorsFor(rng, own).slice(0, Math.max(INSIDE_MIN, COLORS_MAX - own.length));
  const half = Math.ceil(inside.length / 2);
  const [b, c] = [inside.slice(0, half), inside.slice(half)];
  const inner: string[][] = [group(b, 0), group(c.length ? c : b, 0), group(mixed, 0), group(b, 1), group(c.length ? c : b, 1)];
  return { id: name, sprite: name, seed: id * 131 + 5, wall: false, gold: 0, depth: Math.max(4, Math.min(6, Math.floor(3100 / (spriteArea(name) * 1.5)))), inner, ring: 2, surface: 1 };
}

function later(id: number): LevelPlan {
  const rng = new Rng(id * 40503 + 11);
  // 难度只分普通、难关、超难关：原来松的关（末位 1、5、8）按普通出
  const tier = tierOf(id) === 'relax' ? 'normal' : tierOf(id);
  const [skill, tol, quick] = BAND[[1, 8].includes(id % 10) ? 'relax' : tier];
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
  return { id, model: name, tier, columns: FIX[id]?.columns ?? columns, slots: FIX[id]?.slots ?? SLOTS_AT[tier], cap: FIX[id]?.cap ?? cap, skill, tol, quick, luck: quick, view: { yaw: -24 - rng.rangeI(0, 3) * 6, pitch: -20 }, mechs: FIX[id]?.mechs ?? mechs };
}

/** 第 id 关照什么做 */
export function planOf(id: number): LevelPlan {
  return PLAN.find((x) => x.id === id) ?? later(id);
}
