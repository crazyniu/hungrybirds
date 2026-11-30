// 一只小家伙的一趟（纯逻辑，docs/01 1.7、docs/04 10.4）：出门 → 飞 → 沿表面爬 → 抓起 → 带着方块飞 → 进上面的家。
// 时间到了自己往下走；只有「爬到 → 抓起」听规则层的：规则层说抓起了才抓（grab），早说一点晚说一点都接得上。
import { CrawlConfig, crawlSeconds } from './crawl';

export type Phase = 'out' | 'fly' | 'crawl' | 'grab' | 'carry' | 'home';

/** 一趟的先后 */
export const PHASES: readonly Phase[] = ['out', 'fly', 'crawl', 'grab', 'carry', 'home'];

export class Trip {
  phase: Phase = 'out';
  /** 这一段走了几秒、一共几秒 */
  t = 0;
  dur: number;
  private readonly out: number;
  private readonly fly: number;
  private readonly crawl: number;
  private back = 0;

  /** seconds = 出门到抓起一共几秒（规则层给的）；其中出门 grow 秒、最后爬 steps 格 */
  constructor(seconds: number, steps: number, outbound: number, grow: number, o: CrawlConfig) {
    this.crawl = steps > 0 ? crawlSeconds(steps, seconds, outbound, o) : 0;
    this.dur = this.out = Math.min(grow, seconds - this.crawl);
    this.fly = Math.max(0, seconds - this.crawl - this.out);
  }

  /** 这一段走了几成 */
  get u(): number {
    return this.dur <= 0 ? 1 : Math.min(1, this.t / this.dur);
  }

  /** 去程的飞行走了几成（出门那一段也在飞，路线是连着的一条） */
  get flown(): number {
    const all = this.out + this.fly;
    if (all <= 0) return 1;
    if (this.phase === 'out') return Math.min(1, this.t / all);
    return this.phase === 'fly' ? Math.min(1, (this.out + this.t) / all) : 1;
  }

  /** 走 dt 秒；进家了返回 true */
  advance(dt: number): boolean {
    this.t += dt;
    for (;;) {
      if (this.phase === 'home') return true;
      // 爬到了（或者直接落在目标上）：等规则层说抓
      if (this.phase === 'crawl' || this.t < this.dur) return false;
      const over = this.t - this.dur;
      if (this.phase === 'out') this.enter('fly', this.fly);
      else if (this.phase === 'fly') this.enter('crawl', this.crawl);
      else if (this.phase === 'grab') this.enter('carry', this.back);
      else this.enter('home', 0);
      this.t = over;
    }
  }

  /** 规则层说抓起了：停 hold 秒，再飞 back 秒进家 */
  grab(hold: number, back: number): void {
    this.back = back;
    this.enter('grab', hold);
  }

  private enter(p: Phase, dur: number): void {
    this.phase = p;
    this.dur = dur;
    this.t = 0;
  }
}
