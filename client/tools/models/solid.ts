// 自动出的造型（docs/02 7.3 的「几何造型」）：一个种子加几个参数 → 一个几何体，外面一层皮按花纹上色，里面一圈一圈各用各的颜色。
// 第 21 关以后量产用：不用手写配方，一个几毫秒。形状、花纹、配色都是我们自己定的。
import { Rng } from '../../assets/scripts/core/rng/rng';
import { Canvas3, Inside, box, capsule, cylinder, ellipsoid, minus, sphere, spin, torus, union } from './shape';

export const KINDS = ['cube', 'ball', 'drum', 'vase', 'ring', 'gem', 'pill', 'steps', 'star', 'heart', 'cross', 'hex', 'stack', 'egg', 'arch', 'cone'] as const;
export type Kind = (typeof KINDS)[number];
export const PATTERNS = ['bands', 'stripes', 'checker', 'patch', 'swirl'] as const;
export type Pattern = (typeof PATTERNS)[number];

export interface SolidSpec {
  id: string;
  seed: number;
  kind: Kind;
  /** 大约几块（实际是不少于它的最小一档） */
  blocks: number;
  /** 外皮的颜色、几层厚、什么花纹 */
  outer: string[];
  skin: number;
  pattern: Pattern;
  /** 里面从外往里每一圈的颜色（不够的照最后一圈）、一圈几层厚、圈里的花纹 */
  inner: string[][];
  ring: number;
  innerPattern: Pattern;
}

/** 这种形状、半径 r 的图元和画布边长 */
function shapeOf(kind: Kind, r: number, rng: Rng): { inside: Inside; n: number } {
  const n = Math.ceil(r * 3.2) + 4;
  const c = n / 2;
  const flat = (f: (dx: number, dy: number) => boolean, depth: number): Inside => (x, y, z) => Math.abs(z - c) <= depth && f(x - c, y - c);
  switch (kind) {
    case 'cube': {
      const h = r * (0.8 + rng.randf() * 0.5);
      return { n, inside: box(c - r, c - h, c - r, c + r, c + h, c + r) };
    }
    case 'ball':
      return { n, inside: sphere(c, c, c, r * 1.2) };
    case 'egg':
      return { n, inside: ellipsoid(c, c, c, r * 1.05, r * 1.4, r * 1.05) };
    case 'drum':
      return { n, inside: cylinder(c, c, c - r * (0.7 + rng.randf() * 0.5), c + r * (0.7 + rng.randf() * 0.5), r * 1.1) };
    case 'cone':
      return { n, inside: (x, y, z) => y >= c - r * 1.2 && y <= c + r * 1.3 && Math.hypot(x - c, z - c) <= r * 1.35 * (1 - (y - c + r * 1.2) / (r * 2.9)) };
    case 'vase': {
      const pts: [number, number][] = [0, 1, 2, 3, 4].map((i) => [c - r * 1.4 + i * r * 0.7, r * (0.55 + rng.randf() * 0.65)]);
      return { n, inside: spin(c, c, pts) };
    }
    case 'ring':
      return { n, inside: torus(c, c, c, r * 0.95, r * 0.55) };
    case 'gem':
      return { n, inside: (x, y, z) => Math.abs(x - c) + Math.abs(y - c) * 0.8 + Math.abs(z - c) <= r * 1.75 };
    case 'pill':
      return { n, inside: capsule([c, c - r * 0.75, c], [c, c + r * 0.75, c], r * 0.85) };
    case 'steps':
      return { n, inside: (x, y, z) => y >= c - r && y <= c + r && Math.max(Math.abs(x - c), Math.abs(z - c)) <= r * 1.25 * (1 - Math.floor(((y - c + r) / (2 * r)) * 4) / 5) };
    case 'star':
      return { n, inside: flat((dx, dy) => Math.hypot(dx, dy) <= r * 1.5 * (0.62 + 0.38 * Math.cos(5 * Math.atan2(dx, dy))), r * 0.6) };
    case 'heart':
      return {
        n,
        inside: flat((dx, dy) => {
          const [u, v] = [dx / (r * 1.25), (dy + r * 0.1) / (r * 1.25)];
          return (u * u + v * v - 1) ** 3 - u * u * v * v * v <= 0;
        }, r * 0.65),
      };
    case 'cross':
      return { n, inside: flat((dx, dy) => Math.max(Math.abs(dx), Math.abs(dy)) <= r * 1.35 && (Math.abs(dx) <= r * 0.5 || Math.abs(dy) <= r * 0.5), r * 0.6) };
    case 'hex':
      return { n, inside: (x, y, z) => Math.abs(y - c) <= r * 0.9 && Math.max(Math.abs(x - c), Math.abs(x - c) * 0.5 + Math.abs(z - c) * 0.866) <= r * 1.1 };
    case 'stack':
      return { n, inside: union(sphere(c, c - r * 0.7, c, r * 0.95), sphere(c, c + r * 0.45, c, r * 0.7), sphere(c, c + r * 1.25, c, r * 0.45)) };
    case 'arch':
      return { n, inside: minus(box(c - r * 1.2, c - r, c - r * 0.6, c + r * 1.2, c + r, c + r * 0.6), (x, y) => y < c + r * 0.2 && Math.abs(x - c) < r * 0.5) };
  }
}

/** 花纹：这一格用 k 种颜色里的第几种 */
export function patternOf(p: Pattern, k: number, n: number, rng: Rng): (x: number, y: number, z: number) => number {
  const c = n / 2;
  const mod = (a: number): number => ((Math.floor(a) % k) + k) % k;
  const w = 2 + rng.rangeI(0, 2);
  const turn = rng.randf() * Math.PI * 2;
  const parts = k * (1 + rng.rangeI(0, 1));
  if (p === 'bands') return (_x, y) => mod(y / w);
  if (p === 'stripes') return (x, _y, z) => mod(((Math.atan2(x + 0.5 - c, z + 0.5 - c) + turn) / (2 * Math.PI) + 2) * parts);
  if (p === 'checker') return (x, y, z) => mod(Math.floor(x / w) + Math.floor(y / w) + Math.floor(z / w));
  if (p === 'swirl') return (x, y, z) => mod(((Math.atan2(x + 0.5 - c, z + 0.5 - c) + turn) / (2 * Math.PI) + 2) * parts + y / w);
  const seeds = Array.from({ length: Math.max(k * 2, Math.round((n * n) / 30)) }, (_, i) => ({ x: rng.randf() * n, y: rng.randf() * n, z: rng.randf() * n, i: i % k }));
  return (x, y, z) => {
    let best = 0;
    let d = Infinity;
    for (const s of seeds) {
      const q = (s.x - x) ** 2 + (s.y - y) ** 2 + (s.z - z) ** 2;
      if (q < d) {
        d = q;
        best = s.i;
      }
    }
    return best;
  };
}

/** 照参数做一个造型：先找不少于 blocks 块的最小半径，再上色；不到 min 格的颜色并进同一圈里最多的那种 */
export function solid(s: SolidSpec, min = 8): Canvas3 {
  let c = new Canvas3([1, 1, 1]);
  let size = 0;
  for (let r = 3.5; r < 16; r += 0.25) {
    const { inside, n } = shapeOf(s.kind, r, new Rng(s.seed));
    c = new Canvas3([n, n, n]).fill(inside, '?');
    size = n;
    if (c.cells.size >= s.blocks) break;
  }
  const rng = new Rng(s.seed * 31 + 7);
  const outer = patternOf(s.pattern, s.outer.length, size, rng);
  const rings = s.inner.map((cols) => patternOf(s.innerPattern, cols.length, size, rng));
  /** 第 n 层在第几圈（−1 = 外皮） */
  const ringOf = (n: number): number => (n < s.skin ? -1 : Math.min(s.inner.length - 1, Math.floor((n - s.skin) / s.ring)));
  const at = new Map<string, number>();
  c.layer((n, _was, x, y, z) => {
    const k = ringOf(n);
    at.set(`${x},${y},${z}`, k);
    return k < 0 || s.inner.length === 0 ? s.outer[outer(x, y, z)] : s.inner[k][rings[k](x, y, z)];
  });
  mergeSmall(c, at, min);
  return c;
}

/** 不到 min 格的颜色并进同一圈（at：每格在第几圈）里最多的那种 */
export function mergeSmall(c: Canvas3, at: ReadonlyMap<string, number>, min: number): void {
  for (;;) {
    const count = new Map<string, number>();
    for (const col of c.cells.values()) count.set(col, (count.get(col) ?? 0) + 1);
    const small = [...count].find(([, n]) => n < min);
    if (!small) return;
    const where = [...c.cells].filter(([, col]) => col === small[0]).map(([k]) => at.get(k) as number);
    const same = new Map<string, number>();
    for (const [k, col] of c.cells) if (col !== small[0] && where.includes(at.get(k) as number)) same.set(col, (same.get(col) ?? 0) + 1);
    const to = [...(same.size ? same : count)].filter(([col]) => col !== small[0]).sort((a, b) => b[1] - a[1])[0][0];
    for (const [k, col] of c.cells) if (col === small[0]) c.cells.set(k, to);
  }
}
