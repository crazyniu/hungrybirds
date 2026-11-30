// 小家伙群（局内、主页共用，docs/04 10.4）：三组四帧的图（飞、贴着表面爬、带着方块飞）各一个动态网格，一次画完；抓着的方块、碎屑是另一个。
// 一只的一趟照 core/critters/trip.ts：从家门口长出来 → 弧线飞到目标附近 → 沿表面爬过去 → 抓起 → 带着方块飞进上面的家、缩没。
// 模型在转，落点、爬的路线每帧按现在的朝向算。时间全由 update(dt) 推进：暂停、弹窗开着就不调，停在半空。
import { Mat3 as CcMat3, Material, Node, Quat, Vec4 } from 'cc';
import { Crawl, crawlPose, lean } from '../core/critters/crawl';
import type { Rgb } from '../core/critters/mesh';
import type { PlayConfig } from '../core/critters/play';
import { ThemeConfig, themeKey } from '../core/critters/theme';
import { Trip } from '../core/critters/trip';
import { mul, tip, yaw } from '../core/critters/turn';
import type { Voxels } from '../core/critters/voxels';
import { peek } from '../ui/res';
import { DynMesh, MeshData, critterMat, stage3d, voxelMat } from '../ui/stage3d';

type P3 = [number, number, number];

/** 落脚的地方：模型现在的朝向、位置（game/field.ts 的 ModelView） */
export interface Ground {
  readonly vox: Voxels;
  readonly blockPx: number;
  /** 格子坐标里的一点在哪 */
  pointAt(p: readonly number[], out: number[]): void;
  /** 格子坐标里的一个方向朝哪 */
  dirAt(d: readonly number[], out: number[]): void;
}

interface Orbit {
  r: number;
  h: number;
  speed: number;
  at: number;
  cx: number;
  cy: number;
}

interface Cheer {
  t: number;
  delay: number;
  dur: number;
  hop: number;
}

interface One {
  id: number;
  /** 一趟；主页绕圈的、欢呼的没有 */
  trip: Trip | null;
  orbit: Orbit | null;
  cheer: Cheer | null;
  tint: Rgb;
  size: number;
  /** 抓着的方块：颜色、抓着时多大；刚抓起时在哪 */
  cube: Rgb | null;
  cubeSize: number;
  from: P3;
  /** 这一段的起点、两个弯点（起点的、终点的，都是相对量）、终点 */
  a: P3;
  c1: P3;
  c2: P3;
  b: P3;
  p: P3;
  /** 起飞了（回程的路线定好了） */
  off: boolean;
  ground: Ground | null;
  crawl: Crawl | null;
  /** 贴着表面时的法线、朝向 */
  n: P3;
  d: P3;
  face: number;
  tilt: number;
  phase: number;
  scale: number;
  /** 画的时候往镜头挪了几成（0 = 在原处；看着的位置、大小不变） */
  near: number;
  home: (() => void) | null;
}

interface Crumb {
  p: P3;
  v: P3;
  t: number;
  size: number;
  c: Rgb;
}

/** 抓着的方块统一这个朝向：露出右、上、前三个面 */
const TURN = mul(tip(24), yaw(-35));
const CRUMB_LIFE = 0.4;
const GRAVITY = 1500;
/** 影子用的「第几帧」（critter.effect） */
const SHADE = 4;
const BLACK: Rgb = [0, 0, 0];
/** 落到表面上：最后从法线方向多高的地方落下去 */
const DROP = 70;
/** 飞着的画在模型前面：去程到这几成开始落回原处，回程到这几成完全到前面 */
const LAND = 0.65;
const RISE = 0.25;
/** 三个面：法线的轴、u、v（和 core/critters/mesh.ts 的 +x、+y、+z 一致） */
const FACES: readonly { n: P3; u: P3; v: P3 }[] = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
];

function bufs(verts: number, normals: boolean): MeshData {
  const d: MeshData = {
    pos: new Float32Array(verts * 3),
    nor: normals ? new Float32Array(verts * 3) : undefined,
    uv: new Float32Array(verts * 2),
    col: new Float32Array(verts * 4),
    idx: new Uint16Array((verts / 4) * 6),
  };
  for (let i = 0; i * 6 < d.idx.length; i++) {
    const o = i * 4;
    d.idx.set([o, o + 1, o + 2, o, o + 2, o + 3], i * 6);
  }
  return d;
}

/** 一组四帧的小面片 */
class Sheet {
  readonly mat: Material;
  private readonly mesh: DynMesh;
  private readonly data: MeshData;
  private n = 0;

  constructor(
    parent: Node,
    name: string,
    set: { frames: string[]; fps: number },
    look: { keep: readonly [number, number]; dye: readonly [number, number] },
    order: number,
    private readonly max: number,
  ) {
    this.mat = critterMat(set.frames.map((f) => peek(themeKey(f))), look.keep, look.dye, order);
    this.mesh = new DynMesh(parent, name, this.mat, max * 4, max * 6, false, 3000);
    this.data = bufs(max * 4, false);
  }

  bias(v: number): void {
    this.mat.setProperty('bias', new Vec4(v, 0, 0, 0));
  }

  begin(): void {
    this.n = 0;
  }

  /** 一片：中心、右边那条半轴、上边那条半轴、第几帧、颜色、不透明度 */
  add(p: readonly number[], rx: number, ry: number, rz: number, ux: number, uy: number, uz: number, frame: number, c: Rgb, alpha = 1): void {
    if (this.n >= this.max) return;
    const d = this.data;
    const i = this.n++;
    for (let q = 0; q < 4; q++) {
      const sx = q === 1 || q === 2 ? 1 : -1;
      const sy = q >= 2 ? 1 : -1;
      const o = (i * 4 + q) * 3;
      d.pos[o] = p[0] + rx * sx + ux * sy;
      d.pos[o + 1] = p[1] + ry * sx + uy * sy;
      d.pos[o + 2] = p[2] + rz * sx + uz * sy;
      d.uv[(i * 4 + q) * 2] = sx > 0 ? 1 : 0;
      d.uv[(i * 4 + q) * 2 + 1] = sy > 0 ? 0 : 1;
      const k = (i * 4 + q) * 4;
      d.col[k] = c[0];
      d.col[k + 1] = c[1];
      d.col[k + 2] = c[2];
      d.col[k + 3] = frame + 0.005 + alpha * 0.99;
    }
  }

  end(): void {
    this.mesh.upload(this.data, this.n * 4, this.n * 6);
  }

  destroy(): void {
    this.mesh.destroy();
    this.mat.destroy();
  }
}

export class Critters {
  private readonly list: One[] = [];
  private readonly crumbs: Crumb[] = [];
  private readonly fly: Sheet;
  private readonly walk: Sheet;
  private readonly carryS: Sheet;
  private readonly cubes: DynMesh;
  private readonly cubeM: Material;
  private readonly cd: MeshData;
  private readonly maxCubes: number;
  private clock = 0;
  private bias = -1;
  /** 模型最多往前凸到哪（z） */
  private hull = 0;

  constructor(
    parent: Node,
    private readonly cfg: PlayConfig['critter'],
    private readonly theme: ThemeConfig['critter'],
    private readonly outbound: number,
    max: number,
  ) {
    this.maxCubes = max + 48;
    this.cubeM = voxelMat();
    this.cubeM.setProperty('state', new Vec4(1000, 0.1, 1, 0));
    this.cubes = new DynMesh(parent, 'cubes', this.cubeM, this.maxCubes * 12, this.maxCubes * 18, true, 3000);
    const q = new Quat();
    Quat.fromMat3(q, new CcMat3(TURN[0], TURN[3], TURN[6], TURN[1], TURN[4], TURN[7], TURN[2], TURN[5], TURN[8]));
    this.cubes.node.setRotation(q);
    this.cd = bufs(this.maxCubes * 12, true);
    this.walk = new Sheet(parent, 'crawl', theme.crawl, theme, 0, max * 2);
    this.fly = new Sheet(parent, 'fly', theme.fly, theme, 1, max);
    this.carryS = new Sheet(parent, 'carry', theme.carry, theme, 2, max);
  }

  /** 有几只在画着 */
  get count(): number {
    return this.list.length;
  }

  /** 小家伙多大（设计单位） */
  sizeFor(blockPx: number): number {
    return Math.max(this.cfg.min, Math.min(this.cfg.max, blockPx * this.cfg.scale));
  }

  private add(v: Partial<One> & { tint: Rgb; size: number }): One {
    const one: One = {
      id: -1,
      trip: null,
      orbit: null,
      cheer: null,
      cube: null,
      cubeSize: 0,
      from: [0, 0, 0],
      a: [0, 0, 0],
      c1: [0, 0, 0],
      c2: [0, 0, 0],
      b: [0, 0, 0],
      p: [0, 0, 0],
      off: false,
      ground: null,
      crawl: null,
      n: [0, 0, 1],
      d: [0, 1, 0],
      face: Math.random() < 0.5 ? 1 : -1,
      tilt: 0,
      phase: Math.random() * 4,
      scale: 1,
      near: 0,
      home: null,
      ...v,
    };
    this.list.push(one);
    return one;
  }

  /** 从家门口 (x, y) 出来，seconds 秒后到 crawl 的终点（飞到落点、再爬过去） */
  send(id: number, x: number, y: number, tint: Rgb, ground: Ground, crawl: Crawl, seconds: number): void {
    const px = ground.blockPx;
    const side = Math.random() < 0.5 ? -1 : 1;
    this.add({
      id,
      trip: new Trip(seconds, crawl.dirs.length, this.outbound, this.cfg.grow * Math.min(1, seconds / this.outbound), this.cfg.crawl),
      tint,
      size: this.sizeFor(px),
      cubeSize: px * this.cfg.cube,
      a: [x, y, 0],
      // 先从门口往一边绕出去，再往上
      c1: [side * (70 + Math.random() * 50), 60 + Math.random() * 60, 60],
      c2: [(Math.random() - 0.5) * 60, 20 + Math.random() * 40, 60],
      p: [x, y, 0],
      ground,
      crawl,
      scale: 0,
    });
  }

  /** 抓起那一块：停 hold 秒、带着飞 back 秒进上面的家 (x, y)，到了调 home */
  grab(id: number, cube: Rgb, hold: number, back: number, x: number, y: number, home: () => void): void {
    const f = this.list.find((b) => b.id === id);
    if (!f || !f.trip || !f.ground) return home();
    this.stand(f, 1);
    f.trip.grab(hold, back);
    f.scale = 1;
    f.near = 0;
    f.home = home;
    f.cube = cube;
    // 出门以后模型可能转着缩小过
    f.cubeSize = f.ground.blockPx * this.cfg.cube;
    f.a = [...f.p];
    f.b = [x, y, 0];
    // 方块的中心：从表面往里半格
    const px = f.ground.blockPx * (0.5 + this.cfg.crawl.lift);
    for (let a = 0; a < 3; a++) f.from[a] = f.p[a] - f.n[a] * px;
    this.spray(f.p, cube, f.cubeSize);
  }

  has(id: number): boolean {
    return this.list.some((b) => b.id === id);
  }

  /** 没有去程的：从 from 带着方块直接飞进上面的家（一拥而上） */
  carry(from: readonly number[], tint: Rgb, cube: Rgb, blockPx: number, seconds: number, x: number, y: number, home: () => void): void {
    const trip = new Trip(0, 0, 1, 0, this.cfg.crawl);
    trip.grab(0, seconds);
    trip.advance(0);
    const p: P3 = [from[0], from[1], from[2]];
    const f = this.add({ trip, tint, cube, cubeSize: blockPx * this.cfg.cube, size: this.sizeFor(blockPx), b: [x, y, 0], p, home });
    this.takeOff(f);
    this.spray(from, cube, f.cubeSize);
  }

  /** 主页：绕着 (cx, cy) 转圈，带着方块 */
  circle(tint: Rgb, cube: Rgb | null, size: number, cubeSize: number, orbit: Orbit): void {
    this.add({ id: -2, tint, cube, cubeSize, size, p: [orbit.cx, orbit.cy, 0], face: orbit.speed > 0 ? 1 : -1, orbit });
  }

  /** 过关：从 (x, y) 里飞出来到 (tx, ty)，在那儿一下一下跳着欢呼 */
  cheer(tint: Rgb, size: number, x: number, y: number, tx: number, ty: number, delay: number): void {
    const side = tx < x ? -1 : 1;
    this.add({
      id: -3,
      tint,
      size,
      a: [x, y, 0],
      c1: [side * 30, -40, 40],
      c2: [0, 90, 40],
      b: [tx, ty, 60],
      p: [x, y, 0],
      scale: 0,
      face: -side,
      cheer: { t: 0, delay, dur: 0.32 + Math.random() * 0.1, hop: 2.4 + Math.random() * 0.7 },
    });
  }

  /** 上面的家挪了地方（窗口变了）：在回的都改飞到新的位置 */
  rehome(x: number, y: number): void {
    for (const f of this.list) if (f.trip && (f.trip.phase === 'grab' || f.trip.phase === 'carry')) f.b = [x, y, 0];
  }

  clear(): void {
    this.list.length = 0;
    this.crumbs.length = 0;
    this.draw();
  }

  /** 碎屑 */
  spray(p: readonly number[], c: Rgb, size: number, n = this.cfg.crumbs): void {
    for (let i = 0; i < n && this.crumbs.length < 46; i++) {
      this.crumbs.push({
        p: [p[0], p[1], p[2] + 10],
        v: [(Math.random() - 0.5) * 260, 60 + Math.random() * 200, Math.random() * 120],
        t: 0,
        size: size * (0.16 + Math.random() * 0.1),
        c,
      });
    }
  }

  update(dt: number): void {
    this.clock += dt;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const f = this.list[i];
      if (this.step(f, dt)) continue;
      this.list.splice(i, 1);
      f.home?.();
    }
    for (let i = this.crumbs.length - 1; i >= 0; i--) {
      const c = this.crumbs[i];
      c.t += dt;
      if (c.t > CRUMB_LIFE) {
        this.crumbs.splice(i, 1);
        continue;
      }
      c.v[1] -= GRAVITY * dt;
      for (let a = 0; a < 3; a++) c.p[a] += c.v[a] * dt;
    }
    this.draw();
  }

  // ---------------------------------------------------------------- 走一步

  /** 抓点在小家伙中心的哪边（没翻转时） */
  private hookX(f: One): number {
    return (this.theme.carry.hook[0] - 0.5) * f.size * f.face;
  }

  private hookY(f: One): number {
    return (0.5 - this.theme.carry.hook[1]) * f.size;
  }

  /** 沿表面爬到 u：脚下的位置、法线、朝向（按模型现在的样子） */
  private stand(f: One, u: number): void {
    const g = f.ground as Ground;
    const p = [0, 0, 0];
    const n = [0, 0, 0];
    const d = [0, 0, 0];
    crawlPose(g.vox, f.crawl as Crawl, u, p, n, d);
    for (let a = 0; a < 3; a++) p[a] += n[a] * this.cfg.crawl.lift;
    g.pointAt(p, f.p);
    g.dirAt(n, f.n);
    g.dirAt(d, f.d);
  }

  /** 起飞回家：先离开表面往外，再从下面进门 */
  private takeOff(f: One): void {
    f.off = true;
    f.a = [...f.p];
    const side = f.b[0] < f.p[0] ? 1 : -1;
    const out = 60 + Math.random() * 40;
    f.c1 = [f.n[0] * out + side * Math.random() * 40, f.n[1] * out + 40 + Math.random() * 50, f.n[2] * out + 60 + Math.random() * 40];
    f.c2 = [side * (30 + Math.random() * 60), -110 - Math.random() * 60, 30];
  }

  private bezier(f: One, e: number): void {
    const k = 1 - e;
    for (let a = 0; a < 3; a++) f.p[a] = k * k * k * f.a[a] + 3 * k * k * e * (f.a[a] + f.c1[a]) + 3 * k * e * e * (f.b[a] + f.c2[a]) + e * e * e * f.b[a];
  }

  /** 飞着的画在模型前面（k = 几成）：顺着视线往镜头挪，看着的位置、大小不变，只是不会从模型里穿过去、被切掉一截。落脚的面转到背后去了就不挪，照样被挡住 */
  private front(f: One, k: number): void {
    const eye = this.eyeFrom(f.p);
    const seen = Math.max(0, Math.min(1, 1 + (f.n[0] * eye[0] + f.n[1] * eye[1] + f.n[2] * eye[2]) / 0.3));
    f.near = (Math.max(0, this.hull - f.p[2]) / (stage3d.dist - f.p[2])) * k * k * (3 - 2 * k) * seen;
  }

  /** 走一步；飞完了返回 false */
  private step(f: One, dt: number): boolean {
    const x = f.p[0];
    const y = f.p[1];
    let flying = true;
    if (f.orbit) {
      const o = f.orbit;
      o.at += (o.speed * dt) / o.r;
      f.p = [o.cx + Math.cos(o.at) * o.r, o.cy + Math.sin(o.at * 2 + o.h) * o.h * 0.35 + o.h * 0.2, Math.sin(o.at) * o.r * 0.55];
    } else if (f.cheer) {
      flying = this.hop(f, f.cheer, dt);
    } else if (f.trip) {
      if (f.trip.advance(dt)) return false;
      flying = this.travel(f, f.trip);
    }
    // 朝飞的方向：左右翻、上下歪一点
    if (dt > 0 && flying) {
      const vx = (f.p[0] - x) / dt;
      const vy = (f.p[1] - y) / dt;
      if (Math.abs(vx) > 30) f.face = vx > 0 ? 1 : -1;
      const want = Math.max(-1, Math.min(1, vy / (Math.abs(vx) + 220))) * this.cfg.tilt;
      f.tilt += (want - f.tilt) * Math.min(1, dt * 10);
    }
    return true;
  }

  /** 一趟里的一步；返回是不是在飞（要翻转、歪身子） */
  private travel(f: One, trip: Trip): boolean {
    if (trip.phase === 'out' || trip.phase === 'fly') {
      // 终点：爬行路线的第一步，从外面落下去
      this.stand(f, 0);
      f.b = [...f.p];
      const c = f.c2;
      f.c2 = [c[0] + f.n[0] * DROP, c[1] + f.n[1] * DROP, c[2] + f.n[2] * DROP];
      const u = trip.flown;
      this.bezier(f, u * 0.55 + u * u * (3 - 2 * u) * 0.45);
      f.c2 = c;
      f.scale = trip.phase === 'out' ? 0.2 + 0.8 * trip.u : 1;
      this.front(f, Math.min(1, (1 - u) / (1 - LAND)));
      return true;
    }
    if (trip.phase === 'crawl') {
      this.stand(f, trip.u);
      f.near = 0;
      f.tilt = 0;
      f.scale = 1 + 0.16 * Math.max(0, 1 - trip.t / 0.08);
      return false;
    }
    if (trip.phase === 'grab') {
      // 从趴着到提起来：挂点对到方块上沿
      const e = trip.u * trip.u * (3 - 2 * trip.u);
      const half = f.cubeSize / this.cfg.cube / 2;
      const to = [f.from[0] - this.hookX(f), f.from[1] + half - this.hookY(f), f.from[2] + half * 1.4 + f.size * 0.1];
      for (let a = 0; a < 3; a++) f.p[a] = f.a[a] + (to[a] - f.a[a]) * e;
      f.scale = 0.9 + 0.1 * e + 0.12 * Math.sin(e * Math.PI);
      f.tilt = 0;
      return false;
    }
    if (!f.off) this.takeOff(f);
    const u = trip.u;
    this.bezier(f, u * u * (3 - 2 * u) * 0.6 + u * 0.4);
    this.front(f, Math.min(1, u / RISE));
    f.scale = Math.min(1, Math.max(0.16, (trip.dur - trip.t) / Math.max(0.01, this.cfg.shrink * Math.min(1, trip.dur / 0.4))));
    return true;
  }

  /** 欢呼：从家里飞出来，落定了一下一下跳 */
  private hop(f: One, c: Cheer, dt: number): boolean {
    c.t += dt;
    const t = c.t - c.delay;
    if (t <= 0) {
      f.scale = 0;
      return false;
    }
    if (t < c.dur) {
      const u = t / c.dur;
      this.bezier(f, u * (2 - u));
      f.scale = Math.min(1, 0.2 + u * 1.2);
      return true;
    }
    const k = (t - c.dur) * c.hop * Math.PI;
    f.p = [f.b[0], f.b[1] + Math.abs(Math.sin(k)) * f.size * 0.6, f.b[2]];
    f.tilt = Math.sin(k * 2) * 9;
    f.scale = 1;
    return false;
  }

  // ---------------------------------------------------------------- 画

  private draw(): void {
    // 先画远的
    const eye = stage3d.dist;
    const depth = (f: One): number => f.p[2] + (eye - f.p[2]) * f.near;
    this.list.sort((a, b) => depth(a) - depth(b));
    const sheets = [this.walk, this.fly, this.carryS];
    for (const s of sheets) s.begin();
    const { crawl, fly, carry } = this.theme;
    // 影子都垫在爬的那几只下面
    for (const f of this.list) if (f.trip?.phase === 'crawl') this.shade(f);
    let c = 0;
    for (const f of this.list) {
      const at = (fps: number): number => Math.floor(f.phase + this.clock * fps) % 4;
      const phase = f.trip?.phase;
      if (phase === 'crawl') {
        this.lie(f, at(crawl.fps), f.tint);
        continue;
      }
      const has = f.cube !== null;
      this.face(has ? this.carryS : this.fly, f, at(has ? carry.fps : fly.fps));
      if (!f.cube || c >= this.maxCubes) continue;
      const s = f.cubeSize * f.scale;
      const a = (f.tilt * f.face * Math.PI) / 180;
      const hx = this.hookX(f) * f.scale;
      const hy = this.hookY(f) * f.scale - s * 0.45;
      const x = f.p[0] + hx * Math.cos(a) - hy * Math.sin(a);
      const y = f.p[1] + hx * Math.sin(a) + hy * Math.cos(a);
      const z = f.p[2] - s * 0.7;
      if (phase === 'grab' && f.trip) {
        // 刚抓起：从原来的地方、原来的大小提起来
        const e = f.trip.u;
        const full = f.cubeSize / this.cfg.cube;
        this.drawCube(c++, f.from[0] + (x - f.from[0]) * e, f.from[1] + (y - f.from[1]) * e, f.from[2] + (z - f.from[2]) * e, full + (f.cubeSize - full) * e, f.cube);
      } else {
        const k = 1 - f.near;
        this.drawCube(c++, x * k, y * k, z * k + eye * f.near, s * k, f.cube);
      }
    }
    for (const k of this.crumbs) if (c < this.maxCubes) this.drawCube(c++, k.p[0], k.p[1], k.p[2], k.size * (1 - k.t / CRUMB_LIFE), k.c);
    for (const s of sheets) s.end();
    this.cubes.upload(this.cd, c * 12, c * 18);
  }

  /** 朝着镜头的一片（飞、带着方块） */
  private face(sheet: Sheet, f: One, frame: number): void {
    if (f.scale <= 0) return;
    const k = 1 - f.near;
    const half = (f.size * f.scale * k) / 2;
    const a = (f.tilt * f.face * Math.PI) / 180;
    const cos = Math.cos(a) * half;
    const sin = Math.sin(a) * half;
    const p = f.near > 0 ? [f.p[0] * k, f.p[1] * k, f.p[2] * k + stage3d.dist * f.near] : f.p;
    sheet.add(p, cos * f.face, sin * f.face, 0, -sin, cos, 0, frame, f.tint);
  }

  /** 贴在表面上的一片（爬），头朝前；侧对镜头的面上往镜头抬起来（脚那一边不离开表面），哪一面都认得出是谁 */
  private lie(f: One, frame: number, c: Rgb): void {
    const h = (f.size * this.cfg.crawl.size * f.scale) / 2;
    const eye = this.eyeFrom(f.p);
    const n = [...f.n];
    const d = [...f.d];
    const up = h * lean(n, d, eye, this.cfg.crawl.lean);
    const p = up > 0 ? [f.p[0] + f.n[0] * up, f.p[1] + f.n[1] * up, f.p[2] + f.n[2] * up] : f.p;
    this.walk.add(p, (d[1] * n[2] - d[2] * n[1]) * h, (d[2] * n[0] - d[0] * n[2]) * h, (d[0] * n[1] - d[1] * n[0]) * h, d[0] * h, d[1] * h, d[2] * h, frame, c, 1);
  }

  /** 爬的那只的影子：平贴在表面上，面侧过去就淡掉（不然是一条黑线） */
  private shade(f: One): void {
    const { n, d } = f;
    const eye = this.eyeFrom(f.p);
    const k = Math.max(0, Math.min(1, (n[0] * eye[0] + n[1] * eye[1] + n[2] * eye[2] - 0.15) / 0.45));
    const h = (f.size * this.cfg.crawl.size * f.scale * 0.8) / 2;
    if (k > 0) this.walk.add(f.p, (d[1] * n[2] - d[2] * n[1]) * h, (d[2] * n[0] - d[0] * n[2]) * h, (d[0] * n[1] - d[1] * n[0]) * h, d[0] * h, d[1] * h, d[2] * h, SHADE, BLACK, this.cfg.crawl.shadow * k);
  }

  /** 从 p 往镜头的方向 */
  private eyeFrom(p: readonly number[]): number[] {
    const z = stage3d.dist - p[2];
    const l = Math.hypot(p[0], p[1], z) || 1;
    return [-p[0] / l, -p[1] / l, z / l];
  }

  /** 一个小方块：网格节点带着统一的朝向，所以位置先倒转回去 */
  private drawCube(i: number, x: number, y: number, z: number, size: number, c: Rgb): void {
    const d = this.cd;
    const m = TURN;
    const cx = m[0] * x + m[3] * y + m[6] * z;
    const cy = m[1] * x + m[4] * y + m[7] * z;
    const cz = m[2] * x + m[5] * y + m[8] * z;
    const h = size / 2;
    FACES.forEach((f, k) => {
      for (let q = 0; q < 4; q++) {
        const su = q === 1 || q === 2 ? 1 : -1;
        const sv = q >= 2 ? 1 : -1;
        const at = i * 12 + k * 4 + q;
        const o = at * 3;
        d.pos[o] = cx + (f.n[0] + f.u[0] * su + f.v[0] * sv) * h;
        d.pos[o + 1] = cy + (f.n[1] + f.u[1] * su + f.v[1] * sv) * h;
        d.pos[o + 2] = cz + (f.n[2] + f.u[2] * su + f.v[2] * sv) * h;
        const nor = d.nor as Float32Array;
        nor[o] = f.n[0];
        nor[o + 1] = f.n[1];
        nor[o + 2] = f.n[2];
        d.uv[at * 2] = su > 0 ? 1 : 0;
        d.uv[at * 2 + 1] = sv > 0 ? 1 : 0;
        d.col[at * 4] = c[0];
        d.col[at * 4 + 1] = c[1];
        d.col[at * 4 + 2] = c[2];
        d.col[at * 4 + 3] = 0;
      }
    });
  }

  /** 一块多大、模型最多往前凸多少（换关、窗口变了、竖着转缩小了）：往镜头让一点，贴着表面爬、刚落下、刚起飞的不被旁边的块切掉一角 */
  scaleTo(blockPx: number, hull: number): void {
    this.hull = hull;
    const bias = Math.max(blockPx * this.cfg.crawl.bias, this.sizeFor(blockPx) * 0.5);
    if (bias === this.bias) return;
    this.bias = bias;
    for (const s of [this.walk, this.fly, this.carryS]) s.bias(bias);
  }

  destroy(): void {
    this.walk.destroy();
    this.fly.destroy();
    this.carryS.destroy();
    this.cubes.destroy();
    this.cubeM.destroy();
    this.list.length = 0;
  }
}
