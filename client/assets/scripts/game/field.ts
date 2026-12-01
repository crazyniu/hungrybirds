// 场地里的 3D 模型（局内、主页共用，docs/04 10.3、10.5）：朝向、镜头在格子坐标里的位置、搬走一块、点中哪一块。
// 朝向和规则层用同一个矩阵（core/critters/turn.ts），规则看到的和玩家看到的是同一个朝向。
import { Mat3 as CcMat3, Material, Node, Quat, Vec4 } from 'cc';
import { Rgb, VoxelMesh } from '../core/critters/mesh';
import { Pose } from '../core/critters/hint';
import { IDENTITY, Mat3, drag, eyeOf, mul, yaw } from '../core/critters/turn';
import { Vec3, Voxels, pickBlock } from '../core/critters/voxels';
import { BoxLook, DynMesh, boxMat, stage3d, voxelMat } from '../ui/stage3d';

const Q = new Quat();

/** 转多了会歪一点点：重新摆正 */
function straighten(m: Mat3): Mat3 {
  const [a, b, c, d, e, f] = m;
  const l = Math.hypot(a, b, c) || 1;
  const x = [a / l, b / l, c / l];
  const dot = x[0] * d + x[1] * e + x[2] * f;
  let y = [d - dot * x[0], e - dot * x[1], f - dot * x[2]];
  const k = Math.hypot(y[0], y[1], y[2]) || 1;
  y = y.map((v) => v / k);
  return [...x, ...y, x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
}

export class ModelView {
  readonly node: Node;
  readonly mesh: VoxelMesh;
  /** 朝向（逻辑上的） */
  turn: Mat3 = IDENTITY;
  /** 在 turn 之外再绕竖轴转几度（进场那半圈） */
  spin = 0;
  /** 模型中心在屏幕上的位置、一块多大 */
  x = 0;
  y = 0;
  blockPx = 1;
  private readonly dyn: DynMesh;
  private readonly mat: Material;
  private readonly fade: number;
  private clock = 0;
  private bright = 1;
  private shownBright = 1;
  /** 这个时刻之前还有面在变亮；lit = 最后那一下也传过了 */
  private fading = 0;
  private lit = true;

  constructor(
    parent: Node,
    readonly vox: Voxels,
    rgbs: readonly Rgb[],
    fade: number,
    grid?: Int16Array,
    ice: Uint8Array | null = null,
  ) {
    this.fade = fade;
    this.node = stage3d.node('model', parent);
    this.mesh = new VoxelMesh(vox, rgbs, grid, ice);
    this.mat = voxelMat(false, vox.radius);
    this.setState();
    this.dyn = new DynMesh(this.node, 'voxels', this.mat, this.mesh.cap * 4, this.mesh.cap * 6, true, vox.radius + 1);
    this.sync();
  }

  place(x: number, y: number, blockPx: number): void {
    this.x = x;
    this.y = y;
    this.blockPx = blockPx;
  }

  /** 现在画的朝向 */
  get shown(): Mat3 {
    return this.spin === 0 ? this.turn : mul(yaw(this.spin), this.turn);
  }

  get pose(): Pose {
    return { turn: this.shown, dist: stage3d.dist / this.blockPx, ox: -this.x / this.blockPx, oy: -this.y / this.blockPx };
  }

  /** 镜头在格子坐标里的位置 */
  get eye(): Vec3 {
    const p = this.pose;
    return eyeOf(p.turn, this.vox.center, p.dist, p.ox, p.oy);
  }

  drag(dx: number, dy: number, perX: number, perY: number): void {
    this.turn = straighten(drag(this.turn, dx, dy, perX, perY));
  }

  /** 慢转几度：模型大致站着（离竖直 45° 以内）就绕它自己的竖轴转，一直站得稳；转歪了就绕屏幕竖轴 */
  rotate(deg: number): void {
    const up = this.turn[4];
    this.turn = straighten(Math.abs(up) > 0.7 ? mul(this.turn, yaw(up > 0 ? deg : -deg)) : mul(yaw(deg), this.turn));
  }

  /** 第 b 块的中心现在在哪（stage3d.root 的坐标） */
  blockAt(b: number, out: number[]): void {
    this.pointAt([this.vox.x[b] + 0.5, this.vox.y[b] + 0.5, this.vox.z[b] + 0.5], out);
  }

  /** 格子坐标里的一点现在在哪（stage3d.root 的坐标） */
  pointAt(p: readonly number[], out: number[]): void {
    const { center: c } = this.vox;
    this.dirAt([p[0] - c[0], p[1] - c[1], p[2] - c[2]], out);
    out[0] = this.x + this.blockPx * out[0];
    out[1] = this.y + this.blockPx * out[1];
    out[2] *= this.blockPx;
  }

  /** 格子坐标里的一个方向现在朝哪 */
  dirAt(d: readonly number[], out: number[]): void {
    const m = this.shown;
    const [x, y, z] = d;
    out[0] = m[0] * x + m[1] * y + m[2] * z;
    out[1] = m[3] * x + m[4] * y + m[5] * z;
    out[2] = m[6] * x + m[7] * y + m[8] * z;
  }

  /** 屏幕上这一点下面是哪一块；没有是 −1 */
  pick(x: number, y: number, grid: Int16Array): number {
    const r = stage3d.ray(x, y);
    const m = this.shown;
    const d = r.dir;
    const dir: Vec3 = [m[0] * d[0] + m[3] * d[1] + m[6] * d[2], m[1] * d[0] + m[4] * d[1] + m[7] * d[2], m[2] * d[0] + m[5] * d[1] + m[8] * d[2]];
    return pickBlock(this.vox, grid, this.eye, dir);
  }

  remove(b: number): void {
    this.mesh.remove(b, this.clock);
    this.fading = this.clock + this.fade * 1.5;
    this.lit = false;
  }

  /** 冰晶区化了、泥没了：这几块露出本来的颜色 */
  thaw(blocks: readonly number[]): void {
    this.mesh.thaw(blocks, this.clock);
    this.fading = this.clock + this.fade * 1.5;
    this.lit = false;
  }

  /** 罩在外面的盒子（冰、果壳、玻璃、整块的框）：id → 网格、材质、化开到几成（0 = 还在） */
  private readonly ices = new Map<number, { dyn: DynMesh; mat: Material; gone: number; look: BoxLook }>();

  /** 给一片块罩上一个盒子：把这些块的外接盒子往外放一点（docs/04 10.2） */
  addBox(id: number, blocks: readonly number[], look: BoxLook, tint?: Rgb): void {
    if (blocks.length === 0 || this.ices.has(id)) return;
    const v = this.vox;
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (const b of blocks) {
      const p = [v.x[b], v.y[b], v.z[b]];
      for (let a = 0; a < 3; a++) {
        lo[a] = Math.min(lo[a], p[a]);
        hi[a] = Math.max(hi[a], p[a] + 1);
      }
    }
    const PAD = look === BoxLook.GLASS ? -0.1 : look >= BoxLook.FRAME ? 0.05 : 0.22;
    for (let a = 0; a < 3; a++) {
      lo[a] -= PAD + v.center[a];
      hi[a] += PAD - v.center[a];
    }
    const size = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
    const pos = new Float32Array(72);
    const nor = new Float32Array(72);
    const uv = new Float32Array(48);
    const col = new Float32Array(96);
    const idx = new Uint16Array(36);
    // 六个面：法线沿第 a 轴的正、负方向；另外两轴 u、w 铺满这个面
    let f = 0;
    for (let a = 0; a < 3; a++)
      for (const sign of [1, -1]) {
        const u = (a + 1) % 3;
        const w = (a + 2) % 3;
        const corners = sign > 0 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [0, 1], [1, 1], [1, 0]];
        corners.forEach(([cu, cw], i) => {
          const k = f * 4 + i;
          const p = [0, 0, 0];
          p[a] = sign > 0 ? hi[a] : lo[a];
          p[u] = cu ? hi[u] : lo[u];
          p[w] = cw ? hi[w] : lo[w];
          pos.set(p, k * 3);
          nor[k * 3 + a] = sign;
          uv[k * 2] = cu;
          uv[k * 2 + 1] = cw;
          // 这个面几格宽、几格高（ice.effect 按格子画边和亮纹）
          col.set([size[u] / 64, size[w] / 64, 0, 1], k * 4);
        });
        idx.set([f * 4, f * 4 + 1, f * 4 + 2, f * 4, f * 4 + 2, f * 4 + 3], f * 6);
        f++;
      }
    const mat = boxMat(look, tint);
    const dyn = new DynMesh(this.node, `ice${id}`, mat, 24, 36, true, v.radius + 2);
    dyn.upload({ pos, nor, uv, col, idx }, 24, 36);
    this.ices.set(id, { dyn, mat, gone: 0, look });
  }

  /** 盒子当场没了（卷帘缩了一段，换一个短的） */
  dropBox(id: number): void {
    const ice = this.ices.get(id);
    if (!ice) return;
    ice.dyn.destroy();
    ice.mat.destroy();
    this.ices.delete(id);
  }

  /** 盒子化开：胀大一点、淡掉 */
  meltBox(id: number): void {
    const ice = this.ices.get(id);
    if (ice && ice.gone === 0) ice.gone = 0.001;
  }

  private tickIce(dt: number): void {
    this.ices.forEach((ice, id) => {
      if (ice.gone <= 0) return;
      ice.gone = Math.min(1, ice.gone + dt / 0.35);
      const k = 1 + ice.gone * 0.12;
      ice.dyn.node.setScale(k, k, k);
      ice.mat.setProperty('params', new Vec4(1 - ice.gone, ice.look, 0, 0));
      if (ice.gone < 1) return;
      ice.dyn.destroy();
      ice.mat.destroy();
      this.ices.delete(id);
    });
  }

  /** 整体亮度（选颜色时一亮一暗） */
  glow(k: number): void {
    this.bright = k;
  }

  /** 每帧：摆位置、朝向，变了就重传网格 */
  update(dt: number): void {
    this.clock += dt;
    if (this.ices.size > 0) this.tickIce(dt);
    const m = this.shown;
    Quat.fromMat3(Q, new CcMat3(m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]));
    this.node.setRotation(Q);
    this.node.setPosition(this.x, this.y, 0);
    this.node.setScale(this.blockPx, this.blockPx, this.blockPx);
    if (!this.lit || this.bright !== this.shownBright) {
      this.lit = this.clock > this.fading;
      this.setState();
    }
    this.sync();
  }

  private setState(): void {
    this.shownBright = this.bright;
    this.mat.setProperty('state', new Vec4(this.clock, this.fade, this.bright, 0));
  }

  private sync(): void {
    const m = this.mesh;
    if (!m.dirty) return;
    m.dirty = false;
    this.dyn.upload(m, m.faces * 4, m.faces * 6);
  }

  destroy(): void {
    this.ices.forEach((ice) => {
      ice.dyn.destroy();
      ice.mat.destroy();
    });
    this.ices.clear();
    this.dyn.destroy();
    this.node.destroy();
    this.mat.destroy();
  }
}
