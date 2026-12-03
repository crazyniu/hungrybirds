// 抽奖（宝箱抽奖页），见 docs/01 4.8：金币、道具、皮肤，越贵越难抽到。存档 save.wheel = { extra, dry, total }：
// extra 存下来的额外次数（签到、每日挑战、首胜、广告），dry 是连续没出皮肤的次数；每日计数在 save.daily 的 wheelFree / wheelAd。
import type { EconomyConfig, WheelPrize } from '../config';
import type { Rng } from '../rng/rng';
import * as Daily from './daily';
import * as Skills from './skills';
import * as Skins from './skins';
import * as Tasks from './tasks';
import type { SaveData } from './save';
import * as Wallet from './wallet';

export interface SpinResult {
  prize: string;
  kind: WheelPrize['kind'];
  /** 进账的金币（抽到金币，或者重复的皮肤换的） */
  coins: number;
  skill: string;
  skin: Skins.SkinWin | null;
  pity: boolean;
}

export function fresh(): SaveData['wheel'] {
  return { extra: 0, dry: 0, total: 0 };
}

/** 概率：[{ id, kind, tier, amount, percent }]，percent 由权重归一化得到，总和 100（抽奖页的「概率」里写给玩家看） */
export function odds(eco: EconomyConfig): { id: string; kind: WheelPrize['kind']; tier: string; amount: number; percent: number }[] {
  const prizes = eco.wheel.prizes;
  const total = prizes.reduce((a, p) => a + p.weight, 0);
  return prizes.map((p) => ({ id: p.id, kind: p.kind, tier: p.tier ?? '', amount: Math.trunc(p.amount ?? 0), percent: (p.weight / total) * 100.0 }));
}

/** 一样具体的奖品：金币那一档、某一个道具、某一套皮肤，和这一次开出它的概率（%） */
export interface ItemOdds {
  kind: WheelPrize['kind'];
  /** 金币是奖品编号，道具是道具编号，皮肤是皮肤编号 */
  id: string;
  tier: string;
  amount: number;
  percent: number;
}

/**
 * 平时开一次，每一样具体奖品的概率（付费能买金币，购买前要看得到）：道具那一份在这一关已解锁的道具里均分（Skills.grantRandom），
 * 皮肤那一档按 Skins.shares 分。顺序跟奖品表走
 */
export function itemOdds(eco: EconomyConfig, level: number): ItemOdds[] {
  return odds(eco).flatMap((o): ItemOdds[] => {
    if (o.kind === 'skill') {
      const pool = Skills.unlockedIds(eco, level);
      return pool.map((id) => ({ kind: o.kind, id, tier: o.tier, amount: o.amount, percent: o.percent / pool.length }));
    }
    if (o.kind === 'skin') return Skins.shares(eco, o.tier as Skins.SkinTier).map((s) => ({ kind: o.kind, id: s.def.id, tier: o.tier, amount: o.amount, percent: o.percent * s.share }));
    return [{ kind: o.kind, id: o.id, tier: o.tier, amount: o.amount, percent: o.percent }];
  });
}

/** 这一次开是不是保底（连续 pityAfter 次没出皮肤，这一次只从皮肤里抽）。抽的时候（draw）和页面上的倒计时用同一个判断 */
export function pityNow(save: SaveData, eco: EconomyConfig): boolean {
  return save.wheel.dry >= eco.wheel.pityAfter;
}

/**
 * 最晚再开几次一定出皮肤（含保底的那一次；1 = 下一次就是保底）。连续 pityAfter 次没出、第 pityAfter + 1 次才保底，
 * 所以是 pityAfter + 1 - dry。原来页面上写 pityAfter - dry，少算了 1 次（还差 1 次时说「再开 1 次必出」，其实要 2 次）
 */
export function untilPity(save: SaveData, eco: EconomyConfig): number {
  return Math.max(1, eco.wheel.pityAfter + 1 - save.wheel.dry);
}

/**
 * 保底那一次各档皮肤的概率（%）：只在皮肤里按权重抽（抽奖页的「概率」里和平时的概率一起写）
 */
export function pityOdds(eco: EconomyConfig): { id: string; tier: string; percent: number }[] {
  const skins = eco.wheel.prizes.filter((p) => p.kind === 'skin');
  const total = skins.reduce((a, p) => a + p.weight, 0);
  return skins.map((p) => ({ id: p.id, tier: p.tier ?? '', percent: total > 0 ? (p.weight / total) * 100 : 0 }));
}

/** 当天还能用的次数（免费 + 存下来的） */
export function spinsLeft(save: SaveData, eco: EconomyConfig, day: number): number {
  Daily.roll(save, day);
  return freeLeft(save, eco, day) + save.wheel.extra;
}

export function freeLeft(save: SaveData, eco: EconomyConfig, day: number): number {
  Daily.roll(save, day);
  return Math.max(eco.wheel.freePerDay - save.daily.wheelFree, 0);
}

export function adLeft(save: SaveData, eco: EconomyConfig, day: number): number {
  Daily.roll(save, day);
  return Math.max(eco.wheel.adPerDay - save.daily.wheelAd, 0);
}

/** 加抽奖次数（首胜、签到、每日挑战等） */
export function addSpins(save: SaveData, n = 1): void {
  save.wheel.extra += n;
}

/** 看完广告 +1 次。每天上限见 wheel.adPerDay，用完返回 false */
export function claimAd(save: SaveData, eco: EconomyConfig, day: number): boolean {
  if (adLeft(save, eco, day) <= 0) return false;
  save.daily.wheelAd += 1;
  addSpins(save);
  return true;
}

/** 抽一次。pay: "spin" 先用每日免费再用存下来的次数；"coins" 花金币。没有次数 / 金币不够返回 null */
export function spin(save: SaveData, eco: EconomyConfig, rng: Rng, day: number, pay: 'spin' | 'coins'): SpinResult | null {
  Daily.roll(save, day);
  if (pay === 'coins') {
    const cost = eco.wheel.coinCost;
    if (save.coins < cost) return null;
    Wallet.spendCoins(save, cost);
  } else if (freeLeft(save, eco, day) > 0) {
    save.daily.wheelFree += 1;
  } else if (save.wheel.extra > 0) {
    save.wheel.extra -= 1;
  } else {
    return null;
  }
  Tasks.add(save, eco, day, 'wheel');
  return draw(save, eco, rng);
}

/** 十连，花金币。金币不够返回 null */
export function tenPull(save: SaveData, eco: EconomyConfig, rng: Rng, day: number): { results: SpinResult[] } | null {
  Daily.roll(save, day);
  const cost = eco.wheel.tenCost;
  if (save.coins < cost) return null;
  Wallet.spendCoins(save, cost);
  Tasks.add(save, eco, day, 'wheel');
  const results: SpinResult[] = [];
  for (let i = 0; i < eco.wheel.tenCount; i++) results.push(draw(save, eco, rng));
  return { results };
}

/** 单次抽取；连续 pityAfter 次没出皮肤，这一次必出（十连里每一抽都重新判断，中途到了保底那一抽就只出皮肤） */
function draw(save: SaveData, eco: EconomyConfig, rng: Rng): SpinResult {
  const w = save.wheel;
  const pity = pityNow(save, eco);
  const prize = pickPrize(eco, rng, pity);
  const res: SpinResult = { prize: prize.id, kind: prize.kind, coins: 0, skill: '', skin: null, pity };
  if (prize.kind === 'coins') {
    res.coins = Math.trunc(prize.amount ?? 0);
    save.coins += res.coins;
  } else if (prize.kind === 'skill') {
    res.skill = Skills.grantRandom(save, eco, rng);
  } else {
    res.skin = Skins.draw(save, eco, prize.tier ?? 'common', rng);
    res.coins = res.skin?.coins ?? 0;
  }
  w.dry = prize.kind === 'skin' ? 0 : w.dry + 1;
  w.total += 1;
  return res;
}

function pickPrize(eco: EconomyConfig, rng: Rng, skinOnly: boolean): WheelPrize {
  const pool = eco.wheel.prizes.filter((p) => !skinOnly || p.kind === 'skin');
  let roll = rng.randf() * pool.reduce((a, p) => a + p.weight, 0);
  return pool.find((p) => (roll -= p.weight) < 0) ?? pool[pool.length - 1];
}
