// 局内页面（docs/ux/game-layout.md）：顶栏 → 3D 场地 → 枝头 → 队列 → 道具栏。
// 规则在 core/birds 里结算，这里每帧推进一次、按事件播表现（动画不挡操作）；连击的画面在 comboFx.ts，引导件在 guide.ts，流程在 flow.ts。
import { EventTouch, Label, Node, SpriteFrame, Tween, UITransform, Vec3, tween } from 'cc';
import { Combo } from '../core/meta/combo';
import * as Skills from '../core/meta/skills';
import * as Speed from '../core/meta/speed';
import * as Meta from '../core/meta/meta';
import * as PlayerData from '../core/meta/playerData';
import type { LevelData } from '../core/birds/level';
import { rotateHint, rotateSearch, tapHint, waiting } from '../core/birds/hint';
import { Rgb, rgbOf } from '../core/birds/mesh';
import * as Rules from '../core/birds/rules';
import { GameEvent, GameState, Status } from '../core/birds/rules';
import { DragDir, startTurn, turned } from '../core/birds/turn';
import type { LevelKind } from '../core/levelKind';
import { Rng } from '../core/rng/rng';
import { App } from '../services/app';
import { buzz, sfx } from '../services/audio';
import * as fx from '../ui/fx';
import { tr } from '../ui/i18n';
import { at, box, COLOR, hex, iconButton, img, lazyImg, onTap, opacity, setInk, size, slice, text, textWidth, tint, blockInput, resizeSlice, setFrame } from '../ui/kit';
import { Screen } from '../ui/screen';
import { cell, gameFrames, loadFrames, peek } from '../ui/res';
import { popupCount } from '../ui/popup';
import { skillName } from '../ui/popups';
import { Page, ui } from '../ui/shell';
import { LAYER_BG, stage3d } from '../ui/stage3d';
import { everyFrame } from '../ui/ticker';
import { lab } from '../devtools/levelLab';
import * as TestMode from '../devtools/testMode';
import { BranchGeom, Branches } from './branches';
import { ComboFx, ComboGeom } from './comboFx';
import { ModelView } from './field';
import { Flock } from './flock';
import * as Flow from './flow';
import { bubble, dropGuide, hintRing, pointAt, swipe, turnArrow } from './guide';
import { HouseColor, HouseLayers, houseColor } from './house';
import { labSlots } from './labHooks';
import { KIND_STYLE, chapterBg, kindBanner, kindTag, levelKind } from './levelKind';
import { NestView } from './nest';
import { QUEUE_H, QueuePick, QueueView } from './queue';
import { SkillBar, addFinger } from './skillbar';
import { SPEED_H, SpeedKey, speedPopup } from './speedKey';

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

/** 一次推进最多算多少秒（切到后台、读图卡住的那一下不全补上） */
const MAX_TICK = 0.25;
/** 枝头、备用枝各多高 */
const BRANCH_H = 144;
const SPARE_H = 92;
/** 深青色的字（浅色场地上） */
const TEAL = hex('#0B6273');
/** 每秒最多响几次的小声音：隔这么久才再响 */
const SOUND_GAP = 0.08;

/** 这一屏各条占哪（docs/ux/game-layout.md 第 3 节） */
interface Geom {
  hudY: number;
  hudH: number;
  skillY: number;
  queueTop: number;
  branchBottom: number;
  branch: BranchGeom;
  fieldTop: number;
  fieldBottom: number;
  mid: number;
  /** 模型外接球直径 */
  diameter: number;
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
  combo = new Combo();
  /** 局内时钟（秒），连击窗口用 */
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
  demoStep = 0;
  private rng = new Rng(Date.now() >>> 0);

  // ---- 画面
  private bg!: Node;
  /** 背景和模型之间的一层：模型背后的淡光、连击时的放射光 */
  private under!: Node;
  private stage!: Node;
  private fly!: Node;
  private colors: HouseColor[] = [];
  private colorByName = new Map<string, HouseColor>();
  private rgbs: Rgb[] = [];
  private g!: Geom;
  private model: ModelView | null = null;
  private flock: Flock | null = null;
  private branches!: Branches;
  private queue!: QueueView;
  private nest!: NestView;
  private skills!: SkillBar;
  /** 2 倍键；没开放时没有 */
  private speedKey: SpeedKey | null = null;
  private comboFx!: ComboFx;
  private comboGeom: ComboGeom = { comboY: 0, fieldTop: 0, fieldBottom: 0, hitY: 0 };
  private glow!: Node;
  private kindTagNode: Node | null = null;
  private kindBannerNode: Node | null = null;
  private tutorNode: Node | null = null;
  private tipBar: Node | null = null;
  private tipLabel: Label | null = null;

  // ---- 手指、转动
  private finger: Finger | null = null;
  private pendX = 0;
  private pendY = 0;
  /** 手指离开多久了 */
  private still = 0;
  private turnSound = -1;
  /** 模型正往上让（续玩的备用枝）：从哪到哪 */
  private slide: { t: number; y0: number; y1: number; k0: number; k1: number } | null = null;
  /** 备用枝那一排出来了没有（出来就留到这一局结束） */
  private spareOn = false;
  /** 进场还剩几秒 */
  private introLeft = 0;
  /** 正飞着的屋到这个时刻都落好了（窗口变了要等它） */
  private settleAt = 0;

  // ---- 提示、教学
  private idle = 0;
  private ring: Node | null = null;
  private arrow: Node | null = null;
  private arrowAt = 0;
  private search: Generator<void, { dir: DragDir; deg: number; house: number } | null, void> | null = null;
  private searchAt = 0;
  private moodAt = 0;
  private guide: '' | 'tap' | 'swipeX' | 'swipeY' | 'speed' = '';
  private guideNode: Node | null = null;
  private guideBubble: Node | null = null;
  private guideTurned = 0;
  /** 「指一下 2 倍键」还剩几秒 */
  private guideLeft = 0;

  // ---- 选取（手套、大嘴）
  private picking: '' | 'glove' | 'clear' = '';
  private pickColor = -1;
  private pickDone: ((use: () => GameEvent[]) => boolean) | null = null;
  private pickClock = 0;
  /** 大嘴正扫过来、还没吞下去的块数：吞下去了鸟巢的数字才涨 */
  private gulping = 0;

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

  /** 鸟巢上写的数 */
  private get shown(): number {
    return this.s.done - this.gulping;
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

  /** 颜色号 → 屋顶、小鸟的颜色 */
  colorOf(c: number): HouseColor {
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
    this.flock?.destroy();
    this.flock = null;
    stage3d.shift(0, 0);
  }

  private clearLayers(): void {
    for (const n of [this.bg, this.under, this.stage, this.fly]) n.destroyAllChildren();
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
      await loadFrames(gameFrames()).catch((e: unknown) => console.warn('局内的图没读全', e));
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
    this.combo = new Combo();
    this.clock = 0;
    this.settleAt = 0;
    this.moved = false;
    this.tallied = false;
    this.ended = false;
    this.paused = false;
    this.used = {};
    this.freebies = 0;
    this.extras = 0;
    this.adRevives = 0;
    this.demoStep = 0;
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
    this.gulping = 0;
    this.grabStreak = 0;
    this.chirpAt = this.grabAt = this.turnSound = -1;
    // 统计（Firebase Analytics 推荐的 level_start，coins 是开局时手里的金币）；演示、机器人代打、测试模式不记
    if (!this.arg.demo && !App.flags.autoplay && !TestMode.isOn()) App.platform.track('level_start', { level_name: String(id), level: id, daily: !!this.arg.daily, coins: App.save.data.coins });
    const { palette } = config.play;
    this.colors = this.s.colors.map((c) => houseColor(palette[c] ?? '#FFFFFF'));
    this.rgbs = this.s.colors.map((c) => rgbOf(palette[c] ?? '#FFFFFF'));
    this.colorByName = new Map(this.s.colors.map((c, i) => [c, this.colors[i]]));
    stage3d.use(true);
    this.build3d();
    this.layout(true);
    Flow.onLevelStart(this);
  }

  private build3d(): void {
    const p = App.config.play;
    const frame: SpriteFrame | null = peek('play/birds');
    this.model = new ModelView(stage3d.root, this.s.vox, this.rgbs, p.view.fade, this.s.grid);
    this.model.turn = startTurn(this.lv.view);
    this.flock = new Flock(stage3d.root, p.bird, frame, p.rules.maxFlying + 8);
  }

  // ---------------------------------------------------------------- 版式

  /** 窗口变了能不能现在重画：过关演出、教学、开局、选取、屋正飞着时等一等 */
  override canRelayout(): boolean {
    return !!this.s && !this.ended && !this.paused && !this.tutorNode && !this.kindBannerNode && !this.guide && !this.picking && this.introLeft <= 0 && !this.slide && this.s.status === Status.PLAYING && this.clock >= this.settleAt;
  }

  /** 窗口变了（折叠屏开合、分屏、电脑上拉窗口）：按现在的局面重画，朝向、在飞的小鸟都留着（连击当场断） */
  override relayout(): boolean {
    for (const n of [this.bg, this.under, this.stage, this.fly]) size(n, Screen.W, Screen.H);
    this.combo.miss();
    this.layout(false);
    return true;
  }

  private measure(spare: boolean): Geom {
    const hudY = Screen.cap ? Screen.headY : Screen.top - (Screen.notchTop > 0 ? 33 + 8 : 52);
    const hudH = Screen.cap ? Screen.headH : 66;
    const skillY = Screen.bottom + (Screen.safeBottom > 0 ? 8 : 24) + 66;
    const queueTop = skillY + 66 + 14 + QUEUE_H;
    const branchBottom = queueTop + 10;
    const branchTop = branchBottom + BRANCH_H;
    // 加枝头没解锁的前几关只画现有的枝头；解锁以后多画一个「＋」位
    const open = this.arg.daily || this.arg.level >= Skills.unlockLevel(App.config.eco, 'slot');
    const n = Math.max(this.s.slots.length, open ? App.config.play.rules.maxSlots : 0);
    const pitch = Math.min(134, (Screen.innerW - 24) / n);
    const side = Math.min(120, pitch - 12);
    const branch: BranchGeom = { y: branchTop - 4 - side / 2, n, pitch, side, spareY: branchTop + SPARE_H / 2 };
    const fieldTop = hudY - hudH / 2 - 20;
    const fieldBottom = branchTop + (spare ? SPARE_H : 0) + 6;
    const fill = App.config.play.camera.fill;
    return { hudY, hudH, skillY, queueTop, branchBottom, branch, fieldTop, fieldBottom, mid: (fieldTop + fieldBottom) / 2, diameter: fill * Math.min(Screen.innerW, fieldTop - fieldBottom) };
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
    this.comboGeom.comboY = g.fieldBottom + 46;
    this.comboGeom.fieldTop = g.fieldTop;
    this.comboGeom.fieldBottom = g.fieldBottom;
    this.comboGeom.hitY = g.branch.y;
    this.glow = img(this.under, 'kit/fx_glow', g.diameter * 1.25, g.diameter * 1.25, 'glow');
    opacity(this.glow).opacity = 90;
    at(this.glow, 0, g.mid);
    this.touchLayer();
    const hud = box('hud', this.stage);
    const branchLayer = box('branches', this.stage);
    const queueLayer = box('queueLayer', this.stage);
    const skillLayer = box('skillLayer', this.stage);
    const houseLayer = box('houses', this.stage);
    this.hud(hud);
    this.branches = new Branches(branchLayer, new HouseLayers(houseLayer, 'house'), cfg, (c) => this.colors[c]);
    this.branches.build(g.branch, this.s);
    this.queue = new QueueView(queueLayer, (name) => this.colorByName.get(name) as HouseColor, cfg.advance, App.config.play.rules.shown, (p) => this.tapQueue(p));
    this.queue.build(g.queueTop, this.s);
    this.skills = new SkillBar(skillLayer, g.skillY, (id) => this.tapSkill(id));
    this.comboFx = new ComboFx(this.under, this.stage, this.fly, this.comboGeom);
    this.model?.place(0, g.mid, g.diameter / (2 * this.s.vox.radius));
    this.flock?.rehome(this.nest.x, this.nest.y);
    this.introLeft = 0;
    if (intro) {
      this.introLeft = cfg.intro;
      this.branches.intro(0.1, cfg.introPop, cfg.introGap);
      this.queue.intro(0.2, cfg.introPop, cfg.introGap);
      this.skills.intro(0.3, cfg.introPop, cfg.introGap);
      fx.fadeIn(this.glow, 0.4, 0.2, 90);
    }
    this.refreshHud();
    this.refreshSkills();
  }

  private background(): void {
    const h = Math.max(Screen.H, Screen.W * 1.5);
    lazyImg(this.bg, chapterBg(this.arg.level), (h * 1024) / 1536, h);
  }

  /** 顶栏：左边鸟巢进度、中间关卡号（难度牌在它下面）、右边设置键 */
  private hud(hud: Node): void {
    const g = this.g;
    const k = g.hudH / 66;
    const cfg = App.config.play.view;
    const rightEdge = Screen.cap ? Screen.headRight : Screen.right - 24 - 74 - 12;
    let x0 = Screen.left + 24;
    if (Screen.cap) {
      at(iconButton(hud, 'kit/round_blue', 'kit/ic_gear', 76, () => Flow.pause(this)), x0 + 38, g.hudY);
      x0 += 86;
    }
    this.nest = new NestView(hud, x0, g.hudY, k, this.s.total, cfg.nestBounce, cfg.nestNumber);
    this.nest.set(this.shown, true);
    const name = this.arg.daily ? tr('UI_TAB_DAILY') : tr('UI_LEVEL', this.arg.level);
    const kind = this.kind;
    const title = text(hud, name, 40, { color: COLOR.white, outline: kind === 'normal' ? TEAL : KIND_STYLE[kind].outline, outlineWidth: 5 });
    const w = textWidth(title);
    const room = rightEdge - this.nest.right - 24;
    if (w > room) title.fontSize = Math.max(26, Math.floor((40 * room) / w));
    const tw = Math.min(w, room);
    const x = Math.min(rightEdge - tw / 2, Math.max(0, this.nest.right + 12 + tw / 2));
    at(title.node, x, g.hudY + (kind === 'normal' ? 0 : 14));
    this.kindTagNode = null;
    if (kind !== 'normal') {
      this.kindTagNode = kindTag(hud, kind, 36);
      at(this.kindTagNode, x, g.hudY - 30);
    }
    const gearX = Screen.cap ? x0 - 48 : Screen.right - 24 - 37;
    if (!Screen.cap) at(iconButton(hud, 'kit/round_blue', 'kit/ic_gear', 74, () => Flow.pause(this)), gearX, g.hudY);
    // 2 倍：设置键正下方，到了开放关才有
    if (!this.arg.demo && Speed.isOpen(App.config.eco, this.progress)) this.speedKey = new SpeedKey(hud, gearX, g.hudY - 37 - 14 - SPEED_H / 2, () => this.tapSpeed());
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

  /** 鸟巢进度、枝头告急（剩 warnFree 个变红闪）、该用道具时道具键发光 + 小手 */
  refreshHud(): void {
    const { s } = this;
    this.nest.set(this.shown);
    const cfg = App.config.ui.tray;
    const playing = s.status === Status.PLAYING;
    const free = s.slots.filter((h) => h === null).length;
    this.branches.warn(s, playing && this.moved ? cfg.warnFree : -1);
    // 枝头快满、又没有一栋现在能走完：能救场的道具发光
    const stuckish = playing && this.moved && free <= cfg.skillNudgeFree && s.birds.length === 0 && !Array.from(s.houses()).some(([, h]) => Rules.anyExposed(s, h.c));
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
    const top = this.g.hudY - this.g.hudH / 2;
    const bottom = this.g.branchBottom;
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

  /** 点在场地、枝头上（没拖） */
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
    const hit = this.branches.hit(x, y);
    if (hit === 'plus') {
      this.skills.hop('slot');
      return;
    }
    if (hit === null) return;
    this.branches.view(hit)?.hop();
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
    const spin = App.save.data.settings.autoSpin && this.s.status === Status.PLAYING && !this.ended && !this.picking && !this.guide && !this.tutorNode && !this.arrow;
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
      if (it) this.pickColorOf(this.s.colors.indexOf(it.c));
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
    this.doTap(p.col);
  }

  /** 点第 col 列的队首 */
  doTap(col: number): boolean {
    const { s } = this;
    if (this.ended || this.paused || s.status !== Status.PLAYING || !s.columns[col]?.length) return false;
    if (s.freeSlot < 0) {
      this.queue.shake(col);
      this.branches.flash();
      sfx('warn');
      buzz('medium');
      return false;
    }
    const ev = Rules.tap(s, col);
    if (ev.length === 0) return false;
    this.firstMove();
    if (this.guide === 'tap') this.endGuide('tut_tap');
    else if (this.guide === 'speed') this.endGuide('tut_speed');
    this.play(ev);
    this.refreshSkills();
    return true;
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

  /** 进选取：派鸟停住；选好了调 done（它扣道具、成了再算效果），取消不扣 */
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
      this.queue.pickable(true);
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
    this.queue.pickable(false);
    this.queue.focus(null, this.s);
    this.branches.focus(this.s, -1, false);
    this.model?.glow(1);
    this.model?.mesh.focus(-1, 1);
    this.skills.picking(null);
    this.skills.confirmBar(null);
    this.refreshSkills();
  }

  private pickGlove(p: QueuePick): void {
    const { s } = this;
    if (!s.columns[p.col]?.[p.row]) return;
    const done = this.pickDone;
    this.endPick();
    // 选了队首：按普通点击算，不扣
    if (p.row === 0) {
      this.doTap(p.col);
      return;
    }
    if (!done?.(() => Rules.useGlove(s, p.col, p.row))) this.refreshSkills();
  }

  /** 大嘴：点在哪种颜色上（枝头上的屋，或者模型上的果粒，点偏了找 24 以内最近的） */
  private pickAt(x: number, y: number): void {
    const hit = this.branches.hit(x, y);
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
    this.branches.focus(this.s, c, true);
    this.skills.canConfirm(true);
  }

  private confirmClear(): void {
    const c = this.pickColor;
    const done = this.pickDone;
    if (c < 0 || !done) return;
    this.endPick();
    done(() => Rules.useClear(this.s, c));
  }

  /** 枝头上方的提示条；null = 收起 */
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

  /** 按事件播表现：命中时调 hitCombo，赢了演完调 Flow.win，卡关调 Flow.stuck */
  play(events: GameEvent[]): void {
    const { s, g } = this;
    const p = App.config.play;
    const model = this.model;
    const flock = this.flock;
    if (!model || !flock) return;
    const sp = s.speed;
    for (const e of events) {
      if (e.type === 'take') {
        const from = this.queue.take(e.col, e.row, s.columns[e.col]);
        sfx('take');
        this.settleAt = Math.max(this.settleAt, this.clock + p.view.houseFly + 0.1);
        if (e.row > 0) void this.gloveShow(from.x, from.y, e.slot);
        this.branches.land(e.house, e.slot, from.x, from.y, from.s, () => {
          sfx('perch');
          buzz('light');
        });
      } else if (e.type === 'dispatch') {
        const hole = this.branches.dispatch(e.house, e.left) ?? { x: 0, y: g.branch.y };
        const block = e.block;
        flock.send(e.bird, hole.x, hole.y, this.rgbs[e.color], (out) => model.blockAt(block, out), e.seconds, model.blockPx);
        this.chirp();
      } else if (e.type === 'grab') {
        const c = s.vox.color[e.block];
        model.remove(e.block);
        flock.grab(e.bird, this.rgbs[c], p.rules.grab / sp, p.rules.back / sp, this.nest.x, this.nest.y, () => this.nest.bounce());
        this.grabSound();
      } else if (e.type === 'empty') {
        this.branches.leave(e.house, (x, y) => fx.sparkle(this.fly, x, y, 8, 70, COLOR.white, 26));
        const v = this.spotX(e.at);
        this.hitCombo(v);
      } else if (e.type === 'rush') {
        this.rush(e.house, e.blocks);
      } else if (e.type === 'revive') {
        this.reviveMoves(e.moved.map((m) => m.house));
      } else if (e.type === 'slot') {
        this.branches.grow(s.slots.length);
        sfx('slot');
        buzz('medium');
      } else if (e.type === 'clear') {
        this.gulp(e.color, e.blocks, e.houses, e.queue);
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

  private spotX(at0: Rules.Spot): number {
    return at0.spare ? 0 : this.branches.slotX(at0.i);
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

  /** 备用枝满了：剩下的一拥而上，各带一块飞回巢 */
  private rush(house: number, blocks: number[]): void {
    const { model, flock } = this;
    if (!model || !flock) return;
    const v = this.branches.view(house);
    const tint = v ? this.rgbs[this.s.vox.color[blocks[0] ?? 0]] : this.rgbs[0];
    for (const b of blocks) {
      const o = [0, 0, 0];
      model.blockAt(b, o);
      model.remove(b);
      flock.carry(o, tint, this.rgbs[this.s.vox.color[b]], model.blockPx, 0.6 + Math.random() * 0.3, this.nest.x, this.nest.y, () => this.nest.bounce());
    }
    this.branches.leave(house, () => undefined);
  }

  /** 续玩：备用枝出来、模型往上让、屋飞过去 */
  private reviveMoves(ids: number[]): void {
    sfx('revive');
    const cfg = App.config.play.view;
    this.settleAt = this.clock + 0.3 + cfg.spareFly + ids.length * cfg.spareGap + 0.2;
    if (!this.spareOn) {
      this.spareOn = true;
      const old = this.g;
      const g = (this.g = this.measure(true));
      const m = this.model as ModelView;
      this.slide = { t: 0, y0: old.mid, y1: g.mid, k0: m.blockPx, k1: g.diameter / (2 * this.s.vox.radius) };
      this.comboGeom.comboY = g.fieldBottom + 46;
      this.comboGeom.fieldBottom = g.fieldBottom;
    }
    this.branches.toSpare(ids, () => sfx('perch'));
  }

  /** 大嘴：一道影子扫过，这种颜色的果粒和屋一口吞掉 */
  private gulp(color: number, blocks: number[], houses: number[], queue: { col: number; row: number }[]): void {
    const { model, flock } = this;
    if (!model || !flock) return;
    sfx('gulp');
    buzz('heavy');
    const sweep = App.config.play.view.sweep;
    this.settleAt = this.clock + sweep + 0.4;
    this.gulping += blocks.length;
    void this.beak(sweep);
    fx.delay(this.fly, sweep * 0.45, () => {
      if (!this.model) return;
      this.gulping = 0;
      const o = [0, 0, 0];
      blocks.forEach((b, i) => {
        model.blockAt(b, o);
        if (i % Math.max(1, Math.ceil(blocks.length / 24)) === 0) flock.spray(o, this.rgbs[color], model.blockPx, 2);
        model.remove(b);
      });
      fx.trauma(this.stage, 0.4, 14);
      for (const h of houses) this.branches.leave(h, () => undefined, 0.2);
      this.queue.swallow(this.s, queue);
      this.nest.set(this.shown, true);
      this.refreshHud();
    });
  }

  /** 手套抓着那栋屋送到枝头（docs/ux/skillbar.md 第 5 节）：抓点在图的 (0.5, 0.85) */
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
    const to = new Vec3(this.branches.slotX(slot), this.g.branch.y + up, 0);
    const op = opacity(n);
    tween(n)
      .to(App.config.play.view.houseFly, { position: to }, { easing: 'sineInOut' })
      .call(() => setFrame(n, open, 130, H))
      .delay(0.08)
      .to(0.22, { position: new Vec3(to.x, to.y + 90, 0) }, { easing: 'quadIn', onUpdate: (_, r = 0) => (op.opacity = 255 * (1 - r)) })
      .call(() => n.destroy())
      .start();
  }

  /** 巨嘴鸟从左飞到右：张嘴扑翅冲到模型上，一口闭嘴鼓腮，飞出去 */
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
    // 嘴口在图的 (0.79, 0.42)：冲到头时嘴口正对模型中心
    const mouth = new Vec3(-0.29 * W, y - 0.08 * H, 0);
    at(n, -Screen.W / 2 - W / 2, mouth.y + 70);
    let t = 0;
    const flap = (): void => {
      if (!n.isValid || t < 0) return;
      t++;
      show(t % 2);
      fx.delay(n, 0.11, flap);
    };
    flap();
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

  private hitCombo(x: number): void {
    const r = this.combo.hit(this.clock, App.config.eco.combo, this.rng, this.arg.daily === true);
    if (this.ended && this.s.status !== Status.WON) return;
    this.comboFx.hit(r, x);
    if (r.card) Flow.comboCard(this);
  }

  // ---------------------------------------------------------------- 过关

  private won = false;

  /** 最后一块被抓起：那只小鸟带它回巢 → 鸟巢飞到场地中间、雏鸟欢呼、彩纸 → 结算。任何时候点一下直接到结算 */
  private winShow(): void {
    this.ended = true;
    this.won = false;
    this.hideArrow(0);
    this.poke();
    this.endGuide();
    const p = App.config.play.rules;
    const skip = box('skip', this.fly, Screen.W, Screen.H);
    onTap(skip, () => this.winDone(), { press: 0, sound: null });
    fx.delay(this.fly, (p.grab + p.back) / this.s.speed + 0.05, () => {
      if (this.won) return;
      this.nest.set(this.s.done, true);
      this.nest.celebrate(this.fly, this.g.mid);
      fx.delay(this.fly, 0.4, () => {
        if (this.won) return;
        this.comboFx.celebrate();
        fx.delay(this.fly, Number(App.config.ui.win.celebrate ?? 1), () => this.winDone());
      });
    });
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
    if (!halted) this.step(dt);
    if (!this.model) return;
    // 震屏、顿一下：三维跟着界面挪同样的量
    const q = this.stage.position;
    stage3d.shift(q.x, q.y, this.stage.scale.x);
    this.place(halted ? 0 : dt);
    m.update(halted ? 0 : dt);
  }

  /** 模型摆在哪：进场从下面升起、转半圈；续玩时往上让 */
  private place(dt: number): void {
    const m = this.model as ModelView;
    const cfg = App.config.play.view;
    if (this.slide) {
      const k = this.slide;
      k.t = Math.min(1, k.t + dt / 0.3);
      const e = k.t * k.t * (3 - 2 * k.t);
      m.place(0, k.y0 + (k.y1 - k.y0) * e, k.k0 + (k.k1 - k.k0) * e);
      at(this.glow, 0, m.y);
      if (k.t >= 1) this.slide = null;
    }
    if (this.introLeft > 0) {
      this.introLeft = Math.max(0, this.introLeft - dt);
      const u = 1 - this.introLeft / cfg.intro;
      const e = 1 - Math.pow(1 - u, 3);
      m.spin = -cfg.introTurn * (1 - e);
      m.place(0, this.g.mid - (1 - e) * (this.g.diameter * 0.9 + 120), m.blockPx);
      if (this.introLeft <= 0) {
        m.spin = 0;
        m.place(0, this.g.mid, m.blockPx);
        this.startGuide();
      }
    }
  }

  private step(dt: number): void {
    const { s } = this;
    const m = this.model as ModelView;
    this.clock += dt;
    this.flock?.update(dt);
    this.nest.update(dt);
    this.branches.update(dt);
    this.comboFx.update(dt);
    if (this.ended) return;
    // 连击到点就断
    if (this.comboFx.showing && this.clock - this.combo.lastAt > App.config.eco.combo.windowSeconds) {
      this.combo.miss();
      this.comboFx.miss();
    }
    if (this.introLeft > 0) return;
    if (s.status === Status.PLAYING) {
      this.runSpeed(dt);
      const ev = Rules.tick(s, dt, { eye: m.eye });
      if (ev.length) this.play(ev);
    }
    if (this.ended || s.status !== Status.PLAYING) return;
    this.nest.set(this.shown);
    if (this.clock >= this.moodAt) {
      this.moodAt = this.clock + 0.25;
      this.branches.moods(s, s.look);
      this.refreshHud();
      this.speedKey?.refresh(this.progress);
    }
    if (this.guide === 'speed' && (this.guideLeft -= dt) <= 0) this.endGuide('tut_speed');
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
    // 「转一转」：停手一会儿、有屋在等、别的面有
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
    const r = Math.min(g.diameter / 2 + 30, Screen.innerW / 2 - 70);
    // 上下的别出场地；下面那个让开连击的字
    const room = (g.fieldTop - g.fieldBottom) / 2 - (dir === 'down' ? 176 : 50);
    this.arrow = turnArrow(this.fly, dir, 0, g.mid, dir === 'up' || dir === 'down' ? Math.min(r, room) : r);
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
    const g = this.g;
    if (this.arg.level === 1 && !this.moved && !PlayerData.tipSeen(s, 'tut_tap') && this.s.columns[0]?.length) {
      this.guide = 'tap';
      const p = this.queue.headPos(0);
      this.guideNode = pointAt(this.fly, p.x + 36, p.y - 40);
      this.guideBubble = bubble(this.fly, tr('TUT_TAP'), Screen.left + 78, g.fieldBottom + 64, 420);
    } else if (this.arg.level === 2 && !PlayerData.tipSeen(s, 'tut_rotate')) {
      this.guide = 'swipeX';
      this.guideTurned = 0;
      this.guideNode = swipe(this.fly, 0, g.mid, 240, 0);
      this.guideBubble = bubble(this.fly, tr('TIP_ROTATE'), Screen.left + 78, g.fieldBottom + 64, 420);
    } else if (this.speedKey && !s.speedOn && !PlayerData.tipSeen(s, 'tut_speed')) {
      // 2 倍键第一次出现：手指指一下，点不点都能继续
      this.guide = 'speed';
      this.guideLeft = App.config.ui.tutorial.speedSeconds;
      const k = this.speedKey.node.position;
      this.guideNode = pointAt(this.fly, k.x - 22, k.y - 12);
    }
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

  /** 有等着的屋先转过去，没有就按参考解点下一列；每步停顿随机，像真人在点（game_ui.json 的 demo） */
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
    const col = this.lv.solution[this.demoStep];
    const next = col !== undefined && s.columns[col]?.length ? col : tapHint(s, (this.model as ModelView).pose);
    if (next < 0) return;
    if (this.doTap(next)) this.demoStep++;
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

  /** 把枝头占满、当场判卡关，看续玩窗 */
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
