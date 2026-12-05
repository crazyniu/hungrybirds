// 2026-12-05 色板缩成 9 种常见亮色（play.json 的 colors；主人：颜色不要多、天蓝和蓝只留一个）。旧的颜色名并进最近的一种，配方、像素图不用改
export const MERGE_NAME: Readonly<Record<string, string>> = { lime: 'green', teal: 'green', sky: 'blue', lilac: 'purple', berry: 'pink', peach: 'orange', grey: 'white', gold: 'yellow' };
export const fixColor = (c: string): string => MERGE_NAME[c] ?? c;
