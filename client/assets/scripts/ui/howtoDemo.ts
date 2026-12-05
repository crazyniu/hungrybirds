// 玩法说明的小动画（主人 2026-12-04：静止的图配一句话看不懂，改成动画）：每样玩法一段几秒的小戏，循环播。
// 画面照局内缩小：上面一小片模型（方块），中间一排格子，下面两三列排队的盒子；手指点、盒子上格子、小鸟飞去把方块抓走、
// 雪上的数往下数……都是代码摆的，用局内现成的图（docs/ux/popups.md 4.1）。
import { Color, Graphics, Node, Sprite, Vec3, tween } from 'cc';
import { themeKey } from '../core/critters/theme';
import { App } from '../services/app';
import { DARK_INK, at, box, hex, img, opacity, setInk, slice, text } from './kit';
import { blockMat } from './stage3d';

const V = (x: number, y: number, s = 1): Vec3 => new Vec3(x, y, s);
const NUM_INK = new Color(74, 44, 24, 255);
const WHITE = new Color(255, 255, 255, 255);
const BADGE_INK = new Color(42, 111, 143, 255);
const WOOD = '#A8743F';
const GOLD = '#F2C230';

/** 方块、盒子、格子的大小和位置（小戏里的坐标，原点在中心；戏台 540 × 330） */
const CELL = 34;
const HOME = 60;
const MODEL_Y = 100;
const SLOT_Y = 10;
const SLOT_GAP = 86;
const QUEUE_Y = -68;
const ROW_GAP = 64;
const COL_GAP = 100;
/** 小戏摆在多高的戏台上（坐标按它算，实际戏台高了整体放大） */
const STAGE_H = 330;

interface Block {
  n: Node;
  c: string;
}

interface Home {
  n: Node;
  face: Node;
  num: ReturnType<typeof text> | null;
  c: string;
  left: number;
}

type Label = ReturnType<typeof text>;

/** 一段小戏：搭好场景，按时间排动作 */
class Play {
  readonly scene: Node;
  private readonly clock: Node;
  /** 排到第几秒了 */
  t = 0;
  blocks: Block[][] = [];
  slots: { x: number; y: number; home: Home | null }[] = [];
  cols: Home[][] = [];
  colX: number[] = [];
  private finger: Node | null = null;

  constructor(
    parent: Node,
    readonly w: number,
    readonly h: number,
  ) {
    this.scene = box('scene', parent, w, h);
    this.clock = box('clock', this.scene);
  }

  /** 从上一个动作起过 sec 秒做 fn */
  then(sec: number, fn: () => void): void {
    this.t += sec;
    tween(this.clock)
      .delay(this.t)
      .call(() => {
        if (this.scene.isValid) fn();
      })
      .start();
  }

  /** 等一会儿 */
  wait(sec: number): void {
    this.t += sec;
  }

  color(c: string): Color {
    if (c === 'wall') return hex(WOOD);
    if (c === 'gold') return hex(GOLD);
    return hex(App.config.play.palette[c] ?? '#FFFFFF');
  }

  /** 模型：rows 从上往下，每行一串颜色名（'' 空着），在上面居中 */
  model(rows: string[][], y = MODEL_Y): void {
    const back = box('model', this.scene);
    at(back, 0, y);
    this.blocks = rows.map((row, j) =>
      row.map((c, i) => {
        const n = img(back, 'play/theme/cube', CELL, CELL, 'cube');
        (n.getComponent(Sprite) as Sprite).color = this.color(c || 'white');
        at(n, (i - (row.length - 1) / 2) * CELL, ((rows.length - 1) / 2 - j) * CELL);
        n.active = c !== '';
        return { n, c };
      }),
    );
  }

  /** 一排 k 个格子 */
  perches(k: number): void {
    this.slots = Array.from({ length: k }, (_, i) => {
      const x = (i - (k - 1) / 2) * SLOT_GAP;
      at(img(this.scene, 'play/theme/slot', 76, 36, 'slot'), x, SLOT_Y - 14);
      return { x, y: SLOT_Y + 8, home: null };
    });
  }

  /** 一个盒子（颜色、几只鸟；n < 0 不写数） */
  home(c: string, n: number): Home {
    const { home: t } = App.config.theme;
    const root = box('home', this.scene);
    const face = img(root, themeKey(t.image), HOME, (HOME * t.h) / t.w, 'face');
    // 和局内一样染：糖果方块的高光是白的（只设颜色的话整块发暗）
    (face.getComponent(Sprite) as Sprite).customMaterial = blockMat(themeKey(t.image));
    (face.getComponent(Sprite) as Sprite).color = this.color(c);
    let num: Label | null = null;
    if (n >= 0) {
      num = text(root, String(n), 26, { color: WHITE, outline: NUM_INK });
      at(num.node, 0, -4);
    }
    return { n: root, face, num, c, left: n };
  }

  /** 排队的几列：每列从队首往后，露两排 */
  queue(cols: [string, number][][]): Home[][] {
    this.colX = cols.map((_, i) => (i - (cols.length - 1) / 2) * COL_GAP);
    this.cols = cols.map((list, i) =>
      list.map(([c, n], r) => {
        const h = this.home(c, n);
        at(h.n, ...this.spot(i, r));
        h.n.active = r < 2;
        return h;
      }),
    );
    return this.cols.map((c) => c.slice());
  }

  /** 已经在格子上的盒子 */
  onSlot(k: number, c: string, n: number): Home {
    const h = this.home(c, n);
    const s = this.slots[k];
    s.home = h;
    h.n.setPosition(s.x, s.y, 0);
    h.n.setScale(0.86, 0.86, 1);
    return h;
  }

  /** 第 i 列第 r 排的位置 */
  spot(i: number, r: number): [number, number] {
    return [this.colX[i], QUEUE_Y - r * ROW_GAP];
  }

  /** 手指过去点一下 */
  tap(x: number, y: number): void {
    if (!this.finger) {
      this.finger = img(this.scene, 'play/finger', 60, 60, 'finger');
      this.finger.setPosition(x + 60, y - 80, 0);
    }
    const f = this.finger;
    f.setSiblingIndex(this.scene.children.length - 1);
    tween(f)
      .to(0.26, { position: V(x + 16, y - 24, 0) }, { easing: 'quadOut' })
      .to(0.08, { scale: V(0.82, 0.82) })
      .to(0.1, { scale: V(1, 1) })
      .start();
  }

  /** 手指点第 i 列队首 */
  tapCol(i: number): void {
    this.tap(...this.spot(i, 0));
  }

  /** 手指横着划过模型 */
  swipe(): void {
    if (!this.finger) this.finger = img(this.scene, 'play/finger', 60, 60, 'finger');
    const f = this.finger;
    f.setSiblingIndex(this.scene.children.length - 1);
    f.setPosition(90, MODEL_Y - 30, 0);
    tween(f).to(0.5, { position: V(-90, MODEL_Y - 30, 0) }, { easing: 'sineInOut' }).start();
  }

  /** 第 i 列往前补 */
  shift(i: number): void {
    this.cols[i].forEach((h, r) => {
      if (r < 2) h.n.active = true;
      tween(h.n).to(0.22, { position: V(...this.spot(i, r), 0) }, { easing: 'quadOut' }).start();
    });
  }

  /** 第 i 列的队首飞上第一个空格子，后面的往前补 */
  pick(i: number): Home {
    const h = this.cols[i].shift() as Home;
    const s = this.slots.find((x) => !x.home) ?? this.slots[0];
    s.home = h;
    tween(h.n).to(0.28, { position: V(s.x, s.y, 0), scale: V(0.86, 0.86) }, { easing: 'quadOut' }).start();
    this.shift(i);
    return h;
  }

  /** 点了取不了：晃一下 */
  shake(n: Node): void {
    const p = n.position.clone();
    tween(n)
      .to(0.05, { position: V(p.x - 9, p.y, 0) })
      .to(0.06, { position: V(p.x + 9, p.y, 0) })
      .to(0.05, { position: V(p.x - 6, p.y, 0) })
      .to(0.05, { position: V(p.x, p.y, 0) })
      .start();
  }

  /** 一只小鸟从盒子飞去抓走这块方块，飞到顶上（去 0.35 秒） */
  fly(h: Home, b: Block, then?: () => void): void {
    const bird = img(this.scene, 'play/theme/critter_fly_0', 34, 34, 'bird');
    const from = h.n.position;
    bird.setPosition(from.x, from.y + 14, 0);
    const world = new Vec3();
    b.n.getWorldPosition(world);
    const to = new Vec3();
    this.scene.inverseTransformPoint(to, world);
    tween(bird)
      .to(0.35, { position: V(to.x, to.y, 0) }, { easing: 'quadInOut' })
      .call(() => {
        if (b.n.isValid) b.n.active = false;
        then?.();
      })
      .to(0.3, { position: V(to.x, this.h / 2 + 30, 0) }, { easing: 'quadIn' })
      .call(() => bird.destroy())
      .start();
    if (h.num && h.left > 0) h.num.string = String(--h.left);
  }

  /** 派完了：盒子飞走，格子空出来 */
  leave(h: Home): void {
    const s = this.slots.find((x) => x.home === h);
    if (s) s.home = null;
    tween(h.n)
      .to(0.25, { position: V(h.n.position.x, this.h / 2 + 40, 0), scale: V(0.4, 0.4) }, { easing: 'quadIn' })
      .call(() => (h.n.active = false))
      .start();
  }

  /** 这个盒子把这些方块一块块抓走（隔 0.3 秒一只）；go 抓完飞走 */
  work(h: Home, list: Block[], go = true): void {
    list.forEach((b, k) => this.then(k === 0 ? 0.1 : 0.3, () => this.fly(h, b)));
    if (go) this.then(0.75, () => this.leave(h));
  }

  /** 第 j 行（空着的不算） */
  row(j: number): Block[] {
    return this.blocks[j].filter((x) => x.c !== '');
  }

  /** 盖在东西上的小图（雪、布、锁……） */
  cover(on: Node, path: string, w: number, h: number, x = 0, y = 0): Node {
    return at(img(on, path, w, h, 'cover'), x, y);
  }

  /** 角上一个白底小数（雪、冰还要几次） */
  badge(on: Node, n: number, x: number, y: number): Label {
    const b = slice(on, 'skin/f_card', 42, 36, 'badge');
    at(b, x, y);
    return text(b, String(n), 24, { color: BADGE_INK, outline: null });
  }

  /** 慢慢淡掉 */
  fade(n: Node, dur = 0.3): void {
    tween(opacity(n))
      .to(dur, { opacity: 0 })
      .call(() => (n.active = false))
      .start();
  }

  /** 弹一下（变了的东西） */
  pop(n: Node): void {
    const s = n.scale.x || 1;
    tween(n)
      .to(0.1, { scale: V(s * 1.25, s * 1.25) })
      .to(0.12, { scale: V(s, s) })
      .start();
  }

  /** 横着翻一下，翻到一半换样子 */
  flip(n: Node, mid: () => void): void {
    const s = n.scale.x || 1;
    tween(n)
      .to(0.14, { scale: V(0.02, s) })
      .call(mid)
      .to(0.14, { scale: V(s, s) })
      .start();
  }

  /** 盒子换成另一种颜色、几只 */
  recolor(h: Home, c: string, n: number): void {
    h.c = c;
    (h.face.getComponent(Sprite) as Sprite).color = this.color(c);
    h.left = n;
    if (h.num) h.num.string = String(n);
  }

  /** 方块换颜色（转模型、泥巴洗掉） */
  paint(b: Block, c: string): void {
    b.c = c;
    (b.n.getComponent(Sprite) as Sprite).color = this.color(c);
    b.n.getChildByName('stripes')?.destroy();
  }

  /** 一个小图标飘起来（✗） */
  mark(path: string, x: number, y: number, color: Color): void {
    const n = img(this.scene, path, 54, 54, 'mark');
    (n.getComponent(Sprite) as Sprite).color = color;
    at(n, x, y);
    tween(n).by(0.8, { position: V(0, 40, 0) }, { easing: 'quadOut' }).start();
    this.fade(n, 0.9);
  }

  /** 一行字飘起来（+1、?） */
  float(s: string, x: number, y: number, color: Color): void {
    const l = text(this.scene, s, 34, { color, outline: NUM_INK });
    at(l.node, x, y);
    tween(l.node).by(0.8, { position: V(0, 50, 0) }, { easing: 'quadOut' }).start();
    this.fade(l.node, 0.9);
  }
}

const RED_X = new Color(232, 72, 60, 255);

/** 还没轮到的里层（和局内一样，docs/01 1.6）：颜色往中灰里掺一点，盖两道深一截的斜纹 */
const LOCKED_INK = new Color(153, 156, 166, 255);
export function lockCube(n: Node, c: Color, size: number): void {
  (n.getComponent(Sprite) as Sprite).color = new Color().set(c).lerp(LOCKED_INK, 0.25);
  n.getChildByName('stripes')?.destroy();
  const g = box('stripes', n).addComponent(Graphics);
  const h = size * 0.4;
  const step = h;
  g.lineWidth = step * 0.45;
  g.strokeColor = new Color(0, 0, 0, 90);
  // 斜线 y = x + k，截在方块里面
  for (let k = -step; k <= step; k += step) {
    const x0 = Math.max(-h, -h - k);
    const x1 = Math.min(h, h - k);
    g.moveTo(x0, x0 + k);
    g.lineTo(x1, x1 + k);
  }
  g.stroke();
}

/** 每样玩法的小戏（docs/ux/popups.md 4.1 写着每一段演什么） */
const SCRIPTS: Record<string, (p: Play) => void> = {
  // 点队首的盒子 → 上格子 → 小鸟把露在外面的同色方块搬走
  base: (p) => {
    p.model([
      ['red', 'red', 'red', 'red'],
      ['blue', 'blue', 'blue', 'blue'],
    ]);
    p.perches(3);
    const [[red, blue]] = p.queue([[['red', 4], ['blue', 4]], [['green', 4]]]);
    p.then(0.4, () => p.tapCol(0));
    p.then(0.35, () => p.pick(0));
    p.work(red, p.row(0));
    p.then(0.2, () => p.tapCol(0));
    p.then(0.35, () => p.pick(0));
    p.work(blue, p.row(1));
  },
  // 格子上的盒子要的颜色在背面：划一下转过来，小鸟接着搬
  rotate: (p) => {
    p.model([
      ['red', 'red', 'red', 'red'],
      ['red', 'red', 'red', 'red'],
    ]);
    p.perches(3);
    const h = p.onSlot(1, 'yellow', 4);
    p.queue([[['blue', 4]], [['green', 4]]]);
    p.then(0.6, () => p.float('?', h.n.position.x, h.n.position.y + 40, BADGE_INK));
    p.then(0.6, () => p.swipe());
    p.then(0.3, () => {
      const m = p.blocks[0][0].n.parent as Node;
      p.flip(m, () => p.row(0).forEach((b) => p.paint(b, 'yellow')));
    });
    p.wait(0.3);
    p.work(h, p.row(0));
  },
  // 格子都占满、上面的盒子都没得搬：卡住
  stuck: (p) => {
    p.model([
      ['red', 'red', 'red', 'red'],
      ['red', 'red', 'red', 'red'],
    ]);
    p.perches(3);
    p.onSlot(0, 'green', 4);
    p.onSlot(1, 'purple', 4);
    p.queue([[['yellow', 4], ['red', 4]], [['red', 4]]]);
    p.then(0.6, () => p.tapCol(0));
    p.then(0.35, () => p.pick(0));
    p.then(0.6, () => {
      for (const s of p.slots) if (s.home) p.shake(s.home.n);
      p.mark('kit/ic_x', 0, SLOT_Y + 44, RED_X);
    });
    p.wait(0.8);
  },
  // 绑在一起的两个盒子一起上：空位不够点不了，空出两个再点
  pair: (p) => {
    p.model([
      ['sky', 'pink', 'sky', 'pink'],
      ['red', 'red', 'red', 'red'],
    ]);
    p.perches(3);
    const busy = p.onSlot(0, 'red', 4);
    p.onSlot(1, 'yellow', 4);
    const [[a], [b]] = p.queue([[['sky', 2]], [['pink', 2]]]);
    const rope = img(p.scene, 'play/theme/mech_knot', 40, 40, 'rope');
    at(rope, 0, QUEUE_Y);
    p.then(0.5, () => p.tapCol(0));
    p.then(0.35, () => {
      p.shake(a.n);
      p.shake(b.n);
      p.shake(rope);
    });
    p.work(busy, p.row(1));
    p.then(0.3, () => p.tapCol(0));
    p.then(0.35, () => {
      p.pick(0);
      p.pick(1);
      tween(rope).to(0.28, { position: V(0, SLOT_Y + 60, 0) }).start();
      p.fade(rope, 0.5);
    });
    p.work(a, [p.blocks[0][0], p.blocks[0][2]]);
    p.wait(-0.6);
    p.work(b, [p.blocks[0][1], p.blocks[0][3]]);
  },
  // 一层一层搬：格子上的蓝盒子要的颜色在里面一层、还带着斜纹，干等；点黄的把外面一层搬完，里面亮起来，蓝的才开始搬
  ring: (p) => {
    p.model([
      ['yellow', 'yellow', 'yellow', 'yellow'],
      ['blue', 'blue', 'blue', 'blue'],
    ]);
    const inner = p.row(1);
    for (const b of inner) lockCube(b.n, p.color(b.c), CELL);
    p.perches(3);
    const blue = p.onSlot(0, 'blue', 4);
    const [[yellow]] = p.queue([[['yellow', 4]], [['green', 4]]]);
    p.then(0.5, () => {
      p.shake(blue.n);
      p.float('?', blue.n.position.x, blue.n.position.y + 40, BADGE_INK);
    });
    p.then(0.7, () => p.tapCol(0));
    p.then(0.35, () => p.pick(0));
    p.work(yellow, p.row(0));
    p.then(0.3, () =>
      inner.forEach((b) => {
        p.paint(b, b.c);
        p.pop(b.n);
      }),
    );
    p.wait(0.2);
    p.work(blue, inner);
  },
  // 盖着布的盒子看不见颜色，排到队首才揭开
  hide: (p) => {
    p.model([
      ['red', 'blue', 'blue', 'red'],
      ['blue', 'blue', 'blue', 'blue'],
    ]);
    p.perches(3);
    const [[red, cloth]] = p.queue([[['red', 2], ['blue', 4]], [['green', 4]]]);
    const c = p.cover(cloth.n, 'play/theme/mech_cloth', HOME + 6, HOME + 6);
    if (cloth.num) cloth.num.node.active = false;
    p.then(0.5, () => p.tapCol(0));
    p.then(0.35, () => p.pick(0));
    p.then(0.3, () => {
      tween(c).by(0.35, { position: V(0, 40, 0) }).start();
      p.fade(c, 0.35);
      if (cloth.num) cloth.num.node.active = true;
    });
    p.work(red, [p.blocks[0][0], p.blocks[0][3]]);
    p.then(0.2, () => p.tapCol(0));
    p.then(0.35, () => p.pick(0));
    p.work(cloth, p.row(1));
  },
  // 雪上的数是还要放几个别的盒子；放够了雪化开，才点得了
  snow: (p) => {
    p.model([
      ['blue', 'green', 'red', 'red'],
      ['red', 'red', 'red', 'red'],
    ]);
    p.perches(3);
    const [[snowy], [blue, green]] = p.queue([[['red', 6]], [['blue', 1], ['green', 1]]]);
    const cap = p.cover(snowy.n, 'play/theme/mech_snow', HOME + 4, (HOME + 4) * 0.68, 0, 18);
    const n = p.badge(snowy.n, 2, 26, 28);
    p.then(0.5, () => p.tapCol(0));
    p.then(0.35, () => p.shake(snowy.n));
    p.then(0.4, () => p.tapCol(1));
    p.then(0.35, () => {
      p.pick(1);
      n.string = '1';
      p.pop(n.node.parent as Node);
    });
    p.work(blue, [p.blocks[0][0]]);
    p.then(0.1, () => p.tapCol(1));
    p.then(0.35, () => {
      p.pick(1);
      p.fade(n.node.parent as Node, 0.2);
      tween(cap).to(0.35, { scale: V(1.2, 0.2) }).start();
      p.fade(cap, 0.35);
    });
    p.work(green, [p.blocks[0][1]]);
    p.then(0.1, () => p.tapCol(0));
    p.then(0.35, () => p.pick(0));
    p.work(snowy, [p.blocks[0][2], p.blocks[0][3], ...p.row(1)]);
  },
  // 双层：小圆点是下面一层的颜色；上面一层的小鸟派完，盒子翻成小圆点的颜色接着派
  double: (p) => {
    p.model([
      ['green', 'green', 'green', 'green'],
      ['orange', 'orange', 'orange', 'orange'],
    ]);
    p.perches(3);
    const [[h]] = p.queue([[['green', 4]], [['blue', 4]]]);
    const dot = img(h.n, 'kit/circle_white', 22, 22, 'dot');
    (dot.getComponent(Sprite) as Sprite).color = p.color('orange');
    at(dot, 20, -18);
    p.then(0.5, () => p.tapCol(0));
    p.then(0.35, () => p.pick(0));
    p.work(h, p.row(0), false);
    p.then(0.45, () =>
      p.flip(h.n, () => {
        p.recolor(h, 'orange', 4);
        dot.active = false;
      }),
    );
    p.wait(0.2);
    p.work(h, p.row(1));
  },
  // 锁箱挡住一列；钥匙排到队首自己飞去开锁
  lock: (p) => {
    p.model([
      ['red', 'blue', 'red', 'blue'],
      ['red', 'blue', 'red', 'blue'],
    ]);
    p.perches(3);
    const [[box0, red], [blue, key]] = p.queue([[['white', -1], ['red', 4]], [['blue', 4], ['white', -1], ['green', 4]]]);
    box0.face.active = false;
    key.face.active = false;
    const lock = p.cover(box0.n, 'play/theme/mech_lock', HOME, HOME);
    const k = p.cover(key.n, 'play/theme/mech_key', HOME - 6, HOME - 6);
    p.then(0.5, () => p.tapCol(1));
    p.then(0.35, () => p.pick(1));
    p.then(0.3, () => {
      const at0 = box0.n.position;
      const kp = key.n.position;
      k.setParent(p.scene);
      k.setPosition(kp.x, kp.y, 0);
      tween(k)
        .to(0.45, { position: V(at0.x, at0.y, 0) }, { easing: 'quadInOut' })
        .call(() => {
          p.pop(lock);
          p.fade(lock, 0.25);
          p.fade(k, 0.25);
        })
        .start();
      p.cols[1].shift();
      p.shift(1);
    });
    p.then(0.75, () => {
      p.cols[0].shift();
      p.shift(0);
    });
    p.work(blue, [p.blocks[0][1], p.blocks[0][3], p.blocks[1][1], p.blocks[1][3]]);
    p.wait(-1.1);
    p.then(0.3, () => p.tapCol(0));
    p.then(0.35, () => p.pick(0));
    p.work(red, [p.blocks[0][0], p.blocks[0][2], p.blocks[1][0], p.blocks[1][2]]);
  },
  // 冰里的方块搬不动；左上角的数是还要放几个盒子，放够了冰化开
  ice: (p) => {
    p.model([
      ['red', 'red', 'red', 'red'],
      ['blue', 'blue', 'blue', 'blue'],
    ]);
    p.perches(3);
    const ices = p.row(1).map((b) => {
      const c = p.cover(b.n, 'play/theme/mech_ice', CELL + 4, CELL + 4);
      return c;
    });
    const chip = slice(p.scene, 'skin/f_card', 84, 40, 'chip');
    at(chip, -p.w / 2 + 56, p.h / 2 - 30);
    at(img(chip, 'play/theme/mech_ice', 30, 30, 'icon'), -20, 0);
    const n = text(chip, '2', 26, { color: BADGE_INK, outline: null });
    at(n.node, 18, 0);
    const blue = p.onSlot(0, 'blue', 4);
    const [[r1], [r2]] = p.queue([[['red', 2]], [['red', 2]]]);
    p.then(0.6, () => p.float('?', blue.n.position.x, blue.n.position.y + 40, BADGE_INK));
    p.then(0.3, () => p.tapCol(0));
    p.then(0.35, () => {
      p.pick(0);
      n.string = '1';
      p.pop(chip);
    });
    p.work(r1, [p.blocks[0][0], p.blocks[0][1]]);
    p.then(0.1, () => p.tapCol(1));
    p.then(0.35, () => {
      p.pick(1);
      n.string = '0';
      p.pop(chip);
      ices.forEach((c) => p.fade(c, 0.4));
    });
    p.work(r2, [p.blocks[0][2], p.blocks[0][3]]);
    p.wait(-0.6);
    p.work(blue, p.row(1));
  },
  // 打结的盒子：同一个结的都排到队首才解开、才点得了
  knot: (p) => {
    p.model([
      ['pink', 'blue', 'pink', 'blue'],
      ['pink', 'pink', 'blue', 'blue'],
    ]);
    p.perches(3);
    const [[a], [blue, b]] = p.queue([[['pink', 3]], [['blue', 4], ['pink', 3]]]);
    const ka = p.cover(a.n, 'play/theme/mech_knot', 36, 36, 22, 24);
    const kb = p.cover(b.n, 'play/theme/mech_knot', 36, 36, 22, 24);
    p.then(0.5, () => p.tapCol(0));
    p.then(0.35, () => p.shake(a.n));
    p.then(0.4, () => p.tapCol(1));
    p.then(0.35, () => p.pick(1));
    p.then(0.35, () => {
      p.pop(ka);
      p.pop(kb);
      p.fade(ka, 0.3);
      p.fade(kb, 0.3);
    });
    p.work(blue, [p.blocks[0][1], p.blocks[0][3], p.blocks[1][2], p.blocks[1][3]]);
    p.wait(-1.1);
    p.then(0.3, () => p.tapCol(0));
    p.then(0.35, () => p.pick(0));
    p.work(a, [p.blocks[0][0], p.blocks[0][2], p.blocks[1][0]]);
  },
  // 挡板：每放一个盒子，带挡板的列开合换一次；只能点开着的
  shutter: (p) => {
    p.model([
      ['red', 'blue', 'red', 'blue'],
      ['blue', 'red', 'blue', 'red'],
    ]);
    p.perches(3);
    const [[r1, r2], [b1]] = p.queue([[['red', 2], ['red', 2]], [['blue', 4]]]);
    const [x, y] = p.spot(1, 0);
    const board = img(p.scene, 'play/theme/mech_shutter', HOME + 8, HOME + 8, 'shutter');
    at(board, x, y);
    p.then(0.5, () => p.tapCol(1));
    p.then(0.35, () => p.shake(board));
    p.then(0.4, () => p.tapCol(0));
    p.then(0.35, () => {
      p.pick(0);
      tween(board).to(0.2, { position: V(x, y + 40, 0), scale: V(1, 0.15) }).start();
    });
    p.work(r1, [p.blocks[0][0], p.blocks[0][2]]);
    p.wait(-0.6);
    p.then(0.3, () => p.tapCol(1));
    p.then(0.35, () => {
      p.pick(1);
      tween(board).to(0.2, { position: V(x, y, 0), scale: V(1, 1) }).start();
    });
    p.work(b1, [p.blocks[0][1], p.blocks[0][3], p.blocks[1][0], p.blocks[1][2]]);
    p.wait(-1.1);
    p.then(0.2, () => p.tapCol(0));
    p.then(0.35, () => p.pick(0));
    p.work(r2, [p.blocks[1][1], p.blocks[1][3]]);
  },
  // 原木挡在前面搬不动；啄木鸟排到队首自己飞去啄掉，后面的方块露出来
  wall: (p) => {
    p.model([
      ['blue', 'blue', 'blue', 'blue'],
      ['wall', 'wall', 'wall', 'wall'],
    ]);
    p.perches(3);
    const [[blue, bird], [green]] = p.queue([[['blue', 4], ['white', -1]], [['green', 4]]]);
    green.n.active = true;
    bird.face.active = false;
    const pecker = p.cover(bird.n, 'play/theme/mech_pecker', HOME, HOME);
    const red = p.onSlot(2, 'red', 4);
    p.then(0.5, () => p.float('?', red.n.position.x, red.n.position.y + 40, BADGE_INK));
    p.then(0.3, () => p.tapCol(0));
    p.then(0.35, () => p.pick(0));
    p.work(blue, p.row(0));
    p.wait(-1.4);
    p.then(0, () => {
      const at0 = bird.n.position;
      pecker.setParent(p.scene);
      pecker.setPosition(at0.x, at0.y, 0);
      p.cols[0].shift();
      let t = tween(pecker).delay(0.3);
      for (const b of p.row(1)) {
        const w = new Vec3();
        b.n.getWorldPosition(w);
        const l = new Vec3();
        p.scene.inverseTransformPoint(l, w);
        t = t.to(0.22, { position: V(l.x, l.y + 8, 0) }).call(() => {
          p.pop(b.n);
          p.paint(b, 'red');
        });
      }
      t.to(0.25, { position: V(0, p.h / 2 + 40, 0) }).start();
    });
    p.wait(1.6);
    p.work(red, p.row(1));
  },
  // 金色方块：搬走了过关多给金币
  gold: (p) => {
    p.model([
      ['red', 'gold', 'red', 'gold'],
      ['red', 'red', 'red', 'red'],
    ]);
    p.perches(3);
    const [[g]] = p.queue([[['gold', 2]], [['red', 6]]]);
    p.then(0.5, () => p.tapCol(0));
    p.then(0.35, () => p.pick(0));
    for (const b of [p.blocks[0][1], p.blocks[0][3]]) {
      p.then(0.35, () => {
        p.fly(g, b, () => {
          const w = new Vec3();
          b.n.getWorldPosition(w);
          const l = new Vec3();
          p.scene.inverseTransformPoint(l, w);
          p.float('+1', l.x, l.y + 20, hex(GOLD));
        });
      });
    }
    p.then(0.8, () => p.leave(g));
  },
  // 泥巴盖住颜色：旁边一块搬走就洗干净
  mud: (p) => {
    p.model([
      ['red', 'blue', 'red', 'blue'],
      ['red', 'red', 'red', 'red'],
    ]);
    p.perches(3);
    const muddy = [p.blocks[0][1], p.blocks[0][3]];
    const covers = muddy.map((b) => p.cover(b.n, 'play/theme/mech_mud', CELL + 4, CELL + 4));
    const [[red], [blue]] = p.queue([[['red', 2]], [['blue', 2]]]);
    p.then(0.5, () => p.tapCol(0));
    p.then(0.35, () => p.pick(0));
    p.then(0.1, () => p.fly(red, p.blocks[0][0], () => p.fade(covers[0], 0.3)));
    p.then(0.3, () => p.fly(red, p.blocks[0][2], () => p.fade(covers[1], 0.3)));
    p.then(0.6, () => p.leave(red));
    p.then(0.2, () => p.tapCol(1));
    p.then(0.35, () => p.pick(1));
    p.work(blue, muddy);
  },
};

/** 有没有这一样的小戏 */
export const hasDemo = (id: string): boolean => id in SCRIPTS;

/** 一块小戏台（w × h，浅蓝底），循环演 id 这一样：演完停一下从头再来 */
export function topicDemo(parent: Node, id: string, w: number, h: number): Node {
  const root = box('demo', parent, w, h);
  // 蓝底上的字按深色底取墨：白字仍是白字（弹框是浅色底，不设的话白字会被换成深色）
  setInk(root, DARK_INK);
  slice(root, 'kit/panel_blue', w, h, 'back');
  const run = (): void => {
    if (!root.isValid) return;
    root.getChildByName('scene')?.destroy();
    // 小戏按 540 × 330 摆；戏台高了就整体放大（真机上 1:1 太小，主人 2026-12-04 真机截图）
    const k = h / STAGE_H;
    const p = new Play(root, w / k, STAGE_H);
    p.scene.setScale(k, k, 1);
    (SCRIPTS[id] ?? SCRIPTS.base)(p);
    p.then(1.4, run);
  };
  run();
  return root;
}
