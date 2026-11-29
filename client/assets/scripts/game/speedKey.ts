// 2 倍速键和它的购买窗（docs/ux/skillbar.md、docs/01 1.7、8.4）：设置键正下方一个小键，到了开放关才有。
// 时长怎么算在 core/meta/speed.ts；这里只管样子和付费入口。
import { Label, Node } from 'cc';
import * as Speed from '../core/meta/speed';
import { App } from '../services/app';
import { sfx } from '../services/audio';
import * as fx from '../ui/fx';
import { tr } from '../ui/i18n';
import { at, box, button, fit, img, keyButton, onTap, resizeSlice, slice, text, textWidth, twoLines } from '../ui/kit';
import { openPopup } from '../ui/popup';
import { mmss, offerAd, spend, watchAd } from '../ui/popups';

export const SPEED_W = 92;
export const SPEED_H = 58;
const BADGE_H = 30;
/** 角标最宽（右边挨着屏幕边，不能伸出去） */
const BADGE_MAX = SPEED_W + 8;

export class SpeedKey {
  readonly node: Node;
  private readonly off: Node;
  private readonly on: Node;
  private readonly glow: Node;
  private readonly rim: Node;
  private readonly free: Node;
  private readonly time: Node;
  private readonly timeL: Label;
  private readonly plus: Node;

  constructor(parent: Node, x: number, y: number, tap: () => void) {
    this.node = box('speed', parent, SPEED_W, SPEED_H);
    at(this.node, x, y);
    this.glow = img(this.node, 'kit/fx_glow', SPEED_W * 1.7, SPEED_W * 1.7, 'glow');
    fx.breathe(this.glow, 0.12, 1.4);
    // 开着时外面一圈白边：和没开的一眼分得清
    this.rim = slice(this.node, 'skin/f_card', SPEED_W + 12, SPEED_H + 12, 'rim');
    this.off = this.face('kit/btn_yellow');
    this.on = this.face('kit/cell_gold');
    this.free = slice(this.node, 'kit/tag_red', 60, BADGE_H, 'free');
    this.fill(this.free, text(this.free, tr('UI_SKILL_FREE'), 20));
    this.time = slice(this.node, 'kit/capsule', 60, BADGE_H, 'time');
    this.timeL = text(this.time, '', 20);
    for (const b of [this.free, this.time]) at(b, 0, -SPEED_H / 2 - 6);
    this.plus = keyButton(this.node, 'green', 'kit/ic_plus', 38, null, 0.56);
    at(this.plus, SPEED_W / 2 - 8, SPEED_H / 2 - 6);
    onTap(this.node, tap, { sound: null });
  }

  private face(skin: string): Node {
    const n = slice(this.node, skin, SPEED_W, SPEED_H, 'face');
    const l = text(n, tr('UI_SPEED_KEY'), 34);
    at(l.node, 0, 3);
    fit(l, SPEED_W - 20, 34, 24);
    return n;
  }

  /** 角标按字宽撑开 */
  private fill(n: Node, l: Label): void {
    fit(l, BADGE_MAX - 18, 20, 14);
    resizeSlice(n, Math.min(BADGE_MAX, Math.max(54, Math.round(textWidth(l) + 18))), BADGE_H);
  }

  /** 开没开、免不免费、还剩多久；level 是玩家的进度关 */
  refresh(level: number): void {
    const { data } = App.save;
    const eco = App.config.eco;
    const on = Speed.factor(data, eco, level) === 2;
    const free = Speed.isFree(eco, level);
    const left = Speed.left(data);
    this.on.active = on;
    this.glow.active = on;
    this.rim.active = on;
    this.off.active = !on;
    this.free.active = free;
    this.time.active = !free && left > 0;
    this.plus.active = !free && left <= 0;
    if (!this.time.active) return;
    const words = mmss(Math.ceil(left));
    if (words === this.timeL.string) return;
    this.timeL.string = words;
    this.fill(this.time, this.timeL);
  }
}

/** 2 倍的时长不够了：看广告加一段、金币买一段（付完自动开上） */
export function speedPopup(done: () => void): void {
  const { eco } = App.config;
  const cfg = eco.speed;
  const save = App.save.data;
  // 看广告的那一行：这一版有广告、而且现在拉到了才有
  const hasAds = offerAd('rv_speed');
  const h = hasAds ? 570 : 452;
  const p = openPopup({ w: 600, h, title: tr('SPEED_TITLE') });
  const top = h / 2;
  const key = slice(p.body, 'kit/cell_gold', 190, 132, 'key');
  at(key, 0, top - 110);
  const l = text(key, tr('UI_SPEED_KEY'), 72);
  at(l.node, 0, 6);
  const glow = img(p.body, 'kit/fx_glow', 330, 330, 'glow');
  at(glow, 0, top - 110);
  glow.setSiblingIndex(key.getSiblingIndex());
  fx.breathe(key, 0.05, 1.2);
  const line = text(p.body, tr('SPEED_LINE'), 30, { width: 520, lineHeight: 38 });
  at(line.node, 0, top - 232);
  const grant = (): void => {
    App.save.write();
    sfx('fast_on');
    p.close();
    done();
  };
  let y = top - 330;
  if (hasAds) {
    const ad = button(p.body, {
      color: 'yellow',
      w: 420,
      h: 100,
      icon: 'kit/ic_video',
      label: `+${tr('UI_MINUTES', Math.round(cfg.adSeconds / 60))}`,
      fontSize: 40,
      onTap: async () => {
        if (!(await watchAd('rv_speed'))) return;
        Speed.addAd(save, eco);
        grant();
      },
    });
    at(ad.node, 0, y);
    y -= 118;
  }
  const buy = button(p.body, {
    color: 'green',
    w: 420,
    h: 104,
    onTap: () => {
      if (!spend(cfg.coinPrice)) return;
      Speed.buy(save, eco);
      App.platform.track('spend_virtual_currency', { item_name: 'speed', virtual_currency_name: 'coins', value: cfg.coinPrice });
      grant();
    },
  });
  twoLines(buy, `+${tr('UI_MINUTES', Math.round(cfg.coinSeconds / 60))}`, String(cfg.coinPrice), 'icon/coin');
  at(buy.node, 0, y);
}
