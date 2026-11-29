// 第几关是普通关、难关还是超难关（docs/01 2.1）：第 hardFrom 关起末位是 hardDigits 的是难关，每 bossEvery 关是超难关。
import type { LevelsConfig } from './config';

export type LevelKind = 'normal' | 'hard' | 'boss';

/** id 传 Meta.levelFile 换算后的编号 */
export function kindOf(cfg: LevelsConfig, id: number): LevelKind {
  if (id < cfg.hardFrom) return 'normal';
  if (cfg.bossEvery > 0 && id % cfg.bossEvery === 0) return 'boss';
  return cfg.hardDigits.includes(id % 10) ? 'hard' : 'normal';
}
