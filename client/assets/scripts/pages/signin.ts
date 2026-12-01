// 七日签到弹窗（docs/01 4.6）：7 天格子都是金币，连续到第 3、5、7 天另送抽奖，断了从第 1 天重来；今天高亮，领过的打勾；
// 「领取」或「看广告双倍领取」（金币翻倍）；先领后看广告也能翻倍，每天一次。
import { Node } from 'cc';
import * as SignIn from '../core/meta/signIn';
import { App } from '../services/app';
import { today } from '../services/clock';
import * as fx from '../ui/fx';
import { tr } from '../ui/i18n';
import { Btn, at, button, fit, fmt, img, slice, text } from '../ui/kit';
import { openPopup, popupCount } from '../ui/popup';
import { PrizeItem, offerAd, rewardPopup, watchAd } from '../ui/popups';
import { ui } from '../ui/shell';

function items(r: SignIn.SignInResult): PrizeItem[] {
  const out: PrizeItem[] = [{ icon: 'icon/coin', amount: fmt(r.coins), name: tr('PRIZE_COINS') }];
  if (r.wheel) out.push({ icon: 'icon/entry_wheel', amount: `×${r.wheel}`, name: tr('H_FEAT_WHEEL') });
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

export function signInPopup(changed: () => void): void {
  const s = App.save.data;
  const eco = App.config.eco;
  const days = eco.signInDays;
  const p = openPopup({ w: 680, h: 710, title: tr('UI_SIGNIN') });
  // 连续签到送抽奖：面板顶上一行
  const hint = text(p.body, tr('SIGNIN_STREAK'), 28);
  at(hint.node, 0, 296);
  fit(hint, 600, 28, 18);
  const can = SignIn.canClaim(s, today());
  const next = SignIn.nextIndex(s, eco, today());
  const claimedThisRound = can ? next : next === 0 ? days.length : next;
  const cells: Node[] = [];
  days.forEach((d, i) => {
    const big = i === days.length - 1;
    const col = i % 4;
    const row = Math.floor(i / 4);
    const w = big ? 300 : 140;
    const cell = slice(p.body, i === next && can ? 'kit/cell_gold' : 'kit/row', w, 180, `day${i}`);
    // 上排 4 格；下排 3 格，第 7 天占两格宽。两排上下留的空一样
    at(cell, big ? 152 : row === 0 ? (col - 1.5) * 152 : -228 + col * 152, row === 0 ? 158 : -38);
    const lbl = text(cell, tr('UI_SIGNIN_DAY', i + 1), 26);
    at(lbl.node, 0, 64);
    // 每天都是金币，越往后堆得越大；送抽奖的那几天右上角一个转盘角标
    const is = big ? 96 : 66 + Math.min(i, 5) * 3;
    at(img(cell, 'icon/coin', is, is, 'icon'), big && d.wheel ? -62 : 0, big ? -2 : 4);
    at(text(cell, fmt(d.coins), 28).node, big && d.wheel ? -62 : 0, -62);
    if (d.wheel && big) {
      at(img(cell, 'icon/entry_wheel', 96, 96, 'wheel'), 66, -2);
      at(text(cell, `×${d.wheel}`, 28).node, 66, -62);
    } else if (d.wheel) {
      const w2 = img(cell, 'icon/entry_wheel', 52, 52, 'wheel');
      at(w2, 46, 28);
      fx.breathe(w2, 0.08, 1.2);
    }
    if (i < claimedThisRound) {
      const ok = img(cell, 'kit/ic_check', 70, 70, 'check');
      at(ok, 0, 0);
      fx.popIn(ok, 0.1 + i * 0.04, 0.2);
    }
    cells.push(cell);
  });
  // 这一版没有广告时没有「看广告领双倍」
  // 拉不到广告时只有「领取」，不出看广告翻倍
  let hasAds = offerAd('rv_signin_double');
  const claim = (doubled: boolean) => {
    const day = today();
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
              if (doubledPrize) rewardPopup(items({ ...doubledPrize, wheel: 0 }), { onClose: changed });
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
    at(c.node, hasAds ? -195 : 0, -245);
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
        if (ok) claim(true);
        else syncRow();
      },
    });
    at(d.node, 105, -245);
    fx.breathe(d.node, 0.04, 1.1);
    row.push(d);
  };
  const syncRow = (): void => {
    if (claimed || watching || !p.root.isValid) return;
    const want = App.platform.hasCapability('ads') && App.platform.adsAvailable();
    if (want === hasAds) return;
    hasAds = want;
    makeRow();
  };
  if (can) {
    makeRow();
    p.onAds = syncRow;
  } else {
    // 今天领过了：同一个位置放一个灰色、点不了的按钮（原来只有一行字，看着像空着）
    const done = button(p.body, { color: 'gray', w: 400, h: 100, label: tr('UI_CLAIMED') });
    done.setEnabled(false);
    at(done.node, 0, -245);
  }
}
