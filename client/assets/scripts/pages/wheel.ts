// 宝箱抽奖页（docs/01、docs/09）。主页子页面，左上返回。
// 上面一张「能开出」奖品卡（金币、皮肤、三样道具，右上角概率）；中间一只大宝箱，右上角挂剩几次；下面保底进度
// 「再开 N 次必出皮肤」、主按钮（有次数「开箱」，没次数「金币开箱」）、一排次按钮：十连、看广告 +1。
// 开箱（约 1.6 秒）：光球被吸进宝箱 → 宝箱跟着一串越来越快的音一下一下鼓、越晃越大、光越来越亮 → 弹开：闪白、放射光、
// 冲击波、彩纸、屏幕震 → 奖品从箱子里升起来亮相 → 开奖弹窗。十连：十个奖品喷出来排成两排。
import { Color, Node, Sprite, Tween, Vec3, tween } from 'cc';
import { themeKey } from '../core/critters/theme';
import * as Wheel from '../core/meta/wheel';
import { Rng } from '../core/rng/rng';
import { App } from '../services/app';
import { buzz, sfx } from '../services/audio';
import { today } from '../services/clock';
import * as fx from '../ui/fx';
import { tr } from '../ui/i18n';
import { INK, at, box, button, COLOR, fit, fmt, img, lazyImg, opacity, progressBar, resizeSlice, setImg, slice, text, textWidth, twoLines } from '../ui/kit';
import { AdOffer, PrizeItem, adsOn, needCoins, rewardPopup, skillIcon, skillName, skinItem, watchAd } from '../ui/popups';
import { openPopup } from '../ui/popup';
import { loadFrames } from '../ui/res';
import { Screen } from '../ui/screen';
import { Scroller } from '../ui/scroll';
import { Page, headBottom, pageHead, ui } from '../ui/shell';

/** 一次抽奖结果 → 奖品格 */
export function spinItem(r: Wheel.SpinResult): PrizeItem {
  if (r.skin) return skinItem(r.skin);
  if (r.kind === 'coins') return { icon: 'icon/coin', amount: fmt(r.coins), name: tr('PRIZE_COINS') };
  return { icon: skillIcon(r.skill || 'slot'), amount: '×1', name: skillName(r.skill || 'slot') };
}

/** 这几次抽到的皮肤图先读上（平时不预读） */
async function loadSkins(list: readonly Wheel.SpinResult[]): Promise<void> {
  const keys = list.filter((r) => r.skin).map((r) => spinItem(r).icon);
  if (keys.length > 0) await loadFrames(keys).catch(() => undefined);
}

const CHEST = 'icon/chest_wheel';
const CHEST_OPEN = 'icon/chest_wheel_open';
const WARM = new Color(255, 232, 140, 255);
/** 光球里的皮肤：换成现在的房子 */
const SKIN = 'skin';
/** 奖品卡上的一排光球：[图标, 图标宽, 图标高] */
const SHOWCASE: [string, number, number][] = [
  ['icon/coin', 60, 60],
  [SKIN, 74, 62],
  ['icon/skill_clear', 60, 60],
  ['icon/skill_glove', 60, 60],
  ['icon/skill_slot', 60, 60],
];
/** 蓄力的 9 拍（秒），和 wheel_charge 音效里的 9 个音对齐（client/tools/audio/sfx.py） */
const BEATS = [0, 0.19, 0.35, 0.49, 0.61, 0.71, 0.8, 0.88, 0.95];

export class WheelPage extends Page {
  private root!: Node;
  private view: Node | null = null;
  private chest!: Node;
  private chestS = 420;
  private mid = 0;
  private rays!: Node;
  private glow!: Node;
  private orbs: Node[] = [];
  private busy = false;
  /** 第几次进这一页：开箱的图读得慢、回来时已经离开又进来了，旧的那次就不播、也不解开 busy（#47） */
  private visit = 0;
  /** 「看广告 +1」的曝光：打开到离开算一次 */
  private offer = new AdOffer('rv_wheel');

  /** 正开着箱：停了再重排 */
  override canRelayout(): boolean {
    return !this.busy;
  }

  build(root: Node): void {
    this.root = root;
    const bgH = Math.max(Screen.H, Screen.W * 1.5);
    lazyImg(root, 'bg/chapter_4', (bgH * 1024) / 1536, bgH);
  }

  override show(): void {
    this.visit++;
    this.busy = false;
    this.offer.end();
    this.render(true);
  }

  override hide(): void {
    this.offer.end();
  }

  override refresh(): void {
    if (!this.busy) this.render(false);
  }

  private render(enter: boolean): void {
    const s = App.save.data;
    const eco = App.config.eco;
    const day = today();
    const left = Wheel.spinsLeft(s, eco, day);
    this.view?.destroy();
    const v = box('view', this.root, Screen.W, Screen.H);
    this.view = v;
    // 标题行：左返回 · 中标题 · 右金币（微信小游戏里金币在下一行右上角，内容从 headBottom 往下）
    pageHead(v, tr('H_FEAT_WHEEL'), { coins: true });

    // 版式（docs/09「抽奖」，2026-12-02 重做）。自上而下：「能开出」奖品卡（右上角概率）→ 宝箱（右上角挂剩几次）→
    // 「再开 N 次必出皮肤」进度条 → 主按钮 → 次按钮一排。宝箱在奖品卡和进度条之间的空里居中
    const y2 = Screen.foot + 8 + 54;
    const btnY = y2 + 54 + 24 + 64;
    const hi = headBottom(true) - 8;
    const CW = Math.min(680, Screen.innerW - 40);
    const CH = 176;
    const cardY = hi - CH / 2;
    const pityY = btnY + 64 + 44;
    const top = cardY - CH / 2 - 24;
    const bottom = pityY + 66;
    const cs = Math.max(220, Math.min(480, (top - bottom) * 0.86));
    const mid = (top + bottom) / 2 - cs * 0.04;
    this.chestS = cs;
    this.mid = mid;

    // 奖品卡：白卡，左上「能开出」，右上概率，下面一排奖品（光球是 view 的子节点：开箱时直接被吸进宝箱）
    const card = slice(v, 'kit/panel_glass', CW, CH, 'prizes');
    at(card, 0, cardY);
    const cap = text(card, tr('WHEEL_PRIZES'), 28, { align: 'left' });
    at(cap.node, -CW / 2 + 28, CH / 2 - 34);
    fit(cap, CW - 200, 28, 20);
    const info = button(card, { color: 'blue', w: 120, h: 52, label: tr('UI_ODDS'), fontSize: 24, onTap: () => this.oddsPopup() });
    at(info.node, CW / 2 - 76, CH / 2 - 36);
    const OS = 96;
    const gap = Math.min(124, (CW - 40) / SHOWCASE.length);
    this.orbs = SHOWCASE.map(([icon, iw, ih], i) => {
      const b = img(v, 'skin/j_orb', OS, OS, 'prizeOrb');
      at(b, (i - (SHOWCASE.length - 1) / 2) * gap, cardY - 22);
      if (icon === SKIN) lazyImg(b, themeKey('top_castle'), iw, ih);
      else img(b, icon, iw, ih, 'icon');
      if (enter) fx.popIn(b, 0.1 + i * 0.05, 0.25);
      return b;
    });

    // 宝箱背后：暖色放射光慢慢转 + 一团呼吸的柔光
    this.rays = fx.rays(v, cs * 2.1);
    (this.rays.getComponent(Sprite) as Sprite).color = WARM;
    opacity(this.rays).opacity = 150;
    at(this.rays, 0, mid);
    this.glow = img(v, 'kit/fx_glow', cs * 1.7, cs * 1.7, 'glow');
    (this.glow.getComponent(Sprite) as Sprite).color = WARM;
    opacity(this.glow).opacity = 200;
    at(this.glow, 0, mid);
    fx.breathe(this.glow, 0.08, 2.2);
    // 宝箱图是箱底对齐的（开盖后盖子往上长），节点往上挪一点，箱体才在光的正中
    this.chest = img(v, CHEST, cs, cs, 'chest');
    at(this.chest, 0, mid + cs * 0.09);
    fx.bob(this.chest, 6, 2.6);
    if (left > 0) fx.wiggle(this.chest, 5, 2.2);
    // 剩几次：挂在宝箱右上角的红牌；没次数时不挂（主按钮上写着金币价）
    if (left > 0) {
      const tag = slice(v, 'kit/tag_red', 150, 60, 'left');
      at(tag, cs * 0.36, mid + cs * 0.42);
      const tl = text(tag, tr('H_SPINS_LEFT', left), 28);
      at(tl.node, 0, 3);
      fit(tl, 124, 28, 18);
      resizeSlice(tag, Math.max(150, textWidth(tl) + 44), 60);
      fx.breathe(tag, 0.05, 1.2);
    }
    // 星光：宝箱周围隔一会闪一颗
    const twinkle = () => {
      if (!v.isValid || !v.activeInHierarchy) return;
      if (!this.busy) {
        const a = Math.random() * Math.PI * 2;
        fx.sparkle(v, Math.cos(a) * cs * 0.55, mid + Math.sin(a) * cs * 0.45, 3, 46, WARM, 30);
      }
      fx.delay(v, 0.45 + Math.random() * 0.4, twinkle);
    };
    fx.delay(v, 0.6, twinkle);

    // 保底进度：最晚再开几次必出皮肤（和抽的时候同一个算法，core/meta/wheel.ts）
    const need = Wheel.untilPity(s, eco);
    const pl = text(v, need > 1 ? tr('WHEEL_PITY_LEFT', need) : tr('WHEEL_PITY_NOW'), 28);
    at(pl.node, 0, pityY + 30);
    fit(pl, CW - 40, 28, 20);
    const bar = progressBar(v, Math.min(460, CW - 80), 20, 'yellow');
    at(bar.node, 0, pityY - 10);
    bar.set(s.wheel.dry / eco.wheel.pityAfter);

    // 主按钮：有次数「开箱」，没次数「金币 1000 开箱」
    const main =
      left > 0
        ? button(v, { color: 'green', w: 520, h: 128, label: tr('H_SPIN'), fontSize: 56, onTap: () => this.open('spin') })
        : button(v, { color: 'green', w: 520, h: 128, icon: 'icon/coin', iconSize: 64, label: `${fmt(eco.wheel.coinCost)} ${tr('H_SPIN')}`, fontSize: 48, onTap: () => this.open('coins') });
    at(main.node, 0, btnY);
    fx.breathe(main.node, 0.03, 1.3);

    // 下一排（次按钮，两行字都在按钮里）：十连（金币价）· 看广告 +1（今日剩余）；拉不到广告时只剩十连、居中
    const BW = 250;
    const row: Node[] = [];
    const ten = button(v, { color: 'blue', w: BW, h: 108, onTap: () => this.ten() });
    twoLines(ten, tr('H_TEN_PULL'), `${fmt(eco.wheel.tenCost)}`, 'icon/coin');
    row.push(ten.node);
    // 看广告 +1：拉不到广告时不出现，剩下的居中排。今天的次数用完了按钮还在、变灰，不算曝光
    const adLeft = Wheel.adLeft(s, eco, day);
    if (adLeft > 0 ? this.offer.on() : adsOn()) {
      const ad = button(v, {
        color: 'yellow',
        w: BW,
        h: 108,
        onTap: async () => {
          if (Wheel.adLeft(App.save.data, eco, today()) <= 0) return;
          if (!(await watchAd('rv_wheel'))) return;
          Wheel.claimAd(App.save.data, eco, today());
          App.save.write();
          sfx('coin');
          ui.refresh();
        },
      });
      twoLines(ad, '+1', tr('ADS_LEFT', adLeft), null, 'kit/ic_video');
      row.push(ad.node);
      ad.setEnabled(adLeft > 0);
    }
    row.forEach((n, i) => at(n, (i - (row.length - 1) / 2) * (BW + 20), y2));
    if (enter) fx.popIn(this.chest, 0, 0.3);
  }

  /** 开一个：先晃宝箱，再出结果 */
  private open(pay: 'spin' | 'coins'): void {
    if (this.busy) return;
    const s = App.save.data;
    const eco = App.config.eco;
    if (pay === 'coins' && s.coins < eco.wheel.coinCost) {
      needCoins(eco.wheel.coinCost - s.coins, () => ui.refresh());
      return;
    }
    const r = Wheel.spin(s, eco, new Rng(Date.now() >>> 0), today(), pay);
    if (!r) return;
    this.run([r]);
  }

  private ten(): void {
    if (this.busy) return;
    const s = App.save.data;
    const eco = App.config.eco;
    if (s.coins < eco.wheel.tenCost) {
      needCoins(eco.wheel.tenCost - s.coins, () => ui.refresh());
      return;
    }
    const res = Wheel.tenPull(s, eco, new Rng(Date.now() >>> 0), today());
    if (res) this.run(res.results);
  }

  /** 开箱演出 → 奖品弹窗。皮肤：新的写「新皮肤」，重复的写换了多少金币 */
  private run(list: Wheel.SpinResult[]): void {
    App.save.write();
    this.busy = true;
    const visit = this.visit;
    // 奖励上面已经记进存档了；这里只管演出。离开过这一页的不播（重新进来的那一页有自己的宝箱和 busy）
    const here = (): boolean => this.node.isValid && visit === this.visit;
    void loadSkins(list).then(() => {
      if (!here()) return;
      const items = list.map(spinItem);
      const fresh = list.some((r) => r.skin?.isNew);
      this.shakeOpen(items, () => {
        if (!here()) return;
        rewardPopup(items, {
          title: fresh ? tr('SKIN_NEW') : list.length > 1 ? tr('TEN_REWARD') : undefined,
          coins: list.reduce((a, r) => a + r.coins, 0),
          onClose: () => {
            if (visit === this.visit) this.busy = false;
            ui.refresh();
          },
        });
      });
    });
  }

  /**
   * 各奖品的概率（付费能买金币，商店要求购买前看得到）：上下滑的一张表，金币每一档、每一个道具、每一档皮肤和档里的每一套；
   * 下面固定三行：保底、保底那一次（只在皮肤里抽，各档多少）、抽到已有的皮肤换金币。都用抽的时候同一份算法（core/meta/wheel.ts）
   */
  private oddsPopup(): void {
    const eco = App.config.eco;
    const odds = Wheel.odds(eco);
    const items = Wheel.itemOdds(eco, App.save.data.level);
    /** 一行：大行（金币档、「道具」、皮肤档）带底；小行是它下面具体的每一样 */
    const rows: { icon: string; name: string; percent: number; sub: boolean }[] = [];
    for (const o of odds) {
      if (o.kind === 'coins') rows.push({ icon: 'icon/coin', name: fmt(o.amount), percent: o.percent, sub: false });
      else if (o.kind === 'skill') rows.push({ icon: 'icon/skill_slot', name: tr('UI_BOOSTER'), percent: o.percent, sub: false });
      else rows.push({ icon: 'icon/gift', name: `${tr('SKIN_TITLE')} · ${tr(`UI_RARITY_${o.tier.toUpperCase()}`)}`, percent: o.percent, sub: false });
      if (o.kind === 'coins') continue;
      for (const it of items.filter((x) => x.kind === o.kind && x.tier === o.tier))
        rows.push({
          icon: it.kind === 'skill' ? skillIcon(it.id) : '',
          name: it.kind === 'skill' ? skillName(it.id) : tr(`SKIN_${it.id.toUpperCase()}`),
          percent: it.percent,
          sub: true,
        });
    }
    const ROW = 62;
    const SUB = 46;
    // 底下三行说明，每行最多折成两行
    const NOTES = 250;
    const full = rows.reduce((a, r) => a + (r.sub ? SUB : ROW), 0);
    const h = Math.min(Screen.H - 240, 70 + full + NOTES);
    const viewH = h - 70 - NOTES;
    const p = openPopup({ w: 600, h, title: tr('UI_ODDS') });
    const list = new Scroller(p.body, 540, viewH);
    at(list.node, 0, h / 2 - 54 - viewH / 2);
    /** 小数位：1% 以上两位，以下三位（最稀有的单套在 0.01% 左右） */
    const pct = (v: number): string => `${Number(v.toFixed(v >= 1 ? 2 : 3))}%`;
    let y = 0;
    for (const r of rows) {
      const rh = r.sub ? SUB : ROW;
      const row = r.sub ? box('item', list.content, 520, rh) : slice(list.content, 'kit/row', 520, rh - 8, 'kind');
      at(row, 0, y - rh / 2);
      y -= rh;
      if (r.icon) at(img(row, r.icon, r.sub ? 32 : 42, r.sub ? 32 : 42, 'icon'), r.sub ? -178 : -224, 0);
      const l = text(row, r.name, r.sub ? 24 : 28, { align: 'left', color: r.sub ? INK.sub : undefined });
      at(l.node, r.sub ? -150 : -190, 0);
      fit(l, r.sub ? 250 : 290, r.sub ? 24 : 28, 18);
      const v = text(row, pct(r.percent), r.sub ? 24 : 28, { align: 'right', color: r.sub ? INK.sub : undefined });
      at(v.node, 240, 0);
    }
    list.setContentHeight(full);
    const pityOdds = Wheel.pityOdds(eco)
      .map((o) => `${tr(`UI_RARITY_${o.tier.toUpperCase()}`)} ${pct(o.percent)}`)
      .join(' · ');
    const lines = [tr('UI_PITY', eco.wheel.pityAfter), tr('UI_PITY_ODDS', pityOdds), tr('UI_DUPE_RULE')];
    lines.forEach((line, i) => {
      const tip = text(p.body, line, 24, { width: 520 });
      at(tip.node, 0, -h / 2 + 60 + (lines.length - 1 - i) * 76);
    });
  }

  /** 开箱演出：吸光球 → 蓄力（9 拍，越来越快）→ 弹开 → 奖品升起亮相 → done（接翻卡、开奖弹窗） */
  private shakeOpen(items: PrizeItem[], done: () => void): void {
    const c = this.chest;
    const v = this.view as Node;
    const cs = this.chestS;
    const mid = this.mid;
    Tween.stopAllByTarget(c);
    c.angle = 0;
    at(c, 0, mid + cs * 0.09);
    sfx('charge');
    // 光球依次被吸进宝箱
    this.orbs.forEach((b, i) => {
      Tween.stopAllByTarget(b);
      fx.delay(v, i * 0.05, () => {
        if (!b.isValid) return;
        fx.flyArc(b, 0, mid, 0.3, 60, 'quadIn', () => b.destroy(), 0.15);
      });
    });
    // 蓄力：每一拍宝箱鼓一下、歪向另一边，一拍比一拍大；背后的光越来越亮，放射光越转越快
    Tween.stopAllByTarget(this.rays);
    tween(this.rays).by(1.05, { angle: -520 }, { easing: 'quadIn' }).start();
    tween(opacity(this.rays)).to(1.0, { opacity: 255 }).start();
    Tween.stopAllByTarget(this.glow);
    tween(this.glow).to(1.0, { scale: new Vec3(1.35, 1.35, 1) }, { easing: 'quadIn' }).start();
    BEATS.forEach((t, k) => {
      fx.delay(v, t, () => {
        if (!c.isValid) return;
        const s1 = 1 + 0.03 * (k + 1);
        const rest = 1 + 0.012 * (k + 1);
        Tween.stopAllByTarget(c);
        c.setScale(s1 + 0.06, s1 - 0.05, 1);
        c.angle = (k % 2 === 0 ? 1 : -1) * (3 + k * 1.3);
        tween(c).to(0.07, { scale: new Vec3(rest, rest, 1) }, { easing: 'quadOut' }).start();
        fx.ring(v, 0, mid, cs * 0.5, cs * (0.9 + k * 0.06), WARM, 0.3);
        buzz(k >= 6 ? 'medium' : 'light');
      });
    });
    // 弹开
    fx.delay(v, 1.05, () => {
      if (!c.isValid) return;
      const half = Screen.W / 2;
      Tween.stopAllByTarget(c);
      c.angle = 0;
      setImg(c, CHEST_OPEN, cs, cs);
      c.setScale(1.45, 1.2, 1);
      tween(c).to(0.3, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
      fx.flash(this.root, Screen.W, Screen.H, 190);
      fx.rayBurst(v, 0, mid, Math.hypot(Screen.W, Screen.H) * 1.2, WARM, 0.7, 220);
      fx.ring(v, 0, mid, 160, Screen.H * 1.1, WARM, 0.55);
      fx.ring(v, 0, mid, 120, 700, COLOR.white, 0.4);
      fx.sparkle(v, 0, mid + cs * 0.1, 24, cs * 0.8, COLOR.yellow, 50);
      fx.cannon(v, -half - 10, mid - cs * 0.6, 62, 36, 1000);
      fx.cannon(v, half + 10, mid - cs * 0.6, 118, 36, 1000);
      fx.trauma(v, 0.6, 18);
      sfx('chest');
      buzz('heavy');
      Tween.stopAllByTarget(this.rays);
      tween(this.rays).repeatForever(tween(this.rays).by(6, { angle: -360 })).start();
      this.emerge(items, v, mid, cs);
    });
    fx.delay(v, 1.05 + (items.length > 1 ? 1.25 : 0.85), done);
  }

  /** 奖品从箱口升起来：一个就放大停在宝箱上方；十连就喷出来排成两排 */
  private emerge(items: PrizeItem[], v: Node, mid: number, cs: number): void {
    const many = items.length > 1;
    const cols = 5;
    items.forEach((it, i) => {
      const s0 = many ? 104 : 200;
      const n = box('prize', v, s0, s0);
      img(n, it.icon, s0, s0 * (it.ar ?? 1), 'icon');
      at(n, 0, mid + cs * 0.14);
      n.setScale(0.15, 0.15, 1);
      const tx = many ? ((i % cols) - (cols - 1) / 2) * 128 : 0;
      const ty = many ? mid + cs * 0.62 + (1 - Math.floor(i / cols)) * 124 : mid + cs * 0.62;
      fx.delay(v, many ? i * 0.06 : 0.05, () => {
        if (!n.isValid) return;
        if (many) sfx('coin', 0, 0.7);
        fx.flyArc(n, tx, ty, many ? 0.34 : 0.3, many ? 90 : 30, 'quadOut', () => {
          if (!n.isValid) return;
          fx.glowPop(v, tx, ty, s0 * 2.2, WARM, 0.4, 230);
          fx.sparkle(v, tx, ty, many ? 5 : 12, s0 * 0.9, COLOR.yellow, many ? 26 : 40);
          n.setScale(1.25, 1.25, 1);
          tween(n).to(0.2, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        }, 1.05);
      });
    });
  }
}
