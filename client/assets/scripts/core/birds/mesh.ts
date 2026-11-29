// 体素模型的网格（纯逻辑，docs/04 10.3）：只画贴着外界空格的面；叼走一块就地删几个面、补几个面、改一圈明暗，不整个重算。
// 顶点是「格子坐标 − 模型中心」。界面拿这几个数组传给显卡（game/field.ts）。
import { FACES, Voxels } from './voxels';

/** 每个面的两条切线（u × v = 法线，逆时针朝外）：顶点依次是 (0,0) (1,0) (1,1) (0,1) */
const U: readonly (readonly number[])[] = [
  [0, 0, -1],
  [0, 0, 1],
  [1, 0, 0],
  [1, 0, 0],
  [1, 0, 0],
  [-1, 0, 0],
];
const V: readonly (readonly number[])[] = [
  [0, 1, 0],
  [0, 1, 0],
  [0, 0, -1],
  [0, 0, 1],
  [0, 1, 0],
  [0, 1, 0],
];
const CORNER: readonly (readonly [number, number])[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
/** 角上挨着几块：0 = 两边都有（最暗）… 3 = 空 */
const AO = [0.66, 0.8, 0.9, 1];
/** 16 位索引最多放这么多面 */
export const MAX_FACES = 16383;

export type Rgb = readonly [number, number, number];

/** '#RRGGBB' → 0–1 */
export function rgbOf(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export class VoxelMesh {
  /** 最多几个面 */
  readonly cap: number;
  readonly pos: Float32Array;
  readonly nor: Float32Array;
  readonly uv: Float32Array;
  /** rgb + 这个面什么时候露出来的（秒，开局就在外面的是 −10） */
  readonly col: Float32Array;
  readonly idx: Uint16Array;
  /** 现在几个面 */
  faces = 0;
  /** 上次取走以后变过 */
  dirty = true;
  private readonly grid: Int16Array;
  private readonly outside: Uint8Array;
  /** 块 × 6 + 面 → 第几个面，−1 = 没画 */
  private readonly slotOf: Int32Array;
  private readonly keyOf: Int32Array;
  private readonly rgb: Rgb[];
  /** 每种颜色亮几成（选颜色时别的压暗） */
  private readonly bright: number[];

  constructor(
    readonly vox: Voxels,
    palette: readonly Rgb[],
    grid: Int16Array = vox.grid,
  ) {
    this.grid = grid.slice();
    this.outside = vox.outside(this.grid);
    this.rgb = palette.slice();
    this.bright = this.rgb.map(() => 1);
    this.cap = Math.min(vox.n * 6, MAX_FACES);
    this.pos = new Float32Array(this.cap * 12);
    this.nor = new Float32Array(this.cap * 12);
    this.uv = new Float32Array(this.cap * 8);
    this.col = new Float32Array(this.cap * 16);
    this.idx = new Uint16Array(this.cap * 6);
    this.slotOf = new Int32Array(vox.n * 6).fill(-1);
    this.keyOf = new Int32Array(this.cap);
    for (let b = 0; b < vox.n; b++) {
      const c = vox.cellOf[b];
      if (this.grid[c] !== b) continue;
      for (let f = 0; f < 6; f++) if (this.outside[c + vox.step[f]]) this.add(b, f, -10);
    }
  }

  /** 这一块还在不在 */
  has(b: number): boolean {
    return this.grid[this.vox.cellOf[b]] === b;
  }

  /** 一块被叼走：它的面没了；外界多出来的格子旁边的面露出来；周围一圈的明暗重算 */
  remove(b: number, now: number): void {
    const v = this.vox;
    const c = v.cellOf[b];
    if (this.grid[c] !== b) return;
    for (let f = 0; f < 6; f++) this.drop(b * 6 + f);
    this.grid[c] = -1;
    let open = false;
    for (let f = 0; f < 6; f++) if (this.outside[c + v.step[f]]) open = true;
    if (open) {
      this.outside[c] = 1;
      const queue = [c];
      while (queue.length > 0) {
        const k = queue.pop() as number;
        const x = k % v.px;
        const y = Math.floor(k / v.px) % v.py;
        const z = Math.floor(k / (v.px * v.py));
        for (let f = 0; f < 6; f++) {
          const d = FACES[f];
          if (x + d[0] < 0 || y + d[1] < 0 || z + d[2] < 0 || x + d[0] >= v.px || y + d[1] >= v.py || z + d[2] >= v.pz) continue;
          const o = k + v.step[f];
          const n = this.grid[o];
          if (n >= 0) {
            // 邻块朝这一格的面（方向正好相反：0↔1、2↔3、4↔5）
            if (this.slotOf[n * 6 + (f ^ 1)] < 0) this.add(n, f ^ 1, now);
          } else if (!this.outside[o]) {
            this.outside[o] = 1;
            queue.push(o);
          }
        }
      }
    }
    for (let dz = -1; dz <= 1; dz++)
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const n = this.grid[c + dx + dy * v.px + dz * v.px * v.py];
          if (n < 0) continue;
          for (let f = 0; f < 6; f++) {
            const s = this.slotOf[n * 6 + f];
            if (s >= 0) this.paint(s, n, f);
          }
        }
    this.dirty = true;
  }

  /** 选颜色：第 color 种照常，其余压到 rest 成；−1 = 都照常 */
  focus(color: number, rest: number): void {
    this.bright.forEach((_, i) => (this.bright[i] = color < 0 || i === color ? 1 : rest));
    for (let s = 0; s < this.faces; s++) this.paint(s, Math.floor(this.keyOf[s] / 6), this.keyOf[s] % 6);
    this.dirty = true;
  }

  private add(b: number, f: number, born: number): void {
    if (this.faces >= this.cap) return;
    const s = this.faces++;
    const v = this.vox;
    this.slotOf[b * 6 + f] = s;
    this.keyOf[s] = b * 6 + f;
    const n = FACES[f];
    const u = U[f];
    const w = V[f];
    // 面的 (0,0) 角：法线为正的那一侧，再沿两条切线退到底
    const base = [v.x[b] - v.center[0], v.y[b] - v.center[1], v.z[b] - v.center[2]];
    for (let a = 0; a < 3; a++) {
      if (n[a] > 0) base[a] += 1;
      if (u[a] < 0) base[a] += 1;
      if (w[a] < 0) base[a] += 1;
    }
    for (let i = 0; i < 4; i++) {
      const [cu, cv] = CORNER[i];
      const p = (s * 4 + i) * 3;
      for (let a = 0; a < 3; a++) {
        this.pos[p + a] = base[a] + u[a] * cu + w[a] * cv;
        this.nor[p + a] = n[a];
      }
      this.uv[(s * 4 + i) * 2] = cu;
      this.uv[(s * 4 + i) * 2 + 1] = cv;
      this.col[(s * 4 + i) * 4 + 3] = born;
    }
    this.paint(s, b, f);
    this.dirty = true;
  }

  /** 删一个面：最后一个面挪过来补上 */
  private drop(key: number): void {
    const s = this.slotOf[key];
    if (s < 0) return;
    this.slotOf[key] = -1;
    const last = --this.faces;
    this.dirty = true;
    if (s === last) return;
    this.pos.copyWithin(s * 12, last * 12, last * 12 + 12);
    this.nor.copyWithin(s * 12, last * 12, last * 12 + 12);
    this.uv.copyWithin(s * 8, last * 8, last * 8 + 8);
    this.col.copyWithin(s * 16, last * 16, last * 16 + 16);
    for (let i = 0; i < 6; i++) this.idx[s * 6 + i] = this.idx[last * 6 + i] - last * 4 + s * 4;
    this.keyOf[s] = this.keyOf[last];
    this.slotOf[this.keyOf[s]] = s;
  }

  /** 四个角的颜色（颜色 × 明暗）和对角线怎么连 */
  private paint(s: number, b: number, f: number): void {
    const v = this.vox;
    const out = v.cellOf[b] + v.step[f];
    const su = this.delta(U[f]);
    const sv = this.delta(V[f]);
    const [r, g, bl] = this.rgb[v.color[b]] ?? [1, 1, 1];
    // 每块深浅差一点点，大片同色不死板
    const vary = (0.975 + ((Math.imul(b, 0x9e3779b1) >>> 24) / 255) * 0.05) * this.bright[v.color[b]];
    const ao = [0, 0, 0, 0];
    for (let i = 0; i < 4; i++) {
      const [cu, cv] = CORNER[i];
      const a = this.grid[out + (cu ? su : -su)] >= 0;
      const c = this.grid[out + (cv ? sv : -sv)] >= 0;
      const d = this.grid[out + (cu ? su : -su) + (cv ? sv : -sv)] >= 0;
      ao[i] = a && c ? 0 : 3 - (a ? 1 : 0) - (c ? 1 : 0) - (d ? 1 : 0);
      const k = AO[ao[i]] * vary;
      const p = (s * 4 + i) * 4;
      this.col[p] = r * k;
      this.col[p + 1] = g * k;
      this.col[p + 2] = bl * k;
    }
    const q = s * 4;
    const flip = ao[0] + ao[2] < ao[1] + ao[3];
    const order = flip ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3];
    for (let i = 0; i < 6; i++) this.idx[s * 6 + i] = q + order[i];
  }

  private delta(d: readonly number[]): number {
    return d[0] + d[1] * this.vox.px + d[2] * this.vox.px * this.vox.py;
  }

  /** 现在画着哪些面（块 × 6 + 面，从小到大；单测用） */
  keys(): number[] {
    return Array.from(this.keyOf.subarray(0, this.faces)).sort((a, b) => a - b);
  }
}
