// 生成关卡（./run.sh level-build [关…]）：切成一个个窝 → 排成几列 → 放机关 → 量一下，太松就把里层颜色的窝往前换、太紧往后换，两头夹到目标过关率 → 写 config/levels/level_XXXX.json。
// 做法见 docs/02 7.4、7.5。一关一两秒；--tries=0 不量、按公式直出（一关不到 0.2 秒，量产用）。不保证不用道具能过：过不了就用道具、续玩（主人 2026-12-01）。
// 加 --check：不生成，只把已有的关重量一遍、刷新记录的过关率；加 --real：另用真规则各打 20 局对一遍。模型先用 ./run.sh model 生成好。
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { playBot } from '../../assets/scripts/core/critters/bot';
import { HOME_MAX, HOME_MIN, HomeItem, LevelData, QueueItem, checkLevel, homeCount, homesIn, levelColors } from '../../assets/scripts/core/critters/level';
import { GameState } from '../../assets/scripts/core/critters/rules';
import { eyeOf, startTurn } from '../../assets/scripts/core/critters/turn';
import { ModelData, Voxels, isExposed, lookAt } from '../../assets/scripts/core/critters/voxels';
import { Rng } from '../../assets/scripts/core/rng/rng';
import { LEVELS, level, levelIds, levelPath, model, playConfig } from './common';
import { Extra, Player, Queue, Sim, queueOf } from './fast';
import { LevelPlan, PLAN } from './plan';

const play = playConfig();
const SLIP = play.bot.slip;
/** 定稿量几局；试的时候先打几局、差不多才打满；像样的换一批局复量几局；一关最多试几次（--tries=N 改，0 = 不量） */
const RUNS = 200;
const QUICK = 16;
const GAMES = 64;
const RECHECK = 240;
const TRIES = Number(process.argv.find((a) => a.startsWith('--tries='))?.slice(8) ?? 120);
/** 乱点的过关率最多是目标的几成 */
const LUCK = 0.6;
/** 埋多深能调的范围：越大里层的颜色越排在前面，越难 */
const DIG: [number, number] = [-0.35, 2.2];
/** 量定稿的种子从这儿起，和调的时候错开 */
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

/** 这种打法 n 局过几成（边打边转模型） */
function rate(sim: Sim, q: Queue, n: number, seed: number, who: Player): number {
  let won = 0;
  for (let k = 0; k < n; k++) if (sim.play(q, who, new Rng((seed + k) * 7919 + 13), SLIP) === 0) won++;
  return won / n;
}

/** 一群人：一半看见颜色就点，一半会往前看一步；手滑有多有少（docs/02 7.5） */
const CROWD: readonly [Player, number][] = [['color', 0.05], ['plan', 0.05], ['color', 0.15], ['look', 0.15]];

/** 这群人一次过几成：一关的难度就按它定 */
function crowd(sim: Sim, q: Queue, n: number, seed: number): number {
  let won = 0;
  for (let k = 0; k < n; k++) {
    const [who, slip] = CROWD[k % CROWD.length];
    if (sim.play(q, who, new Rng((seed + k) * 7919 + 13), slip) === 0) won++;
  }
  return won / n;
}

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

const copy = (cols: readonly Col[]): Col[] => cols.map((c) => c.map((it) => (it.t === 'hollow' ? { ...it, list: it.list.map((h) => ({ ...h })) } : { ...it })));

/** 换一对窝的颜色和只数，让这副更难（里层的颜色提前）或者更松；前 keep 排不动。换不成是 null */
function nudge(cols: readonly Col[], harder: boolean, depth: ReadonlyMap<string, number>, keep: number, rng: Rng): Col[] | null {
  const out = copy(cols);
  const all = out.flatMap((c) => c.flatMap((it, r) => (r < keep ? [] : homesIn(it).map((h) => ({ h, r })))));
  for (let t = 0; t < 40; t++) {
    const [x, y] = [rng.pick(all), rng.pick(all)];
    const [a, b] = x.r <= y.r ? [x, y] : [y, x];
    if (a.r === b.r || a.h.c === b.h.c || a.h.c2 === b.h.c || b.h.c2 === a.h.c) continue;
    const da = depth.get(a.h.c) ?? 0;
    const db = depth.get(b.h.c) ?? 0;
    if (harder ? db <= da : db >= da) continue;
    if ((a.h.pair !== undefined || b.h.pair !== undefined) && rng.randf() < 0.7) continue;
    [a.h.c, a.h.n, b.h.c, b.h.n] = [b.h.c, b.h.n, a.h.c, a.h.n];
    return out;
  }
  return null;
}

/** 没量的时候按目标估一个埋深（几十关量出来的大概关系，--tries=0 用） */
const guess = (skill: number): number => DIG[0] + 0.75 * (1 - skill);

interface Try {
  cols: Col[];
  /** 会打的过几成、离目标多远（松出去的算两倍：主人说没难度是最主要的问题；乱点过得太多也算差） */
  r: number;
  miss: number;
}

function build(p: LevelPlan): boolean {
  const t0 = Date.now();
  const m = model(p.model);
  const v = new Voxels(m);
  const lv: LevelData = { v: 1, id: p.id, model: p.model, tier: p.tier, slots: 5, view: p.view, columns: [], ease: [], check: { skill: 0, random: 0, runs: 0, seed: 1 } };
  if (p.recolor) lv.recolor = p.recolor;
  const names = levelColors(lv, m);
  const units = v.byColor.map((l) => l.length);
  const depth = new Map(depths(v).map((d, i): [string, number] => [names[i], d]));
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
  const rest = units.map((u, i) => (p.first?.includes(names[i]) ? 0 : u));
  const rng = new Rng(p.id * 7919 + 1);
  if (ice.length) lv.ice = ice;
  if (cages.length) lv.cages = cages;
  const sim = simOf(lv, m);
  const q = (c: readonly Col[]): Queue => queueOf(c, names);
  const teach = p.tier === 'teach';
  const keep = first.length ? 1 : 0;
  const fits = (cols: readonly Col[]): boolean => opens(sim, q(cols)) && locked(sim, q(cols), 12) <= 0.15;
  /** 一副：埋深 dig；开局要有两列能点、机关不互相卡死，不行就重来几次 */
  const make = (dig: number): Col[] | null => {
    for (let t = 0; t < 12; t++) {
      const cols = deal(cut(rest, names, p.size, rng), depth, p, teach ? -2 : dig, teach || dig < 0 ? 1 : rng.rangeI(1, 3), rng);
      first.forEach((it, i) => cols[i % cols.length].unshift({ ...it }));
      if (decorate(cols, p, rng) && fits(cols)) return cols;
    }
    return null;
  };
  let probes = 0;
  const far = (r: number, goal: number): number => (r > goal ? 2 : 1) * Math.abs(r - goal);
  /** 量一副：先打几局，差得远就不打满 */
  const probe = (cols: Col[], goal: number): Try => {
    probes++;
    let r = crowd(sim, q(cols), QUICK, 1000);
    if (Math.abs(r - goal) < 0.25) r = crowd(sim, q(cols), GAMES, 1000);
    return { cols, r, miss: far(r, goal) };
  };
  /** 复量：换一批局；机关互相卡死的不要 */
  const recheck = (t: Try, goal: number): Try => {
    const r = crowd(sim, q(t.cols), RECHECK, 7000);
    // 乱点也过得去的关靠运气不靠脑子：乱点的最多到目标的六成
    const luck = Math.max(0, rate(sim, q(t.cols), 60, 7000, 'random') - goal * LUCK);
    return { cols: t.cols, r, miss: far(r, goal) + luck + (fits(t.cols) ? 0 : 1) };
  };
  /**
   * 从一副出发调到 goal：太松把里层颜色的窝往前换、太紧往后换，越换越多直到跨过目标，再对半夹回来；
   * 夹到只差一对窝还不够近，两头各换几对别的试试。返回一路上最近的几副（排好序）
   */
  const tune = (from: Col[], goal: number, tol: number, budget: number): Try[] => {
    const seen: Try[] = [];
    const end = probes + budget;
    const at = (cols: Col[]): Try => {
      const t = probe(cols, goal);
      seen.push(t);
      return t;
    };
    const near = (t: Try): boolean => t.miss <= tol * 0.6;
    /** 连换 n 对，每换一对留一步 */
    const walk = (cols: Col[], n: number, harder: boolean): Col[][] => {
      const steps = [cols];
      for (let k = 0; k < n * 4 && steps.length <= n; k++) {
        const next = nudge(steps[steps.length - 1], harder, depth, keep, rng);
        if (next && opens(sim, q(next))) steps.push(next);
      }
      return steps;
    };
    let cur = at(from);
    let n = 3;
    while (probes < end && !near(cur)) {
      const harder = cur.r > goal;
      const steps = walk(cur.cols, n, harder);
      if (steps.length < 2) break;
      const next = at(steps[steps.length - 1]);
      if (next.r > goal === harder) {
        cur = next;
        n = Math.min(12, Math.ceil(n * 1.5));
        continue;
      }
      // 跨过去了：对半夹
      let [a, b] = [0, steps.length - 1];
      let [ta, tb] = [cur, next];
      while (b - a > 1 && probes < end && !near(ta) && !near(tb)) {
        const mid = (a + b) >> 1;
        const t = at(steps[mid]);
        if (t.r > goal === harder) [a, ta] = [mid, t];
        else [b, tb] = [mid, t];
      }
      cur = ta.miss < tb.miss ? ta : tb;
      for (let k = 0; k < 6 && probes < end && !near(cur); k++) {
        const side = k % 2 ? ta : tb;
        const one = walk(side.cols, 1, side.r > goal);
        if (one.length < 2) continue;
        const t = at(one[1]);
        if (t.miss < cur.miss) cur = t;
      }
      n = 3;
      // 夹不近：留着最近的，换一副重来
      break;
    }
    return seen.sort((x, y) => x.miss - y.miss);
  };
  let best: Try | null = null;
  if (teach || TRIES === 0) {
    const cols = make(guess(p.skill));
    if (cols) best = { cols, r: p.skill, miss: 0 };
  } else {
    // 埋深跟着量出来的数走：太松就更深、太紧就更浅；撒的里头最近的几副拿去细调
    let dig = guess(p.skill);
    let step = 0.35;
    let side = 0;
    const pool: Try[] = [];
    while (probes < TRIES && !(best && best.miss <= p.tol * 0.7)) {
      const from = make(dig);
      if (!from) {
        probes++;
        dig += (rng.randf() - 0.6) * 0.4;
        continue;
      }
      const t = probe(from, p.skill);
      pool.push(t);
      const s = t.r > p.skill ? 1 : -1;
      if (side && s !== side) step = Math.max(0.06, step * 0.6);
      side = s;
      dig = Math.max(DIG[0], Math.min(DIG[1], dig + s * step));
      if (t.miss > p.tol * 2.5) continue;
      for (const c of tune(from, p.skill, p.tol, 12).slice(0, 2)) {
        const x = recheck(c, p.skill);
        if (!best || x.miss < best.miss) best = x;
      }
    }
    if (!best)
      for (const t of pool.sort((x, y) => x.miss - y.miss).slice(0, 3))
        for (const c of tune(t.cols, p.skill, p.tol, 12).slice(0, 2)) {
          const x = recheck(c, p.skill);
          if (!best || x.miss < best.miss) best = x;
        }
  }
  if (!best) {
    console.error(`✗ 第 ${p.id} 关没排出来（机关放不下，或者开局没有两列能点）`);
    return false;
  }
  lv.columns = best.cols;
  lv.ease = teach || p.skill > 0.9 ? [] : easier(best.cols, p.skill);
  /** 降档两套：从定稿往松里换，会打的过关率高 25 点、50 点（docs/01 2.5） */
  function easier(cols: Col[], skill: number): Col[][] {
    const goals = [Math.min(0.85, skill + 0.25), Math.min(0.95, skill + 0.5)];
    let cur = cols;
    return goals.map((goal, i) => {
      // 一对一对往松里换；一下子松过头的先不要，换别的试
      let over: Col[] | null = null;
      for (let k = 0; k < (TRIES > 0 ? 60 : 6); k++) {
        const next = nudge(cur, false, depth, keep, rng);
        if (!next || !opens(sim, q(next))) continue;
        if (TRIES === 0) {
          cur = next;
          continue;
        }
        const r = crowd(sim, q(next), 32, 1000);
        if (r > goal + 0.12) {
          over ??= next;
          continue;
        }
        if (r >= crowd(sim, q(cur), 32, 1000) - 0.05) cur = next;
        if (r >= goal - 0.1) return cur;
      }
      // 第一档宁可不够松（超难关一下子松到底就没意思了），第二档可以过头
      if (over && i === 1) cur = over;
      return cur;
    });
  }
  const bad = [...checkLevel(lv, m, play.palette, play.shade), ...checkFirst(lv, m, first)];
  if (bad.length) throw new Error(bad.join('；'));
  if (TRIES > 0) lv.check = { skill: crowd(sim, q(lv.columns), RUNS, FINAL), random: rate(sim, q(lv.columns), RUNS, FINAL, 'random'), runs: RUNS, seed: 1 };
  else lv.check = { skill: p.skill, random: 0, runs: 0, seed: 1 };
  mkdirSync(LEVELS, { recursive: true });
  writeFileSync(levelPath(p.id), `${JSON.stringify(lv, null, 1)}\n`);
  const near = TRIES === 0 || Math.abs(lv.check.skill - p.skill) <= p.tol + 0.04;
  const ease = TRIES === 0 ? '' : `，降档 ${lv.ease.map((e) => pct(crowd(sim, q(e), RECHECK, FINAL))).join(' / ')}`;
  console.log(`${near ? '✓' : '△'} 第 ${p.id} 关 ${p.model}：${v.n} 块、外露 ${pct(shell / v.n)}、${m.colors.length} 色、${homeCount(lv)} 窝，一次过 ${pct(lv.check.skill)}（目标 ${pct(p.skill)}）、乱点 ${pct(lv.check.random)}${ease}（试了 ${probes} 副，${Date.now() - t0} 毫秒）`);
  return true;
}

/** 重量一关，刷新记录的数 */
function recheck(p: LevelPlan, real: boolean): boolean {
  const lv = level(p.id);
  const m = model(p.model);
  const names = levelColors(lv, m);
  const sim = simOf(lv, m);
  const q = queueOf(lv.columns, names);
  lv.check.skill = crowd(sim, q, RUNS, FINAL);
  lv.check.random = rate(sim, q, RUNS, FINAL, 'random');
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
  const ok = Math.abs(lv.check.skill - p.skill) <= p.tol + 0.04;
  console.log(`${ok ? '✓' : '△'} 第 ${p.id} 关：一次过 ${pct(lv.check.skill)}（目标 ${pct(p.skill)}）、乱点 ${pct(lv.check.random)}${more}`);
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
  // 离目标远只提醒（△），不算失败：难度是大概的，过不了有道具
  if (!ok && process.argv.includes('--strict')) process.exit(1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
