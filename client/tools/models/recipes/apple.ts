// 苹果（第 1 关，docs/01 2.2）：红苹果，顶上有柄窝、一根歪一点的柄、一片斜着长的叶子；里面是黄的果肉，底上一小圈和正面一块反光也是黄的。
// 六个方向看都有两种以上颜色：前后左右看得到红和绿叶，顶上看得到红、绿，底下看得到红和黄。
import { Canvas3, sphere, spin } from '../shape';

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
  // 柄：往上往左歪一格
  c.fill((x, y, z) => Math.abs(z - C) < 0.6 && ((Math.abs(x - C) < 0.6 && y > 7 && y < 11) || (Math.abs(x - C + 1) < 0.6 && y > 10 && y < 13)), 'green');
  // 一片大叶子：从柄边往右上斜着长，两头尖
  const tilt = Math.PI / 6;
  c.fill((x, y, z) => {
    const u = (x - C - 3.1) * Math.cos(tilt) + (y - 11) * Math.sin(tilt);
    const v = (y - 11) * Math.cos(tilt) - (x - C - 3.1) * Math.sin(tilt);
    return Math.abs(v) < 0.9 && Math.abs(z - C) < 1.9 * (1 - (u / 3.2) ** 2);
  }, 'green');
  return c;
}
