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

/** 最近几笔的明细（买的哪件、还剩多少没花）留多少笔。更早的明细删掉，单号的指纹另记在 iapAll 里一直留着 */
const SEEN = PlayerData.IAP_SEEN;

/**
 * 单号的指纹（53 位散列，36 进制，十一二个字）：iapAll 里记它，不记原单号（Google Play 的单号一两百个字，一直留着存档太大）。
 * 几千笔里撞上的机会可以不计
 */
export function mark(token: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < token.length; i++) {
    const c = token.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/**
 * 这一笔发过货没有：最近几笔看明细，更早的看指纹（#61 复核：原来只认最近 60 笔，
 * 明细删掉以后，旧的那份存档里还记着这笔，合并时就当成新到账再发一次）
 */
export function has(save: SaveData, token: string): boolean {
  return save.iap.includes(token) || save.iapAll.includes(mark(token));
}

/** 平台交来一笔付过款的：没发过就发货、记下 token。返回发了什么（发过了、没有这个商品是 null） */
export function deliver(save: SaveData, eco: EconomyConfig, id: string, token: string): IapProduct | null {
  if (has(save, token)) return null;
  const p = grant(save, eco, id);
  if (!p) return null;
  record(save, token, id, p.coins ?? 0, p.skills ?? {});
  return p;
}

/** 记下一笔：单号、买的哪件、这笔的金币和道具还剩多少没花（花的时候 Wallet 往下扣） */
function record(save: SaveData, token: string, id: string, coins: number, tools: Record<string, number>): void {
  remember(save, mark(token));
  save.iap.push(token);
  save.bought[token] = id;
  save.paid[token] = Math.max(0, Math.floor(coins));
  for (const [skill, n] of Object.entries(tools)) if (n > 0) save.paidTools[`${token}|${skill}`] = Math.floor(n);
  for (const old of save.iap.splice(0, Math.max(0, save.iap.length - SEEN))) {
    // 有指纹以前（2026-12-04 以前）记的那几笔，删明细时补上指纹
    remember(save, mark(old));
    delete save.bought[old];
    delete save.paid[old];
    for (const k of Object.keys(save.paidTools)) if (k.startsWith(`${old}|`)) delete save.paidTools[k];
  }
}

function remember(save: SaveData, m: string): boolean {
  if (save.iapAll.includes(m)) return false;
  save.iapAll.push(m);
  return true;
}

/**
 * 两份存档只留一份（云存档，docs/04 第 6 节）时调：把 from 里付过钱、keep 不知道的充值带给 keep。
 * 每笔只带它在 from 上还没花掉的那些（Wallet 花钱时先扣充值来的）：在 from 上花掉的不会冒出来，两边本来都有的旧余额也不会被当成充值多带；
 * 加起来也不超过 from 现在的余额、道具数。旧存档（2026-12-03 以前）没记「还剩多少」的那笔不知道花没花：
 * 最多带 from 比 keep 多出来的那些，再减去新格式几笔带走的（两边共有的旧余额不算；#61：买了又在 from 上花光的，不能整笔冒出来）。
 * 单号一起记下（同一笔不会带两次，平台再交过来也不重发）；只卖一次的记成买过；from 有的皮肤并过来（可能就是拿充的金币买的）。
 * from 只剩指纹、没有明细的几笔不带；from 是云端来的（不是 own）时指纹也不并（#61 复核：并过来就当成 keep 收过了，以后有明细的那份到了也补不回来）。
 * keep 升级前可能丢过单号（iapLossy）时，认不出的旧格式那几笔不带（可能就是 keep 收过、删掉了的；宁可少带不重复带）。
 * own：from 是这台设备自己的账（换上云端那份时的本机档）。它记过的单号是这台收过、花过的，不管带没带钱，指纹都并给 keep
 * （#61 复核：只剩指纹的旧单不并的话，换档后再来一份有这笔明细的旧快照，这台已经花掉的钱就又发一次）。
 * 本机的 iapLossy 也带给 keep（#79 复查：1.0.1 升级上来的老档换上云端那份后，丢了这个标记，认不出的旧格式单又会发一次）。
 * 从云端来的那份（不是 own）只剩指纹的照旧不并，见上。
 * 带过东西（或并了指纹、标记）返回 true
 */
export function carry(keep: SaveData, from: SaveData, eco: EconomyConfig, own = false): boolean {
  let marked = false;
  const list: { token: string; p: IapProduct; coins: number; tools: Record<string, number>; legacy: boolean }[] = [];
  for (const token of from.iap) {
    if (has(keep, token)) continue;
    const p = products(eco).find((x) => x.id === from.bought[token]);
    const legacy = !(token in from.paid);
    if (!p || (legacy && keep.iapLossy)) {
      if (own && remember(keep, mark(token))) marked = true;
      continue;
    }
    const tools: Record<string, number> = {};
    for (const [skill, n] of Object.entries(p.skills ?? {})) tools[skill] = legacy ? n : (from.paidTools[`${token}|${skill}`] ?? 0);
    list.push({ token, p, coins: legacy ? (p.coins ?? 0) : from.paid[token], tools, legacy });
  }
  if (own) {
    for (const m of from.iapAll) if (remember(keep, m)) marked = true;
    // 本机升级前丢过单号：换上的这份也要记着「旧账不全」，不然换档后再来一份有那几笔旧格式单的快照就又发一次（#79 复查）。
    // 放在挑完要带的几笔以后：本机自己还有明细的旧格式单照常带
    if (from.iapLossy && !keep.iapLossy) {
      keep.iapLossy = true;
      marked = true;
    }
  }
  if (list.length === 0) return marked;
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
