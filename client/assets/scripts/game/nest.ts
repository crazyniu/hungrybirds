// 鸟巢进度（docs/ux/nest.md）：左上一条浅色小条，里面一段绿色进度和「128/420」，鸟巢压在左端；小鸟飞回来的终点就是鸟巢的中心。
import { Label, Node, Tween, Vec3, tween } from 'cc';
import { sfx } from '../services/audio';
import * as fx from '../ui/fx';
import { at, box, fit, hex, img, opacity, plate, resizeSlice, setImg, slice } from '../ui/kit';
import { numLabel } from './house';

const W = 252;
const H = 58;
const ICON = 92;
/** 四张图的宽高比 */
const RATIO = 385 / 392;

export class NestView {
  readonly node: Node;
  /** 鸟巢图的中心（屏幕坐标） */
  readonly x: number;
  readonly y: number;
  private readonly icon: Node;
  private readonly fill: Node;
  private readonly label: Label;
  private readonly w: number;
  private readonly h: number;
  private readonly size: number;
  private readonly fillX: number;
  private stage = -1;
  private shown = -1;
  private lastBounce = -1;
  private lastNumber = -1;
  private t = 0;

  constructor(
    parent: Node,
    x: number,
    y: number,
    k: number,
    private total: number,
    private readonly bounceGap: number,
    private readonly numberGap: number,
  ) {
    const w = (this.w = Math.round(W * k));
    const h = (this.h = Math.round(H * k));
    const icon = (this.size = ICON * k);
    this.node = box('nest', parent, w, h);
    at(this.node, x + w / 2 + icon * 0.2, y);
    const bg = plate(this.node, 'skin/f_dock', w, h, 'bg');
    opacity(bg).opacity = 215;
    // 进度条：从鸟巢的右边露出来，往右长
    this.fillX = -w / 2 + icon * 0.3;
    this.fill = slice(this.node, 'kit/bar_green', w, h - 12, 'fill');
    // 一局里每 0.1 秒变一次：按字符缓存，不每变一次就重画一张文字图（安卓上全是等回收的原生内存）
    this.label = numLabel(this.node, Math.round(30 * k), null);
    this.label.color = hex('#0B6273');
    this.label.string = `${total}/${total}`;
    at(this.label.node, icon * 0.3, 0);
    fit(this.label, w - icon * 0.75 - 16, Math.round(30 * k), 18);
    this.icon = img(this.node, 'play/nest_0', icon, icon * RATIO, 'icon');
    at(this.icon, -w / 2 + icon * 0.3, -icon * 0.05);
    this.x = this.node.position.x + this.icon.position.x;
    this.y = y + this.icon.position.y;
  }

  /** 这条占到哪（右边缘） */
  get right(): number {
    return this.node.position.x + this.w / 2;
  }

  /** 进度：抓起一块就变（界面上每秒最多刷几次） */
  set(done: number, force = false): void {
    if (!force && done < this.total && this.t - this.lastNumber < this.numberGap) return;
    if (done === this.shown) return;
    this.lastNumber = this.t;
    this.shown = done;
    this.label.string = `${done}/${this.total}`;
    const f = done / Math.max(1, this.total);
    this.fill.active = done > 0;
    // 鸟巢盖住的那一截（半个巢）不算在进度里
    const hidden = this.size * 0.42;
    const fw = hidden + (this.w / 2 - 6 - this.fillX - hidden) * f;
    resizeSlice(this.fill, fw, this.h - 12);
    at(this.fill, this.fillX + fw / 2, 0);
    const stage = done >= this.total ? 3 : f >= 2 / 3 ? 2 : f >= 1 / 3 ? 1 : 0;
    if (stage !== this.stage) {
      const up = this.stage >= 0 && stage > this.stage;
      this.stage = stage;
      setImg(this.icon, `play/nest_${stage}`, this.size, this.size * RATIO);
      if (up) {
        fx.punch(this.icon, 1.25, 0.3);
        fx.sparkle(this.node, this.icon.position.x, this.icon.position.y, 2, 60, undefined, 30);
        sfx('nest');
      }
    }
  }

  update(dt: number): void {
    this.t += dt;
  }

  /** 小鸟到了：一沉一弹 */
  bounce(): void {
    if (this.t - this.lastBounce < this.bounceGap) return;
    this.lastBounce = this.t;
    Tween.stopAllByTarget(this.icon);
    this.icon.setScale(1.08, 0.9, 1);
    tween(this.icon).to(0.16, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
  }

  /** 过关：鸟巢从这里飞到场地中间、放大 */
  celebrate(layer: Node, y: number): Node {
    sfx('nest_win');
    const n = img(layer, 'play/nest_3', this.size, this.size * RATIO, 'nestBig');
    at(n, this.x, this.y);
    this.icon.active = false;
    n.setScale(1, 1, 1);
    const p = { t: 0 };
    const { x: x0, y: y0 } = this;
    tween(p)
      .to(0.45, { t: 1 }, {
        easing: 'sineInOut',
        onUpdate: () => {
          if (!n.isValid) return;
          const q = 1 - p.t;
          at(n, x0 * q, q * q * y0 + 2 * q * p.t * (Math.max(y0, y) + 80) + p.t * p.t * y);
          n.setScale(1 + 2 * p.t, 1 + 2 * p.t, 1);
        },
      })
      .call(() => {
        if (!n.isValid) return;
        tween(n)
          .to(0.12, { scale: new Vec3(3.3, 2.7, 1) })
          .to(0.16, { scale: new Vec3(3, 3, 1) }, { easing: 'backOut' })
          .repeatForever(
            tween(n)
              .to(0.28, { scale: new Vec3(3.08, 2.92, 1) }, { easing: 'sineInOut' })
              .to(0.28, { scale: new Vec3(2.96, 3.06, 1) }, { easing: 'sineInOut' }),
          )
          .start();
      })
      .start();
    return n;
  }
}
