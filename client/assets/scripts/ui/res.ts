// 界面资源缓存（docs/04 第 7 节）：启动时读界面部件、图标、字体和首页要用的图，之后同步取用；
// 大图（BIG：背景、卡面、宝箱、浮岛……）用到时再读，没人用了就放（docs/04 10.10）——kit 的 img()、slice()、plate()
// 遇到还没读的图会先建空节点、读到再显示。
// 微信版的 resources 是放在网上的远程包（tools/wechat/remote.mjs），所以这里每一步都可能因为网络失败，失败就抛出，由加载页重试。
// 字体在本地 boot 包里（不在 resources）：微信下载来的 TTF 注册失败时引擎会静默退回 Arial，整个界面变成系统字。
import { AssetManager, Font, JsonAsset, Rect, SpriteFrame, TTFFont, assetManager, resources } from 'cc';

const frames = new Map<string, SpriteFrame>();
const pending = new Map<string, Promise<SpriteFrame | null>>();
let font: Font | null = null;

/** 进度回调：已完成数、总数 */
export type Progress = (done: number, total: number) => void;

/** 读 resources 包本身（微信版要从网上下它的目录；别的平台引擎启动时已经读好，这里直接返回） */
export function ensureResources(): Promise<void> {
  if (assetManager.getBundle('resources')) return Promise.resolve();
  return new Promise((resolve, reject) => {
    assetManager.loadBundle('resources', (err: Error | null) => (err ? reject(err) : resolve()));
  });
}

let bootBundle: Promise<AssetManager.Bundle> | null = null;

/** 读本地的 boot 包（加载页的背景、logo、文案、字体，打在安装包里）；只读一次，失败了下次再试 */
export function loadBootBundle(): Promise<AssetManager.Bundle> {
  if (!bootBundle) {
    bootBundle = new Promise<AssetManager.Bundle>((resolve, reject) => {
      assetManager.loadBundle('boot', (err: Error | null, b: AssetManager.Bundle) => (err ? reject(err) : resolve(b)));
    });
    bootBundle.catch(() => (bootBundle = null));
  }
  return bootBundle;
}

/** 图的键（'skin/j_btn_green'、'card/c01'）→ resources 里的路径 */
function assetPath(key: string): string {
  return key.startsWith('card/') ? `${key}/spriteFrame` : `ui/${key}/spriteFrame`;
}

/** 键 ← resources 里的路径 */
function keyOf(path: string): string {
  return path.replace(/^ui\//, '').replace(/\/spriteFrame$/, '');
}

/** 一次读一批图（读过的跳过），按文件数报进度 */
export function loadFrames(keys: string[], onProgress?: Progress): Promise<void> {
  const todo = Array.from(new Set(keys)).filter((k) => !frames.has(k));
  if (todo.length === 0) {
    onProgress?.(1, 1);
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    resources.load(
      todo.map(assetPath),
      SpriteFrame,
      (done: number, total: number) => onProgress?.(done, total),
      (err: Error | null, list: SpriteFrame[]) => {
        if (err) return reject(err);
        todo.forEach((k, i) => list[i] && put(k, list[i]));
        resolve();
      },
    );
  });
}

/** 目录里所有图的键（只看目录表，不下载） */
export function keysIn(dir: string): string[] {
  return resources.getDirWithPath(dir, SpriteFrame).map((i) => keyOf(i.path));
}

/**
 * 大图：用到时再读，没有节点挂着、这一页也不留（KEEP）就放掉。贴图按一个像素 4 字节占显存，
 * 这些全留着约 100 MB，一屏用不到几张（docs/04 10.10）。别的（按钮、图标、鸟屋、小鸟）小，读好就一直留着
 */
const BIG = /^(bg\/|home\/|card\/|mascot\/(happy|sad|point|worried)$|icon\/(chest|card_back$|gift$)|play\/(cage\/|(beak|glove)$)|kit\/fx_(rays|ring|glow|beam)$|skin\/(f_card_(common|uncommon|rare|epic|legend)$|f_node_|j_(card_|medal_|orb$)))/;

/** 每一页出来以后在后台读好、这一页开着时不放的大图；不在这里的，谁用谁读 */
const KEEP: Record<string, RegExp> = {
  home: /^(home\/|bg\/home$)/,
  // 过关接着就回主页：先读好，回去时不空一下
  result: /^(home\/|bg\/home$)/,
  game: /^kit\/fx_ring$/,
};

/** 正在用的那种鸟笼（六种各四张 480×480，共用一张挂钩）：只有它要在局内、结算一直留着，别的在商店里才读 */
let cage = '';

/** 换了鸟笼（开局时、商店里换的时候）：下次读图就读这一种 */
export function useCage(id: string): void {
  cage = id;
}

/** 这一页要留的大图里有没有它 */
function kept(page: string, key: string): boolean {
  if (KEEP[page]?.test(key)) return true;
  if ((page !== 'game' && page !== 'result') || !key.startsWith('play/cage/')) return false;
  return key === 'play/cage/hook' || (key.startsWith(`play/cage/${cage}_`) && !key.endsWith('_thumb'));
}

/**
 * 首页用不到的小图：局内的鸟屋、枝头（ui/play）、结算的部件。不挡首页：首页出来以后在后台读（Boot），
 * 进关前等它们读好（gameView.start）。主页也飞的小鸟（play/birds、play/feather）留在启动里
 */
const LATER = /^(skin\/j_(?!btn_)|play\/(?!birds$|feather$))/;

function uiFrames(): string[] {
  return ['bg', 'kit', 'skin', 'icon', 'home', 'mascot', 'play'].flatMap((d) => keysIn(`ui/${d}`));
}

export function isBig(key: string): boolean {
  return BIG.test(key);
}

/**
 * 首页出来之前要读好的界面图：部件、按钮、图标、首页的背景和浮岛、吉祥物的分层图。全部读完才进首页的话，
 * 4G 下微信版冷启动要二十几秒（按 CPU 4 倍慢、9 Mbps 网速量的）。卡面不在这里，由 Boot 另读
 */
export function startupFrames(): string[] {
  return uiFrames().filter((k) => KEEP.home.test(k) || (!BIG.test(k) && !LATER.test(k)));
}

/** 局内要读好的图：首页出来以后在后台读，进关前等它们读好 */
export function gameFrames(): string[] {
  return uiFrames().filter((k) => kept('game', k) || (!BIG.test(k) && LATER.test(k)));
}

/** 这一页要留着的大图（KEEP）：切到这一页以后在后台读好 */
export function keepFrames(page: string): string[] {
  return uiFrames().filter((k) => kept(page, k));
}

/** 只下载、不读进内存（微信版的图在网上，先下到本地缓存，用到时不用再等网；原生包、网页版没有代价） */
export function preloadBig(): void {
  resources.preload(uiFrames().filter((k) => BIG.test(k)).map(assetPath), SpriteFrame);
}

const names = new WeakMap<SpriteFrame, string>();

function put(key: string, f: SpriteFrame): void {
  frames.set(key, f);
  names.set(f, key);
}

/** 这张图的键；不是这里读的（cell 切出来的、模型的贴图）返回空 */
export function keyOfFrame(f: SpriteFrame): string {
  return names.get(f) ?? '';
}

/** 放掉没人用的大图：inUse 说一张图是不是还有节点挂着 */
export function releaseUnused(page: string, inUse: (f: SpriteFrame) => boolean): void {
  for (const [key, f] of Array.from(frames)) {
    if (!BIG.test(key) || kept(page, key) || inUse(f)) continue;
    const parts = Array.from(cells).filter(([k]) => k.startsWith(`${key}#`));
    if (parts.some(([, c]) => inUse(c))) continue;
    for (const [k, c] of parts) {
      cells.delete(k);
      c.destroy();
    }
    frames.delete(key);
    assetManager.releaseAsset(f);
  }
}

let fontLoading: Promise<Font> | null = null;
let baseFont: Font | null = null;
/** 另用一套字体的语言：游戏字体（荆南麦圆体）没有韩文，韩文用资源圆体的韩文版（client/tools/font_subset.py 裁出来）。
 * 放在 resources 而不是 boot 包：微信版不带韩文，不占微信的主包 */
const LANG_FONT: Record<string, string> = { ko: 'font/game_ko' };
const langFonts = new Map<string, Font>();

/** 读游戏字体（boot 包的 game.ttf）；加载页和启动步骤都会调，只读一次 */
function loadBaseFont(): Promise<Font> {
  if (baseFont) return Promise.resolve(baseFont);
  if (!fontLoading) {
    fontLoading = loadBootBundle().then(
      (b) =>
        new Promise<Font>((resolve, reject) => {
          b.load('game', TTFFont, (err: Error | null, f: TTFFont) => {
            if (err) return reject(err);
            // 小游戏上 wx.loadFont 失败时引擎不报错，family 静默变成 'Arial'，界面全成系统字——这里报出来
            const family: unknown = Reflect.get(f, '_fontFamily');
            if (typeof family !== 'string' || !family || family === 'Arial') console.warn(`游戏字体没装上（family=${String(family)}），界面会用系统字体`);
            else console.log(`游戏字体：${family}`);
            baseFont = f;
            resolve(f);
          });
        }),
    );
    fontLoading.catch(() => (fontLoading = null));
  }
  return fontLoading;
}

/** 这种语言专用的字体（只有韩文有），不改界面字体；没有专用字体返回 null */
export async function langFont(lang: string): Promise<Font | null> {
  const path = LANG_FONT[lang];
  if (!path) return null;
  let f = langFonts.get(lang);
  if (!f) {
    f = await new Promise<Font>((resolve, reject) => {
      resources.load(path, TTFFont, (err: Error | null, t: TTFFont) => (err ? reject(err) : resolve(t)));
    });
    langFonts.set(lang, f);
  }
  return f;
}

/** 读这种语言要用的字体，并把它设成界面字体（换语言前先调它，读好了再换，免得新界面闪一下系统字） */
export async function loadFont(lang = ''): Promise<Font> {
  const base = await loadBaseFont();
  font = (await langFont(lang)) ?? base;
  return font;
}

export function uiFont(): Font | null {
  return font;
}

/** 这种语言该用的字体：有专用字体（韩文）用专用的，否则用游戏字体 */
export async function fontFor(lang: string): Promise<Font> {
  return (await langFont(lang)) ?? (await loadBaseFont());
}

/** 已读好的图：'kit/dot_red'、'skin/j_btn_green'、'icon/coin'、'card/c01'；没读的返回 null（不报警，img() 会去读） */
export function peek(path: string): SpriteFrame | null {
  return frames.get(path) ?? null;
}

/** 已读好的图；没读的报警（启动时就该读好的部件用这个） */
export function frame(path: string): SpriteFrame | null {
  const f = frames.get(path);
  if (!f) console.warn(`没有这张图：${path}`);
  return f ?? null;
}

export function has(path: string): boolean {
  return frames.has(path);
}

const cells = new Map<string, SpriteFrame>();
/** 横着排的帧图里的第 i 格（道具演出那几张）；图还没读返回 null */
export function cell(path: string, cols: number, i: number): SpriteFrame | null {
  const key = `${path}#${i}/${cols}`;
  const hit = cells.get(key);
  if (hit) return hit;
  const all = frames.get(path);
  if (!all) return null;
  const f = new SpriteFrame();
  const w = all.rect.width / cols;
  f.texture = all.texture;
  f.rect = new Rect(all.rect.x + w * i, all.rect.y, w, all.rect.height);
  cells.set(key, f);
  return f;
}

/** 用到时再读的图（背景、收藏卡面），读到前返回 null；读不到（没网）也返回 null，下次再试 */
/** 资源包里有没有这张图（看资源清单，不下载） */
export function hasFrame(path: string): boolean {
  return resources.getInfoWithPath(assetPath(path), SpriteFrame) !== null;
}

export function frameAsync(path: string): Promise<SpriteFrame | null> {
  const hit = frames.get(path);
  if (hit) return Promise.resolve(hit);
  let p = pending.get(path);
  if (!p) {
    p = new Promise((resolve) => {
      resources.load(assetPath(path), SpriteFrame, (err: Error | null, sf: SpriteFrame) => {
        pending.delete(path);
        if (err) {
          console.warn(`读图失败 ${path}`, err);
          resolve(null);
        } else {
          put(path, sf);
          resolve(sf);
        }
      });
    });
    pending.set(path, p);
  }
  return p;
}

export function loadJson<T>(path: string): Promise<T> {
  return new Promise((resolve, reject) => {
    resources.load(path, JsonAsset, (err: Error | null, a: JsonAsset) => {
      if (err) reject(err);
      else resolve(a.json as T);
    });
  });
}
