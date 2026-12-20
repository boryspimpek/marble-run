// Marble Run – bake: simulates one race (tools/sim.mjs), records every marble at 120 fps and every moving prop (cones,
// booms) at 60 fps, and synthesises the sound (tools/audio.mjs). The video only plays the recording back, so
// scrubbing, pause and rendering always show the same race.
//
//   npm run bake [-- --seed 5] [--no-audio] [--max 90]
//   npm run bake -- --tries 24 [--from 0]     many real races (marbles start a millimetre elsewhere), keeps the best one
//
//   … --film race                             another film (src/race/film.js)
//
// Writes src/race/data/<film>.json and public/<film>.mp3 (needs ffmpeg in PATH). Default seed: the one recorded last.
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { simulate, report, score, FPS, PROP_FPS } from './sim.mjs';
import { Vector3 } from 'three';
import { writeAudio } from './audio.mjs';
import { createTimeline, slowMotions } from '../src/race/time.js';
import { FILM } from '../src/race/film.js';

const SELF = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(SELF), '..');
const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : d;
};
const OUT = path.join(ROOT, `src/race/data/${FILM}.json`);
const maxT = +opt('max', 220);

if (opt('worker') != null) {
  // one try: only the score and the report
  const r = simulate({ seed: +opt('worker'), maxT, tail: ['candy', 'xmas', 'sand', 'cars'].includes(FILM) ? 2.5 : 0 }); // is everybody on the podium?
  console.log(JSON.stringify({ seed: r.seed, score: score(r), home: r.order.filter((o) => o.finish != null).length, first: r.order[0].finish, last: r.order.at(-1).finish, leads: r.leadChanges, text: report(r) }));
  process.exit(0);
}

let seed = opt('seed');
if (seed == null)
  seed = await readFile(OUT, 'utf8').then((s) => JSON.parse(s).seed ?? 0, () => 0);
seed = +seed;

const tries = +opt('tries', 0);
if (tries) {
  const from = +opt('from', 0);
  const queue = Array.from({ length: tries }, (_, i) => from + i);
  const results = [];
  const one = (s) =>
    new Promise((res) => {
      const c = spawn(process.execPath, [SELF, '--worker', String(s), '--max', String(maxT), '--film', FILM], { cwd: ROOT });
      let o = '';
      let e = '';
      c.stdout.on('data', (d) => (o += d));
      c.stderr.on('data', (d) => (e += d));
      c.on('close', () => {
        try {
          res(JSON.parse(o.trim().split('\n').at(-1)));
        } catch {
          res({ seed: s, score: -1e3, home: 0, text: e.slice(0, 500) });
        }
      });
    });
  await Promise.all(
    Array.from({ length: Math.max(1, Math.min(tries, os.cpus().length - 3)) }, async () => {
      while (queue.length) {
        const r = await one(queue.shift());
        results.push(r);
        console.log(`  seed ${String(r.seed).padStart(3)}: ${r.home}/6 home, score ${r.score.toFixed(1)}${r.home === 6 ? `, ${r.first.toFixed(1)}–${r.last.toFixed(1)} s, lead changes ${r.leads}` : ''}`);
      }
    }),
  );
  results.sort((a, b) => b.score - a.score);
  console.log(`${results.filter((r) => r.home === 6).length}/${tries} races with everybody home`);
  seed = results[0].seed;
}

const r = simulate({ seed, maxT, tail: { cars: 6.5, sand: 6.5, xmas: 6.5, night: 4, candy: 6, race: 5 }[FILM] });
console.log(report(r));

// ---------------------------------------------------------------- write the recording (int16, base64)
const SCALE = 4000; // 0.25 mm
const N = r.order.length;
const i16 = (v) => {
  if (Math.abs(v) > 32767) throw new Error('position out of the int16 range (±8 m)');
  return Math.round(v);
};
const posI = new Int16Array(r.pos.length * N * 3);
const rotI = new Int16Array(r.rot.length * N * 4);
const clampLost = (v) => Math.max(-8, Math.min(8, v));
r.pos.forEach((P, f) => P.forEach((v, k) => (posI[f * N * 3 + k] = i16(clampLost(v) * SCALE))));
r.rot.forEach((Q, f) => Q.forEach((v, k) => (rotI[f * N * 4 + k] = i16(v * 32767))));
// props: only the frames from the first to the last movement
const props = [];
const data = [];
for (const p of r.props) {
  const F = p.frames;
  const moved = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 1e-4 || Math.abs(a[3] * b[3] + a[4] * b[4] + a[5] * b[5] + a[6] * b[6]) < 0.999995;
  let f0 = 0;
  while (f0 < F.length - 1 && !moved(F[0], F[f0 + 1])) f0++;
  let f1 = F.length - 1;
  while (f1 > f0 && !moved(F.at(-1), F[f1 - 1])) f1--;
  props.push({ id: p.p.id, f0, n: f1 - f0 + 1, at: data.length / 7 });
  for (let f = f0; f <= f1; f++) F[f].forEach((v, k) => data.push(i16(k < 3 ? clampLost(v) * SCALE : v * 32767)));
}
const propI = new Int16Array(data);
// when and how hard the things that react to a knock were hit (mushrooms)
const hits = {};
for (const e of r.impacts) if (e.item && e.v > 0.08) (hits[e.item] ??= []).push([+e.t.toFixed(3), +e.v.toFixed(2)]);
const b64 = (a) => Buffer.from(a.buffer).toString('base64');
const duration = Math.ceil(r.t * 10) / 10;
const finish = r.order.map((o) => ({ ball: o.i, t: o.finish != null ? +o.finish.toFixed(3) : null }));
// when the marbles entered each tagged piece, first to last: cuts of the film (race/shots.js), light
const passes = Object.fromEntries(Object.entries(r.passed).map(([k, v]) => [k, Object.values(v).sort((a, b) => a - b).map((t) => +t.toFixed(3))]));
const film = createTimeline(duration, slowMotions());
await mkdir(path.dirname(OUT), { recursive: true });
await writeFile(
  OUT,
  JSON.stringify({
    seed,
    fps: FPS,
    frames: r.pos.length,
    duration,
    balls: N,
    finish,
    passes,
    posScale: SCALE,
    pos: b64(posI),
    rot: b64(rotI),
    propFps: PROP_FPS,
    props,
    hits,
    propData: b64(propI),
  }) + '\n',
);
console.log(`→ ${path.relative(ROOT, OUT)} (${((posI.byteLength + rotI.byteLength + propI.byteLength) / 1024).toFixed(0)} kB raw, props ${(propI.byteLength / 1024).toFixed(0)} kB)`);

if (!args.includes('--no-audio')) {
  // the sound is heard from where the camera stands, so it needs the recording just written
  const { createAutoCam } = await import('../src/race/autocam.js');
  const { createCamTrack } = await import('../src/race/camtrack.js');
  const own = await readFile(path.join(ROOT, `public/${FILM}.camera.json`), 'utf8').then(JSON.parse, (e) => { if (e.code !== 'ENOENT') throw e; return []; });
  if (own.length) console.log(`camera: ${own.length} frames set by hand`);
  const cam = createAutoCam({ Vector3 }, { zoom: 1 }, createCamTrack(own));
  console.log(`shots [s]: ${cam.shots.map((q) => `${q.id} ${(q.to - q.from).toFixed(1)}${q.to - q.from < 1.5 ? ' TOO SHORT' : ''}`).join(', ')}`);
  await writeAudio(r, film, cam.at, path.join(ROOT, 'public'), FILM);
}
console.log(`film ${film.duration.toFixed(1)} s (race ${duration} s), finish ${film.toFilm(finish[0].t ?? 0).toFixed(1)} s`);
