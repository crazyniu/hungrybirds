// 生成一关（./run.sh level-build [关…]）：切成一个个家 → 按埋深排队（多乱连续可调）→ 换家微调到目标（普通、乱点用 blind.ts，和真规则一模一样）
// → 三种机器人各打 100 局复核 → 存参考解和两套降档队列，写 config/levels/level_XXXX.json。做法见 docs/02 7.4、7.5。模型先用 ./run.sh model 生成好。
// 加 --check：不生成，只把已有的关重量一遍、刷新记录的数（改了规则或机器人以后用），不在目标里的报出来。
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { allEyes, playBlind, playSmart, replay } from '../../assets/scripts/core/critters/bot';
import { LevelData, QueueItem, checkLevel, levelColors } from '../../assets/scripts/core/critters/level';
import { GameState } from '../../assets/scripts/core/critters/rules';
import { eyeOf, startTurn } from '../../assets/scripts/core/critters/turn';
import { ModelData, Voxels, isExposed, lookAt } from '../../assets/scripts/core/critters/voxels';
import { Rng } from '../../assets/scripts/core/rng/rng';
import { Blind } from './blind';
import { Planner, playCalc } from './calc';
import { LEVELS, level, levelIds, levelPath, model, playConfig } from './common';
import { Cols, Sim } from './fast';
import { LevelPlan, PLAN } from './plan';

const play = playConfig();
/** 朝向脚本套数、复核每种机器人几局、量时长打几局 */
const SCRIPTS = 12;
const RUNS = 100;
const SMART = 30;
/** 会打的赢了的局平均最多几秒（docs/01 2.2）；计划里可以单独给 */
const LIMIT = 180;
const limit = (p: LevelPlan): number => p.limit ?? LIMIT;
/** 起点从几副里挑、每副打几局；一个种子爬几步；爬山时每种排法最多打几局（离目标越近打得越多）；复核几次不过就换种子，最多换几个 */
const DEALS = 60;
const FIRST = 24;
const STEPS = 500;
const STAGES: readonly { score: number; games: number }[] = [
  { score: Infinity, games: 24 },
  { score: 0.12, games: 60 },
  { score: 0.04, games: 120 },
];
const SEEDS = 3;
const CHECKS = 8;
/** 复核的种子从这儿起；爬山用别的种子，免得只对这些局灵 */
const FINAL = 90000;
const pct = (x: number): string => `${Math.round(x * 1000) / 10}%`;

/** 每一格的埋深（外露 = 0）和每种颜色的平均埋深 */
export function depths(v: Voxels): number[] {
  const out = v.outside(v.grid);
  const d = new Int16Array(v.n).fill(-1);
  let front: number[] = [];
  for (let b = 0; b < v.n; b++)
    if (isExposed(v, out, b)) {
      d[b] = 0;
      front.push(b);
    }
  for (let k = 1; front.length > 0; k++) {
    const next: number[] = [];
    for (const b of front)
      for (let f = 0; f < 6; f++) {
        const o = v.grid[v.cellOf[b] + v.step[f]];
        if (o >= 0 && d[o] < 0) {
          d[o] = k;
          next.push(o);
        }
      }
    front = next;
  }
  return v.byColor.map((l) => l.reduce((a, b) => a + d[b], 0) / Math.max(1, l.length));
}

/** 按每家只数的范围切成一个个家：各色按块数分个数，总和正好，大小错开一点 */
export function cut(units: number[], names: string[], p: LevelPlan, homes: number, rng: Rng): QueueItem[][] {
  // 每种颜色至少这么多栋，剩下的一栋一栋给现在平均最大的
  const counts = units.map((u) => Math.ceil(u / p.size[1]));
  for (let left = homes - counts.reduce((x, y) => x + y, 0); left > 0; left--) {
    const c = units.map((u, i) => ({ i, next: u / (counts[i] + 1), now: u / Math.max(1, counts[i]) })).filter((x) => x.next >= p.size[0]).sort((x, y) => y.now - x.now)[0];
    if (!c) break;
    counts[c.i]++;
  }
  return units.map((u, c) => {
    const k = counts[c];
    const base = Math.floor(u / Math.max(1, k));
    const sizes = Array.from({ length: k }, (_, i) => base + (i < u - base * k ? 1 : 0));
    // 两两挪几只，数字不要都一样
    for (let i = 0; i + 1 < k; i += 2) {
      const room = Math.min(3, p.size[1] - sizes[i], sizes[i + 1] - p.size[0]);
      const move = room > 0 ? rng.rangeI(0, room) : 0;
      sizes[i] += move;
      sizes[i + 1] -= move;
    }
    return sizes.map((n): QueueItem => ({ t: 'home', c: names[c], n }));
  });
}

/**
 * 排队，轮流发到各列；first 是排在最前面的几栋（不打乱）。mix：0 = 按埋深从浅到深，1 = 全部打乱，2 = 从深到浅，中间连续；
 * mix = 0 时埋深差不到半层的算同一层，同一层里块多的颜色先来（第 1 关先点的是果身，不是叶子）
 */
export function deal(groups: QueueItem[][], depth: number[], columns: number, mix: number, rng: Rng, first: readonly QueueItem[] = []): QueueItem[][] {
  const units = groups.map((g) => g.reduce((a, it) => a + it.n, 0));
  const layer = depth.map((x) => Math.round(x * 2));
  const order = groups.map((_, i) => i).sort((a, b) => layer[a] - layer[b] || units[b] - units[a]);
  const rank = new Map(order.map((c, i): [number, number] => [c, i / Math.max(1, order.length - 1)]));
  const keep = Math.abs(1 - mix);
  const list = order.flatMap((c) => groups[c].map((it) => ({ it, key: keep * (mix <= 1 ? (rank.get(c) as number) : 1 - (rank.get(c) as number)) + (1 - keep) * rng.randf() })));
  if (mix > 0) list.sort((a, b) => a.key - b.key);
  const cols: QueueItem[][] = Array.from({ length: columns }, () => []);
  [...first, ...list.map((x) => x.it)].forEach((it, i) => cols[i % columns].push(it));
  return cols;
}

/** 另一种起点：一两列把埋得深的排在前面（点早了就占着位子干等），别的列从浅到深 */
function dealTrap(groups: QueueItem[][], depth: number[], columns: number, rng: Rng): QueueItem[][] {
  const noise = rng.randf() * 0.4;
  const order = groups.map((_, i) => i).sort((a, b) => depth[a] - depth[b]);
  const list = order.flatMap((c, i) => groups[c].map((it) => ({ it, key: i / Math.max(1, order.length - 1) + (rng.randf() - 0.5) * noise })));
  list.sort((a, b) => a.key - b.key);
  const traps = columns > 2 && rng.randf() < 0.4 ? 2 : 1;
  const len = Math.floor(list.length / columns);
  // 深的那一头往回退一点，别把最深的全给一列
  const back = rng.rangeI(0, Math.floor(list.length * 0.35));
  const end = list.length - back;
  const deep = list.slice(Math.max(0, end - len * traps), end);
  const rest = list.filter((x) => !deep.includes(x));
  if (rng.randf() < 0.7) deep.reverse();
  const cols: QueueItem[][] = Array.from({ length: columns }, () => []);
  deep.forEach((x, i) => cols[i % traps].push(x.it));
  rest.forEach((x, i) => cols[traps + (i % (columns - traps))].push(x.it));
  return cols;
}

/** 教转模型的关排在最前面的几栋：同一种颜色写几次就平分成几栋 */
function firstHomes(p: LevelPlan, units: number[], names: string[]): QueueItem[] {
  const list = p.first ?? [];
  const seen = new Map<string, number>();
  return list.map((c): QueueItem => {
    const k = list.filter((x) => x === c).length;
    const i = seen.get(c) ?? 0;
    seen.set(c, i + 1);
    const u = units[names.indexOf(c)];
    return { t: 'home', c, n: Math.floor(u / k) + (i < u % k ? 1 : 0) };
  });
}

/** 教转模型的关：排在最前面的这几种颜色，开局朝向一块都看不见 */
function checkFirst(lv: LevelData, m: ModelData, first: readonly QueueItem[]): string[] {
  const s = GameState.fromLevel(lv, m, play.rules, 1, 0);
  const look = new Uint8Array(s.vox.n);
  const out = s.vox.outside(s.vox.grid);
  const eye = eyeOf(startTurn(lv.view), s.vox.center, s.vox.radius * play.bot.eyeRadii);
  lookAt(s.vox, s.vox.grid, out, new Uint8Array(s.vox.n).fill(1), eye, Math.cos((play.rules.faceAngle * Math.PI) / 180), look);
  return first.filter((it) => s.vox.byColor[s.colors.indexOf(it.c)].some((b) => look[b] === 2)).map((it) => `开局就看得见排在最前面的 ${it.c}`);
}

// ---------------------------------------------------------------- 快速模拟：找排法

type Queue = [number, number][][];

const queueOf = (cols: QueueItem[][], names: string[]): Queue => cols.map((c) => c.map((it): [number, number] => [names.indexOf(it.c), it.n]));
const itemsOf = (q: Queue, names: string[]): QueueItem[][] => q.map((c) => c.map(([c1, n]): QueueItem => ({ t: 'home', c: names[c1], n })));

interface Rate {
  normal: number;
  random: number;
  /** 乱点的最挤时几栋干等：过关率到顶了看它分松紧 */
  jam: number;
}

/** 普通、乱点各 n 局（种子一样）。给了 enough：每 12 对看一眼，已经差得比它远就不打了 */
function rate(bl: Blind, q: Cols, n: number, seed: number, enough?: (r: Rate, games: number) => boolean): Rate {
  let a = 0;
  let b = 0;
  let jam = 0;
  for (let k = 0; k < n; k++) {
    const x = bl.play(q, seed + k, false);
    if (x.won) b++;
    jam += x.jam;
    if (bl.play(q, seed + k, true).won) a++;
    if (enough && (k + 1) % 12 === 0 && k + 1 < n) {
      const r = { normal: a / (k + 1), random: b / (k + 1), jam: jam / (k + 1) };
      if (enough(r, k + 1)) return r;
    }
  }
  return { normal: a / n, random: b / n, jam: jam / n };
}

/** 开局：队首至少 need 列有活；前两排没有一块都不外露的颜色（点上去只能干等） */
function opens(q: Cols, expo: readonly number[], need: number): boolean {
  let heads = 0;
  for (const c of q) {
    if (c.length > 0 && expo[c[0][0]] > 0) heads++;
    for (let r = 0; r < 2 && r < c.length; r++) if (expo[c[r][0]] === 0) return false;
  }
  return heads >= need;
}

/** 把每列前两排换成露着的颜色 */
function openUp(q: Queue, expo: readonly number[]): void {
  for (const c of q)
    for (let r = 0; r < 2 && r < c.length; r++) {
      if (expo[c[r][0]] > 0) continue;
      const k = c.findIndex((it, i) => i > r && expo[it[0]] > 0);
      if (k > 0) c.splice(r, 0, ...c.splice(k, 1));
    }
}

/** 复核量出来偏了多少：接着爬的时候把瞄准的地方挪一点（乱点往上挪几成、普通多要几成） */
interface Lean {
  random: number;
  normal: number;
}

/** 离目标多远（0 = 够近了）：乱点瞄着 aim 那一段；普通的不低于目标（差一点按五倍算）；乱点顶在 100% 时看挤不挤 */
function miss(p: LevelPlan, r: Rate, lean: Lean = { random: 0, normal: 0 }): number {
  const lo = Math.min(1, p.aim[0] + lean.random);
  const hi = Math.min(1, p.aim[1] + lean.random);
  let d = r.random < lo ? lo - r.random : r.random > hi ? r.random - hi : 0;
  if (r.random > hi && r.random > 0.97) d += 0.02 * Math.max(0, 5 - r.jam);
  return d + Math.max(0, Math.min(1, p.normal + 0.005 + lean.normal) - r.normal) * 5;
}

/** 复核认不认：目标以内，而且离瞄准的那一段不远 */
function fits(p: LevelPlan, r: { normal: number; random: number }): boolean {
  const lo = Math.max(p.random[0], p.aim[0] - 0.02);
  const hi = Math.min(p.random[1], p.aim[1] + 0.02);
  return r.normal >= p.normal - 1e-9 && r.random >= lo - 1e-9 && r.random <= hi + 1e-9;
}

/** 走一步：换两栋不同色的，或者把一栋挪到别的位置（各列的长短不超过差 3 栋）；没挪出新排法返回 null。frozen = 每列最前面几栋不动 */
function move(q: Queue, rng: Rng, frozen: readonly number[]): Queue | null {
  const out = q.map((c) => c.slice());
  const spots = q.flatMap((c, i) => c.map((_, row) => ({ i, row }))).filter((x) => x.row >= frozen[x.i]);
  const a = rng.pick(spots);
  if (rng.randf() < 0.6) {
    const b = rng.pick(spots);
    const x = q[a.i][a.row];
    const y = q[b.i][b.row];
    if (x[0] === y[0]) return null;
    out[a.i][a.row] = y;
    out[b.i][b.row] = x;
    return out;
  }
  const to = rng.rangeI(0, out.length - 1);
  const it = out[a.i].splice(a.row, 1)[0];
  if (out[to].length < frozen[to]) return null;
  out[to].splice(rng.rangeI(frozen[to], out[to].length), 0, it);
  const len = out.map((c) => c.length);
  if (Math.max(...len) - Math.min(...len) > 3) return null;
  return out;
}

// ---------------------------------------------------------------- 真规则：三种机器人

export interface Measured {
  calc: number;
  normal: number;
  random: number;
  /** 会打的（转模型、一成手滑）赢了的局平均几秒、最多几只同时在飞 */
  seconds: number;
  flying: number;
  turns: number;
  /** 会算的：最紧空位（最好的那些局） */
  slack: number;
}

const plannerOf = (lv: LevelData, m: ModelData): Planner => new Planner(m, queueOf(lv.columns, levelColors(lv, m)), play.rules.shown, lv.slots);

/** 会算的 n 局、会打的 SMART 局 */
function clever(lv: LevelData, m: ModelData, n: number, plan: Planner): { calc: number; slack: number; seconds: number; flying: number; turns: number; smart: number } {
  const eyes = allEyes(GameState.fromLevel(lv, m, play.rules, 1));
  let won = 0;
  const slack: number[] = [];
  for (let k = 0; k < n; k++) {
    const r = playCalc(lv, m, play.rules, 70000 + k, plan, eyes);
    if (!r.won) continue;
    won++;
    slack.push(r.slack);
  }
  let seconds = 0;
  let flying = 0;
  let turns = 0;
  let wins = 0;
  for (let k = 0; k < SMART; k++) {
    const r = playSmart(lv, m, play.rules, 50000 + k, play.bot);
    flying = Math.max(flying, r.flying);
    if (!r.won) continue;
    wins++;
    seconds += r.seconds;
    turns += r.turns;
  }
  slack.sort((a, b) => a - b);
  return { calc: won / n, slack: slack.length ? slack[slack.length >> 1] : -1, seconds: seconds / Math.max(1, wins), flying, turns: turns / Math.max(1, wins), smart: wins / SMART };
}

/** 参考解：会算的照着走的那一条，12 套朝向脚本都过（各用两批种子：派出、飞的快慢有点随机，verify 用的是后一批）；它不行就用会打的赢了的一局 */
function solve(lv: LevelData, m: ModelData, plan: Planner): number[] | null {
  const stands = (taps: number[]): boolean => {
    const lv2 = { ...lv, solution: taps };
    for (const base of [3000, 1000]) for (let s = 0; s < SCRIPTS; s++) if (replay(lv2, m, play.rules, s, base + s, play.bot.eyeRadii) !== null) return false;
    return true;
  };
  const r = plan.run();
  if (r.won && stands(r.taps)) return r.taps;
  const eyes = allEyes(GameState.fromLevel(lv, m, play.rules, 1));
  for (let k = 1; k <= 20; k++) {
    const c = playCalc(lv, m, play.rules, k, plan, eyes);
    if (c.won && stands(c.taps)) return c.taps;
  }
  for (let k = 1; k <= 30; k++) {
    const s = playSmart(lv, m, play.rules, 500 + k, { ...play.bot, slip: 0 });
    if (s.won && stands(s.taps)) return s.taps;
  }
  return null;
}

/** 开局随便点哪两下都还走得赢（不许开局就注定输）；返回走不赢的 */
function doomed(plan: Planner): string[] {
  const bad: string[] = [];
  const n = plan.cols.length;
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++) {
      if (plan.cols[a].length === 0 || plan.cols[b].length <= (a === b ? 1 : 0)) continue;
      if (!plan.run([a, b]).won) bad.push(`${a + 1}→${b + 1}`);
    }
  return bad;
}

/** 在不在目标里；返回差在哪 */
function off(p: LevelPlan, r: Measured): string[] {
  const bad: string[] = [];
  if (r.calc < 0.99 - 1e-9) bad.push(`会算的 ${pct(r.calc)} < 99%`);
  if (r.normal < p.normal - 1e-9) bad.push(`普通 ${pct(r.normal)} < ${pct(p.normal)}`);
  if (r.random < p.random[0] - 1e-9 || r.random > p.random[1] + 1e-9) bad.push(`乱点 ${pct(r.random)} 不在 ${pct(p.random[0])}–${pct(p.random[1])}`);
  if (r.seconds > limit(p)) bad.push(`会打的平均 ${r.seconds.toFixed(0)} 秒 > ${limit(p)}`);
  if (r.slack < p.slack) bad.push(`最紧空位 ${r.slack} < ${p.slack}`);
  return bad;
}

interface Found {
  q: Queue;
  r: Measured;
  solution: number[];
  /** 离目标还差什么（空 = 都在目标里） */
  bad: string[];
}

/**
 * 找一种排法：从打乱的排法开始，换两个家的位置或者把一个挪到别处，爬山（越近打得越多局）。到了目标就换一批种子复核，
 * 连参考解、最紧空位、开局不注定输、会算的、时长一起看；都在目标里就用它。试够次数还差一点，就用复核过的里面离目标最近的
 * （参考解能过、会算的能过、开局不注定输这三样必须有），差什么照实报出来。
 */
function search(lv: LevelData, m: ModelData, p: LevelPlan, names: string[], rng: Rng, starts: Queue[], frozen: readonly number[]): Found | null {
  const bl = new Blind(m, play.rules, lv.slots);
  const sim = new Sim(m, lv.slots);
  const expo = names.map((_, c) => sim.exposed(c));
  const need = Math.min(3, p.columns);
  let seed = 10000 + p.id * 1310;
  let best: Found | null = null;
  let bestMiss = Infinity;
  const lean: Lean = { random: 0, normal: 0 };
  /** 复核：三样必须有的缺一样就不要（返回 false）；都有就记下来，返回是不是全在目标里 */
  const accept = (q: Queue): boolean => {
    lv.columns = itemsOf(q, names);
    const plan = plannerOf(lv, m);
    const say = (why: string): false => {
      console.log(`    复核：${why}`);
      return false;
    };
    if (!plan.run().won) return say('会算的走不赢');
    const full = rate(bl, q, RUNS, FINAL);
    if (full.random < p.random[0]) lean.random += 0.015;
    else if (full.random > p.random[1]) lean.random -= 0.015;
    if (full.normal < p.normal) lean.normal += 0.01;
    const dead = doomed(plan);
    if (dead.length) return say(`开局点 ${dead.join('、')} 就注定输`);
    const solution = solve(lv, m, plan);
    if (!solution) return say('没有 12 套朝向都过的参考解');
    const r: Measured = { normal: full.normal, random: full.random, ...clever(lv, m, RUNS, plan) };
    if (r.calc < 0.99 - 1e-9) return say(`会算的 ${pct(r.calc)}`);
    const bad = off(p, r);
    const far = miss(p, full) + (bad.length - (fits(p, full) ? 0 : 1)) * 0.1 + (fits(p, full) ? 0 : 0.02);
    if (far < bestMiss) {
      bestMiss = far;
      best = { q, r, solution, bad };
    }
    if (bad.length === 0 && fits(p, full)) return true;
    return say(`${line(r)}${bad.length ? `——${bad.join('、')}` : ''}`);
  };
  const ok = (q: Queue): boolean => opens(q, expo, need);
  // 起点：各打几局，挑最接近目标的
  let cur: Queue | null = null;
  let score = Infinity;
  for (const q of starts) {
    if (p.tier !== 'teach' || p.mix > 0) openUp(q, expo);
    if (!ok(q)) continue;
    const s = miss(p, rate(bl, q, FIRST, seed, (r) => miss(p, r) > score + 0.2));
    if (s < score) {
      score = s;
      cur = q;
    }
    if (score === 0) break;
  }
  if (!cur) return null;
  let stage = 0;
  let checks = 0;
  let fresh = true;
  const look = (q: Queue, than = Infinity): number => {
    const n = STAGES[stage].games;
    const s = miss(p, rate(bl, q, n, seed, (r, k) => miss(p, r, lean) > than + 1.2 / Math.sqrt(k)), lean);
    if (p.slack < 2 || s > 0.03) return s;
    const run = new Planner(m, q, play.rules.shown, lv.slots).run();
    return s + (run.won ? 0.015 * Math.max(0, p.slack - run.slack) : 0.1);
  };
  score = look(cur);
  for (let step = 0; step < STEPS && checks < CHECKS; step++) {
    while (stage + 1 < STAGES.length && score < STAGES[stage + 1].score) {
      stage++;
      score = look(cur);
    }
    if (fresh && score === 0 && stage === STAGES.length - 1) {
      fresh = false;
      if (accept(cur)) return best;
      checks++;
      seed += 977;
      score = look(cur);
    }
    const next = move(cur, rng, frozen);
    if (!next || !ok(next)) continue;
    const s = look(next, score);
    const heat = 0.02 * (1 - step / STEPS) + 0.0015;
    if (s < score || (s === score && rng.randf() < 0.5) || rng.randf() < Math.exp((score - s) / heat) * 0.5) {
      cur = next;
      score = s;
      fresh = true;
    }
  }
  if (!best) accept(cur);
  return best;
}

function build(p: LevelPlan): boolean {
  const t0 = Date.now();
  const m = model(p.model);
  const v = new Voxels(m);
  const depth = depths(v);
  const units = v.byColor.map((l) => l.length);
  const out = v.outside(v.grid);
  let shell = 0;
  for (let b = 0; b < v.n; b++) if (isExposed(v, out, b)) shell++;
  console.log(`第 ${p.id} 关 ${p.model}：${v.n} 块、外露 ${Math.round((shell / v.n) * 100)}%，${m.colors.map((c, i) => `${c} ${units[i]}（${depth[i].toFixed(2)}）`).join('、')}`);
  const first = firstHomes(p, units, m.colors);
  const rest = units.map((u, i) => (p.first?.includes(m.colors[i]) ? 0 : u));
  for (let seed = 1; seed <= SEEDS; seed++) {
    const rng = new Rng(p.id * 7919 + seed);
    const groups = cut(rest, m.colors, p, p.homes - first.length, rng);
    const make = (mix: number): LevelData => ({
      v: 1,
      id: p.id,
      model: p.model,
      tier: p.tier,
      slots: 5,
      view: p.view,
      columns: deal(groups, depth, p.columns, mix, rng, first),
      ease: [],
      solution: [],
      check: { calc: 0, normal: 0, random: 0, seconds: 0, slack: 0, runs: RUNS, seed, scripts: SCRIPTS },
    });
    const lv = make(p.mix);
    const bad = [...checkLevel(lv, m, play.palette, play.shade), ...checkFirst(lv, m, first)];
    if (bad.length) throw new Error(bad.join('；'));
    const frozen = Array.from({ length: p.columns }, (_, i) => first.filter((_x, k) => k % p.columns === i).length);
    const starts = [lv.columns, ...Array.from({ length: DEALS - 1 }, (_, k) => (k % 2 === 1 && first.length === 0 ? dealTrap(groups, depth, p.columns, rng) : make(Math.max(0, Math.min(2, p.mix + (rng.randf() - 0.5) * 0.8))).columns))].map((c) => queueOf(c, m.colors));
    const found = search(lv, m, p, m.colors, rng, p.mix === 0 ? starts.slice(0, 1) : starts, frozen);
    if (!found) {
      console.log(`  种子 ${seed}：没有能用的`);
      continue;
    }
    lv.columns = itemsOf(found.q, m.colors);
    lv.solution = found.solution;
    record(lv, found.r);
    const bl = new Blind(m, play.rules, lv.slots);
    const shallow = rate(bl, queueOf(make(0).columns, m.colors), 50, 70000);
    const deep = rate(bl, queueOf(make(2).columns, m.colors), 50, 70000);
    console.log(`  种子 ${seed}：${line(found.r)}，${lv.columns.flat().length} 栋${found.bad.length ? `，还差 ${found.bad.join('、')}` : ''}；同样的家 浅埋在前 ${pct(shallow.normal)}/${pct(shallow.random)}，深埋在前 ${pct(deep.normal)}/${pct(deep.random)}（普通/乱点）`);
    // 降档：浅埋在前，普通的都过、乱点 ≥ 97%
    if (p.tier !== 'teach') {
      const expo = m.colors.map((_, c) => new Sim(m, lv.slots).exposed(c));
      for (let k = 0; k < 30 && lv.ease.length < 2; k++) {
        const q = queueOf(make(k % 2 ? 0.25 : 0).columns, m.colors);
        openUp(q, expo);
        const r = rate(bl, q, 100, 80000 + k * 97);
        if (r.normal >= 0.999 && r.random >= 0.97) lv.ease.push(itemsOf(q, m.colors));
      }
      console.log(`  降档 ${lv.ease.length} 套`);
    }
    const bad2 = checkLevel(lv, m, play.palette, play.shade);
    if (bad2.length) throw new Error(bad2.join('；'));
    mkdirSync(LEVELS, { recursive: true });
    writeFileSync(levelPath(p.id), `${JSON.stringify(lv, null, 1)}\n`);
    console.log(`✓ 写好 ${levelPath(p.id)}（${Math.round((Date.now() - t0) / 1000)} 秒）`);
    return true;
  }
  console.error(`✗ 第 ${p.id} 关没挑到合适的（${Math.round((Date.now() - t0) / 1000)} 秒）`);
  return false;
}

const line = (r: Measured): string => `会算 ${pct(r.calc)}、普通 ${pct(r.normal)}、乱点 ${pct(r.random)}，最紧空 ${r.slack} 格，会打的平均 ${r.seconds.toFixed(0)} 秒、转 ${r.turns.toFixed(1)} 次，最多 ${r.flying} 只在飞`;

function record(lv: LevelData, r: Measured): void {
  lv.check = { ...lv.check, calc: r.calc, normal: r.normal, random: r.random, seconds: Math.round(r.seconds), slack: r.slack, runs: RUNS };
}

/** 快版和 playBlind 对 6 局：每一下点击、输赢、秒数都得一样 */
function same(bl: Blind, q: Cols, lv: LevelData, m: ModelData): void {
  for (let k = 0; k < 6; k++) {
    const x = playBlind(lv, m, play.rules, FINAL + k, k % 2 === 0);
    const y = bl.play(q, FINAL + k, k % 2 === 0);
    if (x.won !== y.won || Math.abs(x.seconds - y.seconds) > 1e-6 || x.taps.join() !== y.taps.join()) throw new Error(`第 ${lv.id} 关第 ${k} 局，快版和 playBlind 不一样`);
  }
}

/** 重量一关，刷新记录的数；返回还在不在目标里 */
function recheck(p: LevelPlan): boolean {
  const lv = level(p.id);
  const m = model(p.model);
  const plan = plannerOf(lv, m);
  const q = queueOf(lv.columns, levelColors(lv, m));
  const bl = new Blind(m, play.rules, lv.slots);
  same(bl, q, lv, m);
  const b = rate(bl, q, RUNS, FINAL);
  const r: Measured = { normal: b.normal, random: b.random, ...clever(lv, m, RUNS, plan) };
  record(lv, r);
  writeFileSync(levelPath(p.id), `${JSON.stringify(lv, null, 1)}\n`);
  const bad = [...off(p, r), ...doomed(plan).map((x) => `开局点 ${x} 就注定输`)];
  console.log(`${bad.length ? '✗' : '✓'} 第 ${p.id} 关 ${p.model}：${new Voxels(m).n} 块、${m.colors.length} 色、${lv.columns.flat().length} 栋；${line(r)}${bad.length ? `——${bad.join('、')}` : ''}`);
  return bad.length === 0;
}

function main(): void {
  const ids = process.argv.slice(2).map(Number).filter((x) => x > 0);
  const check = process.argv.includes('--check');
  const have = levelIds();
  let ok = true;
  for (const p of PLAN) {
    if (ids.length > 0 && !ids.includes(p.id)) continue;
    if (check && !have.includes(p.id)) continue;
    ok = (check ? recheck(p) : build(p)) && ok;
  }
  if (!ok) process.exit(1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
