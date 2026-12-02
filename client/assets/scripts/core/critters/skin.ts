// 贴在一片方块外面的一层（纯逻辑，docs/04 10.2）：冰、果壳、玻璃、整块的框都照着方块的外形往外长一点，跟着模型转、缺一块就少一块，
// 不是套在外面的一个大盒子。只长在露在外面的面上；顶点沿挨着的几个面一起往外挪，棱上接得住、不开口。
import { U, V } from './mesh';
import { FACES, Voxels } from './voxels';

export interface SkinData {
  pos: Float32Array;
  nor: Float32Array;
  uv: Float32Array;
  /** 这个面四条边（−U、+U、−V、+V）是不是这一片的边：1 = 是（描边） */
  col: Float32Array;
  idx: Uint16Array;
  faces: number;
}

const CORNER: readonly (readonly [number, number])[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

/** drawn(b, f)：第 b 块的第 f 个面露在外面；cap 最多几个面 */
export function skinOf(v: Voxels, blocks: readonly number[], drawn: (b: number, f: number) => boolean, pad: number, cap: number): SkinData {
  const inside = new Set<number>(blocks);
  const list: [number, number][] = [];
  // 每个角往哪几个方向挪
  const push = new Map<number, number[]>();
  const keyOf = (p: readonly number[]): number => p[0] + (p[1] + p[2] * 256) * 256;
  const corners = (b: number, f: number): number[][] => {
    const n = FACES[f];
    const base = [v.x[b], v.y[b], v.z[b]];
    for (let a = 0; a < 3; a++) {
      if (n[a] > 0) base[a] += 1;
      if (U[f][a] < 0) base[a] += 1;
      if (V[f][a] < 0) base[a] += 1;
    }
    return CORNER.map(([cu, cv]) => [0, 1, 2].map((a) => base[a] + U[f][a] * cu + V[f][a] * cv));
  };
  for (const b of blocks)
    for (let f = 0; f < 6; f++) {
      if (list.length >= cap || !drawn(b, f)) continue;
      list.push([b, f]);
      for (const p of corners(b, f)) {
        const k = keyOf(p);
        const d = push.get(k) ?? [0, 0, 0];
        for (let a = 0; a < 3; a++) if (FACES[f][a] !== 0) d[a] = FACES[f][a];
        push.set(k, d);
      }
    }
  const n = list.length;
  const s: SkinData = { pos: new Float32Array(n * 12), nor: new Float32Array(n * 12), uv: new Float32Array(n * 8), col: new Float32Array(n * 16), idx: new Uint16Array(n * 6), faces: n };
  const step = (d: readonly number[]): number => d[0] + (d[1] + d[2] * v.py) * v.px;
  list.forEach(([b, f], i) => {
    const c = v.cellOf[b];
    const side = [0, 1, 2, 3].map((e) => {
      const d = e < 2 ? U[f] : V[f];
      const o = v.grid[c + (e % 2 ? step(d) : -step(d))];
      return o >= 0 && inside.has(o) && drawn(o, f) ? 0 : 1;
    });
    corners(b, f).forEach((p, k) => {
      const d = push.get(keyOf(p)) as number[];
      const q = i * 4 + k;
      for (let a = 0; a < 3; a++) {
        s.pos[q * 3 + a] = p[a] + d[a] * pad - v.center[a];
        s.nor[q * 3 + a] = FACES[f][a];
      }
      s.uv[q * 2] = CORNER[k][0];
      s.uv[q * 2 + 1] = CORNER[k][1];
      s.col.set(side, q * 4);
    });
    s.idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  });
  return s;
}
