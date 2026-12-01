// 用真规则自动打一局（docs/02 7.5）：会打的往前看的那一步由工具给（tools/level/fast.ts），乱点的随便点；都不用道具、不续玩。
// 镜头像人一样转（平时不动，没活了才转）；还有照参考解重放。
import { Rng } from '../rng/rng';
import { rotateHint } from './hint';
import { LevelData } from './level';
import { GameState, RulesConfig, Status, anyExposed, canTap, tap, tapBlock, tick } from './rules';
import { Mat3, eyeOf, startTurn, turned } from './turn';
import { ModelData } from './voxels';

export interface BotConfig {
  /** 镜头离模型中心多少个外接球半径（level-verify 重放参考解用） */
  eyeRadii: number;
  /** 会打的手滑（随手点一列）的概率 */
  slip: number;
}

export interface Played {
  won: boolean;
  seconds: number;
  /** 依次点了哪几列 */
  taps: number[];
  /** 最多同时有几只在飞 */
  flying: number;
}

/** 像人一样看：平时不转；手上的家这一面都没活、别的面有，才往「转一转」指的那边转过去 */
class Watcher {
  turn: Mat3;
  quiet = 0;
  readonly dist: number;

  constructor(
    readonly s: GameState,
    view: { yaw: number; pitch: number },
    eyeRadii: number,
  ) {
    this.turn = startTurn(view);
    this.dist = s.vox.radius * eyeRadii;
  }

  /** 推进 dt 秒；返回现在能不能点下一栋了（没有在途的，手上的哪一面都没活） */
  step(dt: number): boolean {
    const { s } = this;
    tick(s, dt, { eye: eyeOf(this.turn, s.vox.center, this.dist) });
    this.quiet = s.critters.length > 0 ? 0 : this.quiet + dt;
    if (s.status !== Status.PLAYING || this.quiet < 0.3) return false;
    let busy = false;
    for (const [, h] of s.homes()) if (anyExposed(s, h.c)) busy = true;
    if (!busy) return true;
    const rot = rotateHint(s, { turn: this.turn, dist: this.dist });
    // 从哪边都看不见的（藏在缝里）：不等了
    if (!rot) return this.quiet > 1;
    this.turn = turned(this.turn, rot.dir, rot.deg);
    this.quiet = 0;
    return false;
  }
}

/** 真规则下打一局（docs/02 7.5）：skill 挑点哪一列、slip 成手滑随便点；不给 skill 就一直随便点。等手上的都搬不动了再点下一栋 */
export function playBot(lv: LevelData, m: ModelData, cfg: RulesConfig, seed: number, skill: ((s: GameState, open: readonly number[]) => number) | null, o: BotConfig, ease = 0): Played {
  const s = GameState.fromLevel(lv, m, cfg, seed, ease);
  const rng = new Rng((seed * 2654435761 + 977) >>> 0);
  const w = new Watcher(s, lv.view, o.eyeRadii);
  const r: Played = { won: false, seconds: 0, taps: [], flying: 0 };
  while (s.status === Status.PLAYING && s.time < 1500) {
    const ready = w.step(0.1);
    r.flying = Math.max(r.flying, s.flying);
    if (!ready || !canTap(s)) continue;
    const open = s.columns.map((_, i) => i).filter((i) => tapBlock(s, i) === null);
    const i = skill && rng.randf() >= o.slip ? skill(s, open) : rng.pick(open);
    if (tap(s, i).length === 0) break;
    r.taps.push(i);
  }
  r.won = s.status === Status.WON;
  r.seconds = s.time;
  return r;
}

/** 照参考解点：过得了返回 null，过不了返回原因 */
export function replay(lv: LevelData, m: ModelData, cfg: RulesConfig, seed: number, eyeRadii: number, columns = 0, check?: (s: GameState) => void): string | null {
  const s = GameState.fromLevel(lv, m, cfg, seed, columns);
  const w = new Watcher(s, lv.view, eyeRadii);
  let i = 0;
  while (s.status === Status.PLAYING && s.time < 1500) {
    if (w.step(0.1) && i < lv.solution.length) {
      if (tap(s, lv.solution[i]).length === 0) return `第 ${i + 1} 下点不了（第 ${lv.solution[i] + 1} 列）`;
      i++;
    }
    check?.(s);
  }
  if (s.status !== Status.WON) return s.status === Status.STUCK ? `卡关（${s.reason}），还剩 ${s.unitsLeft} 块` : `${Math.round(s.time)} 秒还没打完，剩 ${s.unitsLeft} 块`;
  return null;
}
