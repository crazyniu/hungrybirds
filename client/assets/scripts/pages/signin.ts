// 七日签到弹窗（docs/01 4.6、docs/09「签到」）：7 天都是金币，连续到第 3、5、7 天另送抽奖，断了从第 1 天重来；
// 「领取」或「看广告双倍领取」（金币翻倍）；先领后看广告也能翻倍，每天一次。
import { Node, Sprite, tween } from 'cc';
import * as SignIn from '../core/meta/signIn';
import { App } from '../services/app';
import { today } from '../services/clock';
import * as fx from '../ui/fx';
import { tr } from '../ui/i18n';
import { Btn, INK, at, button, fit, fmt, hex, img, opacity, progressBar, slice, text, textWidth } from '../ui/kit';
import { openPopup, popupCount } from '../ui/popup';
import { AdOffer, PrizeItem, rewardPopup, watchAd } from '../ui/popups';
import { ui } from '../ui/shell';

function items(r: SignIn.SignInResult): PrizeItem[] {
  const out: PrizeItem[] = [{ icon: 'icon/coin', amount: fmt(r.coins), name: tr('PRIZE_COINS') }];
  if (r.wheel) out.push({ icon: CHEST, amount: `×${r.wheel}`, name: tr('H_FEAT_WHEEL') });
  return out;
}

/** 自动弹过签到的那一天（每天只自动弹一次；关掉没领的，从主页入口再领） */
let autoDay = 0;

/** 打开游戏（或隔天切回来）停在主页、今天还没签到：自动弹一次（docs/01 第 4.6 节）。机器人代打不弹；有别的弹窗开着就不抢，下次回主页再说 */
export function autoSignIn(): void {
  if (App.flags.autoplay || ui.currentName !== 'home' || popupCount() > 0) return;
  const day = today();
  if (autoDay === day || !App.featureOpen('signin') || !SignIn.canClaim(App.save.data, day)) return;
  autoDay = day;
  signInPopup(() => ui.refresh());
}

/** 换成了云端的存档（弹窗跟着关了）：新存档今天没签的话再弹一次 */
export function resetAutoSignIn(): void {
  autoDay = 0;
}

/** 七天进度：圆点的颜色 */
const TODAY = hex('#FFC12E');
const LATER = hex('#E1F5F5');
/** 送抽奖的那几天、第 7 天的大奖用宝箱图（和抽奖页的宝箱是同一样东西） */
const CHEST = 'icon/chest_wheel';

/**
 * 版式（docs/09「签到」，2026-12-02 重做）：上面一张大卡只讲今天领什么（没签：金色卡、第几天、金币和宝箱；签过了：浅色卡、明天领什么）；
 * 中间一条七天进度，签过的是小绿点里一个白勾，今天的金点放大、呼吸，以后的浅色；第 3、5、7 天顶上挂一个小宝箱；下面一句连续签到的规则；最下面按钮
 */
export function signInPopup(changed: () => void): void {
  const s = App.save.data;
  const eco = App.config.eco;
  const days = eco.signInDays;
  const H = 740;
  // 「看广告领双倍」的曝光：弹窗打开到关掉算一次（领取后恭喜获得里的那个双倍按钮是同一次，不另记）
  const offer = new AdOffer('rv_signin_double');
  const p = openPopup({ w: 680, h: H, title: tr('UI_SIGNIN'), onClose: () => offer.end() });
  // 弹窗按打开那天画；开着过了零点就按新的一天重开（不然显示第 7 天、点了按第 1 天算，「明天再来」也一直灰着，#47）
  const openDay = today();
  const can = SignIn.canClaim(s, openDay);
  const next = SignIn.nextIndex(s, eco, openDay);
  const reopen = (): void => {
    p.close();
    signInPopup(changed);
  };
  tween(p.root)
    .repeatForever(
      tween(p.root)
        .delay(1)
        .call(() => {
          if (!claimed && !watching && today() !== openDay) reopen();
        }),
    )
    .start();
  const claimedThisRound = can ? next : next === 0 ? days.length : next;
  // 今天能领：卡上是今天的；领过了：卡上是明天的（满 7 天明天从第 1 天来）
  const show = can ? next : claimedThisRound % days.length;
  const d = days[show];

  // 大卡
  const card = slice(p.body, can ? 'kit/cell_gold' : 'kit/row', 600, 250, 'today');
  at(card, 0, 205);
  // 今天能领：金币背后一圈慢慢转的光
  const rays = can ? fx.rays(card, 330) : null;
  if (rays) opacity(rays).opacity = 90;
  const head = text(card, can ? `${tr('UI_SIGNIN_DAY', show + 1)} · ${tr('SIGNIN_TODAY')}` : tr('SIGNIN_NEXT'), 30);
  at(head.node, 0, 88);
  fit(head, 540, 30, 20);
  // 金币 + 数目（+ 宝箱 ×N）排成一行，整行居中
  const coin = img(card, 'icon/coin', 116, 116, 'coin');
  const amt = text(card, fmt(d.coins), 60, { align: 'left' });
  const parts: [Node, number][] = [
    [coin, 116],
    [amt.node, textWidth(amt)],
  ];
  if (d.wheel) {
    parts.push([img(card, CHEST, 120, 120, 'chest'), 120]);
    const k = text(card, `×${d.wheel}`, 44, { align: 'left' });
    parts.push([k.node, textWidth(k)]);
  }
  const GAP = 14;
  const total = parts.reduce((a, [, w]) => a + w, 0) + GAP * (parts.length - 1) + (d.wheel ? 30 : 0);
  let x = -total / 2;
  parts.forEach(([n, w], i) => {
    if (i === 2) x += 30;
    const left = n === amt.node || i === 3;
    at(n, left ? x : x + w / 2, -16);
    x += w + GAP;
  });
  if (rays) at(rays, coin.position.x, -10);
  if (can) fx.breathe(coin, 0.06, 1.2);
  else opacity(card).opacity = 210;

  // 七天进度
  const STEP = 86;
  const x0 = -STEP * 3;
  const TY = 0;
  const bar = progressBar(p.body, STEP * 6, 14, 'green');
  at(bar.node, 0, TY);
  bar.set(claimedThisRound <= 1 ? 0 : (claimedThisRound - 1) / 6);
  days.forEach((day, i) => {
    const x = x0 + i * STEP;
    const done = i < claimedThisRound;
    const isToday = can && i === next;
    const big = i === days.length - 1;
    const r = big ? 84 : 70;
    // 签过的：绿底白勾的小圆点本身（ic_check 就是这样一张图）；没签的：浅色 / 金色圆点里放金币，第 7 天放宝箱
    const dot = img(p.body, done ? 'kit/ic_check' : 'kit/circle_white', r, r, `day${i}`);
    if (!done) {
      (dot.getComponent(Sprite) as Sprite).color = isToday ? TODAY : LATER;
      img(dot, big ? CHEST : 'icon/coin', big ? 66 : 44, big ? 66 : 44, 'icon');
    }
    at(dot, x, TY);
    if (isToday) {
      dot.setScale(1.15, 1.15, 1);
      fx.breathe(dot, 0.06, 1.1);
    }
    // 送宝箱的日子：点的右上角一个小宝箱（第 7 天点里就是宝箱，不再挂）
    if (day.wheel && !big) at(img(dot, CHEST, 38, 38, 'bonus'), r * 0.36, r * 0.4);
    const n = text(p.body, fmt(day.coins), 24, { color: done ? INK.sub : undefined });
    at(n.node, x, TY - 64);
  });
  const rule = text(p.body, tr('SIGNIN_STREAK'), 26, { color: INK.sub });
  at(rule.node, 0, -120);
  fit(rule, 600, 26, 18);

  // 这一版没有广告时没有「看广告领双倍」
  // 拉不到广告时只有「领取」，不出看广告翻倍
  let hasAds = can && offer.on();
  /** viaAd：看完广告来领的，记在打开那天（广告跨零点播完也照原来的签到给，不当成新的一天） */
  const claim = (doubled: boolean, viaAd = false) => {
    if (!viaAd && today() !== openDay) return reopen();
    const day = openDay;
    const r = SignIn.claim(s, eco, day, doubled);
    if (!r) return;
    claimed = true;
    App.save.write();
    p.close();
    changed();
    const its = items(r);
    let doubledPrize: SignIn.SignInResult | null = null;
    rewardPopup(its, {
      onClose: changed,
      double: doubled || !hasAds
        ? undefined
        : {
            label: tr('UI_CLAIM_DOUBLE'),
            onTap: async () => {
              if (!(await watchAd('rv_signin_double'))) return false;
              // 日期用领取那一刻的：广告跨零点播完，翻倍还是记在这条签到上（重新读日期会被当成「次日可领」拒掉，看了广告没奖励）
              doubledPrize = SignIn.doubleToday(s, eco, day, r);
              if (!doubledPrize) return false;
              App.save.write();
              return true;
            },
            after: () => {
              // 只写这次多给的那一份（doubleToday 返回的是两次加起来的数，写成合计会让人以为又给了一遍，#47）
              if (doubledPrize) rewardPopup(items({ ...doubledPrize, coins: doubledPrize.coins - r.coins, wheel: 0 }), { onClose: changed });
            },
          },
    });
  };
  // 领取那一排：有广告时「领取」+「看广告双倍」，没有时只有「领取」。打开弹窗那会儿广告可能还没拉到，
  // 拉到了（Popup.onAds）当场换成两个按钮；正看着广告时不换（按钮的回调还在等结果）
  let claimed = false;
  let watching = false;
  let row: Btn[] = [];
  const makeRow = (): void => {
    for (const b of row) b.node.destroy();
    // 双倍在右、大而亮；领取在左、小一点（主人 2026-12-01：双倍按钮要显眼）
    const c = button(p.body, { color: 'green', w: hasAds ? 220 : 400, h: hasAds ? 92 : 100, label: tr('UI_CLAIM'), onTap: () => claim(false) });
    at(c.node, hasAds ? -195 : 0, -260);
    if (!hasAds) fx.breathe(c.node, 0.04, 1.2);
    row = [c];
    if (!hasAds) return;
    const d = button(p.body, {
      color: 'yellow',
      w: 350,
      h: 116,
      fontSize: 50,
      icon: 'kit/ic_video',
      label: tr('UI_CLAIM_DOUBLE'),
      onTap: async () => {
        if (watching) return;
        watching = true;
        const ok = await watchAd('rv_signin_double');
        watching = false;
        if (ok) claim(true, true);
        else syncRow();
      },
    });
    at(d.node, 105, -260);
    fx.breathe(d.node, 0.04, 1.1);
    row.push(d);
  };
  const syncRow = (): void => {
    if (claimed || watching || !p.root.isValid) return;
    const want = offer.on();
    if (want === hasAds) return;
    hasAds = want;
    makeRow();
  };
  if (can) {
    makeRow();
    p.onAds = syncRow;
  } else {
    // 今天领过了：同一个位置放一个灰色、点不了的「明天再来」（上面大卡已经写着明天领什么）
    const done = button(p.body, { color: 'gray', w: 400, h: 100, label: tr('DAILY_TOMORROW') });
    done.setEnabled(false);
    at(done.node, 0, -260);
  }
}
