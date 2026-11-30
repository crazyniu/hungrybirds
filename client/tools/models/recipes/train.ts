// 小火车（第 13 关）：绿锅炉、红驾驶室、蓝顶、黄烟囱、黄排障器，天蓝的枕木上两条白铁轨、白轮子；
// 锅炉里烧着粉的火、黄的芯，驾驶室里是天蓝的，都被完全包住。
import { Canvas3, pipeX, sphere } from '../shape';

const Z = 6.5;

export function train(): Canvas3 {
  const c = new Canvas3([22, 18, 13]);
  // 枕木、铁轨
  c.fill((x, y, z) => y < 1 && x > 1 && x < 21 && Math.abs(z - Z) < 6 && Math.floor(x) % 3 !== 0, 'sky');
  c.fill((x, y, z) => y < 1 && x > 1 && x < 21 && Math.abs(Math.abs(z - Z) - 4) < 0.6, 'white');
  // 底盘、轮子
  c.fill((x, y, z) => y > 1 && y < 3 && x > 4 && x < 18 && Math.abs(z - Z) < 2.6, 'blue');
  c.fill((x, y, z) => y > 3 && y < 5 && x > 3 && x < 19 && Math.abs(z - Z) < 4, 'yellow');
  c.paint((x, y, z) => y > 3 && y < 4 && x > 4 && x < 18 && Math.abs(z - Z) < 3, 'sky');
  for (const cx of [6, 11, 16]) for (const s of [-1, 1]) c.fill((x, y, z) => s * (z - Z) > 3.4 && s * (z - Z) < 5.4 && Math.hypot(x - cx, y - 3) <= 2.1, (x, y) => (Math.hypot(x + 0.5 - cx, y + 0.5 - 3) < 0.9 ? 'red' : 'white'));
  // 锅炉（+x 是车头）
  c.fill(pipeX(8.5, Z, 9, 20, 3.7), 'green');
  c.paint((x) => x > 13 && x < 14, (_x, _y, _z, was) => (was === 'green' ? 'white' : was));
  c.paint(pipeX(8.5, Z, 19, 20, 3.7), (_x, y, z) => (Math.hypot(y + 0.5 - 8.5, z + 0.5 - Z) < 1.8 ? 'yellow' : 'white'));
  c.paint(pipeX(8.5, Z, 9, 19, 2.5), 'pink');
  c.paint(pipeX(8.5, Z, 9, 19, 1.2), 'yellow');
  // 烟囱、汽包
  c.fill((x, y, z) => y > 11 && y < 15 && Math.hypot(x - 17, z - Z) <= 1.6, 'yellow');
  c.fill((x, y, z) => y > 15 && y < 17 && Math.hypot(x - 17, z - Z) <= 2.2, 'red');
  c.fill(sphere(13, 12.2, Z, 1.9), 'pink');
  // 驾驶室
  c.fill((x, y, z) => x > 2 && x < 10 && y > 5 && y < 14 && Math.abs(z - Z) < 4, 'red');
  c.paint((x, y, z) => x > 3 && x < 9 && y > 5 && y < 13 && Math.abs(z - Z) < 3, 'sky');
  for (const face of ['front', 'back'] as const) c.stamp(face, (u, v) => (u > 4 && u < 8 && v > 9 && v < 12 ? 'white' : undefined), ['red']);
  c.stamp('left', (u, v) => (Math.abs(u - Z) < 2 && v > 9 && v < 12 ? 'white' : undefined), ['red']);
  c.fill((x, y, z) => x > 1 && x < 11 && y > 14 && y < 15 && Math.abs(z - Z) < 5, 'blue');
  c.fill((x, y, z) => x > 2 && x < 10 && y > 15 && y < 16 && Math.abs(z - Z) < 4, 'blue');
  // 排障器
  for (let k = 0; k < 3; k++) c.fill((x, y, z) => y > 1 + k && y < 2 + k && x > 18 && x < 22 - k && Math.abs(z - Z) < 4, 'yellow');
  return c;
}
