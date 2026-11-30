// 甜甜圈（第 15 关）：橙色面圈，上面一层粉糖霜往下淌，撒了白、蓝、绿三色糖针；里面一半是白奶油、一半是蓝莓酱，芯是绿的抹茶馅。
import { Canvas3, torus } from '../shape';

const C = 9.5;

export function donut(): Canvas3 {
  const c = new Canvas3([19, 8, 19]);
  c.fill(torus(C, 3.6, C, 5.6, 3.1), 'orange');
  c.layer((n, was, x) => (n === 0 ? was : n >= 3 ? 'green' : x < C ? 'white' : 'blue'));
  // 糖霜：上半边，外沿一段长一段短
  c.paint((x, y, z) => {
    const a = Math.atan2(z - C, x - C);
    const drip = Math.sin(a * 7) > 0.15 ? 2.6 : 4;
    return y > (Math.hypot(x - C, z - C) > 5.9 ? drip : 4);
  }, (_x, _y, _z, was) => (was === 'orange' ? 'pink' : was));
  // 底下一圈蘸了白糖的
  c.paint((x, y, z) => y < 1 && Math.floor((Math.atan2(z - C, x - C) / Math.PI) * 5 + 10) % 2 === 0, (_x, _y, _z, was) => (was === 'orange' ? 'white' : was));
  // 糖针：两格一根
  const cols = ['white', 'blue', 'green'];
  let k = 0;
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2 + 0.1;
    const r = [3.4, 5.5, 7.3][i % 3];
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
