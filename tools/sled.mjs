// The sled ride: route report, one self-contained page, pictures.
//   node tools/sled.mjs                      → .sled/index.html (everything inside, opens anywhere)
//   node tools/sled.mjs --snap 1 8 14 …      → also .snapshots/sled.png (all in one picture)
import { build } from 'vite';
import { chromium } from 'playwright';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { buildTrack, report } from '../src/sled/track.js';

process.chdir(path.join(import.meta.dirname, '..'));
console.log(report(buildTrack()));
const r = await build({ configFile: false, logLevel: 'error', publicDir: false, build: { write: false, lib: { entry: 'src/sled/app.js', formats: ['iife'], name: 'Sled' } } });
const js = (Array.isArray(r) ? r[0] : r).output.find((o) => o.type === 'chunk').code.replaceAll('</script', '<\\/script');
const html = (await readFile('sled.html', 'utf8')).replace(/<script type="module"[^>]*><\/script>/, () => `<script>${js}</script>`);
await mkdir('.sled', { recursive: true });
await writeFile('.sled/index.html', html);
console.log(`→ .sled/index.html (${(html.length / 1024).toFixed(0)} KB)`);

const at = process.argv.indexOf('--snap');
if (at > 0) {
  const times = process.argv.slice(at + 1).map(Number);
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 400, height: 760 } });
  p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
  p.on('pageerror', (e) => console.log('page error:', e.message));
  await p.goto(`file://${path.resolve('.sled/index.html')}`);
  await p.waitForFunction(() => window.__sled, null, { timeout: 60000 });
  await mkdir('.snapshots', { recursive: true });
  const files = [];
  for (const t of times) {
    await p.evaluate((t) => ((window.__still = true), (document.getElementById('go').hidden = true), window.__sled.seek(t)), t);
    files.push(`.snapshots/sled${files.length}.png`);
    await writeFile(files.at(-1), Buffer.from((await p.evaluate(() => document.getElementById('c').toDataURL('image/png'))).split(',')[1], 'base64'));
  }
  await p.screenshot({ path: '.snapshots/sled-page.png' });
  await b.close();
  const cols = Math.min(7, files.length);
  const filter = files.map((_, i) => `[${i}]scale=300:534[v${i}]`).join(';') + ';' + files.map((_, i) => `[v${i}]`).join('') + `xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % cols) * 300}_${Math.floor(i / cols) * 534}`).join('|')}:fill=black`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...files.flatMap((f) => ['-i', f]), '-filter_complex', filter, '.snapshots/sled.png']);
  console.log(`${times.join(' ')} s → .snapshots/sled.png`);
}
