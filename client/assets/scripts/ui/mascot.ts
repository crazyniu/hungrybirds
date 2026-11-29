// 吉祥物小翠鸟：主页上是分层的（呼吸、眨眼、歪头、扑翅膀都由代码动），弹窗、教学里是整张表情图。
// 分层图的位置是「身体图左上角起的像素」，重画图以后改这里的 PART。
import { Node, Tween, UITransform, Vec3, tween } from 'cc';
import { sfx } from '../services/audio';
import { at, box, img, opacity } from './kit';

/** 身体图的像素尺寸；各层在身体图左上角的 (x, y)（y 向下），翅膀的转轴在翅膀图里的比例 */
const PART = {
  body: { w: 566, h: 392 },
  /** px、py：歪头的轴在身体图里 */
  head: { x: 0, y: -326, w: 682, h: 370, px: 288, py: 42 },
  wing: { x: -50, y: -32, w: 341, h: 309, px: 0.84, py: 0.22 },
  /** 眼皮在头图里的位置 */
  lids: [
    { path: 'mascot/lid_a', x: 230, y: 106, w: 177, h: 184 },
    { path: 'mascot/lid_b', x: 410, y: 62, w: 113, h: 127 },
  ],
};
/** 整只多高（像素）：头顶到脚底 */
const FULL_H = PART.body.h - PART.head.y;

export class Mascot {
  readonly node: Node;
  private readonly inner: Node;
  private readonly head: Node;
  private readonly wing: Node;
  private readonly lids: Node[] = [];
  private busy = false;

  /** h：整只多高；节点原点在脚底正中 */
  constructor(parent: Node, h: number, name = 'mascot') {
    const k = h / FULL_H;
    const { body, head, wing, lids } = PART;
    this.node = box(name, parent, body.w * k, h);
    this.inner = box('inner', this.node);
    // 身体图左上角相对脚底正中
    const left = (-body.w / 2) * k;
    const top = body.h * k;
    const b = img(this.inner, 'mascot/body', body.w * k, body.h * k, 'body');
    at(b, 0, top / 2);
    // 头绕脖子转
    this.head = box('headPivot', this.inner);
    at(this.head, left + head.px * k, top - head.py * k);
    const face = img(this.head, 'mascot/head', head.w * k, head.h * k, 'head');
    // 头图里的一点（像素）→ 相对转轴
    const hx = (x: number): number => (head.x + x - head.px) * k;
    const hy = (y: number): number => (head.py - head.y - y) * k;
    at(face, hx(head.w / 2), hy(head.h / 2));
    for (const l of lids) {
      const n = img(this.head, l.path, l.w * k, l.h * k, 'lid');
      at(n, hx(l.x + l.w / 2), hy(l.y + l.h / 2));
      n.active = false;
      this.lids.push(n);
    }
    this.wing = img(this.inner, 'mascot/wing', wing.w * k, wing.h * k, 'wing');
    (this.wing.getComponent(UITransform) as UITransform).setAnchorPoint(wing.px, 1 - wing.py);
    at(this.wing, left + (wing.x + wing.w * wing.px) * k, top - (wing.y + wing.h * wing.py) * k);
    this.idle();
  }

  /** 常驻：呼吸、眨眼、隔一会儿歪一下头或者扑一下翅膀 */
  private idle(): void {
    tween(this.inner)
      .repeatForever(
        tween(this.inner)
          .to(1.1, { scale: new Vec3(1.012, 0.982, 1) }, { easing: 'sineInOut' })
          .to(1.1, { scale: new Vec3(1, 1, 1) }, { easing: 'sineInOut' }),
      )
      .start();
    this.later(1.2 + Math.random() * 2, () => this.blink());
    this.later(3 + Math.random() * 2, () => this.fidget());
  }

  private later(sec: number, f: () => void): void {
    tween(this.node).delay(sec).call(f).start();
  }

  private blink(): void {
    const twice = Math.random() < 0.25;
    this.shut(0.11, () => twice && this.later(0.12, () => this.shut(0.11, () => undefined)));
    this.later(2.4 + Math.random() * 3.2, () => this.blink());
  }

  private shut(sec: number, done: () => void): void {
    for (const l of this.lids) l.active = true;
    this.later(sec, () => {
      for (const l of this.lids) l.active = false;
      done();
    });
  }

  private fidget(): void {
    if (!this.busy) {
      if (Math.random() < 0.6) this.tilt();
      else this.flap(2, false);
    }
    this.later(4 + Math.random() * 4, () => this.fidget());
  }

  private tilt(): void {
    // 超过 5° 脖子的接缝会露出来
    const a = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 2);
    Tween.stopAllByTarget(this.head);
    tween(this.head).to(0.3, { angle: a }, { easing: 'sineInOut' }).delay(0.9).to(0.35, { angle: 0 }, { easing: 'sineInOut' }).start();
  }

  /** 扑几下翅膀（点它、过关时） */
  flap(times = 3, loud = true): void {
    if (this.busy) return;
    this.busy = true;
    if (loud) sfx('mascot');
    Tween.stopAllByTarget(this.wing);
    const one = tween(this.wing).to(0.09, { angle: -35 }, { easing: 'quadOut' }).to(0.11, { angle: 10 }, { easing: 'quadIn' });
    tween(this.wing)
      .repeat(times, one)
      .to(0.12, { angle: 0 })
      .call(() => (this.busy = false))
      .start();
    const y = this.inner.position.y;
    const hop = tween(this.inner).to(0.1, { position: new Vec3(0, y + 10, 0) }, { easing: 'quadOut' }).to(0.1, { position: new Vec3(0, y, 0) }, { easing: 'quadIn' });
    tween(this.inner).repeat(times, hop).start();
  }
}

export type MascotMood = 'happy' | 'worried' | 'sad' | 'point';

/** 一张表情（弹窗、结算、教学气泡） */
export function mascotFace(parent: Node, mood: MascotMood, h: number): Node {
  const n = img(parent, `mascot/${mood}`, undefined, h, `mascot_${mood}`);
  opacity(n);
  return n;
}
