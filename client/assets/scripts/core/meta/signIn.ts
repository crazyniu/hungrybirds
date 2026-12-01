// 七日签到，见 docs/01 4.6。每天领金币，连续签到到第几天另送抽奖次数；断了从第 1 天重来。表在 economy.json 的 signInDays。
// 存档 save.signin = { count, lastDay, doubledDay }：count 是连着签了几天（满 7 天从头来）。
import type { EconomyConfig, SignInDay } from '../config';
import { deepCopy } from '../util';
import * as Daily from './daily';
import * as Wheel from './wheel';
import type { SaveData } from './save';

export interface SignInResult {
  index: number;
  coins: number;
  wheel: number;
  doubled: boolean;
}

/** 今天还没签：日期往回调一天以内不算新的一天（Daily.isNewDay） */
export function canClaim(save: SaveData, day: number): boolean {
  return Daily.isNewDay(save.signin.lastDay, day);
}

/** 断签了：今天能签、昨天没签 */
export function broken(save: SaveData, day: number): boolean {
  const last = save.signin.lastDay;
  return last >= 0 && day > last + 1;
}

/** 下一次领的是第几天（0 起，0–6）；断签的从第 1 天算 */
export function nextIndex(save: SaveData, eco: EconomyConfig, day: number): number {
  return broken(save, day) ? 0 : save.signin.count % eco.signInDays.length;
}

/** 签到。doubled 为 true（看完广告后）金币翻倍。今天已签返回 null */
export function claim(save: SaveData, eco: EconomyConfig, day: number, doubled = false): SignInResult | null {
  if (!canClaim(save, day)) return null;
  const idx = nextIndex(save, eco, day);
  save.signin.count = idx + 1;
  save.signin.lastDay = day;
  const res: SignInResult = { index: idx, coins: 0, wheel: 0, doubled: false };
  const cfg = eco.signInDays[idx];
  coins(save, cfg, res);
  if (cfg.wheel) {
    Wheel.addSpins(save, cfg.wheel);
    res.wheel = cfg.wheel;
  }
  if (doubled) double(save, eco, res);
  return res;
}

/** 先签到后看广告的流程：把当天的金币再发一份（抽奖次数不翻）。每天一次；今天没签或已翻倍返回 null */
export function doubleToday(save: SaveData, eco: EconomyConfig, day: number, last: SignInResult | null): SignInResult | null {
  if (canClaim(save, day) || save.signin.doubledDay === save.signin.lastDay || last === null) return null;
  const res = deepCopy(last);
  double(save, eco, res);
  return res;
}

function double(save: SaveData, eco: EconomyConfig, res: SignInResult): void {
  save.signin.doubledDay = save.signin.lastDay;
  res.doubled = true;
  coins(save, eco.signInDays[res.index], res);
}

function coins(save: SaveData, cfg: SignInDay, res: SignInResult): void {
  save.coins += cfg.coins;
  res.coins += cfg.coins;
}
