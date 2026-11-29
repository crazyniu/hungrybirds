// 背景音乐转 MP3（包体：wav 4–5 MB → mp3 约 0.6 MB；音效短、要低延迟，仍用 wav），并且接得上循环。
// 在 bgm.py 之后跑：node tools/audio/bgm_mp3.mjs（./run.sh art-compress 会跑）
//
// 普通的转法循环时会停顿：编码器在头上加 576 个采样的延迟、末尾补静音凑满一帧，解码器再加 529 个，
// 播放器又不一定认得出要裁掉多少。这里的做法：整首正好是整数帧；编码时前后各多喂几帧（照循环的内容），
// 编完按帧切掉多喂的部分，于是解出来的长度 = 整首的长度，一拍不多一拍不少。
// 解码器冷启动那一小段（1105 个采样，34.5 毫秒）会不准，bgm.py 在第 1 拍之前留了 35 毫秒静音，正好落在里面。
// 编码用固定码率、不用比特池（lamejs 的默认设置），每一帧能单独切。
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Mp3Encoder } from '@breezystack/lamejs';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '../../assets/resources/audio');
const FRAME = 1152;
const KBPS = 64;
/** 头上多喂几帧 */
const PRE = 4;

/** 只认 bgm.py 写出的格式：PCM 16 位单声道 */
function readWav(src) {
  const buf = readFileSync(src);
  let off = 12;
  let rate = 0;
  let data = null;
  while (off < buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === 'fmt ') {
      if (buf.readUInt16LE(off + 10) !== 1 || buf.readUInt16LE(off + 22) !== 16) throw new Error(`${src} 要求单声道 16 位`);
      rate = buf.readUInt32LE(off + 12);
    }
    if (id === 'data') data = new Int16Array(buf.buffer.slice(buf.byteOffset + off + 8, buf.byteOffset + off + 8 + size));
    off += 8 + size + (size % 2);
  }
  if (!data || !rate) throw new Error(`${src} 没有 data 块`);
  return { rate, data, bytes: buf.length };
}

/** 一帧多少字节（MPEG1 Layer III 固定码率），顺便核对码率、采样率没被编码器改掉 */
function frameBytes(mp3, at, rate) {
  const h = mp3.readUInt32BE(at);
  if (h >>> 21 !== 0x7ff) throw new Error(`第 ${at} 字节不是帧头`);
  const kbps = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320][(h >>> 12) & 15];
  const sr = [44100, 48000, 32000][(h >>> 10) & 3];
  if (((h >>> 19) & 3) !== 3 || sr !== rate || kbps !== KBPS) throw new Error(`编出来的是 ${sr} Hz、${kbps} kbps，和要的不一样`);
  return Math.floor((144 * kbps * 1000) / sr) + ((h >>> 9) & 1);
}

for (const name of ['bgm', 'bgm_play']) {
  const src = join(DIR, `${name}.wav`);
  if (!existsSync(src)) {
    console.log(`没有 ${name}.wav，跳过`);
    continue;
  }
  const { rate, data, bytes } = readWav(src);
  if (data.length % FRAME) throw new Error(`${name}.wav 的长度（${data.length}）不是 ${FRAME} 的整数倍，循环会停顿`);
  const frames = data.length / FRAME;
  // 循环着喂：末尾 PRE 帧 + 整首 + 开头 4 帧
  const fed = new Int16Array((PRE + frames + 4) * FRAME);
  for (let i = 0; i < fed.length; i++) fed[i] = data[(i - PRE * FRAME + data.length * 2) % data.length];
  const enc = new Mp3Encoder(1, rate, KBPS);
  const parts = [];
  for (let i = 0; i < fed.length; i += FRAME) {
    const b = enc.encodeBuffer(fed.subarray(i, i + FRAME));
    if (b.length) parts.push(Buffer.from(b));
  }
  parts.push(Buffer.from(enc.flush()));
  const all = Buffer.concat(parts);
  const starts = [];
  for (let at = 0; at + 4 <= all.length && starts.length < PRE + frames + 1; at += frameBytes(all, at, rate)) starts.push(at);
  if (starts.length < PRE + frames + 1) throw new Error(`${name}：编出来的帧不够`);
  const out = all.subarray(starts[PRE], starts[PRE + frames]);
  writeFileSync(join(DIR, `${name}.mp3`), out);
  rmSync(src);
  rmSync(src + '.meta', { force: true });
  console.log(`✓ ${name}.wav ${(bytes / 1e6).toFixed(2)} MB → ${name}.mp3 ${(out.length / 1e6).toFixed(2)} MB（${(data.length / rate).toFixed(2)} 秒）`);
}
