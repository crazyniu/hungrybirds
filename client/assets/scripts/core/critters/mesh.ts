// 体素模型的网格（纯逻辑，docs/04 10.3）：只画贴着外界空格的面；搬走一块就地删几个面、补几个面，不整个重算。
// 顶点是「格子坐标 − 模型中心」。界面拿这几个数组传给显卡（game/field.ts）。
import { FACES, Voxels } from './voxels';

/** 每个面的两条切线（u × v = 法线，逆时针朝外）：顶点依次是 (0,0) (1,0) (1,1) (0,1) */
export const U: readonly (readonly number[])[] = [
  [0, 0, -1],
  [0, 0, 1],
  [1, 0, 0],
  [1, 0, 0],
  [1, 0, 0],
  [-1, 0, 0],
];
export const V: readonly (readonly number[])[] = [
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
const QUAD = [0, 1, 2, 0, 2, 3];
/** 16 位索引最多放这么多面 */
export const MAX_FACES = 16383;

/** 冻着的面：着色器按这个数画成冰 */
export const ICE_BORN = -100;
/** 蒙着颜色的面：着色器按这个数画成带圆点的泥（docs/12 3.9） */
export const MUD_BORN = -200;
const MUD: Rgb = [0.85, 0.65, 0.42];
/** 果壳罩着的：往琥珀色混几成 */
const SHELL: Rgb = [0.78, 0.5, 0.2];
const SHELL_MIX = 0.35;
/** 冻着的：往这个颜色混几成（还认得出底下是什么颜色） */
const ICE: Rgb = [0.82, 0.95, 1];
const ICE_MIX = 0.5;
/** 还没轮到的那一圈（状态 4）：着色器按这个数在面上画斜纹（docs/01 1.6） */
export const LOCK_BORN = -300;
/** 还没轮到的颜色只往中灰里掺一点：颜色还是队列里那种（原来往深灰掺六成，粉的像紫的、白的像灰的，主人 12-06 以为是队列里没有的颜色） */
const LOCK: Rgb = [0.6, 0.61, 0.65];
const LOCK_MIX = 0.25;

export type Rgb = readonly [number, number, number];

/** '#RRGGBB' → 0–1 */
export function rgbOf(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/**
 * 一个面的四条边、四个角外面有没有块高出来（着色器照它投柔影，docs/04 10.2）：
 * 第一个数四位 = 四条边（−U、+U、−V、+V），第二个数四位 = 四个角（CORNER 的顺序）。
 */
export function edgeBits(v: Voxels, grid: Int16Array, b: number, f: number): [number, number] {
  const at = (d: readonly number[]): number => d[0] + (d[1] + d[2] * v.py) * v.px;
  const c = v.cellOf[b] + at(FACES[f]);
  const u = at(U[f]);
  const w = at(V[f]);
  let side = 0;
  let corner = 0;
  for (let i = 0; i < 4; i++) {
    if (grid[c + (i === 0 ? -u : i === 1 ? u : i === 2 ? -w : w)] >= 0) side |= 1 << i;
    const [cu, cv] = CORNER[i];
    if (grid[c + (cu ? u : -u) + (cv ? w : -w)] >= 0) corner |= 1 << i;
  }
  return [side, corner];
}

export class VoxelMesh {
  /** 最多几个面 */
  readonly cap: number;
  readonly pos: Float32Array;
  readonly nor: Float32Array;
  readonly uv: Float32Array;
  /** rgb + 这个面什么时候露出来的（秒，开局就在外面的是 −10，冻着的是 ICE_BORN，蒙着的是 MUD_BORN，还没轮到的圈是 LOCK_BORN） */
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
    /** 冻着的块 = 1，蒙着颜色的 = 2，果壳罩着的 = 3 */
    private readonly ice: Uint8Array | null = null,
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
    for (let i = 0; i < this.idx.length; i++) this.idx[i] = Math.floor(i / 6) * 4 + QUAD[i % 6];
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

  /** 第 b 块的第 f 个面现在画着 */
  drawn(b: number, f: number): boolean {
    return this.slotOf[b * 6 + f] >= 0;
  }

  /** 一块被搬走：它的面没了；外界多出来的格子旁边的面露出来 */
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
    // 旁边的面：台阶没了、露出来了
    for (let dz = -1; dz <= 1; dz++)
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const n = this.grid[c + dx + (dy + dz * v.py) * v.px];
          if (n < 0) continue;
          for (let f = 0; f < 6; f++) if (this.slotOf[n * 6 + f] >= 0) this.edge(this.slotOf[n * 6 + f], n, f);
        }
    this.dirty = true;
  }

  /** 一个面的贴图坐标：小数部分是面上的位置（0–0.5），整数部分是 edgeBits */
  private edge(s: number, b: number, f: number): void {
    const [side, corner] = edgeBits(this.vox, this.grid, b, f);
    for (let i = 0; i < 4; i++) {
      this.uv[(s * 4 + i) * 2] = side + CORNER[i][0] / 2;
      this.uv[(s * 4 + i) * 2 + 1] = corner + CORNER[i][1] / 2;
    }
  }

  /** 选颜色：第 color 种照常，其余压到 rest 成；−1 = 都照常 */
  focus(color: number, rest: number): void {
    this.bright.forEach((_, i) => (this.bright[i] = color < 0 || i === color ? 1 : rest));
    for (let s = 0; s < this.faces; s++) this.paint(s, Math.floor(this.keyOf[s] / 6));
    this.dirty = true;
  }

  /** 这几块化了 */
  thaw(blocks: readonly number[], now: number): void {
    if (!this.ice) return;
    for (const b of blocks) {
      this.ice[b] = 0;
      for (let f = 0; f < 6; f++) {
        const s = this.slotOf[b * 6 + f];
        if (s < 0) continue;
        for (let p = s * 16 + 3; p < s * 16 + 16; p += 4) this.col[p] = now;
        this.paint(s, b);
      }
    }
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
      this.col[(s * 4 + i) * 4 + 3] = this.ice?.[b] === 2 ? MUD_BORN : this.ice?.[b] === 1 ? ICE_BORN : this.ice?.[b] === 4 ? LOCK_BORN : born;
    }
    this.edge(s, b, f);
    this.paint(s, b);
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
    this.keyOf[s] = this.keyOf[last];
    this.slotOf[this.keyOf[s]] = s;
  }

  /** 一个面的颜色：整面一样（明暗只看朝向，着色器里算） */
  private paint(s: number, b: number): void {
    const c = this.vox.color[b];
    const mud = this.ice?.[b] === 2;
    const [r, g, bl] = mud ? MUD : (this.rgb[c] ?? [1, 1, 1]);
    // 蒙着的看不出颜色，选颜色时也不跟着亮暗
    const k = mud ? Math.min(...this.bright) : this.bright[c];
    const shell = this.ice?.[b] === 3;
    const locked = this.ice?.[b] === 4;
    const m = this.ice?.[b] === 1 ? ICE_MIX : shell ? SHELL_MIX : locked ? LOCK_MIX : 0;
    const to = shell ? SHELL : locked ? LOCK : ICE;
    for (let p = s * 16; p < s * 16 + 16; p += 4) {
      this.col[p] = (r + (to[0] - r) * m) * k;
      this.col[p + 1] = (g + (to[1] - g) * m) * k;
      this.col[p + 2] = (bl + (to[2] - bl) * m) * k;
    }
  }

  /** 现在画着哪些面（块 × 6 + 面，从小到大；单测用） */
  keys(): number[] {
    return Array.from(this.keyOf.subarray(0, this.faces)).sort((a, b) => a - b);
  }
}
