// 老关的数字对上模型，不重新出题（npx tsx tools/level/rebalance.ts [起] [止]；2026-12-05 晚，issue #87）。
// 12-05 砍木桩墙时模型里的墙块改成了别的颜色，用这些模型的老关没重出，队列上每种颜色的只数和模型对不上，打不完。
// 这里只改只数：每种颜色差多少，摊到这种颜色已有的窝上（每窝 HOME_MIN–HOME_MAX）；摊不下的在最短的列末尾补一窝，
// 多出来的窝从后往前去掉（不动结伴、蒙布的）。先后、列、机关都不动。定稿和降档的队列都改。改过的关照打印的命令重找通关路线。
import { writeFileSync } from 'node:fs';
import { HOME_MAX, HOME_MIN, HomeItem, LevelData, QueueItem, isProp, levelColors } from '../../assets/scripts/core/critters/level';
import { Voxels } from '../../assets/scripts/core/critters/voxels';
import { level, levelIds, levelPath, model } from './common';

type Col = QueueItem[];

/** 一副队列里 c 色的窝凑成 want 只；凑不成返回 false */
function fit(cols: Col[], c: string, want: number): boolean {
  const homes = cols.flat().filter((it): it is HomeItem => it.t === 'home' && it.c === c && it.c2 === undefined);
  const plain = (h: HomeItem): boolean => h.pair === undefined && !h.hide;
  // 窝太多：从后往前去掉没有机关的
  while (homes.length * HOME_MIN > want) {
    const k = [...homes].reverse().findIndex(plain);
    if (k < 0) return false;
    const h = homes.splice(homes.length - 1 - k, 1)[0];
    for (const col of cols) {
      const i = col.indexOf(h);
      if (i >= 0) col.splice(i, 1);
    }
  }
  // 窝太少：最短的列末尾补
  while (homes.length * HOME_MAX < want) {
    const h: HomeItem = { t: 'home', c, n: HOME_MIN };
    cols.reduce((a, b) => (b.length < a.length ? b : a)).push(h);
    homes.push(h);
  }
  if (homes.length === 0) return want === 0;
  // 按原来的大小摊，每窝夹在 HOME_MIN–HOME_MAX 里，零头从前往后补
  const total = homes.reduce((a, h) => a + h.n, 0) || homes.length;
  let left = want;
  homes.forEach((h, i) => {
    const rest = homes.length - 1 - i;
    const share = Math.round((want * (h.n || 1)) / total);
    h.n = Math.max(HOME_MIN, Math.min(HOME_MAX, share, left - rest * HOME_MIN));
    left -= h.n;
  });
  for (const h of homes) {
    if (left === 0) break;
    const d = left > 0 ? Math.min(left, HOME_MAX - h.n) : Math.max(left, HOME_MIN - h.n);
    h.n += d;
    left -= d;
  }
  return left === 0;
}

const [from, to] = [Number(process.argv[2] ?? 51), Number(process.argv[3] ?? 1000)];
const changed: number[] = [];
const failed: number[] = [];
for (const id of levelIds().filter((x) => x >= from && x <= to)) {
  const lv: LevelData = level(id);
  const m = model(lv.model);
  const names = levelColors(lv, m);
  const units = new Voxels(m).byColor.map((l) => l.length);
  let touched = false;
  let ok = true;
  for (const cols of [lv.columns, ...lv.ease] as Col[][]) {
    const sum = names.map(() => 0);
    for (const it of cols.flat()) if (it.t === 'home') for (const [c, n] of [[it.c, it.n], ...(it.c2 ? [[it.c2, it.n2 ?? 0]] : [])] as [string, number][]) sum[names.indexOf(c)] += n;
    names.forEach((c, i) => {
      if (isProp(c) || sum[i] === units[i]) return;
      touched = true;
      if (!fit(cols, c, units[i])) ok = false;
    });
  }
  if (!touched) continue;
  if (!ok) {
    failed.push(id);
    continue;
  }
  writeFileSync(levelPath(id), `${JSON.stringify(lv, null, 1)}\n`);
  changed.push(id);
}
console.log(`改了 ${changed.length} 关${failed.length ? `，凑不上的 ${failed.length} 关：${failed.join(' ')}` : ''}`);
if (changed.length) console.log(`重找通关路线：./run.sh level-build ${changed.join(' ')} --routes`);
