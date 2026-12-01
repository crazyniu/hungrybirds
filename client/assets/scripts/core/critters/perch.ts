// 小鸟落在目标的哪一面（纯逻辑，docs/04 10.4）：看得见、最朝着镜头的那一面，抓着它飞走。
import { FACES, Vec3, Voxels, faceSeen } from './voxels';

/** 抓哪一块、从哪一面抓：面的中心、法线（格子坐标） */
export interface Perch {
  b: number;
  f: number;
  at: Vec3;
  n: Vec3;
}

/** 面中心（格子坐标） */
function center(v: Voxels, b: number, f: number): Vec3 {
  const n = FACES[f];
  return [v.x[b] + 0.5 + n[0] * 0.5, v.y[b] + 0.5 + n[1] * 0.5, v.z[b] + 0.5 + n[2] * 0.5];
}

/** 这一面朝镜头的程度（法线和视线夹角的余弦） */
export function facing(v: Voxels, b: number, f: number, eye: Vec3): number {
  const c = center(v, b, f);
  const n = FACES[f];
  const dx = eye[0] - c[0];
  const dy = eye[1] - c[1];
  const dz = eye[2] - c[2];
  return (n[0] * dx + n[1] * dy + n[2] * dz) / (Math.hypot(dx, dy, dz) || 1);
}

/** 目标的哪一面：贴着外面、看得见、最朝着镜头的那一面；都看不见就贴着外面、最朝着镜头的；−1 = 没有一面露着 */
export function bestFace(v: Voxels, grid: Int16Array, outside: Uint8Array, b: number, eye: Vec3): number {
  let best = -1;
  let score = -Infinity;
  for (let f = 0; f < 6; f++) {
    if (!outside[v.cellOf[b] + v.step[f]]) continue;
    const k = facing(v, b, f, eye);
    const s = k + (k > 0 && faceSeen(v, grid, b, f, eye) ? 2 : 0);
    if (s > score) {
      score = s;
      best = f;
    }
  }
  return best;
}

export function perchOf(v: Voxels, grid: Int16Array, outside: Uint8Array, b: number, eye: Vec3): Perch {
  const f = Math.max(0, bestFace(v, grid, outside, b, eye));
  const n = FACES[f];
  return { b, f, at: center(v, b, f), n: [n[0], n[1], n[2]] };
}
