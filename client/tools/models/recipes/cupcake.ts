// 杯子蛋糕（第 8 关）：条纹纸杯、两色奶油一圈一圈绕上去、顶上一颗樱桃，撒了糖粒；杯里是蛋糕、奶油里夹着果酱。
import { Canvas3, lathe, sphere } from '../shape';

const C = 6;

export function cupcake(): Canvas3 {
  const c = new Canvas3([12, 16, 12]);
  // 纸杯：下小上大，竖条纹
  const cup = lathe(C, C, 0, [3.2, 3.6, 4.1, 4.1, 4.5]);
  c.fill(cup, (x, _y, z) => {
    const a = Math.atan2(z + 0.5 - C, x + 0.5 - C) + Math.PI;
    return Math.floor((a / (2 * Math.PI)) * 16) % 2 ? 'sky' : 'cream';
  });
  c.layer((n, was) => (n >= 1 ? 'brown' : was));
  // 奶油：三圈
  const swirl: [number, number, string][] = [[5, 5.1, 'pink'], [6, 4.6, 'pink'], [7, 4.2, 'cream'], [8, 3.6, 'cream'], [9, 3.2, 'pink'], [10, 2.6, 'pink'], [11, 1.6, 'cream']];
  for (const [y, r, col] of swirl) c.fill(lathe(C, C, y, [r]), col);
  c.paint(lathe(C, C, 5, [3.2, 2.7, 2.3, 2.1, 1.6]), (_x, y) => (y < 8 ? 'brown' : 'red'));
  // 糖粒
  const bits: [number, number, number][] = [[10, 5, 5], [8, 5, 10], [3, 5, 10], [1, 5, 6], [2, 5, 2], [6, 5, 0], [9, 5, 2], [9, 7, 7], [6, 7, 9], [2, 7, 5], [4, 7, 2], [8, 7, 3], [7, 9, 8], [3, 9, 6], [6, 9, 3], [8, 9, 5]];
  for (const [x, y, z] of bits) for (let d = 0; d < 2; d++) if (c.get(x, y + d, z)) c.set(x, y + d, z, 'mint');
  // 樱桃
  c.fill(sphere(C, 13, C, 1.7), 'red');
  return c;
}
