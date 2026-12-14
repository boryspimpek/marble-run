// Marble Run – physics bake: simulates the marbles once (src/race/sim.js: Rapier, real sizes and materials,
// 960 steps/s, CCD) on the course from src/race/track.js, records every marble at 120 fps and synthesises the
// sound from the contacts. The video only plays the recording back, so scrubbing, pause and rendering always
// show the same race.
//
//   npm run bake [-- --max 90 --no-audio --out file.json --track '{"startSlope":3}']
//
// --track overrides TRACK parameters (the values ⚙ Track → "copy values" gives).
// Writes src/race/data/race.json (positions/rotations, finish order) and public/race.mp3 (needs ffmpeg in PATH).
import R from '@dimforge/rapier3d-compat';
import { writeFile, mkdir, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCourse } from '../src/race/track.js';
import { simulate, synthSound, encodeWav } from '../src/race/sim.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : d;
};
const OUT = opt('out', path.join(ROOT, 'src/race/data/race.json'));
const AUDIO = !args.includes('--no-audio');
const track = JSON.parse(opt('track', '{}'));

await R.init();
const sim = simulate(R, buildCourse(track), { maxT: +opt('max', 90), log: console.log });

const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const { rec } = sim;
await writeFile(OUT, JSON.stringify({ ...rec, pos: b64(rec.pos), rot: b64(rec.rot) }) + '\n');
console.log(`→ ${path.relative(ROOT, OUT)} (${((rec.pos.byteLength + rec.rot.byteLength) / 1024).toFixed(0)} kB raw)`);

if (AUDIO) {
  const wav = encodeWav(synthSound(sim, { log: console.log }));
  const dir = path.join(ROOT, 'public');
  await mkdir(dir, { recursive: true });
  const tmp = path.join(dir, 'race.wav');
  await writeFile(tmp, wav);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-c:a', 'libmp3lame', '-b:a', '192k', path.join(dir, 'race.mp3')]);
  await rm(tmp);
  console.log('→ public/race.mp3');
}
