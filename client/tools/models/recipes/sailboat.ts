// 帆船（第 7 关）：褐色船身一道红边，奶油色甲板，蓝白条的主帆和一张黄前帆，桅顶一面小旗，底下一片海浪；
// 船舱里是橙的、水下是青的，都被外面完全包住。
import { Canvas3, board } from '../shape';

const Z = 5;

export function sailboat(): Canvas3 {
  const c = new Canvas3([16, 18, 10]);
  // 海：三层，上面起浪、底下透着几道浅的，中间一层是深水
  const sea = (y: number, rx: number, rz: number) => (x: number, yy: number, z: number): boolean => yy > y && yy < y + 1 && ((x - 8) / rx) ** 2 + ((z - Z) / rz) ** 2 <= 1;
  c.fill(sea(0, 7.4, 4.8), (x) => (x % 5 === 2 ? 'sky' : 'blue'));
  c.fill(sea(1, 7.4, 4.8), 'blue');
  c.paint(sea(1, 6.4, 3.9), 'teal');
  c.fill(sea(2, 7.2, 4.6), (x, _y, z) => ((x + z) % 3 === 0 ? 'sky' : 'blue'));
  // 船身：越往上越宽，船头（+x）尖、船尾平
  for (let y = 2; y < 6; y++) {
    const w = 2.7 + (y - 2) * 0.35;
    const x0 = 2.6 - (y - 2) * 0.3;
    const x1 = 12.2 + (y - 2) * 0.5;
    c.fill((x, yy, z) => yy > y && yy < y + 1 && x > x0 && x < x1 && Math.abs(z - Z) < w * Math.min(1, (x1 - x) / 3), y === 5 ? 'red' : 'brown');
  }
  // 甲板、船舱里
  c.paint((x, y, z) => y > 5 && y < 6 && x > 3 && x < 12 && Math.abs(z - Z) < 2.1, 'cream');
  c.paint((x, y, z) => y > 2 && y < 5 && x > 3 && x < 10 && Math.abs(z - Z) < 2.1, 'orange');
  // 桅杆
  c.fill((x, y, z) => y > 6 && y < 16 && x > 7 && x < 8 && z > 4 && z < 6, 'brown');
  // 主帆（桅杆后面）：两格厚，一条白一条天蓝
  for (let y = 7; y < 15; y++) c.fill((x, yy, z) => yy > y && yy < y + 1 && x < 7 && x > 7 - Math.round((15 - y) * 0.7) - 1 && z > 4 && z < 6, y % 4 < 2 ? 'cream' : 'sky');
  // 前帆
  for (let y = 7; y < 13; y++) c.fill((x, yy, z) => yy > y && yy < y + 1 && x > 8 && x < 8 + Math.round((13 - y) * 0.8) + 1 && z > 4 && z < 6, 'yellow');
  // 小旗
  c.fill(board(['##.', '###', '##.'], 8, 13, 4, 6), 'red');
  return c;
}
