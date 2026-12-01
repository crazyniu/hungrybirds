// 关卡收藏（docs/01 4.9，主人 2026-12-01）：每过一关得到这一关的 3D 模型卡片。一页 12 张（3 × 4），左右翻页；
// 没过的关是灰的、不写名字。卡片图是 resources/card/m_<模型>.webp（tools/models/cards.ts 画的），第几关是哪个模型在 config/level_models.json。
import { Node, Sprite } from 'cc';
import { App } from '../services/app';
import { tr } from '../ui/i18n';
import { Btn, at, box, button, fit, hex, img, lazyImg, slice, text } from '../ui/kit';
import { loadJson } from '../ui/res';
import { Screen } from '../ui/screen';
import { Page, headBottom, pageHead } from '../ui/shell';

const COLS = 3;
const ROWS = 4;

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
    this.countL = text(root, '', 30, { color: hex('#0B6273') });
    at(this.countL.node, 0, headBottom(false) - 30);
    this.grid = box('grid', root);
    const y = Screen.foot + 60;
    this.prev = button(root, { color: 'blue', w: 150, h: 84, label: '<', fontSize: 44, onTap: () => this.turn(-1) });
    at(this.prev.node, -200, y);
    this.next = button(root, { color: 'blue', w: 150, h: 84, label: '>', fontSize: 44, onTap: () => this.turn(1) });
    at(this.next.node, 200, y);
    this.pageL = text(root, '', 36, { color: hex('#0B6273') });
    at(this.pageL.node, 0, y);
    void loadJson<string[]>('config/level_models').then((m) => {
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
    const top = headBottom(false) - 70;
    const bottom = Screen.foot + 120;
    const gap = 14;
    const cw = (Screen.innerW - 40 - gap * (COLS - 1)) / COLS;
    const ch = Math.min(cw * 1.28, (top - bottom - gap * (ROWS - 1)) / ROWS);
    const from = this.page * COLS * ROWS;
    for (let i = 0; i < COLS * ROWS && from + i < this.models.length; i++) {
      const id = from + i + 1;
      const name = this.models[from + i];
      const got = all || id < App.save.data.level;
      const cell = slice(this.grid, 'kit/panel_blue', cw, ch, `card${id}`);
      at(cell, ((i % COLS) - (COLS - 1) / 2) * (cw + gap), top - ch / 2 - Math.floor(i / COLS) * (ch + gap));
      const side = Math.min(cw - 24, ch - 96);
      const pic = lazyImg(cell, `card/m_${name}`, side, side);
      at(pic, 0, 30);
      const sp = pic.getComponent(Sprite) as Sprite;
      sp.grayscale = !got;
      if (!got) sp.color = hex('#8C97A8');
      const no = text(cell, tr('UI_LEVEL', id), 22, { color: hex('#D8F2F8') });
      at(no.node, 0, -ch / 2 + 62);
      const title = text(cell, got ? tr(`MODEL_${name.toUpperCase()}`) : '???', 28);
      at(title.node, 0, -ch / 2 + 30);
      fit(title, cw - 16, 28, 18);
      if (!got) at(img(cell, 'kit/ic_lock', 56, 56, 'lock'), 0, 30);
    }
  }
}
