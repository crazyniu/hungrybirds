// 卡通造型（docs/02 7.3）：一张二十来格的像素图（sprites.ts）鼓成立体——离轮廓越远越厚，像个抱枕；正面背面都是这张图，
// 里面一圈一圈各用各的颜色（和几何造型一样）。第 11 关起的关用它：每一关都是一个认得出来的形象。
import { Rng } from '../../assets/scripts/core/rng/rng';
import { Canvas3 } from './shape';
import { Pattern, mergeSmall, patternOf } from './solid';
import { LETTERS, SPRITES } from './sprites';

export interface PuffSpec {
  id: string;
  sprite: string;
  seed: number;
  /** 最厚的地方半边几格（整个厚 2 × depth） */
  depth: number;
  /** 里面从外往里每一圈的颜色、一圈几层厚、圈里的花纹 */
  inner: string[][];
  ring: number;
  innerPattern: Pattern;
  /** 这一关有木桩墙：最外面一层里竖着的一条（约三成宽）换成墙（颜色名 wall，docs/12 3.3） */
  wall?: boolean;
  /** 金果粒：里面挨着的这么多块换成金色（颜色名 gold，docs/12 3.6） */
  gold?: number;
}

/** 这张像素图用了哪些颜色 */
export function spriteColors(name: string): string[] {
  const rows = SPRITES[name];
  if (!rows) throw new Error(`没有这张像素图：${name}`);
  return [...new Set(rows.join('').replace(/\./g, ''))].map((ch) => LETTERS[ch]);
}

export function puff(s: PuffSpec, min = 8): Canvas3 {
  const rows = SPRITES[s.sprite];
  if (!rows) throw new Error(`没有这张像素图：${s.sprite}`);
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const at = (x: number, y: number): string => (y < 0 || y >= h ? '.' : (rows[y][x] ?? '.'));
  const c = new Canvas3([w, h, s.depth * 2]);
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
  const rings = s.inner.map((cols) => patternOf(s.innerPattern, cols.length, Math.max(w, h), rng));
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
  return c;
}
