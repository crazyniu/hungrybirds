// 玩法规则（纯逻辑，docs/01 第 1 节）：家队列、工作位、派、预占、搬走、过关、卡关、续玩。
// 不碰节点、存储、时间、Math.random：时间由 tick(dt) 推进，镜头位置由界面每帧传进来，随机只用带种子的 Rng。
// 同样的点击、朝向序列、种子，结果完全一样（事件按时间先后一件一件结算，和帧率无关）。
// 三个道具（加工作位、手套、大嘴）在文件末尾；机关（docs/12）以后往这里加。
import { Rng } from '../rng/rng';
import { LevelData, QueueItem, columnsFor, levelColors } from './level';
import { ModelData, Vec3, Voxels, flood, isExposed, lookAt } from './voxels';

/** config/play.json 的 rules：docs/01 1.15 那张表 */
export interface RulesConfig {
  /** 工作位上限、备用位最多几栋 */
  maxSlots: number;
  maxSpare: number;
  /** 派成一只后隔几秒再派、没派成隔几秒再试、家落到工作位上几秒后派第一只 */
  dispatchEvery: number;
  retryEvery: number;
  firstAfter: number;
  /** 去程秒数和抖动比例、抓起、回程 */
  outbound: number;
  jitter: number;
  grab: number;
  back: number;
  /** 全场在飞（来回都算）的上限 */
  maxFlying: number;
  /** 面的法线和「面中心到镜头」的夹角上限（度） */
  faceAngle: number;
  /** 看得见的表最多每几秒重算一次 */
  lookEvery: number;
  /** 挑哪一块：outer = 最外层的先（同一层里离这一栋上一块最近的），另外几种是对比用的 */
  pick: 'outer' | 'nearest_last' | 'first' | 'nearest_slot' | 'random';
  /** 卡关成立后停几秒再报；手里还有能救场的道具时停几秒 */
  stuckWait: number;
  stuckWaitRescue: number;
  /** 每列露出几排（手套只能取露出来的） */
  shown: number;
  /** 续玩一次最多搬几栋 */
  reviveMove: number;
}

/** 镜头：格子坐标系里的位置；slots 是各工作位的位置（挑法 nearest_slot 才用） */
export interface View {
  eye: Vec3;
  slots?: readonly Vec3[];
}

export enum Status {
  PLAYING,
  /** 卡关，等续玩还是放弃 */
  STUCK,
  WON,
  LOST,
}

export type StuckReason = 'SLOTS' | 'STUCK';

/** 停在工作位（备用位）上的一个家 */
export interface Home {
  id: number;
  /** 颜色号 */
  c: number;
  total: number;
  /** 还没出发的 */
  left: number;
  /** 什么时候再派 */
  next: number;
  /** 上一只挑的块，−1 = 还没派过 */
  last: number;
  /** 第几个上工作位的（续玩先搬最后放的） */
  order: number;
}

/** 在去程上的一只 */
export interface Critter {
  id: number;
  home: number;
  block: number;
  /** 什么时候到 */
  hit: number;
}

/** 一个家停在哪：工作位第 i 个，或者备用位第 i 个 */
export interface Spot {
  spare: boolean;
  i: number;
}

export type GameEvent =
  | { type: 'take'; col: number; row: number; slot: number; home: Home }
  | { type: 'advance'; col: number }
  | { type: 'dispatch'; critter: number; at: Spot; home: number; color: number; left: number; block: number; seconds: number }
  | { type: 'grab'; critter: number; block: number; left: number }
  | { type: 'empty'; at: Spot; home: number }
  | { type: 'rush'; home: number; blocks: number[] }
  | { type: 'revive'; moved: { home: number; from: number; to: number }[] }
  | { type: 'slot'; slot: number }
  | { type: 'clear'; color: number; blocks: number[]; homes: number[]; queue: { col: number; row: number }[] }
  | { type: 'stuck'; reason: StuckReason }
  | { type: 'win' }
  | { type: 'lose'; reason: StuckReason };

export class GameState {
  readonly colors: string[];
  /** 这一局的格子（搬走的变空） */
  grid: Int16Array;
  outside: Uint8Array;
  alive: Uint8Array;
  reserved: Uint8Array;
  /** 还没搬走的单位 */
  unitsLeft: number;
  /** 每列还没上工作位的，0 是队首 */
  columns: QueueItem[][];
  slots: (Home | null)[];
  spare: Home[] = [];
  /** 去程上的，先到的在前 */
  critters: Critter[] = [];
  /** 回程中的各自什么时候进家（只用来数在飞的） */
  returning: number[] = [];
  time = 0;
  speed = 1;
  status = Status.PLAYING;
  reason: StuckReason | null = null;
  /** 走空了几栋 */
  cleared = 0;
  /** 续过几次 */
  revives = 0;
  /** 点过几下 */
  taps = 0;
  stuckFor = 0;
  /** 卡关成立后停几秒再报（界面按手里有没有能救场的道具改，docs/01 1.10） */
  patience: number;
  /** 选道具的时候：停住派（在途的照常飞完），也不判卡 */
  hold = false;
  /** 块少了一块就加一：看得见的表、界面的网格都看它 */
  version = 0;
  /** 看得见的表（lookAt）：只有工作位、备用位上这几种颜色的块是准的；按哪一版、哪个镜头、什么时候算的 */
  look: Uint8Array;
  lookColors = 0;
  lookVersion = -1;
  lookAtTime = -Infinity;
  lookEye: Vec3 = [NaN, NaN, NaN];
  private nextId = 1;
  private order = 0;

  constructor(
    readonly lv: LevelData,
    readonly vox: Voxels,
    readonly cfg: RulesConfig,
    readonly rng: Rng,
  ) {
    this.colors = [];
    this.grid = vox.grid.slice();
    this.outside = vox.outside(this.grid);
    this.alive = new Uint8Array(vox.n).fill(1);
    this.reserved = new Uint8Array(vox.n);
    this.unitsLeft = vox.n;
    this.columns = [];
    this.slots = [];
    this.look = new Uint8Array(vox.n);
    this.patience = cfg.stuckWait;
  }

  static fromLevel(lv: LevelData, model: ModelData, cfg: RulesConfig, seed: number, ease = 0): GameState {
    const s = new GameState(lv, new Voxels(model), cfg, new Rng(seed));
    s.colors.push(...levelColors(lv, model));
    s.columns = columnsFor(lv, ease).map((c) => c.map((it) => ({ ...it })));
    s.slots = Array.from({ length: lv.slots }, () => null);
    lv.prefill.forEach((it, i) => (s.slots[i] = s.home(it)));
    return s;
  }

  get total(): number {
    return this.vox.n;
  }

  /** 搬走了几个单位（顶栏的进度） */
  get done(): number {
    return this.vox.n - this.unitsLeft;
  }

  /** 全场在飞的，来回都算 */
  get flying(): number {
    return this.critters.length + this.returning.length;
  }

  get freeSlot(): number {
    return this.slots.indexOf(null);
  }

  home(it: QueueItem): Home {
    const c = this.colors.indexOf(it.c);
    if (c < 0) throw new Error(`模型上没有 ${it.c}`);
    return { id: this.nextId++, c, total: it.n, left: it.n, next: this.time + this.cfg.firstAfter / this.speed, last: -1, order: this.order++ };
  }

  /** 工作位从左到右、再备用位从左到右 */
  *homes(): Generator<[Spot, Home]> {
    for (let i = 0; i < this.slots.length; i++) {
      const h = this.slots[i];
      if (h) yield [{ spare: false, i }, h];
    }
    for (let i = 0; i < this.spare.length; i++) yield [{ spare: true, i }, this.spare[i]];
  }

  find(home: number): [Spot, Home] | null {
    for (const x of this.homes()) if (x[1].id === home) return x;
    return null;
  }

  clone(): GameState {
    const s = new GameState(this.lv, this.vox, this.cfg, this.rng.clone());
    s.colors.push(...this.colors);
    s.grid = this.grid.slice();
    s.outside = this.outside.slice();
    s.alive = this.alive.slice();
    s.reserved = this.reserved.slice();
    s.unitsLeft = this.unitsLeft;
    s.columns = this.columns.map((c) => c.map((it) => ({ ...it })));
    s.slots = this.slots.map((h) => (h ? { ...h } : null));
    s.spare = this.spare.map((h) => ({ ...h }));
    s.critters = this.critters.map((b) => ({ ...b }));
    s.returning = this.returning.slice();
    s.time = this.time;
    s.speed = this.speed;
    s.status = this.status;
    s.reason = this.reason;
    s.cleared = this.cleared;
    s.revives = this.revives;
    s.taps = this.taps;
    s.stuckFor = this.stuckFor;
    s.patience = this.patience;
    s.hold = this.hold;
    s.version = this.version;
    s.nextId = this.nextId;
    s.order = this.order;
    return s;
  }

  nextCritter(): number {
    return this.nextId++;
  }
}

// ---------------------------------------------------------------- 点队首

/** 现在有没有一步能点：有空工作位、有一列还有家 */
export function canTap(s: GameState): boolean {
  return s.freeSlot >= 0 && s.columns.some((c) => c.length > 0);
}

/** 点第 col 列的队首：上最左边的空工作位；点不了返回 [] */
export function tap(s: GameState, col: number): GameEvent[] {
  const list = s.columns[col];
  const slot = s.freeSlot;
  if (s.status !== Status.PLAYING || !list || list.length === 0 || slot < 0) return [];
  const it = list.shift() as QueueItem;
  const h = s.home(it);
  s.slots[slot] = h;
  s.taps++;
  s.stuckFor = 0;
  return [
    { type: 'take', col, row: 0, slot, home: { ...h } },
    { type: 'advance', col },
  ];
}

// ---------------------------------------------------------------- 够得着

/** 看得见的表：镜头、模型或工作位上有哪几种颜色变了才重算，最多每 lookEvery 秒一次（多了一种颜色马上算） */
function see(s: GameState, view: View, now: boolean): Uint8Array {
  let mask = 0;
  for (const h of s.slots) if (h) mask |= 1 << h.c;
  for (const h of s.spare) mask |= 1 << h.c;
  const more = (mask & ~s.lookColors) !== 0;
  const [x, y, z] = s.lookEye;
  const [ex, ey, ez] = view.eye;
  const still = ex === x && ey === y && ez === z;
  const changed = more || s.lookVersion !== s.version || !still;
  if (!changed || (!now && !more && s.time - s.lookAtTime < s.cfg.lookEvery)) return s.look;
  // 镜头没动：算过的颜色里，看得见的还看得见（块只会少，不会多出来挡住），不用再算
  lookColors(s, view, mask, s.look, still ? s.lookColors : 0);
  s.lookColors = mask;
  s.lookVersion = s.version;
  s.lookAtTime = s.time;
  s.lookEye = [ex, ey, ez];
  return s.look;
}

/** 算这几种颜色（按位）的看得见的表；keep 里的颜色，原来看得见的照留 */
function lookColors(s: GameState, view: View, mask: number, into: Uint8Array, keep = 0): void {
  const cos = Math.cos((s.cfg.faceAngle * Math.PI) / 180);
  s.vox.byColor.forEach((list, c) => {
    if ((mask >> c) & 1) lookAt(s.vox, s.grid, s.outside, s.alive, view.eye, cos, into, list, ((keep >> c) & 1) === 1);
  });
}

/** 这种颜色够得着几块（level 2 = 看得见，1 = 放宽：外露、朝着镜头） */
export function reachable(s: GameState, color: number, look: Uint8Array, level = 2): number {
  let n = 0;
  for (const b of s.vox.byColor[color]) if (s.alive[b] && !s.reserved[b] && look[b] >= level) n++;
  return n;
}

/** 这种颜色外露、没预占的块有没有（不看朝向、不看遮挡） */
export function anyExposed(s: GameState, color: number): boolean {
  for (const b of s.vox.byColor[color]) if (s.alive[b] && !s.reserved[b] && isExposed(s.vox, s.outside, b)) return true;
  return false;
}

/** 这种颜色外露、没预占的块：看得见、够得着的只可能是它们 */
export function exposedOf(s: GameState, color: number): number[] {
  const out: number[] = [];
  for (const b of s.vox.byColor[color]) if (s.alive[b] && !s.reserved[b] && isExposed(s.vox, s.outside, b)) out.push(b);
  return out;
}

/** 从这个镜头看，这几块各是几级；只写这几块的（提示一个朝向一个朝向地试，用它省时间） */
export function lookBlocks(s: GameState, eye: Vec3, blocks: readonly number[], into: Uint8Array): void {
  lookAt(s.vox, s.grid, s.outside, s.alive, eye, Math.cos((s.cfg.faceAngle * Math.PI) / 180), into, blocks);
}

/** 按现在的镜头算一遍看得见的表（界面的提示、机器人用；不影响派的节奏）。给了 colors 就只算这几种颜色 */
export function lookNow(s: GameState, view: View, colors?: readonly number[]): Uint8Array {
  const into = new Uint8Array(s.vox.n);
  let mask = -1;
  if (colors) {
    mask = 0;
    for (const c of colors) mask |= 1 << c;
  }
  lookColors(s, view, mask, into);
  return into;
}

/** 挑一块（docs/01 1.6）；没有够得着的返回 −1。放宽那一级：没有在途的、谁都看不见目标、玩家也没有一步可点 */
function pick(s: GameState, h: Home, at: Spot, view: View): number {
  see(s, view, false);
  const b = choose(s, h, at, view, 2);
  if (b >= 0) return b;
  // 没有在途的、玩家也没有一步可点：要不要放宽得按这一刻的镜头判，不用前零点几秒的表
  if (s.critters.length > 0 || canTap(s)) return -1;
  const fresh = see(s, view, true);
  if (reachable(s, h.c, fresh) > 0) return choose(s, h, at, view, 2);
  for (const [, o] of s.homes()) if (reachable(s, o.c, fresh) > 0) return -1;
  return choose(s, h, at, view, 1);
}

/** 够这一级的同色块里照挑法挑一块；没有返回 −1 */
function choose(s: GameState, h: Home, at: Spot, view: View, level: number): number {
  const { alive, reserved, look } = s;
  const list = s.vox.byColor[h.c];
  const how = s.cfg.pick;
  if (how === 'first' || how === 'random') {
    const cands: number[] = [];
    for (const b of list) if (alive[b] && !reserved[b] && look[b] >= level) cands.push(b);
    return cands.length === 0 ? -1 : how === 'first' ? cands[0] : s.rng.pick(cands);
  }
  const { x, y, z, layer } = s.vox;
  let from: Vec3 = view.eye;
  if (how === 'nearest_slot' && !at.spare && view.slots?.[at.i]) from = view.slots[at.i];
  else if (h.last >= 0) from = [x[h.last] + 0.5, y[h.last] + 0.5, z[h.last] + 0.5];
  const [fx, fy, fz] = from;
  const outer = how === 'outer';
  let best = -1;
  let bestL = 256;
  let bestD = Infinity;
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    if (!alive[b] || reserved[b] || look[b] < level) continue;
    const l = outer ? layer[b] : 0;
    if (l > bestL) continue;
    const dx = x[b] + 0.5 - fx;
    const dy = y[b] + 0.5 - fy;
    const dz = z[b] + 0.5 - fz;
    const d = dx * dx + dy * dy + dz * dz;
    if (l === bestL && d >= bestD - 1e-9) continue;
    bestL = l;
    bestD = d;
    best = b;
  }
  return best;
}

// ---------------------------------------------------------------- 时间

/** 一块没了：格子空出来，外界空格往里淹 */
function remove(s: GameState, b: number): void {
  const c = s.vox.cellOf[b];
  s.alive[b] = 0;
  s.reserved[b] = 0;
  s.grid[c] = -1;
  s.unitsLeft--;
  s.version++;
  for (let f = 0; f < 6; f++) {
    if (!s.outside[c + s.vox.step[f]]) continue;
    s.outside[c] = 1;
    flood(s.vox, s.grid, s.outside, [c]);
    break;
  }
}

function leave(s: GameState, at: Spot): void {
  if (at.spare) s.spare.splice(at.i, 1);
  else s.slots[at.i] = null;
}

function dispatch(s: GameState, at: Spot, h: Home, view: View, ev: GameEvent[]): void {
  const cfg = s.cfg;
  if (s.flying >= cfg.maxFlying) {
    h.next = s.time + cfg.retryEvery / s.speed;
    return;
  }
  const b = pick(s, h, at, view);
  if (b < 0) {
    h.next = s.time + cfg.retryEvery / s.speed;
    return;
  }
  s.reserved[b] = 1;
  h.left--;
  h.last = b;
  h.next = s.time + cfg.dispatchEvery / s.speed;
  const seconds = (cfg.outbound * (1 + cfg.jitter * (2 * s.rng.randf() - 1))) / s.speed;
  const id = s.nextCritter();
  // 按到的时间排着（一样的先派的在前）
  const hit = s.time + seconds;
  let k = s.critters.length;
  while (k > 0 && s.critters[k - 1].hit > hit) k--;
  s.critters.splice(k, 0, { id, home: h.id, block: b, hit });
  ev.push({ type: 'dispatch', critter: id, at, home: h.id, color: h.c, left: h.left, block: b, seconds });
  if (h.left === 0) {
    leave(s, at);
    s.cleared++;
    ev.push({ type: 'empty', at, home: h.id });
  }
}

function grab(s: GameState, critter: Critter, ev: GameEvent[]): void {
  remove(s, critter.block);
  s.returning.push(s.time + (s.cfg.grab + s.cfg.back) / s.speed);
  ev.push({ type: 'grab', critter: critter.id, block: critter.block, left: s.unitsLeft });
  if (s.unitsLeft === 0) win(s, ev);
}

function win(s: GameState, ev: GameEvent[]): void {
  s.status = Status.WON;
  ev.push({ type: 'win' });
}

/** 进了家的不再算在飞 */
function landed(s: GameState): void {
  const r = s.returning;
  let k = 0;
  for (let i = 0; i < r.length; i++) if (r[i] > s.time) r[k++] = r[i];
  r.length = k;
}

/** 时间走 dt 秒：这段时间里该到的小家伙、该派的家按先后结算（同一刻先搬走、再按工作位从左到右派） */
export function tick(s: GameState, dt: number, view: View): GameEvent[] {
  const ev: GameEvent[] = [];
  if (s.status !== Status.PLAYING) return ev;
  const end = s.time + dt;
  for (let guard = 0; guard < 100000; guard++) {
    let t = end;
    let arrive = false;
    let spare = false;
    let at = -1;
    let home: Home | null = null;
    if (s.critters.length > 0 && s.critters[0].hit <= t) {
      t = s.critters[0].hit;
      arrive = true;
    }
    if (!s.hold) {
      for (let i = 0; i < s.slots.length; i++) {
        const h = s.slots[i];
        if (!h || h.next >= t) continue;
        t = h.next;
        home = h;
        at = i;
      }
      for (let i = 0; i < s.spare.length; i++) {
        const h = s.spare[i];
        if (h.next >= t) continue;
        t = h.next;
        home = h;
        at = i;
        spare = true;
      }
    }
    if (home) arrive = false;
    else if (!arrive) break;
    s.time = Math.max(s.time, t);
    landed(s);
    if (arrive) grab(s, s.critters.shift() as Critter, ev);
    else if (home) dispatch(s, { spare, i: at }, home, view, ev);
    if (s.status !== Status.PLAYING) return ev;
  }
  s.time = end;
  landed(s);
  const why = s.hold ? null : stuck(s);
  s.stuckFor = why === null ? 0 : s.stuckFor + dt;
  if (why !== null && s.stuckFor >= s.patience) {
    s.status = Status.STUCK;
    s.reason = why;
    ev.push({ type: 'stuck', reason: why });
  }
  return ev;
}

// ---------------------------------------------------------------- 卡关、续玩

/** 卡没卡（docs/01 1.10）：没有在途的、工作位备用位上没有一栋搬得动、也没有一步能点 */
export function stuck(s: GameState): StuckReason | null {
  if (s.status !== Status.PLAYING || s.unitsLeft === 0 || s.critters.length > 0) return null;
  if (canTap(s)) return null;
  for (const [, h] of s.homes()) if (anyExposed(s, h.c)) return null;
  return s.freeSlot < 0 ? 'SLOTS' : 'STUCK';
}

/** 续玩：工作位上最后放的几栋搬到备用位，接着派；备用位满了先一拥而上（docs/01 1.11） */
export function revive(s: GameState): GameEvent[] {
  if (s.status !== Status.STUCK) return [];
  const ev: GameEvent[] = [];
  s.status = Status.PLAYING;
  s.reason = null;
  s.stuckFor = 0;
  s.revives++;
  if (s.spare.length >= s.cfg.maxSpare) rush(s, ev);
  if (s.unitsLeft === 0) {
    win(s, ev);
    return ev;
  }
  const on = s.slots.map((h, i) => ({ h, i })).filter((x): x is { h: Home; i: number } => x.h !== null);
  const n = Math.min(s.cfg.reviveMove, on.length, s.cfg.maxSpare - s.spare.length);
  const go = on.sort((a, b) => b.h.order - a.h.order).slice(0, n);
  go.sort((a, b) => a.i - b.i);
  const moved = go.map(({ h, i }) => {
    s.slots[i] = null;
    s.spare.push(h);
    h.next = s.time + s.cfg.firstAfter / s.speed;
    return { home: h.id, from: i, to: s.spare.length - 1 };
  });
  ev.push({ type: 'revive', moved });
  return ev;
}

/** 备用位上的家一拥而上：剩下的小家伙一次全派出去，各搬一块（外露的先、编号小的先），当场结算 */
function rush(s: GameState, ev: GameEvent[]): void {
  for (const h of s.spare) {
    const all = Array.from(s.vox.byColor[h.c]).filter((b) => s.alive[b] && !s.reserved[b]);
    const out = all.filter((b) => isExposed(s.vox, s.outside, b));
    const rest = all.filter((b) => !isExposed(s.vox, s.outside, b));
    const blocks = [...out, ...rest].slice(0, h.left);
    for (const b of blocks) remove(s, b);
    h.left = 0;
    ev.push({ type: 'rush', home: h.id, blocks });
  }
  s.spare = [];
}

/** 续一次以后真能走吗（弹续玩窗之前在副本上试算） */
export function canRevive(s: GameState): boolean {
  if (s.status !== Status.STUCK) return false;
  const t = s.clone();
  revive(t);
  return t.status === Status.WON || stuck(t) === null;
}

/** 不续了 */
export function giveUp(s: GameState): GameEvent[] {
  if (s.status !== Status.STUCK) return [];
  s.status = Status.LOST;
  return [{ type: 'lose', reason: s.reason ?? 'STUCK' }];
}

/** 这一次续玩多少金币（docs/01 1.11） */
export function revivePrice(base: number, step: number, revives: number): number {
  return base + step * revives;
}

// ---------------------------------------------------------------- 三个道具（docs/01 1.12）

/** 加工作位还能不能加 */
export function canSlot(s: GameState): boolean {
  return s.status === Status.PLAYING && s.slots.length < s.cfg.maxSlots;
}

/** 加工作位：这一局多一个，到这局结束 */
export function useSlot(s: GameState): GameEvent[] {
  if (!canSlot(s)) return [];
  s.slots.push(null);
  s.stuckFor = 0;
  return [{ type: 'slot', slot: s.slots.length - 1 }];
}

/** 手套这会儿能不能用：没有空工作位、除了队首没有别的可取 */
export function gloveBlocked(s: GameState): 'noslot' | 'none' | null {
  if (s.freeSlot < 0) return 'noslot';
  return s.columns.some((c) => c.length > 1) ? null : 'none';
}

/** 手套：露出来的几排里取一栋（第 row 排），直接上最左边的空工作位；取不了返回 [] */
export function useGlove(s: GameState, col: number, row: number): GameEvent[] {
  const list = s.columns[col];
  const slot = s.freeSlot;
  if (s.status !== Status.PLAYING || !list || row < 0 || row >= Math.min(s.cfg.shown, list.length) || slot < 0) return [];
  const it = list.splice(row, 1)[0];
  const h = s.home(it);
  s.slots[slot] = h;
  s.taps++;
  s.stuckFor = 0;
  return [
    { type: 'take', col, row, slot, home: { ...h } },
    { type: 'advance', col },
  ];
}

/** 大嘴能吞这种颜色几块（没被预占的） */
export function clearable(s: GameState, color: number): number {
  let n = 0;
  for (const b of s.vox.byColor[color] ?? []) if (s.alive[b] && !s.reserved[b]) n++;
  return n;
}

/** 大嘴：吞掉一种颜色所有没被预占的单位，工作位、备用位、队列里这种颜色的家一起走掉；没有可吞的返回 [] */
export function useClear(s: GameState, color: number): GameEvent[] {
  if (s.status !== Status.PLAYING || clearable(s, color) === 0) return [];
  const blocks = Array.from(s.vox.byColor[color]).filter((b) => s.alive[b] && !s.reserved[b]);
  for (const b of blocks) remove(s, b);
  const homes: number[] = [];
  s.slots.forEach((h, i) => {
    if (h?.c !== color) return;
    homes.push(h.id);
    s.slots[i] = null;
  });
  s.spare = s.spare.filter((h) => {
    if (h.c === color) homes.push(h.id);
    return h.c !== color;
  });
  const name = s.colors[color];
  const queue: { col: number; row: number }[] = [];
  s.columns.forEach((list, col) => {
    list.forEach((it, row) => it.c === name && queue.push({ col, row }));
    s.columns[col] = list.filter((it) => it.c !== name);
  });
  s.stuckFor = 0;
  const ev: GameEvent[] = [{ type: 'clear', color, blocks, homes, queue }];
  if (s.unitsLeft === 0) win(s, ev);
  return ev;
}

// ---------------------------------------------------------------- 守恒

/** 每种颜色「没出发的小家伙数」= 「没被预占的单位数」（docs/01 1.4）；单测、level-verify 每一步都查。返回对不上的颜色名 */
export function unbalanced(s: GameState): string[] {
  const critters = s.colors.map(() => 0);
  for (const [, h] of s.homes()) critters[h.c] += h.left;
  for (const c of s.columns) for (const it of c) critters[s.colors.indexOf(it.c)] += it.n;
  const bad: string[] = [];
  s.vox.byColor.forEach((list, c) => {
    let units = 0;
    for (const b of list) if (s.alive[b] && !s.reserved[b]) units++;
    if (units !== critters[c]) bad.push(`${s.colors[c]}：${critters[c]} 只、${units} 块`);
  });
  return bad;
}
