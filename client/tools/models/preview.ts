// 模型的四视图预览（软件光栅，不用 3D 库）：前、右后、顶、底各一张，拼成一张 PNG。给主人挑模型用，不进仓库。
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { FACES, ModelData, Voxels } from '../../assets/scripts/core/critters/voxels';
import { Mat3, mul, tip, yaw } from '../../assets/scripts/core/critters/turn';

const PLAY = join(dirname(fileURLToPath(import.meta.url)), '../../assets/resources/config/play.json');

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** 一个视角：正交投影，一块一块按深度画外露的面 */
function shot(m: ModelData, turn: Mat3, size: number, pal: Record<string, string>): Buffer {
  const v = new Voxels(m);
  const out = v.outside(v.grid);
  const px = Buffer.alloc(size * size * 3, 235);
  const zb = new Float32Array(size * size).fill(-Infinity);
  const k = (size * 0.9) / (2 * v.radius);
  const rot = (x: number, y: number, z: number): [number, number, number] => [turn[0] * x + turn[1] * y + turn[2] * z, turn[3] * x + turn[4] * y + turn[5] * z, turn[6] * x + turn[7] * y + turn[8] * z];
  for (let b = 0; b < v.n; b++) {
    const col = rgb(pal[m.colors[v.color[b]]] ?? '#888888');
    for (let f = 0; f < 6; f++) {
      if (!out[v.cellOf[b] + v.step[f]]) continue;
      const n = FACES[f];
      const rn = rot(n[0], n[1], n[2]);
      if (rn[2] <= 0.02) continue;
      const light = 0.62 + 0.38 * Math.max(0, rn[0] * -0.35 + rn[1] * 0.62 + rn[2] * 0.7);
      const c = [v.x[b] + 0.5 + n[0] / 2 - v.center[0], v.y[b] + 0.5 + n[1] / 2 - v.center[1], v.z[b] + 0.5 + n[2] / 2 - v.center[2]];
      const u = n[0] !== 0 ? [0, 0, 1] : [1, 0, 0];
      const w = n[1] !== 0 ? [0, 0, 1] : [0, 1, 0];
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
          const edge = Math.max(Math.abs(a), Math.abs(e)) > 0.44 ? 0.82 : 1;
          for (let q = 0; q < 3; q++) px[(Y * size + X) * 3 + q] = Math.min(255, col[q] * light * edge);
        }
    }
  }
  return px;
}

export async function preview(m: ModelData, file: string): Promise<void> {
  const pal = (JSON.parse(readFileSync(PLAY, 'utf8')) as { palette: Record<string, string> }).palette;
  const S = 360;
  const views: Mat3[] = [mul(tip(18), yaw(-28)), mul(tip(18), yaw(152)), mul(tip(80), yaw(0)), mul(tip(-60), yaw(30))];
  const parts = views.map((t, i) => ({ input: shot(m, t, S, pal), raw: { width: S, height: S, channels: 3 as const }, left: (i % 2) * S, top: Math.floor(i / 2) * S }));
  await sharp({ create: { width: S * 2, height: S * 2, channels: 3, background: '#fff' } }).composite(parts).png().toFile(file);
}
