// 充值（docs/01 第 6 节，主人 2026-12-01 定：可以买金币、买道具）。这里只有「买到了发什么」的纯逻辑；
// 付款走平台层（platform 的 purchase），商品表在 economy.json 的 iap.products。
import type { EconomyConfig } from '../config';
import * as PlayerData from './playerData';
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
  /** 一个存档只卖一次（新手礼包）：买过就不再摆出来 */
  once?: boolean;
}

export function products(eco: EconomyConfig): IapProduct[] {
  return eco.iap?.products ?? [];
}

/** 现在摆出来卖的：只卖一次的买过就没有了 */
export function forSale(save: SaveData, eco: EconomyConfig): IapProduct[] {
  return products(eco).filter((p) => !p.once || !PlayerData.tipSeen(save, `iap_${p.id}`));
}

/** 记多少笔发过货的（平台没来得及走完的那笔会再交一次，认得出就不重复发） */
const SEEN = 60;

/** 平台交来一笔付过款的：没发过就发货、记下 token。返回发了什么（发过了、没有这个商品是 null） */
export function deliver(save: SaveData, eco: EconomyConfig, id: string, token: string): IapProduct | null {
  if (save.iap.includes(token)) return null;
  const p = grant(save, eco, id);
  if (!p) return null;
  record(save, token, id);
  return p;
}

function record(save: SaveData, token: string, id: string): void {
  save.iap.push(token);
  save.bought[token] = id;
  for (const old of save.iap.splice(0, Math.max(0, save.iap.length - SEEN))) delete save.bought[old];
}

/**
 * 两份存档只留一份（云存档，docs/04 第 6 节）时调：把 from 里付过钱、keep 不知道的充值带给 keep。
 * 钱和道具只带 from 现在还剩着的那些（最多是这几笔买到的数）：在 from 上花掉的不能再冒出来。
 * 单号一起记下（同一笔不会带两次，平台再交过来也不重发）；只卖一次的记成买过；from 有的皮肤并过来（可能就是拿充的金币买的）。
 * 带过东西返回 true
 */
export function carry(keep: SaveData, from: SaveData, eco: EconomyConfig): boolean {
  let coins = 0;
  const tools: Record<string, number> = {};
  let found = false;
  for (const token of from.iap) {
    if (keep.iap.includes(token)) continue;
    const p = products(eco).find((x) => x.id === from.bought[token]);
    if (!p) continue;
    found = true;
    coins += p.coins ?? 0;
    for (const [skill, n] of Object.entries(p.skills ?? {})) tools[skill] = (tools[skill] ?? 0) + n;
    if (p.once) PlayerData.markTip(keep, `iap_${p.id}`);
    record(keep, token, p.id);
  }
  if (!found) return false;
  keep.coins += Math.floor(Math.min(coins, from.coins));
  for (const [skill, n] of Object.entries(tools)) {
    const left = Math.floor(Math.min(n, Skills.count(from, skill)));
    if (left > 0 && Skills.ids(eco).includes(skill)) Skills.add(keep, skill, left);
  }
  for (const skin of from.skins) if (!keep.skins.includes(skin)) keep.skins.push(skin);
  return true;
}

/** 付款成功以后发货：金币、道具入账；没有这个商品返回 null */
export function grant(save: SaveData, eco: EconomyConfig, id: string): IapProduct | null {
  const p = products(eco).find((x) => x.id === id);
  if (!p) return null;
  if (p.once) PlayerData.markTip(save, `iap_${p.id}`);
  save.coins += Math.max(0, Math.floor(p.coins ?? 0));
  for (const [skill, n] of Object.entries(p.skills ?? {})) if (Skills.ids(eco).includes(skill)) Skills.add(save, skill, Math.max(0, Math.floor(n)));
  return p;
}
