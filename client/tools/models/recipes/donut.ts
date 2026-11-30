// 甜甜圈（第 15 关）：橙色面圈，上面一层粉糖霜往下淌，撒了三色糖针；里面一半是奶油色的面、一半是品红的果酱，芯是黄的蛋奶。
import { Canvas3, torus } from '../shape';

const C = 9.5;

export function donut(): Canvas3 {
  const c = new Canvas3([19, 8, 19]);
  c.fill(torus(C, 3.6, C, 5.9, 3.4), 'orange');
  c.layer((n, was, x) => (n === 0 ? was : n >= 3 ? 'yellow' : x < C ? 'cream' : 'magenta'));
  // 糖霜：上半边，外沿一段长一段短
  c.paint((x, y, z) => {
    const a = Math.atan2(z - C, x - C);
    const drip = Math.sin(a * 7) > 0.15 ? 2.6 : 4;
    return y > (Math.hypot(x - C, z - C) > 6.2 ? drip : 4);
  }, (_x, _y, _z, was) => (was === 'orange' ? 'pink' : was));
  // 底下一圈烤得深的
  c.paint((x, y, z) => y < 1 && Math.floor((Math.atan2(z - C, x - C) / Math.PI) * 5 + 10) % 2 === 0, (_x, _y, _z, was) => (was === 'orange' ? 'brown' : was));
  // 糖针：两格一根
  const cols = ['yellow', 'sky', 'lime'];
  let k = 0;
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2 + 0.1;
    const r = [3.6, 5.8, 7.8][i % 3];
    const x = Math.floor(C + Math.cos(a) * r);
    const z = Math.floor(C + Math.sin(a) * r);
    for (let y = 7; y > 2; y--) {
      if (c.get(x, y, z) === undefined) continue;
      if (c.get(x, y, z) !== 'pink') break;
      c.set(x, y, z, cols[k % 3]);
      const [dx, dz] = i % 2 ? [1, 0] : [0, 1];
      if (c.get(x + dx, y, z + dz) === 'pink') c.set(x + dx, y, z + dz, cols[k % 3]);
      k++;
      break;
    }
  }
  return c;
}
