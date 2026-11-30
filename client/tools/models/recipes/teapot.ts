// 茶壶（第 12 关）：天蓝圆壶两圈白腰带，正反两面各一朵红花、黄花心，紫盖红钮，左边壶嘴右边紫把手，垫着黄茶托；壶里是绿茶。
import { Canvas3, sphere, spin, tube } from '../shape';

const X = 11.5;
const Z = 7.5;

export function teapot(): Canvas3 {
  const c = new Canvas3([23, 18, 15]);
  // 茶托
  c.fill((x, y, z) => y < 1 && Math.hypot(x - X, z - Z) <= 6.6, (x, _y, z) => (Math.hypot(x + 0.5 - X, z + 0.5 - Z) < 3 ? 'white' : 'yellow'));
  // 壶身
  c.fill(spin(X, Z, [[1, 4], [3, 5.8], [5.6, 6.5], [8.6, 5.9], [11, 4.3]]), 'sky');
  c.layer((n, was, _x, y) => {
    if (was !== 'sky' || n === 0) return was;
    if (n === 1) return y > 5 ? 'white' : 'purple';
    if (n <= 3) return y > 5 ? 'yellow' : 'green';
    return 'red';
  });
  for (const y0 of [3, 8]) c.paint((_x, y) => y > y0 && y < y0 + 1, (_x, _y, _z, was) => (was === 'sky' ? 'white' : was));
  // 花：前后各一朵
  for (const face of ['front', 'back'] as const)
    c.stamp(face, (u, v) => {
      const dx = u - X;
      const dy = v - 6;
      if (Math.hypot(dx, dy) < 1.2) return 'yellow';
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * Math.PI) / 5 + Math.PI / 2;
        if (Math.hypot(dx - Math.cos(a) * 2.1, dy - Math.sin(a) * 2.1) < 1.35) return 'red';
      }
      return undefined;
    }, ['sky', 'white']);
  // 盖
  c.fill(spin(X, Z, [[11, 4.2], [12, 3.4], [13, 2]]), 'purple');
  c.fill(sphere(X, 14.6, Z, 1.8), 'red');
  // 壶嘴（左）：一级一级往上、往外
  c.fill(tube([[X - 5.4, 4.4, Z], [X - 8, 6.4, Z], [X - 9.2, 10, Z]], 1.5), (_x, y) => (y >= 10 ? 'white' : 'sky'));
  // 把手（右）
  c.fill(tube([[X + 5, 9.2, Z], [X + 8.4, 9.2, Z], [X + 9.8, 7, Z], [X + 8.8, 4.4, Z], [X + 5.6, 3.6, Z]], 1.2), 'purple');
  return c;
}
