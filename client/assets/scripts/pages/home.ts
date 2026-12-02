// 主页：全游戏的总入口（docs/ux/home.md，按概念图）。顶栏下面左边一列是签到、每日挑战、转盘，右边是充值；中间是吉祥物和浮岛上这一关的 3D 模型，
// 几只小家伙绕着飞；绿色「开始」写着当前关号；底下一条白色入口条：商店、收藏、任务、选关。
// 一直是活的：模型慢转、小家伙绕飞、浮岛上下浮、吉祥物呼吸眨眼、「开始」呼吸；有红点的入口隔一会晃一下；进场 ≤ 0.8 秒。
import { Color, Label, Node, Sprite, Tween, UITransform, Vec3, tween } from 'cc';
import * as Album from '../core/meta/album';
import * as DailyChallenge from '../core/meta/dailyChallenge';
import * as Features from '../core/meta/features';
import * as Meta from '../core/meta/meta';
import * as SignIn from '../core/meta/signIn';
import * as Tasks from '../core/meta/tasks';
import * as Wheel from '../core/meta/wheel';
import { levelColors } from '../core/critters/level';
import { Rgb, rgbOf } from '../core/critters/mesh';
import { startTurn } from '../core/critters/turn';
import { Voxels } from '../core/critters/voxels';
import { ModelView } from '../game/field';
import { Critters } from '../game/critters';
import * as Flow from '../game/flow';
import { kindTag, levelKind } from '../game/levelKind';
import { App } from '../services/app';
import { buzz, playMusic, sfx } from '../services/audio';
import { today } from '../services/clock';
import * as fx from '../ui/fx';
import { tr } from '../ui/i18n';
import { COLOR, Btn, at, box, button, fit, fxImg, hex, img, lazyImg, onTap, opacity, recycleFx, redDot, setInk, slice, text } from '../ui/kit';
import { Mascot } from '../ui/mascot';
import { openPopup } from '../ui/popup';
import { settingsPopup, storeOpen } from '../ui/popups';
import { Screen } from '../ui/screen';
import { Page, enterStagger, ui } from '../ui/shell';
import { LAYER_BG, stage3d } from '../ui/stage3d';
import { everyFrame } from '../ui/ticker';
import { autoSignIn, signInPopup } from './signin';

/** 左列：格子多大、图标多大、间隔、离屏幕边、第一格中心在顶栏下沿往下多少 */
const CELL = 104;
const CELL_ICON = 78;
const CELL_GAP = 16;
const CELL_MARGIN = 24;
const CELL_TOP = 100;
/** 底部入口条 */
const DOCK_H = 174;
const DOCK_ICON = 92;
const DOCK_FONT = 26;
/** 「开始」 */
const START_W = 410;
const START_H = 164;
/** 顶栏的高 */
const TOP_H = 92;
/** 中间那一组（吉祥物、浮岛、模型）在 1 倍时多高；顶栏下沿到「开始」上沿按它缩放 */
const ZONE_H = 732;
/** 浮岛：离中线多远、多宽；站人的那一面在图里从上往下几成；模型外接球多大 */
const ISLAND_X = 98;
const ISLAND_W = 340;
const ISLAND_RATIO = 841 / 1260;
const ISLAND_TOP = 0.28;
const MODEL_D = 290;
/** 吉祥物多高；它坐的那根树枝：图宽、树枝面在图里从上往下几成 */
const MASCOT_H = 172;
const BRANCH_W = 292;
/** 树枝面比浮岛的中心低多少；离「开始」至少留多少 */
const BRANCH_DOWN = 186;
const BRANCH_GAP = 74;
/** 浮岛最高抬到：它左边留给吉祥物这么高 */
const ISLAND_ROOM = 238;
const BRANCH_RATIO = 489 / 1080;
/** 模型慢转、点一下转快一圈（度 / 秒） */
const SPIN = 14;
const SPIN_FAST = 420;
/** 绕着飞的几只：半径、上下浮动、速度、起始角、离浮岛面多高。半径要比模型的外接球（MODEL_D 的一半）大出一只鸟还多，不然转到角上会穿进模型里 */
const ORBITS: readonly { r: number; h: number; speed: number; at: number; y: number }[] = [
  { r: 226, h: 46, speed: 66, at: 0.3, y: 330 },
  { r: 236, h: 40, speed: 70, at: 1.4, y: 226 },
  { r: 220, h: 50, speed: 62, at: 2.5, y: 168 },
  { r: 232, h: 42, speed: 74, at: 3.5, y: 286 },
  { r: 224, h: 46, speed: 68, at: 4.5, y: 200 },
  { r: 234, h: 44, speed: 64, at: 5.5, y: 256 },
];
const CRITTER = 76;
const CUBE = 26;
/** 充值入口多大 */
const STORE_CELL = 124;
/** 名字的深棕色 */
const BROWN = hex('#5B4033');

/** 一个入口是什么：feature 是按关开放的功能（一开始就有的为 null），name 是名字的文案键，open 是点了以后做什么 */
interface EntryDef {
  id: string;
  feature: string | null;
  icon: string;
  name: string;
  open: () => void;
}

interface Entry {
  def: EntryDef;
  node: Node;
  icon: Node;
  lock: Node;
  dot: Node;
  /** 左列的没有名字，没开放时才写「等级 N」 */
  label: Label;
  labelW: number;
  /** 一直写名字（底部那条） */
  named: boolean;
}

export class HomePage extends Page {
  override readonly topBar = true;
  /** 入口，按 id 找（按关开放的那几个，id 就是功能开放项的名字） */
  private entries = new Map<string, Entry>();
  private start!: Btn;
  private startLabel!: Label;
  private tag: Node | null = null;
  private mascot!: Mascot;
  private mascotBox!: Node;
  /** 浮岛（背景那一层，模型画在它上面） */
  private island!: Node;
  private islandY = 0;
  private ks = 1;
  private floaty = 0;
  private fast = 0;
  private rise = 0;
  private model: ModelView | null = null;
  private critters: Critters | null = null;
  /** 浮岛上现在放的是第几关的模型（文件号） */
  private shown = 0;
  private leaves!: Node;
  private leafT = 0;

  build(root: Node): void {
    const back = box('back', root, Screen.W, Screen.H);
    back.layer = LAYER_BG;
    const bgH = Math.max(Screen.H, Screen.W * 1.5);
    lazyImg(back, 'bg/home', (bgH * 1024) / 1536, bgH);
    this.sun(back);
    // 树从左上角进来
    const treeW = 330;
    const tree = img(back, 'home/tree', treeW, (treeW * 872) / 760, 'tree');
    at(tree, -Screen.W / 2 + treeW / 2 - 8, Screen.H / 2 - (treeW * 872) / 760 / 2 + 8);

    // 从下往上排：入口条、开始、浮岛
    const dockY = Screen.foot + DOCK_H / 2;
    const zone0 = Screen.headTop - 76 - TOP_H / 2 - (dockY + DOCK_H / 2 + 40 + START_H);
    const k = (this.ks = Math.max(0.84, Math.min(1.22, zone0 / ZONE_H)));
    const startY = dockY + DOCK_H / 2 + 34 * k + START_H / 2;
    const islandW = ISLAND_W * k;
    const islandH = islandW * ISLAND_RATIO;
    // 浮岛、吉祥物整体往上抬，离「开始」远一点；抬到吉祥物的头顶不压左列为止
    const base = startY + START_H / 2 + islandH / 2;
    const step = (CELL + CELL_GAP) * Math.min(1.15, Math.max(1, k));
    const colBottom = Screen.headY - TOP_H / 2 - CELL_TOP - (Screen.cap ? 3 : 2) * step - CELL / 2;
    const most = colBottom - 8 - (ISLAND_ROOM - 72) * k;
    this.islandY = Math.max(base + 40 * k, Math.min(base + 130 * k + Math.max(0, zone0 - ZONE_H * k) * 0.5, most));
    this.island = img(back, 'home/island', islandW, islandH, 'island');
    at(this.island, ISLAND_X, this.islandY);
    this.leaves = box('leaves', root, Screen.W, Screen.H);

    // 吉祥物坐的树枝从左边进来
    this.mascotBox = box('mascotBox', root);
    const bw = BRANCH_W * k;
    const branch = img(this.mascotBox, 'home/branch', bw, bw * BRANCH_RATIO, 'branch');
    const branchY = Math.max(startY + START_H / 2 + BRANCH_GAP * k, this.islandY - BRANCH_DOWN * k);
    at(branch, Screen.W / -2 + bw / 2 - 14, branchY);
    this.mascot = new Mascot(this.mascotBox, MASCOT_H * k);
    at(this.mascot.node, Screen.W / -2 + bw * 0.45, branchY + bw * BRANCH_RATIO * 0.04);
    onTap(this.touch(this.mascotBox, this.mascot.node.position.x, this.mascot.node.position.y + (MASCOT_H * k) / 2, 180 * k, MASCOT_H * k), () => this.mascot.cheer(), { press: 0, sound: null });

    // 点浮岛上的模型：转快一圈
    onTap(this.touch(root, ISLAND_X, this.islandY + 150 * k, 300 * k, 380 * k), () => this.whirl(), { press: 0, sound: null });

    this.leftColumn(root);
    if (storeOpen()) this.storeEntry(root);

    this.start = button(root, { color: 'green', w: START_W, h: START_H, onTap: () => Flow.startLevel(App.save.data.level) });
    at(this.start.node, 0, startY);
    const row = this.start.node.getChildByName('row') as Node;
    const play = text(row, tr('UI_PLAY'), 60);
    at(play.node, 0, 22);
    fit(play, START_W - 80, 60, 40);
    this.startLabel = text(row, '', 34, { color: hex('#E9FFE0') });
    at(this.startLabel.node, 0, -40);

    this.dock(root, dockY);
    everyFrame(box('ticker', root), (dt) => this.frame(Math.min(0.1, dt)));
  }

  /** 看不见的点击区 */
  private touch(parent: Node, x: number, y: number, w: number, h: number): Node {
    return at(box('touch', parent, w, h), x, y);
  }

  /** 右上角一团呼吸的日光 */
  private sun(back: Node): void {
    const n = img(back, 'kit/fx_glow', 720, 720, 'sun');
    (n.getComponent(Sprite) as Sprite).color = new Color(255, 246, 205, 255);
    at(n, Screen.W * 0.36, Screen.top - 90);
    const op = opacity(n);
    op.opacity = 150;
    tween(op)
      .repeatForever(tween(op).to(2.4, { opacity: 220 }, { easing: 'sineInOut' }).to(2.4, { opacity: 130 }, { easing: 'sineInOut' }))
      .start();
  }

  private leftColumn(root: Node): void {
    const defs: EntryDef[] = [
      { id: 'signin', feature: 'signin', icon: 'icon/entry_signin', name: 'H_FEAT_SIGNIN', open: () => signInPopup(() => ui.refresh()) },
      { id: 'daily', feature: 'daily', icon: 'icon/entry_daily', name: 'UI_TAB_DAILY', open: () => ui.go('daily') },
      { id: 'wheel', feature: 'wheel', icon: 'icon/entry_wheel', name: 'H_FEAT_WHEEL', open: () => ui.go('wheel') },
    ];
    const x = Screen.left + CELL_MARGIN + CELL / 2;
    const y0 = Screen.headY - TOP_H / 2 - CELL_TOP;
    const step = (CELL + CELL_GAP) * Math.min(1.15, Math.max(1, this.ks));
    defs.forEach((def, i) => {
      const n = box(def.id, root, CELL, CELL);
      at(n, x, y0 - i * step);
      const tile = slice(n, 'skin/f_card', CELL, CELL, 'tile');
      opacity(tile).opacity = 215;
      const icon = img(n, def.icon, CELL_ICON, CELL_ICON, 'icon');
      const label = text(n, '', 22, { color: BROWN, outline: null, shadow: false });
      at(label.node, 0, -32);
      const lock = img(n, 'kit/ic_lock', 36, 36, 'lock');
      at(lock, CELL / 2 - 20, CELL / 2 - 20);
      const dot = redDot(n, CELL / 2 - 8, CELL / 2 - 8, 28);
      onTap(n, () => this.tapEntry(def), { sound: 'tab' });
      this.entries.set(def.id, { def, node: n, icon, lock, dot, label, labelW: CELL - 10, named: false });
    });
    // 微信小游戏：顶栏挤在胶囊那一行，设置键放不下，接在左列下面
    if (!Screen.cap) return;
    const n = slice(root, 'skin/f_card', CELL, CELL, 'settings');
    at(n, x, y0 - defs.length * step);
    img(n, 'kit/ic_gear', 64, 64, 'icon');
    onTap(n, () => settingsPopup('home'));
  }

  /** 右边：充值（能充值才有；商城里的入口照旧） */
  private storeEntry(root: Node): void {
    const S = STORE_CELL;
    const n = box('store', root, S, S);
    at(n, Screen.right - CELL_MARGIN - S / 2, Screen.headY - TOP_H / 2 - CELL_TOP - (S - CELL) / 2);
    // 金黄的底、比别的入口大一圈、右上角一块红牌，图标隔一会儿晃一下、闪一下
    const glow = img(n, 'kit/fx_glow', S * 1.75, S * 1.75, 'glow');
    (glow.getComponent(Sprite) as Sprite).color = new Color(255, 214, 92, 255);
    fx.breathe(glow, 0.1, 1.6);
    const tile = slice(n, 'skin/f_card', S, S, 'tile');
    const face = tile.getChildByName('skin')?.getComponent(Sprite);
    if (face) face.color = hex('#FFE08A');
    const icon = img(n, 'icon/entry_store', S * 0.8, S * 0.8, 'icon');
    at(icon, 0, 2);
    fx.wiggle(icon, 6, 2.6);
    const badge = slice(n, 'skin/j_btn_red', 92, 44, 'badge');
    at(badge, S / 2 - 34, S / 2 - 4);
    const hot = text(badge, tr('STORE_HOT'), 24, { color: COLOR.white, outline: null, shadow: false });
    at(hot.node, 0, 2);
    fit(hot, 80, 24, 14);
    const spark = (): void => {
      if (!n.isValid) return;
      if (n.activeInHierarchy) fx.sparkle(n, 0, 4, 4, S * 0.7, COLOR.yellow, 26);
      fx.delay(n, 3.2, spark);
    };
    fx.delay(n, 1.5, spark);
    const label = text(n, '', 22, { color: BROWN, outline: null, shadow: false });
    const lock = img(n, 'kit/ic_lock', 36, 36, 'lock');
    const dot = redDot(n, CELL / 2 - 8, CELL / 2 - 8, 28);
    const def: EntryDef = { id: 'store', feature: null, icon: 'icon/entry_store', name: 'STORE_TITLE', open: () => ui.go('store') };
    onTap(n, () => this.tapEntry(def), { sound: 'tab' });
    this.entries.set(def.id, { def, node: n, icon, lock, dot, label, labelW: CELL - 10, named: false });
  }

  /** 底部入口条：等分（这一版不做的功能不占格） */
  private dock(root: Node, y: number): void {
    const w = Screen.innerW - 20;
    const n = slice(root, 'skin/f_card', w, DOCK_H, 'dock');
    at(n, 0, y);
    setInk(n, { text: BROWN, accent: BROWN, glyph: null, outline: null });
    const all: EntryDef[] = [
      { id: 'shop', feature: null, icon: 'icon/tab_shop', name: 'UI_TAB_SHOP', open: () => ui.go('shop') },
      { id: 'album', feature: 'album', icon: 'icon/tab_collect', name: 'H_FEAT_COLLECTION', open: () => ui.go('collect') },
      // 关卡收藏：过一关得一张这一关的模型卡片（一直都在，不用解锁）
      { id: 'gallery', feature: null, icon: 'icon/tab_collect', name: 'H_FEAT_COLLECTION', open: () => ui.go('gallery') },
      { id: 'tasks', feature: 'tasks', icon: 'icon/tab_tasks', name: 'UI_TAB_TASKS', open: () => ui.go('tasks') },
      { id: 'levelSelect', feature: 'levelSelect', icon: 'icon/entry_levels', name: 'H_FEAT_LEVELS', open: () => ui.go('map') },
    ];
    const defs = all.filter((d) => d.feature === null || !App.featureOff(d.feature));
    const cw = w / defs.length;
    defs.forEach((def, i) => {
      const e = box(def.id, n, cw, DOCK_H);
      at(e, (i - (defs.length - 1) / 2) * cw, 0);
      const icon = img(e, def.icon, DOCK_ICON, DOCK_ICON, 'icon');
      at(icon, 0, 20);
      const label = text(e, '', DOCK_FONT);
      at(label.node, 0, -52);
      const lock = img(e, 'kit/ic_lock', 40, 40, 'lock');
      at(lock, 36, -8);
      const dot = redDot(e, 44, 60, 28);
      onTap(e, () => this.tapEntry(def), { sound: 'tab' });
      this.entries.set(def.id, { def, node: e, icon, lock, dot, label, labelW: cw - 14, named: true });
    });
  }

  private tapEntry(def: EntryDef): void {
    // 未开放：点进去是锁页（docs/01）
    if (def.feature && !App.featureOpen(def.feature)) ui.go('lock', { feature: def.feature });
    else def.open();
  }

  override show(): void {
    // 测试模式的试玩、代打用的是临时存档：回到主页就换回真存档（services/save.ts）
    App.save.leaveSandbox();
    playMusic('bgm');
    stage3d.use(true);
    this.critters?.destroy();
    this.critters = new Critters(stage3d.root, App.config.play.critter, App.config.theme.critter, ORBITS.length);
    void this.loadModel();
    // 进场动画会一起弹出来，这里不另弹
    this.ensureStore(false);
    this.refresh();
    this.enter();
    // 有红点的入口隔一会晃一下图标，提醒「这里有东西可领」
    for (const e of this.entries.values()) {
      Tween.stopAllByTarget(e.icon);
      e.icon.angle = 0;
      if (e.dot.active) fx.wiggle(e.icon, 7, 2.6);
    }
    // 过关新开放的功能（点「下一关」时攒着的也在里面）；技能这类主页上没有入口的不播
    const visible = Flow.takeUnlocks().filter((f) => this.entries.has(f));
    if (visible.length) fx.delay(this.node, App.config.ui.unlockGuide.delay, () => this.unlockGuide(visible));
    // 今天还没签到：自动弹签到，一天一次（刚开放新功能时让解锁引导先播，下次回主页再弹）
    else fx.delay(this.node, App.config.ui.signIn.autoDelay, () => autoSignIn());
  }

  override hide(): void {
    this.model?.destroy();
    this.model = null;
    this.critters?.destroy();
    this.critters = null;
    this.shown = 0;
    this.leaves.destroyAllChildren();
    Tween.stopAllByTarget(this.mascotBox);
    stage3d.use(false);
  }

  /** 进场：吉祥物从左边滑进来、浮岛升起、入口依次弹出 */
  private enter(): void {
    const list = Array.from(this.entries.values()).map((e) => e.node);
    enterStagger([...list.slice(0, 3), this.start.node, ...list.slice(3)], 0.05);
    Tween.stopAllByTarget(this.start.node);
    fx.popIn(this.start.node, 0.15, 0.3);
    fx.delay(this.node, 0.7, () => {
      if (!this.node.active) return;
      this.start.node.setScale(1, 1, 1);
      fx.breathe(this.start.node, 0.03, 1.4);
    });
    this.mascotBox.setPosition(-320, 0, 0);
    tween(this.mascotBox)
      .to(0.5, { position: new Vec3(0, 0, 0) }, { easing: 'quadOut' })
      .start();
    this.rise = 0;
    this.floaty = 0;
    this.fast = 0;
  }

  /** 浮岛上放这一关的模型；这一关还没做就放做好的最后一关 */
  private async loadModel(): Promise<void> {
    const { config, save } = App;
    const file = Meta.levelFile(save.data.level, config.levelCount);
    const n = Math.min(file, config.levels.made);
    this.addCritters([]);
    try {
      const { lv, model } = await config.loadLevel(n);
      // 读的时候切走了、又回来了
      if (!this.node.active || ui.currentName !== 'home' || !this.critters || this.shown === n) return;
      this.shown = n;
      const { palette } = config.play;
      const rgbs = levelColors(lv, model).map((c) => rgbOf(palette[c] ?? '#FFFFFF'));
      this.model?.destroy();
      const m = (this.model = new ModelView(stage3d.root, new Voxels(model), rgbs, config.play.view.fade));
      m.turn = startTurn(lv.view);
      m.place(ISLAND_X, 0, (MODEL_D * this.ks) / (2 * m.vox.radius));
      this.rise = 0;
      this.addCritters(rgbs);
    } catch (e) {
      console.warn('主页的模型读不出来', e);
    }
  }

  /** 绕着飞的小家伙：颜色、带的方块取自这一关 */
  private addCritters(rgbs: Rgb[]): void {
    const f = this.critters;
    if (!f) return;
    f.clear();
    const list = rgbs.length > 0 ? rgbs : [rgbOf('#FF5A4F'), rgbOf('#FFC83D'), rgbOf('#2FB5C7')];
    const k = this.ks;
    ORBITS.forEach((o, i) =>
      f.circle(list[i % list.length], list[(i + 1) % list.length], CRITTER * k, CUBE * k, { r: o.r * k, h: o.h * k, speed: o.speed * k * (i % 2 === 0 ? 1 : -1), at: o.at, cx: ISLAND_X, cy: this.deckY + o.y * k }),
    );
  }

  /** 浮岛站人的那一面多高 */
  private get deckY(): number {
    const h = ISLAND_W * this.ks * ISLAND_RATIO;
    return this.islandY + h * (0.5 - ISLAND_TOP);
  }

  private frame(dt: number): void {
    if (!this.critters) return;
    this.rise = Math.min(1, this.rise + dt / 0.6);
    this.floaty += dt;
    const e = 1 - Math.pow(1 - this.rise, 3);
    const bob = Math.sin(this.floaty * 1.5) * 7 * this.ks;
    const up = (1 - e) * -60;
    at(this.island, ISLAND_X, this.islandY + bob + up);
    const m = this.model;
    if (m) {
      m.rotate((SPIN + this.fast) * dt);
      if (this.fast > 0) this.fast = Math.max(0, this.fast - dt * 480);
      // 模型站在浮岛上：最低的一层正好落在面上
      const half = (m.vox.sy / 2) * m.blockPx;
      const pop = this.rise < 1 ? 0.6 + 0.4 * e : 1;
      const px = ((MODEL_D * this.ks) / (2 * m.vox.radius)) * pop;
      m.place(ISLAND_X, this.deckY + bob + up + half * 0.94 * pop, px);
      m.update(dt);
    }
    this.critters.update(dt);
    const q = this.node.position;
    stage3d.shift(q.x, q.y);
    this.leafT -= dt;
    if (this.leafT <= 0) {
      this.leafT = 1.4 + Math.random() * 1.6;
      this.leaf();
    }
  }

  /** 偶尔飘下一片花瓣 */
  private leaf(): void {
    const s = 26 + Math.random() * 18;
    const n = fxImg(this.leaves, 'play/petal', s, (s * 133) / 150, 'leaf');
    const x = (Math.random() - 0.5) * Screen.W;
    const y = Screen.top - 120;
    at(n, x, y);
    n.angle = Math.random() * 360;
    const op = opacity(n);
    op.opacity = 0;
    const dur = 6 + Math.random() * 3;
    const dx = (Math.random() - 0.5) * 220;
    const a = n.angle + (Math.random() < 0.5 ? -1 : 1) * 200;
    tween(op).to(0.6, { opacity: 210 }).delay(dur - 1.4).to(0.8, { opacity: 0 }).start();
    tween(n)
      .to(dur / 2, { position: new Vec3(x + dx, y - Screen.H * 0.28, 0), angle: (n.angle + a) / 2 }, { easing: 'sineInOut' })
      .to(dur / 2, { position: new Vec3(x - dx * 0.4, y - Screen.H * 0.56, 0), angle: a }, { easing: 'sineInOut' })
      .call(() => recycleFx(n))
      .start();
  }

  /** 点模型：转快一圈 */
  private whirl(): void {
    if (!this.model || this.fast > 60) return;
    this.fast = SPIN_FAST;
    sfx('turn');
    buzz('light');
  }

  /** 充值入口：商店的价钱常常比主页晚到（主页启动时就建好了），查到以后补上；pop = 主页正开着，弹出来 */
  private ensureStore(pop: boolean): void {
    if (this.entries.has('store') || !storeOpen()) return;
    this.storeEntry(this.node);
    const e = this.entries.get('store');
    if (e && pop && this.node.activeInHierarchy) fx.popIn(e.node, 0, 0.3);
  }

  override refresh(): void {
    this.ensureStore(true);
    const eco = App.config.eco;
    const lvl = App.save.data.level;
    this.startLabel.string = tr('UI_LEVEL', lvl);
    // 难关、超难关：开始键的右上角压一块同色小牌子（docs/09）
    const kind = levelKind(lvl);
    this.tag?.destroy();
    this.tag = null;
    if (kind !== 'normal') {
      const t = (this.tag = kindTag(this.start.node, kind, 44, 'tag'));
      at(t, START_W / 2 - 18 - (t.getComponent(UITransform) as UITransform).width / 2, START_H / 2 - 4);
    }
    for (const e of this.entries.values()) {
      const f = e.def.feature;
      const open = f === null || App.featureOpen(f);
      e.lock.active = !open;
      (e.icon.getComponent(Sprite) as Sprite).grayscale = !open;
      opacity(e.icon).opacity = open ? 255 : 120;
      // 没开放时写「等级 N」/「Level N」；左列开放了就只有图标
      e.label.string = open ? (e.named ? tr(e.def.name) : '') : tr('H_ENTRY_LOCKED', Features.unlockLevel(eco, f as string));
      fit(e.label, e.labelW, e.named ? DOCK_FONT : 22, 16);
      if (!e.named) at(e.icon, 0, open ? 0 : 12);
      e.dot.active = open && this.hasNews(e.def.id);
    }
  }

  /** 这个入口里有没有东西可领、可做（红点） */
  private hasNews(id: string): boolean {
    const s = App.save.data;
    const eco = App.config.eco;
    const day = today();
    switch (id) {
      case 'signin':
        return SignIn.canClaim(s, day);
      case 'wheel':
        return Wheel.spinsLeft(s, eco, day) > 0;
      case 'daily':
        return DailyChallenge.canStartFree(s, day);
      case 'album':
        return Album.claimable(s, eco) > 0;
      case 'tasks':
        return Tasks.claimable(s, eco, day) > 0;
      default:
        return false;
    }
  }

  /** 功能开放的当关过关后，主页播一次解锁动画并引导点进去（docs/01） */
  private unlockGuide(features: string[]): void {
    const [f, ...rest] = features;
    const e = this.entries.get(f) as Entry;
    const p = openPopup({ w: 600, h: 560, title: tr('H_UNLOCK_TITLE'), onClose: () => rest.length && this.unlockGuide(rest) });
    const icon = img(p.body, e.def.icon, 200, 200, 'icon');
    at(icon, 0, 90);
    fx.rays(p.body, 320).setSiblingIndex(1);
    fx.sparkle(p.body, 0, 90, App.config.ui.unlockGuide.sparks, 200);
    const l = text(p.body, tr('H_UNLOCK_LINE', tr(e.def.name)), 40);
    at(l.node, 0, -60);
    const go = button(p.body, {
      color: 'green',
      w: 360,
      h: 100,
      label: tr('H_GO_LOOK'),
      onTap: () => {
        p.close();
        e.def.open();
      },
    });
    at(go.node, 0, -180);
    fx.ring(e.node.parent as Node, e.node.position.x, e.node.position.y, 100, 320);
    fx.breathe(e.node, 0.08, 0.8);
  }
}
