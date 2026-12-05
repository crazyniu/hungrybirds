// 配置表的类型。数值只在 assets/resources/config/*.json 里，代码不写死（CLAUDE.md 硬性约束 5）。

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legend';
/** 技能 id：slot 加一格、glove 手套、clear 大嘴（economy.json 的 skills.order） */
export type SkillId = string;

/** 一张收藏卡（config/cards.json）：图在 resources/card/<id>.png，名字文案 CARD_<id> */
export interface CardDef {
  id: string;
  /** 中文备注（界面上的名字走多语言 CARD_<id>） */
  name: string;
  rarity: Rarity;
  [k: string]: unknown;
}

/** 一份奖励：金币、每种技能各几个、随机技能几个、无限生命秒数 */
export interface Reward {
  coins?: number;
  /** 抽奖次数 */
  wheel?: number;
  tools?: number;
  skills?: number;
  unlimited?: number;
}

/** 章节（地图上的一大段关卡）：背景图 bg/chapter_<id>，名字文案 CHAPTER_<序号> */
export interface Chapter {
  id: string;
  /** 这一章的第一关 */
  levelFrom: number;
  /** 背景用哪一章的图（bg/chapter_<bg>）；不写就是自己的 id */
  bg?: string;
}

export interface Book {
  id: number;
  /** 这一册属于哪一章（Chapter.id），可不填 */
  chapter?: string;
  unlock: number;
  cards: string[];
  reward: Reward;
}

export interface Area {
  id: string;
  unlock: number;
  /** 每步 [星星, 金币] */
  steps: [number, number][];
  reward: Reward;
}

export interface WheelPrize {
  id: string;
  kind: 'coins' | 'skill' | 'skin';
  amount?: number;
  /** 皮肤的档 */
  tier?: import('./meta/skins').SkinTier;
  weight: number;
}

export interface SignInDay {
  coins: number;
  /** 连续签到到这一天另送几次抽奖 */
  wheel?: number;
}

/** 一项每日任务。mode 为 max 时进度取单次最大值，否则累加 */
export interface TaskDef {
  id: string;
  goal: number;
  points: number;
  /** 这项功能开放后才会抽到 */
  feature?: string;
  /** 平台有这项能力才留在池子里（启动时由服务层筛掉） */
  cap?: string;
  mode?: 'max';
}

/** 任务宝箱里的收藏卡：rates 不写就用过关宝箱的概率；minRarity 是最低稀有度 */
export interface TaskCard {
  rates?: Partial<Record<Rarity, number>>;
  minRarity?: Rarity;
  preferUnowned?: boolean;
}

/** 积分进度条上的一档宝箱 */
export interface TaskTier {
  points: number;
  reward?: Reward;
  card?: TaskCard;
}

export interface TasksConfig {
  /** 每天必有的任务 id */
  fixed: string[];
  /** 另外再随机抽几个（没有 count 时用：每天 fixed + random 项） */
  random: number;
  /** 每天几项（偶数，至少 6）：固定的进不了池子（如没有广告时的看广告）就多抽随机的补上 */
  count?: number;
  /** 每日积分封顶 */
  dayMax: number;
  pool: TaskDef[];
  dayTiers: TaskTier[];
  weekTiers: TaskTier[];
}

export interface EconomyConfig {
  /** 开新档送几个金币（docs/01 8.2） */
  startCoins: number;
  levelCoins: number;
  challengeCoins: number;
  /** 超难关的过关金币（docs/01）；没配按 challengeCoins */
  bossCoins?: number;
  /** 全部免费的那几关（skills.freeAllUntil 以前）某几个技能单独的每关次数上限（docs/01） */
  toolMaxFreeById?: Record<string, number>;
  /**
   * 星级和首次三星（docs/01）：twoStarLine 用了几个道具以内两星；first3 第一次拿三星多送的（coins 金币、card 卡的稀有度、skill 几个随机技能），
   * 第 earlyUntil 关以前金币只给 earlyCoins
   */
  stars?: {
    twoStarLine: Record<'normal' | 'hard' | 'boss', number>;
    first3: Record<'normal' | 'hard' | 'boss', { coins: number; card?: string; skill?: number }>;
    earlyUntil: number;
    earlyCoins: number;
  };
  adCoinMultiplier: number;
  /** 续玩（docs/01 1.11）：第一次几个金币、每续一次加几个、每局能看几次广告 */
  revive: { coins: number; step: number; adPerLevel: number };
  toolStart: Record<string, number>;
  toolPrice: Record<string, number>;
  /**
   * 全部免费的那几关（skills.freeAllUntil 以前）每关每种技能最多用几次。别的关不限次数：道具靠库存和金币买（docs/01）
   */
  toolMaxFree: number;
  dupeCoins: Record<Rarity, number>;
  freeCoin: { amount: number; daily: number };
  /** 蘑菇屋皮肤（core/meta/skins.ts） */
  skins?: import('./meta/skins').SkinDef[];
  /** 抽到重复的皮肤换多少金币（按档） */
  skinDupe: Record<import('./meta/skins').SkinTier, number>;
  /** 充值的商品（core/meta/iap.ts）；没有这一项就不卖 */
  iap?: { products: import('./meta/iap').IapProduct[] };
  easeAfterFails: number[];
  rarities: Rarity[];
  lives: {
    max: number;
    regenSeconds: number;
    freeUntilLevel: number;
    buyOneCoins: number;
    refillCoins: number;
    firstWinUnlimitedSeconds: number;
    /** 看广告得命，每天几次 */
    adDaily?: number;
  };
  skills: {
    order: SkillId[];
    grantOnUnlock: number;
    freePerDay: number;
    freeDaily?: number;
    /** 第 1 关到第几关（含）：每关第一次用技能免费（没配 = 没有这一条） */
    freeLevelUntil?: number;
    /** 第 1 关到第几关（含）：技能随便用、都免费（每种每关仍按次数上限，docs/01） */
    freeAllUntil?: number;
    /** 第一次过了第 after 关送礼包：已解锁的每种技能各 count 个，告诉玩家「从下一关起要用库存或金币了」 */
    gift?: { after: number; count: number };
  };
  /** 2 倍速（docs/01 8.4）：第几关开放、第几关（含）以前随便用、看广告加几秒、多少金币加几秒 */
  speed: { unlock: number; freeUntil: number; adSeconds: number; coinPrice: number; coinSeconds: number };
  chapters?: Chapter[];
  album: { books: Book[]; final: Reward };
  dailyChallenge: {
    retryCoins: number;
    reward: Reward;
    streakDays: number;
    streakReward: Reward;
  };
  tasks?: TasksConfig;
  /** 每样功能第几关开放；0 = 这一版不做（不开、界面上不留入口） */
  features: Record<string, number>;
  chest: {
    normal: { coins: number; skill: number; card: number; coinMin: number; coinMax: number };
    challengeRareBoost: number;
    cardRates: Partial<Record<Rarity, number>>;
    pityAfter: number;
  };
  wheel: {
    freePerDay: number;
    firstWinSpins: number;
    adPerDay: number;
    coinCost: number;
    tenCost: number;
    tenCount: number;
    /** 连续几次没出皮肤，下一次必出 */
    pityAfter: number;
    prizes: WheelPrize[];
  };
  signInDays: SignInDay[];
  replay: { rewardedPerDay: number };
}

export interface AdsConfig {
  placements: Record<string, { type: 'rewarded' | 'interstitial' | 'banner' }>;
  /** Banner 从第几关起出（前几关不出广告）；不给 = 一直出 */
  banner?: { minLevel: number };
  interstitial: {
    minLevel: number;
    minSeconds: number;
    minLevelsBetween: number;
    skipAfterRewardedSeconds: number;
  };
}

/** 关卡表（assets/resources/config/levels.json）；每一关的内容在 config/levels/level_XXXX.json（core/critters/level.ts） */
export interface LevelsConfig {
  /** 一共几关：超过后在后一半里循环（Meta.levelFile） */
  total: number;
  /** 做好到第几关（config/levels 里有文件的）；后面的点了提示「敬请期待」 */
  made: number;
  /** 第 hardFrom 关起，末位是 hardDigits 的是难关；每 bossEvery 关一个超难关（0 = 没有） */
  hardFrom: number;
  hardDigits: number[];
  bossEvery: number;
  /** 每样机关在第几关首发（机关 → 关号）：进那一关前弹说明 */
  intro?: Record<string, number>;
}

/** 界面数值（动画时长、提示、教学），assets/resources/config/game_ui.json */
export interface GameUiConfig {
  /** 难关、超难关的开局横幅（docs/09）：滑进来几秒、停几秒、缩成小牌子飞过去几秒 */
  kindBanner: { slideIn: number; hold: number; fly: number };
  /** 难度调试页的整体三档（开发版）：下标 = 档 + 1（困难、标准、简单）；slots 工作位加减几个 */
  labTiers: { slots: number }[];
  /**
   * 演示：每步隔 ring + gap 秒。机器人代打每步停 step 秒，小鸟按 speed 倍飞、转模型每秒 turn 度；
   * 录屏（./run.sh record，?fast=1）小鸟按平时的速度，每步停 fastPause[0]–fastPause[1] 秒（随机），像熟手在点；
   * slow（?fast=0）每步停 pause[0]–pause[1] 秒，有 slowChance 的几率想久一点（slow[0]–slow[1] 秒），像真人在点；
   * 代打卡关了（道具也用完了）免费续玩，一局最多 revives 次，再不行重打这一关
   */
  demo: { revives: number; speed: number; turn: number; step: number; ring: number; gap: number; pause: [number, number]; slowChance: number; slow: [number, number]; fastPause: [number, number] };
  /** 工作位：剩几个空位时变红闪；剩几个时提醒用道具（rescueSkills 里的发光，nudgeHand 第一个能用的放小手） */
  tray: { warnFree: number; skillNudgeFree: number; rescueSkills: string[]; nudgeHand: string[] };
  /** delay：开局几秒后出说明 */
  /** cannonHomes：大炮的强制教学等工作位上有几栋家再开始（一炮打得多才看得出用处） */
  tutorial: { delay: number; cannonHomes: number };
  /** 进度还在第几关（含）以前：打开游戏直接进当前关，不停在主页（docs/01 8.9） */
  directStart: number;
  /** 试玩包：金币、技能加满，所有关都能点（真机测关卡用；上架包必须是 false，docs/10 9.2） */
  playtest?: boolean;
  /** 回到主页过多久自动弹签到（今天没领、一天一次） */
  signIn: { autoDelay: number };
  unlockGuide: { delay: number; lockSeconds: number; sparks: number };
  /**
   * 过关的演出时间（秒）：celebrate 局内庆祝多久后进结算页；其余是结算页上的时间点和时长：
   * cardIn、ribbonAt、starAt、starGap、chestAt、chestShake、coinsAt、coinsRoll、buttonsAt
   */
  win: Record<string, number | string>;
  /** 技能、数量角标最多显示到几 */
  badgeCap: number;
}
