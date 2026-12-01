// 充值（docs/01 第 6 节，主人 2026-12-01 定：可以买金币、买道具）。这里只有「买到了发什么」的纯逻辑；
// 付款走平台层（platform 的 purchase），商品表在 economy.json 的 iap.products。
import type { EconomyConfig } from '../config';
import type { SaveData } from './save';
import * as Skills from './skills';

export interface IapProduct {
  /** 商店后台的商品编号 */
  id: string;
  /** 默认显示的价钱（平台给了当地价钱就用平台的） */
  price: string;
  coins?: number;
  /** 每样道具各几个 */
  skills?: Record<string, number>;
  /** 角标：hot 热卖、best 最划算 */
  tag?: 'hot' | 'best';
}

export function products(eco: EconomyConfig): IapProduct[] {
  return eco.iap?.products ?? [];
}

/** 付款成功以后发货：金币、道具入账；没有这个商品返回 null */
export function grant(save: SaveData, eco: EconomyConfig, id: string): IapProduct | null {
  const p = products(eco).find((x) => x.id === id);
  if (!p) return null;
  save.coins += Math.max(0, Math.floor(p.coins ?? 0));
  for (const [skill, n] of Object.entries(p.skills ?? {})) if (Skills.ids(eco).includes(skill)) Skills.add(save, skill, Math.max(0, Math.floor(n)));
  return p;
}
