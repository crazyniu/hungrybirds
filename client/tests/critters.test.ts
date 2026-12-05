// 玩法规则（core/critters，docs/01 第 1 节）和第一版做好的关：外露、看得见、派、搬走、过关、卡关、续玩、守恒。
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { playBot } from '../assets/scripts/core/critters/bot';
import { depth, eyeAt, hint, rotateHint, tapHint } from '../assets/scripts/core/critters/hint';
import { HomeItem, LevelData, QueueItem, checkLevel, columnsFor, levelColors, mechsOf, stackCount } from '../assets/scripts/core/critters/level';
import { Sim, extraOf, queueOf } from '../assets/scripts/core/critters/fast';
import type { PlayConfig } from '../assets/scripts/core/critters/play';
import { GameEvent, GameState, Home, RulesConfig, Status, anyExposed, canGlove, canRevive, canTap, giveUp, lookNow, reachable, revive, revivePrice, stuck, tap, tapBlock, tick, unbalanced, useCannon, blastAt, canCannon, seeable, useClear, useGlove } from '../assets/scripts/core/critters/rules';
import { Rgb, VoxelMesh, rgbOf } from '../assets/scripts/core/critters/mesh';
import { BACK_MIN, SIDE_MAX, backGap, bothFaces, checkGaps, cieLab, deltaE, hexRgb } from '../assets/scripts/core/critters/shade';
import { drag, eyeOf, startTurn, turned } from '../assets/scripts/core/critters/turn';
import { ModelData, Vec3, Voxels, decodeCells, encodeCells, isExposed, pickBlock } from '../assets/scripts/core/critters/voxels';
import { Rng } from '../assets/scripts/core/rng/rng';
import { CONFIG, levels, readJson } from './helpers';

const PLAY = readJson<PlayConfig>(join(CONFIG, 'play.json'));
/** 盯一列连点能过八成的关最多占几成（5 格、加一格）：出完量了再定 */
/**
 * 按现在的出题器（一层一层搬、续玩收紧、只剩结伴和蒙布、机关不超过三分之一）重出到第几关：2026-12-05 晚出了前 50 关，
 * 后面的看监控再一批一批出（docs/01 2.5、issue #87）。下面「颜色分得开」「机关一样一样出」「换装复用」「不动脑过不去」查到这里；
 * 之后的老关只查数字和模型对得上
 */
const REDONE = 50;
/**
 * 盯一列连点能过八成的关最多占几成（5 格、加一格）。2026-12-04 重出第 6–50 关量出来：5 格 6 关（6、8、12、31 是本来就要九成以上过的松关；10、20），
 * 加一格 10 关（再加 9、14、21、35）；先按这个卡住不再变多，压不下去的原因见 docs/02 7.4「难度在前半局」
 */
const STICK_EASY = 0.14;
const STICK6_EASY = 0.23;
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
  return { v: 1, id: 0, model: 't', tier: 'teach', slots: 5, view: { yaw: 0, pitch: 0 }, columns, ease: [], check: { skill: 1, random: 1, runs: 0, seed: 1 }, ...extra };
}

const h = (c: string, n: number, more: Partial<HomeItem> = {}): HomeItem => ({ t: 'home', c, n, ...more });
/** 续玩测试用：备用位上凑数的 */
const idle = (id: number, left: number): Home => ({ id, c: 1, total: left, left, next: 1e9, last: -1, next2: null, pair: -1, order: -1 });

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
    assert.deepEqual(ev.map((e) => e.type), ['take', 'queue']);
    assert.equal(s.slots[0]?.left, 10);
    assert.equal((s.columns[0][0] as HomeItem).n, 8);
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

  it('看不见的不派（主人 2026-12-05 去掉放宽）：斜着看井底被挡住就干等、不判卡，转到正对井口就派', () => {
    // 一口深井：井底是 b，四壁是 c。镜头斜着看，井底的面中心被井壁挡住
    const ring = ['ccc', 'c.c', 'ccc'];
    const m = model([['ccc', 'cbc', 'ccc'], ring, ring, ring, ring, ring, ring], ['red', 'blue', 'gray']);
    const s = GameState.fromLevel(level([[h('blue', 1)]], { slots: 1 }), m, CFG, 1);
    tap(s, 0);
    const slant: Vec3 = [1.5 + 200, 1.5, 3.5 + 200];
    assert.equal(reachable(s, 1, lookNow(s, { eye: slant })), 0);
    const ev: GameEvent[] = [];
    for (let i = 0; i < 120; i++) ev.push(...tick(s, 1 / 60, { eye: slant }));
    assert.ok(!ev.some((e) => e.type === 'dispatch'));
    assert.equal(s.status, Status.PLAYING);
    assert.equal(stuck(s), null);
    for (let i = 0; i < 60; i++) ev.push(...tick(s, 1 / 60, { eye: [1.5, 1.5, 200] }));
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
        const first = alone.slots[0]?.id as number;
        const one = times(alone, 4).at.get(first) as number[];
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
    for (let i = maxSlots; i < homes; i++) s.spare.push(s.home((s.columns[i] as QueueItem[]).shift() as HomeItem));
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

  it('续玩：最后放的那一栋搬到备用位，数字不变、接着派；守恒不变', () => {
    const s = buried();
    for (let i = 0; i < 5; i++) tap(s, 0);
    run(s, 1);
    assert.ok(canRevive(s));
    const ids = s.slots.map((x) => x?.id);
    const ev = revive(s);
    assert.equal(s.status, Status.PLAYING);
    assert.deepEqual(ev.map((e) => e.type), ['revive', 'queue']);
    const e = ev[0];
    assert.ok(e.type === 'revive');
    assert.deepEqual(e.moved, [{ home: ids[4], from: 4, to: 0 }]);
    assert.deepEqual(s.spare.map((x) => x.left), [25]);
    assert.deepEqual(s.slots.map((x) => (x ? 1 : 0)), [1, 1, 1, 1, 0]);
    assert.equal(s.revives, 1);
    assert.deepEqual(unbalanced(s), []);
    // 备用位上的照样派：把红的放上去剥开以后，备用位上的蓝家也能走空（只腾出一个位子：红的一栋一栋放）
    const dirs = [FRONT, BACK, [200, 3.5, 3.5], [-200, 3.5, 3.5], [3.5, 200, 3.5], [3.5, -200, 3.5]] as Vec3[];
    for (let k = 0; k < 2; k++) {
      tap(s, 1);
      run(s, 100, (t) => dirs[Math.floor(t / 0.7) % 6]);
    }
    assert.equal(s.status, Status.WON);
    assert.equal(s.spare.length, 0);
  });

  it('续玩：一局最多续 maxRevives 次；备用位满了不再续（不一拥而上），直接输', () => {
    assert.equal(CFG.reviveMove, 1);
    assert.equal(CFG.maxSpare, 2);
    assert.equal(CFG.maxRevives, 2);
    const s = buried();
    for (let i = 0; i < 5; i++) tap(s, 0);
    run(s, 1);
    assert.equal(s.status, Status.STUCK);
    revive(s);
    assert.equal(s.spare.length, 1);
    // 腾出来的位子又放满：再卡，还能续第二次
    tap(s, 0);
    run(s, 1);
    if (s.status === Status.STUCK) {
      assert.ok(canRevive(s));
      revive(s);
      assert.equal(s.spare.length, 2);
    }
    // 续满两次：不再给续
    s.revives = CFG.maxRevives;
    s.status = Status.STUCK;
    assert.equal(canRevive(s), false);
    // 备用位满了：搬不动，续了也还卡，不弹续玩
    const t = buried();
    for (let i = 0; i < 5; i++) tap(t, 0);
    run(t, 1);
    t.spare.push(idle(900, 0), idle(901, 0));
    assert.equal(canRevive(t), false);
    assert.deepEqual(unbalanced(t), []);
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

  it('从哪边都看不见（外露也不算）：不指朝向、判卡（主人 2026-12-05 去掉放宽）；手里还有能点的就不卡', () => {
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
    assert.equal(seeable(s, 1), false);
    assert.equal(rotateHint(s, pose), null);
    assert.equal(stuck(s), 'SLOTS');
    assert.ok(!run(s, 1, () => eyeAt(s, pose)).some((e) => e.type === 'dispatch'));
    const t = GameState.fromLevel({ ...lv, slots: 2 }, m, CFG, 1);
    tap(t, 0);
    assert.equal(stuck(t), null);
  });
});

describe('配置和第一版的关', () => {
  it('总色板：14 个方块色 + 眼睛的深色 + 金果粒；顶面是原色，侧面最多暗 19%，奶白的不发灰', () => {
    // wall 是木桩墙、glass 是玻璃片，不是方块的颜色
    const names = Object.keys(PLAY.palette).filter((c) => c !== 'wall' && c !== 'glass');
    assert.equal(names.length, 17);
    for (const c of names) {
      const [top, side] = bothFaces(PLAY.palette[c], PLAY.shade);
      assert.ok(deltaE(top, cieLab(hexRgb(PLAY.palette[c]))) < 1.2, `${c} 的顶面不是原色`);
      assert.ok((top[0] - side[0]) / top[0] <= SIDE_MAX, `${c} 的侧面暗了 ${(((top[0] - side[0]) / top[0]) * 100).toFixed(1)}%`);
    }
    // 哪一种方块都不能和模型后面那片背景差不多
    for (const c of Object.keys(PLAY.palette)) assert.ok(backGap(PLAY.palette[c], PLAY.veil.color, PLAY.shade) >= BACK_MIN, `${c} 和背景太像`);
    const [top, side] = bothFaces(PLAY.palette.white, PLAY.shade);
    assert.ok(top[0] >= 97 && side[0] >= 86, `${top[0]} / ${side[0]}`);
  });

  it('每一关：最多 13 色，渲染出来两两分得开（CIEDE2000 ≥ 14），数字和模型对得上', () => {
    for (let id = 1; id <= levels().made; id++) {
      const lv = readJson<LevelData>(join(CONFIG, `levels/level_${String(id).padStart(4, '0')}.json`));
      const m = readJson<ModelData>(join(CONFIG, `models/${lv.model}.json`));
      // 老关（REDONE 以后）是旧色板出的，有几对颜色差不到 14，重出时换；数字和模型照样得对上
      const bad = checkLevel(lv, m, PLAY.palette, PLAY.shade).filter((x) => id <= REDONE || !x.includes('只差'));
      assert.deepEqual(bad, [], `第 ${id} 关`);
    }
    // 分不开的查得出来：黄和金只差 10
    assert.equal(checkGaps(['yellow', 'gold', 'blue'], PLAY.palette, PLAY.shade).length, 1);
    // 算法和 CIEDE2000 的公开测试数据对得上
    assert.ok(Math.abs(deltaE([50, 2.6772, -79.7751], [50, 0, -82.7485]) - 2.0425) < 1e-3);
    assert.ok(Math.abs(deltaE([60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387]) - 1.2644) < 1e-3);
  });

  it('第 1 关：2 列、3 色、约 700 块，没有机关，乱点也能过', () => {
    const lv = readJson<LevelData>(join(CONFIG, 'levels/level_0001.json'));
    const m = readJson<ModelData>(join(CONFIG, `models/${lv.model}.json`));
    assert.equal(columnsFor(lv, 0).length, 2);
    assert.equal(m.colors.length, 3);
    const v = new Voxels(m);
    assert.ok(v.n >= 600 && v.n <= 800);
    assert.deepEqual(mechsOf(lv), []);
    for (const k of [0, 1]) assert.ok(playBot(lv, m, PLAY.rules, k, null, PLAY.bot).won);
  });

  it('新建的 Sim 直接 load 一个局面，和 reset 过的看到的一样（2026-12-05 晚：空格当成第 0 块，外面一块都不露，路线机器人、局内代打乱点）', () => {
    const lv = readJson<LevelData>(join(CONFIG, 'levels/level_0012.json'));
    const m = readJson<ModelData>(join(CONFIG, `models/${lv.model}.json`));
    const s = GameState.fromLevel(lv, m, PLAY.rules, 1, 0);
    const q = queueOf(s.columns, levelColors(lv, m));
    const fresh = new Sim(m, s.slots.length, extraOf(lv), PLAY.rules.shown);
    const warm = new Sim(m, s.slots.length, extraOf(lv), PLAY.rules.shown);
    warm.reset(q);
    fresh.load(s, q);
    warm.load(s, q);
    assert.ok(fresh.legal().length > 0);
    assert.deepEqual(fresh.legal(), warm.legal());
    const open = s.columns.map((_, i) => i);
    assert.equal(fresh.pick('plan', open, new Rng(1)), warm.pick('plan', open, new Rng(1)));
  });

  it('机关一样一样出：结伴第 3 关、蒙布第 5 关（主人 2026-12-05 晚只留这两样，docs/01 第 9 节）；乱点过不了', () => {
    const lvs = Array.from({ length: 1000 }, (_, i) => readJson<LevelData>(join(CONFIG, `levels/level_${String(i + 1).padStart(4, '0')}.json`)));
    const intro = { pair: 3, hide: 5 };
    assert.deepEqual(readJson<{ intro: Record<string, number> }>(join(CONFIG, 'levels.json')).intro, intro);
    const first: Record<string, number> = {};
    lvs.slice(0, REDONE).forEach((lv, i) => mechsOf(lv).forEach((k) => (first[k] ??= i + 1)));
    assert.deepEqual(first, Object.fromEntries(Object.entries(intro).filter(([, at]) => at <= REDONE)));
    // 第 21 关起哪一关都有机关；第 701–1000 关每样都出得不少、也不过多
    for (const lv of lvs.slice(20, REDONE)) assert.ok(mechsOf(lv).length >= 1, `第 ${lv.id} 关没有机关`);
    if (REDONE >= 1000) for (const k of Object.keys(first)) {
      const n = lvs.slice(700).filter((lv) => mechsOf(lv).includes(k as never)).length;
      assert.ok(n >= 12 && n <= 160, `${k} 在第 701–1000 关出了 ${n} 关`);
    }
    // 前 5 关教玩法，都能过；第 6 关起会往前想的能过、乱点的过不了：乱点还能过八成以上的关不超过一成
    for (const lv of lvs.slice(0, 5)) assert.ok(lv.check.skill >= 0.9, `第 ${lv.id} 关一次过 ${lv.check.skill}`);
    const lucky = lvs.slice(5, Math.min(200, REDONE)).filter((lv) => lv.check.random >= 0.8);
    assert.ok(lucky.length <= Math.min(200, REDONE) * 0.1, `乱点能过的关太多：${lucky.map((lv) => lv.id).join('、')}`);
  });

  it('第 201 关起换装复用：每关有机关、每样都轮得到，同一个造型至少隔 100 关，乱点能过的不多', () => {
    const { made } = readJson<{ made: number }>(join(CONFIG, 'levels.json'));
    const lvs = Array.from({ length: made }, (_, i) => readJson<LevelData>(join(CONFIG, `levels/level_${String(i + 1).padStart(4, '0')}.json`)));
    const last = new Map<string, number>();
    for (const lv of lvs) {
      const base = lv.model.replace(/_\d+$/, '');
      const before = last.get(base);
      if (before !== undefined) assert.ok(lv.id - before >= 100, `${lv.model} 第 ${before}、${lv.id} 关离得太近`);
      last.set(base, lv.id);
    }
    const more = lvs.slice(200, REDONE);
    if (more.length === 0) return;
    const seen = new Map<string, number>();
    for (const lv of more) {
      const k = mechsOf(lv);
      assert.ok(k.length >= 1, `第 ${lv.id} 关没有机关`);
      k.forEach((x) => seen.set(x, (seen.get(x) ?? 0) + 1));
    }
    assert.equal(seen.size, 2);
    // 只剩结伴、蒙布两样（2026-12-05 晚）：每样都出得不少
    for (const [k, n] of seen) assert.ok(n >= more.length * 0.3, `${k} 出了 ${n} 关`);
    const lucky = more.filter((lv) => lv.check.random >= 0.8);
    assert.ok(lucky.length <= more.length * 0.1, `乱点能过的关太多：${lucky.map((lv) => lv.id).join('、')}`);
  });

  it('不动脑过不去（主人 2026-12-04）：同一列不连着同色，盯着一列连点（加一格也一样）能过一大半的关不多', () => {
    const { made } = readJson<{ made: number }>(join(CONFIG, 'levels.json'));
    const lvs = Array.from({ length: Math.min(made, REDONE) }, (_, i) => readJson<LevelData>(join(CONFIG, `levels/level_${String(i + 1).padStart(4, '0')}.json`))).slice(5);
    // 每列最后 4 栋不算：到那时只剩最里层一两种颜色，拆不开，也已经怎么点都过
    const front = (lv: LevelData): number => stackCount(lv.columns.map((c) => c.slice(0, Math.max(0, c.length - 4))));
    // 表面几乎一种颜色的造型（第 41 关的树）拆不开；一层一层搬的关盯一列点不动，量出来盯一列过得少就行（docs/01 2.1 的上限）
    for (const lv of lvs) assert.ok(front(lv) <= 2 || ((lv.check.stick ?? 1) <= 0.35 && (lv.check.stick6 ?? 1) <= 0.5), `第 ${lv.id} 关同一列挨着同色 ${front(lv)} 处`);
    const easy = lvs.filter((lv) => (lv.check.stick ?? 1) >= 0.8);
    assert.ok(easy.length <= lvs.length * STICK_EASY, `盯一列能过八成的关太多（${easy.length} 关）：${easy.map((lv) => lv.id).slice(0, 40).join('、')}`);
    const easy6 = lvs.filter((lv) => (lv.check.stick6 ?? 1) >= 0.8);
    assert.ok(easy6.length <= lvs.length * STICK6_EASY, `加一格后盯一列能过八成的关太多（${easy6.length} 关）`);
    // 降档也不能松到乱点都过
    for (const lv of lvs) assert.ok(lv.ease.length <= 2, `第 ${lv.id} 关降档 ${lv.ease.length} 套`);
  });
});

describe('机关（docs/12）', () => {
  /** 一面墙，每种颜色一行 12 块，正面全看得见 */
  const names = ['red', 'blue', 'green', 'yellow', 'pink', 'orange'];
  const wall = model([names.map((_, i) => String.fromCharCode(97 + i).repeat(12))], names);
  const EYE: Vec3 = [6, 3, 200];
  const start = (columns: QueueItem[][], extra: Partial<LevelData> = {}): GameState => GameState.fromLevel(level(columns, extra), wall, CFG, 1);
  const home = (s: GameState, col: number, row = 0): HomeItem => s.columns[col][row] as HomeItem;
  const types = (ev: GameEvent[]): string[] => ev.map((e) => e.type);

  it('蒙布：到了队首才掀开', () => {
    const s = start([[h('red', 12), h('blue', 12, { hide: 1 })]]);
    assert.equal(home(s, 0, 1).hide, 1);
    tap(s, 0);
    assert.equal(home(s, 0).hide, undefined);
  });

  it('结伴：都到了队首（或者前后挨着）才点得动，一起占相邻的空位；空位不够点不动', () => {
    const p = { pair: 1 };
    const s = start([[h('red', 12), h('blue', 12, p)], [h('green', 12, p), h('yellow', 12)]]);
    assert.equal(tapBlock(s, 1), 'group');
    tap(s, 0);
    assert.equal(tapBlock(s, 1), null);
    const ev = tap(s, 1);
    assert.deepEqual(types(ev).slice(0, 2), ['take', 'take']);
    assert.deepEqual(s.slots.map((x) => x?.pair ?? null), [-1, 1, 1, null, null]);
    // 前后挨着的三栋
    const t = start([[h('red', 12, p), h('blue', 12, p), h('green', 12, p)]], { slots: 2 });
    assert.equal(tapBlock(t, 0), 'room');
    const u = start([[h('red', 12, p), h('blue', 12, p), h('green', 12, p)]], { slots: 3 });
    assert.equal(tap(u, 0).filter((e) => e.type === 'take').length, 3);
    // 空位够但不连着：占着的往左靠
    const v = start([[h('red', 12), h('blue', 12), h('green', 12), h('yellow', 12, p), h('pink', 12, p)]], { slots: 4 });
    for (let i = 0; i < 3; i++) tap(v, 0);
    v.slots[1] = null;
    const moved = tap(v, 0);
    assert.equal(moved[0].type, 'shift');
    assert.deepEqual(v.slots.map((x) => x?.c), [0, 2, 3, 4]);
  });

  it('核桃：挡住一列；取之前就在队首的才被敲，敲够了走掉，后面的补上来', () => {
    const s = start([[{ t: 'walnut', n: 2 }, h('red', 12)], [h('blue', 12), h('green', 12), h('yellow', 12)]]);
    assert.equal(tapBlock(s, 0), 'walnut');
    tap(s, 1);
    assert.equal((s.columns[0][0] as { n: number }).n, 1);
    tap(s, 1);
    assert.equal(home(s, 0).c, 'red');
    assert.equal(tapBlock(s, 0), null);
    // 刚露出来的不算：前面那栋走了才露出来的核桃，这一次不敲
    const t = start([[h('red', 12), { t: 'walnut', n: 1 }, h('blue', 12)], [h('green', 12)]]);
    tap(t, 0);
    assert.equal(t.columns[0][0].t, 'walnut');
    tap(t, 1);
    assert.equal(home(t, 0).c, 'blue');
  });

  it('百叶窗：关着的那一列点不动；每次入槽全部翻一次；只剩有窗子的列就全部打开不再翻', () => {
    const s = start([[h('red', 12), h('blue', 12)], [h('green', 12), h('yellow', 12)], [h('pink', 12)]], { shutters: [{ col: 0, shut: 1 }, { col: 1, shut: 0 }] });
    assert.equal(tapBlock(s, 0), 'shutter');
    assert.equal(tapBlock(s, 1), null);
    tap(s, 1);
    assert.deepEqual(s.shutters, [0, 1, -1]);
    assert.equal(tapBlock(s, 0), null);
    assert.equal(tapBlock(s, 1), 'shutter');
    // 没窗子的那一列空了：全部打开、不再翻
    tap(s, 2);
    assert.deepEqual(s.shutters, [0, 0, -1]);
    assert.ok(s.shutterFree);
    tap(s, 0);
    assert.deepEqual(s.shutters, [0, 0, -1]);
  });

  it('绳结：全组都到了各自那列的队首才解开，解开以后各取各的；手套取不了没解开的', () => {
    const k = { knot: 1 };
    const s = start([[h('red', 12, k)], [h('blue', 12), h('green', 12, k)], [h('yellow', 12)]]);
    assert.equal(tapBlock(s, 0), 'knot');
    assert.equal(canGlove(s, 1, 1), false);
    tap(s, 1);
    assert.equal(home(s, 0).knot, undefined);
    assert.equal(home(s, 1).knot, undefined);
    assert.equal(tapBlock(s, 0), null);
    assert.equal(tap(s, 0).filter((e) => e.type === 'take').length, 1);
  });

  it('大果块：一格露出来整块都能搬，块不分彼此，全搬完整块才消失；没搬完时挡着后面的', () => {
    // 后面一层全是蓝的，前面正中 2×2 一个红的大果块，四周是绿的
    const m = model([['bbbb', 'bbbb'], ['gaag', 'gaag'].map((r) => r.replace(/g/g, 'c'))], ['red', 'blue', 'green']);
    const s = GameState.fromLevel(level([[h('red', 4)], [h('blue', 8)], [h('green', 4)]], { groups: [{ kind: 'big', min: [1, 0, 1], max: [2, 1, 1] }] }), m, CFG, 1);
    const eye: Vec3 = [2, 1, 200];
    assert.equal(s.groups[0].left, 4);
    tap(s, 0);
    // 搬到剩一块：格子一个都没空出来
    for (let i = 0; i < 4000 && s.groups[0].left > 1; i++) tick(s, 1 / 60, { eye });
    assert.ok(s.groups[0].left >= 1);
    assert.ok(s.groups[0].cells.every((b) => s.present[b] === 1));
    run(s, 30, () => eye);
    assert.equal(s.groups[0].left, 0);
    assert.ok(s.groups[0].cells.every((b) => s.present[b] === 0));
    assert.equal(s.voided.length, 4);
  });

  it('双色果块：两种颜色都搬完才消失', () => {
    const m = model([['cccc'], ['aabb']], ['red', 'blue', 'green']);
    const eye: Vec3 = [2, 0.5, 200];
    const s = GameState.fromLevel(level([[h('red', 2)], [h('blue', 2)], [h('green', 4)]], { groups: [{ kind: 'twin', min: [0, 0, 1], max: [3, 0, 1] }] }), m, CFG, 1);
    tap(s, 0);
    run(s, 10, () => eye);
    assert.equal(s.groups[0].left, 2);
    assert.ok(s.groups[0].cells.every((b) => s.present[b] === 1));
    tap(s, 1);
    run(s, 10, () => eye);
    assert.ok(s.groups[0].cells.every((b) => s.present[b] === 0));
  });

  it('竹卷帘：从远的那头一段一段缩', () => {
    const m = model([['cc', 'cc', 'cc'], ['aa', 'aa', 'aa']], ['red', 'x', 'blue'].filter((c) => c !== 'x').concat('green'));
    const eye: Vec3 = [1, 1.5, 200];
    const s = GameState.fromLevel(level([[h('red', 2), h('red', 4)], [h('green', 6)]], { groups: [{ kind: 'gate', min: [0, 0, 1], max: [1, 2, 1], axis: 1, dir: 1 }] }), m, CFG, 1);
    tap(s, 0);
    run(s, 10, () => eye);
    // 两只搬走的是最上面那一行
    assert.deepEqual(s.groups[0].rows.map((r) => r.every((b) => s.present[b] === 0)), [true, false, false]);
    assert.ok(s.groups[0].rows[0].every((b) => s.vox.y[b] === 2));
  });

  it('蒙泥块：蒙着的搬不了、看不出颜色；旁边有一块搬走就露出来', () => {
    const m = model([['aab']], ['red', 'blue']);
    const eye: Vec3 = [1.5, 0.5, 200];
    const s = GameState.fromLevel(level([[h('red', 2)], [h('blue', 1)]], { mud: [0] }), m, CFG, 1);
    const b = 0;
    assert.equal(s.mud[b], 1);
    assert.ok(s.frozen(b));
    tap(s, 0);
    run(s, 10, () => eye);
    assert.equal(s.mud[b], 0);
    assert.deepEqual(s.bared, [b]);
    assert.equal(s.alive[b], 0);
  });

  it('玻璃片：看得穿、过不去、不算数；从旁边搬得到', () => {
    // 红的正前面贴着玻璃，绿的没有
    const m = model([['ab'], ['c.']], ['red', 'green', 'glass']);
    const s = GameState.fromLevel(level([[h('red', 1)], [h('green', 1)]], { glass: 1 }), m, CFG, 1);
    assert.equal(s.total, 2);
    const red = s.vox.byColor[0][0];
    // 正前面隔着玻璃：红的这一面不算外露；从左边看得见
    assert.equal(lookNow(s, { eye: [0.5, 0.5, 300] })[red], 0);
    assert.equal(lookNow(s, { eye: [-300, 0.5, 0.5] })[red], 2);
    tap(s, 0);
    tap(s, 1);
    run(s, 10, () => [-200, 0.5, 60]);
    assert.equal(s.status, Status.WON);
  });

  it('木桩墙和啄木鸟：墙不算果粒、搬不走；啄木鸟到队首自己啄掉一片，最后一只啄完', () => {
    // 两行 12 块：上面一行是墙，下面一行红的
    const walled = model([['a'.repeat(12), 'b'.repeat(12)]], ['red', 'wall']);
    const cols: QueueItem[][] = [[{ t: 'pecker' }, h('red', 12)], [{ t: 'pecker' }]];
    const lv = level(cols);
    const s = GameState.fromLevel(lv, walled, CFG, 1);
    assert.equal(s.total, 12);
    assert.equal(s.unitsLeft, 12);
    // 开局两列的队首都是啄木鸟：各啄 6 块，墙没了
    assert.equal(Array.from(s.vox.byColor[1]).filter((b) => s.alive[b]).length, 0);
    assert.equal(s.unitsLeft, 12);
    assert.deepEqual(unbalanced(s), []);
    assert.equal(s.columns[0][0].t, 'home');
  });

  it('果壳罩和鹦鹉：罩着的搬不了；每只鹦鹉到队首把每个罩敲一下，敲够了裂开', () => {
    const probe = start([[h('red', 12)]]);
    const y = probe.vox.y[probe.vox.byColor[probe.colors.indexOf('red')][0]];
    const s = start([[h('blue', 12), { t: 'parrot' }, h('green', 12), { t: 'parrot' }, h('red', 12)]], { shells: [{ min: [0, y, 0], max: [11, y, 0], n: 2 }] });
    const red = s.colors.indexOf('red');
    assert.equal(anyExposed(s, red), false);
    assert.ok(s.frozen(s.vox.byColor[red][0]));
    tap(s, 0);
    assert.deepEqual(s.shell, [1]);
    assert.equal(anyExposed(s, red), false);
    const ev = tap(s, 0);
    assert.deepEqual(s.shell, [0]);
    assert.ok(ev.some((e) => e.type === 'shell' && e.left === 0));
    assert.equal(anyExposed(s, red), true);
    assert.equal(home(s, 0).c, 'red');
  });

  it('雪盖：每上一栋少一层，化完才点得动；只剩雪就是雪卡关，续玩先化雪', () => {
    const s = start([[h('red', 12, { snow: 2 })], [h('blue', 12), h('green', 12)]]);
    assert.equal(tapBlock(s, 0), 'snow');
    tap(s, 1);
    assert.equal(home(s, 0).snow, 1);
    tap(s, 1);
    assert.equal(home(s, 0).snow, undefined);
    assert.equal(tapBlock(s, 0), null);
    const t = start([[h('red', 12, { snow: 5 })]]);
    assert.equal(stuck(t), 'SNOW');
    for (let i = 0; i < 180; i++) tick(t, 1 / 60, { eye: EYE });
    assert.equal(t.status, Status.STUCK);
    assert.ok(canRevive(t));
    revive(t);
    assert.equal(tapBlock(t, 0), null);
  });

  it('双层：上层派完换下层，颜色、数字跟着换，还占着同一个位子', () => {
    const s = start([[h('red', 12, { c2: 'blue', n2: 12 })]], {});
    tap(s, 0);
    const ev: GameEvent[] = [];
    for (let i = 0; i < 60 * 6; i++) ev.push(...tick(s, 1 / 60, { eye: EYE }));
    const k = ev.findIndex((e) => e.type === 'floor');
    assert.ok(k > 0);
    assert.deepEqual(types(ev).filter((x) => x === 'dispatch').length, 24);
    assert.equal(ev.filter((e) => e.type === 'empty').length, 1);
    assert.equal(s.slots[0], null);
  });

  it('树洞：到了队首一栋一栋吐出来，吐完没了', () => {
    const s = start([[h('red', 12), { t: 'hollow', list: [h('blue', 12), h('green', 12)] }, h('yellow', 12)]]);
    tap(s, 0);
    assert.equal(home(s, 0).c, 'blue');
    assert.equal(s.columns[0][1].t, 'hollow');
    tap(s, 0);
    assert.equal(home(s, 0).c, 'green');
    assert.equal(s.columns[0].length, 2, '最后一栋出来，树洞就没了');
  });

  it('钥匙锁箱：钥匙到队首就开最近的锁箱；锁箱挡着的点不动', () => {
    const s = start([[{ t: 'lock' }, h('red', 12)], [h('blue', 12), { t: 'key' }, h('green', 12)]]);
    assert.equal(tapBlock(s, 0), 'lock');
    const ev = tap(s, 1);
    assert.ok(types(ev).includes('key'));
    assert.equal(home(s, 0).c, 'red');
    assert.equal(home(s, 1).c, 'green');
    const t = start([[{ t: 'lock' }, h('red', 12)]]);
    assert.equal(stuck(t), 'LOCK');
  });

  it('冰晶区：冻着的搬不动，化了才搬', () => {
    const s = start([[h('red', 12)], [h('blue', 12)]], { ice: [{ min: [0, 0, 0], max: [11, 0, 0], n: 2 }] });
    tap(s, 0);
    for (let i = 0; i < 60; i++) tick(s, 1 / 60, { eye: EYE });
    const red = s.vox.byColor[0];
    assert.ok([...red].every((b) => s.alive[b] === 1 && s.reserved[b] === 0));
    const ev = tap(s, 1);
    assert.deepEqual(ev.filter((e) => e.type === 'ice'), [{ type: 'ice', box: 0, left: 0 }]);
    for (let i = 0; i < 200; i++) tick(s, 1 / 60, { eye: EYE });
    assert.ok([...red].every((b) => s.alive[b] === 0));
  });

  it('竹笼：锁着的位子不算空位，够了就开', () => {
    const s = start([[h('red', 12), h('blue', 12), h('green', 12)]], { slots: 3, cages: [{ slot: 2, n: 2 }] });
    assert.equal(s.freeSlots, 2);
    tap(s, 0);
    const ev = tap(s, 0);
    assert.ok(ev.some((e) => e.type === 'cage' && e.left === 0));
    assert.equal(s.freeSlot, 2);
  });

  it('手套：只能取露出来的第 2、3 排（队首不行），盖着布的也能取，雪盖的不行；结伴的一起取', () => {
    const s = start([[h('red', 12), h('blue', 12, { hide: 1 }), h('green', 12), h('purple', 12)], [h('yellow', 12), h('pink', 12, { snow: 3 })]]);
    assert.equal(canGlove(s, 0, 0), false);
    assert.equal(useGlove(s, 0, 0).length, 0);
    assert.equal(canGlove(s, 0, 1), true);
    assert.equal(canGlove(s, 0, 2), true);
    assert.equal(canGlove(s, 0, 3), false);
    assert.equal(canGlove(s, 1, 1), false);
    assert.ok(useGlove(s, 0, 1).length > 0);
    assert.equal(s.slots[0]?.c, 1);
  });

  it('大嘴：双层的只走那一层，结伴的剩一栋就散伴', () => {
    const s = start([[h('red', 12, { c2: 'blue', n2: 12 })], [h('red', 12, { pair: 1 }), h('green', 12)], [h('yellow', 12, { pair: 1 })]]);
    useClear(s, 0);
    assert.deepEqual([home(s, 0).c, home(s, 0).c2], ['blue', undefined]);
    assert.equal(home(s, 1).c, 'green');
    assert.equal(home(s, 2).pair, undefined);
  });

  it('一圈一圈搬（lv.ring）：外面一圈没搬完，里面一圈露出来了也不搬；外面一圈搬完才轮到；老关（没有 ring）露出来就搬', () => {
    // 5×5×5：外壳 98 块红（第 0 层），里面 3×3×3 是绿（第 1、2 层）
    const shell = ['aaaaa', 'aaaaa', 'aaaaa', 'aaaaa', 'aaaaa'];
    const mid = ['aaaaa', 'abbba', 'abbba', 'abbba', 'aaaaa'];
    const cube = model([shell, mid, mid, mid, shell], ['red', 'green']);
    const queue = (): QueueItem[][] => [[h('red', 25), h('red', 73)], [h('green', 27)]];
    const around: Vec3[] = [[2.5, 2.5, 200], [2.5, 2.5, -200], [200, 2.5, 2.5], [-200, 2.5, 2.5], [2.5, 200, 2.5], [2.5, -200, 2.5]];
    const green = (s: GameState): number => s.slots.find((x) => x && s.colors[x.c] === 'green')?.left ?? -1;
    for (const ring of [{ surface: 1, band: 2 }, undefined]) {
      const s = GameState.fromLevel(level(queue(), ring ? { ring } : {}), cube, CFG, 1);
      // 正面一整面红搬走，后面那 9 块绿露出来
      tap(s, 0);
      run(s, 60, () => around[0]);
      assert.equal(s.unitsLeft, 100);
      tap(s, 1);
      run(s, 30, () => around[0]);
      if (!ring) {
        assert.ok(green(s) < 27, '老关：露出来的绿当场就搬');
        continue;
      }
      assert.equal(green(s), 27, '红还没搬完，绿不搬');
      assert.equal(s.ringNow, 0);
      assert.equal(stuck(s), null, '还有红的窝可点，不算卡');
      // 剩下的红搬完（转着看），绿才开始搬，一直到过关
      tap(s, 0);
      run(s, 400, (t) => around[Math.floor(t / 2) % around.length]);
      assert.equal(s.ringNow >= 1, true);
      assert.equal(s.status, Status.WON);
    }
  });

  it('大炮：点中一块，一个球里的块炸没；先抵位子上的家、再抵队列从前往后，抵完的家走掉，数对得上', () => {
    const s = GameState.fromLevel(level([[h('red', 12)], [h('green', 6), h('green', 6)], [h('blue', 12)], [h('yellow', 12)]]), wall, { ...CFG, cannonRadius: 3, cannonMax: 100 }, 1);
    assert.equal(canCannon(s), true);
    assert.equal(useCannon(s, -1).length, 0);
    tap(s, 1);
    const at = Array.from({ length: s.vox.n }, (_, b) => b).find((b) => s.vox.x[b] === 5 && s.vox.y[b] === 2) as number;
    // 半径 3：绿 7 块、上下两行各 5 块、再上下两行各 5 块、最上面一行 1 块
    assert.equal(blastAt(s, at).length, 28);
    const ev = useCannon(s, at);
    const shot = ev.find((e) => e.type === 'cannon');
    assert.ok(shot && shot.type === 'cannon');
    assert.equal(shot.blocks.length, 28);
    assert.ok(shot.blocks.every((b) => !s.alive[b]));
    // 位子上的绿 6 抵完走掉，多的 1 块抵队列里下一栋绿的；红、蓝、黄的队首各抵 5
    assert.equal(shot.homes.length, 1);
    assert.equal(s.slots[0], null);
    assert.deepEqual([0, 1, 2, 3].map((c) => home(s, c).n), [7, 5, 7, 7]);
    // 粉、橙这关没用到
    assert.deepEqual(unbalanced(s).filter((x) => !/^(pink|orange)/.test(x)), []);
    assert.equal(useCannon(s, at).length, 0);
  });
});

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
