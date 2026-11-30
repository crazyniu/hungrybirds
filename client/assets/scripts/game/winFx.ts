// 过关庆祝（docs/09 第 8 节）：闪白、放射光、震屏、两角喷彩纸、三发烟花。整个过关只有这一下是大场面，结算页只有小动作。
import { Color, Node } from 'cc';
import { buzz, sfx } from '../services/audio';
import * as fx from '../ui/fx';
import { COLOR } from '../ui/kit';
import { Screen } from '../ui/screen';

function boom(layer: Node, x: number, y: number, col: Color): void {
  fx.glowPop(layer, x, y, 380, col, 0.3);
  fx.ring(layer, x, y, 60, 420, col);
  fx.ring(layer, x, y, 30, 240, COLOR.white);
  fx.sparkle(layer, x, y, 26, 280, col, 52);
  fx.sparkle(layer, x, y, 12, 140, COLOR.white, 30);
  sfx('firework');
}

/** under 垫在模型后面的一层、stage 震的那一层、fly 最上面的特效层；场地的上下沿 */
export function celebrate(under: Node, stage: Node, fly: Node, fieldTop: number, fieldBottom: number): void {
  const mid = (fieldTop + fieldBottom) / 2;
  const half = Screen.W / 2;
  fx.flash(fly, Screen.W, Screen.H, 140);
  fx.rayBurst(under, 0, mid, Math.hypot(Screen.W, Screen.H) * 1.2, COLOR.yellow, 0.8, 190);
  fx.trauma(stage, 0.4, 14);
  fx.cannon(fly, -half - 10, fieldBottom - 20, 68, 60, 1250);
  fx.cannon(fly, half + 10, fieldBottom - 20, 112, 60, 1250);
  const cols = [new Color(255, 214, 64), new Color(110, 215, 255), new Color(255, 120, 200)];
  [[-160, mid + 190], [170, mid + 40], [-30, mid - 150]].forEach(([x, y], i) => {
    fx.delay(fly, 0.1 + i * 0.22, () => {
      boom(fly, x, y, cols[i]);
      buzz('light');
    });
  });
  buzz('heavy');
}
