// 小鸟群（局内、主页共用，docs/04 10.4）：一张六帧扇翅图、一个动态网格，一次画完；抓着的方块、碎屑是另一个动态网格。
// 一只的一生：从屋后面长出来 → 弧线飞向果粒（果粒跟着模型转，终点每帧更新）→ 抓住停一下 → 弧线飞回鸟巢、缩小。
// 时间全由 update(dt) 推进：暂停、弹窗开着就不调，停在半空。
import { Material, Node, Quat, Mat3 as CcMat3, SpriteFrame, Vec4 } from 'cc';
import type { PlayConfig } from '../core/birds/play';
import type { Rgb } from '../core/birds/mesh';
import { mul, tip, yaw } from '../core/birds/turn';
import { DynMesh, MeshData, birdMat, voxelMat } from '../ui/stage3d';

type P3 = [number, number, number];

interface Flyer {
  id: number;
  /** out 去、hold 抓着停一下、back 回、orbit 绕圈（主页） */
  mode: 'out' | 'hold' | 'back' | 'orbit';
  t: number;
  dur: number;
  hold: number;
  backDur: number;
  tint: Rgb;
  cube: Rgb | null;
  cubeSize: number;
  size: number;
  /** 起点、两个弯点（起点的、终点的，都是相对量） */
  a: P3;
  c1: P3;
  c2: P3;
  b: P3;
  p: P3;
  aim: ((out: number[]) => void) | null;
  face: number;
  tilt: number;
  phase: number;
  scale: number;
  home: (() => void) | null;
  /** 绕圈的参数 */
  orbit: { r: number; h: number; speed: number; at: number; cx: number; cy: number } | null;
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
/** 三个面：法线的轴、u、v（和 core/birds/mesh.ts 的 +x、+y、+z 一致） */
const FACES: readonly { n: P3; u: P3; v: P3 }[] = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
];

function bufs(verts: number, normals: boolean): MeshData {
  return {
    pos: new Float32Array(verts * 3),
    nor: normals ? new Float32Array(verts * 3) : undefined,
    uv: new Float32Array(verts * 2),
    col: new Float32Array(verts * 4),
    idx: new Uint16Array((verts / 4) * 6),
  };
}

export class Flock {
  private readonly birds: Flyer[] = [];
  private readonly crumbs: Crumb[] = [];
  private readonly quad: DynMesh;
  private readonly cubes: DynMesh;
  private readonly birdM: Material;
  private readonly cubeM: Material;
  private readonly qd: MeshData;
  private readonly cd: MeshData;
  private readonly maxCubes: number;
  private clock = 0;

  constructor(
    parent: Node,
    private readonly cfg: PlayConfig['bird'],
    frame: SpriteFrame | null,
    private readonly max: number,
  ) {
    this.maxCubes = max + 48;
    this.birdM = birdMat(frame);
    this.cubeM = voxelMat();
    this.cubeM.setProperty('state', new Vec4(1000, 0.1, 1, 0.05));
    this.cubes = new DynMesh(parent, 'cubes', this.cubeM, this.maxCubes * 12, this.maxCubes * 18, true, 3000);
    const q = new Quat();
    Quat.fromMat3(q, new CcMat3(TURN[0], TURN[3], TURN[6], TURN[1], TURN[4], TURN[7], TURN[2], TURN[5], TURN[8]));
    this.cubes.node.setRotation(q);
    this.quad = new DynMesh(parent, 'birds', this.birdM, max * 4, max * 6, false, 3000);
    this.qd = bufs(max * 4, false);
    this.cd = bufs(this.maxCubes * 12, true);
    for (const d of [this.qd, this.cd])
      for (let i = 0; i * 6 < d.idx.length; i++) {
        const o = i * 4;
        d.idx.set([o, o + 1, o + 2, o, o + 2, o + 3], i * 6);
      }
  }

  /** 有几只在画着 */
  get count(): number {
    return this.birds.length;
  }

  /** 小鸟多大（设计单位） */
  sizeFor(blockPx: number): number {
    return Math.max(this.cfg.min, Math.min(this.cfg.max, blockPx * this.cfg.scale));
  }

  /** 从 (x, y) 后面飞出去，seconds 秒到 aim 那一块 */
  send(id: number, x: number, y: number, tint: Rgb, aim: (out: number[]) => void, seconds: number, blockPx: number): void {
    const side = Math.random() < 0.5 ? -1 : 1;
    this.birds.push({
      id,
      mode: 'out',
      t: 0,
      dur: seconds,
      hold: 0,
      backDur: 0,
      tint,
      cube: null,
      cubeSize: blockPx * this.cfg.cube,
      size: this.sizeFor(blockPx),
      a: [x, y, 0],
      c1: [side * (20 + Math.random() * 60), 110 + Math.random() * 70, 60],
      c2: [side * (40 + Math.random() * 70), -30 + Math.random() * 90, 120 + Math.random() * 60],
      b: [x, y, 0],
      p: [x, y, 0],
      aim,
      face: Math.random() < 0.5 ? 1 : -1,
      tilt: 0,
      phase: Math.random() * 6,
      scale: 0,
      home: null,
      orbit: null,
    });
  }

  /** 抓起那一块：停 hold 秒、飞 back 秒回 (x, y) 的鸟巢，到了调 home */
  grab(id: number, cube: Rgb, hold: number, back: number, x: number, y: number, home: () => void): void {
    const f = this.birds.find((b) => b.id === id);
    if (!f) return home();
    f.mode = 'hold';
    f.t = 0;
    f.hold = hold;
    f.backDur = back;
    f.cube = cube;
    f.scale = 1;
    f.home = home;
    this.place(f, f.aim);
    f.aim = null;
    f.a = [...f.p];
    f.b = [x, y, 0];
    const side = x < f.p[0] ? 1 : -1;
    f.c1 = [side * (30 + Math.random() * 50), 70 + Math.random() * 60, 150 + Math.random() * 60];
    f.c2 = [side * (60 + Math.random() * 60), -150 - Math.random() * 60, 60];
    this.spray(f.p, cube, f.cubeSize);
  }

  /** 这只现在在哪（演示、续玩一拥而上用） */
  has(id: number): boolean {
    return this.birds.some((b) => b.id === id);
  }

  /** 一只没有目标的：从 (x, y, z) 带着方块直接飞回巢（一拥而上、大嘴以后散开的） */
  carry(from: readonly number[], tint: Rgb, cube: Rgb, blockPx: number, seconds: number, x: number, y: number, home: () => void): void {
    this.birds.push({
      id: -1,
      mode: 'back',
      t: 0,
      dur: seconds,
      hold: 0,
      backDur: seconds,
      tint,
      cube,
      cubeSize: blockPx * this.cfg.cube,
      size: this.sizeFor(blockPx),
      a: [from[0], from[1], from[2]],
      c1: [(Math.random() - 0.5) * 200, 60 + Math.random() * 120, 150],
      c2: [(Math.random() - 0.5) * 160, -160, 60],
      b: [x, y, 0],
      p: [from[0], from[1], from[2]],
      aim: null,
      face: 1,
      tilt: 0,
      phase: Math.random() * 6,
      scale: 1,
      home,
      orbit: null,
    });
    this.spray(from, cube, blockPx * this.cfg.cube);
  }

  /** 主页：绕着 (cx, cy) 转圈，带着方块 */
  circle(tint: Rgb, cube: Rgb | null, size: number, cubeSize: number, orbit: NonNullable<Flyer['orbit']>): void {
    this.birds.push({
      id: -2,
      mode: 'orbit',
      t: 0,
      dur: 1,
      hold: 0,
      backDur: 0,
      tint,
      cube,
      cubeSize,
      size,
      a: [0, 0, 0],
      c1: [0, 0, 0],
      c2: [0, 0, 0],
      b: [0, 0, 0],
      p: [orbit.cx, orbit.cy, 0],
      aim: null,
      face: orbit.speed > 0 ? 1 : -1,
      tilt: 0,
      phase: Math.random() * 6,
      scale: 1,
      home: null,
      orbit,
    });
  }

  /** 鸟巢挪了地方（窗口变了）：在飞的都改飞到新的位置 */
  rehome(x: number, y: number): void {
    for (const f of this.birds) if (f.mode === 'hold' || f.mode === 'back') f.b = [x, y, 0];
  }

  clear(): void {
    this.birds.length = 0;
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
    for (let i = this.birds.length - 1; i >= 0; i--) {
      const f = this.birds[i];
      if (this.step(f, dt)) continue;
      this.birds.splice(i, 1);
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

  /** 爪子在小鸟中心的哪边（没翻转时） */
  private hookX(f: Flyer): number {
    return (this.cfg.hook[0] - 0.5) * f.size * f.face;
  }

  private hookY(f: Flyer): number {
    return (0.5 - this.cfg.hook[1]) * f.size;
  }

  /** 终点：爪子正好碰到果粒的上沿 */
  private place(f: Flyer, aim: Flyer['aim']): void {
    if (!aim) return;
    const o = [0, 0, 0];
    aim(o);
    const half = f.cubeSize / this.cfg.cube / 2;
    f.b[0] = o[0] - this.hookX(f);
    f.b[1] = o[1] + half * 0.7 - this.hookY(f);
    f.b[2] = o[2] + half * 2 + f.size * 0.1;
  }

  /** 走一步；飞完了返回 false */
  private step(f: Flyer, dt: number): boolean {
    f.t += dt;
    const was: P3 = [...f.p];
    if (f.mode === 'orbit' && f.orbit) {
      const o = f.orbit;
      o.at += (o.speed * dt) / o.r;
      f.p = [o.cx + Math.cos(o.at) * o.r, o.cy + Math.sin(o.at * 2 + o.h) * o.h * 0.35 + o.h * 0.2, Math.sin(o.at) * o.r * 0.55];
    } else if (f.mode === 'hold') {
      f.p[1] = f.a[1] + Math.sin((f.t / Math.max(0.01, f.hold)) * Math.PI) * -f.size * 0.06;
      if (f.t >= f.hold) {
        f.mode = 'back';
        f.t = 0;
        f.dur = f.backDur;
        f.a = [...f.p];
      }
    } else {
      if (f.mode === 'out') this.place(f, f.aim);
      const u = Math.min(1, f.t / Math.max(0.01, f.dur));
      const e = f.mode === 'out' ? u * 0.55 + u * u * (3 - 2 * u) * 0.45 : u * u * (3 - 2 * u) * 0.6 + u * 0.4;
      const k = 1 - e;
      for (let a = 0; a < 3; a++) {
        const c1 = f.a[a] + f.c1[a];
        const c2 = f.b[a] + f.c2[a];
        f.p[a] = k * k * k * f.a[a] + 3 * k * k * e * c1 + 3 * k * e * e * c2 + e * e * e * f.b[a];
      }
      if (f.mode === 'out') f.scale = Math.min(1, f.t / this.cfg.grow);
      else f.scale = Math.min(1, Math.max(0.25, (f.dur - f.t) / this.cfg.shrink));
      if (f.mode === 'back' && u >= 1) return false;
    }
    // 朝飞的方向：左右翻、上下歪一点
    if (dt > 0 && f.mode !== 'hold') {
      const vx = (f.p[0] - was[0]) / dt;
      const vy = (f.p[1] - was[1]) / dt;
      if (Math.abs(vx) > 30) f.face = vx > 0 ? 1 : -1;
      const want = Math.max(-1, Math.min(1, vy / (Math.abs(vx) + 220))) * this.cfg.tilt;
      f.tilt += (want - f.tilt) * Math.min(1, dt * 10);
    }
    return true;
  }

  private draw(): void {
    // 先画远的
    this.birds.sort((a, b) => a.p[2] - b.p[2]);
    let n = 0;
    let c = 0;
    const list = this.birds.length > this.max ? this.birds.slice(-this.max) : this.birds;
    for (const f of list) {
      this.drawBird(n++, f);
      if (f.cube && c < this.maxCubes) {
        const s = f.cubeSize * f.scale;
        const a = (f.tilt * f.face * Math.PI) / 180;
        const hx = this.hookX(f) * f.scale;
        const hy = this.hookY(f) * f.scale - s * 0.42;
        this.drawCube(c++, f.p[0] + hx * Math.cos(a) - hy * Math.sin(a), f.p[1] + hx * Math.sin(a) + hy * Math.cos(a), f.p[2] - s * 0.9, s, f.cube);
      }
    }
    for (const k of this.crumbs) if (c < this.maxCubes) this.drawCube(c++, k.p[0], k.p[1], k.p[2], k.size * (1 - k.t / CRUMB_LIFE), k.c);
    this.quad.upload(this.qd, n * 4, n * 6);
    this.cubes.upload(this.cd, c * 12, c * 18);
  }

  private drawBird(i: number, f: Flyer): void {
    const d = this.qd;
    const half = (f.size * f.scale) / 2;
    const a = (f.tilt * f.face * Math.PI) / 180;
    const cos = Math.cos(a) * half;
    const sin = Math.sin(a) * half;
    const frame = Math.floor(f.phase + this.clock * this.cfg.fps) % 6;
    const u0 = (frame % 3) / 3;
    const v0 = frame < 3 ? 0 : 0.5;
    for (let q = 0; q < 4; q++) {
      const sx = q === 1 || q === 2 ? 1 : -1;
      const sy = q >= 2 ? 1 : -1;
      const o = (i * 4 + q) * 3;
      d.pos[o] = f.p[0] + sx * cos - sy * sin;
      d.pos[o + 1] = f.p[1] + sx * sin + sy * cos;
      d.pos[o + 2] = f.p[2];
      const right = sx * f.face > 0;
      d.uv[(i * 4 + q) * 2] = u0 + (right ? 1 / 3 : 0);
      d.uv[(i * 4 + q) * 2 + 1] = v0 + (sy > 0 ? 0 : 0.5);
      const c = (i * 4 + q) * 4;
      d.col[c] = f.tint[0];
      d.col[c + 1] = f.tint[1];
      d.col[c + 2] = f.tint[2];
      d.col[c + 3] = 1;
    }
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

  destroy(): void {
    this.quad.destroy();
    this.cubes.destroy();
    this.birdM.destroy();
    this.cubeM.destroy();
    this.birds.length = 0;
  }
}
