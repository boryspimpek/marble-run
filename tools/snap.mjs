// Screenshots of the race at given times → .snapshots/t<time>.png (and console errors/warnings).
//   npm run snap -- 2.6 9 20 [--w 540]
import { mkdir, writeFile } from 'node:fs/promises';
import { openPage } from './browser.mjs';

const args = process.argv.slice(2);
const wi = args.indexOf('--w');
const width = wi >= 0 ? +args.splice(wi, 2)[1] : 540;
const times = args.map(Number).filter((x) => !isNaN(x));
await mkdir('.snapshots', { recursive: true });
const s = await openPage({ width });
for (const t of times.length ? times : [0]) {
  const f = `.snapshots/t${t}.png`;
  await writeFile(f, await s.frame(t));
  console.log(`t=${t}s → ${f}`);
}
if (s.logs.length) console.log(`\nconsole:\n${s.logs.join('\n')}`);
await s.close();
