// 枝头和备用枝（docs/ux/branches.md）：格子、树枝、停着的木屋。只看不摆：放上来靠点队首，这里管画面和「点在哪栋上」。
import { Node, Tween, Vec3, tween } from 'cc';
import type { House } from '../core/birds/rules';
import { GameState, anyExposed, reachable } from '../core/birds/rules';
import type { PlayConfig } from '../core/birds/play';
import * as fx from '../ui/fx';
import { at, box, fxImg, img, opacity, plate, recycleFx, setSlice, slice } from '../ui/kit';
import { hasFrame } from '../ui/res';
import { Screen } from '../ui/screen';
import { HOUSE_H, HOUSE_W, HouseColor, HouseLayers, HouseView, Mood } from './house';

/** 枝头这一条：格子中心多高、画几格、间距、边长、备用枝那一排的中心 */
export interface BranchGeom {
  y: number;
  n: number;
  pitch: number;
  side: number;
  spareY: number;
}

/** 备用枝上的屋缩多少、间距多少 */
const SPARE_K = 0.75;
const SPARE_PITCH = 98;
/** 树枝图：条的上沿在图高的几成 */
const BAR_TOP = 0.46;

export class Branches {
  private readonly views = new Map<number, HouseView>();
  private readonly cellLayer: Node;
  private readonly twig: Node;
  private cells: Node[] = [];
  private plus: Node | null = null;
  private bar: Node | null = null;
  private geom!: BranchGeom;
  /** 现在有几个枝头（不算「＋」位） */
  private slots = 0;
  private warned = -2;
  private spareIds: number[] = [];

  constructor(
    stage: Node,
    /** 枝头、备用枝上的屋和正飞着的都画在这几层里（在队列上面，一种图一次画完） */
    private readonly layers: HouseLayers,
    private readonly cfg: PlayConfig['view'],
    private readonly colorOf: (c: number) => HouseColor,
  ) {
    this.twig = box('twig', stage);
    this.cellLayer = box('cells', stage);
  }

  /** 按现在的局面画（开局、重排） */
  build(g: BranchGeom, s: GameState): void {
    this.geom = g;
    this.slots = s.slots.length;
    this.warned = -2;
    for (const v of this.views.values()) v.destroy();
    this.views.clear();
    this.cellLayer.destroyAllChildren();
    this.twig.destroyAllChildren();
    this.cells = [];
    for (let i = 0; i < g.n; i++) this.cell(i);
    this.plus = null;
    if (g.n > this.slots) this.drawPlus();
    // 树枝压在格子下沿
    const w = Screen.W + 80;
    const h = (w * 322) / 1440;
    const barH = Math.min(h, 190);
    this.bar = img(this.cellLayer, 'play/branch', w, barH, 'bar');
    at(this.bar, 0, g.y - g.side / 2 + 8 - (0.5 - BAR_TOP) * barH);
    this.spareIds = s.spare.map((h) => h.id);
    s.slots.forEach((h, i) => h && this.stand(h, i));
    s.spare.forEach((h) => {
      const v = new HouseView(this.layers, h.id, this.colorOf(h.c), h.left);
      this.views.set(h.id, v);
    });
    this.drawTwig(false);
    this.placeSpare(0);
  }

  private cell(i: number): void {
    const g = this.geom;
    const c = slice(this.cellLayer, 'kit/slot', g.side, g.side, `cell${i}`);
    at(c, this.slotX(i), g.y);
    this.cells.push(c);
  }

  private drawPlus(): void {
    const c = this.cells[this.slots];
    if (!c) return;
    setSlice(c, 'skin/f_slot_plus');
    this.plus = img(c, 'kit/ic_plus', 34, 34, 'plus');
    // 最右一格的右下角有树枝的叶子，往左上让一点
    at(this.plus, -8, 22);
  }

  private stand(h: House, i: number): HouseView {
    const v = new HouseView(this.layers, h.id, this.colorOf(h.c), h.left);
    v.place(this.slotX(i), this.houseY(), this.scale);
    this.views.set(h.id, v);
    return v;
  }

  slotX(i: number): number {
    return (i - (this.geom.n - 1) / 2) * this.geom.pitch;
  }

  /** 屋站在树枝上 */
  private houseY(): number {
    return this.geom.y + 2;
  }

  /** 窄屏上屋跟着格子缩 */
  private get scale(): number {
    return Math.min(1, this.geom.side / 118);
  }

  private spareX(i: number, n: number): number {
    return (i - (n - 1) / 2) * SPARE_PITCH;
  }

  view(id: number): HouseView | undefined {
    return this.views.get(id);
  }

  /** 一栋新上枝头的：从 (x, y) 弧线飞到第 slot 个，落地压一下 */
  land(h: House, slot: number, x: number, y: number, s0: number, done: () => void): void {
    const v = new HouseView(this.layers, h.id, this.colorOf(h.c), h.left);
    this.views.set(h.id, v);
    v.place(x, y, s0);
    const tx = this.slotX(slot);
    const ty = this.houseY();
    const k = this.scale;
    const dur = this.cfg.houseFly;
    const p = { t: 0 };
    const top = Math.max(y, ty) + 50;
    tween(p)
      .to(dur, { t: 1 }, {
        easing: 'sineInOut',
        onUpdate: () => {
          if (!v.valid) return;
          const t = p.t;
          const q = 1 - t;
          v.place(x * q + tx * t, q * q * y + 2 * q * t * top + t * t * ty, s0 + (k - s0) * t);
        },
      })
      .call(() => {
        if (!v.valid) return;
        done();
        this.puff(tx, ty - (HOUSE_H * k) / 2);
        v.place(tx, ty, k);
        v.to(0.08, { s: k * 0.92 }, { done: () => v.to(0.12, { s: k }, { easing: 'backOut' }) });
      })
      .start();
  }

  /** 屋落到枝头：脚下左右各冒一小团灰 */
  private puff(x: number, y: number): void {
    for (const side of [-1, 1]) {
      const n = fxImg(this.cellLayer, 'play/puff', 44, 41, 'puff');
      at(n, x + side * 22, y);
      n.setScale(0.5, 0.5, 1);
      const op = opacity(n);
      op.opacity = 220;
      tween(n).to(0.32, { position: new Vec3(x + side * 62, y + 14, 0), scale: new Vec3(1, 1, 1) }, { easing: 'quadOut' }).call(() => recycleFx(n)).start();
      tween(op).delay(0.1).to(0.22, { opacity: 0 }).start();
    }
  }

  /** 派了一只：数字减一、弹一下；返回小鸟从哪出来 */
  dispatch(id: number, left: number): { x: number; y: number } | null {
    const v = this.views.get(id);
    if (!v) return null;
    v.set(left);
    v.setMood('busy');
    if (left > 0) v.bump();
    return v.hole;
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
      if (this.spareIds.length === 0) this.drawTwig(false);
    }
  }

  /** 加枝头：「＋」位变成普通空位 */
  grow(n: number): void {
    this.slots = n;
    const c = this.cells[n - 1];
    if (!c) return;
    this.plus?.destroy();
    this.plus = null;
    setSlice(c, 'kit/slot');
    fx.popIn(c, 0, 0.3);
    fx.sparkle(this.cellLayer, c.position.x, c.position.y, 10, 90);
    this.warned = -2;
  }

  /** 续玩：几栋从枝头弧线飞到备用枝 */
  toSpare(ids: number[], done: () => void): void {
    this.spareIds.push(...ids);
    this.drawTwig(true);
    const n = this.spareIds.length;
    let wait = ids.length;
    ids.forEach((id, k) => {
      const v = this.views.get(id);
      if (!v) return;
      const i = this.spareIds.indexOf(id);
      const x0 = v.x;
      const y0 = v.y;
      const tx = this.spareX(i, n);
      const ty = this.geom.spareY;
      const p = { t: 0 };
      const k0 = v.s;
      tween(p)
        .delay(0.3 + k * this.cfg.spareGap)
        .to(this.cfg.spareFly, { t: 1 }, {
          easing: 'sineInOut',
          onUpdate: () => {
            if (!v.valid) return;
            const q = 1 - p.t;
            v.place(x0 * q + tx * p.t, q * q * y0 + 2 * q * p.t * (ty + 90) + p.t * p.t * ty, k0 + (SPARE_K - k0) * p.t);
          },
        })
        .call(() => {
          if (--wait === 0) {
            this.placeSpare(0.15);
            done();
          }
        })
        .start();
    });
    if (ids.length === 0) done();
  }

  /** 备用枝上的屋按实际栋数居中 */
  private placeSpare(dur: number): void {
    const n = this.spareIds.length;
    this.spareIds.forEach((id, i) => {
      const v = this.views.get(id);
      if (!v) return;
      const x = this.spareX(i, n);
      if (dur > 0) v.to(dur, { x, y: this.geom.spareY, s: SPARE_K });
      else v.place(x, this.geom.spareY, SPARE_K);
    });
  }

  private drawTwig(grow: boolean): void {
    this.twig.destroyAllChildren();
    const n = this.spareIds.length;
    if (n === 0) return;
    const w = Math.max(260, n * SPARE_PITCH + 90);
    const y = this.geom.spareY - (HOUSE_H * SPARE_K) / 2 - 4;
    const t = hasFrame('play/twig') ? plate(this.twig, 'play/twig', w, 44, 'twig') : img(this.twig, 'play/branch', w * 1.1, 60, 'twig');
    at(t, 0, y);
    if (!grow) return;
    t.setScale(0.05, 1, 1);
    tween(t).to(0.3, { scale: new Vec3(1, 1, 1) }, { easing: 'quadOut' }).start();
  }

  // ---------------------------------------------------------------- 状态

  /** 每隔一会儿看一次：每栋正在派 / 别的面有 / 哪面都没有 */
  moods(s: GameState, look: Uint8Array): void {
    for (const [, h] of s.houses()) {
      const v = this.views.get(h.id);
      if (!v) continue;
      const m: Mood = reachable(s, h.c, look) > 0 ? 'busy' : anyExposed(s, h.c) ? 'look' : 'doze';
      v.setMood(m);
    }
  }

  update(dt: number): void {
    for (const v of this.views.values()) v.update(dt);
  }

  /** 剩最后几个空位变红闪；free = 还剩几个，−1 = 不提醒 */
  warn(s: GameState, limit: number): void {
    const free = s.slots.filter((h) => h === null).length;
    const at0 = free > 0 && free <= limit ? s.freeSlot : -1;
    if (at0 === this.warned) return;
    this.warned = at0;
    this.cells.forEach((c, i) => {
      if (i >= this.slots) return;
      const on = at0 >= 0 && s.slots[i] === null;
      setSlice(c, on ? 'kit/slot_warn' : 'kit/slot');
      Tween.stopAllByTarget(opacity(c));
      opacity(c).opacity = 255;
      if (on) tween(opacity(c)).repeatForever(tween(opacity(c)).to(0.4, { opacity: 150 }).to(0.4, { opacity: 255 })).start();
    });
  }

  /** 满了又点队首：格子红闪两下 */
  flash(): void {
    this.cells.forEach((c, i) => {
      if (i >= this.slots) return;
      setSlice(c, 'kit/slot_warn');
      const op = opacity(c);
      Tween.stopAllByTarget(op);
      tween(op)
        .to(0.1, { opacity: 120 })
        .to(0.1, { opacity: 255 })
        .to(0.1, { opacity: 120 })
        .to(0.1, { opacity: 255 })
        .call(() => {
          setSlice(c, 'kit/slot');
          this.warned = -2;
        })
        .start();
    });
  }

  /** 点在哪栋上（枝头、备用枝）；'plus' = 点在「＋」位；null = 都不是 */
  hit(x: number, y: number): number | 'plus' | null {
    for (const [id, v] of this.views) if (Math.abs(x - v.x) < Math.max(47, (HOUSE_W * v.s) / 2) && Math.abs(y - v.y) < Math.max(46, (HOUSE_H * v.s) / 2 + 6)) return id;
    const c = this.plus ? this.cells[this.slots] : null;
    if (c && Math.abs(x - c.position.x) < this.geom.side / 2 && Math.abs(y - c.position.y) < this.geom.side / 2) return 'plus';
    return null;
  }

  /** 选颜色时：这种颜色的屋亮，别的压暗；−1 = 都照常 */
  focus(s: GameState, color: number, dim: boolean): void {
    for (const [, h] of s.houses()) this.views.get(h.id)?.alpha(dim && color >= 0 && h.c !== color ? 110 : 255);
  }

  /** 进场：一格一格弹出 */
  intro(delay: number, dur: number, gap: number): void {
    this.cells.forEach((c, i) => fx.popIn(c, delay + i * gap, dur));
    if (this.bar) {
      fx.fadeIn(this.bar, dur, delay);
    }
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
