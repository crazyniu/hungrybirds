// 玩法规则（core/critters，docs/01 第 1 节）和第一版做好的关：外露、看得见、派、搬走、过关、卡关、续玩、守恒。
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { playBlind, playSmart, replay } from '../assets/scripts/core/critters/bot';
import { depth, hint, rotateHint, tapHint } from '../assets/scripts/core/critters/hint';
import { LevelData, QueueItem, checkLevel, columnsFor, homeCount } from '../assets/scripts/core/critters/level';
import type { PlayConfig } from '../assets/scripts/core/critters/play';
import { GameEvent, GameState, RulesConfig, Status, anyExposed, canRevive, canTap, giveUp, lookNow, reachable, revive, revivePrice, stuck, tap, tick, unbalanced } from '../assets/scripts/core/critters/rules';
import { Rgb, VoxelMesh, rgbOf } from '../assets/scripts/core/critters/mesh';
import { drag, eyeOf, startTurn, turned } from '../assets/scripts/core/critters/turn';
import { ModelData, Vec3, Voxels, decodeCells, encodeCells, isExposed, pickBlock } from '../assets/scripts/core/critters/voxels';
import { Rng } from '../assets/scripts/core/rng/rng';
import { CONFIG, readJson } from './helpers';

const PLAY = readJson<PlayConfig>(join(CONFIG, 'play.json'));
const CFG: RulesConfig = { ...PLAY.rules, pick: 'nearest_last' };
/** 很远的正前方、正后方、正上方 */
const FRONT: Vec3 = [1.5, 1.5, 200];
const BACK: Vec3 = [1.5, 1.5, -200];

/** 一层一层（z 从后往前）、一行一行（y 从下往上）写的模型，字母是颜色，'.' 是空 */
function model(layers: string[][], colors: string[]): ModelData {
  const sz = layers.length;
  const sy = layers[0].length;
  const sx = layers[0][0].length;
  const cells: number[] = [];
  for (const layer of layers) for (const row of layer) for (const ch of row) cells.push(ch === '.' ? -1 : ch.charCodeAt(0) - 97);
  return { v: 1, id: 't', size: [sx, sy, sz], colors, cells: encodeCells(cells) };
}

function level(columns: QueueItem[][], extra: Partial<LevelData> = {}): LevelData {
  return { v: 1, id: 0, model: 't', tier: 'teach', slots: 5, view: { yaw: 0, pitch: 0 }, columns, ease: [], solution: [], check: { calc: 1, normal: 1, random: 1, seconds: 0, slack: 5, runs: 0, seed: 1, scripts: 12 }, ...extra };
}

const h = (c: string, n: number): QueueItem => ({ t: 'home', c, n });

/** 一直推进到没事发生或者到点；朝向一步一步给 */
function run(s: GameState, seconds: number, eye: (t: number) => Vec3 = () => FRONT, dt = 1 / 60): GameEvent[] {
  const ev: GameEvent[] = [];
  for (let t = 0; t < seconds && s.status === Status.PLAYING; t += dt) {
    ev.push(...tick(s, dt, { eye: eye(t) }));
    assert.deepEqual(unbalanced(s), []);
  }
  return ev;
}

/** 3×3×3 的实心块：外面一层 a，正中一块 b */
const CUBE = model(
  [
    ['aaa', 'aaa', 'aaa'],
    ['aaa', 'aba', 'aaa'],
    ['aaa', 'aaa', 'aaa'],
  ],
  ['red', 'blue'],
);

describe('体素模型', () => {
  it('编码来回一样；格子数对不上会报错', () => {
    const cells = [-1, -1, 0, 0, 0, 1, -1, 2];
    assert.deepEqual([...decodeCells(encodeCells(cells), 8)], cells);
    assert.throws(() => decodeCells('3a', 4));
    assert.throws(() => decodeCells('5a', 4));
  });

  it('外露：贴着外界空格的才算；封死在里面的空洞不算', () => {
    const v = new Voxels(CUBE);
    const out = v.outside(v.grid);
    const mid = v.grid[v.cell(1, 1, 1)];
    assert.equal(v.n, 27);
    for (let b = 0; b < v.n; b++) assert.equal(isExposed(v, out, b), b !== mid);
    // 正中换成空洞：它六邻的里侧不算外露
    const hollow = new Voxels(
      model(
        [
          ['.....', '.aaa.', '.aaa.', '.aaa.', '.....'],
          ['.....', '.aaa.', '.a.a.', '.aaa.', '.....'],
          ['.....', '.aaa.', '.aaa.', '.aaa.', '.....'],
        ],
        ['red'],
      ),
    );
    const o2 = hollow.outside(hollow.grid);
    assert.equal(o2[hollow.cell(2, 2, 1)], 0);
  });

  it('看得见：朝着镜头、没被挡；背面的、里面的看不见', () => {
    const s = GameState.fromLevel(level([[h('red', 26), h('blue', 1)]]), CUBE, CFG, 1);
    const look = lookNow(s, { eye: FRONT });
    const at = (x: number, y: number, z: number): number => look[s.vox.grid[s.vox.cell(x, y, z)]];
    assert.equal(at(1, 1, 2), 2);
    assert.equal(at(0, 0, 2), 2);
    assert.equal(at(1, 1, 0), 0);
    assert.equal(at(1, 1, 1), 0);
  });

  it('看得见：夹角超过 80° 的面不算', () => {
    // 中间那块 b 只有正面露着
    const m = model([['ccc', 'ccc', 'ccc'], ['aaa', 'aba', 'aaa']], ['red', 'blue', 'gray']);
    const s = GameState.fromLevel(level([[h('red', 8)], [h('blue', 1)], [h('gray', 9)]]), m, CFG, 1);
    const b = s.vox.byColor[1][0];
    const from = (deg: number): Vec3 => [1.5 + Math.sin((deg * Math.PI) / 180) * 500, 1.5, 2 + Math.cos((deg * Math.PI) / 180) * 500];
    assert.equal(lookNow(s, { eye: from(0) })[b], 2);
    assert.equal(lookNow(s, { eye: from(79) })[b], 2);
    assert.equal(lookNow(s, { eye: from(81) })[b], 0);
  });

  it('挡住：中间隔着一块就看不见，露出来才看得见', () => {
    // 一根 z 方向的柱子：前面一块 a，后面一块 b
    const m = model([['b'], ['a']], ['red', 'blue']);
    const s = GameState.fromLevel(level([[h('red', 1)], [h('blue', 1)]]), m, CFG, 1);
    const front = s.vox.byColor[0][0];
    const back = s.vox.byColor[1][0];
    const eye: Vec3 = [0.5, 0.5, 300];
    assert.equal(lookNow(s, { eye })[front], 2);
    assert.equal(lookNow(s, { eye })[back], 0);
    assert.equal(lookNow(s, { eye: [0.5, 0.5, -300] })[back], 2);
  });

  it('射线点中第一块；点空是 −1', () => {
    const v = new Voxels(CUBE);
    assert.equal(pickBlock(v, v.grid, [1.5, 1.5, 50], [0, 0, -1]), v.grid[v.cell(1, 1, 2)]);
    assert.equal(pickBlock(v, v.grid, [50, 0.5, 0.5], [-1, 0, 0]), v.grid[v.cell(2, 0, 0)]);
    assert.equal(pickBlock(v, v.grid, [10, 10, 50], [0, 0, -1]), -1);
    assert.equal(pickBlock(v, v.grid, [1.5, 1.5, 50], [0, 0, 1]), -1);
  });
});

describe('点队首、派', () => {
  it('占最左边的空工作位，后面的补上来；没有空工作位点不了', () => {
    const s = GameState.fromLevel(level([[h('red', 10), h('red', 8)], [h('red', 8)]], { slots: 2 }), CUBE, CFG, 1);
    const ev = tap(s, 0);
    assert.deepEqual(ev.map((e) => e.type), ['take', 'advance']);
    assert.equal(s.slots[0]?.left, 10);
    assert.equal(s.columns[0][0].n, 8);
    tap(s, 1);
    assert.equal(s.freeSlot, -1);
    assert.equal(canTap(s), false);
    assert.deepEqual(tap(s, 0), []);
    assert.equal(s.columns[0].length, 1);
    assert.deepEqual(tap(s, 1), [], '这一列空了');
  });

  it('按间隔一只一只派、同一块不会被两只挑中；派完离开工作位；搬走才算进度', () => {
    const s = GameState.fromLevel(level([[h('red', 9)], [h('red', 17)], [h('blue', 1)]]), CUBE, { ...CFG, jitter: 0, dispatchEvery: 0.1 }, 1);
    tap(s, 0);
    const ev: GameEvent[] = [];
    for (let i = 0; i < 60; i++) ev.push(...tick(s, 1 / 60, { eye: FRONT }));
    const d = ev.filter((e) => e.type === 'dispatch');
    assert.equal(new Set(d.map((e) => (e.type === 'dispatch' ? e.block : -1))).size, d.length);
    // 第一只 0.25 秒，之后每 0.1 秒：1 秒里 8 只（0.25、0.35 … 0.95）
    assert.equal(d.length, 8);
    assert.equal(s.done, ev.filter((e) => e.type === 'grab').length);
    run(s, 3);
    assert.equal(s.slots[0], null, '9 只派完走空');
    assert.equal(s.cleared, 1);
    assert.equal(s.done, 9);
  });

  it('预占的块还占着格、挡着视线，搬走以后里面才露出来', () => {
    const m = model([['bbb', 'bbb', 'bbb'], ['aaa', 'aaa', 'aaa']], ['red', 'blue']);
    const s = GameState.fromLevel(level([[h('red', 9)], [h('blue', 9)]]), m, { ...CFG, jitter: 0, firstAfter: 0 }, 1);
    tap(s, 0);
    tick(s, 0.3, { eye: FRONT });
    assert.ok(s.critters.length >= 3);
    assert.equal(s.done, 0);
    const blue = s.vox.byColor[1];
    const mid = s.vox.grid[s.vox.cell(1, 1, 0)];
    assert.ok([...blue].includes(mid));
    assert.equal(lookNow(s, { eye: FRONT })[mid], 0, '前面的预占了但还没搬走');
    run(s, 3);
    assert.equal(lookNow(s, { eye: FRONT })[mid], 2);
  });

  it('挑法：第一只挑离镜头最近的，之后挑离上一块最近的；一样近取编号小的', () => {
    const row = model([['aaaaa']], ['red']);
    const s = GameState.fromLevel(level([[h('red', 5)]]), row, { ...CFG, jitter: 0 }, 1);
    tap(s, 0);
    const ev = run(s, 1, () => [0.2, 0.5, 60]);
    const order = ev.flatMap((e) => (e.type === 'dispatch' ? [e.block] : []));
    assert.deepEqual(order, [0, 1, 2, 3, 4]);
  });

  it('第几层：贴着外面的是 0，往里一层加一；悬在空洞里、从外面摸不到的是 255', () => {
    const rows = (f: (x: number, y: number, z: number) => boolean, n = 5): string[][] =>
      Array.from({ length: n }, (_, z) => Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => (f(x, y, z) ? 'a' : '.')).join('')));
    const v = new Voxels(model(rows(() => true), ['red']));
    for (let b = 0; b < v.n; b++) assert.equal(v.layer[b], Math.min(v.x[b], v.y[b], v.z[b], 4 - v.x[b], 4 - v.y[b], 4 - v.z[b]));
    // 7×7×7 的空壳（两格厚），正中悬着一块
    const edge = (x: number, y: number, z: number): number => Math.min(x, y, z, 6 - x, 6 - y, 6 - z);
    const shell = new Voxels(model(rows((x, y, z) => edge(x, y, z) < 2 || edge(x, y, z) === 3, 7), ['red']));
    for (let b = 0; b < shell.n; b++) {
      const e = edge(shell.x[b], shell.y[b], shell.z[b]);
      assert.equal(shell.layer[b], e < 2 ? e : 255);
    }
  });

  it('选块：只选这一刻露在最外面、看得见、没被订走的同色块，其中最外层的先；一块只订一次', () => {
    // 5×5×4 的实心块，外面一层红、里面红蓝混着
    const rng = new Rng(3);
    const layers = Array.from({ length: 4 }, (_, z) =>
      Array.from({ length: 5 }, (_, y) => Array.from({ length: 5 }, (_, x) => (Math.min(x, y, z, 4 - x, 4 - y, 3 - z) === 0 || rng.randf() < 0.6 ? 'a' : 'b')).join('')),
    );
    const m = model(layers, ['red', 'blue']);
    const v = new Voxels(m);
    const [red, blue] = v.byColor.map((l) => l.length);
    const half = Math.floor(red / 2);
    const s = GameState.fromLevel(level([[h('red', half), h('red', red - half)], [h('blue', blue)]], { slots: 3 }), m, { ...PLAY.rules, lookEvery: 0 }, 7);
    assert.equal(s.cfg.pick, 'outer');
    tap(s, 0);
    tap(s, 0);
    tap(s, 1);
    const booked = new Set<number>();
    let deeper = 0;
    let turn = 0;
    for (let i = 0; i < 60 * 240 && s.status === Status.PLAYING; i++) {
      // 手里的都搬不动了就转到下一面
      if (i % 480 === 479) turn++;
      const a = (turn * Math.PI) / 2;
      const eye: Vec3 = [2.5 + Math.sin(a) * 200, 2.5 + 20, 2 + Math.cos(a) * 200];
      const look = lookNow(s, { eye });
      const free = (c: number): number[] => [...s.vox.byColor[c]].filter((b) => s.alive[b] && !s.reserved[b] && look[b] === 2);
      const cands = [free(0), free(1)];
      const open = Array.from({ length: v.n }, (_, b) => s.alive[b] === 1 && isExposed(s.vox, s.outside, b));
      const ev = tick(s, 1 / 240, { eye });
      // 同一下里有搬走的，外面露着什么已经变了，不比
      const still = !ev.some((e) => e.type === 'grab');
      const got = ev.filter((e) => e.type === 'dispatch');
      for (const e of got) {
        if (e.type !== 'dispatch') continue;
        assert.ok(!booked.has(e.block), '一块只订一次');
        booked.add(e.block);
        if (!still || got.length > 1) continue;
        assert.ok(open[e.block], '露在外面');
        assert.ok(cands[e.color].includes(e.block), '看得见、没被订走');
        const top = Math.min(...cands[e.color].map((b) => v.layer[b]));
        assert.equal(v.layer[e.block], top, '最外层的先');
        if (cands[e.color].some((b) => v.layer[b] > top)) deeper++;
      }
    }
    assert.equal(s.status, Status.WON);
    assert.equal(booked.size, v.n);
    assert.ok(deeper > 5, '有里层也露着、但先搬外层的时候');
  });

  it('镜头没动时看得见的照留、不重算，和整个重算一样', () => {
    const rng = new Rng(11);
    const layers = Array.from({ length: 6 }, () => Array.from({ length: 6 }, () => Array.from({ length: 6 }, () => 'abc'[rng.rangeI(0, 2)]).join('')));
    const m = model(layers, ['red', 'blue', 'green']);
    const n = new Voxels(m).byColor.map((l) => l.length);
    const s = GameState.fromLevel(level([[h('red', n[0])], [h('blue', n[1])], [h('green', n[2])]]), m, { ...PLAY.rules, lookEvery: 0 }, 5);
    for (const c of [0, 1, 2]) tap(s, c);
    let same = 0;
    for (let i = 0; i < 60 * 60 && s.status === Status.PLAYING; i++) {
      const a = Math.floor(i / 90) * 1.1;
      const eye: Vec3 = [3 + Math.sin(a) * 90, 3 + Math.cos(a * 0.7) * 60, 3 + Math.cos(a) * 90];
      tick(s, 1 / 60, { eye });
      if (s.lookVersion !== s.version || s.lookEye[0] !== eye[0]) continue;
      const fresh = lookNow(s, { eye });
      s.vox.byColor.forEach((list, c) => {
        if ((s.lookColors >> c) & 1) for (const b of list) assert.equal(s.look[b], fresh[b]);
      });
      same++;
    }
    assert.ok(same > 100);
  });

  it('看不见目标就等着，不退不消失；一转过来马上派', () => {
    const m = model([['bbb', 'bbb', 'bbb'], ['aaa', 'aaa', 'aaa']], ['red', 'blue']);
    const s = GameState.fromLevel(level([[h('red', 9)], [h('blue', 9)]]), m, CFG, 1);
    tap(s, 1);
    run(s, 2);
    assert.equal(s.slots[0]?.left, 9);
    assert.equal(s.critters.length, 0);
    assert.equal(reachable(s, 1, lookNow(s, { eye: FRONT })), 0);
    assert.ok(anyExposed(s, 1));
    run(s, 0.4, () => BACK);
    assert.ok((s.slots[0]?.left ?? 0) < 9);
  });

  it('转走以后，已经出发的照样搬完', () => {
    const s = GameState.fromLevel(level([[h('red', 26)], [h('blue', 1)]]), CUBE, CFG, 1);
    tap(s, 0);
    run(s, 0.4);
    const flying = s.critters.length;
    assert.ok(flying > 0);
    s.slots[0] = null;
    const before = s.done;
    for (let i = 0; i < 90; i++) tick(s, 1 / 60, { eye: BACK });
    assert.equal(s.done, before + flying);
  });

  it('在飞的不超过上限（来回都算）', () => {
    const s = GameState.fromLevel(level([[h('red', 26)], [h('blue', 1)]]), CUBE, { ...CFG, maxFlying: 3 }, 1);
    tap(s, 0);
    let max = 0;
    for (let i = 0; i < 300; i++) {
      tick(s, 1 / 60, { eye: FRONT });
      max = Math.max(max, s.flying);
    }
    assert.equal(max, 3);
  });

  it('同样的点击、朝向、种子，结果一样；分帧粗细不影响先后', () => {
    const play = (dt: number): string[] => {
      const s = GameState.fromLevel(level([[h('red', 13), h('red', 13)], [h('blue', 1)]]), CUBE, { ...CFG, lookEvery: 0 }, 77);
      tap(s, 0);
      tap(s, 0);
      const out: string[] = [];
      for (let t = 0; t < 1.999; t += dt) for (const e of tick(s, dt, { eye: FRONT })) out.push(JSON.stringify(e));
      return out;
    };
    assert.deepEqual(play(1 / 60), play(1 / 60));
    const seq = (x: string[]): string => x.map((e) => (JSON.parse(e) as GameEvent).type).join(' ');
    assert.equal(seq(play(0.5)).split(' ').filter((t) => t === 'dispatch').length, seq(play(1 / 50)).split(' ').filter((t) => t === 'dispatch').length);
  });

  it('放宽：外露、朝着镜头、但从哪边都被挡住的，没人能动时也派得出去', () => {
    // 一口深井：井底是 b，四壁是 c。镜头斜着看，井底的面中心被井壁挡住
    const ring = ['ccc', 'c.c', 'ccc'];
    const m = model([['ccc', 'cbc', 'ccc'], ring, ring, ring, ring, ring, ring], ['red', 'blue', 'gray']);
    const s = GameState.fromLevel(level([[h('blue', 1)]], { slots: 1 }), m, CFG, 1);
    tap(s, 0);
    const slant: Vec3 = [1.5 + 200, 1.5, 3.5 + 200];
    assert.equal(reachable(s, 1, lookNow(s, { eye: slant })), 0);
    assert.equal(reachable(s, 1, lookNow(s, { eye: slant }), 1), 1);
    const ev: GameEvent[] = [];
    for (let i = 0; i < 60; i++) ev.push(...tick(s, 1 / 60, { eye: slant }));
    assert.ok(ev.some((e) => e.type === 'dispatch'));
  });
});

describe('点过的才派，几栋各派各的（docs/01 1.2、1.7）', () => {
  /** 一面墙：一行 10 块，每种颜色 rows 行，从正面全看得见 */
  const wall = (colors: string[], rows: number): ModelData =>
    model([colors.flatMap((_, c) => Array.from({ length: rows }, () => String.fromCharCode(97 + c).repeat(10)))], colors);
  const EYE: Vec3 = [5, 8, 200];
  /** 走 seconds 秒，每个家各在第几帧派的；还有同时在飞的最多几只 */
  const times = (s: GameState, seconds: number): { at: Map<number, number[]>; most: number } => {
    const at = new Map<number, number[]>();
    let most = 0;
    for (let f = 0; f < seconds * 240 && s.status === Status.PLAYING; f++) {
      for (const e of tick(s, 1 / 240, { eye: EYE })) if (e.type === 'dispatch') at.set(e.home, [...(at.get(e.home) ?? []), f]);
      most = Math.max(most, s.flying);
      assert.deepEqual(unbalanced(s), []);
    }
    return { at, most };
  };
  const five = ['red', 'blue', 'green', 'yellow', 'purple'];

  for (const speed of [1, 2])
    for (const [what, colors] of [['五种颜色', five], ['同一种颜色', ['red', 'red', 'red', 'red', 'red']]] as const)
      it(`五栋${what}、${speed} 倍：同时派、互不等待，和单独一栋一样快，整栋出完`, () => {
        const m = what === '五种颜色' ? wall(five, 3) : wall(['red'], 15);
        const lv = level(colors.map((c) => [h(c, 30)]));
        const alone = GameState.fromLevel(lv, m, PLAY.rules, 1);
        alone.speed = speed;
        tap(alone, 0);
        const one = times(alone, 4).at.get(alone.slots[0]?.id ?? 1) as number[];
        assert.equal(one.length, 30);
        const s = GameState.fromLevel(lv, m, PLAY.rules, 1);
        s.speed = speed;
        colors.forEach((_, i) => tap(s, i));
        const ids = s.slots.map((x) => (x as { id: number }).id);
        assert.equal(new Set(ids).size, 5);
        const { at, most } = times(s, 4);
        for (const id of ids) assert.deepEqual(at.get(id), one);
        // 点下去 0.25 秒就开始，0.06 秒一只
        assert.ok(one[0] <= Math.ceil((PLAY.rules.firstAfter / speed) * 240));
        assert.ok(one[29] - one[0] <= Math.ceil((29 * PLAY.rules.dispatchEvery * 240) / speed) + 1);
        assert.ok(most > 5 * 20 && most < PLAY.rules.maxFlying);
        assert.ok(s.slots.every((x) => x === null));
      });

  it('工作位和备用位全满、都在派，也碰不到在飞上限，没有哪一栋停下来等', () => {
    const { maxSlots, maxSpare, maxFlying, outbound, jitter, grab, back, dispatchEvery } = PLAY.rules;
    const homes = maxSlots + maxSpare;
    assert.ok(maxFlying >= homes * Math.ceil((outbound * (1 + jitter) + grab + back) / dispatchEvery));
    const s = GameState.fromLevel(level(Array.from({ length: homes }, () => [h('red', 40)]), { slots: maxSlots }), wall(['red'], homes * 4), PLAY.rules, 1);
    for (let i = 0; i < maxSlots; i++) tap(s, i);
    for (let i = maxSlots; i < homes; i++) s.spare.push(s.home((s.columns[i] as QueueItem[]).shift() as QueueItem));
    const ids = [...s.homes()].map(([, x]) => x.id);
    assert.equal(ids.length, homes);
    const { at } = times(s, 4);
    for (const id of ids) {
      assert.equal(at.get(id)?.length, 40);
      assert.deepEqual(at.get(id), at.get(ids[0]));
    }
  });

  it('没有看得见的就等着，不占别人的；转过来接着派，别的几栋一直在派', () => {
    // 正面一层四种颜色各三行，背面一层全是第五种
    const front = ['a', 'b', 'c', 'd'].flatMap((x) => [x.repeat(10), x.repeat(10), x.repeat(10)]);
    const m = model([front.map(() => 'e'.repeat(10)), front], five);
    const lv = level([[h('red', 30)], [h('blue', 30)], [h('green', 30)], [h('yellow', 30)], [h('purple', 60), h('purple', 60)]]);
    const s = GameState.fromLevel(lv, m, PLAY.rules, 1);
    for (const c of [4, 0, 1, 2, 3]) tap(s, c);
    const waiting = s.slots[0]?.id as number;
    const busy = s.slots.slice(1).map((x) => x?.id as number);
    const got = new Map<number, number>();
    const go = (seconds: number, eye: Vec3): void => {
      for (const e of run(s, seconds, () => eye)) if (e.type === 'dispatch') got.set(e.home, (got.get(e.home) ?? 0) + 1);
    };
    go(1, EYE);
    assert.equal(got.get(waiting), undefined);
    for (const id of busy) assert.ok((got.get(id) ?? 0) >= 12);
    go(0.5, [5, 6, -200]);
    assert.ok((got.get(waiting) ?? 0) >= 5);
  });

  it('二十关：开局工作位都空着，玩家不点，怎么转、等多久都一只不派', () => {
    for (let id = 1; id <= 20; id++) {
      const lv = readJson<LevelData>(join(CONFIG, `levels/level_${String(id).padStart(4, '0')}.json`));
      const s = GameState.fromLevel(lv, readJson<ModelData>(join(CONFIG, `models/${lv.model}.json`)), PLAY.rules, 1);
      assert.ok(s.slots.every((x) => x === null) && s.spare.length === 0);
      for (let k = 0; k < 120; k++) {
        const a = (k * Math.PI) / 12;
        const eye: Vec3 = [s.vox.center[0] + Math.cos(a) * 60, s.vox.center[1] + (k % 5) * 20 - 40, s.vox.center[2] + Math.sin(a) * 60];
        assert.deepEqual(tick(s, 0.25, { eye }), []);
      }
      assert.equal(s.flying, 0);
      assert.equal(s.done, 0);
      assert.equal(s.status, Status.PLAYING);
    }
  });
});

describe('过关、卡关、续玩', () => {
  it('最后一块抓起来的那一刻就过关', () => {
    const s = GameState.fromLevel(level([[h('red', 26)], [h('blue', 1)]]), CUBE, CFG, 1);
    tap(s, 0);
    tap(s, 1);
    const dirs = [FRONT, BACK, [200, 1.5, 1.5], [-200, 1.5, 1.5], [1.5, 200, 1.5], [1.5, -200, 1.5]] as Vec3[];
    const ev = run(s, 30, (t) => dirs[Math.floor(t / 0.5) % 6]);
    assert.equal(s.status, Status.WON);
    assert.equal(ev[ev.length - 1].type, 'win');
    assert.equal(s.done, s.total);
    assert.equal(tap(s, 0).length, 0);
  });

  /** 五个蓝家占满工作位，蓝的全埋在红的里面 */
  function buried(slots = 5): GameState {
    const m = model(
      Array.from({ length: 7 }, (_, z) =>
        Array.from({ length: 7 }, (_, y) => Array.from({ length: 7 }, (_, x) => (Math.min(x, y, z, 6 - x, 6 - y, 6 - z) === 0 ? 'a' : 'b')).join('')),
      ),
      ['red', 'blue'],
    );
    // 红 218、蓝 125
    const blue = Array.from({ length: slots }, (_, i) => h('blue', i === 0 ? 125 - 25 * (slots - 1) : 25));
    const red = [h('red', 109), h('red', 109)];
    return GameState.fromLevel(level([[...blue], red], { slots }), m, CFG, 1);
  }

  it('工作位占满、谁也搬不动、停 0.6 秒 → 卡关；背面还有外露的就不算', () => {
    const s = buried();
    for (let i = 0; i < 5; i++) tap(s, 0);
    assert.equal(stuck(s), 'SLOTS');
    run(s, 0.5);
    assert.equal(s.status, Status.PLAYING);
    const ev = run(s, 0.5);
    assert.equal(s.status, Status.STUCK);
    assert.deepEqual(ev[ev.length - 1], { type: 'stuck', reason: 'SLOTS' });
    // 还有空工作位就不算卡
    const t = buried();
    for (let i = 0; i < 4; i++) tap(t, 0);
    run(t, 2);
    assert.equal(t.status, Status.PLAYING);
    // 工作位满了、但有一栋在背面有活：不算
    const u = GameState.fromLevel(level([[h('blue', 9)], [h('red', 9)]], { slots: 1 }), model([['bbb', 'bbb', 'bbb'], ['aaa', 'aaa', 'aaa']], ['red', 'blue']), CFG, 1);
    tap(u, 0);
    run(u, 3);
    assert.equal(u.status, Status.PLAYING);
    assert.equal(stuck(u), null);
  });

  it('续玩：最后放的三栋搬到备用位，数字不变、接着派；守恒不变', () => {
    const s = buried();
    for (let i = 0; i < 5; i++) tap(s, 0);
    run(s, 1);
    assert.ok(canRevive(s));
    const ids = s.slots.map((x) => x?.id);
    const ev = revive(s);
    assert.equal(s.status, Status.PLAYING);
    assert.equal(ev.length, 1);
    const e = ev[0];
    assert.ok(e.type === 'revive');
    assert.deepEqual(e.moved, [
      { home: ids[2], from: 2, to: 0 },
      { home: ids[3], from: 3, to: 1 },
      { home: ids[4], from: 4, to: 2 },
    ]);
    assert.deepEqual(s.spare.map((x) => x.left), [25, 25, 25]);
    assert.deepEqual(s.slots.map((x) => (x ? 1 : 0)), [1, 1, 0, 0, 0]);
    assert.equal(s.revives, 1);
    assert.deepEqual(unbalanced(s), []);
    // 备用位上的照样派：把红的放上去剥开以后，备用位上的蓝家也能走空
    tap(s, 1);
    tap(s, 1);
    const dirs = [FRONT, BACK, [200, 3.5, 3.5], [-200, 3.5, 3.5], [3.5, 200, 3.5], [3.5, -200, 3.5]] as Vec3[];
    run(s, 200, (t) => dirs[Math.floor(t / 0.7) % 6]);
    assert.equal(s.status, Status.WON);
    assert.equal(s.spare.length, 0);
  });

  it('续玩：工作位上只有一两栋就少搬；备用位只剩一两个位置也少搬', () => {
    const s = buried(2);
    tap(s, 0);
    tap(s, 0);
    run(s, 1);
    assert.equal(s.status, Status.STUCK);
    revive(s);
    assert.equal(s.spare.length, 2);
    const t = buried();
    for (let i = 0; i < 5; i++) tap(t, 0);
    run(t, 1);
    for (let i = 0; i < 5; i++) t.spare.push({ id: 900 + i, c: 1, total: 0, left: 0, next: 1e9, last: -1, order: -1 });
    revive(t);
    assert.equal(t.spare.length, 6);
    assert.equal(t.slots.filter((x) => x).length, 4);
  });

  it('备用位满了：先一拥而上（一只一块、不看朝向），腾空了再搬', () => {
    const s = buried();
    for (let i = 0; i < 5; i++) tap(s, 0);
    run(s, 1);
    // 备用位塞满 6 栋：把工作位上四栋的数字匀过来，守恒不变
    for (let i = 0; i < 6; i++) {
      s.spare.push({ id: 800 + i, c: 1, total: 4, left: 4, next: 1e9, last: -1, order: -1 });
    }
    const first = s.slots[0];
    assert.ok(first);
    first.left -= 24;
    assert.deepEqual(unbalanced(s), []);
    const before = s.done;
    const ev = revive(s);
    assert.equal(ev.filter((e) => e.type === 'rush').length, 6);
    assert.equal(s.done, before + 24);
    assert.equal(s.spare.length, 3);
    assert.deepEqual(unbalanced(s), []);
  });

  it('续玩越续越贵；放弃就是输', () => {
    assert.deepEqual([0, 1, 2].map((n) => revivePrice(200, 200, n)), [200, 400, 600]);
    const s = buried();
    for (let i = 0; i < 5; i++) tap(s, 0);
    run(s, 1);
    assert.deepEqual(giveUp(s), [{ type: 'lose', reason: 'SLOTS' }]);
    assert.equal(s.status, Status.LOST);
    assert.deepEqual(revive(s), []);
  });

  it('副本改了不影响原来的', () => {
    const s = buried();
    tap(s, 0);
    const c = s.clone();
    tap(c, 0);
    tick(c, 3, { eye: FRONT });
    assert.equal(s.slots[1], null);
    assert.equal(s.time, 0);
  });
});

describe('转动和提示', () => {
  it('往右拖正面往右走、往上拖露出底面；镜头位置跟着反过来', () => {
    const c: Vec3 = [0, 0, 0];
    const m0 = startTurn({ yaw: 0, pitch: 0 });
    assert.deepEqual(eyeOf(m0, c, 10).map((x) => Math.round(x)), [0, 0, 10]);
    // 正面往右走 90°：露出来的是左侧（−x）
    const right = turned(m0, 'right', 90);
    assert.deepEqual(eyeOf(right, c, 10).map((x) => Math.round(x)), [-10, 0, 0]);
    const up = turned(m0, 'up', 90);
    assert.deepEqual(eyeOf(up, c, 10).map((x) => Math.round(x)), [0, -10, 0]);
    assert.deepEqual(eyeOf(drag(m0, 250, 0, 0.36, 0.29), c, 10).map((x) => Math.round(x)), [-10, 0, 0]);
    // 开局朝向 pitch 负：顶面朝镜头倾
    assert.ok(eyeOf(startTurn({ yaw: 0, pitch: -20 }), c, 10)[1] > 3);
  });

  it('等着的家：别的面有目标时说往哪边拖；手里没有能点的就不提示点', () => {
    const m = model([['bbb', 'bbb', 'bbb'], ['aaa', 'aaa', 'aaa']], ['red', 'blue']);
    const s = GameState.fromLevel(level([[h('blue', 9)], [h('red', 9)]]), m, CFG, 1);
    const pose = { turn: startTurn({ yaw: 0, pitch: 0 }), dist: 60 };
    assert.equal(tapHint(s, pose), 1, '眼下看得见红的');
    tap(s, 0);
    const r = rotateHint(s, pose);
    assert.ok(r);
    assert.ok(r.deg <= 45, '侧面一露出来就看得见');
    assert.equal(hint(s, pose).rotate?.home, s.slots[0]?.id);
    assert.equal(depth(s, 1), 0);
  });

  it('从哪边都看不见、又没别的可做：指放宽够得着的朝向，转过去就派得出去；手里还有能点的就不指', () => {
    // 实心块里一条拐弯的洞，拐进去的尽头是 b：贴着外界空格，可是哪个方向都看不进去
    const cell = (x: number, y: number, z: number): string => {
      if (z === 2 && ((y === 2 && x >= 3) || (y === 3 && x === 3))) return '.';
      return x === 3 && y === 4 && z === 2 ? 'b' : 'a';
    };
    const m = model(Array.from({ length: 5 }, (_, z) => Array.from({ length: 6 }, (_, y) => Array.from({ length: 5 }, (_, x) => cell(x, y, z)).join(''))), ['red', 'blue']);
    const lv = level([[h('blue', 1), h('red', 146)]], { slots: 1 });
    const s = GameState.fromLevel(lv, m, CFG, 1);
    tap(s, 0);
    const pose = { turn: startTurn({ yaw: 0, pitch: 0 }), dist: 60 };
    assert.ok(anyExposed(s, 1));
    for (let k = 0; k < 200; k++) {
      const y = 1 - (2 * (k + 0.5)) / 200;
      const r = Math.sqrt(1 - y * y);
      const eye: Vec3 = [s.vox.center[0] + Math.cos(k * 2.4) * r * 60, s.vox.center[1] + y * 60, s.vox.center[2] + Math.sin(k * 2.4) * r * 60];
      assert.equal(reachable(s, 1, lookNow(s, { eye })), 0);
    }
    const r = rotateHint(s, pose);
    assert.ok(r);
    const eye = eyeOf(turned(pose.turn, r.dir, r.deg), s.vox.center, pose.dist);
    assert.ok(run(s, 1, () => eye).some((e) => e.type === 'dispatch'));
    const t = GameState.fromLevel({ ...lv, slots: 2 }, m, CFG, 1);
    tap(t, 0);
    assert.equal(rotateHint(t, pose), null);
  });
});

describe('配置和第一版的关', () => {
  it('总色板任意两色分得开（CIEDE2000 ≥ 18）', () => {
    const names = Object.keys(PLAY.palette);
    assert.equal(names.length, 16);
    for (let i = 0; i < names.length; i++)
      for (let j = i + 1; j < names.length; j++) {
        const d = de2000(lab(PLAY.palette[names[i]]), lab(PLAY.palette[names[j]]));
        assert.ok(d >= 18, `${names[i]} 和 ${names[j]} 只差 ${d.toFixed(1)}`);
      }
  });

  it('第 1 关：11 栋、2 列、3 色、约 700 块，数字和模型对得上，怎么转都能过', () => {
    const lv = readJson<LevelData>(join(CONFIG, 'levels/level_0001.json'));
    const m = readJson<ModelData>(join(CONFIG, `models/${lv.model}.json`));
    assert.deepEqual(checkLevel(lv, m, PLAY.palette), []);
    assert.equal(homeCount(lv), 11);
    assert.equal(columnsFor(lv, 0).length, 2);
    assert.equal(m.colors.length, 3);
    const v = new Voxels(m);
    assert.ok(v.n >= 600 && v.n <= 800);
    for (const it of columnsFor(lv, 0).flat()) assert.ok(it.n >= 12 && it.n <= 72);
    for (const k of [0, 1, 2, 3, 9]) assert.equal(replay(lv, m, PLAY.rules, k, 5 + k, PLAY.bot.eyeRadii), null);
    // 教学关：会打的、乱点的都过
    for (let i = 0; i < 3; i++) {
      assert.ok(playSmart(lv, m, PLAY.rules, 100 + i, PLAY.bot).won);
      assert.ok(playBlind(lv, m, PLAY.rules, 100 + i, false).won);
    }
  });
});

// ---------------------------------------------------------------- 色差

function lab(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const f = (t: number): number => (t > 216 / 24389 ? Math.cbrt(t) : (t * (24389 / 27) + 16) / 116);
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
  const y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b);
  const z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

function de2000(p: [number, number, number], q: [number, number, number]): number {
  const [l1, a1, b1] = p;
  const [l2, a2, b2] = q;
  const rad = Math.PI / 180;
  const c7 = ((Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2) ** 7;
  const g = 0.5 * (1 - Math.sqrt(c7 / (c7 + 25 ** 7)));
  const ap1 = a1 * (1 + g);
  const ap2 = a2 * (1 + g);
  const c1 = Math.hypot(ap1, b1);
  const c2 = Math.hypot(ap2, b2);
  const h1 = (Math.atan2(b1, ap1) / rad + 360) % 360;
  const h2 = (Math.atan2(b2, ap2) / rad + 360) % 360;
  const dl = l2 - l1;
  const dc = c2 - c1;
  let dh = h2 - h1;
  if (c1 * c2 === 0) dh = 0;
  else if (dh > 180) dh -= 360;
  else if (dh < -180) dh += 360;
  const dH = 2 * Math.sqrt(c1 * c2) * Math.sin((dh / 2) * rad);
  const lm = (l1 + l2) / 2;
  const cm = (c1 + c2) / 2;
  let hm = h1 + h2;
  if (c1 * c2 !== 0) {
    if (Math.abs(h1 - h2) <= 180) hm /= 2;
    else hm = hm < 360 ? (hm + 360) / 2 : (hm - 360) / 2;
  }
  const t = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
  const sl = 1 + (0.015 * (lm - 50) ** 2) / Math.sqrt(20 + (lm - 50) ** 2);
  const sc = 1 + 0.045 * cm;
  const sh = 1 + 0.015 * cm * t;
  const rt = -2 * Math.sqrt(cm ** 7 / (cm ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((hm - 275) / 25) ** 2)) * rad);
  return Math.sqrt((dl / sl) ** 2 + (dc / sc) ** 2 + (dH / sh) ** 2 + rt * (dc / sc) * (dH / sh));
}

describe('模型网格', () => {
  it('一块一块搬走，画着的面和整个重算的一样；空洞打通了里面的面也露出来', () => {
    const m = model(
      [
        ['.....', '.aaa.', '.aaa.', '.aaa.', '.....'],
        ['.aaa.', 'aaaaa', 'aa.aa', 'aaaaa', '.aaa.'],
        ['.....', '.aaa.', '.aba.', '.aaa.', '.....'],
      ],
      ['red', 'blue'],
    );
    const v = new Voxels(m);
    const colors: Rgb[] = [rgbOf('#EE3B3B'), rgbOf('#2F6BF0')];
    const mesh = new VoxelMesh(v, colors);
    const grid = v.grid.slice();
    const rng = new Rng(7);
    const order = Array.from({ length: v.n }, (_, i) => i);
    rng.shuffle(order);
    for (const b of order) {
      const fresh = new VoxelMesh(v, colors, grid);
      assert.deepEqual(mesh.keys(), fresh.keys());
      // 颜色也一样
      const sum = (x: VoxelMesh): number => x.col.subarray(0, x.faces * 16).reduce((a, c, i) => a + (i % 4 === 3 ? 0 : c), 0);
      assert.ok(Math.abs(sum(mesh) - sum(fresh)) < 1e-3);
      mesh.remove(b, 1);
      grid[v.cellOf[b]] = -1;
    }
    assert.equal(mesh.faces, 0);
  });
});
