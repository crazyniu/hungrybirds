// 一个鸟窝的样子（docs/ux/queue.md、slots.md）：队列里是一窝蛋，上了工作位（还有备用位）孵出小鸟；图按颜色染、上面写数字，队首四周一圈白边。
// 一排家的同一种零件放在同一层里，一层一次画完（HomeLayers）；一个家是分在各层里的几个节点，一起挪。图和图里的坐标在 theme.json。
import { Color, Label, Node, Sprite, Tween, TweenEasing, tween } from 'cc';
import { themeKey } from '../core/critters/theme';
import { App } from '../services/app';
import { box, hex, img, opacity, setImg } from '../ui/kit';
import { hasFrame, uiFont } from '../ui/res';
import { homeMat } from '../ui/stage3d';

/** 图的像素 → 设计单位 */
const K = 1 / 3;
/** 家多大（设计单位，不算四周留给白边的）：队首 1 倍 */
export const HOME_W = 136;
export const HOME_H = 124;
/** 队列第 2、3 排、工作位上的缩到几成 */
export const BACK_K = 106 / 136;
export const SLOT_K = 0.86;
const NUM = 34;
/** 窝上数字的描边：只用这一种颜色。按字缓存的字形是「字 × 描边色」一份，十几种颜色各描一种会把字形缓存撑满，后来的数字就画不出来了 */
const NUM_INK = new Color(74, 44, 24, 255);
/** 每个窝外面一圈深色细边：白蛋、浅色的蛋在浅底上才分得清 */
const RIM = new Color(96, 62, 34, 200);

/** 总色板里的颜色：家、小家伙用它染；dark 是数字的描边 */
export interface HomeColor {
  base: Color;
  /** 数字的描边：同色的深色 */
  dark: Color;
}

/** 白的家上数字的描边：深蓝灰（白的同色深色是灰的，读着发虚） */
const WHITE_INK = '#3F4A63';

/** 亮色（黄、绿）的数字描边要更深才读得出 */
export function homeColor(hexes: string): HomeColor {
  const base = hex(hexes);
  if (Math.min(base.r, base.g, base.b) > 235) return { base, dark: hex(WHITE_INK) };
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
  /** 跳一下、横着抖、左右晃：叠在位置、大小、角度上，不打断正在挪的补间 */
  protected readonly jolt = { k: 1, x: 0, a: 0 };
  private readonly list: { n: Node; ox: number; oy: number; k: number }[] = [];
  private alive = true;

  protected put(n: Node, ox = 0, oy = 0, k = 1): void {
    this.list.push({ n, ox, oy, k });
  }

  protected remove(n: Node): void {
    const i = this.list.findIndex((p) => p.n === n);
    if (i >= 0) this.list.splice(i, 1);
  }

  apply(): void {
    if (!this.alive) return;
    // 整页没了（离开、重开）：节点已经销毁，还在走的补间一起停
    if (this.list.some((p) => !p.n.isValid)) {
      this.destroy();
      return;
    }
    const turn = this.angle + this.jolt.a;
    const a = (turn * Math.PI) / 180;
    const k = this.s * this.jolt.k;
    const c = Math.cos(a) * k;
    const s = Math.sin(a) * k;
    const x = this.x + this.jolt.x;
    for (const p of this.list) {
      p.n.setPosition(x + p.ox * c - p.oy * s, this.y + p.ox * s + p.oy * c, 0);
      p.n.setScale(k * p.k, k * p.k, 1);
      p.n.angle = turn;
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

// ---------------------------------------------------------------- 家

export class HomeLayers {
  readonly edge: Node;
  readonly face: Node;
  readonly num: Node;
  readonly mark: Node;

  constructor(parent: Node, name: string) {
    const layer = (n: string): Node => box(`${name}_${n}`, parent);
    this.edge = layer('edge');
    this.face = layer('face');
    this.num = layer('num');
    this.mark = layer('mark');
  }
}

/** 工作位上的家怎么样：busy 正在派、look 别的面有（左右晃、一个「转」的小角标）、doze 哪面都没有（暗下来） */
export type Mood = 'busy' | 'look' | 'doze';

const WHITE = new Color(255, 255, 255, 255);
const FEW = new Color(255, 221, 87, 255);
/** 雪上的数字、第 3 排蒙着的 */
const SNOW_INK = new Color(46, 110, 170, 255);
const CLOTH_BACK = new Color(214, 206, 236, 255);
const SLEEP = new Color(225, 228, 232, 255);

/** 调亮（k > 0）或调暗（k < 0）几成 */
function shade(c: Color, k: number): Color {
  const f = (v: number): number => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k));
  return new Color(f(c.r), f(c.g), f(c.b), 255);
}

export class HomeView extends Parts {
  private readonly edgeN: Node;
  private readonly rimN: Node;
  private readonly face: Sprite;
  private readonly numL: Label;
  private markN: Node | null = null;
  private shown = -1;
  private mood: Mood = 'busy';
  private t = Math.random() * 3;
  private tone: HomeColor;
  private hidden = false;
  private snow = 0;
  private snowN: Node | null = null;
  private snowL: Label | null = null;
  private nextN: Node | null = null;
  private nextKey = '';

  constructor(
    private readonly layers: HomeLayers,
    readonly id: number,
    color: HomeColor,
    n: number,
    /** 工作位上的先照蛋窝的样子（从队列飞过来的路上），落地再孵 */
    eggs = false,
  ) {
    super();
    this.tone = color;
    const t = App.config.theme.home;
    // 排队的是一窝蛋，工作位上的孵出了小鸟
    const key = themeKey(id < 0 || eggs ? t.image : t.hatch);
    this.edgeN = img(layers.edge, key, t.w * K, t.h * K, 'edge');
    (this.edgeN.getComponent(Sprite) as Sprite).customMaterial = homeMat(t.keep, t.gain, [t.edge / t.w, t.edge / t.h]);
    this.edgeN.active = false;
    this.put(this.edgeN);
    const rim = (this.rimN = img(layers.edge, key, t.w * K, t.h * K, 'rim'));
    const rs = rim.getComponent(Sprite) as Sprite;
    rs.customMaterial = homeMat(t.keep, t.gain, [(t.edge * 0.3) / t.w, (t.edge * 0.3) / t.h], true);
    rs.color = RIM;
    this.put(rim);
    const f = img(layers.face, key, t.w * K, t.h * K, 'face');
    this.face = f.getComponent(Sprite) as Sprite;
    this.face.customMaterial = homeMat(t.keep, t.gain, null);
    this.face.color = color.base;
    this.put(f);
    this.numL = numLabel(layers.num, NUM, NUM_INK, 4);
    this.put(this.numL.node, (t.num[0] - 0.5) * t.w * K, (0.5 - t.num[1]) * t.h * K);
    this.set(n);
  }

  set(n: number): void {
    if (n === this.shown) return;
    this.shown = n;
    this.numL.string = String(n);
    this.ink();
  }

  /** 换颜色（双层的换到下一层） */
  recolor(c: HomeColor): void {
    this.tone = c;
    this.setRow(this.row);
    if (this.row < 0) this.face.color = this.mood === 'doze' ? shade(c.base, -0.3) : c.base;
  }

  /** 蒙着的：整栋盖着布，看不到颜色和只数 */
  setHidden(on: boolean): void {
    if (on === this.hidden) return;
    this.hidden = on;
    const t = App.config.theme.home;
    const key = on && hasFrame('play/theme/mech_cloth') ? 'play/theme/mech_cloth' : themeKey(t.image);
    setImg(this.face.node, key, t.w * K, t.h * K);
    setImg(this.rimN, key, t.w * K, t.h * K);
    this.face.customMaterial = on ? null : homeMat(t.keep, t.gain, null);
    this.numL.node.active = !on;
    this.setRow(this.row);
    this.chips();
  }

  /** 下面一层：右下角一个小圆牌 */
  setNext(next: { c: HomeColor; n: number } | null): void {
    const k = next ? `${next.c.base.toHEX()}${next.n}` : '';
    if (k === this.nextKey) return;
    this.nextKey = k;
    this.drop(this.nextN);
    this.nextN = null;
    if (next) {
      const n = box('next', this.layers.mark);
      img(n, 'kit/circle_white', 60, 60, 'ring');
      const f = img(n, 'kit/circle_white', 52, 52, 'dot');
      (f.getComponent(Sprite) as Sprite).color = next.c.base;
      const l = numLabel(n, 27, NUM_INK, 3);
      l.string = String(next.n);
      this.nextN = n;
      this.put(n, HOME_W * 0.36, -HOME_H * 0.3);
    }
    this.chips();
    this.apply();
  }

  /** 屋顶的雪：还有几层 */
  setSnow(n: number): void {
    if (n === this.snow) return;
    this.snow = n;
    if (n <= 0) {
      this.drop(this.snowN);
      this.snowN = null;
      this.setRow(this.row);
      return;
    }
    if (!this.snowN) {
      const b = box('snow', this.layers.mark);
      if (hasFrame('play/theme/mech_snow')) img(b, 'play/theme/mech_snow', 150, 92, 'cap');
      this.snowL = numLabel(b, 38, SNOW_INK, 4);
      this.snowN = b;
      this.put(b, 0, HOME_H * 0.24);
    }
    if (this.snowL) this.snowL.string = String(n);
    this.setRow(this.row);
    this.chips();
    this.apply();
  }

  /** 蒙着的不露小牌 */
  private chips(): void {
    if (this.nextN) this.nextN.active = !this.hidden;
    if (this.snowN) this.snowN.active = !this.hidden;
  }

  private drop(n: Node | null): void {
    if (!n) return;
    this.remove(n);
    if (n.isValid) n.destroy();
  }

  private ink(): void {
    this.numL.color = this.mood === 'doze' ? SLEEP : this.mood === 'look' || this.shown > 3 || this.row >= 0 ? WHITE : FEW;
  }

  /** 在队列第几排；工作位上是 −1 */
  private row = -1;

  /** 队列里的：队首有白边、后排没有、亮一点 */
  setRow(row: number): void {
    this.row = row;
    this.edgeN.active = row === 0;
    const c = this.tone.base;
    this.face.color = this.hidden ? (row > 1 ? CLOTH_BACK : WHITE) : this.snow > 0 ? shade(c, 0.45) : row === 0 ? c : shade(c, 0.14);
    this.ink();
  }

  setMood(m: Mood): void {
    if (m === this.mood) return;
    this.mood = m;
    this.face.color = m === 'doze' ? shade(this.tone.base, -0.3) : this.tone.base;
    this.ink();
    // 「转」的小角标：在等、别的面有
    if (m === 'look' && !this.markN) {
      const n = hasFrame('play/turn') ? img(this.layers.mark, 'play/turn', 38, 38, 'turn') : img(this.layers.mark, 'skin/f_dot', 22, 22, 'turn');
      this.markN = n;
      this.put(n, HOME_W / 2 - 14, HOME_H / 2 - 16);
    }
    if (this.markN) this.markN.active = m === 'look';
    if (m !== 'look') this.jolt.a = 0;
    this.apply();
  }

  /** 每帧：等着的左右晃，没活干的慢慢呼吸 */
  update(dt: number): void {
    if (this.mood === 'busy') return;
    this.t += dt;
    if (this.mood === 'look') {
      const u = (this.t % 1.8) / 1.8;
      this.jolt.a = u < 0.5 ? Math.sin(u * Math.PI * 8) * 5 * (1 - u * 2) : 0;
    }
    this.apply();
  }

  /** 落到工作位上：蛋孵开，换成有小鸟的那张，鼓一下 */
  hatch(): void {
    const t = App.config.theme.home;
    setImg(this.face.node, themeKey(t.hatch), t.w * K, t.h * K);
    setImg(this.edgeN, themeKey(t.hatch), t.w * K, t.h * K);
    setImg(this.rimN, themeKey(t.hatch), t.w * K, t.h * K);
    this.hop(1.16, 0.22);
  }

  /** 派了一只：轻轻弹一下 */
  bump(): void {
    this.hop(1.05, 0.1);
  }

  /** 走空：抖一下、往上缩没 */
  leave(dur: number, done: () => void): void {
    this.stop();
    const o = { onUpdate: () => this.apply() };
    const s = this.s;
    tween(this as HomeView)
      .to(dur * 0.3, { angle: 8, s: s * 1.08 }, o)
      .to(dur * 0.2, { angle: -6 }, o)
      .to(dur * 0.5, { angle: 0, s: 0.02, y: this.y + 34 }, { easing: 'quadIn', onUpdate: () => this.apply() })
      .call(() => {
        this.destroy();
        done();
      })
      .start();
  }

  /** 压暗（选取时不能取的） */
  dim(on: boolean): void {
    this.alpha(on ? 110 : 255);
  }

  /** 门在屏幕上的位置（小家伙从这里出来） */
  get door(): { x: number; y: number } {
    const t = App.config.theme.home;
    return { x: this.x + (t.door[0] - 0.5) * t.w * K * this.s, y: this.y + (0.5 - t.door[1]) * t.h * K * this.s };
  }
}

/** 占一项的道具：钥匙、锁箱、树洞（上面写里面还有几栋） */
export class PropView extends Parts {
  private readonly num: Label | null = null;

  constructor(layers: HomeLayers, key: string, n = 0) {
    super();
    this.put(img(layers.face, key, HOME_H, HOME_H, 'prop'));
    if (n > 0) {
      this.num = numLabel(layers.num, 40, new Color(92, 52, 20, 255), 5);
      this.put(this.num.node, HOME_W * 0.28, -HOME_H * 0.3);
      this.set(n);
    }
  }

  set(n: number): void {
    if (this.num) this.num.string = `×${n}`;
  }

  dim(on: boolean): void {
    this.alpha(on ? 110 : 255);
  }
}

/** 脚底站在 y 上、缩到 s 的家，中心在哪 */
export function standY(y: number, s: number): number {
  const t = App.config.theme.home;
  return y + (t.foot - 0.5) * t.h * K * s;
}
