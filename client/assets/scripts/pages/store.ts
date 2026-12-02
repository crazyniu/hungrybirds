// 充值页（docs/01 6.1，主人 2026-12-01 定：单独一页）：最上面皮肤、抽奖两个入口，中间两张礼包大卡（金币 + 道具），下面两列金币包。
// 价钱按钮写平台给的当地价钱（App.platform.iapPrice）；商店没查到价钱的商品不摆出来（没在后台建、这个地区不卖、还没查到），
// 不先写 economy.json 的美元默认价——写了点下去也买不成，价钱也可能和当地的对不上。价钱后来才查到就重画（refresh）。
// 只有试玩包里商店还没连上时（storeTest：不真付款）写默认价。
// 付款走平台层（iOS 苹果内购、Android Google Play 结算），发货只有一处：Boot 里 iapStart 的回调（core/meta/iap.ts 的 deliver）。
import { Node, Sprite } from 'cc';
import * as Iap from '../core/meta/iap';
import { App } from '../services/app';
import { sfx } from '../services/audio';
import * as fx from '../ui/fx';
import { tr } from '../ui/i18n';
import { topKey } from '../game/topHome';
import { Capsule, at, box, button, fit, fmt, fmtCoins, hex, img, lazyImg, onTap, text } from '../ui/kit';
import { coinsFly, skillIcon, storeTest } from '../ui/popups';
import { Screen } from '../ui/screen';
import { Scroller } from '../ui/scroll';
import { PURE, pill, tierCard } from './skins';
import { Page, enterStagger, headBottom, pageHead, ui } from '../ui/shell';

const M = 20;
const G = 16;
const PACK_H = 250;
const COIN_H = 350;
const LINK_H = 150;
/** 各礼包的底色、里面放东西那块的颜色、角标 */
const PACK_FACE = [
  { face: '#FF8A5C', inset: '#FFE9DC' },
  { face: '#8E6BFF', inset: '#EDE6FF' },
];
/** 金币包：越贵越金 */
const COIN_FACE = ['#FFF6DC', '#FFEDBE', '#FFE195', '#FFD15E'];

export class StorePage extends Page {
  private coins!: Capsule;
  private list!: Scroller;
  private listNode!: Node;
  private busy = false;
  /** 画的时候各商品的价钱（查到的价钱变了才重画）；null = 还没画过 */
  private drawn: string | null = null;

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
    // 价钱后来才查到（进来时商店还没回话）、补查到了别的几件：重画（滚动位置留着）
    if (this.drawn !== null && this.drawn !== this.prices() && !this.busy) this.draw();
  }

  /** 现在摆出来卖的几件和它们的价钱（判断要不要重画） */
  private prices(): string {
    return this.forSale()
      .map((p) => `${p.id}=${this.priceOf(p)}`)
      .join('|');
  }

  /** 这件写什么价钱：商店查到的当地价钱；试玩包里商店还没连上（不真付款）写默认价 */
  private priceOf(p: Iap.IapProduct): string {
    return App.platform.iapPrice(p.id) || (storeTest() ? p.price : '');
  }

  /** 摆出来卖的：没买过的（新手礼包只卖一次），而且有价钱 */
  private forSale(): Iap.IapProduct[] {
    return Iap.forSale(App.save.data, App.config.eco).filter((p) => this.priceOf(p) !== '');
  }

  private draw(): void {
    this.drawn = this.prices();
    this.coins.set(fmtCoins(App.save.data.coins));
    this.listNode.destroyAllChildren();
    const all = this.forSale();
    const packs = all.filter((p) => p.skills);
    const coins = all.filter((p) => !p.skills);
    const W = Screen.innerW - M * 2;
    let y = this.links(W);
    y = this.section(tr('STORE_BUNDLES'), y, packs.length);
    packs.forEach((p, i) => {
      at(this.pack(p, W, i), 0, y - PACK_H / 2);
      y -= PACK_H + G;
    });
    y = this.section(tr('STORE_COINPACKS'), y, coins.length);
    const cw = (W - G) / 2;
    coins.forEach((p, i) => at(this.coinPack(p, cw, i), (i % 2 === 0 ? -1 : 1) * (cw + G) * 0.5, y - COIN_H / 2 - Math.floor(i / 2) * (COIN_H + G)));
    y -= Math.ceil(coins.length / 2) * (COIN_H + G);
    this.list.setContentHeight(-y + 12);
  }

  /** 最上面一排：金币能用在哪——皮肤、抽奖，点进去 */
  private links(W: number): number {
    const wheel = !App.featureOff('wheel') && App.featureOpen('wheel');
    const w = wheel ? (W - G) / 2 : W;
    const card = (x: number, face: string, name: string, key: string, icon: (n: Node) => Node, go: () => void): void => {
      const n = tierCard(this.listNode, w, LINK_H, face, name);
      at(n, x, -LINK_H / 2 - 4);
      at(icon(n), -w / 2 + 84, 0);
      const l = text(n, tr(key), 38, { color: PURE, outline: null, shadow: false });
      at(l.node, 56, 0);
      fit(l, w - 190, 38, 22);
      onTap(n, go, { sound: 'tab' });
    };
    card(wheel ? -(w + G) / 2 : 0, '#FF7FB6', 'skins', 'SKIN_TITLE', (n) => lazyImg(n, topKey(), 132, 110), () => ui.go('skins'));
    if (wheel) card((w + G) / 2, '#22B8CF', 'wheel', 'H_FEAT_WHEEL', (n) => img(n, 'icon/chest_wheel', 122, 122, 'icon'), () => ui.go('wheel'));
    return -LINK_H - 18;
  }

  private section(title: string, y: number, n: number): number {
    if (n === 0) return y;
    const l = text(this.listNode, title, 38);
    at(l.node, 0, y - 30);
    return y - 62;
  }

  /** 礼包：彩色的底，左边浅色的一块里排着金币和道具各多少，右边价钱 */
  private pack(p: Iap.IapProduct, w: number, i: number): Node {
    const c = PACK_FACE[i % PACK_FACE.length];
    const n = tierCard(this.listNode, w, PACK_H, c.face, `store_${p.id}`);
    const iw = w - 236;
    const inset = tierCard(n, iw, PACK_H - 40, c.inset, 'inset');
    at(inset, -w / 2 + 20 + iw / 2, 0);
    const skills = Object.entries(p.skills ?? {});
    const cells: [string, string, number][] = [...(p.coins ? [['icon/coin', fmt(p.coins), 104] as [string, string, number]] : []), ...skills.map(([id, k]): [string, string, number] => [skillIcon(id), `×${k}`, 88])];
    const step = Math.min(128, (iw - 20) / cells.length);
    cells.forEach(([icon, num, s], k) => {
      const x = (k - (cells.length - 1) / 2) * step;
      at(img(inset, icon, Math.min(s, step - 8), Math.min(s, step - 8), 'icon'), x, 22);
      at(text(inset, num, 34).node, x, -62);
    });
    this.tag(n, p, w, PACK_H);
    this.price(n, p, w / 2 - 110, 0, 180, 104);
    return n;
  }

  /** 金币包：上面一堆金币、中间多少、下面价钱 */
  private coinPack(p: Iap.IapProduct, w: number, i: number): Node {
    const n = tierCard(this.listNode, w, COIN_H, COIN_FACE[Math.min(i, COIN_FACE.length - 1)], `store_${p.id}`);
    const glow = img(n, 'kit/fx_glow', 250, 250, 'glow');
    (glow.getComponent(Sprite) as Sprite).color = hex('#FFD34D');
    at(glow, 0, 76);
    // 越贵堆得越高：一层一层往上摞
    const pile = box('pile', n);
    at(pile, 0, 72);
    const rows = [[2], [3], [3, 2], [4, 3, 2]][Math.min(i, 3)];
    const s = 72;
    rows.forEach((k, r) => {
      for (let c = 0; c < k; c++) at(img(pile, 'icon/coin', s, s, 'coin'), (c - (k - 1) / 2) * 52, r * 40 - (rows.length - 1) * 20);
    });
    const l = text(n, fmt(p.coins ?? 0), 46, { color: hex('#8A4B00') });
    at(l.node, 0, -42);
    fit(l, w - 40, 46, 28);
    this.tag(n, p, w, COIN_H);
    this.price(n, p, 0, -COIN_H / 2 + 62, w - 60, 86);
    return n;
  }

  /** 角标：热卖、最划算（左上角一块红牌） */
  private tag(n: Node, p: Iap.IapProduct, w: number, h: number): void {
    if (!p.tag) return;
    const t = pill(n, 156, 46, p.tag === 'hot' ? '#F0413E' : '#12A150', tr(p.tag === 'hot' ? 'STORE_HOT' : 'STORE_BEST'), 26);
    at(t, -w / 2 + 92, h / 2 - 12);
    fx.breathe(t, 0.05, 1.2);
  }

  private price(n: Node, p: Iap.IapProduct, x: number, y: number, w: number, h: number): void {
    const b = button(n, { color: 'green', w, h, label: this.priceOf(p), fontSize: 36, onTap: () => void this.buy(p, n) });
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
    if (p.once) this.draw();
    else if (card.isValid) fx.squash(card, 1.04);
    ui.refresh();
  }
}
