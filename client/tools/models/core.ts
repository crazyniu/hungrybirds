// 里层（docs/02 7.3）：从第 1 层往里，一团一团地换成别的颜色，搬开外层才露出来；外层可以把零碎的颜色并掉。难度靠它（docs/01 2.2）。
import { Rng } from '../../assets/scripts/core/rng/rng';
import { Canvas3 } from './shape';
import { fixColor } from './merge';
import { playConfig } from '../level/common';

export interface CoreSpec {
  /** 外层并色：原来的颜色 → 换成什么 */
  merge?: Record<string, string>;
  /** 里层另外加的颜色（2026-12-05 起和外层的颜色一起轮着用，见 applyCore） */
  layers: string[][];
  /** 一团多大（格） */
  blob: number;
}

/**
 * 里层几层厚换一组颜色。2026-12-05 晚 1 → 2：一层一换的话，搬掉四分之一以后九种颜色就全露着了，后面怎么点都行；
 * 两层一换，小鸟又是外层的先搬，最里面那组颜色要到六七成以后才露，前面上了它的窝只能一直占着位子（docs/02 7.3）
 */
export const BAND = 2;
/** 表面几层是造型自己的颜色（2026-12-05 主人看第 22 关「基本都是红色和绿色」：两层 → 一层，搬掉一层就露出里面的颜色） */
export const SURFACE = 1;
/** 只在里面的颜色至少几种；一关最多几种颜色（新色板 9 种） */
const INSIDE = 3;
const MOST = 9;

/**
 * 2026-12-05 起（主人：同一个颜色放到不同的层，不要挨成一大块）：里层三组颜色轮着来——
 * 外层的颜色（A 组）和外面没有的几种（配方里写的，不够从色板补，凑满 9 种，对半分成 B、C 组），
 * 从外往里 A（表面 SURFACE 层）→ B → C → A → B → C，每 BAND 层一组、一团一团地撒。任何时候总有一两组颜色还埋着
 */
export function applyCore(c: Canvas3, spec: CoreSpec, seed: number): Canvas3 {
  const rng = new Rng(seed);
  const [sx, sy, sz] = c.size;
  const outer: string[] = [];
  c.layer((n, was) => {
    const col = fixColor(spec.merge?.[was] ?? was);
    if (n === 0 && !outer.includes(col)) outer.push(col);
    return was;
  });
  const inside: string[] = [];
  for (const col of [...spec.layers.flat().map(fixColor), ...playConfig().colors]) if (inside.length < Math.max(INSIDE, MOST - outer.length) && !outer.includes(col) && !inside.includes(col)) inside.push(col);
  const half = Math.ceil(inside.length / 2);
  const groups = [inside.slice(0, half), inside.slice(half).length ? inside.slice(half) : inside.slice(0, half), outer];
  const seeds = new Map<number, { x: number; y: number; z: number; c: string }[]>();
  const seedsOf = (band: number): { x: number; y: number; z: number; c: string }[] => {
    let got = seeds.get(band);
    if (!got) {
      const list = groups[band % 3];
      const colors = Array.from({ length: Math.min(3, list.length) }, (_, j) => list[(Math.floor(band / 3) * 3 + j) % list.length]);
      const n = Math.max(colors.length * 2, Math.round((sx * sy * sz) / spec.blob ** 3));
      got = Array.from({ length: n }, (_, i) => ({ x: rng.randf() * sx, y: rng.randf() * sy, z: rng.randf() * sz, c: colors[i % colors.length] }));
      seeds.set(band, got);
    }
    return got;
  };
  // 表面两层厚时：第二层照挨着的表面那格的颜色（2026-12-05 起表面一层，这段只在 SURFACE = 2 时用）
  const depth = c.layers();
  const surface = new Map<string, string>();
  for (const [k, n] of depth) {
    if (n !== 1) continue;
    const [x, y, z] = k.split(',').map(Number);
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      const o = `${x + dx},${y + dy},${z + dz}`;
      if (depth.get(o) === 0) {
        const was = c.cells.get(o) as string;
        surface.set(k, fixColor(spec.merge?.[was] ?? was));
        break;
      }
    }
  }
  return c.layer((n, was, x, y, z) => {
    if (n === 0) return fixColor(spec.merge?.[was] ?? was);
    if (n < SURFACE) return surface.get(`${x},${y},${z}`) ?? fixColor(spec.merge?.[was] ?? was);
    let best = was;
    let d = Infinity;
    for (const p of seedsOf(Math.floor((n - SURFACE) / BAND))) {
      const k = (p.x - x - 0.5) ** 2 + (p.y - y - 0.5) ** 2 + (p.z - z - 0.5) ** 2;
      if (k < d) {
        d = k;
        best = p.c;
      }
    }
    return best;
  });
}

/** 第 l 层（0 = 表面）在第几圈颜色里：0 = 表面的造型色，往里每 BAND 层一圈 */
export const ringOf = (l: number): number => (l < SURFACE ? 0 : 1 + Math.floor((l - SURFACE) / BAND));
