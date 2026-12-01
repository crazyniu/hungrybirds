// 里层（docs/02 7.3）：从第 1 层往里，一团一团地换成别的颜色，搬开外层才露出来；外层可以把零碎的颜色并掉。难度靠它（docs/01 2.2）。
import { Rng } from '../../assets/scripts/core/rng/rng';
import { Canvas3 } from './shape';

export interface CoreSpec {
  /** 外层并色：原来的颜色 → 换成什么 */
  merge?: Record<string, string>;
  /** 从第 1 层往里，每层用哪几种颜色；不够的照最后一项 */
  layers: string[][];
  /** 一团多大（格） */
  blob: number;
}

export function applyCore(c: Canvas3, spec: CoreSpec, seed: number): Canvas3 {
  const rng = new Rng(seed);
  const [sx, sy, sz] = c.size;
  // 每层各撒一批种子点，离谁近就是谁的颜色
  const seeds = spec.layers.map((colors) => {
    const n = Math.max(colors.length * 2, Math.round((sx * sy * sz) / spec.blob ** 3));
    return Array.from({ length: n }, (_, i) => ({ x: rng.randf() * sx, y: rng.randf() * sy, z: rng.randf() * sz, c: colors[i % colors.length] }));
  });
  return c.layer((n, was, x, y, z) => {
    if (n === 0) return spec.merge?.[was] ?? was;
    let best = was;
    let d = Infinity;
    for (const p of seeds[Math.min(n, seeds.length) - 1]) {
      const k = (p.x - x - 0.5) ** 2 + (p.y - y - 0.5) ** 2 + (p.z - z - 0.5) ** 2;
      if (k < d) {
        d = k;
        best = p.c;
      }
    }
    return best;
  });
}
