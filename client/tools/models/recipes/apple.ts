// 苹果（第 1 关，docs/01 2.2）：红苹果，顶上有柄窝、一根柄、一大一小两片叶子；里面是黄的果肉，底上一小圈和正面一块反光也是黄的。
// 六个方向看都有两种以上颜色：前后左右看得到红和绿叶，顶上看得到红、绿，底下看得到红和黄。
import { Canvas3, ellipsoid, sphere, spin } from '../shape';

const C = 5.5;

export function apple(): Canvas3 {
  const c = new Canvas3([11, 14, 11]);
  c.fill(spin(C, C, [[0, 2.7], [1, 4.1], [2.5, 5.1], [5, 5.5], [7, 5.1], [8.4, 4.1], [9, 3.2]]), 'red');
  // 柄窝
  c.carve(sphere(C, 9.8, C, 2));
  // 里层是果肉
  c.layer((n, was) => (n >= 1 ? 'yellow' : was));
  // 底上一小圈
  c.paint(sphere(C, -0.4, C, 2.2), 'yellow');
  // 正面左上一块反光
  c.stamp('front', (u, v) => (((u - 3) / 1.1) ** 2 + ((v - 6) / 1.8) ** 2 <= 1 ? 'yellow' : undefined), ['red']);
  // 柄
  c.fill((x, y, z) => Math.abs(x - C) < 0.6 && Math.abs(z - C) < 0.6 && y > 7 && y < 12, 'green');
  // 右边一片大叶子、左边一片小的
  c.fill(ellipsoid(C + 2.5, 11.4, C, 2.6, 1.2, 1.2), 'green');
  c.fill(ellipsoid(C + 4, 12.3, C, 1.2, 1.1, 0.9), 'green');
  c.fill(ellipsoid(C - 1.7, 10.8, C, 1.6, 0.9, 0.9), 'green');
  return c;
}
