// 关卡卡片（docs/13「关卡卡片」）：每一关用到的模型画一张 3D 的图，摆在一张只给它用的背景前面，WebP，进 assets/resources/card/m_<模型>.webp；
// 收藏页过了哪一关就亮哪一张。顺手写 config/level_models.json（第几关是哪个模型，收藏页用它，不用把每关的文件都读一遍）。
// 用法：npx tsx tools/models/cards.ts [背景图目录]（./run.sh model-cards）。背景是 bg01–bg13 十三张（出图需求在 art/briefs，
// 原图不进仓库，默认在 art/raw/hungrybirds/batch1202），每张 4×4 = 16 块，一共 208 块；每个模型挑一块搭它的，谁都不重样。
// 没有背景图时画在纯色底上。和模型预览同一个软件光栅（preview.ts），不用 3D 库。
import { existsSync, mkdirSync, readdirSync, unlinkSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import type { PlayConfig } from '../../assets/scripts/core/critters/play';
import { mul, tip, yaw } from '../../assets/scripts/core/critters/turn';
import { level, levelIds, model } from '../level/common';
import { shot } from './preview';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '../../assets/resources/card');
/** 卡片多宽、多高；模型画多大 */
export const CARD_W = 288;
export const CARD_H = 336;
const FIG = 262;

/** 十三张背景各是什么地方；模型去哪几张里挑（先挑前面的，挑完了用别的） */
const GARDEN = 1, SEASIDE = 2, WOODS = 3, SKY = 4, TOWN = 5, NIGHT = 6, SNOW = 7, SPACE = 8, CANDY = 9, SEA = 10, DESERT = 11, ROOM = 12, HILLS = 13;
const FITS: [RegExp, number[]][] = [
  [/^(fish|octopus|starfish|seahorse|puffer|lobster|jellyfish|submarine|shark|seaturtle|bluewhale|whale|dolphin|stingray|squid|shell)$/, [SEA, SEASIDE]],
  [/^(crab|lighthouse|beacon|yacht|parasol|umbrella|flamingo|seal|otter|coconut|kite|ananas|pineapple)$/, [SEASIDE, HILLS]],
  [/^(penguin|snowman|snowball|polarbear|walrus|igloo|beanie|mitten|snowglobe|pine)$/, [SNOW, HILLS]],
  [/^(rocket|saucer|spaceship|planet|telescope|robot)$/, [SPACE, NIGHT]],
  [/^(star|moon|owl|ghost|bat|bulb|moth|hedgehog|raccoon)$/, [NIGHT, WOODS]],
  [/^(balloon|airballoon|plane|helicopter|raincloud|sun|toucan|parrot|dragon|unicorn|heart|butterfly|dragonfly)$/, [SKY, GARDEN]],
  [/^(cupcake|cake|icecream|candy|popsicle|doughnut|cookie|muffin|macaron|icecreamtruck|partyhat|milk)$/, [CANDY, ROOM]],
  [/^(cactus|cactuspot|camel|lion|giraffe|zebra|rhino|chameleon|chili|tortoise|dino|chest|kangaroo)$/, [DESERT, HILLS]],
  [/^(bus|car|house|tram|policecar|firetruck|scooter|loco|tower|treehouse|windmillhouse|fort|tractor|crown|pizza|fries|burger|hotdog|sushi)$/, [TOWN, HILLS]],
  [/^(teapot|bell|teddy|gift|guitar|gamepad|phone|camera|piano|toydrum|trumpet|clock|backpack|piggybank|trophy|medal|magnet|fishbowl|rockinghorse|sneaker|egg|cat|hamster|mouse)$/, [ROOM, TOWN]],
  [/^(bear|fox|panda|redpanda|koala|monkey|tiger|squirrel|deer|beaver|mushroom|toadstool|acorn|leaf|tree|tent|frog|turtle|snail|toad)$/, [WOODS, HILLS]],
  [/^(llama|goat|sheep|cow|elephant|hippo|swan|duck|duckling|rainboot)$/, [HILLS, GARDEN]],
];

const cleaned = (name: string): number[] => FITS.find(([re]) => re.test(name))?.[1] ?? [GARDEN, HILLS];

/** 每个模型一块背景：先照搭不搭挑，同一张里按顺序往下拿，拿完了用剩下的 */
export function backdrops(names: readonly string[], have: readonly number[]): Map<string, [number, number]> {
  const left = new Map(have.map((b) => [b, Array.from({ length: 16 }, (_, i) => i)]));
  const out = new Map<string, [number, number]>();
  const take = (name: string, sheets: readonly number[]): boolean => {
    for (const b of sheets) {
      const i = left.get(b)?.shift();
      if (i === undefined) continue;
      out.set(name, [b, i]);
      return true;
    }
    return false;
  };
  const late = names.filter((n) => !take(n, cleaned(n)));
  for (const n of late) take(n, [GARDEN, HILLS, SKY, WOODS, TOWN, SEASIDE, CANDY, DESERT, NIGHT, ROOM, SNOW, SEA, SPACE]);
  return out;
}

/** 一块背景切成卡片大小（四边各去掉两像素：相邻两块的缝） */
async function backdrop(file: string, i: number): Promise<Buffer> {
  const { width = 0 } = await sharp(file).metadata();
  const s = width / 4;
  const inset = 3;
  const h = Math.round(s - inset * 2);
  const w = Math.round((h * CARD_W) / CARD_H);
  const left = Math.round((i % 4) * s + inset + (h - w) / 2);
  const top = Math.round(Math.floor(i / 4) * s + inset);
  return sharp(file).extract({ left, top, width: w, height: h }).resize(CARD_W, CARD_H).removeAlpha().png().toBuffer();
}

/** 模型的透明图：两种底色各画一遍，一样的点是模型 */
async function figure(name: string, play: PlayConfig): Promise<Buffer> {
  const n = FIG * 2;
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
  return sharp(px, { raw: { width: n, height: n, channels: 4 } }).resize(FIG, FIG).png().toBuffer();
}

async function main(): Promise<void> {
  const dir = process.argv[2] ?? join(HERE, '../../../art/raw/hungrybirds/batch1202');
  const play = JSON.parse(readFileSync(join(HERE, '../../assets/resources/config/play.json'), 'utf8')) as PlayConfig;
  mkdirSync(OUT, { recursive: true });
  const byLevel = levelIds().map((id) => level(id).model);
  writeFileSync(join(HERE, '../../assets/resources/config/level_models.json'), `${JSON.stringify(byLevel)}\n`);
  const names = [...new Set(byLevel)];
  const file = (b: number): string => join(dir, `bg${String(b).padStart(2, '0')}.png`);
  const have = Array.from({ length: 13 }, (_, i) => i + 1).filter((b) => existsSync(file(b)));
  const at = backdrops(names, have);
  // 地上一摊软影子
  const shade = Buffer.from(`<svg width="${CARD_W}" height="${CARD_H}"><defs><radialGradient id="g"><stop offset="0" stop-color="#20304a" stop-opacity="0.36"/><stop offset="1" stop-color="#20304a" stop-opacity="0"/></radialGradient></defs><ellipse cx="${CARD_W / 2}" cy="${CARD_H * 0.8}" rx="${CARD_W * 0.36}" ry="22" fill="url(#g)"/></svg>`);
  for (const name of names) {
    const spot = at.get(name);
    const base = spot ? await backdrop(file(spot[0]), spot[1]) : await sharp({ create: { width: CARD_W, height: CARD_H, channels: 3, background: '#DCEEFF' } }).png().toBuffer();
    await sharp(base)
      .composite([
        { input: shade, left: 0, top: 0 },
        { input: await figure(name, play), left: Math.round((CARD_W - FIG) / 2), top: Math.round(CARD_H * 0.46 - FIG / 2) },
      ])
      .webp({ quality: 82 })
      .toFile(join(OUT, `m_${name}.webp`));
  }
  // 不用了的卡片删掉
  const keep = new Set(names.map((n) => `m_${n}.webp`));
  for (const f of readdirSync(OUT)) if (/^m_.*\.webp(\.meta)?$/.test(f) && !keep.has(f.replace(/\.meta$/, ''))) unlinkSync(join(OUT, f));
  console.log(`${names.length} 张卡片（背景 ${at.size} 块不重样）→ assets/resources/card/m_*.webp，${byLevel.length} 关的模型表 → config/level_models.json`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) void main();
