// 海龟（第 17 关）：绿龟壳上一块块青的、浅绿的格子，壳边一圈黄，奶油色肚皮，薄荷绿的头和脚蹼，粉脸蛋；壳里一层橙一层品红。
import { Canvas3, ellipsoid, sphere } from '../shape';

const X = 9;
const Z = 8;

export function turtle(): Canvas3 {
  const c = new Canvas3([18, 12, 20]);
  // 头（+z）、脚蹼、尾巴
  c.fill(sphere(X, 5, 16.4, 3.1), 'mint');
  c.fill((x, y, z) => Math.abs(x - X) < 2 && y > 2 && y < 6 && z > 12 && z < 15, 'mint');
  for (const s of [-1, 1]) {
    c.fill(ellipsoid(X + s * 6.4, 2, 12, 2.6, 1.1, 2.6), 'mint');
    c.fill(ellipsoid(X + s * 5.8, 2, 3, 2.2, 1.1, 2.2), 'mint');
  }
  c.fill((x, y, z) => Math.abs(x - X) < 1.1 && y > 1 && y < 3 && z < 3 && z > 0, 'mint');
  // 肚皮
  c.fill((x, y, z) => y > 1 && y < 2 && ((x - X) / 5.6) ** 2 + ((z - Z) / 6) ** 2 <= 1, (x, _y, z) => ((z - 2) % 4 === 0 || x === X ? 'yellow' : 'cream'));
  // 壳边
  c.fill((x, y, z) => y > 2 && y < 3 && ((x - X) / 6.8) ** 2 + ((z - Z) / 7.2) ** 2 <= 1, 'yellow');
  // 壳
  const shell = ellipsoid(X, 3, Z, 6.2, 6, 6.7);
  c.fill((x, y, z) => y > 3 && shell(x, y, z), 'green');
  c.layer((n, was, x, y) => {
    if (was === 'green') return n === 1 ? 'orange' : n === 2 ? 'magenta' : n === 3 ? (y > 4 ? 'lime' : 'cream') : was;
    if (was === 'yellow' && n >= 1 && y === 2) return x % 2 ? 'orange' : 'magenta';
    return was;
  });
  // 壳上的格子：前后三排、每排左右对称，隔着绿缝
  c.paint((_x, y) => y > 3, (x, _y, z, was) => {
    if (was !== 'green') return was;
    const row = Math.floor((z - 1) / 5);
    const u = Math.abs(x + 0.5 - X);
    if ((z - 1) % 5 === 4 || z === 0 || (u > 1 && u < 3 && Math.floor(u) === 2)) return was;
    return (row + (u < 2 ? 0 : 1)) % 2 ? 'teal' : 'lime';
  });
  // 眼睛、脸蛋
  c.decal('front', X - 3, 3, ['bb..bb', 'bb..bb', 'pp..pp', 'pp..pp'], { b: 'brown', p: 'pink' });
  return c;
}
