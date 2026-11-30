// 杯子蛋糕（第 8 关）：条纹纸杯、两色奶油一圈一圈绕上去、顶上一颗樱桃，撒了糖粒；杯里是蛋糕和果酱、奶油里夹着薰衣草色的馅。
import { Canvas3, ellipsoid, sphere, spin } from '../shape';

const C = 7.5;

export function cupcake(): Canvas3 {
  const c = new Canvas3([15, 20, 15]);
  // 纸杯：下小上大，竖条纹
  c.fill(spin(C, C, [[0, 4.2], [7, 6.1]]), (x, _y, z) => {
    const a = Math.atan2(z + 0.5 - C, x + 0.5 - C) + Math.PI;
    return Math.floor((a / (2 * Math.PI)) * 20) % 2 ? 'sky' : 'cream';
  });
  c.layer((n, was) => (n === 0 ? was : n <= 2 ? 'brown' : 'magenta'));
  // 奶油：五圈，一圈粉一圈奶油色
  for (let k = 0; k < 5; k++) {
    const ring = ellipsoid(C, 8.2 + k * 1.75, C, 7 - k * 1.3, 1.5, 7 - k * 1.3);
    c.fill((x, y, z) => y > 7 && ring(x, y, z), k % 2 ? 'cream' : 'pink');
  }
  c.layer((n, was, _x, y) => (n === 0 || y < 7 ? was : n === 1 ? 'lilac' : 'red'));
  // 糖粒
  for (let k = 0; k < 4; k++) {
    const n = 8 - k;
    for (let i = 0; i < n; i++) c.prick(C, C, 8 + Math.round(k * 1.75), ((i + (k % 2) * 0.5) * 360) / n + 10, 'mint', ['pink', 'cream'], 2);
  }
  // 樱桃
  c.fill(sphere(C, 17.4, C, 2.3), 'red');
  return c;
}
