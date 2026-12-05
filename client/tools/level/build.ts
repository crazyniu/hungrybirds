// 出题（./run.sh level-build [关…]）：按层切窝 → 一个旋钮定先后 → 轮流发到各列 → 放机关 → 拆开同一列挨着的同色 → 量（盯一列连点的也量），偏了就动旋钮或换一副（最多几步）→ 写 config/levels/level_XXXX.json。
// 做法见 docs/02 7.4、7.5。不逐关找解、不保证不用道具能过（过不了就用道具、续玩）。一关零点几秒；--tries=0 不量、照旋钮的估值直出（一百关不到一秒）。
// 加 --check：不生成，只把已有的关重量一遍、刷新记录的过关率；加 --real：另用真规则各打 20 局对一遍。模型先用 ./run.sh model 生成好。
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { playBot } from '../../assets/scripts/core/critters/bot';
import { BlockGroup, COLOR_MIN, HOME_MAX, HOME_MIN, HomeItem, IceBox, LevelData, QueueItem, checkLevel, groupCells, homeCount, inBox, isProp, levelColors, stackCount, stacked } from '../../assets/scripts/core/critters/level';
import { GameState } from '../../assets/scripts/core/critters/rules';
import { eyeOf, startTurn } from '../../assets/scripts/core/critters/turn';
import { FACES, ModelData, Voxels, encodeCells, isExposed, lookAt } from '../../assets/scripts/core/critters/voxels';
import { Rng } from '../../assets/scripts/core/rng/rng';
import { CONFIG, LEVELS, level, levelIds, levelPath, model, playConfig, saveRoute } from './common';
import { Route, botRoute, playRoute, replay } from '../../assets/scripts/core/critters/route';
import { Status } from '../../assets/scripts/core/critters/rules';
import { Player, Queue, Sim, extraOf, queueOf } from '../../assets/scripts/core/critters/fast';
import { LevelPlan, RING_FROM, planOf } from './plan';
import { BAND, SURFACE, ringOf } from '../models/core';

const play = playConfig();
const SLIP = play.bot.slip;
/** 定稿量几局（一群人、乱点）；试一档量几局；旋钮最多试几档（--tries=N 改，0 = 不量）；每档几副随机数 */
const RUNS = 48;
const LUCKY = 32;
const QUICK = 20;
/** 笨打法量几局（不手滑，只有转模型是随机的） */
const STICK_RUNS = 16;
/**
 * 盯一列连点最多过几成（比「乱点最多几成」宽一点）；加一格（6 格）时再宽一点：道具要有用，但不能用了以后闭眼点就过（主人 2026-12-04）。
 * 挑的时候超出多少算多少（STICK_W）；量得少，同一副量两次也会差一截
 */
const STICK_OVER = 0.15;
/** 超出的部分按几成算进差距（原来折半，第 27 关加一格还是全过；按整的算降到七成半，一次过还在目标里） */
const STICK_W = 1;
const STICK6_OVER = 0.3;
/** 降档也不能松到不动脑就过：乱点、盯一列最多过几成 */
const EASE_LUCK = 0.7;
const EASE_STICK = 0.8;
const STEPS = Number(process.argv.find((a) => a.startsWith('--tries='))?.slice(8) ?? 6);
const SEEDS = 3;
/** 量定稿的种子从这儿起，和调的时候错开 */
const FINAL = 90000;
/** 只重排降档的两套 */
const EASE = process.argv.includes('--ease');
/** --unstack：队列照文件里的，只拆开同一列挨着的同色，重量、重出降档（2026-12-04：前 20 关是更早的出题器出的，有的比现在出的紧，留着它、只拆同色） */
const UNSTACK = process.argv.includes('--unstack');
const pct = (x: number): string => `${Math.round(x * 1000) / 10}%`;

type Col = QueueItem[];

/** 切出来的一窝：攒满的时候剥到第几层（0 = 最外面） */
interface Cut {
  c: string;
  n: number;
  l: number;
}

/** 从外往里一层一层切：每种颜色攒够 cap 只就出一窝，这种颜色到底了剩下的算一窝（不到 HOME_MIN 只就并进上一窝）。skip 的颜色不切（排在最前面的另算） */
function cut(v: Voxels, names: readonly string[], cap: number, skip: readonly boolean[]): Cut[] {
  if (cap > HOME_MAX - HOME_MIN + 1) throw new Error(`每窝上限 ${cap} 太大`);
  const top = Math.max(0, ...v.layer);
  const per = v.byColor.map((list) => {
    const a = new Array<number>(top + 1).fill(0);
    for (const b of list) a[v.layer[b]]++;
    return a;
  });
  const carry = names.map(() => 0);
  const last: (Cut | undefined)[] = names.map(() => undefined);
  const out: Cut[] = [];
  for (let l = 0; l <= top; l++)
    for (let c = 0; c < names.length; c++) {
      if (skip[c]) continue;
      carry[c] += per[c][l];
      const push = (n: number): void => {
        out.push((last[c] = { c: names[c], n, l }));
        carry[c] -= n;
      };
      while (carry[c] >= cap) push(cap);
      // 一圈搬完才搬下一圈（lv.ring）：窝不能跨圈——每一圈的最后一层把零头结掉（跨圈的窝要占着位子等一整圈）
      const ringEnd = l === top || ringOf(l + 1) !== ringOf(l);
      if (carry[c] === 0 || (!ringEnd && per[c].slice(l + 1).some((x) => x > 0))) continue;
      const prev = ringEnd && last[c] && ringOf((last[c] as Cut).l) !== ringOf(l) ? undefined : last[c];
      if (carry[c] < HOME_MIN && prev) {
        prev.n += carry[c];
        carry[c] = 0;
      } else push(carry[c]);
    }
  return out;
}

/** 没量的时候估旋钮用（guess）：原来「里层整体往前提」的两个档，现在只当刻度 */
const MIX_ALL = 0.3;
const MIX_DEEP = 2.4;
/**
 * 旋钮拧到 1 时提前多少（2026-12-05 晚，docs/02 7.4）：
 * - 真陷阱 TRAP_DEEP：往里两圈以上的窝（一圈 = 一组颜色，tools/models/core.ts 的 ringOf），这么多成提到「上两圈为止」那一大段里（那时候它的颜色一块没露，上去只能占着位子等）；
 * - 半陷阱 TRAP_NEXT：里一圈的窝，这么多成提到「上一圈」那一段的后六成（它的颜色刚开始露，够不够要数）。
 */
const TRAP_DEEP = 0.6;
const TRAP_NEXT = 0.45;

/**
 * 排先后、轮流发到各列。先严格按层排（外层在前，层内照 keys），再把一部分里层的窝提前：每一层那一段里都有陷阱，不只开头。
 * 原来的旋钮是把里层整体往最前面提，结果只有开局难、后面随便点（主人 2026-12-05：「开头难后面无脑点」「盒子的顺序不对」）。
 * mix 是唯一的松紧旋钮：越大提前的越多（同一副 keys 下 mix 小的时候提前的，mix 大了还提前）。
 * 同一层的颜色会一段段挨着：发完、放完机关再拆开（unstack）
 */
function deal(homes: readonly Cut[], keys: readonly number[], mix: number, top: number, columns: number): { cols: Col[]; layer: Map<QueueItem, number> } {
  const base = homes.map((h, i) => ({ h, k: keys[i] })).sort((a, b) => a.h.l - b.h.l || a.k - b.k);
  // 每一圈颜色（表面一圈，往里每 BAND 层一圈，tools/models/core.ts）在队列里占哪一段
  const rings = ringOf(top) + 1;
  const span: [number, number][] = [];
  for (let g = 0; g < rings; g++) {
    const from = base.findIndex((x) => ringOf(x.h.l) === g);
    const end = span[g - 1]?.[1] ?? 0;
    span.push(from < 0 ? [end, end] : [from, from + base.filter((x) => ringOf(x.h.l) === g).length]);
  }
  const list = base
    .map((x, i) => {
      const g = ringOf(x.h.l);
      // 每窝固定的两个随机数（从 key 里再取）：提不提前、提到那一段的哪儿
      const r = (x.k * 7.13) % 1;
      const u = (x.k * 31.7) % 1;
      // 真陷阱：往里两圈以上的，提到「上两圈为止」那一大段里的任何地方
      if (g >= 2 && r < TRAP_DEEP * mix) return { h: x.h, s: u * span[g - 2][1] };
      // 半陷阱：提到上一圈那一段的后六成
      if (g >= 1 && r < (g >= 2 ? TRAP_DEEP + TRAP_NEXT : TRAP_NEXT) * mix) return { h: x.h, s: span[g - 1][0] + (0.4 + 0.6 * u) * (span[g - 1][1] - span[g - 1][0]) };
      return { h: x.h, s: i + 0.5 };
    })
    .sort((a, b) => a.s - b.s);
  const cols: Col[] = Array.from({ length: columns }, () => []);
  const layer = new Map<QueueItem, number>();
  list.forEach((x, i) => {
    const it: HomeItem = { t: 'home', c: x.h.c, n: x.h.n };
    layer.set(it, x.h.l);
    cols[i % columns].push(it);
  });
  return { cols, layer };
}

/** 开局两列的队首换成最外面一层切出来的窝：总有一步可走 */
function openers(cols: Col[], layer: ReadonlyMap<QueueItem, number>, shut: readonly number[]): void {
  const outer = (it: QueueItem | undefined): boolean => it !== undefined && layer.get(it) === 0;
  // 开局窗子关着的列点不了，不算
  const free = cols.filter((_, i) => !shut.includes(i));
  let ok = free.filter((c) => outer(c[0])).length;
  for (const c of free) {
    if (ok >= 2) return;
    if (outer(c[0])) continue;
    const k = c.findIndex(outer);
    if (k <= 0) continue;
    [c[0], c[k]] = [c[k], c[0]];
    ok++;
  }
}

const plain = (it: QueueItem | undefined): it is HomeItem => it?.t === 'home' && it.pair === undefined && it.knot === undefined && it.c2 === undefined && !it.snow && !it.hide;

/** 机关数量减半（至少留 1；蒙泥按 4 块一份） */
function halve(m: LevelPlan['mechs']): LevelPlan['mechs'] {
  const out: LevelPlan['mechs'] = { ...m };
  for (const [k, v] of Object.entries(m)) {
    if (typeof v !== 'number') continue;
    (out as Record<string, number>)[k] = k === 'mud' ? Math.max(8, Math.floor(v / 8) * 4) : Math.max(1, Math.floor(v / 2));
  }
  return out;
}

/** 一关最多几窝上下 */
const HOMES = 30;

/** 蒙布、雪盖、绳结多半放在各列后半段（2026-12-05：后半局剩下的颜色都露着，靠机关逼人想先点哪个） */
const LATE_SHARE = 0.65;
const LATE_FROM = 0.4;
/** 每样机关的第一个放在前几排（0 是队首，不放；1、2 开局就露着） */
const FRONT_ROWS = 2;

/** 带机关的窝最多占几成（2026-12-05 晚：第 21、26 关一半以上的窝带机关，个个都特别就没有特别的了） */
const MECH_SHARE = 1 / 3;

/** 蒙布、结伴（两栋、三栋）一共占的窝超过 MECH_SHARE 就按比例减，每样至少留一个 */
export function capMechs(m: LevelPlan['mechs'], homes: number): LevelPlan['mechs'] {
  const used = (x: LevelPlan['mechs']): number => (x.hide ?? 0) + (x.pair ?? 0) * 2 + (x.trio ?? 0) * 3;
  const budget = Math.floor(homes * MECH_SHARE);
  if (used(m) <= budget) return m;
  const k = budget / used(m);
  const out: LevelPlan['mechs'] = { ...m };
  for (const key of ['hide', 'pair', 'trio'] as const) if (m[key]) out[key] = Math.max(key === 'trio' ? 0 : 1, Math.floor((m[key] as number) * k));
  // 两栋的减成 0 个以后三栋的也去掉（还超的话）
  if (used(out) > budget && out.trio) out.trio = 0;
  return out;
}

/** 把机关放进去（docs/12 的生成约束）：开头几栋不放，免得一上来就看不懂 */
function decorate(cols: Col[], p: LevelPlan, rng: Rng): boolean {
  const m = capMechs(p.mechs, cols.reduce((x, c) => x + c.length, 0));
  const spots = (from: number, ok: (it: QueueItem) => boolean): [number, number][] => cols.flatMap((c, i) => c.map((_, r): [number, number] => [i, r]).filter(([, r]) => r >= from && ok(c[r])));
  /** 挑一处：LATE_SHARE 的机会从各列后 60% 里挑 */
  const late = (list: [number, number][]): [number, number] => {
    const back = list.filter(([i, r]) => r >= cols[i].length * LATE_FROM);
    return rng.pick(back.length && rng.randf() < LATE_SHARE ? back : list);
  };
  /** 每样机关的第一个放在前 FRONT_ROWS 排（第 2、3 排）：开局就看得见这一关有什么（主人 2026-12-05 看第 22 关：「也没见什么机关」），后面的照 late 放 */
  const placed = new Set<string>();
  const where = (kind: string, list: [number, number][]): [number, number] => {
    if (placed.has(kind)) return late(list);
    const front = list.filter(([, r]) => r <= FRONT_ROWS);
    return rng.pick(front.length ? front : list);
  };
  // 双层：把另一栋叠到下面
  for (let k = 0; k < (m.double ?? 0); k++) {
    const a = rng.pick(spots(1, plain));
    const b = rng.pick(spots(2, plain));
    const x = cols[a[0]][a[1]] as HomeItem;
    const y = cols[b[0]][b[1]] as HomeItem;
    if (x === y || x.c === y.c) {
      k -= rng.randf() < 0.9 ? 1 : 0;
      continue;
    }
    x.c2 = y.c;
    x.n2 = y.n;
    cols[b[0]].splice(b[1], 1);
  }
  // 结伴：同一列前后挨着，或者左右两列同一排；多半同色
  let group = 0;
  const join = (n: number): boolean => {
    for (let t = 0; t < 60; t++) {
      const [i, r] = where('pair', spots(1, plain));
      const at: [number, number][] = [[i, r]];
      const side = rng.randf() < 0.6;
      for (let k = 1; k < n; k++) at.push(side ? [i + k, r] : [i, r + k]);
      if (!at.every(([a, b]) => plain(cols[a]?.[b]))) continue;
      const head = cols[i][r] as HomeItem;
      if (rng.randf() < 0.7) {
        // 换成同色的
        const same = spots(1, (it) => plain(it) && it.c === head.c).filter(([a, b]) => !at.some(([x, y]) => x === a && y === b));
        if (same.length < n - 1) continue;
        for (let k = 1; k < n; k++) {
          const s = same.splice(rng.rangeI(0, same.length - 1), 1)[0];
          const [a, b] = at[k];
          [cols[a][b], cols[s[0]][s[1]]] = [cols[s[0]][s[1]], cols[a][b]];
        }
      }
      group++;
      placed.add('pair');
      for (const [a, b] of at) (cols[a][b] as HomeItem).pair = group;
      return true;
    }
    return false;
  };
  for (let k = 0; k < (m.trio ?? 0); k++) if (!join(3)) return false;
  for (let k = 0; k < (m.pair ?? 0); k++) if (!join(2)) return false;
  // 树洞：一列里连着的 2–4 栋收进去
  for (let k = 0; k < (m.hollow ?? 0); k++) {
    let done = false;
    for (let t = 0; t < 60 && !done; t++) {
      const [i, r] = rng.pick(spots(1, plain));
      const n = rng.rangeI(2, 4);
      const list = cols[i].slice(r, r + n);
      if (list.length < n || !list.every(plain)) continue;
      cols[i].splice(r, n, { t: 'hollow', list: list as HomeItem[] });
      done = true;
    }
    if (!done) return false;
  }
  // 锁箱挡在一列，钥匙在另一列
  for (let k = 0; k < (m.lock ?? 0); k++) {
    const a = rng.rangeI(0, cols.length - 1);
    const b = (a + rng.rangeI(1, cols.length - 1)) % cols.length;
    const cutAt = (c: Col): number => rng.rangeI(1, Math.max(1, c.length - 2));
    const x = placed.has('lock') ? cutAt(cols[a]) : rng.rangeI(1, Math.max(1, Math.min(FRONT_ROWS, cols[a].length - 2)));
    const y = cutAt(cols[b]);
    if (broken(cols[a], x) || broken(cols[b], y)) {
      k -= rng.randf() < 0.95 ? 1 : 0;
      continue;
    }
    placed.add('lock');
    cols[a].splice(x, 0, { t: 'lock' });
    cols[b].splice(y, 0, { t: 'key' });
  }
  // 啄木鸟（有墙的关）、鹦鹉（有果壳罩的关，比要敲的次数多一只）：插在各列中间，到了队首自己飞走
  const birds: ('pecker' | 'parrot')[] = [...Array.from({ length: m.wall ?? 0 }, (): 'pecker' => 'pecker'), ...Array.from({ length: m.shell?.length ? Math.max(...m.shell.map((b) => b.n)) + 1 : 0 }, (): 'parrot' => 'parrot')];
  for (let k = 0; k < birds.length; k++) {
    const c = rng.rangeI(0, cols.length - 1);
    // 排得靠前：鸟来晚了，罩着的、墙后面的颜色一直搬不了，谁打都过不去
    const at = rng.rangeI(1, Math.max(1, Math.min(cols[c].length - 1, 2 + k)));
    if (broken(cols[c], at)) {
      k -= rng.randf() < 0.95 ? 1 : 0;
      continue;
    }
    cols[c].splice(at, 0, { t: birds[k] });
  }
  // 绳结：两栋一组，分在不同的列（docs/12 2.5）
  for (let k = 0; k < (m.knot ?? 0); k++) {
    let done = false;
    for (let t = 0; t < 60 && !done; t++) {
      const a = where('knot', spots(1, plain));
      const b = late(spots(1, plain));
      if (a[0] === b[0]) continue;
      (cols[a[0]][a[1]] as HomeItem).knot = k + 1;
      (cols[b[0]][b[1]] as HomeItem).knot = k + 1;
      placed.add('knot');
      done = true;
    }
    if (!done) return false;
  }
  // 核桃：插在一列的中间，要敲的次数照它排在第几排（太靠前的敲得少）
  for (let k = 0; k < (m.walnut ?? 0); k++) {
    const c = rng.rangeI(0, cols.length - 1);
    const at = rng.rangeI(1, Math.max(1, cols[c].length - 2));
    if (broken(cols[c], at)) {
      k -= rng.randf() < 0.95 ? 1 : 0;
      continue;
    }
    cols[c].splice(at, 0, { t: 'walnut', n: Math.max(2, Math.min(8, at + rng.rangeI(1, 3))) });
  }
  for (let k = 0; k < (m.snow ?? 0); k++) {
    const ok = spots(1, plain);
    if (ok.length === 0) return false;
    const [i, r] = where('snow', ok);
    (cols[i][r] as HomeItem).snow = Math.max(2, Math.min(15, Math.round((r + 0.5) * cols.length * (0.6 + rng.randf() * 0.9))));
    placed.add('snow');
  }
  for (let k = 0; k < (m.hide ?? 0); k++) {
    // 结伴的不蒙：要看得出一组有几窝、要留几个空位
    const ok = spots(1, (it) => it.t === 'home' && !it.hide && it.snow === undefined && it.pair === undefined);
    if (ok.length === 0) return false;
    const [i, r] = where('hide', ok);
    (cols[i][r] as HomeItem).hide = 1;
    placed.add('hide');
  }
  return true;
}

/**
 * 把同一列挨着的同色拆开：放机关（双层叠走一栋、结伴换色）以后也会挨上。只和别处的普通窝对换，先找同一排、再找近的排（不怎么改先后，难度不跑），
 * 对换以后两处都不能再挨着同色；队首不动（开局那两列的队首是挑过的）。拆不开的留着，返回还剩几处
 */
/** 拆完还挨着的同色超过两处（每列最后 4 栋不算，和单测「不动脑过不去」同一把尺子）：1，否则 0 */
const leftStacks = (cols: Col[]): number => (stackCount(cols.map((c) => c.slice(0, Math.max(0, c.length - 4)))) > 2 ? 1 : 0);

function unstack(cols: Col[]): number {
  let left = 0;
  const bad = (c: Col, r: number): boolean => stacked(c, r) || stacked(c, r + 1);
  for (let i = 0; i < cols.length; i++)
    for (let r = 1; r < cols[i].length; r++) {
      if (!stacked(cols[i], r)) continue;
      // 挪下面那栋；它不是普通窝就挪上面那栋（不是队首才行）
      const at = plain(cols[i][r]) ? r : r - 1 >= 1 && plain(cols[i][r - 1]) ? r - 1 : -1;
      let done = false;
      for (let d = 0; d <= 6 && !done && at >= 0; d++)
        for (const rr of d === 0 ? [at] : [at - d, at + d])
          for (let j = 0; j < cols.length && !done; j++) {
            if (rr < 1 || rr >= cols[j].length || (j === i && rr === at) || !plain(cols[j][rr])) continue;
            [cols[i][at], cols[j][rr]] = [cols[j][rr], cols[i][at]];
            if (!bad(cols[i], at) && !bad(cols[j], rr) && !stacked(cols[i], r)) done = true;
            else [cols[i][at], cols[j][rr]] = [cols[j][rr], cols[i][at]];
          }
      if (!done) left++;
    }
  return left;
}

/** 在这里插一项会把一组结伴拆开 */
function broken(c: Col, at: number): boolean {
  const a = c[at - 1];
  const b = c[at];
  return a?.t === 'home' && b?.t === 'home' && a.pair !== undefined && a.pair === b.pair;
}

// ---------------------------------------------------------------- 量


const simOf = (lv: LevelData, m: ModelData): Sim => {
  const v = new Voxels(m);
  return new Sim(m, lv.slots, extraOf(lv), play.rules.shown, eyeOf(startTurn(lv.view), v.center, v.radius * play.bot.eyeRadii));
};

/** 这种打法 n 局过几成（边打边转模型） */
function rate(sim: Sim, q: Queue, n: number, seed: number, who: Player, slip = SLIP): number {
  let won = 0;
  for (let k = 0; k < n; k++) if (sim.play(q, who, new Rng((seed + k) * 7919 + 13), slip) === 0) won++;
  return won / n;
}

/** 认真打的人：先搬得完的、再往前看一步；一半几乎不手滑，一半偶尔手滑（docs/02 7.5）。一关的难度按它定 */
const CROWD: readonly [Player, number][] = [['plan', 0], ['plan', 0.05], ['look', 0.05], ['plan', 0.1]];

/** 认真打的人一次过几成 */
function crowd(sim: Sim, q: Queue, n: number, seed: number): number {
  let won = 0;
  for (let k = 0; k < n; k++) {
    const [who, slip] = CROWD[k % CROWD.length];
    if (sim.play(q, who, new Rng((seed + k) * 7919 + 13), slip) === 0) won++;
  }
  return won / n;
}

/** 认真打的人：一次过几成；输的局里搬完 LATE_AT 以后才输的占几成（没输过算 1） */
function crowdLate(sim: Sim, q: Queue, n: number, seed: number): { win: number; late: number } {
  sim.reset(q);
  const total = sim.left;
  let won = 0;
  let lost = 0;
  let late = 0;
  for (let k = 0; k < n; k++) {
    const [who, slip] = CROWD[k % CROWD.length];
    const left = sim.play(q, who, new Rng((seed + k) * 7919 + 13), slip);
    if (left === 0) won++;
    else {
      lost++;
      if (1 - left / total >= LATE_AT) late++;
    }
  }
  return { win: won / n, late: lost ? late / lost : 1 };
}

/** 会往前想的搬完一半以后换成不动脑的（盯一列、乱点轮着）接着打，过几成 */
function midDumb(sim: Sim, q: Queue, n: number, seed: number): number {
  sim.reset(q);
  const at = Math.floor(sim.left / 2);
  let won = 0;
  for (let k = 0; k < n; k++) if (sim.play(q, 'plan', new Rng((seed + k) * 7919 + 13), 0, 0.35, undefined, { at, who: k % 2 === 0 ? 'stick' : 'random' }) === 0) won++;
  return won / n;
}

/**
 * 每一段要不要想（2026-12-05 晚，主人：「开头难后面无脑点」）：会往前想的打 n 局，按搬掉的块数分四段，
 * 每段里「队首有的上去就搬得完、有的搬不完」的步数占几成（都搬得完 = 随便点，不算）
 */
function choices(sim: Sim, twin: Sim, q: Queue, n: number, seed: number): number[] {
  const mixed = [0, 0, 0, 0];
  const all = [0, 0, 0, 0];
  for (let k = 0; k < n; k++) {
    let total = 0;
    sim.play(q, 'plan', new Rng((seed + k) * 7919 + 13), 0, 0.35, () => {
      if (total === 0) total = sim.v.n;
      if (sim.left === 0) return;
      const open = sim.legal();
      if (open.length < 2) return;
      let safe = 0;
      for (const c of open) {
        twin.copy(sim);
        twin.tap(c);
        if (twin.free >= sim.free) safe++;
      }
      const at = Math.min(3, Math.floor((1 - sim.left / total) * 4));
      all[at]++;
      if (safe > 0 && safe < open.length) mixed[at]++;
    });
  }
  return mixed.map((x, i) => (all[i] ? x / all[i] : 0));
}
/** 前三段每段至少这么多成的步数要想；差多少算多少进差距 */
const CHOICE_MIN = 0.3;
const CHOICE_RUNS = 6;

/** 会打的输的局里，还空着两格以上就没得点的占几成（机关互相卡死，不是位子满了）：不要这种 */
function locked(sim: Sim, q: Queue, n: number): number {
  let lost = 0;
  let dead = 0;
  for (let k = 0; k < n; k++)
    if (sim.play(q, k % 2 === 0 ? 'plan' : 'color', new Rng((600 + k) * 7919 + 13), SLIP) > 0) {
      lost++;
      if (sim.free >= 2) dead++;
    }
  return dead / Math.max(lost, n / 4);
}

/** 不动脑的「盯一列连点」过几成：5 格、加一格的 6 格；再数同一列挨着的同色有几处 */
function dumbOf(lv: LevelData, m: ModelData, names: readonly string[]): [number, number, number] {
  const q = queueOf(lv.columns, names);
  const six = simOf({ ...lv, slots: lv.slots + 1 }, m);
  return [rate(simOf(lv, m), q, STICK_RUNS, FINAL, 'stick', 0), rate(six, q, STICK_RUNS, FINAL, 'stick', 0), lv.columns.reduce((a, c) => a + c.filter((_, r) => stacked(c, r)).length, 0)];
}

/** 开局：至少两列点得了、点上去有活 */
function opens(sim: Sim, q: Queue): boolean {
  sim.reset(q);
  let n = 0;
  for (const i of sim.legal()) if ((sim.group(i) ?? []).every((g) => sim.exposed(g.it.f[0][0]) >= g.it.f[0][1] * 0.6)) n++;
  return n >= 2;
}

/** 教转模型的关：排在最前面的这几种颜色，开局朝向一块都看不见 */
function checkFirst(lv: LevelData, m: ModelData, first: readonly HomeItem[]): string[] {
  const s = GameState.fromLevel(lv, m, play.rules, 1, 0);
  const look = new Uint8Array(s.vox.n);
  const out = s.vox.outside(s.vox.grid);
  const eye = eyeOf(startTurn(lv.view), s.vox.center, s.vox.radius * play.bot.eyeRadii);
  lookAt(s.vox, s.vox.grid, out, new Uint8Array(s.vox.n).fill(1), eye, Math.cos((play.rules.faceAngle * Math.PI) / 180), look);
  return first.filter((it) => s.vox.byColor[s.colors.indexOf(it.c)].some((b) => look[b] === 2)).map((it) => `开局就看得见排在最前面的 ${it.c}`);
}

// ---------------------------------------------------------------- 生成

/** 模型上的整块（大果块、竹卷帘、双色果块）和蒙住颜色的：随机找地方放，不和冰、果壳、彼此重叠 */
function placeBlocks(lv: LevelData, v: Voxels, names: readonly string[], p: LevelPlan): void {
  const rng = new Rng(p.id * 4973 + 3);
  const out = v.outside(v.grid);
  const used = new Set<number>();
  const boxes: IceBox[] = [...(lv.ice ?? []), ...(lv.shells ?? [])];
  const groups: BlockGroup[] = [];
  const left = v.byColor.map((l) => l.length);
  // 开局朝着玩家的那几面才放：一进关就看得见
  const eye = eyeOf(startTurn(lv.view), [0, 0, 0], 1);
  const faces = FACES.map((f, i) => [f, i] as const).filter(([f]) => f[0] * eye[0] + f[1] * eye[1] + f[2] * eye[2] > 0.3);
  const put = (kind: BlockGroup['kind']): void => {
    for (let t = 0; t < 20000; t++) {
      const b = rng.rangeI(0, v.n - 1);
      const [f, side] = rng.pick(faces);
      if (!out[v.cellOf[b] + v.step[side]]) continue;
      const axis = f.findIndex((x) => x !== 0) as 0 | 1 | 2;
      // 越到后面要得越小
      const small = t > 12000 ? 1 : 0;
      const size: [number, number, number] = [rng.rangeI(3, kind === 'gate' ? 6 - small : 4 - small), rng.rangeI(3, kind === 'gate' ? 6 - small : 4 - small), rng.rangeI(3, 4 - small)];
      if (kind === 'gate') size[axis] = 1;
      else size[axis] = rng.rangeI(2, 3 - small);
      const at = [v.x[b], v.y[b], v.z[b]];
      const min = at.map((x, a) => (a === axis ? (f[a] > 0 ? x - size[a] + 1 : x) : x - rng.rangeI(0, size[a] - 1))) as [number, number, number];
      const g: BlockGroup = { kind, min, max: min.map((x, a) => x + size[a] - 1) as [number, number, number] };
      const cells = groupCells(v, g);
      const n = size[0] * size[1] * size[2];
      if (cells.length !== n || cells.some((k) => used.has(k) || isProp(names[v.color[k]]) || boxes.some((x) => inBox(v, k, x)))) continue;
      // 朝外的那一层大半要露着，而且大半是一个颜色（不盖掉眼睛、花纹）
      const pos = (k: number, a: number): number => (a === 0 ? v.x[k] : a === 1 ? v.y[k] : v.z[k]);
      const front = cells.filter((k) => pos(k, axis) === at[axis]);
      if (front.filter((k) => out[v.cellOf[k] + v.step[side]]).length < front.length * (kind === 'gate' ? 0.8 : 0.6)) continue;
      const count = new Map<number, number>();
      for (const k of front) count.set(v.color[k], (count.get(v.color[k]) ?? 0) + 1);
      const [main, many] = [...count].sort((x, y) => y[1] - x[1])[0];
      if (many < front.length * 0.8) continue;
      // 刷成一种颜色（双色的一半一种）；别的颜色不能被刷没
      const cut: 0 | 1 | 2 = ([0, 1, 2] as const).find((a) => a !== axis && size[a] >= 3) ?? 0;
      const half = min[cut] + Math.ceil(size[cut] / 2);
      const others = names.map((_, c) => c).filter((c) => c !== main && !isProp(names[c]));
      const other = rng.pick(others);
      const paint = (k: number): number => (kind === 'twin' && pos(k, cut) >= half ? other : main);
      const after = left.slice();
      for (const k of cells) {
        after[v.color[k]]--;
        after[paint(k)]++;
      }
      if (after.some((x) => x < COLOR_MIN)) continue;
      if (kind === 'gate') Object.assign(g, { axis: rng.pick(([0, 1, 2] as const).filter((a) => a !== axis)), dir: rng.randf() < 0.5 ? 1 : -1 });
      for (const k of cells) {
        used.add(k);
        v.color[k] = paint(k);
      }
      after.forEach((x, c) => (left[c] = x));
      groups.push(g);
      return;
    }
    console.error(`  第 ${p.id} 关放不下 ${kind}`);
  };
  for (const kind of ['big', 'gate', 'twin'] as const) for (let k = 0; k < (p.mechs[kind] ?? 0); k++) put(kind);
  if (groups.length) lv.groups = groups;
  if (p.mechs.mud) {
    // 隔一格蒙一块（每一块的六个邻格都不蒙）：旁边总有能先搬的
    const all: number[] = [];
    for (let b = 0; b < v.n; b++) if ((v.x[b] + v.y[b] + v.z[b]) % 2 === 0 && isExposed(v, out, b) && !used.has(b) && !isProp(names[v.color[b]]) && !boxes.some((x) => inBox(v, b, x))) all.push(b);
    // 挑一块起，离它近的那些：成片才看得出是一块地方蒙着
    // 从开局看得见的那面里挑
    const near = all.filter((b) => faces.some(([, side]) => out[v.cellOf[b] + v.step[side]]));
    const c = rng.pick(near.length ? near : all);
    all.sort((a, b) => (v.x[a] - v.x[c]) ** 2 + (v.y[a] - v.y[c]) ** 2 + (v.z[a] - v.z[c]) ** 2 - ((v.x[b] - v.x[c]) ** 2 + (v.y[b] - v.y[c]) ** 2 + (v.z[b] - v.z[c]) ** 2));
    lv.mud = all.slice(0, p.mechs.mud).sort((a, b) => a - b);
  }
}

/** 定稿过得这么多就不降档（docs/01 2.5：本来就都能过的关不用降；用记 check 的那把尺子量） */
const EASE_SKIP = 0.9;
/** 确认的时候：换定稿记 check 的那把尺子（RUNS 局、FINAL 那批种子，挑的时候没用过）再量，要比定稿多过这么多才留 */
const EASE_SURE = 0.1;
/** 两档时第二档要比第一档多过这么多，不然只留一档 */
const EASE_GAIN = 0.05;

/**
 * 更松的两套队列（docs/01 2.5）：从松的旋钮里一副副试（0 = 严格按层），够松了就停。
 * 原来定稿也放在候选里：换先后松不下来时两档就是定稿原样（连输 4 次、8 次换上去等于没降），第一档也常常就是第二档；
 * 而且只量 20 局（一局 5 个点），差不多的也当成更松。
 * 现在两把尺子：rateOf 挑（会往前想的 RUNS 局，一批种子），sure 确认（记 check 的那把：RUNS 局、FINAL 那批种子，挑的时候没用过）。
 * 定稿用 sure 量已经过 EASE_SKIP 的不降；候选里和定稿一样的不要；用 rateOf 量比定稿松的才算候选。
 * 第二档是过得最多的那套，第一档挑在两者中间附近的；再用 sure 和定稿比，多过 EASE_SURE 才留；
 * 留下两套时按 sure 排先后，第二档不比第一档多过 EASE_GAIN 就只留第二档（连输 8 次还是它）。返回每档的队列和 sure 量的过关率。
 * 一套都没松下来就不降（返回 []，打印出来要人看：难度在模型和机关上，不在先后）
 */
function easier(make: (mix: number, seed: number) => Col[] | null, rateOf: (c: Col[]) => number, sure: (c: Col[]) => number, best: Try, calm: (c: Col[]) => boolean): { cols: Col[]; rate: number }[] {
  const floor = sure(best.cols);
  if (floor >= EASE_SKIP) return [];
  const base = rateOf(best.cols);
  const same = JSON.stringify(best.cols);
  const seen = new Set<string>([same]);
  const tried: { c: Col[]; r: number }[] = [];
  scan: for (let seed = best.seed; seed < best.seed + 4; seed++)
    for (const mix of [0, 0.1, 0.2, 0.3, 0.4]) {
      const c = make(mix, seed);
      if (!c) continue;
      const key = JSON.stringify(c);
      if (seen.has(key)) continue;
      seen.add(key);
      if (!calm(c)) continue;
      tried.push({ c, r: rateOf(c) });
      if (tried.some((x) => x.r >= 0.97) && tried.some((x) => x.r >= base + 0.1 && x.r < 0.97)) break scan;
    }
  const good = tried.filter((x) => x.r > base).sort((a, b) => a.r - b.r);
  if (good.length === 0) return [];
  const top = good[good.length - 1];
  const want = (base + top.r) / 2;
  const mid = good.find((x) => x !== top && x.r >= want) ?? good.filter((x) => x !== top).pop();
  const kept = (mid ? [mid, top] : [top])
    .map((x) => ({ cols: x.c, rate: sure(x.c) }))
    .filter((x) => x.rate >= floor + EASE_SURE)
    .sort((a, b) => a.rate - b.rate);
  return kept.length === 2 && kept[1].rate - kept[0].rate < EASE_GAIN ? [kept[1]] : kept;
}

/** 没量的时候照目标估一个旋钮（几十关量出来的大概关系，--tries=0 用；量的时候从它起步） */
const guess = (skill: number): number => (skill >= 0.98 ? 0 : MIX_ALL + ((1 - MIX_ALL) * Math.min(MIX_DEEP, 0.15 + (1 - skill))) / MIX_DEEP);

interface Try {
  cols: Col[];
  mix: number;
  seed: number;
  /** 一群人过几成、乱点过几成；miss 越小越好（一群人在范围里的按乱点比，不在的 2 + 离目标多远） */
  r: number;
  luck: number;
  miss: number;
  /** 2026-12-05 起粗量时另记：看见就点过几成、输在后面的占几成、后半局换不动脑的过几成 */
  quick?: number;
  late?: number;
  mid?: number;
  /** 四段里要想的步数各占几成 */
  ch?: number[];
}

/**
 * 找一条过得去的通关路线（#39，core/critters/route.ts）：先不用道具打，最多八局（前两局不续玩，后面可以续）；不行再按局内代打的打法带道具和续玩打，最多八局（换种子、偶尔乱点一步），过了就停。
 * 2026-12-05 晚续玩收紧到一局最多 2 次、一次腾 1 个位子以后，三局常常碰不上，加到八局
 * 找到的重放一遍确认走得通再存（tools/level/routes.jsonl）。找不到返回 null：这一关要重出
 */
const ROUTE_TRIES = 8;
function findRoute(lv: LevelData, m: ModelData): Route | null {
  const eye = play.bot.eyeRadii;
  let best: Route | null = null;
  // 先照量难度的真规则机器人打（botRoute，不用道具）：它过得去的关路线机器人常常过不去（2026-12-05 晚第 12 关 20/20 对 0/8）
  for (let seed = 1; seed <= ROUTE_TRIES && !best; seed++) {
    const r = botRoute(lv, m, play.rules, seed, eye, seed === 1 ? 0 : play.bot.slip);
    if (r.won) best = r.route;
  }
  // 不用道具的先多试几局：带道具的打法在路线机器人手里反而常常更差（第 21 关真规则不用道具 12/20 能过，带道具三局都没过）
  for (let seed = 1; seed <= ROUTE_TRIES && !best; seed++) {
    const r = playRoute(lv, m, play.rules, seed, { eye, items: false, maxRevives: seed <= 2 ? 0 : undefined, patient: true });
    if (r.won) best = r.route;
  }
  for (let seed = 1; seed <= ROUTE_TRIES && !best; seed++) {
    const r = playRoute(lv, m, play.rules, seed, { eye, slip: seed === 1 ? 0 : seed % 2 ? 0.1 : 0.05, patient: true });
    if (r.won) best = r.route;
  }
  if (best && replay(lv, m, play.rules, best).status !== Status.WON) throw new Error('通关路线重放没走通');
  return best;
}

/** 路线写成一句话：不用道具 / 用了哪几样、续玩几次 */
const routeText = (r: Route | null): string => (!r ? '✗ 没找到通关路线' : r.tools.length === 0 && r.revives === 0 ? '路线不用道具' : `路线用 ${r.tools.join('、') || '0 样道具'}${r.revives ? `、续玩 ${r.revives} 次` : ''}`);

/**
 * 2026-12-05 起除了教学关和「都能过」的关，每关都这样出（docs/02 7.4）：旋钮从这一档的起点给（LOOSE_MIX），每副粗量几项，
 * 落在范围外就往松或往紧拧一格、换一副随机数再发，最多试 REROLL 副，挑差得最少的：
 * - 会往前想的一次过落在 plan 的 skill ± tol 里（低于范围的差距按 TOO_HARD 倍算：太难比太松更不能要）；
 * - 乱点、看见就点、盯一列连点不超过上限；
 * - 输在后面：会往前想的输的局里，搬完 LATE_AT 以后才输的至少 LATE_MIN（同类游戏的做法：差一点才输的人愿意续玩、用道具，开局就卡死的直接走）；
 * - 后半局也得想：会往前想的搬完一半以后换成盯一列、乱点接着打，过关的不超过 MID_MAX。
 * 原来第 21 关起照档直给、不看结果，普通关一半以上一次都过不了；前 20 关细扫旋钮一关近二十秒
 */
const MEASURE_UPTO = 0;
/** 旋钮的起点 */
const LOOSE_MIX: Record<LevelPlan['tier'], number> = { teach: 0, relax: 0.05, normal: 0.1, hard: 0.2, super: 0.3 };
/** 比范围难的差距按几倍算（第 31 关有一副三种打法都 0%，按一倍算它反倒差得最少） */
const TOO_HARD = 3;
/** 落在范围外往回拧多少 */
const MIX_STEP = 0.05;
/** 输在后面：搬完几成以后才输算「差一点」，这样的至少占输的局几成 */
const LATE_AT = 0.6;
const LATE_MIN = 0.6;
/** 搬完一半以后换成不动脑的接着打：最多过几成 */
const MID_MAX = 0.4;
/** 粗量各打几局 */
const MID_RUNS = 12;
/** 不量的关：乱点打几局 */
const LUCK_RUNS = 12;
/** 一关最多试几副（过不去换随机数重出也算在里头） */
const REROLL = 12;

/** 不量的关的降档：旋钮拧回 0.15、0（外层在前），比定稿多过 5 个点才留，按过关率从低到高 */
function quickEase(make: (mix: number, seed: number) => Col[] | null, rateOf: (c: Col[]) => number, best: Try, calm: (c: Col[]) => boolean): { cols: Col[]; rate: number }[] {
  const base = rateOf(best.cols);
  if (base >= EASE_SKIP) return [];
  const same = JSON.stringify(best.cols);
  const out: { cols: Col[]; rate: number }[] = [];
  for (const mix of [0.3, 0.15, 0]) {
    const c = make(mix, best.seed);
    if (!c || JSON.stringify(c) === same || out.some((x) => JSON.stringify(x.cols) === JSON.stringify(c)) || !calm(c)) continue;
    const r = rateOf(c);
    if (r >= base + 0.05) out.push({ cols: c, rate: r });
  }
  out.sort((a, b) => a.rate - b.rate);
  return out.length > 2 ? [out[0], out[out.length - 1]] : out;
}

/**
 * 一圈一圈搬的关窝不能跨圈：里面的圈（第 1 圈起）里只有几块的颜色（上色时切到边上的零头）并进这一圈最多的那种颜色，写回模型；
 * 表面那一圈是造型自己的颜色，不动（眼睛、花纹单独一小窝）
 */
function tidy(m: ModelData): ModelData {
  const v = new Voxels(m);
  const top = Math.max(0, ...v.layer);
  let changed = false;
  for (let g = 1; g <= ringOf(top); g++) {
    const count = m.colors.map(() => 0);
    for (let b = 0; b < v.n; b++) if (ringOf(v.layer[b]) === g) count[v.color[b]]++;
    const main = count.indexOf(Math.max(...count));
    for (let b = 0; b < v.n; b++)
      if (ringOf(v.layer[b]) === g && count[v.color[b]] < HOME_MIN && v.color[b] !== main) {
        v.color[b] = main;
        changed = true;
      }
  }
  if (!changed) return m;
  const cells = new Int8Array(v.sx * v.sy * v.sz).fill(-1);
  for (let k = 0; k < v.n; k++) cells[v.x[k] + v.sx * (v.y[k] + v.sy * v.z[k])] = v.color[k];
  const out = { ...m, cells: encodeCells(cells) };
  writeFileSync(join(CONFIG, 'models', `${m.id}.json`), `${JSON.stringify(out)}\n`);
  return out;
}

function build(p: LevelPlan, from = 0): boolean {
  const t0 = Date.now();
  let m = tidy(model(p.model));
  let v = new Voxels(m);
  const lv: LevelData = { v: 1, id: p.id, model: p.model, tier: p.tier, slots: p.slots ?? 5, view: p.view, columns: [], ease: [], check: { skill: 0, random: 0, runs: 0, seed: 1 } };
  if (p.recolor) lv.recolor = p.recolor;
  // 一圈一圈搬（docs/01 1.6）：圈怎么分照模型里层上色的分法（tools/models/core.ts）；第 RING_FROM 关起
  if (p.id >= RING_FROM) lv.ring = { surface: SURFACE, band: BAND };
  const names = levelColors(lv, m);
  const units = v.byColor.map((l) => l.length);
  const top = Math.max(0, ...v.layer);
  const out = v.outside(v.grid);
  let shell = 0;
  for (let b = 0; b < v.n; b++) if (isExposed(v, out, b)) shell++;
  const ice = (p.mechs.ice ?? []).map((b) => ({ min: [0, Math.round(b.from * v.sy), 0] as [number, number, number], max: [v.sx - 1, Math.round(b.to * v.sy) - 1, v.sz - 1] as [number, number, number], n: b.n }));
  const cages = (p.mechs.cages ?? []).map((n, i) => ({ slot: 4 - i, n }));
  const first = (p.first ?? []).map((c, i, l): HomeItem => {
    const k = l.filter((x) => x === c).length;
    const at = l.slice(0, i).filter((x) => x === c).length;
    const u = units[names.indexOf(c)];
    return { t: 'home', c, n: Math.floor(u / k) + (at < u % k ? 1 : 0) };
  });
  const skip = names.map((n) => isProp(n) || (p.first?.includes(n) ?? false));
  if (ice.length) lv.ice = ice;
  if (cages.length) lv.cages = cages;
  const shells = (p.mechs.shell ?? []).map((b) => ({ min: [0, Math.round(b.from * v.sy), 0] as [number, number, number], max: [v.sx - 1, Math.max(Math.round(b.from * v.sy), Math.round(b.to * v.sy) - 1), v.sz - 1] as [number, number, number], n: b.n }));
  if (shells.length) lv.shells = shells;
  // 百叶窗：挑几列，一关一开错开（两扇一起关着的话，有一半的时候两列都点不了，太死）
  if (p.mechs.shutters) {
    const r = new Rng(p.id * 613 + 7);
    const at = Array.from({ length: p.columns }, (_, i) => i);
    r.shuffle(at);
    // 至少留两列没有窗子：开局要有两列能点
    lv.shutters = at.slice(0, Math.max(1, Math.min(p.mechs.shutters, p.columns - 2))).map((col, i) => ({ col, shut: (i % 2 === 0 ? 1 : 0) as 0 | 1 }));
  }
  if (names.includes('glass')) lv.glass = 1;
  // --ease：队列、机关照文件里的，只换降档那两套；--unstack 再拆开同色、重量
  const keep = EASE || UNSTACK ? level(p.id) : null;
  if (keep) Object.assign(lv, keep);
  else placeBlocks(lv, v, names, p);
  // 刷了颜色的写回模型（重出模型以后要重出这一关）
  if (lv.groups && !keep) {
    const cells = new Int8Array(v.sx * v.sy * v.sz).fill(-1);
    for (let k = 0; k < v.n; k++) cells[v.x[k] + v.sx * (v.y[k] + v.sy * v.z[k])] = v.color[k];
    m = { ...m, cells: encodeCells(cells) };
    writeFileSync(join(CONFIG, 'models', `${m.id}.json`), `${JSON.stringify(m)}\n`);
    v = new Voxels(m);
  }
  const sim = simOf(lv, m);
  const sim6 = simOf({ ...lv, slots: lv.slots + 1 }, m);
  const twin = simOf(lv, m);
  const q = (c: readonly Col[]): Queue => queueOf(c, names);
  /** 盯一列连点：5 格、加一格各过几成；超出多少（0 = 没超） */
  const sticks = (c: readonly Col[]): [number, number] => [rate(sim, q(c), STICK_RUNS, 1000, 'stick', 0), rate(sim6, q(c), STICK_RUNS, 1000, 'stick', 0)];
  const overStick = ([a, b]: [number, number]): number => Math.max(0, a - (p.luck + STICK_OVER)) + Math.max(0, b - (p.luck + STICK6_OVER));
  const calm = (c: Col[]): boolean => rate(sim, q(c), QUICK, 1000, 'random') <= EASE_LUCK && rate(sim, q(c), STICK_RUNS, 1000, 'stick', 0) <= EASE_STICK;
  const teach = p.tier === 'teach';
  const easy = p.skill >= 0.98;
  // 块多的关一窝多装点：一关最多 HOMES 窝上下（2026-12-05 从 50 改 30：窝大了，露在外面的这种颜色常常不够它搬，才要占着位子等、才要想）
  const capNow = Math.min(HOME_MAX - HOME_MIN + 1, Math.max(p.cap, Math.ceil(v.n / HOMES)));
  const homes = cut(v, names, capNow, skip);
  /** 一副：同一个 seed 下窝的随机数、机关放哪儿都不变，只有旋钮动。开局没有两列能点、机关放不下是 null */
  const make = (mix: number, seed: number): Col[] | null => {
    const rng = new Rng(p.id * 7919 + 1 + seed * 104729);
    const { cols, layer } = deal(homes, homes.map(() => rng.randf()), mix, top, p.columns);
    if (mix > 0) openers(cols, layer, (lv.shutters ?? []).filter((x) => x.shut === 1).map((x) => x.col));
    first.forEach((it, i) => cols[i % cols.length].unshift({ ...it }));
    if (!decorate(cols, p, rng)) return null;
    unstack(cols);
    return opens(sim, q(cols)) ? cols : null;
  };
  const far = (r: number): number => (easy ? Math.max(0, p.skill - r) : Math.abs(r - p.skill));
  let probes = 0;
  let best: Try | null = null;
  const start = teach ? 0 : guess(p.skill);
  /** 会往前想的人的过关率在不在要的范围里：目标八成半以上的只管别低，紧的关两头都管 */
  const fine = (r: number): boolean => r >= p.skill - p.tol && (p.skill >= 0.85 || r <= p.skill + p.tol + 0.06);
  const loose = !keep && !teach && !easy && STEPS > 0 && p.id > MEASURE_UPTO;
  if (keep) {
    if (UNSTACK) unstack(lv.columns as Col[]);
    best = { cols: lv.columns as Col[], mix: 1, seed: 0, r: lv.check.skill, luck: 1, miss: 0 };
  }
  else if (loose) {
    // 旋钮从这一档的起点给；每副先量便宜的（乱点、盯一列），再量会往前想的和后半局；
    // 会往前想的过得太少往松拧，太多、或者不动脑的过得多往紧拧；几副里挑差得最少的，没差就收
    let mix = LOOSE_MIX[p.tier];
    const [lo, hi] = [Math.max(0, p.skill - p.tol), Math.min(1, p.skill + p.tol)];
    for (let seed = from; seed < from + REROLL && !(best && best.miss <= 0); seed++) {
      const cols = make(mix, seed);
      probes++;
      if (!cols) continue;
      const luck = rate(sim, q(cols), LUCK_RUNS, 1000, 'random');
      const quick = rate(sim, q(cols), LUCK_RUNS, 1000, 'most');
      const { win: r, late } = crowdLate(sim, q(cols), QUICK, 1000);
      const mid = midDumb(sim, q(cols), MID_RUNS, 1000);
      const dumb = Math.max(0, luck - p.luck) + Math.max(0, quick - p.quick) + overStick(sticks(cols)) * STICK_W + Math.max(0, mid - MID_MAX) + leftStacks(cols);
      // 机关互相卡死（还空着两格以上就没得点，第 25 关结伴 + 绳结）：这一副不要
      const dead = locked(sim, q(cols), 8);
      const ch = choices(sim, twin, q(cols), CHOICE_RUNS, 1000);
      const flat = ch.slice(0, 3).reduce((x, y) => x + Math.max(0, CHOICE_MIN - y), 0);
      const miss = dumb + flat + Math.max(0, lo - r) * TOO_HARD + Math.max(0, r - hi) + Math.max(0, LATE_MIN - late) + (dead > 0.15 ? 3 : 0);
      if (!best || miss < best.miss) best = { cols, mix, seed, r, luck, miss, quick, late, mid, ch };
      // 两头冲突时先顾会往前想的人别太难
      if (r < lo && mix > 0) mix = Math.max(0, mix - MIX_STEP);
      else if ((r > hi || dumb > 0) && mix < 1) mix = Math.min(1, mix + MIX_STEP);
    }
    // 旋钮拧到底乱点还过得多：块少、颜色少的造型。一窝少装 12 只、多出几窝再来（和第 63 关的 FIX cap 同一个办法）
    // 拧旋钮拉不回来（2026-12-05 第 22–25 关旋钮拧到 0 还是谁都过不去、第 11–17 关拧到 1 还是怎么点都过）：
    // 太难 → 机关数量减半再出；太松 → 一窝多装 16 只再出（窝大了，露在外面的这种颜色常常不够它搬）。各最多一回
    if (best && best.miss > 0.3 && !p.softened && best.r < lo) return build({ ...p, mechs: halve(p.mechs), softened: true }, from);
    if (best && best.miss > 0.3 && !p.bigger && best.r >= lo && capNow < 64) return build({ ...p, cap: Math.min(64, capNow + 16), bigger: true }, from);
  } else if (teach || easy || STEPS === 0) {
    for (let seed = 0; seed < SEEDS * 2 && !best; seed++) {
      const cols = make(start, seed);
      if (cols) best = { cols, mix: start, seed, r: p.skill, luck: 1, miss: 0 };
    }
  } else {
    // 每副随机数从松往紧扫旋钮：会往前想的人的过关率落进范围的，里头挑「看见就点」「乱点」过得最少的；
    // 够低了就收；扫完几副都不够低，就用见过的最低的。两轮（六副）还没落进范围的也收，用离目标最近的：
    // 难度是大概的，过不了有道具（主人 2026-12-03：目的就是让玩家用道具），不为了量准多花时间
    // 量一副：'hard' = 紧过头（会往前想的比目标低 35 个点以上），'done' = 够好、收
    const probe = (mix: number, seed: number): 'hard' | 'done' | 'next' => {
      const cols = make(mix, seed);
      probes++;
      if (!cols) return 'next';
      const r = crowd(sim, q(cols), QUICK, 1000);
      if (r < p.skill - 0.35) return 'hard';
      const ok = fine(r);
      const quick = ok ? rate(sim, q(cols), QUICK, 1000, 'most') : 1;
      const luck = ok ? rate(sim, q(cols), QUICK, 1000, 'random') : 1;
      const miss = ok ? Math.max(0, quick - p.quick) + Math.max(0, (p.quickMin ?? 0) - quick) + Math.max(0, luck - p.luck) + overStick(sticks(cols)) * STICK_W : 2 + far(r);
      if (!best || miss < best.miss) best = { cols, mix, seed, r, luck, miss };
      return ok && miss <= 0.02 && locked(sim, q(cols), 12) <= 0.15 ? 'done' : 'next';
    };
    scan: for (let seed = 0; seed < SEEDS * STEPS && !(seed >= SEEDS * 2 && best); seed++) {
      let prev = -1;
      for (const mix of [0.3, 0.37, 0.44, 0.5, 0.57, 0.64, 0.72, 0.82, 1, 0.25, 0.2]) {
        const got = probe(mix, seed);
        if (got === 'done') break scan;
        if (got !== 'hard') {
          if (mix >= 0.3) prev = mix;
          continue;
        }
        if (mix < 0.3 || mix >= 1) continue;
        // 上一档太松、这一档紧过头：有的造型过关率在两档之间一下子掉下去（第 10 关 0.3 全过、0.37 过不了几成），中间再试两下
        if (prev >= 0) for (const mid of [prev + (mix - prev) / 3, prev + ((mix - prev) * 2) / 3]) if (probe(mid, seed) === 'done') break scan;
        break;
      }
    }
  }
  if (!best) {
    console.error(`✗ 第 ${p.id} 关没排出来（机关放不下，或者开局没有两列能点）`);
    return false;
  }
  lv.columns = best.cols;
  // 降档两套（docs/01 2.5）：旋钮往松里拧，几副随机数里挑——第一套过得比定稿多一截的，第二套过得最多的
  // 挑候选用 QUICK 局粗量，留下的两套再用 RUNS 局重量
  const tiers = teach || easy ? [] : loose ? quickEase(make, (c) => crowd(sim, q(c), QUICK, FINAL), best, calm) : easier(make, (c) => crowd(sim, q(c), QUICK, 1000), (c) => crowd(sim, q(c), RUNS, FINAL), best, calm);
  lv.ease = tiers.map((t) => t.cols);
  const bad = [...checkLevel(lv, m, play.palette, play.shade), ...checkFirst(lv, m, first)];
  if (bad.length) throw new Error(bad.join('；'));
  if (loose) {
    const fin = crowdLate(sim, q(lv.columns), QUICK, FINAL);
    lv.check = { skill: fin.win, quick: best.quick, random: best.luck, runs: QUICK, seed: 1, late: fin.late, mid: best.mid };
  }
  else if ((!keep || UNSTACK) && STEPS > 0) lv.check = { skill: crowd(sim, q(lv.columns), RUNS, FINAL), quick: rate(sim, q(lv.columns), LUCKY, FINAL, 'most'), random: rate(sim, q(lv.columns), LUCKY, FINAL, 'random'), runs: RUNS, seed: 1 };
  else if (!keep) lv.check = { skill: p.skill, random: 0, runs: 0, seed: 1 };
  const dumb = dumbOf(lv, m, names);
  lv.check.stick = dumb[0];
  lv.check.stick6 = dumb[1];
  mkdirSync(LEVELS, { recursive: true });
  writeFileSync(levelPath(p.id), `${JSON.stringify(lv, null, 1)}\n`);
  const route = findRoute(lv, m);
  // 不量的关带道具、续玩也过不去：换一副随机数重出
  if (!route && loose && best.seed + 1 < from + REROLL) {
    console.log(`  第 ${p.id} 关这一副带道具也过不去，换一副重出`);
    return build(p, best.seed + 1);
  }
  saveRoute(p.id, route);
  const near = STEPS === 0 || easy || (loose && lv.check.skill >= p.skill - p.tol - 0.1 && lv.check.skill <= p.skill + p.tol + 0.1) || (fine(lv.check.skill + 0.08) && fine(lv.check.skill - 0.08)) || fine(lv.check.skill);
  const ease = STEPS === 0 || easy || teach ? '' : tiers.length === 0 ? (lv.check.skill < EASE_SKIP ? '，降档松不下来（没写降档）' : '') : `，降档 ${tiers.map((t) => pct(t.rate)).join(' / ')}`;
  console.log(`${near ? '✓' : '△'} 第 ${p.id} 关 ${p.model}：${v.n} 块、${top + 1} 层、外露 ${pct(shell / v.n)}、${m.colors.length} 色、${homeCount(lv)} 窝，一次过 ${pct(lv.check.skill)}（目标 ${pct(p.skill)}）、看见就点 ${pct(lv.check.quick ?? 0)}、乱点 ${pct(lv.check.random)}、盯一列 ${pct(dumb[0])}（加一格 ${pct(dumb[1])}）、同色挨着 ${dumb[2]} 处${lv.check.late === undefined ? '' : `、输在后面 ${pct(lv.check.late)}、半局后无脑 ${pct(lv.check.mid ?? 0)}`}${best.ch ? `、四段要想的步数 ${best.ch.map(pct).join(' ')}` : ''}、${lv.slots} 个位子${ease}，${routeText(route)}（旋钮 ${best.mix.toFixed(2)}，量了 ${probes} 次，${Date.now() - t0} 毫秒）`);
  return route !== null;
}

/** 只给已有的关重找通关路线（--routes），队列、机关都不动 */
function reroute(id: number): boolean {
  const lv = level(id);
  const route = findRoute(lv, model(lv.model));
  saveRoute(id, route);
  console.log(`${route ? '✓' : '✗'} 第 ${id} 关：${routeText(route)}`);
  return route !== null;
}

/** 重量一关，刷新记录的数 */
function recheck(p: LevelPlan, real: boolean): boolean {
  const lv = level(p.id);
  const m = model(p.model);
  const names = levelColors(lv, m);
  const sim = simOf(lv, m);
  const q = queueOf(lv.columns, names);
  lv.check.skill = crowd(sim, q, RUNS, FINAL);
  lv.check.quick = rate(sim, q, LUCKY, FINAL, 'most');
  lv.check.random = rate(sim, q, LUCKY, FINAL, 'random');
  writeFileSync(levelPath(p.id), `${JSON.stringify(lv, null, 1)}\n`);
  let more = '';
  if (real) {
    let won = 0;
    const skill = (s: GameState, open: readonly number[]): number => {
      sim.load(s, queueOf(s.columns, names));
      return sim.pick('plan', open, new Rng(1));
    };
    for (let k = 0; k < 20; k++) if (playBot(lv, m, play.rules, 50000 + k, skill, play.bot).won) won++;
    more = `，真规则 ${won}/20`;
  }
  lv.check.runs = RUNS;
  const ok = (p.skill >= 0.98 ? Math.max(0, p.skill - lv.check.skill) : Math.abs(lv.check.skill - p.skill)) <= p.tol + 0.08;
  console.log(`${ok ? '✓' : '△'} 第 ${p.id} 关：一次过 ${pct(lv.check.skill)}（目标 ${pct(p.skill)}）、乱点 ${pct(lv.check.random)}${more}`);
  return ok;
}

function main(): void {
  const ids = process.argv.slice(2).map(Number).filter((x) => x > 0);
  const check = process.argv.includes('--check');
  const have = levelIds();
  let ok = true;
  const upto = Number(process.argv.find((a) => a.startsWith('--upto='))?.slice(7) ?? 0);
  const todo = ids.length > 0 ? ids : Array.from({ length: upto || Math.max(0, ...have) }, (_, i) => i + 1);
  for (const id of todo) {
    const p = planOf(id);
    if (check && !have.includes(p.id)) continue;
    try {
      ok = (process.argv.includes('--routes') ? reroute(id) : check ? recheck(p, process.argv.includes('--real')) : build(p)) && ok;
    } catch (e) {
      // 一关出不来不挡后面的
      console.error(`✗ 第 ${id} 关：${(e as Error).message}`);
      ok = false;
    }
  }
  // 离目标远只提醒（△），不算失败：难度是大概的，过不了有道具
  if (!ok && process.argv.includes('--strict')) process.exit(1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
