// 三台相机（docs/04 10.7）：背景相机（正交，画 LAYER_BG）→ 模型相机（透视，画 LAYER_MODEL）→ 界面相机（底座原来那台）。
// 只有主页和局内开着前两台；别的页面界面相机自己清屏，和底座一样。
// 三维的东西都挂在 stage3d.root 下面：原点在屏幕正中，z = 0 那一面上一个单位正好一个设计像素，所以界面上的 (x, y) 直接就是三维里的 (x, y, 0)。
import { Camera, Color, EffectAsset, Layers, Material, Mesh, MeshRenderer, Node, SpriteFrame, Texture2D, Vec3, Vec4, gfx, resources, utils } from 'cc';
import { themeKey } from '../core/critters/theme';
import { App } from '../services/app';
import { peek } from './res';
import { Screen } from './screen';

/** 画在模型后面的 2D 节点用这一层（kit 的 box 会跟着父节点走） */
export const LAYER_BG = 1 << 0;
/** 模型、小家伙、飞着的方块 */
export const LAYER_MODEL = 1 << 1;

/** 镜头离 z = 0 的前后各看多远 */
const DEPTH = 1500;

class Stage3D {
  /** 三维的根（开着三维的页面往这里挂东西） */
  root!: Node;
  /** 镜头离 z = 0 多远（设计单位） */
  dist = 1;
  private bg!: Camera;
  private model!: Camera;
  private ui!: Camera;
  private fov = 22;
  private on = false;

  init(scene: Node, ui: Camera): void {
    this.ui = ui;
    this.root = new Node('root3d');
    this.root.layer = LAYER_MODEL;
    scene.addChild(this.root);
    const cam = (name: string, layer: number, priority: number): Camera => {
      const n = new Node(name);
      n.layer = layer;
      scene.addChild(n);
      const c = n.addComponent(Camera);
      c.visibility = layer;
      c.priority = priority;
      c.enabled = false;
      return c;
    };
    this.bg = cam('BgCamera', LAYER_BG, 0);
    this.bg.projection = Camera.ProjectionType.ORTHO;
    this.bg.clearFlags = Camera.ClearFlag.SOLID_COLOR;
    this.bg.clearColor = new Color(196, 236, 240, 255);
    this.bg.near = 1;
    this.bg.far = 2000;
    this.model = cam('ModelCamera', LAYER_MODEL, 1);
    this.model.projection = Camera.ProjectionType.PERSPECTIVE;
    this.model.fovAxis = Camera.FOVAxis.VERTICAL;
    this.model.clearFlags = Camera.ClearFlag.DEPTH_ONLY;
    ui.priority = 2;
    this.resize();
  }

  /** 视角（度，play.json 的 camera.fov） */
  setFov(deg: number): void {
    this.fov = deg;
    this.resize();
  }

  /** 窗口变了：镜头按新的画布摆 */
  resize(): void {
    const { W, H } = Screen;
    this.root.setPosition(W / 2, H / 2, 0);
    this.bg.node.setPosition(W / 2, H / 2, 1000);
    this.bg.orthoHeight = H / 2;
    this.dist = H / 2 / Math.tan((this.fov * Math.PI) / 360);
    this.model.fov = this.fov;
    this.model.node.setPosition(W / 2, H / 2, this.dist);
    this.model.near = Math.max(10, this.dist - DEPTH);
    this.model.far = this.dist + DEPTH;
  }

  /** 开关三维：开着时界面相机只清深度，画在另外两台的上面 */
  use(on: boolean): void {
    this.on = on;
    this.bg.enabled = on;
    this.model.enabled = on;
    this.ui.clearFlags = on ? Camera.ClearFlag.DEPTH_ONLY : Camera.ClearFlag.SOLID_COLOR;
    if (on) this.bg.orthoHeight = Screen.H / 2;
  }

  get used(): boolean {
    return this.on;
  }

  /** 震屏、顿一下：三维跟着界面挪同样的量 */
  shift(x: number, y: number, k = 1): void {
    this.root.setPosition(Screen.W / 2 + x, Screen.H / 2 + y, 0);
    this.root.setScale(k, k, k);
  }

  /** 屏幕上这一点往里看：从哪看、往哪看（root 的坐标） */
  ray(x: number, y: number): { from: [number, number, number]; dir: [number, number, number] } {
    return { from: [0, 0, this.dist], dir: [x, y, -this.dist] };
  }

  node(name: string, parent: Node = this.root): Node {
    const n = new Node(name);
    n.layer = LAYER_MODEL;
    parent.addChild(n);
    return n;
  }
}

export const stage3d = new Stage3D();

// ---------------------------------------------------------------- 材质

let voxelFx: EffectAsset | null = null;
let critterFx: EffectAsset | null = null;
let homeFx: EffectAsset | null = null;
let iceFx: EffectAsset | null = null;

function loadEffect(name: string): Promise<EffectAsset> {
  return new Promise((resolve, reject) => {
    resources.load(`effect/${name}`, EffectAsset, (err: Error | null, e: EffectAsset) => (err ? reject(err) : resolve(e)));
  });
}

/** 启动时读一次 */
export async function loadMats(): Promise<void> {
  [voxelFx, critterFx, homeFx, iceFx] = await Promise.all([loadEffect('voxel'), loadEffect('critter'), loadEffect('home'), loadEffect('ice')]);
}

/** 方块：贴一张毛绒垫子的图（ui/play/theme/cube），各面的深浅、缝的数在 play.json 的 shade；loose = 散着的小方块（贴图坐标是整面的） */
/** radius：模型半径（格），远近明暗用；散着的小方块不给 */
export function voxelMat(loose = false, radius = 0): Material {
  const m = new Material();
  m.initialize({ effectAsset: voxelFx as EffectAsset });
  const o = App.config.play.shade;
  const tex = peek('play/theme/cube')?.texture;
  if (tex) m.setProperty('mainTexture', tex as Texture2D);
  m.setProperty('face', new Vec4(o.right, o.up, o.base, 0));
  m.setProperty('deep', new Vec4(o.side, o.pale, o.chroma, 0));
  m.setProperty('seam', new Vec4(o.seam[0], o.seam[1], o.seam[2], 0));
  m.setProperty('ledge', new Vec4(o.ledge[0], o.ledge[1], radius > 0 ? o.ledge[2] : 0, radius > 0 ? 1 / radius : 0));
  m.setProperty('tile', new Vec4(loose ? 0.5 : 1, CUBE_MID, o.grain, o.plastic ?? 0));
  return m;
}

/** 贴图里多亮算原色（tools/art/theme_art.py 的 FACE_MID） */
const CUBE_MID = 0.8;

/** 小家伙的一组四帧；dye = [黑的染成几成深的方块颜色, 图里的灰提亮几倍]；rim = [片比图大几倍, 白边多宽（图的几成）]；order 越小越先画 */
export function critterMat(frames: (SpriteFrame | null)[], keep: readonly [number, number], dye: readonly [number, number], rim: readonly [number, number], order: number): Material {
  const m = new Material();
  m.initialize({ effectAsset: critterFx as EffectAsset, states: { priority: 128 + order } });
  frames.forEach((f, i) => f && m.setProperty(`tex${i}`, f.texture as Texture2D));
  m.setProperty('keep', new Vec4(keep[0], keep[1], dye[0], dye[1]));
  m.setProperty('rim', new Vec4(rim[0], rim[1], 0, 0));
  return m;
}

/** 按「提亮几倍 + 高光几成」各一份：糖果方块一份、别的皮肤一份 */
const homeFaces = new Map<string, Material>();
let homeEdge: Material | null = null;
let homeRim: Material | null = null;

/** 下面的家的 2D 材质（按饱和度染色，图里的灰先提亮 gain 倍，shine > 0 时超过原色的那一截往白里掺）；edge = 只画四周的白边，宽是图里的几成。各建一份，一起画 */
/** 罩在块外面的盒子：冰、果壳罩、玻璃片、整块的框、大果块（ice.effect 的 params.y） */
export enum BoxLook {
  ICE = 0,
  SHELL = 1,
  GLASS = 2,
  FRAME = 3,
  SOLID = 4,
}

/** 盒子的材质（每个一份，化开时各自淡出）；tint = 框、大果块的颜色 */
export function boxMat(look: BoxLook, tint: readonly [number, number, number] = [1, 1, 1]): Material {
  const m = new Material();
  m.initialize({ effectAsset: iceFx as EffectAsset });
  m.setProperty('params', new Vec4(1, look, 0, 0));
  m.setProperty('tint', new Vec4(tint[0], tint[1], tint[2], 1));
  return m;
}

/** 窝的图：edge = 只画外轮廓往外扩出来的一圈（队首的白边）；rim = 更细的一圈（每个窝都有的深色描边，白蛋在浅底上才分得清） */
export function homeMat(keep: readonly [number, number], gain: number, edge: readonly [number, number] | null, rim = false, shine = 0): Material {
  if (edge && rim) {
    if (homeRim) return homeRim;
    homeRim = new Material();
    homeRim.initialize({ effectAsset: homeFx as EffectAsset });
    homeRim.setProperty('keep', new Vec4(keep[0], keep[1], 0, gain));
    homeRim.setProperty('edge', new Vec4(edge[0], edge[1], 1, 0));
    return homeRim;
  }
  const id = `${gain}/${shine}`;
  const hit = edge ? homeEdge : homeFaces.get(id);
  if (hit) return hit;
  const m = new Material();
  m.initialize({ effectAsset: homeFx as EffectAsset });
  m.setProperty('keep', new Vec4(keep[0], keep[1], shine, gain));
  m.setProperty('edge', edge ? new Vec4(edge[0], edge[1], 1, 0) : new Vec4(0, 0, 0, 0));
  if (edge) homeEdge = m;
  else homeFaces.set(id, m);
  return m;
}

/** 这张方块图怎么染：糖果方块（默认那张）带白高光、顶面比原色浅；别的皮肤只乘颜色 */
export function blockMat(key: string): Material {
  const t = App.config.theme.home;
  return key === themeKey(t.image) ? homeMat(t.keep, t.gain, null, false, t.shine) : homeMat(t.keep, t.skinGain, null);
}

// ---------------------------------------------------------------- 动态网格

export interface MeshData {
  pos: Float32Array;
  nor?: Float32Array;
  uv: Float32Array;
  col: Float32Array;
  idx: Uint16Array;
}

/** 每帧（或者变了才）重传的网格；容量建的时候定死 */
export class DynMesh {
  readonly node: Node;
  private readonly mesh: Mesh;
  private readonly mr: MeshRenderer;
  private readonly lo: Vec3;
  private readonly hi: Vec3;

  /** bound：离节点原点最远多远（裁剪用） */
  constructor(parent: Node, name: string, mat: Material, maxVerts: number, maxIndices: number, normals: boolean, bound: number) {
    this.node = stage3d.node(name, parent);
    this.lo = new Vec3(-bound, -bound, -bound);
    this.hi = new Vec3(bound, bound, bound);
    // 先给一个看不见的面把各个属性的缓冲建出来
    this.mesh = utils.MeshUtils.createDynamicMesh(
      0,
      {
        positions: new Float32Array(12),
        normals: normals ? new Float32Array(12) : undefined,
        uvs: new Float32Array(8),
        colors: new Float32Array(16),
        indices16: new Uint16Array(6),
        primitiveMode: gfx.PrimitiveMode.TRIANGLE_LIST,
        minPos: this.lo,
        maxPos: this.hi,
      },
      undefined,
      { maxSubMeshes: 1, maxSubMeshVertices: Math.max(4, maxVerts), maxSubMeshIndices: Math.max(6, maxIndices) },
    );
    this.mr = this.node.addComponent(MeshRenderer);
    this.mr.mesh = this.mesh;
    this.mr.setSharedMaterial(mat, 0);
    this.mr.enabled = false;
  }

  /** 传前 verts 个顶点、前 inds 个索引；0 个就不画 */
  upload(d: MeshData, verts: number, inds: number): void {
    if (inds === 0) {
      this.mr.enabled = false;
      return;
    }
    this.mesh.updateSubMesh(0, {
      positions: d.pos.subarray(0, verts * 3),
      normals: d.nor?.subarray(0, verts * 3),
      uvs: d.uv.subarray(0, verts * 2),
      colors: d.col.subarray(0, verts * 4),
      indices16: d.idx.subarray(0, inds),
      minPos: this.lo,
      maxPos: this.hi,
    });
    this.mr.enabled = true;
    this.mr.onGeometryChanged();
  }

  destroy(): void {
    this.node.destroy();
    this.mesh.destroy();
  }
}

export const UI_LAYER = Layers.Enum.UI_2D;
