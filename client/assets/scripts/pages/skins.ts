// 蘑菇屋皮肤页（docs/01 6.3）：两列，一套一张卡——图、名字、下面一个按钮（金币买 / 使用 / 使用中）。
import { Node } from 'cc';
import * as Skins from '../core/meta/skins';
import { themeKey } from '../core/critters/theme';
import { App } from '../services/app';
import { sfx } from '../services/audio';
import * as fx from '../ui/fx';
import { tr } from '../ui/i18n';
import { Capsule, at, button, fit, fmt, fmtCoins, lazyImg, slice, text } from '../ui/kit';
import { spend } from '../ui/popups';
import { Screen } from '../ui/screen';
import { Scroller } from '../ui/scroll';
import { Page, enterStagger, headBottom, pageHead, ui } from '../ui/shell';

const M = 20;
const G = 16;
const CARD_H = 386;

export class SkinsPage extends Page {
  private coins!: Capsule;
  private list!: Scroller;

  build(root: Node): void {
    const bgH = Math.max(Screen.H, Screen.W * 1.5);
    lazyImg(root, 'bg/home', (bgH * 1024) / 1536, bgH);
    this.coins = pageHead(root, tr('SKIN_TITLE'), { coins: true }) as Capsule;
    const top = headBottom(true) - 14;
    const h = top - Screen.foot;
    this.list = new Scroller(root, Screen.innerW, h);
    at(this.list.node, 0, top - h / 2);
  }

  override show(): void {
    this.draw();
    enterStagger(this.list.content.children.slice());
  }

  override refresh(): void {
    this.coins.set(fmtCoins(App.save.data.coins));
  }

  private draw(): void {
    this.refresh();
    const s = App.save.data;
    const eco = App.config.eco;
    const root = this.list.content;
    root.destroyAllChildren();
    const w = (Screen.innerW - M * 2 - G) / 2;
    const all = Skins.list(eco);
    const now = Skins.current(s, eco)?.id;
    all.forEach((k, i) => {
      const n = slice(root, 'kit/panel_blue', w, CARD_H, `skin_${k.id}`);
      at(n, (i % 2 === 0 ? -1 : 1) * (w + G) * 0.5, -CARD_H / 2 - Math.floor(i / 2) * (CARD_H + G) - 4);
      const pw = Math.min(w - 56, 270);
      at(lazyImg(n, themeKey(k.image), pw, (pw * 600) / 720), 0, 52);
      const name = text(n, tr(`SKIN_${k.id.toUpperCase()}`), 30);
      at(name.node, 0, -84);
      fit(name, w - 36, 30, 20);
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
