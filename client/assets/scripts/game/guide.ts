// 局内的引导件：道具强制教学里吉祥物说的那句气泡（docs/ux/skillbar.md）。开局教学一律弹窗（game/flow.ts），局内没有手指、提示圈、箭头，不指着哪一块让点。
import { Node, UITransform } from 'cc';
import * as fx from '../ui/fx';
import { at, box, hex, resizeSlice, setInk, slice, text, textWidth } from '../ui/kit';
import { mascotFace } from '../ui/mascot';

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
