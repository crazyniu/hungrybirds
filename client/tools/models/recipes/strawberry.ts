// 草莓（第 3 关）：红身子、黄籽、绿蒂，里面是粉的果肉、奶油色的芯。
import { Canvas3, capsule, spin } from '../shape';

const C = 6.5;

export function strawberry(): Canvas3 {
  const c = new Canvas3([13, 17, 13]);
  c.fill(spin(C, C, [[0, 1.5], [1.5, 3.2], [4, 5], [7, 6.1], [9, 6.4], [10.6, 5.6], [11.6, 4.2]]), 'red');
  c.layer((n, was) => (n === 0 ? was : n <= 2 ? 'pink' : 'cream'));
  // 籽：一排一排错开
  const rows: [number, number][] = [[1, 4], [3, 8], [5, 8], [7, 12], [9, 12]];
  rows.forEach(([y, n], k) => {
    for (let i = 0; i < n; i++) c.prick(C, C, y, ((i + (k % 2) * 0.5) * 360) / n, 'yellow', ['red']);
  });
  // 蒂：八片叶子往外搭下来，中间一根柄
  c.fill((x, y, z) => y > 11 && y < 12 && Math.hypot(x - C, z - C) <= 4.2, 'green');
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 ? 4.6 : 5.6;
    c.fill(capsule([C + Math.cos(a) * 2, 12, C + Math.sin(a) * 2], [C + Math.cos(a) * r, 10.4, C + Math.sin(a) * r], 0.95), 'green');
  }
  c.fill((x, y, z) => y > 11 && y < 16 && Math.hypot(x - C, z - C) <= 1.1, 'green');
  return c;
}
