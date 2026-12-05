// 通关路线（#39、docs/02 7.5）：用真规则按局内代打的打法打一局，把每一步记下来；同一个关卡文件、同一版规则照着这串步骤重放，
// 一定走到同一个结局。出题时（tools/level/build.ts）每关存一条过得去的，写明用没用道具、续玩几次；level-verify 重放它。
// 打法：会往前想的挑点哪一列（fast.ts 的 plan），镜头没活了才转；快卡住先用道具（每样最多 1 次），真卡关了续玩（最多 8 次）。
import { Rng } from '../rng/rng';
import { Sim, extraOf, queueOf } from './fast';
import { rotateHint } from './hint';
import { LevelData, levelColors } from './level';
import * as R from './rules';
import { DragDir, Mat3, eyeOf, startTurn, turned } from './turn';
import { ModelData } from './voxels';

/**
 * 一步：[第几拍, 做什么, 参数…]。一拍 dt 秒，动作发生在这一拍走完之后。
 * t 点第几列；r 往哪边转几度；s 加一格；g 手套（列、排）；c 清色（颜色号）；v 续玩（卡关时，不走拍）
 */
export type RouteStep = [number, 't', number] | [number, 'r', DragDir, number] | [number, 's'] | [number, 'g', number, number] | [number, 'c', number] | [number, 'v'];

export interface Route {
  /** GameState 的种子（飞多久的抖动、树洞等的随机数） */
  seed: number;
  /** 一拍几秒、几倍速 */
  dt: number;
  speed: number;
  /** 镜头离模型中心几个外接球半径 */
  eye: number;
  steps: RouteStep[];
  /** 用了哪几样道具、续玩几次（都没有 = 不用道具就能过） */
  tools: string[];
  revives: number;
}

export interface RouteOptions {
  /** 镜头离模型中心几个外接球半径（play.json 的 bot.eyeRadii） */
  eye: number;
  /** 局里最多打多少秒 */
  limit?: number;
  /** 最多续玩几次 */
  maxRevives?: number;
  /** 等手上的家干完活再点下一个（和 bot.ts 的 Watcher 一样）：一圈一圈搬的关抢着点会把位子塞死 */
  patient?: boolean;
  /** 许不许用道具 */
  items?: boolean;
  /** 一成的步随手点（打不同的几局用；0 = 一直按会打的挑） */
  slip?: number;
}

const DT = 0.05;
/** 每几拍想一次（0.25 秒） */
const EVERY = 5;

/** 打一局并记下路线。won 是过没过 */
export function playRoute(lv: LevelData, m: ModelData, cfg: R.RulesConfig, seed: number, o: RouteOptions): { won: boolean; route: Route; state: R.GameState } {
  const s = R.GameState.fromLevel(lv, m, cfg, seed, 0);
  s.speed = 3;
  const names = levelColors(lv, m);
  const route: Route = { seed, dt: DT, speed: s.speed, eye: o.eye, steps: [], tools: [], revives: 0 };
  // 和量难度的一样带上开局的镜头（看得见哪几面），不带的话挑盒子不看朝向、常常把位子塞死
  const eye0 = eyeOf(startTurn(lv.view), s.vox.center, s.vox.radius * o.eye);
  let sim = new Sim(m, s.slots.length, extraOf(lv), cfg.shown, eye0);
  const dist = s.vox.radius * o.eye;
  let turn = startTurn(lv.view);
  const rng = new Rng(seed * 7 + 1);
  const used = new Set<string>();
  let n = 0;
  const limit = o.limit ?? 900;
  const maxRevives = o.maxRevives ?? cfg.maxRevives;
  const tool = (key: string, step: RouteStep, f: () => unknown[]): boolean => {
    if (used.has(key) || f().length === 0) return false;
    used.add(key);
    route.tools.push(key);
    route.steps.push(step);
    return true;
  };
  const item = (): boolean => {
    if (o.items === false || s.critters.length) return false;
    const idle = [...s.homes()].filter(([, h]) => !R.seeable(s, h.c)).length;
    if (R.canTap(s) && !(s.freeSlots <= 1 && idle >= s.slots.length - 1)) return false;
    if (tool('slot', [n, 's'], () => R.useSlot(s))) return true;
    for (let r = 1; r < cfg.shown && !used.has('glove'); r++)
      for (let c = 0; c < s.columns.length; c++) {
        const it = s.columns[c][r];
        if (it?.t === 'home' && R.canGlove(s, c, r) && R.anyExposed(s, s.colors.indexOf(it.c)) && tool('glove', [n, 'g', c, r], () => R.useGlove(s, c, r))) return true;
      }
    const want = new Map<number, number>();
    for (const [, h] of s.homes()) want.set(h.c, (want.get(h.c) ?? 0) + 1 + (R.seeable(s, h.c) ? 0 : 1));
    const best = [...want].filter(([c]) => R.clearable(s, c) > 0).sort((a, b) => b[1] - a[1])[0];
    return !!best && tool('clear', [n, 'c', best[0]], () => R.useClear(s, best[0]));
  };
  while (s.time < limit) {
    if (s.status === R.Status.STUCK) {
      if (route.revives >= maxRevives) break;
      R.revive(s);
      route.revives++;
      route.steps.push([n, 'v']);
      continue;
    }
    if (s.status !== R.Status.PLAYING) break;
    R.tick(s, DT, { eye: eyeOf(turn, s.vox.center, dist) });
    if (++n % EVERY || s.status !== R.Status.PLAYING) continue;
    const rot = rotateHint(s, { turn, dist });
    if (rot) {
      turn = turned(turn, rot.dir, rot.deg);
      route.steps.push([n, 'r', rot.dir, rot.deg]);
    }
    if (item() || !R.canTap(s)) continue;
    if (o.patient && [...s.homes()].some(([, h]) => R.anyExposed(s, h.c))) continue;
    if (sim.slots !== s.slots.length) sim = new Sim(m, s.slots.length, extraOf(lv), cfg.shown, eye0);
    sim.load(s, queueOf(s.columns, names));
    sim.settle();
    const can = s.columns.map((_, i) => i).filter((i) => R.tapBlock(s, i) === null);
    const open = sim.legal().filter((i) => can.includes(i));
    const col = open.length ? (o.slip && rng.randf() < o.slip ? rng.pick(open) : sim.pick('plan', open, rng)) : !s.critters.length && can.length ? can[0] : -1;
    if (col >= 0 && R.tap(s, col).length > 0) route.steps.push([n, 't', col]);
  }
  return { won: s.status === R.Status.WON, route, state: s };
}

/** botRoute 一拍几秒：和 bot.ts 的 playBot 一样 */
const BOT_DT = 0.1;

/**
 * 照 bot.ts 的 playBot 打一局（不用道具、不续玩）并记下路线：等在飞的都落地 0.3 秒、手上的家都没活了才点下一栋，
 * 手上的家这一面没活、别的面有才转。2026-12-05 晚：playRoute 每 0.25 秒想一次、小鸟还在飞就点，一圈一圈搬的关常常把位子塞满里圈的颜色，
 * 第 12 关 playBot 20 局全过、playRoute 带道具也过不去；出题时先用这个找路线
 */
export function botRoute(lv: LevelData, m: ModelData, cfg: R.RulesConfig, seed: number, eye: number, slip: number): { won: boolean; route: Route } {
  const s = R.GameState.fromLevel(lv, m, cfg, seed, 0);
  const names = levelColors(lv, m);
  const route: Route = { seed, dt: BOT_DT, speed: s.speed, eye, steps: [], tools: [], revives: 0 };
  const dist = s.vox.radius * eye;
  let turn = startTurn(lv.view);
  const sim = new Sim(m, s.slots.length, extraOf(lv), cfg.shown, eyeOf(turn, s.vox.center, dist));
  const rng = new Rng((seed * 2654435761 + 977) >>> 0);
  let quiet = 0;
  let n = 0;
  while (s.status === R.Status.PLAYING && s.time < 1500) {
    R.tick(s, BOT_DT, { eye: eyeOf(turn, s.vox.center, dist) });
    n++;
    quiet = s.critters.length > 0 ? 0 : quiet + BOT_DT;
    if (s.status !== R.Status.PLAYING || quiet < 0.3) continue;
    if ([...s.homes()].some(([, h]) => R.anyExposed(s, h.c))) {
      const rot = rotateHint(s, { turn, dist });
      // 从哪边都看不见的（藏在缝里）：不等了
      if (rot) {
        turn = turned(turn, rot.dir, rot.deg);
        route.steps.push([n, 'r', rot.dir, rot.deg]);
        quiet = 0;
        continue;
      }
      if (quiet <= 1) continue;
    }
    if (!R.canTap(s)) continue;
    const open = s.columns.map((_, i) => i).filter((i) => R.tapBlock(s, i) === null);
    if (!open.length) continue;
    sim.load(s, queueOf(s.columns, names));
    const col = rng.randf() >= slip ? sim.pick('plan', open, new Rng(1)) : rng.pick(open);
    if (R.tap(s, col).length === 0) break;
    route.steps.push([n, 't', col]);
  }
  return { won: s.status === R.Status.WON, route };
}

/** 照路线重放，返回打完的局面（status 是 WON 就是走通了）。哪一步做不成（关卡或规则变了）抛错，说是第几步 */
export function replay(lv: LevelData, m: ModelData, cfg: R.RulesConfig, route: Route): R.GameState {
  const s = R.GameState.fromLevel(lv, m, cfg, route.seed, 0);
  s.speed = route.speed;
  const dist = s.vox.radius * route.eye;
  let turn: Mat3 = startTurn(lv.view);
  let n = 0;
  let i = 0;
  const steps = route.steps;
  const fail = (why: string): never => {
    throw new Error(`第 ${i + 1} 步（第 ${n} 拍）${why}`);
  };
  for (;;) {
    if (s.status === R.Status.STUCK) {
      const st = steps[i];
      if (!st || st[0] !== n || st[1] !== 'v') break;
      R.revive(s);
      i++;
      continue;
    }
    if (s.status !== R.Status.PLAYING || i >= steps.length) break;
    R.tick(s, route.dt, { eye: eyeOf(turn, s.vox.center, dist) });
    n++;
    while (i < steps.length && steps[i][0] === n && steps[i][1] !== 'v') {
      const st = steps[i];
      if (st[1] === 'r') turn = turned(turn, st[2], st[3]);
      else if (st[1] === 't' && R.tap(s, st[2]).length === 0) fail(`点不了第 ${st[2] + 1} 列`);
      else if (st[1] === 's' && R.useSlot(s).length === 0) fail('加不了一格');
      else if (st[1] === 'g' && R.useGlove(s, st[2], st[3]).length === 0) fail('手套拿不出来');
      else if (st[1] === 'c' && R.useClear(s, st[2]).length === 0) fail('清不了这个颜色');
      i++;
    }
    if (i < steps.length && steps[i][0] < n) fail('对不上拍子');
  }
  // 最后一步之后让在飞的飞完（最后一块抓起来才算过）
  for (let k = 0; k < 18000 && s.status === R.Status.PLAYING; k++) R.tick(s, route.dt, { eye: eyeOf(turn, s.vox.center, dist) });
  return s;
}
