// 小鸟屋队列（docs/ux/queue.md）：几列竖排，每列露三排、后面只写「+N」，只点队首。
import { EventTouch, Label, Node, UITransform, Vec2, Vec3 } from 'cc';
import type { QueueItem } from '../core/birds/level';
import type { GameState } from '../core/birds/rules';
import * as fx from '../ui/fx';
import { TAP_SLOP, at, box, img, hex, opacity } from '../ui/kit';
import { uiFont } from '../ui/res';
import { Screen } from '../ui/screen';
import { BACK_K, FlatLayers, FlatView, HEAD_H, HEAD_W, HouseColor } from './house';

/** 三排的中心、「+N」离队列顶多远 */
const ROW_Y = [62, 176, 272];
const MORE_Y = 332;
/** 整条多高 */
export const QUEUE_H = 344;

/** 点在第几列、第几排 */
export interface QueuePick {
  col: number;
  row: number;
}

export class QueueView {
  private cols: FlatView[][] = [];
  private more: Label[] = [];
  private top = 0;
  private pitch = 200;
  private readonly layers: FlatLayers;
  private readonly touch: Node;
  private readonly marks: Node;
  private pressed: FlatView | null = null;
  private glow: Node[] = [];

  constructor(
    stage: Node,
    private readonly colorOf: (name: string) => HouseColor,
    private readonly advance: number,
    private readonly shown: number,
    private readonly onTap: (p: QueuePick) => void,
  ) {
    this.marks = box('queueMarks', stage);
    this.layers = new FlatLayers(box('queue', stage), 'q');
    this.touch = box('queueTouch', stage);
  }

  build(top: number, s: GameState): void {
    this.top = top;
    const n = s.columns.length;
    this.pitch = Math.min(200, (Screen.innerW - 40) / n);
    for (const c of this.cols) for (const v of c) v.destroy();
    for (const l of this.more) l.node.destroy();
    this.touch.destroyAllChildren();
    this.marks.destroyAllChildren();
    this.glow = [];
    this.cols = s.columns.map((list, c) => list.slice(0, this.shown).map((it, r) => this.make(it, c, r)));
    this.more = s.columns.map((_, c) => {
      const l = box('more', this.touch).addComponent(Label);
      const f = uiFont();
      if (f) {
        l.useSystemFont = false;
        l.font = f;
      }
      l.fontSize = 26;
      l.lineHeight = 30;
      l.color = hex('#0B6273');
      at(l.node, this.colX(c), top - MORE_Y);
      return l;
    });
    s.columns.forEach((list, c) => this.setMore(c, list.length));
    for (let c = 0; c < n; c++) this.column(c);
  }

  colX(c: number): number {
    return (c - (this.cols.length - 1) / 2) * this.pitch;
  }

  private colXOf(c: number, n: number): number {
    return (c - (n - 1) / 2) * this.pitch;
  }

  private k(row: number): number {
    const fitW = Math.min(1, (this.pitch - 4) / (HEAD_W * 1.06));
    return (row === 0 ? 1 : BACK_K) * fitW;
  }

  private make(it: QueueItem, c: number, r: number): FlatView {
    const v = new FlatView(this.layers, this.colorOf(it.c), it.n);
    v.setHead(r === 0);
    v.place(this.colXOf(c, Math.max(this.cols.length, 1)), this.top - ROW_Y[r], this.k(r));
    return v;
  }

  private setMore(c: number, len: number): void {
    const n = len - this.shown;
    this.more[c].string = n > 0 ? `+${n}` : '';
  }

  /** 一列一个看不见的触摸块：按下的是哪一排由 y 判 */
  private column(c: number): void {
    const n = box(`col${c}`, this.touch, this.pitch, QUEUE_H);
    at(n, this.colX(c), this.top - QUEUE_H / 2);
    const rowAt = (e: EventTouch): number => {
      const p = new Vec3();
      (n.getComponent(UITransform) as UITransform).convertToNodeSpaceAR(new Vec3(e.getUILocation().x, e.getUILocation().y, 0), p);
      const y = QUEUE_H / 2 - p.y;
      return y < 124 ? 0 : y < 224 ? 1 : 2;
    };
    let row = -1;
    n.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
      row = rowAt(e);
      this.release();
      const v = this.cols[c]?.[row];
      if (!v) return;
      this.pressed = v;
      v.to(0.06, { s: this.k(row) * 0.94 });
    });
    n.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
      const r = row;
      row = -1;
      this.release();
      if (r < 0 || !this.cols[c]?.[r] || Vec2.distance(e.getUILocation(), e.getUIStartLocation()) > TAP_SLOP * 2) return;
      this.onTap({ col: c, row: r });
    });
    n.on(Node.EventType.TOUCH_CANCEL, () => {
      row = -1;
      this.release();
    });
  }

  private release(): void {
    const v = this.pressed;
    this.pressed = null;
    if (!v || !v.valid) return;
    for (const c of this.cols) {
      const r = c.indexOf(v);
      if (r >= 0) v.to(0.08, { s: this.k(r) });
    }
  }

  /** 取走一栋：返回它原来在哪、多大；后面的往前补 */
  take(col: number, row: number, left: QueueItem[]): { x: number; y: number; s: number } {
    const list = this.cols[col];
    const v = list.splice(row, 1)[0];
    const from = v ? { x: v.x, y: v.y, s: v.s } : { x: this.colX(col), y: this.top - ROW_Y[row], s: 1 };
    v?.destroy();
    this.settle(col, left, this.advance);
    return from;
  }

  /** 这一列按现在剩下的补齐三排（补位、大嘴带走几栋以后） */
  private settle(col: number, left: QueueItem[], dur: number): void {
    const list = this.cols[col];
    while (list.length < Math.min(this.shown, left.length)) {
      const r = list.length;
      const v = this.make(left[r], col, r);
      v.place(this.colX(col), this.top - ROW_Y[r] - 60, 0.01);
      list.push(v);
    }
    list.forEach((v, r) => {
      v.setHead(r === 0);
      v.to(dur, { x: this.colX(col), y: this.top - ROW_Y[r], s: this.k(r) }, { easing: 'quadOut' });
    });
    this.setMore(col, left.length);
  }

  /** 大嘴带走几栋：缩没，剩下的补位 */
  swallow(s: GameState, gone: { col: number; row: number }[]): void {
    this.cols.forEach((list, c) => {
      const rows = gone.filter((g) => g.col === c).map((g) => g.row);
      if (rows.length === 0) return;
      list
        .filter((_, r) => rows.includes(r))
        .forEach((v) => v.to(0.2, { s: 0.01 }, { easing: 'backIn', done: () => v.destroy() }));
      this.cols[c] = list.filter((_, r) => !rows.includes(r));
      this.settle(c, s.columns[c], this.advance * 1.5);
    });
  }

  /** 点不了：这一列队首横着抖 */
  shake(col: number): void {
    this.cols[col]?.[0]?.shake();
  }

  /** 点了后排：队首跳一下 */
  hop(col: number): void {
    this.cols[col]?.[0]?.hop(1.08, 0.18);
  }

  /** 队首在哪（提示圈、教学手指） */
  headPos(col: number): { x: number; y: number } {
    return { x: this.colX(col), y: this.top - ROW_Y[0] };
  }

  /** 手套选取：露出来的一起呼吸发光（null = 收起） */
  pickable(on: boolean): void {
    for (const g of this.glow) g.destroy();
    this.glow = [];
    if (!on) return;
    for (const list of this.cols)
      list.forEach((v, r) => {
        const g = img(this.marks, 'kit/fx_glow', HEAD_W * 1.7 * this.k(r), HEAD_H * 1.7 * this.k(r), 'glow');
        at(g, v.x, v.y);
        fx.breathe(g, 0.08, 0.9);
        this.glow.push(g);
      });
  }

  /** 选颜色：这种颜色的亮，别的压暗；null = 都照常 */
  focus(color: string | null, s: GameState): void {
    this.cols.forEach((list, c) => list.forEach((v, r) => v.dim(color !== null && s.columns[c][r]?.c !== color)));
  }

  /** 进场：一列一列从下往上冒 */
  intro(delay: number, dur: number, gap: number): void {
    this.cols.forEach((list, c) =>
      list.forEach((v, r) => {
        const { x, y, s } = v;
        v.place(x, y - 120, s);
        v.alpha(0);
        v.to(dur, { y }, { easing: 'backOut', delay: delay + c * gap + r * 0.04 });
        fx.delay(this.touch, delay + c * gap + r * 0.04, () => v.valid && v.alpha(255));
      }),
    );
    for (const l of this.more) {
      const op = opacity(l.node);
      op.opacity = 0;
      fx.fadeIn(l.node, 0.2, delay + dur);
    }
  }

  clear(): void {
    for (const c of this.cols) for (const v of c) v.destroy();
    this.cols = [];
  }
}
