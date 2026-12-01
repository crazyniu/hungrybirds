// 关卡校验（./run.sh level-verify [起] [止]）：数字和模型对得上，参考解用真规则重放 4 遍都过，每一步守恒。CI 也跑。
import { replay } from '../../assets/scripts/core/critters/bot';
import { checkLevel } from '../../assets/scripts/core/critters/level';
import { unbalanced } from '../../assets/scripts/core/critters/rules';
import { level, levelIds, model, playConfig } from './common';

const play = playConfig();
const ids = levelIds();
const [from = ids[0] ?? 1, to = ids[ids.length - 1] ?? 0] = process.argv.slice(2).map(Number);
let bad = 0;
const t0 = Date.now();
const todo = ids.filter((x) => x >= from && x <= to);
for (const id of todo) {
  const lv = level(id);
  const m = model(lv.model);
  for (const why of checkLevel(lv, m, play.palette, play.shade)) {
    bad++;
    console.log(`✗ 第 ${id} 关：${why}`);
  }
  for (let k = 0; k < 4; k++) {
    const why = replay(lv, m, play.rules, 3000 + k, play.bot.eyeRadii, 0, (s) => {
      const u = unbalanced(s);
      if (u.length) throw new Error(`第 ${id} 关第 ${s.time.toFixed(2)} 秒不守恒：${u.join('；')}`);
    });
    if (why) {
      bad++;
      console.log(`✗ 第 ${id} 关：第 ${k + 1} 遍，参考解过不了——${why}`);
    }
  }
}
if (ids.length === 0) {
  console.error('✗ config/levels 里一关都没有');
  process.exit(1);
}
if (bad > 0) {
  console.error(`✗ ${bad} 处有问题`);
  process.exit(1);
}
console.log(`✓ 第 ${todo.join('、')} 关都能过（每关重放 4 遍，${Date.now() - t0} 毫秒）`);
