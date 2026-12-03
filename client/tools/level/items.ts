// 带道具和续玩打一遍：按局内代打的打法；快卡住先用道具（每样最多 1 次），真卡关了续玩（最多 8 次）。报：续玩几次、用了几样道具、剩几块。
// ✓ 三局里有过的、最少续玩不超过 3 次；△ 过得去但续玩多；✗ 三局都没过，要重出（docs/02 7.5）。有 ✗ 的退出码是 1（脚本里接着用能看出来）。
// 打法和出题时存的通关路线是同一个（core/critters/route.ts 的 playRoute）。用法：./run.sh level-items 1 2 3 …（不写就是全部关）
import { playRoute } from '../../assets/scripts/core/critters/route';
import { level, levelIds, model, playConfig } from './common';
import { planOf } from './plan';

const play = playConfig();
const args = process.argv.slice(2).length ? process.argv.slice(2) : levelIds().map(String);
const N = 3;
for (const id of args.map(Number)) {
  try {
    const lv = level(id);
    const m = model(planOf(id).model);
    const out: string[] = [];
    let pass = 0;
    let best = 99;
    for (let k = 1; k <= N; k++) {
      const { won, route, state } = playRoute(lv, m, play.rules, k, { eye: play.bot.eyeRadii, slip: k > 1 ? 0.1 : 0 });
      if (won) {
        pass++;
        best = Math.min(best, route.revives);
      }
      out.push(`${won ? '过' : state.time >= 900 ? '超时' : '没过'} 续${route.revives} 道具${route.tools.length}${won ? '' : ` 剩${state.unitsLeft}`}`);
    }
    if (pass === 0) process.exitCode = 1;
    console.log(`${pass === 0 ? '✗' : best > 3 ? '△' : '✓'} ${id} ${lv.check.skill.toFixed(2)} | ${out.join(' | ')}`);
  } catch (e) {
    process.exitCode = 1;
    console.log('✗', id, (e as Error).message);
  }
}
