// 存档结构，见 core/meta/save.ts。存档就是一个可直接转 JSON 的对象。

export interface LivesSave {
  count: number;
  stamp: number;
  lastNow: number;
  unlimitedUntil: number;
}

export interface DailySave {
  day: number;
  firstWin: boolean;
  freeCoin: number;
  wheelFree: number;
  wheelAd: number;
  /** 看广告得命的次数 */
  lifeAd: number;
  replay: number;
  toolFree: Record<string, boolean>;
}

export interface WeekSave {
  id: number;
  /** 本周首次通过的关卡数（好友周榜的分数） */
  cleared: number;
  /** 本周任务积分 */
  points: number;
  /** 本周已领的任务宝箱档（下标） */
  taskClaimed: number[];
}

/** 每日任务，见 docs/01 */
export interface TasksSave {
  day: number;
  /** 今天的任务 id */
  ids: string[];
  /** 每项的进度 */
  prog: Record<string, number>;
  /** 今天已领的每日宝箱档（下标） */
  claimed: number[];
}

export interface SaveData {
  version: number;
  level: number;
  coins: number;
  lives: LivesSave;
  chest: { dry: number; lastLevel: number; adTaken: boolean };
  wheel: { extra: number; dry: number; total: number };
  skillsGranted: Record<string, boolean>;
  tools: Record<string, number>;
  cards: Record<string, number>;
  album: { claimed: number[]; final: boolean; frame: boolean };
  /** adDay：看完了重试广告、还没进成关的那一天（进关时核销；读关卡失败、重启后不用重看） */
  /** 每日挑战；level 是 tryDay 那天进的那一关（一天一关，进过就定了），0 = 还没进过 */
  challenge: { wonDay: number; streak: number; tryDay: number; tries: number; adDay: number; level: number };
  signin: { count: number; lastDay: number; doubledDay: number };
  week: WeekSave;
  tasks: TasksSave;
  daily: DailySave;
  ads: { interstitialAt: number; interstitialLevel: number; rewardedAt: number };
  seenTips: Record<string, boolean>;
  fails: { level: number; count: number };
  /** spin = 自动转动，默认关（docs/01 1.8）。以前叫 autoSpin、默认开：换了名字，老存档一律从关开始 */
  settings: { sound: boolean; music: boolean; vibrate: boolean; spin: boolean; lang?: string };
  /** 头像换成的收藏卡 id；没有 = 用平台头像（docs/01） */
  avatar?: string;
  /** 每关拿过最好几颗星（docs/01），键是关卡号 */
  stars: Record<string, number>;
  /** 2 倍速：还剩几秒、上次开没开（docs/01 8.4） */
  speedSeconds: number;
  /** 有了的皮肤、现在用的房子和方块（core/meta/skins.ts） */
  skins: string[];
  skin: string;
  block: string;
  /** 充值发过货的最近几笔单号（core/meta/iap.ts；明细 bought、paid、paidTools 跟着它，只留最近 60 笔） */
  iap: string[];
  /** 发过货的每一笔单号的指纹（Iap.mark），一直留着：明细删掉以后也认得出这笔发过（#61） */
  iapAll: string[];
  /**
   * 指纹以前（1.0.1）的存档升级时已经满 60 笔：更早的单号可能已经删了、没留下指纹，认不出哪些发过（#61 复核）。
   * 是 true 时，合并不带另一份里自己认不出的旧格式（没记还剩多少的）那几笔，宁可少带也不重复带
   */
  iapLossy: boolean;
  /** 单号 → 买的是哪件商品：两份存档只能留一份时，靠它把另一份里的充值带过来（Iap.carry） */
  bought: Record<string, string>;
  /** 单号 → 这笔充值的金币还剩多少没花（core/meta/wallet.ts；云存档合并时只带这一份） */
  paid: Record<string, number>;
  /** 「单号|道具」→ 这笔充值的这样道具还剩几个没用 */
  paidTools: Record<string, number>;
  speedOn: boolean;
  /** 最后一次写存档的时间（毫秒，墙钟）：本机和云端两份关卡一样时挑后存的那份（docs/04 第 6 节）；0 = 还没写过 */
  savedAt: number;
}

/** 一件奖品（开奖弹窗用） */
export interface Prize {
  kind: 'coin' | 'skill' | 'inf_life' | 'frame' | 'card' | 'spin';
  amount?: number;
  skill?: string;
  card_id?: string;
  rarity?: string;
  is_new?: boolean;
  dupe_coins?: number;
}

/** 入账一张卡的结果 */
export interface CardResult {
  id: string;
  rarity: string;
  is_new: boolean;
  coins: number;
}
