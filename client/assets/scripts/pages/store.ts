// 充值页（docs/01 6.1，主人 2026-12-02 定：单独一页）：上面两张礼包大卡（金币 + 道具），下面两列金币包。
// 价钱按钮写平台给的当地价钱（App.platform.iapPrice），还没查到时写 economy.json 里的默认价。
// 付款走平台层（iOS 苹果内购、Android Google Play 结算），发货只有一处：Boot 里 iapStart 的回调（core/meta/iap.ts 的 deliver）。
import { Node } from 'cc';
import * as Iap from '../core/meta/iap';
import { App } from '../services/app';
import { sfx } from '../services/audio';
import * as fx from '../ui/fx';
import { tr } from '../ui/i18n';
import { Capsule, at, box, button, fit, fmt, fmtCoins, hex, img, lazyImg, slice, text } from '../ui/kit';
import { coinsFly, skillIcon, storeTest } from '../ui/popups';
import { Screen } from '../ui/screen';
import { Scroller } from '../ui/scroll';
import { Page, enterStagger, headBottom, pageHead, ui } from '../ui/shell';

const M = 20;
const G = 16;
const PACK_H = 236;
const COIN_H = 300;

export class StorePage extends Page {
  private coins!: Capsule;
  private list!: Scroller;
  private listNode!: Node;
  private busy = false;

  build(root: Node): void {
    const bgH = Math.max(Screen.H, Screen.W * 1.5);
    lazyImg(root, 'bg/home', (bgH * 1024) / 1536, bgH);
    this.coins = pageHead(root, tr('STORE_TITLE'), { coins: true }) as Capsule;
    const top = headBottom(true) - 8;
    const h = top - Screen.foot;
    this.list = new Scroller(root, Screen.innerW, h);
    at(this.list.node, 0, top - h / 2);
    this.listNode = this.list.content;
  }

  override show(): void {
    this.draw();
    enterStagger(this.listNode.children.slice());
  }

  override refresh(): void {
    this.coins.set(fmtCoins(App.save.data.coins));
  }

  private draw(): void {
    this.refresh();
    this.listNode.destroyAllChildren();
    const all = Iap.products(App.config.eco);
    const packs = all.filter((p) => p.skills);
    const coins = all.filter((p) => !p.skills);
    const W = Screen.innerW - M * 2;
    let y = 0;
    y = this.section(tr('STORE_BUNDLES'), y, packs.length);
    for (const p of packs) {
      at(this.pack(p, W), 0, y - PACK_H / 2);
      y -= PACK_H + G;
    }
    y = this.section(tr('STORE_COINPACKS'), y, coins.length);
    const cw = (W - G) / 2;
    coins.forEach((p, i) => at(this.coinPack(p, cw, i), (i % 2 === 0 ? -1 : 1) * (cw + G) * 0.5, y - COIN_H / 2 - Math.floor(i / 2) * (COIN_H + G)));
    y -= Math.ceil(coins.length / 2) * (COIN_H + G);
    this.list.setContentHeight(-y + 12);
  }

  private section(title: string, y: number, n: number): number {
    if (n === 0) return y;
    const l = text(this.listNode, title, 34, { color: hex('#FFFFFF'), outline: hex('#0B6273') });
    at(l.node, 0, y - 30);
    return y - 62;
  }

  /** 礼包：左边一堆金币，中间道具各几个，右边价钱 */
  private pack(p: Iap.IapProduct, w: number): Node {
    const n = slice(this.listNode, 'kit/panel_blue', w, PACK_H, `store_${p.id}`);
    this.tag(n, p, w, PACK_H);
    const left = -w / 2 + 112;
    at(img(n, p.coins ? 'icon/coin' : 'icon/gift', 128, 128, 'icon'), left, 18);
    if (p.coins) at(text(n, fmt(p.coins), 40).node, left, -72);
    const skills = Object.entries(p.skills ?? {});
    const x0 = -w / 2 + 224;
    const step = 108;
    skills.forEach(([id, k], i) => {
      at(img(n, skillIcon(id), 88, 88, id), x0 + 46 + i * step, 18);
      at(text(n, `×${k}`, 34).node, x0 + 46 + i * step, -60);
    });
    this.price(n, p, w / 2 - 118, 0, 190, 92);
    return n;
  }

  /** 金币包：上面图、中间多少金币、下面价钱 */
  private coinPack(p: Iap.IapProduct, w: number, i: number): Node {
    const n = slice(this.listNode, 'kit/panel_blue', w, COIN_H, `store_${p.id}`);
    this.tag(n, p, w, COIN_H);
    // 越贵堆得越高
    const pile = box('pile', n);
    at(pile, 0, 56);
    const k = Math.min(5, i + 2);
    for (let c = 0; c < k; c++) at(img(pile, 'icon/coin', 92, 92, 'coin'), (c - (k - 1) / 2) * 44, (c % 2) * 26 - 8);
    const l = text(n, fmt(p.coins ?? 0), 44);
    at(l.node, 0, -28);
    fit(l, w - 40, 44, 28);
    this.price(n, p, 0, -COIN_H / 2 + 62, w - 60, 84);
    return n;
  }

  /** 角标：热卖、最划算 */
  private tag(n: Node, p: Iap.IapProduct, w: number, h: number): void {
    if (!p.tag) return;
    const t = slice(n, 'kit/seg_on', 170, 46, 'tag');
    at(t, -w / 2 + 96, h / 2 - 10);
    const l = text(t, tr(p.tag === 'hot' ? 'STORE_HOT' : 'STORE_BEST'), 24);
    fit(l, 150, 24, 16);
  }

  private price(n: Node, p: Iap.IapProduct, x: number, y: number, w: number, h: number): void {
    const b = button(n, { color: 'green', w, h, label: App.platform.iapPrice(p.id) || p.price, fontSize: 36, onTap: () => void this.buy(p, n) });
    at(b.node, x, y);
  }

  private async buy(p: Iap.IapProduct, card: Node): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const before = App.save.data.coins;
    const test = storeTest();
    let r: string;
    if (test) {
      // 试玩包、商店里还没有商品：不真付款，直接到账
      Iap.grant(App.save.data, App.config.eco, p.id);
      App.save.write();
      r = 'ok';
    } else {
      ui.busy(true);
      r = await App.platform.purchase(p.id).catch(() => 'fail');
      ui.busy(false);
    }
    this.busy = false;
    App.platform.track('iap_result', { product: p.id, result: r, test });
    if (r === 'cancel') return;
    if (r !== 'ok') {
      ui.toast(tr(r === 'pending' ? 'STORE_PENDING' : 'STORE_FAIL'));
      return;
    }
    sfx('coins');
    ui.toast(tr(test ? 'STORE_TEST' : 'STORE_DONE'));
    if (App.save.data.coins > before && card.isValid) coinsFly([card.position.x, 0]);
    if (card.isValid) fx.squash(card, 1.04);
    ui.refresh();
  }
}
