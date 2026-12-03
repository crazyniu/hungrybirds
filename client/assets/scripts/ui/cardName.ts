// 关卡卡片的名字（docs/01 4.9）：一关一张。第 201 关起是前 200 个造型换了配色（模型名带 _2 … _6），
// 和原卡同名、后面带款号：「苹果」「苹果 · 2」。款号是数字，14 种语言都不用另翻。
import { tr } from './i18n';

/** 模型名 → 卡片上写的名字 */
export function cardName(model: string): string {
  const m = /^(.+)_(\d+)$/.exec(model);
  return m ? `${tr(`CARD_${m[1].toUpperCase()}`)} · ${m[2]}` : tr(`CARD_${model.toUpperCase()}`);
}
