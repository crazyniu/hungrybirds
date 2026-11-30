// 爬行路线（纯逻辑，docs/04 10.4）：落在目标附近的外表面，沿表面爬 1–3 格到目标那一面。
// 一个落脚点 = 哪一块的哪一面；往前走一格只有三种：平着过去、前面有墙爬上去、翻过棱到侧面。
import type { Rng } from '../rng/rng';
import { FACES, Vec3, Voxels, faceSeen } from './voxels';

/** 落脚点：第 b 块的第 f 面（voxels.ts 的 FACES） */
export interface Foot {
  b: number;
  f: number;
}

/** 一段爬行：feet 从落点到目标，dirs 是每一步往哪走（FACES 的下标，比 feet 少一个） */
export interface Crawl {
  feet: Foot[];
  dirs: number[];
}

/** config/play.json 的 critter.crawl */
export interface CrawlConfig {
  /** 爬几格：最少、最多；爬一格几秒（1 倍速、去程按 outbound 算的时候） */
  min: number;
  max: number;
  step: number;
  /** 爬的时间最多占去程几成 */
  most: number;
  /** 落脚的面朝镜头的程度（法线和视线夹角的余弦）至少这么多 */
  face: number;
}

/** 从一个落脚点往面内的 d 方向走一格，落在哪 */
export function stepOn(v: Voxels, grid: Int16Array, at: Foot, d: number): Foot {
  const c = v.cellOf[at.b];
  const wall = grid[c + v.step[at.f] + v.step[d]];
  if (wall >= 0) return { b: wall, f: d ^ 1 };
  const flat = grid[c + v.step[d]];
  if (flat >= 0) return { b: flat, f: at.f };
  return { b: at.b, f: d };
}

/** 走这一步的反方向：从 next 回到 at 要往哪走 */
export function backDir(at: Foot, d: number, next: Foot): number {
  // 平着走：反过来；爬墙：墙脚在原来那一面的里侧；翻棱：原来那一面就在上面
  if (next.f === at.f) return d ^ 1;
  return next.b === at.b ? at.f : at.f ^ 1;
}

/** 面中心（格子坐标） */
function center(v: Voxels, at: Foot): [number, number, number] {
  const n = FACES[at.f];
  return [v.x[at.b] + 0.5 + n[0] * 0.5, v.y[at.b] + 0.5 + n[1] * 0.5, v.z[at.b] + 0.5 + n[2] * 0.5];
}

/** 这一面朝镜头的程度 */
export function facing(v: Voxels, at: Foot, eye: Vec3): number {
  const c = center(v, at);
  const n = FACES[at.f];
  const dx = eye[0] - c[0];
  const dy = eye[1] - c[1];
  const dz = eye[2] - c[2];
  return (n[0] * dx + n[1] * dy + n[2] * dz) / (Math.hypot(dx, dy, dz) || 1);
}

/** 目标的哪一面：贴着外面、看得见、最朝着镜头的那一面；都看不见就贴着外面、最朝着镜头的；−1 = 没有一面露着 */
export function bestFace(v: Voxels, grid: Int16Array, outside: Uint8Array, b: number, eye: Vec3): number {
  let best = -1;
  let score = -Infinity;
  for (let f = 0; f < 6; f++) {
    if (!outside[v.cellOf[b] + v.step[f]]) continue;
    const k = facing(v, { b, f }, eye);
    const s = k + (k > 0 && faceSeen(v, grid, b, f, eye) ? 2 : 0);
    if (s > score) {
      score = s;
      best = f;
    }
  }
  return best;
}

/**
 * 给目标 b 定一条爬行路线。落点从目标沿表面往外找：朝着镜头、看得见、没被别的小家伙预占（free）的，
 * 爱从下面（down 那一侧，小家伙飞来的方向）上来。周围没有合适的就直接落在目标上（0 格）
 */
export function planCrawl(v: Voxels, grid: Int16Array, outside: Uint8Array, b: number, eye: Vec3, down: Vec3, free: (b: number) => boolean, o: CrawlConfig, rng: Rng): Crawl {
  const f = Math.max(0, bestFace(v, grid, outside, b, eye));
  const goal: Foot = { b, f };
  const none: Crawl = { feet: [goal], dirs: [] };
  if (o.max <= 0) return none;
  // 从目标往外一圈一圈找，记下从哪一步来的
  const key = (x: Foot): number => x.b * 6 + x.f;
  const from = new Map<number, { prev: Foot; dir: number } | null>([[key(goal), null]]);
  let ring: Foot[] = [goal];
  let best: Foot | null = null;
  let score = -Infinity;
  const mid = center(v, goal);
  for (let k = 1; k <= o.max; k++) {
    const next: Foot[] = [];
    for (const at of ring)
      for (let d = 0; d < 6; d++) {
        if (d >> 1 === at.f >> 1) continue;
        const to = stepOn(v, grid, at, d);
        if (from.has(key(to)) || (to.b !== b && !free(to.b))) continue;
        const look = facing(v, to, eye);
        if (look < o.face || !faceSeen(v, grid, to.b, to.f, eye)) continue;
        from.set(key(to), { prev: at, dir: backDir(at, d, to) });
        next.push(to);
        if (k < o.min || to.b === b) continue;
        const c = center(v, to);
        const low = (c[0] - mid[0]) * down[0] + (c[1] - mid[1]) * down[1] + (c[2] - mid[2]) * down[2];
        const s = rng.randf() * 0.9 + look * 0.5 + low * 0.3 + k * 0.35;
        if (s > score) {
          score = s;
          best = to;
        }
      }
    ring = next;
  }
  if (!best) return none;
  const feet: Foot[] = [];
  const dirs: number[] = [];
  let at: Foot = best;
  for (;;) {
    feet.push(at);
    const p = from.get(key(at));
    if (!p) break;
    dirs.push(p.dir);
    at = p.prev;
  }
  return { feet, dirs };
}

/** 爬的这一段占多久：一格 step 秒（按 outbound 秒的去程算），和去程一起按比例缩 */
export function crawlSeconds(steps: number, seconds: number, outbound: number, o: CrawlConfig): number {
  return seconds * Math.min(o.most, (steps * o.step) / outbound);
}

/** 爬到 u（0–1）的姿势：位置、法线、朝向（格子坐标，写进 p、n、d） */
export function crawlPose(v: Voxels, w: Crawl, u: number, p: number[], n: number[], d: number[]): void {
  const steps = w.dirs.length;
  if (steps === 0) {
    const g = w.feet[0];
    const c = center(v, g);
    const t = FACES[g.f >> 1 === 1 ? 5 : 2];
    for (let a = 0; a < 3; a++) {
      p[a] = c[a];
      n[a] = FACES[g.f][a];
      d[a] = t[a];
    }
    return;
  }
  const s = Math.max(0, Math.min(1, u)) * steps;
  const here = along(v, w, s);
  // 朝向：前后各看一点点
  const a0 = along(v, w, Math.max(0, s - 0.06));
  const a1 = along(v, w, Math.min(steps, s + 0.06));
  // 法线：快到棱的时候往下一面的法线歪过去
  const k = Math.min(steps - 1, Math.floor(s));
  const r = s - k;
  const na = FACES[w.feet[k].f];
  const nb = FACES[w.feet[k + 1].f];
  const m = r < 0.2 ? 0 : r > 0.8 ? 1 : (r - 0.2) / 0.6;
  const e = m * m * (3 - 2 * m);
  let ln = 0;
  for (let a = 0; a < 3; a++) {
    n[a] = na[a] * (1 - e) + nb[a] * e;
    ln += n[a] * n[a];
  }
  ln = Math.sqrt(ln) || 1;
  let dot = 0;
  for (let a = 0; a < 3; a++) {
    n[a] /= ln;
    p[a] = here[a];
    d[a] = a1[a] - a0[a];
    dot += d[a] * n[a];
  }
  let ld = 0;
  for (let a = 0; a < 3; a++) {
    d[a] -= n[a] * dot;
    ld += d[a] * d[a];
  }
  ld = Math.sqrt(ld);
  if (ld < 1e-6) {
    const t = FACES[w.dirs[k]];
    for (let a = 0; a < 3; a++) d[a] = t[a];
    return;
  }
  for (let a = 0; a < 3; a++) d[a] /= ld;
}

/** 第 k 步走过的那条棱的中点 */
function edge(v: Voxels, w: Crawl, k: number): [number, number, number] {
  const c = center(v, w.feet[k]);
  const t = FACES[w.dirs[k]];
  return [c[0] + t[0] * 0.5, c[1] + t[1] * 0.5, c[2] + t[2] * 0.5];
}

/**
 * 侧对镜头的面上身子往镜头抬：法线和视线夹角的余弦至少 min，不然正对着看只剩一条线，认不出是谁。头还朝着走的方向。
 * n、d 是法线、朝向，就地改；eye 是往镜头的方向；三个都是单位向量。返回抬了的角的正弦（脚那一边留在表面上，中心要跟着抬起来）。
 * 背对镜头的面越背越少抬：反正挡着，抬了反而从边上冒出来
 */
export function lean(n: number[], d: number[], eye: readonly number[], min: number): number {
  const dot = n[0] * eye[0] + n[1] * eye[1] + n[2] * eye[2];
  if (dot >= min) return 0;
  const x = n[1] * eye[2] - n[2] * eye[1];
  const y = n[2] * eye[0] - n[0] * eye[2];
  const z = n[0] * eye[1] - n[1] * eye[0];
  const l = Math.hypot(x, y, z);
  if (l < 1e-6) return 0;
  const k = Math.max(0, Math.min(1, 1 + dot / LEAN_BACK));
  const turn = (Math.acos(Math.max(-1, dot)) - Math.acos(min)) * k * k * (3 - 2 * k);
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const a = [x / l, y / l, z / l];
  for (const v of [n, d]) {
    const along = (a[0] * v[0] + a[1] * v[1] + a[2] * v[2]) * (1 - cos);
    const c = [a[1] * v[2] - a[2] * v[1], a[2] * v[0] - a[0] * v[2], a[0] * v[1] - a[1] * v[0]];
    for (let i = 0; i < 3; i++) v[i] = v[i] * cos + c[i] * sin + a[i] * along;
  }
  return sin;
}

/** 背对镜头到这个程度（余弦的相反数）就不抬了 */
const LEAN_BACK = 0.3;

/** 走了 s 步在哪：面中心 → 棱 → 下一个面中心，拐弯的面里走一段弧 */
function along(v: Voxels, w: Crawl, s: number): [number, number, number] {
  const steps = w.dirs.length;
  // 第 i 个面占 [i − 0.5, i + 0.5]：从来的棱进、从去的棱出，中间绕着面中心弯
  const i = Math.max(0, Math.min(steps, Math.round(s)));
  const c = center(v, w.feet[i]);
  const a = i > 0 ? edge(v, w, i - 1) : c;
  const b = i < steps ? edge(v, w, i) : c;
  const t0 = i > 0 ? i - 0.5 : 0;
  const t1 = i < steps ? i + 0.5 : steps;
  const t = t1 > t0 ? Math.max(0, Math.min(1, (s - t0) / (t1 - t0))) : 0;
  const q = 1 - t;
  // 头尾两个面只有半段，走直线
  if (i === 0 || i === steps) return [a[0] * q + b[0] * t, a[1] * q + b[1] * t, a[2] * q + b[2] * t];
  return [0, 1, 2].map((x) => q * q * a[x] + 2 * q * t * c[x] + t * t * b[x]) as [number, number, number];
}
