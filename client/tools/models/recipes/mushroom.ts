// 蘑菇（第 2 关，docs/01 2.2）：教转模型。正面是红伞、奶油色斑点和柄；背面的斑点是黄的、左边贴着一片绿叶、底面是一圈褐色的泥，
// 这三样开局的朝向都看不见，各对应排在队列最前面的一栋。
import { Canvas3, Inside, ellipsoid, sphere, spin } from '../shape';

const C = 7;

export function mushroom(): Canvas3 {
  const c = new Canvas3([14, 13, 14]);
  c.fill(spin(C, C, [[0, 4.4], [1.5, 3.7], [5.5, 3.2]]), 'cream');
  const cap = ellipsoid(C, 5, C, 6.8, 7, 6.8);
  c.fill((x, y, z) => y > 5 && cap(x, y, z), 'red');
  // 伞下面凹进去
  c.carve((x, y, z) => y > 5 && y < 6 && Math.hypot(x - C, z - C) > 3.4 && Math.hypot(x - C, z - C) < 5.6);
  // 伞肉
  c.layer((n, was) => (n >= 1 && was === 'red' ? 'cream' : was));
  // 正面、右面和顶上的斑点
  for (const [x, y, z, r] of [[7, 8.2, 13.4, 1.9], [2.2, 8, 11, 1.8], [11.6, 9.6, 9.8, 1.9], [13, 7.2, 4.6, 1.7], [7, 12.4, 6.6, 1.9], [3.6, 11, 7.6, 1.7], [9.4, 11.8, 3.2, 1.6]] as const)
    c.paint(sphere(x, y, z, r), (_x, _y, _z, was) => (was === 'red' ? 'cream' : was));
  // 背面的斑点（连里面一层）、左后边一片叶子：只改「右、上、前三面都挡着」的格子，开局的朝向就看不见
  const tucked = (x: number, y: number, z: number): boolean => c.get(x + 1, y, z) !== undefined && c.get(x, y + 1, z) !== undefined && c.get(x, y, z + 1) !== undefined;
  const hide = (s: Inside, col: string): void => {
    const list: [number, number, number][] = [];
    c.each((x, y, z) => {
      if (s(x + 0.5, y + 0.5, z + 0.5) && c.get(x, y, z) !== undefined && tucked(x, y, z)) list.push([x, y, z]);
    });
    for (const [x, y, z] of list) c.set(x, y, z, col);
  };
  hide(sphere(7, 7, 0.4, 3.7), 'yellow');
  hide(sphere(0.6, 7, 5.6, 3.5), 'green');
  // 底面的泥
  c.paint((x, y, z) => y < 1 && Math.hypot(x - C, z - C) < 3.4, 'brown');
  return c;
}
