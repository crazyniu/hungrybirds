// 小鸟屋的两种样子：枝头上的木屋（HouseView）、队列里的单色小屋（FlatView）。
// 一排屋的同一种图放在同一层里，一层一次画完（HouseLayers、FlatLayers）；一栋屋是分在各层里的几个节点，一起挪。
import { Color, Label, Node, Sprite, Tween, TweenEasing, tween } from 'cc';
import { box, hex, img, opacity, setImg, sizeOf } from '../ui/kit';
import { hasFrame, peek, uiFont } from '../ui/res';

/** 图的像素 → 设计单位 */
const K = 1 / 3;
/** 木屋多大（设计单位）；门洞的中心、数字牌离屋中心多远 */
export const HOUSE_W = 112;
export const HOUSE_H = 118;
const HOLE_Y = 3.4;
const PEEK_Y = -6.6;
const PLATE_Y = -40;

/** 总色板里的颜色：屋顶、小鸟、单色屋用它染 */
export interface HouseColor {
  base: Color;
  /** 数字的描边：同色的深色 */
  dark: Color;
}

/** 亮色（黄、白、浅绿）的数字描边要更深才读得出 */
export function houseColor(hexes: string): HouseColor {
  const base = hex(hexes);
  const lum = (0.3 * base.r + 0.59 * base.g + 0.11 * base.b) / 255;
  const k = lum > 0.75 ? 0.42 : lum > 0.55 ? 0.48 : 0.5;
  return { base, dark: new Color(Math.round(base.r * k), Math.round(base.g * k), Math.round(base.b * k), 255) };
}

/** 跳得快的数字：按字符缓存，不重新排字 */
export function numLabel(parent: Node, size: number, outline: Color | null, width = 4): Label {
  const n = box('num', parent);
  const l = n.addComponent(Label);
  const f = uiFont();
  if (f) {
    l.useSystemFont = false;
    l.font = f;
  } else l.isBold = true;
  l.cacheMode = Label.CacheMode.CHAR;
  l.fontSize = size;
  l.lineHeight = Math.round(size * 1.2);
  l.color = new Color(255, 255, 255, 255);
  if (outline) {
    l.enableOutline = true;
    l.outlineColor = outline;
    l.outlineWidth = width;
  }
  return l;
}

/** 几个节点一起挪、一起缩放、一起歪 */
class Parts {
  x = 0;
  y = 0;
  s = 1;
  angle = 0;
  /** 跳一下、横着抖：叠在位置和大小上，不打断正在挪的补间 */
  private readonly jolt = { k: 1, x: 0 };
  private readonly list: { n: Node; ox: number; oy: number; k: number; kx: number }[] = [];
  private alive = true;

  protected put(n: Node, ox = 0, oy = 0, k = 1): void {
    this.list.push({ n, ox, oy, k, kx: 1 });
  }

  /** 这个零件相对屋中心的位置（探头、打盹） */
  protected shiftPart(n: Node, ox: number, oy: number, kx = 1): void {
    const p = this.list.find((q) => q.n === n);
    if (!p) return;
    p.ox = ox;
    p.oy = oy;
    p.kx = kx;
  }

  apply(): void {
    if (!this.alive) return;
    // 整页没了（离开、重开）：节点已经销毁，还在走的补间一起停
    if (this.list.some((p) => !p.n.isValid)) {
      this.destroy();
      return;
    }
    const a = (this.angle * Math.PI) / 180;
    const k = this.s * this.jolt.k;
    const c = Math.cos(a) * k;
    const s = Math.sin(a) * k;
    const x = this.x + this.jolt.x;
    for (const p of this.list) {
      p.n.setPosition(x + p.ox * c - p.oy * s, this.y + p.ox * s + p.oy * c, 0);
      p.n.setScale(k * p.k * p.kx, k * p.k, 1);
      p.n.angle = this.angle;
    }
  }

  place(x: number, y: number, s = this.s): void {
    this.x = x;
    this.y = y;
    this.s = s;
    this.apply();
  }

  /** 补间挪过去（位置、大小、角度给哪个动哪个） */
  to(dur: number, v: { x?: number; y?: number; s?: number; angle?: number }, o: { easing?: TweenEasing; delay?: number; done?: () => void; keep?: boolean } = {}): void {
    if (!o.keep) this.stop();
    const t = tween(this as Parts);
    if (o.delay) t.delay(o.delay);
    t.to(dur, v, { easing: o.easing ?? 'quadOut', onUpdate: () => this.apply() }).call(() => o.done?.()).start();
  }

  stop(): void {
    Tween.stopAllByTarget(this);
  }

  /** 跳一下 */
  hop(k = 1.06, dur = 0.15): void {
    const j = this.jolt;
    Tween.stopAllByTarget(j);
    const o = { onUpdate: () => this.apply() };
    j.x = 0;
    tween(j)
      .to(dur / 2, { k }, { easing: 'quadOut', ...o })
      .to(dur / 2, { k: 1 }, { easing: 'quadIn', ...o })
      .start();
  }

  /** 横着抖（点不了） */
  shake(amp = 8, dur = 0.2): void {
    const j = this.jolt;
    Tween.stopAllByTarget(j);
    const q = dur / 4;
    const o = { onUpdate: () => this.apply() };
    j.k = 1;
    tween(j).to(q, { x: amp }, o).to(q, { x: -amp }, o).to(q, { x: amp * 0.5 }, o).to(q, { x: 0 }, o).start();
  }

  alpha(v: number): void {
    for (const p of this.list) opacity(p.n).opacity = v;
  }

  get valid(): boolean {
    return this.alive;
  }

  destroy(): void {
    if (!this.alive) return;
    this.alive = false;
    this.stop();
    Tween.stopAllByTarget(this.jolt);
    for (const p of this.list) if (p.n.isValid) p.n.destroy();
  }
}

// ---------------------------------------------------------------- 木屋

export class HouseLayers {
  readonly body: Node;
  readonly peek: Node;
  readonly tint: Node;
  readonly roof: Node;
  readonly plate: Node;
  readonly num: Node;
  readonly mark: Node;

  constructor(parent: Node, name: string) {
    const layer = (n: string): Node => box(`${name}_${n}`, parent);
    this.body = layer('body');
    this.peek = layer('peek');
    this.tint = layer('tint');
    this.roof = layer('roof');
    this.plate = layer('plate');
    this.num = layer('num');
    this.mark = layer('mark');
  }
}

/** 小鸟在门洞里怎么样：busy 正在派、look 别的面有（左右看）、doze 哪面都没有（打盹） */
export type Mood = 'busy' | 'look' | 'doze';

/** 图按宽高放进一个框（不变形）；返回节点 */
function fitted(parent: Node, path: string, w: number, h: number): Node {
  const f = peek(path);
  if (!f) return img(parent, path, w, h);
  const k = Math.min(w / f.originalSize.width, h / f.originalSize.height);
  return img(parent, path, f.originalSize.width * k, f.originalSize.height * k);
}

function tinted(n: Node, c: Color): Node {
  (n.getComponent(Sprite) as Sprite).color = c;
  return n;
}

export class HouseView extends Parts {
  private readonly peekN: Node;
  private readonly tintN: Node;
  private readonly plateN: Node | null;
  private readonly numL: Label;
  private markN: Node | null = null;
  private shown = -1;
  private mood: Mood = 'busy';
  private t = Math.random() * 3;

  constructor(
    private readonly layers: HouseLayers,
    readonly id: number,
    readonly color: HouseColor,
    n: number,
  ) {
    super();
    this.put(fitted(layers.body, 'play/house', HOUSE_W, HOUSE_H));
    this.peekN = img(layers.peek, 'play/peek', 168 * K, 138 * K, 'peek');
    this.put(this.peekN, 0, PEEK_Y);
    this.tintN = tinted(img(layers.tint, 'play/peek_tint', 168 * K, 138 * K, 'tint'), color.base);
    this.put(this.tintN, 0, PEEK_Y);
    this.put(tinted(fitted(layers.roof, 'play/house_roof', HOUSE_W, HOUSE_H), color.base));
    this.plateN = hasFrame('play/plate') ? img(layers.plate, 'play/plate', 70, 40, 'plate') : null;
    if (this.plateN) this.put(this.plateN, 0, PLATE_Y);
    this.numL = numLabel(layers.num, 34, new Color(74, 38, 12, 255), 3);
    this.put(this.numL.node, 0, PLATE_Y + 1);
    this.set(n);
  }

  set(n: number): void {
    if (n === this.shown) return;
    this.shown = n;
    this.numL.string = String(n);
    this.numL.color = n <= 3 ? new Color(255, 221, 87, 255) : new Color(255, 255, 255, 255);
  }

  setMood(m: Mood): void {
    if (m === this.mood) return;
    this.mood = m;
    const doze = m === 'doze';
    if (hasFrame('play/peek_doze')) {
      setImg(this.peekN, doze ? 'play/peek_doze' : 'play/peek', 168 * K, 138 * K);
      setImg(this.tintN, doze ? 'play/peek_doze_tint' : 'play/peek_tint', 168 * K, 138 * K);
    }
    if (this.plateN) {
      if (hasFrame('play/plate_gray')) setImg(this.plateN, doze ? 'play/plate_gray' : 'play/plate', 70, 40);
      else (this.plateN.getComponent(Sprite) as Sprite).grayscale = doze;
    }
    this.numL.color = doze ? new Color(225, 228, 232, 255) : this.shown <= 3 ? new Color(255, 221, 87, 255) : new Color(255, 255, 255, 255);
    // 「转」的小图标：在等、别的面有
    if (m === 'look' && !this.markN) {
      const n = hasFrame('play/turn') ? img(this.layers.mark, 'play/turn', 34, 34, 'turn') : img(this.layers.mark, 'skin/f_dot', 22, 22, 'turn');
      this.markN = n;
      this.put(n, 36, PLATE_Y + 22);
    }
    if (this.markN) this.markN.active = m === 'look';
    this.apply();
  }

  /** 每帧：等着的左右看、打盹的慢慢呼吸 */
  update(dt: number): void {
    this.t += dt;
    let ox = 0;
    let oy = PEEK_Y;
    let kx = 1;
    if (this.mood === 'look') {
      const u = (this.t % 2.4) / 2.4;
      ox = Math.sin(u * Math.PI * 2) * 5;
      oy = PEEK_Y + Math.abs(Math.sin(u * Math.PI * 4)) * 2;
      kx = Math.cos(u * Math.PI * 2) >= 0 ? 1 : -1;
    } else if (this.mood === 'doze') {
      // 打盹那张已经画低了
      oy = PEEK_Y + Math.sin(this.t * 1.6) * 1.2;
    }
    this.shiftPart(this.peekN, ox, oy, kx);
    this.shiftPart(this.tintN, ox, oy, kx);
    this.apply();
  }

  /** 派了一只：轻轻弹一下 */
  bump(): void {
    this.hop(1.04, 0.1);
  }

  /** 走空：抖一下、往上缩没 */
  leave(dur: number, done: () => void): void {
    this.stop();
    const o = { onUpdate: () => this.apply() };
    const s = this.s;
    tween(this as HouseView)
      .to(dur * 0.3, { angle: 8, s: s * 1.08 }, o)
      .to(dur * 0.2, { angle: -6 }, o)
      .to(dur * 0.5, { angle: 0, s: 0.02, y: this.y + 34 }, { easing: 'quadIn', onUpdate: () => this.apply() })
      .call(() => {
        this.destroy();
        done();
      })
      .start();
  }

  /** 门洞在屏幕上的位置（小鸟从这里出来） */
  get hole(): { x: number; y: number } {
    return { x: this.x, y: this.y + HOLE_Y * this.s };
  }
}

// ---------------------------------------------------------------- 单色小屋

export class FlatLayers {
  readonly edge: Node;
  readonly face: Node;
  readonly num: Node;

  constructor(parent: Node, name: string) {
    this.edge = box(`${name}_edge`, parent);
    this.face = box(`${name}_face`, parent);
    this.num = box(`${name}_num`, parent);
  }
}

/** 队首的大小；第 2、3 排 */
export const HEAD_W = 136;
export const HEAD_H = 124;
export const BACK_K = 106 / 136;
const NUM = 50;

export class FlatView extends Parts {
  private readonly edgeN: Node;
  private readonly faceN: Node;

  constructor(
    layers: FlatLayers,
    readonly color: HouseColor,
    readonly n: number,
  ) {
    super();
    this.edgeN = fitted(layers.edge, 'play/flat_edge', HEAD_W * (444 / 408), HEAD_H * (408 / 372));
    this.put(this.edgeN);
    this.faceN = tinted(fitted(layers.face, 'play/flat', HEAD_W, HEAD_H), color.base);
    this.put(this.faceN);
    const l = numLabel(layers.num, NUM, color.dark, 5);
    l.string = String(n);
    this.put(l.node, 0, -16);
  }

  /** 队首有白边；后排没有、亮一点 */
  setHead(on: boolean): void {
    this.edgeN.active = on;
    const c = this.color.base;
    const up = (v: number): number => Math.min(255, Math.round(v + (255 - v) * 0.14));
    (this.faceN.getComponent(Sprite) as Sprite).color = on ? c : new Color(up(c.r), up(c.g), up(c.b), 255);
  }

  /** 压暗（选取时不能取的） */
  dim(on: boolean): void {
    this.alpha(on ? 110 : 255);
  }

  get width(): number {
    return sizeOf(this.faceN).w;
  }
}

