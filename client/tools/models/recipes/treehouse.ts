// 大树屋（第 20 关）：黄的粗树干托着三团树冠，树杈平台上一间天蓝墙红顶的小屋，紫门白窗、树冠上的粉果子，脚下草地和小白花；
// 树冠、树干、屋里都一层一层换颜色。
import { Canvas3, ellipsoid, spin } from '../shape';

const C = 9;

export function treehouse(): Canvas3 {
  const c = new Canvas3([18, 23, 18]);
  // 草地
  c.fill((x, y, z) => y < 1 && Math.hypot(x - C, z - C) <= 7.8, (x, _y, z) => (Math.hypot(x + 0.5 - C, z + 0.5 - C) < 3.2 ? 'yellow' : (x + z * 2) % 5 === 0 ? 'white' : 'green'));
  // 树干：根部散开
  c.fill(spin(C, C, [[1, 5], [2.5, 3.8], [8, 3.4]]), 'yellow');
  c.layer((n, was, _x, y) => (was === 'yellow' && y > 0 && n >= 1 ? (n === 1 ? 'purple' : 'white') : was));
  // 平台
  c.fill((x, y, z) => y > 8 && y < 9 && Math.abs(x - C) < 7 && Math.abs(z - C) < 6, (x, _y, z) => (Math.abs(x + 0.5 - C) > 6 || Math.abs(z + 0.5 - C) > 5 || x % 3 === 0 ? 'white' : 'yellow'));
  // 小屋：墙、屋里
  c.fill((x, y, z) => y > 9 && y < 14 && Math.abs(x - C) < 5 && Math.abs(z - C) < 4, 'sky');
  c.paint((x, y, z) => y > 9 && y < 14 && Math.abs(x - C) < 4 && Math.abs(z - C) < 3, (x, y, z) => (Math.abs(x + 0.5 - C) < 3 && Math.abs(z + 0.5 - C) < 2 ? 'red' : y < 11 ? 'purple' : 'white'));
  // 屋顶
  for (let k = 0; k < 4; k++) c.fill((x, y, z) => y > 14 + k && y < 15 + k && Math.abs(x - C) < 6 - k * 1.5 && Math.abs(z - C) < 5.2, 'red');
  // 门、窗
  c.stamp('front', (u, v) => (Math.abs(u - C) < 1.2 && v > 9 && v < 12.4 ? 'purple' : Math.abs(Math.abs(u - C) - 3) < 1.1 && v > 10.5 && v < 12.6 ? 'white' : undefined), ['sky']);
  for (const face of ['left', 'right'] as const) c.stamp(face, (u, v) => (Math.abs(u - C) < 1.2 && v > 10.5 && v < 12.6 ? 'white' : undefined), ['sky']);
  // 树冠：三团
  c.fill(ellipsoid(C - 4.4, 16.4, C - 2.6, 4.2, 3.9, 4.4), 'green');
  c.fill(ellipsoid(C + 4.8, 16, C - 2.4, 3.9, 3.8, 4.2), 'green');
  c.fill(ellipsoid(C, 18.8, C - 2, 5.2, 4, 4.8), 'green');
  c.layer((n, was) => (was !== 'green' || n === 0 ? was : n === 1 ? 'white' : n === 2 ? 'pink' : 'purple'));
  // 果子
  const fruit = (list: [number, number][]) => (u: number, v: number): string | undefined => (list.some(([a, b]) => Math.hypot(u - a, v - b) < 1.2) ? 'pink' : undefined);
  c.stamp('front', fruit([[3, 17], [8, 20], [11, 18], [14.4, 17], [6, 15.6]]), ['green']);
  c.stamp('back', fruit([[3.4, 16], [7, 19], [11, 20], [14.4, 16], [10, 16]]), ['green']);
  c.stamp('top', fruit([[4, 5], [9, 8], [12, 4], [14, 8], [8, 4]]), ['green']);
  return c;
}
