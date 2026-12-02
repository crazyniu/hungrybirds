// 关卡校验（./run.sh level-verify [起] [止]）：数字和模型对得上（定稿和降档的队列都查）；再用真规则乱点一局，每一步守恒、不出错。CI 也跑。
// 不查「不用道具能不能过」：过不了有道具和续玩（docs/02 7.5）。关多的时候真规则那一局只抽着打。
import { playBot } from '../../assets/scripts/core/critters/bot';
import { checkLevel } from '../../assets/scripts/core/critters/level';
import { unbalanced } from '../../assets/scripts/core/critters/rules';
import { level, levelIds, model, playConfig } from './common';

const play = playConfig();
const ids = levelIds();
const [from = ids[0] ?? 1, to = ids[ids.length - 1] ?? 0] = process.argv.slice(2).map(Number);
let bad = 0;
let played = 0;
const t0 = Date.now();
const todo = ids.filter((x) => x >= from && x <= to);
const every = Math.max(1, Math.ceil(todo.length / 40));
todo.forEach((id, i) => {
  const lv = level(id);
  const m = model(lv.model);
  for (const why of checkLevel(lv, m, play.palette, play.shade)) {
    bad++;
    console.log(`✗ 第 ${id} 关：${why}`);
  }
  if (i % every !== 0) return;
  try {
    playBot(lv, m, play.rules, 3000 + id, null, play.bot, 0, (s) => {
      const u = unbalanced(s);
      if (u.length) throw new Error(`第 ${s.time.toFixed(2)} 秒不守恒：${u.join('；')}`);
    });
    played++;
  } catch (e) {
    bad++;
    console.log(`✗ 第 ${id} 关：真规则打一局出错——${(e as Error).message}`);
  }
});
if (ids.length === 0) {
  console.error('✗ config/levels 里一关都没有');
  process.exit(1);
}
if (bad > 0) {
  console.error(`✗ ${bad} 处有问题`);
  process.exit(1);
}
console.log(`✓ ${todo.length} 关的数字都对得上，真规则打了 ${played} 局没出错（${Date.now() - t0} 毫秒）`);
