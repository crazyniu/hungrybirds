// 一只小家伙的一趟（docs/01 1.7）：落点和爬行路线、各段的先后和时间；造型清单（config/theme.json，docs/13 3.1）和图对得上。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { Crawl, CrawlConfig, backDir, bestFace, crawlPose, crawlSeconds, facing, lean, planCrawl, stepOn } from '../assets/scripts/core/critters/crawl';
import type { PlayConfig } from '../assets/scripts/core/critters/play';
import { Backdrop, ThemeConfig, backdropFit, themeImages } from '../assets/scripts/core/critters/theme';
import { PHASES, Phase, Trip } from '../assets/scripts/core/critters/trip';
import { FACES, ModelData, Vec3, Voxels, encodeCells, faceSeen } from '../assets/scripts/core/critters/voxels';
import { Rng } from '../assets/scripts/core/rng/rng';
import { CLIENT, CONFIG, readJson } from './helpers';

const PLAY = readJson<PlayConfig>(join(CONFIG, 'play.json'));
const THEME = readJson<ThemeConfig>(join(CONFIG, 'theme.json'));
const CRAWL: CrawlConfig = PLAY.critter.crawl;
const DOWN: Vec3 = [0, -1, 0];
const EYE: Vec3 = [4.5, 4.5, 300];

/** 按一个函数填的模型（true = 有一块） */
function solid(sx: number, sy: number, sz: number, has: (x: number, y: number, z: number) => boolean = () => true): Voxels {
  const cells: number[] = [];
  for (let z = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++) cells.push(has(x, y, z) ? 0 : -1);
  const m: ModelData = { v: 1, id: 't', size: [sx, sy, sz], colors: ['red'], cells: encodeCells(cells) };
  return new Voxels(m);
}

/** 走得通：相邻两个落脚点正好是往记下的方向走一格，每个落脚的面外面都是空的 */
function walkable(v: Voxels, w: Crawl): void {
  assert.equal(w.dirs.length, w.feet.length - 1);
  w.dirs.forEach((d, i) => assert.deepEqual(stepOn(v, v.grid, w.feet[i], d), w.feet[i + 1]));
  for (const x of w.feet) assert.ok(v.grid[v.cellOf[x.b] + v.step[x.f]] < 0, '落脚的面外面是空的');
}

describe('沿表面爬', () => {
  it('往前一格：平着过去、碰到墙爬上去、到头翻到侧面；反着走回得来', () => {
    // 一块 3×3×1 的板，右边一列高出一格
    const v = solid(3, 3, 2, (x, _y, z) => z === 0 || x === 2);
    const at = (x: number, y: number, z: number): number => v.grid[v.cell(x, y, z)];
    const top = { b: at(0, 1, 0), f: 4 };
    assert.deepEqual(stepOn(v, v.grid, top, 0), { b: at(1, 1, 0), f: 4 }, '平着');
    assert.deepEqual(stepOn(v, v.grid, { b: at(1, 1, 0), f: 4 }, 0), { b: at(2, 1, 1), f: 1 }, '爬墙');
    assert.deepEqual(stepOn(v, v.grid, top, 1), { b: at(0, 1, 0), f: 1 }, '翻棱');
    // 随手挖的一团：每个露着的面、四个方向，走过去再走回来都是原地
    const rng = new Rng(5);
    const lump = solid(6, 6, 6, () => rng.randf() < 0.6);
    let n = 0;
    for (let b = 0; b < lump.n; b++)
      for (let f = 0; f < 6; f++) {
        if (lump.grid[lump.cellOf[b] + lump.step[f]] >= 0) continue;
        for (let d = 0; d < 6; d++) {
          if (d >> 1 === f >> 1) continue;
          const to = stepOn(lump, lump.grid, { b, f }, d);
          assert.deepEqual(stepOn(lump, lump.grid, to, backDir({ b, f }, d, to)), { b, f });
          n++;
        }
      }
    assert.ok(n > 500);
  });

  it('目标的哪一面：看得见、最朝着镜头的那一面', () => {
    const v = solid(9, 9, 9);
    const out = v.outside(v.grid);
    assert.equal(bestFace(v, v.grid, out, v.grid[v.cell(4, 4, 8)], EYE), 4);
    assert.equal(bestFace(v, v.grid, out, v.grid[v.cell(8, 4, 8)], [300, 4.5, 10]), 0);
    assert.equal(bestFace(v, v.grid, out, v.grid[v.cell(4, 4, 4)], EYE), -1, '埋在里面的没有一面露着');
  });

  it('路线：落在目标附近 1–3 格、一格一格走得到、全程看得见、不踩被预订的块', () => {
    const v = solid(9, 9, 9, (x, y, z) => z < 8 || (x > 2 && x < 6 && y > 2 && y < 6));
    const out = v.outside(v.grid);
    const taken = new Set([v.grid[v.cell(5, 4, 8)], v.grid[v.cell(4, 3, 8)]]);
    const goals = [v.grid[v.cell(4, 4, 8)], v.grid[v.cell(1, 4, 7)], v.grid[v.cell(8, 4, 7)]];
    const lens = new Set<number>();
    for (let seed = 1; seed <= 200; seed++)
      for (const b of goals) {
        const w = planCrawl(v, v.grid, out, b, EYE, DOWN, (x) => !taken.has(x) && x !== b, CRAWL, new Rng(seed));
        walkable(v, w);
        lens.add(w.dirs.length);
        assert.ok(w.dirs.length >= CRAWL.min && w.dirs.length <= CRAWL.max);
        const end = w.feet[w.feet.length - 1];
        assert.deepEqual(end, { b, f: bestFace(v, v.grid, out, b, EYE) });
        for (const x of w.feet.slice(0, -1)) {
          assert.ok(!taken.has(x.b), '不踩被别的小家伙预订的块');
          assert.ok(facing(v, x, EYE) >= CRAWL.face && faceSeen(v, v.grid, x.b, x.f, EYE), '看得见');
        }
        assert.notEqual(w.feet[0].b, b);
      }
    assert.deepEqual([...lens].sort(), [1, 2, 3], '长短都有');
  });

  it('周围没有能落的：直接落在目标上', () => {
    const v = solid(3, 3, 3);
    const out = v.outside(v.grid);
    const b = v.grid[v.cell(1, 1, 2)];
    const alone = planCrawl(v, v.grid, out, b, [1.5, 1.5, 100], DOWN, () => false, CRAWL, new Rng(1));
    assert.deepEqual(alone, { feet: [{ b, f: 4 }], dirs: [] });
    assert.equal(planCrawl(v, v.grid, out, b, [1.5, 1.5, 100], DOWN, () => true, { ...CRAWL, max: 0 }, new Rng(1)).dirs.length, 0);
    // 只剩一块
    const one = solid(1, 1, 1);
    assert.equal(planCrawl(one, one.grid, one.outside(one.grid), 0, [0.5, 0.5, 100], DOWN, () => true, CRAWL, new Rng(1)).feet[0].b, 0);
  });

  it('姿势：从落点到目标贴着表面、连续；法线和朝向是互相垂直的单位向量', () => {
    const rng = new Rng(9);
    const v = solid(8, 8, 8, (x, y, z) => Math.hypot(x - 3.5, y - 3.5, z - 3.5) < 3.2 + rng.randf());
    const out = v.outside(v.grid);
    const eye: Vec3 = [90, 120, 200];
    const p = [0, 0, 0];
    const n = [0, 0, 0];
    const d = [0, 0, 0];
    let bent = 0;
    for (let b = 0; b < v.n; b++) {
      const f = bestFace(v, v.grid, out, b, eye);
      if (f < 0 || !faceSeen(v, v.grid, b, f, eye)) continue;
      const w = planCrawl(v, v.grid, out, b, eye, DOWN, () => true, CRAWL, new Rng(b + 1));
      walkable(v, w);
      if (new Set(w.feet.map((x) => x.f)).size > 1) bent++;
      const mid = (i: number): number[] => {
        const x = w.feet[i];
        return [v.x[x.b], v.y[x.b], v.z[x.b]].map((c, a) => c + 0.5 + FACES[x.f][a] * 0.5);
      };
      crawlPose(v, w, 0, p, n, d);
      assert.ok(Math.hypot(...p.map((c, a) => c - mid(0)[a])) < 1e-9, '从落点开始');
      crawlPose(v, w, 1, p, n, d);
      assert.ok(Math.hypot(...p.map((c, a) => c - mid(w.feet.length - 1)[a])) < 1e-9, '到目标为止');
      assert.deepEqual(n.map(Math.round), [...FACES[w.feet[w.feet.length - 1].f]]);
      let last: number[] | null = null;
      const steps = Math.max(1, w.dirs.length);
      for (let i = 0; i <= steps * 40; i++) {
        crawlPose(v, w, i / (steps * 40), p, n, d);
        assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-6 && Math.abs(Math.hypot(...d) - 1) < 1e-6);
        assert.ok(Math.abs(n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) < 1e-6);
        if (last) assert.ok(Math.hypot(...p.map((c, a) => c - (last as number[])[a])) < 0.08, '一步一步连着走');
        last = p.slice();
      }
    }
    assert.ok(bent > 5, '有翻棱、爬墙的');
  });

  it('侧对镜头的面上往镜头抬：至少露出 min，头还朝着走的方向，正对的、背对的不动，转过去时不跳', () => {
    const eye = [0, 0, 1];
    const min = PLAY.critter.crawl.lean;
    const dot = (a: readonly number[], b: readonly number[]): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    let last: number[] | null = null;
    for (let deg = 0; deg <= 180; deg++) {
      const r = (deg * Math.PI) / 180;
      const n0 = [0, Math.sin(r), Math.cos(r)];
      for (const head of [0, 40, 90, 200]) {
        const h = (head * Math.PI) / 180;
        const d0 = [Math.sin(h), Math.cos(h) * Math.cos(r), -Math.cos(h) * Math.sin(r)];
        const n = [...n0];
        const d = [...d0];
        const up = lean(n, d, eye, min);
        assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-9 && Math.abs(Math.hypot(...d) - 1) < 1e-9 && Math.abs(dot(n, d)) < 1e-9);
        assert.ok(up >= 0 && up <= 1);
        if (dot(n0, eye) >= min || dot(n0, eye) < -0.3) assert.deepEqual([n, d, up], [n0, d0, 0]);
        else if (dot(n0, eye) >= 0) assert.ok(Math.abs(dot(n, eye) - min) < 1e-9, `${deg} 度没抬够`);
        assert.ok(dot(d, d0) > 0.5, '头朝别处去了');
        if (head === 0) {
          if (last) assert.ok(Math.hypot(...n.map((x, i) => x - (last as number[])[i])) < 0.2, `${deg} 度跳了一下`);
          last = n;
        }
      }
    }
  });

  it('爬多久：一格 step 秒，跟着去程一起快慢，不超过去程的 most', () => {
    assert.equal(crawlSeconds(2, 1, 1, { ...CRAWL, step: 0.1, most: 0.5 }), 0.2);
    assert.equal(crawlSeconds(2, 0.5, 1, { ...CRAWL, step: 0.1, most: 0.5 }), 0.1);
    assert.equal(crawlSeconds(9, 1, 1, { ...CRAWL, step: 0.1, most: 0.5 }), 0.5);
  });
});

describe('一趟的先后', () => {
  const { rules, critter } = PLAY;
  const trip = (seconds: number, steps: number): Trip => new Trip(seconds, steps, rules.outbound, critter.grow, CRAWL);

  /** 走到底：每换一段记一次（段、走进这一段时过了几秒） */
  function watch(t: Trip, dt: number, grabAt: number, hold: number, back: number): { phases: Phase[]; home: number } {
    const phases: Phase[] = [t.phase];
    let now = 0;
    let done = false;
    for (let i = 0; i < 100000; i++) {
      now += dt;
      if (!done && now >= grabAt) {
        t.advance(dt - (now - grabAt));
        t.grab(hold, back);
        done = true;
        if (t.phase !== phases[phases.length - 1]) phases.push(t.phase);
        if (t.advance(now - grabAt)) return { phases: [...phases, t.phase], home: now };
      } else if (t.advance(dt)) return { phases: [...phases, t.phase], home: now };
      if (t.phase !== phases[phases.length - 1]) phases.push(t.phase);
      assert.ok(t.u >= 0 && t.u <= 1);
    }
    throw new Error('没进家');
  }

  it('出门 → 飞 → 爬 → 抓起 → 带着飞 → 进家，一段不少；规则层说抓起以后 grab + back 秒进家', () => {
    for (const steps of [1, 2, 3]) {
      const r = watch(trip(rules.outbound, steps), 1 / 120, rules.outbound, rules.grab, rules.back);
      assert.deepEqual(r.phases, PHASES);
      assert.ok(Math.abs(r.home - (rules.outbound + rules.grab + rules.back)) < 1 / 60);
    }
  });

  it('2 倍速：每一段都正好一半', () => {
    const one = trip(rules.outbound, 2);
    const two = trip(rules.outbound / 2, 2);
    const dt = 1 / 240;
    for (let i = 0; i < 400 && one.phase !== 'crawl'; i++) {
      one.advance(dt * 2);
      two.advance(dt);
    }
    assert.equal(two.phase, 'crawl');
    assert.ok(Math.abs(one.dur - two.dur * 2) < 1e-9);
    const r = watch(trip(rules.outbound / 2, 2), dt, rules.outbound / 2, rules.grab / 2, rules.back / 2);
    assert.deepEqual(r.phases.filter((x) => x !== 'out'), PHASES.slice(1));
    assert.ok(Math.abs(r.home - (rules.outbound + rules.grab + rules.back) / 2) < 1 / 100);
  });

  it('各段加起来正好是规则层给的秒数；飞的进度从 0 连着走到 1', () => {
    const t = trip(rules.outbound, 3);
    let last = -1;
    let sum = t.dur;
    let p: Phase = t.phase;
    for (let i = 0; i < 2000 && t.phase !== 'crawl'; i++) {
      assert.ok(t.flown >= last);
      last = t.flown;
      t.advance(0.001);
      if (t.phase !== p) {
        p = t.phase;
        sum += t.dur;
      }
    }
    assert.equal(t.flown, 1);
    assert.ok(Math.abs(sum - rules.outbound) < 1e-9);
  });

  it('爬到了规则层还没说抓：停在目标上等；说早了（还在飞）也直接抓，后面照走', () => {
    const t = trip(0.5, 2);
    t.advance(3);
    assert.equal(t.phase, 'crawl');
    assert.equal(t.u, 1);
    t.grab(0.1, 0.6);
    assert.equal(t.phase, 'grab');
    assert.equal(t.advance(0.69), false);
    assert.equal(t.phase, 'carry');
    assert.equal(t.advance(0.02), true);
    const early = trip(0.5, 2);
    early.advance(0.2);
    assert.equal(early.phase, 'fly');
    early.grab(0.1, 0.6);
    assert.equal(early.phase, 'grab');
    assert.equal(early.advance(0.71), true);
  });

  it('直接落在目标上（0 格）、时间短到不够出门：也走得完', () => {
    for (const [sec, steps] of [[0.4, 0], [0.05, 3], [0, 0]] as const) {
      const r = watch(trip(sec, steps), 1 / 60, sec, 0.1, 0.5);
      assert.equal(r.phases[r.phases.length - 1], 'home');
      assert.ok(r.phases.indexOf('grab') < r.phases.indexOf('carry'));
    }
  });

  it('最后一只进家到出结算不超过 0.8 秒（docs/01 1.14）', () => {
    assert.ok(rules.grab + rules.back <= 0.8);
  });
});

/** 图的像素尺寸：PNG 看 IHDR，JPEG 找 SOF 段 */
function imageSize(path: string): { w: number; h: number } {
  const d = readFileSync(path);
  if (d[0] === 0x89) return { w: d.readUInt32BE(16), h: d.readUInt32BE(20) };
  for (let i = 2; i < d.length; ) {
    const tag = d[i + 1];
    if (tag >= 0xc0 && tag <= 0xcf && tag !== 0xc4 && tag !== 0xc8 && tag !== 0xcc) return { w: d.readUInt16BE(i + 7), h: d.readUInt16BE(i + 5) };
    i += 2 + d.readUInt16BE(i + 2);
  }
  throw new Error(`看不出尺寸：${path}`);
}

describe('造型清单', () => {
  const DIR = join(CLIENT, 'assets/resources/ui/play/theme');

  it('清单里的图都在，尺寸对得上', () => {
    for (const x of themeImages(THEME)) {
      const ext = x.image.startsWith('play_bg') ? 'jpg' : 'png';
      assert.deepEqual(imageSize(join(DIR, `${x.image}.${ext}`)), { w: x.w, h: x.h }, x.image);
    }
  });

  it('坐标都在图里，三组动画帧数一样', () => {
    const { critter, home, top, slot, bg } = THEME;
    for (const k of [...home.num, ...home.door, home.foot, ...top.entry, top.foot, slot.stand, ...critter.carry.hook, bg.tall.ridge, bg.wide.ridge]) assert.ok(k > 0 && k < 1);
    for (const set of [critter.fly, critter.crawl, critter.carry]) assert.equal(set.frames.length, 4);
    for (const keep of [critter.keep, home.keep]) assert.ok(keep[0] > 0 && keep[0] < keep[1] && keep[1] < 1);
  });

  it('背景：9:16 到 21:9 的手机、4:3 到 5:8 的平板四边都不露，草坡对着上面的家的脚', () => {
    const cover = (b: Backdrop, w: number, h: number, foot: number): number => {
      const r = backdropFit(b, w, h, foot);
      assert.ok(r.x <= 1e-6 && r.y <= 1e-6 && r.x + b.w * r.k >= w - 1e-6 && r.y + b.h * r.k >= h - 1e-6, `${w}×${h}`);
      assert.ok(Math.abs(r.y + b.h * b.ridge * r.k - foot) < 1e-6);
      return 1 - w / (b.w * r.k);
    };
    for (const ratio of [16 / 9, 18 / 9, 19.5 / 9, 20 / 9, 21 / 9])
      for (const foot of [280, 330, 380]) assert.ok(cover(THEME.bg.tall, 750, 750 * ratio, foot) < 0.2, '左右切得不多');
    for (const ratio of [3 / 4, 0.7, 5 / 8, 0.61]) for (const foot of [260, 300]) cover(THEME.bg.wide, 1334 * ratio, 1334, foot);
  });
});
