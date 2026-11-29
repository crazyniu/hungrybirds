// 苹果（第 1 关，docs/01 2.2）：红苹果，顶上有柄窝、一根柄、一大一小两片叶子；里面是黄的果肉，底上一小圈和正面一块反光也是黄的。
// 六个方向看都有两种以上颜色：前后左右看得到红和绿叶，顶上看得到红、绿，底下看得到红和黄。
import { Canvas3, sphere } from '../shape';

/** 每一层（从下往上）的半径 */
const PROFILE = [2.3, 3.1, 3.6, 4.1, 4.1, 3.7, 3.1];
const C = 4;

export function apple(): Canvas3 {
  const c = new Canvas3([8, 11, 8]);
  c.fill((x, y, z) => y < PROFILE.length && Math.hypot(x - C, z - C) <= PROFILE[Math.floor(y)], 'red');
  // 柄窝
  c.carve((x, y, z) => y > 6 && Math.hypot(x - C, z - C) <= 1.2);
  // 里层是果肉
  c.layer((n, was) => (n >= 1 ? 'yellow' : was));
  // 底上一小圈
  c.paint(sphere(C, -0.2, C, 1.6), 'yellow');
  // 正面左上一块反光
  for (const [x, y] of [[1, 5], [1, 4], [2, 5]]) for (const z of [6, 7]) if (c.get(x, y, z) === 'red') c.set(x, y, z, 'yellow');
  // 柄
  for (let y = 6; y < 9; y++) c.set(4, y, 4, 'green');
  // 右边一片大叶子、左边一片小的，都往上翘
  for (const [x, y, z] of [
    [5, 8, 4], [6, 8, 4], [5, 9, 4], [6, 9, 4], [7, 9, 4], [6, 10, 4], [7, 10, 4], [6, 9, 3], [5, 8, 3], [6, 10, 3],
    [3, 8, 4], [3, 9, 4], [2, 9, 4], [2, 9, 5],
  ]) c.set(x, y, z, 'green');
  return c;
}
