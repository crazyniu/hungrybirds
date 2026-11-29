// 火箭（第 14 关）：奶油色箭身两道蓝箍、前后各一扇舷窗，红鼻锥红尾翼，灰喷口喷着橙黄的火；里面是青的、紫的舱。
import { Canvas3, lathe } from '../shape';

const C = 8;

export function rocket(): Canvas3 {
  const c = new Canvas3([16, 21, 16]);
  // 火焰
  c.fill(lathe(C, C, 0, [1.6, 2.6, 3.2]), 'orange');
  c.paint(lathe(C, C, 0, [1.1, 1.6, 2.2]), 'yellow');
  // 喷口
  c.fill(lathe(C, C, 3, [3.2]), 'gray');
  // 箭身、鼻锥
  c.fill(lathe(C, C, 4, [3.7, 4.2, 4.6, 4.6, 4.6, 4.6, 4.6, 4.2, 4.2]), 'cream');
  c.fill(lathe(C, C, 13, [3.7, 3.2, 2.6, 2.2, 1.6, 1.1]), 'red');
  c.layer((n, was, _x, y) => {
    if (y < 4 || n === 0) return was;
    if (n === 1) return y < 7 ? 'purple' : y < 10 ? 'teal' : y < 13 ? 'purple' : 'yellow';
    return y < 9 ? 'orange' : y < 13 ? 'sky' : 'orange';
  });
  // 箍
  c.paint((_x, y) => (y > 6 && y < 7) || (y > 11 && y < 12), (_x, _y, _z, was) => (was === 'cream' ? 'blue' : was));
  // 舷窗：前后各一扇
  for (const face of ['front', 'back'] as const) c.decal(face, C - 2, 7, ['.gg.', 'gssg', 'gssg', '.gg.'], { g: 'gray', s: 'sky' });
  // 尾翼：四片，一格厚两格
  const fin = (u: number, w: number, y: number): boolean => Math.abs(w) < 1 && u > 2 && u < 7.2 && y > 1.5 + Math.max(0, 6 - u) && y < 12.4 - u * 1.1;
  c.fill((x, y, z) => fin(Math.abs(x - C), z - C, y) && Math.hypot(x - C, z - C) > 3.6, 'red');
  c.fill((x, y, z) => fin(Math.abs(z - C), x - C, y) && Math.hypot(x - C, z - C) > 3.6, 'red');
  return c;
}
