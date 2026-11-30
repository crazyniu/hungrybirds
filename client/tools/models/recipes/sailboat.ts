// 帆船（第 7 关）：褐色船身一道红边，奶油色甲板，蓝白条的主帆和一张黄前帆，桅顶一面小旗，底下一片海浪；
// 船舱里是橙的，水下、帆中间那一层是青的，都被外面完全包住。
import { Canvas3 } from '../shape';

const X = 10;
const Z = 6.5;

export function sailboat(): Canvas3 {
  const c = new Canvas3([20, 22, 13]);
  // 海：三层，上面起浪、底下透着几道浅的，中间一层是深水
  const sea = (y: number, rx: number, rz: number) => (x: number, yy: number, z: number): boolean => yy > y && yy < y + 1 && ((x - X) / rx) ** 2 + ((z - Z) / rz) ** 2 <= 1;
  c.fill(sea(0, 9.4, 6.2), (x) => (x % 5 === 2 ? 'sky' : 'blue'));
  c.fill(sea(1, 9.4, 6.2), 'blue');
  c.paint(sea(1, 8.3, 5.2), 'teal');
  c.fill(sea(2, 9.2, 6), (x, _y, z) => ((x + z) % 4 === 0 ? 'sky' : 'blue'));
  // 船身：越往上越宽，船头（+x）尖、船尾平
  for (let y = 2; y < 8; y++) {
    const w = 3.1 + (y - 2) * 0.35;
    const x0 = 3.6 - (y - 2) * 0.3;
    const x1 = 15 + (y - 2) * 0.6;
    c.fill((x, yy, z) => yy > y && yy < y + 1 && x > x0 && x < x1 && Math.abs(z - Z) < w * Math.min(1, (x1 - x) / 4), y === 7 ? 'red' : 'brown');
  }
  // 甲板
  c.paint((x, y, z) => y > 7 && y < 8 && x > 3 && x < 15 && Math.abs(z - Z) < 3 * Math.min(1, (17 - x) / 4), 'cream');
  // 桅杆
  c.fill((x, y, z) => y > 7 && y < 20 && Math.abs(x - 9.5) < 0.6 && Math.abs(z - Z) < 1.6, 'brown');
  // 主帆（桅杆后面）：三格厚，一条白一条天蓝
  for (let y = 9; y < 19; y++) c.fill((x, yy, z) => yy > y && yy < y + 1 && x < 9 && x > 9 - Math.round((19 - y) * 0.72) - 1 && Math.abs(z - Z) < 1.6, Math.floor((y - 9) / 2) % 2 ? 'cream' : 'sky');
  // 前帆
  for (let y = 9; y < 17; y++) c.fill((x, yy, z) => yy > y && yy < y + 1 && x > 10 && x < 10 + Math.round((17 - y) * 0.85) + 1 && Math.abs(z - Z) < 1.6, 'yellow');
  // 小旗
  c.fill((x, y, z) => y > 17 && y < 20 && x > 10 && x < 14 && Math.abs(y - 18.5) < 1.6 - (x - 10) * 0.3 && Math.abs(z - Z) < 1.6, 'red');
  // 船舱里是橙的，帆中间夹着一层青的：从外面都看不见
  c.layer((n, was, _x, y) => {
    if (n < 1) return was;
    if (y < 8) return was === 'brown' ? 'orange' : was;
    return was === 'yellow' || was === 'sky' || was === 'cream' ? 'teal' : was;
  });
  return c;
}
