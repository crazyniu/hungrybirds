// 甜甜圈（第 15 关）：橙色面圈，上面一层粉糖霜往下淌，撒了三色糖针；里面一半是奶油色的面、一半是品红的果酱。
import { Canvas3, torus } from '../shape';

const C = 8;

export function donut(): Canvas3 {
  const c = new Canvas3([16, 6, 16]);
  c.fill(torus(C, 2.8, C, 4.9, 2.6), 'orange');
  c.layer((n, was, x) => (n >= 1 ? (x < C ? 'cream' : 'magenta') : was));
  // 糖霜：上半边，外沿一段长一段短
  c.paint((x, y, z) => {
    const a = Math.atan2(z - C, x - C);
    const drip = Math.sin(a * 7) > 0.2 ? 2 : 3;
    return y > (Math.hypot(x - C, z - C) > 5 ? drip : 3);
  }, (_x, _y, _z, was) => (was === 'orange' ? 'pink' : was));
  // 底下一圈烤得深的
  c.paint((x, y, z) => y < 1 && Math.floor((Math.atan2(z - C, x - C) / Math.PI) * 4 + 8) % 2 === 0, (_x, _y, _z, was) => (was === 'orange' ? 'yellow' : was));
  // 糖针：两格一根
  const cols = ['yellow', 'sky', 'lime'];
  let k = 0;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + 0.1;
    const r = [3.4, 5.2, 6.6][i % 3];
    const x = Math.floor(C + Math.cos(a) * r);
    const z = Math.floor(C + Math.sin(a) * r);
    for (let y = 5; y > 2; y--) {
      if (c.get(x, y, z) !== 'pink') continue;
      c.set(x, y, z, cols[k % 3]);
      const [dx, dz] = i % 2 ? [1, 0] : [0, 1];
      if (c.get(x + dx, y, z + dz) === 'pink') c.set(x + dx, y, z + dz, cols[k % 3]);
      k++;
      break;
    }
  }
  return c;
}
