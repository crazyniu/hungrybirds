// 游戏接难度调试页（底座 devtools/，docs/10 第 9 节）要给的东西：整体三档改什么、怎么试玩和演示、作弊按钮。
// 整体三档：工作位多几个，数在 game_ui.json 的 labTiers（下标 = 档 + 1：困难、标准、简单）
import * as Lives from '../core/meta/lives';
import * as AutoPlay from '../devtools/autoPlay';
import type { LabHooks } from '../devtools/labPage';
import { lab } from '../devtools/levelLab';
import { App } from '../services/app';
import { now } from '../services/clock';
import { ui } from '../ui/shell';
import * as Flow from './flow';

/** 开局的工作位按整体档加减几个（不是开发版时是 0） */
export function labSlots(): number {
  return lab.enabled ? App.config.ui.labTiers[lab.tier + 1].slots : 0;
}

/**
 * 不是开发版的包（APK、装到手机的 iOS 包）里试玩、代打：换成临时存档（App.save.sandbox），进度挪到这一关、生命补满都只在临时存档里，回主页换回真存档。
 * 开发版照旧直接改真存档（开发时要的就是跳进度）
 */
function prepare(id: number): void {
  if (!App.platform.isDevBuild()) {
    App.save.sandbox();
    Lives.add(App.save.data, App.config.eco, App.config.eco.lives.max, now());
  }
  const s = App.save.data;
  // 还没打到的关先把进度设过去，不然结算不认
  if (id > s.level) {
    s.level = id;
    App.save.write();
  }
}

export const labHooks: LabHooks = {
  progress: () => App.save.data.level,
  levelCount: () => App.config.levelCount,
  play: (id) => {
    prepare(id);
    Flow.startLevel(id);
  },
  demo: (id) => Flow.startDemo(id),
  auto: (id) => {
    prepare(id);
    AutoPlay.start(id);
  },
  tierNote: (t) => {
    const b = App.config.ui.labTiers[t + 1].slots;
    return `工作位 ${b > 0 ? `多 ${b} 个` : b < 0 ? `少 ${-b} 个` : '照设计'}`;
  },
  // 作弊按钮只在开发版和原生测试包出：上架包里谁碰巧打开了测试模式也刷不了金币、生命、进度
  devBuild: () => App.platform.testCheats(),
  extras: [
    {
      label: '金币 +1000',
      devOnly: true,
      run: () => {
        App.save.data.coins += 1000;
        App.save.write();
        ui.refresh();
        ui.toast('金币 +1000');
      },
    },
    {
      label: '生命补满',
      devOnly: true,
      run: () => {
        Lives.add(App.save.data, App.config.eco, App.config.eco.lives.max, now());
        App.save.write();
        ui.toast('生命已补满');
      },
    },
    {
      label: '进度到这关',
      devOnly: true,
      run: (id) => {
        App.save.data.level = id;
        App.save.write();
        ui.toast(`进度已设到第 ${id} 关`);
      },
    },
  ],
};
