// 小火车（第 13 关）：绿锅炉、红驾驶室、蓝顶、灰烟囱、橙排障器，褐色枕木上两条灰铁轨；
// 锅炉里烧着黄的火，驾驶室里是紫的，都被完全包住。
import { Canvas3, pipeX } from '../shape';

const Z = 5;

export function train(): Canvas3 {
  const c = new Canvas3([18, 16, 10]);
  // 枕木、铁轨
  c.fill((x, y, z) => y < 1 && x > 1 && x < 17 && Math.abs(z - Z) < 5 && Math.floor(x) % 3 !== 0, 'brown');
  c.fill((x, y, z) => y < 1 && x > 1 && x < 17 && (Math.abs(z - 2) < 1 || Math.abs(z - 8) < 1), 'gray');
  // 底盘、轮子
  c.fill((x, y, z) => y > 2 && y < 4 && x > 2 && x < 15 && Math.abs(z - Z) < 3, 'orange');
  c.paint((x, y, z) => y > 2 && y < 3 && x > 3 && x < 14 && Math.abs(z - Z) < 2, 'purple');
  c.fill((x, y, z) => y > 1 && y < 2 && Math.abs(z - Z) < 2 && x > 3 && x < 14, 'brown');
  for (const cx of [4.5, 9, 13]) for (const s of [-1, 1]) c.fill((x, y, z) => s * (z - Z) > 3 && s * (z - Z) < 4 && Math.hypot(x - cx, y - 2.5) <= 1.6, 'gray');
  // 锅炉（+x 是车头）
  c.fill(pipeX(7, Z, 8, 15, 2.9), 'green');
  c.paint((x) => x > 10 && x < 11, (_x, _y, _z, was) => (was === 'green' ? 'cream' : was));
  c.paint(pipeX(7, Z, 14, 15, 2.9), (_x, y, z) => (Math.hypot(y + 0.5 - 7, z + 0.5 - Z) < 1.2 ? 'orange' : 'cream'));
  c.paint(pipeX(7, Z, 8, 14, 1.6), 'yellow');
  // 烟囱
  c.fill((x, y, z) => y > 9 && y < 13 && Math.hypot(x - 13, z - Z) <= 1.2, 'gray');
  c.fill((x, y, z) => y > 12 && y < 14 && Math.hypot(x - 13, z - Z) <= 1.6, 'gray');
  // 驾驶室
  c.fill((x, y, z) => x > 2 && x < 8 && y > 4 && y < 11 && Math.abs(z - Z) < 3, 'red');
  c.paint((x, y, z) => x > 3 && x < 7 && y > 3 && y < 10 && Math.abs(z - Z) < 2, 'purple');
  c.paint((x, y, z) => x > 4 && x < 6 && y > 7 && y < 9 && Math.abs(z - Z) > 2, 'cream');
  c.paint((x, y, z) => x < 3 && y > 7 && y < 9 && Math.abs(z - Z) < 2, 'cream');
  c.fill((x, y, z) => x > 1 && x < 9 && y > 11 && y < 12 && Math.abs(z - Z) < 4, 'blue');
  // 排障器
  for (let k = 0; k < 2; k++) c.fill((x, y, z) => y > 1 + k && y < 2 + k && x > 14 && x < 17 - k && Math.abs(z - Z) < 3, 'orange');
  return c;
}
