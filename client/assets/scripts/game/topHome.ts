// 上面的家（docs/ux/top-home.md）：顶部正中、站在背景的草坡线上，小家伙带着方块从它的入口飞进去。
// 画在背景上面、模型后面。没有进度、数字；有小家伙进门轻轻一弹，过关时蹦两下。图、入口、脚底的坐标在 theme.json。
import { Node, Tween, Vec3, tween } from 'cc';
import { ThemeConfig, themeKey } from '../core/critters/theme';
import { App } from '../services/app';
import * as fx from '../ui/fx';
import * as Skins from '../core/meta/skins';
import { at, box, hex, img, lazyImg } from '../ui/kit';
import { hasFrame } from '../ui/res';
import { Screen } from '../ui/screen';

/** 离刘海、屏幕顶多远 */
const UNDER_NOTCH = 4;
const UNDER_TOP = 14;
/** 比它矮的屏跟着缩一点（设计单位），最小缩到几成 */
const FULL_H = 1500;
const MIN_K = 0.85;

/** 这一屏上面的家在哪：画多大、图的中心、入口（小家伙的终点）、脚底 */
export interface TopSpot {
  w: number;
  h: number;
  y: number;
  entryX: number;
  entryY: number;
  foot: number;
}

export function topSpot(): TopSpot {
  const t = App.config.theme.top;
  const w = Math.round(t.show * Math.max(MIN_K, Math.min(1, Screen.H / FULL_H)));
  const h = (w * t.h) / t.w;
  const y = Screen.H / 2 - Math.max(Screen.notchTop + UNDER_NOTCH, UNDER_TOP) - h / 2;
  return { w, h, y, entryX: (t.entry[0] - 0.5) * w, entryY: y + (0.5 - t.entry[1]) * h, foot: y + (0.5 - t.foot) * h };
}

/** 上面的家现在用哪张图（皮肤，core/meta/skins.ts） */
export function topKey(): string {
  return themeKey(Skins.current(App.save.data, App.config.eco, 'house')?.image ?? App.config.theme.top.image);
}

/** 排队的方块现在用哪张图（皮肤） */
export function blockKey(): string {
  return themeKey(Skins.current(App.save.data, App.config.eco, 'block')?.image ?? App.config.theme.home.image);
}

/** 上面的家的图（弹窗、结算里也用）：宽 w */
export function topHomeImg(parent: Node, w: number, name = 'topHome'): Node {
  const t: ThemeConfig['top'] = App.config.theme.top;
  const key = topKey();
  if (hasFrame(key)) return img(parent, key, w, (w * t.h) / t.w, name);
  const n = lazyImg(parent, key, w, (w * t.h) / t.w);
  n.name = name;
  return n;
}

export class TopHome {
  readonly node: Node;
  /** 入口（屏幕坐标）：小家伙回来的终点 */
  readonly x: number;
  readonly y: number;
  private readonly body: Node;
  private last = -1;
  private t = 0;

  constructor(
    parent: Node,
    private readonly spot: TopSpot,
    private readonly gap: number,
  ) {
    this.x = spot.entryX;
    this.y = spot.entryY;
    this.node = box('topHome', parent);
    at(this.node, 0, spot.foot);
    // 脚底是轴：弹的时候脚不动
    this.body = box('body', this.node);
    at(topHomeImg(this.body, spot.w, 'icon'), 0, spot.y - spot.foot);
  }

  update(dt: number): void {
    this.t += dt;
  }

  /** 一只进门：轻轻一弹（不密） */
  bounce(): void {
    if (this.last >= 0 && this.t - this.last < this.gap) return;
    this.last = this.t;
    Tween.stopAllByTarget(this.body);
    this.body.setScale(1, 1, 1);
    tween(this.body)
      .to(0.07, { scale: new Vec3(1.035, 0.965, 1) }, { easing: 'quadOut' })
      .to(0.16, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' })
      .start();
  }

  /** 过关：蹦两下，门口撒一把亮片 */
  cheer(layer: Node): void {
    Tween.stopAllByTarget(this.body);
    tween(this.body)
      .to(0.1, { scale: new Vec3(1.12, 0.88, 1) }, { easing: 'quadOut' })
      .to(0.14, { scale: new Vec3(0.94, 1.08, 1) }, { easing: 'quadOut' })
      .to(0.12, { scale: new Vec3(1.06, 0.95, 1) }, { easing: 'quadInOut' })
      .to(0.18, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' })
      .start();
    fx.sparkle(layer, this.x, this.y, 18, 150, hex('#FFE58A'), 38);
  }

  /** 屏幕上它占到哪（顶上的牌子让开它） */
  get half(): number {
    return this.spot.w / 2;
  }
}
