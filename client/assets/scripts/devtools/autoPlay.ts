// 机器人代打（测试模式才有：设置里的「难度调试 · 机器人代打」进调试页，点「机器人代打（从这关起）」；devtools/testMode.ts，调试用，字直接写）。
// 机器人从这一关起一直往下打，像真人一样点（每步停顿随机，gameView.ts），画面上不出任何字、不挂按钮（录屏、直播用）：
// 过关后等结算页播完，自己点「下一关」（和真人点一样走 Flow.afterResult，插屏照 ads.json 的频控出，模拟插屏 1.5 秒后自己关）；
// 快卡住先用道具（默认三样都准用），卡住了免费续玩（game_ui.json 的 demo.revives 次），还不行就不弹失败窗，记一次失败后重打这一关（连输照样降档）；打到最后做好的一关回主页。停：暂停 → 回主页。
// 启动参数 ?autoplay=1&level=N（./run.sh auto N）走的是同一套。
import { Node } from 'cc';
import * as Skills from '../core/meta/skills';
import { App } from '../services/app';
import { COLOR, at, button, img, text } from '../ui/kit';
import { closeAllPopups, openPopup } from '../ui/popup';
import { ui } from '../ui/shell';

/** 试玩包（game_ui.json 的 playtest）：设置、暂停里直接有「机器人代打」，不用先开测试模式 */
export function visible(): boolean {
  return App.config.ui.playtest === true;
}

/** 怎么开始（游戏接的，Boot）：试玩包的设置里点了「机器人代打」，输第几关就从第几关起 */
let launch: (level: number) => void = start;
export function setLaunch(fn: (level: number) => void): void {
  launch = fn;
}

export function ask(): void {
  keypad(App.config.levelCount, (v) => launch(v), true);
}

/** 暂停里的键：正在打的这一局交给机器人接着打（先选能用哪些道具）、再点一次停 */
export function toggle(): void {
  App.flags.autoTo = 0;
  if (App.flags.autoplay) {
    App.flags.autoplay = false;
    return;
  }
  const p = openPopup({ w: 560, h: 420, title: '机器人代打' });
  itemRow(p.body, 70);
  const go = button(p.body, { color: 'green', w: 320, h: 96, label: '开始', fontSize: 40, onTap: () => {
    App.flags.autoplay = true;
    p.close();
  } });
  at(go.node, 0, -110);
}

/** 一排道具：默认全选上，点一下不选、再点一下选上；机器人快卡住时才用选上的，不扣库存 */
function itemRow(parent: Node, y: number): void {
  const ids = Skills.ids(App.config.eco);
  ids.forEach((id, i) => {
    const b = button(parent, { color: 'gray', w: 140, h: 140, icon: `icon/skill_${id}`, iconSize: 92, onTap: () => {
      const list = App.flags.autoItems ?? ids;
      App.flags.autoItems = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
      paint();
    } });
    at(b.node, (i - (ids.length - 1) / 2) * 164, y);
    const tick = img(b.node, 'kit/ic_check', 52, 52, 'tick');
    at(tick, 52, 46);
    const paint = (): void => {
      tick.active = (App.flags.autoItems ?? ids).includes(id);
    };
    paint();
  });
}

/** 从第 level 关开始代打（调试页「机器人代打（从这关起）」） */
export function start(level: number): void {
  const s = App.save.data;
  const id = Math.max(1, Math.min(App.config.levelCount, Math.trunc(level)));
  // 按真实进度玩的时候这一关可能还没解锁：和启动参数 ?level= 一样，把进度挪到这一关（只有测试模式能走到这里）
  if (id > s.level) {
    s.level = id;
    App.save.write();
  }
  App.flags.autoplay = true;
  App.flags.autoTo = 0;
  closeAllPopups();
  ui.go('game', { level: id });
}

/**
 * 数字键盘（调试用，自己画的，不用系统输入框——Cocos 的 EditBox 在网页上会把数字摆到框外）：输完点「去」回调 1–max 里的数
 */
export function keypad(max: number, done: (v: number) => void, items = false): void {
  let typed = '';
  const up = items ? 100 : 0;
  const p = openPopup({ w: 560, h: 640 + up * 2, title: '第几关' });
  if (items) itemRow(p.body, -300);
  const shown = text(p.body, '', 52, { color: COLOR.navy });
  at(shown.node, 0, 230 + up);
  const show = () => (shown.string = typed || `（1–${max}）`);
  show();
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '删', '0', '去'];
  keys.forEach((k, i) => {
    const b = button(p.body, {
      color: k === '去' ? 'green' : 'blue',
      w: 150,
      h: 96,
      label: k,
      fontSize: 40,
      onTap: () => {
        if (k === '删') typed = typed.slice(0, -1);
        else if (k === '去') {
          const v = parseInt(typed, 10);
          p.close();
          if (Number.isFinite(v)) done(Math.max(1, Math.min(max, v)));
          return;
        } else if (typed.length < 4) typed = (typed + k).replace(/^0+/, '');
        show();
      },
    });
    at(b.node, ((i % 3) - 1) * 165, 110 + up - Math.floor(i / 3) * 110);
  });
}
