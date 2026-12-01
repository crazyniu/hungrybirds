// 一只小鸟的一趟（docs/01 1.7）：扑到目标的哪一面、各段的先后和时间；造型清单（config/theme.json，docs/13 3.1）和图对得上。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { bestFace, facing, perchOf } from '../assets/scripts/core/critters/perch';
import type { PlayConfig } from '../assets/scripts/core/critters/play';
import { Backdrop, ThemeConfig, backdropFit, themeImages } from '../assets/scripts/core/critters/theme';
import { PHASES, Phase, Trip } from '../assets/scripts/core/critters/trip';
import { ModelData, Vec3, Voxels, encodeCells } from '../assets/scripts/core/critters/voxels';
import { CLIENT, CONFIG, readJson } from './helpers';

const PLAY = readJson<PlayConfig>(join(CONFIG, 'play.json'));
const THEME = readJson<ThemeConfig>(join(CONFIG, 'theme.json'));
const EYE: Vec3 = [4.5, 4.5, 300];

/** 按一个函数填的模型（true = 有一块） */
function solid(sx: number, sy: number, sz: number, has: (x: number, y: number, z: number) => boolean = () => true): Voxels {
  const cells: number[] = [];
  for (let z = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++) cells.push(has(x, y, z) ? 0 : -1);
  const m: ModelData = { v: 1, id: 't', size: [sx, sy, sz], colors: ['red'], cells: encodeCells(cells) };
  return new Voxels(m);
}

describe('扑到目标的哪一面', () => {
  it('看得见、最朝着镜头的那一面；面的中心、法线对得上', () => {
    const v = solid(9, 9, 9);
    const out = v.outside(v.grid);
    const mid = v.grid[v.cell(4, 4, 8)];
    assert.equal(bestFace(v, v.grid, out, mid, EYE), 4);
    assert.equal(bestFace(v, v.grid, out, v.grid[v.cell(8, 4, 8)], [300, 4.5, 10]), 0);
    assert.equal(bestFace(v, v.grid, out, v.grid[v.cell(4, 4, 4)], EYE), -1, '埋在里面的没有一面露着');
    assert.deepEqual(perchOf(v, v.grid, out, mid, EYE), { b: mid, f: 4, at: [4.5, 4.5, 9], n: [0, 0, 1] });
    assert.ok(facing(v, mid, 4, EYE) > 0.99);
    // 前面有一块挡着、从上面看得见：落在上面
    const step = solid(1, 2, 2, (_x, y, z) => z === 0 || y === 0);
    const top = step.grid[step.cell(0, 1, 0)];
    assert.equal(bestFace(step, step.grid, step.outside(step.grid), top, [0.5, 300, 100]), 2);
    // 只剩一块
    const one = solid(1, 1, 1);
    assert.equal(perchOf(one, one.grid, one.outside(one.grid), 0, [0.5, 0.5, 100]).b, 0);
  });
});

describe('一趟的先后', () => {
  const { rules, critter } = PLAY;
  const trip = (seconds: number): Trip => new Trip(seconds, Math.min(critter.grow, seconds * 0.2));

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

  it('出门 → 飞 → 扑到等着 → 抓起 → 带着飞 → 进家；规则层说抓起以后 grab + back 秒进家', () => {
    const r = watch(trip(rules.outbound), 1 / 120, rules.outbound + 1 / 60, rules.grab, rules.back);
    assert.deepEqual(r.phases, PHASES);
    assert.ok(Math.abs(r.home - (rules.outbound + rules.grab + rules.back)) < 1 / 20);
  });

  it('2 倍速：每一段都正好一半', () => {
    const one = trip(rules.outbound);
    const two = trip(rules.outbound / 2);
    const dt = 1 / 240;
    for (let i = 0; i < 400 && one.phase !== 'wait'; i++) {
      one.advance(dt * 2);
      two.advance(dt);
    }
    assert.equal(two.phase, 'wait');
  });

  it('飞的进度从 0 连着走到 1，出门加飞正好是规则层给的秒数', () => {
    const t = trip(rules.outbound);
    let last = -1;
    let sum = 0;
    while (t.phase !== 'wait') {
      assert.ok(t.flown >= last);
      last = t.flown;
      t.advance(0.001);
      sum += 0.001;
    }
    assert.equal(t.flown, 1);
    assert.ok(Math.abs(sum - rules.outbound) < 0.002);
  });

  it('扑到了规则层还没说抓：等着；说早了（还在飞）也直接抓，后面照走', () => {
    const t = trip(0.5);
    t.advance(3);
    assert.equal(t.phase, 'wait');
    t.grab(0.1, 0.6);
    assert.equal(t.advance(0.69), false);
    assert.equal(t.phase, 'carry');
    assert.equal(t.advance(0.02), true);
    const early = trip(0.5);
    early.advance(0.2);
    assert.equal(early.phase, 'fly');
    early.grab(0.1, 0.6);
    assert.equal(early.advance(0.71), true);
  });

  it('时间短到不够出门：也走得完', () => {
    for (const sec of [0.4, 0.05, 0]) {
      const r = watch(trip(sec), 1 / 60, sec, 0.1, 0.5);
      assert.equal(r.phases[r.phases.length - 1], 'home');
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

  it('坐标都在图里，四帧', () => {
    const { critter, home, top, slot, bg } = THEME;
    for (const k of [...home.num, ...home.door, home.foot, ...top.entry, top.foot, slot.stand, ...critter.hook, bg.tall.ridge, bg.wide.ridge]) assert.ok(k > 0 && k < 1);
    assert.equal(critter.fly.frames.length, 4);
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
