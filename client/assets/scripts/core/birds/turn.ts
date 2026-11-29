// 转动（纯逻辑）：模型的朝向用 3×3 旋转矩阵（按行存），竖轴、横轴都是屏幕的；镜头在模型坐标系里的位置由它反算。
import type { Vec3 } from './voxels';

export type Mat3 = readonly number[];

export const IDENTITY: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

export function mul(a: Mat3, b: Mat3): Mat3 {
  const o: number[] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]);
  return o;
}

/** 绕屏幕竖轴（y）转：正 = 正面往右走 */
export function yaw(deg: number): Mat3 {
  const a = (deg * Math.PI) / 180;
  return [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
}

/** 绕屏幕横轴（x）转：正 = 正面往下走、露出顶面 */
export function tip(deg: number): Mat3 {
  const a = (deg * Math.PI) / 180;
  return [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
}

/** 关卡的开局朝向（level.view）：pitch 负 = 顶面朝镜头倾 */
export function startTurn(v: { yaw: number; pitch: number }): Mat3 {
  return mul(tip(-v.pitch), yaw(v.yaw));
}

/** 手指拖 (dx, dy) 设计像素以后的朝向（y 向上）：横拖绕竖轴、竖拖绕横轴 */
export function drag(m: Mat3, dx: number, dy: number, perX: number, perY: number): Mat3 {
  return mul(mul(tip(-dy * perY), yaw(dx * perX)), m);
}

/** 镜头在模型格子坐标系里的位置：镜头在模型正前方 dist 格（屏幕坐标 (ox, oy) 是镜头相对模型中心偏多少格） */
export function eyeOf(m: Mat3, center: Vec3, dist: number, ox = 0, oy = 0): Vec3 {
  return [
    center[0] + m[0] * ox + m[3] * oy + m[6] * dist,
    center[1] + m[1] * ox + m[4] * oy + m[7] * dist,
    center[2] + m[2] * ox + m[5] * oy + m[8] * dist,
  ];
}

/** 四个拖动方向 */
export type DragDir = 'left' | 'right' | 'up' | 'down';

export const DIRS: readonly DragDir[] = ['right', 'left', 'up', 'down'];

/** 往 dir 拖、转过 deg 度以后的朝向 */
export function turned(m: Mat3, dir: DragDir, deg: number): Mat3 {
  if (dir === 'right') return mul(yaw(deg), m);
  if (dir === 'left') return mul(yaw(-deg), m);
  if (dir === 'up') return mul(tip(-deg), m);
  return mul(tip(deg), m);
}
