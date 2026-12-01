// 蘑菇屋皮肤（docs/01 6.3，主人 2026-12-02 定）：顶部的家换个样子，只好看、不影响玩法；用金币买，卖得贵。商品表在 economy.json 的 skins。
import type { EconomyConfig } from '../config';
import type { SaveData } from './save';

export interface SkinDef {
  id: string;
  /** 多少金币；0 = 本来就有 */
  price: number;
  /** 图（ui/play/theme/ 下）；和 theme.json 的 top 同一个版式 */
  image: string;
}

export function list(eco: EconomyConfig): SkinDef[] {
  return eco.skins ?? [];
}

export function owns(save: SaveData, eco: EconomyConfig, id: string): boolean {
  return list(eco).some((s) => s.id === id && (s.price <= 0 || save.skins.includes(id)));
}

/** 现在用的那一套；存的认不出来、没买的，用第一套 */
export function current(save: SaveData, eco: EconomyConfig): SkinDef | null {
  const all = list(eco);
  return all.find((s) => s.id === save.skin && owns(save, eco, s.id)) ?? all[0] ?? null;
}

/** 换上；没有的换不了 */
export function use(save: SaveData, eco: EconomyConfig, id: string): boolean {
  if (!owns(save, eco, id)) return false;
  save.skin = id;
  return true;
}

/** 买下并换上；已经有了、金币不够返回 false */
export function buy(save: SaveData, eco: EconomyConfig, id: string): boolean {
  const s = list(eco).find((x) => x.id === id);
  if (!s || owns(save, eco, id) || save.coins < s.price) return false;
  save.coins -= s.price;
  save.skins.push(id);
  return use(save, eco, id);
}
