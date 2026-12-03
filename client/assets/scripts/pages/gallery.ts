// 关卡收藏（docs/01 4.9，主人 2026-12-01）：每过一关得到这一关的 3D 模型卡片。一页 12 张（3 × 4），左右翻页；
// 每张一个自己的短名字（CARD_<模型>），不带背景图（模型画在一块和它分得开的浅色上），不写是第几关；没过的是灰的、不写名字。卡片图是 resources/card/m_<模型>.webp（tools/models/cards.ts 画的），第几关是哪个模型在 config/level_models.json。
import { Node, Sprite } from 'cc';
import { App } from '../services/app';
import { tr } from '../ui/i18n';
import { Btn, at, box, button, fit, hex, img, lazyImg, slice, text } from '../ui/kit';
import { cardName } from '../ui/cardName';
import { loadJson } from '../ui/res';
import { Screen } from '../ui/screen';
import { Page, headBottom, pageHead } from '../ui/shell';

const COLS = 3;
const ROWS = 4;
/** 卡片图的高 ÷ 宽（tools/models/cards.ts）、名字那一条多高、图离卡边多远 */
const RATIO = 1;
const NAME_H = 50;
const EDGE = 12;

export class GalleryPage extends Page {
  private grid!: Node;
  private models: string[] = [];
  private page = 0;
  private prev!: Btn;
  private next!: Btn;
  private pageL!: ReturnType<typeof text>;
  private countL!: ReturnType<typeof text>;

  build(root: Node): void {
    const bgH = Math.max(Screen.H, Screen.W * 1.5);
    lazyImg(root, 'bg/home', (bgH * 1024) / 1536, bgH);
    pageHead(root, tr('H_FEAT_COLLECTION'));
    // 收了几张：和页头一样的蓝牌子、白字
    const badge = slice(root, 'kit/panel_blue', 210, 62, 'count');
    at(badge, 0, headBottom(false) - 40);
    this.countL = text(badge, '', 32);
    this.grid = box('grid', root);
    const y = Screen.foot + 60;
    this.prev = button(root, { color: 'blue', w: 150, h: 84, label: '<', fontSize: 44, onTap: () => this.turn(-1) });
    at(this.prev.node, -204, y);
    this.next = button(root, { color: 'blue', w: 150, h: 84, label: '>', fontSize: 44, onTap: () => this.turn(1) });
    at(this.next.node, 204, y);
    const pageBadge = slice(root, 'kit/panel_blue', 200, 76, 'page');
    at(pageBadge, 0, y);
    this.pageL = text(pageBadge, '', 34);
    void loadJson<string[]>('config/level_models').then((m) => {
      // 一关一张：第 201 关起换装的造型也有卡，和原卡同名带款号（ui/cardName.ts）
      this.models = m.slice(0, App.config.levelCount);
      // 打开时翻到正在打的那一关所在的页
      this.page = Math.min(this.pages - 1, Math.floor((Math.max(1, App.save.data.level) - 1) / (COLS * ROWS)));
      this.draw();
    });
  }

  private get pages(): number {
    return Math.max(1, Math.ceil(this.models.length / (COLS * ROWS)));
  }

  private turn(d: number): void {
    this.page = Math.max(0, Math.min(this.pages - 1, this.page + d));
    this.draw();
  }

  override show(): void {
    if (this.models.length) this.draw();
  }

  private draw(): void {
    this.grid.destroyAllChildren();
    const all = App.flags.boost;
    const done = all ? this.models.length : Math.min(this.models.length, App.save.data.level - 1);
    this.countL.string = `${done} / ${this.models.length}`;
    this.pageL.string = `${this.page + 1} / ${this.pages}`;
    this.prev.setEnabled(this.page > 0);
    this.next.setEnabled(this.page < this.pages - 1);
    const top = headBottom(false) - 84;
    const bottom = Screen.foot + 134;
    const gap = 16;
    // 卡片照 tools/models/cards.ts 的宽高比，下面留一条写名字
    const room = (top - bottom - gap * (ROWS - 1)) / ROWS;
    const cw = Math.min((Screen.innerW - 40 - gap * (COLS - 1)) / COLS, (room - NAME_H - EDGE * 2) / RATIO + EDGE * 2);
    const ch = (cw - EDGE * 2) * RATIO + NAME_H + EDGE * 2;
    // 放不满的时候行距放大一点，上下摊匀
    const step = Math.min(ch + gap * 2, (top - bottom - ch) / (ROWS - 1));
    const from = this.page * COLS * ROWS;
    for (let i = 0; i < COLS * ROWS && from + i < this.models.length; i++) {
      const id = from + i + 1;
      const name = this.models[from + i];
      const got = all || id < App.save.data.level;
      const cell = slice(this.grid, 'skin/f_card', cw, ch, `card${id}`);
      at(cell, ((i % COLS) - (COLS - 1) / 2) * (cw + gap), top - ch / 2 - Math.floor(i / COLS) * step);
      const pw = cw - EDGE * 2;
      const pic = lazyImg(cell, `card/m_${name}`, pw, pw * RATIO);
      at(pic, 0, ch / 2 - EDGE - (pw * RATIO) / 2);
      const sp = pic.getComponent(Sprite) as Sprite;
      sp.grayscale = !got;
      if (!got) sp.color = hex('#A9B4C4');
      const title = text(cell, got ? cardName(name) : '? ? ?', 28, { color: got ? hex('#3A4A78') : hex('#A0AABB'), outline: null, shadow: false });
      at(title.node, 0, -ch / 2 + EDGE / 2 + NAME_H / 2);
      fit(title, cw - 24, 28, 18);
      if (!got) at(img(cell, 'kit/ic_lock', 60, 60, 'lock'), 0, ch / 2 - EDGE - (pw * RATIO) / 2);
    }
  }
}
