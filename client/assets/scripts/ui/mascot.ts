// 吉祥物小鸟：主页上是分层的（呼吸、眨眼、歪头、蹦由代码动；翅膀画在身体上，不单独动），弹窗、教学里是整张表情图。
// 分层图的位置是「身体图左上角起的像素」，重画图以后改这里的 PART。
import { Node, Tween, Vec3, tween } from 'cc';
import { sfx } from '../services/audio';
import { at, box, img, opacity } from './kit';

/** 身体图的像素尺寸、两脚正中的 x；各层在身体图左上角的 (x, y)（y 向下），翅膀的转轴在翅膀图里的比例 */
const PART = {
  body: { w: 427, h: 377, foot: 250 },
  /** px、py：歪头的轴在身体图里 */
  head: { x: 39, y: -133, w: 466, h: 262, px: 233, py: 120 },
  /** 眼皮在头图里的位置 */
  lids: [
    { path: 'mascot/lid_a', x: 103, y: 61, w: 174, h: 155 },
    { path: 'mascot/lid_b', x: 271, y: 41, w: 93, h: 106 },
  ],
};
/** 整只多高（像素）：头顶到脚底 */
const FULL_H = PART.body.h - PART.head.y;

export class Mascot {
  readonly node: Node;
  private readonly inner: Node;
  private readonly head: Node;
  private readonly lids: Node[] = [];
  private busy = false;
  /** 蹦多高 */
  private hopH = 0;

  /** h：整只多高；节点原点在脚底正中 */
  constructor(parent: Node, h: number, name = 'mascot') {
    const k = h / FULL_H;
    const { body, head, lids } = PART;
    this.node = box(name, parent, body.w * k, h);
    this.inner = box('inner', this.node);
    // 身体图左上角相对脚底正中
    const left = -body.foot * k;
    const top = body.h * k;
    const b = img(this.inner, 'mascot/body', body.w * k, body.h * k, 'body');
    at(b, left + (body.w / 2) * k, top / 2);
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
    this.hopH = h * 0.12;
    this.idle();
  }

  /** 常驻：呼吸、眨眼、隔一会儿歪一下头 */
  private idle(): void {
    this.breathe();
    this.later(1.2 + Math.random() * 2, () => this.blink());
    this.later(3 + Math.random() * 2, () => this.fidget());
  }

  private breathe(): void {
    tween(this.inner)
      .repeatForever(
        tween(this.inner)
          .to(1.1, { scale: new Vec3(1.012, 0.982, 1) }, { easing: 'sineInOut' })
          .to(1.1, { scale: new Vec3(1, 1, 1) }, { easing: 'sineInOut' }),
      )
      .start();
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
      this.tilt();
    }
    this.later(4 + Math.random() * 4, () => this.fidget());
  }

  private tilt(): void {
    // 歪多了头和身体接不上
    const a = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2);
    Tween.stopAllByTarget(this.head);
    tween(this.head).to(0.3, { angle: a }, { easing: 'sineInOut' }).delay(0.9).to(0.35, { angle: 0 }, { easing: 'sineInOut' }).start();
  }

  /** 点它：蹲一下、蹦两下、歪歪头、眨一下眼 */
  cheer(): void {
    if (this.busy) return;
    this.busy = true;
    sfx('mascot');
    const n = this.inner;
    Tween.stopAllByTarget(n);
    Tween.stopAllByTarget(this.head);
    n.setPosition(0, 0, 0);
    n.setScale(1, 1, 1);
    const up = (h: number) =>
      tween(n)
        .to(0.09, { scale: new Vec3(1.07, 0.91, 1) }, { easing: 'quadOut' })
        .to(0.14, { scale: new Vec3(0.96, 1.05, 1), position: new Vec3(0, h, 0) }, { easing: 'quadOut' })
        .to(0.13, { scale: new Vec3(1, 1, 1), position: new Vec3(0, 0, 0) }, { easing: 'quadIn' })
        .to(0.07, { scale: new Vec3(1.05, 0.94, 1) }, { easing: 'quadOut' });
    tween(n)
      .then(up(this.hopH))
      .then(up(this.hopH * 0.6))
      .to(0.12, { scale: new Vec3(1, 1, 1) }, { easing: 'sineOut' })
      .call(() => {
        this.busy = false;
        this.breathe();
      })
      .start();
    tween(this.head).to(0.16, { angle: 4 }, { easing: 'sineOut' }).to(0.22, { angle: -4 }, { easing: 'sineInOut' }).to(0.2, { angle: 0 }, { easing: 'sineInOut' }).start();
    this.later(0.2, () => this.shut(0.14, () => undefined));
  }
}

export type MascotMood = 'happy' | 'worried' | 'sad' | 'point';

/** 一张表情（弹窗、结算、教学气泡） */
export function mascotFace(parent: Node, mood: MascotMood, h: number): Node {
  const n = img(parent, `mascot/${mood}`, undefined, h, `mascot_${mood}`);
  opacity(n);
  return n;
}
