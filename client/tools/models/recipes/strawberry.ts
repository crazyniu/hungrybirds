// 草莓（第 3 关）：红身子、黄籽、绿蒂，里面是粉的果肉。
import { Canvas3, lathe } from '../shape';

const C = 5;
const R = [1.2, 2.1, 2.9, 3.6, 4.1, 4.5, 4.5, 4.1, 3.2];

export function strawberry(): Canvas3 {
  const c = new Canvas3([10, 13, 10]);
  c.fill(lathe(C, C, 0, R), 'red');
  c.layer((n, was) => (n >= 1 ? 'pink' : was));
  // 籽：四面对称，一排一排错开
  c.paint(lathe(C, C, 0, R), (x, y, z, was) => {
    if (was !== 'red') return was;
    const u = Math.abs(x + 0.5 - C);
    const w = Math.abs(z + 0.5 - C);
    const lo = Math.min(u, w);
    if (y === 2) return lo < 1 ? 'yellow' : was;
    if (y === 4) return lo > 1.9 && lo < 2.9 ? 'yellow' : was;
    if (y === 6) return lo < 1 || (u > 2 && w > 2) ? 'yellow' : was;
    return was;
  });
  // 蒂：一圈叶子，四个尖往下搭，中间一根柄
  c.fill((x, y, z) => y > 9 && y < 10 && Math.hypot(x - C, z - C) <= 2.2, 'green');
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
    for (const t of [-0.5, 0.5]) {
      const at = (r: number, y: number): void => c.set(Math.floor(C + dx * r + dz * t), y, Math.floor(C + dz * r + dx * t), 'green');
      at(2.5, 9);
      at(3.5, 8);
      at(3.5, 9);
      at(4.5, 7);
      at(4.5, 8);
    }
  for (const [x, z] of [[4, 4], [5, 5], [5, 4], [4, 5]]) c.set(x, 10, z, 'green');
  c.set(5, 11, 4, 'green');
  c.set(5, 12, 4, 'green');
  return c;
}
