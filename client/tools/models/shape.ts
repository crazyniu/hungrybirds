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
