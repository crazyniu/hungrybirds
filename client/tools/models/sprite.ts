// 卡通造型（docs/02 7.3）：一张二十来格的像素图（sprites.ts）鼓成立体——离轮廓越远越厚，像个抱枕；正面背面都是这张图，
// 里面一圈一圈各用各的颜色（和几何造型一样）。第 11 关起的关用它：每一关都是一个认得出来的形象。
import { Rng } from '../../assets/scripts/core/rng/rng';
import { Canvas3 } from './shape';
import { LETTERS, SPRITES } from './sprites';

export interface PuffSpec {
  id: string;
  sprite: string;
  seed: number;
  /** 最厚的地方半边几格（整个厚 2 × depth） */
  depth: number;
  /** 里面从外往里每一圈的颜色、一圈几层厚（最里面一圈一直到芯）；一圈里几种颜色各占一大片，不做碎花纹（主人 2026-12-01：看不清、不舒服） */
  inner: string[][];
  ring: number;
  /** 这一关有木桩墙：最外面一层里竖着的一条（约三成宽）换成墙（颜色名 wall，docs/12 3.3） */
  wall?: boolean;
  /** 金果粒：里面挨着的这么多块换成金色（颜色名 gold，docs/12 3.6） */
  gold?: number;
  /** 玻璃片：正面贴一层玻璃（颜色名 glass，docs/12 3.8），占正面中间大约这么宽、这么高（成） */
  glass?: number;
}

/** 一圈分成 k 大片：横着、竖着、斜着、或者前后左右转着分 */
function zones(k: number, w: number, h: number, depth: number, rng: Rng): (x: number, y: number, z: number) => number {
  const kind = rng.rangeI(0, 3);
  const shift = rng.rangeI(0, k - 1);
  const cut = (t: number): number => (Math.max(0, Math.min(k - 1, Math.floor(t * k))) + shift) % k;
  if (kind === 0) return (_x, y) => cut(y / h);
  if (kind === 1) return (x) => cut(x / w);
  if (kind === 2) return (x, y) => cut((x / w + y / h) / 2);
  return (x, _y, z) => cut(Math.atan2(x + 0.5 - w / 2, z + 0.5 - depth) / (2 * Math.PI) + 0.5);
}

/** 这张像素图用了哪些颜色 */
export function spriteColors(name: string): string[] {
  const rows = SPRITES[name];
  if (!rows) throw new Error(`没有这张像素图：${name}`);
  return [...new Set(rows.join('').replace(/\./g, ''))].map((ch) => LETTERS[ch]);
}

/** 这张像素图有几格 */
export const spriteArea = (name: string): number => (SPRITES[name] ?? []).join('').replace(/\./g, '').length;

export function puff(s: PuffSpec, min = 8): Canvas3 {
  const rows = SPRITES[s.sprite];
  if (!rows) throw new Error(`没有这张像素图：${s.sprite}`);
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const at = (x: number, y: number): string => (y < 0 || y >= h ? '.' : (rows[y][x] ?? '.'));
  const c = new Canvas3([w, h, s.depth * 2 + 1]);
  const reach = Math.ceil(s.depth * 1.3) + 1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const ch = at(x, y);
      if (ch === '.') continue;
      // 离最近的空格多远
      let d = reach;
      for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) if (at(x + dx, y + dy) === '.') d = Math.min(d, Math.hypot(dx, dy));
      const t = Math.min(1, (d - 0.4) / (s.depth * 1.3));
      const half = Math.max(1, Math.round(s.depth * Math.sqrt(1 - (1 - t) ** 2)));
      for (let z = s.depth - half; z < s.depth + half; z++) c.set(x, h - 1 - y, z, LETTERS[ch]);
    }
  // 没连着主体的零碎（触角尖、小装饰，不到 min 格）去掉：模型不能有悬着的碎块
  const seen = new Set<string>();
  for (const k0 of [...c.cells.keys()]) {
    if (seen.has(k0)) continue;
    const part = [k0];
    seen.add(k0);
    for (let i = 0; i < part.length; i++) {
      const [x, y, z] = part[i].split(',').map(Number);
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const k = `${x + dx},${y + dy},${z + dz}`;
        if (c.cells.has(k) && !seen.has(k)) {
          seen.add(k);
          part.push(k);
        }
      }
    }
    if (part.length < min) for (const k of part) c.cells.delete(k);
  }
  if (s.inner.length === 0) return c;
  const rng = new Rng(s.seed * 31 + 7);
  const rings = s.inner.map((cols) => zones(cols.length, w, h, s.depth, rng));
  const where = new Map<string, number>();
  c.layer((n, was, x, y, z) => {
    const k = n < 1 ? -1 : Math.min(s.inner.length - 1, Math.floor((n - 1) / s.ring));
    where.set(`${x},${y},${z}`, k);
    return k < 0 ? was : s.inner[k][rings[k](x, y, z)];
  });
  mergeSmall(c, where, min);
  if (s.gold) {
    // 从里面第一圈随便挑一块起，往挨着的里层块长，长够数
    const inside = [...where].filter(([, k]) => k >= 0).map(([key]) => key);
    const pool = new Set(inside);
    const got: string[] = [];
    let front = inside.length ? [inside[rng.rangeI(0, inside.length - 1)]] : [];
    while (got.length < s.gold && front.length) {
      const k = front.shift() as string;
      if (!pool.delete(k)) continue;
      got.push(k);
      const [x, y, z] = k.split(',').map(Number);
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) front.push(`${x + dx},${y + dy},${z + dz}`);
    }
    if (got.length >= min) for (const k of got) c.cells.set(k, 'gold');
  }
  if (s.wall) {
    const band = Math.max(4, Math.round(w * 0.3));
    const from = rng.rangeI(1, Math.max(1, w - band - 1));
    c.layer((n, was, x) => (n === 0 && x >= from && x < from + band ? 'wall' : was));
    // 换成墙以后某种颜色剩得太少的并掉（墙不并）
    for (;;) {
      const count = new Map<string, number>();
      for (const col of c.cells.values()) count.set(col, (count.get(col) ?? 0) + 1);
      const small = [...count].find(([col, n]) => n < min && col !== 'wall');
      if (!small) break;
      const to = [...count].filter(([col]) => col !== small[0] && col !== 'wall').sort((a, b) => b[1] - a[1])[0][0];
      for (const [k, col] of c.cells) if (col === small[0]) c.cells.set(k, to);
    }
  }
  if (s.glass) {
    // 正面中间一片：每个 (x, y) 在最前面的那块外面再贴一块玻璃
    const [gw, gh] = [Math.round(w * s.glass), Math.round(h * s.glass)];
    const x0 = Math.round((w - gw) / 2);
    const y0 = Math.round((h - gh) / 2);
    const add: [number, number, number][] = [];
    for (let x = x0; x < x0 + gw; x++)
      for (let y = y0; y < y0 + gh; y++)
        for (let z = s.depth * 2 - 1; z >= 0; z--)
          if (c.cells.has(`${x},${y},${z}`)) {
            add.push([x, y, z + 1]);
            break;
          }
    for (const [x, y, z] of add) if (!c.cells.has(`${x},${y},${z}`)) c.set(x, y, z, 'glass');
  }
  return c;
}

/** 不到 min 格的颜色并进同一圈（at：每格在第几圈）里最多的那种 */
function mergeSmall(c: Canvas3, at: ReadonlyMap<string, number>, min: number): void {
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