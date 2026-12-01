// 关卡卡片（docs/13「关卡卡片」）：每一关用到的模型画一张 3D 的图，WebP，进 assets/resources/card/m_<模型>.webp；收藏页过了哪一关就亮哪一张。
// 顺手写 config/level_models.json（第几关是哪个模型，收藏页、关卡名用它，不用把每关的文件都读一遍）。
// 用法：npx tsx tools/models/cards.ts（./run.sh model-cards）。和模型预览同一个软件光栅（preview.ts），不用 3D 库。
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import type { PlayConfig } from '../../assets/scripts/core/critters/play';
import { mul, tip, yaw } from '../../assets/scripts/core/critters/turn';
import { level, levelIds, model } from '../level/common';
import { shot } from './preview';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '../../assets/resources/card');
const SIZE = 320;

async function main(): Promise<void> {
  const play = JSON.parse(readFileSync(join(HERE, '../../assets/resources/config/play.json'), 'utf8')) as PlayConfig;
  mkdirSync(OUT, { recursive: true });
  const byLevel = levelIds().map((id) => level(id).model);
  writeFileSync(join(HERE, '../../assets/resources/config/level_models.json'), `${JSON.stringify(byLevel)}\n`);
  const names = [...new Set(byLevel)];
  for (const name of names) {
    // 画大一倍再缩小：边缘不锯齿
    const big = shot(model(name), mul(tip(16), yaw(-26)), SIZE * 2, play, [244, 248, 255]);
    await sharp(big, { raw: { width: SIZE * 2, height: SIZE * 2, channels: 3 } }).resize(SIZE, SIZE).webp({ quality: 84 }).toFile(join(OUT, `m_${name}.webp`));
  }
  console.log(`${names.length} 张卡片 → assets/resources/card/m_*.webp，${byLevel.length} 关的模型表 → config/level_models.json`);
}

void main();
