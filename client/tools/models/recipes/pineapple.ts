// 菠萝（第 11 关）：黄身子上绿的斜格，格子里一粒红的眼，顶上一簇绿叶、中间一点粉；里面是白的果肉、粉的芯。
import { Canvas3, capsule, spin } from '../shape';

const C = 7;

export function pineapple(): Canvas3 {
  const c = new Canvas3([14, 22, 14]);
  const body = spin(C, C, [[0, 3.2], [1.5, 4.8], [4, 5.8], [8, 6.1], [11, 5.4], [13, 4]]);
  c.fill(body, 'yellow');
  c.layer((n, was) => (n === 0 ? was : n <= 2 ? 'white' : 'pink'));
  // 格子：斜着两组线，格子中间一粒眼
  c.paint(body, (x, y, z, was) => {
    if (was !== 'yellow') return was;
    const a = ((Math.atan2(z + 0.5 - C, x + 0.5 - C) + Math.PI) / (2 * Math.PI)) * 36;
    const u = Math.floor(a + y) % 6;
    const w = (Math.floor(a - y) + 60) % 6;
    if (u === 0 || w === 0) return 'green';
    return u === 3 && w === 3 ? 'red' : was;
  });
  // 叶子：下面一圈往外翘、上面一圈更直、中间一束
  c.fill(spin(C, C, [[13, 3], [15, 2.2]]), 'green');
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const at = (r: number, y: number): [number, number, number] => [C + Math.cos(a) * r, y, C + Math.sin(a) * r];
    c.fill(capsule(at(1.6, 13.6), at(4.2, 15.4), 0.95), 'green');
    if (i % 2) c.fill(capsule(at(1, 15), at(3, 18.4), 0.9), 'green');
  }
  c.fill(capsule([C, 15, C], [C, 20.4, C], 1.2), 'green');
  c.paint((_x, y) => y > 18, 'pink');
  return c;
}
