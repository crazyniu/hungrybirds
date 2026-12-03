// 关卡卡片（docs/13「关卡卡片」）：每一关用到的模型画一张 3D 的图，放在一块圆角的浅色上（不带背景图，主人 2026-12-02），WebP，进 assets/resources/card/m_<模型>.webp；
// 收藏页过了哪一关就亮哪一张。顺手写 config/level_models.json（第几关是哪个模型，收藏页用它，不用把每关的文件都读一遍）。
// 用法：npx tsx tools/models/cards.ts（./run.sh model-cards）。和模型预览同一个软件光栅（preview.ts），不用 3D 库。
import { mkdirSync, readdirSync, unlinkSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import type { PlayConfig } from '../../assets/scripts/core/critters/play';
import { bothFaces, cieLab, deltaE, hexRgb } from '../../assets/scripts/core/critters/shade';
import { mul, tip, yaw } from '../../assets/scripts/core/critters/turn';
import { Voxels, isExposed } from '../../assets/scripts/core/critters/voxels';
import { level, levelIds, model } from '../level/common';
import { shot } from './preview';
import { baseOf } from './sprite';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '../../assets/resources/card');
/** 卡片图多大、圆角；模型画多大 */
const CARD = 256;
const ROUND = 30;
const FIG = 214;
/** 换装卡片的 WebP 质量（原卡 84） */
const QUALITY_RESKIN = Number(process.argv.find((a) => a.startsWith('--q='))?.slice(4) ?? 70);

/** 卡片的底色：六种浅色里挑一种和模型上的颜色最分得开的（面积大的颜色要紧） */
const TINTS = ['#A9DDB2', '#A8D4F2', '#FFCFA6', '#CBBCF4', '#FFE08F', '#F9B9D2'];

function tintOf(name: string, play: PlayConfig): string {
  const m = model(name);
  const v = new Voxels(m);
  const out = v.outside(v.grid);
  const seen = m.colors.map(() => 0);
  for (let b = 0; b < v.n; b++) if (isExposed(v, out, b)) seen[v.color[b]]++;
  const all = seen.reduce((x, y) => x + y, 0);
  let best = TINTS[0];
  let top = -1;
  for (const t of TINTS) {
    const bg = cieLab(hexRgb(t));
    // 占得多的颜色里和底色最像的那个差多少；小块的少算
    const gap = Math.min(...m.colors.map((c, i) => (seen[i] / all < 0.02 ? 99 : Math.min(...bothFaces(play.palette[c] ?? '#888888', play.shade).map((f) => deltaE(f, bg))) * (seen[i] / all < 0.12 ? 1.5 : 1))));
    if (gap > top) {
      top = gap;
      best = t;
    }
  }
  return best;
}

/** 模型的透明图：两种底色各画一遍，一样的点是模型 */
async function figure(name: string, play: PlayConfig): Promise<Buffer> {
  const n = 520;
  const turn = mul(tip(14), yaw(-24));
  const a = shot(model(name), turn, n, play, [255, 0, 255]);
  const b = shot(model(name), turn, n, play, [0, 255, 0]);
  const px = Buffer.alloc(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const on = a[i * 3] === b[i * 3] && a[i * 3 + 1] === b[i * 3 + 1] && a[i * 3 + 2] === b[i * 3 + 2];
    px[i * 4] = on ? a[i * 3] : 255;
    px[i * 4 + 1] = on ? a[i * 3 + 1] : 255;
    px[i * 4 + 2] = on ? a[i * 3 + 2] : 255;
    px[i * 4 + 3] = on ? 255 : 0;
  }
  return sharp(px, { raw: { width: n, height: n, channels: 4 } }).trim().resize(FIG, FIG, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
}

async function main(): Promise<void> {
  const play = JSON.parse(readFileSync(join(HERE, '../../assets/resources/config/play.json'), 'utf8')) as PlayConfig;
  mkdirSync(OUT, { recursive: true });
  const byLevel = levelIds().map((id) => level(id).model);
  writeFileSync(join(HERE, '../../assets/resources/config/level_models.json'), `${JSON.stringify(byLevel)}\n`);
  // 一关一张（主人 2026-12-03：卡片和关卡数对上）：第 201 关起换装的造型也画，和原卡同名、带款号（收藏页、结算里加）。
  // 换装的压得狠一点（包里多 800 张）；--only=名字,名字 只画这几张（试大小用）
  const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7).split(',');
  const names = [...new Set(byLevel)].filter((n) => !only || only.includes(n));
  for (const name of names) {
    // 圆角的一块浅色、脚下一摊软影子
    const base = Buffer.from(
      `<svg width="${CARD}" height="${CARD}"><defs><radialGradient id="g"><stop offset="0" stop-color="#20304a" stop-opacity="0.22"/><stop offset="1" stop-color="#20304a" stop-opacity="0"/></radialGradient></defs><rect width="${CARD}" height="${CARD}" rx="${ROUND}" fill="${tintOf(name, play)}"/><ellipse cx="${CARD / 2}" cy="${CARD * 0.9}" rx="${CARD * 0.34}" ry="16" fill="url(#g)"/></svg>`,
    );
    await sharp(base)
      .composite([{ input: await figure(name, play), left: Math.round((CARD - FIG) / 2), top: Math.round((CARD - FIG) / 2) }])
      .webp({ quality: baseOf(name).round === 1 ? 84 : QUALITY_RESKIN, effort: 6 })
      .toFile(join(OUT, `m_${name}.webp`));
  }
  // 不用了的卡片删掉（只画几张的时候不删）
  if (only) return;
  const keep = new Set(names.map((n) => `m_${n}.webp`));
  for (const f of readdirSync(OUT)) if (/^m_.*\.webp(\.meta)?$/.test(f) && !keep.has(f.replace(/\.meta$/, ''))) unlinkSync(join(OUT, f));
  console.log(`${names.length} 张卡片→ assets/resources/card/m_*.webp，${byLevel.length} 关的模型表 → config/level_models.json`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) void main();
