// 关卡校验（./run.sh level-verify [起] [止] [--routes]）：数字和模型对得上（定稿和降档的队列都查）；再用真规则乱点一局，每一步守恒、不出错；
// 每关都要有通关路线（tools/level/routes.jsonl），照它重放要走到过关（#39），写着的道具、续玩和步骤里做的要一致（#61）。CI 也跑。
// 不查「不用道具能不能过」：过不了有道具和续玩，路线里写着用了什么（docs/02 7.5）。关多的时候真规则那一局、重放路线只抽着打；--routes 全部重放。
import { playBot } from '../../assets/scripts/core/critters/bot';
import { checkLevel } from '../../assets/scripts/core/critters/level';
import { Status, unbalanced } from '../../assets/scripts/core/critters/rules';
import { replay } from '../../assets/scripts/core/critters/route';
import { level, levelIds, model, playConfig, routes } from './common';

const play = playConfig();
const ids = levelIds();
const all = process.argv.includes('--routes');
const [from = ids[0] ?? 1, to = ids[ids.length - 1] ?? 0] = process.argv.slice(2).filter((a) => !a.startsWith('--')).map(Number);
const paths = routes();
let replayed = 0;
let byTools = 0;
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
  const route = paths.get(id);
  if (!route) {
    bad++;
    console.log(`✗ 第 ${id} 关：没有通关路线（./run.sh level-build ${id} --routes）`);
  } else {
    // 声明的道具、续玩要和步骤里实际做的对得上（#61：声明写「不用道具」、步骤里却用了，重放照样过）
    const did = route.steps.flatMap((st) => (st[1] === 's' ? ['slot'] : st[1] === 'g' ? ['glove'] : st[1] === 'c' ? ['clear'] : []));
    const revived = route.steps.filter((st) => st[1] === 'v').length;
    if (did.join() !== route.tools.join() || revived !== route.revives) {
      bad++;
      console.log(`✗ 第 ${id} 关：通关路线写着用 ${route.tools.join('、') || '0 样道具'}、续玩 ${route.revives} 次，步骤里是 ${did.join('、') || '0 样道具'}、续玩 ${revived} 次`);
    }
    if (route.tools.length > 0 || route.revives > 0) byTools++;
    if (all || i % every === 0) {
      try {
        const end = replay(lv, m, play.rules, route);
        if (end.status !== Status.WON) throw new Error(`走完还剩 ${end.unitsLeft} 块`);
        replayed++;
      } catch (e) {
        bad++;
        console.log(`✗ 第 ${id} 关：照通关路线重放没过——${(e as Error).message}`);
      }
    }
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
console.log(`✓ ${todo.length} 关的数字都对得上，真规则打了 ${played} 局没出错，重放通关路线 ${replayed} 关都过了（${byTools} 关的路线要用道具或续玩；${Date.now() - t0} 毫秒）`);
