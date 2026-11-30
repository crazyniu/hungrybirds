// 企鹅（第 9 关）：蓝背白肚、白脸粉腮、橙嘴橙脚，绿粉条的围巾，站在白浮冰上；里面是粉的、绿的、橙的。
import { Canvas3, ellipsoid, sphere } from '../shape';

const C = 7.5;

export function penguin(): Canvas3 {
  const c = new Canvas3([15, 19, 15]);
  // 浮冰
  c.fill((x, y, z) => y < 2 && Math.hypot(x - C, z - C) <= (y < 1 ? 6.6 : 6), (x, y, z) => (y < 1 && Math.hypot(x + 0.5 - C, z + 0.5 - C) >= 3 ? 'blue' : 'white'));
  // 身子、头
  c.fill(ellipsoid(C, 7.3, C, 5.4, 5.9, 4.9), 'blue');
  c.fill(sphere(C, 13.9, C, 4.6), 'blue');
  c.layer((n, was, _x, y) => {
    if (was !== 'blue' || n === 0) return was;
    if (n === 1) return y > 10 ? 'pink' : 'green';
    if (n <= 3) return y > 10 ? 'green' : 'pink';
    return 'orange';
  });
  // 肚皮
  c.stamp('front', (u, v) => (((u - C) / 3.6) ** 2 + ((v - 6.8) / 4.2) ** 2 <= 1 ? 'white' : undefined), ['blue']);
  // 脸：白脸、两只眼睛、粉腮
  c.stamp('front', (u, v) => (Math.hypot(Math.abs(u - C) - 1.7, v - 14.6) < 2 || ((u - C) / 3.4) ** 2 + ((v - 13) / 1.9) ** 2 <= 1 ? 'white' : undefined), ['blue']);
  c.stamp('front', (u, v) => (Math.abs(Math.abs(u - C) - 2) < 0.6 && Math.abs(v - 14.5) < 1.1 ? 'blue' : Math.abs(Math.abs(u - C) - 3) < 0.6 && Math.abs(v - 12.5) < 0.6 ? 'pink' : undefined), ['white']);
  // 嘴
  c.fill(ellipsoid(C, 12.9, C + 4.6, 1.6, 0.9, 2), 'orange');
  // 围巾：一圈，前面垂下一截
  c.fill((x, y, z) => y > 10 && y < 12 && Math.hypot(x - C, z - C) <= 4.9, (x, _y, z) => (Math.floor(((Math.atan2(z + 0.5 - C, x + 0.5 - C) + Math.PI) / (2 * Math.PI)) * 18) % 3 === 0 ? 'pink' : 'green'));
  c.fill((x, y, z) => x > C + 1.4 && x < C + 3.6 && y > 6 && y < 11 && z > 11 && z < 14, (_x, y) => (y === 7 ? 'pink' : 'green'));
  // 翅膀
  for (const s of [-1, 1]) c.fill(ellipsoid(C + s * 5.5, 7.6, C, 1.3, 3.2, 2.2), 'blue');
  // 脚
  for (const s of [-1, 1]) c.fill(ellipsoid(C + s * 2.4, 2.5, C + 4, 1.7, 0.9, 2.6), 'orange');
  return c;
}
