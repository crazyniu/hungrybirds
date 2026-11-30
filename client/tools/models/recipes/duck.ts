// 小黄鸭（第 4 关）：黄身子、红嘴红翅膀、蓝的大眼睛、蓝水波底座一圈白浪花，肚子里是白的、最里面是红的。
import { Canvas3, ellipsoid, sphere } from '../shape';

const X = 6.5;

export function duck(): Canvas3 {
  const c = new Canvas3([13, 17, 18]);
  // 身子（头朝 +z）、翘起来的尾巴
  c.fill(ellipsoid(X, 4, 7.6, 4.9, 3.5, 6.2), 'yellow');
  c.fill(ellipsoid(X, 6.4, 2.4, 2.1, 2.1, 1.9), 'yellow');
  // 头
  c.fill(sphere(X, 10.7, 10, 4.6), 'yellow');
  c.layer((n, was) => (was !== 'yellow' || n === 0 ? was : n <= 2 ? 'white' : 'red'));
  // 水波底座垫在身子底下（肚皮那一层还是黄的），最外面一圈是白浪花
  const r = (x: number, z: number): number => Math.hypot((x + 0.5 - X) / 6.2, (z + 0.5 - 7.5) / 7.2);
  c.fill((x, y, z) => y < 1 && ((x - X) / 6.2) ** 2 + ((z - 7.5) / 7.2) ** 2 <= 1, (x, _y, z) => (r(x, z) > 0.84 ? 'white' : 'blue'));
  // 翅膀鼓出来一点
  for (const s of [-1, 1]) c.fill(ellipsoid(X + s * 4.8, 4.8, 6.4, 1.3, 1.9, 3.2), 'red');
  // 眼睛：大大的两块
  c.stamp('front', (u, v) => (Math.hypot(Math.abs(u - X) - 2.5, v - 11.5) < 1.25 ? 'blue' : undefined), ['yellow']);
  // 嘴：下边宽、上边窄
  c.fill(ellipsoid(X, 9, 14.6, 2.6, 1, 2.6), 'red');
  c.fill(ellipsoid(X, 9.8, 14.2, 1.6, 0.9, 1.8), 'red');
  return c;
}
