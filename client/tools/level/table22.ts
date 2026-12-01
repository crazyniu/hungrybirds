// 打印 docs/01 2.2 的关卡表：npx tsx tools/level/table22.ts
import { readFileSync } from 'fs';
import { HomeItem, LevelData, homeCount, homesIn } from '../../assets/scripts/core/critters/level';
import { PLAN } from './plan';

const CFG = new URL('../../assets/resources/config/', import.meta.url);
const NAME: Record<string, string> = { apple: '苹果', mushroom: '蘑菇', umbrella: '雨伞', duck: '小黄鸭', cactus: '仙人掌', strawberry: '草莓', pineapple: '菠萝', cupcake: '杯子蛋糕', penguin: '企鹅', lighthouse: '灯塔', sailboat: '帆船', teapot: '茶壶', train: '小火车', rocket: '火箭', donut: '甜甜圈', castle: '城堡', turtle: '海龟', windmill: '风车', whale: '鲸鱼', treehouse: '大树屋' };
const TIER: Record<string, string> = { teach: '教学', relax: '放松', normal: '普通', hard: '**难**', super: '**超难**' };
const MECH: [string, string][] = [['hide', '蒙布'], ['pair', '两栋结伴'], ['trio', '三栋结伴'], ['snow', '雪'], ['double', '双层'], ['hollow', '树洞'], ['lock', '锁箱'], ['ice', '冰晶区'], ['cages', '竹笼']];
const NEW: Record<number, string> = { 1: '点队首', 2: '转模型', 3: '**蒙布**；加一格', 4: '**结伴**；2 倍', 5: '**雪**；选关 / 地图', 6: '**双层**；手套', 7: '**树洞**；签到', 8: '**钥匙锁箱**', 9: '**冰晶区、竹笼**；大嘴', 10: '八种全有', 11: '每日任务', 13: '转盘', 15: '每日挑战', 20: '第一章最后一关' };
const pct = (x: number) => String(Math.round(x * 100));

for (const p of PLAN) {
  const lv = JSON.parse(readFileSync(new URL(`levels/level_${String(p.id).padStart(4, '0')}.json`, CFG), 'utf8')) as LevelData;
  const m = JSON.parse(readFileSync(new URL(`models/${p.model}.json`, CFG), 'utf8')) as { colors: string[]; cells: string };
  const homes: HomeItem[] = lv.columns.flatMap(c => c.flatMap(it => homesIn(it) as HomeItem[]));
  const n = homes.map(h => h.n + ((h as { n2?: number }).n2 ?? 0));
  const mechs = MECH.filter(([k]) => p.mechs[k as keyof typeof p.mechs]).map(([k, s]) => { const v = p.mechs[k as keyof typeof p.mechs]; return `${s} ${Array.isArray(v) ? v.length : v}`; }).join('、') || '—';
  console.log(`| ${p.id} | ${NAME[p.model]} | ${n.reduce((a, b) => a + b, 0).toLocaleString('en')} | ${m.colors.length} | ${lv.columns.length} | ${homeCount(lv)} | ${Math.min(...n)}–${Math.max(...n)} | ${TIER[lv.tier]} | ${pct(p.skill)} | ${pct(lv.check.skill)} / ${pct(lv.check.random)} | ${mechs} | ${NEW[p.id] ?? '—'} |`);
}
