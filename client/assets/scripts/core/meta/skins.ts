// 皮肤（docs/01 6.2）：顶部的房子、排队的方块各一类，只好看、不影响玩法。按好看程度分四档，用金币买、也能抽到（core/meta/wheel.ts）。
// 商品表在 economy.json 的 skins，抽到重复的换多少金币在 skinDupe。
import type { EconomyConfig } from '../config';
import type { Rng } from '../rng/rng';
import type { SaveData } from './save';
import * as Wallet from './wallet';

/** 房子、方块 */
export type SkinKind = 'house' | 'block';
export type SkinTier = 'common' | 'rare' | 'epic' | 'legend';
export const TIERS: readonly SkinTier[] = ['common', 'rare', 'epic', 'legend'];

export interface SkinDef {
  id: string;
  kind: SkinKind;
  tier: SkinTier;
  /** 多少金币；0 = 本来就有 */
  price: number;
  /** 图（ui/play/theme/ 下）；房子和 theme.json 的 top 同一个版式，方块和 home 同一个版式 */
  image: string;
}

/** 抽到一套：新的入账，重复的换金币 */
export interface SkinWin {
  id: string;
  isNew: boolean;
  coins: number;
}

export function list(eco: EconomyConfig, kind: SkinKind): SkinDef[] {
  return (eco.skins ?? []).filter((s) => s.kind === kind);
}

export function find(eco: EconomyConfig, id: string): SkinDef | null {
  return (eco.skins ?? []).find((s) => s.id === id) ?? null;
}

export function owns(save: SaveData, eco: EconomyConfig, id: string): boolean {
  const s = find(eco, id);
  return s !== null && (s.price <= 0 || save.skins.includes(id));
}

/** 这一类现在用的那一套；存的认不出来、没有的，用第一套 */
export function current(save: SaveData, eco: EconomyConfig, kind: SkinKind): SkinDef | null {
  const all = list(eco, kind);
  const id = kind === 'house' ? save.skin : save.block;
  return all.find((s) => s.id === id && owns(save, eco, s.id)) ?? all[0] ?? null;
}

/** 换上；没有的换不了 */
export function use(save: SaveData, eco: EconomyConfig, id: string): boolean {
  const s = find(eco, id);
  if (!s || !owns(save, eco, id)) return false;
  if (s.kind === 'house') save.skin = id;
  else save.block = id;
  return true;
}

/** 买下并换上；已经有了、金币不够返回 false */
export function buy(save: SaveData, eco: EconomyConfig, id: string): boolean {
  const s = find(eco, id);
  if (!s || owns(save, eco, id) || save.coins < s.price) return false;
  Wallet.spendCoins(save, s.price);
  save.skins.push(id);
  return use(save, eco, id);
}

/** 抽到这一档时，里面每一套的份额（加起来是 1）：按价钱的倒数，越贵的越难抽到。抽（draw）和概率页用同一份 */
export function shares(eco: EconomyConfig, tier: SkinTier): { def: SkinDef; share: number }[] {
  const pool = (eco.skins ?? []).filter((s) => s.price > 0 && s.tier === tier);
  const total = pool.reduce((a, s) => a + 1 / s.price, 0);
  return pool.map((def) => ({ def, share: 1 / def.price / total }));
}

/** 这一档里按份额抽一套；重复的换成金币 */
export function draw(save: SaveData, eco: EconomyConfig, tier: SkinTier, rng: Rng): SkinWin | null {
  const pool = shares(eco, tier);
  let roll = rng.randf();
  const got = (pool.find((s) => (roll -= s.share) < 0) ?? pool[pool.length - 1])?.def;
  if (!got) return null;
  if (!owns(save, eco, got.id)) {
    save.skins.push(got.id);
    return { id: got.id, isNew: true, coins: 0 };
  }
  const coins = eco.skinDupe[tier];
  save.coins += coins;
  return { id: got.id, isNew: false, coins };
}
