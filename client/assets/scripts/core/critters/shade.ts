// 方块的一个面在屏幕上是什么颜色：和 resources/effect/voxel.effect 同一个算法、同一组数（play.json 的 shade），
// 还有两种颜色分不分得开（CIEDE2000，docs/04 10.2）。关卡检查、单测、取色脚本、模型预览用；局内在显卡上算，不走这里。
import type { Vec3 } from './voxels';

/** play.json 的 shade：顶面是色板原色，越往右、往下越深 */
export interface ShadeConfig {
  /** 一个面深几成 = right × 朝右 − up × 朝上 + base，夹在 0–1 */
  right: number;
  up: number;
  base: number;
  /** 最深的面明度降几成；没颜色的（白）只降这么多；彩度到多少算有颜色（OKLab） */
  side: number;
  pale: number;
  chroma: number;
  /** 贴图（ui/play/theme/cube.png）怎么上色：缝比这一面深几成（OKLab 明度）、绒尖往白里亮几成、垫子鼓起来的明暗几成 */
  seam: [number, number, number];
  /** 层次：柔影最暗处明度降几成、背着光的台阶根留几成、模型最远的比最近的暗几成。只管好看，颜色检查按底色算 */
  ledge: [number, number, number];
  /** 绒的细纹加重几倍（方块缩小了还看得出毛）；只管好看，颜色检查按底色算 */
  grain: number;
  /** 方块的画法：2 = 纯色直角方块，没有高光、圆角、阴影（主人 2026-12-01 最后定）；1 = 塑料积木（圆角斜边加高光）；0 = 毛绒贴图 */
  plastic?: number;
}

export type Rgb3 = readonly [number, number, number];

/** 最深的面：明度比这一面的顶面最多降这么多；同一关任意两色至少差多少 */
export const SIDE_MAX = 0.19;
export const GAP_MIN = 14;

export function hexRgb(h: string): Rgb3 {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const toLinear = (c: number): number => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const toGamma = (c: number): number => (c < 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

function oklab(s: Rgb3): [number, number, number] {
  const r = toLinear(s[0]);
  const g = toLinear(s[1]);
  const b = toLinear(s[2]);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const q = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * q, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * q, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * q];
}

function linearOf(k: Rgb3): [number, number, number] {
  const l = (k[0] + 0.3963377774 * k[1] + 0.2158037573 * k[2]) ** 3;
  const m = (k[0] - 0.1055613458 * k[1] - 0.0638541728 * k[2]) ** 3;
  const q = (k[0] - 0.0894841775 * k[1] - 1.291485548 * k[2]) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * q, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * q, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * q];
}

/** 屏幕显示不出来的颜色：明暗、色相不动，减彩度到显示得出来 */
function screen(k: [number, number, number]): Rgb3 {
  let c = linearOf(k);
  for (let i = 0; i < 10; i++) {
    if (Math.min(c[0], c[1], c[2]) > -0.003 && Math.max(c[0], c[1], c[2]) < 1.003) break;
    k[1] *= 0.95;
    k[2] *= 0.95;
    c = linearOf(k);
  }
  return [toGamma(Math.max(0, Math.min(1, c[0]))), toGamma(Math.max(0, Math.min(1, c[1]))), toGamma(Math.max(0, Math.min(1, c[2])))];
}

/** 这个朝向（屏幕上的法线：x 右、y 上、z 朝镜头）的面深几成：0 = 色板原色，1 = 最深的侧面 */
export function dimOf(n: Vec3, o: ShadeConfig): number {
  return Math.max(0, Math.min(1, o.right * n[0] - o.up * n[1] + o.base));
}

/** 一个面的颜色；seam = 缝的颜色；deeper = 柔影再暗几成 */
export function faceRgb(c: Rgb3, dim: number, o: ShadeConfig, seam = false, deeper = 0): Rgb3 {
  const k = oklab(c);
  const t = Math.max(0, Math.min(1, Math.hypot(k[1], k[2]) / o.chroma));
  const drop = (o.pale + (o.side - o.pale) * t * t * (3 - 2 * t)) * dim;
  const ch = seam ? 1.15 : 1;
  return screen([k[0] - drop * (k[0] - 0.138) - (seam ? o.seam[0] : deeper) * (k[0] - 0.1), k[1] * ch, k[2] * ch]);
}

/** CIELAB（D65） */
export function cieLab(s: Rgb3): [number, number, number] {
  const r = toLinear(s[0]);
  const g = toLinear(s[1]);
  const b = toLinear(s[2]);
  const f = (t: number): number => (t > 216 / 24389 ? Math.cbrt(t) : (841 / 108) * t + 4 / 29);
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
  const y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b);
  const z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** CIEDE2000 色差（两个 CIELAB） */
export function deltaE(a: Rgb3, b: Rgb3): number {
  const rad = Math.PI / 180;
  const c1 = Math.hypot(a[1], a[2]);
  const c2 = Math.hypot(b[1], b[2]);
  const cm7 = Math.pow((c1 + c2) / 2, 7);
  const g = 0.5 * (1 - Math.sqrt(cm7 / (cm7 + Math.pow(25, 7))));
  const a1 = a[1] * (1 + g);
  const a2 = b[1] * (1 + g);
  const d1 = Math.hypot(a1, a[2]);
  const d2 = Math.hypot(a2, b[2]);
  const hue = (x: number, y: number): number => (x === 0 && y === 0 ? 0 : ((Math.atan2(y, x) / rad) % 360 + 360) % 360);
  const h1 = hue(a1, a[2]);
  const h2 = hue(a2, b[2]);
  const gray = d1 * d2 === 0;
  let dh = gray ? 0 : h2 - h1;
  if (dh > 180) dh -= 360;
  else if (dh < -180) dh += 360;
  const dL = b[0] - a[0];
  const dC = d2 - d1;
  const dH = 2 * Math.sqrt(d1 * d2) * Math.sin((dh / 2) * rad);
  const L = (a[0] + b[0]) / 2;
  const C = (d1 + d2) / 2;
  let H = h1 + h2;
  if (!gray) {
    if (Math.abs(h1 - h2) <= 180) H /= 2;
    else H = H < 360 ? (H + 360) / 2 : (H - 360) / 2;
  }
  const T = 1 - 0.17 * Math.cos((H - 30) * rad) + 0.24 * Math.cos(2 * H * rad) + 0.32 * Math.cos((3 * H + 6) * rad) - 0.2 * Math.cos((4 * H - 63) * rad);
  const C7 = Math.pow(C, 7);
  const RT = -2 * Math.sqrt(C7 / (C7 + Math.pow(25, 7))) * Math.sin(60 * rad * Math.exp(-(((H - 275) / 25) ** 2)));
  const SL = 1 + (0.015 * (L - 50) ** 2) / Math.sqrt(20 + (L - 50) ** 2);
  const SC = 1 + 0.045 * C;
  const SH = 1 + 0.015 * C * T;
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
}

const round = (c: Rgb3): Rgb3 => [Math.round(c[0] * 255) / 255, Math.round(c[1] * 255) / 255, Math.round(c[2] * 255) / 255];

/** 一种颜色的方块在屏幕上最亮的面、最深的面（取整到 8 位，CIELAB） */
export function bothFaces(hex: string, o: ShadeConfig): [Rgb3, Rgb3] {
  const c = hexRgb(hex);
  return [cieLab(round(faceRgb(c, 0, o))), cieLab(round(faceRgb(c, 1, o)))];
}

/** 两种颜色的方块最像的时候差多少：各取最亮的面、最深的面，两两比，取最小 */
export function gapOf(a: string, b: string, o: ShadeConfig): number {
  let min = Infinity;
  for (const x of bothFaces(a, o)) for (const y of bothFaces(b, o)) min = Math.min(min, deltaE(x, y));
  return min;
}

/** 方块和它后面那片背景（play.json 的 veil）最像的面差多少；太像就看不见轮廓（主人 2026-12-02） */
export const BACK_MIN = 12;
export const backGap = (hex: string, back: string, o: ShadeConfig): number => Math.min(...bothFaces(hex, o).map((f) => deltaE(f, cieLab(hexRgb(back)))));

/** 一关的颜色两两分不分得开；返回问题 */
export function checkGaps(names: readonly string[], palette: Readonly<Record<string, string>>, o: ShadeConfig): string[] {
  const bad: string[] = [];
  for (let i = 0; i < names.length; i++)
    for (let j = i + 1; j < names.length; j++) {
      const a = palette[names[i]];
      const b = palette[names[j]];
      if (!a || !b) continue;
      const d = gapOf(a, b, o);
      if (d < GAP_MIN) bad.push(`${names[i]} 和 ${names[j]} 在同一关里只差 ${d.toFixed(1)}（至少 ${GAP_MIN}）`);
    }
  return bad;
}
