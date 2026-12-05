// 道具栏和 2 倍键（docs/ux/skillbar.md）：底下一排奶白釉面的糖果格子（和工作位的底盘一套，ui/play/theme/tile）；选取时换成「✕」或 [取消][吞掉]。
import { Label, Node, Sprite, Tween } from 'cc';
import { themeKey } from '../core/critters/theme';
import * as Skills from '../core/meta/skills';
import { App } from '../services/app';
import * as fx from '../ui/fx';
import { tr } from '../ui/i18n';
import { Btn, at, box, button, fit, hex, img, keyButton, onTap, opacity, resizeSlice, setInk, slice, text, textWidth } from '../ui/kit';
import { skillName } from '../ui/popups';

/** 一个格子多大、间隔多少 */
export const SKILL_S = 132;
const GAP = 44;
const ICON = 92;
const BADGE_H = 40;
const INK = { text: hex('#0B6273'), accent: hex('#0B6273'), glyph: null, outline: null };

interface Key {
  id: string;
  node: Node;
  icon: Node;
  name: Label;
  lock: Node;
  badge: Node;
  count: Label;
  plus: Node;
  cross: Node;
  glow: Node | null;
}

export class SkillBar {
  readonly node: Node;
  private readonly keys = new Map<string, Key>();
  private readonly nudged = new Set<string>();
  private confirm: { cancel: Btn; ok: Btn } | null = null;
  private pointed: Node | null = null;

  constructor(
    parent: Node,
    private readonly y: number,
    private readonly onSkill: (id: string) => void,
  ) {
    this.node = box('skills', parent);
    at(this.node, 0, y);
    const ids = Skills.ids(App.config.eco);
    ids.forEach((id, i) => this.build(id, (i - (ids.length - 1) / 2) * (SKILL_S + GAP)));
  }

  private build(id: string, x: number): void {
    const node = box(id, this.node, SKILL_S, SKILL_S);
    at(node, x, 0);
    setInk(node, INK);
    // 格子的图下沿是一道焦糖色的边：面上的图标和字整体往上挪 up
    const t = App.config.theme.tile;
    const up = t.up;
    img(node, themeKey(t.image), SKILL_S, (SKILL_S * t.h) / t.w, 'skin');
    const icon = img(node, `icon/skill_${id}`, ICON, ICON, 'icon');
    at(icon, 0, 14 + up);
    const name = text(node, skillName(id), 22);
    at(name.node, 0, -46 + up);
    fit(name, SKILL_S - 12, 22, 14);
    const lock = box('lock', node, SKILL_S, SKILL_S);
    at(img(lock, 'kit/ic_lock', 40, 40, 'icon'), 0, 14 + up);
    const lockL = text(lock, tr('H_ENTRY_LOCKED', Skills.unlockLevel(App.config.eco, id)), 20);
    at(lockL.node, 0, -46 + up);
    fit(lockL, SKILL_S - 12, 20, 14);
    const badge = slice(node, 'kit/tag_red', 54, BADGE_H, 'badge');
    const count = text(badge, '', 26);
    at(count.node, 0, 2);
    const plus = keyButton(node, 'green', 'kit/ic_plus', 48, null, 0.56);
    at(plus, SKILL_S / 2 - 12, SKILL_S / 2 - 12);
    const cross = keyButton(node, 'red', 'kit/ic_x', 88, null, 0.5);
    cross.active = false;
    onTap(node, () => this.onSkill(id));
    this.keys.set(id, { id, node, icon, name, lock, badge, count, plus, cross, glow: null });
  }

  /** 锁、数量、免费、加号 */
  refresh(level: number, free: (id: string) => boolean, blocked: (id: string) => boolean): void {
    const save = App.save.data;
    const eco = App.config.eco;
    for (const k of this.keys.values()) {
      const open = Skills.isUnlocked(eco, k.id, level);
      const off = open && blocked(k.id);
      k.lock.active = !open;
      k.name.node.active = open;
      (k.icon.getComponent(Sprite) as Sprite).grayscale = !open || off;
      opacity(k.icon).opacity = !open ? 90 : off ? 140 : 255;
      const n = Skills.count(save, k.id);
      const isFree = open && free(k.id);
      k.badge.active = open && (n > 0 || isFree) && !k.cross.active;
      k.plus.active = open && n <= 0 && !isFree && !k.cross.active;
      k.count.string = isFree ? tr('UI_SKILL_FREE') : String(Math.min(n, App.config.ui.badgeCap));
      fit(k.count, SKILL_S - 28, 26, 16);
      const bw = Math.max(54, Math.round(textWidth(k.count) + 24));
      resizeSlice(k.badge, bw, BADGE_H);
      at(k.badge, SKILL_S / 2 - bw / 2 + 12, SKILL_S / 2 - 12);
    }
  }

  unlocked(id: string): boolean {
    const k = this.keys.get(id);
    return !!k && !k.lock.active;
  }

  key(id: string): Node | null {
    return this.keys.get(id)?.node ?? null;
  }

  /** 能救场的发光，最对症的放一只小手 */
  nudge(ids: string[], hand: string | null): void {
    for (const k of this.keys.values()) {
      const on = ids.includes(k.id) && !k.lock.active;
      if (on && !this.nudged.has(k.id)) {
        this.nudged.add(k.id);
        k.glow = img(k.node, 'kit/fx_glow', SKILL_S * 1.5, SKILL_S * 1.5, 'glow');
        k.glow.setSiblingIndex(0);
        fx.breathe(k.icon, 0.1, 0.6);
      } else if (!on && this.nudged.has(k.id)) {
        this.nudged.delete(k.id);
        k.glow?.destroy();
        k.glow = null;
        Tween.stopAllByTarget(k.icon);
        k.icon.setScale(1, 1, 1);
      }
    }
    const node = hand ? (this.keys.get(hand)?.node ?? null) : null;
    if (node === this.pointed) return;
    this.pointed?.getChildByName('finger')?.destroy();
    this.pointed = node;
    if (node) addFinger(node);
  }

  /** 跳一下（点了「＋」位） */
  hop(id: string): void {
    const k = this.keys.get(id);
    if (k) fx.punch(k.node, 1.12, 0.25);
  }

  /** 手套选取：手套键变成 ✕，别的淡到 40% */
  picking(id: string | null): void {
    for (const k of this.keys.values()) {
      const me = k.id === id;
      k.cross.active = me;
      k.icon.active = !me;
      k.name.node.active = !me && !k.lock.active;
      opacity(k.node).opacity = id === null || me ? 255 : 102;
      if (me) {
        k.badge.active = false;
        k.plus.active = false;
      }
    }
  }

  /** 大嘴选颜色：底下一排换成 [取消][吞掉] */
  confirmBar(o: { cancel: () => void; ok: () => void } | null): void {
    this.confirm?.cancel.node.destroy();
    this.confirm?.ok.node.destroy();
    this.confirm = null;
    for (const k of this.keys.values()) k.node.active = o === null;
    if (!o) return;
    const cancel = button(this.node, { color: 'blue', w: 236, h: 104, label: tr('UI_CANCEL'), fontSize: 38, onTap: o.cancel });
    at(cancel.node, -130, 0);
    const ok = button(this.node, { color: 'green', w: 236, h: 104, label: tr('UI_CLEAR_OK'), fontSize: 38, onTap: o.ok });
    at(ok.node, 130, 0);
    ok.setEnabled(false);
    this.confirm = { cancel, ok };
  }

  canConfirm(on: boolean): void {
    this.confirm?.ok.setEnabled(on);
  }

  /** 进场：一个一个弹出来 */
  intro(delay: number, dur: number, gap: number): void {
    let i = 0;
    for (const k of this.keys.values()) fx.popIn(k.node, delay + i++ * gap, dur);
  }

  get baseY(): number {
    return this.y;
  }
}

/** 引导手指：指着目标上下点（指尖在图的左上角） */
export function addFinger(target: Node, dx = 0, dy = 0): Node {
  // 指尖在图的左上角 (14, 7)/(229×240)
  const H = 92;
  const W = (H * 229) / 240;
  const f = img(target, 'play/finger', W, H, 'finger');
  const x = dx + W * 0.44;
  const y = dy - H * 0.47;
  at(f, x, y);
  fx.tapLoop(f, x, y);
  return f;
}
