// 皮肤页（docs/01 6.2）：上面两个标签（房子、盒子），下面两列，一套一张卡——图、名字、档、一个按钮（金币买 / 使用 / 使用中）。
// 卡按档上色（普通白、稀有蓝、史诗紫、传说金）；抽奖也能抽到，右上角的抽奖键直接去。
import { Node, Sprite } from 'cc';
import * as Skins from '../core/meta/skins';
import { themeKey } from '../core/critters/theme';
import { App } from '../services/app';
import { sfx } from '../services/audio';
import * as fx from '../ui/fx';
import { tr } from '../ui/i18n';
import { Capsule, at, box, button, fit, fmt, fmtCoins, hex, img, lazyImg, onTap, slice, text } from '../ui/kit';
import { spend } from '../ui/popups';
import { Screen } from '../ui/screen';
import { Scroller } from '../ui/scroll';
import { blockMat } from '../ui/stage3d';
import { Page, enterStagger, headBottom, pageHead, ui } from '../ui/shell';

const M = 20;
const G = 16;
const CARD_H = 392;
const TAB_H = 84;
/** 各档的卡面、档名的底色 */
export const TIER_FACE: Record<Skins.SkinTier, { face: string; tag: string }> = {
  common: { face: '#FFFFFF', tag: '#6FC3B8' },
  rare: { face: '#D8ECFF', tag: '#3E8EF0' },
  epic: { face: '#EBDDFF', tag: '#9A5BEA' },
  legend: { face: '#FFEBB0', tag: '#F08A1C' },
};

/** 一张卡：白色圆角块染成 face */
export function tierCard(parent: Node, w: number, h: number, face: string, name: string): Node {
  const n = slice(parent, 'skin/f_card', w, h, name);
  const sp = n.getChildByName('skin')?.getComponent(Sprite);
  if (sp) sp.color = hex(face);
  return n;
}

/** 彩色底上的白字（COLOR.white 会按所在的面换成深色，这里要真白） */
export const PURE = hex('#FFFFFE');

/** 一块带颜色的小牌 */
export function pill(parent: Node, w: number, h: number, color: string, label: string, size = 24): Node {
  const n = slice(parent, 'skin/f_card', w, h, 'pill');
  const sp = (n.getChildByName('skin') ?? n).getComponent(Sprite);
  if (sp) sp.color = hex(color);
  const l = text(n, label, size, { color: PURE, outline: null, shadow: false });
  fit(l, w - 18, size, 14);
  return n;
}

export class SkinsPage extends Page {
  private coins!: Capsule;
  private list!: Scroller;
  private kind: Skins.SkinKind = 'house';
  private tabs!: Node;

  build(root: Node): void {
    const bgH = Math.max(Screen.H, Screen.W * 1.5);
    lazyImg(root, 'bg/home', (bgH * 1024) / 1536, bgH);
    this.coins = pageHead(root, tr('SKIN_TITLE'), { coins: true }) as Capsule;
    const top = headBottom(true) - 10;
    this.tabs = box('tabs', root, Screen.innerW, TAB_H);
    at(this.tabs, 0, top - TAB_H / 2);
    const h = top - TAB_H - 10 - Screen.foot;
    this.list = new Scroller(root, Screen.innerW, h);
    at(this.list.node, 0, top - TAB_H - 10 - h / 2);
  }

  override show(arg?: unknown): void {
    if (arg === 'block' || arg === 'house') this.kind = arg;
    this.draw();
    enterStagger(this.list.content.children.slice(0, 8));
  }

  override refresh(): void {
    this.coins.set(fmtCoins(App.save.data.coins));
  }

  /** 房子 / 盒子两个标签（各写有了几套），右边去抽奖 */
  private drawTabs(): void {
    this.tabs.destroyAllChildren();
    const s = App.save.data;
    const eco = App.config.eco;
    const wheel = !App.featureOff('wheel') && App.featureOpen('wheel');
    const W = Screen.innerW - M * 2;
    const side = wheel ? TAB_H + 12 : 0;
    const w = (W - side - 10) / 2;
    (['house', 'block'] as const).forEach((k, i) => {
      const all = Skins.list(eco, k);
      const have = all.filter((x) => Skins.owns(s, eco, x.id)).length;
      const b = button(this.tabs, { color: k === this.kind ? 'green' : 'gray', w, h: TAB_H, label: `${tr(k === 'house' ? 'SKIN_HOUSES' : 'SKIN_BLOCKS')} ${have}/${all.length}`, fontSize: 34, onTap: () => this.tab(k) });
      at(b.node, -W / 2 + w / 2 + i * (w + 10), 0);
    });
    if (!wheel) return;
    const n = tierCard(this.tabs, TAB_H, TAB_H, '#FFE08A', 'wheel');
    at(n, W / 2 - TAB_H / 2, 0);
    at(img(n, 'icon/entry_wheel', 64, 64, 'icon'), 0, 0);
    onTap(n, () => ui.go('wheel'), { sound: 'tab' });
  }

  private tab(k: Skins.SkinKind): void {
    if (k === this.kind) return;
    this.kind = k;
    this.list.scrollTo?.(0);
    this.draw();
  }

  private draw(): void {
    this.refresh();
    this.drawTabs();
    const s = App.save.data;
    const eco = App.config.eco;
    const root = this.list.content;
    root.destroyAllChildren();
    const w = (Screen.innerW - M * 2 - G) / 2;
    const all = Skins.list(eco, this.kind);
    const now = Skins.current(s, eco, this.kind)?.id;
    const t = this.kind === 'house' ? App.config.theme.top : App.config.theme.home;
    all.forEach((k, i) => {
      const c = TIER_FACE[k.tier];
      const n = tierCard(root, w, CARD_H, c.face, `skin_${k.id}`);
      at(n, (i % 2 === 0 ? -1 : 1) * (w + G) * 0.5, -CARD_H / 2 - Math.floor(i / 2) * (CARD_H + G) - 4);
      const pw = Math.min(w - 60, this.kind === 'house' ? 264 : 190);
      const pic = lazyImg(n, themeKey(k.image), pw, (pw * t.h) / t.w);
      at(pic, 0, 62);
      if (this.kind === 'block') {
        // 盒子颜色照关里染：这里给个好看的颜色
        const sp = pic.getComponent(Sprite);
        if (sp) {
          sp.color = hex(BLOCK_TINT[i % BLOCK_TINT.length]);
          sp.customMaterial = blockMat(themeKey(k.image));
        }
      }
      if (k.price > 0) at(pill(n, 104, 38, c.tag, tr(`UI_RARITY_${k.tier.toUpperCase()}`), 22), -w / 2 + 68, CARD_H / 2 - 34);
      const name = text(n, tr(`SKIN_${k.id.toUpperCase()}`), 30);
      at(name.node, 0, -76);
      fit(name, w - 36, 30, 18);
      const own = Skins.owns(s, eco, k.id);
      const using = k.id === now;
      const b = button(n, {
        color: using ? 'blue' : own ? 'green' : 'yellow',
        w: w - 56,
        h: 78,
        icon: own ? undefined : 'icon/coin',
        label: using ? tr('SKIN_USING') : own ? tr('SKIN_USE') : fmt(k.price),
        fontSize: 32,
        onTap: () => this.pick(k, n),
      });
      at(b.node, 0, -CARD_H / 2 + 56);
      if (using) b.setEnabled(false);
    });
    this.list.setContentHeight(Math.ceil(all.length / 2) * (CARD_H + G) + 12);
  }

  private pick(k: Skins.SkinDef, card: Node): void {
    const s = App.save.data;
    const eco = App.config.eco;
    if (Skins.owns(s, eco, k.id)) Skins.use(s, eco, k.id);
    else {
      if (!spend(k.price)) return;
      if (!Skins.buy(s, eco, k.id)) return;
      sfx('unlock');
      ui.toast(tr('SKIN_GOT'));
      App.platform.track('skin_buy', { skin: k.id, price: k.price });
    }
    App.save.write();
    fx.squash(card, 1.04);
    this.draw();
  }
}

/** 盒子在这一页染的颜色 */
const BLOCK_TINT = ['#FF6B6B', '#FFC94D', '#5CC8FF', '#7ED957', '#C58BFF', '#FF8CC8', '#2FCFC0', '#FF9A3C'];
