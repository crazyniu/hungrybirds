// 鲸鱼（第 19 关）：蓝背、一条白一条天蓝的肚皮、翘起的天蓝尾巴和鳍，头顶喷水；背上驮一小块长着草的沙洲；身子里是粉的、绿的、白的、红的、黄的。
import { Canvas3, ellipsoid, sphere } from '../shape';

const X = 8.5;

export function whale(): Canvas3 {
  const c = new Canvas3([17, 19, 25]);
  // 身子（头朝 +z，头大尾小）
  c.fill(ellipsoid(X, 6.2, 15.2, 7, 5.9, 8.2), 'blue');
  c.fill(ellipsoid(X, 6.6, 8, 4.8, 4, 6.4), 'blue');
  // 尾巴：往后收细、翘起来，分两瓣
  c.fill((x, y, z) => Math.abs(x - X) < 2 && y > 6 && y < 11 && z > 1 && z < 5, 'blue');
  c.fill((x, y, z) => Math.abs(x - X) < 1.6 && y > 10 && y < 13 && z > 0 && z < 4, 'sky');
  for (const s of [-1, 1]) c.fill((x, y, z) => s * (x - X) > 1 && s * (x - X) < 6.6 && y > 11 && y < 13 && z > 0 && z < 4.6 - s * (x - X) * 0.45, 'sky');
  // 里面
  c.layer((n, was, _x, y, z) => {
    if (was !== 'blue' || n === 0) return was;
    if (n === 1) return z > 16 ? 'pink' : z > 10 ? 'green' : 'white';
    if (n === 2) return y > 6 ? 'white' : 'pink';
    if (n === 3) return 'red';
    return 'yellow';
  });
  // 肚皮：一条奶油一条天蓝
  c.paint((x, y, z) => y < 4.6 && z > 9 && Math.hypot((x - X) / 7, (z - 15.2) / 8.2) <= 1.1, (x, _y, _z, was) => (was === 'blue' ? (x % 2 ? 'white' : 'sky') : was));
  // 鳍
  for (const s of [-1, 1]) c.fill(ellipsoid(X + s * 6.9, 4, 12.6, 1.5, 1.8, 3.1), 'sky');
  // 眼睛、脸蛋
  for (const face of ['left', 'right'] as const) c.stamp(face, (u, v) => (Math.hypot(u - 19.5, v - 7.5) < 0.6 ? 'blue' : Math.hypot(u - 19.5, v - 7.5) < 1.6 ? 'white' : Math.hypot(u - 19, v - 4) < 1.6 ? 'pink' : undefined), ['blue', 'white', 'sky']);
  // 喷水
  c.fill((x, y, z) => Math.abs(x - X) < 1.2 && y > 11 && y < 15 && Math.abs(z - 17) < 1.2, 'sky');
  c.fill(sphere(X, 16.2, 17, 2.4), 'white');
  // 沙洲和草
  c.fill((x, y, z) => y > 11 && y < 13 && Math.hypot(x - X, z - 11.5) < (y < 12 ? 3.6 : 2.8), 'yellow');
  c.fill((x, y, z) => y > 13 && y < 15 && Math.hypot(x - X, z - 11.5) < (y < 14 ? 2 : 1.2), 'green');
  return c;
}
