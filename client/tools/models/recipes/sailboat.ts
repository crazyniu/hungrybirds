// 帆船（第 7 关）：红船身一道白边，黄甲板、黄桅杆，绿白条的主帆和一张黄前帆，桅顶一面小红旗，底下一片蓝海白浪；
// 水下、船舱外圈、主帆中间那一层是绿的，船舱里面、前帆中间是粉的，都被外面完全包住。
import { Canvas3 } from '../shape';

const X = 10;
const Z = 6.5;

export function sailboat(): Canvas3 {
  const c = new Canvas3([20, 22, 13]);
  // 海：三层，上面起浪、底下透着几道浅的，中间一层是深水
  const sea = (y: number, rx: number, rz: number) => (x: number, yy: number, z: number): boolean => yy > y && yy < y + 1 && ((x - X) / rx) ** 2 + ((z - Z) / rz) ** 2 <= 1;
  c.fill(sea(0, 9.4, 6.2), (x) => (x % 5 === 2 ? 'white' : 'blue'));
  c.fill(sea(1, 9.4, 6.2), 'blue');
  c.paint(sea(1, 8.3, 5.2), 'green');
  c.fill(sea(2, 9.2, 6), (x, _y, z) => ((x + z) % 4 === 0 ? 'white' : 'blue'));
  // 船身：越往上越宽，船头（+x）尖、船尾平
  for (let y = 2; y < 8; y++) {
    const w = 3.1 + (y - 2) * 0.35;
    const x0 = 3.6 - (y - 2) * 0.3;
    const x1 = 15 + (y - 2) * 0.6;
    c.fill((x, yy, z) => yy > y && yy < y + 1 && x > x0 && x < x1 && Math.abs(z - Z) < w * Math.min(1, (x1 - x) / 4), y === 7 ? 'white' : 'red');
  }
  // 甲板
  c.paint((x, y, z) => y > 7 && y < 8 && x > 3 && x < 15 && Math.abs(z - Z) < 3 * Math.min(1, (17 - x) / 4), 'yellow');
  // 桅杆
  c.fill((x, y, z) => y > 7 && y < 20 && Math.abs(x - 9.5) < 0.6 && Math.abs(z - Z) < 1.6, 'yellow');
  // 主帆（桅杆后面）：三格厚，一条白一条绿
  for (let y = 9; y < 19; y++) c.fill((x, yy, z) => yy > y && yy < y + 1 && x < 9 && x > 9 - Math.round((19 - y) * 0.72) - 1 && Math.abs(z - Z) < 1.6, Math.floor((y - 9) / 2) % 2 ? 'white' : 'green');
  // 前帆
  for (let y = 9; y < 17; y++) c.fill((x, yy, z) => yy > y && yy < y + 1 && x > 10 && x < 10 + Math.round((17 - y) * 0.85) + 1 && Math.abs(z - Z) < 1.6, 'yellow');
  // 小旗
  c.fill((x, y, z) => y > 17 && y < 20 && x > 10 && x < 14 && Math.abs(y - 18.5) < 1.6 - (x - 10) * 0.3 && Math.abs(z - Z) < 1.6, 'red');
  // 船舱里先一层绿、里面是粉的，帆中间夹着一层：从外面都看不见
  c.layer((n, was, _x, y) => {
    if (n < 1) return was;
    if (y < 8) return was === 'red' ? (n === 1 ? 'green' : 'pink') : was;
    return was === 'yellow' ? 'pink' : was === 'white' ? 'green' : was === 'green' ? 'blue' : was;
  });
  return c;
}
