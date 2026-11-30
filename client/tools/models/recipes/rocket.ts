// 火箭（第 14 关）：奶油色箭身两道蓝箍、前后各一扇舷窗，红鼻锥红尾翼，灰喷口喷着橙黄的火；里面是青的、紫的、天蓝的舱。
import { Canvas3, spin } from '../shape';

const C = 9;

export function rocket(): Canvas3 {
  const c = new Canvas3([18, 23, 18]);
  // 火焰
  c.fill(spin(C, C, [[0, 1.4], [3, 3.6]]), 'orange');
  c.paint(spin(C, C, [[0, 0.9], [3, 2.4]]), 'yellow');
  // 喷口
  c.fill(spin(C, C, [[3, 3.8], [4, 3.8]]), 'gray');
  // 箭身、鼻锥
  c.fill(spin(C, C, [[4, 4.4], [7, 5.4], [12, 5.2], [15, 4.4]]), 'cream');
  c.fill(spin(C, C, [[15, 4.2], [18, 3.1], [21, 1.6], [22, 1]]), 'red');
  c.layer((n, was, _x, y) => {
    if (y < 4 || n === 0) return was;
    if (n === 1) return y < 8 ? 'purple' : y < 12 ? 'teal' : y < 15 ? 'purple' : 'yellow';
    if (n === 2) return y < 10 ? 'orange' : y < 15 ? 'sky' : 'orange';
    return y < 10 ? 'lime' : 'magenta';
  });
  // 箍
  c.paint((_x, y) => (y > 6 && y < 7) || (y > 13 && y < 14), (_x, _y, _z, was) => (was === 'cream' ? 'blue' : was));
  // 舷窗：前后各一扇
  for (const face of ['front', 'back'] as const) c.stamp(face, (u, v) => (Math.hypot(u - C, v - 10) < 1.6 ? 'sky' : Math.hypot(u - C, v - 10) < 2.6 ? 'gray' : undefined), ['cream']);
  // 尾翼：四片，两格厚
  const fin = (u: number, w: number, y: number): boolean => Math.abs(w) < 1 && u > 3 && u < 8.6 && y > 1.5 + Math.max(0, 7 - u) && y < 13.6 - u * 1.05;
  c.fill((x, y, z) => fin(Math.abs(x - C), z - C, y) && Math.hypot(x - C, z - C) > 4.3, 'red');
  c.fill((x, y, z) => fin(Math.abs(z - C), x - C, y) && Math.hypot(x - C, z - C) > 4.3, 'red');
  return c;
}
