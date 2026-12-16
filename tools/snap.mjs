// Screenshots of the race at given times → .snapshots/t<time>.png (and console errors/warnings).
//   npm run snap -- 2.6 9 20 [--w 540] [--ss 2] [--grid]      --grid: all in one picture, .snapshots/grid.png (ffmpeg)
//   npm run snap -- --cuts [jump bridge] --grid               three pictures of every shot (or of these): beginning, middle, end
//   … --course winter                                          the other course
import { mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { openPage } from './browser.mjs';
import { COURSE } from '../src/race/pick.js';

const args = process.argv.slice(2);
const take = (k, d) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? +args.splice(i, 2)[1] : d;
};
const width = take('w', 540);
const ss = take('ss', 2);
const cols = take('cols', 6);
const grid = args.includes('--grid');
const ci = args.indexOf('--course');
if (ci >= 0) args.splice(ci, 2);
const times = args.filter((x) => !x.startsWith('--')).map(Number).filter((x) => !isNaN(x));
await mkdir('.snapshots', { recursive: true });
const s = await openPage({ width, ss, course: COURSE });
if (args.includes('--cuts')) {
  const ids = args.filter((x) => !x.startsWith('--') && isNaN(+x));
  for (const q of (await s.page.evaluate(() => window.__stage.shots)).filter((q) => !ids.length || ids.includes(q.id))) {
    console.log(`${q.id.padEnd(10)} ${q.from.toFixed(1)}–${q.to.toFixed(1)} s (${(q.to - q.from).toFixed(1)})`);
    times.push(...[0.05, 0.5, 0.97].map((u) => +(q.from + (q.to - q.from) * u).toFixed(2)));
  }
}
if (!times.length) times.push(0);
const files = [];
for (const t of times) {
  const f = `.snapshots/t${t}.png`;
  await writeFile(f, await s.frame(t));
  files.push(f);
  if (!grid) console.log(`t=${t}s → ${f}`);
}
if (grid) {
  const c = Math.min(cols, files.length);
  const h = Math.round((width * 16) / 9);
  const layout = files.map((_, i) => `${(i % c) * width}_${Math.floor(i / c) * h}`).join('|');
  const filter = files.length > 1 ? ['-filter_complex', `xstack=inputs=${files.length}:layout=${layout}:fill=black`] : [];
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...files.flatMap((f) => ['-i', f]), ...filter, '.snapshots/grid.png']);
  console.log(`${times.join(', ')} s → .snapshots/grid.png`);
}
if (s.logs.length) console.log(`\nconsole:\n${[...new Set(s.logs)].join('\n')}`);
await s.close();
