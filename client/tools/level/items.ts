// 带道具和续玩打一遍：按局内代打的打法；快卡住先用道具（每样最多 1 次），真卡关了续玩（最多 8 次）。报：续玩几次、用了几样道具、剩几块。
// ✓ 三局里有过的、最少续玩不超过 3 次；△ 过得去但续玩多；✗ 三局都没过，要重出（docs/02 7.5）。有 ✗ 的退出码是 1（脚本里接着用能看出来）。
// 用法：./run.sh level-items 1 2 3 …（不写就是全部关）
import * as R from '../../assets/scripts/core/critters/rules';
import { levelColors } from '../../assets/scripts/core/critters/level';
import { Sim, extraOf, queueOf } from '../../assets/scripts/core/critters/fast';
import { rotateHint } from '../../assets/scripts/core/critters/hint';
import { eyeOf, startTurn, turned } from '../../assets/scripts/core/critters/turn';
import { Rng } from '../../assets/scripts/core/rng/rng';
import { level, levelIds, model, playConfig } from './common';
import { planOf } from './plan';
const play = playConfig(); const P = R.Status;
const args = process.argv.slice(2).length ? process.argv.slice(2) : levelIds().map(String); const N = 3;
for (const id of args.map(Number)) {
  try {
  const lv = level(id), m = model(planOf(id).model), names = levelColors(lv, m);
  const out: string[] = []; let pass = 0, best = 99;
  for (let k = 1; k <= N; k++) {
    const s = R.GameState.fromLevel(lv, m, play.rules, k, 0); s.speed = 3;
    let sim = new Sim(m, s.slots.length, extraOf(lv), play.rules.shown);
    const dist = s.vox.radius * play.bot.eyeRadii; let turn = startTurn(lv.view); let n = 0; const used: Record<string, number> = {}; const rng = new Rng(k);
    const go = (key: string, f: () => unknown[]) => !used[key] && f().length > 0 ? ((used[key] = 1), true) : false;
    const item = (): boolean => {
      if (s.critters.length) return false;
      const idle = [...s.homes()].filter(([, h]) => !R.anyExposed(s, h.c)).length;
      if (R.canTap(s) && !(s.freeSlots <= 1 && idle >= s.slots.length - 1)) return false;
      return go('slot', () => R.useSlot(s)) || go('glove', () => { for (let r = 1; r < play.rules.shown; r++) for (let c = 0; c < s.columns.length; c++) { const it = s.columns[c][r]; if (it?.t === 'home' && R.canGlove(s, c, r) && R.anyExposed(s, s.colors.indexOf(it.c))) return R.useGlove(s, c, r); } return []; })
        || go('clear', () => { const q = new Map<number, number>(); for (const [, h] of s.homes()) q.set(h.c, (q.get(h.c) ?? 0) + 1 + (R.anyExposed(s, h.c) ? 0 : 1)); const b = [...q].filter(([c]) => R.clearable(s, c) > 0).sort((a, b) => b[1] - a[1])[0]; return b ? R.useClear(s, b[0]) : []; });
    };
    while (s.time < 900) {
      if (s.status === P.STUCK) { if (s.revives >= 8) break; R.revive(s); continue; }
      if (s.status !== P.PLAYING) break;
      R.tick(s, 0.05, { eye: eyeOf(turn, s.vox.center, dist) });
      if (++n % 5) continue;
      if (s.status !== P.PLAYING) continue;
      const r = rotateHint(s, { turn, dist }); if (r) turn = turned(turn, r.dir, r.deg);
      if (item()) continue;
      if (!R.canTap(s)) continue;
      if (sim.slots !== s.slots.length) sim = new Sim(m, s.slots.length, extraOf(lv), play.rules.shown);
      sim.load(s, queueOf(s.columns, names)); sim.settle();
      const can = s.columns.map((_, i) => i).filter((i) => R.tapBlock(s, i) === null);
      const open = sim.legal().filter((i) => can.includes(i));
      if (open.length) R.tap(s, k > 1 && rng.randf() < 0.1 ? rng.pick(open) : sim.pick('plan', open, rng)); else if (!s.critters.length && can.length) R.tap(s, can[0]);
    }
    const won = s.status === P.WON; if (won) { pass++; best = Math.min(best, s.revives); }
    out.push(`${won ? '过' : s.time >= 900 ? '超时' : '没过'} 续${s.revives} 道具${Object.keys(used).length}${won ? '' : ` 剩${s.unitsLeft}`}`);
  }
  if (pass === 0) process.exitCode = 1;
  console.log(`${pass === 0 ? '✗' : best > 3 ? '△' : '✓'} ${id} ${lv.check.skill.toFixed(2)} | ${out.join(' | ')}`);
  } catch (e) { process.exitCode = 1; console.log('✗', id, (e as Error).message); }
}
