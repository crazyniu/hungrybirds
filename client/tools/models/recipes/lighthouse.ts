// 灯塔（第 10 关）：红白相间的塔身、黄灯、红顶，立在礁石上，四周是海；
// 礁石里是褐的，塔里一圈紫、一圈橙，都被外面完全包住。
import { Canvas3, cylinder, lathe } from '../shape';

const C = 7;

export function lighthouse(): Canvas3 {
  const c = new Canvas3([14, 18, 14]);
  // 海：一圈深一圈浅
  c.fill((x, y, z) => y < 1 && Math.hypot(x - C, z - C) <= 6.6, (x, _y, z) => (Math.floor(Math.hypot(x + 0.5 - C, z + 0.5 - C)) % 3 === 2 ? 'sky' : 'blue'));
  // 礁石：里面是褐的
  c.fill(lathe(C, C, 1, [5.1, 4.6]), 'gray');
  c.paint(lathe(C, C, 1, [4.1, 3.7]), 'brown');
  // 塔身：每两层换一色；里面一圈紫、一圈橙
  const R = [4.1, 4.1, 4.1, 3.7, 3.7, 3.7, 3.6, 3.6];
  c.fill(lathe(C, C, 3, R), (_x, y) => (Math.floor((y - 3) / 2) % 2 ? 'cream' : 'red'));
  c.paint(lathe(C, C, 3, R.map((r) => r - 0.95)), 'purple');
  c.paint(lathe(C, C, 2, [2.3, ...R.map((r) => r - 1.9)]), 'orange');
  // 门、窗
  c.decal('front', C - 1, 3, ['bb', 'bb'], { b: 'blue' });
  c.decal('front', C - 1, 7, ['bb'], { b: 'blue' });
  c.decal('back', C - 1, 5, ['bb', 'bb'], { b: 'blue' });
  // 走廊、灯室、顶
  c.fill(cylinder(C, C, 11, 12, 4.6), 'gray');
  c.paint(cylinder(C, C, 11, 12, 2.3), 'brown');
  c.fill(cylinder(C, C, 12, 14, 2.6), 'yellow');
  c.paint(cylinder(C, C, 12, 14, 1.2), 'orange');
  c.fill(cylinder(C, C, 14, 15, 3.7), 'red');
  c.fill(cylinder(C, C, 15, 16, 2.6), 'red');
  c.fill(cylinder(C, C, 16, 17, 1.2), 'red');
  return c;
}
