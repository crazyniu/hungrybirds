// 玩法说明：每样玩法一张图、一个名字、一句话。第一次碰到时进关弹一张（game/flow.ts），设置里能随时翻全部（docs/ux/popups.md）。
import { Node, Sprite } from 'cc';
import { themeKey } from '../core/critters/theme';
import { App } from '../services/app';
import * as fx from './fx';
import { tr } from './i18n';
import { at, box, button, hex, img, slice, text } from './kit';
import { openPopup } from './popup';
import { hasFrame } from './res';
import { Scroller } from './scroll';

/** 全部玩法，按出来的先后 */
export const TOPICS = ['base', 'rotate', 'stuck', 'pair', 'hide', 'snow', 'double', 'lock', 'hollow', 'ice', 'cage', 'walnut', 'shutter', 'knot', 'wall', 'shell', 'gold', 'big', 'mud', 'gate', 'glass', 'twin'] as const;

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
    block('sky', -s * 0.2, s * 0.04, s * 0.72);
    block('pink', s * 0.2, -s * 0.04, s * 0.72);
  } else if (id === 'double') {
    block('green', 0, 0, s);
    at(img(n, 'kit/circle_white', s * 0.36, s * 0.36, 'ring'), s * 0.3, -s * 0.26);
    const d = img(n, 'kit/circle_white', s * 0.3, s * 0.3, 'dot');
    (d.getComponent(Sprite) as Sprite).color = hex(palette.orange);
    at(d, s * 0.3, -s * 0.26);
  } else if (id === 'big') {
    block('purple', 0, 0, s * 1.15);
    const l = text(n, '24', s * 0.3);
    at(l.node, 0, -s * 0.1);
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

/** 设置里的玩法说明：全部玩法一行一样 */
export function howtoPopup(): void {
  const W = 660;
  const H = 1040;
  const ROW = 148;
  const p = openPopup({ w: W, h: H, title: tr('HOWTO_TITLE') });
  const list = new Scroller(p.body, W - 48, H - 130);
  at(list.node, 0, -24);
  TOPICS.forEach((id, i) => {
    const row = slice(list.content, 'kit/row', W - 60, ROW - 12, `how_${id}`);
    at(row, 0, -ROW * i - ROW / 2);
    at(topicIcon(row, id, 92), -(W - 60) / 2 + 74, 0);
    const name = text(row, topicName(id), 30, { align: 'left' });
    at(name.node, -(W - 60) / 2 + 140, 36);
    const l = text(row, topicText(id), 24, { align: 'left', width: W - 60 - 164 });
    at(l.node, -(W - 60) / 2 + 140, -22);
  });
  list.setContentHeight(TOPICS.length * ROW + 10);
}
