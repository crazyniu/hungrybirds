// 局内流程（底座）：开局说明、第一步、技能、暂停 / 离开、续玩 / 失败、过关结算。
// 界面只调这里，这里调 core；存档在关键节点立即写。换玩法时只改标了「玩法」的几处（技能效果、失败原因、任务计数）。
import * as Album from '../core/meta/album';
import * as DailyChallenge from '../core/meta/dailyChallenge';
import * as LevelChest from '../core/meta/levelChest';
import * as Stars from '../core/meta/stars';
import * as Lives from '../core/meta/lives';
import * as Meta from '../core/meta/meta';
import * as PlayerData from '../core/meta/playerData';
import type { CardResult } from '../core/meta/save';
import * as Settle from '../core/meta/settle';
import * as Skills from '../core/meta/skills';
import * as Tasks from '../core/meta/tasks';
import * as Wallet from '../core/meta/wallet';
import { mechsOf } from '../core/critters/level';
import { GameEvent, Status } from '../core/critters/rules';
import * as Rules from '../core/critters/rules';
import { Rng } from '../core/rng/rng';
import type { InterstitialResult } from '../platform/platformBase';
import { App } from '../services/app';
import { playMusic, sfx } from '../services/audio';
import { adNow, now, today } from '../services/clock';
import { BANNER_GAP, bannerTop, hideBanner, loadBanner, showBanner } from '../ui/banner';
import * as fx from '../ui/fx';
import { tr } from '../ui/i18n';
import { closeAllPopups, openPopup, popupCount } from '../ui/popup';
import { pauseH, confirmLeave, giftPopup, livesPopup, offerAd, revealCards, settingsPopup, skillName, spend, trackAd, watchAd } from '../ui/popups';
import { topicPopup } from '../ui/howto';
import { at, button, img } from '../ui/kit';
import { ui } from '../ui/shell';
import * as TestMode from '../devtools/testMode';
import { failPopup, revivePopup } from './endPopups';
import type { GamePage } from './gameView';
import { levelKind } from './levelKind';

const rng = new Rng(Date.now() >>> 0);

/** 结算时翻的卡 */
const pendingCards: CardResult[] = [];

// ---------------------------------------------------------------- 开始

/** 从主页 / 选关开始一关：还没做的关提示一句，生命不够弹生命弹窗（docs/01） */
export function startLevel(level: number): void {
  const s = App.save.data;
  if (!App.config.levelMade(level)) {
    ui.toast(tr('UI_COMING_SOON'));
    if (ui.currentName !== 'home' && ui.currentName !== 'levels') ui.go('home');
    return;
  }
  if (!Lives.canStart(s, App.config.eco, level, now())) {
    livesPopup();
    return;
  }
  pendingCards.length = 0;
  ui.go('game', { level });
}

/** 难度调试页：电脑按参考解替玩家打一遍。不记成绩、不扣命，打完回调试页；画面上不出字，结果写控制台 */
export function startDemo(level: number): void {
  pendingCards.length = 0;
  ui.go('game', { level, demo: 'route' });
}

function demoDone(g: GamePage, msg: string): void {
  g.ended = true;
  pendingCards.length = 0;
  closeAllPopups();
  // 画面上不出字（录屏、直播用），结果只写控制台
  console.info(`[演示] 第 ${g.arg.level} 关：${msg}`);
  ui.go('lab');
}

/**
 * 进每日挑战。pay 不给 = 当天的免费次（第一步有效操作时才记）；ad / coins = 重试，关卡读出来了才记账（payDaily）。
 * 挑战日在这里定好带进局里，过了零点也按这一天结算
 */
export function startDaily(pay?: 'ad' | 'coins'): void {
  pendingCards.length = 0;
  const s = App.save.data;
  const day = today();
  // 昨天的重试页开着过了零点：今天的第一局本来免费，不扣金币、不算看广告的那次
  if (pay && DailyChallenge.canStartFree(s, day)) pay = undefined;
  const level = DailyChallenge.todayLevel(s, day, (l) => App.config.kindOf(l), App.config.levelCount);
  if (!App.config.levelMade(level)) {
    ui.toast(tr('UI_COMING_SOON'));
    return;
  }
  ui.go('game', { level, daily: true, day, pay });
}

/** 看完了重试广告、还没进成关（读关卡失败）的那一天：再点重试不用重看；记在存档里，重启也还在 */
export function markDailyAd(day: number): void {
  DailyChallenge.markAd(App.save.data, day);
  App.save.write();
}
export function dailyAdPaidFor(day: number): boolean {
  return DailyChallenge.adPaid(App.save.data, day);
}

/** 这局每日挑战算哪一天 */
export function dailyDay(g: GamePage): number {
  return g.arg.day ?? today();
}

/** 关卡读出来以后记每日挑战重试的账。记不上（金币不够了、这天已经过了）回挑战页，返回 false */
export function payDaily(g: GamePage): boolean {
  if (!g.arg.daily || !g.arg.pay) return true;
  const s = App.save.data;
  const day = dailyDay(g);
  if (!DailyChallenge.enter(s, App.config.eco, day, g.arg.pay, g.arg.level)) {
    ui.go('daily');
    return false;
  }
  App.save.write();
  return true;
}

/** 这次打开游戏弹过的说明 */
const toldNow = new Set<string>();

export function onLevelStart(g: GamePage): void {
  playMusic('bgm_play');
  const s = App.save.data;
  if (g.arg.demo) return;
  // 横幅在后台拉好，打完、暂停时才有（没拉到那一次就不放，ui/banner.ts）
  loadBanner(g.arg.level);
  track(g, 'level_start');
  if (App.flags.autoplay && !g.arg.daily) {
    g.showIntro();
    return;
  }
  if (g.arg.daily) {
    // 每日挑战不弹新玩法说明、不教技能，只弹这一关的机关说明（gameView.showMechs）
    g.mechTips = mechsOf(g.lv);
    g.showIntro();
    return;
  }
  const lvl = g.arg.level;
  // 第一次碰到的玩法，进关一样弹一张说明（第 1 关讲基本玩法、第 2 关讲转模型、第 3 关讲卡关、第一次出现的机关）；局内不再另出手指、气泡
  const FIRST: Record<number, string> = { 1: 'base', 2: 'rotate', 3: 'stuck' };
  // 一层一层搬（docs/01 1.6）：第一次进带它的关讲一次（新出的关第 4 关起都带；老存档进度在后面的，第一次进新关时讲）
  const ring = g.lv.ring && !PlayerData.tipSeen(s, 'mech_ring') ? ['ring'] : [];
  const tips: string[] = [...(FIRST[lvl] ? [FIRST[lvl]] : []), ...ring, ...mechsOf(g.lv)];
  // 解锁关的新技能：不弹窗，等第一次能用上时压暗全屏强制教（checkTutorial）
  g.tutor = '';
  for (const id of Skills.ids(App.config.eco)) {
    if (Skills.unlockLevel(App.config.eco, id) === lvl && !PlayerData.tipSeen(s, `skill_${id}`)) g.tutor = id;
  }
  // 这次没单独弹「新玩法」的机关，开局一起弹一个框说（gameView.showMechs）
  g.mechTips = mechsOf(g.lv);
  const show = (i: number) => {
    const key = tips[i];
    const seen = `mech_${key}`;
    // 说明都看完了：难关、超难关出开局横幅
    if (key === undefined) return g.showIntro();
    // 看过的不再弹；机关的首发关没过之前，每次打开游戏再进弹一次（试玩包过了也弹，好检查）
    const debut = App.config.levels.intro?.[key] === lvl && !toldNow.has(seen) && (App.config.ui.playtest === true || s.level <= lvl);
    if (PlayerData.tipSeen(s, seen) && !debut) return show(i + 1);
    toldNow.add(seen);
    PlayerData.markTip(s, seen);
    App.save.write();
    g.mechTips = g.mechTips.filter((m) => m !== key);
    g.paused = true;
    topicPopup(key, () => {
      g.paused = false;
      show(i + 1);
    });
  };
  fx.delay(g.node, App.config.ui.tutorial.delay, () => show(0));
}

/** 新技能的强制教学：这一关第一次能用上它（有效果）时才开始 */
export function checkTutorial(g: GamePage): void {
  const id = g.tutor;
  if (!id || g.ended || g.paused || g.s.status !== Status.PLAYING || popupCount() > 0 || App.flags.autoplay || g.arg.demo) return;
  if ((g.used[id] ?? 0) > 0) {
    g.tutor = '';
    return;
  }
  if (hasEffect(g, id)) return;
  const s = App.save.data;
  PlayerData.markTip(s, `skill_${id}`);
  App.save.write();
  g.startTutorial(id, () => useSkill(g, id, true));
}

/** 第一步有效操作：每日挑战的免费次这时才记（docs/01） */
export function onFirstMove(g: GamePage): void {
  if (!g.arg.daily) return;
  const s = App.save.data;
  const day = dailyDay(g);
  if (DailyChallenge.isFree(s, day)) {
    DailyChallenge.enter(s, App.config.eco, day, 'free', g.arg.level);
    App.save.write();
  }
}

// ---------------------------------------------------------------- 技能

/** 玩法：当前没有效果的技能不扣数量，返回提示的文案键；有效果返回 null */
export function hasEffect(g: GamePage, id: string): string | null {
  if (id === 'slot') return Rules.canSlot(g.s) ? null : 'UI_SLOT_MAX';
  if (id === 'glove') {
    const why = Rules.gloveBlocked(g.s);
    return why === 'noslot' ? 'UI_GLOVE_NO_SLOT' : why === 'none' ? 'UI_GLOVE_NONE' : null;
  }
  if (id === 'cannon') return Rules.canCannon(g.s) ? null : 'UI_CANNON_NONE';
  return null;
}

/**
 * 点技能键：没解锁响错误音；没效果提示一句；次数用完提示；没库存弹购买；能用就扣、调规则（加一格点了就生效）。
 * 手套、大嘴、大炮要先选（再点一次、点空白、返回键取消；大炮是点模型上要炸的地方），选好了才扣。
 * tutorial：新技能的强制教学那一次，扣解锁时送的那一个、不占当天的免费次（Skills.useForTutorial）
 */
export function useSkill(g: GamePage, id: string, tutorial = false): void {
  if (g.ended || g.paused || g.s.status !== Status.PLAYING) return;
  const s = App.save.data;
  const eco = App.config.eco;
  const lvl = g.arg.daily ? s.level : Math.max(s.level, g.arg.level);
  if (!Skills.isUnlocked(eco, id, lvl)) {
    sfx('error');
    ui.toast(tr('H_ENTRY_LOCKED', Skills.unlockLevel(eco, id)));
    return;
  }
  const none = hasEffect(g, id);
  if (none) {
    ui.toast(tr(none));
    return;
  }
  if (!tutorial) {
    const why = Skills.canUse(s, eco, id, g.used[id] ?? 0, g.freeLevelId, g.usedAll);
    if (why === 'limit') ui.toast(tr('UI_TOOL_LIMIT'));
    if (why === 'empty') buySkill(g, id);
    if (why) return;
  }
  // 玩法：各技能的效果
  if (id === 'slot') spendSkill(g, id, tutorial, () => Rules.useSlot(g.s));
  else if (id === 'glove' || id === 'clear' || id === 'cannon') g.startPick(id, (step) => spendSkill(g, id, tutorial, step));
}

/** 扣一个、播效果。算出来没有事件（选的时候局面变了）就不扣，返回 false */
function spendSkill(g: GamePage, id: string, tutorial: boolean, step: () => GameEvent[]): boolean {
  const s = App.save.data;
  const eco = App.config.eco;
  const ev = step();
  if (ev.length === 0) return false;
  const used = g.used[id] ?? 0;
  if (tutorial) {
    Skills.useForTutorial(s, eco, id, today(), g.freeLevelId, g.usedAll);
    // 强制教学这一次不算进星级的道具数（docs/01）
    g.freebies++;
  } else Skills.tryUse(s, eco, id, used, today(), g.freeLevelId, g.usedAll);
  g.used[id] = used + 1;
  App.save.write();
  if (id === 'glove') sfx('glove');
  g.act(() => ev);
  return true;
}

/** 数量为 0：金币买，金币不够则看广告得 1 个（docs/01）；这一版没有广告时只有金币买，弹窗矮一截 */
function buySkill(g: GamePage, id: string): void {
  const eco = App.config.eco;
  // 看广告的那一行：这一版有广告、而且现在拉到了才有；拉不到整行不出现、弹窗矮一截
  const hasAds = offerAd('rv_tool');
  const dy = hasAds ? 0 : -55;
  const name = skillName(id);
  const p = openPopup({ w: 600, h: hasAds ? 560 : 450, title: tr('SKILL_BUY_TITLE', name), mascot: null });
  const icon = img(p.body, `icon/skill_${id}`, 180, 180, 'icon');
  at(icon, 0, 100 + dy);
  const price = Skills.price(eco, id);
  const buy = button(p.body, {
    color: 'green',
    w: 420,
    h: 100,
    icon: 'icon/coin',
    label: String(price),
    onTap: () => {
      const grant = () => {
        Skills.add(App.save.data, id);
        App.save.write();
        p.close();
        g.refreshSkills();
      };
      // 金币不够：看广告直接领 1 个（docs/01 第 7 节）
      if (!spend(price, { icon: `icon/skill_${id}`, placement: 'rv_tool', grant })) return;
      Skills.buy(App.save.data, eco, id);
      App.save.write();
      sfx('coin');
      p.close();
      g.refreshSkills();
    },
  });
  at(buy.node, 0, -60 + dy);
  if (!hasAds) return;
  const ad = button(p.body, {
    color: 'yellow',
    w: 420,
    h: 92,
    icon: 'kit/ic_video',
    label: tr('SKILL_AD'),
    onTap: async () => {
      if (!(await watchAd('rv_tool'))) return;
      Skills.add(App.save.data, id);
      App.save.write();
      p.close();
      g.refreshSkills();
    },
  });
  at(ad.node, 0, -170);
  p.onAds = () => ad.setEnabled(App.platform.adsAvailable());
}

// ---------------------------------------------------------------- 暂停、离开

export function pause(g: GamePage): void {
  if (g.ended) return;
  g.paused = true;
  settingsPopup('pause', {
    onClose: () => {
      g.paused = false;
      hideBanner();
    },
    onHome: () => {
      // 机器人代打：暂停 → 回主页就停
      App.flags.autoplay = false;
      leave(g, () => ui.go(g.arg.daily ? 'daily' : g.arg.demo ? 'lab' : 'home'));
    },
    onRetry: () => leave(g, () => restart(g)),
  });
  // 暂停弹窗底下放横幅（docs/01 第 7 节；前几关不出）。没拉到、会挨着弹窗的不放
  const top = bannerTop(g.arg.level);
  if (top !== null && top + BANNER_GAP <= -pauseH() / 2) showBanner('bn_result', 1);
}

/** 走过步时离开 / 重试要扣命，先确认（docs/01） */
function leave(g: GamePage, then: () => void): void {
  if (g.arg.demo) {
    then();
    return;
  }
  const s = App.save.data;
  const eco = App.config.eco;
  const costs = !g.arg.daily && g.moved && g.arg.level > eco.lives.freeUntilLevel && !Lives.isUnlimited(s, now());
  const go = () => {
    endRun(g, 'quit');
    if (!g.arg.daily && g.moved) {
      Lives.lose(s, eco, g.arg.level, true, now());
      Meta.failProgress(s, eco, g.arg.level);
    }
    App.save.write();
    then();
  };
  if (costs) confirmLeave(go);
  else go();
}

function restart(g: GamePage): void {
  if (g.arg.demo) {
    startDemo(g.arg.level);
    return;
  }
  if (g.arg.daily) {
    ui.go('daily');
    return;
  }
  if (!Lives.canStart(App.save.data, App.config.eco, g.arg.level, now())) {
    ui.go('home');
    livesPopup();
    return;
  }
  pendingCards.length = 0;
  ui.go('game', { level: g.arg.level });
}

/**
 * 一局的统计（Firebase Analytics 推荐的 level_start、level_end，docs/05 第 7 节）：level_name 是关卡号，每日挑战记成 daily，
 * 不混进主线的漏斗；coins 是这时手里的金币。演示、机器人代打、测试模式不记
 */
function track(g: GamePage, event: string, params: Record<string, string | number | boolean> = {}): void {
  if (g.arg.demo || App.flags.autoplay || TestMode.isOn()) return;
  const { level, daily } = g.arg;
  App.platform.track(event, { level_name: daily ? 'daily' : String(level), level, daily: !!daily, replay: g.replay, coins: App.save.data.coins, ...params });
}

/** 一局结束（过关、失败、离开）都要做的：每日任务、统计 */
function endRun(g: GamePage, result: 'win' | 'lose' | 'quit'): void {
  const s = App.save.data;
  // 每日任务：输了、中途离开也算；一局只记一次
  if (g.tallied) return;
  g.tallied = true;
  // seconds：这局玩了几秒（局内时钟）。过关奖励还没发，coins 是发之前的
  track(g, 'level_end', { success: result === 'win', result, moved: g.moved, seconds: Math.round(g.clock) });
  const eco = App.config.eco;
  // 玩法：每日任务的计数（任务 id 在 economy.json 的 tasks.pool）
  Tasks.add(s, eco, today(), 'clear', g.cleared);
  Tasks.add(s, eco, today(), 'play');
}

// ---------------------------------------------------------------- 卡关：续玩、失败

/** 卡关了：续一次真能走、也付得起才弹续玩窗，不然直接失败（docs/01 1.11、docs/ux/popups.md） */
export function stuck(g: GamePage): void {
  if (g.arg.demo) {
    demoDone(g, `电脑照提示点，卡住了（不用道具没过）`);
    return;
  }
  if (App.flags.autoplay && !g.arg.daily) {
    // 代打：道具用完还卡，免费续玩几次，再不行重打这一关
    if (Rules.canRevive(g.s) && g.s.revives < App.config.ui.demo.revives) {
      g.play(Rules.revive(g.s));
      g.refreshSkills();
      return;
    }
    sfx('lose');
    autoRetry(g);
    return;
  }
  const cfg = App.config.eco.revive;
  const price = Rules.revivePrice(cfg.coins, cfg.step, g.s.revives);
  const give = () => g.play(Rules.giveUp(g.s));
  g.paused = true;
  const shown =
    Rules.canRevive(g.s) &&
    revivePopup(g, price, g.adRevives < cfg.adPerLevel, (how) => {
      if (how === 'no') {
        give();
        return;
      }
      const s = App.save.data;
      if (how === 'ad') g.adRevives++;
      else {
        Wallet.spendCoins(s, price);
        App.platform.track('spend_virtual_currency', { item_name: 'revive', virtual_currency_name: 'coins', value: price });
      }
      App.save.write();
      g.extras++;
      g.paused = false;
      g.play(Rules.revive(g.s));
      g.refreshSkills();
    });
  if (!shown) give();
}

/** 没续：失败窗。扣命、每日挑战的走法照底座 */
export function lose(g: GamePage): void {
  if (g.s.status !== Status.LOST || g.ended) return;
  sfx('lose');
  g.ended = true;
  g.paused = true;
  endRun(g, 'lose');
  const s = App.save.data;
  const eco = App.config.eco;
  let lost = false;
  if (!g.arg.daily) {
    lost = Lives.lose(s, eco, g.arg.level, g.moved, now());
    Meta.failProgress(s, eco, g.arg.level);
  }
  App.save.write();
  failPopup({
    reason: g.s.reason,
    lost,
    retry: tr(g.arg.daily ? 'DAILY_RETRY' : 'H_RETRY'),
    onRetry: () => void lossAd(g.arg.level, () => restart(g)),
    onHome: () => void lossAd(g.arg.level, () => ui.go(g.arg.daily ? 'daily' : 'home')),
  });
}

/**
 * 输了离开失败窗（重来、回主页）：和过关一样按插屏频控弹一次（2026-12-05 晚加：原来只有过关才出插屏，关越难、输得越多，插屏反而越少）。
 * 同一关重来不看隔了几关，只看间隔秒数和刚看没看过激励视频
 */
async function lossAd(level: number, then: () => void): Promise<void> {
  const s = App.save.data;
  try {
    if (Meta.shouldShowInterstitial(s, App.config.ads, level, adNow(s.ads), true)) {
      const mark = () => {
        if (App.save.data !== s) return;
        Meta.markInterstitial(s, level, adNow());
        App.save.write();
      };
      const result = await playInterstitial(mark);
      trackAd('ad_interstitial', { level_name: String(level), shown: result === 'shown', result, after: 'lose' });
      if (result === 'shown') mark();
    }
  } finally {
    then();
  }
}

// ---------------------------------------------------------------- 过关

export interface WinData {
  level: number;
  result: Settle.WinResult;
  chest: LevelChest.ChestResult | null;
  cards: CardResult[];
  challenge: boolean;
  /** 这次拿了几颗星、是不是第一次三星（奖励已经入账，docs/01） */
  stars: Stars.StarResult;
}

/** 过关以后去哪一页、带什么（奖励已经入账、存好档） */
export type WinGo = { page: 'daily'; arg: { won: ReturnType<typeof DailyChallenge.win> } } | { page: 'result'; arg: WinData };

/**
 * 过关结算：发奖、记进度、存档。最后一块一被抓起就做（gameView.winShow），不等欢呼、彩纸演完——
 * 原来演完才结算，这一两秒里切到后台被系统杀掉、或者直接划掉，这一关和奖励都没了。演示局不结算，返回 null
 */
export function settleWin(g: GamePage): WinGo | null {
  if (g.arg.demo) return null;
  endRun(g, 'win');
  const s = App.save.data;
  const eco = App.config.eco;
  if (g.arg.daily) {
    const won = DailyChallenge.win(s, eco, App.config.cards, dailyDay(g), now(), rng, today());
    App.save.write();
    return { page: 'daily', arg: { won } };
  }
  const kind = g.kind;
  const result = Settle.win(s, eco, {
    level: g.arg.level,
    challenge: kind !== 'normal',
    boss: kind === 'boss',
    day: today(),
    now: now(),
    // 金果粒 2026-12-05 起不算玩法、不再多给金币（docs/01 第 9 节）
  });
  // 星级（docs/01）：按这一关用了几样道具记星；第一次三星多送一份（金币当场入账、卡进结算页的开卡）
  const stars = Stars.record(s, eco, g.arg.level, levelKind(g.arg.level), g.items, Album.pool(eco, App.config.cards, s.level), rng, App.featureOpen('album'));
  Tasks.add(s, eco, today(), 'stars', stars.stars);
  if (stars.first3?.card) pendingCards.push(stars.first3.card);
  // 过关宝箱
  const chest = result.chest_ok ? LevelChest.open(s, eco, App.config.cards, g.arg.level, kind !== 'normal', rng) : null;
  App.save.write();
  App.reportMaxLevel();
  const cards = [...pendingCards];
  pendingCards.length = 0;
  if (chest?.card) cards.push(chest.card);
  return {
    page: 'result',
    arg: {
      level: g.arg.level,
      result,
      chest,
      cards,
      challenge: kind !== 'normal',
      stars,
    },
  };
}

/** 欢呼演完（或者点了跳过）：去结算页 / 每日挑战页。go 是 settleWin 的结果（演示局是 null） */
export function showWin(g: GamePage, go: WinGo | null): void {
  if (g.arg.demo) {
    demoDone(g, `电脑照提示点，过了，没用道具`);
    return;
  }
  if (!go) return;
  if (go.page === 'daily') {
    sfx('win');
    ui.go('daily', go.arg);
    return;
  }
  closeAllPopups();
  ui.go('result', go.arg);
}

/**
 * 结算页关掉时：开放了新功能先回主页看解锁动画；否则按插屏频控弹插屏（docs/01）。
 * 「下一关」接着刚打的那一关往后走（重玩旧关时不跳回最高进度，docs/01）。
 */
/**
 * 过关新开放、还没在主页播过解锁动画的功能。点「下一关」直接进下一关（开了新功能的那几关点「下一关」回了主页，
 * 看着像 bug），解锁动画留到下次回主页时播
 */
const pendingUnlocks: string[] = [];

/** 主页取走待播的解锁动画（取完清空） */
export function takeUnlocks(): string[] {
  return pendingUnlocks.splice(0);
}

/** 正在离开的那一页结算（等插屏的时候）：再点「下一关」「回主页」、按返回键都不再走第二遍 */
let leaving: WinData | null = null;

/** 弹插屏。没有拉好的马上往下走，不出遮罩干等（顺手催一次，下一次用）；late：等太久先往下走了，后来才知道播出来了 */
async function playInterstitial(late: () => void): Promise<InterstitialResult> {
  if (!App.platform.interstitialReady()) return App.platform.showInterstitial('int_level_end', late);
  ui.busy(true);
  try {
    return await App.platform.showInterstitial('int_level_end', late);
  } catch (e) {
    // 广告出错按没播处理，照常往下走（不能卡在结算页）
    console.warn('插屏出错', e);
    return 'failed';
  } finally {
    ui.busy(false);
  }
}

export async function afterResult(d: WinData, next: boolean): Promise<void> {
  if (leaving === d) return;
  const s = App.save.data;
  // 道具礼包（第一次过了礼包关）：先弹出来说清楚，关掉再往下走（docs/01）
  const gift = d.result.gift;
  if (gift && gift.length > 0) {
    d.result.gift = undefined;
    giftPopup(gift, App.config.eco.skills.gift?.count ?? 1, () => void afterResult(d, next));
    return;
  }
  // 这一次走完之前不再走第二遍：原来等插屏时连点两个键，两次都会跳转，广告关掉后又被带去先点的那页
  leaving = d;
  try {
    // 真播出来了才记频控（没拉到广告不算一次）
    if (Meta.shouldShowInterstitial(s, App.config.ads, d.level, adNow(s.ads))) {
      const mark = () => {
        // 等太久才知道播出来的：这会儿换了存档（试玩回主页、云存档换上）就不记了
        if (App.save.data !== s) return;
        Meta.markInterstitial(s, d.level, adNow());
        App.save.write();
      };
      const result = await playInterstitial(mark);
      // 到了该弹的时候记一笔：播出来了 shown / 没有拉好的 none / 有拉好的但没播成 failed / 等太久先往下走了 timeout。
      // 这是「机会」，不是向 SDK 发的请求数，算填充率要用广告后台的请求数（docs/05 第 7 节）
      trackAd('ad_interstitial', { level_name: String(d.level), shown: result === 'shown', result });
      if (result === 'shown') mark();
    }
    for (const f of d.result.new_features) if (!pendingUnlocks.includes(f)) pendingUnlocks.push(f);
    if (next) startLevel(Math.min(d.level + 1, Math.max(s.level, App.flags.boost ? App.config.levelCount : 0)));
    else ui.go('home');
  } finally {
    // 没离开结算页（没体力时「下一关」只弹生命窗）：放开，关掉弹窗还能再点「下一关」「回主页」
    if (ui.currentName === 'result') leaving = null;
  }
}

export function revealPending(cards: CardResult[], done: () => void): void {
  revealCards(cards, done);
}

// ---------------------------------------------------------------- 机器人代打（调试，./run.sh auto）

/** 代打打到第几关为止 */
function autoLast(): number {
  const to = App.flags.autoTo;
  return to > 0 ? Math.min(to, App.config.levelCount) : App.config.levelCount;
}

/** 代打进第 level 关：跳过生命检查（输了重打不扣命），换关的间隙不弹东西 */
function autoStart(level: number): void {
  pendingCards.length = 0;
  closeAllPopups();
  ui.go('game', { level });
}

/** 代打：结算页的卡翻完后停一会儿，自己点「下一关」（和真人点一样走 afterResult：礼包、插屏照常出）；打完最后一关回主页 */
export function autoNext(d: WinData): void {
  if (!App.flags.autoplay) return;
  fx.delay(ui.fx, 1.6, () => {
    // 等的时候有人点了「下一关」或回主页，就不再替他点
    if (ui.pageName !== 'result') return;
    if (d.level >= autoLast() || !App.config.levelMade(d.level + 1)) {
      App.flags.autoplay = false;
      ui.go('home');
      return;
    }
    void afterResult(d, true);
  });
}

/** 代打卡住了：不弹续玩和失败窗，记一次失败后重打这一关 */
function autoRetry(g: GamePage): void {
  g.ended = true;
  g.paused = true;
  endRun(g, 'lose');
  Meta.failProgress(App.save.data, App.config.eco, g.arg.level);
  App.save.write();
  const level = g.arg.level;
  fx.delay(g.node, 1.2, () => autoStart(level));
}
