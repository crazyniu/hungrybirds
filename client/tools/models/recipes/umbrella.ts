// 沙滩伞（第 6 关）：伞面六瓣红、黄、天蓝轮着来，里衬错一瓣；一根白杆，下面一堆沙、一个绿桶、一只红球。
import { Canvas3, cylinder, ellipsoid, sphere, spin } from '../shape';

const C = 9;
const SECT = ['red', 'yellow', 'sky', 'red', 'yellow', 'sky'];

export function umbrella(): Canvas3 {
  const c = new Canvas3([18, 19, 18]);
  // 伞面：两层厚的半球壳，按角度分瓣
  const sector = (x: number, z: number, off: number): string => {
    const a = Math.atan2(z + 0.5 - C, x + 0.5 - C) + Math.PI + 0.001;
    return SECT[(Math.floor((a / (2 * Math.PI)) * 6) + off) % 6];
  };
  const out = ellipsoid(C, 8, C, 8.8, 8.4, 8.8);
  c.fill((x, y, z) => y > 9 && out(x, y, z), (x, _y, z) => sector(x, z, 0));
  // 里面掏空，里衬换一瓣
  const lining = ellipsoid(C, 8, C, 7.7, 7.4, 7.7);
  c.paint((x, y, z) => y > 9 && lining(x, y, z), (x, _y, z) => sector(x, z, 1));
  const hollow = ellipsoid(C, 8, C, 6.6, 6.3, 6.6);
  c.carve((x, y, z) => y > 8 && hollow(x, y, z));
  // 伞尖、杆
  c.fill(cylinder(C, C, 16, 18, 1.2), 'white');
  c.fill(cylinder(C, C, 1, 15, 1.3), 'white');
  // 沙堆
  c.fill(spin(C, C, [[0, 6], [1, 5.8], [3, 3.8]]), 'yellow');
  c.paint(cylinder(C, C, 0, 3, 1.3), 'white');
  // 沙堆上一只小桶、一只球
  c.fill((x, y, z) => y > 1 && y < 5 && Math.hypot(x - C + 3, z - C - 2) <= 1.6, 'green');
  c.fill(sphere(C + 3.4, 2.8, C + 2.2, 1.7), 'red');
  return c;
}
