// 配置、图、文案对得上：每加一个技能、任务、功能、卡、章节，对应的图和文案都要有（漏了这里会报出来）。
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { CLIENT, CONFIG, ROOT, cards, eco as loadEco, levels, readJson } from './helpers';

const ECO = loadEco();
const UI = join(CLIENT, 'assets/resources/ui');
const strings = readJson<Record<string, Record<string, string>>>(join(CLIENT, 'assets/resources/i18n/strings.json'));
const game = readJson<{ codeName: string; name: Record<string, string>; languages: { app: string[]; wechat: string[] }; ios: { trackingText: Record<string, string> } }>(join(ROOT, 'game.json'));

function hasKey(key: string): boolean {
  return Object.values(strings).some((lang) => key in lang);
}

describe('配置和资源对得上', () => {
  it('商店文案：App Store 关键词不超过 100 字节（UTF-8），表里写的就是字节数', () => {
    const rows = [...readFileSync(join(ROOT, 'store/listing.md'), 'utf8').matchAll(/^\| 关键词（App Store） \| (.*?) \| (\d+) \|$/gm)];
    assert.ok(rows.length >= game.languages.app.length, `只找到 ${rows.length} 行关键词`);
    for (const [, words, n] of rows) {
      const bytes = Buffer.byteLength(words);
      assert.ok(bytes <= 100, `${bytes} 字节：${words}`);
      assert.equal(Number(n), bytes, `字节数写错了：${words}`);
    }
  });

  it('商店文案：App Store 每种语言的名称、副标题、宣传文字不超长，关键词不重复名称和副标题里的词', () => {
    const md = readFileSync(join(ROOT, 'store/listing.md'), 'utf8');
    const split = (s: string) => s.toLowerCase().split(/[\s,:：·&、!！.()]+/).filter(Boolean);
    let n = 0;
    for (const sec of md.split(/^### /m).slice(1)) {
      const title = sec.slice(0, sec.indexOf('\n'));
      const row = (re: RegExp) => sec.match(new RegExp(`^\\| ${re.source}[^|]* \\| (.*?) \\| (\\d+) \\|$`, 'm'));
      const kw = row(/关键词（App Store）/);
      if (!kw) continue;
      n++;
      const name = row(/名称/), sub = row(/副标题（App Store）/), promo = row(/宣传文字（App Store）/);
      for (const [what, m, max] of [['名称', name, 30], ['副标题', sub, 30], ['宣传文字', promo, 170]] as const) {
        assert.ok(m, `${title}：缺${what}`);
        assert.ok(m[1].length <= max, `${title}：${what} ${m[1].length} 字`);
        assert.equal(Number(m[2]), m[1].length, `${title}：${what}的字数写错了`);
      }
      const words = kw[1].split(',');
      assert.ok(words.every((w) => w === w.trim() && w), `${title}：关键词逗号后不要空格`);
      assert.equal(new Set(words).size, words.length, `${title}：关键词有重复`);
      const seen = new Set([...split(name![1]), ...split(sub![1])]);
      const dup = words.filter((w) => seen.has(w.toLowerCase()));
      assert.deepEqual(dup, [], `${title}：关键词和名称、副标题重复`);
    }
    assert.ok(n >= game.languages.app.length, `只找到 ${n} 种语言`);
  });

  it('App 的每种语言都有应用名和允许跟踪弹窗的说明', () => {
    for (const lang of game.languages.app) {
      for (const [what, v] of [['name', game.name[lang]], ['ios.trackingText', game.ios.trackingText[lang]]]) {
        assert.ok(typeof v === 'string' && !/^\s*(undefined|null)?\s*$/i.test(v), `game.json 的 ${what}.${lang}`);
      }
    }
  });

  it('每个技能有图标和名字', () => {
    for (const id of ECO.skills.order) {
      assert.ok(existsSync(join(UI, 'icon', `skill_${id}.png`)), `icon/skill_${id}.png`);
      assert.ok(id in ECO.toolPrice, `toolPrice.${id}`);
      assert.ok(`skill_${id}` in ECO.features, `features.skill_${id}`);
    }
  });

  it('每张卡有图和名字', () => {
    for (const c of cards()) {
      assert.ok(existsSync(join(CLIENT, 'assets/resources/card', `${c.id}.png`)), `card/${c.id}.png`);
      assert.ok(hasKey(`CARD_${c.id.toUpperCase()}`), `文案 CARD_${c.id.toUpperCase()}`);
    }
  });

  it('每一章有背景和名字', () => {
    (ECO.chapters ?? []).forEach((ch, i) => {
      assert.ok(existsSync(join(UI, 'bg', `chapter_${ch.bg ?? ch.id}.jpg`)), `bg/chapter_${ch.bg ?? ch.id}.jpg`);
      assert.ok(hasKey(`CHAPTER_${i + 1}`), `文案 CHAPTER_${i + 1}`);
    });
  });

  it('每个每日任务有文案', () => {
    for (const t of ECO.tasks?.pool ?? []) assert.ok(hasKey(`TASK_NAME_${t.id.toUpperCase()}`), `文案 TASK_NAME_${t.id.toUpperCase()}`);
  });

  it('做好的每一关都有关卡文件和模型', () => {
    for (let id = 1; id <= levels().made; id++) {
      const f = join(CONFIG, 'levels', `level_${String(id).padStart(4, '0')}.json`);
      assert.ok(existsSync(f), f);
      assert.ok(existsSync(join(CONFIG, 'models', `${readJson<{ model: string }>(f).model}.json`)), `第 ${id} 关的模型`);
    }
  });

  it('game.json 的语言在文案表里都有一列', () => {
    const csvHead = readFileSync(join(ROOT, 'i18n/strings.csv'), 'utf8').split('\n')[0].split(',');
    for (const l of new Set([...game.languages.app, ...game.languages.wechat])) assert.ok(csvHead.includes(l), `strings.csv 缺 ${l} 列`);
  });
});
