// 鸟笼（docs/ux/cage.md）：顶部正中，从屏幕顶上用一小段带叶子的枝挂下来。小鸟叼着方块飞进敞开的笼门；
// 进度不写数字，笼里的雏鸟从没有到一、二、三只。小鸟进门时笼子轻轻一晃，长大一级时亮一下。
import { Node, Tween, Vec3, tween } from 'cc';
import { sfx } from '../services/audio';
import * as fx from '../ui/fx';
import { at, box, hex, img, setImg } from '../ui/kit';
import { Screen } from '../ui/screen';

/** 笼子画多宽（设计单位）：笼身连敞开的门约占图宽的 93%，约屏宽的 22% */
const SIZE = 180;
/** 笼子的图（docs/13 3.1），数是图里的像素，从上往下量。四个阶段一样大；**换图只改这里** */
const ART = {
  w: 480,
  h: 480,
  /** 挂点（转轴）：钩子最低处，套着挂环 */
  ring: 26,
  /** 敞开的笼门中心：小鸟的终点 */
  door: 270,
  /** 笼底 */
  foot: 468,
};
/** 挂钩枝叶（六套共用，和笼子同一个比例）：钩点离图的上沿多少；盖在笼子上面，挂环就套进钩子里 */
const HOOK = { w: 240, h: 480, at: 468 };
/** 挂点离刘海、灵动岛多远；没有刘海的屏离屏幕顶多远（枝上的叶子露得出来） */
const UNDER_NOTCH = 14;
const HANG = 46;
/** 比它矮的屏笼子跟着缩一点（设计单位），最小缩到几成 */
const FULL_H = 1500;
const MIN_K = 0.85;

/** 这一屏笼子挂在哪：画多大、挂点、笼门（小鸟的终点）、笼底的 y */
export interface CageSpot {
  size: number;
  ringY: number;
  doorY: number;
  bottom: number;
}

export function cageSpot(): CageSpot {
  const size = Math.round(SIZE * Math.max(MIN_K, Math.min(1, Screen.H / FULL_H)));
  const ringY = Screen.H / 2 - Math.max(Screen.notchTop + UNDER_NOTCH, HANG);
  const k = size / ART.w;
  return { size, ringY, doorY: ringY - (ART.door - ART.ring) * k, bottom: ringY - (ART.foot - ART.ring) * k };
}

/** 一种鸟笼、几只雏鸟的图 */
export function cageKey(skin: string, chicks: number): string {
  return `play/cage/${skin}_${chicks}`;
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
  private readonly w: number;
  private readonly h: number;
  /** 图里一个像素是几个设计单位 */
  private readonly k: number;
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
    const k = (this.k = spot.size / ART.w);
    this.w = spot.size;
    this.h = ART.h * k;
    this.node = box('cage', parent);
    at(this.node, 0, spot.ringY);
    this.x = 0;
    this.y = spot.doorY;
    // 转轴在挂点上；钩子盖在笼子上面，不跟着晃
    this.body = box('body', this.node);
    this.icon = img(this.body, cageKey(skin, 0), this.w, this.h, 'icon');
    at(this.icon, 0, -(ART.h / 2 - ART.ring) * k);
    at(img(this.node, 'play/cage/hook', HOOK.w * k, HOOK.h * k, 'hook'), 0, (HOOK.at - HOOK.h / 2) * k);
  }

  /** 进度：收回几块。笼里的雏鸟跟着多一只 */
  set(done: number): void {
    const stage = chicksFor(done, this.total);
    if (stage === this.stage) return;
    const up = this.stage >= 0 && stage > this.stage;
    this.stage = stage;
    setImg(this.icon, cageKey(this.skin, stage), this.w, this.h);
    if (!up) return;
    fx.punch(this.icon, 1.18, 0.32);
    fx.sparkle(this.node, 0, -(ART.door - ART.ring) * this.k, 12, 110, hex('#FFE58A'), 34);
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
    const n = img(layer, cageKey(this.skin, 3), this.w, this.h, 'cageBig');
    const y0 = this.node.position.y - (ART.h / 2 - ART.ring) * this.k;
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
