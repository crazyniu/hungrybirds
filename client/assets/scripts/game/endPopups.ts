// 局内结束时的弹窗（docs/ux/popups.md）：续玩、失败。和过关结算一套样式：白色圆角板，标题写在骑在上沿的彩带上，
// 板里上面一块浅青的画面区放会动的小场景，下面一句话、一排按钮。
import { Color, EventTouch, Node, Tween, tween } from 'cc';
import * as Rules from '../core/critters/rules';
import { StuckReason } from '../core/critters/rules';
import { App } from '../services/app';
import { sfx } from '../services/audio';
import * as fx from '../ui/fx';
import { tr } from '../ui/i18n';
import { Btn, at, box, button, capsule, fit, fmtCoins, hex, img, onTap, opacity, plate, slice, text, textWidth } from '../ui/kit';
import { mascotFace } from '../ui/mascot';
import { Popup, openPopup } from '../ui/popup';
import { offerAd, watchAd } from '../ui/popups';
import { hasFrame } from '../ui/res';
import { Screen } from '../ui/screen';
import { everyFrame } from '../ui/ticker';
import type { GamePage } from './gameView';
import { HomeLayers, HomeView, standY } from './homeView';
import { pad, padFoot } from './slots';
import { topHomeImg } from './topHome';

export type RibbonColor = 'red' | 'green' | 'teal';

const RIBBON_H = 150;
/** 画面区 */
const SCENE_W = 560;
const SCENE_H = 250;
const W = 620;

/** 彩带：坏消息红、好消息绿、教学青；两头折到板后面 */
export function ribbon(parent: Node, color: RibbonColor, words: string, w = W + 40, h = RIBBON_H): Node {
  const path = `skin/f_ribbon_${color}`;
  const n = plate(parent, hasFrame(path) ? path : 'skin/f_ribbon', w, h, 'ribbon');
  const l = text(n, words, 46);
  at(l.node, 0, h * 0.07);
  fit(l, w - 220, 46, 28);
  return n;
}

/** 画面区：浅青圆角块 */
export function scene(parent: Node, w = SCENE_W, h = SCENE_H): Node {
  return slice(parent, 'kit/row', w, h, 'scene');
}

/** 骑着彩带的弹窗：上沿 y、内容从哪往下排 */
function ribbonPopup(h: number, color: RibbonColor, words: string, o: { noClose?: boolean; onX?: () => void } = {}): Popup {
  const p = openPopup({ w: W, h, noClose: o.noClose, onX: o.onX });
  const r = ribbon(p.body, color, words);
  at(r, 0, h / 2);
  const x = p.body.getChildByName('close');
  // 红叉压在彩带上面
  if (x) {
    x.setSiblingIndex(p.body.children.length - 1);
    at(x, W / 2 - 4, h / 2 + 26);
  }
  r.setScale(0.5, 0.5, 1);
  fx.popIn(r, 0.06, 0.26);
  return p;
}

const smooth = (t: number): number => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};

// ---------------------------------------------------------------- 续玩

const STUCK_TITLE: Record<StuckReason, string> = { SLOTS: 'UI_LOSE_SLOTS', SNOW: 'UI_LOSE_SNOW', LOCK: 'UI_LOSE_LOCK', GROUP: 'UI_LOSE_GROUP', STUCK: 'UI_LOSE_STUCK' };
const STUCK_LINE: Record<StuckReason, string> = { SLOTS: 'REVIVE_SLOTS', SNOW: 'REVIVE_SNOW', LOCK: 'REVIVE_LOCK', GROUP: 'REVIVE_STUCK', STUCK: 'REVIVE_STUCK' };

/** 卡关原因的一句话（失败窗也用） */
export function reasonWords(r: StuckReason | null): string {
  return tr(STUCK_TITLE[r ?? 'STUCK']);
}

/** 工作位上的家挤着，最后放的几个往上跳到备用位（循环演）；旁边吉祥物着急 */
function reviveScene(parent: Node, g: GamePage): Node {
  const n = scene(parent);
  const s = g.s;
  const homes = s.slots.filter((h): h is Rules.Home => h !== null).slice(0, 6);
  const movers = new Set(
    homes
      .slice()
      .sort((a, b) => b.order - a.order)
      .slice(0, Math.min(s.cfg.reviveMove, Math.max(1, s.cfg.maxSpare - s.spare.length)))
      .map((h) => h.id),
  );
  const face = mascotFace(n, 'worried', 128);
  at(face, SCENE_W / 2 - 78, -SCENE_H / 2 + 70);
  fx.bob(face, 4, 1.1);
  const K = 0.5;
  const PAD = 0.56;
  const left = -SCENE_W / 2 + 26;
  const width = SCENE_W - 26 - 160;
  const pitch = Math.min(74, width / Math.max(1, homes.length));
  const x0 = left + width / 2 - ((homes.length - 1) * pitch) / 2;
  const lowPad = -SCENE_H / 2 + 34;
  const highPad = 18;
  const low = standY(padFoot(lowPad, PAD), K);
  const high = standY(padFoot(highPad, PAD), K);
  const up = homes.filter((h) => movers.has(h.id));
  homes.forEach((_, i) => at(pad(n, PAD), x0 + i * pitch, lowPad));
  up.forEach((_, i) => at(pad(n, PAD), left + width / 2 + (i - (up.length - 1) / 2) * 78, highPad));
  const layers = new HomeLayers(n, 'mini');
  const views = homes.map((h, i) => {
    const v = new HomeView(layers, h.id, g.colorOf(h.c), h.left);
    v.place(x0 + i * pitch, low, K);
    const k = up.indexOf(h);
    return { v, x: x0 + i * pitch, k };
  });
  let t = 0;
  everyFrame(box('loop', n), (dt) => {
    t = (t + dt) % 3.4;
    for (const o of views) {
      if (o.k < 0) continue;
      const u = smooth((t - 0.5 - o.k * 0.14) / 0.42) * (1 - smooth((t - 2.8) / 0.4));
      const tx = left + width / 2 + (o.k - (up.length - 1) / 2) * 78;
      o.v.place(o.x + (tx - o.x) * u, low + (high - low) * u + Math.sin(u * Math.PI) * 22, K);
      o.v.update(dt);
    }
  });
  return n;
}

/**
 * 续玩窗：看广告（每局一次）或花金币。两样都没有返回 false（调用方直接走失败窗）。
 * done(how)：'ad' / 'coins' 付好了；'no' 不续了
 */
export function revivePopup(g: GamePage, price: number, adOk: boolean, done: (how: 'ad' | 'coins' | 'no') => void): boolean {
  const s = App.save.data;
  const ad = (): boolean => adOk && App.platform.hasCapability('ads') && App.platform.adsAvailable();
  const coins = (): boolean => s.coins >= price;
  if (!(adOk && offerAd('rv_revive')) && !coins()) return false;
  const reason = g.s.reason ?? 'STUCK';
  const H = 640;
  let over = false;
  const finish = (how: 'ad' | 'coins' | 'no'): void => {
    if (over) return;
    over = true;
    p.close();
    done(how);
  };
  const p = ribbonPopup(H, 'red', tr(STUCK_TITLE[reason]), { onX: () => finish('no') });
  sfx('warn');
  const top = H / 2;
  at(reviveScene(p.body, g), 0, top - 84 - SCENE_H / 2);
  const line = text(p.body, tr(STUCK_LINE[reason]), 30, { width: 540, lineHeight: 38 });
  at(line.node, 0, top - 84 - SCENE_H - 48);

  // 一排按钮：广告拉到了 / 没了就重建这一排
  const row = box('row', p.body);
  at(row, 0, top - 84 - SCENE_H - 96 - 62);
  let shown = '';
  const buttons = (): void => {
    const a = ad();
    const c = coins();
    const key = `${a}${c}`;
    if (key === shown) return;
    shown = key;
    row.destroyAllChildren();
    const list: Btn[] = [];
    const both = a && c;
    const w = both ? 270 : 420;
    if (a)
      list.push(
        button(row, {
          color: 'yellow',
          w,
          h: 112,
          icon: 'kit/ic_video',
          label: tr('H_FREE'),
          fontSize: 40,
          onTap: async () => {
            if (over || !(await watchAd('rv_revive'))) return;
            finish('ad');
          },
        }),
      );
    if (c) list.push(button(row, { color: 'green', w, h: 112, icon: 'icon/coin', label: String(price), fontSize: 44, onTap: () => finish('coins') }));
    list.forEach((b, i) => at(b.node, (i - (list.length - 1) / 2) * (w + 20), 0));
    if (list[0]) fx.breathe(list[0].node, 0.03, 1.4);
  };
  buttons();
  p.onAds = buttons;

  const give = box('giveUp', p.body, 220, 80);
  at(give, 0, -H / 2 + 44);
  text(give, tr('H_GIVE_UP'), 28, { color: new Color(128, 142, 150, 255) });
  onTap(give, () => finish('no'));

  // 屏幕右上一条金币（正好盖住设置键；有胶囊按钮的平台放中间）
  const c = capsule(p.root, 206, 80, 'icon/coin', fmtCoins(s.coins), 38, 'skin/f_dock', '9999');
  if (Screen.cap) at(c.node, 0, Screen.headY);
  else at(c.node, Screen.right - 20 - 103, Screen.head - 40);
  // 按住看场地：板和压暗淡掉，同一根手指还能转模型
  const hold = plate(p.root, 'skin/f_plate_blue', 320, 80, 'hold');
  const words = text(hold, tr('UI_REVIVE_HOLD'), 28);
  fit(words, hasFrame('skin/f_g_eye') ? 230 : 280, 28, 20);
  if (hasFrame('skin/f_g_eye')) {
    const tw = textWidth(words);
    at(img(hold, 'skin/f_g_eye', 40, 40, 'icon'), -tw / 2 - 4, 3);
    at(words.node, 26, 3);
  } else at(words.node, 0, 3);
  at(hold, 0, Math.max(Screen.foot + 40, p.body.position.y - H / 2 - 70));
  const dim = p.root.getChildByName('dim') as Node;
  const fade = (on: boolean): void => {
    for (const n of [p.body, dim, c.node]) {
      const op = opacity(n);
      Tween.stopAllByTarget(op);
      tween(op)
        .to(0.12, { opacity: on ? 0 : 255 })
        .start();
    }
    opacity(hold).opacity = on ? 120 : 255;
  };
  const at0 = (e: EventTouch): [number, number, number] => {
    const q = e.getUILocation();
    return [e.getID() ?? 0, q.x - Screen.W / 2, q.y - Screen.H / 2];
  };
  hold.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
    if (over) return;
    fade(true);
    g.down(...at0(e));
  });
  hold.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => g.move(...at0(e)));
  const up = (e: EventTouch): void => {
    g.up(...at0(e), false);
    if (!over) fade(false);
  };
  hold.on(Node.EventType.TOUCH_END, up);
  hold.on(Node.EventType.TOUCH_CANCEL, up);
  return true;
}

// ---------------------------------------------------------------- 失败

/** 失败窗：原因、扣了命写「生命 −1」、重试 / 回主页 */
export function failPopup(o: { reason: StuckReason | null; lost: boolean; retry: string; onRetry: () => void; onHome: () => void }): void {
  const H = o.lost ? 706 : 656;
  const p = ribbonPopup(H, 'red', tr('UI_LOSE'), { noClose: true });
  const top = H / 2;
  const sc = scene(p.body, SCENE_W, 230);
  at(sc, 0, top - 84 - 115);
  const face = mascotFace(sc, 'sad', 190);
  at(face, -104, -6);
  fx.bob(face, 4, 2.2);
  at(topHomeImg(sc, 236), 118, -8);
  let y = top - 84 - 230 - 40;
  const why = text(p.body, reasonWords(o.reason), 38);
  at(why.node, 0, y);
  fit(why, 540, 38, 26);
  if (o.lost) {
    y -= 52;
    const t = text(p.body, tr('LIFE_MINUS'), 32, { color: hex('#E8473A') });
    const tw = textWidth(t);
    at(img(p.body, 'icon/heart', 48, 48, 'heart'), -tw / 2 - 4, y);
    at(t.node, 30, y);
  }
  y -= 46 + 56;
  const retry = button(p.body, {
    color: 'green',
    w: 400,
    h: 112,
    fontSize: 46,
    label: o.retry,
    onTap: () => {
      p.close();
      o.onRetry();
    },
  });
  at(retry.node, 0, y);
  fx.breathe(retry.node, 0.03, 1.4);
  y -= 56 + 18 + 44;
  const home = button(p.body, {
    color: 'blue',
    w: 300,
    h: 88,
    fontSize: 36,
    label: tr('H_TO_HOME'),
    onTap: () => {
      p.close();
      o.onHome();
    },
  });
  at(home.node, 0, y);
}
