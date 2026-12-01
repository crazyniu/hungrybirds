// 家的队列（docs/ux/queue.md）：几列竖排，每列画三排、后面只写「+N」，只点队首。只有前两排看得到颜色和只数，第三排都蒙着布；
// 机关（docs/12）的样子也在这里：蒙布、雪、双层、结伴的绳、树洞、钥匙、锁箱。
import { EventTouch, Graphics, Label, Node, UITransform, Vec2, Vec3 } from 'cc';
import type { QueueItem } from '../core/critters/level';
import { GameState, canGlove } from '../core/critters/rules';
import * as fx from '../ui/fx';
import { TAP_SLOP, at, box, img, hex, opacity } from '../ui/kit';
import { uiFont } from '../ui/res';
import { Screen } from '../ui/screen';
import { BACK_K, HOME_H, HOME_W, HomeColor, HomeLayers, HomeView, PropView } from './homeView';

/** 各排的中心、「+N」离队列顶多远 */
const ROW_Y = [62, 176, 272];
const MORE_Y = 246;
/** 整条多高 */
export const QUEUE_H = 344;

/** 画几排：看得见的两排；再后面的不画（原来第 3 排画一块蒙布，和真的蒙布屋摞在一起分不清），只在下面写「+N」 */
const DRAWN = 2;
/** 结伴的绳：多粗、颜色（外圈、里面） */
const ROPE = { w: 15, edge: '#7A4A1E', fill: '#E3B56E', twist: '#A9712F' };

type AnyView = HomeView | PropView;
interface Slot {
  uid: number;
  t: QueueItem['t'];
  v: AnyView;
  pair: number;
}

/** 点在第几列、第几排 */
export interface QueuePick {
  col: number;
  row: number;
}

export class QueueView {
  private cols: Slot[][] = [];
  /** 一共几列（空了的列也占位） */
  private count = 0;
  private more: Label[] = [];
  private top = 0;
  private pitch = 200;
  private readonly layers: HomeLayers;
  private readonly touch: Node;
  private readonly marks: Node;
  private readonly rope: Graphics;
  private pressed: AnyView | null = null;
  private glow: Node[] = [];
  private ropes = '';

  constructor(
    stage: Node,
    private readonly colorOf: (name: string) => HomeColor,
    private readonly advance: number,
    private readonly shown: number,
    private readonly onTap: (p: QueuePick) => void,
  ) {
    this.marks = box('queueMarks', stage);
    this.layers = new HomeLayers(box('queue', stage), 'q');
    this.rope = box('queueRope', stage).addComponent(Graphics);
    this.touch = box('queueTouch', stage);
  }

  build(top: number, s: GameState): void {
    this.top = top;
    const n = s.columns.length;
    this.count = n;
    this.pitch = Math.min(200, (Screen.innerW - 40) / n);
    for (const c of this.cols) for (const x of c) x.v.destroy();
    for (const l of this.more) l.node.destroy();
    this.touch.destroyAllChildren();
    this.marks.destroyAllChildren();
    this.glow = [];
    this.cols = s.columns.map((list, c) => list.slice(0, DRAWN).map((it, r) => this.make(it, c, r)));
    this.ropes = '';
    this.drawRopes();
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
    return (c - (this.count - 1) / 2) * this.pitch;
  }

  private k(row: number): number {
    const fitW = Math.min(1, (this.pitch - 4) / (HOME_W * 1.06));
    return (row === 0 ? 1 : BACK_K) * fitW;
  }

  private make(it: QueueItem, c: number, r: number): Slot {
    const v = it.t === 'home' ? new HomeView(this.layers, -1, this.colorOf(it.c), it.n) : new PropView(this.layers, `play/theme/mech_${it.t}`, it.t === 'hollow' ? it.list.length : 0);
    const x: Slot = { uid: it.uid ?? -1, t: it.t, v, pair: -1 };
    this.dress(x, it, r);
    v.place(this.colX(c), this.top - ROW_Y[r], this.k(r));
    return x;
  }

  /** 照局面打扮：蒙布、雪、下面一层、第几排 */
  private dress(x: Slot, it: QueueItem, r: number): void {
    x.pair = it.t === 'home' && it.pair !== undefined && r < this.shown ? it.pair : -1;
    const { v } = x;
    if (v instanceof PropView) {
      if (it.t === 'hollow') v.set(it.list.length);
      return;
    }
    if (it.t !== 'home') return;
    v.setHidden(it.hide === 1 || r >= this.shown);
    v.setSnow(it.snow ?? 0);
    v.recolor(this.colorOf(it.c));
    v.set(it.n);
    v.setNext(it.c2 !== undefined && it.n2 ? { c: this.colorOf(it.c2), n: it.n2 } : null);
    v.setRow(r);
  }

  private setMore(c: number, len: number): void {
    const n = len - DRAWN;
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
      const v = this.cols[c]?.[row]?.v;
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
      const r = c.findIndex((x) => x.v === v);
      if (r >= 0) v.to(0.08, { s: this.k(r) });
    }
  }

  /** 取走一栋：返回它原来在哪、多大（后面的等 sync 补） */
  take(uid: number, col: number): { x: number; y: number; s: number; row: number } {
    for (const list of this.cols) {
      const row = list.findIndex((x) => x.uid === uid);
      if (row < 0) continue;
      const { v } = list.splice(row, 1)[0];
      const from = { x: v.x, y: v.y, s: v.s, row };
      v.destroy();
      return from;
    }
    return { x: this.colX(col), y: this.top - ROW_Y[0], s: 1, row: 0 };
  }

  /** 照现在的局面对一遍：没了的缩掉，新的冒出来，挪位的挪过去，掀布、化雪 */
  sync(s: GameState, dur = this.advance): void {
    s.columns.forEach((list, c) => {
      const old = this.cols[c];
      const used = new Set<Slot>();
      const next = list.slice(0, DRAWN).map((it, r): Slot => {
        const found = old.find((x) => x.uid === it.uid);
        if (found) {
          used.add(found);
          this.dress(found, it, r);
          found.v.to(dur, { x: this.colX(c), y: this.top - ROW_Y[r], s: this.k(r) }, { easing: 'quadOut' });
          return found;
        }
        const x = this.make(it, c, r);
        // 树洞里吐出来的从队首冒出来，别的从下面上来
        x.v.place(this.colX(c), this.top - ROW_Y[r] - (r === 0 ? 10 : 60), 0.01);
        x.v.to(dur, { y: this.top - ROW_Y[r], s: this.k(r) }, { easing: r === 0 ? 'backOut' : 'quadOut' });
        return x;
      });
      for (const x of old) if (!used.has(x)) x.v.to(0.2, { s: 0.01 }, { easing: 'backIn', done: () => x.v.destroy() });
      this.cols[c] = next;
      this.setMore(c, list.length);
    });
    this.drawRopes();
  }

  /** 第几项现在画在哪（钥匙飞去开锁用）；没画着是 null */
  spot(uid: number): { x: number; y: number } | null {
    for (const list of this.cols) for (const x of list) if (x.uid === uid) return { x: x.v.x, y: x.v.y };
    return null;
  }

  /** 每帧：绳跟着两头走 */
  update(): void {
    this.drawRopes();
  }

  /** 结伴的绳：同组画着的几栋两两相连 */
  private drawRopes(): void {
    const groups = new Map<number, AnyView[]>();
    for (const list of this.cols)
      for (const x of list) {
        if (x.pair < 0) continue;
        const g = groups.get(x.pair);
        if (g) g.push(x.v);
        else groups.set(x.pair, [x.v]);
      }
    let key = '';
    groups.forEach((g) => g.forEach((v) => (key += `${Math.round(v.x)},${Math.round(v.y)},${v.s.toFixed(2)};`)));
    if (key === this.ropes) return;
    this.ropes = key;
    const p = this.rope;
    p.clear();
    groups.forEach((g) => {
      for (let i = 0; i + 1 < g.length; i++) {
        const a = g[i];
        const b = g[i + 1];
        const side = Math.abs(a.x - b.x) > Math.abs(a.y - b.y);
        const reach = side ? 40 : 30;
        const ux = side ? Math.sign(b.x - a.x) : 0;
        const uy = side ? 0 : Math.sign(b.y - a.y);
        const drop = side ? -30 : 0;
        // 上下连的画在窝的右边：正中是数字，不能压着
        const off = side ? 0 : 44;
        const [x0, y0] = [a.x + ux * reach + off, a.y + uy * reach + drop];
        const [x1, y1] = [b.x - ux * reach + off, b.y - uy * reach + drop];
        const [cx, cy] = [(a.x + b.x) / 2 + off * 1.25, (a.y + b.y) / 2 + drop - (side ? 14 : 0)];
        const at = (t: number): [number, number] => [(1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * cy + t * t * y1];
        // 一根拧起来的绳子：深色的底、浅色的绳身，上面一道一道斜的股纹，两头各一个绳结
        p.lineCap = Graphics.LineCap.ROUND;
        for (const [w, c] of [[ROPE.w + 4, ROPE.edge], [ROPE.w, ROPE.fill]] as const) {
          p.lineWidth = w;
          p.strokeColor = hex(c);
          p.moveTo(x0, y0);
          p.quadraticCurveTo(cx, cy, x1, y1);
          p.stroke();
        }
        const len = Math.hypot(x1 - x0, y1 - y0);
        const n = Math.max(3, Math.round(len / 9));
        p.lineWidth = 3.5;
        p.strokeColor = hex(ROPE.twist);
        for (let k = 1; k < n; k++) {
          const [px, py] = at(k / n);
          const [qx, qy] = at(Math.min(1, k / n + 0.02));
          const l = Math.hypot(qx - px, qy - py) || 1;
          const [tx, ty] = [(qx - px) / l, (qy - py) / l];
          // 股纹：和绳子成一个斜角
          const [dx, dy] = [tx * 3.6 - ty * 4.6, ty * 3.6 + tx * 4.6];
          p.moveTo(px - dx, py - dy);
          p.lineTo(px + dx, py + dy);
          p.stroke();
        }
        for (const [kx, ky] of [[x0, y0], [x1, y1]]) {
          p.fillColor = hex(ROPE.edge);
          p.circle(kx, ky, ROPE.w * 0.72);
          p.fill();
          p.fillColor = hex(ROPE.fill);
          p.circle(kx, ky, ROPE.w * 0.5);
          p.fill();
        }
      }
    });
  }

  /** 点不了：这一列队首横着抖 */
  shake(col: number): void {
    this.cols[col]?.[0]?.v.shake();
  }

  /** 点了后排：队首跳一下 */
  hop(col: number): void {
    this.cols[col]?.[0]?.v.hop(1.08, 0.18);
  }

  /** 队首在哪（提示圈、教学手指） */
  headPos(col: number): { x: number; y: number } {
    return { x: this.colX(col), y: this.top - ROW_Y[0] };
  }

  /** 手套选取：露出来的一起呼吸发光（null = 收起） */
  pickable(s: GameState | null): void {
    for (const g of this.glow) g.destroy();
    this.glow = [];
    if (!s) return;
    this.cols.forEach((list, c) =>
      list.forEach(({ v }, r) => {
        if (!canGlove(s, c, r)) return;
        const g = img(this.marks, 'kit/fx_glow', HOME_W * 1.7 * this.k(r), HOME_H * 1.7 * this.k(r), 'glow');
        at(g, v.x, v.y);
        fx.breathe(g, 0.08, 0.9);
        this.glow.push(g);
      }),
    );
  }

  /** 选颜色：这种颜色的亮，别的压暗；null = 都照常 */
  focus(color: string | null, s: GameState): void {
    this.cols.forEach((list, c) => list.forEach(({ v }, r) => {
      const it = s.columns[c][r];
      v.dim(color !== null && !(it?.t === 'home' && (it.c === color || it.c2 === color) && !it.hide && r < this.shown));
    }));
  }

  /** 进场：一列一列从下往上冒 */
  intro(delay: number, dur: number, gap: number): void {
    this.cols.forEach((list, c) =>
      list.forEach(({ v }, r) => {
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
    for (const c of this.cols) for (const x of c) x.v.destroy();
    this.cols = [];
    this.rope.clear();
  }
}
