// 跑配方（./run.sh model <id>）：生成 config/models/<id>.json，检查连通、外露、颜色，画一张四视图预览（art/raw/models/，不进仓库）。
// 规则见 docs/02 7.3。
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOME_MIN } from '../../assets/scripts/core/critters/level';
import { ModelData, Voxels, encodeCells, lookAt } from '../../assets/scripts/core/critters/voxels';
import { Canvas3 } from './shape';
import { applyCore } from './core';
import { CORES } from './cores';
import { preview } from './preview';
import { RECIPES } from './recipes/index';
import { puffOf } from '../level/plan';
import { baseOf, puff } from './sprite';
import { SPRITES } from './sprites';
import { fixColor } from './merge';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '../../assets/resources/config/models');
const PREVIEW = join(HERE, '../../../art/raw/models');

/**
 * 只在里面、块数又少的颜色（2026-12-05 里层轮着取色以后会剩几块零头）并进挨着它最多的颜色：
 * 一种颜色至少 TINY 成或 30 块，不然一窝太小、看着也碎。外面露着的（眼睛、舌头）不动
 */
const TINY = 0.03;
function mergeTiny(c: Canvas3): Canvas3 {
  const depth = c.layers();
  const total = c.cells.size;
  for (;;) {
    const count = new Map<string, number>();
    const outside = new Set<string>();
    for (const [k, col] of c.cells) {
      count.set(col, (count.get(col) ?? 0) + 1);
      if (depth.get(k) === 0) outside.add(col);
    }
    const small = [...count].filter(([col, n]) => !outside.has(col) && n < Math.max(30, total * TINY)).sort((a, b) => a[1] - b[1])[0];
    if (!small) return c;
    const near = new Map<string, number>();
    for (const [k, col] of c.cells) {
      if (col !== small[0]) continue;
      const [x, y, z] = k.split(',').map(Number);
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const o = c.cells.get(`${x + dx},${y + dy},${z + dz}`);
        if (o !== undefined && o !== small[0]) near.set(o, (near.get(o) ?? 0) + 1);
      }
    }
    const to = [...near].sort((a, b) => b[1] - a[1])[0]?.[0] ?? [...count].filter(([col]) => col !== small[0]).sort((a, b) => b[1] - a[1])[0][0];
    for (const [k, col] of c.cells) if (col === small[0]) c.cells.set(k, to);
  }
}

/** 画布 → 模型文件：裁掉四周的空、颜色按出现的先后编号 */
export function toModel(id: string, c: Canvas3): ModelData {
  const pts = Array.from(c.cells.keys()).map((k) => k.split(',').map(Number));
  const lo = [0, 1, 2].map((a) => Math.min(...pts.map((p) => p[a])));
  const hi = [0, 1, 2].map((a) => Math.max(...pts.map((p) => p[a])));
  const size = lo.map((v, a) => hi[a] - v + 1) as [number, number, number];
  const colors: string[] = [];
  const cells = new Int8Array(size[0] * size[1] * size[2]).fill(-1);
  let i = 0;
  for (let z = 0; z < size[2]; z++)
    for (let y = 0; y < size[1]; y++)
      for (let x = 0; x < size[0]; x++, i++) {
        const raw = c.get(x + lo[0], y + lo[1], z + lo[2]);
        if (raw === undefined) continue;
        const col = fixColor(raw);
        if (!colors.includes(col)) colors.push(col);
        cells[i] = colors.indexOf(col);
      }
  return { v: 1, id, size, colors, cells: encodeCells(cells) };
}

/** docs/02 7.3 第 4 步的检查；返回问题 */
export function checkModel(m: ModelData): string[] {
  const bad: string[] = [];
  const v = new Voxels(m);
  // 六邻连通：小块装饰至少 8 格
  const seen = new Uint8Array(v.n);
  for (let b = 0; b < v.n; b++) {
    if (seen[b]) continue;
    const q = [b];
    seen[b] = 1;
    let n = 0;
    while (q.length) {
      const k = q.pop() as number;
      n++;
      for (let f = 0; f < 6; f++) {
        const o = v.grid[v.cellOf[k] + v.step[f]];
        if (o >= 0 && !seen[o]) {
          seen[o] = 1;
          q.push(o);
        }
      }
    }
    if (n < 8) bad.push(`有一块 ${n} 格的碎块`);
  }
  v.byColor.forEach((l, i) => l.length < HOME_MIN && bad.push(`${m.colors[i]} 只有 ${l.length} 格`));
  // 六个方向都看得到两种以上颜色
  const out = v.outside(v.grid);
  const alive = new Uint8Array(v.n).fill(1);
  const look = new Uint8Array(v.n);
  const names = ['右', '左', '上', '下', '前', '后'];
  [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ].forEach((d, i) => {
    const e = v.radius * 14;
    lookAt(v, v.grid, out, alive, [v.center[0] + d[0] * e, v.center[1] + d[1] * e, v.center[2] + d[2] * e], Math.cos((80 * Math.PI) / 180), look);
    const cols = new Set<number>();
    for (let b = 0; b < v.n; b++) if (look[b] === 2) cols.add(v.color[b]);
    if (cols.size < 2) bad.push(`从${names[i]}面看只有一种颜色`);
  });
  return bad;
}

async function main(): Promise<void> {
  const ids = process.argv.slice(2).filter((a) => !a.startsWith('-'));
  mkdirSync(OUT, { recursive: true });
  mkdirSync(PREVIEW, { recursive: true });
  let failed = false;
  for (const id of ids.length ? ids : Object.keys(RECIPES)) {
    const drawn = SPRITES[baseOf(id).base] !== undefined;
    const make = drawn ? () => puff(puffOf(id)) : RECIPES[id];
    if (!make) throw new Error(`没有这个配方：${id}（有 ${Object.keys(RECIPES).join('、')}）`);
    const c = make();
    const m = toModel(id, mergeTiny(CORES[id] ? applyCore(c, CORES[id], id.length * 131 + id.charCodeAt(0)) : c));
    const v = new Voxels(m);
    // 自动造型不要求六面都有两种颜色（顶、底常常是一整片）
    const bad = checkModel(m).filter((b) => !drawn || !b.includes('只有一种颜色'));
    const counts = m.colors.map((c, i) => `${c} ${v.byColor[i].length}`).join('、');
    console.log(`${id}：${m.size.join('×')}，${v.n} 块，${counts}，外接球半径 ${v.radius.toFixed(2)}`);
    for (const b of bad) console.log(`  ✗ ${b}`);
    failed ||= bad.length > 0;
    writeFileSync(join(OUT, `${id}.json`), `${JSON.stringify(m)}\n`);
    if (!process.argv.includes('--no-preview')) await preview(m, join(PREVIEW, `${id}.png`));
  }
  if (failed) process.exit(1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) void main();
