// 过关结算。把过关金币、首胜、重玩限额、进度推进、技能解锁一次算完。
// 宝箱不在这里开：chest_ok 为 true 时界面层再调 LevelChest.open。
import type { EconomyConfig } from '../config';
import * as Daily from './daily';
import * as Features from './features';
import * as Lives from './lives';
import * as Skills from './skills';
import * as Tasks from './tasks';
import * as Wheel from './wheel';
import type { SaveData } from './save';

export interface WinArgs {
  level: number;
  challenge: boolean;
  /** 超难关（每 20 关，docs/01） */
  boss?: boolean;
  day: number;
  now: number;
  /** 这一关搬了几块金果粒：每块多给 1 个金币（重玩不给奖励的时候也不给） */
  gold?: number;
}

export interface WinResult {
  rewarded: boolean;
  replay: boolean;
  first_win: boolean;
  coins: number;
  level_up: boolean;
  new_skills: string[];
  new_features: string[];
  wheel_spin: boolean;
  unlimited: number;
  chest_ok: boolean;
  /** 第一次过了礼包关送的技能（docs/01）；没送就没有这一项 */
  gift?: string[];
}

export function win(save: SaveData, eco: EconomyConfig, args: WinArgs): WinResult {
  Daily.roll(save, args.day);
  const levelId = args.level;
  const daily = save.daily;
  const replay = levelId < save.level;
  let rewarded = true;
  if (replay) {
    rewarded = daily.replay < eco.replay.rewardedPerDay;
    daily.replay += 1;
  }
  const res: WinResult = {
    rewarded,
    replay,
    first_win: false,
    coins: 0,
    level_up: false,
    new_skills: [],
    new_features: [],
    wheel_spin: false,
    unlimited: 0,
    chest_ok: rewarded,
  };
  if (rewarded) {
    res.coins = args.boss ? (eco.bossCoins ?? eco.challengeCoins) : args.challenge ? eco.challengeCoins : eco.levelCoins;
    res.coins += Math.max(0, Math.floor(args.gold ?? 0));
    save.coins += res.coins;
  }
  if (!daily.firstWin) {
    daily.firstWin = true;
    res.first_win = true;
    res.wheel_spin = true;
    Wheel.addSpins(save, eco.wheel.firstWinSpins);
    res.unlimited = eco.lives.firstWinUnlimitedSeconds;
    Lives.grantUnlimited(save, res.unlimited, args.now);
  }
  // 每日任务「过关」：重玩也算（docs/01）
  Tasks.add(save, eco, args.day, 'win');
  // 连败记录只在过了那一关时清：重玩旧关过了不清，回到卡住的进度关照样是降难度的版本
  if (save.fails.level === levelId) save.fails = { level: 0, count: 0 };
  if (levelId === save.level) {
    // 本周过关数（好友周榜的分数）只算首次通过，重玩旧关不算
    save.week.cleared += 1;
    const old = save.level;
    save.level = levelId + 1;
    res.level_up = true;
    res.new_features = Features.newlyUnlocked(eco, old, levelId + 1);
    res.new_skills = Skills.syncUnlocks(save, eco);
    const gift = Skills.grantGift(save, eco, levelId);
    if (gift.length > 0) res.gift = gift;
  }
  return res;
}

/** 看完翻倍广告后调用：把本次结算金币再发一份，返回加了多少 */
export function doubleCoins(save: SaveData, eco: EconomyConfig, result: WinResult): number {
  const extra = result.coins * (eco.adCoinMultiplier - 1);
  save.coins += extra;
  return extra;
}
