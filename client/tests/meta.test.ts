// 外围系统（core/meta）的规则：数值从 economy.json 读，不在测试里写死，改了数值测试照样过；改了规则要改这里。
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as Album from '../assets/scripts/core/meta/album';
import * as Cards from '../assets/scripts/core/meta/cards';
import * as Daily from '../assets/scripts/core/meta/daily';
import * as DailyChallenge from '../assets/scripts/core/meta/dailyChallenge';
import * as Features from '../assets/scripts/core/meta/features';
import * as LevelChest from '../assets/scripts/core/meta/levelChest';
import * as Lives from '../assets/scripts/core/meta/lives';
import * as Meta from '../assets/scripts/core/meta/meta';
import * as PlayerData from '../assets/scripts/core/meta/playerData';
import * as Settle from '../assets/scripts/core/meta/settle';
import * as SignIn from '../assets/scripts/core/meta/signIn';
import * as Iap from '../assets/scripts/core/meta/iap';
import * as Skins from '../assets/scripts/core/meta/skins';
import * as Skills from '../assets/scripts/core/meta/skills';
import * as Speed from '../assets/scripts/core/meta/speed';
import * as Stars from '../assets/scripts/core/meta/stars';
import * as Tasks from '../assets/scripts/core/meta/tasks';
import * as Wheel from '../assets/scripts/core/meta/wheel';
import { Rng } from '../assets/scripts/core/rng/rng';
import { kindOf } from '../assets/scripts/core/levelKind';
import { ads, cards, eco as loadEco, fresh, levels } from './helpers';

const ECO = loadEco();
const CARDS = cards();
const NOW = 3_000_000;
const DAY = 100;

describe('生命', () => {
  it('按 regenSeconds 恢复，离线只恢复到上限', () => {
    const s = fresh(ECO, 30);
    s.lives.count = 0;
    s.lives.stamp = NOW;
    s.lives.lastNow = NOW;
    assert.equal(Lives.count(s, ECO, NOW + ECO.lives.regenSeconds), 1);
    assert.equal(Lives.count(s, ECO, NOW + ECO.lives.regenSeconds * 100), ECO.lives.max);
  });

  it('前几关不扣命；无限生命期间不扣', () => {
    const s = fresh(ECO, 30);
    assert.equal(Lives.lose(s, ECO, ECO.lives.freeUntilLevel, true, NOW), false);
    Lives.grantUnlimited(s, 600, NOW);
    assert.equal(Lives.lose(s, ECO, 30, true, NOW + 10), false);
  });

  it('金币补满：不比一条条买缺的那几条贵，缺得多了才是整价', () => {
    const { max, buyOneCoins, refillCoins } = ECO.lives;
    const s = fresh(ECO, 30);
    assert.equal(Lives.refillPrice(s, ECO, NOW), 0, '满命');
    for (let missing = 1; missing <= max; missing++) {
      s.lives.count = max - missing;
      s.lives.stamp = NOW;
      s.lives.lastNow = NOW;
      const price = Lives.refillPrice(s, ECO, NOW);
      assert.equal(price, Math.min(refillCoins, missing * buyOneCoins), `缺 ${missing} 条`);
      s.coins = price;
      assert.ok(Lives.buyRefill(s, ECO, NOW));
      assert.equal(s.coins, 0);
      assert.equal(Lives.count(s, ECO, NOW), max);
    }
    s.coins = 100000;
    assert.equal(Lives.buyRefill(s, ECO, NOW), false, '满命不能买');
  });
});

describe('结算与进度', () => {
  it('过当前关：发金币、进度 +1、当天首胜送转盘次数和无限生命', () => {
    const s = fresh(ECO, 7);
    const r = Settle.win(s, ECO, { level: 7, challenge: false, day: DAY, now: NOW });
    assert.equal(s.level, 8);
    assert.equal(r.coins, ECO.levelCoins);
    assert.ok(r.first_win);
    assert.ok(Wheel.spinsLeft(s, ECO, DAY) > 0);
  });

  it('重玩旧关不推进度', () => {
    const s = fresh(ECO, 20);
    Settle.win(s, ECO, { level: 3, challenge: false, day: DAY, now: NOW });
    assert.equal(s.level, 20);
  });

  it('连败记录只认进度关：重玩旧关不管输赢都不动它，过了那一关才清', () => {
    const s = fresh(ECO, 30);
    const need = ECO.easeAfterFails[0];
    for (let i = 0; i < need; i++) Meta.failProgress(s, ECO, 30);
    const before = { ...s.fails };
    const ease = Meta.easeFor(s, ECO, 30);
    assert.ok(ease > 0);
    assert.equal(Meta.failProgress(s, ECO, 20), 0, '旧关失败');
    Settle.win(s, ECO, { level: 10, challenge: false, day: DAY, now: NOW });
    assert.deepEqual(s.fails, before);
    assert.equal(Meta.easeFor(s, ECO, 30), ease);
    Settle.win(s, ECO, { level: 30, challenge: false, day: DAY, now: NOW });
    assert.deepEqual(s.fails, { level: 0, count: 0 });
  });

  it('功能按关开放', () => {
    for (const f of Object.keys(ECO.features)) {
      const at = Features.unlockLevel(ECO, f);
      if (Features.isOff(ECO, f)) {
        assert.equal(Features.isUnlocked(ECO, f, 9999), false, f);
        assert.ok(!Features.newlyUnlocked(ECO, 1, 9999).includes(f), f);
        continue;
      }
      assert.equal(Features.isUnlocked(ECO, f, at - 1), false, f);
      assert.equal(Features.isUnlocked(ECO, f, at), true, f);
    }
  });

  it('超过关卡总数后只在后一半循环', () => {
    assert.equal(Meta.levelFile(120, 120), 120);
    assert.equal(Meta.levelFile(121, 120), 61);
    assert.equal(Meta.loopFrom(120), 61);
  });

  it('插屏频控：太早不弹', () => {
    const s = fresh(ECO, 1);
    assert.equal(Meta.shouldShowInterstitial(s, ads(), 1, NOW), false);
  });

  it('前几关不出广告：插屏第 10 关起，Banner 第 6 关起；插屏隔 60 秒、每关都能出，输了重来也出，刚看完激励视频不弹', () => {
    const s = fresh(ECO, 1);
    const a = ads();
    assert.equal(Meta.shouldShowInterstitial(s, a, 9, 1000), false);
    assert.equal(Meta.shouldShowInterstitial(s, a, 9, 1000, true), false, '输了也要第 10 关起');
    assert.equal(Meta.shouldShowInterstitial(s, a, 10, 1000), true);
    Meta.markInterstitial(s, 10, 1000);
    assert.equal(Meta.shouldShowInterstitial(s, a, 10, 2000), false, '过关要换一关');
    assert.equal(Meta.shouldShowInterstitial(s, a, 10, 2000, true), true, '输了同一关重来也出');
    assert.equal(Meta.shouldShowInterstitial(s, a, 11, 1050), false, '至少隔 60 秒');
    assert.equal(Meta.shouldShowInterstitial(s, a, 11, 1061), true);
    Meta.markRewarded(s, 1990);
    assert.equal(Meta.shouldShowInterstitial(s, a, 12, 2000), false, '刚看完激励视频');
    assert.equal(Meta.shouldShowBanner(a, 5), false);
    assert.equal(Meta.shouldShowBanner(a, 6), true);
  });
});

describe('技能', () => {
  it('没解锁不能用；没库存、没免费次时要买', () => {
    const id = ECO.skills.order[0];
    const at = Skills.unlockLevel(ECO, id);
    const s = fresh(ECO, Math.max(1, at - 1));
    if (at > 1) assert.equal(Skills.canUse(s, ECO, id, 0), 'locked');
    s.level = (ECO.skills.freeAllUntil ?? 0) + 50;
    s.daily.toolFree = Object.fromEntries(ECO.skills.order.map((k) => [k, true]));
    s.daily.day = DAY;
    assert.equal(Skills.tryUse(s, ECO, id, 0, DAY, s.level, 0).reason, 'empty');
    Skills.add(s, id);
    assert.ok(Skills.tryUse(s, ECO, id, 0, DAY, s.level, 0).ok);
  });

  it('强制教学用送的那一个：扣库存、不占当天的免费次；没库存白送；前几关照旧免费', () => {
    const id = ECO.skills.order[0];
    const level = Math.max(ECO.skills.freeAllUntil ?? 0, ECO.skills.freeLevelUntil ?? 0) + 1;
    const s = fresh(ECO, level);
    s.tools[id] = 1;
    Skills.useForTutorial(s, ECO, id, DAY, level, 0);
    assert.equal(s.tools[id], 0);
    assert.ok(Skills.freeAvailable(s, id, ECO), '当天的免费次还在');
    Skills.useForTutorial(s, ECO, id, DAY, level, 0);
    assert.equal(s.tools[id], 0, '没库存也不变负');
    s.tools[id] = 1;
    const eco = structuredClone(ECO);
    eco.skills.freeAllUntil = 3;
    Skills.useForTutorial(s, eco, id, DAY, 1, 0);
    assert.equal(s.tools[id], 1, '配了前几关免费时不扣');
  });

  it('开新档有起步金币；解锁时送 grantOnUnlock 个，只送一次', () => {
    const s = fresh(ECO);
    assert.equal(s.coins, ECO.startCoins);
    for (const id of ECO.skills.order) {
      s.level = Skills.unlockLevel(ECO, id);
      assert.deepEqual(Skills.syncUnlocks(s, ECO), [id]);
      assert.equal(Skills.count(s, id), ECO.skills.grantOnUnlock);
      assert.deepEqual(Skills.syncUnlocks(s, ECO), []);
    }
  });
});

describe('2 倍速（docs/01 8.4）', () => {
  const { unlock, freeUntil, adSeconds, coinPrice, coinSeconds } = ECO.speed;

  it('没开放不能用；免费的几关随便用、不扣时长', () => {
    const s = fresh(ECO);
    s.speedOn = true;
    assert.equal(Speed.factor(s, ECO, unlock - 1), 1);
    assert.equal(Speed.factor(s, ECO, unlock), 2);
    s.speedSeconds = 5;
    assert.equal(Speed.run(s, ECO, freeUntil, 60), false);
    assert.equal(s.speedSeconds, 5);
  });

  it('过了免费期：没时长开不了；看广告、金币各加一段、可以叠加，顺手开上', () => {
    const s = fresh(ECO);
    const at = freeUntil + 1;
    s.speedOn = true;
    assert.equal(Speed.usable(s, ECO, at), false);
    assert.equal(Speed.factor(s, ECO, at), 1);
    s.speedOn = false;
    Speed.addAd(s, ECO);
    assert.equal(s.speedSeconds, adSeconds);
    assert.equal(Speed.factor(s, ECO, at), 2);
    s.coins = coinPrice - 1;
    assert.equal(Speed.buy(s, ECO), false);
    s.coins = coinPrice;
    assert.ok(Speed.buy(s, ECO));
    assert.equal(s.coins, 0);
    assert.equal(s.speedSeconds, adSeconds + coinSeconds);
  });

  it('只在开着的时候扣；扣完自动关、只报一次', () => {
    const s = fresh(ECO);
    const at = freeUntil + 1;
    s.speedSeconds = 10;
    assert.equal(Speed.run(s, ECO, at, 4), false);
    assert.equal(s.speedSeconds, 10, '没开着不扣');
    s.speedOn = true;
    assert.equal(Speed.run(s, ECO, at, 4), false);
    assert.equal(s.speedSeconds, 6);
    assert.equal(Speed.run(s, ECO, at, 7), true);
    assert.equal(s.speedSeconds, 0);
    assert.equal(s.speedOn, false);
    assert.equal(Speed.run(s, ECO, at, 1), false);
  });
});

describe('手机日期往回调', () => {
  // 1970-01-05 是周一（weekOf 从周一起算）：往回调一天会跨周
  const MON = 4 + 7 * 100;

  it('往回一天以内不算新的一天，往后走、往回走更多都算', () => {
    assert.ok(Daily.isNewDay(MON, MON + 1));
    assert.ok(!Daily.isNewDay(MON, MON));
    assert.ok(!Daily.isNewDay(MON, MON - 1));
    assert.ok(Daily.isNewDay(MON, MON - 2), '原来的时间是错的，按新的一天算，不然要等到那天才重置');
    assert.ok(Daily.isNewDay(-1, MON), '没记过');
  });

  it('来回调不能再领一遍免费金币，本周积分和宝箱不清', () => {
    const s = fresh(ECO, 30);
    while (Meta.takeFreeCoin(s, ECO, MON));
    const coins = s.coins;
    s.week.points = 120;
    s.week.taskClaimed = [0];
    assert.equal(Meta.takeFreeCoin(s, ECO, MON - 1), false, '调回周日');
    assert.equal(Meta.takeFreeCoin(s, ECO, MON), false, '再调回周一');
    assert.equal(s.coins, coins);
    assert.equal(s.week.points, 120);
    assert.deepEqual(s.week.taskClaimed, [0]);
    assert.ok(Meta.takeFreeCoin(s, ECO, MON + 1), '往后走照常换天');
  });

  it('签到、每日任务、赢过的每日挑战同理', () => {
    const s = fresh(ECO, 30);
    const rng = new Rng(5);
    assert.ok(SignIn.claim(s, ECO, MON));
    assert.equal(SignIn.claim(s, ECO, MON - 1), null);
    assert.equal(SignIn.claim(s, ECO, MON), null);
    assert.ok(SignIn.claim(s, ECO, MON + 1));

    const ids = Tasks.list(s, ECO, MON).map((t) => t.id);
    Tasks.add(s, ECO, MON, ids[0], 1);
    const done = Tasks.progress(s, ECO, ids[0], MON);
    assert.equal(Tasks.progress(s, ECO, ids[0], MON - 1), done);

    DailyChallenge.win(s, ECO, CARDS, MON, NOW, rng);
    const coins = s.coins;
    assert.equal(DailyChallenge.enter(s, ECO, MON - 1, 'free'), false);
    assert.deepEqual(DailyChallenge.win(s, ECO, CARDS, MON - 1, NOW, rng).prizes, []);
    assert.equal(s.coins, coins);
    assert.ok(!DailyChallenge.wonToday(s, MON + 1), '正常换日');
  });
});

describe('签到、转盘、任务、宝箱、星级、收藏、每日挑战', () => {
  it('签到一天一次', () => {
    const s = fresh(ECO, 30);
    assert.ok(SignIn.canClaim(s, DAY));
    SignIn.claim(s, ECO, DAY);
    assert.equal(SignIn.canClaim(s, DAY), false);
    assert.ok(SignIn.canClaim(s, DAY + 1));
  });

  it('转盘：每天的免费次用完就没有了', () => {
    const s = fresh(ECO, 30);
    const rng = new Rng(3);
    const n = Wheel.spinsLeft(s, ECO, DAY);
    for (let i = 0; i < n; i++) Wheel.spin(s, ECO, rng, DAY, 'spin');
    assert.equal(Wheel.spinsLeft(s, ECO, DAY), 0);
  });

  it('签到：每天有金币，连续到第 3、5、7 天送抽奖；断了从第 1 天重来；满 7 天从头', () => {
    const s = fresh(ECO, 30);
    for (let d = 0; d < 7; d++) {
      const spins = s.wheel.extra;
      const r = SignIn.claim(s, ECO, DAY + d);
      assert.ok(r && r.index === d && r.coins > 0);
      assert.equal(s.wheel.extra - spins, [2, 4, 6].includes(d) ? ECO.signInDays[d].wheel : 0);
    }
    assert.equal(SignIn.claim(s, ECO, DAY + 7)?.index, 0);
    assert.equal(SignIn.claim(s, ECO, DAY + 8)?.index, 1);
    const r = SignIn.claim(s, ECO, DAY + 10);
    assert.equal(r?.index, 0, '断了一天');
    const coins = s.coins;
    assert.equal(SignIn.doubleToday(s, ECO, DAY + 10, r)?.coins, ECO.signInDays[0].coins * 2);
    assert.equal(s.coins - coins, ECO.signInDays[0].coins);
    assert.equal(SignIn.doubleToday(s, ECO, DAY + 10, r), null);
  });

  it('每日挑战：过了给金币和抽奖，连过 7 天再给一份大的', () => {
    const s = fresh(ECO, 30);
    const rng = new Rng(6);
    for (let d = 0; d < 7; d++) {
      const spins = s.wheel.extra;
      const r = DailyChallenge.win(s, ECO, CARDS, DAY + d, NOW, rng);
      assert.equal(r.big, d === 6);
      assert.equal(s.wheel.extra - spins, (ECO.dailyChallenge.reward.wheel ?? 0) + (d === 6 ? (ECO.dailyChallenge.streakReward.wheel ?? 0) : 0));
      assert.ok(r.prizes.some((p) => p.kind === 'spin'));
    }
  });

  it('转盘：越贵的档越难抽到，连着没出皮肤到数必出，重复的换金币', () => {
    const p = (t: string): number => Wheel.odds(ECO).find((o) => o.tier === t)?.percent ?? 0;
    assert.ok(p('common') > p('rare') && p('rare') > p('epic') && p('epic') > p('legend') && p('legend') > 0);
    const s = fresh(ECO, 30);
    const rng = new Rng(8);
    s.wheel.dry = ECO.wheel.pityAfter;
    s.wheel.extra = 10;
    const r = Wheel.spin(s, ECO, rng, DAY, 'spin');
    assert.ok(r?.skin && r.pity && s.skins.includes(r.skin.id));
    for (const k of ECO.skins ?? []) if (k.price > 0 && !s.skins.includes(k.id)) s.skins.push(k.id);
    const coins = s.coins;
    const d = Skins.draw(s, ECO, 'legend', rng);
    assert.ok(d && !d.isNew && s.coins - coins === ECO.skinDupe.legend);
  });

  it('转盘保底：页面写「再开 N 次必出」，最多开 N 次一定出皮肤；保底那次只出皮肤，各档概率加起来 100%', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = fresh(ECO, 30);
      s.wheel.extra = 1000;
      const rng = new Rng(seed);
      const n = Wheel.untilPity(s, ECO);
      assert.equal(n, ECO.wheel.pityAfter + 1);
      let got = false;
      for (let i = 0; i < n && !got; i++) {
        const left = Wheel.untilPity(s, ECO);
        assert.equal(left, n - i);
        assert.equal(Wheel.pityNow(s, ECO), left === 1);
        const r = Wheel.spin(s, ECO, rng, DAY, 'spin');
        assert.ok(r);
        if (left === 1) assert.ok(r.pity && r.kind === 'skin');
        got = r.kind === 'skin';
      }
      assert.ok(got, `种子 ${seed}`);
    }
    const pity = Wheel.pityOdds(ECO);
    assert.ok(pity.length > 0 && pity.every((o) => ECO.wheel.prizes.some((p) => p.id === o.id && p.kind === 'skin')));
    assert.ok(Math.abs(pity.reduce((a, o) => a + o.percent, 0) - 100) < 0.01);
  });

  it('皮肤：房子 30 套、方块 10 套，编号不重样，越高的档越贵，图都在', () => {
    const all = ECO.skins ?? [];
    assert.equal(Skins.list(ECO, 'house').length, 30);
    assert.equal(Skins.list(ECO, 'block').length, 10);
    assert.equal(new Set(all.map((x) => x.id)).size, all.length);
    for (const kind of ['house', 'block'] as const)
      for (let i = 1; i < Skins.TIERS.length; i++) {
        const of = (t: string): number[] => Skins.list(ECO, kind).filter((x) => x.tier === t).map((x) => x.price);
        assert.ok(Math.min(...of(Skins.TIERS[i])) > Math.max(...of(Skins.TIERS[i - 1])));
      }
    for (const x of all) assert.ok(existsSync(new URL(`../assets/resources/ui/play/theme/${x.image}.png`, import.meta.url)), x.image);
  });

  it('转盘明细概率：每个道具、每套皮肤都列出来，合起来 100%，皮肤按档分得和抽的一样（越贵越低）', () => {
    const items = Wheel.itemOdds(ECO, ECO.features?.wheel ?? 0);
    assert.ok(Math.abs(items.reduce((a, o) => a + o.percent, 0) - 100) < 0.01);
    assert.equal(items.filter((o) => o.kind === 'skill').length, ECO.skills.order.length, '抽奖开放时道具都解锁了');
    const paid = (ECO.skins ?? []).filter((s) => s.price > 0);
    assert.deepEqual(items.filter((o) => o.kind === 'skin').map((o) => o.id).sort(), paid.map((s) => s.id).sort());
    for (const t of Skins.TIERS) {
      const of = Skins.shares(ECO, t);
      for (const a of of) for (const b of of) if (a.def.price < b.def.price) assert.ok(a.share > b.share);
    }
    // 抽很多次，实际各套的比例和公示的一致
    const rng = new Rng(11);
    const got = new Map<string, number>();
    const N = 40000;
    for (let i = 0; i < N; i++) {
      const w = Skins.draw(fresh(ECO, 30), ECO, 'epic', rng);
      if (w) got.set(w.id, (got.get(w.id) ?? 0) + 1);
    }
    for (const s of Skins.shares(ECO, 'epic')) assert.ok(Math.abs((got.get(s.def.id) ?? 0) / N - s.share) < 0.01, s.def.id);
  });

  it('转盘概率加起来 100%', () => {
    const sum = Wheel.odds(ECO).reduce((a, o) => a + o.percent, 0);
    assert.ok(Math.abs(sum - 100) < 0.01);
  });

  it('每日任务：每天 count 项，做完能领积分宝箱', () => {
    const s = fresh(ECO, 30);
    const list = Tasks.list(s, ECO, DAY);
    assert.equal(list.length, ECO.tasks?.count);
    for (const t of list) Tasks.add(s, ECO, DAY, t.id, t.goal);
    assert.ok(Tasks.claimable(s, ECO, DAY) > 0);
  });

  it('当天广告没了（平台层把它筛出池子）：看广告那项腾出来补一项，别的任务和进度不动；广告又回来也不多发', () => {
    const noAds = structuredClone(ECO);
    const tc = noAds.tasks;
    assert.ok(tc);
    tc.pool = tc.pool.filter((t) => t.cap === undefined);
    const s = fresh(ECO, 35);
    const before = Tasks.list(s, ECO, DAY).map((t) => t.id);
    assert.ok(before.some((id) => !tc.pool.some((t) => t.id === id)), '原来有看广告的任务');
    Tasks.add(s, ECO, DAY, before[0], 1);
    const week = s.week.points;
    const now = Tasks.list(s, noAds, DAY).map((t) => t.id);
    assert.equal(now.length, before.length);
    assert.equal(new Set(now).size, now.length);
    const kept = before.filter((id) => tc.pool.some((t) => t.id === id));
    assert.deepEqual(now.slice(0, kept.length), kept);
    assert.equal(Tasks.progress(s, noAds, before[0], DAY), 1);
    assert.equal(s.week.points, week);
    assert.deepEqual(Tasks.list(s, ECO, DAY).map((t) => t.id), now, '广告又回来：还是这几项');
    assert.deepEqual(Tasks.list(s, ECO, DAY + 1).map((t) => t.id), Tasks.pick(ECO, DAY + 1, 35), '第二天重新定表');
  });

  it('过关宝箱：收藏开放前不出卡', () => {
    const s = fresh(ECO, 2);
    const rng = new Rng(4);
    for (let i = 0; i < 30; i++) assert.notEqual(LevelChest.open(s, ECO, CARDS, 2, false, rng).kind, 'card');
  });

  it('收藏这一版不做（features.album = 0）：哪儿都不出卡，该出的卡换成金币；预览写的就是发的数', () => {
    const off = structuredClone(ECO);
    off.features.album = 0;
    const s = fresh(off, 60);
    const rng = new Rng(9);
    const coins = (prizes: readonly { kind: string; amount?: number }[]): number => prizes.reduce((a, p) => a + (p.kind === 'coin' ? p.amount ?? 0 : 0), 0);
    for (let i = 0; i < 60; i++) assert.notEqual(LevelChest.open(s, off, CARDS, i + 1, i % 3 === 0, rng).kind, 'card');
    s.coins = 1e6;
    for (let i = 0; i < 20; i++) {
      const before = s.coins;
      const r = Wheel.tenPull(s, off, rng, DAY);
      assert.ok(r && r.results.length === off.wheel.tenCount);
      assert.equal(s.coins - before, (r?.results.reduce((a, x) => a + x.coins, 0) ?? 0) - off.wheel.tenCost);
    }
    const daily = DailyChallenge.win(s, off, CARDS, DAY, NOW, rng).prizes;
    assert.ok(daily.every((p) => p.kind !== 'card'));
    assert.equal(coins(daily), off.dailyChallenge.reward.coins ?? 0);
    const tc = off.tasks;
    assert.ok(tc);
    for (const t of [...tc.dayTiers, ...tc.weekTiers]) {
      if (!t.card) continue;
      const out = t.reward ? Album.grant(s, t.reward, NOW, off, rng) : [];
      const min = t.card.minRarity ? Cards.rank(off, t.card.minRarity) : 0;
      Album.grantCard(s, off, CARDS, t.card.rates ?? off.chest.cardRates, rng, out, min);
      assert.equal(out.filter((p) => p.kind === 'coin').length, 1, '金币合成一格');
      assert.equal(coins(out), (t.reward?.coins ?? 0) + Album.cardCoins(off, t.card.rates ?? off.chest.cardRates, min));
    }
    const hard = Stars.record(s, off, 24, 'hard', 0, [], rng, false).first3;
    assert.ok(hard && hard.card === null && hard.coins > (off.stars?.first3.hard.coins ?? 0));
    assert.deepEqual(s.cards, {});
  });

  it('星级：不用道具三颗星', () => {
    assert.equal(Stars.starsFor(ECO, 'normal', 0), 3);
  });

  it('收藏：每一册的卡都在 cards.json 里，开放后卡池只出开放的册子', () => {
    const ids = new Set(CARDS.map((c) => c.id));
    for (const b of ECO.album.books) for (const id of b.cards) assert.ok(ids.has(id), `${id} 不在 cards.json`);
    const pool = Album.pool(ECO, CARDS, ECO.album.books[0].unlock);
    assert.deepEqual(new Set(pool.map((c) => c.id)), new Set(ECO.album.books[0].cards));
  });

  it('每日挑战打哪一关：从打过的难关里按日期轮换，天天不一样；一个难关都没打过就用最近打过的', () => {
    const cfg = levels();
    const kind = (l: number) => kindOf(cfg, l);
    const pick = (day: number, level: number) => DailyChallenge.levelFor(day, level, kind, cfg.total);
    assert.equal(pick(DAY, cfg.hardFrom), cfg.hardFrom - 1);
    for (const level of [cfg.hardFrom + 4, 35, 48, cfg.total + 1, cfg.total * 3]) {
      const seen = new Set<number>();
      for (let d = 0; d < 30; d++) {
        const l = pick(DAY + d, level);
        assert.ok(l < level && l <= cfg.total && kind(l) !== 'normal', `进度第 ${level} 关挑到第 ${l} 关`);
        assert.equal(l, pick(DAY + d, level));
        seen.add(l);
      }
      if (level > 30) assert.ok(seen.size > 1, '不能天天同一关');
    }
  });

  it('充值：买到了发金币和道具；没有的商品不发', () => {
    const s = fresh(ECO, 30);
    const coins = s.coins;
    const before = Skills.count(s, 'glove');
    const p = Iap.grant(s, ECO, 'pack_starter');
    assert.ok(p && p.coins === 500);
    assert.equal(s.coins, coins + 500);
    assert.equal(Skills.count(s, 'glove'), before + 1);
    assert.equal(Iap.grant(s, ECO, 'nope'), null);
    assert.equal(s.coins, coins + 500);
    // 新手礼包一个存档只卖一次，别的一直卖
    assert.ok(!Iap.forSale(s, ECO).some((x) => x.id === 'pack_starter'));
    assert.equal(Iap.forSale(s, ECO).length, Iap.products(ECO).length - 1);
    // 商品表：编号不重样，每件都给东西
    const all = Iap.products(ECO);
    assert.equal(new Set(all.map((x) => x.id)).size, all.length);
    for (const x of all) assert.ok((x.coins ?? 0) > 0 || Object.keys(x.skills ?? {}).length > 0, x.id);
    // 定价（docs/01 6.1）：只卖一次的不算，越贵一块钱买到的越多，道具按商城价折成金币
    const per = all.filter((x) => !x.once).map((x) => ({ price: Number(x.price.slice(1)), v: (x.coins ?? 0) + Object.entries(x.skills ?? {}).reduce((a, [k, n]) => a + n * ECO.toolPrice[k], 0) }));
    const coinsOnly = all.filter((x) => !x.once && !x.skills).map((x) => (x.coins ?? 0) / Number(x.price.slice(1)));
    for (let i = 1; i < coinsOnly.length; i++) assert.ok(coinsOnly[i] > coinsOnly[i - 1]);
    for (const x of per) assert.ok(x.v / x.price >= coinsOnly[0] && x.v / x.price <= coinsOnly[coinsOnly.length - 1] + 1e-9, String(x.price));
  });

  it('充值：同一笔单号只发一次货；记得住最近的几十笔', () => {
    const s = fresh(ECO, 30);
    const coins = s.coins;
    assert.ok(Iap.deliver(s, ECO, 'coins_s', 'T1'));
    assert.equal(Iap.deliver(s, ECO, 'coins_s', 'T1'), null);
    assert.equal(s.coins, coins + 1200);
    assert.equal(Iap.deliver(s, ECO, 'nope', 'T2'), null);
    for (let i = 0; i < 100; i++) Iap.deliver(s, ECO, 'coins_s', `M${i}`);
    assert.ok(s.iap.length <= 60 && s.iap.includes('M99'));
  });

  it('皮肤：第一套本来就有；金币够才买得到，买了就换上，没买的换不了', () => {
    const s = fresh(ECO, 30);
    const [first, second] = Skins.list(ECO, 'house');
    assert.equal(first.price, 0);
    assert.equal(Skins.current(s, ECO, 'house')?.id, first.id);
    assert.equal(Skins.use(s, ECO, second.id), false);
    s.coins = second.price - 1;
    assert.equal(Skins.buy(s, ECO, second.id), false);
    s.coins = second.price;
    assert.ok(Skins.buy(s, ECO, second.id));
    assert.equal(s.coins, 0);
    assert.equal(Skins.current(s, ECO, 'house')?.id, second.id);
    assert.equal(Skins.buy(s, ECO, second.id), false);
    assert.ok(Skins.use(s, ECO, first.id));
  });

  it('每日挑战：当天免费一次，第一步走了才记', () => {
    const s = fresh(ECO, 30);
    assert.ok(DailyChallenge.canStartFree(s, DAY));
    DailyChallenge.enter(s, ECO, DAY, 'free');
    assert.equal(DailyChallenge.isFree(s, DAY), false);
  });

  it('每日挑战一天一关：进过以后主线又过了难关，今天还是进过的那一关；第二天照进度重挑', () => {
    const cfg = levels();
    const kind = (l: number) => kindOf(cfg, l);
    const s = fresh(ECO, 60);
    const first = DailyChallenge.todayLevel(s, DAY, kind, cfg.total);
    assert.ok(DailyChallenge.enter(s, ECO, DAY, 'free', first));
    let moved = false;
    for (let lv = 61; lv < 400; lv++) {
      s.level = lv;
      assert.equal(DailyChallenge.todayLevel(s, DAY, kind, cfg.total), first);
      if (DailyChallenge.levelFor(DAY, lv, kind, cfg.total) !== first) moved = true;
    }
    assert.ok(moved, '只按进度挑的话当天会换关');
    assert.equal(DailyChallenge.todayLevel(s, DAY + 1, kind, cfg.total), DailyChallenge.levelFor(DAY + 1, s.level, kind, cfg.total));
  });

  it('每日挑战：看完的重试广告记在存档里，进成关才用掉，只当天有效', () => {
    const s = fresh(ECO, 30);
    DailyChallenge.enter(s, ECO, DAY, 'free');
    assert.equal(DailyChallenge.adPaid(s, DAY), false);
    DailyChallenge.markAd(s, DAY);
    assert.ok(DailyChallenge.adPaid(s, DAY));
    assert.equal(DailyChallenge.adPaid(s, DAY + 1), false);
    assert.ok(DailyChallenge.enter(s, ECO, DAY, 'ad'));
    assert.equal(DailyChallenge.adPaid(s, DAY), false);
  });

  it('读档：版本不对开新档，缺的字段补默认值', () => {
    const s = PlayerData.load({ version: -1 }, ECO);
    assert.equal(s.level, 1);
    const raw = JSON.parse(JSON.stringify(PlayerData.create(ECO))) as Record<string, unknown>;
    delete raw.stars;
    assert.deepEqual(PlayerData.load(raw, ECO).stars, {});
  });

  it('读档：类型不对的字段改好，写成字符串的数字转回来，救不回来的用默认值，别的照旧', () => {
    const base = PlayerData.create(ECO);
    const [skill, other] = ECO.skills.order;
    const [a, b] = CARDS.map((c) => c.id);
    base.level = 42;
    base.cards = { [a]: 3, [b]: 1 };
    base.tasks.ids = ['win'];
    const raw = JSON.parse(JSON.stringify(base)) as Record<string, Record<string, unknown>> & Record<string, unknown>;
    raw.coins = '60' as never;
    raw.speedSeconds = null as never;
    raw.lives.count = 'x';
    raw.tools[skill] = '7';
    raw.tools[other] = null;
    raw.cards[b] = -1;
    raw.settings.sound = 1;
    raw.settings.lang = 5;
    raw.album.claimed = [1, '2'];
    raw.tasks.ids = ['win', 3];
    raw.avatar = {} as never;
    raw.savedAt = -5 as never;
    const bad: string[] = [];
    const back = PlayerData.load(raw, ECO, bad);
    const def = PlayerData.create(ECO);
    assert.equal(back.coins + 10, 70, '加法不会变成接字符串');
    assert.equal(back.speedSeconds, 0);
    assert.equal(back.lives.count, def.lives.count);
    assert.equal(back.tools[skill], 7);
    assert.equal(back.tools[other], def.tools[other]);
    assert.deepEqual(back.cards, { [a]: 3 });
    assert.equal(back.settings.sound, true);
    assert.ok(!('lang' in back.settings) && !('avatar' in back));
    assert.deepEqual(back.album.claimed, [1]);
    assert.deepEqual(back.tasks.ids, ['win']);
    assert.equal(back.savedAt, 0);
    assert.equal(back.level, 42, '好的字段不动');
    assert.equal(bad.length, 12);
    assert.deepEqual(PlayerData.load(structuredClone(back), ECO), back, '再读一遍不变');
  });

  it('读档：好存档一个字段都不改；打到第几关读不出来就从星级记录推', () => {
    const bad: string[] = [];
    const s = PlayerData.create(ECO);
    assert.deepEqual(PlayerData.load(structuredClone(s), ECO, bad), s);
    assert.deepEqual(bad, [], '没记过的日子是 -1，不算错');
    for (const level of [null, 'x', 0, -3, 2.5]) {
      assert.equal(PlayerData.load({ ...PlayerData.create(ECO), level, stars: { 1: 3, 57: 1 } }, ECO).level, 58, String(level));
      assert.equal(PlayerData.load({ ...PlayerData.create(ECO), level }, ECO).level, 1);
    }
    assert.equal(PlayerData.load({ ...PlayerData.create(ECO), level: '20' }, ECO).level, 20);
  });
});
