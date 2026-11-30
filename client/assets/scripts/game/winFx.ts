// 连击的画面（底座，docs/09）：连击计、四边光框、放射光、往上冒的光点、升档夸奖、过关庆祝。玩法只管在命中时调 hit()。
import { Color, Node, Sprite, Tween, UITransform, Vec3, tween } from 'cc';
import type { HitResult } from '../core/meta/combo';
import { App } from '../services/app';
import { buzz, sfx } from '../services/audio';
import * as fx from '../ui/fx';
import { language, tr } from '../ui/i18n';
import { COLOR, artNumber, at, box, fxImg, img, opacity, recycleFx, text } from '../ui/kit';
import { Screen } from '../ui/screen';

/** 连击四档的颜色（蓝、金、红、紫） */
const COMBO_COLORS = [new Color(110, 215, 255), new Color(255, 214, 64), new Color(255, 110, 80), new Color(214, 130, 255)];
/** 升档夸奖词的字色 */
const PRAISE_FILL = [new Color(150, 240, 255), new Color(255, 222, 70), new Color(255, 150, 120), new Color(235, 170, 255)];
/** 连击「满屏」的强度，按档位：四边光框亮度、放射光亮度和转一圈的秒数、每秒冒几个光点 */
const FEVER = [
  { frame: 150, rays: 60, turn: 16, rise: 6 },
  { frame: 180, rays: 85, turn: 11, rise: 10 },
  { frame: 210, rays: 110, turn: 8, rise: 14 },
  { frame: 240, rays: 135, turn: 5.5, rise: 18 },
];
const PRAISE_TAG = 9202;

export interface ComboGeom {
  /** 连击计的高度、场地上下沿、命中的地方（枝头）多高 */
  comboY: number;
  fieldTop: number;
  fieldBottom: number;
  hitY: number;
}

export class ComboFx {
  private readonly row: Node;
  private readonly badge: Node;
  private readonly num: Node;
  private readonly word: Node;
  private wordW = 78;
  private readonly frame: Node;
  private readonly rays: Node;
  private frameHi = 0;
  private tier = -1;
  private color = COLOR.white;
  private riseT = 0;
  private breaking = false;
  private praiseNode: Node | null = null;

  constructor(
    private readonly under: Node,
    private readonly stage: Node,
    private readonly fly: Node,
    private readonly g: ComboGeom,
  ) {
    this.row = box('combo', fly, 420, 120);
    at(this.row, 0, g.comboY);
    this.badge = box('badge', this.row, 420, 120);
    // 「连击」：中文用艺术字图，其它语言用字
    if (language() === 'zh_CN') {
      this.word = img(this.badge, 'skin/j_combo_word', 150, 123, 'word');
      (this.word.getComponent(UITransform) as UITransform).setAnchorPoint(0, 0.5);
      this.wordW = 150;
    } else {
      const word = text(this.badge, tr('UI_COMBO_WORD'), 44, { align: 'left' });
      word.updateRenderData(true);
      this.word = word.node;
      this.wordW = (word.node.getComponent(UITransform) as UITransform).width;
    }
    this.num = box('num', this.badge);
    this.row.active = false;
    // 连击光框（四边柔光）和放射光（垫在玩法后面）
    this.frame = box('frame', under, Screen.W, Screen.H);
    for (const sx of [-1, 1]) at(img(this.frame, 'kit/fx_glow', 300, Screen.H * 1.2, 'side'), (sx * Screen.W) / 2, 0);
    for (const sy of [-1, 1]) at(img(this.frame, 'kit/fx_glow', Screen.W * 1.2, 280, 'cap'), 0, (sy * Screen.H) / 2);
    opacity(this.frame).opacity = 0;
    const raysS = Math.hypot(Screen.W, Screen.H) * 1.15;
    this.rays = img(under, 'kit/fx_rays', raysS, raysS, 'rays');
    at(this.rays, 0, (g.fieldTop + g.fieldBottom) / 2);
    opacity(this.rays).opacity = 0;
  }

  /** 连击计亮着（没在断的那一下里） */
  get showing(): boolean {
    return this.row.active && !this.breaking;
  }

  /** 命中一次：r 是 Combo.hit 的结果，x 是命中的地方 */
  hit(r: HitResult, x: number): void {
    const eco = App.config.eco;
    if (r.tier >= 0) sfx('hit', r.count - eco.combo.startAt);
    if (r.count >= 2) buzz('light');
    if (r.tier < 0) {
      this.row.active = false;
      if (r.count >= 2) this.pop(`×${r.count}`, 30 + r.count * 4);
      return;
    }
    const col = COMBO_COLORS[r.tier] ?? COLOR.white;
    const was = this.showing;
    this.breaking = false;
    this.row.active = true;
    const dw = artNumber(this.num, `×${r.count}`, 88, 'left');
    const groupW = this.wordW + 16 + dw;
    at(this.word, -groupW / 2, 0);
    at(this.num, -groupW / 2 + this.wordW + 16, 0);
    if (r.coins > 0) {
      const cl = text(null, `+${r.coins}`, 28, { color: COLOR.yellow });
      at(img(cl.node, 'icon/coin', 28, 28, 'coin'), -34, 0);
      fx.floatUp(this.fly, cl.node, groupW / 2 + 50, this.g.comboY - 10, 26, 0.6);
    }
    if (!was) {
      Tween.stopAllByTarget(this.row);
      Tween.stopAllByTarget(opacity(this.row));
      at(this.row, 0, this.g.comboY);
      opacity(this.row).opacity = 255;
      fx.popIn(this.row, 0, 0.25);
    }
    // 数字砸下来：放大 2 倍、略歪，回弹到正
    const ln = this.num;
    Tween.stopAllByTarget(ln);
    ln.setScale(2, 2, 1);
    ln.angle = (Math.random() - 0.5) * 8;
    tween(ln).to(0.26, { scale: new Vec3(1, 1, 1), angle: 0 }, { easing: 'backOut' }).start();
    const bd = this.badge;
    Tween.stopAllByTarget(bd);
    bd.setScale(1.14, 1.14, 1);
    tween(bd).to(0.16, { scale: new Vec3(1, 1, 1) }, { easing: 'quadOut' }).start();
    fx.sparkle(this.fly, 0, this.g.comboY, 6 + Math.min(r.count, 10), 110, col, 28);
    fx.glowPop(this.under, x, this.g.hitY, 300 + r.tier * 40, col, 0.3, 240);
    fx.ring(this.under, x, this.g.hitY, 80, 280 + r.tier * 40, col);
    fx.punch(this.stage, 1.008 + r.tier * 0.004);
    this.fever(r.tier, col);
    this.pulse();
    if (r.tier_up) this.praise(tr(eco.combo.tiers[r.tier].key), r.tier, col);
  }

  private pop(s: string, size0: number): void {
    const n = box('pop', null);
    artNumber(n, s, size0);
    n.angle = (Math.random() - 0.5) * 14;
    fx.floatUp(this.fly, n, 0, this.g.comboY - 6, 24, 0.5);
  }

  /** 连击满屏的常驻部分：四边光框、放射光、光点，随档位换色；tier < 0 全部收掉 */
  private fever(tier: number, col: Color): void {
    if (tier === this.tier) return;
    this.tier = tier;
    this.color = col;
    const fop = opacity(this.frame);
    const rop = opacity(this.rays);
    Tween.stopAllByTarget(fop);
    Tween.stopAllByTarget(rop);
    if (tier < 0) {
      this.frameHi = 0;
      tween(fop).to(0.3, { opacity: 0 }).start();
      tween(rop).to(0.4, { opacity: 0 }).start();
      return;
    }
    const f = FEVER[Math.min(tier, FEVER.length - 1)];
    for (const g of this.frame.children) (g.getComponent(Sprite) as Sprite).color = col;
    (this.rays.getComponent(Sprite) as Sprite).color = col;
    this.frameHi = f.frame;
    this.breathe();
    tween(rop).to(0.4, { opacity: f.rays }).start();
    Tween.stopAllByTarget(this.rays);
    tween(this.rays).repeatForever(tween(this.rays).by(f.turn, { angle: -360 })).start();
  }

  private breathe(): void {
    const op = opacity(this.frame);
    const hi = this.frameHi;
    const period = 1.1 - Math.max(0, this.tier) * 0.18;
    tween(op)
      .to(0.2, { opacity: hi })
      .call(() => {
        tween(op)
          .repeatForever(tween(op).to(period / 2, { opacity: Math.round(hi * 0.6) }).to(period / 2, { opacity: hi }))
          .start();
      })
      .start();
  }

  private pulse(): void {
    if (this.frameHi <= 0) return;
    const op = opacity(this.frame);
    Tween.stopAllByTarget(op);
    op.opacity = 255;
    this.breathe();
  }

  update(dt: number): void {
    if (this.tier < 0) return;
    this.riseT += dt * FEVER[Math.min(this.tier, FEVER.length - 1)].rise;
    while (this.riseT >= 1) {
      this.riseT -= 1;
      this.rise();
    }
  }

  private rise(): void {
    const tier = Math.max(0, this.tier);
    const s0 = 22 + Math.random() * 30;
    const n = fxImg(this.under, 'kit/fx_spark', s0, s0, 'rise');
    (n.getComponent(Sprite) as Sprite).color = this.color;
    const x = (Math.random() - 0.5) * Screen.W;
    const y0 = Screen.bottom - 30;
    const y1 = Screen.bottom + Screen.H * (0.55 + Math.random() * 0.5);
    const dur = (1.5 + Math.random() * 0.9) * (1 - tier * 0.1);
    at(n, x, y0);
    const op = opacity(n);
    op.opacity = 235;
    tween(n)
      .to(dur, { position: new Vec3(x + (Math.random() - 0.5) * 90, y1, 0), angle: 200 }, { easing: 'quadOut' })
      .call(() => recycleFx(n))
      .start();
    tween(op).delay(dur * 0.55).to(dur * 0.45, { opacity: 0 }).start();
  }

  private boom(x: number, y: number, col: Color, loud = true, layer: Node = this.fly): void {
    fx.glowPop(layer, x, y, 380, col, 0.3);
    fx.ring(layer, x, y, 60, 420, col);
    fx.ring(layer, x, y, 30, 240, COLOR.white);
    fx.sparkle(layer, x, y, 26, 280, col, 52);
    fx.sparkle(layer, x, y, 12, 140, COLOR.white, 30);
    if (loud) sfx('firework');
  }

  /** 连击升档：夸奖词砸下来（中文用艺术字图），整屏闪、放射光、冲击波、屏幕震、彩纸；高档再放烟花 */
  private praise(word: string, tier: number, col: Color): void {
    const y = (this.g.fieldTop + this.g.fieldBottom) / 2;
    if (this.praiseNode?.isValid) this.praiseNode.destroy();
    const meter = opacity(this.badge);
    Tween.stopAllByTag(PRAISE_TAG, meter);
    tween(meter).tag(PRAISE_TAG).to(0.08, { opacity: 0 }).delay(1.05).to(0.2, { opacity: 255 }).start();
    const holder = box('praise', this.fly, 420, 200);
    this.praiseNode = holder;
    at(holder, 0, y);
    const glow = img(holder, 'kit/fx_glow', 380, 200, 'glow');
    (glow.getComponent(Sprite) as Sprite).color = col;
    glow.setScale(0.3, 0.3, 1);
    tween(glow).to(0.22, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
    const star = img(holder, 'skin/j_burst', 190, 204, 'burst');
    star.setScale(0.2, 0.2, 1);
    tween(star).to(0.2, { scale: new Vec3(1.1, 1.1, 1) }, { easing: 'quadOut' }).to(0.12, { scale: new Vec3(1, 1, 1) }).start();
    tween(star).by(1.4, { angle: -50 }).start();
    const ww = 290;
    const node =
      language() === 'zh_CN'
        ? img(holder, `skin/j_praise_${tier + 1}`, ww, (ww * (tier === 2 ? 341 : 381)) / 660, 'word')
        : text(holder, word, 68, { color: PRAISE_FILL[tier] ?? COLOR.white, outline: COLOR.navy, outlineWidth: 6 }).node;
    at(node, 0, 6);
    node.setScale(2.4, 2.4, 1);
    node.angle = -8;
    const lop = opacity(node);
    lop.opacity = 0;
    tween(lop).to(0.08, { opacity: 255 }).start();
    tween(node)
      .to(0.15, { scale: new Vec3(0.9, 0.9, 1), angle: 0 }, { easing: 'quadIn' })
      .call(() => this.impact(y, tier, col))
      .to(0.14, { scale: new Vec3(1.06, 1.06, 1) }, { easing: 'quadOut' })
      .to(0.1, { scale: new Vec3(1, 1, 1) })
      .start();
    // 停一下，缩小飞进连击计
    fx.delay(this.fly, 0.9, () => {
      if (!holder.isValid) return;
      fx.flyArc(
        holder,
        0,
        this.g.comboY,
        0.3,
        40,
        'quadIn',
        () => {
          if (holder.isValid) holder.destroy();
          if (!this.row.active) return;
          const bd = this.badge;
          Tween.stopAllByTarget(bd);
          bd.setScale(1.3, 1.3, 1);
          tween(bd).to(0.22, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
          fx.sparkle(this.fly, 0, this.g.comboY, 12, 140, col, 32);
        },
        0.15,
      );
      tween(opacity(holder)).delay(0.14).to(0.16, { opacity: 0 }).start();
    });
    sfx('tier', tier + 1);
  }

  private impact(y: number, tier: number, col: Color): void {
    const half = Screen.W / 2;
    const reach = Math.hypot(Screen.W, Screen.H);
    buzz(tier >= 2 ? 'heavy' : 'medium');
    fx.trauma(this.stage, 0.5 + tier * 0.12, 20);
    fx.flash(this.under, Screen.W, Screen.H, 90 + tier * 25, col);
    fx.rayBurst(this.under, 0, y, reach * 1.2, col, 0.6, 190);
    fx.ring(this.under, 0, y, 140, reach * 1.1, col, 0.55);
    fx.ring(this.under, 0, y, 100, 620, COLOR.white, 0.4);
    fx.sparkle(this.under, 0, y, 18 + tier * 4, 340, col, 44);
    const n = 16 + tier * 10;
    fx.cannon(this.under, -half - 10, this.g.fieldBottom - 20, 66, n, 900 + tier * 110);
    fx.cannon(this.under, half + 10, this.g.fieldBottom - 20, 114, n, 900 + tier * 110);
    const mid = (this.g.fieldTop + this.g.fieldBottom) / 2;
    const span = (this.g.fieldTop - this.g.fieldBottom) / 2;
    for (let i = 0; i < (tier >= 3 ? 5 : tier >= 2 ? 3 : 0); i++) {
      fx.delay(this.under, 0.12 + i * 0.14, () => {
        this.boom((Math.random() - 0.5) * (Screen.W - 160), mid + (Math.random() - 0.5) * span * 1.4, COMBO_COLORS[(tier + i) % COMBO_COLORS.length], i % 2 === 0, this.under);
      });
    }
  }

  /** 过关庆祝：闪白、放射光、震屏、两角喷彩纸、三发烟花；连击计和满屏收掉。整个过关只有这一下是大场面，结算页只有小动作（docs/09 第 8 节） */
  celebrate(): void {
    this.row.active = false;
    this.fever(-1, COLOR.white);
    const mid = (this.g.fieldTop + this.g.fieldBottom) / 2;
    const half = Screen.W / 2;
    fx.flash(this.fly, Screen.W, Screen.H, 140);
    fx.rayBurst(this.under, 0, mid, Math.hypot(Screen.W, Screen.H) * 1.2, COLOR.yellow, 0.8, 190);
    fx.trauma(this.stage, 0.4, 14);
    fx.cannon(this.fly, -half - 10, this.g.fieldBottom - 20, 68, 60, 1250);
    fx.cannon(this.fly, half + 10, this.g.fieldBottom - 20, 112, 60, 1250);
    const cols = [new Color(255, 214, 64), new Color(110, 215, 255), new Color(255, 120, 200)];
    [[-160, mid + 190], [170, mid + 40], [-30, mid - 150]].forEach(([x, y], i) => {
      fx.delay(this.fly, 0.1 + i * 0.22, () => {
        this.boom(x, y, cols[i]);
        buzz('light');
      });
    });
    buzz('heavy');
  }

  /** 断连：数字变灰，整块抖一下往下掉、淡出 */
  miss(): void {
    const had = this.showing;
    this.fever(-1, COLOR.white);
    if (!had) return;
    this.breaking = true;
    for (const g of this.num.children) {
      const sp = g.getComponent(Sprite);
      if (sp) sp.grayscale = true;
    }
    const row = this.row;
    Tween.stopAllByTarget(row);
    const y = this.g.comboY;
    tween(row)
      .to(0.05, { position: new Vec3(-6, y, 0) })
      .to(0.05, { position: new Vec3(6, y, 0) })
      .to(0.05, { position: new Vec3(0, y, 0) })
      .to(0.25, { position: new Vec3(0, y - 24, 0) }, { easing: 'quadIn' })
      .call(() => {
        this.breaking = false;
        row.active = false;
        at(row, 0, y);
        opacity(row).opacity = 255;
      })
      .start();
    const op = opacity(row);
    Tween.stopAllByTarget(op);
    tween(op).delay(0.15).to(0.25, { opacity: 0 }).start();
  }
}
