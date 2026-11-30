// 蘑菇（第 2 关，docs/01 2.2）：教转模型。正面是红伞、奶油色斑点和柄；背面的斑点是黄的、左边贴着一片绿叶、底面是一圈褐色的泥，
// 这三样开局的朝向都看不见，各对应一个预放的家。
import { Canvas3, Inside, lathe, sphere } from '../shape';

const C = 5;

export function mushroom(): Canvas3 {
  const c = new Canvas3([10, 10, 10]);
  c.fill(lathe(C, C, 0, [3.2, 2.6, 2.1, 2.1]), 'cream');
  c.fill(lathe(C, C, 4, [4.6, 4.8, 4.4, 3.7, 2.6]), 'red');
  // 伞下面凹进去
  c.carve((x, y, z) => y < 5 && y > 4 && Math.hypot(x - C, z - C) > 2.2 && Math.hypot(x - C, z - C) < 3.7);
  // 伞肉
  c.layer((n, was) => (n >= 1 && was === 'red' ? 'cream' : was));
  // 正面、右面和顶上的斑点：2×2 一块
  const spot = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, col: string): void => {
    c.paint((x, y, z) => x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1, (_x, _y, _z, was) => (was === 'red' ? col : was));
  };
  spot(4, 5, 8, 6, 7, 10, 'cream');
  spot(1, 4, 7, 3, 6, 9, 'cream');
  spot(7, 6, 6, 10, 8, 8, 'cream');
  spot(8, 4, 3, 10, 6, 5, 'cream');
  spot(4, 8, 4, 6, 9, 6, 'cream');
  spot(2, 7, 5, 4, 8, 8, 'cream');
  // 背面的斑点（连里面一层）、左后边一片叶子：只改「右、上、前三面都挡着」的格子，开局的朝向就看不见
  const tucked = (x: number, y: number, z: number): boolean => c.get(x + 1, y, z) !== undefined && c.get(x, y + 1, z) !== undefined && c.get(x, y, z + 1) !== undefined;
  const hide = (s: Inside, col: string): void => {
    const list: [number, number, number][] = [];
    c.each((x, y, z) => {
      if (s(x + 0.5, y + 0.5, z + 0.5) && c.get(x, y, z) !== undefined && tucked(x, y, z)) list.push([x, y, z]);
    });
    for (const [x, y, z] of list) c.set(x, y, z, col);
  };
  hide(sphere(5, 5, 0.4, 2.9), 'yellow');
  hide(sphere(0.6, 5.4, 4, 2.8), 'green');
  // 底面的泥
  c.paint((x, y, z) => y < 1 && Math.hypot(x - C, z - C) < 2.3, 'brown');
  return c;
}
