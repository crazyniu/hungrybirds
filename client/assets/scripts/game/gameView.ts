// 局内页面（docs/ux/game-layout.md）：顶上正中是上面的家，往下 3D 场地 → 工作位 → 队列 → 道具栏。
// 规则在 core/critters 里结算，这里每帧推进一次、按事件播表现（动画不挡操作）：小家伙从工作位的家里出来，飞过去把方块抓起来、飞进上面的家。
// 小家伙群在 critters.ts，上面的家在 topHome.ts，过关庆祝在 winFx.ts，流程在 flow.ts。
import { Color, EventTouch, Graphics, Label, Node, Tween, UITransform, Vec3, tween } from 'cc';
import * as Skills from '../core/meta/skills';
import * as Speed from '../core/meta/speed';
import * as Meta from '../core/meta/meta';
import { Sim, extraOf, queueOf } from '../core/critters/fast';
import { LevelData, levelColors, mechsOf } from '../core/critters/level';
import { perchOf } from '../core/critters/perch';
import { Room, Shot, corners, shotAt, shotFor } from '../core/critters/frame';
import { rotateHint } from '../core/critters/hint';
import { Rgb, rgbOf } from '../core/critters/mesh';
import * as Rules from '../core/critters/rules';
import { GameEvent, GameState, Status } from '../core/critters/rules';
import { backdropFit, themeKey } from '../core/critters/theme';
import { DragDir, startTurn, turned } from '../core/critters/turn';
import { ModelData } from '../core/critters/voxels';
import { Rng } from '../core/rng/rng';
import type { LevelKind } from '../core/levelKind';
import { App } from '../services/app';
import { buzz, sfx } from '../services/audio';
import * as fx from '../ui/fx';
import { tr } from '../ui/i18n';
import { at, box, COLOR, fit, hex, iconButton, img, keyButton, lazyImg, onTap, opacity, setInk, size, sizeOf, slice, text, textWidth, tint, blockInput, resizeSlice, setFrame } from '../ui/kit';
import { Screen } from '../ui/screen';
import { cell, gameFrames, loadFrames } from '../ui/res';
import { levelHowto, mechsPopup } from '../ui/howto';
import { popupCount } from '../ui/popup';
import { skillName } from '../ui/popups';
import { Page, ui } from '../ui/shell';
import { BoxLook, LAYER_BG, stage3d } from '../ui/stage3d';
import { everyFrame } from '../ui/ticker';
import { lab } from '../devtools/levelLab';
import { Critters } from './critters';
import { ModelView } from './field';
import * as Flow from './flow';
import { HomeColor, HomeLayers, homeColor } from './homeView';
import { labSlots } from './labHooks';
import { bubble } from './guide';
import { kindBanner, kindTag, levelKind } from './levelKind';
import { QUEUE_H, QueuePick, QueueView } from './queue';
import { SkillBar, addFinger } from './skillbar';
import { SlotGeom, SlotRow } from './slots';
import { SPEED_H, SpeedKey, speedPopup } from './speedKey';
import { TopHome, TopSpot, blockKey, topKey, topSpot } from './topHome';
import { celebrate } from './winFx';

export interface GameArg {
  level: number;
  daily?: boolean;
  /** 每日挑战：这局算哪一天的（进场时定，过了零点结算也算进场那天） */
  day?: number;
  /** 每日挑战的重试怎么付（看过广告 / 金币）；不给 = 当天的免费次 */
  pay?: 'ad' | 'coins';
  /** 难度调试页的演示：电脑按参考解替玩家点，不记成绩、不扣命 */
  demo?: 'route';
}

/** 模型后面那片素色上下淡出去分几条画 */
const VEIL_STEPS = 24;
/** 一次推进最多算多少秒（切到后台、读图卡住的那一下不全补上） */
const MAX_TICK = 0.25;
/** 顶上一排：设置键多大、关卡牌多高、离左右边多远 */
const HUD_KEY = 74;
const LEVEL_H = 62;
/** 关卡牌右边「?」键的边长 */
const HELP_KEY = 62;
const HUD_X = 20;
/** 工作位、备用位各多高 */
const SLOTS_H = 150;
const SPARE_H = 104;
/** 道具栏托盘的上沿比道具键中心高多少；托盘和它上沿那条边的颜色 */
const TRAY_TOP = 94;
const TRAY = '#DDF3CB';
const TRAY_EDGE = '#B9DFA0';
/** 宽高比超过它算横宽屏，背景用宽的那张 */
const WIDE = 0.6;
/** 深青色的字（浅色场地上） */
const TEAL = hex('#0B6273');
/** 每秒最多响几次的小声音：隔这么久才再响 */
const SOUND_GAP = 0.08;
/** 队首取不了的时候说哪一句 */
const REFUSE: Partial<Record<Rules.TapBlock, string>> = { snow: 'TIP_SNOW', lock: 'TIP_LOCK', group: 'TIP_GROUP', room: 'TIP_ROOM', walnut: 'TIP_WALNUT', shutter: 'TIP_SHUTTER', knot: 'TIP_KNOT' };
/** 果壳罩在 ModelView 里的冰块编号从这儿起（和冰晶区的错开） */
const SHELL_ID = 100;
/** 整块的（大果块、双色果块、竹卷帘）、玻璃片的盒子编号从这儿起 */
const GROUP_ID = 200;
const GLASS_ID = 300;
/** 整块的框什么颜色；大果块照方块的颜色 */
const FRAME: Record<string, Rgb> = { twin: [0.36, 0.42, 0.62], gate: [0.96, 0.7, 0.22], big: [1, 1, 1] };
/** 左上角关卡牌下面的状态牌：这一关还要放几个才化冰、开笼（模型上、笼子里不写数字） */
interface Chip {
  node: Node;
  label: Label;
}
const CHIP_H = 48;

/** 这一屏各条占哪（docs/ux/game-layout.md 第 3 节） */
interface Geom {
  hudY: number;
  top: TopSpot;
  skillY: number;
  queueTop: number;
  slotsBottom: number;
  slot: SlotGeom;
  fieldTop: number;
  fieldBottom: number;
  mid: number;
  /** 模型的取景（core/critters/frame.ts）：能用的那一块、这一关放多大摆多高 */
  room: Room;
  shot: Shot;
}

interface Finger {
  id: number;
  x0: number;
  y0: number;
  x: number;
  y: number;
  drag: boolean;
}

export class GamePage extends Page {
  // ---- 一局的状态
  lv!: LevelData;
  s!: GameState;
  arg!: GameArg;
  /** 局内时钟（秒） */
  clock = 0;
  moved = false;
  /** 这一局的每日任务进度、level_end 记过了没有（Flow.endRun） */
  tallied = false;
  /** 重打已经过了的主线关（每日挑战、演示不算） */
  replay = false;
  ended = false;
  paused = false;
  /** 本关各技能用了几次 */
  used: Record<string, number> = {};
  /** 强制教学用掉的那几次（不算进星级的道具数） */
  freebies = 0;
  /** 技能以外算「用了道具」的：续玩 */
  extras = 0;
  /** 这一局看广告续了几次 */
  adRevives = 0;
  /** 这一关要强制教的新技能（解锁关第一次能用上时压暗全屏只让点它）；"" = 没有 */
  tutor = '';

  // ---- 画面
  private bg!: Node;
  /** 背景和模型之间的两层：模型背后的淡光、过关的放射光；上面的家、工作位 */
  private under!: Node;
  private behind!: Node;
  private stage!: Node;
  private fly!: Node;
  private colors: HomeColor[] = [];
  private colorByName = new Map<string, HomeColor>();
  private rgbs: Rgb[] = [];
  private g!: Geom;
  private model: ModelView | null = null;
  /** 模型外轮廓的角（取景用） */
  private outline: Float32Array = new Float32Array(0);
  private critters: Critters | null = null;
  private slots!: SlotRow;
  /** 模型上亮到第几圈了（lv.ring 的关，docs/01 1.6） */
  private ringShown = 0;
  private queue!: QueueView;
  private top!: TopHome;
  private skills!: SkillBar;
  /** 2 倍键；没开放时没有 */
  private speedKey: SpeedKey | null = null;
  private kindTagNode: Node | null = null;
  private kindBannerNode: Node | null = null;
  private tutorNode: Node | null = null;
  private tipBar: Node | null = null;
  private tipLabel: Label | null = null;
  /** 状态牌：ice0、shell1、cage4……→ 牌 */
  private readonly chips = new Map<string, Chip>();
  /** 开局的机关提示条；还没出的机关 */
  mechTips: string[] = [];

  // ---- 手指、转动
  private finger: Finger | null = null;
  private pendX = 0;
  private pendY = 0;
  /** 手指离开多久了 */
  private still = 0;
  private turnSound = -1;
  /** 模型正往上让（续玩的备用位）：从哪到哪 */
  private slide: { t: number; from: Geom } | null = null;
  /** 备用位那一排出来了没有（出来就留到这一局结束） */
  private spareOn = false;
  /** 进场还剩几秒 */
  private introLeft = 0;
  /** 正飞着的家到这个时刻都落好了（窗口变了要等它） */
  private settleAt = 0;

  // ---- 提示、教学
  private moodAt = 0;
  /** 每一列上次点上去的时刻（快速连点只算一下） */
  private tapAt: number[] = [];

  // ---- 选取（手套、大嘴）
  private picking: '' | 'glove' | 'clear' | 'cannon' = '';
  /** 大炮瞄的那一点（屏幕坐标，打出去那一下用） */
  private aim: { x: number; y: number } | null = null;
  private pickColor = -1;
  private pickDone: ((use: () => GameEvent[]) => boolean) | null = null;
  private pickClock = 0;

  // ---- 声音、代打
  private chirpAt = -1;
  private grabAt = -1;
  private grabStreak = 0;
  private autoT = 0;
  private autoWait = 1;
  /** 代打想下一步用的快速模拟 */
  private bot: Sim | null = null;
  private modelData!: ModelData;
  private autoTurn: { dir: DragDir; left: number } | null = null;

  /** 星级按它算：这一关用了几样道具（技能 + 续玩，强制教学那几次不算） */
  get items(): number {
    return Math.max(0, this.usedAll - this.freebies) + this.extras;
  }

  get usedAll(): number {
    return Object.values(this.used).reduce((a, b) => a + b, 0);
  }

  /** 这一关的关卡号，每日挑战是 0（「前几关技能免费」不算每日挑战） */
  get freeLevelId(): number {
    return this.arg.daily ? 0 : this.arg.level;
  }

  /** 这一局走空了几栋（每日任务用） */
  get cleared(): number {
    return this.s ? this.s.cleared : 0;
  }

  /** 玩家的进度关（测试模式能点开后面的关，按点开的算；每日挑战只看进度） */
  private get progress(): number {
    const { level } = App.save.data;
    return this.arg.daily ? level : Math.max(level, this.arg.level);
  }

  /** 普通关、难关还是超难关 */
  get kind(): LevelKind {
    return this.arg.daily ? 'normal' : levelKind(this.arg.level);
  }

  /** 颜色号 → 家、小家伙的颜色 */
  colorOf(c: number): HomeColor {
    return this.colors[c];
  }

  skillFree(id: string): boolean {
    const eco = App.config.eco;
    return Skills.levelFree(eco, this.freeLevelId, this.usedAll) || Skills.freeAvailable(App.save.data, id, eco);
  }

  build(root: Node): void {
    this.bg = box('bg', root, Screen.W, Screen.H);
    this.bg.layer = LAYER_BG;
    this.under = box('under', root, Screen.W, Screen.H);
    this.under.layer = LAYER_BG;
    this.behind = box('back', root, Screen.W, Screen.H);
    this.behind.layer = LAYER_BG;
    this.stage = box('stage', root, Screen.W, Screen.H);
    this.fly = box('fly', root, Screen.W, Screen.H);
    everyFrame(box('ticker', root), (dt) => this.frame(dt));
  }

  override show(arg?: unknown): void {
    this.arg = arg as GameArg;
    void this.start();
  }

  override hide(): void {
    this.ended = true;
    // 还在读的那一局作废（读完不再往这一页里写），它出的遮罩收掉
    this.loadGen++;
    if (this.loading) ui.busy(false);
    this.loading = false;
    this.drop3d();
    stage3d.use(false);
  }

  override back(): boolean {
    if (this.picking) this.cancelPick();
    else Flow.pause(this);
    return false;
  }

  private drop3d(): void {
    this.model?.destroy();
    this.model = null;
    this.critters?.destroy();
    this.critters = null;
    stage3d.shift(0, 0);
    this.behind.setPosition(0, 0, 0);
    this.behind.setScale(1, 1, 1);
  }

  private clearLayers(): void {
    for (const n of [this.bg, this.under, this.behind, this.stage, this.fly]) n.destroyAllChildren();
  }

  /** 第几次开局：读关卡要等，等的时候又开了一局（或者离开了），读完先对一下是不是还是这一局 */
  private loadGen = 0;
  /** 正在读关卡（遮罩是这一页出的） */
  private loading = false;

  private async start(): Promise<void> {
    const gen = ++this.loadGen;
    this.loading = true;
    ui.busy(true);
    this.ended = true;
    this.drop3d();
    this.clearLayers();
    const { config, save } = App;
    const arg = this.arg;
    const id = arg.level;
    const file = Meta.levelFile(id, config.levelCount);
    const custom = lab.override(file);
    const ease = custom && typeof custom.ease === 'number' ? custom.ease : arg.daily || arg.demo ? 0 : Meta.easeFor(save.data, config.eco, id);
    let loaded: { lv: LevelData; model: ModelData };
    try {
      // 读不下来（微信断网、这一关还没做）就提示、回主页，不扣命
      loaded = await config.loadLevel(file);
      await loadFrames([...gameFrames(), this.backdrop().key, topKey(), blockKey()]).catch((e: unknown) => console.warn('局内的图没读全', e));
    } catch (e) {
      console.warn('关卡读不出来', e);
      // 已经换成了别的一局（它自己管遮罩）、或者离开了：这次的失败不用管
      if (gen !== this.loadGen) return;
      this.loading = false;
      ui.busy(false);
      if (ui.currentName !== 'game') return;
      ui.toast(tr('BOOT_FAIL'));
      ui.go('home');
      return;
    }
    // 等的时候又开了一局：这次读到的是上一局的关，丢掉（遮罩归新的那一局管）
    if (gen !== this.loadGen) return;
    this.loading = false;
    ui.busy(false);
    // 读的时候已经离开了（返回键、切页）
    if (ui.currentName !== 'game') return;
    const { lv, model } = loaded;
    this.lv = lv;
    this.modelData = model;
    this.s = GameState.fromLevel(lv, model, config.play.rules, arg.demo ? lv.check.seed : Date.now() >>> 0, ease);
    const extra = arg.demo ? 0 : labSlots();
    if (extra > 0) this.s.slots.push(null);
    else if (extra < 0 && this.s.slots[this.s.slots.length - 1] === null) this.s.slots.pop();
    if (!Flow.payDaily(this)) return;
    this.clock = 0;
    this.tapAt = [];
    this.settleAt = 0;
    this.moved = false;
    this.tallied = false;
    this.replay = !this.arg.daily && !this.arg.demo && id < save.data.level;
    this.ended = false;
    this.paused = false;
    this.used = {};
    this.freebies = 0;
    this.extras = 0;
    this.adRevives = 0;
    this.autoT = 0;
    this.autoWait = 1;
    this.bot = null;
    this.autoTurn = null;
    this.still = 0;
    this.pendX = this.pendY = 0;
    this.finger = null;
    this.slide = null;
    this.spareOn = this.s.spare.length > 0;
    this.picking = '';
    this.pickDone = null;
    this.grabStreak = 0;
    this.chirpAt = this.grabAt = this.turnSound = -1;
    const { palette } = config.play;
    this.colors = this.s.colors.map((c) => homeColor(palette[c] ?? '#FFFFFF'));
    this.rgbs = this.s.colors.map((c) => rgbOf(palette[c] ?? '#FFFFFF'));
    this.colorByName = new Map(this.s.colors.map((c, i) => [c, this.colors[i]]));
    stage3d.use(true);
    this.build3d();
    this.layout(true);
    Flow.onLevelStart(this);
  }

  private build3d(): void {
    const p = App.config.play;
    this.model = new ModelView(stage3d.root, this.s.vox, this.rgbs, p.view.fade, this.s.sight, Uint8Array.from(this.s.boxOf, (i, b) => (this.s.mud[b] ? 2 : i >= 0 && this.s.ice[i] > 0 ? 1 : this.s.shellOf[b] >= 0 && this.s.shell[this.s.shellOf[b]] > 0 ? 3 : this.s.ring && this.s.ring[b] > this.s.ringNow ? 4 : 0)));
    this.ringShown = this.s.ringNow;
    this.model.turn = startTurn(this.lv.view);
    this.outline = corners(this.s.vox);
    this.critters = new Critters(stage3d.root, p.critter, App.config.theme.critter, p.rules.maxFlying + 8);
  }

  // ---------------------------------------------------------------- 版式

  /** 窗口变了能不能现在重画：过关演出、教学、开局、选取、家正飞着时等一等 */
  override canRelayout(): boolean {
    return !!this.s && !this.ended && !this.paused && !this.tutorNode && !this.kindBannerNode && !this.picking && this.introLeft <= 0 && !this.slide && this.s.status === Status.PLAYING && this.clock >= this.settleAt;
  }

  /** 窗口变了（折叠屏开合、分屏、电脑上拉窗口）：按现在的局面重画，朝向、在飞的小家伙都留着 */
  override relayout(): boolean {
    for (const n of [this.bg, this.under, this.behind, this.stage, this.fly]) size(n, Screen.W, Screen.H);
    this.layout(false);
    return true;
  }

  private measure(spare: boolean): Geom {
    const hudY = Screen.cap ? Screen.headY : Screen.head - HUD_KEY / 2;
    const top = topSpot();
    const skillY = Screen.foot + 66;
    const queueTop = skillY + TRAY_TOP + QUEUE_H;
    const slotsBottom = queueTop + 10;
    const slotsTop = slotsBottom + SLOTS_H;
    // 加一格没解锁的前几关只画现有的工作位；解锁以后多画一个「＋」位
    const open = this.arg.daily || this.arg.level >= Skills.unlockLevel(App.config.eco, 'slot');
    const n = Math.max(this.s.slots.length, open ? App.config.play.rules.maxSlots : 0);
    const slot: SlotGeom = { y: slotsBottom + 34, n, pitch: Math.min(134, (Screen.innerW - 24) / n), spareY: slotsTop + 18 };
    const fieldTop = top.foot - 2;
    const fieldBottom = slotsTop + (spare ? SPARE_H : 0) + 6;
    const { padX, padY } = App.config.play.camera;
    const room: Room = { half: Screen.innerW / 2 - padX, top: fieldTop - padY, bottom: fieldBottom + padY, dist: stage3d.dist };
    const shot = shotFor(this.outline, startTurn(this.lv.view), room);
    return { hudY, top, skillY, queueTop, slotsBottom, slot, fieldTop, fieldBottom, mid: (fieldTop + fieldBottom) / 2, room, shot };
  }

  /** 整个重画（开局、窗口变了）；intro = 开局的进场动画 */
  private layout(intro: boolean): void {
    this.clearLayers();
    this.kindBannerNode = null;
    this.tutorNode = null;
    this.tipBar = null;
    this.speedKey = null;
    const g = (this.g = this.measure(this.spareOn));
    const cfg = App.config.play.view;
    this.background();
    this.veil();
    this.touchLayer();
    const hud = box('hud', this.stage);
    const queueLayer = box('queueLayer', this.stage);
    const skillLayer = box('skillLayer', this.stage);
    this.buildIce();
    this.buildGroups();
    this.hud(hud);
    this.slots = new SlotRow(box('slots', this.behind), new HomeLayers(box('homes', this.behind), 'home'), cfg, (c) => this.colors[c]);
    this.slots.build(g.slot, this.s);
    this.queue = new QueueView(queueLayer, (name) => this.colorByName.get(name) as HomeColor, cfg.advance, App.config.play.rules.shown, (p) => this.tapQueue(p));
    this.queue.build(g.queueTop, this.s);
    this.tray(skillLayer);
    this.skills = new SkillBar(skillLayer, g.skillY, (id) => this.tapSkill(id));
    this.critters?.rehome(this.top.x, this.top.y);
    this.introLeft = 0;
    this.place(0);
    if (intro) {
      this.introLeft = cfg.intro;
      this.slots.intro(0.1, cfg.introPop, cfg.introGap);
      this.queue.intro(0.2, cfg.introPop, cfg.introGap);
      this.skills.intro(0.3, cfg.introPop, cfg.introGap);
    }
    this.refreshHud();
    this.refreshSkills();
  }

  /** 道具栏的托盘：从队列第三排下面到屏幕底 */
  private tray(parent: Node): void {
    const g = box('tray', parent).addComponent(Graphics);
    const top = this.g.skillY + TRAY_TOP;
    const bottom = -Screen.H / 2 - 60;
    for (const [dy, color] of [[4, TRAY_EDGE], [0, TRAY]] as const) {
      g.fillColor = hex(color);
      g.roundRect(-Screen.W / 2 - 10, bottom, Screen.W + 20, top + dy - bottom, 34);
      g.fill();
    }
  }

  /** 这一屏用哪张背景：横宽屏（平板）用宽的那张 */
  private backdrop(): { key: string; fit: { k: number; x: number; y: number }; w: number; h: number } {
    const { bg } = App.config.theme;
    const b = Screen.W / Screen.H > WIDE ? bg.wide : bg.tall;
    return { key: themeKey(b.image), fit: backdropFit(b, Screen.W, Screen.H, Screen.H / 2 - topSpot().foot), w: b.w, h: b.h };
  }

  /** 背景：草坡那条线对着上面的家的脚底，四边不露 */
  private background(): void {
    const b = this.backdrop();
    const w = b.w * b.fit.k;
    const h = b.h * b.fit.k;
    at(lazyImg(this.bg, b.key, w, h), b.fit.x + w / 2 - Screen.W / 2, Screen.H / 2 - b.fit.y - h / 2);
    this.top = new TopHome(this.behind, this.g.top, App.config.play.view.topBounce);
  }

  /** 模型后面的一片素色：从上面的家脚下到工作位盖一层浅色，上下各一段淡出去（docs/ux/field.md） */
  private veil(): void {
    const { color, alpha, fade } = App.config.play.veil;
    if (alpha <= 0) return;
    const { fieldTop, fieldBottom } = this.g;
    const g = box('veil', this.under, Screen.W, Screen.H).addComponent(Graphics);
    const c = hex(color);
    const W = Screen.W + 8;
    // 一条一条画：中间一整块，上下各 VEIL_STEPS 条越来越淡
    const step = fade / VEIL_STEPS;
    const band = (y: number, h: number, k: number): void => {
      g.fillColor = new Color(c.r, c.g, c.b, Math.round(255 * alpha * k));
      g.rect(-W / 2, y, W, h);
      g.fill();
    };
    const top = fieldTop - fade / 2;
    const bottom = fieldBottom + fade / 4;
    band(bottom, top - bottom, 1);
    for (let i = 0; i < VEIL_STEPS; i++) {
      const u = 1 - (i + 0.5) / VEIL_STEPS;
      const k = u * u * (3 - 2 * u);
      band(top + i * step, step, k);
      band(bottom - (i + 1) * step, step, k);
    }
  }

  /** 顶上：正中让给上面的家；左边关卡牌（难度牌在它下面）、右边设置键（2 倍键在它下面） */
  private hud(hud: Node): void {
    const g = this.g;
    let x = Screen.left + HUD_X;
    let gearX = Screen.right - HUD_X - HUD_KEY / 2;
    if (Screen.cap) {
      gearX = x + HUD_KEY / 2;
      x += HUD_KEY + 10;
    }
    at(iconButton(hud, 'kit/round_blue', 'kit/ic_gear', HUD_KEY, () => Flow.pause(this)), gearX, g.hudY);
    const card = slice(hud, 'skin/f_card', 160, LEVEL_H, 'level');
    setInk(card, { text: TEAL, accent: TEAL, glyph: null, outline: null });
    const skin = card.getChildByName('skin');
    if (skin) opacity(skin).opacity = 215;
    const title = text(card, this.arg.daily ? tr('UI_TAB_DAILY') : tr('UI_LEVEL', this.arg.level), 34);
    // 牌最宽到上面的家左边（右边还要放「?」键）
    const ask = this.arg.demo ? 0 : HELP_KEY + 10;
    fit(title, -this.top.half - 8 - x - 40 - ask, 34, 22);
    const w = Math.max(116, Math.round(textWidth(title) + 40));
    resizeSlice(card, w, LEVEL_H);
    at(card, x + w / 2, g.hudY);
    // 「?」：随时再看玩法（基本玩法、转模型、这一关的机关），弹框开着局内不走（主人 2026-12-04，docs/ux/popups.md 4.1）
    if (ask) {
      const help = keyButton(hud, 'blue', 'kit/ic_gear', HELP_KEY, () => this.tapHelp());
      const glyph = help.getChildByName('glyph');
      if (glyph) glyph.active = false;
      at(text(help, '?', 40).node, 0, HELP_KEY * 0.055);
      at(help, x + w + 10 + HELP_KEY / 2, g.hudY);
    }
    // 难关的牌在关卡牌下面（不写模型叫什么：主人 2026-12-01）
    const below = g.hudY - LEVEL_H / 2 - 8;
    this.kindTagNode = null;
    if (this.kind !== 'normal') {
      const tag = (this.kindTagNode = kindTag(hud, this.kind, 36));
      at(tag, x + sizeOf(tag).w / 2, below - 18);
    }
    this.buildChips(hud, x, below - (this.kind !== 'normal' ? 36 + 8 : 0));
    // 2 倍：设置键正下方，到了开放关才有
    if (!this.arg.demo && Speed.isOpen(App.config.eco, this.progress)) this.speedKey = new SpeedKey(hud, gearX, g.hudY - HUD_KEY / 2 - 14 - SPEED_H / 2, () => this.tapSpeed());
  }

  /** 技能键：锁、数量、免费、加号 */
  refreshSkills(): void {
    this.skills.refresh(
      this.progress,
      (id) => this.skillFree(id),
      (id) => id === 'slot' && !Rules.canSlot(this.s),
    );
    this.refreshSpeed();
  }

  // ---------------------------------------------------------------- 2 倍（docs/01 1.7、8.4）

  /** 局内几倍按存档来，键的样子跟着变 */
  private refreshSpeed(): void {
    this.s.speed = this.arg.demo ? 1 : this.botFast ? App.config.ui.demo.speed : Speed.factor(App.save.data, App.config.eco, this.progress);
    this.speedKey?.refresh(this.progress);
  }

  /** 点 2 倍键：开 / 关；没时长了弹购买窗 */
  private tapSpeed(): void {
    if (this.arg.demo || this.ended || this.paused) return;
    const save = App.save.data;
    if (!Speed.usable(save, App.config.eco, this.progress)) {
      sfx('tap');
      speedPopup(() => this.refreshSpeed());
      return;
    }
    save.speedOn = !save.speedOn;
    App.save.write();
    sfx(save.speedOn ? 'fast_on' : 'fast_off');
    this.refreshSpeed();
  }

  /** 开着的时候按真实秒数扣；扣完了自动关，不打断这一局 */
  private runSpeed(dt: number): void {
    if (this.s.speed === 1 || this.s.hold || this.botFast) return;
    if (!Speed.run(App.save.data, App.config.eco, this.progress, dt)) return;
    App.save.write();
    sfx('fast_off');
    ui.toast(tr('UI_SPEED_OUT'));
    this.refreshSpeed();
  }

  /** 工作位告急（剩 warnFree 个变红闪）、该用道具时道具键发光 + 小手 */
  refreshHud(): void {
    const { s } = this;
    const cfg = App.config.ui.tray;
    const playing = s.status === Status.PLAYING;
    const free = s.freeSlots;
    this.slots.warn(s, playing && this.moved ? cfg.warnFree : -1);
    // 工作位快满、又没有一个家现在能走完：能救场的道具发光
    const stuckish = playing && this.moved && free <= cfg.skillNudgeFree && s.critters.length === 0 && !Array.from(s.homes()).some(([, h]) => Rules.seeable(s, h.c));
    const ids = stuckish ? cfg.rescueSkills.filter((id) => this.skillUsable(id)) : [];
    this.skills.nudge(ids, ids.length > 0 ? (cfg.nudgeHand.find((id) => ids.includes(id)) ?? null) : null);
    // 手里有能救场的：卡关成立后多等一会儿再弹续玩窗（docs/01 1.10）
    const r = App.config.play.rules;
    s.patience = cfg.rescueSkills.some((id) => this.skillReady(id)) || (App.flags.autoplay && this.autoItems().length > 0) ? r.stuckWaitRescue : r.stuckWait;
  }

  /** 这个道具现在能起作用（没库存的算能：点了弹购买） */
  private skillUsable(id: string): boolean {
    if (!this.skills.unlocked(id)) return false;
    const why = Skills.canUse(App.save.data, App.config.eco, id, this.used[id] ?? 0, this.freeLevelId, this.usedAll);
    return (why === '' || why === 'empty') && Flow.hasEffect(this, id) === null;
  }

  /** 手里就有、现在能用 */
  private skillReady(id: string): boolean {
    return this.skills.unlocked(id) && Skills.canUse(App.save.data, App.config.eco, id, this.used[id] ?? 0, this.freeLevelId, this.usedAll) === '' && Flow.hasEffect(this, id) === null;
  }

  // ---------------------------------------------------------------- 手指（docs/ux/game-layout.md 3.2）

  private touchLayer(): void {
    const top = this.g.hudY - HUD_KEY / 2;
    const bottom = this.g.slotsBottom;
    const n = box('touch', this.stage, Screen.W, top - bottom);
    at(n, 0, (top + bottom) / 2);
    const pos = (e: EventTouch): [number, number] => {
      const p = e.getUILocation();
      return [p.x - Screen.W / 2, p.y - Screen.H / 2];
    };
    n.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
      const [x, y] = pos(e);
      this.down(e.getID() ?? 0, x, y);
    });
    n.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
      const [x, y] = pos(e);
      this.move(e.getID() ?? 0, x, y);
    });
    const up = (e: EventTouch, tap: boolean): void => {
      const [x, y] = pos(e);
      this.up(e.getID() ?? 0, x, y, tap);
    };
    n.on(Node.EventType.TOUCH_END, (e: EventTouch) => up(e, true));
    n.on(Node.EventType.TOUCH_CANCEL, (e: EventTouch) => up(e, false));
  }

  /** 按下（续玩窗的「按住看场地」也走这三个） */
  down(id: number, x: number, y: number): void {
    if (this.finger || !this.model) return;
    this.finger = { id, x0: x, y0: y, x, y, drag: false };
    this.skipIntro();
  }

  move(id: number, x: number, y: number): void {
    const f = this.finger;
    if (!f || f.id !== id) return;
    const dx = x - f.x;
    const dy = y - f.y;
    f.x = x;
    f.y = y;
    if (!f.drag) {
      if (Math.hypot(x - f.x0, y - f.y0) < App.config.play.turn.threshold) return;
      f.drag = true;
      this.dragStart();
      // 阈值以内的那一段也算上，不然起手会顿一下
      this.pendX += x - f.x0;
      this.pendY += y - f.y0;
      return;
    }
    this.pendX += dx;
    this.pendY += dy;
  }

  up(id: number, x: number, y: number, tap: boolean): void {
    const f = this.finger;
    if (!f || f.id !== id) return;
    this.finger = null;
    this.still = 0;
    if (tap && !f.drag) this.tapField(x, y);
  }

  private dragStart(): void {
    this.dismissIntro();
    if (this.clock - this.turnSound > 0.4) {
      this.turnSound = this.clock;
      sfx('turn');
    }
  }

  /** 点在场地、工作位上（没拖） */
  private tapField(x: number, y: number): void {
    if (this.ended || this.paused) return;
    this.dismissIntro();
    if (this.picking === 'clear') {
      this.pickAt(x, y);
      return;
    }
    if (this.picking === 'cannon') {
      this.aimAt(x, y);
      return;
    }
    if (this.picking) {
      this.cancelPick();
      return;
    }
    const hit = this.slots.hit(x, y);
    if (hit === 'plus') {
      this.skills.hop('slot');
      return;
    }
    if (hit === null) return;
    this.slots.view(hit)?.hop();
    sfx('tap');
  }

  private turnModel(dt: number, halted: boolean): void {
    const m = this.model;
    if (!m) return;
    const t = App.config.play.turn;
    if (this.pendX !== 0 || this.pendY !== 0) {
      const k = 1 - Math.exp(-dt / t.smooth);
      let x = this.pendX * k;
      let y = this.pendY * k;
      if (Math.abs(this.pendX - x) < 0.05 && Math.abs(this.pendY - y) < 0.05) {
        x = this.pendX;
        y = this.pendY;
      }
      this.pendX -= x;
      this.pendY -= y;
      m.drag(x, y, t.perX, t.perY);
    }
    if (halted) return;
    if (this.autoTurn) {
      const step = Math.min(this.autoTurn.left, dt * (this.botFast ? App.config.ui.demo.turn : 110));
      m.turn = turned(m.turn, this.autoTurn.dir, step);
      this.autoTurn.left -= step;
      if (this.autoTurn.left <= 0) this.autoTurn = null;
      return;
    }
    if (this.finger) return;
    this.still += dt;
    const spin = App.save.data.settings.spin && this.s.status === Status.PLAYING && !this.ended && !this.picking && !this.tutorNode;
    if (spin && this.introLeft <= 0 && this.still > t.spinResume) m.rotate(t.spin * dt);
  }

  private skipIntro(): void {
    if (this.introLeft > 0) this.introLeft = 0.0001;
  }

  // ---------------------------------------------------------------- 点队列、道具

  private tapQueue(p: QueuePick): void {
    this.skipIntro();
    if (this.arg.demo) return;
    if (this.ended || this.paused || this.s.status !== Status.PLAYING) return;
    this.dismissIntro();
    if (this.picking === 'clear') {
      const it = this.s.columns[p.col]?.[p.row];
      // 蒙着的、占一项的道具没有颜色可选
      if (it?.t === 'home' && !it.hide && p.row < App.config.play.rules.shown) this.pickColorOf(this.s.colors.indexOf(it.c));
      return;
    }
    if (this.picking === 'glove') {
      this.pickGlove(p);
      return;
    }
    if (this.picking === 'cannon') {
      this.cancelPick();
      return;
    }
    if (p.row > 0) {
      // 点了后排：这一列的队首跳一下，告诉他该点的是队首
      this.queue.hop(p.col);
      sfx('tap');
      return;
    }
    // 快速连点同一列只算一下（第二下点到的是刚补上来的那栋）；别的列照常能点
    if (this.clock - (this.tapAt[p.col] ?? -Infinity) < App.config.play.tap.again) return;
    if (this.doTap(p.col)) this.tapAt[p.col] = this.clock;
  }

  /** 点第 col 列的队首 */
  doTap(col: number): boolean {
    const { s } = this;
    if (this.ended || this.paused || s.status !== Status.PLAYING || !s.columns[col]?.length) return false;
    if (s.freeSlot < 0) {
      this.queue.shake(col);
      this.slots.flash();
      sfx('warn');
      buzz('medium');
      return false;
    }
    const why = Rules.tapBlock(s, col);
    if (why !== null) {
      this.refuse(col, why);
      return false;
    }
    const ev = Rules.tap(s, col);
    if (ev.length === 0) return false;
    this.firstMove();
    this.play(ev);
    this.refreshSkills();
    return true;
  }

  /** 队首取不了：抖一下，说一句为什么 */
  private refuse(col: number, why: Rules.TapBlock): void {
    this.queue.shake(col);
    if (why === 'room') this.slots.flash();
    sfx('warn');
    buzz('medium');
    const key = REFUSE[why];
    if (key) ui.toast(tr(key));
  }

  private firstMove(): void {
    if (this.moved) return;
    this.moved = true;
    Flow.onFirstMove(this);
  }

  private tapSkill(id: string): void {
    this.dismissIntro();
    if (this.picking) {
      this.cancelPick();
      return;
    }
    Flow.useSkill(this, id);
  }

  /** 用道具等改了局面的操作：算出事件并播 */
  act(step: () => GameEvent[]): void {
    this.firstMove();
    this.play(step());
    this.refreshSkills();
  }

  // ---------------------------------------------------------------- 选取：手套、大嘴、大炮（docs/ux/skillbar.md）

  /** 进选取：派停住；选好了调 done（它扣道具、成了再算效果），取消不扣 */
  startPick(id: 'glove' | 'clear' | 'cannon', done: (use: () => GameEvent[]) => boolean): void {
    this.picking = id;
    this.pickDone = done;
    this.pickColor = -1;
    this.pickClock = 0;
    this.s.hold = true;
    // 演出的图这时候先读，选好了马上就能演
    if (id !== 'cannon') void loadFrames([id === 'glove' ? 'play/glove' : 'play/beak']).catch(() => undefined);
    this.tip(tr(id === 'glove' ? 'UI_GLOVE_PICK' : id === 'clear' ? 'UI_CLEAR_PICK' : 'UI_CANNON_PICK'));
    // 大炮：模型一明一暗，点哪里打哪里；再点大炮键（变成 ✕）、点队列、返回键取消
    if (id === 'cannon') {
      this.skills.picking('cannon');
      return;
    }
    if (id === 'glove') {
      this.queue.pickable(this.s);
      this.skills.picking('glove');
      return;
    }
    this.skills.confirmBar({ cancel: () => this.cancelPick(), ok: () => this.confirmClear() });
  }

  cancelPick(): void {
    if (!this.picking) return;
    this.endPick();
    sfx('tab');
  }

  private endPick(): void {
    this.picking = '';
    this.pickDone = null;
    this.pickColor = -1;
    this.s.hold = false;
    this.s.stuckFor = 0;
    this.tip(null);
    this.queue.pickable(null);
    this.queue.focus(null, this.s);
    this.slots.focus(this.s, -1, false);
    this.model?.glow(1);
    this.model?.mesh.focus(-1, 1);
    this.skills.picking(null);
    this.skills.confirmBar(null);
    this.refreshSkills();
  }

  private pickGlove(p: QueuePick): void {
    const { s } = this;
    if (!s.columns[p.col]?.[p.row] || (p.row > 0 && !Rules.canGlove(s, p.col, p.row))) {
      this.queue.shake(p.col);
      return;
    }
    const done = this.pickDone;
    this.endPick();
    // 选了队首：按普通点击算，不扣
    if (p.row === 0) {
      this.doTap(p.col);
      return;
    }
    if (!done?.(() => Rules.useGlove(s, p.col, p.row))) this.refreshSkills();
  }

  /** 大嘴：点在哪种颜色上（工作位上的家，或者模型上的果粒，点偏了找 24 以内最近的） */
  private pickAt(x: number, y: number): void {
    const hit = this.slots.hit(x, y);
    if (typeof hit === 'number') {
      const h = this.s.find(hit);
      if (h) this.pickColorOf(h[1].c);
      return;
    }
    const m = this.model;
    if (!m) return;
    for (const r of [0, 12, 24])
      for (let i = 0; i < (r === 0 ? 1 : 8); i++) {
        const a = (i * Math.PI) / 4;
        const b = m.pick(x + Math.cos(a) * r, y + Math.sin(a) * r, this.s.sight);
        if (b >= 0) return this.pickColorOf(this.s.vox.color[b]);
      }
  }

  /** 大炮：点在模型上哪一块（点偏了找 24 以内最近的），就往那里打；点空了不算 */
  private aimAt(x: number, y: number): void {
    const m = this.model;
    if (!m) return;
    for (const r of [0, 12, 24])
      for (let i = 0; i < (r === 0 ? 1 : 8); i++) {
        const a = (i * Math.PI) / 4;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        const b = m.pick(px, py, this.s.sight);
        if (b < 0 || Rules.blastAt(this.s, b).length === 0) continue;
        const done = this.pickDone;
        this.endPick();
        this.aim = { x: px, y: py };
        if (!done?.(() => Rules.useCannon(this.s, b))) this.aim = null;
        return;
      }
  }

  private pickColorOf(c: number): void {
    if (c < 0) return;
    if (Rules.clearable(this.s, c) === 0) {
      ui.toast(tr('UI_CLEAR_PICK'));
      return;
    }
    sfx('tap');
    this.pickColor = c;
    this.model?.glow(1);
    this.model?.mesh.focus(c, 0.45);
    this.queue.focus(this.s.colors[c], this.s);
    this.slots.focus(this.s, c, true);
    this.skills.canConfirm(true);
  }

  private confirmClear(): void {
    const c = this.pickColor;
    const done = this.pickDone;
    if (c < 0 || !done) return;
    this.endPick();
    done(() => Rules.useClear(this.s, c));
  }

  /** 工作位上方的提示条；null = 收起 */
  private tip(words: string | null): void {
    if (words === null) {
      this.tipBar?.destroy();
      this.tipBar = null;
      return;
    }
    if (!this.tipBar) {
      const n = slice(this.fly, 'skin/f_card', 320, 72, 'tip');
      setInk(n, { text: TEAL, accent: TEAL, glyph: null, outline: null });
      at(n, 0, this.g.fieldBottom + 46);
      this.tipBar = n;
      this.tipLabel = text(n, '', 30);
      fx.popIn(n, 0, 0.22);
    }
    const l = this.tipLabel as Label;
    l.string = words;
    resizeSlice(this.tipBar, Math.min(Screen.innerW - 60, textWidth(l) + 72), 72);
  }

  // ---------------------------------------------------------------- 按事件播

  /** 按事件播表现：赢了先结算（Flow.settleWin）、演完去结算页（Flow.showWin），卡关调 Flow.stuck */
  play(events: GameEvent[]): void {
    const { s, g } = this;
    const p = App.config.play;
    const model = this.model;
    const { critters } = this;
    if (!model || !critters) return;
    const sp = s.speed;
    const held = this.syncBlocks(events);
    for (const e of events) {
      if (e.type === 'take') {
        const from = this.queue.take(e.uid, e.col);
        sfx('take');
        this.settleAt = Math.max(this.settleAt, this.clock + p.view.homeFly + 0.1);
        if (from.row > 0 && e.home.pair < 0) void this.gloveShow(from.x, from.y, e.slot);
        this.slots.land(e.home, e.slot, from.x, from.y, from.s, () => {
          sfx('perch');
          buzz('light');
        });
      } else if (e.type === 'queue') {
        this.queue.sync(s);
      } else if (e.type === 'shift') {
        this.slots.shift(e.moves);
      } else if (e.type === 'floor') {
        this.slots.floor(e.home, e.c, e.n);
        sfx('perch');
      } else if (e.type === 'key') {
        this.openLock(e.key, e.lock);
      } else if (e.type === 'ice') {
        this.iceTick(e.box, e.left);
      } else if (e.type === 'shell') {
        this.shellTick(e.box, e.left);
      } else if (e.type === 'peck') {
        // 啄木鸟啄掉一片墙：这几块直接没了，溅几粒木屑
        if (e.blocks.length) {
          fx.sparkle(this.fly, 0, g.mid, 16, 200);
          sfx('unlock');
          buzz('medium');
        }
      } else if (e.type === 'cage') {
        this.slots.cage(e.slot, e.left);
        this.chip(`cage${e.slot}`, e.left);
        if (e.left === 0) sfx('slot');
      } else if (e.type === 'dispatch') {
        const door = this.slots.dispatch(e.home, e.left) ?? { x: 0, y: g.slot.y };
        const spot = perchOf(s.vox, s.grid, s.outside, e.block, model.eye);
        critters.send(e.critter, door.x, door.y, this.rgbs[e.color], model, spot, e.seconds);
        this.chirp();
      } else if (e.type === 'grab') {
        const c = s.vox.color[e.block];
        critters.grab(e.critter, this.rgbs[c], p.rules.grab / sp, p.rules.back / sp, this.top.x, this.top.y, () => this.top.bounce());
        this.grabSound();
      } else if (e.type === 'empty') {
        this.slots.leave(e.home, (x, y) => fx.sparkle(this.fly, x, y, 8, 70, COLOR.white, 26));
        sfx('hit', 0, 0.8);
        buzz('light');
      } else if (e.type === 'rush') {
        this.rush(e.home, e.blocks);
      } else if (e.type === 'revive') {
        this.reviveMoves(e.moved.map((m) => m.home));
      } else if (e.type === 'slot') {
        this.slots.grow(s.slots.length);
        sfx('slot');
        buzz('medium');
      } else if (e.type === 'clear') {
        this.gulp(e.color, e.blocks, e.homes, held);
      } else if (e.type === 'cannon') {
        this.cannon(e.blocks, e.homes, held);
      } else if (e.type === 'stuck') {
                Flow.stuck(this);
      } else if (e.type === 'win') {
        this.winShow();
      } else if (e.type === 'lose') {
        Flow.lose(this);
      }
    }
    if (events.length > 0) this.refreshHud();
  }

  private chirp(): void {
    if (this.clock - this.chirpAt < SOUND_GAP) return;
    this.chirpAt = this.clock;
    sfx('chirp', 0, 0.5);
  }

  /** 连着抓：音高沿五声音阶上去再下来 */
  private grabSound(): void {
    if (this.clock - this.grabAt < SOUND_GAP) return;
    this.grabStreak = this.clock - this.grabAt > 0.6 ? 0 : this.grabStreak + 1;
    this.grabAt = this.clock;
    const k = this.grabStreak % 14;
    sfx('grab', k < 8 ? k : 14 - k, 0.7);
  }

  /** 备用位满了：剩下的一拥而上，各带一块飞进上面的家 */
  private rush(home: number, blocks: number[]): void {
    const { model, critters } = this;
    if (!model || !critters) return;
    const v = this.slots.view(home);
    const tint = v ? this.rgbs[this.s.vox.color[blocks[0] ?? 0]] : this.rgbs[0];
    for (const b of blocks) {
      const o = [0, 0, 0];
      model.blockAt(b, o);
      critters.carry(o, tint, this.rgbs[this.s.vox.color[b]], model.blockPx, 0.5 + Math.random() * 0.25, this.top.x, this.top.y, () => this.top.bounce());
    }
    this.slots.leave(home, () => undefined);
  }

  /** 续玩：备用位出来、模型往上让、家飞过去 */
  private reviveMoves(ids: number[]): void {
    sfx('revive');
    const cfg = App.config.play.view;
    this.settleAt = this.clock + 0.3 + cfg.spareFly + ids.length * cfg.spareGap + 0.2;
    if (!this.spareOn) {
      this.spareOn = true;
      this.slide = { t: 0, from: this.g };
      this.g = this.measure(true);
    }
    this.slots.toSpare(ids, () => sfx('perch'));
  }

  /** 钥匙飞到锁箱上，锁箱打开（续玩开的没有钥匙） */
  private openLock(key: number, lock: number): void {
    const to = this.queue.spot(lock);
    const from = this.queue.spot(key) ?? to;
    sfx('slot');
    buzz('medium');
    if (!to || !from) return;
    const n = img(this.fly, 'play/theme/mech_key', 96, 96, 'key');
    at(n, from.x, from.y);
    tween(n)
      .to(0.35, { position: new Vec3(to.x, to.y, 0), angle: 200 }, { easing: 'sineInOut' })
      .call(() => {
        fx.sparkle(this.fly, to.x, to.y, 12, 100);
        n.destroy();
      })
      .start();
  }

  // ---------------------------------------------------------------- 状态牌

  private buildChips(hud: Node, x: number, top: number): void {
    this.chips.clear();
    const { s } = this;
    const rows: [string, string, number][] = [];
    s.ice.forEach((n, i) => n > 0 && s.boxOf.includes(i) && rows.push([`ice${i}`, 'play/theme/mech_ice', n]));
    s.shell.forEach((n, i) => n > 0 && s.shellOf.includes(i) && rows.push([`shell${i}`, 'play/theme/mech_shell', n]));
    s.cages.forEach((n, i) => n > 0 && rows.push([`cage${i}`, 'play/theme/mech_cage', n]));
    rows.forEach(([id, icon, n], i) => {
      const node = slice(hud, 'skin/f_card', 104, CHIP_H, 'chip');
      const skin = node.getChildByName('skin');
      if (skin) opacity(skin).opacity = 215;
      setInk(node, { text: TEAL, accent: TEAL, glyph: null, outline: null });
      at(img(node, icon, 38, 38, 'icon'), -24, 0);
      const label = text(node, String(n), 30);
      at(label.node, 22, 0);
      at(node, x + 52, top - CHIP_H / 2 - i * (CHIP_H + 6));
      this.chips.set(id, { node, label });
    });
  }

  private chip(id: string, left: number): void {
    const c = this.chips.get(id);
    if (!c || !c.node.isValid) return;
    c.label.string = String(left);
    fx.squash(c.node, 1.14);
    if (left > 0) return;
    this.chips.delete(id);
    fx.sparkle(this.fly, c.node.position.x, c.node.position.y, 10, 70);
    tween(c.node).delay(0.15).to(0.2, { scale: new Vec3(0.01, 0.01, 1) }, { easing: 'backIn' }).call(() => c.node.destroy()).start();
  }

  /** 冰晶区少一次；到 0 就化开 */
  private iceTick(box: number, left: number): void {
    this.coatTick(`ice${box}`, box, this.s.boxOf, box, left, this.lv.ice?.[box]?.n ?? left);
  }

  /** 果壳罩少一下；到 0 就裂开 */
  private shellTick(box: number, left: number): void {
    if (left > 0) sfx('perch');
    this.coatTick(`shell${box}`, SHELL_ID + box, this.s.shellOf, box, left, this.lv.shells?.[box]?.n ?? left);
  }

  /** 冰、果壳一样的做法：裂纹多一点；到 0 整层没了 */
  private coatTick(chip: string, id: number, of: ArrayLike<number>, box: number, left: number, all: number): void {
    const m = this.model;
    this.chip(chip, left);
    if (!m) return;
    if (left > 0) {
      m.wear(id, 1 - left / Math.max(1, all));
      return;
    }
    const blocks: number[] = [];
    for (let b = 0; b < of.length; b++) if (of[b] === box) blocks.push(b);
    m.thaw(blocks);
    m.meltBox(id);
    fx.sparkle(this.fly, 0, this.g.mid, 18, 200);
    sfx('unlock');
    buzz('medium');
  }

  /** 冰、果壳：贴在这一片方块上（不写数字，还要几次看左上角的状态牌） */
  private buildIce(): void {
    const { s, model } = this;
    const coat = (n: number[], of: ArrayLike<number>, id0: number, look: BoxLook, all: (i: number) => number): void =>
      n.forEach((left, i) => {
        if (left <= 0) return;
        const blocks: number[] = [];
        for (let b = 0; b < of.length; b++) if (of[b] === i && s.alive[b]) blocks.push(b);
        model?.addBox(id0 + i, blocks, look);
        model?.wear(id0 + i, 1 - left / Math.max(1, all(i)));
      });
    coat(s.ice, s.boxOf, 0, BoxLook.ICE, (i) => this.lv.ice?.[i]?.n ?? 1);
    coat(s.shell, s.shellOf, SHELL_ID, BoxLook.SHELL, (i) => this.lv.shells?.[i]?.n ?? 1);
  }

  /** 整块的（大果块、双色果块、竹卷帘）：贴一层，搬得越多裂得越多；玻璃片：一片透明的 */
  private buildGroups(): void {
    const { vox, groups, glass } = this.s;
    this.groupLeft = groups.map((g) => g.left);
    groups.forEach((g, i) => {
      if (g.left > 0) this.frameGroup(i);
    });
    if (glass >= 0) this.model?.addBox(GLASS_ID, Array.from(vox.byColor[glass]), BoxLook.GLASS);
  }

  private frameGroup(i: number): void {
    const { s, model } = this;
    const g = s.groups[i];
    const cells = g.cells.filter((b) => s.present[b] === 1);
    if (!model || cells.length === 0) return;
    model.addBox(GROUP_ID + i, cells, g.kind === 'big' ? BoxLook.SOLID : BoxLook.FRAME, g.kind === 'big' ? this.rgbs[s.vox.color[g.cells[0]]] : FRAME[g.kind]);
    if (g.kind !== 'gate') model.wear(GROUP_ID + i, 1 - g.left / g.cells.length);
  }

  /** 规则里空出来的块、露出颜色的块，画面跟上；held = 大嘴、大炮那一下先不动的（等影子扫过、炮弹打到） */
  private syncBlocks(events: readonly GameEvent[]): number[] {
    const { s, model } = this;
    if (!model) return [];
    const wait = new Set<number>();
    for (const e of events) {
      if (e.type === 'clear') for (const b of e.blocks) wait.add(b);
      if (e.type === 'cannon') for (const b of e.blocks) wait.add(b);
    }
    const held: number[] = [];
    for (const b of s.voided) {
      if (wait.has(b)) held.push(b);
      else model.remove(b);
    }
    if (s.bared.length) model.thaw(s.bared);
    // 一圈一圈搬的关：外面一圈搬完，里面这一圈亮起来（docs/01 1.6）
    if (s.ring && s.ringNow !== this.ringShown) {
      const lit: number[] = [];
      for (let b = 0; b < s.ring.length; b++) if (s.alive[b] && s.ring[b] > this.ringShown && s.ring[b] <= s.ringNow) lit.push(b);
      this.ringShown = s.ringNow;
      if (lit.length) {
        model.thaw(lit);
        sfx('perch');
      }
    }
    s.voided = [];
    s.bared = [];
    s.groups.forEach((g, i) => {
      const was = this.groupLeft[i] ?? g.left;
      this.groupLeft[i] = g.left;
      if (was === g.left) return;
      if (g.left <= 0) {
        model.meltBox(GROUP_ID + i);
        fx.sparkle(this.fly, 0, this.g.mid, 14, 160);
        sfx('unlock');
        buzz('medium');
      } else if (g.kind !== 'gate') model.wear(GROUP_ID + i, 1 - g.left / g.cells.length);
    });
    return held;
  }

  /** 整块的各还剩几块（变了才动画面） */
  private groupLeft: number[] = [];

  // ---------------------------------------------------------------- 开局的机关说明

  /** 这一关有的机关：开局弹一个框，一页一样（动画 + 一句话），点「知道了」才开始；弹框开着局内不走（ui/howto.ts 的 mechsPopup）。代打、录屏不弹 */
  private showMechs(): void {
    const ids = this.mechTips;
    this.mechTips = [];
    if (ids.length === 0 || this.ended || this.arg.demo || App.flags.autoplay) return;
    mechsPopup(ids, () => undefined);
  }

  /** 点「?」：这一关的玩法说明 */
  private tapHelp(): void {
    if (this.ended || this.arg.demo) return;
    sfx('tap');
    levelHowto(mechsOf(this.lv), () => undefined);
  }

  /** 碰了屏幕：横幅收起 */
  private dismissIntro(): void {
    if (this.kindBannerNode) this.dismissKindBanner();
  }

  /** 大嘴：一道影子扫过，这种颜色的果粒和家一口吞掉 */
  private gulp(color: number, blocks: number[], homes: number[], held: readonly number[]): void {
    const { model, critters } = this;
    if (!model || !critters) return;
    sfx('gulp');
    buzz('heavy');
    const sweep = App.config.play.view.sweep;
    this.settleAt = this.clock + sweep + 0.4;
    void this.beak(sweep);
    fx.delay(this.fly, sweep * 0.45, () => {
      if (!this.model) return;
      const o = [0, 0, 0];
      blocks.forEach((b, i) => {
        model.blockAt(b, o);
        if (i % Math.max(1, Math.ceil(blocks.length / 24)) === 0) critters.spray(o, this.rgbs[color], model.blockPx, 2);
      });
      for (const b of held) model.remove(b);
      fx.trauma(this.stage, 0.4, 14);
      for (const h of homes) this.slots.leave(h, () => undefined, 0.2);
      this.refreshHud();
    });
  }

  /**
   * 大炮（主人 2026-12-05，docs/ux/skillbar.md 第 5 节）：炮从左边推进来，对着点中的地方打一炮——炮身往后一坐、炮口冒白光，
   * 黑炮弹划一道弧线落下，那一片的块各带自己的颜色炸成碎块飞散，冲击波、震屏；抵完的家走掉，别的家数字跟着少；打完炮退出去
   */
  private cannon(blocks: readonly number[], homes: readonly number[], held: readonly number[]): void {
    const { model, critters, s } = this;
    if (!model || !critters) return;
    const hold = new Set(held);
    const AIM = 0.32;
    const FLY = 0.42;
    const W = 230;
    this.settleAt = Math.max(this.settleAt, this.clock + AIM + FLY + 0.5);
    const to = this.aim ?? { x: 0, y: this.g.mid };
    this.aim = null;
    const base = new Vec3(-Screen.W / 2 + W * 0.6, this.g.slot.y + 230, 0);
    const n = img(this.fly, 'icon/skill_cannon', W, W, 'cannon');
    at(n, base.x - W * 1.3, base.y);
    tween(n).to(AIM, { position: base }, { easing: 'backOut' }).start();
    sfx('slot');
    // 炮口在图的 (0.78, 0.2)
    const muzzle = { x: base.x + W * 0.28, y: base.y + W * 0.3 };
    fx.delay(this.fly, AIM, () => {
      if (!this.model || !n.isValid) return;
      tween(n)
        .to(0.06, { position: new Vec3(base.x - 24, base.y - 12, 0), scale: new Vec3(1.08, 0.92, 1) })
        .to(0.2, { position: base, scale: new Vec3(1, 1, 1) }, { easing: 'quadOut' })
        .start();
      fx.sparkle(this.fly, muzzle.x, muzzle.y, 10, 80, COLOR.white, 32);
      sfx('hit', 0, 0.9);
      buzz('medium');
      const ball = cannonBall(this.fly, new Color(70, 74, 98, 255));
      at(ball, muzzle.x, muzzle.y);
      const peak = Math.max(muzzle.y, to.y) + 180;
      const pos = new Vec3();
      tween(ball)
        .to(
          FLY,
          {},
          {
            onUpdate: (_, r = 0) => {
              const u = 1 - r;
              pos.set(u * u * muzzle.x + 2 * u * r * ((muzzle.x + to.x) / 2) + r * r * to.x, u * u * muzzle.y + 2 * u * r * peak + r * r * to.y, 0);
              ball.setPosition(pos);
              ball.angle = -r * 540;
            },
          },
        )
        .call(() => {
          ball.destroy();
          if (!this.model) return;
          const o = [0, 0, 0];
          const every = Math.max(1, Math.ceil(blocks.length / 28));
          blocks.forEach((b, i) => {
            if (i % every === 0) {
              model.blockAt(b, o);
              critters.spray(o, this.rgbs[s.vox.color[b]], model.blockPx, 3);
            }
            if (hold.has(b)) model.remove(b);
          });
          fx.ring(this.fly, to.x, to.y, 40, 240, COLOR.white, 0.4);
          fx.sparkle(this.fly, to.x, to.y, 18, 190, new Color(255, 200, 80, 255), 38);
          fx.trauma(this.stage, 0.5, 16);
          sfx('gulp', 0, 0.7);
          buzz('heavy');
          for (const h of homes) this.slots.leave(h, (x, y) => fx.sparkle(this.fly, x, y, 8, 70, COLOR.white, 26), 0.2);
          for (const [, h] of s.homes()) this.slots.recount(h);
          this.refreshHud();
        })
        .start();
    });
    fx.delay(this.fly, AIM + FLY + 0.25, () => {
      if (!n.isValid) return;
      tween(n)
        .to(0.32, { position: new Vec3(base.x - W * 1.3, base.y, 0) }, { easing: 'backIn' })
        .call(() => n.destroy())
        .start();
    });
  }


  /** 手套抓着那个家送到工作位（docs/ux/skillbar.md 第 5 节）：抓点在图的 (0.5, 0.85) */
  private async gloveShow(x: number, y: number, slot: number): Promise<void> {
    await loadFrames(['play/glove']).catch(() => undefined);
    if (ui.currentName !== 'game') return;
    const open = cell('play/glove', 2, 0);
    const shut = cell('play/glove', 2, 1);
    if (!open || !shut) return;
    const H = 156;
    const up = H * 0.35 + 18;
    const n = img(this.fly, 'play/glove', 130, H, 'glove');
    setFrame(n, shut, 130, H);
    at(n, x, y + up);
    const to = new Vec3(this.slots.slotX(slot), this.slots.homeY() + up, 0);
    const op = opacity(n);
    tween(n)
      .to(App.config.play.view.homeFly, { position: to }, { easing: 'sineInOut' })
      .call(() => setFrame(n, open, 130, H))
      .delay(0.08)
      .to(0.22, { position: new Vec3(to.x, to.y + 90, 0) }, { easing: 'quadIn', onUpdate: (_, r = 0) => (op.opacity = 255 * (1 - r)) })
      .call(() => n.destroy())
      .start();
  }

  /** 大嘴青蛙从左跳到右：张着嘴蹬腿冲到模型上，一口闭嘴鼓腮，跳出去 */
  private async beak(dur: number): Promise<void> {
    await loadFrames(['play/beak']).catch(() => undefined);
    if (ui.currentName !== 'game') return;
    const W = 480;
    const H = 384;
    const frames = [0, 1, 2].map((i) => cell('play/beak', 3, i));
    const n = img(this.fly, 'play/beak', W, H, 'beak');
    const y = this.g.mid;
    const show = (i: number): void => {
      const f = frames[i];
      if (f) setFrame(n, f, W, H);
    };
    show(0);
    // 嘴口在图的 (0.67, 0.42)：冲到头时嘴口正对模型中心
    const mouth = new Vec3(-0.17 * W, y - 0.08 * H, 0);
    at(n, -Screen.W / 2 - W / 2, mouth.y + 70);
    let t = 0;
    const kick = (): void => {
      if (!n.isValid || t < 0) return;
      t++;
      show(t % 2);
      fx.delay(n, 0.11, kick);
    };
    kick();
    tween(n)
      .to(dur * 0.45, { position: mouth }, { easing: 'quadIn' })
      .call(() => {
        t = -1;
        show(2);
        fx.punch(n, 1.1, 0.2);
      })
      .delay(dur * 0.08)
      .to(dur * 0.47, { position: new Vec3(Screen.W / 2 + W / 2, mouth.y + 170, 0) }, { easing: 'quadIn' })
      .call(() => n.destroy())
      .start();
  }

  // ---------------------------------------------------------------- 过关

  private won = false;
  /** 已经结算好的这一局（settleWin），演完了去哪一页 */
  private winGo: Flow.WinGo | null = null;

  /**
   * 最后一块被抓起：先结算、存档（Flow.settleWin，演的时候被杀掉也不丢），再演——那只小家伙带它进家（最多 0.8 秒）→
   * 小家伙们从上面的家里飞出来欢呼、彩纸 → 结算页。任何时候点一下直接到结算页
   */
  private winShow(): void {
    this.model?.meltBox(GLASS_ID);
    this.ended = true;
    this.won = false;
    this.winGo = Flow.settleWin(this);
    const p = App.config.play.rules;
    const skip = box('skip', this.fly, Screen.W, Screen.H);
    onTap(skip, () => this.winDone(), { press: 0, sound: null });
    fx.delay(this.fly, (p.grab + p.back) / this.s.speed, () => {
      if (this.won) return;
      this.cheer();
      fx.delay(this.fly, 0.35, () => {
        if (this.won) return;
        celebrate(this.under, this.stage, this.fly, this.g.fieldTop, this.g.fieldBottom);
        fx.delay(this.fly, Number(App.config.ui.win.celebrate ?? 1), () => this.winDone());
      });
    });
  }

  /** 一群小家伙从上面的家里飞出来，在门前排成两道弧跳着欢呼 */
  private cheer(): void {
    sfx('cheer');
    this.top.cheer(this.fly);
    const n = App.config.play.view.cheer;
    const size = App.config.play.critter.max;
    const wide = Math.min(600, Screen.innerW - 130);
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) - 0.5 : 0;
      const row = i % 2;
      const x = u * wide * (row === 0 ? 1 : 0.82);
      const y = this.top.y - 130 - row * 92 + Math.abs(u) * 70;
      this.critters?.cheer(this.rgbs[i % this.rgbs.length], size * 1.1, this.top.x, this.top.y, x, y, Math.abs(u) * 0.22 + row * 0.05);
    }
  }

  private winDone(): void {
    if (this.won || ui.currentName !== 'game') return;
    this.won = true;
    Flow.showWin(this, this.winGo);
  }

  // ---------------------------------------------------------------- 每帧

  private frame(real: number): void {
    const m = this.model;
    if (!m || !this.s || !this.node.active) return;
    const dt = Math.min(MAX_TICK, real);
    const halted = this.paused || ui.currentName !== 'game' || popupCount() > 0;
    this.turnModel(dt, halted);
    this.place(halted ? 0 : dt);
    if (!halted) this.step(dt);
    if (!this.model) return;
    // 震屏、顿一下：三维跟着界面挪同样的量
    const q = this.stage.position;
    stage3d.shift(q.x, q.y, this.stage.scale.x);
    this.behind.setPosition(q.x, q.y, 0);
    this.behind.setScale(this.stage.scale.x, this.stage.scale.x, 1);
    m.update(halted ? 0 : dt);
  }

  /** 模型摆在哪、多大：照现在的朝向取景；进场从下面升起、转半圈；续玩时往上让 */
  private place(dt: number): void {
    const m = this.model;
    if (!m) return;
    const cfg = App.config.play.view;
    let { room, shot } = this.g;
    if (this.slide) {
      const k = this.slide;
      k.t = Math.min(1, k.t + dt / 0.3);
      const e = k.t * k.t * (3 - 2 * k.t);
      const a = k.from;
      const mix = (u: number, v: number): number => u + (v - u) * e;
      room = { ...room, bottom: mix(a.room.bottom, room.bottom) };
      shot = { px: mix(a.shot.px, shot.px), y: mix(a.shot.y, shot.y) };
      if (k.t >= 1) this.slide = null;
    }
    let low = 0;
    const intro = this.introLeft > 0;
    if (intro) {
      this.introLeft = Math.max(0, this.introLeft - dt);
      const e = 1 - Math.pow(this.introLeft / cfg.intro, 3);
      m.spin = -cfg.introTurn * (1 - e);
      low = (1 - e) * ((this.g.fieldTop - this.g.fieldBottom) * 0.9 + 120);
    }
    const now = shotAt(this.outline, m.turn, room, shot);
    m.place(0, now.y - low, now.px);
    this.critters?.scaleTo(now.px, now.px * this.s.vox.radius);
  }

  private step(dt: number): void {
    const { s } = this;
    const m = this.model as ModelView;
    this.clock += dt;
    this.critters?.update(dt);
    this.top.update(dt);
    this.slots.update(dt);
    this.queue.update();
    if (this.ended) return;
    if (this.introLeft > 0) return;
    if (s.status === Status.PLAYING) {
      this.runSpeed(dt);
      const ev = Rules.tick(s, dt, { eye: m.eye });
      if (ev.length) this.play(ev);
    }
    if (this.ended || s.status !== Status.PLAYING) return;
    if (this.clock >= this.moodAt) {
      this.moodAt = this.clock + 0.25;
      this.slots.moods(s, s.look);
      this.refreshHud();
      this.refreshSpeed();
    }
    if ((this.picking === 'clear' && this.pickColor < 0) || this.picking === 'cannon') {
      this.pickClock += dt;
      m.glow(1 + 0.12 * Math.sin((this.pickClock * Math.PI * 2) / 0.9));
    }
    if (this.tutor && !this.tutorNode && !this.picking) Flow.checkTutorial(this);
    if (this.arg.demo === 'route' || App.flags.autoplay) this.auto(dt);
  }

  // ---------------------------------------------------------------- 机器人代打、演示

  /** 代打加快：小鸟按 demo.speed 倍飞、不扣 2 倍时长。录屏（?fast=）按平时的速度 */
  private get botFast(): boolean {
    return App.flags.autoplay && !App.flags.rec && !this.arg.demo;
  }

  /** 有空位就点会打的挑的那一列；有等着的家就转过去（边转边点）。每步停多久见 game_ui.json 的 demo */
  private auto(dt: number): void {
    this.autoT += dt;
    if (this.autoT < this.autoWait) return;
    const { s } = this;
    this.autoT = 0;
    this.autoWait = this.arg.demo ? App.config.ui.demo.ring + App.config.ui.demo.gap : this.humanPause();
    if (!this.autoTurn) {
      const rot = rotateHint(s, (this.model as ModelView).pose);
      if (rot) this.autoTurn = { dir: rot.dir, left: rot.deg };
    }
    if (App.flags.autoplay && this.autoItem()) return;
    if (!Rules.canTap(s)) return;
    const next = this.botPick();
    if (next >= 0) this.doTap(next);
  }

  /** 会打的挑哪一列（core/critters/fast.ts）：当场搬得完的先上，再往前看一步。都上不了就等在途的回来，没有在途的随便点一列 */
  private botPick(): number {
    const { s, lv, modelData: m } = this;
    if (!this.bot || this.bot.slots !== s.slots.length) this.bot = new Sim(m, s.slots.length, extraOf(lv), App.config.play.rules.shown);
    const sim = this.bot;
    sim.load(s, queueOf(s.columns, levelColors(lv, m)));
    sim.settle();
    const can = s.columns.map((_, i) => i).filter((i) => Rules.tapBlock(s, i) === null);
    const open = sim.legal().filter((i) => can.includes(i));
    if (open.length > 0) return sim.pick('plan', open, new Rng(1));
    return s.critters.length === 0 ? (can[0] ?? -1) : -1;
  }

  /** 代打能用的道具：没选过就是全部 */
  private autoItems(): string[] {
    return App.flags.autoItems ?? Skills.ids(App.config.eco);
  }

  /** 机器人用道具（只用选上的、不扣库存；默认三样都选上）：没得点了，或者只剩一个空位、手上的都没活了，才用；每样一局最多两次 */
  private autoItem(): boolean {
    const { s } = this;
    const list = this.autoItems();
    if (list.length === 0 || s.critters.length > 0) return false;
    const idle = Array.from(s.homes()).filter(([, h]) => !Rules.seeable(s, h.c)).length;
    if (Rules.canTap(s) && !(s.freeSlots <= 1 && idle >= s.slots.length - 1)) return false;
    const go = (id: string, step: () => GameEvent[]): boolean => {
      if (!list.includes(id) || !this.skills.unlocked(id) || (this.used[id] ?? 0) >= 2) return false;
      const ev = step();
      if (ev.length === 0) return false;
      this.used[id] = (this.used[id] ?? 0) + 1;
      if (id === 'glove') sfx('glove');
      this.act(() => ev);
      return true;
    };
    if (go('slot', () => Rules.useSlot(s))) return true;
    // 手套：后排里颜色现在就有活的
    if (
      go('glove', () => {
        for (let r = 1; r < App.config.play.rules.shown; r++)
          for (let c = 0; c < s.columns.length; c++) {
            const it = s.columns[c][r];
            if (it?.t === 'home' && Rules.canGlove(s, c, r) && Rules.anyExposed(s, s.colors.indexOf(it.c))) return Rules.useGlove(s, c, r);
          }
        return [];
      })
    )
      return true;
    // 大嘴：吞手上占位最多的颜色
    return go('clear', () => {
      const n = new Map<number, number>();
      for (const [, h] of Array.from(s.homes())) n.set(h.c, (n.get(h.c) ?? 0) + 1 + (Rules.seeable(s, h.c) ? 0 : 1));
      const best = Array.from(n.entries()).filter(([c]) => Rules.clearable(s, c) > 0).sort((a, b) => b[1] - a[1])[0];
      return best ? Rules.useClear(s, best[0]) : [];
    });
  }

  /** 机器人代打每步停多久：一律 step 秒。录屏：fast 停 fastPause 秒；slow 停 pause 秒、偶尔想久一点（slow 秒），像真人在点 */
  private humanPause(): number {
    const d = App.config.ui.demo;
    if (!App.flags.rec) return d.step;
    const [a, b] = App.flags.rec === 'fast' ? d.fastPause : Math.random() < d.slowChance ? d.slow : d.pause;
    return a + Math.random() * (b - a);
  }

  // ---------------------------------------------------------------- 难关横幅、道具教学

  /** 开局说明看完后：难关、超难关出横幅 */
  showIntro(): void {
    const kind = this.arg.daily || this.arg.demo ? 'normal' : this.kind;
    if (this.ended) return;
    if (kind === 'normal') return this.showMechs();
    const b = kindBanner(this.stage, kind);
    this.kindBannerNode = b;
    const y = Screen.H * 0.12;
    at(b, -Screen.W, y);
    sfx('warn');
    const cfg = App.config.ui.kindBanner;
    tween(b)
      .to(cfg.slideIn, { position: new Vec3(0, y, 0) }, { easing: 'backOut' })
      .delay(cfg.hold)
      .call(() => this.dismissKindBanner())
      .start();
  }

  private dismissKindBanner(): void {
    const b = this.kindBannerNode;
    if (!b || !b.isValid) return;
    this.kindBannerNode = null;
    this.showMechs();
    Tween.stopAllByTarget(b);
    const tag = this.kindTagNode;
    const to = tag && tag.isValid ? tag.position.clone() : new Vec3(Screen.W, b.position.y, 0);
    tween(b)
      .to(App.config.ui.kindBanner.fly, { position: to, scale: new Vec3(0.2, 0.2, 1) }, { easing: 'quadIn' })
      .call(() => {
        b.destroy();
        if (tag && tag.isValid) fx.squash(tag, 1.2);
      })
      .start();
  }

  /** 新道具教学：压暗全屏，只留这个道具键能点，上方吉祥物说一句它干什么 + 手指 */
  startTutorial(id: string, onUse: () => void): void {
    const key = this.skills.key(id);
    if (!key || this.tutorNode) return;
    const layer = box('tutor', this.stage, Screen.W * 2, Screen.H * 2);
    this.tutorNode = layer;
    const shade = tint(layer, Screen.W * 2, Screen.H * 2, COLOR.dim, 'shade');
    blockInput(shade);
    opacity(shade).opacity = 0;
    tween(opacity(shade)).to(0.2, { opacity: 255 }).start();
    const o = new Vec3();
    (layer.getComponent(UITransform) as UITransform).convertToNodeSpaceAR(key.worldPosition, o);
    const copy = slice(layer, 'skin/f_card', 132, 132, 'copy');
    at(copy, o.x, o.y);
    at(img(copy, `icon/skill_${id}`, 92, 92, 'icon'), 0, 14);
    const name = text(copy, skillName(id), 22, { color: TEAL, outline: null });
    at(name.node, 0, -46);
    onTap(copy, () => {
      this.endTutorial();
      onUse();
    });
    bubble(layer, tr(`SKILL_TIP_${id.toUpperCase()}`), Screen.left + 78, o.y + 176, Screen.innerW - 190);
    addFinger(copy);
    sfx('unlock');
  }

  endTutorial(): void {
    this.tutor = '';
    this.tutorNode?.destroy();
    this.tutorNode = null;
  }

  /** 特效层（流程里飘字用） */
  fxLayer(): Node {
    return this.fly;
  }

  // ---------------------------------------------------------------- 调试（截图审查用，gsDebug）

  /** 把工作位占满、当场判卡关，看续玩窗 */
  debugStuck(): void {
    for (let i = 0; this.s.freeSlot >= 0 && i < 40; i++) this.doTap(i % this.s.columns.length);
    this.s.status = Status.STUCK;
    this.s.reason = 'SLOTS';
    fx.delay(this.fly, 0.6, () => Flow.stuck(this));
  }

  /** 一种颜色一种颜色地吞掉，看过关演出 */
  debugWin(): void {
    this.s.colors.forEach((_, c) => this.s.status === Status.PLAYING && this.act(() => Rules.useClear(this.s, c)));
  }
}

/** 炮弹：一个圆球，那栋家的颜色，左上一点高光、深色描边 */
function cannonBall(parent: Node, c: Color): Node {
  const n = new Node('ball');
  n.layer = parent.layer;
  parent.addChild(n);
  n.addComponent(UITransform).setContentSize(64, 64);
  const g = n.addComponent(Graphics);
  const dark = new Color(Math.round(c.r * 0.55), Math.round(c.g * 0.55), Math.round(c.b * 0.55), 255);
  g.fillColor = dark;
  g.circle(0, 0, 30);
  g.fill();
  g.fillColor = c;
  g.circle(-1, 1, 26);
  g.fill();
  g.fillColor = new Color(255, 255, 255, 170);
  g.circle(-9, 10, 8);
  g.fill();
  return n;
}
