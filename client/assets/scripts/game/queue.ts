// 家的队列（docs/ux/queue.md）：几列竖排，每列三排都画全（主人 2026-12-05），再后面的不画，只点队首。
// 机关（docs/12）的样子也在这里：蒙布、雪、双层、结伴的连杆、树洞、钥匙、锁箱、核桃、绳结、百叶窗。
import { Color, EventTouch, Graphics, Node, Tween, UITransform, Vec2, Vec3, tween } from 'cc';
import type { QueueItem } from '../core/critters/level';
import { GameState, canGlove } from '../core/critters/rules';
import * as fx from '../ui/fx';
import { TAP_SLOP, at, box, img, opacity } from '../ui/kit';
import { hasFrame } from '../ui/res';
import { Screen } from '../ui/screen';
import { BACK_K, HOME_H, HOME_W, HomeColor, HomeLayers, HomeView, PropView, drawRope } from './homeView';

/** 队首比原图小多少：宽 120（后两排 106），主人 2026-12-05 嫌原来的 136 太大 */
const HEAD_K = 120 / 136;
/** 各排的中心离队列顶多远：三排之间各空 6 */
const ROW_Y = [57, 166, 269];
/** 整条多高：到托盘的上沿（第三排底下离托盘空 18，主人 2026-12-05：不要贴底） */
export const QUEUE_H = 336;

/** 画几排：三排都看得全（主人 2026-12-05）；再后面的不画、也不写还有几个（主人 2026-12-01） */
const DRAWN = 3;
/** 结伴的连杆：多粗；颜色跟着两头的方块 */
const ROPE = { w: 38, edge: 0.62, mid: 1.0 };

type AnyView = HomeView | PropView;
interface Slot {
  uid: number;
  t: QueueItem['t'];
  v: AnyView;
  pair: number;
  /** 绳结的组号（−1 = 没有或者解开了） */
  knot: number;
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
  private top = 0;
  private pitch = 200;
  private readonly layers: HomeLayers;
  private readonly touch: Node;
  private readonly marks: Node;
  private readonly rope: Graphics;
  /** 百叶窗：每列一扇（没有的是 null），关着时盖在队首上，开着时缩小了挂在队首上面 */
  private readonly shutterBox: Node;
  private shutterN: (Node | null)[] = [];
  private pressed: AnyView | null = null;
  private glow: Node[] = [];
  private ropes = '?';
  /** 同伴还压在后面没画出来的：从画着的这一栋一直连到同伴排着的地方（后半截压在道具栏的托盘后面） */
  private far: { v: AnyView; x: number; y: number; knot: boolean }[] = [];

  constructor(
    stage: Node,
    private readonly colorOf: (name: string) => HomeColor,
    private readonly advance: number,
    private readonly shown: number,
    private readonly onTap: (p: QueuePick) => void,
  ) {
    this.marks = box('queueMarks', stage);
    // 结伴的连杆画在方块后面
    this.rope = box('queueRope', stage).addComponent(Graphics);
    this.layers = new HomeLayers(box('queue', stage), 'q');
    this.shutterBox = box('queueShutters', stage);
    this.touch = box('queueTouch', stage);
  }

  build(top: number, s: GameState): void {
    this.top = top;
    const n = s.columns.length;
    this.count = n;
    this.pitch = Math.min(200, (Screen.innerW - 40) / n);
    for (const c of this.cols) for (const x of c) x.v.destroy();
    this.touch.destroyAllChildren();
    this.marks.destroyAllChildren();
    this.glow = [];
    this.cols = s.columns.map((list, c) => list.slice(0, DRAWN).map((it, r) => this.make(it, c, r)));
    this.findFar(s);
    this.drawRopes();
    this.shutterBox.destroyAllChildren();
    this.shutterN = s.shutters.map((x) => (x >= 0 && hasFrame('play/theme/mech_shutter') ? img(this.shutterBox, 'play/theme/mech_shutter', HOME_H * 1.06, HOME_H * 1.06, 'shutter') : null));
    this.setShutters(s, 0);
    for (let c = 0; c < n; c++) this.column(c);
  }

  colX(c: number): number {
    return (c - (this.count - 1) / 2) * this.pitch;
  }

  private k(row: number): number {
    const fitW = Math.min(1, (this.pitch - 4) / (HOME_W * 1.06));
    return (row === 0 ? HEAD_K : BACK_K) * fitW;
  }

  private make(it: QueueItem, c: number, r: number): Slot {
    const v = it.t === 'home' ? new HomeView(this.layers, -1, this.colorOf(it.c), it.n) : new PropView(this.layers, `play/theme/mech_${it.t}`, it.t === 'hollow' ? it.list.length : it.t === 'walnut' ? it.n : 0, it.t === 'walnut');
    const x: Slot = { uid: it.uid ?? -1, t: it.t, v, pair: -1, knot: -1 };
    this.dress(x, it, r);
    v.place(this.colX(c), this.top - ROW_Y[r], this.k(r));
    return x;
  }

  /** 照局面打扮：蒙布、雪、下面一层、第几排 */
  private dress(x: Slot, it: QueueItem, r: number): void {
    x.pair = it.t === 'home' && it.pair !== undefined ? it.pair : -1;
    const { v } = x;
    x.knot = it.t === 'home' && it.knot !== undefined ? it.knot : -1;
    if (v instanceof PropView) {
      if (it.t === 'hollow') v.set(it.list.length);
      if (it.t === 'walnut') v.set(it.n);
      return;
    }
    if (it.t !== 'home') return;
    v.setHidden(it.hide === 1);
    v.setSnow(it.snow ?? 0);
    v.recolor(this.colorOf(it.c));
    v.set(it.n);
    v.setNext(it.c2 !== undefined && it.n2 ? { c: this.colorOf(it.c2), n: it.n2 } : null);
    v.setRow(r);
    v.setKnot(x.knot >= 0);
  }

  /** 一列一个看不见的触摸块：按下的是哪一排由 y 判 */
  private column(c: number): void {
    const n = box(`col${c}`, this.touch, this.pitch, QUEUE_H);
    at(n, this.colX(c), this.top - QUEUE_H / 2);
    const rowAt = (e: EventTouch): number => {
      const p = new Vec3();
      (n.getComponent(UITransform) as UITransform).convertToNodeSpaceAR(new Vec3(e.getUILocation().x, e.getUILocation().y, 0), p);
      const y = QUEUE_H / 2 - p.y;
      return y < 115 ? 0 : y < 218 ? 1 : 2;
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
    return { x: this.colX(col), y: this.top - ROW_Y[0], s: HEAD_K, row: 0 };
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
    });
    this.findFar(s);
    this.drawRopes();
    this.setShutters(s, dur);
  }

  /** 百叶窗照现在开着关着摆好：关着盖住队首，开着缩小挂在上面、半透明 */
  private setShutters(s: GameState, dur: number): void {
    this.shutterN.forEach((n, c) => {
      if (!n) return;
      const shut = s.shutters[c] === 1;
      n.active = s.columns[c].length > 0;
      const [x, y, k] = [this.colX(c), this.top - ROW_Y[0] + (shut ? 0 : 58 * HEAD_K), (shut ? 1 : 0.42) * HEAD_K];
      Tween.stopAllByTarget(n);
      if (dur <= 0) {
        n.setPosition(x, y, 0);
        n.setScale(k, k, 1);
      } else tween(n).to(dur, { position: new Vec3(x, y, 0), scale: new Vec3(k, k, 1) }, { easing: 'backOut' }).start();
      opacity(n).opacity = shut ? 255 : 170;
    });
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

  private findFar(s: GameState): void {
    this.far = [];
    s.columns.forEach((list, c) =>
      list.forEach((it, r) => {
        if (r < DRAWN || it.t !== 'home' || (it.pair === undefined && it.knot === undefined)) return;
        // 连到同组里画着的、最近的一栋
        let best: AnyView | null = null;
        for (const col of this.cols)
          for (const x of col) {
            const same = it.pair !== undefined ? x.pair === it.pair : x.knot === it.knot;
            if (same && (!best || Math.abs(x.v.x - this.colX(c)) < Math.abs(best.x - this.colX(c)))) best = x.v;
          }
        if (best) this.far.push({ v: best, x: this.colX(c), y: this.top - ROW_Y[DRAWN - 1] - (r - DRAWN + 1) * (ROW_Y[2] - ROW_Y[1]), knot: it.pair === undefined });
      }),
    );
    this.ropes = '?';
  }

  /** 结伴的连杆：同组画着的几栋两两相连 */
  private drawRopes(): void {
    const groups = new Map<number, AnyView[]>();
    for (const list of this.cols)
      for (const x of list) {
        // 结伴的组号照原样；绳结的组号挪到 1000 以后（画成绳子的颜色）
        const id = x.pair >= 0 ? x.pair : x.knot >= 0 ? 1000 + x.knot : -1;
        if (id < 0) continue;
        const g = groups.get(id);
        if (g) g.push(x.v);
        else groups.set(id, [x.v]);
      }
    let key = '';
    groups.forEach((g) => g.forEach((v) => (key += `${Math.round(v.x)},${Math.round(v.y)},${v.s.toFixed(2)};`)));
    for (const f of this.far) key += `f${Math.round(f.v.x)},${Math.round(f.v.y)},${f.v.s.toFixed(2)},${Math.round(f.x)},${Math.round(f.y)};`;
    if (key === this.ropes) return;
    this.ropes = key;
    this.rope.clear();
    const dy = -HOME_H * 0.12;
    groups.forEach((g, id) => {
      for (let i = 0; i + 1 < g.length; i++) {
        const [a, b] = [g[i], g[i + 1]];
        this.link(a, id >= 1000, a.x, a.y + dy * a.s, b.x, b.y + dy * b.s, Math.min(a.s, b.s));
      }
    });
    for (const f of this.far) if (f.v.valid) this.link(f.v, f.knot, f.v.x, f.v.y + dy * f.v.s, f.x, f.y, Math.min(f.v.s, BACK_K));
  }

  /** 一根连到另一栋：结伴是同色的粗杆，绳结是一股一股的绳（画在方块后面，露出来的是中间那一截） */
  private link(v: AnyView, knot: boolean, x0: number, y0: number, x1: number, y1: number, s: number): void {
    if (knot) {
      drawRope(this.rope, x0, y0, x1, y1, 26 * s);
      return;
    }
    const p = this.rope;
    const c = v instanceof HomeView ? v.color : new Color(230, 190, 120, 255);
    p.lineCap = Graphics.LineCap.ROUND;
    for (const [w, k] of [[ROPE.w, ROPE.edge], [ROPE.w - 12, ROPE.mid]] as const) {
      p.lineWidth = w * s;
      p.strokeColor = new Color(Math.round(c.r * k), Math.round(c.g * k), Math.round(c.b * k), 255);
      p.moveTo(x0, y0);
      p.lineTo(x1, y1);
      p.stroke();
    }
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
  }

  clear(): void {
    for (const c of this.cols) for (const x of c) x.v.destroy();
    this.cols = [];
    this.far = [];
    this.rope.clear();
  }
}
