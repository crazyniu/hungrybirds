// 沙滩伞（第 6 关）：伞面六瓣一瓣一个颜色，里衬错一瓣；一根杆，下面一小堆沙、一个玩具桶。
import { Canvas3, cylinder, lathe } from '../shape';

const C = 8;
const SECT = ['red', 'cream', 'sky', 'yellow', 'magenta', 'lime'];

export function umbrella(): Canvas3 {
  const c = new Canvas3([16, 17, 16]);
  // 伞面：两层厚的半球壳，按角度分瓣
  const sector = (x: number, z: number, off: number): string => {
    const a = Math.atan2(z + 0.5 - C, x + 0.5 - C) + Math.PI + 0.001;
    return SECT[(Math.floor((a / (2 * Math.PI)) * 6) + off) % 6];
  };
  const r = [7.6, 7.2, 6.5, 5.5, 4.1, 2.2];
  c.fill(lathe(C, C, 9, r), (x, _y, z) => sector(x, z, 0));
  // 里面掏空，留两层
  c.carve(lathe(C, C, 9, [5.7, 5.1, 4.1, 2.9, 1.3]));
  c.paint((x, y, z) => y < 14.9 && Math.hypot(x - C, z - C) < [6.6, 6.1, 5.2, 4.1, 2.7, 0][Math.min(5, Math.max(0, Math.floor(y - 9)))], (x, _y, z) => sector(x, z, 1));
  // 伞尖
  c.fill(cylinder(C, C, 15, 16, 1.1), 'brown');
  // 杆
  c.fill(cylinder(C, C, 1, 14, 1.1), 'brown');
  // 沙堆
  c.fill(lathe(C, C, 0, [5.1, 4.1]), 'yellow');
  c.paint(cylinder(C, C, 0, 2, 1.1), 'brown');
  // 沙堆上一只小桶
  c.fill((x, y, z) => y > 2 && y < 4 && Math.hypot(x - C + 2, z - C - 1) <= 1.2, 'red');
  return c;
}
