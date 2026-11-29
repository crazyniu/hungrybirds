// 茶壶（第 12 关）：青色圆壶两圈薄荷绿的腰带，正反两面各一朵粉花，紫盖红钮，左边壶嘴右边把手，垫着褐色茶托；壶里是茶。
import { Canvas3, lathe, sphere } from '../shape';

const X = 9;
const Z = 6;

export function teapot(): Canvas3 {
  const c = new Canvas3([19, 15, 12]);
  // 茶托
  c.fill((x, y, z) => y < 1 && Math.hypot(x - X, z - Z) <= 5.1, (x, _y, z) => (Math.hypot(x + 0.5 - X, z + 0.5 - Z) < 2.3 ? 'cream' : 'brown'));
  // 壶身
  c.fill(lathe(X, Z, 1, [3.2, 4.2, 4.6, 5.1, 5.1, 4.6, 4.2, 3.2]), 'teal');
  c.layer((n, was, _x, y) => (was !== 'teal' ? was : n === 1 ? (y > 4 ? 'cream' : 'lilac') : n >= 2 ? (y > 4 ? 'orange' : 'brown') : was));
  for (const y0 of [3, 6]) c.paint((_x, y) => y > y0 && y < y0 + 1, (_x, _y, _z, was) => (was === 'teal' ? 'mint' : was));
  // 花：前后各一朵
  for (const face of ['front', 'back'] as const) c.decal(face, X - 3, 2, ['..pp..', '.pppp.', 'pprrpp', 'pprrpp', '.pppp.', '..pp..'], { p: 'pink', r: 'red' });
  // 盖
  c.fill(lathe(X, Z, 9, [3.2, 2.3]), 'lilac');
  c.fill((x, y, z) => y > 11 && y < 13 && Math.abs(x - X) < 1 && Math.abs(z - Z) < 1, 'red');
  c.fill(sphere(X, 13, Z, 1.3), 'red');
  // 壶嘴（左）：一级一级往上、往外
  for (const z of [5, 6])
    for (const [x, y] of [[4, 3], [3, 3], [3, 4], [2, 4], [4, 4], [2, 5], [3, 5], [1, 5], [1, 6], [2, 6], [1, 7], [0, 7], [0, 8], [1, 8]]) c.set(x, y, z, y >= 8 ? 'mint' : 'teal');
  // 把手（右）
  for (const z of [5, 6])
    for (const [x, y] of [[14, 7], [15, 7], [16, 7], [16, 6], [17, 6], [17, 5], [17, 4], [16, 4], [16, 3], [15, 3], [14, 3], [17, 7], [17, 3]]) c.set(x, y, z, 'lilac');
  return c;
}
