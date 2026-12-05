// 快速模拟（docs/02 7.4、7.5）：排队列、几种机器人量过关率、局内机器人代打（docs/10 9.1）都用它。一栋一栋点、点完等搬不动了再点下一栋，所以不算时间；
// 不看朝向，外露就算够得着（真局里转一转都够得着）。机关和真规则一样（core/critters/rules.ts）。
import { BlockGroup, GLASS, IceBox, LevelData, QueueItem, RingSpec, WALL, floors, groupRows, inBox, ringAt } from './level';
import { Rng } from '../rng/rng';
import { ModelData, Vec3, Voxels } from './voxels';

/** 一栋：各层 [颜色号, 几只] */
export interface QHome {
  t: 'home';
  f: [number, number][];
  hide: boolean;
  /** 第几次入槽以后化（0 = 没有雪） */
  snow: number;
  pair: number;
  /** 绳结的组号（−1 = 没有） */
  knot: number;
}
export type QItem = QHome | { t: 'hollow'; list: QHome[] } | { t: 'key' } | { t: 'lock' } | { t: 'walnut'; n: number } | { t: 'pecker' } | { t: 'parrot' };
export type Queue = QItem[][];

const homeOf = (it: Extract<QueueItem, { t: 'home' }>, names: readonly string[]): QHome => ({
  t: 'home',
  f: floors(it).map(([c, n]) => [names.indexOf(c), n]),
  hide: it.hide === 1,
  snow: it.snow ?? 0,
  pair: it.pair ?? -1,
  knot: it.knot ?? -1,
});
/** 关卡文件里的队列 ↔ 快速模拟的队列 */
export const queueOf = (cols: readonly (readonly QueueItem[])[], names: readonly string[]): Queue =>
  cols.map((c) => c.map((it): QItem => (it.t === 'home' ? homeOf(it, names) : it.t === 'hollow' ? { t: 'hollow', list: it.list.map((h) => homeOf(h, names)) } : it.t === 'walnut' ? { t: 'walnut', n: it.n } : { t: it.t })));

/** 冰、笼：第几次入槽以后开 */
export interface Extra {
  ice: readonly IceBox[];
  cages: readonly { slot: number; n: number }[];
  /** 一圈一圈搬的关（docs/01 1.6）：外面一圈搬完里面一圈才能搬 */
  ring?: RingSpec;
  /** 百叶窗：每一列 −1 没有、0 开着、1 关着 */
  shutters?: readonly number[];
  /** 果壳罩：盒子和要鹦鹉敲几下 */
  shells?: readonly IceBox[];
  /** 大果块、双色果块、竹卷帘；蒙住颜色的块 */
  groups?: readonly BlockGroup[];
  mud?: readonly number[];
}
export const NOTHING: Extra = { ice: [], cages: [] };
/** 关卡里的机关 */
export const extraOf = (lv: LevelData): Extra => ({ ice: lv.ice ?? [], cages: lv.cages ?? [], shutters: Array.from({ length: 8 }, (_, i) => lv.shutters?.find((x) => x.col === i)?.shut ?? -1), shells: lv.shells ?? [], groups: lv.groups ?? [], mud: lv.mud ?? [], ring: lv.ring });

/** 层数最多分几档（再深的算一档） */
const LAYERS = 24;

/** 工作位上的一栋：还没派完的各层、上一块 */
interface OnSlot {
  f: [number, number][];
  last: number;
}

export class Sim {
  /** 一圈一圈搬：每一层在第几圈（没有这条规则时全是 0）、每圈还剩几块、现在搬到第几圈 */
  private readonly ringOfLayer: Uint8Array;
  private ringLeft: number[] = [];
  private ringNow = 0;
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
  /** 工作位上的：还没派完的各层 */
  on: OnSlot[] = [];
  cols: Queue = [];
  /** 入槽几次了 */
  intakes = 0;
  /** 百叶窗现在的样子、是不是已经全部打开不再翻；解开了的绳结 */
  private shut: number[] = [];
  private shutFree = false;
  private untied = new Set<number>();
  /** 木桩墙是第几种颜色（−1 = 没有）、一共几块、这一局开头几只啄木鸟 */
  private readonly wall: number;
  private readonly wall0: number;
  private peckers0 = 0;
  /** 每块在第几个果壳罩里；每个罩还要敲几下 */
  private readonly shellOf: Int8Array;
  private shellLeft: number[] = [];
  /** 玻璃几块、每块在第几个整块里、各整块的段和格子；还蒙着颜色的块 */
  private readonly glass: number;
  private readonly glass0: number;
  private readonly groupOf: Int16Array;
  private readonly groups: { rows: number[][]; cells: number[] }[];
  private readonly mud: Uint8Array;
  /** 每块在不在背对开局镜头的那一半 */
  private back: Uint8Array;
  /** 第一块离它最近的先；打的时候会转（turnTo） */
  private eye: Vec3;
  /** 转着看的几个方向：开局的，再绕一圈（平视、俯视、仰视） */
  private readonly eyes: { eye: Vec3; back: Uint8Array }[];
  /** 每块在第几个冰晶区 */
  private readonly box: Int8Array;
  private readonly start: { ice: readonly number[]; cages: readonly number[] };
  /** 化到第几个了：哪些区已经化开 */
  private thawed: Uint8Array;
  private readonly stack: number[] = [];

  private twin: Sim | null = null;
  /** 上一下点的哪一列（笨打法「盯一列」「轮流点」用） */
  private lastCol = -1;

  constructor(
    private readonly m: ModelData,
    readonly slots = 5,
    readonly extra: Extra = NOTHING,
    readonly shown = 3,
    /** 第一块离它最近的先（镜头在格子坐标里的位置） */
    private readonly start0: Vec3 = [m.size[0] / 2, m.size[1], 200],
  ) {
    const v = (this.v = new Voxels(m));
    this.nc = v.byColor.length;
    this.near = new Int32Array(v.n * 6);
    for (let b = 0; b < v.n; b++) for (let f = 0; f < 6; f++) this.near[b * 6 + f] = v.cellOf[b] + v.step[f];
    this.layer = Uint8Array.from(v.layer, (x) => Math.min(x, LAYERS - 1));
    const ring = extra.ring;
    this.ringOfLayer = Uint8Array.from({ length: LAYERS }, (_, l) => (ring ? ringAt(ring, l) : 0));
    const total = v.px * v.py * v.pz;
    this.inner = new Uint8Array(total);
    for (let z = 1; z <= v.sz; z++) for (let y = 1; y <= v.sy; y++) for (let x = 1; x <= v.sx; x++) this.inner[x + y * v.px + z * v.px * v.py] = 1;
    // 空格是 −1（和 Voxels.grid 一样）：load 只写有块的格，新建的直接 load 的话空格全是 0（= 第 0 块），外面一块都不露，plan 两眼一抹黑
    // （2026-12-05 晚：路线机器人、局内代打都是新建就 load，第 12 关真规则 0/16，先 reset 一次 16/16）
    this.grid = Int16Array.from(v.grid);
    this.out = new Uint8Array(total);
    this.st = new Uint8Array(v.n);
    this.open = v.byColor.map(() => Array.from({ length: LAYERS }, () => []));
    this.openN = new Int32Array(this.nc);
    const far = Math.hypot(...this.start0.map((e, i) => e - v.center[i]));
    const around: Vec3[] = [];
    for (let k = 0; k < 12; k++) {
      const up = [0.35, 0, -0.45, 0.8][k % 4];
      const yaw = (k * Math.PI) / 6;
      const flat = Math.sqrt(1 - up * up) * far;
      around.push([v.center[0] + Math.sin(yaw) * flat, v.center[1] + up * far, v.center[2] + Math.cos(yaw) * flat]);
    }
    this.eyes = [this.start0, ...around].map((eye) => {
      const dir = eye.map((e, i) => e - v.center[i]);
      return { eye, back: Uint8Array.from({ length: v.n }, (_, b) => ((v.x[b] + 0.5 - v.center[0]) * dir[0] + (v.y[b] + 0.5 - v.center[1]) * dir[1] + (v.z[b] + 0.5 - v.center[2]) * dir[2] < 0 ? 1 : 0)) };
    });
    this.eye = this.eyes[0].eye;
    this.back = this.eyes[0].back;
    this.box = new Int8Array(v.n).fill(-1);
    extra.ice.forEach((b, i) => {
      for (let k = 0; k < v.n; k++) if (this.box[k] < 0 && inBox(v, k, b)) this.box[k] = i;
    });
    this.thawed = new Uint8Array(extra.ice.length);
    this.wall = m.colors.indexOf(WALL);
    this.wall0 = this.wall >= 0 ? v.byColor[this.wall].length : 0;
    this.shellOf = new Int8Array(v.n).fill(-1);
    (extra.shells ?? []).forEach((b, i) => {
      for (let k = 0; k < v.n; k++) if (this.shellOf[k] < 0 && inBox(v, k, b)) this.shellOf[k] = i;
    });
    this.glass = m.colors.indexOf(GLASS);
    this.glass0 = this.glass >= 0 ? v.byColor[this.glass].length : 0;
    this.groupOf = new Int16Array(v.n).fill(-1);
    this.groups = (extra.groups ?? []).map((g, i) => {
      const rows = groupRows(v, g);
      const cells = rows.flat();
      for (const b of cells) this.groupOf[b] = i;
      return { rows, cells };
    });
    this.mud = new Uint8Array(v.n);
    this.base = this.start = { ice: extra.ice.map((b) => b.n), cages: extra.cages.map((c) => c.n) };
    this.out0 = v.outside(v.grid);

  }
  private readonly out0: Uint8Array;

  /** 转到第 k 个方向看（0 = 开局的） */
  private turnTo(k: number): void {
    this.eye = this.eyes[k].eye;
    this.back = this.eyes[k].back;
  }

  /** 摆回开局，换上这一副队列 */
  reset(q: Queue): void {
    const { v } = this;
    this.turnTo(0);
    this.grid.set(v.grid);
    this.out.set(this.out0);
    this.st.fill(0);
    for (const c of this.open) for (const l of c) l.length = 0;
    this.openN.fill(0);
    this.left = v.n - this.wall0 - this.glass0;
    this.mud.fill(0);
    for (const b of this.extra.mud ?? []) this.mud[b] = 1;
    this.on = [];
    this.intakes = 0;
    this.shellLeft = (this.extra.shells ?? []).map((b) => b.n);
    this.peckers0 = q.reduce((a, c) => a + c.filter((it) => it.t === 'pecker').length, 0);
    this.rings();
    this.base = this.start;
    this.thawed.fill(0);
    for (let b = 0; b < v.n; b++) this.look(b);
    // 核桃的数会变：每局拷一份
    this.cols = q.map((c) => c.map((it) => (it.t === 'walnut' ? { ...it } : it)));
    this.shut = q.map((_, i) => this.extra.shutters?.[i] ?? -1);
    this.shutFree = false;
    this.untied.clear();
    this.lastCol = -1;
    this.heads();
  }

  copy(o: Sim): void {
    this.eye = o.eye;
    this.back = o.back;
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
    this.ringLeft = o.ringLeft.slice();
    this.ringNow = o.ringNow;
    this.left = o.left;
    this.on = o.on.map((h) => ({ f: h.f.map((f): [number, number] => [f[0], f[1]]), last: h.last }));
    this.cols = o.cols.map((c) => c.map((it) => (it.t === 'walnut' ? { ...it } : it)));
    this.shut = o.shut.slice();
    this.shutFree = o.shutFree;
    this.shellLeft = o.shellLeft.slice();
    this.peckers0 = o.peckers0;
    this.untied = new Set(o.untied);
    this.intakes = o.intakes;
    this.base = o.base;
    this.thawed.set(o.thawed);
    this.mud.set(o.mud);
  }

  private look(b: number): void {
    const { out, near } = this;
    const k = b * 6;
    const ice = this.box[b];
    const sh = this.shellOf[b];
    if (this.st[b] !== 0 || this.mud[b] === 1 || this.v.color[b] === this.glass || (ice >= 0 && !this.thawed[ice]) || (sh >= 0 && this.shellLeft[sh] > 0) || !(out[near[k]] | out[near[k + 1]] | out[near[k + 2]] | out[near[k + 3]] | out[near[k + 4]] | out[near[k + 5]])) return;
    // 整块的：一格露出来，整块都能搬
    const g = this.groupOf[b];
    if (g < 0) this.bare(b);
    else for (const o of this.groups[g].cells) if (this.st[o] === 0) this.bare(o);
  }

  private bare(b: number): void {
    this.st[b] = 1;
    const c = this.v.color[b];
    this.open[c][this.layer[b]].push(b);
    this.openN[c]++;
  }

  /** 每圈还剩几块，从头数一遍（开局、照真局摆好以后） */
  private rings(): void {
    this.ringLeft = [];
    this.ringNow = 0;
    if (!this.extra.ring) return;
    for (let b = 0; b < this.v.n; b++) {
      const g = this.ringOfLayer[this.layer[b]];
      this.ringLeft[g] = (this.ringLeft[g] ?? 0) + (this.st[b] < 3 && this.v.color[b] !== this.wall && this.v.color[b] !== this.glass ? 1 : 0);
    }
    for (let g = 0; g < this.ringLeft.length; g++) this.ringLeft[g] ??= 0;
    while (this.ringNow < this.ringLeft.length - 1 && this.ringLeft[this.ringNow] <= 0) this.ringNow++;
  }

  /** 这种颜色外露、没人要、轮到了的有几块 */
  exposed(c: number): number {
    if (!this.extra.ring) return this.openN[c];
    let n = 0;
    for (let l = 0; l < LAYERS && this.ringOfLayer[l] <= this.ringNow; l++) n += this.open[c][l].length;
    return n;
  }

  /** 和真规则一样：最外层的先挑，同一层里离这一栋上一块最近的；第一块离镜头最近。镜头这一侧的先（看得见的差不多就是它们） */
  private take(c: number, last: number): number {
    const { x, y, z } = this.v;
    const [fx, fy, fz] = last >= 0 ? [x[last] + 0.5, y[last] + 0.5, z[last] + 0.5] : this.eye;
    let at = -1;
    let from: number[] = [];
    let best = Infinity;
    for (let l = 0; l < LAYERS; l++) {
      // 还没轮到的圈不搬（层是从外往里排的，后面的更靠里）
      if (this.ringOfLayer[l] > this.ringNow) break;
      const list = this.open[c][l];
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        const d = (x[b] + 0.5 - fx) ** 2 + (y[b] + 0.5 - fy) ** 2 + (z[b] + 0.5 - fz) ** 2 + (this.back[b] ? 4e7 : 0) + l * 1e6;
        if (d < best) {
          best = d;
          at = i;
          from = list;
        }
      }
    }
    if (at < 0) return -1;
    this.openN[c]--;
    let b = from[at];
    const g = this.groupOf[b];
    if (g >= 0) {
      // 整块的：从头一段起算
      b = this.groups[g].cells.find((o) => this.st[o] === 1 && this.v.color[o] === c) ?? b;
      from = this.open[c][this.layer[b]];
      at = from.indexOf(b);
    }
    from[at] = from[from.length - 1];
    from.length--;
    this.st[b] = 2;
    return b;
  }

  private gone(b: number): void {
    this.st[b] = 3;
    this.left--;
    if (this.extra.ring) {
      this.ringLeft[this.ringOfLayer[this.layer[b]]]--;
      while (this.ringNow < this.ringLeft.length - 1 && this.ringLeft[this.ringNow] <= 0) this.ringNow++;
    }
    const g = this.groupOf[b];
    if (g < 0) {
      this.vacate(b);
      return;
    }
    for (const row of this.groups[g].rows) if (this.grid[this.v.cellOf[row[0]]] === row[0] && row.every((o) => this.st[o] === 3)) for (const o of row) this.vacate(o);
  }

  /** 格子空出来 */
  private vacate(b: number): void {
    const { near, grid, v } = this;
    const cell = v.cellOf[b];
    grid[cell] = -1;
    const k = b * 6;
    let bared: number[] | null = null;
    for (let f = 0; f < 6; f++) {
      const o = grid[near[k + f]];
      if (o < 0 || !this.mud[o]) continue;
      this.mud[o] = 0;
      (bared ??= []).push(o);
    }
    this.fill(cell, k);
    if (bared) for (const o of bared) this.look(o);
  }

  private fill(cell: number, k: number): void {
    const { out, near, grid, inner, v } = this;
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

  get used(): number {
    return this.on.length;
  }

  /** 现在锁着几个工作位 */
  get locked(): number {
    let n = 0;
    for (const c of this.base.cages) if (c > this.intakes) n++;
    return n;
  }

  get free(): number {
    return this.slots - this.locked - this.on.length;
  }

  /** 各栋轮着一块一块搬，一直到谁也没活 */
  settle(): void {
    const on = this.on;
    for (let moved = true; moved; ) {
      moved = false;
      for (let i = 0; i < on.length; i++) {
        const h = on[i];
        if (h.f.length === 0) continue;
        const b = this.take(h.f[0][0], h.last);
        if (b < 0) continue;
        h.last = b;
        this.gone(b);
        moved = true;
        if (--h.f[0][1] > 0) continue;
        h.f.shift();
        h.last = -1;
      }
    }
    this.on = on.filter((h) => h.f.length > 0);
  }

  // ---- 队列（docs/12 1.2）

  private heads(): void {
    for (let again = true; again; ) {
      again = false;
      this.cols.forEach((list, col) => {
        const it = list[0];
        if (!it) return;
        if (it.t === 'hollow') {
          list.shift();
          if (it.list.length > 1) list.unshift({ t: 'hollow', list: it.list.slice(1) });
          list.unshift(it.list[0]);
          again = true;
        } else if (it.t === 'key') {
          list.shift();
          again = true;
          let at: [number, number] | null = null;
          let score = Infinity;
          this.cols.forEach((l, c) =>
            l.forEach((x, row) => {
              if (x.t !== 'lock') return;
              const k = (row > 0 ? 1000 : 0) + Math.abs(c - col) * 100 + c * 10 + row * 0.01;
              if (k < score) {
                score = k;
                at = [c, row];
              }
            }),
          );
          if (at) this.cols[at[0]].splice(at[1], 1);
        } else if (it.t === 'pecker') {
          list.shift();
          again = true;
          this.peck();
        } else if (it.t === 'parrot') {
          list.shift();
          again = true;
          this.shellLeft.forEach((n, i) => {
            if (n <= 0) return;
            this.shellLeft[i] = n - 1;
            if (n === 1) for (let k = 0; k < this.v.n; k++) if (this.shellOf[k] === i) this.look(k);
          });
        }
      });
    }
    // 绳结：全组都在队首就解开
    const tied = new Map<number, boolean>();
    for (const list of this.cols) list.forEach((it, row) => it.t === 'home' && it.knot >= 0 && !this.untied.has(it.knot) && tied.set(it.knot, (tied.get(it.knot) ?? true) && row === 0));
    tied.forEach((free, g) => free && this.untied.add(g));
    // 百叶窗：还没空的列全都有窗子，就全部打开不再翻
    if (!this.shutFree && this.shut.some((x) => x >= 0) && this.cols.every((c, i) => c.length === 0 || this.shut[i] >= 0)) {
      this.shut = this.shut.map((x) => (x < 0 ? x : 0));
      this.shutFree = true;
    }
  }

  /** 一只啄木鸟啄掉一片墙（和 core/critters/rules.ts 的 peck 一样的数）：先露在外面的，再挨着的 */
  private peck(): void {
    if (this.wall < 0) return;
    const { v } = this;
    const left = Array.from(v.byColor[this.wall]).filter((b) => this.st[b] < 3);
    const birds = this.cols.reduce((a, c) => a + c.filter((it) => it.t === 'pecker').length, 0);
    let n = birds === 0 ? left.length : Math.min(left.length, Math.ceil(this.wall0 / Math.max(1, this.peckers0)));
    const pool = new Set(left);
    let from: number | undefined = left.find((b) => this.st[b] === 1) ?? left[0];
    while (n-- > 0 && from !== undefined) {
      const b: number = from;
      pool.delete(b);
      if (this.st[b] === 1) {
        const list = this.open[this.wall][this.layer[b]];
        const i = list.indexOf(b);
        if (i >= 0) {
          list[i] = list[list.length - 1];
          list.length--;
          this.openN[this.wall]--;
        }
      }
      this.gone(b);
      this.left++;
      let best: number | undefined;
      let d = Infinity;
      for (const o of pool) {
        const k = (v.x[o] - v.x[b]) ** 2 + (v.y[o] - v.y[b]) ** 2 + (v.z[o] - v.z[b]) ** 2;
        if (k < d) {
          d = k;
          best = o;
        }
      }
      from = best;
    }
  }

  /** 点这一列要上哪几栋；点不了是 null */
  group(col: number): { col: number; row: number; it: QHome }[] | null {
    const it = this.cols[col][0];
    if (it?.t !== 'home' || it.snow > this.intakes || this.free < 1 || this.shut[col] === 1) return null;
    if (it.knot >= 0 && !this.untied.has(it.knot)) return null;
    if (it.pair < 0) return [{ col, row: 0, it }];
    const out: { col: number; row: number; it: QHome }[] = [];
    for (let c = 0; c < this.cols.length; c++) {
      const list = this.cols[c];
      let clear = true;
      for (let row = 0; row < list.length; row++) {
        const x = list[row];
        if (x.t === 'home' && x.pair === it.pair) {
          if (!clear || x.snow > this.intakes || this.shut[c] === 1) return null;
          out.push({ col: c, row, it: x });
        } else clear = false;
      }
    }
    return out.length > this.free ? null : out;
  }

  legal(): number[] {
    const out: number[] = [];
    for (let i = 0; i < this.cols.length; i++) if (this.group(i)) out.push(i);
    return out;
  }

  /** 点这一列，再等到搬不动；返回 false = 点不了 */
  tap(col: number): boolean {
    const go = this.group(col);
    if (!go) return false;
    // 取之前就在队首的核桃：这次敲它们
    const nuts = this.cols.map((c) => c[0]).filter((x): x is { t: 'walnut'; n: number } => x?.t === 'walnut');
    for (const g of go) {
      const list = this.cols[g.col];
      list.splice(list.indexOf(g.it), 1);
      this.on.push({ f: g.it.f.map((f): [number, number] => [f[0], f[1]]), last: -1 });
    }
    this.intakes += go.length;
    for (const nut of nuts) {
      nut.n -= go.length;
      if (nut.n > 0) continue;
      for (const c of this.cols) {
        const i = c.indexOf(nut);
        if (i >= 0) c.splice(i, 1);
      }
    }
    if (!this.shutFree) this.shut = this.shut.map((x) => (x < 0 ? x : 1 - x));
    this.heads();
    this.base.ice.forEach((n, i) => {
      if (this.thawed[i] || n > this.intakes) return;
      this.thawed[i] = 1;
      for (let k = 0; k < this.v.n; k++) if (this.box[k] === i) this.look(k);
    });
    this.settle();
    return true;
  }

  // ---- 机器人

  /** 照真局现在的样子摆好（拿会打的去打真规则用）：在途的当它已经搬走 */
  load(s: { alive: Uint8Array; present?: Uint8Array; mud?: Uint8Array; reserved: Uint8Array; slots: readonly ({ c: number; left: number; last: number; next2: { c: number; n: number } | null } | null)[]; ice: readonly number[]; cages: readonly number[]; shutters?: readonly number[]; shutterFree?: boolean; shell?: readonly number[]; wall0?: number; peckers0?: number }, q: Queue): void {
    const { v } = this;
    this.st.fill(0);
    for (const c of this.open) for (const l of c) l.length = 0;
    this.openN.fill(0);
    this.left = 0;
    for (let b = 0; b < v.n; b++) {
      const on = s.alive[b] && !s.reserved[b];
      this.grid[v.cellOf[b]] = on || (this.groupOf[b] >= 0 && s.present?.[b]) ? b : -1;
      this.mud[b] = s.mud?.[b] ?? 0;
      if (on && v.color[b] !== this.wall && v.color[b] !== this.glass) this.left++;
      if (!on) this.st[b] = 3;
    }
    this.rings();
    this.out.set(v.outside(this.grid));
    this.on = s.slots.flatMap((h) => (h ? [{ f: [[h.c, h.left], ...(h.next2 ? [[h.next2.c, h.next2.n]] : [])] as [number, number][], last: h.last }] : []));
    // 还要几次 → 第几次：从 0 数起
    this.intakes = 0;
    s.ice.forEach((n, i) => (this.thawed[i] = n > 0 ? 0 : 1));
    this.base = { ice: s.ice, cages: s.cages };
    this.shellLeft = s.shell ? s.shell.slice() : (this.extra.shells ?? []).map(() => 0);
    for (let b = 0; b < v.n; b++) if (this.st[b] === 0) this.look(b);
    this.cols = q.map((c) => c.map((it) => (it.t === 'walnut' ? { ...it } : it)));
    this.shut = q.map((_, i) => s.shutters?.[i] ?? -1);
    this.shutFree = s.shutterFree ?? false;
    this.untied.clear();
    this.peckers0 = s.peckers0 ?? 0;
  }
  /** 冰、笼各是第几次入槽以后开（开局照关卡的，load 过的照那一刻还要几次） */
  private base: { ice: readonly number[]; cages: readonly number[] };

  /** 这一刻看着怎么样：空位多、露出来的颜色多、队首有几栋上去就搬得完（看不见的不算） */
  private worth(before: readonly number[]): number {
    if (this.left === 0) return 1000;
    const free = this.free;
    let score = free <= 0 ? -20 : free === 1 ? -3 : free * 0.8;
    let any = false;
    this.cols.forEach((list, i) => {
      const it = list[0];
      if (it?.t !== 'home') return;
      const gone = before[i] - list.length;
      // 刚补上来的：原来露在第 2 排、没蒙布才看得到
      const known = gone === 0 || (gone < this.shown && !it.hide);
      const go = this.group(i);
      if (!go) return;
      any = true;
      if (!known) return;
      let full = 0;
      for (const g of go) full += Math.min(1, this.exposed(g.it.f[0][0]) / g.it.f[0][1]);
      score += full >= go.length - 1e-9 ? 1 : (full / go.length) * 0.5;
    });
    if (!any) score -= 30;
    let colors = 0;
    for (let c = 0; c < this.nc; c++) if (this.exposed(c) > 0) colors++;
    return score + colors * 0.15 - this.left / 2000;
  }

  /** 会打的：每一列都想一想点下去会怎样，挑看着最好的 */
  best(open: readonly number[], spare: Sim): number {
    let best = open[0];
    let top = -Infinity;
    const before = this.cols.map((c) => c.length);
    if (open.length > 1)
      for (const i of open) {
        spare.copy(this);
        spare.tap(i);
        const w = spare.worth(before);
        if (w > top) {
          top = w;
          best = i;
        }
      }
    return best;
  }

  /** 点这一列上去，当场搬得动几成（一组的平均） */
  private full(col: number): number {
    const go = this.group(col) ?? [];
    let k = 0;
    for (const g of go) k += Math.min(1, this.exposed(g.it.f[0][0]) / g.it.f[0][1]);
    return go.length ? k / go.length : 0;
  }

  /** 会打的（who = 'plan'）：当场搬得完的先上；几个都搬得完就挑走完以后接得上的最多的；都搬不完就先看往前一步哪个最好 */
  private planned(open: readonly number[], spare: Sim): number {
    const done = open.filter((i) => this.full(i) > 0.999);
    return this.best(done.length ? done : open, spare);
  }

  /** 挑下一步点哪列：random 乱点；color 只看颜色（队首里有活干的随便挑一个）；most 当场搬得最多的；look 往前看一步；plan 先搬得完的、再往前看一步 */
  pick(who: Player, open: readonly number[], rng: Rng): number {
    const any = (l: readonly number[]): number => l[rng.rangeI(0, l.length - 1)];
    if (open.length === 1 || who === 'random') return any(open);
    // 笨打法（主人 2026-12-04：加一格以后一直按顺序点、连着点同一列就过了）：不看颜色。stick 盯着一列连点，点不了随便换一列接着盯；cycle 从左到右一列一下
    if (who === 'stick') return open.includes(this.lastCol) ? this.lastCol : any(open);
    if (who === 'cycle') return open.find((i) => i > this.lastCol) ?? open[0];
    if (who === 'color') {
      const ok = open.filter((i) => (this.group(i) ?? []).every((g) => this.exposed(g.it.f[0][0]) > 0));
      return any(ok.length ? ok : open);
    }
    if (who === 'most') {
      const f = open.map((i) => this.full(i));
      const top = Math.max(...f) - 1e-9;
      return any(open.filter((_, k) => f[k] >= top));
    }
    const twin = (this.twin ??= new Sim(this.m, this.slots, this.extra, this.shown, this.start0));
    return who === 'look' ? this.best(open, twin) : this.planned(open, twin);
  }

  /**
   * 打一局（slip 成手滑随便点；turn 成的步前转一下模型：先搬哪一面会变，难度不能只对一个视角成立）；返回剩几块（0 = 过了）。
   * then：剩的块数不到 at 以后换成这种打法（量「后半局换成不动脑的接着打还过不过」）
   */
  play(q: Queue, who: Player, rng: Rng, slip: number, turn = 0.35, each?: (col: number) => void, then?: { at: number; who: Player }): number {
    this.reset(q);
    while (this.left > 0) {
      if (rng.randf() < turn) this.turnTo(rng.rangeI(0, this.eyes.length - 1));
      const open = this.legal();
      if (open.length === 0) break;
      const now = then && this.left <= then.at ? then.who : who;
      const i = this.pick(rng.randf() < slip ? 'random' : now, open, rng);
      this.tap(i);
      this.lastCol = i;
      each?.(i);
    }
    return this.left;
  }
}

/** 几种打法（docs/02 7.5）：真人各有各的，难度按一群人混着量；stick、cycle 是不动脑的两种，只用来压（过得多说明队列排得太顺） */
export type Player = 'random' | 'color' | 'most' | 'look' | 'plan' | 'stick' | 'cycle';
