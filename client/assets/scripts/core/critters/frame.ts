// 取景（docs/04 10.7）：模型放多大、中心摆在多高，转到哪个角度都不出场地。纯几何，规则不看它。
// 绕屏幕竖轴转（横拖）不改大小：按转一整圈扫过的范围算。竖拖把长的一头竖起来、放不下了才缩小，转回来就恢复。
import type { Mat3 } from './turn';
import type { Voxels } from './voxels';

/** 模型能用的那一块（设计像素）：半宽，上、下边（从屏幕正中往上量），镜头离 z = 0 多远 */
export interface Room {
  half: number;
  top: number;
  bottom: number;
  dist: number;
}

/** 一关的取景：一格最多多少像素，模型中心摆在多高 */
export interface Shot {
  px: number;
  y: number;
}

/** 模型的凸角（朝外三个方向都没有块的角），相对包围盒中心，单位格，三个数一个：外轮廓只由它们定 */
export function corners(v: Voxels): Float32Array {
  const out: number[] = [];
  const [cx, cy, cz] = v.center;
  for (let b = 0; b < v.n; b++) {
    const c = v.cellOf[b];
    for (let q = 0; q < 8; q++) {
      const x = q & 1;
      const y = (q >> 1) & 1;
      const z = q >> 2;
      if (v.grid[c + v.step[x ? 0 : 1]] >= 0 || v.grid[c + v.step[y ? 2 : 3]] >= 0 || v.grid[c + v.step[z ? 4 : 5]] >= 0) continue;
      out.push(v.x[b] + x - cx, v.y[b] + y - cy, v.z[b] + z - cz);
    }
  }
  return Float32Array.from(out);
}

/** 从中心往上、往下、往侧面各伸出几格：绕屏幕竖轴转一圈里最多的（算上透视：靠近镜头的往外撑）。spin = 绕模型自己的竖轴转一圈也算上 */
function reach(pts: Float32Array, turn: Mat3, room: Room, spin: boolean): { up: number; down: number; side: number } {
  const [ux, uy, uz] = [turn[3], turn[4], turn[5]];
  const lean = Math.sqrt(Math.max(0, 1 - uy * uy));
  const t = Math.abs(room.top) / room.dist;
  const b = Math.abs(room.bottom) / room.dist;
  let up = 0;
  let down = 0;
  let side = 0;
  for (let i = 0; i < pts.length; i += 3) {
    const x = pts[i];
    const y = pts[i + 1];
    const z = pts[i + 2];
    const l2 = x * x + y * y + z * z;
    const l = Math.sqrt(l2);
    // 这个角有多高：一个值，或者（自己转）一段
    const mid = spin ? y * uy : x * ux + y * uy + z * uz;
    const ext = spin ? lean * Math.hypot(x, z) : 0;
    const within = (h: number): number => Math.max(mid - ext, Math.min(mid + ext, h));
    const out = (h: number): number => Math.sqrt(Math.max(0, l2 - h * h));
    const hi = within(l / Math.sqrt(1 + t * t));
    const lo = within(-l / Math.sqrt(1 + b * b));
    up = Math.max(up, hi + t * out(hi));
    down = Math.max(down, b * out(lo) - lo);
    side = Math.max(side, out(within(0)));
  }
  return { up, down, side };
}

/** 侧面一格最多多少像素时不出左右边 */
function bySide(room: Room, side: number): number {
  return (room.half * room.dist) / Math.hypot(room.dist, room.half) / side;
}

/** 一关的取景：开局的朝向下绕自己的竖轴、屏幕的竖轴随便转都放得下的最大的；上下空得一样多 */
export function shotFor(pts: Float32Array, start: Mat3, room: Room): Shot {
  const r = reach(pts, start, room, true);
  const px = Math.min(bySide(room, r.side), (room.top - room.bottom) / (r.up + r.down));
  return { px, y: (room.top + room.bottom + px * (r.down - r.up)) / 2 };
}

/** 转到 turn 以后的取景：放得下就还是 shot；放不下先上下让，再不够才缩小 */
export function shotAt(pts: Float32Array, turn: Mat3, room: Room, shot: Shot): Shot {
  const r = reach(pts, turn, room, false);
  const px = Math.min(shot.px, bySide(room, r.side), (room.top - room.bottom) / (r.up + r.down));
  return { px, y: Math.max(room.bottom + px * r.down, Math.min(room.top - px * r.up, shot.y)) };
}

/** 一格 px 时，绕屏幕竖轴转一圈里最多往一边伸出多少像素 */
export function halfWidth(pts: Float32Array, turn: Mat3, room: Room, px: number): number {
  return px * reach(pts, turn, room, false).side;
}
