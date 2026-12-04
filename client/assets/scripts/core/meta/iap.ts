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
  record(save, token, id, p.coins ?? 0, p.skills ?? {});
  return p;
}

/** 记下一笔：单号、买的哪件、这笔的金币和道具还剩多少没花（花的时候 Wallet 往下扣） */
function record(save: SaveData, token: string, id: string, coins: number, tools: Record<string, number>): void {
  save.iap.push(token);
  save.bought[token] = id;
  save.paid[token] = Math.max(0, Math.floor(coins));
  for (const [skill, n] of Object.entries(tools)) if (n > 0) save.paidTools[`${token}|${skill}`] = Math.floor(n);
  for (const old of save.iap.splice(0, Math.max(0, save.iap.length - SEEN))) {
    delete save.bought[old];
    delete save.paid[old];
    for (const k of Object.keys(save.paidTools)) if (k.startsWith(`${old}|`)) delete save.paidTools[k];
  }
}

/**
 * 两份存档只留一份（云存档，docs/04 第 6 节）时调：把 from 里付过钱、keep 不知道的充值带给 keep。
 * 每笔只带它在 from 上还没花掉的那些（Wallet 花钱时先扣充值来的）：在 from 上花掉的不会冒出来，两边本来都有的旧余额也不会被当成充值多带；
 * 加起来也不超过 from 现在的余额、道具数。旧存档（2026-12-03 以前）没记「还剩多少」的那笔不知道花没花：
 * 最多带 from 比 keep 多出来的那些，再减去新格式几笔带走的（两边共有的旧余额不算；#61：买了又在 from 上花光的，不能整笔冒出来）。
 * 单号一起记下（同一笔不会带两次，平台再交过来也不重发）；只卖一次的记成买过；from 有的皮肤并过来（可能就是拿充的金币买的）。
 * 带过东西返回 true
 */
export function carry(keep: SaveData, from: SaveData, eco: EconomyConfig): boolean {
  const list: { token: string; p: IapProduct; coins: number; tools: Record<string, number>; legacy: boolean }[] = [];
  for (const token of from.iap) {
    if (keep.iap.includes(token)) continue;
    const p = products(eco).find((x) => x.id === from.bought[token]);
    if (!p) continue;
    const legacy = !(token in from.paid);
    const tools: Record<string, number> = {};
    for (const [skill, n] of Object.entries(p.skills ?? {})) tools[skill] = legacy ? n : (from.paidTools[`${token}|${skill}`] ?? 0);
    list.push({ token, p, coins: legacy ? (p.coins ?? 0) : from.paid[token], tools, legacy });
  }
  if (list.length === 0) return false;
  // 余额、道具封顶：从最新的一笔往前分（和花的时候先扣最新的一致）。旧格式的几笔另外合起来不超过 from 比 keep 多出来的，
  // 而且这个差先算给记了还剩多少的新格式几笔（#61 复核：旧的一笔花光、新的一笔没花，差额是新那笔剩的，旧那笔不能再带）
  let coinCap = Math.max(0, Math.floor(from.coins));
  let oldCoinCap = Math.max(0, Math.floor(from.coins - keep.coins));
  const toolCap: Record<string, number> = {};
  const oldToolCap: Record<string, number> = {};
  const newestFirst = [...list].reverse();
  for (const it of [...newestFirst.filter((x) => !x.legacy), ...newestFirst.filter((x) => x.legacy)]) {
    it.coins = Math.min(Math.floor(it.coins), coinCap, it.legacy ? oldCoinCap : Infinity);
    coinCap -= it.coins;
    oldCoinCap = Math.max(0, oldCoinCap - it.coins);
    for (const skill of Object.keys(it.tools)) {
      toolCap[skill] ??= Math.max(0, Math.floor(Skills.count(from, skill)));
      oldToolCap[skill] ??= Math.max(0, Math.floor(Skills.count(from, skill) - Skills.count(keep, skill)));
      it.tools[skill] = Math.min(Math.floor(it.tools[skill]), toolCap[skill], it.legacy ? oldToolCap[skill] : Infinity);
      toolCap[skill] -= it.tools[skill];
      oldToolCap[skill] = Math.max(0, oldToolCap[skill] - it.tools[skill]);
    }
  }
  for (const it of list) {
    if (it.p.once) PlayerData.markTip(keep, `iap_${it.p.id}`);
    keep.coins += it.coins;
    const tools: Record<string, number> = {};
    for (const [skill, n] of Object.entries(it.tools)) {
      if (n <= 0 || !Skills.ids(eco).includes(skill)) continue;
      Skills.add(keep, skill, n);
      tools[skill] = n;
    }
    // 带过来的就是 keep 上这笔还剩的
    record(keep, it.token, it.p.id, it.coins, tools);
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
