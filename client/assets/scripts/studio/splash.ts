// 工作室启动画面（littlejoy games，art/studio-splash/README.md）：每次冷启动 Boot.onLoad 里出一次，从后台切回不再出。
// 深色底上笑脸和字标淡入 0.35 秒 → 停 1 秒（中间眨一次眼）→ 整页淡出 0.4 秒，露出下面的加载页或第一屏。
// 和加载并行：加载页、主页照常在下面搭，这里只是盖在最上面，到点就走，不多等。
// 开始淡出时调 onReveal（Boot 用它放开加载页的进度条，玩家看到的进度从 0 走起，不是一露出来就到一半或已经满了）。
// 自己一个 Canvas、一台相机（优先级比界面相机高）：下面的页面怎么换、加载页怎么挪到最上层，都盖不住它。
// 笑脸和字都用格子画（Graphics 的矩形），不读图、不读字体，任何屏幕密度都是清楚的像素边。
import { _decorator, BlockInputEvents, Camera, Canvas, Color, Component, Graphics, Node, UIOpacity, UITransform } from 'cc';
import * as A from './art';
import { Screen } from '../ui/screen';

const { ccclass } = _decorator;

/** 自己用的图层（ui/stage3d.ts 用了第 0、1 位） */
const LAYER_SPLASH = 1 << 2;
/** 界面相机是 2（docs/04 10.7），压在它上面 */
const CAMERA_PRIORITY = 10;
/** 一帧最多算多少秒：启动时第一帧常常卡很久，不让它把淡入整个跳过去 */
const MAX_DT = 0.1;

const color = (hex: string): Color => new Color().fromHEX(hex);

function child(name: string, parent: Node): Node {
  const n = new Node(name);
  n.layer = LAYER_SPLASH;
  n.addComponent(UITransform).setContentSize(Screen.W, Screen.H);
  parent.addChild(n);
  return n;
}

/** 一行格子里连着的同色格合成一个矩形 */
function cells(g: Graphics, rows: readonly string[], colorOf: (c: string) => Color | null, x0: number, top: number, px: number): void {
  rows.forEach((row, r) => {
    let start = 0;
    for (let c = 1; c <= row.length; c++) {
      if (c < row.length && row[c] === row[start]) continue;
      const fill = colorOf(row[start]);
      if (fill) {
        g.fillColor = fill;
        g.rect(x0 + start * px, top - (r + 1) * px, (c - start) * px, px);
        g.fill();
      }
      start = c;
    }
  });
}

@ccclass('StudioSplash')
export class StudioSplash extends Component {
  private t = 0;
  private eyes = -1;
  private all!: UIOpacity;
  private content!: UIOpacity;
  private art!: Graphics;
  private onReveal: (() => void) | null = null;

  /** 在场景最上面盖一层启动画面；开始淡出时调 onReveal，放完自己销毁 */
  static show(scene: Node, onReveal?: () => void): void {
    const root = new Node('studioSplash');
    root.layer = LAYER_SPLASH;
    root.addComponent(UITransform).setContentSize(Screen.W, Screen.H);
    scene.addChild(root);
    const camNode = new Node('SplashCamera');
    camNode.layer = LAYER_SPLASH;
    camNode.setPosition(0, 0, 1000);
    root.addChild(camNode);
    const cam = camNode.addComponent(Camera);
    cam.projection = Camera.ProjectionType.ORTHO;
    cam.visibility = LAYER_SPLASH;
    cam.clearFlags = Camera.ClearFlag.DEPTH_ONLY;
    cam.priority = CAMERA_PRIORITY;
    cam.near = 1;
    cam.far = 2000;
    root.addComponent(Canvas).cameraComponent = cam;
    root.addComponent(StudioSplash).build(root, onReveal ?? null);
  }

  private build(root: Node, onReveal: (() => void) | null): void {
    this.onReveal = onReveal;
    const page = child('page', root);
    page.addComponent(BlockInputEvents);
    this.all = page.addComponent(UIOpacity);
    // 底色铺满整个窗口（刘海、手势条后面也是这个色）；多铺一点，量窗口有误差也不露边
    const bg = page.addComponent(Graphics);
    bg.fillColor = color(A.BG);
    bg.rect(-Screen.W, -Screen.H, Screen.W * 2, Screen.H * 2);
    bg.fill();
    const art = child('art', page);
    this.content = art.addComponent(UIOpacity);
    this.content.opacity = 0;
    this.art = art.addComponent(Graphics);
    this.draw(0);
  }

  protected override update(dt: number): void {
    this.t += Math.min(dt, MAX_DT);
    const { t } = this;
    const hold = t - A.FADE_IN;
    this.content.opacity = Math.round(255 * Math.min(1, t / A.FADE_IN));
    this.draw(hold >= A.BLINK_AT && hold < A.BLINK_AT + A.BLINK_FOR ? 1 : 0);
    const out = (t - A.FADE_IN - A.HOLD) / A.FADE_OUT;
    if (out > 0) {
      this.reveal();
      this.all.opacity = Math.round(255 * Math.max(0, 1 - out));
    }
    if (out >= 1) this.node.destroy();
  }

  /** 万一没走到淡出就被销毁了，也要放开下面的进度条 */
  protected override onDestroy(): void {
    this.reveal();
  }

  private reveal(): void {
    const f = this.onReveal;
    this.onReveal = null;
    f?.();
  }

  /** 笑脸（第 frame 帧）和字标，按定稿稿子的版式整体缩放、放在屏幕正中 */
  private draw(frame: number): void {
    if (frame === this.eyes) return;
    this.eyes = frame;
    const g = this.art;
    g.clear();
    // 稿子 360×640 等比放进窗口
    const k = Math.min(Screen.W / A.STAGE_W, Screen.H / A.STAGE_H);
    const logoW = A.LOGO_FRAMES[0][0].length * A.LOGO_CELL;
    const logoH = A.LOGO_FRAMES[0].length * A.LOGO_CELL;
    const top = (logoH + A.GAP + A.FONT_SIZE) / 2 + A.LIFT;
    const palette: Record<string, Color> = {};
    for (const [c, hex] of Object.entries(A.LOGO_PALETTE)) palette[c] = color(hex);
    cells(g, A.LOGO_FRAMES[frame], (c) => palette[c] ?? null, (-logoW / 2) * k, top * k, A.LOGO_CELL * k);

    // 字标：每个字按步进排，字后面都加字距（负的），「games」前面空 0.3em；整行按总宽居中
    const px = A.FONT_SIZE / A.FONT_GRID;
    const ls = A.LETTER_SPACING * A.FONT_SIZE;
    let width = 0;
    A.WORDMARK.forEach((part, i) => {
      if (i > 0) width += A.WORD_GAP * A.FONT_SIZE;
      for (const ch of part.text) width += A.GLYPHS[ch][0].length * px + ls;
    });
    const inkTop = top - logoH - A.GAP - A.INK_TOP * A.FONT_SIZE;
    let x = -width / 2;
    A.WORDMARK.forEach((part, i) => {
      if (i > 0) x += A.WORD_GAP * A.FONT_SIZE;
      const ink = color(part.color);
      for (const ch of part.text) {
        const glyph = A.GLYPHS[ch];
        cells(g, glyph, (c) => (c === '#' ? ink : null), x * k, inkTop * k, px * k);
        x += glyph[0].length * px + ls;
      }
    });
  }
}
