// 快速模拟（docs/02 7.4）：爬山、「会算的」往前看用。规则和 rules.ts 一样，只是不看朝向（外露就够得着）、不算射线，时间按半秒一格走：
// 一栋半秒派 8 只（刚落到工作位的那半秒 4 只），派出去两格（约 0.95 秒）后那一块才没。一局不到一毫秒，比 playBlind 快几十倍；
// 定稿前都用真规则（bot.ts）各打 500 局复核。
import { ModelData, Voxels } from '../../assets/scripts/core/critters/voxels';
import type { Rng } from '../../assets/scripts/core/rng/rng';

/** 队列：每列一串 [颜色号, 几只] */
export type Cols = readonly (readonly (readonly [number, number])[])[];

const PER_HALF = 8;
const FIRST_HALF = 4;
const FLIGHT = 2;
/** 层数最多分几档（再深的算一档） */
const LAYERS = 24;

export class Sim {
  readonly v: Voxels;
  readonly nc: number;
  /** 每块六个邻格 */
  private readonly near: Int32Array;
  private readonly layer: Uint8Array;
  /** 能走的格子（补边那一圈以内），邻格越界的不走 */
  private readonly inner: Uint8Array;

  // ---- 一局的状态
  private grid: Int16Array;
  private out: Uint8Array;
  /** 0 = 在、没露出来，1 = 在、外露、没人要，2 = 有小家伙正飞过去，3 = 没了 */
  private st: Uint8Array;
  /** 每种颜色每一层外露、没人要的块 */
  private open: number[][][];
  private openN: Int32Array;
  left = 0;
  /** 工作位：颜色号（−1 = 空）、还没派出去的、刚落上来 */
  slotC: Int8Array;
  slotN: Int16Array;
  private slotNew: Uint8Array;
  used = 0;
  private fly: number[][] = [];
  flying = 0;
  private readonly stack: number[] = [];

  constructor(m: ModelData, readonly slots = 5) {
    const v = (this.v = new Voxels(m));
    this.nc = v.byColor.length;
    this.near = new Int32Array(v.n * 6);
    for (let b = 0; b < v.n; b++) for (let f = 0; f < 6; f++) this.near[b * 6 + f] = v.cellOf[b] + v.step[f];
    this.layer = Uint8Array.from(v.layer, (x) => Math.min(x, LAYERS - 1));
    const total = v.px * v.py * v.pz;
    this.inner = new Uint8Array(total);
    for (let z = 1; z <= v.sz; z++) for (let y = 1; y <= v.sy; y++) for (let x = 1; x <= v.sx; x++) this.inner[x + y * v.px + z * v.px * v.py] = 1;
    this.grid = new Int16Array(total);
    this.out = new Uint8Array(total);
    this.st = new Uint8Array(v.n);
    this.open = v.byColor.map(() => Array.from({ length: LAYERS }, () => []));
    this.openN = new Int32Array(this.nc);
    this.slotC = new Int8Array(slots).fill(-1);
    this.slotN = new Int16Array(slots);
    this.slotNew = new Uint8Array(slots);
    this.out0 = v.outside(v.grid);
    this.reset();
  }
  private readonly out0: Uint8Array;

  reset(): void {
    const { v } = this;
    this.grid.set(v.grid);
    this.out.set(this.out0);
    this.st.fill(0);
    for (const c of this.open) for (const l of c) l.length = 0;
    this.openN.fill(0);
    this.left = v.n;
    this.slotC.fill(-1);
    this.slotN.fill(0);
    this.slotNew.fill(0);
    this.used = 0;
    this.fly = [];
    for (let k = 0; k <= FLIGHT; k++) this.fly.push([]);
    this.flying = 0;
    for (let b = 0; b < v.n; b++) this.look(b);
  }

  /** 照真局现在的样子摆好（「会算的」用）：在途的当它已经搬走 */
  load(alive: Uint8Array, reserved: Uint8Array, slots: readonly ({ c: number; left: number } | null)[]): void {
    const { v } = this;
    this.st.fill(0);
    for (const c of this.open) for (const l of c) l.length = 0;
    this.openN.fill(0);
    this.left = 0;
    for (let b = 0; b < v.n; b++) {
      const on = alive[b] && !reserved[b];
      this.grid[v.cellOf[b]] = on ? b : -1;
      if (on) this.left++;
      else this.st[b] = 3;
    }
    this.out.set(v.outside(this.grid));
    this.slotC.fill(-1);
    this.slotN.fill(0);
    this.slotNew.fill(0);
    this.used = 0;
    slots.forEach((h, i) => {
      if (!h) return;
      this.slotC[i] = h.c;
      this.slotN[i] = h.left;
      this.used++;
    });
    this.fly = [];
    for (let k = 0; k <= FLIGHT; k++) this.fly.push([]);
    this.flying = 0;
    for (let b = 0; b < v.n; b++) if (this.st[b] === 0) this.look(b);
  }

  copy(o: Sim): void {
    this.grid.set(o.grid);
    this.out.set(o.out);
    this.st.set(o.st);
    this.openN.set(o.openN);
    for (let c = 0; c < this.nc; c++)
      for (let l = 0; l < LAYERS; l++) {
        const a = this.open[c][l];
        const b = o.open[c][l];
        a.length = b.length;
        for (let i = 0; i < b.length; i++) a[i] = b[i];
      }
    this.left = o.left;
    this.slotC.set(o.slotC);
    this.slotN.set(o.slotN);
    this.slotNew.set(o.slotNew);
    this.used = o.used;
  }

  private look(b: number): void {
    const { out, near } = this;
    const k = b * 6;
    if (this.st[b] !== 0 || !(out[near[k]] | out[near[k + 1]] | out[near[k + 2]] | out[near[k + 3]] | out[near[k + 4]] | out[near[k + 5]])) return;
    this.st[b] = 1;
    const c = this.v.color[b];
    this.open[c][this.layer[b]].push(b);
    this.openN[c]++;
  }

  /** 这种颜色外露、没人要的有几块 */
  exposed(c: number): number {
    return this.openN[c];
  }

  /** 最外层的先挑；同一层里挑最后露出来的（挨着上一块的多半就是它） */
  private take(c: number): number {
    const byLayer = this.open[c];
    for (let l = 0; l < LAYERS; l++) {
      const list = byLayer[l];
      if (list.length === 0) continue;
      this.openN[c]--;
      const b = list.pop() as number;
      this.st[b] = 2;
      return b;
    }
    return -1;
  }

  private gone(b: number): void {
    const { out, near, grid, inner, v } = this;
    const cell = v.cellOf[b];
    this.st[b] = 3;
    grid[cell] = -1;
    this.left--;
    const k = b * 6;
    if (!(out[near[k]] | out[near[k + 1]] | out[near[k + 2]] | out[near[k + 3]] | out[near[k + 4]] | out[near[k + 5]])) return;
    const stack = this.stack;
    out[cell] = 1;
    stack.push(cell);
    while (stack.length > 0) {
      const c = stack.pop() as number;
      for (let f = 0; f < 6; f++) {
        const q = c + v.step[f];
        const o = grid[q];
        if (o >= 0) {
          if (this.st[o] === 0) this.look(o);
        } else if (inner[q] && !out[q]) {
          out[q] = 1;
          stack.push(q);
        }
      }
    }
  }

  place(c: number, n: number): void {
    for (let i = 0; i < this.slotC.length; i++)
      if (this.slotC[i] < 0) {
        this.slotC[i] = c;
        this.slotN[i] = n;
        this.slotNew[i] = 1;
        this.used++;
        return;
      }
  }

  /** 走半秒 */
  half(): void {
    const arrived = this.fly.shift() as number[];
    for (const b of arrived) this.gone(b);
    this.flying -= arrived.length;
    arrived.length = 0;
    this.fly.push(arrived);
    const into = this.fly[FLIGHT];
    for (let i = 0; i < this.slotC.length; i++) {
      const c = this.slotC[i];
      if (c < 0) continue;
      let k = this.slotNew[i] ? FIRST_HALF : PER_HALF;
      this.slotNew[i] = 0;
      for (; k > 0 && this.slotN[i] > 0; k--) {
        const b = this.take(c);
        if (b < 0) break;
        into.push(b);
        this.flying++;
        this.slotN[i]--;
      }
      if (this.slotN[i] === 0) {
        this.slotC[i] = -1;
        this.used--;
      }
    }
  }

  /** 一直走到谁也没活、没有在途的；返回工作位上剩几栋在干等 */
  settle(): number {
    for (;;) {
      let moved = false;
      for (let i = 0; i < this.slotC.length; i++) {
        const c = this.slotC[i];
        if (c < 0) continue;
        while (this.slotN[i] > 0) {
          const b = this.take(c);
          if (b < 0) break;
          this.gone(b);
          this.slotN[i]--;
          moved = true;
        }
        if (this.slotN[i] === 0) {
          this.slotC[i] = -1;
          this.used--;
        }
      }
      if (!moved) return this.used;
    }
  }

  /** 工作位上有几栋眼下没活 */
  idle(): number {
    let n = 0;
    for (let i = 0; i < this.slotC.length; i++) if (this.slotC[i] >= 0 && this.openN[this.slotC[i]] === 0) n++;
    return n;
  }

  /** 卡死：没有在途的、谁也没活 */
  dead(): boolean {
    if (this.flying > 0) return false;
    for (let i = 0; i < this.slotC.length; i++) if (this.slotC[i] >= 0 && this.openN[this.slotC[i]] > 0) return false;
    return true;
  }
}

export interface FastResult {
  won: boolean;
  jam: number;
}

/** 一局：greedy = 普通（眼下有活的队首里随机），false = 乱点。节奏照 playBlind：点一下走 1 秒，点不了走半秒 */
export function fastGame(sim: Sim, cols: Cols, greedy: boolean, rng: Rng): FastResult {
  sim.reset();
  const at = cols.map(() => 0);
  const open: number[] = [];
  const busy: number[] = [];
  let jam = 0;
  for (let guard = 0; guard < 4000; guard++) {
    open.length = 0;
    for (let i = 0; i < cols.length; i++) if (at[i] < cols[i].length) open.push(i);
    if (sim.left === 0) return { won: true, jam };
    if (sim.used >= sim.slots || open.length === 0) {
      if (sim.dead()) return { won: false, jam: Math.max(jam, sim.used) };
      sim.half();
      continue;
    }
    let pick = -1;
    if (greedy) {
      busy.length = 0;
      for (const i of open) if (sim.exposed(cols[i][at[i]][0]) > 0) busy.push(i);
      if (busy.length > 0) pick = busy[Math.floor(rng.randf() * busy.length)];
    }
    if (pick < 0) pick = open[Math.floor(rng.randf() * open.length)];
    const it = cols[pick][at[pick]++];
    sim.place(it[0], it[1]);
    jam = Math.max(jam, sim.idle());
    sim.half();
    sim.half();
  }
  return { won: false, jam };
}
