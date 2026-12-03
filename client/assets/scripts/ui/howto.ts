// 玩法说明：每样玩法一张图、一个名字、一句话。第一次碰到时进关弹一张（game/flow.ts），设置里能随时翻全部（docs/ux/popups.md）。
import { EventTouch, Graphics, Node, Sprite, Tween, Vec3, tween } from 'cc';
import { themeKey } from '../core/critters/theme';
import { App } from '../services/app';
import * as fx from './fx';
import { tr } from './i18n';
import { at, box, button, hex, img, keyButton, opacity, slice, text } from './kit';
import { openPopup } from './popup';
import { hasFrame } from './res';

/** 全部玩法，按出来的先后（竹卷帘 gate、玻璃片 glass 2026-12-02 起关卡里不出，不列；图和文案留着） */
export const TOPICS = ['base', 'rotate', 'stuck', 'pair', 'hide', 'snow', 'double', 'lock', 'hollow', 'ice', 'cage', 'walnut', 'shutter', 'knot', 'wall', 'shell', 'gold', 'big', 'mud', 'twin'] as const;

/** 有现成图的：玩法 → 图 */
const PICTURE: Record<string, string> = { rotate: 'play/turn', hide: 'play/theme/mech_cloth', lock: 'play/theme/mech_key', wall: 'play/theme/mech_pecker', stuck: 'play/theme/slot' };

/** 一样玩法的图（s = 边长） */
export function topicIcon(parent: Node, id: string, s: number): Node {
  const n = box('topic', parent, s, s);
  const { palette } = App.config.play;
  const { home } = App.config.theme;
  const block = (color: string, x: number, y: number, w: number): void => {
    const b = img(n, themeKey(home.image), w, (w * home.h) / home.w, 'block');
    (b.getComponent(Sprite) as Sprite).color = hex(palette[color] ?? '#FFFFFF');
    at(b, x, y);
  };
  if (id === 'base') {
    block('yellow', 0, -s * 0.06, s * 1.02);
    at(img(n, 'play/theme/critter_fly_0', s * 0.5, s * 0.5, 'bird'), s * 0.1, s * 0.3);
  } else if (id === 'pair') {
    block('sky', -s * 0.27, 0, s * 0.62);
    block('pink', s * 0.27, 0, s * 0.62);
    // 连着两个盒子的绳
    const g = box('rope', n).addComponent(Graphics);
    g.lineCap = Graphics.LineCap.ROUND;
    for (const [w, c] of [[s * 0.11, '#7A4A1E'], [s * 0.07, '#E0A45C']] as [number, string][]) {
      g.lineWidth = w;
      g.strokeColor = hex(c);
      g.moveTo(-s * 0.2, -s * 0.06);
      g.lineTo(s * 0.2, -s * 0.06);
      g.stroke();
    }
  } else if (id === 'double') {
    block('green', 0, 0, s);
    at(img(n, 'kit/circle_white', s * 0.36, s * 0.36, 'ring'), s * 0.3, -s * 0.26);
    const d = img(n, 'kit/circle_white', s * 0.3, s * 0.3, 'dot');
    (d.getComponent(Sprite) as Sprite).color = hex(palette.orange);
    at(d, s * 0.3, -s * 0.26);
  } else if (id === 'big') {
    // 和局内一样：一整块方的，一圈亮边
    const g = box('big', n).addComponent(Graphics);
    const r = s * 0.4;
    for (const [k, c] of [[1, '#5B2FA8'], [0.92, '#C9A6FF'], [0.78, '#8E57E6']] as [number, string][]) {
      g.fillColor = hex(c);
      g.roundRect(-r * k, -r * k, r * 2 * k, r * 2 * k, s * 0.06 * k);
      g.fill();
    }
  } else if (id === 'snow') {
    block('red', 0, -s * 0.08, s);
    at(img(n, 'play/theme/mech_snow', s * 0.92, s * 0.63, 'cap'), 0, s * 0.2);
  } else {
    const key = PICTURE[id] ?? `play/theme/mech_${id}`;
    if (id === 'stuck') at(img(n, key, s, s * 0.48, 'icon'), 0, 0);
    else if (hasFrame(key)) img(n, key, s, s, 'icon');
    else img(n, 'icon/star', s, s, 'icon');
  }
  return n;
}

export const topicName = (id: string): string => tr(`NAME_${id.toUpperCase()}`);
export const topicText = (id: string): string => tr(`MECH_${id.toUpperCase()}`);

/** 第一次碰到的玩法：一张大图、名字、一句话，「知道了」 */
export function topicPopup(id: string, done: () => void): void {
  const p = openPopup({ w: 620, h: 640, title: tr('MECH_TITLE'), onClose: done });
  const plate = slice(p.body, 'kit/panel_blue', 250, 250, 'plate');
  at(plate, 0, 132);
  fx.breathe(topicIcon(plate, id, 180), 0.05, 1.2);
  const name = text(p.body, topicName(id), 42);
  at(name.node, 0, -28);
  const l = text(p.body, topicText(id), 30, { width: 530 });
  at(l.node, 0, -106);
  const ok = button(p.body, { color: 'green', w: 340, h: 96, label: tr('GOT_IT'), onTap: () => p.close() });
  at(ok.node, 0, -232);
}

/**
 * 每关开局：这一关有的机关（第一次见的已经单独弹过），一样一行（图 + 一句话），点「知道了」才开始（主人 2026-12-03：
 * 开局引导改成弹框，原来压在模型上、几秒自己收的提示条挡着模型）。说明写得长的语言折成两三行，一行留 120 高
 */
export function mechsPopup(ids: readonly string[], done: () => void): void {
  const W = 620;
  const ROW = 120;
  const h = ids.length * ROW + 190;
  const p = openPopup({ w: W, h, title: tr('HOWTO_TITLE'), onClose: done });
  const top = h / 2 - 24;
  ids.forEach((id, i) => {
    const y = top - ROW * (i + 0.5);
    at(topicIcon(p.body, id, 76), -W / 2 + 76, y);
    const l = text(p.body, topicText(id), 28, { align: 'left', width: W - 170 });
    at(l.node, -W / 2 + 136, y);
  });
  const ok = button(p.body, { color: 'green', w: 340, h: 96, label: tr('GOT_IT'), onTap: () => p.close() });
  at(ok.node, 0, -h / 2 + 78);
}

/** 设置里的玩法说明：一页一样，左右翻（图、名字、一句话、第几页） */
export function howtoPopup(): void {
  const p = openPopup({ w: 620, h: 720, title: tr('HOWTO_TITLE') });
  const Y = 50;
  const holder = box('page', p.body, 620, 480);
  at(holder, 0, Y);
  const pageNo = text(p.body, '', 30);
  at(pageNo.node, 0, -272);
  let i = 0;
  const prev = keyButton(p.body, 'blue', 'kit/ic_back', 84, () => show(i - 1));
  at(prev, -200, -272);
  const next = keyButton(p.body, 'blue', 'kit/ic_back', 84, () => show(i + 1));
  at(next, 200, -272);
  next.getChildByName('glyph')?.setScale(-1, 1, 1);
  const show = (k: number): void => {
    if (k < 0 || k >= TOPICS.length) return;
    const dir = Math.sign(k - i);
    i = k;
    holder.destroyAllChildren();
    const id = TOPICS[k];
    const plate = slice(holder, 'kit/panel_blue', 250, 250, 'plate');
    at(plate, 0, 100);
    fx.breathe(topicIcon(plate, id, 180), 0.05, 1.2);
    at(text(holder, topicName(id), 42).node, 0, -68);
    at(text(holder, topicText(id), 30, { width: 530 }).node, 0, -152);
    pageNo.string = `${k + 1} / ${TOPICS.length}`;
    opacity(prev).opacity = k === 0 ? 90 : 255;
    opacity(next).opacity = k === TOPICS.length - 1 ? 90 : 255;
    Tween.stopAllByTarget(holder);
    holder.setPosition(dir * 80, Y, 0);
    if (dir !== 0) tween(holder).to(0.16, { position: new Vec3(0, Y, 0) }, { easing: 'quadOut' }).start();
  };
  // 左右划也能翻
  let x0 = 0;
  const pad = at(box('swipe', p.body, 620, 440), 0, Y);
  pad.on(Node.EventType.TOUCH_START, (e: EventTouch) => (x0 = e.getUILocation().x));
  pad.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
    const d = e.getUILocation().x - x0;
    if (Math.abs(d) > 60) show(i + (d < 0 ? 1 : -1));
  });
  show(0);
}
