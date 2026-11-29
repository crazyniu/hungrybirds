// 金币的账（./run.sh eco-sim）：用游戏里真实的发奖、扣钱代码，按「一个活跃玩家每天打几关」跑若干天，
// 看一天挣多少金币、道具 / 续玩 / 2 倍各花多少、看几次广告。动 economy.json 的金币、价格、奖励前后都要跑（docs/01 8.11）。
// 用法：./run.sh eco-sim [--days=30] [--levels=10] [--skill=0.5] [--win=0.7] [--items=1] [--minutes=1.5] [--runs=20] [--no-ads] [--no-speed] [--eco=<另一份 economy.json>]
//   --skill    玩家有多会打：1 = 会打的机器人，0 = 乱点的，中间按比例（每关的过关率用 level_XXXX.json 里量出来的）
//   --win      不看每关量出来的，一律用这个过关率（难关 ×0.8、超难 ×0.6），用来看后面更难的关
//   --items    一局快输的时候最多用几样道具（每样把输的概率乘 0.5）：先用免费次和库存，没有了买（金币不够看广告得 1 个）
//   --buy      要买道具、要续的时候，有多大概率真掏钱（续玩先看广告、再用金币）；不掏就算输
//   --minutes  第 20 关以后一关开着 2 倍玩几分钟（按真实时间扣 2 倍时长）
//   --no-ads   没有广告：金币不够就买不了，只能白打
//   --no-speed 第 20 关以后不用 2 倍
import { fileURLToPath } from 'node:url';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { revivePrice } from '../../assets/scripts/core/birds/rules';
import type { LevelData } from '../../assets/scripts/core/birds/level';
import type { CardDef, EconomyConfig, LevelsConfig } from '../../assets/scripts/core/config';
import { kindOf } from '../../assets/scripts/core/levelKind';
import * as DailyChallenge from '../../assets/scripts/core/meta/dailyChallenge';
import * as LevelChest from '../../assets/scripts/core/meta/levelChest';
import * as Meta from '../../assets/scripts/core/meta/meta';
import * as PlayerData from '../../assets/scripts/core/meta/playerData';
import * as Settle from '../../assets/scripts/core/meta/settle';
import * as SignIn from '../../assets/scripts/core/meta/signIn';
import * as Skills from '../../assets/scripts/core/meta/skills';
import * as Speed from '../../assets/scripts/core/meta/speed';
import * as Tasks from '../../assets/scripts/core/meta/tasks';
import * as Wheel from '../../assets/scripts/core/meta/wheel';
import { Rng } from '../../assets/scripts/core/rng/rng';

const CONFIG = join(dirname(fileURLToPath(import.meta.url)), '../../assets/resources/config');
const arg = (k: string, d: string): string => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d;
const flag = (k: string): boolean => process.argv.includes(`--${k}`);
const ecoPath = arg('eco', join(CONFIG, 'economy.json'));
const eco = JSON.parse(readFileSync(resolve(ecoPath), 'utf8')) as EconomyConfig;
const levels = JSON.parse(readFileSync(join(CONFIG, 'levels.json'), 'utf8')) as LevelsConfig;
const cards = (JSON.parse(readFileSync(join(CONFIG, 'cards.json'), 'utf8')) as { cards: CardDef[] }).cards;
const DAYS = Number(arg('days', '30'));
const PER_DAY = Number(arg('levels', '10'));
const SKILL = Number(arg('skill', '0.5'));
const WIN = Number(arg('win', '0'));
const ITEMS = Number(arg('items', '1'));
const BUY = Number(arg('buy', '0.7'));
const MINUTES = Number(arg('minutes', '1.5'));
const RUNS = Number(arg('runs', '20'));
const ADS = !flag('no-ads');
const SPEED = !flag('no-speed');
/** 续一次以后这一局还会输的概率（docs/01 1.11：续一次就过的 97%） */
const REVIVED = 0.03;

/** 一关：不用道具、不续的过关率，几栋屋 */
interface Info {
  win: number;
  houses: number;
  kind: ReturnType<typeof kindOf>;
}
const infos = new Map<number, Info>();
function info(level: number): Info {
  const id = Meta.levelFile(level, levels.total);
  const had = infos.get(id);
  if (had) return had;
  const kind = kindOf(levels, id);
  const path = join(CONFIG, 'levels', `level_${String(id).padStart(4, '0')}.json`);
  let win = WIN > 0 ? WIN * (kind === 'boss' ? 0.6 : kind === 'hard' ? 0.8 : 1) : 0.9;
  let houses = 25;
  if (existsSync(path)) {
    const lv = JSON.parse(readFileSync(path, 'utf8')) as LevelData;
    houses = lv.columns.reduce((a, c) => a + c.length, 0) + lv.prefill.length;
    if (WIN <= 0) win = lv.check.random + (lv.check.pass - lv.check.random) * SKILL;
  }
  const out: Info = { win, houses, kind };
  infos.set(id, out);
  return out;
}

const KEYS = ['levels', 'lost', 'earned', 'tools', 'revives', 'speed', 'adCoins', 'adTool', 'adRevive', 'adSpeed'] as const;
type Tally = Record<(typeof KEYS)[number], number>;
const empty = (): Tally => ({ levels: 0, lost: 0, earned: 0, tools: 0, revives: 0, speed: 0, adCoins: 0, adTool: 0, adRevive: 0, adSpeed: 0 });

function run(seed: number): Tally {
  const rng = new Rng(seed);
  const save = PlayerData.create(eco);
  const t = empty();
  const earn = (f: () => unknown): void => {
    const before = save.coins;
    f();
    t.earned += Math.max(0, save.coins - before);
  };
  for (let d = 0; d < DAYS; d++) {
    const day = 1000 + d;
    const now = day * 86400;
    if (SignIn.canClaim(save, day)) earn(() => SignIn.claim(save, eco, cards, rng, day, now));
    if (ADS) for (let i = 0; i < eco.freeCoin.daily; i++) if (Meta.takeFreeCoin(save, eco, day)) t.adCoins++;
    let played = 0;
    let won = 0;
    while (won < PER_DAY && played < PER_DAY * 3) {
      played++;
      const level = save.level;
      const { win, houses, kind } = info(level);
      // 2 倍：开放以后一直想开着；没时长了先看广告，没有广告用金币
      if (SPEED && Speed.isOpen(eco, level) && !Speed.isFree(eco, level)) {
        let need = MINUTES * 60;
        while (need > 0) {
          if (Speed.left(save) <= 0) {
            if (ADS) {
              Speed.addAd(save, eco);
              t.adSpeed++;
            } else if (save.coins >= eco.speed.coinPrice && Speed.buy(save, eco)) t.speed += eco.speed.coinPrice;
            else break;
          }
          const used = Math.min(need, Speed.left(save));
          save.speedOn = true;
          Speed.run(save, eco, level, used);
          need -= used;
        }
      }
      let lose = 1 - win;
      const used: Record<string, number> = {};
      let usedAll = 0;
      let revives = 0;
      let adRevives = 0;
      // 快输了：先用道具（免费次、库存、买），再续
      while (rng.randf() < lose) {
        // 加枝头一局一次，所以先挑它，然后大嘴、手套
        const fit = usedAll < ITEMS ? ['slot', 'clear', 'glove'].filter((k) => (k !== 'slot' || !used.slot) && Skills.isUnlocked(eco, k, level)) : [];
        const had = fit.find((k) => Skills.canUse(save, eco, k, used[k] ?? 0, level, usedAll) === '');
        const id = had ?? fit[0];
        const pays = had !== undefined || rng.randf() < BUY;
        if (id && pays) {
          if (had === undefined) {
            const price = Skills.price(eco, id);
            if (Skills.buy(save, eco, id)) t.tools += price;
            else if (ADS) {
              Skills.add(save, id);
              t.adTool++;
            }
          }
          if (Skills.tryUse(save, eco, id, used[id] ?? 0, day, level, usedAll).ok) {
            used[id] = (used[id] ?? 0) + 1;
            usedAll++;
            lose *= 0.5;
            continue;
          }
        }
        if (!pays) {
          lose = 1;
          break;
        }
        const price = revivePrice(eco.revive.coins, eco.revive.step, revives);
        if (ADS && adRevives < eco.revive.adPerLevel) {
          adRevives++;
          t.adRevive++;
        } else if (save.coins >= price) {
          save.coins -= price;
          t.revives += price;
        } else {
          lose = 1;
          break;
        }
        revives++;
        lose = REVIVED;
      }
      Tasks.add(save, eco, day, 'play');
      Tasks.add(save, eco, day, 'clear', houses);
      if (lose === 1) {
        t.lost++;
        Meta.failLevel(save, eco, level);
        continue;
      }
      won++;
      t.levels++;
      earn(() => {
        const res = Settle.win(save, eco, { level, challenge: kind !== 'normal', boss: kind === 'boss', day, now });
        if (res.chest_ok) LevelChest.open(save, eco, cards, level, kind !== 'normal', rng);
      });
    }
    if (DailyChallenge.canStartFree(save, day) && DailyChallenge.enter(save, eco, day, 'free')) {
      const file = DailyChallenge.levelFor(day, save.level, (l) => kindOf(levels, l), levels.total);
      if (rng.randf() < info(file).win) earn(() => DailyChallenge.win(save, eco, cards, day, now, rng, 4, day));
    }
    let guard = 0;
    while (Wheel.spinsLeft(save, eco, day) > 0 && guard++ < 20) earn(() => Wheel.spin(save, eco, cards, rng, day, now, 'spin'));
    for (const scope of ['day', 'week'] as const)
      for (let i = 0; i < Tasks.tiers(eco, scope).length; i++) if (Tasks.canClaim(save, eco, scope, i, day)) earn(() => Tasks.claim(save, eco, cards, scope, i, day, now, rng));
  }
  return t;
}

const sum = empty();
for (let r = 0; r < RUNS; r++) {
  const t = run(r + 1);
  for (const k of KEYS) sum[k] += t[k];
}
const per = (v: number): string => (v / RUNS / DAYS).toFixed(1);
console.log(`${DAYS} 天 × ${RUNS} 遍，每天目标 ${PER_DAY} 关，${WIN > 0 ? `一律过关率 ${WIN}` : `会打程度 ${SKILL}`}${ADS ? '' : '，没有广告'}${SPEED ? '' : '，不用 2 倍'}`);
console.log(`一天：过 ${per(sum.levels)} 关、输 ${per(sum.lost)} 局 · 挣 ${per(sum.earned)} 金币 · 花 ${per(sum.tools + sum.revives + sum.speed)}（道具 ${per(sum.tools)}、续玩 ${per(sum.revives)}、2 倍 ${per(sum.speed)}）· 广告 ${per(sum.adCoins + sum.adTool + sum.adRevive + sum.adSpeed)} 次（金币 ${per(sum.adCoins)}、道具 ${per(sum.adTool)}、续玩 ${per(sum.adRevive)}、2 倍 ${per(sum.adSpeed)}）`);
