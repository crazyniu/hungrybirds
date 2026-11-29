// 风车（第 18 关）：奶油色塔身、红顶、四片天蓝叶片（一边一根褐色的骨）、褐门黄窗，脚下一圈草地开着粉花；塔里是橙砖。
import { Canvas3, lathe } from '../shape';

const C = 8;
const Z = 6;

export function windmill(): Canvas3 {
  const c = new Canvas3([16, 18, 13]);
  // 草地、花
  c.fill((x, y, z) => y < 1 && Math.hypot(x - C, z - Z) <= 5.6, (x, _y, z) => (Math.hypot(x + 0.5 - C, z + 0.5 - Z) < 2.2 ? 'brown' : 'green'));
  c.each((x, y, z) => {
    if (y === 1 && c.get(x, 0, z) && Math.hypot(x + 0.5 - C, z + 0.5 - Z) > 4.7 && (x * 3 + z * 5) % 4 < 2) c.set(x, y, z, 'pink');
  });
  // 塔身
  c.fill(lathe(C, Z, 1, [4.6, 4.6, 4.2, 4.2, 3.7, 3.7, 3.6, 3.2, 3.2, 3.2]), 'cream');
  c.layer((n, was, _x, y) => (was !== 'cream' ? was : n === 1 ? (y % 4 < 2 ? 'orange' : 'yellow') : n >= 2 ? 'red' : was));
  // 门、窗
  c.decal('front', C - 1, 1, ['bb', 'bb', 'bb'], { b: 'brown' });
  c.decal('back', C - 1, 4, ['yy', 'yy'], { y: 'yellow' });
  for (const face of ['left', 'right'] as const) c.decal(face, Z - 1, 5, ['yy', 'yy'], { y: 'yellow' });
  // 顶
  c.fill(lathe(C, Z, 11, [3.7, 3.2, 2.2, 1.2]), 'red');
  c.layer((n, was, _x, y) => (was === 'red' && y >= 11 && n >= 1 ? 'orange' : was));
  // 叶片：十字，每片一根骨、旁边两格宽的帆
  c.fill((x, y, z) => Math.abs(x - C) < 1 && Math.abs(y - 10) < 1 && z > 9 && z < 12, 'brown');
  const part = (u: number, w: number): string | undefined => (u < 1 || u > 7 ? undefined : w > -1 && w < 0 ? 'brown' : w > 0 && w < 2 && u > 2 ? (Math.floor(u) % 2 ? 'sky' : 'blue') : undefined);
  c.each((x, y, z) => {
    if (z !== 10) return;
    const dx = x + 0.5 - C;
    const dy = y + 0.5 - 10;
    const col = part(dx, dy) ?? part(-dx, -dy) ?? part(dy, -dx) ?? part(-dy, dx);
    if (col) c.set(x, y, z, col);
  });
  return c;
}
