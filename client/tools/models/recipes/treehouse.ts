// 大树屋（第 20 关）：粗树干托着三团树冠，树杈平台上一间黄墙红顶的小屋，门窗、台阶、树冠上的果子，脚下草地和小花；
// 树冠、树干、屋里都一层一层换颜色。
import { Canvas3, ellipsoid, lathe } from '../shape';

const C = 8;

export function treehouse(): Canvas3 {
  const c = new Canvas3([16, 21, 16]);
  // 草地
  c.fill((x, y, z) => y < 1 && Math.hypot(x - C, z - C) <= 6.6, (x, _y, z) => (Math.hypot(x + 0.5 - C, z + 0.5 - C) < 2.6 ? 'brown' : (x + z * 2) % 5 === 0 ? 'lime' : 'green'));
  // 树干：根部散开
  c.fill(lathe(C, C, 1, [3.7, 3.2, 2.6, 2.6, 2.6, 2.6, 2.6, 2.6]), 'brown');
  c.layer((n, was, _x, y) => (was === 'brown' && y > 0 && n >= 1 ? (n === 1 ? 'orange' : 'yellow') : was));
  // 平台
  c.fill((x, y, z) => y > 8 && y < 9 && Math.abs(x - C) < 6 && Math.abs(z - C) < 5.1, (x, _y, z) => (Math.max(Math.abs(x + 0.5 - C), Math.abs(z + 0.5 - C) + 0.6) > 5 ? 'cream' : (x % 3 === 0 ? 'cream' : 'orange')));
  // 小屋：墙、屋里
  c.fill((x, y, z) => y > 9 && y < 13 && Math.abs(x - C) < 4 && Math.abs(z - C) < 3.6, 'yellow');
  c.paint((x, y, z) => y > 9 && y < 13 && Math.abs(x - C) < 3 && Math.abs(z - C) < 3, (_x, y) => (y < 11 ? 'purple' : 'cream'));
  // 屋顶
  for (let k = 0; k < 3; k++) c.fill((x, y, z) => y > 13 + k && y < 14 + k && Math.abs(x - C) < 5 - k * 1.5 && Math.abs(z - C) < 4.6, 'red');
  // 门、窗
  c.decal('front', C - 4, 9, ['ss....ss', 'ss.bb.ss', '...bb...'], { s: 'sky', b: 'brown' });
  for (const face of ['left', 'right'] as const) c.decal(face, C - 1, 10, ['ss', 'ss'], { s: 'sky' });
  // 树冠：三团
  c.fill(ellipsoid(C - 4, 15, C - 2, 3.7, 3.2, 3.7), 'green');
  c.fill(ellipsoid(C + 4.4, 14.4, C - 2, 3.2, 3.2, 3.5), 'green');
  c.fill(ellipsoid(C, 17.4, C - 2, 4.6, 3.2, 4.2), 'green');
  c.layer((n, was) => (was !== 'green' ? was : n === 1 ? 'mint' : n >= 2 ? 'magenta' : was));
  // 果子：两格一簇
  c.decal('front', 2, 13, ['......pp....', '......pp....', '............', 'pp.......pp.', 'pp.......pp.'], { p: 'pink' });
  c.decal('back', 2, 13, ['....pp......', '....pp......', '.pp......pp.', '.pp......pp.'], { p: 'pink' });
  c.decal('top', 4, 4, ['pp....', 'pp..pp', '....pp'], { p: 'pink' });
  return c;
}
