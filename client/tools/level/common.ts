// 关卡工具共用：读配置、模型、关卡文件。
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { PlayConfig } from '../../assets/scripts/core/critters/play';
import type { LevelData } from '../../assets/scripts/core/critters/level';
import type { Route } from '../../assets/scripts/core/critters/route';
import type { ModelData } from '../../assets/scripts/core/critters/voxels';

export const CONFIG = join(dirname(fileURLToPath(import.meta.url)), '../../assets/resources/config');
export const LEVELS = join(CONFIG, 'levels');

const read = <T>(f: string): T => JSON.parse(readFileSync(f, 'utf8')) as T;

export const playConfig = (): PlayConfig => read<PlayConfig>(join(CONFIG, 'play.json'));
export const model = (id: string): ModelData => read<ModelData>(join(CONFIG, 'models', `${id}.json`));
export const levelPath = (id: number): string => join(LEVELS, `level_${String(id).padStart(4, '0')}.json`);
export const level = (id: number): LevelData => read<LevelData>(levelPath(id));
/** 有关卡文件的关，从小到大 */
export const levelIds = (): number[] =>
  existsSync(LEVELS)
    ? readdirSync(LEVELS)
        .map((f) => /^level_(\d+)\.json$/.exec(f)?.[1])
        .filter((x): x is string => x !== undefined)
        .map(Number)
        .sort((a, b) => a - b)
    : [];

/**
 * 每关的通关路线（core/critters/route.ts，#39）：一行一关「关号 + 路线」，不进安装包（只给出题、校验用）。
 * 出题时写，level-verify 重放
 */
export const ROUTES = join(dirname(fileURLToPath(import.meta.url)), 'routes.jsonl');
export function routes(): Map<number, Route> {
  const out = new Map<number, Route>();
  if (!existsSync(ROUTES)) return out;
  for (const line of readFileSync(ROUTES, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const { id, route } = JSON.parse(line) as { id: number; route: Route };
    out.set(id, route);
  }
  return out;
}
/** 存一关的路线（null = 删掉这一关的） */
export function saveRoute(id: number, route: Route | null): void {
  const all = routes();
  if (route) all.set(id, route);
  else all.delete(id);
  const lines = [...all].sort((a, b) => a[0] - b[0]).map(([k, r]) => JSON.stringify({ id: k, route: r }));
  writeFileSync(ROUTES, `${lines.join('\n')}\n`);
}
