// 音效、背景音乐与震动。音效短，启动时一起读；背景音乐用到时再读。开关在存档 settings 里（docs/01）。
// 文件在 assets/resources/audio；没有的文件不读、不响，代码照常走。
import { AudioClip, AudioSource, Input, Node, Tween, input, resources, tween } from 'cc';
import { App } from './app';

const clips = new Map<string, AudioClip>();
let fx: AudioSource | null = null;
let music: AudioSource | null = null;

/** 单个的音效 */
const NAMES = [
  ...['tap', 'tab', 'toggle_on', 'toggle_off', 'error', 'warn', 'win', 'lose', 'star', 'coin', 'coins', 'chest', 'card', 'unlock', 'firework', 'land', 'tick', 'swell', 'hint', 'wheel_charge'],
  // 局内：上枝头、落到枝头、开始转、雏鸟长大、过关、三个道具、2 倍、续玩、吉祥物叫
  ...['take', 'perch', 'turn', 'nest', 'nest_win', 'slot', 'glove', 'gulp', 'fast_on', 'fast_off', 'revive', 'mascot'],
];
/** 叫法和文件名不一样的 */
const ALIAS: Record<string, string> = { toggleOn: 'toggle_on', toggleOff: 'toggle_off', blocked: 'error', charge: 'wheel_charge' };
/**
 * 一组高低不同的（文件名 名字_序号，从 from 数起）：hit 连击第几击（沿五声音阶逐级升）、grab 连着抓（同样往上走）、
 * tier 升到第几档；chirp 随机挑一个，连着响不单调
 */
const SERIES: Record<string, { n: number; from: number; any?: boolean }> = {
  hit: { n: 11, from: 0 },
  grab: { n: 8, from: 0 },
  tier: { n: 4, from: 1 },
  chirp: { n: 4, from: 0, any: true },
};
const VOLUME = 0.45;

export async function initAudio(root: Node): Promise<void> {
  fx = root.addComponent(AudioSource);
  const musicNode = new Node('music');
  root.addChild(musicNode);
  music = musicNode.addComponent(AudioSource);
  music.loop = true;
  music.volume = VOLUME;
  const names = NAMES.concat(Object.entries(SERIES).flatMap(([k, s]) => Array.from({ length: s.n }, (_, i) => `${k}_${i + s.from}`)));
  await Promise.all(
    names.filter(exists).map(
      (n) =>
        new Promise<void>((resolve) =>
          resources.load(`audio/${n}`, AudioClip, (err: Error | null, c: AudioClip) => {
            if (!err) clips.set(n, c);
            resolve();
          }),
        ),
    ),
  );
}

function exists(name: string): boolean {
  return resources.getInfoWithPath(`audio/${name}`, AudioClip) !== null;
}

/** 播一个音效；成组的（SERIES）n 是第几个，超出的取头尾 */
export function sfx(name: string, n = 0, volume = 1): void {
  if (!fx || !App.save?.data.settings.sound) return;
  let file = ALIAS[name] ?? name;
  const s = SERIES[name];
  if (s) file = `${name}_${s.any ? s.from + Math.floor(Math.random() * s.n) : Math.min(s.from + s.n - 1, Math.max(s.from, n))}`;
  const c = clips.get(file);
  if (c) fx.playOneShot(c, volume);
}

/** 震动（设置里能关）。轻：点一下、连击命中；中：升档、加枝头；重：高档升档、过关、开箱 */
export function buzz(kind: 'light' | 'medium' | 'heavy'): void {
  if (!App.save?.data.settings.vibrate) return;
  App.platform.vibrate(kind);
}

/** 现在该放哪一首：主页和外围 bgm，局内 bgm_play（没有就还放 bgm） */
type Track = 'bgm' | 'bgm_play';
let track: Track = 'bgm';
const tracks = new Map<string, AudioClip>();

/** 放背景音乐（设置里开着的话）；换一首时先压低再换。不给 = 接着放现在这首 */
export function playMusic(to: Track = track): void {
  track = to;
  if (!music || !App.save.data.settings.music) return;
  const file = exists(to) ? to : 'bgm';
  const clip = tracks.get(file);
  if (clip) {
    swap(clip);
    return;
  }
  resources.load(`audio/${file}`, AudioClip, (err: Error | null, c: AudioClip) => {
    if (err) return;
    tracks.set(file, c);
    // 读的时候又换了一首、或者关掉了
    if (music && track === to && App.save.data.settings.music) swap(c);
  });
}

function swap(c: AudioClip): void {
  const m = music as AudioSource;
  if (m.clip === c) {
    if (!m.playing) m.play();
    return;
  }
  const start = (): void => {
    m.stop();
    m.clip = c;
    m.play();
  };
  Tween.stopAllByTarget(m);
  if (!m.clip || !m.playing) {
    m.volume = VOLUME;
    start();
    return;
  }
  tween(m).to(0.25, { volume: 0 }).call(start).to(0.4, { volume: VOLUME }).start();
}

/**
 * 启动就放背景音乐（设置里开着的话）。浏览器和小游戏都要等玩家第一次碰屏幕才让出声，
 * 所以启动时先放一次，第一次触摸时没在响就再放一次
 */
export function startMusic(): void {
  playMusic();
  const kick = (): void => {
    if (!music || !App.save.data.settings.music) return;
    if (!music.clip) playMusic();
    else if (!music.playing) music.play();
  };
  input.once(Input.EventType.TOUCH_START, kick);
  input.once(Input.EventType.TOUCH_END, kick);
}

export function stopMusic(): void {
  if (!music) return;
  Tween.stopAllByTarget(music);
  music.volume = VOLUME;
  music.stop();
}

export function applySettings(): void {
  if (App.save.data.settings.music) playMusic();
  else stopMusic();
}
