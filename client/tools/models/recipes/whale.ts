// 鲸鱼（第 19 关）：深蓝的背、一条一条的肚皮、翘起的尾巴，头顶喷水；背上驮一小块长着草的沙洲；身子里是青的、紫的、灰的。
import { Canvas3, ellipsoid, sphere } from '../shape';

const X = 7;

export function whale(): Canvas3 {
  const c = new Canvas3([14, 16, 21]);
  // 身子（头朝 +z，头大尾小）
  c.fill(ellipsoid(X, 5, 12, 5.6, 4.7, 6.6), 'blue');
  c.fill(ellipsoid(X, 5.4, 6, 3.7, 3.2, 5), 'blue');
  // 尾巴：往后收细、翘起来，分两瓣
  c.fill((x, y, z) => Math.abs(x - X) < 1.6 && y > 5 && y < 10 && z > 1 && z < 4, 'blue');
  c.fill((x, y, z) => Math.abs(x - X) < 1 && y > 9 && y < 11 && z > 0 && z < 3, 'teal');
  for (const s of [-1, 1]) c.fill((x, y, z) => s * (x - X) > 1 && s * (x - X) < 5 && y > 10 && y < 12 && z > 0 && z < 4 - (s * (x - X)) * 0.35, 'teal');
  // 里面
  c.layer((n, was, _x, y, z) => {
    if (was !== 'blue' || n === 0) return was;
    if (n === 1) return z > 13 ? 'purple' : z > 8 ? 'gray' : 'teal';
    if (n === 2) return y > 5 ? 'sky' : 'purple';
    return 'orange';
  });
  // 肚皮：一条奶油一条天蓝
  c.paint((x, y, z) => y < 4 && z > 8 && Math.hypot((x - X) / 5.6, (z - 12) / 6.6) <= 1.1, (x, _y, _z, was) => (was === 'blue' ? (x % 2 ? 'cream' : 'sky') : was));
  // 鳍
  for (const s of [-1, 1]) c.fill(ellipsoid(X + s * 5.6, 3, 10, 1.2, 1.4, 2.4), 'teal');
  // 眼睛、脸蛋
  for (const face of ['left', 'right'] as const) c.decal(face, 14, 4, ['bb', 'bb', 'pp'], { b: 'brown', p: 'pink' });
  c.decal('front', X - 4, 4, ['p......p', 'p......p'], { p: 'pink' });
  // 喷水
  c.fill((x, y, z) => Math.abs(x - X) < 1 && y > 9 && y < 13 && z > 13 && z < 15, 'sky');
  c.fill(sphere(X, 13.4, 14, 1.9), 'mint');
  // 沙洲和草
  c.fill((x, y, z) => y > 8.9 && y < 10 && Math.hypot(x - X, z - 10) < 2.6, 'yellow');
  c.fill((x, y, z) => y > 10 && y < 11 && Math.hypot(x - X, z - 10) < 1.6, 'mint');
  return c;
}
