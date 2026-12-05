// 工作位和备用位（docs/ux/slots.md）：一排底盘、站在上面的家。只看不摆：放上来靠点队首，这里管画面和「点在哪个上」。
// 画在模型后面那一层（LAYER_BG）：小家伙从门里出来，盖在家的前面。
import { Node, Sprite, Tween, Vec3, tween } from 'cc';
import type { Home } from '../core/critters/rules';
import { GameState, reachable, seeable } from '../core/critters/rules';
import type { PlayConfig } from '../core/critters/play';
import { themeKey } from '../core/critters/theme';
import { App } from '../services/app';
import * as fx from '../ui/fx';
import { at, box, fxImg, hex, img, keyButton, opacity, recycleFx } from '../ui/kit';
import { HOME_H, HOME_W, HomeColor, HomeLayers, HomeView, Mood, SLOT_K, standY } from './homeView';

/** 工作位这一条：底盘中心多高、画几个、间距、备用位那一排的底盘中心 */
export interface SlotGeom {
  y: number;
  n: number;
  pitch: number;
  spareY: number;
}

/** 备用位上的家缩多少、间距多少 */
const SPARE_K = 0.62;
const SPARE_PITCH = 98;
/** 底盘的图：像素 → 设计单位；快满了闪的颜色 */
const PX = 1 / 3;
const WARN = hex('#FF8A7A');
const PLAIN = hex('#FFFFFF');
/** 竹笼多大 */
const CAGE = { w: 112, h: 124 };

/** 一个底盘：w 是图按几成画 */
export function pad(parent: Node, k: number, name = 'pad'): Node {
  const t = App.config.theme.slot;
  return img(parent, themeKey(t.image), t.w * PX * k, t.h * PX * k, name);
}

/** 底盘中心在 y、缩到 k：家的脚踩在哪 */
export function padFoot(y: number, k: number): number {
  const t = App.config.theme.slot;
  return y + (0.5 - t.stand) * t.h * PX * k;
}

export class SlotRow {
  private readonly views = new Map<number, HomeView>();
  private readonly padLayer: Node;
  private readonly spareLayer: Node;
  private pads: Node[] = [];
  private plus: Node | null = null;
  private geom!: SlotGeom;
  /** 现在有几个工作位（不算「＋」位） */
  private slots = 0;
  private warned = -2;
  private spareIds: number[] = [];
  /** 各工作位上的竹笼（没有是 null） */
  private cages: (Node | null)[] = [];

  constructor(
    back: Node,
    /** 工作位、备用位上的家和正挪着的都画在这几层里（一种零件一次画完） */
    private readonly layers: HomeLayers,
    private readonly cfg: PlayConfig['view'],
    private readonly colorOf: (c: number) => HomeColor,
  ) {
    this.spareLayer = box('sparePads', back);
    this.padLayer = box('pads', back);
  }

  /** 按现在的局面画（开局、重排） */
  build(g: SlotGeom, s: GameState): void {
    this.geom = g;
    this.slots = s.slots.length;
    this.warned = -2;
    for (const v of this.views.values()) v.destroy();
    this.views.clear();
    this.padLayer.destroyAllChildren();
    this.pads = [];
    this.plus = null;
    for (let i = 0; i < g.n; i++) {
      const c = pad(this.padLayer, this.padK, `pad${i}`);
      at(c, this.slotX(i), g.y);
      this.pads.push(c);
    }
    if (g.n > this.slots) this.drawPlus();
    this.cages = [];
    s.cages.forEach((left, i) => left > 0 && this.drawCage(i));
    this.spareIds = s.spare.map((h) => h.id);
    s.slots.forEach((h, i) => h && this.stand(h, i));
    s.spare.forEach((h) => this.views.set(h.id, this.make(h)));
    this.placeSpare(0);
  }

  /** 窄屏上底盘、家跟着间距缩 */
  private get padK(): number {
    const t = App.config.theme.slot;
    return Math.min(1, (this.geom.pitch - 2) / (t.w * PX));
  }

  private get homeK(): number {
    return Math.min(SLOT_K, (this.geom.pitch - 4) / HOME_W);
  }

  /** 还没加的那一格：底盘淡一点、正中一个绿色的加号键 */
  private drawPlus(): void {
    const c = this.pads[this.slots];
    if (!c) return;
    opacity(c).opacity = 190;
    this.plus = keyButton(this.padLayer, 'green', 'kit/ic_plus', 58 * this.padK, null, 0.6);
    at(this.plus, this.slotX(this.slots), padFoot(this.geom.y, this.padK) + 14 * this.padK);
    fx.breathe(this.plus, 0.06, 1.4);
  }

  private make(h: Home): HomeView {
    const v = new HomeView(this.layers, h.id, this.colorOf(h.c), h.left);
    v.setNext(h.next2 ? { c: this.colorOf(h.next2.c), n: h.next2.n } : null);
    return v;
  }

  // ---------------------------------------------------------------- 竹笼、挪位、双层（docs/12）

  /** 笼子上不写数字，还要几次看左上角的状态牌 */
  private drawCage(i: number): void {
    const k = this.padK;
    const n = img(this.padLayer, 'play/theme/mech_cage', CAGE.w * k, CAGE.h * k, 'cage');
    at(n, this.slotX(i), padFoot(this.geom.y, k) + CAGE.h * k * 0.42);
    this.cages[i] = n;
  }

  /** 竹笼还要几次入槽；0 = 开了 */
  cage(i: number, left: number): void {
    const n = this.cages[i];
    if (!n) return;
    if (left > 0) {
      fx.squash(n, 1.08);
      return;
    }
    this.cages[i] = null;
    this.warned = -2;
    fx.sparkle(this.padLayer, n.position.x, n.position.y, 10, 90);
    tween(n).to(0.25, { scale: new Vec3(0.1, 0.1, 1), position: new Vec3(n.position.x, n.position.y + 60, 0) }, { easing: 'backIn' }).call(() => n.destroy()).start();
  }

  /** 给结伴的让位：挪过去 */
  shift(moves: readonly { home: number; to: number }[]): void {
    for (const m of moves) this.views.get(m.home)?.to(0.2, { x: this.slotX(m.to) }, { easing: 'quadOut' });
  }

  /** 家的数字照局面重写（大炮炸掉的块抵了账以后） */
  recount(h: Home): void {
    const v = this.views.get(h.id);
    if (!v) return;
    v.recolor(this.colorOf(h.c));
    v.set(h.left);
    v.setNext(h.next2 ? { c: this.colorOf(h.next2.c), n: h.next2.n } : null);
  }

  /** 双层的换到下一层 */
  floor(id: number, c: number, n: number): void {
    const v = this.views.get(id);
    if (!v) return;
    v.setNext(null);
    v.recolor(this.colorOf(c));
    v.set(n);
    v.hop(1.14, 0.24);
  }

  private stand(h: Home, i: number): HomeView {
    const v = this.make(h);
    v.place(this.slotX(i), this.homeY(), this.homeK);
    this.views.set(h.id, v);
    return v;
  }

  slotX(i: number): number {
    return (i - (this.geom.n - 1) / 2) * this.geom.pitch;
  }

  /** 家站在底盘上时中心多高 */
  homeY(): number {
    return standY(padFoot(this.geom.y, this.padK), this.homeK);
  }

  private spareX(i: number, n: number): number {
    return (i - (n - 1) / 2) * SPARE_PITCH;
  }

  private spareY(): number {
    return standY(padFoot(this.geom.spareY, SPARE_K * 1.1), SPARE_K);
  }

  view(id: number): HomeView | undefined {
    return this.views.get(id);
  }

  /** 一个新上工作位的：从 (x, y) 弧线挪到第 slot 个，落地压一下 */
  land(h: Home, slot: number, x: number, y: number, s0: number, done: () => void): void {
    const v = this.make(h);
    this.views.set(h.id, v);
    v.place(x, y, s0);
    const tx = this.slotX(slot);
    const ty = this.homeY();
    const k = this.homeK;
    this.arc(v, x, y, s0, tx, ty, k, 0, this.cfg.homeFly, Math.max(y, ty) + 50, () => {
      done();
      v.hatch();
      this.puff(tx, padFoot(this.geom.y, this.padK));
      v.to(0.08, { s: k * 0.92 }, { done: () => v.to(0.12, { s: k }, { easing: 'backOut' }) });
    });
  }

  /** 弧线挪过去 */
  private arc(v: HomeView, x0: number, y0: number, s0: number, x1: number, y1: number, s1: number, delay: number, dur: number, top: number, done: () => void): void {
    const p = { t: 0 };
    tween(p)
      .delay(delay)
      .to(dur, { t: 1 }, {
        easing: 'sineInOut',
        onUpdate: () => {
          if (!v.valid) return;
          const t = p.t;
          const q = 1 - t;
          v.place(x0 * q + x1 * t, q * q * y0 + 2 * q * t * top + t * t * y1, s0 + (s1 - s0) * t);
        },
      })
      .call(() => {
        if (!v.valid) return;
        v.place(x1, y1, s1);
        done();
      })
      .start();
  }

  /** 家落到底盘上：脚下左右各冒一小团灰 */
  private puff(x: number, y: number): void {
    for (const side of [-1, 1]) {
      const n = fxImg(this.padLayer, 'play/puff', 44, 41, 'puff');
      at(n, x + side * 22, y);
      n.setScale(0.5, 0.5, 1);
      const op = opacity(n);
      op.opacity = 220;
      tween(n).to(0.32, { position: new Vec3(x + side * 62, y + 14, 0), scale: new Vec3(1, 1, 1) }, { easing: 'quadOut' }).call(() => recycleFx(n)).start();
      tween(op).delay(0.1).to(0.22, { opacity: 0 }).start();
    }
  }

  /** 派了一只：数字减一、弹一下；返回小家伙从哪出来（门） */
  dispatch(id: number, left: number): { x: number; y: number } | null {
    const v = this.views.get(id);
    if (!v) return null;
    v.set(left);
    v.setMood('busy');
    if (left > 0) v.bump();
    return v.door;
  }

  /** 走空（或者被大嘴带走） */
  leave(id: number, done: (x: number, y: number) => void, dur = this.cfg.leave): void {
    const v = this.views.get(id);
    if (!v) return;
    this.views.delete(id);
    const { x, y } = v;
    v.leave(dur, () => done(x, y));
    const k = this.spareIds.indexOf(id);
    if (k >= 0) {
      this.spareIds.splice(k, 1);
      this.placeSpare(0.2);
    }
  }

  /** 加一格：「＋」位变成普通空位 */
  grow(n: number): void {
    this.slots = n;
    const c = this.pads[n - 1];
    if (!c) return;
    this.plus?.destroy();
    this.plus = null;
    opacity(c).opacity = 255;
    fx.popIn(c, 0, 0.3);
    fx.sparkle(this.padLayer, c.position.x, c.position.y, 10, 90);
    this.warned = -2;
  }

  /** 续玩：几个从工作位弧线挪到备用位 */
  toSpare(ids: number[], done: () => void): void {
    this.spareIds.push(...ids);
    this.drawSpare(0.3);
    const n = this.spareIds.length;
    let wait = ids.length;
    const ty = this.spareY();
    ids.forEach((id, k) => {
      const v = this.views.get(id);
      if (!v) return;
      const tx = this.spareX(this.spareIds.indexOf(id), n);
      this.arc(v, v.x, v.y, v.s, tx, ty, SPARE_K, 0.3 + k * this.cfg.spareGap, this.cfg.spareFly, ty + 90, () => {
        if (--wait > 0) return;
        this.placeSpare(0.15);
        done();
      });
    });
    if (ids.length === 0) done();
  }

  /** 备用位上的家按实际个数居中 */
  private placeSpare(dur: number): void {
    const n = this.spareIds.length;
    const y = this.spareY();
    this.spareIds.forEach((id, i) => {
      const v = this.views.get(id);
      if (!v) return;
      const x = this.spareX(i, n);
      if (dur > 0) v.to(dur, { x, y, s: SPARE_K });
      else v.place(x, y, SPARE_K);
    });
    this.drawSpare(0);
  }

  /** 备用位的底盘：有几个家画几个；pop = 弹出来的时长 */
  private drawSpare(pop: number): void {
    this.spareLayer.destroyAllChildren();
    const n = this.spareIds.length;
    for (let i = 0; i < n; i++) {
      const c = pad(this.spareLayer, SPARE_K * 1.1);
      at(c, this.spareX(i, n), this.geom.spareY);
      if (pop > 0) fx.popIn(c, i * 0.04, pop);
    }
  }

  // ---------------------------------------------------------------- 状态

  /** 每隔一会儿看一次：每个正在派 / 别的面有 / 哪面都没有 */
  moods(s: GameState, look: Uint8Array): void {
    for (const [, h] of s.homes()) {
      const v = this.views.get(h.id);
      if (!v) continue;
      const m: Mood = reachable(s, h.c, look) > 0 ? 'busy' : seeable(s, h.c) ? 'look' : 'doze';
      v.setMood(m);
    }
  }

  update(dt: number): void {
    for (const v of this.views.values()) v.update(dt);
  }

  private paint(c: Node, red: boolean): void {
    (c.getComponent(Sprite) as Sprite).color = red ? WARN : PLAIN;
  }

  /** 剩最后几个空位变红闪；limit = 还剩几个算告急，−1 = 不提醒 */
  warn(s: GameState, limit: number): void {
    const free = s.freeSlots;
    const at0 = free > 0 && free <= limit ? s.freeSlot : -1;
    if (at0 === this.warned) return;
    this.warned = at0;
    this.pads.forEach((c, i) => {
      if (i >= this.slots) return;
      const on = at0 >= 0 && s.slots[i] === null && !s.cages[i];
      this.paint(c, on);
      Tween.stopAllByTarget(opacity(c));
      opacity(c).opacity = 255;
      if (on) tween(opacity(c)).repeatForever(tween(opacity(c)).to(0.4, { opacity: 150 }).to(0.4, { opacity: 255 })).start();
    });
  }

  /** 满了又点队首：底盘红闪两下 */
  flash(): void {
    this.pads.forEach((c, i) => {
      if (i >= this.slots) return;
      this.paint(c, true);
      const op = opacity(c);
      Tween.stopAllByTarget(op);
      tween(op)
        .to(0.1, { opacity: 120 })
        .to(0.1, { opacity: 255 })
        .to(0.1, { opacity: 120 })
        .to(0.1, { opacity: 255 })
        .call(() => {
          this.paint(c, false);
          this.warned = -2;
        })
        .start();
    });
  }

  /** 点在哪个上（工作位、备用位）；'plus' = 点在「＋」位；null = 都不是 */
  hit(x: number, y: number): number | 'plus' | null {
    for (const [id, v] of this.views) if (Math.abs(x - v.x) < Math.max(47, (HOME_W * v.s) / 2) && Math.abs(y - v.y) < Math.max(46, (HOME_H * v.s) / 2 + 6)) return id;
    const c = this.plus ? this.pads[this.slots] : null;
    if (c && Math.abs(x - c.position.x) < this.geom.pitch / 2 && Math.abs(y - c.position.y) < 60) return 'plus';
    return null;
  }

  /** 选颜色时：这种颜色的家亮，别的压暗；−1 = 都照常 */
  focus(s: GameState, color: number, dim: boolean): void {
    for (const [, h] of s.homes()) this.views.get(h.id)?.alpha(dim && color >= 0 && h.c !== color ? 110 : 255);
  }

  /** 进场：一格一格弹出 */
  intro(delay: number, dur: number, gap: number): void {
    this.pads.forEach((c, i) => {
      if (i < this.slots) fx.popIn(c, delay + i * gap, dur);
    });
    for (const v of this.views.values()) {
      const s = v.s;
      v.place(v.x, v.y, 0.01);
      v.to(dur, { s }, { easing: 'backOut', delay: delay + 0.1 });
    }
  }

  clear(): void {
    for (const v of this.views.values()) v.destroy();
    this.views.clear();
  }
}
