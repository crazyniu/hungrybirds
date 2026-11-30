// 普通、乱点两种机器人的快版（docs/02 7.4、7.5）：和 bot.ts 的 playBlind 同样的规则、同样的种子，一局的每一下点击、输赢、秒数都一样，
// 只是每个面到每个镜头的射线上有哪几块先记好，一局里顺着往后找（块只会少），不用每次重走射线，快四五倍。
// 爬山和定稿复核都用它；--check 另外抽几十局和 playBlind 对一遍，对不上就报错。
import type { RulesConfig, View } from '../../assets/scripts/core/critters/rules';
import { ModelData, Voxels, lookAt } from '../../assets/scripts/core/critters/voxels';
import { Rng } from '../../assets/scripts/core/rng/rng';
import type { Cols } from './fast';

export interface BlindResult {
  won: boolean;
  seconds: number;
  taps: number[];
  /** 最挤的时候几栋在干等（哪一面都没有它的活） */
  jam: number;
}

/** 一种颜色的候选块里，没在表里的 */
const NONE = -1;

export class Blind {
  readonly v: Voxels;
  private readonly eyes: View['eye'][];
  private readonly cos: number;
  // ---- 一局的状态
  private readonly grid: Int16Array;
  private readonly outside: Uint8Array;
  private readonly outside0: Uint8Array;
  private readonly alive: Uint8Array;
  private readonly reserved: Uint8Array;
  /** 每种颜色外露、没人要的块，和每块在表里第几个 */
  private readonly cand: Int32Array[];
  private readonly candN: Int32Array;
  private readonly at: Int32Array;
  /** 最近一次算的：每种颜色看得见的块（后来被人要走的还在里面，挑的时候跳过） */
  private readonly seen: Int32Array[];
  private readonly seenN: Int32Array;
  /** 朝向 × 块 × 轴：朝着镜头、角度够的那一面，射线上依次有哪几块（开局的样子）；一局里走到第几块了（到头 = 通的）。角度不够的面 from = to = −1 */
  private readonly from: Int32Array;
  private readonly to: Int32Array;
  private readonly ray: Int16Array;
  private readonly cur: Int32Array;
  /** 朝向 × 块：看见过 */
  private readonly vis: Uint8Array;
  private readonly stack: number[] = [];

  constructor(
    m: ModelData,
    private readonly cfg: RulesConfig,
    private readonly slotCount: number,
  ) {
    const v = (this.v = new Voxels(m));
    const d = v.radius * 14;
    const c = v.center;
    this.eyes = [];
    for (let x = -1; x <= 1; x++)
      for (let y = -1; y <= 1; y++)
        for (let z = -1; z <= 1; z++) {
          const l = Math.hypot(x, y, z);
          if (l > 0) this.eyes.push([c[0] + (x / l) * d, c[1] + (y / l) * d, c[2] + (z / l) * d]);
        }
    this.cos = Math.cos((cfg.faceAngle * Math.PI) / 180);
    const cos2 = this.cos * this.cos;
    this.grid = v.grid.slice();
    this.outside0 = v.outside(v.grid);
    this.outside = this.outside0.slice();
    this.alive = new Uint8Array(v.n);
    this.reserved = new Uint8Array(v.n);
    this.cand = v.byColor.map((l) => new Int32Array(l.length));
    this.candN = new Int32Array(v.byColor.length);
    this.at = new Int32Array(v.n);
    this.seen = v.byColor.map((l) => new Int32Array(l.length));
    this.seenN = new Int32Array(v.byColor.length);
    const E = this.eyes.length;
    this.vis = new Uint8Array(v.n * E);
    this.from = new Int32Array(v.n * E * 3).fill(-1);
    this.to = new Int32Array(v.n * E * 3).fill(-1);
    const all: number[] = [];
    for (let e = 0; e < E; e++)
      for (let b = 0; b < v.n; b++) {
        const eye = this.eyes[e];
        const p = [eye[0] - v.x[b] - 0.5, eye[1] - v.y[b] - 0.5, eye[2] - v.z[b] - 0.5];
        const m2 = p[0] * p[0] + p[1] * p[1] + p[2] * p[2];
        for (let a = 0; a < 3; a++) {
          const dot = Math.abs(p[a]) - 0.5;
          if (dot <= 0 || dot * dot < cos2 * (m2 - p[a] * p[a] + dot * dot)) continue;
          const i = (e * v.n + b) * 3 + a;
          this.from[i] = all.length;
          this.trace(b, a, p, all);
          this.to[i] = all.length;
        }
      }
    this.ray = Int16Array.from(all);
    this.cur = this.from.slice();
  }

  /** 第 b 块第 a 轴朝镜头的那一面，到镜头的射线上有哪几块（面外侧那一格也算）；p = 块中心到镜头。走法和 voxels.ts 的 lineClear 一样 */
  private trace(b: number, a: number, p: readonly number[], into: number[]): void {
    const { v } = this;
    const { sx: nx, sy: ny, sz: nz, px, grid } = v;
    const pxy = px * v.py;
    const g = p[a] > 0 ? 1 : -1;
    let c = v.cellOf[b] + (a === 0 ? g : a === 1 ? g * px : g * pxy);
    let cx = v.x[b] + (a === 0 ? g : 0);
    let cy = v.y[b] + (a === 1 ? g : 0);
    let cz = v.z[b] + (a === 2 ? g : 0);
    if (grid[c] >= 0) into.push(grid[c]);
    const x = v.x[b] + 0.5 + (a === 0 ? g * 0.5 : 0);
    const y = v.y[b] + 0.5 + (a === 1 ? g * 0.5 : 0);
    const z = v.z[b] + 0.5 + (a === 2 ? g * 0.5 : 0);
    const dx = a === 0 ? p[0] - g * 0.5 : p[0];
    const dy = a === 1 ? p[1] - g * 0.5 : p[1];
    const dz = a === 2 ? p[2] - g * 0.5 : p[2];
    const tdx = dx === 0 ? Infinity : Math.abs(1 / dx);
    const tdy = dy === 0 ? Infinity : Math.abs(1 / dy);
    const tdz = dz === 0 ? Infinity : Math.abs(1 / dz);
    let tx = dx > 0 ? (cx + 1 - x) / dx : dx < 0 ? (cx - x) / dx : Infinity;
    let ty = dy > 0 ? (cy + 1 - y) / dy : dy < 0 ? (cy - y) / dy : Infinity;
    let tz = dz > 0 ? (cz + 1 - z) / dz : dz < 0 ? (cz - z) / dz : Infinity;
    const sx = dx > 0 ? 1 : -1;
    const sy = dy > 0 ? 1 : -1;
    const sz = dz > 0 ? 1 : -1;
    for (;;) {
      let t: number;
      if (tx <= ty && tx <= tz) {
        t = tx;
        tx += tdx;
        cx += sx;
        c += sx;
        if (cx < 0 || cx >= nx) return;
      } else if (ty <= tz) {
        t = ty;
        ty += tdy;
        cy += sy;
        c += sy * px;
        if (cy < 0 || cy >= ny) return;
      } else {
        t = tz;
        tz += tdz;
        cz += sz;
        c += sz * pxy;
        if (cz < 0 || cz >= nz) return;
      }
      if (t >= 1) return;
      if (cx >= 0 && cy >= 0 && cz >= 0 && grid[c] >= 0) into.push(grid[c]);
    }
  }

  /** 这种颜色外露、没人要的有几块 */
  exposed(c: number): number {
    return this.candN[c];
  }

  private add(b: number): void {
    if (this.at[b] !== NONE || !this.alive[b] || this.reserved[b]) return;
    const c = this.v.color[b];
    this.at[b] = this.candN[c];
    this.cand[c][this.candN[c]++] = b;
  }

  private drop(b: number): void {
    const i = this.at[b];
    if (i === NONE) return;
    const c = this.v.color[b];
    const list = this.cand[c];
    const last = list[--this.candN[c]];
    list[i] = last;
    this.at[last] = i;
    this.at[b] = NONE;
  }

  private isOut(b: number): boolean {
    const { outside, v } = this;
    const c = v.cellOf[b];
    const s = v.step;
    return (outside[c + s[0]] | outside[c + s[1]] | outside[c + s[2]] | outside[c + s[3]] | outside[c + s[4]] | outside[c + s[5]]) !== 0;
  }

  private reset(): void {
    const { v } = this;
    this.grid.set(v.grid);
    this.outside.set(this.outside0);
    this.alive.fill(1);
    this.reserved.fill(0);
    this.at.fill(NONE);
    this.candN.fill(0);
    this.seenN.fill(0);
    this.vis.fill(0);
    this.cur.set(this.from);
    for (let b = 0; b < v.n; b++) if (this.isOut(b)) this.add(b);
  }

  private gone(b: number): void {
    const { v, grid, outside, stack } = this;
    const cell = v.cellOf[b];
    this.drop(b);
    this.alive[b] = 0;
    this.reserved[b] = 0;
    grid[cell] = -1;
    const st = v.step;
    if (!(outside[cell + st[0]] | outside[cell + st[1]] | outside[cell + st[2]] | outside[cell + st[3]] | outside[cell + st[4]] | outside[cell + st[5]])) return;
    outside[cell] = 1;
    stack.push(cell);
    while (stack.length > 0) {
      const c = stack.pop() as number;
      for (let f = 0; f < 6; f++) {
        const q = c + st[f];
        const o = grid[q];
        if (o >= 0) this.add(o);
        else if (!outside[q]) {
          // 封死在里面的空洞露了气（模型外面那一圈开局就是外界）
          outside[q] = 1;
          stack.push(q);
        }
      }
    }
  }

  /** 从第 e 个镜头把这几种颜色（按位）看得见的块列出来 */
  private compute(mask: number, e: number): void {
    const { cand, candN, seen, seenN, alive, to, ray, cur, vis } = this;
    const base = e * this.v.n;
    for (let c = 0; c < cand.length; c++) {
      if (!((mask >> c) & 1)) continue;
      const list = cand[c];
      const into = seen[c];
      const len = candN[c];
      let k = 0;
      for (let j = 0; j < len; j++) {
        const b = list[j];
        const i = base + b;
        if (vis[i] === 0) {
          const f = i * 3;
          let ok = 0;
          for (let w = f; w < f + 3; w++) {
            let q = cur[w];
            if (q < 0) continue;
            const end = to[w];
            while (q < end && alive[ray[q]] === 0) q++;
            cur[w] = q;
            if (q < end) continue;
            ok = 1;
            break;
          }
          if (ok === 0) continue;
          vis[i] = 1;
        }
        into[k++] = b;
      }
      seenN[c] = k;
    }
  }

  /** 看得见的里面最外层的、离 (fx, fy, fz) 最近的；一样近的挑编号小的 */
  private nearest(c: number, fx: number, fy: number, fz: number): number {
    const list = this.seen[c];
    const len = this.seenN[c];
    const { layer, x, y, z } = this.v;
    const at = this.at;
    let best = -1;
    let bestL = 256;
    let bestD = Infinity;
    for (let q = 0; q < len; q++) {
      const b = list[q];
      const l = layer[b];
      if (l > bestL || at[b] === NONE) continue;
      const dx = x[b] + 0.5 - fx;
      const dy = y[b] + 0.5 - fy;
      const dz = z[b] + 0.5 - fz;
      const d = dx * dx + dy * dy + dz * dz;
      if (l === bestL && (d > bestD + 1e-9 || (d >= bestD - 1e-9 && b > best))) continue;
      bestL = l;
      bestD = d;
      best = b;
    }
    return best;
  }

  /** 一局，和 playBlind 一模一样 */
  play(cols: Cols, seed: number, greedy: boolean): BlindResult {
    this.reset();
    const { v, cfg, cand, candN, seen, seenN, reserved, alive, eyes } = this;
    const rng = new Rng((seed * 2654435761 + 31) >>> 0);
    const fly = new Rng(seed);
    const n = this.slotCount;
    const C = new Int32Array(n).fill(-1);
    const left = new Int32Array(n);
    const next = new Float64Array(n);
    const last = new Int32Array(n);
    const pos = cols.map(() => 0);
    const hitAt: number[] = [];
    const hitB: number[] = [];
    let units = v.n;
    let time = 0;
    let used = 0;
    let waiting = cols.reduce((a, c) => a + c.length, 0);
    let stuckFor = 0;
    let status = 0;
    let version = 0;
    let lookVersion = -1;
    let lookTime = -Infinity;
    let lookEye = -1;
    let lookMask = 0;
    let k = 0;
    const r: BlindResult = { won: false, seconds: 0, taps: [], jam: 0 };
    const see = (e: number, now: boolean): void => {
      let mask = 0;
      for (let i = 0; i < n; i++) if (C[i] >= 0) mask |= 1 << C[i];
      const more = (mask & ~lookMask) !== 0;
      const still = e === lookEye;
      const changed = more || lookVersion !== version || !still;
      if (!changed || (!now && !more && time - lookTime < cfg.lookEvery)) return;
      this.compute(mask, e);
      lookMask = mask;
      lookVersion = version;
      lookTime = time;
      lookEye = e;
    };
    const choose = (i: number, e: number): number => {
      const c = C[i];
      if (seenN[c] === 0) return -1;
      const b = last[i];
      return b >= 0 ? this.nearest(c, v.x[b] + 0.5, v.y[b] + 0.5, v.z[b] + 0.5) : this.nearest(c, eyes[e][0], eyes[e][1], eyes[e][2]);
    };
    const reach = (c: number): boolean => {
      for (let q = 0; q < seenN[c]; q++) if (this.at[seen[c][q]] !== NONE) return true;
      return false;
    };
    /** 放宽那一级：外露、朝着镜头就行 */
    const loose = (i: number, e: number): number => {
      const c = C[i];
      const tmp = new Uint8Array(v.n);
      const list = Array.from(cand[c].subarray(0, candN[c]));
      lookAt(v, this.grid, this.outside, alive, eyes[e], this.cos, tmp, list);
      let k = 0;
      for (const b of list) if (tmp[b] >= 1) seen[c][k++] = b;
      seenN[c] = k;
      const b = choose(i, e);
      seenN[c] = 0;
      return b;
    };
    const pick = (i: number, e: number): number => {
      see(e, false);
      const b = choose(i, e);
      if (b >= 0) return b;
      if (hitAt.length > 0 || (used < n && waiting > 0)) return -1;
      see(e, true);
      if (reach(C[i])) return choose(i, e);
      for (let j = 0; j < n; j++) if (C[j] >= 0 && reach(C[j])) return -1;
      return loose(i, e);
    };
    const tick = (e: number): void => {
      if (status !== 0) return;
      const end = time + 0.1;
      for (;;) {
        let t = end;
        let arrive = false;
        let at = -1;
        if (hitAt.length > 0 && hitAt[0] <= t) {
          t = hitAt[0];
          arrive = true;
        }
        for (let i = 0; i < n; i++) {
          if (C[i] < 0 || next[i] >= t) continue;
          t = next[i];
          at = i;
        }
        if (at >= 0) arrive = false;
        else if (!arrive) break;
        time = Math.max(time, t);
        if (arrive) {
          hitAt.shift();
          this.gone(hitB.shift() as number);
          units--;
          version++;
          if (units === 0) {
            status = 1;
            return;
          }
        } else {
          const b = pick(at, e);
          if (b < 0) {
            next[at] = time + cfg.retryEvery;
            continue;
          }
          reserved[b] = 1;
          this.drop(b);
          left[at]--;
          last[at] = b;
          next[at] = time + cfg.dispatchEvery;
          const hit = time + cfg.outbound * (1 + cfg.jitter * (2 * fly.randf() - 1));
          let q = hitAt.length;
          while (q > 0 && hitAt[q - 1] > hit) q--;
          hitAt.splice(q, 0, hit);
          hitB.splice(q, 0, b);
          if (left[at] === 0) {
            C[at] = -1;
            used--;
          }
        }
      }
      time = end;
      let why = false;
      if (units > 0 && hitAt.length === 0 && !(used < n && waiting > 0)) {
        why = true;
        for (let i = 0; i < n; i++) if (C[i] >= 0 && candN[C[i]] > 0) why = false;
      }
      stuckFor = why ? stuckFor + 0.1 : 0;
      if (why && stuckFor >= cfg.stuckWait) status = 2;
    };
    const run = (sec: number): void => {
      for (let t = 0; t < sec; t += 0.1) tick(k++ % eyes.length);
    };
    const open: number[] = [];
    const busy: number[] = [];
    for (let guard = 0; guard < 4000 && status === 0; guard++) {
      if (!(used < n && waiting > 0)) {
        run(0.5);
        continue;
      }
      open.length = 0;
      for (let i = 0; i < cols.length; i++) if (pos[i] < cols[i].length) open.push(i);
      let p = rng.pick(open);
      if (greedy) {
        busy.length = 0;
        for (const i of open) if (candN[cols[i][pos[i]][0]] > 0) busy.push(i);
        if (busy.length > 0) p = rng.pick(busy);
      }
      const it = cols[p][pos[p]++];
      waiting--;
      const slot = C.indexOf(-1);
      C[slot] = it[0];
      left[slot] = it[1];
      next[slot] = time + cfg.firstAfter;
      last[slot] = -1;
      used++;
      stuckFor = 0;
      r.taps.push(p);
      let idle = 0;
      for (let i = 0; i < n; i++) if (C[i] >= 0 && candN[C[i]] === 0) idle++;
      r.jam = Math.max(r.jam, idle);
      run(1);
    }
    r.won = status === 1;
    r.seconds = time;
    return r;
  }
}
