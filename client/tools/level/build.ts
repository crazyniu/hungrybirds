// 生成一关（./run.sh level-build [关…]）：切成一个个家 → 按埋深排队（多乱连续可调）→ 换家微调 → 机器人量 → 存参考解和两套降档队列，
// 写 config/levels/level_XXXX.json。做法见 docs/02 7.4、7.5。模型先用 ./run.sh model 生成好。
// 加 --check：不生成，只把已有的关重量一遍、刷新记录的过关率（改了规则或机器人以后用），不在目标里的报出来。
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { playBlind, playSmart, replay } from '../../assets/scripts/core/critters/bot';
import { LevelData, QueueItem, checkLevel } from '../../assets/scripts/core/critters/level';
import { GameState, anyExposed } from '../../assets/scripts/core/critters/rules';
import { eyeOf, startTurn } from '../../assets/scripts/core/critters/turn';
import { ModelData, Voxels, isExposed, lookAt } from '../../assets/scripts/core/critters/voxels';
import { Rng } from '../../assets/scripts/core/rng/rng';
import { LEVELS, level, levelIds, levelPath, model, playConfig } from './common';
import { LevelPlan, PLAN } from './plan';

const play = playConfig();
/** 朝向脚本套数、复量局数；一个种子爬山最多换几次；最多换几个种子 */
const SCRIPTS = 12;
const RUNS = 200;
const STEPS = 500;
const SEEDS = 8;
/** 爬山时每种排法打几局：离目标越近打得越多（局数少的时候差一点是碰巧），只加不减；复量没过的打到最多 */
const STAGES: readonly { score: number; games: number }[] = [
  { score: Infinity, games: 12 },
  { score: 0.35, games: 30 },
  { score: 0.12, games: 100 },
  { score: -1, games: 200 },
];
/** 打到这几局就和现在的排法（同一批种子）比一次，明显更差的不打完 */
const CHUNKS = [12, 30, 60, 100, 200];
/** 起点从几副里挑最接近目标的；其中几副多打几局再挑 */
const DEALS = 150;
const FINALS = 6;
/** 一个种子最多复量几次 */
const CHECKS = 10;
/** 容差：会打 ±3 个点（目标 ≥ 95% 的只要求不低于目标）、乱点 ±10 个点 */
const TOL = 0.03;
const TOL_RANDOM = 0.1;
/** 会打的赢了的局平均最多几秒（docs/01 2.2）；计划里可以单独给 */
const LIMIT = 180;
const limit = (p: LevelPlan): number => p.limit ?? LIMIT;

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

interface Measured {
  pass: number;
  random: number;
  /** 会打、乱点的工作位最挤的时候平均几栋在干等：过关率到顶了看它分松紧 */
  jam: number;
  jamRandom: number;
  seconds: number;
  flying: number;
  turns: number;
}

/** 量一组：会打、乱点各 n 局 */
export function measure(lv: LevelData, m: ModelData, n: number, seed: number, ease = 0, blind = true): Measured {
  const r: Measured = { pass: 0, random: 0, jam: 0, jamRandom: 0, seconds: 0, flying: 0, turns: 0 };
  let won = 0;
  for (let k = 0; k < n; k++) {
    const a = playSmart(lv, m, play.rules, seed + k, play.bot, ease);
    if (a.won) {
      r.pass++;
      r.seconds += a.seconds;
      r.turns += a.turns;
      won++;
    }
    r.flying = Math.max(r.flying, a.flying);
    r.jam += a.jam;
    if (!blind) continue;
    const b = playBlind(lv, m, play.rules, seed + 40000 + k, false, ease);
    if (b.won) r.random++;
    r.jamRandom += b.jam;
  }
  r.pass /= n;
  r.random /= n;
  r.jam /= n;
  r.jamRandom /= n;
  r.seconds /= Math.max(1, won);
  r.turns /= Math.max(1, won);
  return r;
}

/** 开局有几列的队首眼下有活 */
export function opening(lv: LevelData, m: ModelData): number {
  const s = GameState.fromLevel(lv, m, play.rules, 1, 0);
  return s.columns.filter((c) => c.length > 0 && anyExposed(s, s.colors.indexOf(c[0].c))).length;
}

const inside = (p: LevelPlan, r: Measured): boolean =>
  r.seconds <= limit(p) && (p.pass >= 0.95 ? r.pass >= p.pass - 1e-9 : Math.abs(r.pass - p.pass) <= TOL + 1e-9) && Math.abs(r.random - p.random) <= TOL_RANDOM + 1e-9;

/** 参考解：会打的赢了的一局，而且 12 套朝向脚本都过（各用两批种子：派出、飞的快慢有点随机，verify 用的是后一批） */
function solve(lv: LevelData, m: ModelData, seed: number, tries: number): number[] | null {
  for (let k = 1; k <= tries; k++) {
    const r = playSmart(lv, m, play.rules, seed * 100 + k, { ...play.bot, slip: k > tries / 2 ? 0.05 : 0 });
    if (!r.won) continue;
    const lv2 = { ...lv, solution: r.taps };
    let ok = true;
    for (const base of [3000, 1000]) for (let s = 0; s < SCRIPTS && ok; s++) ok = replay(lv2, m, play.rules, s, base + s, play.bot.eyeRadii) === null;
    if (ok) return r.taps;
  }
  return null;
}

interface Found {
  columns: QueueItem[][];
  r: Measured;
  solution: number[];
}

/** 开局至少 need 列的队首有活：不够就把那一列里最靠前、颜色露着的一栋提到队首 */
function openUp(lv: LevelData, m: ModelData, need: number): void {
  const s = GameState.fromLevel(lv, m, play.rules, 1, 0);
  const works = (it: QueueItem): boolean => anyExposed(s, s.colors.indexOf(it.c));
  let have = lv.columns.filter((c) => c.length > 0 && works(c[0])).length;
  for (const c of lv.columns) {
    if (have >= need) return;
    if (c.length === 0 || works(c[0])) continue;
    const k = c.findIndex(works);
    if (k < 0) continue;
    c.unshift(...c.splice(k, 1));
    have++;
  }
}

/**
 * 离目标多远（0 = 够近了）。过关率顶在 100% 或 0% 的时候分不出哪种排法更松，这时再看工作位挤到什么程度（离顶越近看得越重）：
 * 太松时越挤越好，太紧时越空越好
 */
function miss(p: LevelPlan, r: Measured, heads: number): number {
  const gap = (want: number, got: number, jam: number, tol: number, floor: boolean): number => {
    const d = got - want;
    if (floor && d >= 0) return 0;
    if (Math.abs(d) <= tol) return 0;
    const top = Math.max(0, Math.min(1, (d > 0 ? got - 0.9 : 0.1 - got) / 0.1));
    return Math.abs(d) - tol + 0.06 * top * (d > 0 ? 5 - jam : jam);
  };
  return (
    gap(p.pass, r.pass, r.jam, TOL * 0.7, p.pass >= 0.95) +
    0.7 * gap(p.random, r.random, r.jamRandom, TOL_RANDOM * 0.65, false) +
    Math.max(0, Math.min(3, p.columns) - heads) * 0.3 +
    Math.max(0, r.seconds / limit(p) - 0.97)
  );
}

/**
 * 找一种排法：从打乱的排法（开局三列都有活）开始，换两个家的位置或者把一个挪到别处，爬山。每走一步用同一批种子打几局（STAGES）：
 * 乱点的明显还太松就不打会打的；离目标更近才留下。到了目标就换种子复量 RUNS 局、找参考解，在容差里就用，不在就换一批种子接着爬。
 */
function search(lv: LevelData, m: ModelData, p: LevelPlan, seedNo: number, rng: Rng, deals: QueueItem[][][]): Found | null {
  const need = Math.min(3, p.columns);
  let seed = 10000 + p.id * 131 + seedNo * 7;
  // 换种子复量，再找参考解；先打 40 局，差得远就不打完
  let last: Measured | null = null;
  const accept = (): Found | null => {
    if (opening(lv, m) < need) return null;
    last = measure(lv, m, 40, 50000);
    if (Math.abs(last.pass - p.pass) > TOL + 0.06 || Math.abs(last.random - p.random) > TOL_RANDOM + 0.1) return null;
    last = measure(lv, m, RUNS, 50000);
    if (!inside(p, last)) return null;
    const solution = solve(lv, m, seedNo, 30);
    return solution && { columns: lv.columns.map((c) => c.slice()), r: last, solution };
  };
  if (p.tier === 'teach') {
    openUp(lv, m, need);
    return accept();
  }
  let stage = 0;
  const look = (rival?: Look): Look => quick(lv, m, p, seed, STAGES[stage].games, rival);
  // 起点：各打 12 局，挑最接近目标的几副，再各打 100 局挑一副（12 局差得多）
  const heats: { columns: QueueItem[][]; score: number }[] = [];
  for (const d of deals) {
    lv.columns = d;
    openUp(lv, m, need);
    heats.push({ columns: lv.columns, score: look().score });
    if (heats.filter((x) => x.score === 0).length >= FINALS) break;
  }
  heats.sort((x, y) => x.score - y.score);
  stage = 2;
  let cur: Look | null = null;
  let start = lv.columns;
  for (const x of heats.slice(0, FINALS)) {
    lv.columns = x.columns;
    const l = look(cur ?? undefined);
    if (!cur || (!l.dropped && l.score < cur.score)) {
      cur = l;
      start = x.columns;
    }
    if (cur.score === 0) break;
  }
  if (!cur) throw new Error('没有起点');
  lv.columns = start;
  // 离得还远，每步就少打几局
  stage = 0;
  while (stage + 1 < STAGES.length && cur.score < STAGES[stage + 1].score) stage++;
  if (stage < 2) cur = look();
  let checks = 0;
  let fresh = true;
  for (let step = 0; step < STEPS; step++) {
    // 近了：多打几局再比
    while (stage + 1 < STAGES.length && cur.score < STAGES[stage + 1].score) {
      stage++;
      cur = look();
    }
    if (fresh && cur.score === 0) {
      fresh = false;
      const f = accept();
      if (f) return f;
      const m1 = last as Measured | null;
      if (m1) console.log(`    第 ${step} 步到了目标，复量 ${Math.round(m1.pass * 100)}/${Math.round(m1.random * 100)}、${m1.seconds.toFixed(0)} 秒，接着爬`);
      if (++checks >= CHECKS) break;
      // 换一批种子、打满了接着爬，不然会越爬越合这几局的意
      stage = STAGES.length - 1;
      seed += 977;
      cur = look();
    }
    const was = lv.columns;
    const next0 = move(was, rng);
    if (!next0) continue;
    lv.columns = next0;
    const next = look(cur);
    // 差一点的偶尔也留下（越往后越少），免得停在一个换哪两栋都不更近的地方
    const heat = 0.03 * (1 - step / STEPS) + 0.002;
    if (!next.dropped && rng.randf() < Math.exp((cur.score - next.score) / heat - (next.score === cur.score ? 0.7 : 0))) {
      cur = next;
      fresh = true;
    } else lv.columns = was;
  }
  const pct = (x: number): number => Math.round(x * 100);
  console.log(`    爬完：会打 ${pct(cur.r.pass)}%（挤 ${cur.r.jam.toFixed(1)}）、乱点 ${pct(cur.r.random)}%（挤 ${cur.r.jamRandom.toFixed(1)}），差 ${cur.score.toFixed(3)}（${STAGES[stage].games} 局）${last ? `；复量 ${pct((last as Measured).pass)}/${pct((last as Measured).random)}、${(last as Measured).seconds.toFixed(0)} 秒` : ''}`);
  return null;
}

/** 走一步：换两栋不同色的，或者把一栋挪到别的位置（各列的长短不超过原来差一栋）；没挪出新排法返回 null */
function move(columns: QueueItem[][], rng: Rng): QueueItem[][] | null {
  const out = columns.map((c) => c.slice());
  const spots = columns.flatMap((c, i) => c.map((it, row) => ({ i, row, it })));
  const a = rng.pick(spots);
  if (rng.randf() < 0.6) {
    const b = rng.pick(spots);
    if (a.it.c === b.it.c) return null;
    out[a.i][a.row] = b.it;
    out[b.i][b.row] = a.it;
    return out;
  }
  const to = rng.rangeI(0, out.length - 1);
  out[a.i].splice(a.row, 1);
  out[to].splice(rng.rangeI(0, out[to].length), 0, a.it);
  const len = out.map((c) => c.length);
  if (Math.max(...len) - Math.min(...len) > 3) return null;
  return out;
}

/** 一种排法在一批种子上的结果：每局赢没赢、最挤的时候几栋在干等（乱点 b、会打 a），会打的几秒，开局几列有活 */
interface Look {
  aw: number[];
  aj: number[];
  as: number[];
  bw: number[];
  bj: number[];
  heads: number;
  r: Measured;
  score: number;
  /** 打到一半就看出比现在的差 */
  dropped: boolean;
}

/** 前 n 局算下来：乱点的离目标还远（差 15 个点以上）就不看会打的（和乱点的同进退，离目标也还远） */
function tally(p: LevelPlan, l: Look, n: number): { r: Measured; score: number } {
  const mean = (x: number[]): number => {
    let s = 0;
    for (let i = 0; i < n; i++) s += x[i];
    return s / n;
  };
  const r: Measured = { pass: 0, random: mean(l.bw), jam: 0, jamRandom: mean(l.bj), seconds: 0, flying: 0, turns: 0 };
  if (Math.abs(r.random - p.random) > 0.15 || l.aw.length < n) {
    r.pass = r.random > p.random ? Math.min(1, p.pass + 0.08) : p.pass - 0.08;
    r.jam = r.jamRandom;
  } else {
    r.pass = mean(l.aw);
    r.jam = mean(l.aj);
    // 赢了的局平均几秒
    let sum = 0;
    for (let i = 0; i < n; i++) sum += l.aw[i] * l.as[i];
    r.seconds = r.pass > 0 ? sum / (r.pass * n) : 0;
  }
  return { r, score: miss(p, r, l.heads) };
}

/** 爬山时的快速量：一段一段地打（乱点的先打、离目标还远就不打会打的），每段和现在的排法 rival 比，明显更差就不打完 */
function quick(lv: LevelData, m: ModelData, p: LevelPlan, seed: number, games: number, rival?: Look): Look {
  const l: Look = { aw: [], aj: [], as: [], bw: [], bj: [], heads: opening(lv, m), r: { pass: 0, random: 0, jam: 0, jamRandom: 0, seconds: 0, flying: 0, turns: 0 }, score: 9, dropped: false };
  if (l.heads < Math.min(3, p.columns)) return { ...l, dropped: true };
  for (const n of [...CHUNKS.filter((c) => c < games), games]) {
    for (let k = l.bw.length; k < n; k++) {
      const b = playBlind(lv, m, play.rules, seed + 40000 + k, false);
      l.bw.push(b.won ? 1 : 0);
      l.bj.push(b.jam);
    }
    if (Math.abs(l.bw.reduce((x, y) => x + y, 0) / n - p.random) <= 0.15)
      for (let k = l.aw.length; k < n; k++) {
        const a = playSmart(lv, m, play.rules, seed + k, play.bot);
        l.aw.push(a.won ? 1 : 0);
        l.aj.push(a.jam);
        l.as.push(a.seconds);
      }
    Object.assign(l, tally(p, l, n));
    if (rival && n < games && l.score > tally(p, rival, n).score + 0.5 / Math.sqrt(n)) return { ...l, dropped: true };
  }
  return l;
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

function build(p: LevelPlan): boolean {
  const m = model(p.model);
  const v = new Voxels(m);
  const depth = depths(v);
  const units = v.byColor.map((l) => l.length);
  const out = v.outside(v.grid);
  let shell = 0;
  for (let b = 0; b < v.n; b++) if (isExposed(v, out, b)) shell++;
  console.log(`第 ${p.id} 关 ${p.model}：${v.n} 块、外露 ${Math.round((shell / v.n) * 100)}%，${m.colors.map((c, i) => `${c} ${units[i]}（${depth[i].toFixed(2)}）`).join('、')}`);
  const first = (p.first ?? []).map((c): QueueItem => ({ t: 'home', c, n: units[m.colors.indexOf(c)] }));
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
      check: { pass: 0, random: 0, runs: RUNS, seed, scripts: SCRIPTS },
    });
    const lv = make(p.mix);
    const bad = [...checkLevel(lv, m, play.palette), ...checkFirst(lv, m, first)];
    if (bad.length) throw new Error(bad.join('；'));
    const deals = p.tier === 'teach' ? [] : [lv.columns, ...Array.from({ length: DEALS - 1 }, () => make(p.mix).columns)];
    const found = search(lv, m, p, seed, rng, deals);
    if (!found) {
      console.log(`  种子 ${seed}：没调到目标`);
      continue;
    }
    const got = found.r;
    lv.columns = found.columns;
    lv.solution = found.solution;
    lv.check.pass = got.pass;
    lv.check.random = got.random;
    // 三份：浅埋在前、定稿、深埋在前
    const shallow = measure(make(0), m, 40, 70000);
    const deep = measure(make(2), m, 40, 70000);
    const pct = (x: number): string => `${Math.round(x * 100)}%`;
    console.log(`  种子 ${seed}：会打 ${pct(got.pass)}、乱点 ${pct(got.random)}，赢的平均 ${got.seconds.toFixed(0)} 秒、转 ${got.turns.toFixed(1)} 次，最多 ${got.flying} 只在飞，${lv.columns.flat().length} 栋，参考解 ${found.solution.length} 下；浅埋在前 ${pct(shallow.pass)}/${pct(shallow.random)}，深埋在前 ${pct(deep.pass)}/${pct(deep.random)}`);
    // 降档：浅埋在前，会打 ≥ 98%
    if (p.tier !== 'teach') {
      for (let k = 0; k < 20 && lv.ease.length < 2; k++) {
        const e = make(k % 2 ? 0.2 : 0);
        const r = measure(e, m, 50, 80000 + k * 97, 0, false);
        if (r.pass >= 0.98) lv.ease.push(e.columns);
      }
      console.log(`  降档 ${lv.ease.length} 套`);
    }
    const bad2 = checkLevel(lv, m, play.palette);
    if (bad2.length) throw new Error(bad2.join('；'));
    mkdirSync(LEVELS, { recursive: true });
    writeFileSync(levelPath(p.id), `${JSON.stringify(lv, null, 1)}\n`);
    console.log(`✓ 写好 ${levelPath(p.id)}`);
    return true;
  }
  console.error(`✗ 第 ${p.id} 关没挑到合适的`);
  return false;
}

/** 重量一关，刷新记录的过关率；返回还在不在目标里 */
function recheck(p: LevelPlan): boolean {
  const lv = level(p.id);
  const r = measure(lv, model(p.model), RUNS, 50000);
  lv.check = { ...lv.check, pass: r.pass, random: r.random, runs: RUNS };
  writeFileSync(levelPath(p.id), `${JSON.stringify(lv, null, 1)}\n`);
  const ok = inside(p, r);
  // 贪心只用来和长期曲线对（docs/01 2.1），不进目标
  let greedy = 0;
  for (let k = 0; k < RUNS; k++) if (playBlind(lv, model(p.model), play.rules, 90000 + k, true).won) greedy++;
  const pct = (x: number): string => `${Math.round(x * 1000) / 10}%`;
  console.log(`${ok ? '✓' : '✗'} 第 ${p.id} 关 ${p.model}：会打 ${pct(r.pass)}（目标 ${pct(p.pass)}）、乱点 ${pct(r.random)}（目标 ${pct(p.random)}）、贪心 ${pct(greedy / RUNS)}，赢的平均 ${r.seconds.toFixed(0)} 秒、转 ${r.turns.toFixed(1)} 次，最多 ${r.flying} 只在飞`);
  return ok;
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
