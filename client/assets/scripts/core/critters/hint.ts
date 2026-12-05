// 提示（闲着不点、「转一转」、机器人代打共用，docs/01 1.14、3.5）：先看点哪一列，点不了再看往哪边拖。
import { Vec3, isExposed } from './voxels';
import { GameState, Status, canTap, exposedOf, lookBlocks, reachable, seeable, seenFrom, tapBlock } from './rules';
import { DIRS, DragDir, Mat3, eyeOf, turned } from './turn';

/** 现在的朝向，和镜头离模型中心多远（格） */
export interface Pose {
  turn: Mat3;
  dist: number;
  /** 镜头相对模型中心在屏幕上偏多少格（模型不在屏幕正中） */
  ox?: number;
  oy?: number;
}

export interface Hint {
  /** 点哪一列；−1 = 没有 */
  tap: number;
  /** 往哪边拖、拖过多少度能看见一个等着的家的目标；null = 不用转 */
  rotate: { dir: DragDir; deg: number; home: number } | null;
}

export const eyeAt = (s: GameState, p: Pose): Vec3 => eyeOf(p.turn, s.vox.center, p.dist, p.ox ?? 0, p.oy ?? 0);

/** 每隔几度试一次、最多试到几度 */
const STEP = 15;
const MAX = 180;

/** 等着的家：现在看不见目标、别的面有 */
export function waiting(s: GameState, look: Uint8Array, only = -1): { home: number; c: number }[] {
  const wait: { home: number; c: number }[] = [];
  for (const [, h] of s.homes()) {
    if (only >= 0 && h.id !== only) continue;
    if (reachable(s, h.c, look) === 0 && seeable(s, h.c)) wait.push({ home: h.id, c: h.c });
  }
  return wait;
}

/**
 * 往哪边拖最省事：一个朝向一个朝向地试，每试一个让出一次（界面一帧试两三个，不卡）。
 * 往四个方向拖 15–180° 都看不见、可是别的朝向看得见（判卡用的 seenFrom 找到的）：先横着、再竖着往那个朝向转；
 * 哪个朝向都看不见：不指（那就是卡了，判卡见 rules.ts 的 stuck，docs/01 1.5、1.10）
 */
export function* rotateSearch(s: GameState, p: Pose, only = -1): Generator<void, Hint['rotate'], void> {
  if (s.status !== Status.PLAYING) return null;
  const look = new Uint8Array(s.vox.n);
  // 等着的家：这一面一块也看不见、别的面有。看得见的只可能是外露、没预占的那些，只算它们
  const open = new Map<number, number[]>();
  const wait: { home: number; blocks: number[] }[] = [];
  const all: number[] = [];
  for (const [, h] of s.homes()) {
    if (only >= 0 && h.id !== only) continue;
    let blocks = open.get(h.c);
    if (!blocks) {
      blocks = exposedOf(s, h.c);
      open.set(h.c, blocks);
      lookBlocks(s, eyeAt(s, p), blocks, look);
      if (blocks.length > 0 && seen(s, blocks, look, 2) === 0) all.push(...blocks);
    }
    if (blocks.length > 0 && seen(s, blocks, look, 2) === 0) wait.push({ home: h.id, blocks });
  }
  if (wait.length === 0) return null;
  yield;
  for (let deg = STEP; deg <= MAX; deg += STEP) {
    let best: Hint['rotate'] = null;
    let bestN = 0;
    for (const dir of DIRS) {
      lookBlocks(s, eyeAt(s, { ...p, turn: turned(p.turn, dir, deg) }), all, look);
      for (const w of wait) {
        const n = seen(s, w.blocks, look, 2);
        if (n > bestN) {
          bestN = n;
          best = { dir, deg, home: w.home };
        }
      }
      yield;
    }
    if (best) return best;
  }
  for (const w of wait) {
    const c = s.vox.color[w.blocks[0]];
    const d = seenFrom(s, c);
    if (d) return toward(p.turn, d, w.home);
  }
  return null;
}

/** 把模型中心指向 d 的方向转到正对镜头：先横着拖（绕竖轴）把它转到正中那一竖条上，已经在了再竖着拖 */
function toward(m: Mat3, d: readonly number[], home: number): Hint['rotate'] {
  const vx = m[0] * d[0] + m[1] * d[1] + m[2] * d[2];
  const vy = m[3] * d[0] + m[4] * d[1] + m[5] * d[2];
  const vz = m[6] * d[0] + m[7] * d[1] + m[8] * d[2];
  const a = (Math.atan2(-vx, vz) * 180) / Math.PI;
  if (Math.abs(a) >= 1) return { dir: a > 0 ? 'right' : 'left', deg: Math.abs(a), home };
  const b = (Math.atan2(vy, Math.hypot(vx, vz)) * 180) / Math.PI;
  return Math.abs(b) >= 1 ? { dir: b > 0 ? 'down' : 'up', deg: Math.abs(b), home } : null;
}

/** 这几块里还在、没预占、够这一级的有几块 */
function seen(s: GameState, blocks: readonly number[], look: Uint8Array, level: number): number {
  let n = 0;
  for (const b of blocks) if (s.alive[b] && !s.reserved[b] && look[b] >= level) n++;
  return n;
}

/** 等着的家往哪边拖最省事（一口气试完：机器人、单测用） */
export function rotateHint(s: GameState, p: Pose, only = -1): Hint['rotate'] {
  const it = rotateSearch(s, p, only);
  for (;;) {
    const r = it.next();
    if (r.done) return r.value;
  }
}

/**
 * 点哪一列：队首里挑。一次走得完的（这一面够得着的 ≥ 只数）最好，其次是这一面有活的、别的面有活的，
 * 都没有就挑离露出来最近的颜色（埋得最浅）
 */
export function tapHint(s: GameState, p: Pose): number {
  if (s.status !== Status.PLAYING || !canTap(s)) return -1;
  const look = new Uint8Array(s.vox.n);
  const eye = eyeAt(s, p);
  let best = -1;
  let bestScore = -Infinity;
  s.columns.forEach((col, i) => {
    const head = col[0];
    if (head?.t !== 'home' || tapBlock(s, i) !== null) return;
    const c = s.colors.indexOf(head.c);
    const blocks = exposedOf(s, c);
    lookBlocks(s, eye, blocks, look);
    const near = seen(s, blocks, look, 2);
    let score = near >= head.n ? 3000 + head.n : near > 0 ? 2000 + near : blocks.length > 0 ? 1000 : -depth(s, c);
    // 工作位上已经有同色的家在等，先别再放一个
    for (const [, h] of s.homes()) if (h.c === c) score -= 500;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}

/** 这种颜色没预占的块里，最浅的一块离外面隔几层 */
export function depth(s: GameState, color: number): number {
  const v = s.vox;
  const d = new Int16Array(v.n).fill(-1);
  let front: number[] = [];
  for (let b = 0; b < v.n; b++)
    if (s.alive[b] && isExposed(v, s.outside, b)) {
      d[b] = 0;
      front.push(b);
    }
  for (let k = 0; front.length > 0; k++) {
    const next: number[] = [];
    for (const b of front) {
      if (v.color[b] === color && !s.reserved[b]) return k;
      for (let f = 0; f < 6; f++) {
        const o = s.grid[v.cellOf[b] + v.step[f]];
        if (o >= 0 && d[o] < 0) {
          d[o] = k + 1;
          next.push(o);
        }
      }
    }
    front = next;
  }
  return 99;
}

export function hint(s: GameState, p: Pose): Hint {
  return { tap: tapHint(s, p), rotate: rotateHint(s, p) };
}
