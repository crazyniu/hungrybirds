// 模型的四视图预览（软件光栅，不用 3D 库）：前、右后、顶、底各一张，拼成一张 PNG。给主人挑模型用，不进仓库。
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import type { PlayConfig } from '../../assets/scripts/core/critters/play';
import { U, V, edgeBits } from '../../assets/scripts/core/critters/mesh';
import { dimOf, faceRgb, hexRgb } from '../../assets/scripts/core/critters/shade';
import { FACES, ModelData, Voxels } from '../../assets/scripts/core/critters/voxels';
import { Mat3, mul, tip, yaw } from '../../assets/scripts/core/critters/turn';

const PLAY = join(dirname(fileURLToPath(import.meta.url)), '../../assets/resources/config/play.json');

/** 一个视角：正交投影，一块一块按深度画外露的面 */
export function shot(m: ModelData, turn: Mat3, size: number, play: PlayConfig, bg: [number, number, number] = [225, 225, 225]): Buffer {
  const v = new Voxels(m);
  const out = v.outside(v.grid);
  const px = Buffer.alloc(size * size * 3);
  for (let i = 0; i < size * size; i++) px.set(bg, i * 3);
  const zb = new Float32Array(size * size).fill(-Infinity);
  const k = (size * 0.9) / (2 * v.radius);
  const rot = (x: number, y: number, z: number): [number, number, number] => [turn[0] * x + turn[1] * y + turn[2] * z, turn[3] * x + turn[4] * y + turn[5] * z, turn[6] * x + turn[7] * y + turn[8] * z];
  for (let b = 0; b < v.n; b++) {
    const col = hexRgb(play.palette[m.colors[v.color[b]]] ?? '#888888');
    for (let f = 0; f < 6; f++) {
      if (!out[v.cellOf[b] + v.step[f]]) continue;
      const n = FACES[f];
      const rn = rot(n[0], n[1], n[2]);
      if (rn[2] <= 0.02) continue;
      const dim = dimOf(rn, play.shade);
      const face = faceRgb(col, dim, play.shade);
      const seam = faceRgb(col, dim, play.shade, true);
      const c = [v.x[b] + 0.5 + n[0] / 2 - v.center[0], v.y[b] + 0.5 + n[1] / 2 - v.center[1], v.z[b] + 0.5 + n[2] / 2 - v.center[2]];
      const u = U[f];
      const w = V[f];
      // 层次和着色器一样：台阶的根压暗、到头的边描线、远的暗一点
      const deep = faceRgb(col, dim, play.shade, false, play.shade.ledge[0]);
      const [root, end] = edgeBits(v, v.grid, b, f);
      // 光从左上前方来（和着色器同一个方向）
      const toSun = (t: readonly number[]): number => { const r = rot(t[0], t[1], t[2]); return -0.53 * r[0] + 0.74 * r[1] + 0.42 * r[2]; };
      const [lu, lv] = [toSun(u), toSun(w)];
      const sun = [-lu, lu, -lv, lv].map((x) => play.shade.ledge[1] + (1 - play.shade.ledge[1]) * Math.max(0, Math.min(1, x * 1.6)));
      const N = Math.ceil(k * 1.6);
      for (let i = 0; i <= N; i++)
        for (let j = 0; j <= N; j++) {
          const a = i / N - 0.5;
          const e = j / N - 0.5;
          const p = rot(c[0] + u[0] * a + w[0] * e, c[1] + u[1] * a + w[1] * e, c[2] + u[2] * a + w[2] * e);
          const X = Math.round(size / 2 + p[0] * k);
          const Y = Math.round(size / 2 - p[1] * k);
          if (X < 0 || Y < 0 || X >= size || Y >= size || zb[Y * size + X] >= p[2]) continue;
          zb[Y * size + X] = p[2];
          const E = [a + 0.5, 0.5 - a, e + 0.5, 0.5 - e];
          let ao = 0;
          for (let q = 0; q < 4; q++) if (root & (1 << q)) ao = Math.max(ao, (1 - E[q]) ** 2 * sun[q]);
          [[0, 2], [1, 2], [1, 3], [0, 3]].forEach(([i1, i2], q) => {
            if (end & (1 << q)) ao = Math.max(ao, (1 - Math.min(1, Math.hypot(E[i1], E[i2]))) ** 2 * Math.min(sun[i1], sun[i2]));
          });
          const soft = Math.min(...E) < 0.03 ? 0.5 : 0;
          const far = 1 - play.shade.ledge[2] * Math.max(0, Math.min(1, 0.5 - 0.5 * (p[2] / v.radius)));
          for (let q = 0; q < 3; q++) {
            let x = face[q] + (deep[q] - face[q]) * ao;
            x += (seam[q] - x) * soft;
            px[(Y * size + X) * 3 + q] = Math.round(x * far * 255);
          }
        }
    }
  }
  return px;
}

export async function preview(m: ModelData, file: string): Promise<void> {
  const play = JSON.parse(readFileSync(PLAY, 'utf8')) as PlayConfig;
  const S = 360;
  const views: Mat3[] = [mul(tip(18), yaw(-28)), mul(tip(18), yaw(152)), mul(tip(80), yaw(0)), mul(tip(-60), yaw(30))];
  const parts = views.map((t, i) => ({ input: shot(m, t, S, play), raw: { width: S, height: S, channels: 3 as const }, left: (i % 2) * S, top: Math.floor(i / 2) * S }));
  await sharp({ create: { width: S * 2, height: S * 2, channels: 3, background: '#fff' } }).composite(parts).png().toFile(file);
}
