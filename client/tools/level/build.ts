// 生成一关（./run.sh level-build [关…]）：切成一个个家 → 排成几列 → 放机关 → 换来换去爬到目标过关率（快速模拟 fast.ts）
// → 用真规则重放参考解→ 写 config/levels/level_XXXX.json。做法见 docs/02 7.4、7.5。模型先用 ./run.sh model 生成好。
// 加 --check：不生成，只把已有的关重量一遍、刷新记录的过关率；加 --real：另用真规则各打 20 局对一遍。
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { playBot, replay } from '../../assets/scripts/core/critters/bot';
import { HOME_MAX, HOME_MIN, HomeItem, LevelData, QueueItem, checkLevel, homeCount, levelColors } from '../../assets/scripts/core/critters/level';
import { GameState } from '../../assets/scripts/core/critters/rules';
import { eyeOf, startTurn } from '../../assets/scripts/core/critters/turn';
import { ModelData, Voxels, isExposed, lookAt } from '../../assets/scripts/core/critters/voxels';
import { Rng } from '../../assets/scripts/core/rng/rng';
import { LEVELS, level, levelIds, levelPath, model, playConfig } from './common';
import { Extra, Queue, Sim, queueOf } from './fast';
import { LevelPlan, PLAN } from './plan';

const play = playConfig();
const SLIP = play.bot.slip;
/** 参考解用真规则重放几遍（派出、飞的快慢有点随机） */
const SEEDS = 4;
/** 定稿量几局、起点撒几副、每副先打几局、爬几步、每步打几局 */
const RUNS = 200;
const STARTS = 700;
const FIRST = 12;
const STEPS = 140;
const GAMES = 30;
/** 量定稿的种子从这儿起，和爬山的错开 */
const FINAL = 90000;
const pct = (x: number): string => `${Math.round(x * 1000) / 10}%`;

type Col = QueueItem[];

/** 每一格的埋深（外露 = 0），各颜色取平均 */
function depths(v: Voxels): number[] {
  return v.byColor.map((l) => l.reduce((a, b) => a + Math.min(20, v.layer[b]), 0) / Math.max(1, l.length));
}

/** 各色按块数切成一栋栋，总和正好，大小错开 */
function cut(units: readonly number[], names: readonly string[], size: number, rng: Rng): HomeItem[] {
  return units.flatMap((u, c) => {
    if (u === 0) return [];
    const k = Math.max(Math.ceil(u / HOME_MAX), Math.min(Math.floor(u / HOME_MIN), Math.max(1, Math.round(u / size))));
    const sizes = Array.from({ length: k }, (_, i) => Math.floor(u / k) + (i < u % k ? 1 : 0));
    for (let i = 0; i + 1 < k; i++) {
      const j = rng.rangeI(0, k - 1);
      const move = Math.min(rng.rangeI(0, Math.round(size * 0.35)), HOME_MAX - sizes[i], sizes[j] - Math.max(HOME_MIN, Math.round(size * 0.55)));
      if (i === j || move <= 0) continue;
      sizes[i] += move;
      sizes[j] -= move;
    }
    return sizes.map((n): HomeItem => ({ t: 'home', c: names[c], n }));
  });
}

/** 排成几列：dig > 0 = 里层的颜色排在前面（上早了干等），< 0 = 外层的在前，0 = 全打乱；run = 一段几栋连着给同一列 */
function deal(homes: readonly HomeItem[], depth: ReadonlyMap<string, number>, p: LevelPlan, dig: number, run: number, rng: Rng): Col[] {
  const list = homes.map((it) => ({ it: { ...it }, key: rng.randf() - dig * (depth.get(it.c) ?? 0) }));
  list.sort((a, b) => a.key - b.key);
  const cols: Col[] = Array.from({ length: p.columns }, () => []);
  for (let i = 0; i < list.length; ) {
    const n = run <= 1 ? 1 : rng.rangeI(1, run);
    const shortest = Math.min(...cols.map((c) => c.length));
    const ok = cols.filter((c) => c.length <= shortest + Math.max(1, run - 1));
    rng.pick(ok).push(...list.slice(i, i + n).map((x) => x.it));
    i += n;
  }
  // 开局两列的队首换成外层的颜色：总有一步可走
  if (dig > 0) {
    const some = cols.slice();
    rng.shuffle(some);
    for (const c of some.slice(0, 2)) {
      const k = c.findIndex((it) => it.t === 'home' && (depth.get(it.c) ?? 0) < 0.3);
      if (k > 0) [c[0], c[k]] = [c[k], c[0]];
    }
  }
  return cols;
}

const plain = (it: QueueItem | undefined): it is HomeItem => it?.t === 'home' && it.pair === undefined && it.c2 === undefined && !it.snow && !it.hide;

/** 把机关放进去（docs/12 的生成约束）：开头几栋不放，免得一上来就看不懂 */
function decorate(cols: Col[], p: LevelPlan, rng: Rng): boolean {
  const m = p.mechs;
  const spots = (from: number, ok: (it: QueueItem) => boolean): [number, number][] => cols.flatMap((c, i) => c.map((_, r): [number, number] => [i, r]).filter(([, r]) => r >= from && ok(c[r])));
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
      const [i, r] = rng.pick(spots(1, plain));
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
    const x = cutAt(cols[a]);
    const y = cutAt(cols[b]);
    if (broken(cols[a], x) || broken(cols[b], y)) {
      k -= rng.randf() < 0.95 ? 1 : 0;
      continue;
    }
    cols[a].splice(x, 0, { t: 'lock' });
    cols[b].splice(y, 0, { t: 'key' });
  }
  for (let k = 0; k < (m.snow ?? 0); k++) {
    const ok = spots(1, plain);
    if (ok.length === 0) return false;
    const [i, r] = rng.pick(ok);
    (cols[i][r] as HomeItem).snow = Math.max(2, Math.min(15, Math.round((r + 0.5) * cols.length * (0.6 + rng.randf() * 0.9))));
  }
  for (let k = 0; k < (m.hide ?? 0); k++) {
    const ok = spots(1, (it) => it.t === 'home' && !it.hide && it.snow === undefined && !(it.pair !== undefined && it.c2 !== undefined));
    if (ok.length === 0) return false;
    const [i, r] = rng.pick(ok);
    (cols[i][r] as HomeItem).hide = 1;
  }
  return true;
}

/** 在这里插一项会把一组结伴拆开 */
function broken(c: Col, at: number): boolean {
  const a = c[at - 1];
  const b = c[at];
  return a?.t === 'home' && b?.t === 'home' && a.pair !== undefined && a.pair === b.pair;
}

// ---------------------------------------------------------------- 量

const extraOf = (lv: LevelData): Extra => ({ ice: lv.ice ?? [], cages: lv.cages ?? [] });

const simOf = (lv: LevelData, m: ModelData): Sim => {
  const v = new Voxels(m);
  return new Sim(m, lv.slots, extraOf(lv), play.rules.shown, eyeOf(startTurn(lv.view), v.center, v.radius * play.bot.eyeRadii));
};

/** 会打的 / 乱点的 n 局过几成 */
function rate(sim: Sim, q: Queue, n: number, seed: number, skill: boolean): number {
  let won = 0;
  for (let k = 0; k < n; k++) if (sim.play(q, skill, new Rng((seed + k) * 7919 + 13), SLIP) === 0) won++;
  return won / n;
}

/** 会打的输的局里，还空着两格以上就没得点的占几成（机关互相卡死，不是位子满了）：不要这种 */
function locked(sim: Sim, q: Queue, n: number): number {
  let lost = 0;
  let dead = 0;
  for (let k = 0; k < n; k++)
    if (sim.play(q, k % 2 === 0, new Rng((600 + k) * 7919 + 13), SLIP) > 0) {
      lost++;
      if (sim.free >= 2) dead++;
    }
  return dead / Math.max(lost, n / 4);
}

/** 照着走：会打的赢了的局里，一路最松的几局，真规则重放几遍都过的那条 */
function reference(lv: LevelData, m: ModelData, sim: Sim, q: Queue): { taps: number[]; slack: number } | null {
  const wins: { taps: number[]; slack: number }[] = [];
  for (let k = 0; k < 1500 && wins.length < 40; k++) {
    const rng = new Rng((40000 + k) * 7919 + 13);
    const taps: number[] = [];
    let slack = lv.slots;
    const left = sim.play(q, true, rng, SLIP, (i) => {
      taps.push(i);
      if (sim.left > 0) slack = Math.min(slack, sim.free);
    });
    if (left === 0) wins.push({ taps, slack });
  }
  wins.sort((a, b) => b.slack - a.slack);
  for (const w of wins.slice(0, 12)) {
    const lv2 = { ...lv, solution: w.taps };
    let ok = true;
    for (let s = 0; ok && s < SEEDS; s++) {
      const why = replay(lv2, m, play.rules, 3000 + s, play.bot.eyeRadii);
      if (why && process.env.VERBOSE) console.log(`    参考解 空${w.slack} 第 ${s} 遍：${why}`);
      ok = why === null;
    }
    if (ok) return w;
  }
  return null;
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

// ---------------------------------------------------------------- 找

const copy = (cols: readonly Col[]): Col[] => cols.map((c) => c.map((it) => (it.t === 'hollow' ? { ...it, list: it.list.map((h) => ({ ...h })) } : { ...it })));

/** 走一步：换两栋的颜色和只数，或者把雪、蒙布挪到别的栋；前 keep 排不动 */
function move(cols: readonly Col[], keep: number, rng: Rng): Col[] | null {
  const out = copy(cols);
  const all: HomeItem[] = out.flatMap((c) => c.slice(keep).flatMap((it) => (it.t === 'home' ? [it] : it.t === 'hollow' ? it.list : [])));
  const a = rng.pick(all);
  const b = rng.pick(all);
  if (a === b) return null;
  if (rng.randf() < 0.75 || (!a.snow && !a.hide)) {
    if (a.c === b.c || a.c2 === b.c || b.c2 === a.c) return null;
    if ((a.pair !== undefined || b.pair !== undefined) && rng.randf() < 0.7) return null;
    [a.c, a.n, b.c, b.n] = [b.c, b.n, a.c, a.n];
    return out;
  }
  if (a.snow) {
    a.snow = Math.max(2, Math.min(15, a.snow + (rng.randf() < 0.5 ? -1 : 1)));
    return out;
  }
  if (b.hide || b.snow || out.some((c) => c[0] === b) || out.some((c) => c.some((it) => it.t === 'hollow' && it.list.includes(b)))) return null;
  a.hide = undefined;
  b.hide = 1;
  return out;
}

interface Found {
  cols: Col[];
  rate: number;
}

/** 爬到会打的过 want 成 */
function climb(p: LevelPlan, sim: Sim, names: readonly string[], want: number, make: () => Col[] | null, keep: number, rng: Rng): Found | null {
  const q = (c: readonly Col[]): Queue => queueOf(c, names);
  let best: Found | null = null;
  const far = (r: number): number => Math.abs(r - want);
  /** 乱点的不该差不多：超过会打的一半就往上加 */
  const loose = (cols: readonly Col[], r: number): number => (want > 0.85 ? 0 : Math.max(0, rate(sim, q(cols), FIRST * 3, 1000, false) - r * 0.6) * 0.6);
  let score = Infinity;
  for (let k = 0; k < STARTS; k++) {
    const cols = make();
    if (!cols || !opens(sim, q(cols))) continue;
    // 先用便宜的乱点筛一遍：难关里乱点就能过的不要
    if (want <= 0.85 && rate(sim, q(cols), FIRST, 1000, false) > Math.max(0.25, want * 0.9)) continue;
    if (locked(sim, q(cols), 16) > 0.15) continue;
    const r = rate(sim, q(cols), FIRST, 1000, true);
    if (process.env.VERBOSE) console.log(`    起点 ${k}：${pct(r)}`);
    const d = far(r) + (r === 0 ? 0.1 : 0);
    if (d < score) {
      score = d;
      best = { cols, rate: r };
    }
    if (score < 0.05) break;
  }
  if (!best) return null;
  let cur: Found = { cols: best.cols, rate: rate(sim, q(best.cols), GAMES * 2, 2000, true) };
  let miss = far(cur.rate) + loose(cur.cols, cur.rate);
  for (let k = 0; k < STEPS && miss > p.tol * 0.7; k++) {
    let cols: Col[] | null = move(cur.cols, keep, rng);
    for (let t = rng.rangeI(0, 2); cols && t > 0; t--) cols = move(cols, keep, rng) ?? cols;
    if (!cols || !opens(sim, q(cols))) continue;
    if (far(rate(sim, q(cols), FIRST, 3000 + k * 17, true)) > miss + 0.3) continue;
    if (locked(sim, q(cols), 16) > 0.15) continue;
    const r = rate(sim, q(cols), GAMES * 2, 2000, true);
    const d = far(r) + loose(cols, r);
    if (d < miss) {
      cur = { cols, rate: r };
      miss = d;
    }
  }
  return cur;
}

function build(p: LevelPlan): boolean {
  const t0 = Date.now();
  const m = model(p.model);
  const v = new Voxels(m);
  const units = v.byColor.map((l) => l.length);
  const depth = new Map(depths(v).map((d, i): [string, number] => [m.colors[i], d]));
  const out = v.outside(v.grid);
  let shell = 0;
  for (let b = 0; b < v.n; b++) if (isExposed(v, out, b)) shell++;
  const ice = (p.mechs.ice ?? []).map((b) => ({ min: [0, Math.round(b.from * v.sy), 0] as [number, number, number], max: [v.sx - 1, Math.round(b.to * v.sy) - 1, v.sz - 1] as [number, number, number], n: b.n }));
  const cages = (p.mechs.cages ?? []).map((n, i) => ({ slot: 4 - i, n }));
  const first = (p.first ?? []).map((c, i, l): HomeItem => {
    const k = l.filter((x) => x === c).length;
    const at = l.slice(0, i).filter((x) => x === c).length;
    const u = units[m.colors.indexOf(c)];
    return { t: 'home', c, n: Math.floor(u / k) + (at < u % k ? 1 : 0) };
  });
  const rest = units.map((u, i) => (p.first?.includes(m.colors[i]) ? 0 : u));
  let best: { lv: LevelData; miss: number } | null = null;
  for (let seed = 1; seed <= 4; seed++) {
    const rng = new Rng(p.id * 7919 + seed);
    const lv: LevelData = { v: 1, id: p.id, model: p.model, tier: p.tier, slots: 5, view: p.view, columns: [], ease: [], solution: [], check: { skill: 0, random: 0, slack: 0, runs: RUNS, seed } };
    if (ice.length) lv.ice = ice;
    if (cages.length) lv.cages = cages;
    const sim = simOf(lv, m);
    const digRange = p.skill > 0.85 ? [-0.1, 0.12] : p.skill > 0.6 ? [0, 0.3] : [0.05, 0.45];
    const make = (): Col[] | null => {
      const easy = p.tier === 'teach';
      const cols = deal(cut(rest, m.colors, p.size, rng), depth, p, easy ? -2 : digRange[0] + rng.randf() * (digRange[1] - digRange[0]), easy ? 1 : rng.rangeI(1, 3), rng);
      first.forEach((it, i) => cols[i % cols.length].unshift({ ...it }));
      return decorate(cols, p, rng) ? cols : null;
    };
    const keep = first.length ? 1 : 0;
    const open = p.first ? { ...p, tol: 1 } : p;
    const found = climb(open, sim, m.colors, p.skill, p.first ? () => make() : make, keep, rng);
    if (!found) {
      console.log(`  种子 ${seed}：开局没有合适的`);
      continue;
    }
    lv.columns = found.cols;
    const q = queueOf(found.cols, m.colors);
    const bad = [...checkLevel(lv, m, play.palette, play.shade), ...checkFirst(lv, m, first)];
    if (bad.length) throw new Error(bad.join('；'));
    const ref = reference(lv, m, sim, q);
    const skill = rate(sim, q, RUNS, FINAL, true);
    const random = rate(sim, q, RUNS, FINAL, false);
    console.log(`  种子 ${seed}：会打的 ${pct(skill)}、乱点 ${pct(random)}，卡死 ${pct(locked(sim, q, 60))}，参考解${ref ? `空 ${ref.slack} 格` : '没有'}（${Math.round((Date.now() - t0) / 1000)} 秒）`);
    if (!ref) continue;
    lv.solution = ref.taps;
    lv.check = { ...lv.check, skill, random, slack: ref.slack };
    // 乱点不该和会打的差不多
    const loose = p.skill <= 0.85 ? Math.max(0, random - skill * 0.7) : 0;
    const miss = Math.abs(skill - p.skill) + loose;
    if (!best || miss < best.miss) best = { lv, miss };
    if (miss <= p.tol) break;
  }
  if (!best) {
    console.error(`✗ 第 ${p.id} 关没挑到`);
    return false;
  }
  const lv = best.lv;
  // 降档：同样的机关、更松的排法
  if (p.tier !== 'teach') {
    const sim = simOf(lv, m);
    const rng = new Rng(p.id * 104729);
    for (const want of [Math.min(0.85, p.skill + 0.25), Math.min(0.95, p.skill + 0.5)]) {
      const make = (): Col[] | null => {
        const cols = deal(cut(rest, m.colors, p.size, rng), depth, p, rng.randf() * 0.7 - 0.5, 1, rng);
        return decorate(cols, p, rng) ? cols : null;
      };
      const f = climb({ ...p, tol: 0.2 }, sim, m.colors, want, make, 0, rng);
      if (f && f.rate > p.skill + 0.08) lv.ease.push(f.cols);
    }
  }
  const bad = checkLevel(lv, m, play.palette, play.shade);
  if (bad.length) throw new Error(bad.join('；'));
  mkdirSync(LEVELS, { recursive: true });
  writeFileSync(levelPath(p.id), `${JSON.stringify(lv, null, 1)}\n`);
  console.log(`${best.miss <= p.tol ? '✓' : '△'} 第 ${p.id} 关 ${p.model}：${v.n} 块、外露 ${pct(shell / v.n)}、${m.colors.length} 色、${homeCount(lv)} 栋，会打的 ${pct(lv.check.skill)}（目标 ${pct(p.skill)}）、乱点 ${pct(lv.check.random)}，降档 ${lv.ease.length} 套（${Math.round((Date.now() - t0) / 1000)} 秒）`);
  return true;
}

/** 重量一关，刷新记录的数 */
function recheck(p: LevelPlan, real: boolean): boolean {
  const lv = level(p.id);
  const m = model(p.model);
  const names = levelColors(lv, m);
  const sim = simOf(lv, m);
  const q = queueOf(lv.columns, names);
  lv.check.skill = rate(sim, q, RUNS, FINAL, true);
  lv.check.random = rate(sim, q, RUNS, FINAL, false);
  writeFileSync(levelPath(p.id), `${JSON.stringify(lv, null, 1)}\n`);
  let more = '';
  if (real) {
    let won = 0;
    const twin = simOf(lv, m);
    const skill = (s: GameState, open: readonly number[]): number => {
      sim.load(s, queueOf(s.columns, names));
      return sim.best(open, twin);
    };
    for (let k = 0; k < 20; k++) if (playBot(lv, m, play.rules, 50000 + k, skill, play.bot).won) won++;
    more = `，真规则 ${won}/20`;
  }
  const ok = Math.abs(lv.check.skill - p.skill) <= p.tol + 0.02;
  console.log(`${ok ? '✓' : '△'} 第 ${p.id} 关：会打的 ${pct(lv.check.skill)}（目标 ${pct(p.skill)}）、乱点 ${pct(lv.check.random)}${more}`);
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
    ok = (check ? recheck(p, process.argv.includes('--real')) : build(p)) && ok;
  }
  if (!ok) process.exit(1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
