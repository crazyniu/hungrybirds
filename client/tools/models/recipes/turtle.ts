// 海龟（第 17 关）：绿龟壳上一块块青的、浅绿的格子，壳边一圈黄，奶油色肚皮，薄荷绿的头和脚蹼，粉脸蛋；壳里一层橙、一层品红、芯是天蓝的。
import { Canvas3, ellipsoid, sphere } from '../shape';

const X = 10.5;
const Z = 9;

export function turtle(): Canvas3 {
  const c = new Canvas3([21, 13, 22]);
  // 头（+z）、脚蹼、尾巴
  c.fill(sphere(X, 5.6, 18, 3.6), 'mint');
  c.fill((x, y, z) => Math.abs(x - X) < 2.6 && y > 2 && y < 6 && z > 13 && z < 17, 'mint');
  for (const s of [-1, 1]) {
    c.fill(ellipsoid(X + s * 7.4, 2.4, 13.4, 3, 1.4, 3), 'mint');
    c.fill(ellipsoid(X + s * 6.6, 2.4, 3.6, 2.6, 1.4, 2.6), 'mint');
  }
  c.fill(ellipsoid(X, 2.4, 1.4, 1.2, 1.2, 1.8), 'mint');
  // 肚皮
  c.fill((x, y, z) => y > 1 && y < 2 && ((x - X) / 6.2) ** 2 + ((z - Z) / 6.6) ** 2 <= 1, (x, _y, z) => ((z - 2) % 4 === 0 || Math.abs(x + 0.5 - X) < 0.6 ? 'yellow' : 'cream'));
  // 壳边
  c.fill((x, y, z) => y > 2 && y < 4 && ((x - X) / 7.6) ** 2 + ((z - Z) / 8) ** 2 <= 1, 'yellow');
  // 壳
  const shell = ellipsoid(X, 3.4, Z, 7, 7.6, 7.4);
  c.fill((x, y, z) => y > 4 && shell(x, y, z), 'green');
  c.layer((n, was, x, y) => {
    if (was === 'green') return n === 0 ? was : n === 1 ? 'orange' : n === 2 ? 'magenta' : n === 3 ? 'lime' : 'sky';
    if (was === 'yellow' && n >= 1 && y >= 2) return n >= 2 ? 'cream' : x % 2 ? 'orange' : 'magenta';
    return was;
  });
  // 壳上的格子：前后三排、每排左右对称，隔着绿缝
  c.paint((_x, y) => y > 4, (x, _y, z, was) => {
    if (was !== 'green') return was;
    const row = Math.floor((z - 1) / 6);
    const u = Math.abs(x + 0.5 - X);
    if ((z - 1) % 6 === 5 || z <= 1 || Math.floor(u + 0.5) === 3) return was;
    return (row + (u < 2.6 ? 0 : 1)) % 2 ? 'teal' : 'lime';
  });
  // 眼睛、脸蛋
  c.stamp('front', (u, v) => (Math.abs(Math.abs(u - X) - 1.5) < 1 && Math.abs(v - 7) < 1 ? 'brown' : Math.hypot(Math.abs(u - X) - 2.6, v - 4.6) < 1.3 ? 'pink' : undefined), ['mint']);
  return c;
}
