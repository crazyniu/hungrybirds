// 取景（core/critters/frame.ts，docs/04 10.7）：做好的关在各种屏上，转到哪个角度都不出场地；横拖、慢转不改大小，够大。
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { Room, corners, halfWidth, shotAt, shotFor } from '../assets/scripts/core/critters/frame';
import type { LevelData } from '../assets/scripts/core/critters/level';
import { Mat3, mul, startTurn, tip, yaw } from '../assets/scripts/core/critters/turn';
import { ModelData, Voxels } from '../assets/scripts/core/critters/voxels';
import { Rng } from '../assets/scripts/core/rng/rng';
import { CONFIG, levels, readJson } from './helpers';

/** 一块屏：半宽、场地的上下边（设计像素，从屏幕正中往上量）、屏高 */
function room(half: number, top: number, bottom: number, h: number): Room {
  return { half, top, bottom, dist: h / 2 / Math.tan((11 * Math.PI) / 180) };
}

const ROOMS: Record<string, Room> = {
  '16:9': room(369, 472, 11, 1334),
  '16:9 有备用位': room(369, 472, 115, 1334),
  '20:9': room(369, 568, -156, 1667),
  '4:3': room(494, 451, 27, 1334),
};

/** 画在屏幕上的四边（算透视） */
function seen(pts: Float32Array, m: Mat3, r: Room, px: number, y: number): { left: number; right: number; top: number; bottom: number } {
  const o = { left: Infinity, right: -Infinity, top: -Infinity, bottom: Infinity };
  for (let i = 0; i < pts.length; i += 3) {
    const [a, b, c] = [pts[i], pts[i + 1], pts[i + 2]];
    const k = r.dist / (r.dist - px * (m[6] * a + m[7] * b + m[8] * c));
    const sx = px * (m[0] * a + m[1] * b + m[2] * c) * k;
    const sy = (y + px * (m[3] * a + m[4] * b + m[5] * c)) * k;
    o.left = Math.min(o.left, sx);
    o.right = Math.max(o.right, sx);
    o.top = Math.max(o.top, sy);
    o.bottom = Math.min(o.bottom, sy);
  }
  return o;
}

function any(rng: Rng): Mat3 {
  return mul(mul(yaw(rng.randf() * 360), tip(rng.randf() * 360)), yaw(rng.randf() * 360));
}

describe('取景', () => {
  const made = Array.from({ length: levels().made }, (_, i) => {
    const lv = readJson<LevelData>(join(CONFIG, 'levels', `level_${String(i + 1).padStart(4, '0')}.json`));
    const v = new Voxels(readJson<ModelData>(join(CONFIG, 'models', `${lv.model}.json`)));
    return { id: i + 1, lv, v, pts: corners(v) };
  });

  it('凸角：一个方块八个；缺一角的多出缺口边上的', () => {
    const cube = new Voxels({ v: 1, id: 't', size: [2, 2, 2], colors: ['red'], cells: '8a' });
    assert.equal(corners(cube).length / 3, 8);
    assert.deepEqual([...new Set([...corners(cube)].map(Math.abs))], [1]);
  });

  it('转到哪个角度都在场地里', () => {
    const rng = new Rng(11);
    for (const { id, lv, pts } of made) {
      for (const [name, r] of Object.entries(ROOMS)) {
        const shot = shotFor(pts, startTurn(lv.view), r);
        for (let i = 0; i < 40; i++) {
          const m = any(rng);
          const { px, y } = shotAt(pts, m, r, shot);
          const s = seen(pts, m, r, px, y);
          const e = 1e-3;
          assert.ok(s.left >= -r.half - e && s.right <= r.half + e && s.top <= r.top + e && s.bottom >= r.bottom - e, `第 ${id} 关 ${name}：${JSON.stringify(s)}`);
          assert.ok(px <= shot.px && px > shot.px * 0.5, `第 ${id} 关 ${name}：缩到 ${px / shot.px}`);
        }
      }
    }
  });

  it('横拖、开局朝向的慢转：大小、高低都不变', () => {
    for (const { lv, pts } of made) {
      const start = startTurn(lv.view);
      for (const r of Object.values(ROOMS)) {
        const shot = shotFor(pts, start, r);
        for (let a = 0; a < 360; a += 15) {
          const now = shotAt(pts, mul(start, yaw(a)), r, shot);
          assert.ok(Math.abs(now.px - shot.px) < 1e-3 && Math.abs(now.y - shot.y) < 1e-3);
        }
        const m = mul(tip(70), start);
        const p = shotAt(pts, m, r, shot);
        for (let a = 0; a < 360; a += 30) {
          const q = shotAt(pts, mul(yaw(a), m), r, shot);
          assert.ok(Math.abs(p.px - q.px) < 1e-3 && Math.abs(p.y - q.y) < 1e-3);
        }
      }
    }
  });

  it('够大：开局的朝向转一圈，总有一处顶到边', () => {
    for (const { id, lv, pts } of made) {
      const start = startTurn(lv.view);
      for (const [name, r] of Object.entries(ROOMS)) {
        const { px, y } = shotFor(pts, start, r);
        let room = Infinity;
        for (let a = 0; a < 360; a += 10) {
          for (let b = 0; b < 360; b += 15) {
            const s = seen(pts, mul(yaw(b), mul(start, yaw(a))), r, px, y);
            room = Math.min(room, r.half - s.right, r.top - s.top, s.bottom - r.bottom);
          }
        }
        assert.ok(room > -1e-3 && room < 6, `第 ${id} 关 ${name}：离边还有 ${room}`);
        assert.ok(halfWidth(pts, start, r, px) <= r.half);
      }
    }
  });
});
