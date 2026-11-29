// 挑候选的通用做法（core/levelPick.ts，docs/02 第 5.8 节）。
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pickLevel } from '../assets/scripts/core/levelPick';

describe('挑候选', () => {
  it('挑复量最接近目标的候选；初量离目标近的先复量', () => {
    // 假的关卡：候选 seed 的「真实」过关率是 seed / 10，初量偏 3 个点（模拟只打几局的误差）
    const res = pickLevel({
      target: 0.42,
      candidates: 10,
      games: 10,
      checkGames: 100,
      make: (seed) => seed,
      measure: (lv, games) => (games === 10 ? lv / 10 + 0.03 : lv / 10),
    });
    assert.ok(res);
    assert.equal(res.best.seed, 4);
    assert.equal(res.rate, 0.4);
    assert.equal(res.screened.length, 10);
  });

  it('生成不出来的种子跳过，一个都没有返回 null', () => {
    assert.equal(pickLevel({ target: 0.5, candidates: 3, games: 1, checkGames: 1, make: () => null, measure: () => 0 }), null);
    const res = pickLevel({ target: 0.5, candidates: 2, games: 1, checkGames: 1, make: (s) => (s % 2 === 0 ? null : s), measure: () => 0.5 });
    assert.deepEqual(res?.screened, [0.5, 0.5]);
  });
});
