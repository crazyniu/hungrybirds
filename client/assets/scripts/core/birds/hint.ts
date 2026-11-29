// 提示（闲着不点、「转一转」、机器人代打共用，docs/01 1.14、3.5）：先看点哪一列，点不了再看往哪边拖。
import { Vec3, isExposed } from './voxels';
import { GameState, Status, anyExposed, canTap, lookNow, reachable } from './rules';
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
  /** 往哪边拖、拖过多少度能看见一栋等着的屋的目标；null = 不用转 */
  rotate: { dir: DragDir; deg: number; house: number } | null;
}

export const eyeAt = (s: GameState, p: Pose): Vec3 => eyeOf(p.turn, s.vox.center, p.dist, p.ox ?? 0, p.oy ?? 0);

/** 每隔几度试一次、最多试到几度 */
const STEP = 15;
const MAX = 180;

/** 等着的屋：现在看不见目标、别的面有 */
export function waiting(s: GameState, look: Uint8Array, only = -1): { house: number; c: number }[] {
  const wait: { house: number; c: number }[] = [];
  for (const [, h] of s.houses()) {
    if (only >= 0 && h.id !== only) continue;
    if (reachable(s, h.c, look) === 0 && anyExposed(s, h.c)) wait.push({ house: h.id, c: h.c });
  }
  return wait;
}

/** 往哪边拖最省事：一个朝向一个朝向地试，每试一个让出一次（界面一帧试两三个，不卡） */
export function* rotateSearch(s: GameState, p: Pose, only = -1): Generator<void, Hint['rotate'], void> {
  if (s.status !== Status.PLAYING) return null;
  const wait = waiting(s, lookNow(s, { eye: eyeAt(s, p) }), only);
  if (wait.length === 0) return null;
  yield;
  for (let deg = STEP; deg <= MAX; deg += STEP) {
    let best: Hint['rotate'] = null;
    let bestN = 0;
    for (const dir of DIRS) {
      const l = lookNow(s, { eye: eyeAt(s, { ...p, turn: turned(p.turn, dir, deg) }) });
      for (const w of wait) {
        const n = reachable(s, w.c, l);
        if (n > bestN) {
          bestN = n;
          best = { dir, deg, house: w.house };
        }
      }
      yield;
    }
    if (best) return best;
  }
  return null;
}

/** 等着的屋往哪边拖最省事（一口气试完：机器人、单测用） */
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
  const look = lookNow(s, { eye: eyeAt(s, p) });
  let best = -1;
  let bestScore = -Infinity;
  s.columns.forEach((col, i) => {
    const head = col[0];
    if (!head) return;
    const c = s.colors.indexOf(head.c);
    const near = reachable(s, c, look);
    let score = near >= head.n ? 3000 + head.n : near > 0 ? 2000 + near : anyExposed(s, c) ? 1000 : -depth(s, c);
    // 枝头上已经有同色的屋在等，先别再放一栋
    for (const [, h] of s.houses()) if (h.c === c) score -= 500;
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
