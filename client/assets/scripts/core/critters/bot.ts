// 量难度的机器人（docs/02 7.5）。两种口径：
// - 会打：只看屏幕上有的（露出的队首、工作位、看得见的面），会转模型，一成手滑；定难度用它；
// - 对标（贪心、乱点）：不看朝向，外露就算够得着，没有能点的就等。
// 都不用道具、不续玩。时间用小步推进，和真局同一套规则。
import { Rng } from '../rng/rng';
import { Pose, eyeAt, rotateHint, tapHint } from './hint';
import { LevelData } from './level';
import { GameState, RulesConfig, Status, View, anyExposed, canTap, exposedOf, lookBlocks, tap, tick } from './rules';
import { DragDir, Mat3, eyeOf, startTurn, turned } from './turn';
import { ModelData } from './voxels';

export interface BotConfig {
  /** 镜头离模型中心多少个外接球半径 */
  eyeRadii: number;
  /** 一步推进几秒 */
  dt: number;
  /** 看一眼、点一下要几秒；转一下要几秒 */
  think: number;
  turn: number;
  /** 手滑（随手点一列）的概率 */
  slip: number;
  /** 一局最多几秒（防止死循环） */
  maxSeconds: number;
}

export interface Played {
  won: boolean;
  seconds: number;
  /** 依次点了哪几列 */
  taps: number[];
  turns: number;
  /** 最多同时有几只在飞 */
  flying: number;
  /** 工作位最挤的时候几栋在干等（哪一面都没有它的活）；等于工作位数就卡住了。过关率到顶时拿它分松紧（docs/02 7.4） */
  jam: number;
}

/** 工作位上有几栋眼下哪一面都没活 */
function idle(s: GameState): number {
  let n = 0;
  for (const h of s.slots) if (h && !anyExposed(s, h.c)) n++;
  return n;
}

/** 人转起来不会一看见一块就停：往同一边接着转，转到手上的家看得见的最多的地方（最多再转 60°） */
function onward(s: GameState, p: Pose, dir: DragDir, deg: number): number {
  const look = new Uint8Array(s.vox.n);
  const jobs = new Map<number, { blocks: number[]; left: number }>();
  for (const [, h] of s.homes()) {
    const j = jobs.get(h.c);
    if (j) j.left += h.left;
    else jobs.set(h.c, { blocks: exposedOf(s, h.c), left: h.left });
  }
  let best = deg;
  let most = -1;
  for (let d = deg; d <= Math.min(180, deg + 60); d += 15) {
    const eye = eyeAt(s, { ...p, turn: turned(p.turn, dir, d) });
    let n = 0;
    jobs.forEach((j) => {
      lookBlocks(s, eye, j.blocks, look);
      n += Math.min(j.left, j.blocks.reduce((k, b) => k + (look[b] === 2 ? 1 : 0), 0));
    });
    if (n > most) {
      most = n;
      best = d;
    }
  }
  return best;
}

/** 没事干的时候隔几秒再看一眼 */
const GLANCE = 0.2;

/** 会打的：一局 */
export function playSmart(lv: LevelData, m: ModelData, cfg: RulesConfig, seed: number, o: BotConfig, ease = 0): Played {
  const s = GameState.fromLevel(lv, m, cfg, seed, ease);
  const rng = new Rng((seed * 2654435761 + 977) >>> 0);
  const dist = s.vox.radius * o.eyeRadii;
  let turn: Mat3 = startTurn(lv.view);
  const r: Played = { won: false, seconds: 0, taps: [], turns: 0, flying: 0, jam: 0 };
  let wait = 0;
  while (s.status === Status.PLAYING && s.time < o.maxSeconds) {
    tick(s, o.dt, { eye: eyeOf(turn, s.vox.center, dist) });
    r.flying = Math.max(r.flying, s.flying);
    wait -= o.dt;
    if (wait > 0 || s.status !== Status.PLAYING) continue;
    const p = { turn, dist };
    // 手上有等着的家就先转过去；没有再点
    const rot = rotateHint(s, p);
    if (rot) {
      turn = turned(turn, rot.dir, onward(s, p, rot.dir, rot.deg));
      r.turns++;
      wait = o.turn;
      continue;
    }
    const on = s.slots.filter((h) => h !== null).length;
    const open = s.columns.map((c, i) => (c.length > 0 ? i : -1)).filter((i) => i >= 0);
    // 这会儿没事干：隔一下再看
    wait = GLANCE;
    if (!canTap(s)) continue;
    // 工作位只剩一个空位时，只放眼下有活的；别的等一等
    const i = rng.randf() < o.slip ? rng.pick(open) : tapHint(s, p);
    if (i < 0) continue;
    const c = s.colors.indexOf(s.columns[i][0].c);
    if (s.slots.length - on <= 1 && !anyExposed(s, c) && s.critters.length > 0) continue;
    tap(s, i);
    r.taps.push(i);
    r.jam = Math.max(r.jam, idle(s));
    wait = o.think;
  }
  r.won = s.status === Status.WON;
  r.seconds = s.time;
  return r;
}

/** 对标口径：不看朝向（外露就算够得着）、一次决策之间每个工作位最多派 10 只。贪心 / 乱点 */
export function playBlind(lv: LevelData, m: ModelData, cfg: RulesConfig, seed: number, greedy: boolean, ease = 0): Played {
  const s = GameState.fromLevel(lv, m, cfg, seed, ease);
  const rng = new Rng((seed * 2654435761 + 31) >>> 0);
  const r: Played = { won: false, seconds: 0, taps: [], turns: 0, flying: 0, jam: 0 };
  // 朝向轮着换，等于不看朝向
  const eyes = allEyes(s);
  let k = 0;
  const run = (sec: number): void => {
    for (let t = 0; t < sec; t += 0.1) tick(s, 0.1, { eye: eyes[k++ % eyes.length] });
  };
  for (let guard = 0; guard < 4000 && s.status === Status.PLAYING; guard++) {
    const open = s.columns.map((c, i) => (c.length > 0 ? i : -1)).filter((i) => i >= 0);
    if (!canTap(s)) {
      run(0.5);
      continue;
    }
    let pick = rng.pick(open);
    if (greedy) {
      const busy = open.filter((i) => anyExposed(s, s.colors.indexOf(s.columns[i][0].c)));
      if (busy.length > 0) pick = rng.pick(busy);
    }
    tap(s, pick);
    r.taps.push(pick);
    r.jam = Math.max(r.jam, idle(s));
    run(1);
  }
  r.won = s.status === Status.WON;
  r.seconds = s.time;
  return r;
}

export function allEyes(s: GameState): View['eye'][] {
  const d = s.vox.radius * 14;
  const c = s.vox.center;
  const out: View['eye'][] = [];
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        const l = Math.hypot(x, y, z);
        if (l > 0) out.push([c[0] + (x / l) * d, c[1] + (y / l) * d, c[2] + (z / l) * d]);
      }
  return out;
}

/** 朝向脚本：按不同的顺序转模型（docs/02 7.5），level-verify 用它重放参考解 */
export function turnScript(kind: number, t: number, start: Mat3): Mat3 {
  const spin = (['right', 'left', 'up', 'down'] as const)[kind % 4];
  const speed = [40, 70, 25, 110][Math.floor(kind / 4) % 4];
  const a = turned(start, spin, t * speed);
  // 后一半脚本每 3 秒换一个方向
  if (kind < 8) return a;
  const other = (['up', 'right', 'down', 'left'] as const)[kind % 4];
  return turned(a, other, Math.floor(t / 3) * 35);
}

/** 照参考解点、按第 kind 套脚本转：过得了返回 null，过不了返回原因 */
export function replay(lv: LevelData, m: ModelData, cfg: RulesConfig, kind: number, seed: number, eyeRadii: number, columns = 0, check?: (s: GameState) => void): string | null {
  const s = GameState.fromLevel(lv, m, cfg, seed, columns);
  const start = startTurn(lv.view);
  const dist = s.vox.radius * eyeRadii;
  let i = 0;
  while (s.status === Status.PLAYING && s.time < 600) {
    if (i < lv.solution.length && s.freeSlot >= 0) {
      const ev = tap(s, lv.solution[i]);
      if (ev.length === 0) return `第 ${i + 1} 下点不了（第 ${lv.solution[i] + 1} 列）`;
      i++;
      check?.(s);
    }
    tick(s, 1 / 30, { eye: eyeOf(turnScript(kind, s.time, start), s.vox.center, dist) });
    check?.(s);
  }
  if (s.status !== Status.WON) return s.status === Status.STUCK ? `卡关（${s.reason}），还剩 ${s.unitsLeft} 块` : `${Math.round(s.time)} 秒还没打完，剩 ${s.unitsLeft} 块`;
  return null;
}

export { eyeAt };
