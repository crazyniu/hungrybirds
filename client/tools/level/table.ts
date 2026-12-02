// 打印 docs/01 2.2 的关卡表（./run.sh level-build 之后跑一下，贴进文档）：npx tsx tools/level/table.ts
import { HomeItem, homeCount, homesIn } from '../../assets/scripts/core/critters/level';
import { level, model } from './common';
import { Mechs, planOf } from './plan';
import { levelIds } from './common';

const NAME: Record<string, string> = {};
import { readFileSync } from 'node:fs';
import { join as joinPath } from 'node:path';
const CSV = readFileSync(joinPath(__dirname, '../../../i18n/strings.csv'), 'utf8');
for (const m of CSV.matchAll(/^CARD_([A-Z0-9_]+),([^,]+),/gm)) NAME[m[1].toLowerCase()] = m[2];
const TIER: Record<string, string> = { teach: '教学', relax: '松', normal: '普通', hard: '**紧**', super: '**最紧**' };
const MECH: [keyof Mechs, string][] = [['hide', '蒙布'], ['pair', '两窝结伴'], ['trio', '三窝结伴'], ['snow', '雪'], ['double', '双层'], ['hollow', '树洞'], ['lock', '锁箱'], ['ice', '冰晶区'], ['cages', '竹笼'], ['walnut', '核桃'], ['shutters', '百叶窗'], ['knot', '绳结'], ['wall', '木桩墙·啄木鸟'], ['shell', '果壳罩'], ['gold', '金果粒'], ['big', '大果块'], ['mud', '蒙泥'], ['gate', '竹卷帘'], ['glass', '玻璃片'], ['twin', '双色果块']];
const pct = (x: number): string => String(Math.round(x * 100));

for (const p of levelIds().map(planOf)) {
  const lv = level(p.id);
  const m = model(lv.model);
  const n = lv.columns.flatMap((c) => c.flatMap((it) => homesIn(it))).map((h: HomeItem) => h.n + (h.n2 ?? 0));
  const mechs = MECH.filter(([k]) => p.mechs[k]).map(([k, s]) => { const v = p.mechs[k]; return `${s} ${Array.isArray(v) ? v.length : v}`; }).join('、') || '—';
  console.log(`| ${p.id} | ${NAME[lv.model] ?? lv.model} | ${n.reduce((a, b) => a + b, 0).toLocaleString('en')} | ${m.colors.length} | ${lv.columns.length} | ${homeCount(lv)} | ${Math.min(...n)}–${Math.max(...n)} | ${TIER[lv.tier]} | ${pct(p.skill)} / ${pct(p.quick)} | ${pct(lv.check.skill)} / ${pct(lv.check.quick ?? 0)} / ${pct(lv.check.random)} | ${mechs} |`);
}
