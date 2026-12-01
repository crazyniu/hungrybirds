// 打印 docs/01 2.2 的关卡表（./run.sh level-build 之后跑一下，贴进文档）：npx tsx tools/level/table.ts
import { HomeItem, homeCount, homesIn } from '../../assets/scripts/core/critters/level';
import { level, model } from './common';
import { Mechs, planOf } from './plan';
import { levelIds } from './common';

const NAME: Record<string, string> = { apple: '苹果', mushroom: '蘑菇', umbrella: '雨伞', duck: '小黄鸭', cactus: '仙人掌', strawberry: '草莓', pineapple: '菠萝', cupcake: '杯子蛋糕', penguin: '企鹅', lighthouse: '灯塔', sailboat: '帆船', teapot: '茶壶', train: '小火车', rocket: '火箭', donut: '甜甜圈', castle: '城堡', turtle: '海龟', windmill: '风车', whale: '鲸鱼', treehouse: '大树屋', dog: '小狗', bunny: '兔子', chick: '小鸡', fox: '狐狸', snowman: '雪人', fish: '小鱼', cherries: '樱桃', pear: '梨', panda: '熊猫', carrot: '胡萝卜', melon: '西瓜', bear: '小熊', icecream: '冰淇淋', butterfly: '蝴蝶', frog: '青蛙', bell: '铃铛', cake: '蛋糕', ladybird: '瓢虫', pig: '小猪', tulip: '郁金香', pizza: '披萨', owl: '猫头鹰', sunflower: '向日葵', octopus: '章鱼', burger: '汉堡', tree: '大树', crab: '螃蟹', star: '星星', teddy: '玩具熊', clover: '四叶草', elephant: '大象', avocado: '牛油果', corn: '玉米', crown: '皇冠', robot: '机器人', grapes: '葡萄', gift: '礼物', balloon: '气球', ghost: '小幽灵', house: '小房子', car: '小汽车', heart: '爱心', saucer: '飞碟', airballoon: '热气球', cat: '小猫' };
import { readFileSync } from 'node:fs';
import { join as joinPath } from 'node:path';
const CSV = readFileSync(joinPath(__dirname, '../../../i18n/strings.csv'), 'utf8');
for (const m of CSV.matchAll(/^MODEL_([A-Z0-9_]+),([^,]+),/gm)) NAME[m[1].toLowerCase()] = m[2];
const TIER: Record<string, string> = { teach: '教学', relax: '松', normal: '普通', hard: '**紧**', super: '**最紧**' };
const MECH: [keyof Mechs, string][] = [['hide', '蒙布'], ['pair', '两窝结伴'], ['trio', '三窝结伴'], ['snow', '雪'], ['double', '双层'], ['hollow', '树洞'], ['lock', '锁箱'], ['ice', '冰晶区'], ['cages', '竹笼'], ['walnut', '核桃'], ['shutters', '百叶窗'], ['knot', '绳结'], ['wall', '木桩墙·啄木鸟'], ['shell', '果壳罩'], ['gold', '金果粒']];
const pct = (x: number): string => String(Math.round(x * 100));

for (const p of levelIds().map(planOf)) {
  const lv = level(p.id);
  const m = model(lv.model);
  const n = lv.columns.flatMap((c) => c.flatMap((it) => homesIn(it))).map((h: HomeItem) => h.n + (h.n2 ?? 0));
  const mechs = MECH.filter(([k]) => p.mechs[k]).map(([k, s]) => { const v = p.mechs[k]; return `${s} ${Array.isArray(v) ? v.length : v}`; }).join('、') || '—';
  console.log(`| ${p.id} | ${NAME[lv.model] ?? lv.model} | ${n.reduce((a, b) => a + b, 0).toLocaleString('en')} | ${m.colors.length} | ${lv.columns.length} | ${homeCount(lv)} | ${Math.min(...n)}–${Math.max(...n)} | ${TIER[lv.tier]} | ${pct(p.skill)} | ${pct(lv.check.skill)} / ${pct(lv.check.random)} | ${mechs} |`);
}
