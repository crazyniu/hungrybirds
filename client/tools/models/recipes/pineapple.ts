// 菠萝（第 11 关）：黄橙格子的身子，格子里一粒褐色的眼，顶上一簇绿叶；里面是奶油色的果肉和薄荷绿的芯。
import { Canvas3, ellipsoid, lathe } from '../shape';

const C = 6;
const R = [2.6, 3.7, 4.2, 4.6, 4.6, 4.6, 4.6, 4.2, 3.7, 2.6];

export function pineapple(): Canvas3 {
  const c = new Canvas3([12, 16, 12]);
  c.fill(lathe(C, C, 0, R), 'yellow');
  c.layer((n, was) => (n === 1 ? 'cream' : n >= 2 ? 'mint' : was));
  // 格子：斜着两组线
  c.paint(lathe(C, C, 0, R), (x, y, z, was) => {
    if (was !== 'yellow') return was;
    const a = ((Math.atan2(z + 0.5 - C, x + 0.5 - C) + Math.PI) / (2 * Math.PI)) * 24;
    const u = Math.floor(a + y) % 4;
    const w = (Math.floor(a - y) + 48) % 4;
    if (u === 0 || w === 0) return 'orange';
    return u === 2 && w === 2 ? 'brown' : was;
  });
  // 叶子：下面一圈往外翘、上面一圈更直、中间一束
  c.fill(ellipsoid(C, 11, C, 2.2, 2.2, 2.2), 'green');
  const dirs: [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  for (const [dx, dz] of dirs) {
    const at = (r: number, t: number): [number, number] => [Math.floor(C + dx * (r + 0.5) + dz * t), Math.floor(C + dz * (r + 0.5) + dx * t)];
    for (const t of [-0.5, 0.5]) {
      const [x1, z1] = at(1, t);
      const [x2, z2] = at(3, t);
      const [x3, z3] = at(4, t);
      c.path([[x1, 10, z1], [x2, 10, z2], [x2, 11, z2], [x3, 11, z3], [x3, 12, z3]], 'green');
    }
  }
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const at = (r: number): [number, number] => [Math.floor(C + sx * (r + 0.5)), Math.floor(C + sz * (r + 0.5))];
    const [x1, z1] = at(1);
    const [x2, z2] = at(2);
    c.path([[x1, 11, z1], [x2, 12, z2], [x2, 13, z2]], 'lime');
  }
  c.fill((x, y, z) => y > 12 && y < 15 && Math.abs(x - C) < 1 && Math.abs(z - C) < 1, 'lime');
  return c;
}
