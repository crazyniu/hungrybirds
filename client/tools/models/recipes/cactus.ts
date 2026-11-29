// 仙人掌（第 5 关）：花盆里一棵带两条胳膊的仙人掌，头顶一朵粉花；绿身子上一道道浅绿的棱，里面也是浅绿；盆里是土。
import { Canvas3, capsule, lathe, sphere } from '../shape';

const C = 7;
const Z = 5;

export function cactus(): Canvas3 {
  const c = new Canvas3([14, 17, 10]);
  // 花盆：下小上大，口沿厚一圈
  c.fill(lathe(C, Z, 0, [3.6, 3.6, 4.1, 4.6]), 'orange');
  c.layer((n, was) => (n >= 1 ? 'brown' : was));
  c.paint(lathe(C, Z, 3, [3.6]), 'brown');
  // 身子
  c.fill(lathe(C, Z, 4, [2.2, 2.6, 2.6, 2.6, 2.6, 2.6, 2.6, 2.6, 2.6, 1.6]), 'green');
  // 两条胳膊：往外再往上弯，左低右高
  c.fill(capsule([C, 7, Z], [C - 5, 7, Z], 1.2), 'green');
  c.fill(capsule([C - 5, 7, Z], [C - 5, 10, Z], 1.2), 'green');
  c.fill(capsule([C, 9, Z], [C + 5, 9, Z], 1.2), 'green');
  c.fill(capsule([C + 5, 9, Z], [C + 5, 12.2, Z], 1.2), 'green');
  // 里面是浅绿，外面四面中间各露一道棱
  c.paint(lathe(C, Z, 4, [1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5]), 'lime');
  c.paint((x, y, z) => y > 4 && y < 13 && ((Math.abs(x - C) < 1 && Math.abs(z - Z) > 2) || (Math.abs(z - Z) < 1 && Math.abs(x - C) > 2 && Math.abs(x - C) < 3)) && Math.floor(y) % 3 !== 0, 'lime');
  // 花
  c.fill(sphere(C, 14.2, Z, 1.6), 'pink');
  for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) c.fill(sphere(C + dx, 14, Z + dz, 0.9), 'pink');
  return c;
}
