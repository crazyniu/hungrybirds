// 玩法说明：每样玩法一段循环的小动画（ui/howtoDemo.ts）、一个名字、一句话。第一次碰到时进关弹（game/flow.ts），每关开局弹这一关的，
// 局内左上角「?」随时再看这一关的，设置里翻全部（docs/ux/popups.md 4.1）。
import { EventTouch, Graphics, Node, Sprite, Tween, Vec3, tween } from 'cc';
import { themeKey } from '../core/critters/theme';
import { App } from '../services/app';
import { tr } from './i18n';
import { at, box, button, hex, img, keyButton, opacity, text } from './kit';
import { blockMat } from './stage3d';
import { openPopup } from './popup';
import { lockCube, topicDemo } from './howtoDemo';
import { hasFrame } from './res';

/**
 * 全部玩法，按出来的先后。关卡里不再出的不列（图和文案留着，旧存档用）：竹卷帘 gate、玻璃片 glass（2026-12-02），
 * 树洞 hollow、竹笼 cage、核桃 walnut、果壳 shell、大果块 big、双色果块 twin（2026-12-04）、冰晶区 ice、金果粒 gold、木桩墙 wall、双层 double（2026-12-05），
 * 雪盖 snow、钥匙锁箱 lock、绳结 knot、百叶窗 shutter、蒙泥 mud（2026-12-05 晚，只留结伴和蒙布，docs/01 第 9 节）。
 * ring 是一层一层搬（docs/01 1.6）：不算机关，第一次进带它的关弹一次，局内「?」里跟着基本玩法
 */
export const TOPICS = ['base', 'rotate', 'stuck', 'pair', 'ring', 'hide'] as const;

/** 有现成图的：玩法 → 图 */
const PICTURE: Record<string, string> = { rotate: 'play/turn', hide: 'play/theme/mech_cloth', lock: 'play/theme/mech_key', wall: 'play/theme/mech_pecker', stuck: 'play/theme/slot' };

/** 一样玩法的图（s = 边长） */
export function topicIcon(parent: Node, id: string, s: number): Node {
  const n = box('topic', parent, s, s);
  const { palette } = App.config.play;
  const { home } = App.config.theme;
  const block = (color: string, x: number, y: number, w: number): void => {
    const b = img(n, themeKey(home.image), w, (w * home.h) / home.w, 'block');
    (b.getComponent(Sprite) as Sprite).customMaterial = blockMat(themeKey(home.image));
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
  } else if (id === 'ring') {
    // 上面一排亮的（轮到的外层），下面一排带斜纹的（还没轮到的里层）
    const c = s * 0.3;
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++) {
        const b = img(n, 'play/theme/cube', c, c, 'cube');
        if (j === 0) (b.getComponent(Sprite) as Sprite).color = hex(palette.yellow);
        else lockCube(b, hex(palette.blue), c);
        at(b, (i - 1) * c, (0.5 - j) * c);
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

/** 动画戏台多大 */
const DEMO_W = 540;
const DEMO_H = 400;
const PAGE_W = 620;
/** 一句话那块多高：28 号字四行（英文、德文要四行） */
const TEXT_H = 144;

/**
 * 一页一样玩法：上面动画、下面名字和一句话；不止一样时下面左右键、「第几 / 共几」，也能左右划。
 * ok 给了就在最下面放绿键「知道了」（点了关）；onClose 关掉以后调
 */
function pagesPopup(ids: readonly string[], o: { ok: boolean; title?: string; onClose?: () => void }): void {
  const many = ids.length > 1;
  const h = 24 + DEMO_H + 16 + 46 + 6 + TEXT_H + (many ? 92 : 12) + (o.ok ? 112 : 12) + 18;
  const p = openPopup({ w: PAGE_W, h, title: o.title ?? tr('HOWTO_TITLE'), onClose: o.onClose });
  const top = h / 2 - 24;
  const holder = box('page', p.body, PAGE_W, DEMO_H + 68 + TEXT_H);
  const Y = top - (DEMO_H + 68 + TEXT_H) / 2;
  at(holder, 0, Y);
  const pagerY = top - DEMO_H - 16 - 46 - 6 - TEXT_H - 46;
  const pageNo = text(p.body, '', 30);
  at(pageNo.node, 0, pagerY);
  pageNo.node.active = many;
  let i = 0;
  const prev = keyButton(p.body, 'blue', 'kit/ic_back', 76, () => show(i - 1));
  at(prev, -190, pagerY);
  const next = keyButton(p.body, 'blue', 'kit/ic_back', 76, () => show(i + 1));
  at(next, 190, pagerY);
  next.getChildByName('glyph')?.setScale(-1, 1, 1);
  prev.active = next.active = many;
  const show = (k: number): void => {
    if (k < 0 || k >= ids.length) return;
    const dir = Math.sign(k - i);
    i = k;
    holder.destroyAllChildren();
    const id = ids[k];
    const half = (DEMO_H + 68 + TEXT_H) / 2;
    at(topicDemo(holder, id, DEMO_W, DEMO_H), 0, half - DEMO_H / 2);
    at(text(holder, topicName(id), 40).node, 0, half - DEMO_H - 16 - 23);
    at(text(holder, topicText(id), 28, { width: DEMO_W }).node, 0, half - DEMO_H - 16 - 46 - 6 - TEXT_H / 2);
    pageNo.string = `${k + 1} / ${ids.length}`;
    opacity(prev).opacity = k === 0 ? 90 : 255;
    opacity(next).opacity = k === ids.length - 1 ? 90 : 255;
    Tween.stopAllByTarget(holder);
    holder.setPosition(dir * 80, Y, 0);
    if (dir !== 0) tween(holder).to(0.16, { position: new Vec3(0, Y, 0) }, { easing: 'quadOut' }).start();
  };
  if (many) {
    // 左右划也能翻
    let x0 = 0;
    const pad = at(box('swipe', p.body, PAGE_W, DEMO_H), 0, top - DEMO_H / 2);
    pad.on(Node.EventType.TOUCH_START, (e: EventTouch) => (x0 = e.getUILocation().x));
    pad.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
      const d = e.getUILocation().x - x0;
      if (Math.abs(d) > 60) show(i + (d < 0 ? 1 : -1));
    });
  }
  if (o.ok) {
    const ok = button(p.body, { color: 'green', w: 340, h: 96, label: tr('GOT_IT'), onTap: () => p.close() });
    at(ok.node, 0, -h / 2 + 18 + 56);
  }
  show(0);
}

/** 第一次碰到的玩法：动画、名字、一句话，「知道了」 */
export function topicPopup(id: string, done: () => void): void {
  pagesPopup([id], { ok: true, title: tr('MECH_TITLE'), onClose: done });
}

/**
 * 每关开局：这一关有的机关（第一次见的已经单独弹过），一页一样，点「知道了」才开始（主人 2026-12-03 改成弹框；
 * 2026-12-04 改成动画，一页一样）
 */
export function mechsPopup(ids: readonly string[], done: () => void): void {
  pagesPopup(ids, { ok: true, onClose: done });
}

/** 局内左上角「?」：先是这一关有的机关（一样一页、讲怎么用），再是基本玩法、一层一层搬（这一关有的话）、转模型、卡住，随时再看（主人 2026-12-04；12-05 机关挪到最前） */
export function levelHowto(mechs: readonly string[], ring: boolean, done: () => void): void {
  pagesPopup([...mechs.filter((m) => (TOPICS as readonly string[]).includes(m)), 'base', ...(ring ? ['ring'] : []), 'rotate', 'stuck'], { ok: true, onClose: done });
}

/** 设置里的玩法说明：全部玩法一页一样，左右翻 */
export function howtoPopup(): void {
  pagesPopup(TOPICS, { ok: false });
}
