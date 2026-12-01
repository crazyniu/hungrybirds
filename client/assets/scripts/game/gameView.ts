// 局内页面（docs/ux/game-layout.md）：顶上正中是上面的家，往下 3D 场地 → 工作位 → 队列 → 道具栏。
// 规则在 core/critters 里结算，这里每帧推进一次、按事件播表现（动画不挡操作）：小家伙从工作位的家里出来，飞过去把方块抓起来、飞进上面的家。
// 小家伙群在 critters.ts，上面的家在 topHome.ts，过关庆祝在 winFx.ts，引导件在 guide.ts，流程在 flow.ts。
import { Color, EventTouch, Graphics, Label, Node, Tween, UITransform, Vec3, tween } from 'cc';
import * as Skills from '../core/meta/skills';
import * as Speed from '../core/meta/speed';
import * as Meta from '../core/meta/meta';
import * as PlayerData from '../core/meta/playerData';
import { LevelData, mechsOf } from '../core/critters/level';
import { perchOf } from '../core/critters/perch';
import { Room, Shot, corners, halfWidth, shotAt, shotFor } from '../core/critters/frame';
import { rotateHint, rotateSearch, tapHint, waiting } from '../core/critters/hint';
import { Rgb, rgbOf } from '../core/critters/mesh';
import * as Rules from '../core/critters/rules';
import { GameEvent, GameState, Status } from '../core/critters/rules';
import { backdropFit, themeKey } from '../core/critters/theme';
import { DragDir, startTurn, turned } from '../core/critters/turn';
import type { LevelKind } from '../core/levelKind';
import { App } from '../services/app';
import { buzz, sfx } from '../services/audio';
import * as fx from '../ui/fx';
import { tr } from '../ui/i18n';
import { at, box, COLOR, fit, hex, iconButton, img, lazyImg, onTap, opacity, setInk, size, sizeOf, slice, text, textWidth, tint, blockInput, resizeSlice, setFrame } from '../ui/kit';
import { Screen } from '../ui/screen';
import { cell, gameFrames, loadFrames, hasFrame } from '../ui/res';
import { popupCount } from '../ui/popup';
import { skillName } from '../ui/popups';
import { Page, ui } from '../ui/shell';
import { LAYER_BG, stage3d } from '../ui/stage3d';
import { everyFrame } from '../ui/ticker';
import { lab } from '../devtools/levelLab';
import * as TestMode from '../devtools/testMode';
import { Critters } from './critters';
import { ModelView } from './field';
import * as Flow from './flow';
import { bubble, dropGuide, hintRing, pointAt, swipe, turnArrow } from './guide';
import { HomeColor, HomeLayers, homeColor, numLabel } from './homeView';
import { labSlots } from './labHooks';
import { kindBanner, kindTag, levelKind } from './levelKind';
import { QUEUE_H, QueuePick, QueueView } from './queue';
import { SkillBar, addFinger } from './skillbar';
import { SlotGeom, SlotRow } from './slots';
import { SPEED_H, SpeedKey, speedPopup } from './speedKey';
import { TopHome, TopSpot, topSpot } from './topHome';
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
const HUD_X = 20;
/** 工作位、备用位各多高 */
const SLOTS_H = 150;
const SPARE_H = 104;
/** 宽高比超过它算横宽屏，背景用宽的那张 */
const WIDE = 0.6;
/** 深青色的字（浅色场地上） */
const TEAL = hex('#0B6273');
/** 每秒最多响几次的小声音：隔这么久才再响 */
const SOUND_GAP = 0.08;
/** 队首取不了的时候说哪一句 */
const REFUSE: Partial<Record<Rules.TapBlock, string>> = { snow: 'TIP_SNOW', lock: 'TIP_LOCK', group: 'TIP_GROUP', room: 'TIP_ROOM', walnut: 'TIP_WALNUT', shutter: 'TIP_SHUTTER', knot: 'TIP_KNOT' };
/** 冰晶区的牌多大、说明气泡停几秒 */
const ICE_TAG = 92;
const MECH_TIP_SECONDS = 7;

/** 一个冰晶区的牌：还要几次入槽；c = 这一区的中心（格子坐标） */
/** 果壳罩在 ModelView 里的冰块编号从这儿起（和冰晶区的错开） */
const SHELL_ID = 100;

interface IceTag {
  node: Node;
  label: Label;
  c: [number, number, number];
}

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
  /** 这一关的金果粒有几块（结算多给金币用） */
  get gold(): number {
    return this.s?.gold ?? 0;
  }
  arg!: GameArg;
  /** 局内时钟（秒） */
  clock = 0;
  moved = false;
  /** 这一局的每日任务进度记过了没有（Flow.endRun） */
  tallied = false;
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
  private iceTags: (IceTag | null)[] = [];
  /** 果壳罩的牌（还要鹦鹉敲几下）：和冰晶区的牌一个做法，冰块的编号从 SHELL_ID 起 */
  private shellTags: (IceTag | null)[] = [];
  /** 还没说的机关说明 */
  private mechTips: string[] = [];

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
  private idle = 0;
  private ring: Node | null = null;
  private arrow: Node | null = null;
  private arrowAt = 0;
  private search: Generator<void, { dir: DragDir; deg: number; home: number } | null, void> | null = null;
  private searchAt = 0;
  private moodAt = 0;
  private guide: '' | 'tap' | 'taps' | 'swipeX' | 'swipeY' | 'speed' | 'mech' = '';
  private guideNode: Node | null = null;
  private guideBubble: Node | null = null;
  private guideTurned = 0;
  /** 每一列上次点上去的时刻（快速连点只算一下） */
  private tapAt: number[] = [];
  /** 「指一下 2 倍键」还剩几秒 */
  private guideLeft = 0;

  // ---- 选取（手套、大嘴）
  private picking: '' | 'glove' | 'clear' = '';
  private pickColor = -1;
  private pickDone: ((use: () => GameEvent[]) => boolean) | null = null;
  private pickClock = 0;

  // ---- 声音、代打
  private chirpAt = -1;
  private grabAt = -1;
  private grabStreak = 0;
  private autoT = 0;
  private autoWait = 1;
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

  private async start(): Promise<void> {
    ui.busy(true);
    this.ended = true;
    this.drop3d();
    this.clearLayers();
    const { config, save } = App;
    const id = this.arg.level;
    const file = Meta.levelFile(id, config.levelCount);
    const custom = lab.override(file);
    const ease = custom && typeof custom.ease === 'number' ? custom.ease : this.arg.daily || this.arg.demo ? 0 : Meta.easeFor(save.data, config.eco, id);
    try {
      // 读不下来（微信断网、这一关还没做）就提示、回主页，不扣命
      const { lv, model } = await config.loadLevel(file);
      await loadFrames([...gameFrames(), this.backdrop().key]).catch((e: unknown) => console.warn('局内的图没读全', e));
      this.lv = lv;
      this.s = GameState.fromLevel(lv, model, config.play.rules, this.arg.demo ? lv.check.seed : Date.now() >>> 0, ease);
      const extra = this.arg.demo ? 0 : labSlots();
      if (extra > 0) this.s.slots.push(null);
      else if (extra < 0 && this.s.slots[this.s.slots.length - 1] === null) this.s.slots.pop();
    } catch (e) {
      console.warn('关卡读不出来', e);
      ui.toast(tr('BOOT_FAIL'));
      ui.go('home');
      return;
    } finally {
      ui.busy(false);
    }
    // 读的时候已经离开了（返回键、切页）
    if (ui.currentName !== 'game') return;
    if (!Flow.payDaily(this)) return;
    this.clock = 0;
    this.tapAt = [];
    this.settleAt = 0;
    this.moved = false;
    this.tallied = false;
    this.ended = false;
    this.paused = false;
    this.used = {};
    this.freebies = 0;
    this.extras = 0;
    this.adRevives = 0;
    this.autoT = 0;
    this.autoWait = 1;
    this.autoTurn = null;
    this.idle = 0;
    this.still = 0;
    this.pendX = this.pendY = 0;
    this.finger = null;
    this.slide = null;
    this.spareOn = this.s.spare.length > 0;
    this.arrowAt = 0;
    this.searchAt = 0;
    this.search = null;
    this.guide = '';
    this.picking = '';
    this.pickDone = null;
    this.grabStreak = 0;
    this.chirpAt = this.grabAt = this.turnSound = -1;
    // 统计（Firebase Analytics 推荐的 level_start，coins 是开局时手里的金币）；演示、机器人代打、测试模式不记
    if (!this.arg.demo && !App.flags.autoplay && !TestMode.isOn()) App.platform.track('level_start', { level_name: String(id), level: id, daily: !!this.arg.daily, coins: App.save.data.coins });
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
    this.model = new ModelView(stage3d.root, this.s.vox, this.rgbs, p.view.fade, this.s.grid, Uint8Array.from(this.s.boxOf, (i, b) => ((i >= 0 && this.s.ice[i] > 0) || (this.s.shellOf[b] >= 0 && this.s.shell[this.s.shellOf[b]] > 0) ? 1 : 0)));
    this.model.turn = startTurn(this.lv.view);
    this.outline = corners(this.s.vox);
    this.critters = new Critters(stage3d.root, p.critter, App.config.theme.critter, p.rules.maxFlying + 8);
  }

  // ---------------------------------------------------------------- 版式

  /** 窗口变了能不能现在重画：过关演出、教学、开局、选取、家正飞着时等一等 */
  override canRelayout(): boolean {
    return !!this.s && !this.ended && !this.paused && !this.tutorNode && !this.kindBannerNode && !this.guide && !this.picking && this.introLeft <= 0 && !this.slide && this.s.status === Status.PLAYING && this.clock >= this.settleAt;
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
    const queueTop = skillY + 66 + 14 + QUEUE_H;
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
    this.ring = null;
    this.arrow = null;
    this.guideNode = null;
    this.guideBubble = null;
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
    this.buildIce(box('ice', this.stage));
    this.hud(hud);
    this.slots = new SlotRow(box('slots', this.behind), new HomeLayers(box('homes', this.behind), 'home'), cfg, (c) => this.colors[c]);
    this.slots.build(g.slot, this.s);
    this.queue = new QueueView(queueLayer, (name) => this.colorByName.get(name) as HomeColor, cfg.advance, App.config.play.rules.shown, (p) => this.tapQueue(p));
    this.queue.build(g.queueTop, this.s);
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
    // 牌最宽到上面的家左边
    fit(title, -this.top.half - 8 - x - 40, 34, 22);
    const w = Math.max(116, Math.round(textWidth(title) + 40));
    resizeSlice(card, w, LEVEL_H);
    at(card, x + w / 2, g.hudY);
    // 关卡名（这一关拼的是什么）：牌子下面一行小字；难关的牌再往下排
    let below = g.hudY - LEVEL_H / 2 - 8;
    const nameKey = `MODEL_${this.lv.model.toUpperCase()}`;
    const name = this.arg.daily ? nameKey : tr(nameKey);
    if (name !== nameKey) {
      const l = text(hud, name, 26, { align: 'left', color: hex('#0B6273') });
      fit(l, -this.top.half - 8 - x, 26, 18);
      at(l.node, x + 6, below - 14);
      below -= 34;
    }
    this.kindTagNode = null;
    if (this.kind !== 'normal') {
      const tag = (this.kindTagNode = kindTag(hud, this.kind, 36));
      at(tag, x + sizeOf(tag).w / 2, below - 18);
    }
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
    this.s.speed = this.arg.demo ? 1 : Speed.factor(App.save.data, App.config.eco, this.progress);
    this.speedKey?.refresh(this.progress);
  }

  /** 点 2 倍键：开 / 关；没时长了弹购买窗 */
  private tapSpeed(): void {
    if (this.arg.demo || this.ended || this.paused) return;
    this.poke();
    if (this.guide === 'speed') this.endGuide('tut_speed');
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
    if (this.s.speed === 1 || this.s.hold) return;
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
    const stuckish = playing && this.moved && free <= cfg.skillNudgeFree && s.critters.length === 0 && !Array.from(s.homes()).some(([, h]) => Rules.anyExposed(s, h.c));
    const ids = stuckish ? cfg.rescueSkills.filter((id) => this.skillUsable(id)) : [];
    this.skills.nudge(ids, ids.length > 0 ? (cfg.nudgeHand.find((id) => ids.includes(id)) ?? null) : null);
    // 手里有能救场的：卡关成立后多等一会儿再弹续玩窗（docs/01 1.10）
    const r = App.config.play.rules;
    s.patience = cfg.rescueSkills.some((id) => this.skillReady(id)) ? r.stuckWaitRescue : r.stuckWait;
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
    this.guideDrag(dx, dy);
  }

  up(id: number, x: number, y: number, tap: boolean): void {
    const f = this.finger;
    if (!f || f.id !== id) return;
    this.finger = null;
    this.still = 0;
    if (tap && !f.drag) this.tapField(x, y);
  }

  private dragStart(): void {
    this.hideArrow(App.config.play.hint.rotateAgain);
    if (this.kindBannerNode) this.dismissKindBanner();
    if (this.clock - this.turnSound > 0.4) {
      this.turnSound = this.clock;
      sfx('turn');
    }
  }

  /** 点在场地、工作位上（没拖） */
  private tapField(x: number, y: number): void {
    if (this.ended || this.paused) return;
    if (this.kindBannerNode) this.dismissKindBanner();
    if (this.guide === 'speed') this.endGuide('tut_speed');
    if (this.picking === 'clear') {
      this.pickAt(x, y);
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
    // 点在等的、别的面有它的：马上出「转一转」
    const r = rotateHint(this.s, this.model!.pose, hit);
    if (r) this.showArrow(r.dir);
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
      const step = Math.min(this.autoTurn.left, dt * 110);
      m.turn = turned(m.turn, this.autoTurn.dir, step);
      this.autoTurn.left -= step;
      if (this.autoTurn.left <= 0) this.autoTurn = null;
      return;
    }
    if (this.finger) return;
    this.still += dt;
    const spin = App.save.data.settings.spin && this.s.status === Status.PLAYING && !this.ended && !this.picking && !this.guide && !this.tutorNode && !this.arrow;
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
    if (this.kindBannerNode) this.dismissKindBanner();
    this.poke();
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
    if (this.guide === 'tap') this.endGuide('tut_tap');
    else if (this.guide === 'taps') this.guideTaps();
    else if (this.guide === 'speed') this.endGuide('tut_speed');
    else if (this.guide === 'mech') this.nextMechTip();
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
    this.poke();
    if (this.moved) return;
    this.moved = true;
    Flow.onFirstMove(this);
  }

  /** 动了一下：闲着的提示收起、重新数 */
  private poke(): void {
    this.idle = 0;
    dropGuide(this.ring);
    this.ring = null;
  }

  private tapSkill(id: string): void {
    this.poke();
    if (this.kindBannerNode) this.dismissKindBanner();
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

  // ---------------------------------------------------------------- 选取：手套、大嘴（docs/ux/skillbar.md）

  /** 进选取：派停住；选好了调 done（它扣道具、成了再算效果），取消不扣 */
  startPick(id: 'glove' | 'clear', done: (use: () => GameEvent[]) => boolean): void {
    this.poke();
    this.hideArrow(0);
    this.picking = id;
    this.pickDone = done;
    this.pickColor = -1;
    this.pickClock = 0;
    this.s.hold = true;
    // 演出的图这时候先读，选好了马上就能演
    void loadFrames([id === 'glove' ? 'play/glove' : 'play/beak']).catch(() => undefined);
    this.tip(tr(id === 'glove' ? 'UI_GLOVE_PICK' : 'UI_CLEAR_PICK'));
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
        const b = m.pick(x + Math.cos(a) * r, y + Math.sin(a) * r, this.s.grid);
        if (b >= 0) return this.pickColorOf(this.s.vox.color[b]);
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

  /** 按事件播表现：赢了演完调 Flow.win，卡关调 Flow.stuck */
  play(events: GameEvent[]): void {
    const { s, g } = this;
    const p = App.config.play;
    const model = this.model;
    const { critters } = this;
    if (!model || !critters) return;
    const sp = s.speed;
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
        for (const b of e.blocks) this.model?.remove(b);
        if (e.blocks.length) {
          fx.sparkle(this.fly, 0, g.mid, 16, 200);
          sfx('unlock');
          buzz('medium');
        }
      } else if (e.type === 'cage') {
        this.slots.cage(e.slot, e.left);
        if (e.left === 0) sfx('slot');
      } else if (e.type === 'dispatch') {
        const door = this.slots.dispatch(e.home, e.left) ?? { x: 0, y: g.slot.y };
        const spot = perchOf(s.vox, s.grid, s.outside, e.block, model.eye);
        critters.send(e.critter, door.x, door.y, this.rgbs[e.color], model, spot, e.seconds);
        this.chirp();
      } else if (e.type === 'grab') {
        const c = s.vox.color[e.block];
        model.remove(e.block);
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
        this.gulp(e.color, e.blocks, e.homes);
      } else if (e.type === 'stuck') {
        this.hideArrow(0);
        this.poke();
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
      model.remove(b);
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

  /** 冰晶区少一次；到 0 就化开 */
  private iceTick(box: number, left: number): void {
    const m = this.model;
    if (!m) return;
    const tag = this.iceTags[box];
    if (tag) {
      tag.label.string = String(left);
      fx.squash(tag.node, 1.12);
    }
    if (left > 0) return;
    const blocks: number[] = [];
    this.s.boxOf.forEach((i, b) => i === box && blocks.push(b));
    m.thaw(blocks);
    m.meltIce(box);
    if (tag) {
      fx.sparkle(this.fly, tag.node.position.x, tag.node.position.y, 18, 160);
      tag.node.destroy();
      this.iceTags[box] = null;
    }
    sfx('unlock');
    buzz('medium');
  }

  /** 果壳罩少一下；到 0 就裂开 */
  private shellTick(box: number, left: number): void {
    const m = this.model;
    if (!m) return;
    const tag = this.shellTags[box];
    if (tag) {
      tag.label.string = String(left);
      fx.squash(tag.node, 1.12);
    }
    sfx('perch');
    if (left > 0) return;
    const blocks: number[] = [];
    this.s.shellOf.forEach((i, b) => i === box && blocks.push(b));
    m.thaw(blocks);
    m.meltIce(SHELL_ID + box);
    if (tag) {
      fx.sparkle(this.fly, tag.node.position.x, tag.node.position.y, 18, 160);
      tag.node.destroy();
      this.shellTags[box] = null;
    }
    sfx('unlock');
    buzz('medium');
  }

  /** 冰晶区的牌：跟着模型转 */
  private buildIce(layer: Node): void {
    const { vox, boxOf, ice } = this.s;
    this.iceTags = ice.map((left, i) => {
      if (left <= 0) return null;
      const c: [number, number, number] = [0, 0, 0];
      let n = 0;
      boxOf.forEach((k, b) => {
        if (k !== i) return;
        n++;
        c[0] += vox.x[b] + 0.5;
        c[1] += vox.y[b] + 0.5;
        c[2] += vox.z[b] + 0.5;
      });
      if (n === 0) return null;
      // 这一片外面罩一整块冰
      const frozen: number[] = [];
      boxOf.forEach((k, b) => k === i && this.s.alive[b] && frozen.push(b));
      this.model?.addIce(i, frozen);
      const node = img(layer, 'play/theme/mech_ice', ICE_TAG, ICE_TAG, 'iceTag');
      const label = numLabel(node, 44, hex('#1C6FB0'), 5);
      label.string = String(left);
      at(label.node, 0, -8);
      return { node, label, c: [c[0] / n, c[1] / n, c[2] / n] };
    });
    // 果壳罩：一样的做法，罩子是琥珀色的
    const { shellOf, shell } = this.s;
    this.shellTags = shell.map((left, i) => {
      if (left <= 0) return null;
      const c: [number, number, number] = [0, 0, 0];
      const covered: number[] = [];
      shellOf.forEach((k, b) => {
        if (k !== i || !this.s.alive[b]) return;
        covered.push(b);
        c[0] += vox.x[b] + 0.5;
        c[1] += vox.y[b] + 0.5;
        c[2] += vox.z[b] + 0.5;
      });
      const n = covered.length;
      if (n === 0) return null;
      this.model?.addIce(SHELL_ID + i, covered, true);
      const node = img(layer, hasFrame('play/theme/mech_shell') ? 'play/theme/mech_shell' : 'play/theme/mech_ice', ICE_TAG, ICE_TAG, 'shellTag');
      const label = numLabel(node, 44, hex('#7A3E0C'), 5);
      label.string = String(left);
      at(label.node, 0, -8);
      return { node, label, c: [c[0] / n, c[1] / n, c[2] / n] };
    });
  }

  private placeIce(): void {
    const m = this.model;
    if (!m) return;
    const p = [0, 0, 0];
    for (const t of [...this.iceTags, ...this.shellTags]) {
      if (!t) continue;
      m.pointAt(t.c, p);
      const k = stage3d.dist / (stage3d.dist - p[2]);
      at(t.node, p[0] * k, p[1] * k);
    }
  }

  /** 大嘴：一道影子扫过，这种颜色的果粒和家一口吞掉 */
  private gulp(color: number, blocks: number[], homes: number[]): void {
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
        model.remove(b);
      });
      fx.trauma(this.stage, 0.4, 14);
      for (const h of homes) this.slots.leave(h, () => undefined, 0.2);
      this.refreshHud();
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

  /** 最后一块被抓起：那只小家伙带它进家（最多 0.8 秒）→ 小家伙们从上面的家里飞出来欢呼、彩纸 → 结算。任何时候点一下直接到结算 */
  private winShow(): void {
    this.ended = true;
    this.won = false;
    this.hideArrow(0);
    this.poke();
    this.endGuide();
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
    Flow.win(this);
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
    if (intro && this.introLeft <= 0) this.startGuide();
  }

  private step(dt: number): void {
    const { s } = this;
    const m = this.model as ModelView;
    this.clock += dt;
    this.critters?.update(dt);
    this.top.update(dt);
    this.slots.update(dt);
    this.queue.update();
    this.placeIce();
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
      this.speedKey?.refresh(this.progress);
    }
    if (this.guide === 'speed' && (this.guideLeft -= dt) <= 0) this.endGuide('tut_speed');
    if (this.guide === 'mech' && (this.guideLeft -= dt) <= 0) this.nextMechTip();
    if (this.picking === 'clear' && this.pickColor < 0) {
      this.pickClock += dt;
      m.glow(1 + 0.12 * Math.sin((this.pickClock * Math.PI * 2) / 0.9));
    }
    this.hints(dt);
    if (this.tutor && !this.tutorNode && !this.picking && !this.guide) Flow.checkTutorial(this);
    if (this.arg.demo === 'route' || App.flags.autoplay) this.auto(dt);
  }

  // ---------------------------------------------------------------- 提示

  private hints(dt: number): void {
    if (this.arg.demo || App.flags.autoplay || this.guide || this.tutorNode || this.picking) return;
    const { s } = this;
    const cfg = App.config.play.hint;
    // 「转一转」：停手一会儿、有家在等、别的面有
    if (this.arrow) {
      if (this.clock >= this.searchAt) {
        this.searchAt = this.clock + 0.4;
        if (waiting(s, s.look).length === 0) this.hideArrow(0);
      }
    } else if (this.search) {
      for (let i = 0; i < 2 && this.search; i++) {
        const r = this.search.next();
        if (!r.done) continue;
        this.search = null;
        if (r.value) this.showArrow(r.value.dir);
        else this.searchAt = this.clock + 0.8;
      }
    } else if (!this.finger && this.still > cfg.rotateAfter && this.clock >= this.arrowAt && this.clock >= this.searchAt) {
      this.search = rotateSearch(s, (this.model as ModelView).pose);
    }
    // 闲着不点：该点的那一列队首亮一圈；同一刻还要「转一转」时先出「转一转」
    this.idle += dt;
    const hint = App.config.ui.hint;
    const wait = this.arg.level <= hint.tutorialLevels ? hint.tutorialSeconds : hint.seconds;
    if (!this.ring && !this.arrow && this.idle > wait && Rules.canTap(s)) {
      const col = tapHint(s, (this.model as ModelView).pose);
      if (col >= 0) {
        const p = this.queue.headPos(col);
        this.ring = hintRing(this.fly, p.x, p.y);
      }
    }
  }

  private showArrow(dir: DragDir): void {
    this.hideArrow(0);
    const g = this.g;
    const m = this.model as ModelView;
    // 左右的在模型边上，上下的别出场地
    const r = dir === 'up' || dir === 'down' ? (g.fieldTop - g.fieldBottom) / 2 - 50 : Math.min(halfWidth(this.outline, m.turn, g.room, m.blockPx) + 40, Screen.innerW / 2 - 70);
    this.arrow = turnArrow(this.fly, dir, 0, g.mid, r);
    this.searchAt = this.clock + 0.4;
    dropGuide(this.ring);
    this.ring = null;
  }

  /** 收起箭头，again 秒内不再出 */
  private hideArrow(again: number): void {
    this.search = null;
    if (this.arrow) this.arrowAt = this.clock + again;
    dropGuide(this.arrow);
    this.arrow = null;
  }

  // ---------------------------------------------------------------- 第 1、2、4 关的教学（docs/ux/game-layout.md 3.4）

  private startGuide(): void {
    if (this.arg.daily || this.arg.demo || App.flags.autoplay || this.ended) return;
    const s = App.save.data;
    if (this.arg.level === 1 && !this.moved && !PlayerData.tipSeen(s, 'tut_tap') && this.s.columns[0]?.length) {
      this.guide = 'tap';
      this.pointHead(0);
    } else if (this.arg.level === 2 && !PlayerData.tipSeen(s, 'tut_rotate')) {
      // 先请玩家把开头几栋点上去（它们的方块开局都看不见，上去就等着），再教转
      this.guide = 'taps';
      this.guideTaps();
    } else if (this.speedKey && !s.speedOn && !PlayerData.tipSeen(s, 'tut_speed')) {
      // 2 倍键第一次出现：手指指一下，点不点都能继续
      this.guide = 'speed';
      this.guideLeft = App.config.ui.tutorial.speedSeconds;
      const k = this.speedKey.node.position;
      this.guideNode = pointAt(this.fly, k.x - 22, k.y - 12);
    } else {
      this.mechTips = mechsOf(this.lv).filter((id) => !PlayerData.tipSeen(s, `mech_${id}`));
      this.nextMechTip();
    }
  }

  /** 第一次见到的机关：一样说一句（docs/12 1.8），点了队首或者过几秒换下一句 */
  private nextMechTip(): void {
    const id = this.mechTips.shift();
    this.endGuide();
    if (!id) return;
    PlayerData.markTip(App.save.data, `mech_${id}`);
    App.save.write();
    this.guide = 'mech';
    this.guideLeft = MECH_TIP_SECONDS;
    this.guideBubble = bubble(this.fly, tr(`MECH_${id.toUpperCase()}`), Screen.left + 78, this.g.fieldBottom + 64, 460);
  }

  /** 手指指着第 col 列的队首 */
  private pointHead(col: number): void {
    const p = this.queue.headPos(col);
    dropGuide(this.guideNode);
    this.guideNode = pointAt(this.fly, p.x + 36, p.y - 40);
    if (!this.guideBubble) this.guideBubble = bubble(this.fly, tr('TUT_TAP'), Screen.left + 78, this.g.fieldBottom + 64, 420);
  }

  /** 第 2 关：队首有这会儿看不见的颜色，就指着它请玩家点；都点上去了（或者没有空工作位了），换成教转 */
  private guideTaps(): void {
    const { s, g } = this;
    const look = Rules.lookNow(s, { eye: (this.model as ModelView).eye });
    const col = s.freeSlot < 0 ? -1 : s.columns.findIndex((c) => c[0]?.t === 'home' && Rules.reachable(s, s.colors.indexOf(c[0].c), look) === 0);
    if (col >= 0) {
      this.pointHead(col);
      return;
    }
    dropGuide(this.guideNode);
    dropGuide(this.guideBubble);
    this.guide = 'swipeX';
    this.guideTurned = 0;
    this.guideNode = swipe(this.fly, 0, g.mid, 240, 0);
    this.guideBubble = bubble(this.fly, tr('TIP_ROTATE'), Screen.left + 78, g.fieldBottom + 64, 420);
  }

  private guideDrag(dx: number, dy: number): void {
    const t = App.config.play.turn;
    if (this.guide === 'swipeX') {
      this.guideTurned += Math.abs(dx) * t.perX;
      if (this.guideTurned < 60) return;
      this.guide = 'swipeY';
      this.guideTurned = 0;
      dropGuide(this.guideNode);
      this.guideNode = swipe(this.fly, 0, this.g.mid, 0, 200);
    } else if (this.guide === 'swipeY') {
      this.guideTurned += Math.abs(dy) * t.perY;
      if (this.guideTurned >= 40) this.endGuide('tut_rotate');
    }
  }

  private endGuide(seen = ''): void {
    if (seen) {
      PlayerData.markTip(App.save.data, seen);
      App.save.write();
    }
    this.guide = '';
    dropGuide(this.guideNode);
    dropGuide(this.guideBubble);
    this.guideNode = null;
    this.guideBubble = null;
  }

  // ---------------------------------------------------------------- 机器人代打、演示

  /** 有等着的家先转过去，没有就点提示的那一列；每步停顿随机，像真人在点（game_ui.json 的 demo） */
  private auto(dt: number): void {
    if (this.autoTurn) return;
    this.autoT += dt;
    if (this.autoT < this.autoWait) return;
    const { s } = this;
    this.autoT = 0;
    this.autoWait = this.arg.demo ? App.config.ui.demo.ring + App.config.ui.demo.gap : this.humanPause();
    const rot = rotateHint(s, (this.model as ModelView).pose);
    if (rot) {
      this.autoTurn = { dir: rot.dir, left: rot.deg };
      return;
    }
    if (!Rules.canTap(s)) return;
    const next = tapHint(s, (this.model as ModelView).pose);
    if (next >= 0) this.doTap(next);
  }

  /** 机器人代打每步停多久：多数时候 pause 秒，偶尔想久一点（slow 秒），像真人在点。录屏（?fast=1）一律 fastPause 秒 */
  private humanPause(): number {
    const d = App.config.ui.demo;
    if (App.flags.fast) return d.fastPause[0] + Math.random() * (d.fastPause[1] - d.fastPause[0]);
    const [a, b] = Math.random() < d.slowChance ? d.slow : d.pause;
    return a + Math.random() * (b - a);
  }

  // ---------------------------------------------------------------- 难关横幅、道具教学

  /** 开局说明看完后：难关、超难关出横幅 */
  showIntro(): void {
    const kind = this.arg.daily || this.arg.demo ? 'normal' : this.kind;
    if (kind === 'normal' || this.ended) return;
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
    this.poke();
    this.hideArrow(0);
    const layer = box('tutor', this.stage, Screen.W * 2, Screen.H * 2);
    this.tutorNode = layer;
    const shade = tint(layer, Screen.W * 2, Screen.H * 2, COLOR.dim, 'shade');
    blockInput(shade);
    opacity(shade).opacity = 0;
    tween(opacity(shade)).to(0.2, { opacity: 255 }).start();
    const o = new Vec3();
    (layer.getComponent(UITransform) as UITransform).convertToNodeSpaceAR(key.worldPosition, o);
    const ring = img(layer, 'kit/fx_ring', 220, 220, 'ring');
    at(ring, o.x, o.y);
    fx.breathe(ring, 0.1, 0.8);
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
