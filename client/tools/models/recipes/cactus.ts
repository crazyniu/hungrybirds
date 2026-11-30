// 仙人掌（第 5 关）：橙花盆里一棵带两条胳膊的仙人掌，头顶一朵粉花、橙花心；绿身子上一道道白刺，里面也是白的；盆里铺着白石子。
import { Canvas3, sphere, spin, tube } from '../shape';

const C = 8.5;
const Z = 6.5;

export function cactus(): Canvas3 {
  const c = new Canvas3([17, 21, 13]);
  // 花盆：下小上大，口沿厚一圈
  c.fill(spin(C, Z, [[0, 4], [3, 4.7]]), 'orange');
  c.fill(spin(C, Z, [[3, 5.4], [5, 5.4]]), 'orange');
  c.layer((n, was) => (n >= 1 ? 'white' : was));
  c.paint((x, y, z) => y > 4 && Math.hypot(x - C, z - Z) < 4.3, 'white');
  // 身子
  const body: [number, number][] = [[5, 2.6], [7, 3.3], [14, 3.3], [15.4, 2.6], [16, 1.6]];
  c.fill(spin(C, Z, body), 'green');
  // 刺：一道一道，隔四格断一下
  c.paint(spin(C, Z, body), (x, y, z, was) => (Math.floor(((Math.atan2(z + 0.5 - Z, x + 0.5 - C) + Math.PI * 2 + Math.PI / 16) / (2 * Math.PI)) * 16) % 2 === 0 && y % 4 !== 3 ? 'white' : was));
  // 两条胳膊：往外再往上弯，左低右高
  c.fill(tube([[C, 8.5, Z], [C - 6, 8.5, Z], [C - 6, 12, Z]], 1.55), 'green');
  c.fill(tube([[C, 11, Z], [C + 6, 11, Z], [C + 6, 14.6, Z]], 1.55), 'green');
  // 里面是白的
  c.paint(spin(C, Z, body.map(([y, r]): [number, number] => [y, r - 1])), 'white');
  c.paint(tube([[C, 8.5, Z], [C - 6, 8.5, Z], [C - 6, 12, Z]], 0.6), 'white');
  c.paint(tube([[C, 11, Z], [C + 6, 11, Z], [C + 6, 14.6, Z]], 0.6), 'white');
  // 花
  for (let i = 0; i < 8; i++) c.fill(sphere(C + Math.cos((i * Math.PI) / 4) * 2.2, 17, Z + Math.sin((i * Math.PI) / 4) * 2.2, 1.2), 'pink');
  c.fill(sphere(C, 17, Z, 2), 'pink');
  c.fill(sphere(C, 18.4, Z, 1.4), 'orange');
  return c;
}
