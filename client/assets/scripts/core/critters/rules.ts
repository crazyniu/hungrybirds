// 玩法规则（纯逻辑，docs/01 第 1 节）：家队列、工作位、派、预占、搬走、过关、卡关、续玩。
// 不碰节点、存储、时间、Math.random：时间由 tick(dt) 推进，镜头位置由界面每帧传进来，随机只用带种子的 Rng。
// 同样的点击、朝向序列、种子，结果完全一样（事件按时间先后一件一件结算，和帧率无关）。
// 机关（蒙布、雪盖、双层、结伴、树洞、钥匙锁箱、冰晶区、竹笼，docs/12）在「入槽」那一节；四个道具在文件末尾。
import { Rng } from '../rng/rng';
import { BlockGroup, GLASS, HomeItem, LevelData, QueueItem, WALL, WalnutItem, cloneItem, columnsFor, floors, groupRows, homesIn, inBox, levelColors, ringAt } from './level';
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
  /** 大炮：以点中的那块为心、半径几格以内的炸掉，最多几块（docs/01 1.12） */
  cannonRadius: number;
  cannonMax: number;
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

export type StuckReason = 'SLOTS' | 'SNOW' | 'LOCK' | 'GROUP' | 'STUCK';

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
  /** 双层的下一层；没有了是 null */
  next2: { c: number; n: number } | null;
  /** 结伴的组号；−1 = 没有 */
  pair: number;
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
  | { type: 'take'; col: number; uid: number; slot: number; home: Home }
  /** 队列变了（补位、掀布、化雪、树洞吐出来……）：界面照 columns 重新对一遍 */
  | { type: 'queue' }
  /** 给结伴的让位：哪栋从第几个挪到第几个 */
  | { type: 'shift'; moves: { home: number; from: number; to: number }[] }
  | { type: 'floor'; at: Spot; home: number; c: number; n: number }
  | { type: 'key'; key: number; lock: number }
  | { type: 'ice'; box: number; left: number }
  /** 鹦鹉敲了一下果壳罩 */
  | { type: 'shell'; box: number; left: number; bird: number }
  /** 啄木鸟啄掉了这几块墙 */
  | { type: 'peck'; bird: number; blocks: number[] }
  | { type: 'cage'; slot: number; left: number }
  | { type: 'dispatch'; critter: number; at: Spot; home: number; color: number; left: number; block: number; seconds: number }
  | { type: 'grab'; critter: number; block: number; left: number }
  | { type: 'empty'; at: Spot; home: number }
  | { type: 'rush'; home: number; blocks: number[] }
  | { type: 'revive'; moved: { home: number; from: number; to: number }[] }
  | { type: 'slot'; slot: number }
  | { type: 'clear'; color: number; blocks: number[]; homes: number[]; queue: number[] }
  /** 大炮：点中的那块 at 为心炸掉的块；抵完走掉的位子上的家、队列里的家 */
  | { type: 'cannon'; at: number; blocks: number[]; homes: number[]; queue: number[] }
  | { type: 'stuck'; reason: StuckReason }
  | { type: 'win' }
  | { type: 'lose'; reason: StuckReason };

/** 一局里的一个整块：各段的块、还剩几块没搬 */
export interface Group {
  kind: BlockGroup['kind'];
  rows: number[][];
  cells: number[];
  left: number;
}

export class GameState {
  readonly colors: string[];
  /** 这一局的格子（搬走的变空） */
  grid: Int16Array;
  outside: Uint8Array;
  alive: Uint8Array;
  /** 还占着格子的块（整块里搬走了几块的，那几块还占着）；看视线的格子（玻璃不算） */
  present: Uint8Array;
  sight: Int16Array;
  /** 每块在第几个整块里（−1 = 不在） */
  groupOf: Int16Array;
  groups: Group[] = [];
  /** 还蒙着颜色的块 */
  mud: Uint8Array;
  /** 上次取走以后空出来的块、露出颜色的块（界面每帧取走） */
  voided: number[] = [];
  bared: number[] = [];
  reserved: Uint8Array;
  /** 还没搬走的单位 */
  unitsLeft: number;
  /** 每列还没上工作位的，0 是队首 */
  columns: QueueItem[][];
  slots: (Home | null)[];
  /** 每个工作位上的竹笼还要几次入槽才开；0 = 没有 */
  cages: number[] = [];
  /** 每一列的百叶窗：−1 没有，0 开着，1 关着（关着的那一列队首点不了）；shutterFree = 已经全部打开、这一局不再翻 */
  shutters: number[] = [];
  shutterFree = false;
  /** 每块在第几个冰晶区（−1 = 不在）；每区还要几次入槽才化 */
  boxOf: Int8Array;
  ice: number[] = [];
  /** 每块在第几个果壳罩里（−1 = 不在）；每个罩还要鹦鹉敲几下 */
  shellOf: Int8Array;
  shell: number[] = [];
  /** 木桩墙是第几种颜色（−1 = 这关没有）；开局一共几块墙、几只啄木鸟（一只啄掉 墙 ÷ 鸟 块，最后一只啄完剩下的） */
  wall = -1;
  wall0 = 0;
  peckers0 = 0;
  /** 玻璃是第几种颜色（−1 = 没有）；不算数的块一共几块（墙、玻璃） */
  glass = -1;
  props = 0;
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
  /** 一圈一圈搬的关（lv.ring）：每块在第几圈、每圈还剩几块、现在搬到第几圈（比它靠里的圈还不能搬）；老关 ring = null */
  ring: Uint8Array | null = null;
  ringLeft: number[] = [];
  ringNow = 0;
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
    this.present = new Uint8Array(vox.n).fill(1);
    this.sight = this.grid.slice();
    this.groupOf = new Int16Array(vox.n).fill(-1);
    this.mud = new Uint8Array(vox.n);
    this.reserved = new Uint8Array(vox.n);
    this.unitsLeft = vox.n;
    this.columns = [];
    this.slots = [];
    this.boxOf = new Int8Array(vox.n).fill(-1);
    this.shellOf = new Int8Array(vox.n).fill(-1);
    this.look = new Uint8Array(vox.n);
    this.patience = cfg.stuckWait;
  }

  static fromLevel(lv: LevelData, model: ModelData, cfg: RulesConfig, seed: number, ease = 0): GameState {
    const s = new GameState(lv, new Voxels(model), cfg, new Rng(seed));
    s.colors.push(...levelColors(lv, model));
    s.columns = columnsFor(lv, ease).map((c) => c.map(cloneItem));
    for (const c of s.columns) for (const it of c) s.mark(it);
    // 开局工作位都空着：家只能由玩家点（或用手套取）上去，没点过的一只也不派
    s.slots = Array.from({ length: lv.slots }, () => null);
    s.cages = s.slots.map((_, i) => lv.cages?.find((c) => c.slot === i)?.n ?? 0);
    s.shutters = s.columns.map((_, i) => lv.shutters?.find((x) => x.col === i)?.shut ?? -1);
    s.ice = (lv.ice ?? []).map((b) => b.n);
    (lv.ice ?? []).forEach((b, i) => {
      for (let k = 0; k < s.vox.n; k++) if (s.boxOf[k] < 0 && inBox(s.vox, k, b)) s.boxOf[k] = i;
    });
    s.shell = (lv.shells ?? []).map((b) => b.n);
    (lv.shells ?? []).forEach((b, i) => {
      for (let k = 0; k < s.vox.n; k++) if (s.shellOf[k] < 0 && inBox(s.vox, k, b)) s.shellOf[k] = i;
    });
    (lv.groups ?? []).forEach((g, i) => {
      const rows = groupRows(s.vox, g);
      const cells = rows.reduce<number[]>((a, r) => a.concat(r), []);
      for (const b of cells) s.groupOf[b] = i;
      s.groups.push({ kind: g.kind, rows, cells, left: cells.length });
    });
    for (const b of lv.mud ?? []) s.mud[b] = 1;
    // 玻璃、木桩墙不是果粒：不算进要搬的数
    s.glass = s.colors.indexOf(GLASS);
    if (s.glass >= 0) {
      s.props += s.vox.byColor[s.glass].length;
      for (const b of s.vox.byColor[s.glass]) s.sight[s.vox.cellOf[b]] = -1;
    }
    s.wall = s.colors.indexOf(WALL);
    if (s.wall >= 0) {
      s.wall0 = s.vox.byColor[s.wall].length;
      s.props += s.wall0;
      s.peckers0 = s.columns.reduce((a, c) => a + c.filter((it) => it.t === 'pecker').length, 0);
    }
    s.unitsLeft -= s.props;
    if (lv.ring) {
      const spec = lv.ring;
      s.ring = Uint8Array.from(s.vox.layer, (l) => ringAt(spec, l));
      for (let b = 0; b < s.vox.n; b++) {
        const c = s.vox.color[b];
        if (c === s.glass || c === s.wall) continue;
        s.ringLeft[s.ring[b]] = (s.ringLeft[s.ring[b]] ?? 0) + 1;
      }
      for (let g = 0; g < s.ringLeft.length; g++) s.ringLeft[g] ??= 0;
    }
    heads(s, []);
    return s;
  }

  get total(): number {
    return this.vox.n - this.props;
  }

  /** 搬走了几个单位（顶栏的进度） */
  get done(): number {
    return this.vox.n - this.props - this.unitsLeft;
  }

  /** 金色方块一共几块（颜色名 gold）。2026-12-05 起金果粒不算玩法、过关不再多给金币（docs/12 3.6），规则测试还在用 */
  get gold(): number {
    const c = this.colors.indexOf('gold');
    return c < 0 ? 0 : this.vox.byColor[c].length;
  }

  /** 全场在飞的，来回都算 */
  get flying(): number {
    return this.critters.length + this.returning.length;
  }

  /** 最左边一个能用的空工作位（竹笼锁着的不算）；没有是 −1 */
  get freeSlot(): number {
    return this.slots.findIndex((h, i) => h === null && !this.cages[i]);
  }

  /** 能用的空工作位有几个 */
  get freeSlots(): number {
    let n = 0;
    for (let i = 0; i < this.slots.length; i++) if (!this.slots[i] && !this.cages[i]) n++;
    return n;
  }

  /** 给队列里的一项编号 */
  mark(it: QueueItem): void {
    it.uid = this.nextId++;
    if (it.t === 'hollow') for (const h of it.list) h.uid = this.nextId++;
  }

  /** 这一块（整块的：它那一整块的任何一格）贴着外面 */
  open(b: number): boolean {
    const g = this.groupOf[b];
    return g < 0 ? isExposed(this.vox, this.outside, b) : this.groups[g].cells.some((c) => this.present[c] === 1 && isExposed(this.vox, this.outside, c));
  }

  /** 这一块搬不了：冻着、罩着、还蒙着颜色、还没轮到它那一圈 */
  frozen(b: number): boolean {
    const i = this.boxOf[b];
    const k = this.shellOf[b];
    return this.mud[b] === 1 || (i >= 0 && this.ice[i] > 0) || (k >= 0 && this.shell[k] > 0) || (this.ring !== null && this.ring[b] > this.ringNow);
  }

  home(it: HomeItem): Home {
    const c = this.colors.indexOf(it.c);
    if (c < 0) throw new Error(`模型上没有 ${it.c}`);
    const next2 = it.c2 !== undefined && it.n2 ? { c: this.colors.indexOf(it.c2), n: it.n2 } : null;
    return { id: this.nextId++, c, total: it.n, left: it.n, next2, pair: it.pair ?? -1, next: this.time + this.cfg.firstAfter / this.speed, last: -1, order: this.order++ };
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
    s.present = this.present.slice();
    s.sight = this.sight.slice();
    s.groupOf = this.groupOf;
    s.groups = this.groups.map((g) => ({ ...g }));
    s.mud = this.mud.slice();
    s.glass = this.glass;
    s.props = this.props;
    s.unitsLeft = this.unitsLeft;
    s.columns = this.columns.map((c) => c.map(cloneItem));
    s.cages = this.cages.slice();
    s.shutters = this.shutters.slice();
    s.shutterFree = this.shutterFree;
    s.shellOf = this.shellOf;
    s.shell = this.shell.slice();
    s.wall = this.wall;
    s.wall0 = this.wall0;
    s.peckers0 = this.peckers0;
    s.ice = this.ice.slice();
    s.boxOf = this.boxOf;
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
    s.ring = this.ring;
    s.ringLeft = this.ringLeft.slice();
    s.ringNow = this.ringNow;
    s.version = this.version;
    s.nextId = this.nextId;
    s.order = this.order;
    return s;
  }

  nextCritter(): number {
    return this.nextId++;
  }
}

// ---------------------------------------------------------------- 点队首、入槽（docs/12 1.2）

/** 同组的还在队列里的：在哪一列、第几排 */
function mates(s: GameState, group: number): { col: number; row: number; it: HomeItem }[] {
  const out: { col: number; row: number; it: HomeItem }[] = [];
  s.columns.forEach((list, col) => list.forEach((it, row) => it.t === 'home' && it.pair === group && out.push({ col, row, it })));
  return out;
}

/** 为什么取不了 */
export type TapBlock = 'none' | 'slots' | 'snow' | 'lock' | 'group' | 'room' | 'walnut' | 'shutter' | 'knot';

/** 第 col 列的队首能不能取；能取是 null。group = 同组的还没都到队首，room = 空位不够一组 */
export function tapBlock(s: GameState, col: number): TapBlock | null {
  const it = s.columns[col]?.[0];
  if (!it) return 'none';
  if (s.freeSlot < 0) return 'slots';
  if (s.shutters[col] === 1) return 'shutter';
  if (it.t === 'walnut') return 'walnut';
  if (it.t !== 'home') return 'lock';
  if (it.knot !== undefined) return 'knot';
  if (it.snow) return 'snow';
  if (it.pair === undefined) return null;
  const all = mates(s, it.pair);
  for (const m of all) {
    if (m.it.snow) return 'snow';
    if (s.shutters[m.col] === 1) return 'shutter';
    for (let r = 0; r < m.row; r++) {
      const o = s.columns[m.col][r];
      if (o.t !== 'home' || o.pair !== it.pair) return 'group';
    }
  }
  return all.length > s.freeSlots ? 'room' : null;
}

/** 现在有没有一步能点 */
export function canTap(s: GameState): boolean {
  return s.freeSlot >= 0 && s.columns.some((_, i) => tapBlock(s, i) === null);
}

/** 点第 col 列的队首：上最左边的空工作位（结伴的整组一起上）；点不了返回 [] */
export function tap(s: GameState, col: number): GameEvent[] {
  if (s.status !== Status.PLAYING || tapBlock(s, col) !== null) return [];
  const it = s.columns[col][0] as HomeItem;
  return intake(s, it.pair === undefined ? [{ col, it }] : mates(s, it.pair));
}

/** 几栋一起入槽：占连着的空位（不够连就挪一挪）、补位、各计数扣几 */
function intake(s: GameState, list: readonly { col: number; it: HomeItem }[]): GameEvent[] {
  const ev: GameEvent[] = [];
  const at = room(s, list.length, ev);
  // 取之前就在队首的核桃：这次入槽敲它们（刚露出来的不算，docs/12 2.7）
  const nuts = s.columns.map((c) => c[0]).filter((it): it is WalnutItem => it?.t === 'walnut');
  list.forEach(({ col, it }, k) => {
    const c = s.columns[col];
    c.splice(c.indexOf(it), 1);
    const h = s.home(it);
    s.slots[at[k]] = h;
    ev.push({ type: 'take', col, uid: it.uid as number, slot: at[k], home: { ...h } });
  });
  s.taps++;
  s.stuckFor = 0;
  crack(s, nuts, list.length);
  // 百叶窗：每次入槽（不管几栋）全部翻一次
  if (!s.shutterFree) s.shutters = s.shutters.map((x) => (x < 0 ? x : 1 - x));
  count(s, list.length, ev);
  return ev;
}

/** 这几颗核桃各敲 n 下，敲够了就地走掉 */
function crack(s: GameState, nuts: readonly WalnutItem[], n: number): void {
  for (const nut of nuts) {
    nut.n -= n;
    if (nut.n > 0) continue;
    for (const c of s.columns) {
      const i = c.indexOf(nut);
      if (i >= 0) c.splice(i, 1);
    }
  }
}

/** 腾出 n 个空位：连着的优先；空位够但不连着，把占着的往左靠。返回用哪几个 */
function room(s: GameState, n: number, ev: GameEvent[]): number[] {
  const free = (i: number): boolean => i < s.slots.length && !s.slots[i] && !s.cages[i];
  const run = (): number => {
    for (let i = 0; i + n <= s.slots.length; i++) {
      let k = 0;
      while (k < n && free(i + k)) k++;
      if (k === n) return i;
    }
    return -1;
  };
  let from = run();
  if (from < 0) {
    const moves: { home: number; from: number; to: number }[] = [];
    let to = 0;
    for (let i = 0; i < s.slots.length; i++) {
      const h = s.slots[i];
      if (!h) continue;
      while (s.cages[to]) to++;
      if (to < i) {
        s.slots[to] = h;
        s.slots[i] = null;
        moves.push({ home: h.id, from: i, to });
      }
      to++;
    }
    if (moves.length) ev.push({ type: 'shift', moves });
    from = run();
  }
  if (from >= 0) return Array.from({ length: n }, (_, k) => from + k);
  // 中间隔着竹笼：各占各的
  return s.slots.map((_, i) => i).filter(free).slice(0, n);
}

/** 入槽计数 n（docs/12 1.3）：补位 → 冰、笼 → 雪 → 再看一遍队首 */
function count(s: GameState, n: number, ev: GameEvent[]): void {
  heads(s, ev);
  if (n > 0) {
    s.ice.forEach((left, i) => {
      if (left <= 0) return;
      s.ice[i] = Math.max(0, left - n);
      if (s.ice[i] === 0) s.version++;
      ev.push({ type: 'ice', box: i, left: s.ice[i] });
    });
    s.cages.forEach((left, i) => {
      if (left <= 0) return;
      s.cages[i] = Math.max(0, left - n);
      ev.push({ type: 'cage', slot: i, left: s.cages[i] });
    });
    for (const c of s.columns) for (const it of c) if (it.t === 'home' && it.snow) it.snow = Math.max(0, it.snow - n) || undefined;
  }
  heads(s, ev);
  ev.push({ type: 'queue' });
}

/** 每列的队首：掀布、树洞吐一栋、钥匙飞去开锁，一直到每列队首是家、锁箱或者空 */
function heads(s: GameState, ev: GameEvent[]): void {
  for (let again = true; again; ) {
    again = false;
    for (let col = 0; col < s.columns.length; col++) {
      const list = s.columns[col];
      const it = list[0];
      if (!it) continue;
      if (it.t === 'home') it.hide = undefined;
      else if (it.t === 'hollow') {
        const h = it.list.shift();
        if (it.list.length === 0) list.shift();
        if (h) list.unshift(h);
        again = true;
      } else if (it.t === 'key') {
        list.shift();
        again = true;
        const lock = nearestLock(s, col);
        if (!lock) continue;
        s.columns[lock.col].splice(lock.row, 1);
        ev.push({ type: 'key', key: it.uid as number, lock: lock.uid });
      } else if (it.t === 'pecker') {
        list.shift();
        again = true;
        ev.push({ type: 'peck', bird: it.uid as number, blocks: peck(s) });
      } else if (it.t === 'parrot') {
        list.shift();
        again = true;
        s.shell.forEach((left, i) => {
          if (left <= 0) return;
          s.shell[i] = left - 1;
          if (s.shell[i] === 0) s.version++;
          ev.push({ type: 'shell', box: i, left: s.shell[i], bird: it.uid as number });
        });
      }
    }
  }
  // 绳结：同一时刻全组都在各自那列的队首就解开（永久）
  const tied = new Map<number, boolean>();
  s.columns.forEach((list) => list.forEach((it, row) => it.t === 'home' && it.knot !== undefined && tied.set(it.knot, (tied.get(it.knot) ?? true) && row === 0)));
  tied.forEach((free, g) => {
    if (free) for (const list of s.columns) for (const it of list) if (it.t === 'home' && it.knot === g) it.knot = undefined;
  });
  // 百叶窗：还没空的列全都有窗子时，全部打开、这一局不再翻（不然互相卡死）
  if (!s.shutterFree && s.shutters.some((x) => x >= 0) && s.columns.every((c, i) => c.length === 0 || s.shutters[i] >= 0)) openShutters(s);
}

/** 一只啄木鸟啄掉一片墙：开局的墙 ÷ 开局的鸟（往上取整）块，最后一只啄完剩下的；先挑露在外面的，再挑挨着的 */
function peck(s: GameState): number[] {
  if (s.wall < 0) return [];
  const left = Array.from(s.vox.byColor[s.wall]).filter((b) => s.alive[b]);
  const birds = s.columns.reduce((a, c) => a + c.filter((it) => it.t === 'pecker').length, 0);
  const n = birds === 0 ? left.length : Math.min(left.length, Math.ceil(s.wall0 / Math.max(1, s.peckers0)));
  const out: number[] = [];
  const { x, y, z } = s.vox;
  let from = left.find((b) => isExposed(s.vox, s.outside, b)) ?? left[0];
  const pool = new Set(left);
  while (out.length < n && from !== undefined) {
    pool.delete(from);
    out.push(from);
    let best: number | undefined;
    let d = Infinity;
    for (const b of pool) {
      const k = (x[b] - x[from]) ** 2 + (y[b] - y[from]) ** 2 + (z[b] - z[from]) ** 2;
      if (k < d) {
        d = k;
        best = b;
      }
    }
    from = best as number;
  }
  for (const b of out) {
    remove(s, b);
    s.unitsLeft++;
  }
  return out;
}

/** 敲开剩得最少的一个果壳罩 */
function shuck(s: GameState, ev: GameEvent[]): boolean {
  let best = -1;
  s.shell.forEach((n, i) => n > 0 && (best < 0 || n < s.shell[best]) && (best = i));
  if (best < 0) return false;
  s.shell[best] = 0;
  s.version++;
  ev.push({ type: 'shell', box: best, left: 0, bird: -1 });
  return true;
}

/** 墙还在、啄木鸟都没了（或者卡住了）：把墙全啄掉 */
function raze(s: GameState, ev: GameEvent[]): boolean {
  const all = s.wall < 0 ? [] : Array.from(s.vox.byColor[s.wall]).filter((b) => s.alive[b]);
  if (all.length === 0) return false;
  for (const b of all) {
    remove(s, b);
    s.unitsLeft++;
  }
  ev.push({ type: 'peck', bird: -1, blocks: all });
  return true;
}

/** 百叶窗全部打开，这一局不再翻 */
function openShutters(s: GameState): boolean {
  if (s.shutterFree || !s.shutters.some((x) => x === 1)) {
    s.shutterFree = true;
    return false;
  }
  s.shutters = s.shutters.map((x) => (x < 0 ? x : 0));
  s.shutterFree = true;
  return true;
}

/** 敲开队首里剩得最少的一颗核桃 */
function smash(s: GameState): boolean {
  let best: WalnutItem | null = null;
  for (const c of s.columns) {
    const it = c[0];
    if (it?.t === 'walnut' && (!best || it.n < best.n)) best = it;
  }
  if (best) crack(s, [best], best.n);
  return best !== null;
}

/** 解开一根绳结（先解队首里有成员的） */
function untie(s: GameState): boolean {
  let g: number | undefined;
  for (const c of s.columns) {
    const it = c[0];
    if (it?.t === 'home' && it.knot !== undefined) g = it.knot;
  }
  if (g === undefined) return false;
  for (const c of s.columns) for (const it of c) if (it.t === 'home' && it.knot === g) it.knot = undefined;
  return true;
}

/** 离第 col 列最近的锁箱：队首的先，再比列距、左右、第几排 */
function nearestLock(s: GameState, col: number): { col: number; row: number; uid: number } | null {
  let best: { col: number; row: number; uid: number } | null = null;
  let score = Infinity;
  s.columns.forEach((list, c) =>
    list.forEach((it, row) => {
      if (it.t !== 'lock') return;
      const k = (row > 0 ? 1000 : 0) + Math.abs(c - col) * 100 + c * 10 + row * 0.01;
      if (k >= score) return;
      score = k;
      best = { col: c, row, uid: it.uid as number };
    }),
  );
  return best;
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
    if ((mask >> c) & 1) lookAt(s.vox, s.sight, s.outside, s.present, view.eye, cos, into, list, ((keep >> c) & 1) === 1);
  });
  s.groups.forEach((g) => g.left > 0 && g.cells.some((b) => (mask >> s.vox.color[b]) & 1) && lookGroup(s, view.eye, cos, g, into));
}

/** 整块的：任何一格看得见，整块都算看得见 */
function lookGroup(s: GameState, eye: Vec3, cos: number, g: Group, into: Uint8Array): void {
  lookAt(s.vox, s.sight, s.outside, s.present, eye, cos, into, g.cells);
  const top = g.cells.reduce((a, b) => Math.max(a, into[b]), 0);
  for (const b of g.cells) into[b] = top;
}

/** 这种颜色够得着几块（level 2 = 看得见，1 = 放宽：外露、朝着镜头） */
export function reachable(s: GameState, color: number, look: Uint8Array, level = 2): number {
  let n = 0;
  for (const b of s.vox.byColor[color]) if (s.alive[b] && !s.reserved[b] && look[b] >= level && !s.frozen(b)) n++;
  return n;
}

/** 这种颜色外露、没预占的块有没有（不看朝向、不看遮挡） */
export function anyExposed(s: GameState, color: number): boolean {
  for (const b of s.vox.byColor[color]) if (s.alive[b] && !s.reserved[b] && !s.frozen(b) && s.open(b)) return true;
  return false;
}

/** 从四面八方看的镜头方向（球面上均匀撒的点）、离模型中心几个外接球半径 */
const AROUND = Array.from({ length: 64 }, (_, i): Vec3 => {
  const y = 1 - (2 * (i + 0.5)) / 64;
  const r = Math.sqrt(1 - y * y);
  const a = i * Math.PI * (3 - Math.sqrt(5));
  return [Math.cos(a) * r, y, Math.sin(a) * r];
});
const AROUND_DIST = 12;
/** 每局一份：哪一版模型上各颜色从哪个方向看得见（null = 哪个方向都看不见） */
const seenCache = new WeakMap<GameState, { version: number; c: Map<number, Vec3 | null> }>();

/** 这种颜色有没有一块转到某个朝向看得见（外露、没预占、没被保护，而且从四面八方某一面看过去没被挡）；判卡用 */
export function seeable(s: GameState, color: number): boolean {
  return seenFrom(s, color) !== null;
}

/** 这种颜色从哪个方向（模型中心指向镜头的单位向量）看得见一块；哪个方向都看不见返回 null。「转一转」找不到近处的朝向时往这里转 */
export function seenFrom(s: GameState, color: number): Vec3 | null {
  let memo = seenCache.get(s);
  if (!memo || memo.version !== s.version) {
    memo = { version: s.version, c: new Map() };
    seenCache.set(s, memo);
  }
  const known = memo.c.get(color);
  if (known !== undefined) return known;
  const blocks = exposedOf(s, color);
  let ok: Vec3 | null = null;
  if (blocks.length > 0) {
    const into = new Uint8Array(s.vox.n);
    const [cx, cy, cz] = s.vox.center;
    const d = s.vox.radius * AROUND_DIST;
    for (const dir of AROUND) {
      const [x, y, z] = dir;
      lookBlocks(s, [cx + x * d, cy + y * d, cz + z * d], blocks, into);
      if (blocks.some((b) => into[b] === 2)) {
        ok = dir;
        break;
      }
    }
  }
  memo.c.set(color, ok);
  return ok;
}

/** 这种颜色外露、没预占的块：看得见、够得着的只可能是它们 */
export function exposedOf(s: GameState, color: number): number[] {
  const out: number[] = [];
  for (const b of s.vox.byColor[color]) if (s.alive[b] && !s.reserved[b] && !s.frozen(b) && s.open(b)) out.push(b);
  return out;
}

/** 从这个镜头看，这几块各是几级；只写这几块的（提示一个朝向一个朝向地试，用它省时间） */
export function lookBlocks(s: GameState, eye: Vec3, blocks: readonly number[], into: Uint8Array): void {
  const cos = Math.cos((s.cfg.faceAngle * Math.PI) / 180);
  lookAt(s.vox, s.sight, s.outside, s.present, eye, cos, into, blocks);
  if (s.groups.length === 0) return;
  const seen = new Set<number>();
  for (const b of blocks) if (s.groupOf[b] >= 0) seen.add(s.groupOf[b]);
  seen.forEach((g) => lookGroup(s, eye, cos, s.groups[g], into));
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

/** 挑一块（docs/01 1.6）：只挑这个镜头看得见的；没有返回 −1（主人 2026-12-05：看不见的不许搬，去掉了「放宽」） */
function pick(s: GameState, h: Home, at: Spot, view: View): number {
  see(s, view, false);
  const b = choose(s, h, at, view, 2);
  if (b >= 0) return b;
  // 没有在途的、玩家也没有一步可点：按这一刻的镜头再看一遍，不用前零点几秒的表
  if (s.critters.length > 0 || canTap(s)) return -1;
  return reachable(s, h.c, see(s, view, true)) > 0 ? choose(s, h, at, view, 2) : -1;
}

/** 够这一级的同色块里照挑法挑一块；没有返回 −1 */
function choose(s: GameState, h: Home, at: Spot, view: View, level: number): number {
  const b = nearest(s, h, at, view, level);
  const g = b < 0 ? -1 : s.groupOf[b];
  if (g < 0) return b;
  // 整块的：一块一块不分彼此，从头一段起算（卷帘先缩远的那头）
  return s.groups[g].cells.find((k) => s.alive[k] === 1 && !s.reserved[k] && s.vox.color[k] === h.c) ?? b;
}

function nearest(s: GameState, h: Home, at: Spot, view: View, level: number): number {
  const { alive, reserved, look } = s;
  const list = s.vox.byColor[h.c];
  const how = s.cfg.pick;
  if (how === 'first' || how === 'random') {
    const cands: number[] = [];
    for (const b of list) if (alive[b] && !reserved[b] && look[b] >= level && !s.frozen(b)) cands.push(b);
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
    if (!alive[b] || reserved[b] || look[b] < level || s.frozen(b)) continue;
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

/** 一块搬走了：不在整块里的，格子当场空出来；整块的，一段搬完才空出这一段 */
function remove(s: GameState, b: number): void {
  s.alive[b] = 0;
  s.reserved[b] = 0;
  s.unitsLeft--;
  s.version++;
  if (s.ring) {
    // 这一圈搬完了：往里一圈能搬了（空的圈跳过）
    s.ringLeft[s.ring[b]]--;
    while (s.ringNow < s.ringLeft.length - 1 && s.ringLeft[s.ringNow] <= 0) s.ringNow++;
  }
  const g = s.groups[s.groupOf[b]];
  if (!g) {
    vacate(s, b);
    return;
  }
  g.left--;
  for (const row of g.rows) if (s.present[row[0]] && row.every((k) => !s.alive[k])) for (const k of row) vacate(s, k);
}

/** 格子空出来，外界空格往里淹；旁边蒙着颜色的露出来 */
function vacate(s: GameState, b: number): void {
  const c = s.vox.cellOf[b];
  s.present[b] = 0;
  s.grid[c] = -1;
  s.sight[c] = -1;
  s.voided.push(b);
  for (let f = 0; f < 6; f++) {
    const o = s.grid[c + s.vox.step[f]];
    if (o < 0 || !s.mud[o]) continue;
    s.mud[o] = 0;
    s.bared.push(o);
  }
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

/** 双层：上层派完马上换下层；没有下层返回 false */
function nextFloor(s: GameState, at: Spot, h: Home, ev: GameEvent[]): boolean {
  if (!h.next2) return false;
  h.c = h.next2.c;
  h.left = h.total = h.next2.n;
  h.next2 = null;
  h.last = -1;
  h.next = s.time + s.cfg.firstAfter / s.speed;
  ev.push({ type: 'floor', at, home: h.id, c: h.c, n: h.left });
  return true;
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
  if (h.left === 0 && nextFloor(s, at, h, ev)) return;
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

/** 卡没卡（docs/01 1.10）：没有在途的、工作位备用位上没有一栋搬得动（哪个朝向都看不见它的颜色）、也没有一步能点 */
export function stuck(s: GameState): StuckReason | null {
  if (s.status !== Status.PLAYING || s.unitsLeft === 0 || s.critters.length > 0) return null;
  if (canTap(s)) return null;
  for (const [, h] of s.homes()) if (seeable(s, h.c)) return null;
  if (s.freeSlot < 0) return 'SLOTS';
  const why = s.columns.map((_, i) => tapBlock(s, i));
  if (why.includes('snow')) return 'SNOW';
  if (why.includes('lock')) return 'LOCK';
  return why.includes('room') || why.includes('group') ? 'GROUP' : 'STUCK';
}

/** 续玩（docs/12 1.7）：先解这次的原因 → 最后放的几栋搬到备用位接着派（备用位满了先一拥而上）→ 还卡就一样一样接着解 */
export function revive(s: GameState): GameEvent[] {
  if (s.status !== Status.STUCK) return [];
  const ev: GameEvent[] = [];
  const why = s.reason;
  s.status = Status.PLAYING;
  s.reason = null;
  s.stuckFor = 0;
  s.revives++;
  for (let k = 0; k < 64 && stuck(s) !== null; k++) if (!(why === 'SNOW' ? melt(s) : why === 'LOCK' ? unlock(s, ev) : false)) break;
  if (s.spare.length >= s.cfg.maxSpare) rush(s, s.spare.splice(0), ev);
  if (s.unitsLeft > 0) {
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
    for (let k = 0; k < 64 && stuck(s) !== null; k++) {
      if (s.freeSlot >= 0 && (melt(s) || unlock(s, ev) || openShutters(s) || smash(s) || untie(s) || split(s))) {
        heads(s, ev);
        continue;
      }
      if (thaw(s, ev) || shuck(s, ev) || raze(s, ev)) continue;
      const two = s.slots.map((h, i) => (h ? i : -1)).filter((i) => i >= 0).slice(0, 2);
      if (two.length === 0) break;
      rush(s, two.map((i) => {
        const h = s.slots[i] as Home;
        s.slots[i] = null;
        return h;
      }), ev);
    }
  }
  heads(s, ev);
  ev.push({ type: 'queue' });
  if (s.unitsLeft === 0) win(s, ev);
  return ev;
}

/** 化开队首里雪最薄的一栋 */
function melt(s: GameState): boolean {
  let best: HomeItem | null = null;
  for (const c of s.columns) {
    const it = c[0];
    if (it?.t === 'home' && it.snow && (!best || it.snow < (best.snow as number))) best = it;
  }
  if (best) best.snow = undefined;
  return best !== null;
}

/** 打开最前面的一把锁 */
function unlock(s: GameState, ev: GameEvent[]): boolean {
  const lock = nearestLock(s, 0);
  if (!lock) return false;
  s.columns[lock.col].splice(lock.row, 1);
  ev.push({ type: 'key', key: -1, lock: lock.uid });
  heads(s, ev);
  return true;
}

/** 拆散队首里的一组结伴 */
function split(s: GameState): boolean {
  for (const c of s.columns) {
    const it = c[0];
    if (it?.t !== 'home' || it.pair === undefined) continue;
    for (const m of mates(s, it.pair)) m.it.pair = undefined;
    return true;
  }
  return false;
}

/** 化开剩得最少的一个冰晶区 */
function thaw(s: GameState, ev: GameEvent[]): boolean {
  let best = -1;
  s.ice.forEach((n, i) => n > 0 && (best < 0 || n < s.ice[best]) && (best = i));
  if (best < 0) return false;
  s.ice[best] = 0;
  s.version++;
  ev.push({ type: 'ice', box: best, left: 0 });
  return true;
}

/** 几个家一拥而上：剩下的小家伙（两层都算）一次全派出去，各搬一块（外露的先、编号小的先，不管冰），当场结算 */
function rush(s: GameState, list: readonly Home[], ev: GameEvent[]): void {
  for (const h of list) ev.push({ type: 'rush', home: h.id, blocks: finish(s, h) });
}

/** 一栋家剩下的小家伙一下子搬完（双层的两层一起）：同色没被预占的块，先露在外面的、不够再要里面的；返回搬走了哪几块 */
function finish(s: GameState, h: Home): number[] {
  const gone: number[] = [];
  for (const f of [{ c: h.c, n: h.left }, ...(h.next2 ? [h.next2] : [])]) {
    const all = Array.from(s.vox.byColor[f.c]).filter((b) => s.alive[b] && !s.reserved[b]);
    const out = all.filter((b) => s.open(b));
    const rest = all.filter((b) => !s.open(b));
    for (const b of [...out, ...rest].slice(0, f.n)) {
      remove(s, b);
      gone.push(b);
    }
  }
  h.left = 0;
  h.next2 = null;
  return gone;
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

// ---------------------------------------------------------------- 四个道具（docs/01 1.12）：加一格、手套、大嘴、大炮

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

/** 手套取第 col 列第 row 排要取哪几栋（结伴的整组）；取不了返回 null。队首不算：直接点就行，用手套白浪费（主人 2026-12-05） */
function gloveTake(s: GameState, col: number, row: number): { col: number; it: HomeItem }[] | null {
  const list = s.columns[col];
  const it = list?.[row];
  if (!it || row < 1 || row >= s.cfg.shown || it.t !== 'home' || it.snow || it.knot !== undefined) return null;
  const go = it.pair === undefined ? [{ col, it }] : mates(s, it.pair);
  return go.some((m) => m.it.snow) || go.length > s.freeSlots ? null : go;
}

/** 手套这会儿能不能用：没有空工作位、除了队首没有别的可取 */
export function gloveBlocked(s: GameState): 'noslot' | 'none' | null {
  if (s.freeSlot < 0) return 'noslot';
  return s.columns.some((c, i) => c.some((_, r) => r > 0 && gloveTake(s, i, r) !== null)) ? null : 'none';
}

/** 第 col 列第 row 排手套取不取得了 */
export function canGlove(s: GameState, col: number, row: number): boolean {
  return gloveTake(s, col, row) !== null;
}

/** 手套：露出来的后排里取一栋（第 row 排，不含队首），直接上最左边的空工作位；取不了返回 [] */
export function useGlove(s: GameState, col: number, row: number): GameEvent[] {
  const go = s.status === Status.PLAYING ? gloveTake(s, col, row) : null;
  return go ? intake(s, go) : [];
}

/** 大嘴能吞这种颜色几块（没被预占的） */
export function clearable(s: GameState, color: number): number {
  if (color === s.wall || color === s.glass) return 0;
  let n = 0;
  for (const b of s.vox.byColor[color] ?? []) if (s.alive[b] && !s.reserved[b]) n++;
  return n;
}

/** 大嘴：吞掉一种颜色所有没被预占的单位，工作位、备用位、队列里这种颜色的家一起走掉（双层的只走那一层）；没有可吞的返回 [] */
export function useClear(s: GameState, color: number): GameEvent[] {
  if (s.status !== Status.PLAYING || clearable(s, color) === 0) return [];
  const blocks = Array.from(s.vox.byColor[color]).filter((b) => s.alive[b] && !s.reserved[b]);
  for (const b of blocks) remove(s, b);
  const homes: number[] = [];
  const ev: GameEvent[] = [];
  const keep = (h: Home, at: Spot): boolean => {
    if (h.next2?.c === color) h.next2 = null;
    if (h.c !== color || nextFloor(s, at, h, ev)) return true;
    homes.push(h.id);
    return false;
  };
  s.slots.forEach((h, i) => {
    if (h && !keep(h, { spare: false, i })) s.slots[i] = null;
  });
  s.spare = s.spare.filter((h, i) => keep(h, { spare: true, i }));
  const name = s.colors[color];
  const queue = trimQueue(s, (h) => floors(h).filter(([c]) => c !== name));
  s.stuckFor = 0;
  ev.unshift({ type: 'clear', color, blocks, homes, queue });
  if (s.unitsLeft === 0) win(s, ev);
  else count(s, queue.length, ev);
  return ev;
}

/** 队列里的家按从前往后（第 0 排各列、第 1 排各列……，树洞里的照顺序）改层数：cut 返回还剩的层，空了整栋走掉；
 *  只剩一栋的结伴散伴、绳结散开。返回走掉的家的编号 */
function trimQueue(s: GameState, cut: (h: HomeItem) => [string, number][]): number[] {
  const gone = new Set<HomeItem>();
  const rows = Math.max(0, ...s.columns.map((c) => c.length));
  for (let r = 0; r < rows; r++)
    for (const list of s.columns) {
      const it = list[r];
      if (!it) continue;
      for (const h of homesIn(it)) {
        const left = cut(h);
        if (left.length === 0) {
          gone.add(h);
          continue;
        }
        [h.c, h.n] = left[0];
        if (left.length > 1) [h.c2, h.n2] = left[1];
        else h.c2 = h.n2 = undefined;
      }
    }
  const queue: number[] = [];
  const drop = (h: HomeItem): boolean => {
    if (!gone.has(h)) return false;
    queue.push(h.uid as number);
    return true;
  };
  s.columns = s.columns.map((list) =>
    list.filter((it) => {
      if (it.t === 'home') return !drop(it);
      if (it.t !== 'hollow') return true;
      it.list = it.list.filter((h) => !drop(h));
      return it.list.length > 0;
    }),
  );
  // 只剩一栋的结伴散伴
  for (const c of s.columns) for (const it of c) if (it.t === 'home' && it.pair !== undefined && mates(s, it.pair).length < 2) it.pair = undefined;
  // 绳结只剩一栋就散开
  for (const c of s.columns)
    for (const it of c) {
      if (it.t !== 'home' || it.knot === undefined) continue;
      const g = it.knot;
      if (s.columns.reduce((a, l) => a + l.filter((x) => x.t === 'home' && x.knot === g).length, 0) < 2) it.knot = undefined;
    }
  return queue;
}

/** 这一块大炮炸得了吗：还在、没被预订、不是墙和玻璃、不在整块里 */
function blastable(s: GameState, b: number): boolean {
  const c = s.vox.color[b];
  return s.alive[b] === 1 && !s.reserved[b] && s.groupOf[b] < 0 && c !== s.wall && c !== s.glass;
}

/** 大炮能不能用：模型上还有炸得了的块（docs/01 1.12） */
export function canCannon(s: GameState): boolean {
  if (s.status !== Status.PLAYING) return false;
  for (let b = 0; b < s.vox.n; b++) if (blastable(s, b)) return true;
  return false;
}

/** 大炮打在块 b 上会炸掉哪几块：以 b 为心、半径 cannonRadius 格以内炸得了的，近的先，最多 cannonMax 块；b 不在了返回 [] */
export function blastAt(s: GameState, b: number): number[] {
  if (b < 0 || b >= s.vox.n || !s.alive[b]) return [];
  const { x, y, z } = s.vox;
  const r2 = s.cfg.cannonRadius * s.cfg.cannonRadius;
  const hit: [number, number][] = [];
  for (let k = 0; k < s.vox.n; k++) {
    if (!blastable(s, k)) continue;
    const d = (x[k] - x[b]) ** 2 + (y[k] - y[b]) ** 2 + (z[k] - z[b]) ** 2;
    if (d <= r2) hit.push([d, k]);
  }
  hit.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  return hit.slice(0, s.cfg.cannonMax).map((h) => h[1]);
}

/**
 * 大炮（主人 2026-12-05）：点模型上一处，那一片炸没——以点中的块为心、一个球里的块（露没露出来都算）一下子没了，里面的颜色露出来。
 * 炸掉的块照「没出发的小家伙 = 没预订的块」抵账：先抵位子上的家（工作位从左到右、再备用位，双层的上层先），
 * 不够再抵队列里的家（从队首往后）；抵完的家走掉。在飞的照常飞完。炸不了返回 []
 */
export function useCannon(s: GameState, at: number): GameEvent[] {
  if (s.status !== Status.PLAYING) return [];
  const blocks = blastAt(s, at);
  if (blocks.length === 0) return [];
  const due = s.colors.map(() => 0);
  for (const b of blocks) {
    due[s.vox.color[b]]++;
    remove(s, b);
  }
  const take = (c: number, n: number): number => {
    const m = Math.min(n, due[c]);
    due[c] -= m;
    return n - m;
  };
  const ev: GameEvent[] = [];
  const homes: number[] = [];
  const keep = (h: Home, at: Spot): boolean => {
    h.left = take(h.c, h.left);
    if (h.next2) {
      h.next2.n = take(h.next2.c, h.next2.n);
      if (h.next2.n === 0) h.next2 = null;
    }
    if (h.left > 0 || nextFloor(s, at, h, ev)) return true;
    homes.push(h.id);
    s.cleared++;
    return false;
  };
  s.slots.forEach((h, i) => {
    if (h && !keep(h, { spare: false, i })) s.slots[i] = null;
  });
  s.spare = s.spare.filter((h, i) => keep(h, { spare: true, i }));
  const queue = trimQueue(s, (h) =>
    floors(h)
      .map(([c, n]): [string, number] => [c, take(s.colors.indexOf(c), n)])
      .filter(([, n]) => n > 0),
  );
  s.stuckFor = 0;
  ev.unshift({ type: 'cannon', at, blocks, homes, queue });
  if (s.unitsLeft === 0) win(s, ev);
  else count(s, queue.length, ev);
  return ev;
}

// ---------------------------------------------------------------- 守恒

/** 每种颜色「没出发的小家伙数」= 「没被预占的单位数」（docs/01 1.4）；单测、level-verify 每一步都查。返回对不上的颜色名 */
export function unbalanced(s: GameState): string[] {
  const critters = s.colors.map(() => 0);
  for (const [, h] of s.homes()) {
    critters[h.c] += h.left;
    if (h.next2) critters[h.next2.c] += h.next2.n;
  }
  for (const c of s.columns) for (const it of c) for (const h of homesIn(it)) for (const [name, n] of floors(h)) critters[s.colors.indexOf(name)] += n;
  const bad: string[] = [];
  s.vox.byColor.forEach((list, c) => {
    if (c === s.wall || c === s.glass) return;
    let units = 0;
    for (const b of list) if (s.alive[b] && !s.reserved[b]) units++;
    if (units !== critters[c]) bad.push(`${s.colors[c]}：${critters[c]} 只、${units} 块`);
  });
  return bad;
}
