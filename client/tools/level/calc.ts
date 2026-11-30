// 「会算的」（docs/02 7.5）：一栋一栋点，点完等它出完再点下一栋；点之前照看得见的（每列露出来的 3 排、模型现在的样子）往前推几步，
// 挑一路上工作位最不挤的走法。推的时候用快速模拟（fast.ts），真打用真规则。也用它出参考解、量最紧空位、查开局有没有一步就注定输。
import { GameState, Status, anyExposed, canTap, tap, tick } from '../../assets/scripts/core/critters/rules';
import type { RulesConfig } from '../../assets/scripts/core/critters/rules';
import type { LevelData } from '../../assets/scripts/core/critters/level';
import type { ModelData, Vec3 } from '../../assets/scripts/core/critters/voxels';
import { Cols, Sim } from './fast';

/** 往前推几步、每步留几条路 */
const DEPTH = 7;
const WIDTH = 20;

interface Node {
  sim: Sim;
  at: number[];
  first: number;
  peak: number;
  score: number;
}

export class Planner {
  private readonly memo = new Map<string, number>();
  private readonly pool: Sim[] = [];
  private readonly root: Sim;

  constructor(
    readonly m: ModelData,
    readonly cols: Cols,
    readonly shown: number,
    readonly slots: number,
  ) {
    this.root = new Sim(m, slots);
  }

  private get(): Sim {
    return this.pool.pop() ?? new Sim(this.m, this.slots);
  }

  /** 现在该点哪一列；at = 每列点到第几栋了 */
  decide(alive: Uint8Array, reserved: Uint8Array, slots: readonly ({ c: number; left: number } | null)[], at: readonly number[]): number {
    const key = `${at.join(',')}|${slots
      .map((h) => (h ? `${h.c}:${h.left}` : ''))
      .sort()
      .join(';')}`;
    const hit = this.memo.get(key);
    if (hit !== undefined) return hit;
    this.root.load(alive, reserved, slots);
    this.root.settle();
    const best = this.search(this.root, at);
    this.memo.set(key, best);
    return best;
  }

  private score(n: Node): number {
    let heads = 0;
    for (let i = 0; i < this.cols.length; i++) {
      const it = this.cols[i][n.at[i]];
      if (it && n.sim.exposed(it[0]) > 0) heads++;
    }
    if (n.sim.left === 0) return 1000;
    return -n.peak * n.peak * 1.5 - n.sim.used * n.sim.used + 0.6 * heads;
  }

  search(from: Sim, at: readonly number[]): number {
    let front: Node[] = [{ sim: this.get(), at: at.slice(), first: -1, peak: 0, score: 0 }];
    front[0].sim.copy(from);
    let best = -1;
    let bestScore = -Infinity;
    const open = this.cols.map((c, i) => (at[i] < c.length ? i : -1)).filter((i) => i >= 0);
    if (open.length === 1) {
      this.pool.push(front[0].sim);
      return open[0];
    }
    for (let d = 0; d < DEPTH && front.length > 0; d++) {
      const next: Node[] = [];
      for (const n of front)
        for (let i = 0; i < this.cols.length; i++) {
          const k = n.at[i];
          if (k >= this.cols[i].length || k >= at[i] + this.shown) continue;
          const sim = this.get();
          sim.copy(n.sim);
          const it = this.cols[i][k];
          sim.place(it[0], it[1]);
          const used = sim.settle();
          if (used >= this.slots && sim.left > 0) {
            this.pool.push(sim);
            continue;
          }
          const x: Node = { sim, at: n.at.slice(), first: n.first < 0 ? i : n.first, peak: Math.max(n.peak, used), score: 0 };
          x.at[i]++;
          x.score = this.score(x);
          next.push(x);
        }
      for (const n of front) this.pool.push(n.sim);
      next.sort((a, b) => b.score - a.score);
      // 同一组（点到哪儿了一样）的只留一条：先后不同、结果一样
      const seen = new Set<string>();
      front = [];
      for (const n of next) {
        const key = n.at.join(',');
        if (front.length < WIDTH && !seen.has(key)) {
          seen.add(key);
          front.push(n);
        } else this.pool.push(n.sim);
      }
      if (front.length > 0) {
        best = front[0].first;
        bestScore = front[0].score;
        if (bestScore >= 1000) break;
      }
    }
    for (const n of front) this.pool.push(n.sim);
    // 哪条路都走不下去：随便点一个还能点的
    return best >= 0 ? best : open[0];
  }

  /** 从开局（已经先点了这几列）照它的走法一路点下去：赢不赢、点了哪几列、最紧的时候空几格、每一步有几列点下去以后它还走得赢 */
  run(first: readonly number[] = []): { won: boolean; taps: number[]; slack: number } {
    const sim = new Sim(this.m, this.slots);
    const at = this.cols.map(() => 0);
    const taps: number[] = [];
    let slack = this.slots;
    for (let guard = 0; guard < 500 && sim.left > 0; guard++) {
      if (sim.used >= this.slots) return { won: false, taps, slack };
      let i = taps.length < first.length ? first[taps.length] : -1;
      if (i < 0) i = this.search(sim, at);
      if (i < 0 || at[i] >= this.cols[i].length) return { won: false, taps, slack };
      const it = this.cols[i][at[i]++];
      taps.push(i);
      slack = Math.min(slack, this.slots - sim.used - 1);
      sim.place(it[0], it[1]);
      sim.settle();
    }
    return { won: sim.left === 0, taps, slack };
  }
}

export interface CalcPlayed {
  won: boolean;
  seconds: number;
  taps: number[];
  /** 刚点上去那一刻工作位还空几格，整局最少的一次 */
  slack: number;
}

/** 会算的打一局（真规则，不看朝向） */
export function playCalc(lv: LevelData, m: ModelData, cfg: RulesConfig, seed: number, plan: Planner, eyes: readonly Vec3[], ease = 0): CalcPlayed {
  const s = GameState.fromLevel(lv, m, cfg, seed, ease);
  const at = s.columns.map(() => 0);
  const r: CalcPlayed = { won: false, seconds: 0, taps: [], slack: s.slots.length };
  let k = seed;
  let t = 0;
  // 几秒没有一只在途的：外露的块藏在缝里、轮了一圈朝向都看不见，不等它了
  let quiet = 0;
  for (let guard = 0; guard < 40000 && s.status === Status.PLAYING && s.time < 1500; guard++) {
    if (t++ % 2 === 0) k++;
    tick(s, 0.1, { eye: eyes[k % eyes.length] });
    quiet = s.critters.length > 0 ? 0 : quiet + 0.1;
    if (quiet === 0 || !canTap(s)) continue;
    let busy = false;
    for (const h of s.slots) if (h && anyExposed(s, h.c)) busy = true;
    if (busy && quiet < 0.2 * eyes.length + 0.5) continue;
    quiet = 0;
    const i = plan.decide(s.alive, s.reserved, s.slots, at);
    if (tap(s, i).length === 0) break;
    at[i]++;
    r.taps.push(i);
    r.slack = Math.min(r.slack, s.slots.filter((h) => h === null).length);
  }
  r.won = s.status === Status.WON;
  r.seconds = s.time;
  return r;
}
