// 企鹅（第 9 关）：蓝背白肚、白脸粉腮、橙嘴橙脚，红粉条的围巾，站在浮冰上；里面是灰的、天蓝的。
import { Canvas3, ellipsoid, sphere } from '../shape';

const C = 6;

export function penguin(): Canvas3 {
  const c = new Canvas3([12, 15, 12]);
  // 浮冰
  c.fill((x, y, z) => y < 2 && Math.hypot(x - C, z - C) <= (y < 1 ? 5.1 : 4.6), (x, y, z) => (y < 1 && Math.hypot(x + 0.5 - C, z + 0.5 - C) >= 2.2 ? 'sky' : 'mint'));
  // 身子、头
  c.fill(ellipsoid(C, 6, C, 4.1, 4.4, 3.7), 'blue');
  c.fill(sphere(C, 11, C, 3.7), 'blue');
  c.layer((n, was, _x, y) => (was !== 'blue' || n === 0 ? was : n === 1 ? (y > 8 ? 'sky' : 'gray') : y > 8 ? 'gray' : 'sky'));
  // 肚皮
  c.decal('front', 2, 2, ['..cccc..', '.cccccc.', '.cccccc.', '.cccccc.', '.cccccc.', '..cccc..'], { c: 'cream' });
  // 脸：白脸、两只眼睛、粉腮
  c.decal('front', 2, 9, ['..c..c..', '.cccccc.', '.cbccbc.', '.pccccp.'], { c: 'cream', b: 'blue', p: 'pink' });
  // 嘴
  c.fill((x, y, z) => Math.abs(x - C) < 1.1 && y > 10 && y < 11 && z > 8 && z < 12, 'orange');
  // 围巾：一圈，前面垂下一截
  c.fill((x, y, z) => y > 8 && y < 9 && Math.hypot(x - C, z - C) <= 4.1, (x, _y, z) => (Math.floor((Math.atan2(z + 0.5 - C, x + 0.5 - C) / Math.PI) * 6 + 12) % 3 === 0 ? 'pink' : 'red'));
  c.fill((x, y, z) => x > 7 && x < 9 && y > 5 && y < 9 && z > 9 && z < 11, (_x, y) => (y === 6 ? 'pink' : 'red'));
  // 翅膀
  for (const s of [-1, 1]) c.fill((x, y, z) => s * (x - C) > 3.9 && s * (x - C) < 5 && y > 4 && y < 8 && Math.abs(z - C) < 1.6, 'blue');
  // 脚
  for (const s of [-1, 1]) c.fill((x, y, z) => s * (x - C) > 0.9 && s * (x - C) < 3 && y > 2 && y < 3 && z > 8 && z < 11, 'orange');
  return c;
}
