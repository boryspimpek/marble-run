// The whole race to MP4 (vertical, for YouTube Shorts): every frame rendered at an exact time, piped as PNG into
// ffmpeg together with public/race.mp3 (winter: winter.mp3). Needs ffmpeg in PATH.
//   npm run render [-- --w 1080 --fps 30 --from 0 --to 10 --crf 18 --ss 2 --out render/marble-run.mp4 --gpu swiftshader --course winter]
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { openPage } from './browser.mjs';
import { COURSE, FILE } from '../src/race/pick.js';

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : d;
};
const width = +opt('w', 1080);
const fps = +opt('fps', 30);
const crf = opt('crf', '18');
const out = opt('out', `render/${COURSE === 'toys' ? 'marble-run' : `marble-run-${COURSE}`}-${width}p${fps}.mp4`);
const s = await openPage({ width, gpu: opt('gpu'), ss: +opt('ss', 2), course: COURSE });
const from = +opt('from', 0);
const to = Math.min(+opt('to', s.duration), s.duration);
const n = Math.round((to - from) * fps);
await mkdir(path.dirname(out), { recursive: true });
const ff = spawn(
  'ffmpeg',
  ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-ss', String(from), '-i', `public/${FILE}.mp3`,
    '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', crf, '-pix_fmt', 'yuv420p', '-profile:v', 'high',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000',
    '-shortest', '-movflags', '+faststart', out],
  { stdio: ['pipe', 'inherit', 'inherit'] },
);
const t0 = Date.now();
for (let i = 0; i < n; i++) {
  const png = await s.frame(from + i / fps);
  if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
  if (i % 30 === 0) {
    const el = (Date.now() - t0) / 1000;
    process.stdout.write(`\r${((100 * i) / n).toFixed(1)}%  frame ${i}/${n}  ${(i / el || 0).toFixed(1)} fps  left ~${Math.round(((n - i) * el) / Math.max(1, i))} s   `);
  }
}
ff.stdin.end();
await new Promise((r) => ff.on('close', r));
console.log(`\n→ ${out}`);
if (s.logs.length) console.log(`console:\n${s.logs.join('\n')}`);
await s.close();
