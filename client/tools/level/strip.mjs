// 把已有关卡里不再出的机关去掉，不重新出题（node client/tools/level/strip.mjs；主人 2026-12-05 晚：没用的玩法删干净）。
// 留着的只有结伴（pair）和蒙布（hide）。去掉的：锁箱、钥匙、啄木鸟、鹦鹉（整项拿掉）；雪盖、绳结（去标记）；
// 双层屋（拆成前后两栋，排在同一列里它后面；它在结伴的一组里就排到这一组后面）；百叶窗、蒙泥、冰晶区（整关的字段）。
// 定稿和降档的队列都改。改过的关通关路线作废：跑完照打印的命令重找（./run.sh level-build <关…> --routes），再 ./run.sh level-verify。
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '../../assets/resources/config/levels');
const DROP = ['lock', 'key', 'pecker', 'parrot'];
const TOP = ['shutters', 'mud', 'ice'];

/** 一列：去掉不出的项和标记，双层拆成两栋 */
function column(col) {
  const out = [];
  /** 拆出来的下面一层：等结伴的那一组排完再放 */
  let wait = [];
  let group;
  const flush = () => {
    out.push(...wait);
    wait = [];
  };
  for (const it of col) {
    if (DROP.includes(it.t)) continue;
    if (it.t !== 'home') {
      flush();
      out.push(it);
      continue;
    }
    if (it.pair !== group) flush();
    group = it.pair;
    const { snow, knot, c2, n2, ...keep } = it;
    out.push(keep);
    if (c2 !== undefined) (group === undefined ? out : wait).push({ t: 'home', c: c2, n: n2 });
  }
  flush();
  return out;
}

const changed = [];
for (const f of readdirSync(DIR).filter((x) => /^level_\d+\.json$/.test(x)).sort()) {
  const path = join(DIR, f);
  const before = readFileSync(path, 'utf8');
  const lv = JSON.parse(before);
  lv.columns = lv.columns.map(column);
  lv.ease = lv.ease.map((cols) => cols.map(column));
  for (const k of TOP) delete lv[k];
  const after = `${JSON.stringify(lv, null, 1)}\n`;
  if (after === before) continue;
  writeFileSync(path, after);
  changed.push(lv.id);
}
console.log(`改了 ${changed.length} 关`);
if (changed.length) console.log(`重找路线：./run.sh level-build ${changed.join(' ')} --routes`);
