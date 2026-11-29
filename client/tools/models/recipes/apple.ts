// 苹果（第 1 关，docs/01 2.2）：红苹果，顶上有柄窝、一根柄、左右两片叶子；里面是黄的果肉，底上一小圈和正面一块反光也是黄的。
// 六个方向看都有两种以上颜色：前后左右看得到红和绿叶，顶上看得到红、绿，底下看得到红和黄。
import { Canvas3, ellipsoid, sphere } from '../shape';

/** 每一层（从下往上）的半径：上宽下窄 */
const PROFILE = [2.1, 3.25, 3.9, 4.2, 4.2, 3.9, 3.0];
const C = 4.5;

export function apple(): Canvas3 {
  const c = new Canvas3([9, 11, 9]);
  c.fill((x, y, z) => y < PROFILE.length && Math.hypot(x - C, z - C) <= PROFILE[Math.floor(y)], 'red');
  // 柄窝
  c.carve((x, y, z) => y > 6 && Math.hypot(x - C, z - C) <= 1.2);
  // 里层是果肉
  c.layer((n, was) => (n >= 1 ? 'yellow' : was));
  // 底上一小圈
  c.paint(sphere(C, -0.2, C, 1.8), 'yellow');
  // 正面左上一块反光
  c.paint(ellipsoid(2.6, 5, 8, 1.1, 1.1, 1.6), 'yellow');
  // 柄
  c.fill((x, y, z) => Math.floor(x) === 4 && Math.floor(z) === 4 && y > 5.9 && y < 9, 'green');
  // 两片叶子：往右前、往左后各一片，扁的
  for (const [x, z] of [[5, 4], [6, 4], [6, 5], [7, 5], [7, 4], [8, 5], [5, 5], [6, 3], [7, 6], [8, 6], [5, 3]]) c.set(x, 8, z, 'green');
  for (const [x, z] of [[3, 4], [2, 4], [2, 3], [1, 3], [1, 4], [0, 3], [3, 3], [2, 5], [1, 2], [0, 2], [3, 5]]) c.set(x, 8, z, 'green');
  return c;
}
