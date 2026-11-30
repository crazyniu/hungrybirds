// 局内的引导件：提示圈、「转一转」箭头、教学手指和气泡（docs/ux/game-layout.md 3.4、field.md、popups.md 第 4 节）。
import { Node, Tween, UITransform, Vec3, tween } from 'cc';
import type { DragDir } from '../core/critters/turn';
import * as fx from '../ui/fx';
import { at, box, hex, img, opacity, resizeSlice, setInk, slice, text, textWidth } from '../ui/kit';
import { mascotFace } from '../ui/mascot';
import { addFinger } from './skillbar';

/** 提示圈：套住队首 */
export function hintRing(layer: Node, x: number, y: number, s = 190): Node {
  const n = img(layer, 'kit/fx_ring', s, s, 'hintRing');
  at(n, x, y);
  fx.breathe(n, 0.12, 0.8);
  opacity(n).opacity = 0;
  tween(opacity(n)).to(0.2, { opacity: 235 }).start();
  return n;
}

/** 箭头指的是手指该拖的方向；往那边轻轻来回摆 */
export function turnArrow(layer: Node, dir: DragDir, x: number, y: number, r: number): Node {
  const n = box('turnArrow', layer);
  const dx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
  const dy = dir === 'up' ? 1 : dir === 'down' ? -1 : 0;
  at(n, x + dx * r, y + dy * r);
  const a = img(n, 'play/arrow', 132, 92, 'arrow');
  // 图里的箭头朝右
  a.angle = dir === 'up' ? 90 : dir === 'down' ? -90 : 0;
  if (dir === 'left') a.setScale(-1, 1, 1);
  const base = a.position.clone();
  tween(a)
    .repeatForever(
      tween(a)
        .to(0.4, { position: new Vec3(base.x + dx * 18, base.y + dy * 18, 0) }, { easing: 'sineInOut' })
        .to(0.4, { position: base }, { easing: 'sineInOut' }),
    )
    .start();
  opacity(n).opacity = 0;
  tween(opacity(n)).to(0.2, { opacity: 255 }).start();
  return n;
}

/** 收起一个引导件（淡掉再销毁） */
export function dropGuide(n: Node | null): void {
  if (!n || !n.isValid) return;
  const op = opacity(n);
  Tween.stopAllByTarget(op);
  tween(op)
    .to(0.14, { opacity: 0 })
    .call(() => n.destroy())
    .start();
}

/** 吉祥物 + 白气泡，一句话；原点在气泡左下的吉祥物脚边 */
export function bubble(layer: Node, words: string, x: number, y: number, maxW: number): Node {
  const n = box('bubble', layer);
  // 图是朝左指的，翻过来指着气泡
  const face = mascotFace(n, 'point', 108);
  face.setScale(-1, 1, 1);
  at(face, 0, 0);
  const b = slice(n, 'skin/f_card', 200, 84, 'plate');
  setInk(b, { text: hex('#0B6273'), accent: hex('#0B6273'), glyph: null, outline: null });
  const l = text(b, words, 30);
  let w = textWidth(l) + 56;
  if (w > maxW) {
    // 一行放不下就换行
    l.node.destroy();
    const m = text(b, words, 30, { width: maxW - 56 });
    m.updateRenderData(true);
    w = maxW;
    resizeSlice(b, w, Math.max(84, (m.node.getComponent(UITransform) as UITransform).height + 40));
  } else resizeSlice(b, w, 84);
  at(b, 62 + w / 2, 20);
  at(n, x, y);
  fx.popIn(n, 0, 0.25);
  return n;
}

/** 教学手指：指着一个点 */
export function pointAt(layer: Node, x: number, y: number): Node {
  const n = box('point', layer);
  at(n, x, y);
  addFinger(n);
  return n;
}

/** 教学手指：划一下（横 dx、竖 dy），到头淡掉、回来再划 */
export function swipe(layer: Node, x: number, y: number, dx: number, dy: number): Node {
  const n = box('swipe', layer);
  at(n, x - dx / 2, y - dy / 2);
  const f = img(n, 'play/finger', 99, 104, 'finger');
  at(f, 44, -48);
  const start = n.position.clone();
  const end = new Vec3(x + dx / 2, y + dy / 2, 0);
  const op = opacity(n);
  op.opacity = 0;
  tween(n)
    .repeatForever(
      tween(n)
        .call(() => tween(op).to(0.2, { opacity: 255 }).start())
        .delay(0.25)
        .to(0.9, { position: end }, { easing: 'sineInOut' })
        .call(() => tween(op).to(0.2, { opacity: 0 }).start())
        .delay(0.45)
        .set({ position: start }),
    )
    .start();
  return n;
}
