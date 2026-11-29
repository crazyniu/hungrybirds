// 生成一关（./run.sh level-build <关>）：切屋 → 按埋深排队 → 机器人量 → 存参考解，写 config/levels/level_XXXX.json。
// 做法见 docs/02 7.4、7.5。模型先用 ./run.sh model 生成好。
import { mkdirSync, writeFileSync } from 'node:fs';
import { playBlind, playSmart, replay } from '../../assets/scripts/core/birds/bot';
import { LevelData, QueueItem, checkLevel } from '../../assets/scripts/core/birds/level';
import { ModelData, Voxels, isExposed } from '../../assets/scripts/core/birds/voxels';
import { Rng } from '../../assets/scripts/core/rng/rng';
import { LEVELS, levelPath, model, playConfig } from './common';
import { LevelPlan, PLAN } from './plan';

const play = playConfig();
const SCRIPTS = 12;
const RUNS = 100;

/** 每种颜色的平均埋深（外露 = 0） */
function depths(v: Voxels): number[] {
  const out = v.outside(v.grid);
  const d = new Int16Array(v.n).fill(-1);
  let front: number[] = [];
  for (let b = 0; b < v.n; b++)
    if (isExposed(v, out, b)) {
      d[b] = 0;
      front.push(b);
    }
  for (let k = 1; front.length > 0; k++) {
    const next: number[] = [];
    for (const b of front)
      for (let f = 0; f < 6; f++) {
        const o = v.grid[v.cellOf[b] + v.step[f]];
        if (o >= 0 && d[o] < 0) {
          d[o] = k;
          next.push(o);
        }
      }
    front = next;
  }
  return v.byColor.map((l) => l.reduce((a, b) => a + d[b], 0) / Math.max(1, l.length));
}

/** 按每屋只数的范围切屋：各色按块数分栋数，总和正好，大小错开一点 */
function cut(m: ModelData, v: Voxels, p: LevelPlan, rng: Rng): QueueItem[][] {
  const units = v.byColor.map((l) => l.length);
  // 每种颜色至少这么多栋，剩下的一栋一栋给现在平均最大的
  const counts = units.map((u) => Math.max(1, Math.ceil(u / p.size[1])));
  for (let left = p.houses - counts.reduce((x, y) => x + y, 0); left > 0; left--) {
    const c = units.map((u, i) => ({ i, next: u / (counts[i] + 1), now: u / counts[i] })).filter((x) => x.next >= p.size[0]).sort((x, y) => y.now - x.now)[0];
    if (!c) break;
    counts[c.i]++;
  }
  return units.map((u, c) => {
    const k = counts[c];
    const base = Math.floor(u / k);
    const sizes = Array.from({ length: k }, (_, i) => base + (i < u - base * k ? 1 : 0));
    // 两两挪几只，数字不要都一样
    for (let i = 0; i + 1 < k; i += 2) {
      const room = Math.min(3, p.size[1] - sizes[i], sizes[i + 1] - p.size[0]);
      const move = room > 0 ? rng.rangeI(0, room) : 0;
      sizes[i] += move;
      sizes[i + 1] -= move;
    }
    return sizes.map((n): QueueItem => ({ t: 'house', c: m.colors[c], n }));
  });
}

/** 按埋深从浅到深，轮流发到各列 */
function deal(groups: QueueItem[][], depth: number[], p: LevelPlan, rng: Rng): QueueItem[][] {
  // 埋深差不到半层的算同一层，同一层里块多的颜色先来（第 1 关先点的是果身，不是叶子）
  const units = groups.map((g) => g.reduce((a, it) => a + it.n, 0));
  const order = groups.map((_, i) => i).sort((a, b) => Math.round(depth[a] * 2) - Math.round(depth[b] * 2) || units[b] - units[a]);
  const all = order.flatMap((c) => groups[c].map((it) => ({ it, d: depth[c] })));
  if (p.start === 'shuffle') rng.shuffle(all);
  const cols: QueueItem[][] = Array.from({ length: p.columns }, () => []);
  all.forEach(({ it }, i) => cols[i % p.columns].push(it));
  return cols;
}

function build(p: LevelPlan): void {
  const m = model(p.model);
  const v = new Voxels(m);
  const depth = depths(v);
  console.log(`第 ${p.id} 关 ${p.model}：${v.n} 块，${m.colors.map((c, i) => `${c} ${v.byColor[i].length}（埋深 ${depth[i].toFixed(2)}）`).join('、')}`);
  for (let seed = 1; seed <= 40; seed++) {
    const rng = new Rng(p.id * 7919 + seed);
    const lv: LevelData = {
      v: 1,
      id: p.id,
      model: p.model,
      tier: p.tier,
      slots: 5,
      view: p.view,
      prefill: [],
      columns: deal(cut(m, v, p, rng), depth, p, rng),
      ease: [],
      solution: [],
      check: { pass: 0, random: 0, runs: RUNS, seed, scripts: SCRIPTS },
    };
    const bad = checkLevel(lv, m, play.palette);
    if (bad.length) throw new Error(bad.join('；'));
    // 参考解：会打的赢了的一局，而且 12 套朝向脚本都过
    let best = null;
    for (let k = 1; k <= 20 && !best; k++) {
      const r = playSmart(lv, m, play.rules, seed * 100 + k, { ...play.bot, slip: 0 });
      if (!r.won) continue;
      lv.solution = r.taps;
      const fails = Array.from({ length: SCRIPTS }, (_, s) => replay(lv, m, play.rules, s, 1000 + s, play.bot.eyeRadii)).filter((x) => x !== null);
      if (fails.length === 0) best = r;
    }
    if (!best) continue;
    let pass = 0;
    let random = 0;
    let sec = 0;
    let fly = 0;
    for (let k = 0; k < RUNS; k++) {
      const a = playSmart(lv, m, play.rules, 50000 + k, play.bot);
      if (a.won) pass++;
      sec += a.seconds;
      fly = Math.max(fly, a.flying);
      if (playBlind(lv, m, play.rules, 90000 + k, false).won) random++;
    }
    lv.check.pass = pass / RUNS;
    lv.check.random = random / RUNS;
    console.log(`  种子 ${seed}：会打 ${pass}%、乱点 ${random}%，平均 ${(sec / RUNS).toFixed(0)} 秒，最多 ${fly} 只在飞，参考解 ${lv.solution.length} 下`);
    if (lv.check.pass < p.pass - 0.005 || lv.check.random < p.random - 0.1) continue;
    mkdirSync(LEVELS, { recursive: true });
    writeFileSync(levelPath(p.id), `${JSON.stringify(lv, null, 1)}\n`);
    console.log(`✓ 写好 ${levelPath(p.id)}`);
    return;
  }
  console.error('✗ 没挑到合适的');
  process.exit(1);
}

const ids = process.argv.slice(2).map(Number).filter((x) => x > 0);
for (const p of PLAN) if (ids.length === 0 || ids.includes(p.id)) build(p);
