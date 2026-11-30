// 城堡（第 16 关）：四角粉圆塔红蓝尖顶、中间粉主楼、白城墙带垛口、黄城门、蓝的窗、红旗，立在草地上；
// 城墙里是黄的、红的，塔芯是黄的、主楼里是绿的、白的，都被完全包住。
import { Canvas3, cylinder, spin } from '../shape';

const C = 8.5;

export function castle(): Canvas3 {
  const c = new Canvas3([17, 21, 17]);
  const ring = (x: number, z: number): number => Math.max(Math.abs(x + 0.5 - C), Math.abs(z + 0.5 - C));
  // 草地
  c.fill((x, y, z) => y < 1 && Math.hypot(x - C, z - C) <= 8.3, (x, _y, z) => (ring(x, z) < 2.6 ? 'yellow' : 'green'));
  // 城墙：外圈白，里面黄、芯红，上面是院子的草
  c.fill((x, y, z) => y > 1 && y < 6 && Math.abs(x - C) < 5 && Math.abs(z - C) < 5, (x, y, z) => (ring(x, z) > 4 ? 'white' : y === 5 && ring(x, z) > 3 ? 'green' : ring(x, z) > 2.6 ? 'yellow' : 'red'));
  // 垛口
  c.fill((x, y, z) => y > 6 && y < 7 && Math.abs(x - C) < 5 && Math.abs(z - C) < 5 && ring(Math.floor(x), Math.floor(z)) > 4 && (Math.floor(x) + Math.floor(z)) % 2 === 0, 'white');
  // 主楼、四坡顶
  c.fill((x, y, z) => y > 6 && y < 12 && Math.abs(x - C) < 3.6 && Math.abs(z - C) < 3.6, (x, _y, z) => (ring(x, z) > 2.6 ? 'pink' : ring(x, z) > 1.6 ? 'green' : 'white'));
  for (let k = 0; k < 4; k++) c.fill((x, y, z) => y > 12 + k && y < 13 + k && Math.abs(x - C) < 3.6 - k && Math.abs(z - C) < 3.6 - k, 'blue');
  // 四角塔
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const x0 = C + sx * 5;
      const z0 = C + sz * 5;
      c.fill(cylinder(x0, z0, 1, 10, 2.2), (_x, y) => (y === 7 ? 'white' : 'pink'));
      c.paint(cylinder(x0, z0, 1, 10, 1.1), 'yellow');
      c.fill(spin(x0, z0, [[10, 2.9], [11, 2.4], [14, 0.8]]), sx * sz > 0 ? 'red' : 'blue');
    }
  // 城门、窗
  c.stamp('front', (u, v) => (Math.abs(u - C) < 2.1 && v > 1 && v < 5 && Math.hypot(u - C, Math.max(0, v - 3)) < 2.3 ? 'yellow' : undefined));
  for (const face of ['front', 'back', 'left', 'right'] as const) c.stamp(face, (u, v) => (Math.abs(u - C) < 1.1 && Math.abs(v - 9.5) < 1.1 ? 'blue' : undefined), ['pink']);
  for (const face of ['back', 'left', 'right'] as const) c.stamp(face, (u, v) => (Math.abs(u - C) < 1.1 && Math.abs(v - 3.5) < 1.1 ? 'blue' : undefined), ['white']);
  // 旗
  c.fill((x, y, z) => y > 15 && y < 20 && Math.abs(x - C) < 0.6 && Math.abs(z - C) < 0.6, 'white');
  c.fill((x, y, z) => y > 17 && y < 20 && x > C + 0.5 && x < C + 4 && Math.abs(y - 18.5) < 1.7 - (x - C) * 0.35 && Math.abs(z - C) < 0.6, 'red');
  return c;
}
