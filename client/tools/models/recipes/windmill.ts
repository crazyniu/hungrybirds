// 风车（第 18 关）：白塔身、红顶、四片蓝叶片（一边一根黄的骨）、红门黄窗，脚下一圈草地开着粉花；塔里是粉砖黄砖、绿的、红的芯。
import { Canvas3, spin } from '../shape';

const C = 9;
const Z = 7.5;

export function windmill(): Canvas3 {
  const c = new Canvas3([18, 22, 16]);
  // 草地、花
  c.fill((x, y, z) => y < 1 && Math.hypot(x - C, z - Z) <= 7.2, (x, _y, z) => (Math.hypot(x + 0.5 - C, z + 0.5 - Z) < 3 ? 'yellow' : 'green'));
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 + 0.3;
    const x = Math.floor(C + Math.cos(a) * 6.4);
    const z = Math.floor(Z + Math.sin(a) * 6.4);
    if (c.get(x, 0, z)) c.set(x, 1, z, 'pink');
    if (c.get(x, 0, z)) c.set(x, 2, z, 'pink');
  }
  // 塔身
  c.fill(spin(C, Z, [[1, 5.6], [13, 4]]), 'white');
  c.layer((n, was, _x, y) => (was !== 'white' ? was : n === 0 ? was : n === 1 ? (y % 4 < 2 ? 'pink' : 'yellow') : n <= 3 ? 'green' : 'red'));
  // 门、窗
  c.stamp('front', (u, v) => (Math.abs(u - C) < 2 && v > 1 && v < 5 && Math.hypot(u - C, Math.max(0, v - 3.4)) < 2 ? 'red' : undefined), ['white']);
  c.stamp('back', (u, v) => (Math.abs(u - C) < 1.1 && (Math.abs(v - 5) < 1.1 || Math.abs(v - 9) < 1.1) ? 'yellow' : undefined), ['white']);
  for (const face of ['left', 'right'] as const) c.stamp(face, (u, v) => (Math.abs(u - Z) < 1.1 && Math.abs(v - 7) < 1.1 ? 'yellow' : undefined), ['white']);
  // 顶
  c.fill(spin(C, Z, [[13, 5], [14, 4.6], [18, 1]]), 'red');
  c.layer((n, was, _x, y) => (was === 'red' && y >= 13 && n >= 1 ? 'pink' : was));
  // 叶片：十字，每片一根骨、旁边两格宽的帆，两格厚
  c.fill((x, y, z) => Math.abs(x - C) < 1 && Math.abs(y - 12) < 1 && z > 10 && z < 14, 'yellow');
  const part = (u: number, w: number): string | undefined => (u < 1 || u > 9 ? undefined : w > -1 && w < 0 ? 'yellow' : w > 0 && w < 2 && u > 2 ? 'blue' : undefined);
  c.each((x, y, z) => {
    if (z < 12 || z > 13) return;
    const dx = x + 0.5 - C;
    const dy = y + 0.5 - 12;
    const col = part(dx, dy) ?? part(-dx, -dy) ?? part(dy, -dx) ?? part(-dy, dx);
    if (col) c.set(x, y, z, col);
  });
  return c;
}
