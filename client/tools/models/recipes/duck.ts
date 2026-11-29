// 小黄鸭（第 4 关）：黄身子、橙嘴和翅膀、深色大眼睛、天蓝的水波底座，肚子里是奶油色。
import { Canvas3, ellipsoid, sphere } from '../shape';

const X = 5;

export function duck(): Canvas3 {
  const c = new Canvas3([10, 14, 14]);
  // 水波底座：一圈一圈
  c.fill((x, y, z) => y < 1 && ((x - X) / 4.8) ** 2 + ((z - 6) / 5.8) ** 2 <= 1, (x, _y, z) => (Math.hypot(x + 0.5 - X, (z + 0.5 - 6) * 0.85) < 2.2 ? 'cream' : 'sky'));
  // 身子（头朝 +z）、翘起来的尾巴
  c.fill(ellipsoid(X, 3, 6, 3.7, 2.6, 4.9), 'yellow');
  c.fill(ellipsoid(X, 5, 1.8, 1.6, 1.6, 1.4), 'yellow');
  // 头
  c.fill(sphere(X, 8, 8, 3.7), 'yellow');
  c.layer((n, was) => (n >= 1 && was === 'yellow' ? 'cream' : was));
  // 翅膀鼓出来一点
  for (const s of [-1, 1]) c.fill(ellipsoid(X + s * 3.7, 3.6, 5, 1, 1.4, 2.4), 'orange');
  // 眼睛：大大的两块，一点反光
  c.decal('front', 2, 8, ['bb..bb', 'bb..bb'], { b: 'brown' });
  // 嘴：下边宽、上边窄
  c.fill((x, y, z) => Math.abs(x - X) < 2 && y > 6 && y < 7 && z > 10 && z < 14, 'orange');
  c.fill((x, y, z) => Math.abs(x - X) < 1.1 && y > 7 && y < 8 && z > 10 && z < 13, 'orange');
  return c;
}
