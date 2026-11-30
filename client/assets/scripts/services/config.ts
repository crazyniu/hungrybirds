// 配置表：assets/resources/config 下的 JSON（数值只在这里，CLAUDE.md 硬性约束 5）。启动时读一次。
import { JsonAsset, resources } from 'cc';
import type { AdsConfig, CardDef, EconomyConfig, GameUiConfig, LevelsConfig } from '../core/config';
import type { LevelData } from '../core/critters/level';
import type { PlayConfig } from '../core/critters/play';
import type { ThemeConfig } from '../core/critters/theme';
import type { ModelData } from '../core/critters/voxels';
import { LevelKind, kindOf } from '../core/levelKind';
import * as Meta from '../core/meta/meta';

function describe(v: unknown): string {
  if (typeof v !== 'object' || v === null) return String(v);
  const o = v as Record<string, unknown>;
  return `${v.constructor?.name} keys=${Object.keys(o).join(',')} json=${typeof o.json}`;
}

export function loadJson<T>(path: string): Promise<T> {
  return new Promise((resolve, reject) => {
    resources.load(path, JsonAsset, (err: Error | null, asset: JsonAsset) => {
      // 成功时 Cocos 传的 err 是 undefined 而不是声明里的 null，只能按真假判断
      if (err) reject(err);
      else if (asset === null || asset === undefined || asset.json === null || asset.json === undefined)
        reject(new Error(`配置表读不出来: ${path}（${describe(asset)}）`));
      else resolve(asset.json as T);
    });
  });
}

/** 一关：关卡数据和它用的模型 */
export interface LoadedLevel {
  lv: LevelData;
  model: ModelData;
}

export class Config {
  eco!: EconomyConfig;
  ads!: AdsConfig;
  levels!: LevelsConfig;
  ui!: GameUiConfig;
  /** 局内的手感、规则的数、总色板（config/play.json） */
  play!: PlayConfig;
  /** 局内的造型：哪几张图、图里的坐标（config/theme.json） */
  theme!: ThemeConfig;
  cards: CardDef[] = [];
  cardById = new Map<string, CardDef>();

  async load(): Promise<void> {
    const [eco, ads, levels, cards, ui, play, theme] = await Promise.all([
      loadJson<EconomyConfig>('config/economy'),
      loadJson<AdsConfig>('config/ads'),
      loadJson<LevelsConfig>('config/levels'),
      loadJson<{ cards: CardDef[] }>('config/cards'),
      loadJson<GameUiConfig>('config/game_ui'),
      loadJson<PlayConfig>('config/play'),
      loadJson<ThemeConfig>('config/theme'),
    ]);
    this.ui = ui;
    this.eco = eco;
    this.ads = ads;
    this.levels = levels;
    this.play = play;
    this.theme = theme;
    this.cards = cards.cards;
    for (const c of this.cards) this.cardById.set(c.id, c);
  }

  /** 关卡总数（之后在后半段循环，见 Meta.levelFile） */
  get levelCount(): number {
    return this.levels.total;
  }

  /** 第 fileId 关是普通关、难关还是超难关 */
  kindOf(fileId: number): LevelKind {
    return kindOf(this.levels, fileId);
  }

  /** 第 level 关做好了没有（没做好的点了提示「新关卡马上就来」） */
  levelMade(level: number): boolean {
    return Meta.levelFile(level, this.levels.total) <= this.levels.made;
  }

  /** 读一关和它的模型（fileId 是 Meta.levelFile 换算后的编号）；读不下来就抛出 */
  async loadLevel(fileId: number): Promise<LoadedLevel> {
    const lv = await loadJson<LevelData>(`config/levels/level_${String(fileId).padStart(4, '0')}`);
    return { lv, model: await loadJson<ModelData>(`config/models/${lv.model}`) };
  }
}
