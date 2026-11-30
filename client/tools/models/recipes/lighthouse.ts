// 灯塔（第 10 关）：红白相间的塔身、黄灯、红顶，立在礁石上，四周是海；
// 礁石里是褐的，塔里一圈紫、一圈橙、一根黄芯，都被外面完全包住。
import { Canvas3, cylinder, spin } from '../shape';

const C = 8.5;

export function lighthouse(): Canvas3 {
  const c = new Canvas3([17, 23, 17]);
  // 海：一圈深一圈浅
  c.fill((x, y, z) => y < 1 && Math.hypot(x - C, z - C) <= 8.3, (x, _y, z) => (Math.floor(Math.hypot(x + 0.5 - C, z + 0.5 - C)) % 3 === 2 ? 'sky' : 'blue'));
  // 礁石：里面是褐的
  c.fill(spin(C, C, [[1, 6.6], [4, 5.2]]), 'gray');
  c.paint(spin(C, C, [[0.9, 5.4], [4, 4.2]]), 'brown');
  // 塔身：每三层换一色；里面一圈紫、一圈橙、芯是黄的
  const body = (d: number, y0 = 4): ((x: number, y: number, z: number) => boolean) => spin(C, C, [[y0, 4.8 - d], [15, 3.9 - d]]);
  c.fill(body(0), (_x, y) => (Math.floor((y - 4) / 3) % 2 ? 'cream' : 'red'));
  c.paint(body(1.05), 'purple');
  c.paint(body(2.1, 3), 'orange');
  c.paint(body(3.1, 2), 'yellow');
  // 门、窗
  c.stamp('front', (u, v) => (Math.abs(u - C) < 1.6 && v > 4 && v < 7.6 && Math.hypot(u - C, Math.max(0, v - 6)) < 1.7 ? 'blue' : undefined));
  c.stamp('front', (u, v) => (Math.abs(u - C) < 0.6 && Math.abs(v - 11) < 1.1 ? 'blue' : undefined));
  c.stamp('back', (u, v) => (Math.abs(u - C) < 0.6 && (Math.abs(v - 8) < 1.1 || Math.abs(v - 13) < 1.1) ? 'blue' : undefined));
  // 走廊、灯室、顶
  c.fill(cylinder(C, C, 15, 16, 5.2), 'gray');
  c.paint(cylinder(C, C, 15, 16, 2.6), 'brown');
  c.fill(cylinder(C, C, 16, 19, 3.2), 'yellow');
  c.paint(cylinder(C, C, 15.9, 19, 1.7), 'orange');
  c.fill(spin(C, C, [[19, 4.4], [20, 4], [22.4, 1]]), 'red');
  return c;
}
