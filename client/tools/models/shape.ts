// 拼模型的图元库（docs/02 7.3）：一个图元就是「这一格在不在里面」的函数；配方用它们拼出体素、上色。
// 坐标：x 向右、y 向上、z 朝镜头，单位是格，格子中心在 (x + 0.5, y + 0.5, z + 0.5)。
export type Inside = (x: number, y: number, z: number) => boolean;

export const sphere = (cx: number, cy: number, cz: number, r: number): Inside => ellipsoid(cx, cy, cz, r, r, r);

export const ellipsoid =
  (cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): Inside =>
  (x, y, z) =>
    ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 <= 1;

export const box =
  (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Inside =>
  (x, y, z) =>
    x >= x0 && x <= x1 && y >= y0 && y <= y1 && z >= z0 && z <= z1;

/** 竖着的圆柱 */
export const cylinder =
  (cx: number, cz: number, y0: number, y1: number, r: number): Inside =>
  (x, y, z) =>
    y >= y0 && y <= y1 && (x - cx) ** 2 + (z - cz) ** 2 <= r * r;

/** 竖着的圆锥（底在 y0、尖在 y1） */
export const cone =
  (cx: number, cz: number, y0: number, y1: number, r: number): Inside =>
  (x, y, z) =>
    y >= y0 && y <= y1 && Math.hypot(x - cx, z - cz) <= (r * (y1 - y)) / (y1 - y0);

/** 两点之间的胶囊 */
export const capsule = (a: [number, number, number], b: [number, number, number], r: number): Inside => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1;
  return (x, y, z) => {
    const t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l2));
    return Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) <= r;
  };
};

/** 横着的环（甜甜圈） */
export const torus =
  (cx: number, cy: number, cz: number, R: number, r: number): Inside =>
  (x, y, z) =>
    (Math.hypot(x - cx, z - cz) - R) ** 2 + (y - cy) ** 2 <= r * r;

/** 竖着的旋转体：从 y0 往上每一层的半径 */
export const lathe =
  (cx: number, cz: number, y0: number, r: number[]): Inside =>
  (x, y, z) => {
    const k = Math.floor(y - y0);
    return k >= 0 && k < r.length && Math.hypot(x - cx, z - cz) <= r[k];
  };

/** 竖着的旋转体：给几个控制点 [高度, 半径]（高度从小到大），中间直线连 */
export const spin =
  (cx: number, cz: number, pts: [number, number][]): Inside =>
  (x, y, z) => {
    if (y < pts[0][0] || y > pts[pts.length - 1][0]) return false;
    let i = 1;
    while (i < pts.length - 1 && y > pts[i][0]) i++;
    const [y0, r0] = pts[i - 1];
    const [y1, r1] = pts[i];
    return Math.hypot(x - cx, z - cz) <= r0 + ((r1 - r0) * (y - y0)) / (y1 - y0 || 1);
  };

/** 一串胶囊：一段一段连着的粗线 */
export const tube = (pts: [number, number, number][], r: number): Inside => {
  const parts = pts.slice(1).map((p, i) => capsule(pts[i], p, r));
  return (x, y, z) => parts.some((f) => f(x, y, z));
};

/** 横着的圆柱（沿 x） */
export const pipeX =
  (cy: number, cz: number, x0: number, x1: number, r: number): Inside =>
  (x, y, z) =>
    x >= x0 && x <= x1 && Math.hypot(y - cy, z - cz) <= r;

/** 横着的圆柱（沿 z） */
export const pipeZ =
  (cx: number, cy: number, z0: number, z1: number, r: number): Inside =>
  (x, y, z) =>
    z >= z0 && z <= z1 && Math.hypot(x - cx, y - cy) <= r;

/** 剪影拉成一块板：rows 从上往下写（# = 有），左下角在 (x0, y0)，厚度 z0..z1（格） */
export const board =
  (rows: string[], x0: number, y0: number, z0: number, z1: number): Inside =>
  (x, y, z) => {
    if (z < z0 || z > z1) return false;
    const row = rows[rows.length - 1 - Math.floor(y - y0)];
    const ch = row?.[Math.floor(x - x0)];
    return ch !== undefined && ch !== ' ' && ch !== '.';
  };

/** 同一块板，但竖在 yz 平面：rows 里从左到右是 z 从小到大，厚度 x0..x1 */
export const boardX =
  (rows: string[], z0: number, y0: number, x0: number, x1: number): Inside =>
  (x, y, z) =>
    board(rows, z0, y0, x0, x1)(z, y, x);

export const union =
  (...s: Inside[]): Inside =>
  (x, y, z) =>
    s.some((f) => f(x, y, z));
export const minus =
  (a: Inside, ...b: Inside[]): Inside =>
  (x, y, z) =>
    a(x, y, z) && !b.some((f) => f(x, y, z));
export const both =
  (a: Inside, b: Inside): Inside =>
  (x, y, z) =>
    a(x, y, z) && b(x, y, z);
/** 左右镜像（对着 x = cx） */
export const mirrorX =
  (cx: number, a: Inside): Inside =>
  (x, y, z) =>
    a(x, y, z) || a(2 * cx - x, y, z);

/** 一块体素画布：逐个图元涂颜色，后涂的盖掉先涂的 */
export class Canvas3 {
  readonly cells: Map<string, string> = new Map();

  constructor(readonly size: [number, number, number]) {}

  private key(x: number, y: number, z: number): string {
    return `${x},${y},${z}`;
  }

  get(x: number, y: number, z: number): string | undefined {
    return this.cells.get(this.key(x, y, z));
  }

  set(x: number, y: number, z: number, c: string): void {
    const [sx, sy, sz] = this.size;
    if (x < 0 || y < 0 || z < 0 || x >= sx || y >= sy || z >= sz) return;
    this.cells.set(this.key(x, y, z), c);
  }

  del(x: number, y: number, z: number): void {
    this.cells.delete(this.key(x, y, z));
  }

  each(f: (x: number, y: number, z: number) => void): void {
    for (let z = 0; z < this.size[2]; z++) for (let y = 0; y < this.size[1]; y++) for (let x = 0; x < this.size[0]; x++) f(x, y, z);
  }

  /** 图元里的格子都涂成 c（c 是函数时逐格问） */
  fill(s: Inside, c: string | ((x: number, y: number, z: number) => string)): this {
    this.each((x, y, z) => {
      if (s(x + 0.5, y + 0.5, z + 0.5)) this.set(x, y, z, typeof c === 'string' ? c : c(x, y, z));
    });
    return this;
  }

  /** 图元里已有的格子改成 c（不加格子） */
  paint(s: Inside, c: string | ((x: number, y: number, z: number, was: string) => string)): this {
    this.each((x, y, z) => {
      const was = this.get(x, y, z);
      if (was !== undefined && s(x + 0.5, y + 0.5, z + 0.5)) this.set(x, y, z, typeof c === 'string' ? c : c(x, y, z, was));
    });
    return this;
  }

  carve(s: Inside): this {
    this.each((x, y, z) => {
      if (s(x + 0.5, y + 0.5, z + 0.5)) this.del(x, y, z);
    });
    return this;
  }

  /** 从一面看过去最外面的那一格，按像素画改色：rows 从上往下写，每个字母查 map（没有的不动）；
   *  前后看 u = x、左右看 u = z、上看 u = x 且 v = z（从上往下写 = z 从小到大）；左下角在 (u0, v0) */
  decal(face: 'front' | 'back' | 'left' | 'right' | 'top', u0: number, v0: number, rows: string[], map: Record<string, string>): this {
    const [sx, sy, sz] = this.size;
    rows.forEach((row, r) => {
      for (let k = 0; k < row.length; k++) {
        const col = map[row[k]];
        if (col === undefined) continue;
        const u = u0 + k;
        const v = face === 'top' ? v0 + r : v0 + rows.length - 1 - r;
        const at = (t: number): [number, number, number] =>
          face === 'front' ? [u, v, sz - 1 - t] : face === 'back' ? [u, v, t] : face === 'left' ? [t, v, u] : face === 'right' ? [sx - 1 - t, v, u] : [u, sy - 1 - t, v];
        for (let t = 0; t < (face === 'front' || face === 'back' ? sz : face === 'top' ? sy : sx); t++) {
          const [x, y, z] = at(t);
          if (this.get(x, y, z) === undefined) continue;
          this.set(x, y, z, col);
          break;
        }
      }
    });
    return this;
  }

  /** 从一面看过去最外面的那一格，按形状改色：f(u, v) 给颜色就改（u、v 是格子中心；各面的 u、v 同 decal）；only = 只改这几种颜色的 */
  stamp(face: 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom', f: (u: number, v: number) => string | undefined, only?: string[]): this {
    const [sx, sy, sz] = this.size;
    const flat = face === 'top' || face === 'bottom';
    const [nu, nv, nt] = flat ? [sx, sz, sy] : face === 'front' || face === 'back' ? [sx, sy, sz] : [sz, sy, sx];
    for (let u = 0; u < nu; u++)
      for (let v = 0; v < nv; v++) {
        const col = f(u + 0.5, v + 0.5);
        if (col === undefined) continue;
        for (let t = 0; t < nt; t++) {
          const far = face === 'front' || face === 'right' || face === 'top' ? nt - 1 - t : t;
          const [x, y, z] = flat ? [u, far, v] : face === 'front' || face === 'back' ? [u, v, far] : [far, v, u];
          const was = this.get(x, y, z);
          if (was === undefined) continue;
          if (!only || only.includes(was)) this.set(x, y, z, col);
          break;
        }
      }
    return this;
  }

  /** 旋转体的侧面上点一粒：从竖轴 (cx, cz) 的外面、高 y、朝 angle（度，0 = 右、90 = 前）往里第一格；up = 往上连着几格 */
  prick(cx: number, cz: number, y: number, angle: number, c: string, only?: string[], up = 1): this {
    const a = (angle * Math.PI) / 180;
    for (let r = Math.max(...this.size); r >= 0; r -= 0.25) {
      const x = Math.floor(cx + Math.cos(a) * r);
      const z = Math.floor(cz + Math.sin(a) * r);
      const was = this.get(x, y, z);
      if (was === undefined) continue;
      for (let k = 0; k < up; k++) {
        const w = this.get(x, y + k, z);
        if (w !== undefined && (!only || only.includes(w))) this.set(x, y + k, z, c);
      }
      break;
    }
    return this;
  }

  /** 一条线：相邻两点之间先走 x、再走 y、再走 z，格格相连 */
  path(points: [number, number, number][], c: string): this {
    let [x, y, z] = points[0];
    this.set(x, y, z, c);
    for (const [x1, y1, z1] of points.slice(1)) {
      while (x !== x1) this.set((x += Math.sign(x1 - x)), y, z, c);
      while (y !== y1) this.set(x, (y += Math.sign(y1 - y)), z, c);
      while (z !== z1) this.set(x, y, (z += Math.sign(z1 - z)), c);
    }
    return this;
  }

  /** 每格离外面隔几层（外露 = 0，六邻） */
  layers(): Map<string, number> {
    const d = new Map<string, number>();
    let front: [number, number, number][] = [];
    const dirs = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
    for (const k of this.cells.keys()) {
      const [x, y, z] = k.split(',').map(Number);
      if (dirs.some(([a, b, c]) => !this.cells.has(this.key(x + a, y + b, z + c)))) {
        d.set(k, 0);
        front.push([x, y, z]);
      }
    }
    for (let n = 1; front.length > 0; n++) {
      const next: [number, number, number][] = [];
      for (const [x, y, z] of front)
        for (const [a, b, c] of dirs) {
          const k = this.key(x + a, y + b, z + c);
          if (!this.cells.has(k) || d.has(k)) continue;
          d.set(k, n);
          next.push([x + a, y + b, z + c]);
        }
      front = next;
    }
    return d;
  }

  /** 里层换色：f(第几层, 原来的颜色, x, y, z) */
  layer(f: (n: number, was: string, x: number, y: number, z: number) => string): this {
    const d = this.layers();
    for (const [k, n] of d) {
      const [x, y, z] = k.split(',').map(Number);
      this.cells.set(k, f(n, this.cells.get(k) as string, x, y, z));
    }
    return this;
  }
}
