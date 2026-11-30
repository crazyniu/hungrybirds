// 快速模拟：「会算的」往前推几步用（calc.ts）。一栋一栋点、点完等它出完，所以不算时间；不看朝向，外露就算够得着（真局里转一转都够得着）。
// 量过关率不用它，用 blind.ts（和真规则一模一样）。
import { ModelData, Voxels } from '../../assets/scripts/core/critters/voxels';

/** 队列：每列一串 [颜色号, 几只] */
export type Cols = readonly (readonly (readonly [number, number])[])[];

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
  /** 0 = 在、没露出来，1 = 在、外露，2 = 正要搬，3 = 没了 */
  private st: Uint8Array;
  /** 每种颜色每一层外露、没人要的块 */
  private open: number[][][];
  private openN: Int32Array;
  left = 0;
  /** 工作位：颜色号（−1 = 空）、还没派出去的 */
  slotC: Int8Array;
  slotN: Int16Array;
  used = 0;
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
    this.used = 0;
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
    this.used = 0;
    slots.forEach((h, i) => {
      if (!h) return;
      this.slotC[i] = h.c;
      this.slotN[i] = h.left;
      this.used++;
    });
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
        this.used++;
        return;
      }
  }

  /** 各栋轮着一块一块搬，一直到谁也没活；返回工作位上剩几栋在干等 */
  settle(): number {
    const n = this.slotC.length;
    for (let moved = true; moved; ) {
      moved = false;
      for (let i = 0; i < n; i++) {
        const c = this.slotC[i];
        if (c < 0) continue;
        const b = this.take(c);
        if (b < 0) continue;
        this.gone(b);
        moved = true;
        if (--this.slotN[i] === 0) {
          this.slotC[i] = -1;
          this.used--;
        }
      }
    }
    return this.used;
  }
}
