// 体素模型（纯逻辑）：一格一格的果粒，外露和看得见怎么判（docs/01 1.5、docs/04 10.5）。
// 格子四周补一圈空格，查邻格不用判边界；坐标一律是「格子坐标」：第 (x, y, z) 块占 [x, x+1) × [y, y+1) × [z, z+1)。

/** 模型文件（assets/resources/config/models/<id>.json），tools/models 的配方生成 */
export interface ModelData {
  v: 1;
  id: string;
  size: [number, number, number];
  /** 颜色名（play.json 的 palette），下标就是格子里的颜色号 */
  colors: string[];
  /** 行程编码：个数 + 一个字符，'.' 是空，'a' 起是第几种颜色；先 x、再 y、再 z */
  cells: string;
}

export type Vec3 = readonly [number, number, number];

/** 六个面的方向：+x −x +y −y +z −z */
export const FACES: readonly Vec3[] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

export function encodeCells(cells: ArrayLike<number>): string {
  let out = '';
  for (let i = 0; i < cells.length; ) {
    let j = i;
    while (j < cells.length && cells[j] === cells[i]) j++;
    out += `${j - i}${cells[i] < 0 ? '.' : String.fromCharCode(97 + cells[i])}`;
    i = j;
  }
  return out;
}

export function decodeCells(s: string, total: number): Int8Array {
  const out = new Int8Array(total).fill(-1);
  let i = 0;
  for (const m of s.matchAll(/(\d+)([.a-z])/g)) {
    const n = Number(m[1]);
    const c = m[2] === '.' ? -1 : m[2].charCodeAt(0) - 97;
    if (i + n > total) throw new Error('模型的格子数对不上');
    if (c >= 0) out.fill(c, i, i + n);
    i += n;
  }
  if (i !== total) throw new Error('模型的格子数对不上');
  return out;
}

/** 模型本身（一关里不变）：每块在哪格、什么颜色、哪些块是一种颜色 */
export class Voxels {
  readonly sx: number;
  readonly sy: number;
  readonly sz: number;
  /** 补了一圈空格的三个边长，和六个方向的格子号差 */
  readonly px: number;
  readonly py: number;
  readonly pz: number;
  readonly step: Int32Array;
  /** 一共几块 */
  readonly n: number;
  readonly x: Int16Array;
  readonly y: Int16Array;
  readonly z: Int16Array;
  /** 块 → 补边后的格子号 */
  readonly cellOf: Int32Array;
  readonly color: Uint8Array;
  readonly colors: string[];
  readonly byColor: Int32Array[];
  /** 补边后的格子 → 块号，空是 −1（开局的样子；一局里的在 GameState.grid） */
  readonly grid: Int16Array;
  /** 每块开局时是第几层：0 = 贴着外面，往里一层加一；埋在空洞里、从外面一块一块摸不到的是 255（选块「最外层先搬」，docs/01 1.6） */
  readonly layer: Uint8Array;
  /** 包围盒的中心和外接球半径（格） */
  readonly center: Vec3;
  readonly radius: number;

  constructor(m: ModelData, readonly id = m.id) {
    [this.sx, this.sy, this.sz] = m.size;
    this.px = this.sx + 2;
    this.py = this.sy + 2;
    this.pz = this.sz + 2;
    this.step = Int32Array.from([1, -1, this.px, -this.px, this.px * this.py, -this.px * this.py]);
    this.colors = m.colors.slice();
    const cells = decodeCells(m.cells, this.sx * this.sy * this.sz);
    const n = cells.reduce((a, c) => a + (c >= 0 ? 1 : 0), 0);
    this.n = n;
    this.x = new Int16Array(n);
    this.y = new Int16Array(n);
    this.z = new Int16Array(n);
    this.cellOf = new Int32Array(n);
    this.color = new Uint8Array(n);
    this.grid = new Int16Array(this.px * this.py * this.pz).fill(-1);
    const lists: number[][] = m.colors.map(() => []);
    let i = 0;
    let b = 0;
    for (let z = 0; z < this.sz; z++)
      for (let y = 0; y < this.sy; y++)
        for (let x = 0; x < this.sx; x++, i++) {
          if (cells[i] < 0) continue;
          this.x[b] = x;
          this.y[b] = y;
          this.z[b] = z;
          this.color[b] = cells[i];
          this.cellOf[b] = this.cell(x, y, z);
          this.grid[this.cellOf[b]] = b;
          lists[cells[i]].push(b);
          b++;
        }
    this.byColor = lists.map((l) => Int32Array.from(l));
    this.layer = this.peel();
    this.center = this.middle();
    let r2 = 0;
    for (let k = 0; k < n; k++)
      for (let q = 0; q < 8; q++) {
        const dx = this.x[k] + (q & 1) - this.center[0];
        const dy = this.y[k] + ((q >> 1) & 1) - this.center[1];
        const dz = this.z[k] + (q >> 2) - this.center[2];
        r2 = Math.max(r2, dx * dx + dy * dy + dz * dz);
      }
    this.radius = Math.sqrt(r2);
  }

  cell(x: number, y: number, z: number): number {
    return x + 1 + (y + 1) * this.px + (z + 1) * this.px * this.py;
  }

  /** 从外面一层一层往里数 */
  private peel(): Uint8Array {
    const out = new Uint8Array(this.n).fill(255);
    const open = this.outside(this.grid);
    let front: number[] = [];
    for (let b = 0; b < this.n; b++)
      if (isExposed(this, open, b)) {
        out[b] = 0;
        front.push(b);
      }
    for (let k = 1; front.length > 0 && k < 255; k++) {
      const next: number[] = [];
      for (const b of front)
        for (let f = 0; f < 6; f++) {
          const o = this.grid[this.cellOf[b] + this.step[f]];
          if (o < 0 || out[o] !== 255) continue;
          out[o] = k;
          next.push(o);
        }
      front = next;
    }
    return out;
  }

  private middle(): Vec3 {
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (let k = 0; k < this.n; k++) {
      const p = [this.x[k], this.y[k], this.z[k]];
      for (let a = 0; a < 3; a++) {
        lo[a] = Math.min(lo[a], p[a]);
        hi[a] = Math.max(hi[a], p[a] + 1);
      }
    }
    return [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
  }

  /** 外界空格：从模型外面一格一格走得到的空格是 1；封死在里面的空洞是 0 */
  outside(grid: Int16Array): Uint8Array {
    const out = new Uint8Array(grid.length);
    out[0] = 1;
    flood(this, grid, out, [0]);
    return out;
  }
}

/** 从这些格子往外淹：空格、没淹过的都算外界。越出补边那一圈的不算（格子号会绕回去，靠坐标挡住） */
export function flood(v: Voxels, grid: Int16Array, out: Uint8Array, from: number[]): void {
  const queue = from;
  const { px, py, pz } = v;
  while (queue.length > 0) {
    const c = queue.pop() as number;
    const x = c % px;
    const y = Math.floor(c / px) % py;
    const z = Math.floor(c / (px * py));
    for (let f = 0; f < 6; f++) {
      const d = FACES[f];
      const nx = x + d[0];
      const ny = y + d[1];
      const nz = z + d[2];
      if (nx < 0 || ny < 0 || nz < 0 || nx >= px || ny >= py || nz >= pz) continue;
      const k = c + v.step[f];
      if (out[k] || grid[k] >= 0) continue;
      out[k] = 1;
      queue.push(k);
    }
  }
}

/** 这块有没有一个面贴着外界空格 */
export function isExposed(v: Voxels, outside: Uint8Array, b: number): boolean {
  const c = v.cellOf[b];
  const s = v.step;
  return (outside[c + s[0]] | outside[c + s[1]] | outside[c + s[2]] | outside[c + s[3]] | outside[c + s[4]] | outside[c + s[5]]) !== 0;
}

/**
 * 从面中心朝镜头沿格子走（DDA），碰到块就是被挡住。
 * (cx, cy, cz) 是面外侧那一格，c 是它补边后的格子号，(x, y, z) 是面中心、(dx, dy, dz) 是面中心到镜头，都是格子坐标
 */
function lineClear(v: Voxels, grid: Int16Array, c: number, cx: number, cy: number, cz: number, x: number, y: number, z: number, dx: number, dy: number, dz: number): boolean {
  const { sx: nx, sy: ny, sz: nz, px } = v;
  const pxy = px * v.py;
  const tdx = dx === 0 ? Infinity : Math.abs(1 / dx);
  const tdy = dy === 0 ? Infinity : Math.abs(1 / dy);
  const tdz = dz === 0 ? Infinity : Math.abs(1 / dz);
  let tx = dx > 0 ? (cx + 1 - x) / dx : dx < 0 ? (cx - x) / dx : Infinity;
  let ty = dy > 0 ? (cy + 1 - y) / dy : dy < 0 ? (cy - y) / dy : Infinity;
  let tz = dz > 0 ? (cz + 1 - z) / dz : dz < 0 ? (cz - z) / dz : Infinity;
  const sx = dx > 0 ? 1 : -1;
  const sy = dy > 0 ? 1 : -1;
  const sz = dz > 0 ? 1 : -1;
  for (;;) {
    let t: number;
    if (tx <= ty && tx <= tz) {
      t = tx;
      tx += tdx;
      cx += sx;
      c += sx;
      if (cx < 0 || cx >= nx) return true;
    } else if (ty <= tz) {
      t = ty;
      ty += tdy;
      cy += sy;
      c += sy * px;
      if (cy < 0 || cy >= ny) return true;
    } else {
      t = tz;
      tz += tdz;
      cz += sz;
      c += sz * pxy;
      if (cz < 0 || cz >= nz) return true;
    }
    if (t >= 1) return true;
    if (cx >= 0 && cy >= 0 && cz >= 0 && grid[c] >= 0) return false;
  }
}

/**
 * 看得见的表：每块 2 = 看得见，1 = 外露而且朝着镜头、但被挡住（放宽那一级），0 = 都不是。给了 only 就只算这几块，别的不动；
 * keep = 镜头和上次一样：原来看得见、还在的照留，不重算
 */
export function lookAt(v: Voxels, grid: Int16Array, outside: Uint8Array, alive: Uint8Array, eye: Vec3, cosMin: number, into: Uint8Array, only?: ArrayLike<number>, keep = false): void {
  const [ex, ey, ez] = eye;
  const { x: X, y: Y, z: Z, cellOf, px } = v;
  const pxy = px * v.py;
  const cos2 = cosMin * cosMin;
  const n = only ? only.length : v.n;
  for (let i = 0; i < n; i++) {
    const b = only ? only[i] : i;
    if (keep && alive[b] && into[b] === 2) continue;
    into[b] = 0;
    if (!alive[b]) continue;
    const c = cellOf[b];
    const bx = X[b];
    const by = Y[b];
    const bz = Z[b];
    const mx = ex - bx - 0.5;
    const my = ey - by - 0.5;
    const mz = ez - bz - 0.5;
    const m2 = mx * mx + my * my + mz * mz;
    // 每个轴上只有朝着镜头的那一面可能看得见
    for (let a = 0; a < 3; a++) {
      const m = a === 0 ? mx : a === 1 ? my : mz;
      const dot = Math.abs(m) - 0.5;
      if (dot <= 0) continue;
      const g = m > 0 ? 1 : -1;
      const out = c + (a === 0 ? g : a === 1 ? g * px : g * pxy);
      if (!outside[out]) continue;
      // 面中心到镜头的长度平方：中心到镜头那条的法向分量短了半格
      const l2 = m2 - m * m + dot * dot;
      if (dot * dot < cos2 * l2) continue;
      if (into[b] < 1) into[b] = 1;
      const ok =
        a === 0
          ? lineClear(v, grid, out, bx + g, by, bz, bx + 0.5 + g * 0.5, by + 0.5, bz + 0.5, mx - g * 0.5, my, mz)
          : a === 1
            ? lineClear(v, grid, out, bx, by + g, bz, bx + 0.5, by + 0.5 + g * 0.5, bz + 0.5, mx, my - g * 0.5, mz)
            : lineClear(v, grid, out, bx, by, bz + g, bx + 0.5, by + 0.5, bz + 0.5 + g * 0.5, mx, my, mz - g * 0.5);
      if (ok) {
        into[b] = 2;
        break;
      }
    }
  }
}

/** 第 b 块的第 f 面从镜头看得见（不管朝没朝着：背着的面一定被自己挡住） */
export function faceSeen(v: Voxels, grid: Int16Array, b: number, f: number, eye: Vec3): boolean {
  const d = FACES[f];
  const cx = v.x[b] + d[0];
  const cy = v.y[b] + d[1];
  const cz = v.z[b] + d[2];
  const x = v.x[b] + 0.5 + d[0] * 0.5;
  const y = v.y[b] + 0.5 + d[1] * 0.5;
  const z = v.z[b] + 0.5 + d[2] * 0.5;
  const out = v.cellOf[b] + v.step[f];
  if (grid[out] >= 0) return false;
  return lineClear(v, grid, out, cx, cy, cz, x, y, z, eye[0] - x, eye[1] - y, eye[2] - z);
}

/** 一条射线碰到的第一块（点模型用）：from、dir 是格子坐标；没碰到是 −1 */
export function pickBlock(v: Voxels, grid: Int16Array, from: Vec3, dir: Vec3, max = 4000): number {
  const len = Math.hypot(dir[0], dir[1], dir[2]) || 1;
  const d = [dir[0] / len, dir[1] / len, dir[2] / len];
  // 先走到包围盒（外扩一格）再一格一格走
  let t0 = 0;
  let t1 = max;
  const size = [v.sx, v.sy, v.sz];
  for (let a = 0; a < 3; a++) {
    if (Math.abs(d[a]) < 1e-9) {
      if (from[a] < 0 || from[a] > size[a]) return -1;
      continue;
    }
    let lo = -from[a] / d[a];
    let hi = (size[a] - from[a]) / d[a];
    if (lo > hi) [lo, hi] = [hi, lo];
    t0 = Math.max(t0, lo);
    t1 = Math.min(t1, hi);
  }
  if (t0 > t1) return -1;
  const eps = 1e-4;
  const p = [from[0] + d[0] * (t0 + eps), from[1] + d[1] * (t0 + eps), from[2] + d[2] * (t0 + eps)];
  const cell = p.map((q, a) => Math.max(0, Math.min(size[a] - 1, Math.floor(q))));
  const step = d.map((q) => (q >= 0 ? 1 : -1));
  const dt = d.map((q) => (Math.abs(q) < 1e-9 ? Infinity : Math.abs(1 / q)));
  const t = d.map((q, a) => (Math.abs(q) < 1e-9 ? Infinity : ((q >= 0 ? cell[a] + 1 : cell[a]) - p[a]) / q));
  for (let i = 0; i < 3 * (v.sx + v.sy + v.sz); i++) {
    const b = grid[v.cell(cell[0], cell[1], cell[2])];
    if (b >= 0) return b;
    const a = t[0] <= t[1] && t[0] <= t[2] ? 0 : t[1] <= t[2] ? 1 : 2;
    cell[a] += step[a];
    t[a] += dt[a];
    if (cell[a] < 0 || cell[a] >= size[a]) return -1;
  }
  return -1;
}
