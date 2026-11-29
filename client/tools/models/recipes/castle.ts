// 城堡（第 16 关）：四角圆塔红紫尖顶、中间主楼、奶油色城墙带垛口、褐色城门、天蓝的窗、红旗，立在草地上；
// 城墙里是橙的、塔芯是黄的、主楼里是紫的，都被完全包住。
import { Canvas3, cylinder, lathe } from '../shape';

const C = 7;

export function castle(): Canvas3 {
  const c = new Canvas3([14, 17, 14]);
  const ring = (x: number, z: number): number => Math.max(Math.abs(x + 0.5 - C), Math.abs(z + 0.5 - C));
  // 草地
  c.fill((x, y, z) => y < 1 && Math.hypot(x - C, z - C) <= 6.7, (x, _y, z) => (ring(x, z) < 2 ? 'brown' : 'green'));
  // 城墙：外圈奶油色，里面橙色、芯紫色，上面是院子的草
  c.fill((x, y, z) => y > 1 && y < 5 && Math.abs(x - C) < 4 && Math.abs(z - C) < 4, (x, y, z) => (ring(x, z) > 3 ? 'cream' : y === 4 && ring(x, z) > 2 ? 'green' : ring(x, z) > 1.6 ? 'orange' : 'purple'));
  // 垛口
  c.fill((x, y, z) => y > 5 && y < 6 && Math.abs(x - C) < 4 && Math.abs(z - C) < 4 && ring(Math.floor(x), Math.floor(z)) > 3 && (Math.floor(x) + Math.floor(z)) % 2 === 0, 'cream');
  // 主楼、四坡顶
  c.fill((x, y, z) => y > 5 && y < 10 && Math.abs(x - C) < 3 && Math.abs(z - C) < 3 && ring(Math.floor(x), Math.floor(z)) < 2.6, (x, _y, z) => (ring(x, z) > 1.6 ? 'gray' : 'purple'));
  c.fill((x, y, z) => y > 10 && y < 11 && Math.abs(x - C) < 3 && Math.abs(z - C) < 3, 'magenta');
  c.fill((x, y, z) => y > 11 && y < 12 && Math.abs(x - C) < 2 && Math.abs(z - C) < 2, 'magenta');
  c.fill((x, y, z) => y > 12 && y < 13 && Math.abs(x - C) < 1 && Math.abs(z - C) < 1, 'magenta');
  // 四角塔
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const x0 = C + sx * 4;
      const z0 = C + sz * 4;
      c.fill(cylinder(x0, z0, 1, 8, 1.9), (_x, y) => (y === 6 ? 'cream' : 'gray'));
      c.paint(cylinder(x0, z0, 1, 8, 0.9), 'yellow');
      c.fill(lathe(x0, z0, 8, [2.4, 1.6, 0.8]), sx * sz > 0 ? 'red' : 'magenta');
    }
  // 城门、窗
  c.decal('front', C - 2, 1, ['.bb.', 'bbbb', 'bbbb'], { b: 'brown' });
  for (const face of ['front', 'back', 'left', 'right'] as const) c.decal(face, C - 1, 7, ['ss', 'ss'], { s: 'sky' });
  for (const face of ['back', 'left', 'right'] as const) c.decal(face, C - 1, 2, ['ss', 'ss'], { s: 'sky' });
  // 旗
  c.fill((x, y, z) => y > 13 && y < 17 && x > 6 && x < 7 && z > 6 && z < 8, 'brown');
  c.fill((x, y, z) => y > 14 && y < 17 && x > 7 && x < 10 && z > 6 && z < 8 && Math.abs(y - 15.5) < 1.6 - (x - 7) * 0.5, 'red');
  return c;
}
