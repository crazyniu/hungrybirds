// 鸟笼（docs/ux/cage.md）：顶部正中，从屏幕顶上用一小段带叶子的枝挂下来。小鸟叼着方块飞进敞开的笼门；
// 进度不写数字，笼里的雏鸟从没有到一、二、三只。小鸟进门时笼子轻轻一晃，长大一级时亮一下。
import { Node, Tween, Vec3, tween } from 'cc';
import { sfx } from '../services/audio';
import * as fx from '../ui/fx';
import { at, box, hex, img, setImg, tint } from '../ui/kit';
import { hasFrame } from '../ui/res';
import { Screen } from '../ui/screen';

/** 笼子的图（480×480，四张逐像素对齐）画多大：笼身 440/480，约屏宽的 22% */
const SIZE = 180;
/** 挂环、笼门中心、笼底在图的几成高（从上往下） */
const RING = 10 / 480;
const DOOR = 270 / 480;
const FOOT = 468 / 480;
/** 挂着笼子的那截带叶子的枝（240×480）：和笼子同一个比例，钩点在 (120, 468) */
const HOOK_W = 240 / 480;
const HOOK_AT = (468 - 240) / 480;
/** 没有刘海的屏：挂环离屏幕顶多远（露出枝上的叶子） */
const HANG = 36;
/** 比它矮的屏笼子跟着缩一点（设计单位），最小缩到几成 */
const FULL_H = 1500;
const MIN_K = 0.85;

/** 这一屏笼子挂在哪：挂环、笼门（小鸟的终点）、笼底的 y */
export interface CageSpot {
  size: number;
  ringY: number;
  doorY: number;
  bottom: number;
}

export function cageSpot(): CageSpot {
  const size = Math.round(SIZE * Math.max(MIN_K, Math.min(1, Screen.H / FULL_H)));
  const ringY = Screen.H / 2 - Math.max(Screen.notchTop + 8, HANG);
  return { size, ringY, doorY: ringY - (DOOR - RING) * size, bottom: ringY - (FOOT - RING) * size };
}

/** 一种鸟笼、几只雏鸟的图；这种皮肤的图还没进包就先用原来的鸟巢 */
export function cageKey(skin: string, chicks: number): string {
  const key = `play/cage/${skin}_${chicks}`;
  return hasFrame(key) ? key : `play/nest_${chicks}`;
}

/** 收了几成时笼里几只雏鸟 */
export function chicksFor(done: number, total: number): number {
  const f = done / Math.max(1, total);
  return done >= total ? 3 : f >= 2 / 3 ? 2 : f >= 1 / 3 ? 1 : 0;
}

/** 晃：弹簧、阻尼（每秒），小鸟进门一下推多少度每秒、最多歪几度 */
const SPRING = 46;
const DAMP = 3.2;
const PUSH = 26;
const MAX_ANGLE = 7;

export class CageView {
  readonly node: Node;
  /** 笼门中心（屏幕坐标）：小鸟回来的终点 */
  readonly x: number;
  readonly y: number;
  private readonly body: Node;
  private readonly icon: Node;
  private readonly size: number;
  private stage = -1;
  private lastBounce = -1;
  private angle = 0;
  private spin = 0;
  private side = 1;
  private t = 0;

  constructor(
    parent: Node,
    spot: CageSpot,
    private readonly skin: string,
    private readonly total: number,
    private readonly bounceGap: number,
  ) {
    const S = (this.size = spot.size);
    this.node = box('cage', parent);
    at(this.node, 0, spot.ringY);
    this.x = 0;
    this.y = spot.doorY;
    if (hasFrame('play/cage/hook')) {
      const hook = img(this.node, 'play/cage/hook', HOOK_W * S, S, 'hook');
      at(hook, 0, HOOK_AT * S);
    } else {
      // 枝的图还没到：先用一根细绳吊着
      const rope = tint(this.node, 5, 400, hex('#8A6A3C'), 'rope');
      at(rope, 0, 200 - S * 0.12);
    }
    // 转轴在挂环上
    this.body = box('body', this.node);
    this.icon = img(this.body, cageKey(skin, 0), S, S, 'icon');
    at(this.icon, 0, -(0.5 - RING) * S);
  }

  /** 进度：收回几块。笼里的雏鸟跟着多一只 */
  set(done: number): void {
    const stage = chicksFor(done, this.total);
    if (stage === this.stage) return;
    const up = this.stage >= 0 && stage > this.stage;
    this.stage = stage;
    setImg(this.icon, cageKey(this.skin, stage), this.size, this.size);
    if (!up) return;
    fx.punch(this.icon, 1.18, 0.32);
    fx.sparkle(this.node, 0, -(DOOR - RING) * this.size, 12, 110, hex('#FFE58A'), 34);
    this.push(1.6);
    sfx('cage');
  }

  update(dt: number): void {
    this.t += dt;
    // 挂着的摆：弹簧 + 阻尼，闲着时也微微晃
    this.spin += (-SPRING * this.angle - DAMP * this.spin) * dt;
    this.angle = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, this.angle + this.spin * dt));
    this.body.angle = this.angle + Math.sin(this.t * 1.5) * 0.7;
  }

  /** 推一下（左右交替） */
  private push(k: number): void {
    this.side = -this.side;
    this.spin += this.side * PUSH * k;
  }

  /** 小鸟进门：笼子一沉、晃一下 */
  bounce(): void {
    if (this.t - this.lastBounce < this.bounceGap) return;
    this.lastBounce = this.t;
    this.push(0.5 + Math.random() * 0.4);
    Tween.stopAllByTarget(this.icon);
    this.icon.setScale(1.035, 0.965, 1);
    tween(this.icon).to(0.16, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
  }

  /** 过关：鸟笼从挂着的地方飞到场地中间、放大，三只雏鸟在笼里一起欢呼 */
  celebrate(layer: Node, y: number): Node {
    sfx('cage_win');
    const S = this.size;
    const n = img(layer, cageKey(this.skin, 3), S, S, 'cageBig');
    const y0 = this.node.position.y - (0.5 - RING) * S;
    at(n, 0, y0);
    this.body.active = false;
    const p = { t: 0 };
    const K = 1.25;
    tween(p)
      .to(0.5, { t: 1 }, {
        easing: 'sineInOut',
        onUpdate: () => {
          if (!n.isValid) return;
          at(n, Math.sin(p.t * Math.PI) * 46, y0 + (y - y0) * p.t);
          const k = 1 + K * p.t;
          n.setScale(k, k, 1);
          n.angle = Math.sin(p.t * Math.PI * 2) * 6;
        },
      })
      .call(() => {
        if (!n.isValid) return;
        const k = 1 + K;
        tween(n)
          .to(0.12, { scale: new Vec3(k * 1.1, k * 0.9, 1) })
          .to(0.16, { scale: new Vec3(k, k, 1) }, { easing: 'backOut' })
          .repeatForever(
            tween(n)
              .to(0.28, { scale: new Vec3(k * 1.03, k * 0.97, 1) }, { easing: 'sineInOut' })
              .to(0.28, { scale: new Vec3(k * 0.985, k * 1.02, 1) }, { easing: 'sineInOut' }),
          )
          .start();
      })
      .start();
    return n;
  }
}
